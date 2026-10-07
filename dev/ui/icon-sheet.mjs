import fs from 'node:fs';
import { chromium } from 'playwright';
const dir = 'dev/ui/icons', files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).sort();
const svgs = files.map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8'));
let b; try { b = await chromium.launch(); } catch (e) { b = await chromium.launch({ channel: 'chrome' }); }
const p = await b.newPage();
const url = await p.evaluate(async ({ svgs, files }) => {
  const W = 300, c = document.createElement('canvas'); c.width = W * svgs.length; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < svgs.length; i++) { const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svgs[i]); await img.decode(); const x = i * W + 22;
    g.save(); g.beginPath(); g.roundRect(x, 20, 256, 256, 56); g.clip(); g.drawImage(img, x, 20, 256, 256); g.restore();
    g.drawImage(img, x, 300, 64, 64); g.drawImage(img, x + 90, 316, 32, 32); g.drawImage(img, x + 140, 324, 16, 16);
    g.fillStyle = '#ddd'; g.font = '16px sans-serif'; g.fillText(files[i].replace('.svg', ''), x, 390); }
  return c.toDataURL('image/png'); }, { svgs, files });
fs.writeFileSync('dev/shots/icon_options.png', Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('ok');
