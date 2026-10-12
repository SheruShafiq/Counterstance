// Captures of the UI board's pages (CS-202): node dev/ui/shoot.mjs <page.html> <name> [WxH] [js to run, then wait ms ...]
// e.g. node dev/ui/shoot.mjs title.html title 1280x720 "" 2500 "__title.go()" 1200 "" 1400 "" 2500
// Needs the dev server on :8765 (counterstance-node). Writes dev/shots/<name>-<i>.png, one per wait.
import { playwright } from '../headless.mjs';
import path from 'node:path';
const [pg, name, size = '1280x720', ...steps] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const pw = playwright(), browser = await pw.chromium.launch({ headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] }).catch(() => pw.chromium.launch({ headless: true, channel: 'chrome', args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] }));
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('pluto map') || m.text().startsWith('level') || m.text().startsWith('title')) errs.push(m.text()); });
await page.goto('http://localhost:8765/dev/ui/' + pg, { waitUntil: 'commit' }); await page.waitForTimeout(1500);
let n = 0;
for (let i = 0; i < steps.length; i += 2) {
  if (steps[i]) await page.evaluate(steps[i]);
  await page.waitForTimeout(+steps[i + 1] || 0);
  const out = path.join('dev', 'shots', `${name}-${n++}.png`); await page.screenshot({ path: out }); console.log(out);
}
if (errs.length) console.log('errors:', errs);
await browser.close();
