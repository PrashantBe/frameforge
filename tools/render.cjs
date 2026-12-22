const { chromium } = require('playwright'),
  { spawn } = require('node:child_process');
const { once } = require('node:events');
(async () => {
  const b = await chromium.launch();
  try {
    const page = await b.newPage();
    await page.setContent('<canvas width="960" height="540"></canvas>');
    await page.addScriptTag({ path: 'tools/sunset.js' });
    const proc = spawn(
      'ffmpeg',
      '-loglevel error -y -f image2pipe -framerate 24 -i pipe:0 -an -c:v libvpx-vp9 -row-mt 1 -threads 4 -speed 4 -pix_fmt yuv420p -g 48 -b:v 0 -crf 24 docs/sunset.webm'.split(
        ' ',
      ),
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    for (let i = 0; i < 288; i++) {
      const png = await page.evaluate((i) => {
        const canvas = document.querySelector('canvas');
        sunset(canvas.getContext('2d'), i);
        return canvas.toDataURL().split(',')[1];
      }, i);
      if (!proc.stdin.write(Buffer.from(png, 'base64'))) await once(proc.stdin, 'drain');
    }
    proc.stdin.end();
    if ((await once(proc, 'exit'))[0]) throw Error('ffmpeg failed');
  } finally {
    await b.close();
  }
})();
