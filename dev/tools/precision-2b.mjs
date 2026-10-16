#!/usr/bin/env node
// How much does 2B's precision matter? (CS-238, 2026-10-16; the user: "we use that level of precision her model file has to offer in her
// animations, see how much of a difference it'll make"). Her loops (dev/tools/retarget-2b.mjs, through our rig) are split per channel
// into the smooth part, the first K harmonics of the loop (what a procedural gait made of a few sines carries: ours is), and the detail
// above it. Prints where the detail lives (per channel, and per joint as the body moves), and writes the smooth loop beside the full one
// (<id>-<hero>-smooth.json) for the A/B: the same motion, two precisions (Try options → Vee: 2B's precision).
//   node dev/tools/precision-2b.mjs 0006 [--k 2] [--hero vee]
import fs from 'node:fs';
import { R, solve } from './pose-lib.mjs';
import { FREE } from './pose-solve.mjs';

const args = process.argv.slice(2), id = args[0] || '0002', opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const K = +opt('--k', 2), hero = opt('--hero', 'vee'), file = `dev/refs/2b-rip/retarget/${id}-${hero}.json`;
const src = JSON.parse(fs.readFileSync(file, 'utf8')), F = src.frames, n = F.length - 1; // (the last frame is the first again: the loop closes)
const D2R = Math.PI / 180, b = R.BUILD[hero];
const smooth = F.map((f) => ({ ...f })), detail = {};
for (const c of FREE) {
  const x = F.slice(0, n).map((f) => f[c]), y = new Array(n).fill(0);
  for (let k = 0; k <= K; k++) {
    let re = 0, im = 0; for (let t = 0; t < n; t++) { const a = 2 * Math.PI * k * t / n; re += x[t] * Math.cos(a); im += x[t] * Math.sin(a); }
    const s = k === 0 ? 1 / n : 2 / n; for (let t = 0; t < n; t++) { const a = 2 * Math.PI * k * t / n; y[t] += s * (re * Math.cos(a) + im * Math.sin(a)); }
  }
  for (let t = 0; t <= n; t++) smooth[t][c] = +y[t % n].toFixed(5);
  const rms = Math.sqrt(x.reduce((a, v, t) => a + (v - y[t]) ** 2, 0) / n), tot = Math.sqrt(x.reduce((a, v) => a + (v - x.reduce((p, q) => p + q, 0) / n) ** 2, 0) / n);
  detail[c] = { rms: R.ANGLE_CH.has(c) ? rms / D2R : rms * 100, unit: R.ANGLE_CH.has(c) ? '°' : 'cm', share: tot ? rms / tot : 0 };
}
fs.writeFileSync(file.replace('.json', '-smooth.json'), JSON.stringify({ ...src, smoothK: K, frames: smooth }));
// what the eye sees: each joint's distance between the two versions, frame by frame
const JN = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'knR', 'knL', 'ftR', 'ftL'], jd = Object.fromEntries(JN.map((j) => [j, { rms: 0, max: 0, at: 0 }]));
for (let t = 0; t < n; t++) {
  const A = solve(Object.assign(R.basePose(), F[t]), b).J, B = solve(Object.assign(R.basePose(), smooth[t]), b).J;
  for (const j of JN) { const d = A[j].distanceTo(B[j]) * 100; jd[j].rms += d * d / n; if (d > jd[j].max) { jd[j].max = d; jd[j].at = t; } }
}
const top = Object.entries(detail).filter(([, v]) => v.share > 0.05).sort((a, b) => b[1].share - a[1].share).slice(0, 12);
console.log(`${src.id} on ${hero}, ${n} frames a loop; smooth = the first ${K} harmonics (written: ${file.replace('.json', '-smooth.json')})`);
console.log('detail above the smooth curve, per channel (rms, share of its motion):', top.map(([c, v]) => `${c} ${v.rms.toFixed(1)}${v.unit} ${Math.round(v.share * 100)}%`).join(', '));
console.log('what it moves on the body (cm, rms / worst @frame):', JN.map((j) => `${j} ${Math.sqrt(jd[j].rms).toFixed(1)}/${jd[j].max.toFixed(0)}@${jd[j].at}`).join(', '));
