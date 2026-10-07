// The app's icons from icons/icon.svg (CS-202, 2026-10-07: the 応 seal was the samurai prototype's; the mark is now the title's prompt and
// its block cursor). Renders every PNG the page and the manifest name: node dev/tools/icons.mjs
import fs from 'node:fs';
import { chromium } from 'playwright';
const svg = fs.readFileSync('icons/icon.svg', 'utf8');
const sizes = [['icons/icon-192.png', 192, 1], ['icons/icon-512.png', 512, 1], ['icons/apple-touch-icon.png', 180, 1], ['icons/icon-maskable-512.png', 512, 0.72]];
let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ channel: 'chrome' }); }
const page = await browser.newPage();
for (const [file, n, k] of sizes) {
  const url = await page.evaluate(async ({ svg, n, k }) => {
    const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
    const m = n * k; g.drawImage(img, (n - m) / 2, (n - m) / 2, m, m); return c.toDataURL('image/png'); // the maskable one keeps the mark inside the safe circle
  }, { svg, n, k });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log(file, n);
}
await browser.close();
