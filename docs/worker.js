importScripts('kernels.js');
const ready = Promise.all(
  ['scalar', 'simd'].map(async (name) => {
    const bytes = await (await fetch(name + '.wasm')).arrayBuffer();
    return loadEngine(bytes);
  }),
);
const capture = new OffscreenCanvas(1, 1),
  ctx = capture.getContext('2d', { willReadFrequently: true });
let jobs,
  previous,
  config,
  w,
  h,
  filter,
  rgba,
  view,
  frame = 0,
  hasPrevious = false;
function prepare(engines, m) {
  if (config === m.generation) return;
  config = m.generation;
  w = m.width;
  h = (w * 9) / 16;
  filter = m.filter;
  jobs = configure(engines, filter, w, h);
  previous = new Uint8Array(w * h);
  capture.width = w;
  capture.height = h;
  view = new ImageData(640, 360);
  frame = 0;
  hasPrevious = false;
}
function ingest(bitmap) {
  const scale = Math.min(w / bitmap.width, h / bitmap.height),
    dw = bitmap.width * scale,
    dh = bitmap.height * scale;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, (w - dw) / 2, (h - dh) / 2, dw, dh);
  bitmap.close();
  rgba = ctx.getImageData(0, 0, w, h).data;
  const { a, b } = jobs[0];
  for (let i = 0, k = 0; i < a.length; i++, k += 4)
    a[i] = (77 * rgba[k] + 150 * rgba[k + 1] + 29 * rgba[k + 2]) >> 8;
  b.set(hasPrevious ? previous : a);
  previous.set(a);
  hasPrevious = true;
  for (let j = 1; j < 3; j++) {
    jobs[j].a.set(a);
    jobs[j].b.set(b);
  }
}
// Preview compositing is outside the measured region. After byte verification a single composite serves all three panels.
function render(job, mix, view) {
  const dest = view.data,
    step = w / view.width;
  for (let y = 0, k = 0; y < view.height; y++) {
    const row = Math.floor(y * step) * w;
    for (let x = 0; x < view.width; x++, k += 4) {
      const i = row + Math.floor(x * step),
        q = i * 4,
        o = job.out[i];
      let r = rgba[q],
        g = rgba[q + 1],
        b = rgba[q + 2];
      if (filter === 'sharpen' || filter === 'blur') {
        const diff = (o - job.a[i]) * mix;
        r += diff;
        g += diff;
        b += diff;
      } else {
        r += (o - r) * mix;
        g += (o - g) * mix;
        b += (o - b) * mix;
      }
      dest[k] = r;
      dest[k + 1] = g;
      dest[k + 2] = b;
      dest[k + 3] = 255;
    }
  }
  return createImageBitmap(view);
}
function measure(turn, reps) {
  const times = [];
  for (let k = 0; k < 3; k++) {
    const id = (turn + k) % 3,
      run = jobs[id].run;
    const t = performance.now();
    for (let j = 0; j < reps; j++) run();
    times[id] = (performance.now() - t) / reps;
  }
  return times;
}
function benchmark() {
  const batches = [],
    repeats = w >= 3840 ? 2 : w >= 1920 ? 4 : 10;
  for (let i = 0; i < 21; i++) {
    const times = measure(i, repeats);
    if (i >= 6) batches.push(times);
    postMessage({ type: 'progress', done: i + 1 });
  }
  verify(jobs);
  const timing = [0, 1, 2].map((i) => batches.map((b) => b[i]).sort((a, b) => a - b)[7]);
  postMessage({ type: 'result', width: w, height: h, filter, repeats, batches, timing });
}
onmessage = async ({ data: m }) => {
  try {
    const engines = await ready;
    if (m.type === 'benchmark') return benchmark();
    prepare(engines, m);
    if (m.bitmap) ingest(m.bitmap);
    const times = measure(frame++, w >= 1920 ? 1 : w >= 1280 ? 2 : 4);
    verify(jobs);
    const images = [await render(jobs[0], m.mix, view)];
    postMessage({ type: 'frame', generation: config, times, images }, images);
  } catch (e) {
    postMessage({ type: 'error', error: e.message });
  }
};
ready.catch(() =>
  postMessage({
    type: 'error',
    error: 'WebAssembly SIMD failed to load. Try a recent Chrome, Edge or Firefox.',
  }),
);
