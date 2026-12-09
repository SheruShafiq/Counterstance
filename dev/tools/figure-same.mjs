// Dev-only: is the hero's figure the same, buffer for buffer? (2026-12-09, the figure's CPU pass.) Real GPU.
//   node dev/tools/figure-same.mjs <out.json> [--mine js/a.js,...]   env BASE=<commit> serves MINE from that commit, MINEDIR=<dir> from <dir>
// Loads #playground/1 (other sessions' dirty js from HEAD), turns the worker threads off (the same kernels on the main thread, so the cloth
// is the same run to run), seeds Math.random, then steps the game by hand at 60 Hz through a fixed input script (stand, walk, run, sprint,
// jump, dash, charged jump, land) and, every frame, hashes every vertex buffer drawn under Player.fig (positions, normals, all attributes
// whose version moved) and each visible mesh's world matrix. Two runs of the same build give the same hashes; compare two outputs with
// node dev/tools/figure-same.mjs --cmp a.json b.json.
import { open, ROOT } from '../headless.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
if (argv[0] === '--cmp') {
  const a = JSON.parse(fs.readFileSync(argv[1])), b = JSON.parse(fs.readFileSync(argv[2])); let d = 0, first = -1;
  if (Array.isArray(a[0])) { // sums: the largest difference of each checksum over all frames and meshes (and where), against a noise file pair if given
    const md = (x, y) => { let m = [0, 0, 0, 0], w = [null, null, null, null], shape = 0; for (let f = 0; f < Math.min(x.length, y.length); f++) { if (x[f].length !== y[f].length) { shape++; continue; } for (let i = 0; i < x[f].length; i++) { const p = x[f][i], q = y[f][i]; if (!p !== !q) { shape++; continue; } if (!p) continue; for (let k = 0; k < 4; k++) { const dd = Math.abs(p[k] - q[k]); if (dd > m[k]) { m[k] = dd; w[k] = [f, i]; } } } } return { m, w, shape, frames: [x.length, y.length] }; };
    const r = md(a, b); console.log('max |diff| [pos sum, pos weighted, normal weighted, matrix]', r.m.map((x) => x.toExponential(2)).join(' '), 'at', JSON.stringify(r.w), 'shape mismatches', r.shape, 'frames', r.frames);
    if (argv[3]) { const n = md(JSON.parse(fs.readFileSync(argv[3])), JSON.parse(fs.readFileSync(argv[4]))); console.log('noise   [same build twice]                ', n.m.map((x) => x.toExponential(2)).join(' '), 'shape mismatches', n.shape);
      const ok = !r.shape && r.m.every((x, k) => x <= Math.max(n.m[k] * 1.0, 0)); console.log(ok ? 'INSIDE the noise' : 'OUTSIDE the noise'); process.exit(ok ? 0 : 1); }
    process.exit(0); }
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { d++; if (first < 0) first = i; }
  console.log(`frames ${a.length} / ${b.length}, differing ${d}${first >= 0 ? ' (first ' + first + ')' : ''}`); process.exit(d ? 1 : 0);
}
const OUT = argv[0], MINE = opt('mine') ? opt('mine').split(',') : fs.readdirSync(path.join(ROOT, 'js')).filter((f) => /^(dress.*|manpu)\.js$/.test(f)).map((f) => 'js/' + f);
const H = await open({ path: '/#playground/1', seed: 77, w: 640, h: 360, gpu: true, wait: false }); const { page } = H;
const dirty = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: ROOT }).toString().split('\n').filter((f) => /^js\/.*\.js$/.test(f));
const body = new Map(); for (const f of dirty) if (!MINE.includes(f)) body.set(f, execFileSync('git', ['show', 'HEAD:' + f], { cwd: ROOT, maxBuffer: 3e7 }));
if (process.env.BASE) for (const f of MINE) body.set(f, execFileSync('git', ['show', `${process.env.BASE}:${f}`], { cwd: ROOT, maxBuffer: 3e7 }));
if (process.env.MINEDIR) for (const f of MINE) { const q = path.resolve(ROOT, process.env.MINEDIR, f); body.set(f, fs.existsSync(q) ? fs.readFileSync(q) : execFileSync('git', ['show', 'HEAD:' + f], { cwd: ROOT, maxBuffer: 3e7 })); }
await page.route((u) => body.has(new URL(u).pathname.slice(1)), (r) => r.fulfill({ body: body.get(new URL(r.request().url()).pathname.slice(1)), contentType: 'text/javascript' }));
await page.reload();
await page.waitForFunction(() => window.WGPU?.ready && typeof Game !== 'undefined' && Game.state === 'play' && typeof Loading !== 'undefined' && !Loading.busy && document.getElementById('loadveil').hidden, null, { timeout: 180000 });
if (process.env.SUMS) await page.evaluate(() => { window.__sums = true; });
if (process.env.PER) await page.evaluate((d) => { window.__perMesh = true; if (d) window.__dump = d.split(',').map(Number); }, process.env.DUMP || '');
const hashes = await page.evaluate(() => {
  Settings.set('workers', false);
  Game.frame = () => {}; Time.real = 12; Time.game = 12; let seed = 8463; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  FX.ember = () => ({}); Game.startPlayground(1); Player.setHero('vee', true);
  const key = (a, d) => { const c = Input.binds.kb[a]; if (d) { Input.keys.add(c); Input.down(a); } else { Input.keys.delete(c); Input.up(a); } };
  const step = () => { Game.tick(1 / 60); Player.render(); HeroFigure.finishAll(); R.render && R.render(); };
  const h32 = (u, h) => { for (let k = 0; k < u.length; k++) { h ^= u[k]; h = Math.imul(h, 16777619) >>> 0; } return h; };
  const hashFig = (per) => { let h = 0x811c9dc5, idx = 0; const L = []; const f = Player.fig, root = f.group || f.g; root.updateMatrixWorld(true);
    root.traverse((o) => { if (!o.isMesh && !o.isSprite && !o.isLine && !o.isPoints) return; let v = o.visible, p = o.parent; while (v && p) { v = p.visible; p = p.parent; } h = Math.imul(h ^ (v ? 1 : 2), 16777619) >>> 0; if (!v) return;
      h = h32(new Uint32Array(new Float32Array(o.matrixWorld.elements).buffer), h); const g = o.geometry; if (!g) return;
      for (const n in g.attributes) { const a = g.attributes[n], arr = a.array; if (!arr || !arr.buffer) continue; h = h32(new Uint32Array(arr.buffer, arr.byteOffset, arr.byteLength >> 2), h); }
      if (g.drawRange) h = h32([g.drawRange.start | 0, Math.min(g.drawRange.count, 1e9) | 0], h); if (per) { L.push((idx++) + ':' + (o.name || o.type) + ':' + (g.attributes.position ? g.attributes.position.count : 0) + ':' + h.toString(16)); h = 0x811c9dc5; } }); return per ? L : h.toString(16); };
  const sums = () => { const L = []; (Player.fig.group || Player.fig.g).traverse((o) => { if (!o.isMesh && !o.isSprite && !o.isLine && !o.isPoints) return; let v = o.visible, p = o.parent; while (v && p) { v = p.visible; p = p.parent; } if (!v || !o.geometry) { L.push(null); return; }
    const P = o.geometry.attributes.position?.array, N = o.geometry.attributes.normal?.array; let a = 0, b = 0, c = 0; if (P) for (let k = 0; k < P.length; k++) { a += P[k]; b += P[k] * ((k % 13) + 1); } if (N) for (let k = 0; k < N.length; k++) c += N[k] * ((k % 7) + 1); const e = o.matrixWorld.elements; L.push([a, b, c, e[12] + e[13] * 3 + e[14] * 7 + e[0] + e[5] + e[10]]); }); return L; };
  const plan = (f) => ({ walk: f >= 60 && f < 160, fwd: f >= 60 && f < 520, dash: f === 300 || f === 301 || (f >= 360 && f < 460), jump: f === 560 || f === 561 || (f >= 640 && f < 700) });
  const KEYS = ['fwd', 'walk', 'dash', 'jump']; const out = []; const held = {};
  for (let i = 0; i < 40; i++) step(); if (window.__perMesh) { if (window.__dump) { const D = {}; let i = 0; (Player.fig.group || Player.fig.g).traverse((o) => { if (!o.isMesh && !o.isSprite && !o.isLine && !o.isPoints) return; let v = o.visible, p = o.parent; while (v && p) { v = p.visible; p = p.parent; } if (!v) return; if (window.__dump.includes(i)) { D[i] = {}; for (const n in o.geometry.attributes) D[i][n] = Array.from(o.geometry.attributes[n].array); } i++; }); return D; } return hashFig(true); }
  for (let f = 0; f < 820; f++) { const w = plan(f); for (const k of KEYS) if (!!w[k] !== !!held[k]) { key(k, !!w[k]); held[k] = !!w[k]; } step(); out.push(window.__sums ? sums() : hashFig()); }
  return out;
});
fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(hashes));
console.log('frames', hashes.length, 'distinct', new Set(hashes).size, 'errs', H.errs.slice(0, 3)); await H.close(); process.exit(0);
