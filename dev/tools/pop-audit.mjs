#!/usr/bin/env node
// Dev-only: jarring frames in a film (dev/film/move.js's data.json): for each joint, its motion relative to the body's root, and the frames
// where its speed changes more in one frame than a body's limb can (a pop: a blend that snaps, a layer handing back, a pose swapped), and
// the weapon's direction turning faster than a wrist (the user, 2026-11-26: "random very jarring movements"). Strikes are fast on purpose:
// a flagged frame on a clip's contact is read, not fixed.
//   node dev/tools/pop-audit.mjs <data.json> [--acc 120] [--turn 900]   (m/s² at a joint; °/s of the weapon against the forearm)
import fs from 'fs';
const a = process.argv.slice(2), opt = (k, d) => (a.includes(k) ? +a[a.indexOf(k) + 1] : d);
const D = JSON.parse(fs.readFileSync(a[0], 'utf8')), F = D.frames, dt = 1 / D.fps, ACC = opt('--acc', 120), TURN = opt('--turn', 900);
const J = ['head', 'neck', 'hip', 'haR', 'haL', 'elR', 'elL', 'ftR', 'ftL', 'bd'].filter((k) => F[0].tracks[k]);
const rel = (f, k) => { const p = f.tracks[k], r = f.tracks.root; return [p[0] - r[0], p[1] - r[1], p[2] - r[2]]; };
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], L = (p) => Math.hypot(...p);
const ang = (p, q) => Math.acos(Math.max(-1, Math.min(1, (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / (L(p) * L(q) || 1)))) * 180 / Math.PI;
const out = [];
for (let i = 2; i < F.length; i++) {
  const hits = [];
  for (const k of J) { const v1 = sub(rel(F[i], k), rel(F[i - 1], k)).map((x) => x / dt), v0 = sub(rel(F[i - 1], k), rel(F[i - 2], k)).map((x) => x / dt), acc = L(sub(v1, v0)) / dt; if (acc > ACC) hits.push(`${k} ${acc.toFixed(0)}`); }
  if (F[i].tracks.bd && F[i].tracks.elR) { const w = (f) => sub(f.tracks.bd, f.tracks.haR), fa = (f) => sub(f.tracks.haR, f.tracks.elR); const r = Math.abs(ang(fa(F[i]), w(F[i])) - ang(fa(F[i - 1]), w(F[i - 1]))) / dt; if (r > TURN) hits.push(`wrist ${r.toFixed(0)}°/s`); }
  if (F[i].tracks.yw) { const y = Math.abs(F[i].tracks.yw[0] - F[i - 1].tracks.yw[0]); const yy = Math.min(y, Math.abs(y - 2 * Math.PI)) * 180 / Math.PI / dt; if (yy > 720) hits.push(`facing ${yy.toFixed(0)}°/s`); }
  if (hits.length) out.push(`f${String(F[i].i).padStart(3, '0')} ${F[i].label.slice(0, 34).padEnd(34)} ${hits.join(' · ')}`);
}
console.log(out.join('\n')); console.log(`${out.length} of ${F.length} frames with a pop (joint > ${ACC} m/s², wrist > ${TURN}°/s, facing > 720°/s)`);
