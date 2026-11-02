#!/usr/bin/env node
// A storyboard sheet from the game's own frames (CS-030): dev/boards/<name>.js says the cuts, dev/scenarios/board.js draws them
// headless, this lays them out as an anime board, the way the Wit Studio and MAPPA sheets the user sent on 2026-10-12 do (CUT ·
// PICTURE · ACTION · DIALOGUE · TIME, the time in seconds+frames at 24, the cut circled, A/B frames for a move, corrections in red).
//   node dev/tools/board.mjs birth [--hero vee] [--look pencil|lit|both] [--skip-render]
// → dev/shots/board_<name>.html (open it: a Lit/Pencil switch) and dev/shots/board_<name>_<look>_p<N>.png, one per page.
// Pencil: the frame's levels lifted (the look lives in the near-black), its edges traced in graphite on paper; Lit: the frame.
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { playwright } from '../headless.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const name = args.find((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--'))) || 'birth';
const B = (0, eval)(fs.readFileSync(path.join(ROOT, 'dev', 'boards', name + '.js'), 'utf8')), hero = opt('--hero', B.hero || 'clyde');
const looks = { both: ['pencil', 'lit'], pencil: ['pencil'], lit: ['lit'] }[opt('--look', 'both')];

// the title's cuts run on its own real clock (its own renderer, in a shadow root): the page itself, captured as the player sees it,
// a key pressed at 0 (every run is a first visit: the harness clears storage, so the opening plays through unskipped)
async function titleFrames() {
  const cuts = B.cuts.map((c, ci) => ({ c, ci })).filter(({ c }) => c.title); if (!cuts.length) return;
  const { open } = await import(path.join(ROOT, 'dev', 'headless.mjs')), H = await open({ w: 1280, h: 720, gpu: true });
  try {
    await H.page.waitForFunction(() => typeof Menu !== 'undefined' && Menu.ready, null, { timeout: 60000 });
    const all = cuts.flatMap(({ c, ci }) => c.frames.map((f) => ({ ...f, ci }))).sort((a, b) => a.at - b.at);
    for (const f of all.filter((f) => f.at < 0)) await H.page.screenshot({ path: path.join(SHOTS, `board_${name}_${hero}_c${f.ci + 1}${f.tag || ''}.png`) });
    await H.page.keyboard.press('KeyK'); const t0 = Date.now();
    for (const f of all.filter((f) => f.at >= 0)) { const wait = f.at * 1000 - (Date.now() - t0); if (wait > 0) await new Promise((r) => setTimeout(r, wait)); await H.page.screenshot({ path: path.join(SHOTS, `board_${name}_${hero}_c${f.ci + 1}${f.tag || ''}.png`) }); }
  } finally { await H.close(); }
}
if (!args.includes('--skip-render')) {
  await titleFrames();
  const r = spawnSync('node', [path.join(ROOT, 'dev/tools/run.mjs'), path.join(ROOT, 'dev/scenarios/board.js'), '--arg', 'board=' + name, '--arg', 'hero=' + hero], { encoding: 'utf8', cwd: ROOT });
  const j = (() => { try { return JSON.parse(r.stdout); } catch { return null; } })();
  if (!j || j.threw || (j.errs && j.errs.length)) { console.error('the frames failed:', r.stdout.slice(0, 1500), r.stderr.slice(0, 500)); process.exit(1); }
}

const tc = (s) => { const f = Math.round(s * 24); return `${Math.floor(f / 24)}+${f % 24}`; }; // seconds+frames, at 24
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>');
const img = (c, f) => 'data:image/png;base64,' + fs.readFileSync(path.join(SHOTS, `board_${name}_${hero}_c${c + 1}${f.tag || ''}.png`)).toString('base64');
// one row per frame, five rows a page; a cut's number on its first row, its time on its last
const rows = B.cuts.flatMap((c, ci) => c.frames.map((f, fi) => ({ c, ci, f, first: fi === 0, last: fi === c.frames.length - 1, span: c.frames.length })));
const pages = []; for (let i = 0; i < rows.length; i += 5) pages.push(rows.slice(i, i + 5));
const total = B.cuts.reduce((s, c) => s + (c.to - c.from), 0);

