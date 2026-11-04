#!/usr/bin/env node
// Pose by intent (CS-238 step 3, 2026-10-15): say where the body should be, in body terms, and the game's own solver finds the channels.
// The research's one convergent finding (Disney's BDX, Cascadeur, Rosen's 13 keys; CoMo and MotionScript for LLMs): few controls and a
// solver, not 42 numbers typed per key. A goal is a place or a direction in the hero's frame (r = their right, f = forward, u = up, metres
// from the root on the ground); the solve is damped least squares (Levenberg-Marquardt, Holden 2015's choice) over the channels, the
// Jacobian by finite differences through solveRig itself, so what it finds is what the game draws. Every solve also keeps the body a body:
// the joints' fold floor (pose-lib FOLD), the reach (no IK clamp), the blade out of the torso, and a pull towards a prior pose (an approved
// key, or the stance) so the channels nobody asked about stay where an approved pose has them.
//   node dev/tools/pose-solve.mjs dev/cards/<move>.mjs        every key of the card solved: the clip as code to paste, each goal's miss, the readout
//   node dev/tools/pose-solve.mjs dev/cards/<move>.mjs --brief  the clip and the misses only
// A card (dev/cards/README.md): { name, build: 'vee', prior: 'STANCE', keys: [{ t, e, prior?, ch: { lean: 20 }, goals: [...] }] }
//   goals: { hand: 'R', at: [r, f, u] } · { tip: [r, f, u] } · { blade: [r, f, u] } (a direction) · { hip: [r, f, u] } (or { hipU: 0.8 })
//          · { foot: 'L', at: [r, f, u] } · { elbow: 'R', at: [r, f, u] } · { look: [r, f, u] } (the face towards a point) · { chest: [r, f, u] } (the chest's facing)
//          · { head: [r, f, u] } (the head's centre there)
//   each may carry w (weight, default 1); ch fixes channels outright (degrees for angles, as in PD()); free: [...] limits what may move.
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { R, describe, analyse, FOLD } from './pose-lib.mjs';

const { V3 } = R, D2R = Math.PI / 180;
const W = (v) => new V3(-v[0], v[2], v[1]); // body terms → the rig's world at yaw 0 (forward +z, the right -x: rig.js frame())
const ang3 = (a, m, z) => { const u = a.clone().sub(m).normalize(), v = z.clone().sub(m).normalize(); return Math.acos(Math.max(-1, Math.min(1, u.dot(v)))); };
// the channels a solve moves by default: the body's shape (not the squash, flip, blade length, or the grip, which say what the move is)
export const FREE = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'lY', 'lP', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'eR', 'eL', 'kR', 'kL', 'pR', 'sR', 'sL'];
const PRIOR_W = { default: 0.04, hx: 0.3, hz: 0.3, hy: 0.3, fRx: 0.4, fRz: 0.4, fLx: 0.4, fLz: 0.4, fRy: 0.6, fLy: 0.6 }; // (m channels pulled harder: a metre is a lot, a radian isn't)

