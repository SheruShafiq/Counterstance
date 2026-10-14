// Renders trailer overlays (transparent PNG lower-thirds + full-frame title cards) from HTML.
// Usage: node cards.mjs   (reads cards.json)
import { chromium } from 'playwright';
import fs from 'node:fs';

const spec = JSON.parse(fs.readFileSync('D:/CSTrailer/web/cards.json', 'utf8'));
const browser = await chromium.launch({
  executablePath: 'C:/Users/Sheru/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe',
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
fs.mkdirSync('D:/CSTrailer/cards', { recursive: true });

const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=JetBrains+Mono:wght@400;600&display=block');
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;background:transparent;overflow:hidden}
.serif{font-family:'Cormorant Garamond',serif}
.mono{font-family:'JetBrains Mono',monospace}
.lt{position:absolute;left:110px;top:390px;color:#f3ede2;text-shadow:0 2px 18px rgba(0,0,0,.65)}
.lt .row{display:flex;align-items:baseline;gap:26px}
.lt .idx{font-size:30px;letter-spacing:.2em;color:#e2453a;font-weight:600}
.lt .title{font-size:92px;font-weight:600;line-height:.9;letter-spacing:.01em}
.lt .rule{width:520px;height:2px;margin:18px 0 14px;background:linear-gradient(90deg,#e2453a,rgba(226,69,58,0))}
.lt .meta{font-size:22px;letter-spacing:.28em;text-transform:uppercase;color:rgba(243,237,226,.85)}
.lt .mech{font-size:20px;letter-spacing:.16em;margin-top:10px;color:rgba(243,237,226,.65)}
.lt .shade{position:absolute;left:-110px;top:-120px;width:1400px;height:540px;z-index:-1;
  background:radial-gradient(ellipse 60% 50% at 25% 50%,rgba(0,0,0,.62),rgba(0,0,0,0) 100%)}
.card{position:absolute;inset:0;background:#07070a;color:#f3ede2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.card .kanji{font-size:64px;color:#e2453a;margin-bottom:18px;font-family:serif}
.card .big{font-size:150px;font-weight:600;letter-spacing:.02em;line-height:1}
.card .sub{font-size:24px;letter-spacing:.4em;text-transform:uppercase;margin-top:30px;color:rgba(243,237,226,.75)}
.card .small{font-size:20px;letter-spacing:.3em;margin-top:22px;color:rgba(243,237,226,.5)}
.card .line{width:140px;height:2px;background:#e2453a;margin:34px auto 0}
`;

for (const c of spec) {
  let body;
  if (c.type === 'lower') {
    body = `<div class="lt"><div class="shade"></div>
      <div class="row"><span class="idx mono">${c.idx}</span><span class="title serif">${c.title}</span></div>
      <div class="rule"></div><div class="meta mono">${c.meta}</div><div class="mech mono">${c.mech ?? ''}</div></div>`;
  } else {
    body = `<div class="card">${c.kanji ? `<div class="kanji">${c.kanji}</div>` : ''}
      <div class="big serif">${c.title}</div>${c.line ? '<div class="line"></div>' : ''}
      <div class="sub mono">${c.sub ?? ''}</div><div class="small mono">${c.small ?? ''}</div></div>`;
  }
  await page.setContent(`<html><head><style>${css}</style></head><body>${body}</body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `D:/CSTrailer/cards/${c.name}.png`, omitBackground: c.type === 'lower' });
  console.log('rendered', c.name);
}
await browser.close();
