'use strict';
const $ = (id) => document.getElementById(id);
const video = $('video'),
  modal = $('modal'),
  worker = new Worker('worker.js');
const demoClip = fetch('sunset.webm').then((r) => {
  if (!r.ok) throw Error('Clip missing');
  return r.blob();
});
demoClip.catch(() => {});
const colors = ['#f8d852', '#65a6ff', '#46e0b0'],
  names = ['JavaScript', 'C++ Wasm', 'C++ SIMD'];
const icons = {
  guide: 'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 11v6M12 7v.3',
  github:
    'M9 22v-3.8c-4.4 1.4-4.4-2.2-6-2.7M15 22v-4.4c0-1.1-.3-1.8-.8-2.2 3.1-.3 6.3-1.5 6.3-6.5a5 5 0 0 0-1.4-3.6c.2-.9.4-2.2-.2-3.6 0 0-1.1-.3-3.9 1.4a13 13 0 0 0-6 0C6.2 1.4 5 1.7 5 1.7c-.6 1.4-.4 2.7-.1 3.6A5 5 0 0 0 3.5 9c0 5 3.2 6.2 6.3 6.5-.6.5-.8 1.4-.8 2.2v1',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
  down: 'M6 9l6 6 6-6',
  film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4M7 12h10',
  camera: 'M3 6h12v12H3zM15 10l6-4v12l-6-4',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  sliders:
    'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  screen: 'M3 4h18v13H3zM8 21h8M12 17v4',
  play: 'M6 3l14 9-14 9z',
  pause: 'M6 4h4v16H6zM15 4h4v16h-4z',
  restart: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  expand: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  focus: 'M14 4h6v6M20 4l-7 7m-3 9H4v-6m0 6 7-7',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M7 12l3.5 3.5L17 9',
  stack: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  cpp: 'M12 2 22 7v10l-10 5-10-5V7zM12 9a4 4 0 1 0 0 6m1-3h3m-1.5-1.5v3M18 12h2m-1-1v2',
};
function icon(key) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[key] +
    '"/></svg>'
  );
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
const lanes = names.map((name, i) => {
  const lane = document.createElement('article');
  lane.className = 'lane';
  lane.style.setProperty('--color', colors[i]);
  lane.innerHTML = `<div class="laneHead"><i class="symbol s${i}">${i === 0 ? 'JS' : icon(i === 1 ? 'cpp' : 'stack')}</i>
    <h2>${name}</h2><div class="spacer"></div><button class="plain" title="Focus ${name}" aria-label="Focus ${name}">${icon('focus')}</button></div>
    <button class="preview" aria-label="Toggle ${name} preview"><canvas></canvas></button>
    <div class="stat"><span class="metric">—</span><span class="unit">ms / frame</span><canvas class="spark"></canvas></div>`;
  $('lanes').append(lane);
  lane.querySelectorAll('button').forEach((b) => (b.onclick = () => focusLane(i)));
  document
    .querySelector('.legend')
    .insertAdjacentHTML(
      'beforeend',
      `<span style="--color:${colors[i]}">${['JS', 'Wasm', 'SIMD'][i]}</span>`,
    );
  $('bars').insertAdjacentHTML(
    'beforeend',
    `<div style="--color:${colors[i]}"><div class="barTitle">${name}<strong>—</strong></div><div class="track"><div class="bar"></div></div></div>`,
  );
  return {
    lane,
    canvas: lane.querySelector('canvas'),
    metric: lane.querySelector('.metric'),
    spark: lane.querySelector('.spark'),
  };
});
let focused = -1;
function focusLane(i) {
  focused = focused === i ? -1 : i;
  $('lanes').classList.toggle('focus', focused >= 0);
  lanes.forEach(({ lane }, j) => {
    lane.classList.toggle('chosen', focused === j);
    lane.querySelector('.plain').innerHTML = icon(focused === j ? 'close' : 'focus');
  });
  drawStats();
}

const median = (arr) => arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
const format = (n) => (n <= 0 ? '<0.01' : n.toFixed(2));
const ratio = (a, b) => (b > 0 ? (a / b).toFixed(2) + '×' : '—');
let historyRows = [],
  count = 0,
  rateStart = 0,
  lastStats = 0;
