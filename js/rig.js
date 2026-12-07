// ─── Counterstance 3D · rig, kinetic-chain animator, figures, ropes ──────────
// Poses are authored the way you'd direct a swordsman: where the hand is around
// the body (distance, angle, height), and where the blade points (yaw, pitch).
// Arms and legs are solved by two-bone IK. Transitions into a strike are keyed
// with a per-channel delay ordered hips → chest → hand → blade, so power starts
// in the body and the steel arrives last.
//
// NOTHING here feeds collision. Hitboxes are authored in gameplay code and never
// read joint positions; squash, lean, flips and smears can't change what hits.
'use strict';

const d2r = (d) => (d * Math.PI) / 180;
const CHANNELS = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'grip', 'lY', 'lP', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'sq', 'flip', 'eR', 'eL', 'kR', 'kL', 'pR', 'tR', 'tL', 'fRa', 'fLa', 'sR', 'sL', 'bK'];
// eR/eL, kR/kL (2026-10-01, for copying references 1:1): which way each elbow and knee points, as a turn of the IK pole about
// the shoulder-to-hand (hip-to-foot) line. 0 is the old fixed direction, so every pose authored before keeps its look.
// pR, tR/tL, fRa/fLa (2026-10-07, CS-207, Clyde's basics: feet that stay planted and push off): the pelvis's tilt (+ the right hip up, the
// left down: the hip of a swinging leg drops), each foot's pitch (+ the heel up, the toes down: the push-off) and its turn off the body's
// facing (+ to the right; a planted foot keeps its own while the body turns above it). 0 in every pose made before them.
// sR/sL, bK (2026-10-09, CS-207, Vee's motion pass, docs/VEE_MOTION.md): each shoulder raised (m; the wife's dance: "shoulders" up and down
// in turn) and the blade's length as a share of the build's (her blade that grows, each move its own length: §1, settled "B2"). 0, 0 and 1
// in every pose made before them.
const ANGLE_CH = new Set(['yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'aR', 'bY', 'bP', 'bR', 'aL', 'lY', 'lP', 'flip', 'eR', 'eL', 'kR', 'kL', 'pR', 'tR', 'tL', 'fRa', 'fLa']);
const UPPER = new Set(['cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'grip', 'lY', 'lP']);
const UPPER_LEG = new Set([...UPPER, 'lean', 'fLx', 'fLz', 'fLy', 'kL', 'tL', 'fLa']); // an overlay that brings the left leg (clip.ovLeg: Clyde's knee or kick on the move or in the air, FB-1019); the right keeps running
const CHAIN = { hx: 0, hy: 0, hz: 0, yaw: 0.02, lean: 0.06, roll: 0.06, cYaw: 0.12, cLean: 0.12, hdP: 0.2, hdY: 0.2, rR: 0.22, aR: 0.24, yR: 0.22, bY: 0.44, bP: 0.44, bR: 0.4, rL: 0.2, aL: 0.22, yL: 0.2, grip: 0.1, lY: 0.44, lP: 0.44, fRx: 0, fRz: 0, fRy: 0.04, fLx: 0, fLz: 0, fLy: 0.04, sq: 0, flip: 0, eR: 0.22, eL: 0.2, kR: 0, kL: 0, pR: 0, tR: 0, tL: 0, fRa: 0, fLa: 0, sR: 0, sL: 0, bK: 0.3 };

function basePose() {
  return { hx: 0, hy: 0, hz: 0, yaw: 0, lean: 0, roll: 0, cYaw: 0, cLean: 0, hdP: 0, hdY: 0, rR: 0.3, aR: 0.5, yR: -0.35, bY: 0, bP: 0, bR: 0, rL: 0.3, aL: -0.5, yL: -0.4, grip: 0, lY: 0, lP: -0.5, fRx: 0.14, fRz: 0.05, fRy: 0, fLx: -0.14, fLz: -0.05, fLy: 0, sq: 1, flip: 0, eR: 0, eL: 0, kR: 0, kL: 0, pR: 0, tR: 0, tL: 0, fRa: 0, fLa: 0, sR: 0, sL: 0, bK: 1 };
}
function copyPose(p, out = {}) { for (const c of CHANNELS) out[c] = p[c]; return out; }
function P(over, base) { const p = copyPose(base || basePose()); for (const k in over) p[k] = over[k]; return p; }
function PD(over, base) { const o = {}; for (const k in over) o[k] = ANGLE_CH.has(k) ? d2r(over[k]) : over[k]; return P(o, base); }
function lerpPose(a, b, t, out = {}, mask = null) { for (const c of CHANNELS) out[c] = mask && !mask.has(c) ? a[c] : a[c] + (b[c] - a[c]) * t; return out; }

// ─── Motion curves (CS-207, 2026-10-07; RESEARCH "Animation, from the engine up"; the user: "fix the animation evaluator asap", then
// "Keep" on 2026-10-08, when the old evaluator went) ─────────────────────────────────────────────────────────────────────────
// Each channel runs on ONE monotone cubic through its keys (Fritsch-Butland slopes, no overshoot): the speed carries through a passing
// key, and stops only where that channel turns back, holds, waits for its chain delay, or at the end. The contact key ('snap') arrives at
// the cut's own pace (capped at 4x the follow-through's, a settle of at most ~4% past it). A new clip starts with the speed the body had
// (inertialization: Bollo, Gears of War 4), bounded, so a cancel flows into the next move. The blade's direction and each hand's place
// are one track each (a great circle for a steep cut; the hand straight across the chest where the line clears the body, else round it),
// on the same kind of curve. The keys, their times, the chain delays, strikeT and what hits are what they were: a key's pose is the pose
// at its time, exactly. (Before it, each stretch between two keys eased on its own from rest to rest: every key a full stop, the blade
// at 5% of its peak at slash1's contact, a cancel dropping the body's speed for a frame.)
const NC = CHANNELS.length, CV_EPS = 1e-7, CV_VS = 12, CV_IX = {}; CHANNELS.forEach((c, j) => (CV_IX[c] = j));
const CV_VT = [['bY', 'bP', 'bY'], ['rR', 'aR', 'rR'], ['rL', 'aL', 'rL']]; // the vector tracks: their two channels, and the channel whose chain delay they keep
const herm = (u, a, b) => (u * u * u - 2 * u * u + u) * a + (3 * u * u - 2 * u * u * u) + (u * u * u - u * u) * b; // 0 → 1 with end slopes a, b (per unit of u)
// the slope at a key between two stretches of one track that move the same way (track units a second): Fritsch-Butland's weighted
// harmonic mean keeps the curve monotone (never past a key, never back); the contact keeps the cut's pace into the follow-through
function cvSlope(S0, T0, S1, T1, snap) { if (!(S0 > 0 && S1 > 0)) return 0; if (snap) return Math.min(S0, 4 * S1); const a = (1 + T1 / (T0 + T1)) / 3; return (S0 * S1) / (a * S1 + (1 - a) * S0); }
// one stretch of the blade's track, into d at o: [mode, L, Ax, Ay, Az, Nx, Ny, Nz, Bx, By, Bz, th]. mode 0: its two angles blended
// (L in angle space); mode 1: a great circle about N by th (L = |th|), the long way when the plain blend's middle lies the other side.
// The chest's frame: x right, y up, z forward.
function cvBladeSeg(d, o, y0, p0, y1, p1, arcOK) {
  const ax = Math.sin(y0) * Math.cos(p0), ay = Math.sin(p0), az = Math.cos(y0) * Math.cos(p0), bx = Math.sin(y1) * Math.cos(p1), by = Math.sin(p1), bz = Math.cos(y1) * Math.cos(p1);
  d[o] = 0; d[o + 1] = Math.hypot(y1 - y0, p1 - p0); d[o + 2] = ax; d[o + 3] = ay; d[o + 4] = az; d[o + 8] = bx; d[o + 9] = by; d[o + 10] = bz; d[o + 11] = 0;
  if (!arcOK) return;
  const my = (y0 + y1) / 2, mp = (p0 + p1) / 2, mx = Math.sin(my) * Math.cos(mp), mY = Math.sin(mp), mz = Math.cos(my) * Math.cos(mp);
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, n2 = nx * nx + ny * ny + nz * nz;
  if (n2 < 1e-6) { nx = ay * mz - az * mY; ny = az * mx - ax * mz; nz = ax * mY - ay * mx; n2 = nx * nx + ny * ny + nz * nz; if (n2 < 1e-6) return; }
  const inv = 1 / Math.sqrt(n2); nx *= inv; ny *= inv; nz *= inv;
  if (Math.abs(ny) > 0.75) return; // a flat cut: its plane is near level
  if (Math.abs(mx * nx + mY * ny + mz * nz) < 0.4) return; // the plain blend stays within ~23° of the plane: leave it
  const th = Math.acos(clamp(ax * bx + ay * by + az * bz, -1, 1)), c = Math.cos(th / 2), sn = Math.sin(th / 2), k = nx * ax + ny * ay + nz * az;
  const sx = ax * c + (ny * az - nz * ay) * sn + nx * k * (1 - c), sy = ay * c + (nz * ax - nx * az) * sn + ny * k * (1 - c), sz = az * c + (nx * ay - ny * ax) * sn + nz * k * (1 - c);
  const dS = sx * mx + sy * mY + sz * mz, long = Math.abs(dS) < 0.3 ? sy < 0 : dS < 0;
  d[o] = 1; d[o + 5] = nx; d[o + 6] = ny; d[o + 7] = nz; d[o + 11] = long ? th - 2 * Math.PI : th; d[o + 1] = Math.abs(d[o + 11]);
}
// one stretch of a hand's track: [mode, L, f0, q0, f1, q1, r0, a0, r1, a1]. The hand sits at radius r, angle a round the neck
// (f forward, q to the right). mode 1: a straight line across, when the line clears 60% of the nearer radius from the neck's axis;
// mode 0: round the body (radius and angle blended), when a straight line would pass through it.
function cvHandSeg(d, o, r0, a0, r1, a1) {
  const f0 = r0 * Math.cos(a0), q0 = r0 * Math.sin(a0), f1 = r1 * Math.cos(a1), q1 = r1 * Math.sin(a1), dx = f1 - f0, dy = q1 - q0, l2 = dx * dx + dy * dy;
  d[o + 2] = f0; d[o + 3] = q0; d[o + 4] = f1; d[o + 5] = q1; d[o + 6] = r0; d[o + 7] = a0; d[o + 8] = r1; d[o + 9] = a1;
  const tt = l2 > 1e-9 ? clamp01(-(f0 * dx + q0 * dy) / l2) : 0, near = Math.hypot(f0 + dx * tt, q0 + dy * tt), straight = near >= 0.6 * Math.min(r0, r1);
  d[o] = straight ? 1 : 0; d[o + 1] = straight ? Math.sqrt(l2) : Math.hypot(r1 - r0, ((r0 + r1) / 2) * (a1 - a0));
}
const cvVecSegs = (clip, dst, o, p0, p1, yawD) => { // the three vector tracks' stretch from pose p0 to p1 (both keyed by channel index)
  cvBladeSeg(dst, o, p0[CV_IX.bY], p0[CV_IX.bP], p1[CV_IX.bY], p1[CV_IX.bP], !clip.spin && yawD < 0.52);
  cvHandSeg(dst, o + CV_VS, p0[CV_IX.rR], p0[CV_IX.aR], p1[CV_IX.rR], p1[CV_IX.aR]);
  cvHandSeg(dst, o + 2 * CV_VS, p0[CV_IX.rL], p0[CV_IX.aL], p1[CV_IX.rL], p1[CV_IX.aL]);
};
// does the track keep moving the same way through the key between stretch d0 (at o0) and d1 (at o1)? (the chord's turn)
const cvSameWay = (v, d0, o0, d1, o1) => {
  if (v === 0) return (d0[o0 + 8] - d0[o0 + 2]) * (d1[o1 + 8] - d1[o1 + 2]) + (d0[o0 + 9] - d0[o0 + 3]) * (d1[o1 + 9] - d1[o1 + 3]) + (d0[o0 + 10] - d0[o0 + 4]) * (d1[o1 + 10] - d1[o1 + 4]) > 0;
  return (d0[o0 + 4] - d0[o0 + 2]) * (d1[o1 + 4] - d1[o1 + 2]) + (d0[o0 + 5] - d0[o0 + 3]) * (d1[o1 + 5] - d1[o1 + 3]) > 0;
};
// the slope at keys[i] (i < n-1) of scalar track j, given stretch i's length, direction and duration (stretch i+1 is in C)
function cvKeySlope(C, i, j, len0, sgn0, T0) {
  const c = CHANNELS[j], span1 = C.t[i + 1] - C.t[i] || 1e-4;
  if (CHAIN[c] * C.chain[i + 1] > 0) return 0; // the next stretch waits for its chain delay: the track rests through the wait
  if (sgn0 * C.sgn[(i + 1) * NC + j] <= 0) return 0; // a hold on either side, or it turns back
  return cvSlope(len0 / T0, T0, C.len[(i + 1) * NC + j] / span1, span1, C.snap[i]);
}
function cvKeySlopeV(C, i, v, d0, o0, T0) {
  const span1 = C.t[i + 1] - C.t[i] || 1e-4, o1 = ((i + 1) * 3 + v) * CV_VS, L0 = d0[o0 + 1], L1 = C.vs[o1 + 1];
  if (CHAIN[CV_VT[v][2]] * C.chain[i + 1] > 0 || L0 < CV_EPS || L1 < CV_EPS || !cvSameWay(v, d0, o0, C.vs, o1)) return 0;
  return cvSlope(L0 / T0, T0, L1 / span1, span1, C.snap[i]);
}
// what a clip holds that no play changes (cached on it): its keys' values, each stretch's length and way, the slopes at keys 1..n-1
function cvBuild(clip) {
  const keys = clip.keys, n = keys.length;
  let C = clip._cv; if (C) return C;
  C = clip._cv = { n, t: new Float64Array(n), chain: new Float64Array(n), snap: new Uint8Array(n), v: new Float64Array(n * NC), len: new Float64Array(n * NC), sgn: new Int8Array(n * NC), m: new Float64Array(n * NC), vs: new Float64Array(n * 3 * CV_VS), vm: new Float64Array(n * 3) };
  for (let i = 0; i < n; i++) { const k = keys[i], p = k.p; C.t[i] = k.t; C.chain[i] = k.chain || 0; C.snap[i] = k.e === 'snap' ? 1 : 0; for (let j = 0; j < NC; j++) C.v[i * NC + j] = p[CHANNELS[j]]; }
  for (let i = 1; i < n; i++) {
    const p0 = C.v.subarray((i - 1) * NC, i * NC), p1 = C.v.subarray(i * NC, (i + 1) * NC);
    for (let j = 0; j < NC; j++) { const d = p1[j] - p0[j]; C.len[i * NC + j] = Math.abs(d); C.sgn[i * NC + j] = d > CV_EPS ? 1 : d < -CV_EPS ? -1 : 0; }
    cvVecSegs(clip, C.vs, i * 3 * CV_VS, p0, p1, Math.abs(p1[CV_IX.yaw] + p1[CV_IX.cYaw] - p0[CV_IX.yaw] - p0[CV_IX.cYaw]));
  }
  for (let i = 1; i < n - 1; i++) {
    const span = C.t[i] - C.t[i - 1] || 1e-4;
    for (let j = 0; j < NC; j++) C.m[i * NC + j] = cvKeySlope(C, i, j, C.len[i * NC + j], C.sgn[i * NC + j], span * (1 - CHAIN[CHANNELS[j]] * C.chain[i]));
    for (let v = 0; v < 3; v++) C.vm[i * 3 + v] = cvKeySlopeV(C, i, v, C.vs, (i * 3 + v) * CV_VS, span * (1 - CHAIN[CV_VT[v][2]] * C.chain[i]));
  }
  return C; // (the last key's slopes stay 0: a clip ends at rest)
}
// what one play of a clip adds: the stretch from the pose it starts in, the speed it starts with, and the slope at its first key
function cvState() { return { clip: null, C: null, s0: new Float64Array(NC), len0: new Float64Array(NC), sgn0: new Int8Array(NC), m0: new Float64Array(NC), mk0: new Float64Array(NC), vs0: new Float64Array(3 * CV_VS), vm0: new Float64Array(3), vmk0: new Float64Array(3) }; }
function cvBegin(st, clip, start, vel) {
  const C = cvBuild(clip), n = C.n, t0 = C.t[0] || 1e-4, chain0 = C.chain[0]; st.clip = clip; st.C = C;
  for (let j = 0; j < NC; j++) {
    const c = CHANNELS[j], d = C.v[j] - start[c], dl = CHAIN[c] * chain0, T0 = t0 * (1 - dl), len = Math.abs(d), sgn = d > CV_EPS ? 1 : d < -CV_EPS ? -1 : 0, S0 = len / T0;
    st.s0[j] = start[c]; st.len0[j] = len; st.sgn0[j] = sgn;
    st.m0[j] = dl > 0 || !(S0 > 0) ? 0 : clamp(vel[c] * sgn, -S0, 3 * S0); // the speed it had, along this stretch: never faster than three times its pace, never further back than its pace
    st.mk0[j] = n > 1 ? cvKeySlope(C, 0, j, len, sgn, T0) : 0;
  }
  cvVecSegs(clip, st.vs0, 0, st.s0, C.v, Math.abs(C.v[CV_IX.yaw] + C.v[CV_IX.cYaw] - start.yaw - start.cYaw));
  for (let v = 0; v < 3; v++) {
    const o = v * CV_VS, d = st.vs0, dl = CHAIN[CV_VT[v][2]] * chain0, T0 = t0 * (1 - dl), L = d[o + 1], S0 = L / T0;
    let m0 = 0;
    if (!(dl > 0) && S0 > 0) { // the track's own speed, from the channels' (the direction's derivative; the hand's in its plane), along the stretch's start
      if (v === 0) {
        const y = start.bY, p = start.bP, vy = vel.bY, vp = vel.bP, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
        const dx = cy * cp * vy - sy * sp * vp, dy = cp * vp, dz = -sy * cp * vy - cy * sp * vp;
        let tx, ty, tz; if (d[o] === 1) { tx = d[o + 6] * d[o + 4] - d[o + 7] * d[o + 3]; ty = d[o + 7] * d[o + 2] - d[o + 5] * d[o + 4]; tz = d[o + 5] * d[o + 3] - d[o + 6] * d[o + 2]; if (d[o + 11] < 0) { tx = -tx; ty = -ty; tz = -tz; } } else { tx = d[o + 8] - d[o + 2]; ty = d[o + 9] - d[o + 3]; tz = d[o + 10] - d[o + 4]; }
        const tl = Math.hypot(tx, ty, tz); if (tl > 1e-9) m0 = (dx * tx + dy * ty + dz * tz) / tl;
      } else {
        const [rc, ac] = CV_VT[v], r = start[rc], a = start[ac], vr = vel[rc], va = vel[ac], ca = Math.cos(a), sa = Math.sin(a);
        const df = ca * vr - r * sa * va, dq = sa * vr + r * ca * va, tx = d[o + 4] - d[o + 2], ty = d[o + 5] - d[o + 3], tl = Math.hypot(tx, ty); if (tl > 1e-9) m0 = (df * tx + dq * ty) / tl;
      }
      m0 = clamp(m0, -S0, 3 * S0);
    }
    st.vm0[v] = m0; st.vmk0[v] = n > 1 ? cvKeySlopeV(C, 0, v, st.vs0, o, T0) : 0;
  }
  return st;
}
const _cvTmp = cvState(), _cvZero = {}; for (const c of CHANNELS) _cvZero[c] = 0;

// ─── Animator (same model as the 2D build: clip or procedural base + upper overlay)
class Animator {
  constructor() {
    this.pose = basePose(); this.basePose = basePose();
    this.clip = null; this.clipT = 0; this.clipStart = basePose(); this.speed = 1;
    this.proc = null; this.procBlend = 1; this.procBlendDur = 0.1; this.procFrom = basePose();
    this.overlay = null; this.ovT = 0; this.ovStart = basePose(); this.ovW = 0;
    this.done = true; this._tmp = basePose();
    this.vel = { ..._cvZero }; this.prev = basePose(); this.hasPrev = false; this.cv = cvState(); this.cvOv = cvState(); // (the curves: the speed the body has, what this play of a clip adds)
  }
  play(clip, speed = 1) { this.onSwitch?.(null); copyPose(this.solved?.pose || this.pose, this.clipStart); this.clip = clip; this.clipT = 0; this.speed = speed; this.warpK = 1; this.proc = null; this.done = false; cvBegin(this.cv, clip, this.clipStart, this.solved?.vel || this.vel); }
  setProc(fn, blend = 0.12) {
    if (this.proc === fn && !this.clip) return;
    if (this.proc?.blend || fn.blend) blend = Math.max(blend, this.proc?.blend || 0, fn.blend || 0);
    this.onSwitch?.(fn); // (a body's own word on the pose it leaves, before it is taken: Vee's cut, veemove.js cutHandoff)
    copyPose(this.solved?.pose || this.pose, this.procFrom);
    this.procVelocity = this.solved ? { ...this.solved.vel } : null;
    this.proc = fn; this.clip = null; this.procBlend = 0; this.procBlendDur = blend; this.done = true; this.inN = 0;
  }
  playOverlay(clip) { copyPose(this.solved?.pose || this.pose, this.ovStart); this.overlay = clip; this.ovT = 0; this.ovW = 1; cvBegin(this.cvOv, clip, this.ovStart, this.solved?.vel || this.vel); }
  captureSolved(p, dt) {
    if (dt <= 1e-5) return;
    if (!this.solved) this.solved = { pose: copyPose(p), vel: { ..._cvZero } };
    else for (const c of CHANNELS) {
      const d = p[c] - this.solved.pose[c];
      this.solved.vel[c] = (ANGLE_CH.has(c) ? wrapAngle(d) : d) / dt;
      this.solved.pose[c] = p[c];
    }
  }
  // the pose of a clip at t, from the pose it started in. st: what this play adds (an Animator's); without one, a start from rest
  static evalClip(clip, t, start, out, st) {
    const keys = clip.keys, n = keys.length;
    if (t >= keys[n - 1].t) return copyPose(keys[n - 1].p, out);
    if (!st || st.clip !== clip || st.C !== clip._cv) st = cvBegin(_cvTmp, clip, start, _cvZero);
    const C = st.C; let i = 0; while (i < n && C.t[i] <= t) i++; // the stretch keys[i-1] → keys[i]; i = 0: from the start pose
    const tPrev = i ? C.t[i - 1] : 0, span = C.t[i] - tPrev || 1e-4, u = clamp01((t - tPrev) / span), chain = C.chain[i], last = i === n - 1;
    for (let j = 0; j < NC; j++) {
      const c = CHANNELS[j], v1 = C.v[i * NC + j], v0 = i ? C.v[(i - 1) * NC + j] : st.s0[j], L = i ? C.len[i * NC + j] : st.len0[j];
      if (L < CV_EPS) { out[c] = v1; continue; }
      const dl = CHAIN[c] * chain; let s = 0;
      if (u > dl) { const T = span * (1 - dl), mA = i === 0 ? st.m0[j] : i === 1 ? st.mk0[j] : C.m[(i - 1) * NC + j], mB = last ? 0 : i === 0 ? st.mk0[j] : C.m[i * NC + j]; s = herm((u - dl) / (1 - dl), (mA * T) / L, (mB * T) / L); }
      out[c] = v0 + (v1 - v0) * s;
    }
    for (let v = 0; v < 3; v++) { // the vector tracks, over the channel values (which serve to unwrap the angles)
      const d = i ? C.vs : st.vs0, o = (i ? i * 3 + v : v) * CV_VS, L = d[o + 1]; if (L < CV_EPS) continue;
      const [c0, c1, cc] = CV_VT[v], dl = CHAIN[cc] * chain; let s = 0;
      if (u > dl) { const T = span * (1 - dl), mA = i === 0 ? st.vm0[v] : i === 1 ? st.vmk0[v] : C.vm[(i - 1) * 3 + v], mB = last ? 0 : i === 0 ? st.vmk0[v] : C.vm[i * 3 + v]; s = herm((u - dl) / (1 - dl), (mA * T) / L, (mB * T) / L); }
      const j0 = CV_IX[c0], j1 = CV_IX[c1], a0 = i ? C.v[(i - 1) * NC + j0] : st.s0[j0], a1 = C.v[i * NC + j0], b0 = i ? C.v[(i - 1) * NC + j1] : st.s0[j1], b1 = C.v[i * NC + j1];
      if (d[o] !== 1) { out[c0] = a0 + (a1 - a0) * s; out[c1] = b0 + (b1 - b0) * s; continue; } // its two angles blended, at the track's own pace
      if (v === 0) { // the great circle: A turned th·s about N
        const th = d[o + 11] * s, c = Math.cos(th), sn = Math.sin(th), ax = d[o + 2], ay = d[o + 3], az = d[o + 4], nx = d[o + 5], ny = d[o + 6], nz = d[o + 7], k = (nx * ax + ny * ay + nz * az) * (1 - c);
        const x = ax * c + (ny * az - nz * ay) * sn + nx * k, y = ay * c + (nz * ax - nx * az) * sn + ny * k, z = az * c + (nx * ay - ny * ax) * sn + nz * k;
        const p = Math.asin(clamp(y, -1, 1)), yw = Math.atan2(x, z), ref = out.bY; out.bP = p; out.bY = Math.abs(Math.cos(p)) < 1e-3 ? ref : yw + 2 * Math.PI * Math.round((ref - yw) / (2 * Math.PI));
      } else { // straight across: the line from (f0, q0) to (f1, q1), back to radius and angle
        const f = d[o + 2] + (d[o + 4] - d[o + 2]) * s, q = d[o + 3] + (d[o + 5] - d[o + 3]) * s, ref = out[c1], an = Math.atan2(q, f);
        out[c0] = Math.hypot(f, q); out[c1] = an + 2 * Math.PI * Math.round((ref - an) / (2 * Math.PI));
      }
    }
    return out;
  }
  update(dt, ctx) {
    if (this.pose._vee) delete this.pose._vee;
    if (this.clip) {
      this.clipT += dt * this.speed;
      Animator.evalClip(this.clip, this.clipT, this.clipStart, this.basePose, this.cv);
      if (this.clip.armsIn && this.clipT < this.clip.armsIn) armsIn(this.clipStart, this.basePose, this.clipT / this.clip.armsIn);
      if (this.clipT >= this.clip.dur) { if (this.clip.loop) this.clipT %= this.clip.dur; else this.done = true; }
    } else if (this.proc) {
      const target = this.proc(ctx, this._tmp);
      if (this.procBlend < 1 && dt > 1e-5 && inertOn()) inertial(this, target, dt);
      else if (dt > 1e-5 || this.procBlend >= 1) { this.procBlend = Math.min(1, this.procBlend + dt / Math.max(0.001, this.procBlendDur)); lerpPose(this.procFrom, target, Ease.outCubic(this.procBlend), this.basePose); }
    }
    copyPose(this.basePose, this.pose);
    if (this.overlay) {
      this.ovT += dt;
      const ov = Animator.evalClip(this.overlay, this.ovT, this.ovStart, this._tmp, this.cvOv);
      if (this.ovT >= this.overlay.dur) this.ovW = Math.max(0, this.ovW - dt / 0.08);
      lerpPose(this.pose, ov, this.ovW, this.pose, this.overlay.ovLeg ? UPPER_LEG : UPPER);
      if (this.ovW <= 0) this.overlay = null;
    }
    // the speed the body has, per channel, for the next clip to start with (the curves); a frozen frame (dt 0) keeps the last
    if (dt > 1e-5) { if (this.hasPrev) for (let j = 0; j < NC; j++) { const c = CHANNELS[j]; this.vel[c] = (this.pose[c] - this.prev[c]) / dt; } copyPose(this.pose, this.prev); this.hasPrev = true; }
    if (dt > 1e-5 && this.clip && ctx && stepOn()) footPlant(this, dt, ctx); // (after the speeds: the plant is the world's answer, never part of the clip's curve)
    else if (dt > 1e-5 && this.plant) { this.plant.on = false; this.plant.R.down = this.plant.L.down = false; } // (no clip: the plant lets go, so the next clip plants from where the feet are then, never from where an old one left them: a landing flung a foot 1.2 m for a frame)
    // (animating on twos was removed 2026-09-29, the user: "Animation on twos sucks")
    return this.pose;
  }
}
// The blend into a procedural pose (idle, run, air, slide, a held stance): inertial (2026-11-26, the animation pass; the user: "random very
// jarring movements"). The cross-fade it replaces eased out of the old pose at full speed (outCubic) and threw away the speed the body
// had: every switch (a stop, a start, into a slide, a blast's shove) jumped the whole body at 500 to 1,500 m/s² for a frame
// (dev/tools/pop-audit.mjs). Now the difference between where the body is and the new pose, and the speed it is going, are carried and
// sprung out (critically damped, settled in about the blend's time): the new pose takes over from the body's own motion, no frame skips.
// Try options → Blends (A: the cross-fade).
if (typeof Variant !== 'undefined') Variant.defs.blendIn = { name: 'Blends between poses', short: 'Blends', group: 'both', def: 'B',
  opts: [['A', 'Cross-fade', 'a new pose fades in from the old one, starting at full speed'], ['B', 'Inertial', 'a new pose takes over from where the body is and how fast it is moving']] };
const inertOn = () => typeof Variant === 'undefined' || Variant.is('blendIn', 'B');
function inertial(an, target, dt) {
  const off = an.inOff || (an.inOff = {}), ov = an.inV || (an.inV = {}), tp = an.inTP || (an.inTP = {}), dur = Math.max(0.03, an.procBlendDur), w = 4.5 / dur;
  if (!an.inN) { // the first frame: how far off the new pose the body is, and how fast it is going (the target's own speed taken off next frame)
    for (const c of CHANNELS) { const d = an.procFrom[c] - target[c]; off[c] = ANGLE_CH.has(c) ? wrapAngle(d) : d; ov[c] = (an.procVelocity || an.vel)[c] || 0; tp[c] = target[c]; }
    an.inT = 0;
  } else if (an.inN === 1) for (const c of CHANNELS) {
    const d = target[c] - tp[c];
    ov[c] -= (ANGLE_CH.has(c) ? wrapAngle(d) : d) / dt;
  }
  an.inN++; an.inT += dt;
  let big = 0;
  const ex = Math.exp(-w * dt); // (the exact step of a critically damped spring: stable at any blend's length, a 40 ms one blew up stepped by Euler)
  for (const c of CHANNELS) { const j = ov[c] + w * off[c]; off[c] = (off[c] + j * dt) * ex; ov[c] = (ov[c] - w * j * dt) * ex; an.basePose[c] = target[c] + off[c]; big = Math.max(big, Math.abs(off[c])); }
  an.procBlend = an.inT > 2.5 * dur || (an.inT > dur && big < 1e-3) ? 1 : Math.min(0.99, an.inT / dur);
}
// Planted feet (2026-11-26, the animation pass over both heroes): a clip places the feet in the body's own frame, so a foot "on the
// ground" went wherever the body went. Vee's string lunges her 1.5 m over three cuts with her feet fixed under her: they skated up to
// 1.9 m. A clip that moved a planted foot (a guard changing its lead, a counter's half step, a landing's settle) slid it: 41 cm in Clyde's
// forearm block, 64 in his stamp. Now, while a clip plays on the ground, a foot the clip has down is held where it is in the world; when
// where the clip wants it is more than PLANT.reach away, it steps there (an arc, quicker the further it has to go), one foot at a time
// unless both are far behind. Driven backwards (a shove, a heavy parry's push) the held feet skid with the body, as a clip marked `skid`
// does. Solved where the joints are (solveRig reads anim.plant with the body's place that frame). Try options → Feet (A: as keyed).
if (typeof Variant !== 'undefined') Variant.defs.feetStep = { name: 'Planted feet', short: 'Feet', group: 'both', def: 'B',
  opts: [['A', 'As keyed', 'a foot on the ground goes wherever the move carries the body: lunges and stance changes skate'], ['B', 'Planted', 'a foot on the ground stays put and steps when the move leaves it behind']] };
const stepOn = () => typeof Variant === 'undefined' || Variant.is('feetStep', 'B');
const PLANT = { reach: 0.1, ground: 0.03, back: -0.6, lift: 0.07, durMin: 0.07, durMax: 0.18, ahead: 0.08, fly: 1.6 };
function footPlant(an, dt, ent) {
  const pl = an.plant || (an.plant = { on: false, R: { x: 0, z: 0, down: false, step: null }, L: { x: 0, z: 0, down: false, step: null } }), p = an.pose;
  const yaw = ent.yaw || 0, sy = Math.sin(yaw), cy = Math.cos(yaw), vf = (ent.vx || 0) * sy + (ent.vz || 0) * cy;
  if (ent.onGround === false || typeof ent.x !== 'number') { pl.on = false; pl.R.down = pl.L.down = false; return; }
  pl.on = true;
  const skid = an.clip.skid || vf < PLANT.back; // (driven back: the held feet skid with the body, no new step unless one is left far behind)
  const want = {};
  for (const s of ['R', 'L']) { // where the clip has each foot, in the world
    const fx = p['f' + s + 'x'] * (ent.scale || 1), fz = p['f' + s + 'z'] * (ent.scale || 1);
    want[s] = [ent.x - cy * fx + sy * fz, ent.z + sy * fx + cy * fz];
  }
  for (const s of ['R', 'L']) {
    const q = pl[s], w = want[s], o = pl[s === 'R' ? 'L' : 'R'];
    if (p['f' + s + 'y'] > PLANT.ground) { q.down = false; q.step = null; q.x = w[0]; q.z = w[1]; q.lift = 0; continue; } // (the clip lifts it: its own)
    if (!q.down) { q.down = true; q.step = null; q.x = q.wx = w[0]; q.z = q.wz = w[1]; q.lift = 0; continue; } // (just put down: held from here)
    if (q.seed) { q.seed = false; q.wx = w[0]; q.wz = w[1]; } // (handed over where the feet stood (Vee's brake, veemove.js cutBrake): steps from there)
    if (q.step) {
      const st = q.step; st.t += dt; const u = Math.min(1, st.t / st.dur), e = u * u * (3 - 2 * u);
      q.x = st.x0 + (w[0] - st.x0) * e; q.z = st.z0 + (w[1] - st.z0) * e; q.lift = st.h * Math.sin(Math.PI * u);
      if (u >= 1) { q.step = null; q.lift = 0; }
      continue;
    }
    if (skid) { q.x += (ent.vx || 0) * dt; q.z += (ent.vz || 0) * dt; }
    // a foot the clip carries forward fast (a lunge's front foot): it flies with the move, lifted, and plants where it stops, at the cut
    // (held and stepped after, it was still behind her at the contact and her stance folded under her: slash1, 2026-11-26)
    { const tx = (w[0] - q.wx) / dt, tz = (w[1] - q.wz) / dt, fwd = tx * sy + tz * cy;
      if (!skid && fwd > PLANT.fly) { q.step = null; q.x = w[0]; q.z = w[1]; q.lift = Math.min(0.1, (q.lift || 0) * 0.6 + 0.012 * fwd); q.fly = true; continue; }
      if (q.fly) { q.fly = false; q.lift = 0; } }
    // where the clip is taking it (its speed over the last frame, PLANT.ahead s on): a lunge's front foot leaves as the lunge starts and
    // lands with the cut, not a step behind it
    const ax = w[0] + (w[0] - q.wx) / dt * PLANT.ahead, az = w[1] + (w[1] - q.wz) / dt * PLANT.ahead, err = Math.hypot(ax - q.x, az - q.z);
    if (err > PLANT.reach * (skid ? 2.5 : 1) && (!o.step || err > PLANT.reach * 2.5)) q.step = { t: 0, x0: q.x, z0: q.z, dur: Math.min(PLANT.durMax, PLANT.durMin + err * 0.15), h: Math.min(0.12, PLANT.lift + err * 0.08) };
  }
  for (const s of ['R', 'L']) { pl[s].wx = want[s][0]; pl[s].wz = want[s][1]; }
  // the pose itself carries the planted feet (in the body's frame as it stands now), so whatever takes over from this clip (the next
  // clip's start, the idle's blend) starts from where the feet are, not where the clip had them: no pop at the hand-over
  const sc = ent.scale || 1;
  for (const s of ['R', 'L']) { const q = pl[s]; if (!q.down) continue; const dx = q.x - ent.x, dz = q.z - ent.z; p['f' + s + 'x'] = (-cy * dx + sy * dz) / sc; p['f' + s + 'z'] = (sy * dx + cy * dz) / sc; p['f' + s + 'y'] += q.lift || 0; }
}
// A clip whose arms come in slowly (clip.armsIn, seconds; 2026-11-26, the animation pass): a landing is the legs' and the trunk's, but its
// keys carry a whole guard, so whatever the arms and the blade were doing in the air (a reversed grip, a hurt's flail) was yanked to it in
// three frames (Vee's blade at 7,000 m/s² on every landing, dev/tools/pop-audit.mjs). The arms ease from where they were to the clip's
// over armsIn; the legs and the trunk keep the clip's timing
const ARM_CH = ['rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'grip', 'lY', 'lP', 'eR', 'eL'];
function armsIn(start, out, u) {
  const k = u * u * (3 - 2 * u);
  for (const c of ARM_CH) { let d = out[c] - start[c]; if (ANGLE_CH.has(c) && Math.abs(d) > Math.PI) d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); out[c] = start[c] + d * k; }
}
function clip(dur, keys, loop = false) { return { dur, loop, keys }; }
// The moment a clip's blade lands: its first 'snap' key (cached). A hit-stop holds THIS frame, the blade
// already through the body, not the frame before it with the blade still cocked (presentation pass, CI-01).
function strikeT(c) { if (!c) return null; if (c._strikeT === undefined) { const k = c.keys.find((q) => q.e === 'snap'); c._strikeT = c.markers && c.markers.contact !== undefined ? c.markers.contact : k ? k.t : null; } return c._strikeT; }
// the blade's fastest frame on the way into the contact key (the strike's own stretch, solved on build b at 120 Hz; cached per clip and
// build): Q163, 2026-10-15 (FB-787), the freeze held there instead of on the contact key, which on 15 of 17 attacks comes after the
// blade has slowed (pose-read's peak check)
function peakT(c, b) {
  const sT = strikeT(c); if (sT === null || !b) return null;
  const memo = c._peakT || (c._peakT = new Map()); if (memo.has(b)) return memo.get(b);
  const i = c.keys.findIndex((k) => Math.abs(k.t - sT) < 1e-6), t0 = i > 0 ? c.keys[i - 1].t : 0, p = basePose(), J = newJoints(), ent = { x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose: p } }, last = new V3();
  let best = sT, bv = -1;
  for (let t = t0, n = 0; t <= sT + 1e-6; t += 1 / 120, n++) { Animator.evalClip(c, t, A.STANCE, p); solveRig(ent, J); const v = n ? J.tip.distanceTo(last) : 0; if (v > bv) { bv = v; best = t; } last.copy(J.tip); }
  memo.set(b, best); return best;
}
// Clips may name their moments explicitly (GPT's motion manual: "never infer a semantic event from an easing mode"):
// clip.markers = { contact, anticipationEnd, recover, ... } in seconds. strikeT reads markers.contact first, the first 'snap' key otherwise.
const K = (t, p, e = 'inOutSine', chain = 0) => ({ t, p, e, chain });

// ─── Builds (meters) ─────────────────────────────────────────────────────────
const BUILD = {
  player: { hipH: 0.94, torso: 0.52, neck: 0.1, headR: 0.112, ua: 0.29, fa: 0.27, th: 0.46, sh: 0.46, sw: 0.18, blade: 0.98, hilt: 0.26, r: { torsoW: 0.2, torsoD: 0.11, ua: 0.055, fa: 0.045, th: 0.075, sh: 0.058, neck: 0.045 } },
  ronin: { hipH: 0.95, torso: 0.54, neck: 0.09, headR: 0.12, ua: 0.3, fa: 0.28, th: 0.47, sh: 0.47, sw: 0.2, blade: 0.95, hilt: 0.25, r: { torsoW: 0.22, torsoD: 0.14, ua: 0.06, fa: 0.05, th: 0.08, sh: 0.062, neck: 0.05 } },
  gunner: { hipH: 0.96, torso: 0.54, neck: 0.09, headR: 0.115, ua: 0.3, fa: 0.28, th: 0.48, sh: 0.48, sw: 0.19, blade: 1.05, hilt: 0.35, gripOff: 0.36, r: { torsoW: 0.2, torsoD: 0.13, ua: 0.055, fa: 0.045, th: 0.075, sh: 0.058, neck: 0.045 } },
  brute: { hipH: 1.05, torso: 0.68, neck: 0.06, headR: 0.15, ua: 0.38, fa: 0.36, th: 0.52, sh: 0.52, sw: 0.34, blade: 1.25, hilt: 0.2, r: { torsoW: 0.42, torsoD: 0.3, ua: 0.12, fa: 0.11, th: 0.14, sh: 0.11, neck: 0.1 } },
  dancer: { hipH: 0.97, torso: 0.5, neck: 0.11, headR: 0.108, ua: 0.29, fa: 0.28, th: 0.49, sh: 0.49, sw: 0.17, blade: 0.62, hilt: 0.14, r: { torsoW: 0.16, torsoD: 0.1, ua: 0.045, fa: 0.038, th: 0.065, sh: 0.05, neck: 0.04 } },
  caster: { hipH: 0.93, torso: 0.54, neck: 0.1, headR: 0.115, ua: 0.3, fa: 0.28, th: 0.46, sh: 0.46, sw: 0.19, blade: 0, hilt: 0, r: { torsoW: 0.2, torsoD: 0.14, ua: 0.05, fa: 0.045, th: 0.07, sh: 0.055, neck: 0.045 } },
};

// ─── Solve: joint positions in world space ───────────────────────────────────
const _F = new V3(), _Rt = new V3(), _U = new V3(0, 1, 0), _t1 = new V3(), _t2 = new V3(), _t3 = new V3(), _q = new THREE.Quaternion();
function frame(yaw, F, Rt) { F.set(Math.sin(yaw), 0, Math.cos(yaw)); Rt.set(-Math.cos(yaw), 0, Math.sin(yaw)); } // Rt = F × U
function dirIn(F, Rt, yaw, pitch, out) {
  const cp = Math.cos(pitch);
  return out.set(0, 0, 0).addScaledVector(F, Math.cos(yaw) * cp).addScaledVector(Rt, Math.sin(yaw) * cp).addScaledVector(_U, Math.sin(pitch));
}
// IK reach, observed (GPT's motion manual: "Claude must know that its requested pose was changed"): with RigDebug.on, every
// time a limb can't reach what the pose asked for, the shortfall is counted (and the worst kept), so a tool can report
// "this clip asks the arm for 18 cm more than it has". Off, it costs one comparison.
// standing like people off-combat (ent.standTall): the straighter leg's knee bend, a relaxed standing person's 10-15° (FB-1249)
const STAND_KNEE = 12 * Math.PI / 180;
const RigDebug = { on: false, clamps: 0, worst: 0, by: new Map(), reset() { this.clamps = 0; this.worst = 0; this.by.clear(); } }; // by: the worst per limb (keyed by its hand or foot joint)
// The limbs' limits (CS-238 step 5, 2026-10-15; every body's since Q167, 2026-10-17, FB-939, its row and the off path gone): a soft reach, the
// limb easing towards straight over its last 4% instead of snapping to it (soft IK), and a fold floor, an elbow closing no tighter than
// 25° inside and a knee 30°, where a body's own flesh stops it (the round-1 audit: hurt's elbow at 16°, mantle's knee at 21°)
// An elbow's default pole: down, a little back, out to its side (sg: +1 right, -1 left), ax the shoulder-to-hand line. Where the hand lies along
// it (an arm swept down-back-out: Vee's air arms) its part off the arm vanished and the elbow swapped sides in a frame (her jump's arm twitch,
// 2026-12-07). For Vee (lean) within ~25° of it the pole leans on back, so her elbow keeps its side (veemove.js elbowTo and wrist read the same)
function armPole(J, sg, ax, out, lean = false) {
  out.copy(_U).multiplyScalar(-1).addScaledVector(J.cF, -0.35).addScaledVector(J.cRt, 0.55 * sg);
  if (!lean) return out;
  const c = out.dot(ax) / out.length(), off = Math.sqrt(Math.max(0, 1 - c * c)), t = Math.min(1, Math.max(0, (0.45 - off) / 0.25)), w = t * t * (3 - 2 * t);
  if (w > 0) out.addScaledVector(J.cF, -1.2 * w);
  return out;
}
// Vee's elbow swivel (its turn about the shoulder-to-hand line), capped at ARM_SWIVEL rad/s: wherever a pole still passes along the arm (a
// fast hand, an authored pole, a grip) the elbow swings round in an arc instead of swapping sides in a frame. Its state on her joints (J)
const ARM_SWIVEL = 13;
const _sw1 = new V3(), _sw2 = new V3(), _sw3 = new V3(), _sw4 = new V3();
function armSwivel(J, k, S, H, pole) {
  const ax = _sw1.subVectors(H, S).normalize(), u = _sw2.copy(pole).addScaledVector(ax, -pole.dot(ax)), n = u.length(), key = 'swivel' + k;
  if (n < 1e-6) return; u.multiplyScalar(1 / n);
  const now = typeof Time !== 'undefined' ? Time.game : 0, P = J[key];
  if (!P) { J[key] = { u: u.clone(), t: now }; return; }
  const dt = Math.min(0.1, Math.max(0, now - P.t)); P.t = now;
  const q = _sw3.copy(P.u).addScaledVector(ax, -P.u.dot(ax)); if (q.lengthSq() < 1e-8) { P.u.copy(u); return; } q.normalize();
  const ang = Math.atan2(ax.dot(_sw4.crossVectors(q, u)), q.dot(u)), cap = ARM_SWIVEL * dt;
  if (Math.abs(ang) > cap) { u.copy(q).applyAxisAngle(ax, Math.sign(ang) * cap); pole.copy(u).multiplyScalar(n).addScaledVector(ax, pole.dot(ax)); }
  P.u.copy(u);
}
function ik3(S, H, a, b, pole, outElbow, outHand, floor = 0.436, soft = 0.04) {
  _t1.subVectors(H, S); let d = _t1.length();
  if (d > 1e-4) {
    const L = a + b, k = soft * L, ds = L - k, dmin = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(floor));
    const d2 = d > ds ? ds + k * (1 - Math.exp(-(d - ds) / k)) : Math.max(d, dmin);
    if (d2 !== d) { _t1.multiplyScalar(d2 / d); d = d2; }
  }
  const maxd = a + b - 0.001;
  if (d > maxd) { if (RigDebug.on) { RigDebug.clamps++; RigDebug.worst = Math.max(RigDebug.worst, d - maxd); RigDebug.by.set(outHand, Math.max(RigDebug.by.get(outHand) || 0, d - maxd)); } _t1.multiplyScalar(maxd / d); d = maxd; }
  d = Math.max(d, 0.02);
  outHand.copy(S).add(_t1);
  const axis = _t1.divideScalar(d);
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
  _t2.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize();
  outElbow.copy(S).addScaledVector(axis, x).addScaledVector(_t2, h);
}
function newJoints() {
  const J = {};
  for (const k of ['root', 'hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'tipL', 'pomL', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL', 'torsoUp', 'F', 'Rt', 'cF', 'cRt', 'bDir', 'lDir', 'faceF', 'scarf']) J[k] = new V3();
  return J;
}
function veeBasis(yaw, pitch, roll, fwd, up, rt) {
  frame(yaw, fwd, rt);
  fwd.applyAxisAngle(rt, -pitch);
  rt.applyAxisAngle(fwd, roll);
  up.crossVectors(rt, fwd);
}
function veeSpine() {
  return { pelvFwd: new V3(), pelvUp: new V3(), pelvRt: new V3(), lumbar: new V3(),
    lumbarFwd: new V3(), lumbarUp: new V3(), lumbarRt: new V3(), chestFwd: new V3(), chestUp: new V3(), chestRt: new V3() };
}
function veeHipSockets(J, b, s) {
  const { pelvRt, pelvUp } = J.spineSeg, width = (b.hipW || 0.1) * s;
  J.hpR.copy(J.hip).addScaledVector(pelvRt, width).addScaledVector(pelvUp, -0.04 * s);
  J.hpL.copy(J.hip).addScaledVector(pelvRt, -width).addScaledVector(pelvUp, -0.04 * s);
}
// Boot space has +Z toward the toes and +Y above the tread. Offsets and
// pivotZ are in unscaled boot metres; origin and treadWorld are world points.
const _bootEuler = new THREE.Euler(0, 0, 0, 'YXZ');
function veeBootTransform(boot, scale) {
  const q = boot.quaternion || (boot.quaternion = new THREE.Quaternion());
  const y = (boot.contactY || 0) * scale, z = (boot.contactZ ?? boot.pivotZ) * scale;
  q.setFromEuler(_bootEuler.set(boot.pitch || 0, boot.yaw || 0, boot.roll || 0, 'YXZ'));
  if (!boot.origin) boot.origin = new V3().set(0, -y, -z).applyQuaternion(q).add(boot.treadWorld);
  if (!boot.treadWorld) boot.treadWorld = new V3().set(0, y, z).applyQuaternion(q).add(boot.origin);
  return boot;
}
function veeBootAnkle(boot, scale, out) {
  return out.copy(boot.ankleOffset).multiplyScalar(scale).applyQuaternion(boot.quaternion).add(boot.origin);
}
// The same upper-body frame is used by the IK solve and by authored sockets.
function rigTorso(ent, J, p) {
  const b = ent.build, s = ent.scale || 1;
  const F = J.F, Rt = J.Rt;
  frame(ent.yaw, F, Rt);
  J.root.set(ent.x, ent.y, ent.z);
  // hips
  J.hip.copy(J.root).addScaledVector(Rt, p.hx * s).addScaledVector(F, p.hz * s).addScaledVector(_U, (b.hipH + p.hy) * s);
  const hipYaw = ent.yaw + p.yaw, chYaw = hipYaw + p.cYaw;
  // (standing like people, ent.standTall 0-1, off-combat only (FB-1249, HQ 2026-11-09): the heroes' 45-48° knees are the hip's height, not
  // the soft reach, so the hip rises until the straighter leg bends STAND_KNEE, never past what the other foot allows; unset in combat)
  const tall = p._vee ? 0 : ent.standTall || 0;
  if (tall > 0) { frame(hipYaw, _t1, _t2); const hw = b.hipW || 0.1, a = b.th, c = b.sh, dT = Math.sqrt(a * a + c * c + 2 * a * c * Math.cos(STAND_KNEE)); let lift = 0.12;
    for (const sg of [1, -1]) { const fx = sg > 0 ? p.fRx : p.fLx, fz = sg > 0 ? p.fRz : p.fLz, fy = sg > 0 ? p.fRy : p.fLy;
      const dx = fx - p.hx - _t2.dot(Rt) * hw * sg, dz = fz - p.hz - _t2.dot(F) * hw * sg, h2 = dx * dx + dz * dz;
      lift = Math.min(lift, h2 < dT * dT ? Math.sqrt(dT * dT - h2) - (b.hipH + p.hy - 0.04 - fy) : 0); }
    J.hip.addScaledVector(_U, Math.max(0, lift) * tall * s); }
  frame(chYaw, J.cF, J.cRt);
  const lean = p.lean + p.cLean;
  // torso direction: up, pitched forward by lean, rolled sideways
  J.torsoUp.set(0, 0, 0).addScaledVector(_U, Math.cos(lean) * Math.cos(p.roll)).addScaledVector(J.cF, Math.sin(lean)).addScaledVector(J.cRt, Math.sin(p.roll) * Math.cos(lean)).normalize();
  J.neck.copy(J.hip).addScaledVector(J.torsoUp, b.torso * s);
  const vee = p._vee;
  if (vee) {
    const seg = J.spineSeg = J.spineSeg || veeSpine();
    veeBasis(hipYaw, vee.pelvisPitch || 0, -(p.pR || 0), seg.pelvFwd, seg.pelvUp, seg.pelvRt);
    const lumbarYaw = hipYaw + (vee.lumbarYaw || 0), lumbarPitch = p.lean + (vee.lumbarPitch || 0), lumbarRoll = p.roll + (vee.lumbarRoll || 0);
    veeBasis(lumbarYaw, lumbarPitch, lumbarRoll, seg.lumbarFwd, seg.lumbarUp, seg.lumbarRt);
    veeBasis(chYaw + (vee.lumbarYaw || 0) + (vee.chestYaw || 0), lumbarPitch + p.cLean + (vee.chestPitch || 0),
      lumbarRoll + (vee.chestRoll || 0), seg.chestFwd, seg.chestUp, seg.chestRt);
    J.lumbar = seg.lumbar.copy(J.hip).addScaledVector(seg.lumbarUp, b.torso * s * 0.45);
    J.neck.copy(J.lumbar).addScaledVector(seg.chestUp, b.torso * s * 0.55);
    J.torsoUp.copy(seg.chestUp);
    // The hand and blade channels keep their horizontal yaw and world-up encoding.
    frame(chYaw + (vee.lumbarYaw || 0) + (vee.chestYaw || 0), J.cF, J.cRt);
    veeHipSockets(J, b, s);
  } else if (J.spineSeg) {
    delete J.spineSeg; delete J.lumbar;
  }
}
// ent: { x, y, z, yaw, build, anim.pose }
function solveRig(ent, J, pose = ent.anim.pose, work = null) {
  const b = ent.build, p = pose, s = ent.scale || 1, vee = p._vee, F = J.F, Rt = J.Rt, veeArm = !!vee || ent.hero === 'vee'; // (veeArm: her elbows' lean and swivel cap, armPole, in every state)
  rigTorso(ent, J, p);
  const hipYaw = ent.yaw + p.yaw, lean = p.lean + p.cLean;
  // head
  _t3.copy(J.torsoUp).multiplyScalar(Math.cos(p.hdP)).addScaledVector(J.cF, Math.sin(p.hdP)).normalize();
  J.head.copy(J.neck).addScaledVector(_t3, (b.neck + b.headR) * s);
  // the face: a little of the head's pitch; where a body asks for it (ent.faceSpine, Vee's run, veemove.js), leaning past ~20° it turns with
  // the head on the spine, so a body near level looks down the road ahead and never keeps its face on the horizon (2026-10-19, FB-1018: the
  // rush's face "turned upwards ... breaking her neck": at a 88° lean the horizon face was a 90° bend of the neck). Every other pose as it was
  // (Vee's segmented spine carries its pitch in _vee, the run's lean and cLean emptied into it: her chest's own pitch is the face's lean)
  const fLean = vee && ent.faceSpine ? lean + (vee.lumbarPitch || 0) + (vee.chestPitch || 0) : lean;
  const fw = clamp01((fLean - 0.35) / 0.45), fwS = fw * fw * (3 - 2 * fw) * (ent.faceSpine || 0);
  dirIn(J.cF, J.cRt, p.hdY, lerp(-p.hdP * 0.6, -(fLean + p.hdP), fwS), J.faceF);
  if (vee) {
    J.headRoll = vee.headRoll || 0;
    const h = J.headBasis || (J.headBasis = { fwd: new V3(), up: new V3(), rt: new V3() });
    h.fwd.copy(J.faceF);
    h.rt.crossVectors(h.fwd, _U).normalize().applyAxisAngle(h.fwd, J.headRoll);
    h.up.crossVectors(h.rt, h.fwd);
  } else if (J.headBasis) {
    delete J.headBasis; delete J.headRoll;
  }
  // shoulders (slightly below the neck point)
  _t1.copy(J.neck).addScaledVector(J.torsoUp, -0.05 * s);
  J.shR.copy(_t1).addScaledVector(J.cRt, b.sw * s).addScaledVector(_U, (-Math.sin(p.roll) * b.sw + (p.sR || 0)) * s);
  J.shL.copy(_t1).addScaledVector(J.cRt, -b.sw * s).addScaledVector(_U, (Math.sin(p.roll) * b.sw + (p.sL || 0)) * s);
  if (vee) {
    const { chestRt, chestFwd, chestUp } = J.spineSeg;
    J.shR.copy(_t1).addScaledVector(chestRt, b.sw * s).addScaledVector(chestUp, (p.sR || 0) * s).addScaledVector(chestFwd, (vee.shRF || 0) * s);
    J.shL.copy(_t1).addScaledVector(chestRt, -b.sw * s).addScaledVector(chestUp, (p.sL || 0) * s).addScaledVector(chestFwd, (vee.shLF || 0) * s);
  }
  // blade direction & right hand
  dirIn(J.cF, J.cRt, p.bY, p.bP, J.bDir);
  dirIn(J.cF, J.cRt, p.aR, 0, _t2);
  const hR = _t3.copy(J.neck).addScaledVector(_t2, p.rR * s).addScaledVector(_U, p.yR * s);
  const poleR = armPole(J, 1, _t1.subVectors(hR, J.shR).normalize(), work ? work.poleR : new V3(), veeArm);
  if (vee?.armPoleMode === 'loco') poleR.copy(J.torsoUp).multiplyScalar(-1).addScaledVector(J.cF, -0.72).addScaledVector(J.cRt, 0.08);
  // (an authored elbow, [right, up, forward] in the chest's frame: the walk's carries, veemove.js walkCarry, same tick as the hands)
  if (vee?.poleR) poleR.set(0, 0, 0).addScaledVector(J.cRt, vee.poleR[0]).addScaledVector(J.torsoUp, vee.poleR[1]).addScaledVector(J.cF, vee.poleR[2]);
  if (p.eR) poleR.applyAxisAngle(_t1.subVectors(hR, J.shR).normalize(), p.eR);
  if (veeArm) armSwivel(J, 'R', J.shR, hR, poleR);
  ik3(J.shR, hR, b.ua * s, b.fa * s, poleR, J.elR, J.haR, 0.436, vee?.armSoft ?? 0.04); // (armSoft: Vee's rush, its arms near straight, veemove.js finishRun)
  J.tip.copy(J.haR).addScaledVector(J.bDir, b.blade * (p.bK ?? 1) * s);
  J.pom.copy(J.haR).addScaledVector(J.bDir, -b.hilt * s);
  // left hand: free target, blended onto the hilt by `grip`
  dirIn(J.cF, J.cRt, p.aL, 0, _t2);
  const hL = (work ? work.hL : new V3()).copy(J.neck).addScaledVector(_t2, p.rL * s).addScaledVector(_U, p.yL * s);
  if (p.grip > 0) { const off = b.gripOff !== undefined ? b.gripOff : -Math.min(0.16, b.hilt * 0.6); _t2.copy(J.haR).addScaledVector(J.bDir, off * s); hL.lerp(_t2, clamp01(p.grip)); }
  const poleL = armPole(J, -1, _t1.subVectors(hL, J.shL).normalize(), work ? work.poleL : new V3(), veeArm);
  if (vee?.armPoleMode === 'loco') poleL.copy(J.torsoUp).multiplyScalar(-1).addScaledVector(J.cF, -0.72).addScaledVector(J.cRt, -0.08);
  if (vee?.poleL) poleL.set(0, 0, 0).addScaledVector(J.cRt, vee.poleL[0]).addScaledVector(J.torsoUp, vee.poleL[1]).addScaledVector(J.cF, vee.poleL[2]);
  if (p.eL) poleL.applyAxisAngle(_t1.subVectors(hL, J.shL).normalize(), p.eL);
  if (veeArm) armSwivel(J, 'L', J.shL, hL, poleL);
  ik3(J.shL, hL, b.ua * s, b.fa * s, poleL, J.elL, J.haL, 0.436, vee?.armSoft ?? 0.04);
  dirIn(J.cF, J.cRt, p.lY, p.lP, J.lDir);
  J.tipL.copy(J.haL).addScaledVector(J.lDir, b.blade * 0.72 * s);
  J.pomL.copy(J.haL).addScaledVector(J.lDir, -b.hilt * 0.6 * s);
  // legs: feet in the root frame, knees point forward-out
  if (!vee) {
    frame(hipYaw, _t1, _t2);
    // The pelvis's tilt raises one socket and lowers the other.
    const pl = Math.sin(p.pR || 0) * (b.hipW || 0.1);
    J.hpR.copy(J.hip).addScaledVector(_t2, (b.hipW || 0.1) * s).addScaledVector(_U, (-0.04 + pl) * s);
    J.hpL.copy(J.hip).addScaledVector(_t2, -(b.hipW || 0.1) * s).addScaledVector(_U, (-0.04 - pl) * s);
  }
  const fR = (work ? work.fR : new V3()).copy(J.root).addScaledVector(Rt, p.fRx * s).addScaledVector(F, p.fRz * s).addScaledVector(_U, p.fRy * s);
  const fL = (work ? work.fL : new V3()).copy(J.root).addScaledVector(Rt, p.fLx * s).addScaledVector(F, p.fLz * s).addScaledVector(_U, p.fLy * s);
  const fp = ent.anim && ent.anim.plant; // (planted feet: held in the world, or on their step's arc; Animator footPlant)
  if (fp && fp.on) for (const [q, f] of [[fp.R, fR], [fp.L, fL]]) if (q.down) { f.x = q.x; f.z = q.z; } // (the lift is in the pose)
  if (vee?.bootR) veeBootAnkle(J.bootR = veeBootTransform(vee.bootR, s), s, fR);
  else if (J.bootR) delete J.bootR;
  if (vee?.bootL) veeBootAnkle(J.bootL = veeBootTransform(vee.bootL, s), s, fL);
  else if (J.bootL) delete J.bootL;
  const pkR = (work ? work.pkR : new V3()).copy(F).addScaledVector(Rt, 0.25), pkL = (work ? work.pkL : new V3()).copy(F).addScaledVector(Rt, -0.25);
  if (vee?.kneePoleMode === 'narrow') { pkR.copy(F); pkL.copy(F); }
  if (p.kR) pkR.applyAxisAngle(_t1.subVectors(fR, J.hpR).normalize(), p.kR);
  if (p.kL) pkL.applyAxisAngle(_t1.subVectors(fL, J.hpL).normalize(), p.kL);
  // (a body's own soft reach, opt-in: the townsfolk stand on near-straight knees, legSoft 0.012; every other body the 4% it always had.
  // The cast lane, HQ's reset, 2026-11-06: the 4% left every standing townsperson's knees bent ~30°, a fighter's crouch)
  // (standing tall: the townsfolk's near-straight soft reach as well, or the 4% eats the lift back)
  const tall = ent.standTall || 0, soft = tall > 0 ? lerp(b.legSoft || 0.04, 0.012, tall) : b.legSoft || 0.04;
  ik3(J.hpR, fR, b.th * s, b.sh * s, pkR, J.knR, J.ftR, 0.524, J.bootR ? 0 : soft);
  ik3(J.hpL, fL, b.th * s, b.sh * s, pkL, J.knL, J.ftL, 0.524, J.bootL ? 0 : soft);
  // scarf anchor: back of the neck
  J.scarf.copy(J.neck).addScaledVector(J.cF, -0.07 * s).addScaledVector(J.torsoUp, -0.02 * s);
  // somersault: rotate everything about the hips
  if (p.flip) {
    _q.setFromAxisAngle(Rt, -p.flip);
    for (const k of ['neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'tipL', 'pomL', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL', 'scarf']) J[k].sub(J.hip).applyQuaternion(_q).add(J.hip);
    for (const k of ['torsoUp', 'bDir', 'lDir', 'faceF', 'cF']) J[k].applyQuaternion(_q);
  }
  return J;
}

// ─── Figure: meshes placed from joints ──────────────────────────────────────
const _up = new V3(0, 1, 0), _dir = new V3(), _mid = new V3(), _m4 = new THREE.Matrix4();
function placeBetween(mesh, a, b) {
  _dir.subVectors(b, a); const L = _dir.length() || 1e-4; _dir.divideScalar(L);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_up, _dir);
}
function capsule(r, len, mat) { return new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, 10), mat); }

