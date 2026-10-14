// The trailer's end card (2026-10-13): `> counterstance` slams in on the final parry, then lifts to the top while a terminal
// session types itself out beneath it. Renders opaque PNG frames + an events JSON (every keystroke / enter, for the typing SFX).
// Usage: node endterm.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';

const FPS = 60, OUT = 'D:/CSTrailer/cards/seq/endterm';
const SESSION = [
  ['cmd', 'counterstance --release-date'],
  ['out', 'undefined'],
  ['cmd', 'counterstance --platforms'],
  ['out', '["web", "windows", "macos", "ios", "linux", "android"]'],
  ['cmd', 'git log --since=2026-10-01 --oneline | wc -l'],
  ['out', '{'],
  ['out', '    "commits": 433,'],
  ['out', '    "tokens": "743M",'],
  ['out', '    "models": ["GPT6Astra", "Opus 5.5", "Fable 5.1"],'],
  ['out', '    "devCount": 1,'],
  ['out', '    "trial": "counterstance.vercel.app"'],
  ['out', '}'],
];
const T_LIFT = 1.35, LIFT_DUR = 0.55, T_TYPE = 2.05, CPS = 24, ENTER_PAUSE = 0.16, OUT_GAP = 0.05, AFTER_OUT = 0.42, TAIL = 1.7;

// build the event timeline: each command typed char by char with human jitter, enter, outputs appear line by line
let rnd = 7; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
const events = []; const lines = []; let t = T_TYPE;
for (let i = 0; i < SESSION.length; i++) {
  const [kind, text] = SESSION[i];
  if (kind === 'cmd') {
    const L = { kind, text, start: t, chars: [] }; lines.push(L);
    for (let c = 0; c < text.length; c++) {
      L.chars.push(t); events.push({ t: +t.toFixed(4), type: text[c] === ' ' ? 'space' : 'key' });
      t += (1 / CPS) * (0.6 + rand() * 0.9) + (text[c] === ' ' ? 0.03 : 0);
    }
    t += ENTER_PAUSE; events.push({ t: +t.toFixed(4), type: 'enter' }); L.enter = t; t += 0.12;
  } else {
    lines.push({ kind, text, start: t }); t += OUT_GAP;
    if (i + 1 >= SESSION.length || SESSION[i + 1][0] === 'cmd') t += AFTER_OUT;
  }
}
const promptAt = t; const DUR = promptAt + TAIL;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync('D:/CSTrailer/cards/endterm_events.json', JSON.stringify({ dur: DUR, events }, null, 1));

const css = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500&display=block');
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;background:#000;overflow:hidden;color:#f2f1ec;font-family:"JetBrains Mono",monospace}
#logo{position:absolute;left:50%;white-space:pre;letter-spacing:-.02em;font-weight:300;transform-origin:50% 50%}
#logo .p{color:rgba(242,241,236,.45);margin-right:.35em}
.cur{display:inline-block;width:.6em;height:1.05em;vertical-align:-.2em;background:#fff;margin-left:.08em}
#term{position:absolute;left:560px;top:330px;font:400 25px/1.72 "JetBrains Mono";white-space:pre}
.ps{color:rgba(242,241,236,.45)} .cmd{color:#f2f1ec} .out{color:rgba(242,241,236,.72)}
`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

function frame(tt) {
  // logo: centred big (104px at 47%), then lifts to the top (60px at 17%)
  const k = ease((tt - T_LIFT) / LIFT_DUR);
  const size = 104 + (60 - 104) * k, top = 47 + (17 - 47) * k;
  const logoCur = tt < T_TYPE ? `<span class="cur" style="opacity:${Math.floor(tt * 2) % 2 === 0 ? 1 : 0}"></span>` : '';
  let html = `<div id="logo" style="top:${top}%;font-size:${size}px;transform:translate(-50%,-50%)"><span class="p">&gt;</span>counterstance${logoCur}</div>`;
  let term = ''; let cursorPlaced = false;
  for (const L of lines) {
    if (tt < L.start) break;
    if (L.kind === 'cmd') {
      const n = L.chars.filter((c) => c <= tt).length;
      term += `<span class="ps">$ </span><span class="cmd">${esc(L.text.slice(0, n))}</span>`;
      if (tt < L.enter) { term += `<span class="cur"></span>`; cursorPlaced = true; break; }
      term += '\n';
    } else term += `<span class="out">  ${esc(L.text)}</span>\n`;
  }
  if (!cursorPlaced && tt >= promptAt) term += `<span class="ps">$ </span><span class="cur" style="opacity:${Math.floor((tt - promptAt) * 2) % 2 === 0 ? 1 : 0}"></span>`;
  else if (!cursorPlaced && tt >= T_TYPE && lines.length && tt < lines[0].start) term += `<span class="ps">$ </span><span class="cur"></span>`;
  return html + `<div id="term">${term}</div>`;
}

const browser = await chromium.launch({ executablePath: 'C:/Users/Sheru/AppData/Local/ms-playwright/chromium-1232/chrome-win64/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.setContent(`<html><head><style>${css}</style></head><body><div id="root"></div></body></html>`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const n = Math.round(DUR * FPS);
for (let i = 0; i < n; i++) {
  await page.evaluate((h) => { document.getElementById('root').innerHTML = h; }, frame(i / FPS));
  await page.screenshot({ path: `${OUT}/k${String(i).padStart(4, '0')}.png` });
}
console.log('endterm', n, 'frames,', DUR.toFixed(2), 's,', events.length, 'key events');
await browser.close();
