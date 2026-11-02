#!/usr/bin/env node
// The looks a flashback could take (CS-030, the user, 2026-10-12: the pencil board "looks way better unlit ... maybe should be our
// go to look for all flashbacks?"; "I like the idea of things growing alongside the art style, Iam a huge fan of Prncess Kaguya"):
// one frame from each memory (dev/scenarios/board-ages.js) in each look, then the strip where the drawing grows up with the child.
// Drawn after the fact from the beauty frame, as the board's pencil is: a sketch of the idea, not the in-game pass (which has to trace
// the shapes, not the light, or its lines swim in motion).
//   node dev/tools/styles.mjs [--hero vee] [--skip-render]   →  dev/shots/styles.html and dev/shots/styles_p1.png, styles_p2.png
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { playwright } from '../headless.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SHOTS = path.join(ROOT, 'dev', 'shots');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, hero = opt('--hero', 'clyde');
if (!args.includes('--skip-render')) {
  const r = spawnSync('node', [path.join(ROOT, 'dev/tools/run.mjs'), path.join(ROOT, 'dev/scenarios/board-ages.js'), '--arg', 'hero=' + hero], { encoding: 'utf8', cwd: ROOT });
  if (!/"errs": \[\]/.test(r.stdout)) { console.error('the frames failed:', r.stdout.slice(0, 1500)); process.exit(1); }
}
const MEM = [['birth', 'Birth'], ['steps', 'First steps'], ['vending', 'Ages 6-8'], ['robot', 'Age 14 · the robot'], ['walk', 'Ages 18-19'], ['proposal', 'The proposal'], ['wedding', 'The wedding']];
const LOOKS = [['graphite', 'A · Graphite'], ['sumi', 'B · Sumi-e ink'], ['kaguya', 'C · Kaguya: charcoal + wash'], ['blueprint', 'D · Blueprint'], ['chalk', 'E · Chalk on black'], ['lit', 'The game today']];
// the drawing grows up: each age its own hand, landing in the present at the chapel doors
const GROW = [['birth', 'birth', 'a blank sheet drawing itself in'], ['steps', 'crayon', 'crayon, a toddler\'s scrawl'], ['vending', 'graphite', 'loose pencil'], ['robot', 'kaguyaWild', 'charcoal, frantic in the fight'],
  ['walk', 'kaguya', 'charcoal and wash, calm'], ['proposal', 'kaguyaWarm', 'more colour in the wash'], ['wedding', 'inked', 'nearly the game: ink over light']];