// curved, tapering blade geometry pointing +Y from the hand
function bladeGeometry(len, w = 0.034, curve = 0.05) {
  const shape = [];
  const N = 12;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = t * len, x = Math.sin(t * Math.PI * 0.5) * curve * len * 0.35;
    const width = w * (1 - Math.pow(t, 3) * 0.85) * (t > 0.93 ? (1 - (t - 0.93) / 0.07) : 1);
    pts.push([x, y, width]);
  }
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const [x, y, wd] = pts[i];
    pos.push(x - wd * 0.5, y, 0, x + wd * 0.5, y, 0.0, x, y, 0.006);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 3, b = a + 3;
    idx.push(a, b, a + 2, b, b + 2, a + 2, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2, a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ── the heroes' katana (CS-180; the user, 2026-10-02: "why's Vee's sword a fucking stick?"; picked for the clothes pass, 2026-10-06, night):
// a curved, single-edged blade, its back toward the curve and its edge on the outside of it, in a shinogi section (a ridge nearer the
// back, the face falling from it to the edge), the steel dark at the back and polished bright toward the edge (vertex colours under the
// blade's tint, so the streak and the parry still colour it); its tip a kissaki, the edge sweeping up to the back; a bright line along
// the edge itself, following the curve. A brass habaki, an oval iron tsuba, an oval tsuka wrapped in dark cord over pale diamonds, a
// kashira. Built along +y from the hand (the guard at the grip), the back toward +x. ──
function katanaGeometry(len) {
  const N = 30, pos = [], col = [], idx = [], edge = [], cx = (t) => 0.026 * t * t; // (the curve: straight at the guard, ~2.6 cm off the line at the tip)
  // (each section: the back, the ridge, the hamon's dark side and its bright side (a wave along the blade: the temper line), the edge, and
  // the same down the other face; the steel dark at the back, the polished edge bright past the hamon)
  const R8 = 8;
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = t * len, c = cx(t), w = lerp(0.031, 0.023, t), th = lerp(0.0072, 0.0048, t), k = sstep(0.9, 1.0, t), back = c + w / 2 * (1 - k * 0.15), ridge = back - w * 0.3 * (1 - k), ed = lerp(c - w / 2, back, Math.pow(k, 1.4)), h = th / 2 * (1 - Math.pow(k, 2) * 0.9);
    const hf = 0.5 + 0.09 * Math.sin(t * 46) + 0.04 * Math.sin(t * 17 + 1), hm = lerp(ridge, ed, hf), hh = h * (1 - hf), hm2 = hm - 0.0006;
    pos.push(back, y, 0, ridge, y, h, hm, y, hh, hm2, y, hh * 0.98, ed, y, 0, hm2, y, -hh * 0.98, hm, y, -hh, ridge, y, -h);
    col.push(0.2, 0.21, 0.24, 0.3, 0.31, 0.34, 0.36, 0.37, 0.4, 1.15, 1.16, 1.2, 1.5, 1.5, 1.5, 1.15, 1.16, 1.2, 0.36, 0.37, 0.4, 0.3, 0.31, 0.34); edge.push([ed - 0.0004, y]);
  }
  for (let i = 0; i < N; i++) for (let q = 0; q < R8; q++) { const a = i * R8 + q, b = i * R8 + (q + 1) % R8, c2 = a + R8, d = b + R8; idx.push(a, c2, b, b, c2, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the edge's line: a thin strip along the edge, both faces
  const ep = [], ei = []; edge.forEach(([x, y], i) => { const w = 0.0009 * (1 - Math.pow(i / N, 6)); ep.push(x, y, -w, x, y, w); if (i) { const a = (i - 1) * 2; ei.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); eg.setIndex(ei);
  // the scabbard (saya) along the same curve, an oval round the blade
  const sp = [], si = [], S = 10; for (let i = 0; i <= N; i++) { const t = i / N, y = t * (len + 0.035), c = cx(Math.min(1, t)) + 0.002; for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2; sp.push(c + Math.cos(a) * 0.021 * (1 - 0.25 * t * t), y, Math.sin(a) * 0.0135); } if (i) for (let j = 0; j < S; j++) { const a = (i - 1) * S + j, b = (i - 1) * S + (j + 1) % S; si.push(a, a + S, b, b, a + S, b + S); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals();
  return { blade: g, edge: eg, saya: sg, tip: [cx(1), len] };
}
function tsukaGeometry(len) { // an oval grip a little waisted, the cord's diamonds pale between dark wraps
  const N = 26, S = 14, pos = [], col = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, y = -t * len, wst = 1 - 0.06 * Math.sin(Math.PI * t); for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, u = y / 0.024, v = a / Math.PI, dd = Math.abs(((u + v) % 1 + 1) % 1 - 0.5) + Math.abs(((u - v) % 1 + 1) % 1 - 0.5), dia = dd < 0.32 ? 1 : 0, r = 1 + (dia ? -0.04 : 0.03); pos.push(Math.cos(a) * 0.0135 * wst * r, y, Math.sin(a) * 0.0112 * wst * r); const c = dia ? 0.11 : 0.022; col.push(c, c * 0.95, c * 1.05); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

class Figure {
  constructor(build, { rim = '#efe8d8', base = '#0a0910', weapon = 'katana', blade = '#8e9aac', accessories = [], katana = '' } = {}) {
    this.build = build;
    const mat = makeInk(rim, base); this.mat = mat;
    const back = makeInk(rim, '#141220', 0.6); this.backMat = back;
    const r = build.r;
    const g = new THREE.Group(); this.group = g;
    const prof = [[0.0, 0.0], [0.78, 0.02], [0.9, 0.12], [0.72, 0.36], [0.82, 0.62], [1.0, 0.82], [0.92, 0.94], [0.5, 1.0], [0.0, 1.02]].map(([r, y]) => new THREE.Vector2(r, y));
    this.torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), mat);
    this.pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat);
    this.head = new THREE.Mesh(new THREE.SphereGeometry(build.headR, 16, 12), mat);
    this.neckM = capsule(r.neck, build.neck + 0.04, mat);
    this.uaR = capsule(r.ua, build.ua, mat); this.faR = capsule(r.fa, build.fa, mat);
    this.uaL = capsule(r.ua, build.ua, back); this.faL = capsule(r.fa, build.fa, back);
    this.thR = capsule(r.th, build.th, mat); this.shR = capsule(r.sh, build.sh, mat);
    this.thL = capsule(r.th, build.th, back); this.shL = capsule(r.sh, build.sh, back);
    this.handR = new THREE.Mesh(new THREE.SphereGeometry(r.fa * 1.25, 8, 6), mat);
    this.handL = new THREE.Mesh(new THREE.SphereGeometry(r.fa * 1.25, 8, 6), back);
    const footG = new THREE.BoxGeometry(r.sh * 1.7, r.sh * 1.1, r.sh * 3.6);
    this.footR = new THREE.Mesh(footG, mat); this.footL = new THREE.Mesh(footG, back);
    g.add(this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL);
    // eye glint
    this.eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: rim === '#efe8d8' ? '#ffffff' : rim }));
    g.add(this.eye);
    // weapons
    this.weapon = weapon;
    this.bladeMat = new THREE.MeshBasicMaterial({ color: blade, side: THREE.DoubleSide, fog: true }); this.bladeBase = new THREE.Color(blade);
    this.edgeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    const hiltMat = new THREE.MeshBasicMaterial({ color: '#1a1016' });
    this.weaponParts = [];
    const addBlade = (len, key) => {
      const bg = new THREE.Group();
      if (katana === 'hero' && key === 'R') { // (the heroes' katana: katanaGeometry)
        const K = katanaGeometry(len); this.bladeMat.vertexColors = true; const iron = new THREE.MeshBasicMaterial({ color: '#1c1b20', fog: true }), cord = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
        const bm = new THREE.Mesh(K.blade, this.bladeMat), edge = new THREE.Mesh(K.edge, this.edgeMat), habaki = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 0.0105), new THREE.MeshBasicMaterial({ color: '#4c3e24', fog: true })); habaki.position.set(0.0005, 0.012, 0);
        const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.0055, 26), iron); tsuba.scale.set(1, 1, 0.86); tsuba.position.y = -0.003;
        const hilt = new THREE.Mesh(tsukaGeometry(build.hilt), cord); hilt.position.y = -0.006; const kashira = new THREE.Mesh(new THREE.CylinderGeometry(0.0128, 0.0122, 0.012, 14), iron); kashira.scale.z = 0.84; kashira.position.y = -0.006 - build.hilt;
        const saya = new THREE.Mesh(K.saya, new THREE.MeshBasicMaterial({ color: '#121016', fog: true })); saya.visible = false;
        const kojiri = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.035, 10), new THREE.MeshBasicMaterial({ color: '#c8a050' })); kojiri.scale.z = 0.66; kojiri.position.set(K.tip[0], K.tip[1] + 0.02, 0); kojiri.visible = false;
        bg.add(bm, edge, habaki, tsuba, hilt, kashira, saya, kojiri); g.add(bg); this.weaponParts.push({ g: bg, key, saya, kojiri, bm, edge, habaki }); return;
      }
      const bm = new THREE.Mesh(bladeGeometry(len, weapon === 'twin' ? 0.028 : 0.034), this.bladeMat);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, len * 0.92, 4), this.edgeMat); edge.position.y = len * 0.46;
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 12), hiltMat);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, build.hilt, 6), hiltMat); hilt.position.y = -build.hilt / 2;
      // the scabbard (saya): shown when the entity is sheathed (the iai stances, the sheath click)
      const saya = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, len + 0.04, 8), new THREE.MeshBasicMaterial({ color: '#15101a' })); saya.position.y = (len + 0.04) / 2; saya.scale.z = 0.62; saya.visible = false;
      const kojiri = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.05, 8), new THREE.MeshBasicMaterial({ color: '#c8a050' })); kojiri.position.y = len + 0.02; kojiri.visible = false; // the gold end cap
      bg.add(bm, edge, tsuba, hilt, saya, kojiri); g.add(bg);
      this.weaponParts.push({ g: bg, key, saya, kojiri, bm, edge });
    };
    if (weapon === 'katana') addBlade(build.blade, 'R');
    if (weapon === 'twin') { addBlade(build.blade, 'R'); addBlade(build.blade * 0.72, 'L'); }
    if (weapon === 'rifle') {
      const rg = new THREE.Group();
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, build.blade, 8), new THREE.MeshBasicMaterial({ color: '#3a3440' })); barrel.position.y = build.blade * 0.5 - 0.15;
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, build.hilt, 0.1), new THREE.MeshBasicMaterial({ color: '#2a1c18' })); stock.position.y = -build.hilt * 0.4;
      rg.add(barrel, stock); g.add(rg); this.weaponParts.push({ g: rg, key: 'R' });
    }
    if (weapon === 'club') {
      const cg = new THREE.Group();
      const club = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.035, build.blade, 8), makeInk('#ffb040', '#1c1216', 0.6)); club.position.y = build.blade * 0.5;
      cg.add(club);
      for (let i = 0; i < 14; i++) { const st = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 4), new THREE.MeshBasicMaterial({ color: '#6a5a50' })); const h = 0.45 + (i % 7) * 0.08, a = i * 2.4; st.position.set(Math.cos(a) * 0.09 * h * 1.3, build.blade * h, Math.sin(a) * 0.09 * h * 1.3); st.lookAt(new V3(0, build.blade * h, 0)); st.rotateX(-Math.PI / 2); cg.add(st); }
      g.add(cg); this.weaponParts.push({ g: cg, key: 'R' });
    }
    // accessories
    this.acc = {};
    for (const a of accessories) {
      if (a === 'kasa') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.14, 20, 1, true), makeInk(rim, '#120e10', 1.2)); m.material.side = THREE.DoubleSide; this.acc.kasa = m; g.add(m); }
      if (a === 'cap') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.08, 12), mat); const v = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.1), mat); v.position.set(0, -0.035, 0.08); m.add(v); this.acc.cap = m; g.add(m); }
      if (a === 'horns') { const hg = new THREE.Group(); for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 8), mat); h.position.set(sd * 0.09, 0.12, 0.02); h.rotation.z = -sd * 0.5; hg.add(h); } this.acc.horns = hg; g.add(hg); }
      if (a === 'mask') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#e8e0d8', side: THREE.DoubleSide })); this.acc.mask = m; g.add(m); }
      if (a === 'halo') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.012, 6, 32), new THREE.MeshBasicMaterial({ color: '#ff8a3a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); this.acc.halo = m; g.add(m); }
      if (a === 'robe') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 14, 1, true), makeInk(rim, '#0b0a10', 0.8)); m.material.side = THREE.DoubleSide; this.acc.robe = m; g.add(m); }
      if (a === 'servo') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb060', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.acc.servo = m; g.add(m); } // the wrist servo's light (Hal's; it flares with each tell: boss.js)
      if (a === 'headband') { const m = new THREE.Mesh(new THREE.TorusGeometry(build.headR * 1.01, 0.01, 6, 20), makeInk('#ff5a6a', '#3a0c14', 0.8)); this.acc.headband = m; g.add(m); }
    }
    // (the round blob under every body is gone, 2026-11-26, the user: "remove that circular fake shadow underneath her, hate that shit"; the
    // bodies cast their own on WebGPU. An empty stand-in stays: bodies.js, enemies.js, oath.js and modelskin.js still set its visibility)
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ visible: false })); this.shadow.visible = false;
    this.shadow.rotation.x = -Math.PI / 2; g.add(this.shadow);
    R.actors.add(g);
    this.segs = null; // for afterimages
    this._hit = 0;
  }
  setRim(c, i) { this.mat.uniforms.uRim.value.set(c); this.backMat.uniforms.uRim.value.set(c); if (i !== undefined) { this.mat.uniforms.uRimI.value = i; this.backMat.uniforms.uRimI.value = i * 0.6; } }
  setHit(v) { this.mat.uniforms.uHit.value = v; this.backMat.uniforms.uHit.value = v * 0.7; }
  // The hat, robe, halo and band keep their own light; a body that's been put down dims them too (k: 1 lit, 0 dark)
  dimAccessories(k) {
    for (const key in this.acc) this.acc[key].traverse((o) => {
      const m = o.material; if (!m) return;
      if (m.uniforms && m.uniforms.uRimI) { if (m._rimI0 === undefined) m._rimI0 = m.uniforms.uRimI.value; m.uniforms.uRimI.value = m._rimI0 * k; }
      else if (m.transparent) { if (m._op0 === undefined) m._op0 = m.opacity; m.opacity = m._op0 * k; }
    });
  }
  setVein(v, t) { this.mat.uniforms.uVein.value = v; this.mat.uniforms.uVeinT.value = t; }
  setVisible(v) { this.group.visible = v; }
  setHeadVisible(v) { this.head.visible = v; if (this.neckM) this.neckM.visible = v; for (const k in this.acc) this.acc[k].visible = v; } // (first person: the head steps out of the way)
  ribbonOn() { return true; } // which of the hero's ropes it wears (a dressed hero: dress.js)
  dispose() { R.actors.remove(this.group); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { const i = inkMats.indexOf(o.material); if (i >= 0) inkMats.splice(i, 1); } }); }

  update(J, ent) {
    const b = this.build, r = b.r, s = ent.scale || 1;
    // torso: an elliptical capsule oriented by the chest frame
    _t1.copy(J.torsoUp); _t2.copy(J.cRt).addScaledVector(_t1, -J.cRt.dot(_t1)).normalize(); _t3.crossVectors(_t2, _t1);
    _m4.makeBasis(_t2, _t1, _t3);
    this.torso.quaternion.setFromRotationMatrix(_m4);
    this.torso.position.copy(J.hip).addScaledVector(J.torsoUp, -0.04 * s);
    this.torso.scale.set(r.torsoW * s, (b.torso + 0.02) * s, r.torsoD * s);
    this.pelvis.position.copy(J.hip); this.pelvis.quaternion.copy(this.torso.quaternion); this.pelvis.scale.set(r.torsoW * 0.85 * s, r.torsoW * 0.55 * s, r.torsoD * 0.9 * s);
    this.head.position.copy(J.head); this.head.scale.setScalar(s);
    placeBetween(this.neckM, J.neck, J.head); this.neckM.scale.setScalar(s);
    placeBetween(this.uaR, J.shR, J.elR); placeBetween(this.faR, J.elR, J.haR);
    placeBetween(this.uaL, J.shL, J.elL); placeBetween(this.faL, J.elL, J.haL);
    placeBetween(this.thR, J.hpR, J.knR); placeBetween(this.shR, J.knR, J.ftR);
    placeBetween(this.thL, J.hpL, J.knL); placeBetween(this.shL, J.knL, J.ftL);
    for (const m of [this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL]) m.scale.setScalar(s);
    this.handR.position.copy(J.haR); this.handL.position.copy(J.haL); this.handR.scale.setScalar(s); this.handL.scale.setScalar(s);
    for (const [f, ft] of [[this.footR, J.ftR], [this.footL, J.ftL]]) { f.position.copy(ft); f.position.y += r.sh * 0.3 * s; f.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.F); f.scale.setScalar(s); }
    // eye: on the face, looking where the head looks
    this.eye.position.copy(J.head).addScaledVector(J.faceF, b.headR * 0.92 * s).addScaledVector(_U, 0.015 * s).addScaledVector(J.cRt, 0.035 * s);
    this.eye.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.faceF);
    // weapons: orient the blade in the chest's heading frame so turning in the world never twists the edge like a compass needle
    // (2026-12-02: setFromUnitVectors(_up, dir) rolled the blade by -ent.yaw, flipping the edge sideways at 90° and upside down at 180°)
    const chYaw = Math.atan2(J.cF.x, J.cF.z);
    _q.setFromAxisAngle(_U, chYaw);
    for (const w of this.weaponParts) {
      const hand = w.key === 'R' ? J.haR : J.haL, dir = w.key === 'R' ? J.bDir : J.lDir;
      w.g.position.copy(hand);
      _t1.copy(dir).applyAxisAngle(_U, -chYaw);
      w.g.quaternion.setFromUnitVectors(_up, _t1).premultiply(_q);
      // edge faces away from the body a little: roll around the blade
      w.g.rotateY((ent.anim.pose.bR || 0) + Math.PI / 2);
      w.g.scale.setScalar(s);
      if (w.key === 'R' && w.bm) { const k = ent.anim.pose.bK ?? 1; w.bm.scale.y = w.edge.scale.y = k; } // (the blade that grows: the steel, never the hilt)
      if (w.saya) { const sh = w.key === 'R' && ent.sheathed; w.saya.visible = w.kojiri.visible = !!sh; w.bm.visible = w.edge.visible = !sh; if (w.habaki) w.habaki.visible = !sh; }
    }
    // accessories
    const hq = new THREE.Quaternion().setFromUnitVectors(_up, J.torsoUp);
    if (this.acc.kasa) { this.acc.kasa.position.copy(J.head).addScaledVector(J.torsoUp, b.headR * 0.9 * s); this.acc.kasa.quaternion.copy(hq); }
    if (this.acc.cap) { this.acc.cap.position.copy(J.head).addScaledVector(J.torsoUp, b.headR * 0.85 * s); this.acc.cap.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.faceF); }
    if (this.acc.horns) { this.acc.horns.position.copy(J.head); this.acc.horns.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.faceF); this.acc.horns.scale.setScalar(s); }
    if (this.acc.mask) { this.acc.mask.position.copy(J.head).addScaledVector(J.faceF, 0.015); this.acc.mask.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.faceF); this.acc.mask.rotateY(-Math.PI / 2); this.acc.mask.material.color.set('#e8e0d8').multiplyScalar(FX.lit); }
    // lights out: steel is the one thing that still catches light (the player sets its own blade)
    if (ent !== Player) glintBlade(this, this.bladeMat.color.copy(this.bladeBase));
    if (this.acc.halo) { this.acc.halo.position.copy(J.head).addScaledVector(J.faceF, -0.1); this.acc.halo.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.faceF); }
    if (this.acc.robe) { this.acc.robe.position.copy(J.hip).addScaledVector(_U, -0.42); this.acc.robe.quaternion.identity(); this.acc.robe.rotation.y = ent.yaw; }
    if (this.acc.servo) { const k = ent.servoK || 0; this.acc.servo.position.copy(J.haR).lerp(J.elR, 0.16); this.acc.servo.scale.setScalar(s * (0.8 + 1.8 * k)); this.acc.servo.material.color.set(ent.servoCol || '#ffb060').multiplyScalar(0.35 + 1.6 * k); }
    if (this.acc.headband) { this.acc.headband.position.copy(J.head).addScaledVector(J.torsoUp, 0.03); this.acc.headband.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.torsoUp); }
    // squash & stretch (decorative only) about the feet
    const sq = clamp((ent.anim.pose.sq || 1) * (ent.sqFx || 1), 0.5, 1.6);
    this.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.group.position.set(ent.x * (1 - 1 / Math.sqrt(sq)), ent.y * (1 - sq), ent.z * (1 - 1 / Math.sqrt(sq)));
    // afterimage segments
    if (!this.segs) this.segs = [[new V3(), new V3(), r.torsoW * 0.8], [new V3(), new V3(), r.ua], [new V3(), new V3(), r.fa], [new V3(), new V3(), r.ua], [new V3(), new V3(), r.fa], [new V3(), new V3(), r.th], [new V3(), new V3(), r.sh], [new V3(), new V3(), r.th], [new V3(), new V3(), r.sh], [new V3(), new V3(), b.headR * 0.9], [new V3(), new V3(), 0.012]];
    const S = this.segs;
    S[0][0].copy(J.hip); S[0][1].copy(J.neck);
    S[1][0].copy(J.shR); S[1][1].copy(J.elR); S[2][0].copy(J.elR); S[2][1].copy(J.haR);
    S[3][0].copy(J.shL); S[3][1].copy(J.elL); S[4][0].copy(J.elL); S[4][1].copy(J.haL);
    S[5][0].copy(J.hpR); S[5][1].copy(J.knR); S[6][0].copy(J.knR); S[6][1].copy(J.ftR);
    S[7][0].copy(J.hpL); S[7][1].copy(J.knL); S[8][0].copy(J.knL); S[8][1].copy(J.ftL);
    S[9][0].copy(J.head).addScaledVector(J.torsoUp, -0.08); S[9][1].copy(J.head).addScaledVector(J.torsoUp, 0.08);
    if (b.blade > 0 && this.weapon !== 'none') { S[10][0].copy(J.haR); S[10][1].copy(J.tip); } else { S[10][0].copy(J.hip); S[10][1].copy(J.hip); }
  }
}

