const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const url = process.argv[2] || 'http://127.0.0.1:8217/';
(async () => {
  const browser = await chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') console.log('console', m.text().slice(0, 150));
    });
    await page.goto(url);
    const wait = () =>
      page
        .waitForFunction(() => (ready && !busy && !dirty) || failed)
        .then(async () => {
          assert.equal(await page.evaluate(() => failed), false, await page.innerText('#notice'));
        });
    await page.waitForFunction(() => historyRows.length >= 4 || failed);
    await page.click('#play');
    await wait();
    assert(await page.evaluate(() => video.paused));
    await page.click('#guide');
    await page.click('#close');
    for (const [id, val] of [
      ['size', '640'],
      ['filter', 'motion'],
      ['filter', 'blur'],
      ['filter', 'sharpen'],
      ['filter', 'emboss'],
      ['filter', 'sobel'],
      ['size', '1920'],
      ['size', '3840'],
    ]) {
      await page.selectOption('#' + id, val);
      await wait();
    }
    await page.click('#run');
    const download = page.waitForEvent('download');
    await page.click('#download');
    const report = JSON.parse(fs.readFileSync(await (await download).path()));
    console.log('4K Sobel medians', report.timing);
    assert.equal(report.batches.length, 15);
    assert.equal(report.width, 3840);
    assert(report.outputsMatch && report.timing.every((x) => x > 0));
    await page.click('#close');
    await page.selectOption('#size', '1280');
    await wait();
    await page.locator('#mix').fill('100');
    await page.waitForFunction(() => !remix && !busy);
    assert.equal(await page.innerText('#mixVal'), '100%');
    await page.locator('#seek').fill('570');
    await page.waitForFunction(() => video.currentTime > 6 && !video.seeking && !dirty && !busy);
    await page.locator('.preview').nth(1).click();
    assert.equal(await page.locator('.preview:visible').count(), 1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.preview:visible').count(), 3);
    for (const w of [320, 375, 390, 720, 800, 920, 1100, 1366]) {
      await page.setViewportSize({ width: w, height: 800 });
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow at ' + w,
      );
    }
    await page.setInputFiles('#file', 'docs/sunset.webm');
    await page.waitForFunction(() => current === 'file' && ready && !video.paused);
    await page.click('#camera');
    await page.waitForFunction(() => current === 'camera' && ready && !video.paused);
    await page.evaluate(() => (window.testTrack = stream.getVideoTracks()[0]));
    await page.click('#camera');
    await page.waitForFunction(() => current === 'demo' && ready);
    assert.equal(await page.evaluate(() => testTrack.readyState), 'ended');
    await page.setInputFiles('#file', {
      name: 'broken.webm',
      mimeType: 'video/webm',
      buffer: Buffer.from('bad'),
    });
    await page.waitForFunction(
      () => current === 'demo' && ready && !document.querySelector('#notice').hidden,
    );
    assert.deepEqual(errors, []);
    console.log('Playback, filters, benchmark, upload, synthetic camera, recovery and layout passed.');
  } finally {
    await browser.close();
  }
})();
