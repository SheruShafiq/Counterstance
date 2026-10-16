#!/usr/bin/env node
// 2B's motion through our rig (CS-238, 2026-10-16; the user: "export 2B's run and sprint curves, retarget them onto our rig and draw her
// beside Vee in the live eye"). Reads the joints dev/tools/blender/export-joints.py wrote from the rip (study only, never shipped:
// dev/refs/2b-rip/README.md), scales them to the hero's legs, and solves each 60 Hz frame through the game's own rig (pose-solve.mjs):
// the hips, both hands, elbows and feet are goals, the lean, roll and turns hers, measured, everything else stays near the hero's stance. Writes the channels a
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
for (let lap = 0; lap < 2; lap++) for (const [i, fr] of F.entries()) {
  fi = i; if (lap === 0 && i === 0) out.length = 0;
  const p = Object.fromEntries(Object.entries(fr).filter(([k]) => !k.startsWith('head')).map(([k, v]) => [k, T(v)]));
  // the chest's facing: square to the shoulders, along the spine's lean (right × up = forward in r,f,u)
  // (the rig's chest facing is level, J.cF; the lean is its own channel: the spine's tilt from the hips to the neck, forward +, measured
  // in the plane of that facing and set outright)
  const across = sub(p.shL, p.shR), chest = norm([across[1], -across[0], 0]), sp = sub(p.neck, p.hip);
  const lean = Math.atan2(sp[0] * chest[0] + sp[1] * chest[1], sp[2]) / D2R, roll = Math.atan2(sp[0] * chest[1] - sp[1] * chest[0], sp[2]) / D2R;
  // (our torso is one straight piece, lean + cLean: left free, the solve bent the chest back up to -65° to reach her hands and stood her
  // upright in the sprint's flight; so the whole tilt is hers, measured, and cLean stays 0)
  // the turns, hers too: the hips' from the hip line, the chest's from the shoulders (yaw + = to the right; the chest's turn rides on the
  // hips', rig.js). Left to the solve, yaw and cYaw traded against each other and hopped up to 62° in a frame
  const turn = (l, r) => Math.atan2(-(l[1] - r[1]), -(l[0] - r[0])) / D2R, tp = turn(p.hpL, p.hpR), tc = turn(p.shL, p.shR);
  const ch = { lean, cLean: 0, roll, yaw: tp, cYaw: tc - tp };
  const goals = [{ hip: p.hip, w: 2 }, { hand: 'R', at: p.haR }, { hand: 'L', at: p.haL }, { foot: 'R', at: p.ftR, w: 2 }, { foot: 'L', at: p.ftL, w: 2 }, { elbow: 'R', at: p.elR, w: 0.5 }, { elbow: 'L', at: p.elL, w: 0.5 }];
  // warm from the last frame, and fresh from the stance too: the better of the two (a warm start can sit in the last frame's valley)
  // (continuity: each frame is pulled towards the last one, not the stance, so the solve can't hop between two answers frame to frame:
  // a 36° jump in cYaw in one 1/60 s spoils exactly the detail this file is for)
  let r = solvePose({ build: b, goals, ch, prior: prev || 'STANCE', start: prev, free: FREE, iters: prev ? 40 : 80 });
  // a frame the warm solve can't meet (the sprint's arm swinging through, 2 frames of 27): solved fresh too, the closer kept
  const off = (x) => Math.max(...x.misses.map((m) => parseFloat(m.match(/([\d.]+)/g).pop())));
  if (off(r) > 2) for (const st of [null, prev]) { const q = solvePose({ build: b, goals, ch, prior: 'STANCE', start: st, free: FREE, iters: 100 }); if (off(q) < off(r)) r = q; }
  prev = r.pose; if (lap === 0) continue;
  out.push(Object.fromEntries(R.CHANNELS.map((c) => [c, +r.pose[c].toFixed(5)])));
  if (process.env.DBG) console.log(out.length - 1, r.misses.join(' | '));
  r.misses.forEach((m, i) => { const v = parseFloat(m.match(/([\d.]+)/g).pop()); const k = m.replace(/[\d.]+.*$/, '').trim(); worst[k] = Math.max(worst[k] || 0, v); });
}
// one way to write each arm: the hand's target is the neck + a level direction (aR) × a reach (rR), so (aR + 180°, -rR) is the same
// hand; the solve flipped between the two. The reach kept positive
for (const f of out) for (const [a, r] of [['aR', 'rR'], ['aL', 'rL']]) if (f[r] < 0) { f[r] = -f[r]; f[a] += Math.PI; }
// angles unwound frame to frame (the same pose, without a full-turn jump that a blend would swing the long way round)
for (let i = 1; i < out.length; i++) for (const c of R.CHANNELS) if (R.ANGLE_CH.has(c)) { const d = out[i][c] - out[i - 1][c]; out[i][c] = +(out[i][c] - 2 * Math.PI * Math.round(d / (2 * Math.PI))).toFixed(5); }
fs.mkdirSync('dev/refs/2b-rip/retarget', { recursive: true });
const file = `dev/refs/2b-rip/retarget/${id}-${hero}.json`;
fs.writeFileSync(file, JSON.stringify({ id: src.id, hero, hz: 60, scale: +s.toFixed(3), speed: +(speed * s).toFixed(2), frames: out }));
const leanDeg = out.map((p) => p.lean / D2R), hipU = F.map((f, i) => { fi = i; return T(f.hip)[2]; });
console.log(`${file}: ${out.length} frames, her legs scaled ×${s.toFixed(3)} to ${hero}'s; her ground speed ${speed.toFixed(2)} m/s, ${(speed * s).toFixed(2)} at ${hero}'s size`);
console.log('worst miss per goal:', Object.entries(worst).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(`lean ${Math.min(...leanDeg).toFixed(0)}..${Math.max(...leanDeg).toFixed(0)}°, hips ${Math.min(...hipU).toFixed(2)}..${Math.max(...hipU).toFixed(2)} m (stance ${J0.hip.y.toFixed(2)})`);