// ─── Verlet rope + camera-facing ribbon (scarves, hair, coat tails) ──────────
class Rope3 {
  constructor(n, seg, x, y, z) { this.n = n; this.seg = seg; this.pts = []; for (let i = 0; i < n; i++) this.pts.push({ x, y: y - i * seg, z, px: x, py: y - i * seg, pz: z }); }
  reset(x, y, z) { for (const p of this.pts) { p.x = p.px = x; p.y = p.py = y; p.z = p.pz = z; } }
  update(ax, ay, az, dt, { gravity = 9, wind = [0, 0, 0], drag = 0.06, flutter = 0, time = 0, floor = -1e9 } = {}) {
    const pts = this.pts, dt2 = dt * dt;
    pts[0].x = pts[0].px = ax; pts[0].y = pts[0].py = ay; pts[0].z = pts[0].pz = az;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], k = 1 - drag;
      const vx = (p.x - p.px) * k, vy = (p.y - p.py) * k, vz = (p.z - p.pz) * k;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      const fl = flutter ? Math.sin(time * 17 + i * 1.3) * flutter * (i / pts.length) : 0;
      p.x += vx + (wind[0] + fl * 0.4) * dt2; p.y += vy + (-gravity + wind[1] + fl) * dt2; p.z += vz + (wind[2] + fl * 0.3) * dt2;
      if (p.y < floor) p.y = floor;
    }
    for (let it = 0; it < 4; it++) for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, diff = (d - this.seg) / d;
      if (i === 1) { b.x -= dx * diff; b.y -= dy * diff; b.z -= dz * diff; }
      else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; a.z += dz * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; b.z -= dz * diff * 0.5; }
    }
  }
  // no link longer than k times its length, root to tip ("follow the leader", Müller et al. 2012), the old position moved with it so its
  // speed is kept: the four passes above can't hold a rope whose root moves fast (Vee's hair at 20 m/s was 2.5 times its length at 60 fps,
  // 2026-10-07, the user: "At high speeds they get so ridiculously long")
  cap(k = 1) {
    const pts = this.pts, m = this.seg * k;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
      if (d > m) { const f = m / d - 1, ox = dx * f, oy = dy * f, oz = dz * f; b.x += ox; b.y += oy; b.z += oz; b.px += ox; b.py += oy; b.pz += oz; }
    }
  }
}
const GLINT = new THREE.Color(2.6, 2.5, 2.3);
function glintBlade(fig, col, rest = 0.35) {
  const g = 1 - FX.lit;
  if (g > 0.001) col.lerp(GLINT, g * 0.85);
  fig.edgeMat.opacity = Math.max(rest, 0.35 + g * 0.65);
}

