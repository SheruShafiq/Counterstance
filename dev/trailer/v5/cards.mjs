// Dev-only: v5's cards, drawn in the game's own type (Google Fonts, as index.html loads them) by a headless page through dev/headless.mjs:
//   the labels (lower left, the HUD's voice: Rajdhani over a dark slant), RGBA PNGs   → out/v5/cards/label_<n>.png
//   the end: "> counterstance" (the title screen's own wordmark) black on the Star's white, then the white goes, the mark lifts and a
//   terminal session types itself out; since 2026-11-07 (from: 'black', the user: "the star doesn't transition as well to the ending")
//   it opens on the black the lights left, the cursor alone, then the mark typed as the title types it (the evolution trailer's end card, evolution/edit/endterm.mjs, rewritten for v5)  → out/v5/cards/end/
//   and its keystrokes' times (end_events.json) for the typing sounds.
//   node dev/trailer/v5/cards.mjs [labels|end]            (both by default; the words are the plan's: v5/NOTES.md §5)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playwright } from '../../headless.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '..', 'out', 'v5', 'cards'), FPS = 60;
const plan = JSON.parse(fs.readFileSync(path.join(HERE, 'words.json'), 'utf8'));
const what = process.argv[2] || 'all';
fs.mkdirSync(OUT, { recursive: true });
const FONTS = `@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500&family=Rajdhani:wght@600;700&display=block');`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

// SCALE (default 2): the cards drawn at 2x, 3840x2160, beside the 4K takes (the layout stays 1920x1080)
const SCALE = +(process.env.SCALE || 2);
const pw = playwright(); const browser = await pw.chromium.launch(); const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: SCALE });