const cell = (r) => `<tr class="${r.last ? 'end' : ''}">
  <td class="cut">${r.first ? `<span class="no">${r.ci + 1}</span>` : ''}</td>
  <td class="pic"><div class="fr"><canvas data-src="${img(r.ci, r.f)}" data-css="${r.f.css || ''}" data-rot="${r.f.rot || 0}" data-lit="${r.c.lit ? 1 : 0}"></canvas>
    ${r.f.tag ? `<b class="tag">${r.f.tag}</b>` : ''}${r.first && r.c.move ? `<i class="move">${esc(r.c.move)}</i>` : ''}${r.first && r.c.played ? '<i class="played">PLAYED</i>' : ''}
    ${!r.last ? '<span class="arrow">↓</span>' : ''}</div></td>
  <td class="act">${r.first ? `<p>${esc(r.c.action)}</p>${r.c.note ? `<p class="red">${esc(r.c.note)}</p>` : ''}` : ''}</td>
  <td class="dia">${r.first ? `${r.c.dialogue ? `<p>${esc(r.c.dialogue)}</p>` : ''}${r.c.sfx ? `<p class="sfx">♪ ${esc(r.c.sfx)}</p>` : ''}` : ''}</td>
  <td class="time">${r.last ? `<span>${r.c.played ? '~' : ''}${tc(r.c.to - r.c.from)}</span>` : ''}</td></tr>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Board · ${esc(B.scene)}</title>
<link href="https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&family=Zen+Kaku+Gothic+New:wght@700;900&display=swap" rel="stylesheet">
<style>
  body{margin:0;background:#c9c4b8;font-family:Kalam,'Comic Sans MS',cursive;color:#222}
  .bar{position:sticky;top:0;z-index:5;padding:8px 16px;background:#222;color:#eee;font:14px ui-monospace,Menlo,monospace}.bar button{font:inherit;margin-right:6px}
  .page{width:1240px;height:1754px;margin:24px auto;background:#f6f3ec;position:relative;box-shadow:0 4px 24px rgba(0,0,0,.25);padding:56px 60px 70px;box-sizing:border-box}
  .head{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:14px}
  .scene{font:900 44px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.02em}.rev{font-size:20px;margin-left:24px;color:#555}
  .title{font:900 30px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.06em}
  table{border-collapse:collapse;width:100%;table-layout:fixed}
  th{font:700 15px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.2em;border:2px solid #222;padding:4px;background:#f6f3ec}
  td{border-left:2px solid #222;border-right:2px solid #222;vertical-align:top;padding:0;height:270px}
  tr.end td{border-bottom:2px solid #222}
  .cut{width:62px;text-align:center}.cut .no{display:inline-block;margin-top:10px;width:40px;height:40px;line-height:42px;border:2px solid #222;border-radius:50%;font:700 22px Kalam}
  .pic{padding:8px 10px}.fr{position:relative;width:448px;height:252px;border:3px solid #111;box-sizing:content-box;overflow:visible}
  .fr canvas{width:448px;height:252px;display:block}
  .tag{position:absolute;left:6px;top:2px;color:#c8102e;font:700 26px Kalam}
  .move,.played{position:absolute;right:8px;top:4px;color:#c8102e;font:700 19px Kalam;font-style:normal;background:rgba(246,243,236,.85);padding:0 6px}
  .played{left:50%;right:auto;transform:translateX(-50%);border:2px solid #c8102e}
  .arrow{position:absolute;left:50%;bottom:-24px;transform:translateX(-50%);color:#c8102e;font:700 30px Kalam}
  .act,.dia{padding:10px 10px;font-size:16px;line-height:1.25}.act p,.dia p{margin:0 0 10px}
  .red{color:#c8102e;font-weight:700}.sfx{font-size:17px;font-weight:700;transform:rotate(-2deg)}
  .time{width:78px;text-align:center;vertical-align:bottom}.time span{display:block;margin-bottom:10px;font:700 22px Kalam}
  .foot{position:absolute;bottom:26px;left:60px;right:60px;display:flex;justify-content:space-between;font-size:20px}
</style></head><body>
<div class="bar">${esc(B.scene)} · ${hero} · <button onclick="setLook('pencil')">Pencil</button><button onclick="setLook('lit')">Lit</button></div>
${pages.map((p, i) => `<div class="page"><div class="head"><div><span class="scene">${esc(B.scene)}</span><span class="rev">${esc(B.rev || '')} · ${hero}</span></div><div class="title">${esc(B.title || '')}</div></div>
<table><colgroup><col style="width:56px"><col style="width:472px"><col><col style="width:190px"><col style="width:70px"></colgroup>
<tr><th>CUT</th><th>PICTURE</th><th>ACTION</th><th>DIALOGUE · SOUND</th><th>TIME</th></tr>${p.map(cell).join('')}</table>
<div class="foot"><span>${i + 1} / ${pages.length}</span><span>(${tc(total)})</span></div></div>`).join('')}
<script>
// the pencil: levels lifted out of the near-black, Sobel edges in graphite, the lifted tone as a light wash, on paper
function pencil(cv, im, css, rot) {
  const W = cv.width = 1152, H = cv.height = 648, g = cv.getContext('2d');
  const t = document.createElement('canvas'); t.width = W; t.height = H; const q = t.getContext('2d');
  q.filter = css || 'none'; if (rot) { q.translate(W / 2, H / 2); q.rotate(rot * Math.PI / 180); q.translate(-W / 2, -H / 2); } q.drawImage(im, 0, 0, W, H);
  const d = q.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
  const L0 = new Float32Array(W * H); for (let i = 0; i < W * H; i++) L0[i] = Math.pow((0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255, 0.38);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) { s += L0[yy * W + xx]; n++; } } L[y * W + x] = s / n; } // (a blur first: the fog's banding, lifted, drew rings)
  const o = g.createImageData(W, H), od = o.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, at = (dx, dy) => L[Math.min(H - 1, Math.max(0, y + dy)) * W + Math.min(W - 1, Math.max(0, x + dx))];
    const gx = -at(-1, -1) - 2 * at(-1, 0) - at(-1, 1) + at(1, -1) + 2 * at(1, 0) + at(1, 1), gy = -at(-1, -1) - 2 * at(0, -1) - at(1, -1) + at(-1, 1) + 2 * at(0, 1) + at(1, 1);
    const m = Math.hypot(gx, gy), e = Math.min(1, Math.max(0, (m - 0.06) / 0.22)), wash = Math.max(0, 0.5 - L[i]) * 0.12, n = 0.03 * Math.sin(x * 12.9898 + y * 78.233) * 0.5;
    const v = 1 - Math.min(1, e * 0.9 + wash + n);
    od[i * 4] = 246 * v + 30 * (1 - v); od[i * 4 + 1] = 243 * v + 30 * (1 - v); od[i * 4 + 2] = 236 * v + 34 * (1 - v); od[i * 4 + 3] = 255;
  }
  g.putImageData(o, 0, 0);
}
function lit(cv, im, css, rot) { const W = cv.width = 1152, H = cv.height = 648, g = cv.getContext('2d'); g.filter = css || 'none'; if (rot) { g.translate(W / 2, H / 2); g.rotate(rot * Math.PI / 180); g.translate(-W / 2, -H / 2); } g.drawImage(im, 0, 0, W, H); }
const ims = new Map();
async function setLook(k) {
  for (const cv of document.querySelectorAll('canvas[data-src]')) {
    let im = ims.get(cv); if (!im) { im = new Image(); im.src = cv.dataset.src; await im.decode(); ims.set(cv, im); }
    (k === 'lit' || cv.dataset.lit === '1' ? lit : pencil)(cv, im, cv.dataset.css, +cv.dataset.rot); // (a cut marked lit stays lit: the title is the present, not a memory)
  }
  window.__look = k;
}
window.__ready = document.fonts.ready.then(() => setLook('pencil'));
</script></body></html>`;
const out = path.join(SHOTS, `board_${name}.html`); fs.writeFileSync(out, html);

// the pages as PNGs, in each look
const pw = playwright(); // (through dev/headless.mjs: queued, muted, headless, out of the Dock, backstage while the user plays)
const br = await pw.chromium.launch({ headless: true, args: ['--disable-features=AudioServiceOutOfProcess'] }), pg = await br.newPage({ viewport: { width: 1300, height: 1800 } });
await pg.goto('file://' + out); await pg.evaluate(() => window.__ready);
const made = [];
for (const k of looks) {
  await pg.evaluate((k) => setLook(k), k);
  const els = await pg.$$('.page');
  for (let i = 0; i < els.length; i++) { const f = path.join(SHOTS, `board_${name}_${k}_p${i + 1}.png`); await els[i].screenshot({ path: f }); made.push(path.relative(ROOT, f)); }
}
await br.close();
console.log(JSON.stringify({ sheet: path.relative(ROOT, out), pages: made, cuts: B.cuts.length, total: tc(total) }, null, 1));
