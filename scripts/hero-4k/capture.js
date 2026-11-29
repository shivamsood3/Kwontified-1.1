// node capture.js <sales|advertising|operations> <aspect w/h> <out.png> [viewport width, default 1440]
// Captures the top of a client portal screen from /why-kwontified at the aspect of the screen it will sit on.
// BASE_URL defaults to http://localhost:3100. Device scale 3, so the capture is far larger than its placed size.
// Playwright is installed outside the project and is reachable only through require (NODE_PATH), as in check-spacing.mjs.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chromium } = require('playwright');
(async () => {
  const [view, aspect, out, vw] = process.argv.slice(2);
  const n = { sales: 1, advertising: 2, operations: 3 }[view];
  if (!n || !aspect || !out) { console.error('usage: node capture.js <sales|advertising|operations> <aspect> <out.png> [viewport width]'); process.exit(2); }
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +(vw || 1440), height: 1400 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
  await p.goto((process.env.BASE_URL || 'http://localhost:3100') + '/why-kwontified', { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '*{scroll-behavior:auto!important;animation:none!important;transition:none!important}.kq-pt{content-visibility:visible!important}header,[data-kq-header],.kq-pt-sw{visibility:hidden!important}' });
  await p.evaluate((n) => { const r = document.getElementById('kq-pt-v' + n); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, n);
  await p.evaluate(() => document.fonts.ready);
  const el = p.locator('.kq-pt');
  await el.scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(200);
  const box = await el.boundingBox();
  const h = Math.round(box.width / +aspect);
  if (h > box.height) { console.error('the screen is shorter than the capture needs: ' + box.height + ' < ' + h); process.exit(1); }
  const title = await p.locator('.kq-pt-v' + n + ' .kq-pt-h1').innerText();
  await p.screenshot({ path: out, fullPage: true, clip: { x: box.x, y: box.y, width: box.width, height: h } });
  console.log(view, 'title "' + title + '"', 'element', Math.round(box.width) + 'x' + Math.round(box.height), 'captured', Math.round(box.width) + 'x' + h, '@3x');
  await b.close();
})();
