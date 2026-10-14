// Renders the latest build's terminal graphics as PNG frame sequences (60 fps), in the game's own title identity
// (js/title.js: JetBrains Mono, white block cursor, rgba(242,241,236,a) text, Saira Condensed small caps).
// Usage: node term_cards.mjs <name> [<name> ...]   names: era6, title, status
import { chromium } from 'playwright';
import fs from 'node:fs';

const FPS = 60;
const OUT = 'D:/CSTrailer/cards/seq';
const BUILDS = process.env.BUILDS || '353';
const css = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500&family=Saira+Condensed:wght@500;600&display=block');
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;background:transparent;overflow:hidden;color:#f2f1ec;font-family:"JetBrains Mono",monospace}
.t2{color:rgba(242,241,236,.74)} .t3{color:rgba(242,241,236,.45)} .t4{color:rgba(242,241,236,.28)}
.cur{display:inline-block;width:.6em;height:1.05em;vertical-align:-.2em;background:#fff;margin-left:.08em}
.shade{position:absolute;inset:0;background:radial-gradient(ellipse 55% 60% at 18% 82%,rgba(0,0,0,.72),rgba(0,0,0,0) 70%)}
#era{position:absolute;left:96px;bottom:110px;font:400 30px/1.75 "JetBrains Mono";white-space:pre}
#era .big{font:300 76px/1.15 "JetBrains Mono";letter-spacing:-.02em}
#era .cap{font:600 20px "Saira Condensed";letter-spacing:.32em;text-transform:uppercase}
#title{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:300 112px/1 "JetBrains Mono";letter-spacing:-.02em;white-space:pre}
#title .p{color:rgba(242,241,236,.45);margin-right:.35em}
#st3{position:absolute;left:96px;bottom:96px;font:400 24px/1.8 "JetBrains Mono";white-space:pre;text-shadow:0 0 12px #000}
#endt{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);font:300 104px/1 "JetBrains Mono";letter-spacing:-.02em;white-space:pre}
#endt .p{color:rgba(242,241,236,.45);margin-right:.35em}
#ends{position:absolute;left:50%;top:59%;transform:translateX(-50%);font:600 22px "Saira Condensed";letter-spacing:.42em;text-transform:uppercase;color:rgba(242,241,236,.45);white-space:nowrap}
#status{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:400 34px/1.75 "JetBrains Mono";white-space:pre}
.corner{position:absolute;width:30px;height:30px;border:0 solid rgba(242,241,236,.28)}
.tl{left:36px;top:36px;border-width:1px 0 0 1px}.tr{right:36px;top:36px;border-width:1px 1px 0 0}
.bl{left:36px;bottom:36px;border-width:0 0 1px 1px}.br{right:36px;bottom:36px;border-width:0 1px 1px 0}
`;

// each card: list of lines [cls, text]; typed at cps characters/s after `delay`; cursor blinks at ~1 Hz once done
const CARDS = {
  era6: { dur: 5.2, cps: 30, delay: 0.25, transparent: true, fadeout: [4.6, 0.6], html: (L) => `<div class="shade"></div><div id="era">${L}</div>`,
    lines: [['t3', 'tombaugh@pluto:~$ '], ['', 'counterstance\n', 'join'], ['big', '06 · now\n'], ['t2', 'three.js · web · co-op\n'], ['cap t3', 'tombaugh, pluto · 7755']] },
  title: { dur: 4.8, cps: 9, delay: 0.5, transparent: true, html: (L) => `<div id="title"><span class="p">&gt;</span>${L}</div>`,
    lines: [['', 'counterstance']] },
  endtitle2: { dur: 5.0, cps: 10000, delay: 0, transparent: false,
    html: (L, t) => `<div id="endt"><span class="p">&gt;</span>${L}</div><div id="ends" style="opacity:${Math.max(0, Math.min(1, (t - 1.1) / 0.6))}">tombaugh, pluto · 7755</div>`,
    lines: [['', 'counterstance']] },
  endtitle: { dur: 5.0, cps: 11, delay: 0.35, transparent: false,
    html: (L, t) => `<div id="endt"><span class="p">&gt;</span>${L}</div><div id="ends" style="opacity:${Math.max(0, Math.min(1, (t - 2.0) / 0.6))}">tombaugh, pluto · 7755</div>`,
    lines: [['', 'counterstance']] },
  status3: { dur: 6.0, cps: 34, delay: 0.2, transparent: true, html: (L) => `<div id="st3">${L}</div>`,
    lines: [['t3', 'tombaugh@pluto:~$ '], ['', 'counterstance --status\n', 'join'], ['t2', '  tombaugh, pluto · 7755\n'],
            ['t2', '  1-2 players · online co-op\n'], ['t2', '  release unscheduled']] },
  status: { dur: 7.0, cps: 40, delay: 0.3, transparent: false, html: (L) => `<div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div><div id="status">${L}</div>`,
    lines: [['t3', 'tombaugh@pluto:~$ '], ['', 'counterstance --status\n', 'join'], ['t2', '  tombaugh, pluto · 7755\n'],
            ['t2', '  players     1-2 · online co-op\n'], ['t2', '  platforms   web · windows · macos · ios · linux · android\n'],
            ['t2', '  release     unscheduled\n'], ['t2', `  builds      ${BUILDS} this month`]] },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function typed(card, t) {
  let left = Math.floor(Math.max(0, t - card.delay) * card.cps), html = '', done = true;
  for (const [cls, text] of card.lines) {
    const k = Math.min(text.length, Math.max(0, left)); left -= text.length;
    const part = esc(text.slice(0, k));
    html += cls ? `<span class="${cls}">${part}</span>` : part;
    if (k < text.length) { done = false; break; }
  }
  const blinkOn = !done || Math.floor(t * 2) % 2 === 0;
  return html + `<span class="cur" style="opacity:${blinkOn ? 1 : 0}"></span>`;
}

const browser = await chromium.launch({ executablePath: 'C:/Users/Sheru/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const name of process.argv.slice(2)) {
  const card = CARDS[name]; const dir = `${OUT}/${name}`;
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await page.setContent(`<html><head><style>${css}${card.transparent ? '' : 'html,body{background:#000}'}</style></head><body><div id="root"></div></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const n = Math.round(card.dur * FPS);
  for (let i = 0; i < n; i++) {
    const t = i / FPS;
    let op = Math.min(1, t / 0.25);
    if (card.fadeout && t > card.fadeout[0]) op = Math.max(0, 1 - (t - card.fadeout[0]) / card.fadeout[1]);
    await page.evaluate(([h, o]) => { const r = document.getElementById('root'); r.innerHTML = h; r.style.opacity = o; }, [card.html(typed(card, t), t), op]);
    await page.screenshot({ path: `${dir}/k${String(i).padStart(4, '0')}.png`, omitBackground: card.transparent });
  }
  console.log('rendered', name, n);
}
await browser.close();