function plot(canvas, series, max, axis = false) {
  const W = canvas.clientWidth,
    H = canvas.clientHeight;
  if (!W || !H) return;
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const l = axis ? 51 : 0,
    r = W - (axis ? 7 : 0),
    t = axis ? 10 : 3,
    b = H - (axis ? 23 : 3);
  if (axis) {
    ctx.font = '11px monospace';
    ctx.fillStyle = '#959aa7';
    ctx.strokeStyle = '#2c2f37';
    ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) {
      const y = b - ((b - t) * k) / 4;
      ctx.fillText(+((max * k) / 4).toFixed(2) + ' ms', 0, y + 3);
      ctx.beginPath();
      ctx.moveTo(l, y + 0.5);
      ctx.lineTo(r, y + 0.5);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    for (let s = 12; s >= 0; s -= 3) {
      let x = r - ((r - l) * s) / 12;
      ctx.fillText(s ? '-' + s + 's' : 'now', s ? x : r - 6, H - 3);
    }
  }
  for (const { rows, i } of series) {
    if (!rows.length) continue;
    const color = colors[i];
    ctx.lineWidth = axis ? 1.9 : 1.55;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const end = rows.at(-1).stamp;
    let x, y, first;
    rows.forEach((row, k) => {
      x = axis
        ? r - ((end - row.stamp) * (r - l)) / 12000
        : r - ((rows.length - 1 - k) * (r - l)) / Math.max(20, rows.length - 1);
      y = b - (b - t) * Math.min(1, row.times[i] / max);
      if (k === 0) {
        first = x;
        ctx.moveTo(x, y);
      } else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.lineTo(x, b);
    ctx.lineTo(first, b);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, t, 0, b);
    g.addColorStop(0, color + (axis ? '25' : '43'));
    g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.fill();
    if (axis) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
function drawStats() {
  const recent = historyRows.slice(-21);
  const med = names.map((_, i) => (recent.length ? median(recent.map((r) => r.times[i])) : 0));
  const speed = med.map((n) => (n ? med[0] / n : 0));
  const top = Math.max(1, ...speed);
  const rows = historyRows.slice(-55);
  lanes.forEach(({ metric, spark }, i) => {
    metric.textContent = recent.length ? format(med[i]) : '—';
    const el = $('bars').children[i];
    el.querySelector('strong').textContent = ratio(med[0], med[i]);
    el.querySelector('.bar').style.width = (speed[i] / top) * 100 + '%';
    plot(spark, [{ rows, i }], Math.max(0.01, ...rows.map((r) => r.times[i])) * 1.12);
  });
  const peak = Math.max(0.1, ...historyRows.map((r) => Math.max(...r.times)));
  const step = peak > 16 ? 8 : peak > 4 ? 4 : peak > 1 ? 1 : 0.25;
  plot(
    $('chart'),
    names.map((_, i) => ({ i, rows: historyRows })),
    Math.ceil((peak * 1.05) / step) * step,
    true,
  );
}
function resetStats() {
  historyRows = [];
  rateStart = performance.now();
  count = 0;
  lastStats = 0;
  $('rate').textContent = '— fps';
  drawStats();
}
$('reset').onclick = resetStats;
window.addEventListener('resize', drawStats);
let generation = 0,
  busy = false,
  dirty = true,
  remix = false,
  ready = false,
  locked = false,
  loading = false,
  failed = false;
let current = 'demo',
  objectURL,
  stream,
  sourceRequest = 0,
  lastFrame = -1,
  canResume = false,
  benchPending = false;
const clock = (sec) => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
function notice(msg = '') {
  $('notice').hidden = !msg;
  $('notice').textContent = msg;
}
function setSourceLabel() {
  $('source').value = current;
  $('camera').classList.toggle('active', current === 'camera');
  $('camera').title = current === 'camera' ? 'Stop webcam' : 'Use webcam';
  $('camera').setAttribute('aria-label', $('camera').title);
  $('restart').disabled = $('seek').disabled = current === 'camera';
}
function stopTracks() {
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
}
function configure() {
  generation++;
  dirty = true;
  ready = false;
  remix = false;
  lastFrame = -1;
  $('run').disabled = true;
  $('info').textContent =
    +$('size').value + ' × ' + ($('size').value * 9) / 16 + ' processing · Median of 21 samples';
  $('verify').querySelector('span').textContent = 'Checking output…';
  resetStats();
}
async function loadSource(type, file) {
  if (locked) return;
  const request = ++sourceRequest;
  notice();
  let next;
  if (type === 'camera') {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error();
      next = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (request !== sourceRequest) {
        next.getTracks().forEach((t) => t.stop());
        return;
      }
    } catch {
      if (request === sourceRequest)
        notice('Camera unavailable. Allow camera access on HTTPS or localhost, or open a video file.');
      return;
    }
  }
  loading = true;
  video.pause();
  stopTracks();
  video.srcObject = null;
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = null;
  current = type;
  $('source').options[1].textContent = file ? file.name.slice(0, 22) : 'Open video…';
  setSourceLabel();
  configure();
  if (type === 'camera') {
    video.removeAttribute('src');
    stream = next;
    video.srcObject = stream;
    stream.getVideoTracks()[0].onended = () => {
      if (current === 'camera') loadSource('demo');
    };
  } else {
    try {
      const blob = file || (await demoClip);
      if (request !== sourceRequest) return;
      video.src = objectURL = URL.createObjectURL(blob);
    } catch {
      notice('Unable to load the demo. Open a local video.');
      return;
    }
  }
  try {
    await video.play();
  } catch (e) {
    if (request !== sourceRequest) return;
    if (e.name === 'NotAllowedError') notice('Press play to start the video.');
  }
}
video.onloadeddata = () => {
  loading = false;
  dirty = true;
  syncPlay();
};
video.onerror = () => {
  if (current === 'file') {
    loadSource('demo');
    notice('This video could not be decoded. Try WebM or a browser-supported MP4.');
  } else if (current === 'demo') notice('The demo clip could not load. Open a local video to continue.');
};
$('source').onchange = () => {
  const choice = $('source').value;
  setSourceLabel();
  if (choice === 'file') $('file').click();
  else loadSource(choice);
};
$('upload').onclick = () => $('file').click();
$('file').onchange = () => {
  const file = $('file').files[0];
  if (file) loadSource('file', file);
  $('file').value = '';
};
$('camera').onclick = () => loadSource(current === 'camera' ? 'demo' : 'camera');
document.ondragover = (e) => {
  e.preventDefault();
  if (!modal.open) document.body.classList.add('drag');
};
document.ondragleave = (e) => {
  if (!e.relatedTarget) document.body.classList.remove('drag');
};
document.ondrop = (e) => {
  e.preventDefault();
  document.body.classList.remove('drag');
  const file = e.dataTransfer.files[0];
  if (file && !modal.open) loadSource('file', file);
};
window.addEventListener('pagehide', stopTracks);
function syncPlay() {
  const paused = video.paused;
  $('play').innerHTML = icon(paused ? 'play' : 'pause');
  $('live').textContent = paused ? 'PAUSED' : 'LIVE';
  $('live').classList.toggle('paused', paused);
  if (!paused) {
    count = 0;
    rateStart = performance.now();
  }
}
video.onplay = video.onpause = syncPlay;
$('play').onclick = () =>
  video.paused ? video.play().catch(() => notice('Unable to play video.')) : video.pause();
$('restart').onclick = () => {
  video.currentTime = 0;
};
const fill = (el) => el.style.setProperty('--fill', (el.value / el.max) * 100 + '%');
$('seek').oninput = () => {
  if (Number.isFinite(video.duration)) video.currentTime = (video.duration * $('seek').value) / 1000;
  fill($('seek'));
};
video.onseeked = () => {
  dirty = true;
};
$('mix').oninput = () => {
  fill($('mix'));
  $('mixVal').textContent = $('mix').value + '%';
  remix = true;
};
$('mix').oninput();
$('filter').onchange = () => {
  $('mix').value = { sobel: 18, motion: 85, sharpen: 100, blur: 100, emboss: 80 }[$('filter').value];
  $('mix').oninput();
  configure();
};
$('size').onchange = configure;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice('Fullscreen is unavailable in this browser.');
  }
};
document.onkeydown = (e) => {
  if (modal.open || e.target.matches('input,select,a')) return;
  if (e.key === 'Escape') {
    focusLane(-1);
    return;
  }
  if (e.target.matches('button') && e.code === 'Space') return;
  if (e.code === 'Space') {
    e.preventDefault();
    $('play').click();
  }
  if ('123'.includes(e.key)) focusLane(+e.key - 1);
};

