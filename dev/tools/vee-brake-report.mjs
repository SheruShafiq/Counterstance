// The brake's table from a dev/tools/vee-brake.mjs run: per take, did a brake start, its kind, the speed in, how far she slid, the peak
// deceleration, the hips' drop and the lean back, the hand down, the effects' counts, the scar's length, the heel sound's level and length,
// and the pose's floor checks (the lowest boot / suit / trouser vertex, the lowest hand, the head's up).
//   node dev/tools/vee-brake-report.mjs <dir> [take-prefix ...] [--frames take]
//   node dev/tools/vee-brake-report.mjs --pair <beforeDir> <afterDir> <outDir> take,take,...  (before | after mp4s side by side, 1x and 0.25x)
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const argv = process.argv.slice(2);
if (argv[0] === '--pair') {
  const [, A, B, O, list] = argv; fs.mkdirSync(O, { recursive: true });
  for (const t of list.split(',')) for (const cam of ['side', 'chase']) for (const sp of ['1x', '0.25x']) {
    const a = path.join(A, 'clips', `${t}_${cam}_${sp}.mp4`), b = path.join(B, 'clips', `${t}_${cam}_${sp}.mp4`); if (!fs.existsSync(a) || !fs.existsSync(b)) { console.log('missing', t, cam, sp); continue; }
    const o = path.join(O, `${t}_${cam}_${sp}.mp4`);
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', a, '-i', b, '-filter_complex', '[0:v]scale=960:-2[l];[1:v]scale=960:-2[r];[l][r]hstack=inputs=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', o]);
    console.log(o); }
  process.exit(0);
}
const dir = argv[0], fi = argv.indexOf('--frames'), only = argv.slice(1).filter((a, i, L) => !a.startsWith('--') && L[i - 1] !== '--frames');
const lv = (a) => { const [v, k = 0, I = 1, m = 0, g = 1, O = 0] = a; if (!(v > 0.05) || m === 1) return 0; const S = Math.min(1, Math.max(0, (I - 0.45) / 0.55)); return 0.45 * Math.pow(10, -2.5 * (1 - S) / 20) * (0.7 + 0.3 * k) * g * (1 + 0.35 * O); };
const sum = (L, f) => L.reduce((s, x) => s + f(x), 0), r = (x, n = 2) => x == null || !isFinite(x) ? '-' : (+x).toFixed(n);
if (fi >= 0) { const t = argv[fi + 1], L = JSON.parse(fs.readFileSync(path.join(dir, 'log', t + '.json'))).frames;
  console.log('f    state  speed  brake            hipY   lean°  haR   haL   shR   shL   knR   knL   boot   suit   trou   headUp  spark chips scar  heel');
  for (const s of L) { const b = s.brake, h = (s.snd || []).find((x) => x[0] === 'heelScrape');
    console.log(String(s.f).padEnd(4), s.state.padEnd(6), r(s.speed).padStart(6), (b ? `${b.k[0]} ${b.ph} I${r(b.I)} O${r(b.O)} hd${r(b.hd)}` : '').padEnd(24), r(s.hipY, 3), r(s.lean * 57.3, 1).padStart(6), r(s.haR), r(s.haL), r(s.shR), r(s.shL), r(s.knR), r(s.knL), r(s.bootLow, 3), r(s.suit, 3), r(s.trousers, 3), r(s.headUp), String(s.fx?.spark || 0).padStart(5), String(s.fx?.chips || 0).padStart(5), r(s.scar), h ? r(lv(h[1]), 3) : ''); }
  process.exit(0); }
const takes = fs.readdirSync(path.join(dir, 'log')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((t) => !only.length || only.some((o) => t.startsWith(o)));
const rows = [];
for (const t of takes) {
  const L = JSON.parse(fs.readFileSync(path.join(dir, 'log', t + '.json'))).frames;
  const i0 = L.findIndex((s) => s.brake), B = i0 >= 0 ? L.slice(i0).filter((s, i, A) => s.brake && !s.brake.rel && (i === 0 || A[i - 1].brake)) : [];
  // the jog's plain stop: its scuff (Impact line + hotScar) on a frame with no brake
  const jog = L.some((s) => !s.brake && (s.fx?.['Impact.line'] || 0) > 0 && s.speed < 7.3 && s.speed > 0.5);
  if (!B.length) { rows.push({ t, started: 'no', jog }); continue; }
  const b0 = B[0].brake, end = L.findIndex((s, i) => i > i0 && (!s.brake || s.brake.tz >= 0)); const skid = L.slice(i0, end < 0 ? L.length : end);
  const p0 = L[Math.max(0, i0 - 1)].root, p1 = skid.at(-1).root, slide = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  let aPk = 0; for (let i = Math.max(1, i0); i < (end < 0 ? L.length : end + 1); i++) aPk = Math.max(aPk, (L[i - 1].speed - L[i].speed) * 60);
  const stand = L.at(-1).hipY, hipMin = Math.min(...B.map((s) => s.hipY)), leanMin = Math.min(...B.map((s) => s.lean));
  const BL = L.slice(i0), heel = BL.flatMap((s) => (s.snd || []).filter((x) => x[0] === 'heelScrape').map((x) => lv(x[1]))), heelOn = heel.filter((x) => x > 0);
  const fx = (k) => sum(BL, (s) => s.fx?.[k] || 0);
  rows.push({ t, started: 'yes', kind: b0.k, vIn: b0.v0, I: b0.I, O: b0.O, Rb: Math.max(...B.map((s) => s.brake.R)), slide, aPk, hipDrop: stand - hipMin, lean: -leanMin * 57.3, hd: Math.max(...B.map((s) => s.brake.hd)),
    haMin: Math.min(...B.map((s) => Math.min(s.haR, s.haL))), spark: fx('spark'), chips: fx('chips'), dust: fx('toonDust') + fx('dust') + fx('lobe') , disc: fx('discharge'), scar: sum(BL, (s) => s.scar || 0),
    heelPk: Math.max(0, ...heel), heelT: heelOn.length / 60, boot: Math.min(...BL.map((s) => s.bootLow)), suit: Math.min(...BL.map((s) => Math.min(s.suit, s.trousers))), headUp: Math.min(...BL.map((s) => s.headUp)) });
}
console.log('take                 brake kind  vIn    I    O    R(bite) slide  aPk   hipDrop lean° hand(hd/min) spark chips dust disc scar  heelPk heelT  | boot   suit/trou headUp');
for (const q of rows) { if (q.started === 'no') { console.log(q.t.padEnd(20), 'no', q.jog ? '(the jog stop)' : ''); continue; }
  console.log(q.t.padEnd(20), 'yes  ', q.kind.padEnd(5), r(q.vIn, 1).padStart(5), r(q.I), r(q.O), r(q.Rb).padStart(6), r(q.slide).padStart(6), r(q.aPk, 0).padStart(5), r(q.hipDrop, 3).padStart(7), r(q.lean, 1).padStart(5), (r(q.hd) + '/' + r(q.haMin)).padStart(11),
    String(q.spark).padStart(5), String(q.chips).padStart(5), String(q.dust).padStart(4), String(q.disc).padStart(4), r(q.scar).padStart(5), r(q.heelPk, 3).padStart(6), r(q.heelT).padStart(5), ' |', r(q.boot, 3).padStart(6), r(q.suit, 3).padStart(6), r(q.headUp).padStart(6)); }
fs.writeFileSync(path.join(dir, 'table.json'), JSON.stringify(rows, null, 1));