if (what === 'all' || what === 'labels') {
  // the HUD's voice: Rajdhani 700, tracked, the paper colour, a dark slanted backing and the red underline (gfx.py's label, in the game's font)
  const css = `${FONTS} *{margin:0;padding:0} html,body{width:1920px;height:1080px;background:transparent}
    .lab{position:absolute;left:92px;bottom:206px;padding:13px 30px 13px 24px;background:rgba(6,5,9,.62);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%);
      font:700 42px/1 Rajdhani,sans-serif;letter-spacing:.14em;color:#f4efe4}
    .lab i{position:absolute;left:0;bottom:0;height:4px;width:min(100%,260px);background:#ff3a55}`;
  // (2026-11-06, the 4K frames: at bottom 118 the label lay over the HUD's HEAL chip and Weight panel, so it sits above them now; 42 px for
  // a phone's feed; the red underline inside the backing, where the slant's clip had cut it off)
  await page.setContent(`<html><head><style>${css}</style></head><body></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  for (const [i, L] of plan.labels.entries()) {
    await page.evaluate((h) => { document.body.innerHTML = h; }, `<div class="lab">${esc(L.text)}<i></i></div>`);
    await page.waitForTimeout(50); await page.screenshot({ path: path.join(OUT, `label_${i}.png`), omitBackground: true });
  }
  console.log('labels', plan.labels.length);
}

if (what === 'all' || what === 'end') {
  const E = plan.end, SESSION = E.session;
  const T_WHITE = E.white, T_LIFT = E.lift, LIFT_DUR = 0.55, T_TYPE = E.type, CPS = E.cps || 24, ENTER_PAUSE = 0.16, OUT_GAP = 0.05, AFTER_OUT = E.afterOut ?? 0.42, TAIL = E.tail; // (cps, afterOut: words.json; 2026-11-06 the card ran 10.8 s, cut toward 8)
  let rnd = 7; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  const events = [], lines = []; let t = T_TYPE;
  for (let i = 0; i < SESSION.length; i++) {
    const [kind, text] = SESSION[i];
    if (kind === 'cmd') {
      const L = { kind, text, start: t, chars: [] }; lines.push(L);
      for (let c = 0; c < text.length; c++) { L.chars.push(t); events.push({ t: +t.toFixed(4), type: text[c] === ' ' ? 'space' : 'key' }); t += (1 / CPS) * (0.6 + rand() * 0.9) + (text[c] === ' ' ? 0.03 : 0); }
      t += ENTER_PAUSE; events.push({ t: +t.toFixed(4), type: 'enter' }); L.enter = t; t += 0.12;
    } else { lines.push({ kind, text, start: t }); t += OUT_GAP; if (i + 1 >= SESSION.length || SESSION[i + 1][0] === 'cmd') t += AFTER_OUT; }
  }
  const promptAt = t, DUR = promptAt + TAIL;
  // the terminal at 40 px (2026-11-06: 25 px was about 5 px tall in a phone's feed, where LinkedIn, Reddit and X mostly play it)
  const css = `${FONTS} *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:1920px;height:1080px;overflow:hidden;font-family:"JetBrains Mono",monospace}
    #logo{position:absolute;left:50%;white-space:pre;letter-spacing:-.02em;font-weight:300;transform:translate(-50%,-50%)}
    #logo .p{opacity:.45;margin-right:.35em}
    .cur{display:inline-block;width:.6em;height:1.05em;vertical-align:-.2em;margin-left:.08em}
    #term{position:absolute;left:300px;top:290px;font:400 40px/1.6 "JetBrains Mono";white-space:pre;color:#f2f1ec}
    .ps{color:rgba(242,241,236,.45)} .out{color:rgba(242,241,236,.72)}`;
  const frame = (tt) => {
    // on the white: black ink; the white falls away to black over 0.6 s from T_WHITE, the ink turning to paper with it
    const w = E.from === 'black' ? 0 : 1 - ease((tt - T_WHITE) / 0.6), bg = Math.round(255 * w), ink = Math.round(242 - 242 * w);
    const k = ease((tt - T_LIFT) / LIFT_DUR), size = 112 + (60 - 112) * k, top = 47 + (17 - 47) * k;
    const blink = Math.floor(tt * 2) % 2 === 0 ? 1 : 0, col = `rgb(${ink},${ink},${Math.round(ink * 0.975)})`;
    // the mark typed in (from black): the whole word laid out from the first frame, the untyped letters hidden, the cursor solid while it types
    const W0 = 'counterstance', nk = E.logoType === undefined ? W0.length : Math.max(0, Math.min(W0.length, Math.floor((tt - E.logoType) * (E.logoCps || 26)) + 1)), on = nk > 0 && nk < W0.length ? 1 : blink;
    let html = `<div id="logo" style="top:${top}%;font-size:${size}px;color:${col}"><span class="p" style="opacity:${nk > 0 ? '' : 0}">&gt;</span>${W0.slice(0, nk)}${tt < T_TYPE ? `<span class="cur" style="background:${col};opacity:${on}"></span>` : ''}<span style="visibility:hidden">${W0.slice(nk)}</span></div>`;
    let term = '', placed = false;
    for (const L of lines) {
      if (tt < L.start) break;
      if (L.kind === 'cmd') { const n = L.chars.filter((c) => c <= tt).length; term += `<span class="ps">$ </span>${esc(L.text.slice(0, n))}`; if (tt < L.enter) { term += '<span class="cur" style="background:#fff"></span>'; placed = true; break; } term += '\n'; }
      else term += `<span class="out">${esc(L.text)}</span>\n`;
    }
    if (!placed && tt >= promptAt) term += `<span class="ps">$ </span><span class="cur" style="background:#fff;opacity:${blink}"></span>`;
    return { bg: `rgb(${bg},${bg},${bg})`, html: html + `<div id="term">${term}</div>` };
  };
  const dir = path.join(OUT, 'end'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await page.setContent(`<html><head><style>${css}</style></head><body></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const n = Math.round(DUR * FPS);
  for (let i = 0; i < n; i++) { await page.evaluate((f) => { document.body.style.background = f.bg; document.body.innerHTML = f.html; }, frame(i / FPS)); await page.screenshot({ path: path.join(dir, `k${String(i).padStart(4, '0')}.png`) }); }
  fs.writeFileSync(path.join(OUT, 'end_events.json'), JSON.stringify({ dur: DUR, events }, null, 1));
  console.log('end', n, 'frames,', DUR.toFixed(2), 's,', events.length, 'key events');
}
// the title, one bar (the rebuild, 2026-11-06: the space title's take was a still with the word already typed, FB-1233): "> counterstance"
// typed on black in the end card's wordmark, the cursor blinking after it  → out/v5/cards/title/
if (what === 'all' || what === 'title') {
  const T = plan.title || { dur: 1.9355, type: 0.12, cps: 26 }, word = 'counterstance', n = Math.round(T.dur * FPS);
  const css = `${FONTS} *{margin:0;padding:0} html,body{width:1920px;height:1080px;overflow:hidden;background:#000;font-family:"JetBrains Mono",monospace}
    #logo{position:absolute;left:50%;top:47%;white-space:pre;letter-spacing:-.02em;font:300 112px/1 "JetBrains Mono";color:#f2f1ec;transform:translate(-50%,-50%)}
    #logo .p{opacity:.45;margin-right:.35em} .cur{display:inline-block;width:.6em;height:1.05em;vertical-align:-.2em;margin-left:.08em;background:#f2f1ec}`;
  const dir = path.join(OUT, 'title'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await page.setContent(`<html><head><style>${css}</style></head><body></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  // the whole word is laid out from the first frame (the untyped letters hidden), so it never shifts as it types
  for (let i = 0; i < n; i++) { const tt = i / FPS, k = Math.max(0, Math.min(word.length, Math.floor((tt - T.type) * T.cps) + 1)), on = Math.floor(tt * 2.5) % 2 === 0 || k < word.length;
    const html = `<div id="logo"><span class="p">&gt;</span>${word.slice(0, k)}<span class="cur" style="opacity:${on ? 1 : 0}"></span><span style="visibility:hidden">${word.slice(k)}</span></div>`;
    await page.evaluate((h) => { document.body.innerHTML = h; }, html); await page.screenshot({ path: path.join(dir, `k${String(i).padStart(4, '0')}.png`) }); }
  console.log('title', n, 'frames');
}
await browser.close();