function joints(pose, b) { const J = R.newJoints(); R.RigDebug.on = true; R.RigDebug.reset(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, J); const short = R.RigDebug.worst || 0; R.RigDebug.on = false; return { J, short: R.RigDebug.clamps ? short : 0 }; }
// the residuals: each goal's miss (m, or radians for directions), then the body's limits, then the prior
function residuals(pose, b, goals, prior, free) {
  const { J, short } = joints(pose, b), out = [];
  for (const g of goals) {
    const w = g.w ?? 1, push = (v) => { out.push(v.x * w, v.y * w, v.z * w); };
    if (g.hand) push((g.hand === 'R' ? J.haR : J.haL).clone().sub(W(g.at)));
    else if (g.tip) push(J.tip.clone().sub(W(g.tip)));
    else if (g.blade) push(J.bDir.clone().sub(W(g.blade).normalize()));
    else if (g.hip) push(J.hip.clone().sub(W(g.hip)));
    else if (g.hipU !== undefined) out.push((J.hip.y - g.hipU) * w);
    else if (g.foot) push((g.foot === 'R' ? J.ftR : J.ftL).clone().sub(W(g.at)));
    else if (g.elbow) push((g.elbow === 'R' ? J.elR : J.elL).clone().sub(W(g.at))); // (2026-10-16: which way the arm bends, when a hand alone allows two)
    else if (g.look) push(J.faceF.clone().sub(W(g.look).sub(J.head).normalize()));
    else if (g.head) push(J.head.clone().sub(W(g.head))); // (2026-11-04: where the head rests, the embrace's cheek on his shoulder)
    else if (g.chest) push(J.cF.clone().sub(W(g.chest).normalize()));
  }
  // a body: the folds (5° short of the floor), the reach, the blade out of the torso
  for (const [a, m, z, lim] of [[J.shR, J.elR, J.haR, FOLD.elbow], [J.shL, J.elL, J.haL, FOLD.elbow], [J.hpR, J.knR, J.ftR, FOLD.knee], [J.hpL, J.knL, J.ftL, FOLD.knee]]) out.push(Math.max(0, (lim + 5) * D2R - ang3(a, m, z)) * 3);
  out.push(short * 4);
  const mid = J.haR.clone().addScaledVector(J.bDir, b.blade * 0.5), ax = J.neck.clone().sub(J.hip), t = Math.max(0, Math.min(1, mid.clone().sub(J.hip).dot(ax) / ax.lengthSq())), dSp = mid.distanceTo(J.hip.clone().addScaledVector(ax, t));
  out.push(Math.max(0, b.r.torsoW - dSp) * 3);
  for (const c of free) out.push((pose[c] - prior[c]) * (PRIOR_W[c] ?? PRIOR_W.default));
  return out;
}
const sq = (r) => r.reduce((s, x) => s + x * x, 0);
// Levenberg-Marquardt over the free channels; fixed channels (ch) never move
export function solvePose({ build = 'vee', goals = [], ch = {}, prior = 'STANCE', start = null, free = FREE, iters = 60 }) {
  const b = typeof build === 'string' ? R.BUILD[build] : build, P0 = typeof prior === 'string' ? R.A[prior] : prior;
  const fixed = R.PD(ch, R.basePose()), pri = R.copyPose(P0 || R.basePose()), pose = R.copyPose(start || P0 || R.basePose());
  for (const k in ch) { pose[k] = fixed[k]; pri[k] = fixed[k]; }
  const F = free.filter((c) => !(c in ch)), n = F.length;
  let r = residuals(pose, b, goals, pri, F), e = sq(r), lam = 1e-2;
  for (let it = 0; it < iters; it++) {
    const m = r.length, Jm = Array.from({ length: m }, () => new Float64Array(n));
    for (let j = 0; j < n; j++) { const c = F[j], h = 1e-5, v = pose[c]; pose[c] = v + h; const rp = residuals(pose, b, goals, pri, F); pose[c] = v; for (let i = 0; i < m; i++) Jm[i][j] = (rp[i] - r[i]) / h; }
    const A = Array.from({ length: n }, () => new Float64Array(n)), g = new Float64Array(n);
    for (let i = 0; i < m; i++) { const row = Jm[i]; for (let j = 0; j < n; j++) { if (!row[j]) continue; g[j] += row[j] * r[i]; for (let k = j; k < n; k++) A[j][k] += row[j] * row[k]; } }
    for (let j = 0; j < n; j++) for (let k = 0; k < j; k++) A[j][k] = A[k][j];
    let improved = false;
    for (let tries = 0; tries < 8 && !improved; tries++) {
      const M = A.map((row, j) => { const q = Float64Array.from(row); q[j] += lam * (1 + row[j]); return q; }), dx = gauss(M, g.map((x) => -x));
      const trial = R.copyPose(pose); for (let j = 0; j < n; j++) trial[F[j]] += dx[j];
      const rt = residuals(trial, b, goals, pri, F), et = sq(rt);
      if (et < e) { R.copyPose(trial, pose); r = rt; const de = e - et; e = et; lam = Math.max(1e-7, lam / 3); improved = true; if (de < 1e-12) it = iters; } else lam *= 4;
    }
    if (!improved) break;
  }
  // an angle the solve wound past a half turn from the prior is the same direction the short way round (a clip blends channel by channel:
  // 327° would swing the blade the long way, clip-lint's ANGLE_WRAP)
  for (const c of F) if (R.ANGLE_CH.has(c)) { const d = pose[c] - pri[c]; pose[c] = pri[c] + Math.atan2(Math.sin(d), Math.cos(d)); }
  return { pose, misses: misses(pose, b, goals), cost: e };
}
function gauss(M, y) { const n = y.length, a = M.map((r, i) => [...r, y[i]]); for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-12; for (let i = c + 1; i < n; i++) { const f = a[i][c] / d; if (f) for (let k = c; k <= n; k++) a[i][k] -= f * a[c][k]; } } const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let k = i + 1; k < n; k++) s -= a[i][k] * x[k]; x[i] = s / (a[i][i] || 1e-12); } return x; }
// how far each goal is from met, in its own units
export function misses(pose, b, goals) {
  const { J } = joints(pose, b), cm = (v) => +(v * 100).toFixed(1), dg = (a, z) => +(Math.acos(Math.max(-1, Math.min(1, a.clone().normalize().dot(z.clone().normalize())))) / D2R).toFixed(1);
  return goals.map((g) => g.hand ? `${g.hand} hand ${cm((g.hand === 'R' ? J.haR : J.haL).distanceTo(W(g.at)))} cm off` : g.tip ? `tip ${cm(J.tip.distanceTo(W(g.tip)))} cm off` : g.blade ? `blade ${dg(J.bDir, W(g.blade))}° off` : g.elbow ? `${g.elbow} elbow ${cm((g.elbow === 'R' ? J.elR : J.elL).distanceTo(W(g.at)))} cm off` : g.hip ? `hips ${cm(J.hip.distanceTo(W(g.hip)))} cm off` : g.hipU !== undefined ? `hip height ${cm(Math.abs(J.hip.y - g.hipU))} cm off` : g.foot ? `${g.foot} foot ${cm((g.foot === 'R' ? J.ftR : J.ftL).distanceTo(W(g.at)))} cm off` : g.look ? `look ${dg(J.faceF, W(g.look).sub(J.head))}° off` : g.head ? `head ${cm(J.head.distanceTo(W(g.head)))} cm off` : g.chest ? `chest ${dg(J.cF, W(g.chest))}° off` : '?');
}
// a solved pose as the code a clip key is written in (PD: degrees for angles), only the channels away from the base pose
export function asPD(pose) {
  const base = R.basePose(), parts = [];
  for (const c of R.CHANNELS) { const v = pose[c]; if (Math.abs(v - base[c]) < 1e-4) continue; parts.push(`${c}: ${R.ANGLE_CH.has(c) ? +(v / D2R).toFixed(1) : +v.toFixed(3)}`); }
  return `PD({ ${parts.join(', ')} })`;
}
// a whole card: each key solved (a key's prior is the previous solved key unless it names one, so the channels nobody asked about carry)
export function solveCard(card, file = `dev/cards/${card.name}.mjs`) {
  const keys = []; let prev = null;
  for (const k of card.keys) {
    const s = solvePose({ build: card.build || 'vee', goals: k.goals || [], ch: k.ch || {}, prior: k.prior ? R.A[k.prior] : prev || card.prior || 'STANCE', free: k.free || card.free || FREE });
    keys.push({ ...k, pose: s.pose, misses: s.misses }); prev = s.pose;
  }
  const dur = card.dur || keys[keys.length - 1].t;
  const clip = R.clip(dur, keys.map((k) => R.K(k.t, k.pose, k.e || 'inOutSine', k.chain)));
  const code = `A.${card.name} = clip(${dur}, [ // ${card.intent || ''} (${file}: node dev/tools/pose-solve.mjs)\n${keys.map((k) => `  K(${k.t}, ${asPD(k.pose)}${k.e ? `, '${k.e}'` : ''}${k.chain !== undefined ? `, ${k.chain}` : ''}),`).join('\n')}\n]);`;
  return { keys, clip, code };
}

if (process.argv[1] && path.resolve(process.argv[1]) === url.fileURLToPath(import.meta.url)) {
  const file = process.argv[2], brief = process.argv.includes('--brief');
  if (!file) { console.error('usage: node dev/tools/pose-solve.mjs dev/cards/<move>.mjs [--brief]'); process.exit(2); }
  const card = (await import(url.pathToFileURL(path.resolve(file)).href)).default, b = R.BUILD[card.build || 'vee'];
  const { keys, clip, code } = solveCard(card, path.relative(process.cwd(), path.resolve(file)));
  console.log(code);
  keys.forEach((k, i) => { console.log(`K${i + 1} ${k.t} s${k.say ? ' · ' + k.say : ''}: ${k.misses.join(' · ') || 'no goals'}`); if (!brief) console.log(describe(k.pose, b).text); });
  R.A[card.name] = clip; const info = { name: card.name, c: clip, bk: card.build || 'vee', b, atkKey: null, atk: null, contact: R.strikeT(clip) };
  console.log('checks:'); for (const x of analyse(info).checks) console.log(`  ${x.ok ? '·' : '⚠'} ${x.rule}: ${x.text}`);
}