function error(msg) {
  failed = true;
  locked = false;
  busy = false;
  video.pause();
  $('run').disabled = true;
  $('live').textContent = 'STOPPED';
  $('verify').querySelector('span').textContent = 'Comparison stopped';
  $('close').disabled = false;
  if (modal.open) modal.close();
  notice(msg);
}
function scheduleBenchmark() {
  if (!busy && benchPending) {
    benchPending = false;
    worker.postMessage({ type: 'benchmark' });
  }
}
worker.onerror = (e) =>
  error(
    e.message ||
      'Worker failed to start. Serve the app on localhost or open the bundled offline version.',
  );
worker.onmessage = ({ data: m }) => {
  if (m.type === 'error') return error(m.error);
  if (m.type === 'progress') {
    $('progress').value = m.done;
    return;
  }
  if (m.type === 'result') return showResults(m);
  busy = false;
  if (m.generation !== generation) {
    m.images.forEach((img) => img.close());
    return;
  }
  lanes.forEach(({ canvas }, i) => {
    const image = m.images[0];
    if (canvas.width !== image.width || canvas.height !== image.height) {
      canvas.width = image.width;
      canvas.height = image.height;
    }
    canvas.getContext('2d').drawImage(image, 0, 0);
  });
  m.images[0].close();
  ready = true;
  $('run').disabled = false;
  $('verify').querySelector('span').textContent = 'All outputs match';
  const now = performance.now();
  count++;
  if (now - rateStart > 1000 && !video.paused) {
    $('rate').textContent = Math.round((count * 1000) / (now - rateStart)) + ' fps';
    count = 0;
    rateStart = now;
  }
  historyRows.push({ stamp: now, times: m.times });
  while (historyRows[0].stamp < now - 12000) historyRows.shift();
  if (now - lastStats > 220 || video.paused || historyRows.length < 4) {
    drawStats();
    lastStats = now;
  }
  scheduleBenchmark();
};
async function tick() {
  requestAnimationFrame(tick);
  if (loading || locked || failed || video.readyState < 2 || video.seeking || busy) return;
  if (video.paused && !remix && !dirty) return;
  const pos = video.currentTime;
  $('time').textContent = clock(pos);
  $('duration').textContent = current === 'camera' ? 'CAM' : clock(video.duration || 0);
  $('seek').value = Number.isFinite(video.duration) ? (1000 * pos) / video.duration : 0;
  fill($('seek'));
  const seq =
    current === 'demo'
      ? Math.floor(pos * 24)
      : video.getVideoPlaybackQuality?.().totalVideoFrames || Math.floor(pos * 30);
  if (!dirty && !remix && (video.paused || lastFrame === seq)) return;
  const mixOnly = remix && ready && !dirty && (video.paused || seq === lastFrame);
  busy = true;
  lastFrame = seq;
  dirty = false;
  remix = false;
  const m = {
    type: 'frame',
    generation,
    width: +$('size').value,
    filter: $('filter').value,
    mix: $('mix').value / 100,
  };
  try {
    if (!mixOnly) m.bitmap = await createImageBitmap(video);
    worker.postMessage(m, m.bitmap ? [m.bitmap] : []);
  } catch {
    busy = false;
    if (m.generation === generation)
      error('Could not capture video pixels. Reload and try another source.');
    scheduleBenchmark();
  }
}
$('guide').onclick = () => {
  $('title').textContent = 'How FrameForge works';
  $('content').replaceChildren($('help').content.cloneNode(true));
  modal.showModal();
};
$('close').onclick = () => modal.close();
modal.oncancel = (e) => {
  if (locked) e.preventDefault();
};
modal.onclose = () => {
  if (canResume && !failed) video.play().catch(() => {});
  canResume = false;
};
$('run').onclick = () => {
  if (!ready || locked) return;
  locked = true;
  benchPending = true;
  canResume = !video.paused;
  video.pause();
  $('title').textContent = 'Running benchmark';
  $('content').innerHTML =
    '<p>Comparing all three engines on the same frozen input…</p><progress id="progress" max="21" value="0"></progress>';
  $('close').disabled = true;
  modal.showModal();
  scheduleBenchmark();
};
function showResults(m) {
  locked = false;
  $('close').disabled = false;
  $('title').textContent = 'Benchmark results';
  const rows = m.timing
    .map(
      (n, i) =>
        `<div class="result" style="--color:${colors[i]}">${names[i]}<strong>${format(n)} ms</strong><b>${ratio(m.timing[0], n)}</b></div>`,
    )
    .join('');
  $('content').innerHTML =
    `<p>${$('filter').selectedOptions[0].text} · ${m.width} × ${m.height} · All outputs match</p>${rows}
    <p>Median milliseconds per filter pass and speedup vs JavaScript. 15 batches × ${m.repeats} passes, after 6 warm-ups. Decoding and display excluded.</p>
    <button class="primary" id="download">Download results (.json)</button>`;
  $('download').onclick = () => {
    const report = {
      ...m,
      engines: names,
      units: 'ms per kernel pass',
      warmupBatches: 6,
      outputsMatch: true,
      userAgent: navigator.userAgent,
      created: new Date().toISOString(),
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    );
    a.download = 'FrameForge-' + m.filter + '-' + m.height + 'p.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
}
loadSource('demo');
tick();