class Ribbon {
  constructor(n, w0, w1, color, { additive = false, opacity = 1 } = {}) {
    this.n = n; this.w0 = w0; this.w1 = w1;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: additive || opacity < 1, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive, fog: true });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    this.g = g;
    R.actors.add(this.mesh);
  }
  update(pts) {
    const cam = R.camera.position, n = this.n, P = this.pos;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i];
      let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const vx = cam.x - p.x, vy = cam.y - p.y, vz = cam.z - p.z;
      let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx;
      const L = Math.hypot(sx, sy, sz) || 1; const w = lerp(this.w0, this.w1, i / (n - 1)) * 0.5;
      sx = sx / L * w; sy = sy / L * w; sz = sz / L * w;
      P[i * 6] = p.x - sx; P[i * 6 + 1] = p.y - sy; P[i * 6 + 2] = p.z - sz;
      P[i * 6 + 3] = p.x + sx; P[i * 6 + 4] = p.y + sy; P[i * 6 + 5] = p.z + sz;
    }
    this.g.attributes.position.needsUpdate = true;
    this.g.computeBoundingSphere();
  }
  dispose() { R.actors.remove(this.mesh); this.g.dispose(); this.mat.dispose(); }
}

// ─── Blade smear: the arc the blade drew, filled from the hilt to the tip ─────
// (Combat Gods, standard 5, Remake 4:02+06: the films' smear is a solid white crescent filling the blade's whole arc from the hilt, there
// 1 to 3 film frames and gone. Built in 2026-10-18, the user: "I really like the new sword trail, the whitish one? It's sick!" (FB-975);
// before, a thin band at the tip that faded toward the hilt.) A hero's trail is white and grows with their parry streak ("Maybe we should
// make the trailer cooler and cooler the more parries you got"): held longer so it draws more of the swing, a little brighter, its inner fill
// taking the streak tier's colour, and from about 8 parries a ghost crescent beyond the tip, a few frames behind. It all follows
// streakGlow (util.js: the curve Vee's blade and Clyde's rig already glow by), so a hit that breaks the streak puts it back at once.
// Settings → Effects → Trail grows with the streak scales it (0 keeps the white trail as it was). An enemy's trail keeps its colour: red
// on a parry-only blow, gold on a heavy one, the tells.
class Smear {
  constructor(color = '#e6f6ff', max = 18, hero = false) {
    this.max = max; this.hist = []; this.hero = hero; this.keep = 0.09; this.glow = 0;
    const mk = () => {
      const g = new THREE.BufferGeometry(), pos = new Float32Array(max * 2 * 3), col = new Float32Array(max * 2 * 3);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
      const idx = []; for (let i = 0; i < max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = false; mesh.visible = false; R.actors.add(mesh);
      return { g, pos, col, mesh };
    };
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = mk(); this.g = m.g; this.pos = m.pos; this.col = m.col; this.mesh = m.mesh;
    this.ghost = hero ? mk() : null; // (one more draw call, drawn only from about 8 parries)
    this.color = new THREE.Color(color); this.tint = new THREE.Color();
  }
  push(hilt, tip, body, t) {
    if (this.holdUntil > t) return; // holding the arc after a strike: the curve the blade drew stays drawn
    this.hist.push({ hx: hilt.x, hy: hilt.y, hz: hilt.z, tx: tip.x, ty: tip.y, tz: tip.z, bx: body.x, by: body.y, bz: body.z, t });
    while (this.hist.length > this.max || (this.hist.length && t - this.hist[0].t > this.keep)) this.hist.shift();
  }
  // streak: the parries in the hero's streak (Combat.streak, or a partner's net.sk); an enemy passes none
  update(color, streak = 0) {
    if (Smear.style === 'crescent') return this.crescent();
    const H = this.hist, n = H.length;
    // blade motion relative to the body: running doesn't smear, swinging does
    let sp = 0;
    for (let i = 1; i < n; i++) sp += Math.hypot((H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz));
    const k = clamp01((sp - 0.6) / 1.6);
    if (color) this.color.set(color);
    const sc = this.hero && typeof Settings !== 'undefined' ? Settings.get('trailStreak') : 0, g = this.glow = this.hero ? Math.min(1.5, streakGlow(streak) * sc) : 0;
    this.keep = 0.09 + 0.06 * g; // (at 20 parries 0.14 s of the swing instead of 0.09)
    const wk = 1.7 * (1 + 0.12 * g), fill = 0.35 + 0.12 * g, P = this.pos, C = this.col; // (brightness grows only a little: at 0.4 the finisher at 20 parries washed 8% of the frame white; the length, colour and ghost carry it)
    const er = this.hero ? 1 : this.color.r, eg = this.hero ? 1 : this.color.g, eb = this.hero ? 1 : this.color.b; // the edge: white on a hero
    this.tint.setRGB(1, 1, 1).lerp(this.color, this.hero ? Math.min(1, g) : 1); // the fill: white warming to the tier's colour on a hero
    for (let i = 0; i < this.max; i++) {
      const h = H[Math.min(n - 1, Math.max(0, i - (this.max - n)))] || { hx: 0, hy: -99, hz: 0, tx: 0, ty: -99, tz: 0 };
      const u = n > 1 ? clamp01((i - (this.max - n)) / (n - 1)) : 0;
      P[i * 6] = lerp(h.tx, h.hx, 0.97); P[i * 6 + 1] = lerp(h.ty, h.hy, 0.97); P[i * 6 + 2] = lerp(h.tz, h.hz, 0.97);
      P[i * 6 + 3] = h.tx; P[i * 6 + 4] = h.ty; P[i * 6 + 5] = h.tz;
      const a = k * Math.sqrt(u), ai = a * fill * wk;
      C[i * 6] = this.tint.r * ai; C[i * 6 + 1] = this.tint.g * ai; C[i * 6 + 2] = this.tint.b * ai;
      C[i * 6 + 3] = er * a * wk; C[i * 6 + 4] = eg * a * wk; C[i * 6 + 5] = eb * a * wk;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true;
    this.mesh.visible = k > 0.01 && n > 2;
    // the ghost: the same arc three samples behind, past the tip (from 0.9 to 1.2 of the blade), dimmer, in the fill's colour
    const G = this.ghost; if (!G) return;
    const e = clamp01((g - 0.6) / 0.25), lag = 3; G.mesh.visible = this.mesh.visible && e > 0.01 && n > lag + 2; if (!G.mesh.visible) return;
    for (let i = 0; i < this.max; i++) {
      const h = H[Math.min(n - 1 - lag, Math.max(0, i - (this.max - n + lag)))], u = clamp01((i - (this.max - n + lag)) / (n - 1 - lag));
      G.pos[i * 6] = lerp(h.hx, h.tx, 0.9); G.pos[i * 6 + 1] = lerp(h.hy, h.ty, 0.9); G.pos[i * 6 + 2] = lerp(h.hz, h.tz, 0.9);
      G.pos[i * 6 + 3] = lerp(h.hx, h.tx, 1.2); G.pos[i * 6 + 4] = lerp(h.hy, h.ty, 1.2); G.pos[i * 6 + 5] = lerp(h.hz, h.tz, 1.2);
      const a = k * Math.sqrt(u) * e * 0.55 * wk;
      G.col[i * 6] = this.tint.r * a * 0.3; G.col[i * 6 + 1] = this.tint.g * a * 0.3; G.col[i * 6 + 2] = this.tint.b * a * 0.3;
      G.col[i * 6 + 3] = this.tint.r * a; G.col[i * 6 + 4] = this.tint.g * a; G.col[i * 6 + 5] = this.tint.b * a;
    }
    G.g.attributes.position.needsUpdate = true; G.g.attributes.color.needsUpdate = true;
  }
  // Dev only, never on by default (2026-11-04, the Hornet in 3D reference: dev/refs/fx/2026-11-04-crescent/): Smear.style = 'crescent' draws
  // one thin crescent along the tip's path instead of the filled arc, tapered to nothing at both ends, near white with the faintest warm
  // inner edge, 0.10 s of the swing; no streak growth, no ghost. Set only by dev/scenarios/crescent-sheet.js (or by hand in the console).
  crescent() {
    const H = this.hist, n = H.length, P = this.pos, C = this.col;
    let sp = 0;
    for (let i = 1; i < n; i++) sp += Math.hypot((H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz));
    const k = clamp01((sp - 0.6) / 1.6) * 1.6;
    this.keep = 0.10; if (this.ghost) this.ghost.mesh.visible = false;
    for (let i = 0; i < this.max; i++) {
      const h = H[Math.min(n - 1, Math.max(0, i - (this.max - n)))] || { hx: 0, hy: -99, hz: 0, tx: 0, ty: -99, tz: 0 };
      const u = n > 1 ? clamp01((i - (this.max - n)) / (n - 1)) : 0, w = 0.11 * Math.pow(Math.sin(Math.PI * u), 0.85);
      // the width peaks a little behind the blade (u 0.5) and closes to a point at both the oldest sample and the blade itself
      P[i * 6] = lerp(h.tx, h.hx, w); P[i * 6 + 1] = lerp(h.ty, h.hy, w); P[i * 6 + 2] = lerp(h.tz, h.hz, w);
      P[i * 6 + 3] = h.tx; P[i * 6 + 4] = h.ty; P[i * 6 + 5] = h.tz;
      const a = k * (0.45 + 0.55 * u);
      C[i * 6] = a * 0.30; C[i * 6 + 1] = a * 0.20; C[i * 6 + 2] = a * 0.10;
      C[i * 6 + 3] = a; C[i * 6 + 4] = a * 0.98; C[i * 6 + 5] = a * 0.94;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true;
    this.mesh.visible = k > 0.01 && n > 2;
  }
  dispose() { R.actors.remove(this.mesh); this.g.dispose(); if (this.ghost) { R.actors.remove(this.ghost.mesh); this.ghost.g.dispose(); } this.mat.dispose(); }
}
Smear.style = 'film'; // dev only: 'crescent' (above) for the comparison sheet; the game never sets it
