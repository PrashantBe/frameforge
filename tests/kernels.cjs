const fs = require('node:fs'),
  assert = require('node:assert/strict');
const { filters, configure, verify, loadEngine } = require('../docs/kernels');
(async () => {
  const engines = await Promise.all(
    ['scalar', 'simd'].map((k) => loadEngine(fs.readFileSync('docs/' + k + '.wasm'))),
  );
  let seed = 1;
  for (const key of Object.keys(filters)) {
    for (const [w, h] of [
      [3, 3],
      [9, 13],
      [18, 8],
      [47, 73],
      [640, 360],
      [3840, 2160],
    ]) {
      const jobs = configure(engines, key, w, h);
      for (let i = 0; i < w * h; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        jobs[0].a[i] = seed >>> 24;
        jobs[0].b[i] = seed >>> 16;
      }
      for (const j of jobs) {
        j.a.set(jobs[0].a);
        j.b.set(jobs[0].b);
        j.run();
      }
      verify(jobs);
      assert(jobs[0].out.some((x) => x) || w === 3);
      for (const j of jobs) {
        j.a.fill(120);
        j.b.fill(72);
        j.run();
      }
      verify(jobs);
      assert.equal(
        jobs[0].out[w + 1],
        { sobel: 0, motion: 0, blur: 120, sharpen: 120, emboss: 128 }[key],
      );
    }
    console.log(key, '✓');
  }
  assert.throws(() => configure(engines, 'blur', 4096, 2160));
})();
