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
const CHANNELS = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'grip', 'lY', 'lP', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'sq', 'flip', 'eR', 'eL', 'kR', 'kL', 'pR', 'tR', 'tL', 'fRa', 'fLa'];
// eR/eL, kR/kL (2026-10-01, for copying references 1:1): which way each elbow and knee points, as a turn of the IK pole about
// the shoulder-to-hand (hip-to-foot) line. 0 is the old fixed direction, so every pose authored before keeps its look.
// pR, tR/tL, fRa/fLa (2026-10-07, CS-207, Clyde's basics: feet that stay planted and push off): the pelvis's tilt (+ the right hip up, the
// left down: the hip of a swinging leg drops), each foot's pitch (+ the heel up, the toes down: the push-off) and its turn off the body's
// facing (+ to the right; a planted foot keeps its own while the body turns above it). 0 in every pose made before them.
const ANGLE_CH = new Set(['yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'aR', 'bY', 'bP', 'bR', 'aL', 'lY', 'lP', 'flip', 'eR', 'eL', 'kR', 'kL', 'pR', 'tR', 'tL', 'fRa', 'fLa']);
const UPPER = new Set(['cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'grip', 'lY', 'lP']);
const CHAIN = { hx: 0, hy: 0, hz: 0, yaw: 0.02, lean: 0.06, roll: 0.06, cYaw: 0.12, cLean: 0.12, hdP: 0.2, hdY: 0.2, rR: 0.22, aR: 0.24, yR: 0.22, bY: 0.44, bP: 0.44, bR: 0.4, rL: 0.2, aL: 0.22, yL: 0.2, grip: 0.1, lY: 0.44, lP: 0.44, fRx: 0, fRz: 0, fRy: 0.04, fLx: 0, fLz: 0, fLy: 0.04, sq: 0, flip: 0, eR: 0.22, eL: 0.2, kR: 0, kL: 0, pR: 0, tR: 0, tL: 0, fRa: 0, fLa: 0 };

function basePose() {
  return { hx: 0, hy: 0, hz: 0, yaw: 0, lean: 0, roll: 0, cYaw: 0, cLean: 0, hdP: 0, hdY: 0, rR: 0.3, aR: 0.5, yR: -0.35, bY: 0, bP: 0, bR: 0, rL: 0.3, aL: -0.5, yL: -0.4, grip: 0, lY: 0, lP: -0.5, fRx: 0.14, fRz: 0.05, fRy: 0, fLx: -0.14, fLz: -0.05, fLy: 0, sq: 1, flip: 0, eR: 0, eL: 0, kR: 0, kL: 0, pR: 0, tR: 0, tL: 0, fRa: 0, fLa: 0 };
}
function copyPose(p, out = {}) { for (const c of CHANNELS) out[c] = p[c]; return out; }
function P(over, base) { const p = copyPose(base || basePose()); for (const k in over) p[k] = over[k]; return p; }
function PD(over, base) { const o = {}; for (const k in over) o[k] = ANGLE_CH.has(k) ? d2r(over[k]) : over[k]; return P(o, base); }
// Only explicitly registered art variants opt in (Settings → Poses); gameplay clips keep their identity and timing (Codex, 2026-09-30)
function poseArt(p) { return p.polish && typeof Settings !== 'undefined' && Settings.get('posePolish') ? p.polish : p; } // (the offline pose tools have no Settings: the approved poses)
function lerpPose(a, b, t, out = {}, mask = null) { for (const c of CHANNELS) out[c] = mask && !mask.has(c) ? a[c] : a[c] + (b[c] - a[c]) * t; return out; }

// The blade through a cut (an option, CS-199: "Overhead cuts' path"). bY and bP blended one by one swing an overhead round the
// side: slash3 points straight out to the right halfway down (the sweep, 2026-10-05). With the option on, a cut whose plane is
// steep (an overhead, a diagonal) moves the blade along the great circle through its two keys, the way round nearer the plain
// blend (a toss-up goes over the top). Left as they are: flat cuts (a level plane), cuts that already keep to their plane, and cuts
// where the chest turns more than ~30° (the body's turn carries the blade round: the rising cut's 62° twist, made worse by a plane).
// Animator.bladeArc turns it on where there's no Variant (the tools in Node: pose-read.mjs --arc).
const _arcA = new V3(), _arcB = new V3(), _arcM = new V3(), _arcN = new V3(), _arcS = new V3();
const arcDir = (y, p, out) => out.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); // the chest's frame, as dirIn: x right, y up, z forward
function arcBlade(y0, p0, y1, p1, e, out) {
  arcDir(y0, p0, _arcA); arcDir(y1, p1, _arcB); arcDir((y0 + y1) / 2, (p0 + p1) / 2, _arcM); // _arcM: where the plain blend is halfway
  _arcN.crossVectors(_arcA, _arcB); if (_arcN.lengthSq() < 1e-6) _arcN.crossVectors(_arcA, _arcM); if (_arcN.lengthSq() < 1e-6) return;
  _arcN.normalize();
  if (Math.abs(_arcN.y) > 0.75) return; // a flat cut: its plane is near level
  if (Math.abs(_arcM.dot(_arcN)) < 0.4) return; // the plain blend stays within ~23° of the plane: leave it
  const th = Math.acos(clamp(_arcA.dot(_arcB), -1, 1));
  _arcS.copy(_arcA).applyAxisAngle(_arcN, th / 2); // the short way round's middle (the long way's is its opposite)
  const dS = _arcS.dot(_arcM), long = Math.abs(dS) < 0.3 ? _arcS.y < 0 : dS < 0;
  _arcS.copy(_arcA).applyAxisAngle(_arcN, (long ? th - 2 * Math.PI : th) * e);
  const p = Math.asin(clamp(_arcS.y, -1, 1)), y = Math.atan2(_arcS.x, _arcS.z), yl = out.bY;
  out.bP = p; out.bY = Math.abs(Math.cos(p)) < 1e-3 ? yl : y + 2 * Math.PI * Math.round((yl - y) / (2 * Math.PI));
}

// ─── Animator (same model as the 2D build: clip or procedural base + upper overlay)
class Animator {
  constructor() {
    this.pose = basePose(); this.basePose = basePose();
    this.clip = null; this.clipT = 0; this.clipStart = basePose(); this.speed = 1;
    this.proc = null; this.procBlend = 1; this.procBlendDur = 0.1; this.procFrom = basePose();
    this.overlay = null; this.ovT = 0; this.ovStart = basePose(); this.ovW = 0;
    this.done = true; this._tmp = basePose();
  }
  play(clip, speed = 1) { copyPose(this.pose, this.clipStart); this.clip = clip; this.clipT = 0; this.speed = speed; this.proc = null; this.done = false; }
  setProc(fn, blend = 0.12) {
    if (this.proc === fn && !this.clip) return;
    copyPose(this.pose, this.procFrom); this.proc = fn; this.clip = null; this.procBlend = 0; this.procBlendDur = blend; this.done = true;
  }
  playOverlay(clip) { copyPose(this.pose, this.ovStart); this.overlay = clip; this.ovT = 0; this.ovW = 1; }
  static evalClip(clip, t, start, out) {
    const keys = clip.keys;
    if (t >= keys[keys.length - 1].t) return copyPose(poseArt(keys[keys.length - 1].p), out);
    let prevP = start, prevT = 0, k = 0;
    while (k < keys.length && keys[k].t <= t) { prevP = poseArt(keys[k].p); prevT = keys[k].t; k++; }
    const key = keys[k], span = key.t - prevT || 1e-4, u = clamp01((t - prevT) / span);
    const ease = Ease[key.e || 'inOutSine'], chain = key.chain || 0, target = poseArt(key.p);
    for (const c of CHANNELS) {
      let uc = u;
      if (chain) { const dl = CHAIN[c] * chain; uc = clamp01((u - dl) / (1 - dl)); }
      out[c] = prevP[c] + (target[c] - prevP[c]) * ease(uc);
    }
    if (!clip.spin && Math.abs(key.p.yaw + key.p.cYaw - prevP.yaw - prevP.cYaw) < 0.52 && (Animator.bladeArc || (typeof Variant !== 'undefined' && Variant.is('bladeArc', 'B')))) {
      const ub = chain ? clamp01((u - CHAIN.bY * chain) / (1 - CHAIN.bY * chain)) : u;
      arcBlade(prevP.bY, prevP.bP, key.p.bY, key.p.bP, ease(ub), out);
    }
    return out;
  }
  update(dt, ctx) {
    if (this.clip) {
      this.clipT += dt * this.speed;
      Animator.evalClip(this.clip, this.clipT, this.clipStart, this.basePose);
      if (this.clipT >= this.clip.dur) { if (this.clip.loop) this.clipT %= this.clip.dur; else this.done = true; }
    } else if (this.proc) {
      const target = this.proc(ctx, this._tmp);
      this.procBlend = Math.min(1, this.procBlend + dt / Math.max(0.001, this.procBlendDur));
      lerpPose(this.procFrom, target, Ease.outCubic(this.procBlend), this.basePose);
    }
    copyPose(this.basePose, this.pose);
    if (this.overlay) {
      this.ovT += dt;
      const ov = Animator.evalClip(this.overlay, this.ovT, this.ovStart, this._tmp);
      if (this.ovT >= this.overlay.dur) this.ovW = Math.max(0, this.ovW - dt / 0.08);
      lerpPose(this.pose, ov, this.ovW, this.pose, UPPER);
      if (this.ovW <= 0) this.overlay = null;
    }
    // (animating on twos was removed 2026-09-29, the user: "Animation on twos sucks")
    return this.pose;
  }
}
function clip(dur, keys, loop = false) { return { dur, loop, keys }; }
// The moment a clip's blade lands: its first 'snap' key (cached). A hit-stop holds THIS frame, the blade
// already through the body, not the frame before it with the blade still cocked (presentation pass, CI-01).
function strikeT(c) { if (!c) return null; if (c._strikeT === undefined) { const k = c.keys.find((q) => q.e === 'snap'); c._strikeT = c.markers && c.markers.contact !== undefined ? c.markers.contact : k ? k.t : null; } return c._strikeT; }
// The frame where the blade moves fastest on its way to the contact (an option, CS-199: "Hits freeze on"). The 'snap' ease is
// fastest at the start of its segment and nearly still at its key, so a hit-stop held on the contact key holds a blade that has
// already slowed (in all 13 attacks the tip peaks 17-112 ms before it: the sweep, 2026-10-05). Sampled once per clip and body.
const _peakT = new Map(), _pkEnt = { x: 0, y: 0, z: 0, yaw: 0, build: null, anim: { pose: null } }, _pkPrev = new V3();
function strikePeakT(clip, build) {
  const sT = strikeT(clip); if (sT === null || !build) return null;
  let m = _peakT.get(clip); if (!m) _peakT.set(clip, (m = new Map()));
  if (m.has(build)) return m.get(build);
  const ks = clip.keys, i = ks.findIndex((k) => Math.abs(k.t - sT) < 1e-6), t0 = i > 0 ? ks[i - 1].t : 0;
  const J = newJoints(), p = basePose(), start = copyPose(typeof A !== 'undefined' && A.STANCE ? A.STANCE : basePose());
  _pkEnt.build = build; _pkEnt.anim.pose = p; let best = -1, bestT = sT;
  for (let t = t0, n = 0; t <= sT + 1e-6; t += 1 / 240, n++) { Animator.evalClip(clip, t, start, p); solveRig(_pkEnt, J); if (n) { const v = J.tip.distanceTo(_pkPrev); if (v > best) { best = v; bestT = t; } } _pkPrev.copy(J.tip); }
  m.set(build, bestT); return bestT;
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
const RigDebug = { on: false, clamps: 0, worst: 0, by: new Map(), reset() { this.clamps = 0; this.worst = 0; this.by.clear(); } }; // by: the worst per limb (keyed by its hand or foot joint)
function ik3(S, H, a, b, pole, outElbow, outHand) {
  _t1.subVectors(H, S); let d = _t1.length();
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
// ent: { x, y, z, yaw, build, anim.pose }
function solveRig(ent, J) {
  const b = ent.build, p = ent.anim.pose, s = ent.scale || 1;
  const F = J.F, Rt = J.Rt;
  frame(ent.yaw, F, Rt);
  J.root.set(ent.x, ent.y, ent.z);
  // hips
  J.hip.copy(J.root).addScaledVector(Rt, p.hx * s).addScaledVector(F, p.hz * s).addScaledVector(_U, (b.hipH + p.hy) * s);
  const hipYaw = ent.yaw + p.yaw, chYaw = hipYaw + p.cYaw;
  frame(chYaw, J.cF, J.cRt);
  const lean = p.lean + p.cLean;
  // torso direction: up, pitched forward by lean, rolled sideways
  J.torsoUp.set(0, 0, 0).addScaledVector(_U, Math.cos(lean) * Math.cos(p.roll)).addScaledVector(J.cF, Math.sin(lean)).addScaledVector(J.cRt, Math.sin(p.roll) * Math.cos(lean)).normalize();
  J.neck.copy(J.hip).addScaledVector(J.torsoUp, b.torso * s);
  // head
  _t3.copy(J.torsoUp).multiplyScalar(Math.cos(p.hdP)).addScaledVector(J.cF, Math.sin(p.hdP)).normalize();
  J.head.copy(J.neck).addScaledVector(_t3, (b.neck + b.headR) * s);
  dirIn(J.cF, J.cRt, p.hdY, -p.hdP * 0.6, J.faceF);
  // shoulders (slightly below the neck point)
  _t1.copy(J.neck).addScaledVector(J.torsoUp, -0.05 * s);
  J.shR.copy(_t1).addScaledVector(J.cRt, b.sw * s).addScaledVector(_U, -Math.sin(p.roll) * b.sw * s);
  J.shL.copy(_t1).addScaledVector(J.cRt, -b.sw * s).addScaledVector(_U, Math.sin(p.roll) * b.sw * s);
  // blade direction & right hand
  dirIn(J.cF, J.cRt, p.bY, p.bP, J.bDir);
  dirIn(J.cF, J.cRt, p.aR, 0, _t2);
  const hR = _t3.copy(J.neck).addScaledVector(_t2, p.rR * s).addScaledVector(_U, p.yR * s);
  const poleR = new V3().copy(_U).multiplyScalar(-1).addScaledVector(J.cF, -0.35).addScaledVector(J.cRt, 0.55);
  if (p.eR) poleR.applyAxisAngle(_t1.subVectors(hR, J.shR).normalize(), p.eR);
  ik3(J.shR, hR, b.ua * s, b.fa * s, poleR, J.elR, J.haR);
  J.tip.copy(J.haR).addScaledVector(J.bDir, b.blade * s);
  J.pom.copy(J.haR).addScaledVector(J.bDir, -b.hilt * s);
  // left hand: free target, blended onto the hilt by `grip`
  dirIn(J.cF, J.cRt, p.aL, 0, _t2);
  const hL = new V3().copy(J.neck).addScaledVector(_t2, p.rL * s).addScaledVector(_U, p.yL * s);
  if (p.grip > 0) { const off = b.gripOff !== undefined ? b.gripOff : -Math.min(0.16, b.hilt * 0.6); _t2.copy(J.haR).addScaledVector(J.bDir, off * s); hL.lerp(_t2, clamp01(p.grip)); }
  const poleL = new V3().copy(_U).multiplyScalar(-1).addScaledVector(J.cF, -0.35).addScaledVector(J.cRt, -0.55);
  if (p.eL) poleL.applyAxisAngle(_t1.subVectors(hL, J.shL).normalize(), p.eL);
  ik3(J.shL, hL, b.ua * s, b.fa * s, poleL, J.elL, J.haL);
  dirIn(J.cF, J.cRt, p.lY, p.lP, J.lDir);
  J.tipL.copy(J.haL).addScaledVector(J.lDir, b.blade * 0.72 * s);
  J.pomL.copy(J.haL).addScaledVector(J.lDir, -b.hilt * 0.6 * s);
  // legs: feet in the root frame, knees point forward-out
  frame(hipYaw, _t1, _t2);
  // (b.hipW: the hip joints' spread, 0.1 m unless the build says; Vee's narrower, 2026-10-06, night: "tone her hip down by like at least 35%")
  const pl = Math.sin(p.pR || 0) * (b.hipW || 0.1); // (the pelvis's tilt: one hip joint up, the other down)
  J.hpR.copy(J.hip).addScaledVector(_t2, (b.hipW || 0.1) * s).addScaledVector(_U, (-0.04 + pl) * s);
  J.hpL.copy(J.hip).addScaledVector(_t2, -(b.hipW || 0.1) * s).addScaledVector(_U, (-0.04 - pl) * s);
  const fR = new V3().copy(J.root).addScaledVector(Rt, p.fRx * s).addScaledVector(F, p.fRz * s).addScaledVector(_U, p.fRy * s);
  const fL = new V3().copy(J.root).addScaledVector(Rt, p.fLx * s).addScaledVector(F, p.fLz * s).addScaledVector(_U, p.fLy * s);
  const pkR = new V3().copy(F).addScaledVector(Rt, 0.25), pkL = new V3().copy(F).addScaledVector(Rt, -0.25);
  if (p.kR) pkR.applyAxisAngle(_t1.subVectors(fR, J.hpR).normalize(), p.kR);
  if (p.kL) pkL.applyAxisAngle(_t1.subVectors(fL, J.hpL).normalize(), p.kL);
  ik3(J.hpR, fR, b.th * s, b.sh * s, pkR, J.knR, J.ftR);
  ik3(J.hpL, fL, b.th * s, b.sh * s, pkL, J.knL, J.ftL);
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
      if (a === 'headband') { const m = new THREE.Mesh(new THREE.TorusGeometry(build.headR * 1.01, 0.01, 6, 20), makeInk('#ff5a6a', '#3a0c14', 0.8)); this.acc.headband = m; g.add(m); }
    }
    // shadow blob
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false }));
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
    // weapons
    for (const w of this.weaponParts) {
      const hand = w.key === 'R' ? J.haR : J.haL, dir = w.key === 'R' ? J.bDir : J.lDir;
      w.g.position.copy(hand);
      w.g.quaternion.setFromUnitVectors(_up, dir);
      // edge faces away from the body a little: roll around the blade
      w.g.rotateY((ent.anim.pose.bR || 0) + Math.PI / 2);
      w.g.scale.setScalar(s);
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
    if (this.acc.headband) { this.acc.headband.position.copy(J.head).addScaledVector(J.torsoUp, 0.03); this.acc.headband.quaternion.setFromUnitVectors(new V3(0, 0, 1), J.torsoUp); }
    // squash & stretch (decorative only) about the feet
    const sq = clamp((ent.anim.pose.sq || 1) * (ent.sqFx || 1), 0.5, 1.6);
    this.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.group.position.set(ent.x * (1 - 1 / Math.sqrt(sq)), ent.y * (1 - sq), ent.z * (1 - 1 / Math.sqrt(sq)));
    // shadow
    const gy = World.groundAt(ent.x, ent.z, ent.y + 0.2);
    const hgt = Math.max(0, ent.y - gy);
    this.shadow.position.set(ent.x, gy + 0.02, ent.z); this.shadow.scale.setScalar(s * (1 - Math.min(0.7, hgt * 0.15)));
    this.shadow.material.opacity = 0.45 * (1 - Math.min(0.9, hgt * 0.2));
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

// ─── Blade smear: a ribbon between the hilt-third and the tip over ~90ms ─────
class Smear {
  constructor(color = '#e6f6ff', max = 18) {
    this.max = max; this.hist = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 2 * 3); this.col = new Float32Array(max * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.g = g;
    this.color = new THREE.Color(color);
    R.actors.add(this.mesh);
  }
  push(hilt, tip, body, t) {
    if (this.holdUntil > t) return; // holding the arc after a strike: the curve the blade drew stays drawn
    this.hist.push({ hx: hilt.x, hy: hilt.y, hz: hilt.z, tx: tip.x, ty: tip.y, tz: tip.z, bx: body.x, by: body.y, bz: body.z, t });
    while (this.hist.length > this.max || (this.hist.length && t - this.hist[0].t > 0.09)) this.hist.shift();
  }
  update(color) {
    const H = this.hist, n = H.length;
    // blade motion relative to the body: running doesn't smear, swinging does
    let sp = 0;
    for (let i = 1; i < n; i++) sp += Math.hypot((H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz));
    const k = clamp01((sp - 0.6) / 1.6);
    if (color) this.color.set(color);
    const P = this.pos, C = this.col;
    for (let i = 0; i < this.max; i++) {
      const h = H[Math.min(n - 1, Math.max(0, i - (this.max - n)))] || { hx: 0, hy: -99, hz: 0, tx: 0, ty: -99, tz: 0 };
      const u = n > 1 ? clamp01((i - (this.max - n)) / (n - 1)) : 0;
      const m = 0.18 + 0.22 * (1 - u);
      P[i * 6] = lerp(h.tx, h.hx, m); P[i * 6 + 1] = lerp(h.ty, h.hy, m); P[i * 6 + 2] = lerp(h.tz, h.hz, m);
      P[i * 6 + 3] = h.tx; P[i * 6 + 4] = h.ty; P[i * 6 + 5] = h.tz;
      const a = k * u * u;
      C[i * 6] = 0; C[i * 6 + 1] = 0; C[i * 6 + 2] = 0;
      C[i * 6 + 3] = this.color.r * a * 0.9; C[i * 6 + 4] = this.color.g * a * 0.9; C[i * 6 + 5] = this.color.b * a * 0.9;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true;
    this.mesh.visible = k > 0.01 && n > 2;
  }
  dispose() { R.actors.remove(this.mesh); this.g.dispose(); }
}