const src = Object.fromEntries(MEM.map(([id]) => [id, 'data:image/png;base64,' + fs.readFileSync(path.join(SHOTS, `ages_${hero}_${id}.png`)).toString('base64')]));

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Flashback looks</title>
<link href="https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&family=Zen+Kaku+Gothic+New:wght@700;900&display=swap" rel="stylesheet">
<style>body{margin:0;background:#c9c4b8;font-family:Kalam,cursive;color:#222}
.page{width:1960px;margin:24px auto;background:#f6f3ec;padding:40px 44px 50px;box-sizing:border-box;box-shadow:0 4px 24px rgba(0,0,0,.25)}
h1{font:900 38px 'Zen Kaku Gothic New',sans-serif;margin:0 0 4px}.sub{font-size:19px;margin:0 0 18px;color:#555}
table{border-collapse:collapse}th{font:700 15px 'Zen Kaku Gothic New',sans-serif;letter-spacing:.08em;padding:6px 4px;text-align:left}
td{padding:5px}td.l{font:700 18px Kalam;width:120px;vertical-align:middle}canvas{width:284px;height:160px;display:block;border:2px solid #222}
.grow td{vertical-align:top}.grow canvas{width:400px;height:225px}.cap{font-size:17px;width:400px;margin-top:4px;margin-bottom:14px}.arrow{font:700 30px Kalam;color:#c8102e;vertical-align:middle;padding:0 2px}
.red{color:#c8102e}</style></head><body>
<div class="page" id="p1"><h1>FLASHBACK LOOKS · one frame of each memory</h1><p class="sub">${hero} · drawn from the game's frames after the fact; the in-game pass would trace the shapes themselves</p>
<table><tr><th></th>${LOOKS.map(([, n]) => `<th>${n}</th>`).join('')}</tr>
${MEM.map(([id, n]) => `<tr><td class="l">${n}</td>${LOOKS.map(([k]) => `<td><canvas data-id="${id}" data-look="${k}"></canvas></td>`).join('')}</tr>`).join('')}</table></div>
<div class="page" id="p2"><h1>THE DRAWING GROWS UP</h1><p class="sub">each age its own hand; at 23:57 at the chapel doors it lands in the present's darkness</p>
<table class="grow">${[GROW.slice(0, 4), [...GROW.slice(4), ['proposal', 'lit', 'then the game\'s own look: black, tiny lights']]].map((row, ri) => `<tr>${row.map(([id, k, c], i) => `<td><canvas data-id="${id}" data-look="${k}"></canvas><div class="cap"><b>${k === 'lit' ? 'The present' : MEM.find((m) => m[0] === id)[1]}</b> · ${c}</div></td>${i < row.length - 1 || ri === 0 ? '<td class="arrow">→</td>' : ''}`).join('')}</tr>`).join('')}</table>
<p class="sub red" style="margin-top:22px">The robot at 14 is the first parry: on paper there is no light to cut, so the paper itself goes black for the beat (your call: rule 1, one parry, one look).</p></div>
<script>
const SRC = ${JSON.stringify(src)};
const W = 600, H = 338;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function base(im) { // lifted luminance (blurred: the fog's banding drew rings), its edges, the lifted colour
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, N = W * H, L0 = new Float32Array(N), L = new Float32Array(N), E = new Float32Array(N), C = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { L0[i] = Math.pow((0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255, 0.38); for (let k = 0; k < 3; k++) C[i * 3 + k] = Math.pow(d[i * 4 + k] / 255, 0.45); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) { s += L0[yy * W + xx]; n++; } } L[y * W + x] = s / n; }
  const at = (x, y) => L[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1), gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
    E[y * W + x] = sm(0.06, 0.28, Math.hypot(gx, gy)); }
  const CB = new Float32Array(N * 3), R = 5; // (the colour blurred: a wash bleeds past its line)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0, b2 = 0, c2 = 0, n = 0; for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) { const k = (yy * W + xx) * 4; a += d[k]; b2 += d[k + 1]; c2 += d[k + 2]; n++; } } const i = (y * W + x) * 3; CB[i] = a / n / 255; CB[i + 1] = b2 / n / 255; CB[i + 2] = c2 / n / 255; }
  return { L, E, C, CB, d };
}
function dilate(E, r) { const o = new Float32Array(E.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r + 0.5) continue; const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) m = Math.max(m, E[yy * W + xx]); } o[y * W + x] = m; } return o; }
function warp(E, amp, f) { const o = new Float32Array(E.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const xx = Math.round(x + amp * (vnoise(x * f, y * f) - 0.5) * 2), yy = Math.round(y + amp * (vnoise(x * f + 9, y * f + 3) - 0.5) * 2); o[y * W + x] = xx >= 0 && xx < W && yy >= 0 && yy < H ? E[yy * W + xx] : 0; } return o; }
const PAPER = [246, 243, 236];
function paint(cv, B, look) {
  cv.width = W; cv.height = H; const g = cv.getContext('2d'), o = g.createImageData(W, H), od = o.data, { L, C } = B; let E = B.E;
  if (look === 'sumi') E = dilate(E, 2); if (look === 'kaguyaWild') E = dilate(warp(E, 3, 0.08), 1); else if (look.startsWith('kaguya')) E = warp(E, 1.2, 0.08);
  if (look === 'crayon') E = dilate(warp(E, 3.5, 0.05), 2); if (look === 'chalk' || look === 'blueprint') E = dilate(E, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, e = E[i], l = L[i], grain = hash(x, y), lo = vnoise(x / 9, y / 9), cr = C[i * 3], cg = C[i * 3 + 1], cb = C[i * 3 + 2];
    const fade = sm(0, 0.22, Math.min(x / W, 1 - x / W, y / H, 1 - y / H) + 0.08 * (vnoise(x / 40, y / 40) - 0.5)); // (the edges dissolve into paper, Kaguya's way)
    let r = PAPER[0], gg = PAPER[1], b = PAPER[2];
    const ink = (a, ir, ig, ib) => { r = r * (1 - a) + ir * a; gg = gg * (1 - a) + ig * a; b = b * (1 - a) + ib * a; };
    if (look === 'lit') { const k = i * 4; r = B.d[k]; gg = B.d[k + 1]; b = B.d[k + 2]; }
    else if (look === 'graphite') { ink(Math.min(1, e * 0.85 + Math.max(0, 0.5 - l) * 0.12 + 0.03 * (grain - 0.5)), 30, 30, 34); }
    else if (look === 'birth') { const shown = sm(0.35, 0.6, lo); ink(Math.min(1, e * 0.7 * shown), 70, 70, 76); }
    else if (look === 'sumi') { r = 239; gg = 233; b = 220; const wash = Math.floor(Math.max(0, 0.62 - l) * 6) / 6; ink(wash * 0.5 * (0.8 + 0.2 * lo), 40, 38, 36); ink(Math.min(1, e * (0.75 + 0.25 * lo)), 16, 15, 14); }
    else if (look.startsWith('kaguya')) { // Kaguya: a thin charcoal line, broken, much white; colour only where there's light, in pale pools; the edges unfinished
      const f2 = sm(0.0, 0.3, Math.min(x / W, 1 - x / W, y / H, 1 - y / H) + 0.14 * (vnoise(x / 30, y / 30) - 0.5)), k3 = i * 3;
      const br = Math.max(B.CB[k3], B.CB[k3 + 1], B.CB[k3 + 2]), sat = look === 'kaguyaWarm' ? 1 : 0.75;
      const pool = sm(0.03, 0.3, br) * (0.6 + 0.4 * lo) * f2 * (look === 'kaguyaWarm' ? 0.75 : 0.55);
      const hr = B.CB[k3] / (br + 1e-3), hg = B.CB[k3 + 1] / (br + 1e-3), hb = B.CB[k3 + 2] / (br + 1e-3);
      ink(pool, 255 * (0.55 + 0.45 * hr * sat), 255 * (0.55 + 0.45 * hg * sat), 255 * (0.55 + 0.45 * hb * sat));
      ink(sm(0.15, 0.6, 1 - l) * 0.07 * f2, 90, 100, 120);
      const broken = look === 'kaguyaWild' ? 0.45 + 0.55 * grain : sm(0.25, 0.6, vnoise(x / 5, y / 5)) * 0.8 + 0.2;
      ink(Math.min(1, e * broken * (0.25 + 0.75 * f2) * (look === 'kaguyaWild' ? 1 : 0.8)), 44, 38, 34);
    }
    else if (look === 'crayon') { r = 248; gg = 244; b = 232; const wax = grain > 0.35 ? 1 : 0.3; const hue = cr > cb ? [214, 92, 40] : [40, 70, 170]; ink(Math.min(1, e * wax), hue[0], hue[1], hue[2]); }
    else if (look === 'blueprint') { r = 18; gg = 52; b = 98; const grid = (x % 24 === 0 || y % 24 === 0) ? 0.12 : 0; ink(grid, 170, 205, 240); ink(Math.min(1, e * 0.95), 220, 238, 255); }
    else if (look === 'chalk') { r = 12; gg = 12; b = 13; ink(Math.max(0, 0.5 - l) * 0 + l * 0.06, 200, 200, 200); ink(Math.min(1, e * (grain > 0.25 ? 0.95 : 0.35)), 236, 232, 223); }
    else if (look === 'inked') { const k = i * 4; r = B.d[k] * 0.7 + 246 * 0.3; gg = B.d[k + 1] * 0.7 + 243 * 0.3; b = B.d[k + 2] * 0.7 + 236 * 0.3; ink(Math.min(1, e * 0.95), 34, 28, 24); }
    od[i * 4] = r; od[i * 4 + 1] = gg; od[i * 4 + 2] = b; od[i * 4 + 3] = 255;
  }
  g.putImageData(o, 0, 0);
}
window.__ready = (async () => { await document.fonts.ready; const bases = {};
  for (const [id, s] of Object.entries(SRC)) { const im = new Image(); im.src = s; await im.decode(); bases[id] = base(im); }
  for (const cv of document.querySelectorAll('canvas[data-id]')) paint(cv, bases[cv.dataset.id], cv.dataset.look); })();
</script></body></html>`;
const out = path.join(SHOTS, 'styles.html'); fs.writeFileSync(out, html);
const pw = playwright(); // (through dev/headless.mjs: queued, muted, headless, out of the Dock, backstage while the user plays)
const br = await pw.chromium.launch({ headless: true, args: ['--disable-features=AudioServiceOutOfProcess'] }), pg = await br.newPage({ viewport: { width: 2000, height: 1600 } });
await pg.goto('file://' + out); await pg.evaluate(() => window.__ready);
const made = []; for (const id of ['p1', 'p2']) { const f = path.join(SHOTS, `styles_${id}.png`); await (await pg.$('#' + id)).screenshot({ path: f }); made.push(path.relative(ROOT, f)); }
await br.close(); console.log(JSON.stringify({ sheet: path.relative(ROOT, out), pages: made }, null, 1));
