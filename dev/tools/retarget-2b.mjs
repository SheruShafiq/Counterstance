#!/usr/bin/env node
// 2B's motion through our rig (CS-238, 2026-10-16; the user: "export 2B's run and sprint curves, retarget them onto our rig and draw her
// beside Vee in the live eye"). Reads the joints dev/tools/blender/export-joints.py wrote from the rip (study only, never shipped:
// dev/refs/2b-rip/README.md), scales them to the hero's legs, and solves each 60 Hz frame through the game's own rig (pose-solve.mjs):
// the hips, both hands, both feet and the chest's facing are goals, everything else stays near the hero's stance. Writes the channels a
// frame to dev/refs/2b-rip/retarget/<id>-<hero>.json, which dev/eye.js plays on the real body (Eye.puppet).
//   node dev/tools/retarget-2b.mjs 0002 [--hero vee]        prints each goal's worst miss and the shape in numbers
import fs from 'node:fs';
import { R } from './pose-lib.mjs';
import { solvePose, FREE } from './pose-solve.mjs';

const args = process.argv.slice(2), id = args[0] || '0002', hero = args.includes('--hero') ? args[args.indexOf('--hero') + 1] : 'vee';
const src = JSON.parse(fs.readFileSync(`dev/refs/2b-rip/joints/${id}.json`, 'utf8')), F = src.frames, b = R.BUILD[hero];
// her world (z up, facing -Y, her right is -X) → body terms (r, f, u)
const bt = (v) => [-v[0], -v[1], v[2]], sub = (a, c) => a.map((x, i) => x - c[i]), len = (a) => Math.hypot(...a), D2R = Math.PI / 180;
// the hero at stance: the leg's length and the foot joint's height over the ground
const J0 = R.newJoints(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose: R.copyPose(R.A.STANCE) } }, J0);
const legH = J0.hpR.distanceTo(J0.knR) + J0.knR.distanceTo(J0.ftR), ftH = Math.min(J0.ftR.y, J0.ftL.y);
const f0 = F[0], leg2 = len(sub(f0.hpR, f0.knR)) + len(sub(f0.knR, f0.ftR)), s = legH / leg2;
// her ground: the lowest the ankle comes in the loop (she runs in heels: the ankle never reaches the floor)
const g2 = Math.min(...F.flatMap((f) => [f.ftR[2], f.ftL[2]]));
// the root: her travel taken out as a straight line through the loop (the sprint carries root motion, ~5 m a loop), the sway kept
const n = F.length, fit = (k) => { const m = (n - 1) / 2, mean = F.reduce((a, f) => a + f.hip[k], 0) / n; let sxy = 0, sxx = 0; F.forEach((f, i) => { sxy += (i - m) * (f.hip[k] - mean); sxx += (i - m) ** 2; }); const sl = sxy / sxx; return (i) => mean + sl * (i - m); };
const fx = fit(0), fy = fit(1), speed = Math.hypot(fx(1) - fx(0), fy(1) - fy(0)) * src.hz;
let fi = 0; const T = (v) => { const [r, f, u] = bt([v[0] - fx(fi), v[1] - fy(fi), v[2]]); return [r * s, f * s, (u - g2) * s + ftH]; };
const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], norm = (a) => { const l = len(a) || 1; return a.map((x) => x / l); };
let prev = null; const out = [], worst = {};
for (const [i, fr] of F.entries()) {
  fi = i;
  const p = Object.fromEntries(Object.entries(fr).filter(([k]) => !k.startsWith('head')).map(([k, v]) => [k, T(v)]));
  // the chest's facing: square to the shoulders, along the spine's lean (right × up = forward in r,f,u)
  // (the rig's chest facing is level, J.cF; the lean is its own channel: the spine's tilt from the hips to the neck, forward +, measured
  // in the plane of that facing and set outright)
  const across = sub(p.shL, p.shR), chest = norm([across[1], -across[0], 0]), sp = sub(p.neck, p.hip);
  const lean = Math.atan2(sp[0] * chest[0] + sp[1] * chest[1], sp[2]) / D2R;
  const goals = [{ hip: p.hip, w: 2 }, { hand: 'R', at: p.haR }, { hand: 'L', at: p.haL }, { foot: 'R', at: p.ftR, w: 2 }, { foot: 'L', at: p.ftL, w: 2 }, { chest, w: 0.6 }];
  // warm from the last frame, and fresh from the stance too: the better of the two (a warm start can sit in the last frame's valley)
  const tries = [solvePose({ build: b, goals, ch: { lean }, prior: 'STANCE', start: prev, free: FREE, iters: 40 })];
  if (prev) tries.push(solvePose({ build: b, goals, ch: { lean }, prior: 'STANCE', free: FREE, iters: 80 }));
  const r = tries.sort((x, y) => x.cost - y.cost)[0];
  prev = r.pose; out.push(Object.fromEntries(R.CHANNELS.map((c) => [c, +r.pose[c].toFixed(5)])));
  if (process.env.DBG) console.log(out.length - 1, r.misses.join(' | '));
  r.misses.forEach((m, i) => { const v = parseFloat(m.match(/([\d.]+)/g).pop()); const k = m.replace(/[\d.]+.*$/, '').trim(); worst[k] = Math.max(worst[k] || 0, v); });
}
fs.mkdirSync('dev/refs/2b-rip/retarget', { recursive: true });
const file = `dev/refs/2b-rip/retarget/${id}-${hero}.json`;
fs.writeFileSync(file, JSON.stringify({ id: src.id, hero, hz: 60, scale: +s.toFixed(3), speed: +(speed * s).toFixed(2), frames: out }));
const leanDeg = out.map((p) => p.lean / D2R), hipU = F.map((f, i) => { fi = i; return T(f.hip)[2]; });
console.log(`${file}: ${out.length} frames, her legs scaled ×${s.toFixed(3)} to ${hero}'s; her ground speed ${speed.toFixed(2)} m/s, ${(speed * s).toFixed(2)} at ${hero}'s size`);
console.log('worst miss per goal:', Object.entries(worst).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(`lean ${Math.min(...leanDeg).toFixed(0)}..${Math.max(...leanDeg).toFixed(0)}°, hips ${Math.min(...hipU).toFixed(2)}..${Math.max(...hipU).toFixed(2)} m (stance ${J0.hip.y.toFixed(2)})`);
