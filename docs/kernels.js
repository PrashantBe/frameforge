function motion(a, b, o, w, h) {
  for (let i = 0, n = w * h; i < n; i++) o[i] = -(Math.abs(a[i] - b[i]) > 48);
}
function sobel(a, b, o, w, h) {
  for (let y = 1; y < h - 1; y++) {
    for (let i = y * w + 1, end = (y + 1) * w - 1; i < end; i++) {
      const diag = a[i + w + 1] - a[i - w - 1],
        anti = a[i - w + 1] - a[i + w - 1];
      const gx = diag + anti + 2 * (a[i + 1] - a[i - 1]);
      const gy = diag - anti + 2 * (a[i + w] - a[i - w]);
      o[i] = Math.min(255, Math.abs(gx) + Math.abs(gy));
    }
  }
}
function sharpen(a, b, o, w, h) {
  for (let y = 1; y < h - 1; y++)
    for (let i = y * w + 1, end = (y + 1) * w - 1; i < end; i++)
      o[i] = Math.min(255, Math.max(0, 5 * a[i] - a[i - 1] - a[i + 1] - a[i - w] - a[i + w]));
}
function blurFrame(a, b, o, w, h) {
  for (let y = 1; y < h - 1; y++)
    for (let i = y * w + 1, end = (y + 1) * w - 1; i < end; i++)
      o[i] = (4 * a[i] + a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) >> 3;
}
function emboss(a, b, o, w, h) {
  for (let y = 1; y < h - 1; y++)
    for (let i = y * w + 1, end = (y + 1) * w - 1; i < end; i++)
      o[i] = Math.min(255, Math.max(0, 128 + a[i + 1] + a[i + w] - a[i - 1] - a[i - w]));
}
const filters = { motion, sobel, blur: blurFrame, sharpen, emboss };
async function loadEngine(binary) {
  const {
    instance: { exports: e },
  } = await WebAssembly.instantiate(binary);
  e._initialize();
  const p = e.buffers();
  return { e, p, memory: new Uint8Array(e.memory.buffer, p, 3 * 3840 * 2160) };
}
function configure(engines, key, w, h) {
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 3 ||
    h < 3 ||
    w > 3840 ||
    h > 2160 ||
    !Object.hasOwn(filters, key)
  )
    throw Error('Unsupported frame size or filter.');
  const n = w * h,
    fn = filters[key];
  const a = new Uint8Array(n),
    b = new Uint8Array(n),
    out = new Uint8Array(n);
  const jobs = [{ a, b, out, run: () => fn(a, b, out, w, h) }];
  for (const { e, p, memory } of engines) {
    const run = e[key],
      out = memory.subarray(2 * n, 3 * n);
    out.fill(0);
    jobs.push({
      a: memory.subarray(0, n),
      b: memory.subarray(n, 2 * n),
      out,
      run: () => run(p, p + n, p + n * 2, w, h),
    });
  }
  return jobs;
}
function verify(jobs) {
  const [a, b, c] = jobs.map((j) => j.out);
  for (let i = 0; i < a.length; i++)
    if (a[i] !== b[i] || a[i] !== c[i]) throw Error('Output mismatch at pixel ' + i);
}
if (typeof module !== 'undefined') module.exports = { filters, configure, verify, loadEngine };
