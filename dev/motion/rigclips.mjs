// Dev-only (2026-11-30, Club Fight Wave 6): biomechanical 60-bone skeletal clips solved on each rig's own skeleton (rig.json)
// and baked at 30 Hz for js/rigwear.js's RigClipPlayer.
// Wave 6 overhaul:
//   - True arm twist-bone distribution (UpperArmTwistR/L + ForeArmTwistR/L via exact swing-twist decomposition: zero candy-wrapper wrists)
//   - Spherical arc interpolation (slerpVec + outward sweep bias) for weapon/arm vectors so swings carve wide 3D crescents instead of cutting through torsos
//   - Athletic easing & velocity-preserving follow-through (coil, whip, through, overshoot — no dead-stop smoothstep at strike impact)
//   - Real locomotion biomechanics: lateral pelvis weight shift, hip roll (Trendelenburg), spine counter-bend, head stabilization, stride-coupled weapon carry
//   - Unified Phase-0 gait convention across walk / run / sprint / ram (0% phase pop across speed transitions and ramIn -> ram)
//   - Exact millisecond sync with Track 6B's locked combat timing table (js/clubslice.js) + deep impact compression on diveLand / meteorLand
//   node dev/motion/rigclips.mjs [hero ...]   → models/clips/club.<hero>.json (vee, clyde)
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { createRequire } from 'node:module';

const ROOT = process.cwd();
const THREE = await import(url.pathToFileURL(createRequire(path.join(ROOT, 'package.json')).resolve('three')).href);
const { Vector3: V, Quaternion: Q, Matrix4: M4 } = THREE;
const D = Math.PI / 180, FPS = 30, UP = new V(0, 1, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const sm = (u) => u * u * (3 - 2 * u);
const fast = (u) => 1 - Math.pow(1 - u, 3);
const snap = (u) => 1 - Math.pow(1 - u, 5);
const slow = (u) => u * u * u;
// Athletic action curves: coil (tense slow anticipation), whip (explosive strike carrying velocity into contact),
// through (enters at peak velocity and decelerates cleanly), overshoot (crisp 4% spring settle)
const coil = (u) => Math.pow(clamp(u, 0, 1), 2.35);
const whip = (u) => { u = clamp(u, 0, 1); return u < 0.35 ? Math.pow(u / 0.35, 2.2) * 0.25 : 0.25 + 0.75 * (1 - Math.pow((1 - u) / 0.65, 2.6)); };
const through = (u) => Math.sin(clamp(u, 0, 1) * Math.PI * 0.5);
const overshoot = (u) => { u = clamp(u, 0, 1); const s = 1.15, t = u - 1; return clamp(1 + (s + 1) * t * t * t + s * t * t, -0.05, 1.06); };

const qe = (x, y, z) => new Q().setFromAxisAngle(new V(0, 1, 0), y * D).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), x * D)).multiply(new Q().setFromAxisAngle(new V(0, 0, 1), z * D));
// a frame from a direction (its y) and a hint (its z): as js/rigwear.js rigBasis
const basis = (y, z) => { const a = y.clone().normalize(), b = z.clone().addScaledVector(a, -z.dot(a)); if (b.lengthSq() < 1e-10) b.set(0, 0, 1).addScaledVector(a, -a.z); if (b.lengthSq() < 1e-10) b.set(1, 0, 0).addScaledVector(a, -a.x); b.normalize(); const c = new V().crossVectors(a, b); return new M4().makeBasis(c, a, b); };
const turnOf = (d, h, d0, h0) => new Q().setFromRotationMatrix(basis(d, h).multiply(basis(d0, h0).transpose()));

// Exact swing-twist decomposition about unit bone axis `ax`:
// leftTwist=false: q = qSwing * qTwist; leftTwist=true: q = qTwist * qSwing
function splitTwist(q, ax, leftTwist = false) {
  const dot = q.x * ax.x + q.y * ax.y + q.z * ax.z;
  const tw = new Q(ax.x * dot, ax.y * dot, ax.z * dot, q.w);
  const l = tw.length();
  if (l < 1e-6) tw.identity();
  else { tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); }
  const inv = tw.clone().invert();
  const sw = (leftTwist ? inv.multiply(q) : q.clone().multiply(inv)).normalize();
  const angle = 2 * Math.atan2(tw.x * ax.x + tw.y * ax.y + tw.z * ax.z, tw.w);
  return { swing: sw, twist: tw, angle };
}

// Spherical interpolation for 3D direction vectors (with optional outward arc bias so wide swings NEVER cut through the torso)
function slerpDir(aArr, bArr, u, arcBias = null) {
  const va = new V(...aArr), vb = new V(...bArr);
  const la = va.length() || 1, lb = vb.length() || 1;
  va.divideScalar(la); vb.divideScalar(lb);
  const dot = clamp(va.dot(vb), -1, 1);
  let out;
  if (dot > 0.9995) {
    out = va.clone().lerp(vb, u).normalize();
  } else if (dot < -0.92) {
    // nearly opposite directions: swing cleanly around the front (+z) or requested arc axis
    const mid = arcBias ? new V(...arcBias) : new V(0, 0.05, 1);
    mid.addScaledVector(va, -mid.dot(va));
    if (mid.lengthSq() < 1e-6) mid.set(0, 1, 0);
    mid.normalize();
    out = u < 0.5 ? slerpUnit(va, mid, u * 2) : slerpUnit(mid, vb, (u - 0.5) * 2);
  } else {
    out = slerpUnit(va, vb, u);
  }
  if (arcBias) {
    const bump = Math.sin(Math.PI * clamp(u, 0, 1));
    out.addScaledVector(new V(...arcBias), bump).normalize();
  }
  const len = lerp(la, lb, u);
  return [out.x * len, out.y * len, out.z * len];
}
function slerpUnit(a, b, u) {
  const dot = clamp(a.dot(b), -1, 1), th = Math.acos(dot);
  if (th < 1e-4) return a.clone().lerp(b, u).normalize();
  const s = Math.sin(th), k0 = Math.sin((1 - u) * th) / s, k1 = Math.sin(u * th) / s;
  return new V(a.x * k0 + b.x * k1, a.y * k0 + b.y * k1, a.z * k0 + b.z * k1).normalize();
}

// ── a hero's skeleton (or the Taken's: models/<who>_b.rig.json, its weapon's file for the floor guard) ──
const WEAPON = { vee: 'w_long_cutter', clyde: 'w_bulkhead', taken: 'w_pipe' };
function skeleton(hero) {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', hero + '_b.rig.json'), 'utf8')), B = S.bones, ix = Object.fromEntries(B.map((b, i) => [b.name, i]));
  const H0 = B.map((b) => new V(...b.head)), Q0 = B.map((b) => new Q().setFromRotationMatrix(new M4().fromArray(b.rest))), par = B.map((b) => b.parent);
  const order = []; const seen = new Set(); const go = (i) => { if (seen.has(i)) return; if (par[i] >= 0) go(par[i]); seen.add(i); order.push(i); }; B.forEach((_, i) => go(i));
  const keyed = B.map((b) => b.name).filter((n) => !/^(Index|Middle|Ring|Pinky|Thumb|Tail|Skirt|Sash)/.test(n));
  const len = (a, b) => H0[ix[a]].distanceTo(H0[ix[b]]);
  const arm = { R: len('UpperArmR', 'ForeArmR') + len('ForeArmR', 'HandR'), L: len('UpperArmL', 'ForeArmL') + len('ForeArmL', 'HandL') };
  const wSkel = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', WEAPON[hero] + '.rig.json'), 'utf8'));
  const tip = wSkel.tip;
  return { S, B, ix, H0, Q0, par, order, keyed, k: S.build.hipH / 0.95, ankleH: S.build.ankleH, arm, tip, wSkel };
}
function fk(K, E) {
  const G = K.B.map(() => new Q()), X = K.B.map(() => new V());
  for (const i of K.order) { const p = K.par[i]; if (p < 0) { G[i].identity(); X[i].copy(K.H0[i]); } else { G[i].copy(G[p]); X[i].subVectors(K.H0[i], K.H0[p]).applyQuaternion(G[p]).add(X[p]); } if (E[i]) G[i].multiply(E[i]); }
  return { G, X };
}
function twoBone(A, B0, C0, T, pole, r1, r2, n0) {
  const la = A.distanceTo(B0), lb = B0.distanceTo(C0), dv = new V().subVectors(T, A), dl = clamp(dv.length(), Math.abs(la - lb) + 1e-4, la + lb - 1e-4); dv.normalize();
  const pp = pole.clone().addScaledVector(dv, -pole.dot(dv));
  if (pp.lengthSq() < 1e-6) pp.set(0, 0, 1).addScaledVector(dv, -dv.z);
  pp.normalize();
  const ca = clamp((la * la + dl * dl - lb * lb) / (2 * la * dl), -1, 1), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const Bn = A.clone().addScaledVector(dv, la * ca).addScaledVector(pp, la * sa), Tn = A.clone().addScaledVector(dv, dl), d1 = new V().subVectors(Bn, A).normalize(), d2 = new V().subVectors(Tn, Bn).normalize();
  let n = new V().crossVectors(d1, d2); if (n.lengthSq() < 1e-6) n = new V().crossVectors(d1, pp).negate(); n.normalize();
  return { g1: turnOf(d1, n, r1, n0), g2: turnOf(d2, n, r2, n0), elbow: Bn };
}

// ── a pose solved into every keyed bone's turn from its parent (with full arm twist-bone distribution!) ──
function solve(K, p) {
  const ix = K.ix, H0 = K.H0, k = K.k, E = K.B.map(() => null), set = (n, q) => { if (ix[n] !== undefined) E[ix[n]] = q; };
  const hip = p.hip || [0, 0, 0], hipPos = H0[ix.Hips].clone().add(new V(hip[0] * k, hip[1] * k, hip[2] * k));
  const pel = p.pel || [0, 0, 0]; set('Hips', qe(pel[0], pel[1], pel[2]));
  const sp = p.sp || [0, 0, 0], share = [0.18, 0.24, 0.28, 0.30];
  ['Spine', 'Spine1', 'Spine2', 'Chest'].forEach((n, i) => set(n, qe(sp[0] * share[i], sp[1] * share[i], sp[2] * share[i])));
  const hd = p.hd || [0, 0, 0]; set('Neck', qe(hd[0] * 0.38, hd[1] * 0.38, hd[2] * 0.38)); set('Head', qe(hd[0] * 0.62, hd[1] * 0.62, hd[2] * 0.62));
  const cl = p.cl || [0, 0], clF = p.clF || [0, 0]; // cl: shoulder shrug (up), clF: shoulder protraction/retraction (forward/back yaw)
  set('ClavicleR', qe(0, clF[0], -cl[0])); set('ClavicleL', qe(0, -clF[1], cl[1]));
  let F = fk(K, E); const off = new V().subVectors(hipPos, H0[ix.Hips]); F.X.forEach((x) => x.add(off));
  const rest = (a, b) => new V().subVectors(H0[ix[b]], H0[ix[a]]).normalize();
  // Legs: 2-bone IK to ankle target, knee toward foot front + slight outward tracking
  for (const sd of ['R', 'L']) {
    const f = p['f' + sd] || [sd === 'R' ? -0.12 : 0.12, 0, 0, 0, 0], s = sd === 'R' ? -1 : 1;
    const yaw = f[2] * D, ff = new V(Math.sin(yaw), 0, Math.cos(yaw)), T = new V(f[0] * k, K.ankleH + (f[4] || 0) * k, f[1] * k), pole = ff.clone().addScaledVector(new V(1, 0, 0), 0.22 * s);
    const r = twoBone(F.X[ix['UpLeg' + sd]], F.X[ix['Leg' + sd]], F.X[ix['Foot' + sd]], T, pole, rest('UpLeg' + sd, 'Leg' + sd), rest('Leg' + sd, 'Foot' + sd), new V(1, 0, 0));
    const gH = F.G[ix.Hips]; set('UpLeg' + sd, gH.clone().invert().multiply(r.g1)); set('Leg' + sd, r.g1.clone().invert().multiply(r.g2));
    const gF = qe(f[3] || 0, f[2] || 0, 0); set('Foot' + sd, r.g2.clone().invert().multiply(gF)); set('Toe' + sd, qe(-Math.max(0, f[3] || 0), 0, 0));
  }
  // Arms + Twist bones (UpperArm -> UpperArmTwist -> ForeArm -> ForeArmTwist -> Hand)
  F = fk(K, E); F.X.forEach((x) => x.add(off));
  for (const sd of ['R', 'L']) {
    const a = sd === 'R' && p.wR ? p.wR : p['a' + sd], s = sd === 'R' ? -1 : 1; if (!a) continue;
    const U = ix['UpperArm' + sd], Utw = ix['UpperArmTwist' + sd], Fo = ix['ForeArm' + sd], Ftw = ix['ForeArmTwist' + sd], Ha = ix['Hand' + sd];
    const n0 = new V(0, -s, 0), r1 = rest('UpperArm' + sd, 'ForeArm' + sd), r2 = rest('ForeArm' + sd, 'Hand' + sd);
    let g1, g2, gHand = null;
    if (a.to) {
      const sh = F.X[U], palm0 = new V().subVectors(H0[ix['Middle1' + sd]], H0[Ha]).multiplyScalar(0.55);
      if (a.b) {
        const y0 = new V().subVectors(H0[ix['Index1' + sd]], H0[ix['Pinky1' + sd]]).normalize();
        const z0 = new V().subVectors(H0[ix['Middle1' + sd]], H0[Ha]); z0.addScaledVector(y0, -z0.dot(y0)).normalize();
        const b = new V(...a.b).normalize(), e = new V(...a.e);
        const hp = sh.clone().addScaledVector(new V(...a.to).normalize(), (a.r == null ? 0.85 : a.r) * (K.arm[sd] + palm0.length())), floor = K.tip > 2.0 ? 0.14 : 0.06;
        if (hp.y + b.y * K.tip < floor) { const by = clamp((floor - hp.y) / K.tip, -1, 1), hl = Math.hypot(b.x, b.z) || 1, hs = Math.sqrt(Math.max(0, 1 - by * by)) / hl; b.set(b.x * hs, by, b.z * hs); K.guarded = (K.guarded || 0) + 1; }
        gHand = turnOf(b, e, y0, z0);
      }
      const reach = (a.r == null ? 0.85 : a.r) * (K.arm[sd] + palm0.length()), T = sh.clone().addScaledVector(new V(...a.to).normalize(), reach);
      if (gHand) T.sub(palm0.clone().applyQuaternion(gHand)); else T.addScaledVector(new V(...a.to).normalize(), -palm0.length());
      const pole = new V(...(a.pole || [0.55 * s, -0.95, -0.5])).normalize();
      ({ g1, g2 } = twoBone(sh, F.X[Fo], F.X[Ha], T, pole, r1, r2, n0));
    } else {
      const d1 = new V(...a.d).normalize(), bh = new V(...(a.bh || [0, 0.3, 1])); bh.addScaledVector(d1, -bh.dot(d1)); if (bh.lengthSq() < 1e-6) bh.set(0, 1, 0); bh.normalize();
      const e = (a.e || 0) * D, d2 = d1.clone().multiplyScalar(Math.cos(e)).addScaledVector(bh, Math.sin(e)).normalize();
      let n = new V().crossVectors(d1, d2); if (n.lengthSq() < 1e-6) n = new V().crossVectors(d1, bh).negate(); n.normalize();
      g1 = turnOf(d1, n, r1, n0); g2 = turnOf(d2, n, r2, n0);
    }
    // Distribute longitudinal arm roll into UpperArmTwist (45%) so deltoid/bicep deforms cleanly
    const qArmTot = F.G[ix['Clavicle' + sd]].clone().invert().multiply(g1);
    if (Utw !== undefined && K.par[Fo] === Utw && K.par[Utw] === U) {
      const sp1 = splitTwist(qArmTot, r1, false);
      set('UpperArm' + sd, sp1.swing.multiply(new Q().setFromAxisAngle(r1, sp1.angle * 0.55)));
      set('UpperArmTwist' + sd, new Q().setFromAxisAngle(r1, sp1.angle * 0.45));
    } else {
      set('UpperArm' + sd, qArmTot);
    }
    set('ForeArm' + sd, g1.clone().invert().multiply(g2));
    // Distribute forearm pronation/supination into ForeArmTwist (65%) so wrists NEVER candy-wrapper
    const qHandTot = gHand ? g2.clone().invert().multiply(gHand) : qe(...(a.h || [0, 0, 0]));
    if (Ftw !== undefined && K.par[Ha] === Ftw && K.par[Ftw] === Fo) {
      const sp2 = splitTwist(qHandTot, r2, true);
      set('ForeArmTwist' + sd, new Q().setFromAxisAngle(r2, sp2.angle * 0.65));
      set('Hand' + sd, new Q().setFromAxisAngle(r2, sp2.angle * 0.35).multiply(sp2.swing));
    } else {
      set('Hand' + sd, qHandTot);
    }
  }
  return { E, hip: hipPos };
}

// ── keys: spherical arc interpolation for weapon/arm vectors + smooth easing for body tracks ──
const DIR_KEYS = new Set(['to', 'b', 'e', 'd', 'bh', 'pole']);
function mix(a, b, u, arc = null) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (x === undefined) o[k] = y;
    else if (y === undefined) o[k] = x;
    else if (typeof x === 'number') o[k] = lerp(x, y, u);
    else if (Array.isArray(x)) {
      if (x.length === 3 && DIR_KEYS.has(k)) o[k] = slerpDir(x, y, u, k === 'to' || k === 'b' ? arc : null);
      else o[k] = x.map((v, j) => lerp(v, y[j], u));
    } else if (typeof x === 'object') {
      o[k] = mix(x, y, u, k === 'wR' ? arc : null);
    } else {
      o[k] = u < 0.5 ? x : y;
    }
  }
  return o;
}
function keys(K_, t, loop, D_) {
  let i = 0; while (i < K_.length - 1 && K_[i + 1].t <= t) i++;
  const a = K_[i], b = K_[i + 1] || (loop ? { ...K_[0], t: D_ } : a); if (a === b) return a.p;
  const u0 = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1), u = (b.ease || sm)(u0);
  return mix(a.p, b.p, u, b.arc || null);
}

// ── Athletic Locomotion Solver (Unified Phase 0 = Right heel strike, Phase 0.5 = Left heel strike) ──
function stride(ph, st, len, lift, x, yawOut) {
  ph = ((ph % 1) + 1) % 1;
  if (ph < st) {
    const u = ph / st;
    // Planted stance: heel-strike slight dorsiflexion -> flat mid-stance -> crisp toe-off push
    const pitch = u < 0.14 ? -12 * (1 - u / 0.14) : u > 0.68 ? ((u - 0.68) / 0.32) * 32 : 0;
    const z = len * 0.5 - u * len;
    return [x, z, yawOut, pitch, 0];
  }
  const u = (ph - st) / (1 - st);
  // Swing phase: fast knee-drive arc peaking slightly past mid-swing, crisp heel-prep reach
  const z = -len * 0.5 + (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) * 0.5) * len;
  const l = Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.85)) * lift;
  const pitch = u < 0.28 ? 32 * (1 - u / 0.28) : -14 * Math.sin(Math.PI * (u - 0.28) / 0.72);
  return [x, z, yawOut, pitch, l];
}
function runPose(t, D_, o) {
  const ph = ((t / D_) % 1 + 1) % 1;
  const c = Math.cos(2 * Math.PI * ph); // +1 at R heel strike, -1 at L heel strike
  const s = Math.sin(2 * Math.PI * ph); // +1 at R mid-stance, -1 at L mid-stance
  const s2 = Math.sin(4 * Math.PI * ph + (o.bobPh ?? 0.45)); // double-frequency vertical bounce
  const lat = o.lat ?? 0.032, roll = o.roll ?? 6.5;
  const hipX = -s * lat; // pelvis shifts laterally over planted foot
  const pelRoll = -s * roll; // Trendelenburg hip drop on swing side
  const spRoll = s * roll * 0.85; // spine counter-bends to keep head/chest level
  const p = {
    hip: [hipX, o.hipY + s2 * o.bob, o.hipZ + Math.cos(4 * Math.PI * ph) * 0.015],
    pel: [o.lean * 0.38 + s2 * 2.5, -c * o.twist, pelRoll],
    sp: [o.lean - s2 * 2.0, c * o.twist * 1.45, spRoll],
    hd: [-o.lean * 0.74 - s2 * 1.2, -c * o.twist * 0.42, -pelRoll * 0.28],
    fR: stride(ph, o.st, o.len, o.lift, -(o.stanceX ?? 0.115), -(o.footYaw ?? 6)),
    fL: stride(ph + 0.5, o.st, o.len, o.lift, (o.stanceX ?? 0.115), (o.footYaw ?? 6)),
    gL: 0.72, gR: 0.88,
    cl: [4 + 5 * c, 4 - 5 * c],
    clF: [6 * c, -6 * c],
  };
  // Free left arm pumps counter to legs with natural elbow flex on forward swing
  p.aL = { d: [0.24 + 0.06 * s, -0.72 + 0.12 * (-c), -c * o.swing + 0.08], e: 68 + 32 * Math.max(-0.6, -c) };
  return p;
}

// ── Kinematic Whip Timing: Hips lead -> Spine follows -> Shoulders -> Arms/Weapon whip through ──
const GROUP = { hip: 0, pel: 0, fR: 0, fL: 0, sp: 1, hd: 1, glow: 1, cl: 2, clF: 2, wR: 3, aR: 3, aL: 3, two: 3, gR: 3, gL: 3 };
const WHIP = [0.032, 0.012, 0.002, -0.012];
function poseAt(c, t) {
  if (c.f) return c.f(t);
  let p;
  if (c.lag) {
    const lag4 = c.lag.length === 4 ? c.lag : [c.lag[0], c.lag[1], (c.lag[1] + c.lag[2]) * 0.5, c.lag[2]];
    const at = (g) => keys(c.k, clamp(t + lag4[g], 0, c.D), c.loop, c.D);
    const P = [at(0), at(1), at(2), at(3)];
    p = {};
    for (const k of new Set([...Object.keys(P[0]), ...Object.keys(P[1]), ...Object.keys(P[2]), ...Object.keys(P[3])])) {
      const g = GROUP[k] ?? 1;
      p[k] = P[g][k] !== undefined ? P[g][k] : P[1][k];
    }
  } else {
    p = { ...keys(c.k, t, c.loop, c.D) };
  }
  for (const st of c.steps || []) {
    if (t > st.t0 && t < st.t1 && p[st.foot]) {
      const u = (t - st.t0) / (st.t1 - st.t0), f = p[st.foot].slice();
      f[4] = (f[4] || 0) + Math.sin(Math.PI * u) * st.h;
      if (st.toe) f[3] = (f[3] || 0) + Math.sin(Math.PI * u) * st.toe;
      p[st.foot] = f;
    }
  }
  return p;
}
const pz = (base, o) => ({ ...base, ...o });
const flat = (th, ph, dir, to, r) => {
  const a = th * D, b = ph * D;
  return { to, r, b: [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], e: [dir * Math.cos(a), 0, -dir * Math.sin(a)] };
};

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// VEE — The Long Cutter (3.0 m): razor-fast fencer/iaido predator. Exact sync to js/clubslice.js Wave 6 locked timing table:
//   attack1 (vC1): D 0.48, active [0.11, 0.19], peak 0.135
//   attack2 (vC2): D 0.50, active [0.11, 0.20], peak 0.140
//   attack3 (vC3): D 0.64, active [0.13, 0.30], spin [0.12, 0.29]
//   attack4 (vC4): D 0.72, active [0.19, 0.31], peak 0.230 (finisher + zanshin)
//   chargeCut:     D 0.62, active [0.04, 0.14], peak 0.075
//   airSlash1/2:   D 0.44/0.48, active [0.07, 0.15], peak 0.095/0.100
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const VS = {
  hip: [0, -0.17, -0.02], pel: [12, 22, -2], sp: [15, -12, 2], hd: [-11, -10, 0],
  fR: [-0.17, 0.25, -10, 0, 0], fL: [0.21, -0.27, 36, 0, 0], cl: [4, 4], clF: [4, -4],
  wR: { to: [0.16, -0.72, 0.58], r: 0.80, b: [0.12, -0.36, 1], e: [0, -1, -0.36] }, two: 1, glow: 1,
};
const VEE_A1_END = pz(VS, {
  hip: [0.04, -0.23, 0.12], pel: [15, 38, 3], sp: [16, 16, -3], hd: [-12, -38, 0],
  fR: [-0.15, 0.42, -5, 0, 0], fL: [0.22, -0.26, 36, 6, 0], cl: [4, 8], clF: [8, -8],
  wR: { to: [0.46, -0.44, 0.62], r: 0.80, b: [0.72, -0.14, 0.68], e: [0.25, -0.95, 0] }, glow: 1.15,
});
const VEE_A2_END = pz(VS, {
  hip: [-0.03, -0.11, 0.10], pel: [2, -34, -3], sp: [-2, -24, 3], hd: [0, 38, 0],
  fR: [-0.15, 0.38, -5, 0, 0], fL: [0.21, -0.24, 36, 12, 0], cl: [12, 4], clF: [-10, 6],
  wR: { to: [-0.48, 0.36, 0.65], r: 0.85, b: [-0.52, 0.65, 0.32], e: [-0.3, -0.2, -0.9] }, glow: 1.15,
});
const TUCK = { fR: [-0.13, 0.10, -10, 36, 0.40], fL: [0.14, -0.15, 10, 32, 0.28] };
const VCH = (t) => {
  const b = Math.sin((t / 1.0) * 2 * Math.PI);
  return {
    hip: [-0.02, -0.35 + b * 0.009, -0.06], pel: [18, -42, -4], sp: [22 + b * 1.2, -32, 4], hd: [-16, 44, 0],
    fR: [-0.17, 0.32, -10, 0, 0], fL: [0.24, -0.34, 42, 0, 0],
    wR: { to: [-0.52, -0.68, -0.46], r: 0.88, b: [-0.25, -0.16, -1], e: [0, -1, 0] }, two: 0,
    aL: { d: [0.32, -0.22, 0.9], e: 42 }, gL: 0.55, cl: [10, 4], clF: [-12, 8], glow: 2.3 + 0.6 * b,
  };
};
const HANG = (t) => {
  const b = Math.sin((t / 1.5) * 2 * Math.PI);
  return {
    hip: [0, 0.10 + 0.032 * b, 0], pel: [-8, 0, 0], sp: [-14 + 2.5 * b, 0, 0], hd: [12, 0, 0],
    fR: [-0.13, 0.06, -10, 42, 0.52], fL: [0.15, -0.15, 10, 36, 0.33 + 0.025 * b],
    wR: { to: [-0.14, 0.96, -0.12], r: 0.90, b: [0, 0.55, -1], e: [0, 0.9, 0.45] }, two: 1,
    cl: [16, 16], glow: 2.7 + 0.55 * b,
  };
};

const VEE = {
  idle: {
    D: 2.2, loop: true,
    f: (t) => {
      const ph = (t / 2.2) * 2 * Math.PI, b = Math.sin(ph), b2 = Math.sin(ph * 2 + 0.9);
      return pz(VS, {
        hip: [0.008 * b2, -0.17 + b * 0.014, -0.02 + 0.005 * b],
        pel: [12 + b * 0.8, 22 + b2 * 1.5, -2 + b2 * 0.8],
        sp: [15 + b * 1.8, -12 - b2 * 1.2, 2 - b2 * 0.6],
        hd: [-11 - b * 1.2, -10 - b2 * 0.5, 0],
        cl: [4 + b * 1.4, 4 + b * 1.2],
        wR: { ...VS.wR, to: [0.16 + 0.008 * b2, -0.72 - b * 0.024, 0.58 + 0.01 * b] },
        glow: 1 + 0.10 * b,
      });
    },
  },
  // Stride-coupled athletic run & sprint: dynamic trailing katana carry with arm pump & blade inertia
  run: {
    D: 0.64, loop: true, rootMotion: true, v: 3.6,
    f: (t) => {
      const ph = (t / 0.64) * 2 * Math.PI, c = Math.cos(ph), s = Math.sin(ph), lag = Math.sin(ph * 2 - 0.55);
      const p = runPose(t, 0.64, { hipY: -0.05, hipZ: 0.05, bob: 0.028, bobPh: 0.5, lean: 22, twist: 12, swing: 0.78, st: 0.36, len: 0.96, lift: 0.27, lat: 0.032, roll: 7 });
      p.wR = {
        to: [-0.36 - 0.06 * s, -0.78 + 0.08 * lag, -0.34 + 0.18 * c],
        r: 0.89,
        b: [-0.16 - 0.05 * s, -0.22 + 0.08 * lag, -1],
        e: [0.1, -1, 0.14],
        pole: [-0.65, -0.5, -0.7],
      };
      return p;
    },
  },
  sprint: {
    D: 0.54, loop: true, rootMotion: true, v: 6.5,
    f: (t) => {
      const ph = (t / 0.54) * 2 * Math.PI, c = Math.cos(ph), s = Math.sin(ph), lag = Math.sin(ph * 2 - 0.6);
      const p = runPose(t, 0.54, { hipY: -0.08, hipZ: 0.10, bob: 0.034, bobPh: 0.5, lean: 32, twist: 15, swing: 1.05, st: 0.31, len: 1.28, lift: 0.36, lat: 0.036, roll: 8.5 });
      p.wR = {
        to: [-0.34 - 0.05 * s, -0.56 + 0.09 * lag, -0.74 + 0.16 * c],
        r: 0.92,
        b: [-0.12 - 0.04 * s, 0.06 + 0.09 * lag, -1],
        e: [0.08, -1, 0],
        pole: [-0.55, -0.3, -0.8],
      };
      return p;
    },
  },
  dash: {
    D: 0.40, rootMotion: true, v: 7.5, fade: 0.04,
    k: [
      { t: 0, p: pz(VS, { hip: [0, -0.14, 0], wR: { to: [-0.35, -0.78, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }, two: 0, aL: { d: [0.3, -0.6, 0.6], e: 60 } }) },
      { t: 0.08, ease: snap, p: { hip: [0, -0.36, 0.14], pel: [28, 12, -3], sp: [36, -8, 3], hd: [-28, 0, 0], fR: [-0.14, -0.76, -10, 34, 0.06], fL: [0.15, 0.52, 14, 0, 0], wR: { to: [-0.32, -0.48, -0.85], r: 0.95, b: [-0.1, 0.12, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.42, -0.25, 0.85], e: 18 }, glow: 1.9 } },
      { t: 0.40, ease: through, p: pz(VS, { hip: [0, -0.18, 0.04], wR: { to: [-0.35, -0.8, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }, two: 0, aL: { d: [0.3, -0.6, 0.6], e: 60 }, glow: 1 }) },
    ],
  },
  parry: {
    D: 0.48, fade: 0.03, lag: [0.010, 0, -0.004, -0.008],
    k: [
      { t: 0, p: VS },
      { t: 0.055, ease: snap, p: pz(VS, { hip: [0, -0.26, -0.03], pel: [18, 8, 2], sp: [24, -6, 5], hd: [-16, -2, 0], fR: [-0.18, 0.30, -10, 0, 0], wR: { to: [0.28, -0.38, 0.82], r: 0.72, b: [-0.82, 0.44, 0.40], e: [0.1, 0.25, 1] }, cl: [8, 8], glow: 2.8 }) },
      { t: 0.14, ease: fast, p: pz(VS, { hip: [0, -0.31, -0.11], pel: [12, 10, 4], sp: [18, -4, 7], hd: [-10, -2, 0], fR: [-0.18, 0.27, -10, 0, 0], wR: { to: [0.28, -0.34, 0.66], r: 0.66, b: [-0.84, 0.52, 0.28], e: [0.1, 0.25, 1] }, cl: [10, 10], glow: 2.0 }) },
      { t: 0.48, ease: overshoot, p: VS },
    ],
  },
  // vC1: D 0.48, active [0.11, 0.19], peak dead-front at 0.135 s (high-right to low-left sweeping diagonal crescent!)
  attack1: {
    D: 0.48, fade: 0.035, lag: WHIP, steps: [{ foot: 'fR', t0: 0.07, t1: 0.16, h: 0.10, toe: -12 }],
    k: [
      { t: 0, p: VS },
      { t: 0.085, ease: coil, p: pz(VS, { hip: [-0.04, -0.18, -0.08], pel: [6, -42, -5], sp: [2, -34, 5], hd: [-4, 46, 0], fR: [-0.17, 0.20, -10, 8, 0], wR: flat(-118, 42, 1, [-0.76, 0.42, -0.06], 0.86), cl: [14, 4], clF: [-14, 6], glow: 1.5 }) },
      { t: 0.135, ease: whip, arc: [0, 0.05, 0.65], p: pz(VS, { hip: [0.02, -0.32, 0.16], pel: [20, 22, 4], sp: [22, 12, -4], hd: [-16, -24, 0], fR: [-0.14, 0.48, -5, 0, 0], fL: [0.22, -0.28, 38, 16, 0], wR: { to: [0.04, -0.26, 1], r: 0.94, b: [0.02, -0.14, 1], e: [0.72, -0.68, 0] }, cl: [6, 10], clF: [12, -10], glow: 3.1 }) },
      { t: 0.21, ease: through, arc: [0.15, -0.1, 0.45], p: pz(VS, { hip: [0.05, -0.35, 0.15], pel: [22, 52, 5], sp: [26, 34, -5], hd: [-18, -54, 0], fR: [-0.14, 0.46, -5, 0, 0], fL: [0.22, -0.28, 38, 22, 0], wR: { to: [0.62, -0.46, 0.44], r: 0.82, b: [0.80, -0.14, 0.48], e: [0.3, -0.9, -0.55] }, cl: [4, 12], clF: [14, -12], glow: 2.0 }) },
      { t: 0.48, ease: overshoot, p: VEE_A1_END },
    ],
  },
  // vC2: D 0.50, active [0.11, 0.20], peak dead-front at 0.14 s (low-left to high-right explosive rising reverse cut!)
  attack2: {
    D: 0.50, fade: 0.035, lag: WHIP, steps: [{ foot: 'fL', t0: 0.08, t1: 0.18, h: 0.08, toe: -10 }],
    k: [
      { t: 0, p: VEE_A1_END },
      { t: 0.085, ease: coil, p: pz(VS, { hip: [0.04, -0.34, 0.07], pel: [20, 46, 5], sp: [28, 28, -5], hd: [-18, -50, 0], fR: [-0.15, 0.42, -5, 0, 0], wR: { to: [0.64, -0.78, 0.22], r: 0.82, b: [0.78, -0.55, -0.32], e: [-0.45, 0.62, 0.6] }, cl: [4, 12], clF: [12, -10], glow: 1.5 }) },
      { t: 0.14, ease: whip, arc: [0, -0.05, 0.65], p: pz(VS, { hip: [-0.02, -0.11, 0.18], pel: [2, -22, -4], sp: [4, -18, 4], hd: [-2, 24, 0], fR: [-0.15, 0.42, -5, 0, 0], fL: [0.20, -0.18, 32, 24, 0], wR: { to: [-0.02, -0.06, 1], r: 0.94, b: [0, 0.34, 1], e: [-0.85, 0.52, 0] }, cl: [10, 6], clF: [-10, 8], glow: 3.1 }) },
      { t: 0.22, ease: through, arc: [-0.15, 0.18, 0.4], p: pz(VS, { hip: [-0.04, -0.05, 0.12], pel: [-6, -44, -5], sp: [-10, -34, 5], hd: [8, 52, 0], fR: [-0.15, 0.40, -5, 0, 0], fL: [0.20, -0.18, 32, 28, 0], wR: { to: [-0.54, 0.58, 0.52], r: 0.88, b: [-0.62, 0.76, -0.25], e: [-0.4, -0.1, -0.9] }, cl: [16, 6], clF: [-14, 10], glow: 2.0 }) },
      { t: 0.50, ease: overshoot, p: VEE_A2_END },
    ],
  },
  // vC3: D 0.64, active [0.13, 0.30], spin [0.12, 0.29] (360° centrifugal one-hand horizontal cleave, catching 2H into vC4!)
  attack3: {
    D: 0.64, fade: 0.035, lag: WHIP,
    k: [
      { t: 0, p: VEE_A2_END },
      { t: 0.10, ease: coil, p: pz(VS, { hip: [-0.03, -0.32, 0], pel: [16, -48, -4], sp: [18, -38, 4], hd: [-12, 44, 0], fR: [-0.15, 0.30, -5, 0, 0], wR: flat(-148, 6, 1, [-0.82, -0.24, -0.28], 0.88), cl: [10, 4], glow: 1.7 }) },
      { t: 0.145, ease: whip, arc: [-0.3, 0, 0.4], p: pz(VS, { hip: [0, -0.36, 0.04], pel: [18, -12, -5], sp: [16, -10, -6], hd: [-12, 12, 0], fR: [-0.15, 0.30, -5, 0, 0], wR: flat(-88, -4, 1, [-0.96, -0.18, 0.14], 0.95), two: 0, aL: { d: [0.92, 0.12, 0.12], e: 14 }, gL: 0.2, cl: [10, 10], glow: 3.2 }) },
      { t: 0.29, ease: sm, p: pz(VS, { hip: [0, -0.38, 0.06], pel: [20, -2, -4], sp: [18, -2, -5], hd: [-14, 4, 0], fR: [-0.15, 0.32, -5, 0, 0], wR: flat(-72, -6, 1, [-0.95, -0.20, 0.28], 0.95), two: 0, aL: { d: [0.92, 0.06, 0.22], e: 14 }, gL: 0.2, glow: 2.8 }) },
      { t: 0.39, ease: through, arc: [0, 0, 0.55], p: pz(VS, { hip: [0.03, -0.30, 0.10], pel: [16, 34, 3], sp: [16, 26, -3], hd: [-10, -34, 0], fR: [-0.15, 0.38, -5, 0, 0], wR: flat(64, -10, 1, [0.64, -0.38, 0.72], 0.89), two: 0.6, glow: 1.9 }) },
      { t: 0.64, ease: overshoot, p: VEE_A2_END },
    ],
  },
  // vC4 (finisher): D 0.72, active [0.19, 0.31], peak 0.23 s (rising high-right lunge -> crushing execution cleave -> crisp zanshin!)
  attack4: {
    D: 0.72, fade: 0.035, lag: WHIP, steps: [{ foot: 'fR', t0: 0.12, t1: 0.24, h: 0.14, toe: -14 }],
    k: [
      { t: 0, p: VEE_A2_END },
      { t: 0.15, ease: coil, p: pz(VS, { hip: [-0.03, -0.02, -0.06], pel: [-12, -38, -4], sp: [-18, -28, 4], hd: [12, 42, 0], fR: [-0.15, 0.26, -5, 8, 0.02], fL: [0.21, -0.26, 35, 22, 0], wR: { to: [-0.24, 0.80, 0.24], r: 0.82, b: [-0.36, 0.82, -0.48], e: [0.2, 0.55, 0.8] }, cl: [16, 10], clF: [-14, 6], glow: 2.2 }) },
      { t: 0.23, ease: whip, arc: [0.05, 0.15, 0.65], p: pz(VS, { hip: [0.02, -0.40, 0.34], pel: [32, 24, 5], sp: [40, 18, -5], hd: [-32, -28, 0], fR: [-0.14, 0.70, -5, 0, 0], fL: [0.22, -0.38, 35, 34, 0], wR: { to: [0.16, -0.34, 0.94], r: 0.86, b: [0.46, -0.20, 0.86], e: [0.55, -0.7, -0.45] }, cl: [6, 12], clF: [14, -12], glow: 3.8 }) },
      { t: 0.32, ease: through, arc: [0.2, -0.05, 0.4], p: pz(VS, { hip: [0.05, -0.44, 0.34], pel: [34, 42, 5], sp: [42, 30, -5], hd: [-34, -46, 0], fR: [-0.14, 0.70, -5, 0, 0], fL: [0.22, -0.38, 35, 34, 0], wR: { to: [0.44, -0.50, 0.52], r: 0.82, b: [0.76, -0.20, 0.32], e: [0.1, -0.4, -0.9] }, glow: 2.5 }) },
      { t: 0.50, ease: sm, p: pz(VS, { hip: [0.04, -0.42, 0.32], pel: [30, 40, 4], sp: [38, 26, -4], hd: [-30, -42, 0], fR: [-0.14, 0.70, -5, 0, 0], fL: [0.22, -0.38, 35, 30, 0], wR: { to: [0.44, -0.48, 0.54], r: 0.80, b: [0.74, -0.18, 0.34], e: [0.1, -0.4, -0.9] }, glow: 1.8 }) },
      { t: 0.72, ease: overshoot, p: VS },
    ],
  },
  charge: { D: 1.0, loop: true, f: VCH },
  // vCharge (iai draw-cut): D 0.62, active [0.04, 0.14], peak 0.075 s
  chargeCut: {
    D: 0.62, fade: 0.03, lag: [0.018, 0.008, 0.0, -0.008], steps: [{ foot: 'fR', t0: 0.01, t1: 0.09, h: 0.11, toe: -12 }],
    k: [
      { t: 0, p: VCH(0) },
      { t: 0.04, ease: snap, arc: [-0.1, 0, 0.55], p: pz(VS, { hip: [0, -0.40, 0.08], pel: [20, -18, -3], sp: [22, -14, 3], hd: [-16, 18, 0], fR: [-0.15, 0.48, -5, 0, 0], wR: flat(-62, -4, 1, [-0.78, -0.28, 0.44], 0.93), two: 0, aL: { d: [0.5, -0.2, 0.6], e: 30 }, glow: 3.4 }) },
      { t: 0.075, ease: whip, arc: [0, 0, 0.6], p: pz(VS, { hip: [0.02, -0.42, 0.24], pel: [22, 14, 4], sp: [24, 10, -4], hd: [-18, -12, 0], fR: [-0.15, 0.64, -5, 0, 0], fL: [0.22, -0.36, 35, 24, 0], wR: flat(12, -6, 1, [0.06, -0.28, 1], 0.95), two: 0, aL: { d: [0.72, -0.4, -0.2], e: 28 }, glow: 4.0 }) },
      { t: 0.145, ease: through, arc: [0.2, 0, 0.4], p: pz(VS, { hip: [0.04, -0.40, 0.26], pel: [22, 38, 4], sp: [22, 28, -4], hd: [-16, -40, 0], fR: [-0.15, 0.66, -5, 0, 0], fL: [0.22, -0.36, 35, 28, 0], wR: flat(86, -8, 1, [0.88, -0.30, 0.36], 0.91), two: 0, aL: { d: [0.72, -0.5, -0.5], e: 28 }, glow: 3.0 }) },
      { t: 0.38, ease: sm, p: pz(VS, { hip: [0.03, -0.38, 0.24], pel: [20, 36, 3], sp: [20, 24, -3], hd: [-14, -38, 0], fR: [-0.15, 0.66, -5, 0, 0], fL: [0.22, -0.36, 35, 24, 0], wR: flat(90, -10, 1, [0.88, -0.32, 0.32], 0.90), two: 0, aL: { d: [0.72, -0.5, -0.5], e: 30 }, glow: 2.0 }) },
      { t: 0.62, ease: overshoot, p: VEE_A1_END },
    ],
  },
  // vA1 / vA2: D 0.44 / 0.48, active [0.07, 0.15], peaks 0.095 / 0.10 s
  airSlash1: {
    D: 0.44, fade: 0.035, lag: [0.018, 0.008, 0, -0.01],
    k: [
      { t: 0, p: { hip: [0, 0.02, 0], pel: [-2, -24, -4], sp: [-10, -24, 4], hd: [6, 28, 0], ...TUCK, wR: flat(-112, 46, 1, [-0.72, 0.52, 0], 0.87), two: 1, cl: [14, 6], glow: 1.7 } },
      { t: 0.095, ease: whip, arc: [0, 0.05, 0.65], p: { hip: [0, 0, 0.06], pel: [22, 12, 4], sp: [30, 12, -4], hd: [-22, -12, 0], fR: [-0.13, 0.22, -10, 42, 0.44], fL: [0.14, -0.10, 10, 36, 0.30], wR: { to: [0.02, -0.22, 1], r: 0.94, b: [0, -0.18, 1], e: [0.72, -0.68, 0] }, two: 1, glow: 3.1 } },
      { t: 0.17, ease: through, arc: [0.15, -0.05, 0.4], p: { hip: [0, 0, 0.06], pel: [26, 38, 4], sp: [32, 30, -4], hd: [-22, -38, 0], ...TUCK, wR: { to: [0.62, -0.48, 0.44], r: 0.82, b: [0.74, -0.18, 0.44], e: [0.3, -0.9, -0.58] }, two: 1, glow: 2.0 } },
      { t: 0.44, ease: overshoot, p: { hip: [0, 0.04, 0], pel: [12, 24, 2], sp: [14, 14, -2], hd: [-10, -24, 0], ...TUCK, wR: { to: [0.60, -0.55, 0.50], r: 0.84, b: [0.60, -0.30, 0.70], e: [0, -1, 0] }, two: 1, glow: 1.2 } },
    ],
  },
  airSlash2: {
    D: 0.48, fade: 0.035, lag: [0.018, 0.008, 0, -0.01],
    k: [
      { t: 0, p: { hip: [0, 0.04, 0], pel: [14, 28, 3], sp: [16, 18, -3], hd: [-10, -28, 0], ...TUCK, wR: { to: [0.62, -0.62, 0.44], r: 0.85, b: [0.66, -0.38, 0.62], e: [-0.4, 0.6, 0.65] }, two: 1, glow: 1.5 } },
      { t: 0.10, ease: whip, arc: [0, -0.05, 0.65], p: { hip: [0, 0.07, 0.05], pel: [-6, -20, -4], sp: [-8, -16, 4], hd: [6, 22, 0], fR: [-0.13, 0.05, -10, 36, 0.50], fL: [0.14, -0.22, 10, 30, 0.22], wR: { to: [0, 0.04, 1], r: 0.94, b: [0, 0.34, 1], e: [-0.85, 0.52, 0] }, two: 1, glow: 3.1 } },
      { t: 0.19, ease: through, arc: [-0.15, 0.15, 0.4], p: { hip: [0, 0.09, 0], pel: [-12, -42, -5], sp: [-16, -32, 5], hd: [10, 46, 0], ...TUCK, wR: { to: [-0.52, 0.62, 0.48], r: 0.88, b: [-0.62, 0.76, -0.25], e: [-0.4, -0.1, -0.9] }, two: 1, cl: [14, 6], glow: 2.1 } },
      { t: 0.48, ease: overshoot, p: { hip: [0, 0.06, 0], pel: [6, -10, 0], sp: [2, -6, 0], hd: [-4, 10, 0], ...TUCK, wR: { to: [-0.65, -0.3, -0.05], r: 0.9, b: [-0.6, -0.05, -0.8], e: [0, -1, 0] }, two: 0, aL: { d: [0.75, 0.1, 0.25], e: 40 }, glow: 1.3 } },
    ],
  },
  air: {
    D: 0.92, fade: 0.05, lag: [0.02, 0.008, 0, -0.012],
    k: [
      { t: 0, p: VS },
      { t: 0.10, ease: coil, p: pz(VS, { hip: [0, -0.38, 0.02], pel: [28, 6, 0], sp: [28, -4, 0], hd: [-24, -2, 0], fR: [-0.15, 0.18, -10, 0, 0], fL: [0.19, -0.18, 25, 0, 0], wR: { to: [-0.45, -0.7, -0.1], r: 0.85, b: [-0.25, -0.25, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.4, -0.6, 0.5], e: 45 }, cl: [6, 6], glow: 1.5 }) },
      { t: 0.30, ease: fast, p: { hip: [0, 0.36, 0.05], pel: [-14, 0, 0], sp: [-22, 0, 0], hd: [16, 0, 0], fR: [-0.14, 0.24, -10, 46, 0.46], fL: [0.16, -0.18, 10, 42, 0.34], wR: { to: [-0.02, 0.90, -0.06], r: 0.82, b: [0, 0.52, -0.85], e: [0, 0.9, 0.45] }, two: 1, cl: [16, 16], glow: 2.4 } },
      { t: 0.47, ease: sm, arc: [0, 0.4, 0.4], p: { hip: [0, 0.22, 0.24], pel: [32, 0, 0], sp: [38, 0, 0], hd: [-28, 0, 0], fR: [-0.14, -0.32, -10, 44, 0.36], fL: [0.16, -0.18, 10, 38, 0.42], wR: { to: [0.02, 0.72, 0.70], r: 0.84, b: [0, 0.75, 0.70], e: [0, 0.7, -0.75] }, two: 1, cl: [10, 10], glow: 2.8 } },
      { t: 0.57, ease: snap, arc: [0, 0.1, 0.5], p: { hip: [0, -0.54, 0.40], pel: [42, 4, 0], sp: [48, 0, 0], hd: [-36, 0, 0], fR: [-0.15, -0.54, -10, 52, 0.02], fL: [0.17, 0.58, 10, 0, 0], wR: { to: [0.06, -0.46, 0.92], r: 0.86, b: [0.1, -0.68, 0.72], e: [0, -0.7, -0.72] }, two: 1, glow: 3.6 } },
      { t: 0.92, ease: overshoot, p: { hip: [0, -0.40, 0.32], pel: [30, 8, 0], sp: [32, -4, 0], hd: [-24, 0, 0], fR: [-0.15, -0.50, -10, 40, 0.02], fL: [0.17, 0.54, 10, 0, 0], wR: { to: [0.10, -0.60, 0.85], r: 0.88, b: [0.15, -0.55, 0.8], e: [0, -1, 0] }, two: 1, glow: 1.4 } },
    ],
  },
  hang: { D: 1.5, loop: true, f: HANG },
  // FIXED diveLand: true deep impact compression crouch at t=0 -> 0.055 s instead of skipping straight to recovery!
  diveLand: {
    D: 0.60, fade: 0.025,
    k: [
      { t: 0, p: { hip: [0, -0.46, 0.36], pel: [38, 4, 0], sp: [44, 0, 0], hd: [-32, 0, 0], fR: [-0.15, -0.52, -10, 48, 0.02], fL: [0.17, 0.56, 10, 0, 0], wR: { to: [0.05, -0.48, 1], r: 0.93, b: [0.1, -0.72, 0.68], e: [0, -0.7, -0.72] }, two: 1, glow: 3.6 } },
      { t: 0.055, ease: snap, p: { hip: [0, -0.58, 0.42], pel: [44, 4, 0], sp: [50, 0, 0], hd: [-38, 0, 0], fR: [-0.15, -0.56, -10, 54, 0.02], fL: [0.17, 0.60, 10, 0, 0], wR: { to: [0.06, -0.56, 0.96], r: 0.92, b: [0.12, -0.78, 0.62], e: [0, -0.65, -0.76] }, two: 1, cl: [10, 10], glow: 3.8 } },
      { t: 0.18, ease: sm, p: { hip: [0, -0.52, 0.38], pel: [38, 6, 0], sp: [42, -2, 0], hd: [-30, 0, 0], fR: [-0.15, -0.52, -10, 46, 0.02], fL: [0.17, 0.56, 10, 0, 0], wR: { to: [0.08, -0.58, 0.90], r: 0.90, b: [0.14, -0.68, 0.72], e: [0, -0.8, -0.6] }, two: 1, glow: 2.2 } },
      { t: 0.60, ease: overshoot, p: VS },
    ],
  },
  flash: {
    D: 1.0, fade: 0.035,
    k: [
      { t: 0, p: VS },
      { t: 0.12, ease: coil, p: { hip: [-0.03, -0.44, -0.09], pel: [24, -48, -5], sp: [28, -36, 5], hd: [-22, 46, 0], fR: [-0.17, 0.34, -10, 0, 0], fL: [0.24, -0.36, 40, 10, 0], wR: { to: [-0.52, -0.75, -0.42], r: 0.88, b: [-0.25, -0.2, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.3, -0.3, 0.9], e: 30 }, gL: 0.4, cl: [12, 4], glow: 4.2 } },
      { t: 0.14, p: { hip: [-0.03, -0.46, -0.10], pel: [24, -50, -5], sp: [29, -38, 5], hd: [-22, 48, 0], fR: [-0.17, 0.34, -10, 0, 0], fL: [0.24, -0.36, 40, 10, 0], wR: { to: [-0.52, -0.75, -0.42], r: 0.88, b: [-0.25, -0.2, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.3, -0.3, 0.9], e: 30 }, gL: 0.4, cl: [12, 4], glow: 4.6 } },
      { t: 0.16, ease: snap, arc: [0, 0, 0.7], p: { hip: [0, -0.48, 0.16], pel: [28, -4, 2], sp: [32, -2, -2], hd: [-24, 0, 0], fR: [-0.15, 0.56, -5, 0, 0], fL: [0.22, -0.40, 35, 22, 0], wR: flat(-8, -6, 1, [0, -0.28, 1], 0.95), two: 0, aL: { d: [0.6, -0.4, 0.2], e: 28 }, glow: 4.8 } },
      { t: 0.195, ease: through, arc: [0.2, 0, 0.45], p: { hip: [0.03, -0.50, 0.32], pel: [32, 44, 5], sp: [36, 34, -5], hd: [-28, -46, 0], fR: [-0.15, 0.74, -5, 0, 0], fL: [0.22, -0.40, 35, 36, 0], wR: flat(114, -10, 1, [0.92, -0.34, 0.18], 0.93), two: 0, aL: { d: [0.76, -0.4, -0.5], e: 20 }, glow: 4.5 } },
      { t: 0.56, ease: sm, p: { hip: [0.03, -0.48, 0.30], pel: [30, 40, 4], sp: [32, 30, -4], hd: [-26, -42, 0], fR: [-0.15, 0.74, -5, 0, 0], fL: [0.22, -0.40, 35, 32, 0], wR: flat(118, -12, 1, [0.92, -0.38, 0.14], 0.92), two: 0, aL: { d: [0.76, -0.45, -0.5], e: 22 }, glow: 2.2 } },
      { t: 1.0, ease: overshoot, p: VS },
    ],
  },
};

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// CLYDE — The Bulkhead (3.17 m breach slab-cannon): colossal mass, hip-driven torque, zero self-fling feel.
// Exact sync to js/clubslice.js Wave 6 locked timing table:
//   attack1 (bkC1): D 0.58, active [0.17, 0.28], peak 0.210 (door-wide R->L horizontal sweep)
//   attack2 (bkC2): D 0.64, active [0.19, 0.30], peak 0.235 (brutal L->R backhand herding cleave!)
//   attack3 (bkC3): D 0.80, active [0.23, 0.36], peak 0.275 (towering overhead-right -> crushing diagonal slam finisher!)
//   ramIn (0.30) -> ram (0.44 loop): 0% phase mismatch (ends/starts at exact ph=0.0!)
//   blast: bores dead-level at 0.08 s (Kit.FIRE_T), heavy recoil kick at 0.12 s
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const CS = {
  hip: [0, -0.18, 0], pel: [12, -22, 2], sp: [15, 10, -2], hd: [-11, 10, 0],
  fR: [-0.25, -0.25, -26, 0, 0], fL: [0.23, 0.29, 16, 0, 0], cl: [6, 4], clF: [-4, 4],
  wR: { to: [0.06, -0.78, 0.52], r: 0.79, b: [0.24, -0.58, 1], e: [0, 0.85, 0.5] }, two: 1, glow: 1,
};
const CLYDE_A1_END = pz(CS, {
  hip: [0.06, -0.30, 0.16], pel: [18, 34, 4], sp: [18, 16, -4], hd: [-14, -36, 0],
  fL: [0.23, 0.48, 16, 0, 0], fR: [-0.25, -0.26, -26, 14, 0], cl: [4, 12], clF: [10, -10],
  wR: { to: [0.42, -0.52, 0.54], r: 0.74, b: [0.68, -0.36, 0.60], e: [0, 0.85, 0.5] }, glow: 1.25,
});
const CLYDE_A2_END = pz(CS, {
  hip: [-0.05, -0.14, 0.14], pel: [-4, -44, -4], sp: [-10, -28, 4], hd: [6, 52, 0],
  fL: [0.23, 0.46, 16, 10, 0], fR: [-0.25, -0.28, -26, 0, 0], cl: [16, 6], clF: [-14, 8],
  wR: { to: [-0.58, 0.52, 0.14], r: 0.88, b: [-0.55, 0.46, -0.62], e: [0.48, 0.84, 0.24] }, glow: 1.35,
});
const AIM = { to: [-0.06, -0.54, 0.30], r: 0.70, b: [0.10, 0.06, 1], e: [0, 1, 0] };
const BRACE = (t) => {
  const b = Math.sin((t / 1.3) * 2 * Math.PI);
  return {
    hip: [0, -0.33 + 0.012 * b, -0.04], pel: [16, -46, 2], sp: [18 + b * 1.2, -20, -2], hd: [-14, 56, 0],
    fR: [-0.26, -0.44, -35, 0, 0], fL: [0.24, 0.34, 10, 0, 0], wR: AIM, two: 1, cl: [4, 10], glow: 2.4 + 0.5 * b,
  };
};
const HOOKOUT = {
  ...CS, pel: [10, 12, 3], sp: [12, 28, -3], hd: [-8, -16, 0], fL: [0.22, 0.42, 15, 0, 0],
  wR: { to: [-0.42, -0.75, -0.1], r: 0.88, b: [-0.2, -0.4, -0.9], e: [0, 1, 0] }, two: 0,
  aL: { d: [0.15, 0.15, 1], e: 4 }, gL: 0.9, cl: [4, 14], glow: 1.8,
};
const AIRAIM = { hip: [0, 0.04, 0], pel: [6, -40, 0], sp: [4, -18, 0], hd: [-4, 50, 0], ...TUCK, wR: AIM, two: 1, cl: [4, 10], glow: 1.6 };

// Shared phase-locked ram stride pose: ph=0.0 matches unified gait convention (R ahead, L behind)!
function ramStride(ph) {
  const sR = stride(ph, 0.38, 0.90, 0.22, -0.25, -26);
  const sL = stride(ph + 0.5, 0.38, 0.90, 0.22, 0.23, 14);
  const c = Math.cos(2 * Math.PI * ph), s = Math.sin(2 * Math.PI * ph), s2 = Math.sin(4 * Math.PI * ph + 0.5);
  return {
    hip: [-s * 0.03, -0.40 + 0.028 * s2, 0.26 + 0.02 * Math.cos(4 * Math.PI * ph)],
    pel: [28 + s2 * 2, -40 - c * 6, -s * 5],
    sp: [35 - s2 * 1.5, -18 + c * 4, s * 4],
    hd: [-29, 50 - c * 3, 0],
    fR: sR, fL: sL,
    wR: { ...AIM, to: [-0.22, -0.72 + 0.03 * s2, 0.34], b: [0.06, -0.02 + 0.02 * s2, 1] },
    two: 1, cl: [5 + 3 * c, 12 - 3 * c], glow: 2.3 + 0.25 * s2,
  };
}

const CLYDE = {
  idle: {
    D: 2.6, loop: true,
    f: (t) => {
      const ph = (t / 2.6) * 2 * Math.PI, b = Math.sin(ph), b2 = Math.sin(ph * 2 + 0.7);
      return pz(CS, {
        hip: [0.007 * b2, -0.18 + b * 0.015, 0],
        pel: [12 + b * 0.8, -22 + b2 * 1.2, 2 + b2 * 0.6],
        sp: [15 + b * 1.6, 10 - b2 * 1.0, -2 - b2 * 0.5],
        hd: [-11 - b * 1.1, 10, 0],
        cl: [6 + b * 1.4, 4 + b * 1.2],
        wR: { ...CS.wR, to: [0.06, -0.78 - b * 0.022, 0.52 + 0.008 * b] },
        glow: 1 + 0.08 * b,
      });
    },
  },
  // Heavy powerhouse locomotion: tangible weapon-mass inertia lagging stride bob + deep hip roll
  run: {
    D: 0.72, loop: true, rootMotion: true, v: 3.6,
    f: (t) => {
      const ph = (t / 0.72) * 2 * Math.PI, c = Math.cos(ph), s = Math.sin(ph), lag = Math.sin(ph * 2 - 0.75);
      const p = runPose(t, 0.72, { hipY: -0.06, hipZ: 0.05, bob: 0.034, bobPh: 0.5, lean: 20, twist: 10, swing: 0.65, st: 0.39, len: 0.94, lift: 0.25, stanceX: 0.14, lat: 0.038, roll: 6.5 });
      p.wR = {
        to: [-0.32 - 0.05 * s, -0.82 + 0.07 * lag, -0.34 + 0.14 * c],
        r: 0.90,
        b: [-0.15 - 0.04 * s, -0.38 + 0.07 * lag, -1],
        e: [0, 1, 0],
        pole: [-0.65, -0.5, -0.6],
      };
      return p;
    },
  },
  sprint: {
    D: 0.60, loop: true, rootMotion: true, v: 6.2,
    f: (t) => {
      const ph = (t / 0.60) * 2 * Math.PI, c = Math.cos(ph), s = Math.sin(ph), lag = Math.sin(ph * 2 - 0.8);
      const p = runPose(t, 0.60, { hipY: -0.09, hipZ: 0.09, bob: 0.04, bobPh: 0.5, lean: 28, twist: 13, swing: 0.9, st: 0.34, len: 1.24, lift: 0.32, stanceX: 0.15, lat: 0.042, roll: 8 });
      p.wR = {
        to: [-0.32 - 0.05 * s, -0.68 + 0.08 * lag, -0.62 + 0.14 * c],
        r: 0.92,
        b: [-0.12 - 0.04 * s, -0.18 + 0.08 * lag, -1],
        e: [0, 1, 0],
        pole: [-0.6, -0.35, -0.75],
      };
      return p;
    },
  },
  dash: { ...VEE.dash },
  parry: {
    D: 0.54, fade: 0.04, twoAt: 'rail', lag: [0.012, 0, -0.004, -0.008],
    k: [
      { t: 0, p: pz(CS, { two: 0.35 }) },
      { t: 0.07, ease: snap, p: pz(CS, { hip: [0, -0.34, -0.02], pel: [18, -16, 2], sp: [20, 8, -2], hd: [-16, 8, 0], fR: [-0.26, -0.34, -22, 0, 0], wR: { to: [-0.20, -0.42, 0.42], r: 0.62, b: [0.54, 0.76, 0.26], e: [0.2, -0.2, 0.96] }, cl: [10, 10], two: 1, glow: 2.8 }) },
      { t: 0.18, ease: fast, p: pz(CS, { hip: [0, -0.39, -0.12], pel: [14, -14, 4], sp: [16, 10, -4], hd: [-14, 8, 0], fR: [-0.26, -0.34, -22, 0, 0], wR: { to: [-0.18, -0.38, 0.36], r: 0.58, b: [0.58, 0.74, 0.22], e: [0.2, -0.2, 0.96] }, cl: [12, 12], two: 1, glow: 1.9 }) },
      { t: 0.32, ease: sm, p: pz(CS, { hip: [0, -0.32, -0.06], pel: [14, -16, 2], sp: [16, 8, -2], hd: [-12, 8, 0], fR: [-0.26, -0.32, -22, 0, 0], wR: { to: [-0.18, -0.42, 0.40], r: 0.60, b: [0.52, 0.74, 0.30], e: [0.2, -0.2, 0.96] }, cl: [10, 10], two: 0.65, glow: 1.4 }) },
      { t: 0.54, ease: overshoot, p: pz(CS, { two: 0.35 }) },
    ],
  },
  // bkC1: D 0.58, active [0.17, 0.28], peak 0.21 s (massive door-wide horizontal cleave from right to left!)
  attack1: {
    D: 0.58, fade: 0.04, lag: WHIP, steps: [{ foot: 'fL', t0: 0.11, t1: 0.22, h: 0.11, toe: -8 }],
    k: [
      { t: 0, p: CS },
      { t: 0.135, ease: coil, p: pz(CS, { hip: [-0.07, -0.22, -0.09], pel: [8, -36, -6], sp: [6, -20, 6], hd: [-6, 48, 0], fL: [0.23, 0.22, 16, 8, 0], wR: flat(-104, 12, 1, [-0.44, -0.18, 0.26], 0.65), cl: [14, 4], clF: [-14, 8], glow: 1.7 }) },
      { t: 0.21, ease: whip, arc: [0, 0, 0.36], p: pz(CS, { hip: [0.05, -0.34, 0.20], pel: [18, 20, 5], sp: [18, 10, -5], hd: [-14, -24, 0], fL: [0.23, 0.52, 16, 0, 0], fR: [-0.25, -0.26, -26, 16, 0], wR: flat(2, -4, 1, [0.04, -0.28, 0.84], 0.70), cl: [6, 12], clF: [12, -10], glow: 3.2 }) },
      { t: 0.305, ease: through, arc: [0.18, -0.05, 0.42], p: pz(CS, { hip: [0.08, -0.36, 0.18], pel: [20, 22, 6], sp: [20, 8, -6], hd: [-16, -30, 0], fL: [0.23, 0.52, 16, 0, 0], fR: [-0.25, -0.26, -26, 26, 0], wR: flat(74, -8, 1, [0.18, -0.38, 0.42], 0.58), cl: [4, 14], clF: [14, -12], glow: 2.1 }) },
      { t: 0.58, ease: overshoot, p: CLYDE_A1_END },
    ],
  },
  // bkC2: D 0.64, active [0.19, 0.30], peak 0.235 s (brutal reverse backhand herding cleave L->R ending cocked high-right for bkC3!)
  attack2: {
    D: 0.64, fade: 0.04, lag: WHIP, steps: [{ foot: 'fR', t0: 0.14, t1: 0.26, h: 0.10, toe: -8 }],
    k: [
      { t: 0, p: CLYDE_A1_END },
      { t: 0.155, ease: coil, p: pz(CS, { hip: [0.08, -0.36, 0.12], pel: [22, 32, 6], sp: [24, 12, -6], hd: [-18, -40, 0], fL: [0.23, 0.50, 16, 0, 0], fR: [-0.25, -0.24, -26, 14, 0], wR: flat(94, -12, -1, [0.26, -0.44, 0.38], 0.64), cl: [4, 16], clF: [14, -14], glow: 1.9 }) },
      { t: 0.235, ease: whip, arc: [0, 0.04, 0.68], p: pz(CS, { hip: [-0.04, -0.26, 0.24], pel: [12, -16, -5], sp: [10, -14, 5], hd: [-8, 22, 0], fL: [0.23, 0.48, 16, 0, 0], fR: [-0.24, 0.10, -18, 0, 0], wR: flat(-8, 6, -1, [-0.04, -0.18, 0.96], 0.80), cl: [12, 8], clF: [-10, 10], glow: 3.4 }) },
      { t: 0.335, ease: through, arc: [-0.20, 0.15, 0.45], p: pz(CS, { hip: [-0.07, -0.16, 0.18], pel: [-4, -48, -6], sp: [-10, -32, 6], hd: [6, 56, 0], fL: [0.23, 0.46, 16, 14, 0], fR: [-0.25, -0.18, -22, 0, 0], wR: flat(-114, 28, -1, [-0.58, 0.38, 0.28], 0.80), cl: [18, 6], clF: [-16, 10], glow: 2.2 }) },
      { t: 0.64, ease: overshoot, p: CLYDE_A2_END },
    ],
  },
  // bkC3 (finisher): D 0.80, active [0.23, 0.36], peak 0.275 s (heaved high overhead-right -> earth-shattering diagonal smash!)
  attack3: {
    D: 0.80, fade: 0.04, lag: WHIP, steps: [{ foot: 'fL', t0: 0.16, t1: 0.28, h: 0.14, toe: -10 }],
    k: [
      { t: 0, p: CLYDE_A2_END },
      { t: 0.185, ease: coil, p: pz(CS, { hip: [-0.05, -0.06, -0.06], pel: [-12, -44, -5], sp: [-20, -28, 5], hd: [12, 52, 0], fL: [0.23, 0.42, 16, 20, 0.02], fR: [-0.25, -0.32, -26, 0, 0], wR: { to: [-0.34, 0.82, 0.06], r: 0.80, b: [-0.46, 0.62, -0.64], e: [0.5, 0.82, 0.24] }, cl: [20, 8], clF: [-16, 8], glow: 2.4 }) },
      { t: 0.275, ease: whip, arc: [0.05, 0.20, 0.66], p: pz(CS, { hip: [0.06, -0.52, 0.40], pel: [32, 22, 6], sp: [40, 16, -6], hd: [-32, -32, 0], fL: [0.24, 0.80, 16, 0, 0], fR: [-0.25, -0.36, -26, 36, 0], wR: { to: [0.18, -0.40, 0.86], r: 0.74, b: [0.54, -0.40, 0.72], e: [0.5, -0.6, -0.6] }, cl: [6, 14], clF: [16, -14], glow: 4.0 }) },
      { t: 0.39, ease: through, arc: [0.18, -0.08, 0.4], p: pz(CS, { hip: [0.09, -0.54, 0.38], pel: [36, 28, 6], sp: [42, 14, -6], hd: [-34, -38, 0], fL: [0.24, 0.80, 16, 0, 0], fR: [-0.25, -0.36, -26, 36, 0], wR: { to: [0.26, -0.50, 0.48], r: 0.66, b: [0.68, -0.42, 0.24], e: [0.2, -0.1, -0.95] }, glow: 2.4 }) },
      { t: 0.56, ease: sm, p: pz(CS, { hip: [0.07, -0.48, 0.34], pel: [30, 26, 5], sp: [36, 12, -5], hd: [-28, -32, 0], fL: [0.24, 0.78, 16, 0, 0], fR: [-0.25, -0.34, -26, 26, 0], wR: { to: [0.26, -0.52, 0.48], r: 0.66, b: [0.64, -0.44, 0.34], e: [0.2, 0.2, -0.9] }, glow: 1.6 }) },
      { t: 0.80, ease: overshoot, p: CS },
    ],
  },
  // FIXED ramIn (0.30) -> ram (0.44 loop): ZERO phase jump! Ends/starts seamlessly at exact ph=0.0!
  ramIn: {
    D: 0.30, fade: 0.05, twoAt: 'rail',
    k: [
      { t: 0, p: pz(CS, { two: 0.35 }) },
      { t: 0.14, ease: coil, p: { hip: [-0.02, -0.36, -0.06], pel: [24, -44, 3], sp: [28, -20, -3], hd: [-22, 52, 0], fR: [-0.25, -0.46, -26, 22, 0], fL: [0.23, 0.32, 14, 0, 0], wR: { ...AIM, b: [0.08, -0.02, 1] }, two: 1, cl: [4, 12], glow: 1.8 } },
      { t: 0.30, ease: whip, p: ramStride(0) },
    ],
  },
  ram: {
    D: 0.44, loop: true, twoAt: 'rail', rootMotion: true, v: 5.5,
    f: (t) => ramStride(t / 0.44),
  },
  ramOut: {
    D: 0.62, fade: 0.04, twoAt: 'rail',
    k: [
      { t: 0, p: ramStride(0) },
      { t: 0.10, ease: snap, p: { hip: [0, -0.50, 0.38], pel: [38, -28, 3], sp: [44, -10, -3], hd: [-36, 38, 0], fR: [-0.25, -0.56, -26, 32, 0.02], fL: [0.23, 0.64, 15, 0, 0], wR: { ...AIM, to: [-0.04, -0.46, 0.50], r: 0.76, b: [0.10, -0.04, 1] }, two: 1, cl: [4, 14], glow: 3.6 } },
      { t: 0.24, ease: fast, p: { hip: [0, -0.45, 0.30], pel: [32, -34, 2], sp: [36, -14, -2], hd: [-30, 44, 0], fR: [-0.25, -0.50, -26, 20, 0.02], fL: [0.23, 0.60, 15, 0, 0], wR: { ...AIM, to: [-0.06, -0.50, 0.42], r: 0.74, b: [0.10, 0.0, 1] }, two: 1, glow: 2.2 } },
      { t: 0.62, ease: overshoot, p: pz(CS, { two: 0.35 }) },
    ],
  },
  // Breach Blast: bores dead-level by 0.08 s (Kit.FIRE_T), colossal recoil kick at 0.12 s, muscular plant at 0.30 s
  blast: {
    D: 0.85, fade: 0.05, twoAt: 'rail', lag: [0.01, 0, -0.003, -0.006],
    k: [
      { t: 0, p: pz(CS, { two: 0.35 }) },
      { t: 0.08, ease: fast, p: { hip: [0, -0.32, -0.04], pel: [16, -46, 2], sp: [18, -20, -2], hd: [-14, 56, 0], fR: [-0.26, -0.45, -35, 0, 0], fL: [0.24, 0.33, 10, 0, 0], wR: AIM, two: 1, cl: [4, 10], glow: 1.7 } },
      { t: 0.12, ease: snap, p: { hip: [0, -0.22, -0.26], pel: [-2, -52, -5], sp: [-14, -26, 5], hd: [10, 58, 0], fR: [-0.26, -0.48, -35, 0, 0], fL: [0.24, 0.28, 10, -22, 0.08], wR: { ...AIM, to: [-0.14, -0.38, 0.16], r: 0.64, b: [0.12, 0.48, 0.88] }, two: 1, cl: [12, 18], glow: 3.9 } },
      { t: 0.30, ease: through, p: { hip: [0, -0.36, -0.14], pel: [16, -46, 3], sp: [14, -20, -3], hd: [-14, 56, 0], fR: [-0.26, -0.48, -35, 0, 0], fL: [0.24, 0.32, 10, 0, 0], wR: { ...AIM, to: [-0.10, -0.52, 0.26], r: 0.70, b: [0.10, 0.10, 1] }, two: 1, cl: [4, 10], glow: 1.9 } },
      { t: 0.85, ease: overshoot, p: { hip: [0, -0.30, -0.06], pel: [16, -46, 2], sp: [18, -20, -2], hd: [-14, 56, 0], fR: [-0.26, -0.44, -35, 0, 0], fL: [0.24, 0.32, 10, 0, 0], wR: AIM, two: 1, cl: [4, 10], glow: 1.2 } },
    ],
  },
  blastSlide: {
    D: 0.60, fade: 0.04, twoAt: 'rail',
    k: [
      { t: 0, p: { hip: [0, -0.60, -0.06], pel: [-18, -34, 6], sp: [-10, -14, -6], hd: [12, 42, 0], fR: [-0.15, 0.80, -10, -32, 0.04], fL: [0.22, -0.26, 36, 52, 0], wR: { ...AIM, to: [-0.08, -0.50, 0.30], r: 0.70, b: [0.10, 0.02, 1] }, two: 1, glow: 1.8 } },
      { t: 0.04, ease: snap, p: { hip: [0, -0.52, -0.22], pel: [-24, -38, 2], sp: [-20, -18, 2], hd: [18, 46, 0], fR: [-0.15, 0.82, -10, -36, 0.14], fL: [0.22, -0.18, 32, 42, 0.10], wR: { ...AIM, to: [-0.14, -0.36, 0.16], r: 0.64, b: [0.12, 0.48, 0.88] }, two: 1, glow: 3.8 } },
      { t: 0.22, ease: fast, p: { hip: [0, -0.18, -0.10], pel: [-2, -32, 0], sp: [-6, -16, 0], hd: [2, 42, 0], fR: [-0.16, 0.24, -10, 32, 0.28], fL: [0.18, -0.18, 15, 32, 0.36], wR: { ...AIM, to: [-0.10, -0.48, 0.24], r: 0.68, b: [0.10, 0.24, 0.96] }, two: 1, glow: 2.2 } },
      { t: 0.60, ease: overshoot, p: AIRAIM },
    ],
  },
  blastAir: {
    D: 0.55, fade: 0.04, twoAt: 'rail',
    k: [
      { t: 0, p: AIRAIM },
      { t: 0.04, ease: snap, p: { ...AIRAIM, hip: [0, 0.12, -0.14], pel: [-16, -44, -4], sp: [-24, -22, 4], hd: [14, 54, 0], fR: [-0.13, 0.30, -10, 20, 0.32], fL: [0.14, 0.20, 10, 20, 0.48], wR: { ...AIM, to: [-0.14, -0.34, 0.16], r: 0.64, b: [0.12, 0.56, 0.84] }, glow: 3.8 } },
      { t: 0.20, ease: fast, p: { ...AIRAIM, pel: [-4, -42, 0], sp: [-8, -20, 0], wR: { ...AIM, to: [-0.10, -0.48, 0.24], r: 0.68, b: [0.10, 0.24, 0.96] }, glow: 2.2 } },
      { t: 0.55, ease: overshoot, p: AIRAIM },
    ],
  },
  hookFire: {
    D: 0.42, fade: 0.04,
    k: [
      { t: 0, p: CS },
      { t: 0.06, ease: snap, p: HOOKOUT },
      { t: 0.42, ease: sm, p: { ...HOOKOUT, aL: { d: [0.15, 0.12, 1], e: 8 }, glow: 1.5 } },
    ],
  },
  hookReel: {
    D: 0.50, fade: 0.04,
    k: [
      { t: 0, p: HOOKOUT },
      { t: 0.10, ease: snap, p: { ...CS, hip: [-0.03, -0.28, -0.14], pel: [4, -26, -4], sp: [-8, -22, 4], hd: [0, 26, 0], fL: [0.22, 0.30, 15, 0, 0], wR: { to: [-0.15, -0.70, 0.40], r: 0.82, b: [0.05, -0.20, 1], e: [0, 1, 0] }, two: 0, aL: { d: [0.62, -0.30, -0.52], e: 112 }, gL: 1, cl: [4, 16], glow: 2.6 } },
      { t: 0.50, ease: overshoot, p: pz(CS, { hip: [0, -0.26, -0.04], glow: 1.6 }) },
    ],
  },
  air: {
    D: 0.98, fade: 0.05, lag: [0.02, 0.008, 0, -0.012],
    k: [
      { t: 0, p: CS },
      { t: 0.12, ease: coil, p: pz(CS, { hip: [0, -0.42, 0], pel: [28, -10, 0], sp: [26, 2, 0], hd: [-24, 8, 0], cl: [6, 6], glow: 1.6 }) },
      { t: 0.33, ease: fast, p: { hip: [0, 0.34, 0.05], pel: [-12, -6, 0], sp: [-18, 0, 0], hd: [14, 0, 0], fR: [-0.20, 0.22, -16, 48, 0.42], fL: [0.20, -0.20, 16, 42, 0.34], wR: { to: [-0.04, 0.86, -0.06], r: 0.80, b: [0, 0.60, -0.80], e: [0, 0.85, 0.55] }, two: 1, cl: [18, 18], glow: 2.4 } },
      { t: 0.50, ease: sm, arc: [0, 0.35, 0.35], p: { hip: [0, 0.22, 0.20], pel: [24, 0, 0], sp: [32, 0, 0], hd: [-24, 0, 0], fR: [-0.20, -0.26, -15, 42, 0.38], fL: [0.20, 0.20, 15, 32, 0.42], wR: { to: [0.02, 0.82, 0.46], r: 0.82, b: [0, 0.94, 0.35], e: [0, 0.3, -1] }, two: 1, cl: [14, 14], glow: 3.0 } },
      { t: 0.60, ease: snap, arc: [0, 0.1, 0.5], p: { hip: [0, -0.58, 0.34], pel: [40, 0, 0], sp: [48, 0, 0], hd: [-36, 0, 0], fR: [-0.24, -0.48, -20, 50, 0.02], fL: [0.24, 0.54, 10, 0, 0], wR: { to: [0.04, -0.52, 0.92], r: 0.84, b: [0, -0.82, 0.56], e: [0, -0.5, -0.85] }, two: 1, glow: 4.0 } },
      { t: 0.98, ease: overshoot, p: { hip: [0, -0.48, 0.28], pel: [30, 0, 0], sp: [34, 0, 0], hd: [-26, 0, 0], fR: [-0.24, -0.46, -20, 40, 0.02], fL: [0.24, 0.50, 10, 0, 0], wR: { to: [0.04, -0.54, 0.88], r: 0.82, b: [0, -0.76, 0.64], e: [0, -0.6, -0.8] }, two: 1, glow: 1.4 } },
    ],
  },
  breach: {
    D: 1.1, fade: 0.04, twoAt: 'rail',
    k: [
      { t: 0, p: pz(CS, { two: 0.35 }) },
      { t: 0.14, ease: coil, p: { hip: [-0.03, -0.48, -0.14], pel: [22, -52, -4], sp: [18, -28, 4], hd: [-16, 60, 0], fR: [-0.28, -0.52, -35, 0, 0], fL: [0.26, 0.36, 10, 0, 0], wR: { ...AIM, to: [-0.14, -0.34, 0.14], r: 0.64, b: [0.12, 0.48, 0.86] }, two: 1, cl: [10, 18], glow: 4.2 } },
      { t: 0.16, p: { hip: [-0.03, -0.50, -0.15], pel: [22, -53, -4], sp: [19, -29, 4], hd: [-16, 60, 0], fR: [-0.28, -0.52, -35, 0, 0], fL: [0.26, 0.36, 10, 0, 0], wR: { ...AIM, to: [-0.14, -0.34, 0.14], r: 0.64, b: [0.12, 0.48, 0.86] }, two: 1, cl: [10, 18], glow: 4.6 } },
      { t: 0.195, ease: snap, p: { hip: [0.02, -0.58, 0.22], pel: [36, -38, 3], sp: [40, -14, -3], hd: [-32, 48, 0], fR: [-0.28, -0.62, -35, 32, 0], fL: [0.26, 0.58, 10, 0, 0], wR: { ...AIM, to: [-0.04, -0.52, 0.44], r: 0.74, b: [0.10, -0.16, 1] }, two: 1, glow: 4.8 } },
      { t: 0.31, ease: through, p: { hip: [0, -0.42, -0.12], pel: [16, -46, 0], sp: [8, -20, 0], hd: [-8, 56, 0], fR: [-0.28, -0.60, -35, 0, 0], fL: [0.26, 0.50, 10, 0, 0], wR: { ...AIM, to: [-0.12, -0.44, 0.20], r: 0.68, b: [0.12, 0.38, 0.92] }, two: 1, glow: 3.0 } },
      { t: 1.1, ease: overshoot, p: pz(CS, { two: 0.35 }) },
    ],
  },
  brace: { D: 1.3, loop: true, twoAt: 'rail', f: BRACE },
};
CLYDE.parryHeavy = CLYDE.parry;
CLYDE.meteor = { D: 0.45, fade: 0.04, k: [{ t: 0, p: CLYDE.air.k[2].p }, { t: 0.45, ease: sm, p: CLYDE.air.k[3].p }] };
CLYDE.meteorLand = {
  D: 0.90, fade: 0.025,
  k: [
    { t: 0, p: { ...CLYDE.air.k[4].p, hip: [0, -0.52, 0.30] } },
    { t: 0.055, ease: snap, p: { ...CLYDE.air.k[4].p, hip: [0, -0.62, 0.36], pel: [44, 0, 0], sp: [52, 0, 0], glow: 4.2 } },
    { t: 0.34, ease: sm, p: CLYDE.air.k[5].p },
    { t: 0.90, ease: overshoot, p: CS },
  ],
};
VEE.parryHeavy = VEE.parry;

// ── Shared locomotion, dashes, slides, air, landings, guards, deflects, stagger, knockdown ──
function shared(S, W) {
  const st = (o) => pz(S, o), back = S.fL[1] < S.fR[1] ? 'fL' : 'fR', front = back === 'fL' ? 'fR' : 'fL', B = S[back], F = S[front];
  const mv = (f, dz) => [f[0], f[1] + dz, f[2], 0, 0];
  const dash = (lat, fwd) => {
    const lean = fwd * 28 - (fwd < 0 ? 6 : 0), side = -lat * 24;
    const push = [S.fR[0] - lat * 0.34, -fwd * 0.64 + (fwd ? 0 : -0.05), S.fR[2], 32, 0.04];
    const lead = [S.fL[0] + lat * 0.40, fwd * 0.44 + (fwd < 0 ? 0.1 : 0), S.fL[2], 0, 0.11];
    const trail = { ...W.run, to: [W.run.to[0] - lat * 0.30, W.run.to[1], W.run.to[2] - fwd * 0.22] };
    return {
      D: 0.40, fade: 0.04, rootMotion: true, v: 7.5,
      k: [
        { t: 0, p: st({ glow: 1.2 }) },
        { t: 0.065, ease: snap, p: { hip: [lat * 0.15, -0.34, fwd * 0.16], pel: [lean * 0.8 + 8, S.pel[1] * 0.4 + lat * 14, -lat * 10], sp: [lean + 8, S.sp[1] * 0.4, side], hd: [-lean * 0.72, -lat * 12, 0], fR: push, fL: lead, wR: trail, two: 0, aL: { d: [0.5 + lat * 0.4, -0.2, -fwd * 0.6], e: 28 }, cl: [8, 8], glow: 2.3 } },
        { t: 0.22, ease: through, p: { hip: [lat * 0.10, -0.22, fwd * 0.08], pel: [lean * 0.5 + 8, S.pel[1] * 0.6, -lat * 5], sp: [lean * 0.6 + 10, S.sp[1] * 0.6, side * 0.5], hd: [-lean * 0.4, 0, 0], fR: [S.fR[0] - lat * 0.18, S.fR[1] - fwd * 0.3, S.fR[2], 10, 0.08], fL: [S.fL[0] + lat * 0.2, S.fL[1] + fwd * 0.2, S.fL[2], 0, 0], wR: trail, two: 0, aL: { d: [0.4, -0.5, 0.2], e: 48 }, glow: 1.5 } },
        { t: 0.40, ease: overshoot, p: st({ two: 1, glow: 1 }) },
      ],
    };
  };
  const rise = (t) => {
    const b = Math.sin((t / 0.8) * 2 * Math.PI);
    return { hip: [0, 0.06, 0], pel: [6 + b * 2, S.pel[1] * 0.5, 0], sp: [2 + b * 2, S.sp[1] * 0.5, 0], hd: [-4, S.hd[1] * 0.5, 0], fR: [-0.13, 0.12, -10, 36, 0.43 + b * 0.025], fL: [0.14, -0.16, 10, 30, 0.27 - b * 0.025], wR: W.air, two: 0, aL: { d: [0.75, 0.12, 0.25], e: 40 + b * 6 }, cl: [10, 12], gL: 0.4, glow: 1.3 };
  };
  const fall = (t) => {
    const b = Math.sin((t / 0.7) * 2 * Math.PI);
    return { hip: [0, 0.02, 0], pel: [12, S.pel[1] * 0.5, 0], sp: [10 + b * 2, S.sp[1] * 0.5, 0], hd: [-10, S.hd[1] * 0.5, 0], fR: [-0.15, 0.20, -10, 26, 0.20 + b * 0.03], fL: [0.16, -0.22, 12, 26, 0.12 - b * 0.03], wR: W.air, two: 0, aL: { d: [0.85, 0.30, 0.10], e: 25 }, cl: [6, 14], gL: 0.2, glow: 1.2 };
  };
  const G = st(W.guard);
  const defl = (o, k) => ({
    D: 0.42, fade: 0.03, lag: [0.010, 0, -0.004, -0.008], twoAt: W.twoAt,
    k: [
      { t: 0, p: G },
      { t: 0.048, ease: snap, p: st({ ...W.guard, ...o, glow: 3.0 }) },
      { t: 0.135, ease: through, p: st({ ...W.guard, ...o, ...k, glow: 2.0 }) },
      { t: 0.42, ease: overshoot, p: G },
    ],
  });
  return {
    // Stride-coupled walk matching unified Phase-0 convention
    walk: {
      D: 0.96, loop: true, rootMotion: true, v: 1.7,
      f: (t) => {
        const ph = (t / 0.96) * 2 * Math.PI, c = Math.cos(ph), s = Math.sin(ph);
        const p = runPose(t, 0.96, { hipY: -0.13, hipZ: 0.015, bob: 0.015, bobPh: 0.5, lean: 10, twist: 8, swing: 0.34, st: 0.58, len: 0.64, lift: 0.12, lat: 0.028, roll: 5 });
        p.pel[1] += S.pel[1] * 0.35; p.sp[1] += S.sp[1] * 0.30; p.hd[1] += S.hd[1] * 0.30;
        p.wR = { ...W.walk, to: [W.walk.to[0] - 0.03 * s, W.walk.to[1] + 0.03 * Math.sin(ph * 2 - 0.4), W.walk.to[2] + 0.08 * c] };
        p.two = 0; p.aL = { d: [0.30, -0.82, 0.15 - 0.22 * c], e: 26 + 10 * Math.max(0, -c) };
        return p;
      },
    },
    dashF: dash(0, 1), dashB: dash(0, -1), dashL: dash(1, 0), dashR: dash(-1, 0),
    slide: {
      D: 0.70, fade: 0.04, twoAt: W.twoAt,
      k: [
        { t: 0, p: st({ two: W.slideTwo ? 0.35 : 0 }) },
        { t: 0.09, ease: snap, p: { hip: [0, -0.58, -0.06], pel: [-16, S.pel[1] * 0.4, 5], sp: [-8, S.sp[1] * 0.4, -6], hd: [10, S.hd[1] * 0.4, 0], fR: [-0.15, 0.74, -10, -30, 0.04], fL: [0.18, -0.20, 30, 48, 0], wR: W.slide, two: W.slideTwo || 0, aL: W.slideTwo ? undefined : { d: [0.65, -0.75, -0.15], e: 8 }, gL: 0.1, cl: [6, 10], glow: 1.9 } },
        { t: 0.70, ease: sm, p: { hip: [0, -0.54, -0.06], pel: [-12, S.pel[1] * 0.4, 4], sp: [-4, S.sp[1] * 0.4, -5], hd: [6, S.hd[1] * 0.4, 0], fR: [-0.15, 0.70, -10, -26, 0.04], fL: [0.18, -0.20, 30, 46, 0], wR: W.slide, two: W.slideTwo || 0, aL: W.slideTwo ? undefined : { d: [0.62, -0.78, -0.20], e: 10 }, gL: 0.1, glow: 1.4 } },
      ],
    },
    jump: {
      D: 0.42, fade: 0.035,
      k: [
        { t: 0, p: st({ hip: [0, -0.35, 0], pel: [25, S.pel[1] * 0.6, 0], sp: [27, S.sp[1] * 0.6, 0], hd: [-18, S.hd[1] * 0.6, 0], fR: [-0.13, 0.12, -10, 0, 0], fL: [0.14, -0.12, 10, 0, 0], wR: W.run, two: 0, aL: { d: [0.4, -0.8, -0.4], e: 30 }, glow: 1.4 }) },
        { t: 0.08, ease: snap, p: { hip: [0, 0.09, 0.02], pel: [-5, S.pel[1] * 0.5, 0], sp: [-7, S.sp[1] * 0.5, 0], hd: [3, S.hd[1] * 0.5, 0], fR: [-0.13, 0.05, -10, 46, 0.14], fL: [0.14, -0.10, 10, 46, 0.20], wR: W.air, two: 0, aL: { d: [0.6, 0.6, 0.4], e: 20 }, cl: [12, 16], glow: 1.9 } },
        { t: 0.42, ease: sm, p: rise(0) },
      ],
    },
    rise: { D: 0.80, loop: true, f: rise },
    fall: { D: 0.70, loop: true, f: fall },
    land: {
      D: 0.45, fade: 0.025,
      k: [
        { t: 0, p: fall(0) },
        { t: 0.05, ease: snap, p: st({ hip: [0, -0.44, 0.03], pel: [28, S.pel[1] * 0.7, 0], sp: [32, S.sp[1] * 0.7, 0], hd: [-24, S.hd[1] * 0.7, 0], cl: [10, 10], glow: 1.9 }) },
        { t: 0.14, ease: fast, p: st({ hip: [0, -0.36, 0.01], pel: [20, S.pel[1] * 0.8, 0], sp: [24, S.sp[1] * 0.8, 0], hd: [-18, S.hd[1] * 0.8, 0], glow: 1.4 }) },
        { t: 0.45, ease: overshoot, p: S },
      ],
    },
    landHeavy: {
      D: 0.80, fade: 0.025,
      k: [
        { t: 0, p: fall(0) },
        { t: 0.055, ease: snap, p: { hip: [0, -0.62, 0.06], pel: [36, S.pel[1] * 0.4, 0], sp: [38, S.sp[1] * 0.3, 0], hd: [-30, 0, 0], fR: [-0.15, 0.36, -10, 0, 0], fL: [0.16, -0.42, 15, 42, 0], wR: W.heavy, two: 0, aL: { d: [0.25, -0.9, 0.45], e: 5 }, gL: 0.1, cl: [12, 6], glow: 3.1 } },
        { t: 0.36, ease: sm, p: { hip: [0, -0.56, 0.05], pel: [30, S.pel[1] * 0.4, 0], sp: [30, S.sp[1] * 0.3, 0], hd: [-22, 0, 0], fR: [-0.15, 0.36, -10, 0, 0], fL: [0.16, -0.42, 15, 40, 0], wR: W.heavy, two: 0, aL: { d: [0.25, -0.9, 0.45], e: 8 }, gL: 0.1, glow: 2.0 } },
        { t: 0.80, ease: overshoot, p: S },
      ],
    },
    guard: {
      D: 1.4, loop: true, twoAt: W.twoAt,
      f: (t) => {
        const b = Math.sin((t / 1.4) * 2 * Math.PI), g = st(W.guard);
        return { ...g, hip: [g.hip[0], g.hip[1] + b * 0.01, g.hip[2]], sp: [g.sp[0] + b * 1.2, g.sp[1], g.sp[2]], glow: 1.7 + 0.18 * b };
      },
    },
    parryL: defl(W.pL, W.kL), parryR: defl(W.pR, W.kR), parryHigh: defl(W.pH, W.kH),
    lunge: {
      D: 0.60, rootMotion: true, v: 5, fade: 0.04,
      k: [
        { t: 0, p: { hip: [0, -0.15, 0], pel: [15, 0, 0], sp: [20, 0, 0], hd: [-15, 0, 0], fR: [-0.14, -0.2, -10, 0, 0], fL: [0.14, 0.15, 10, 0, 0], aR: { d: [-0.4, -0.5, -0.4], e: 70 }, aL: { d: [0.4, -0.5, -0.4], e: 70 }, wR: W.trail, gR: 0.6, gL: 0.6 } },
        { t: 0.20, ease: snap, p: { hip: [0, -0.32, 0.36], pel: [32, 0, 0], sp: [40, 0, 0], hd: [-32, 0, 0], fR: [-0.14, -0.6, -10, 30, 0.05], fL: [0.15, 0.56, 10, 0, 0], aR: { d: [-0.25, 0.1, 1], e: 15 }, aL: { d: [0.25, 0.2, 1], e: 20 }, wR: W.trail, gR: 0.3, gL: 0.3, glow: 2.1 } },
        { t: 0.60, ease: overshoot, p: { hip: [0, -0.22, 0.30], pel: [22, 0, 0], sp: [28, 0, 0], hd: [-20, 0, 0], fR: [-0.14, -0.45, -10, 0, 0], fL: [0.15, 0.50, 10, 0, 0], aR: { d: [-0.3, -0.4, 0.8], e: 40 }, aL: { d: [0.3, -0.3, 0.8], e: 45 }, wR: W.trail, gR: 0.7, gL: 0.7, glow: 1 } },
      ],
    },
    stagger: {
      D: 0.85, fade: 0.025, lag: [0, 0.01, 0.018, 0.025],
      steps: [{ foot: back, t0: 0.08, t1: 0.24, h: 0.10, toe: -15 }, { foot: front, t0: 0.18, t1: 0.32, h: 0.05 }, { foot: back, t0: 0.50, t1: 0.68, h: 0.08 }, { foot: front, t0: 0.56, t1: 0.70, h: 0.05 }],
      k: [
        { t: 0, p: S },
        { t: 0.06, ease: snap, p: st({ hip: [0.03, -0.10, -0.14], pel: [-18, S.pel[1] - 14, 6], sp: [-28, S.sp[1] + 14, 10], hd: [30, S.hd[1] + 12, 10], cl: [14, 8], wR: { ...S.wR, to: [-0.75, -0.25, -0.15], r: 0.9, b: [-0.55, 0.35, -0.75], e: [0, 1, 0] }, two: 0, aL: { d: [0.85, 0.15, -0.3], e: 30 }, gL: 0, glow: 2.5 }) },
        { t: 0.24, ease: fast, p: st({ hip: [0.01, -0.22, -0.30], pel: [2, S.pel[1] - 6, 2], sp: [-6, S.sp[1] + 6, 4], hd: [8, S.hd[1] + 4, 0], [back]: mv(B, -0.36), [front]: mv(F, -0.12), wR: { ...S.wR, to: [-0.55, -0.6, 0.1], r: 0.86 }, two: 0, aL: { d: [0.6, -0.4, 0.2], e: 40 }, glow: 1.5 }) },
        { t: 0.38, ease: sm, p: st({ hip: [0, -0.27, -0.24], pel: [16, S.pel[1], 0], sp: [26, S.sp[1] - 4, 0], hd: [-16, S.hd[1], 0], [back]: mv(B, -0.36), [front]: mv(F, -0.12), two: 0.4, aL: { d: [0.35, -0.55, 0.45], e: 55 }, glow: 1.2 }) },
        { t: 0.56, ease: sm, p: st({ hip: [0, -0.22, -0.20], pel: [12, S.pel[1], 0], sp: [18, S.sp[1], 0], [back]: mv(B, -0.36), [front]: mv(F, -0.12), two: 1, glow: 1 }) },
        { t: 0.85, ease: overshoot, p: S },
      ],
    },
    knockdown: {
      D: 1.6, fade: 0.025,
      k: [
        { t: 0, p: S },
        { t: 0.07, ease: snap, p: st({ hip: [0, -0.16, -0.16], pel: [-24, S.pel[1] * 0.5, 4], sp: [-30, S.sp[1] * 0.5, 8], hd: [30, 0, 6], wR: W.air, two: 0, aL: { d: [0.9, 0.3, -0.1], e: 25 }, cl: [16, 12], glow: 2.6 }) },
        { t: 0.30, ease: slow, p: { hip: [0, -0.58, -0.42], pel: [-54, 0, 0], sp: [-10, 0, 0], hd: [24, 0, 0], fR: [-0.16, 0.36, -15, -14, 0.08], fL: [0.18, 0.20, 15, -14, 0.14], wR: W.air, two: 0, aL: { d: [0.85, -0.2, -0.4], e: 20 }, glow: 1.8 } },
        { t: 0.46, ease: fast, p: { hip: [0, -0.86, -0.52], pel: [-84, 0, 0], sp: [-2, 0, 0], hd: [24, 8, 0], fR: [-0.18, 0.72, -18, -45, 0], fL: [0.22, 0.56, 22, -40, 0], wR: W.down, two: 0, aL: { d: [0.80, -0.18, -0.45], e: 14 }, gL: 0.1, glow: 1.4 } },
        { t: 0.80, ease: sm, p: { hip: [0, -0.85, -0.50], pel: [-82, 0, 0], sp: [-2, 0, 0], hd: [22, 10, 0], fR: [-0.18, 0.70, -18, -42, 0], fL: [0.22, 0.46, 22, -32, 0.02], wR: W.down, two: 0, aL: { d: [0.76, -0.22, -0.40], e: 18 }, gL: 0.1, glow: 1.2 } },
        { t: 1.08, ease: sm, p: { hip: [0, -0.58, 0.02], pel: [32, S.pel[1] * 0.4, 0], sp: [34, S.sp[1] * 0.3, 0], hd: [-24, 0, 0], fR: [-0.15, 0.36, -10, 0, 0], fL: [0.16, -0.42, 15, 40, 0], wR: W.heavy, two: 0, aL: { d: [0.25, -0.9, 0.45], e: 5 }, gL: 0.1, glow: 1.6 } },
        { t: 1.60, ease: overshoot, p: S },
      ],
    },
  };
}

const WV = {
  run: VEE.run.f(0).wR, walk: { to: [-0.35, -0.80, 0.20], r: 0.88, b: [-0.30, -0.22, 0.90], e: [0, -1, 0] },
  air: { to: [-0.65, -0.30, -0.05], r: 0.90, b: [-0.60, -0.05, -0.80], e: [0, -1, 0] },
  slide: { to: [-0.60, -0.50, -0.20], r: 0.90, b: [-0.40, 0.05, -0.90], e: [0, -1, 0] },
  heavy: { to: [-0.75, -0.35, 0.20], r: 0.92, b: [-0.70, -0.05, 0.70], e: [0, -1, 0] },
  down: { to: [-0.88, -0.08, 0.24], r: 0.86, b: [-0.26, 0.04, 0.96], e: [0, 1, 0] },
  trail: { to: [-0.40, -0.80, -0.20], r: 0.90, b: [-0.20, -0.40, -1], e: [0, -1, 0] },
  guard: { hip: [0, -0.26, -0.04], pel: [14, 10, 0], sp: [18, -4, 4], hd: [-12, -2, 0], wR: { to: [0.24, -0.34, 0.68], r: 0.64, b: [-0.80, 0.45, 0.38], e: [0.1, 0.25, 1] }, cl: [8, 8], two: 1 },
  pL: { pel: [14, 16, 0], sp: [18, 4, 0], hd: [-12, -14, 0], wR: { to: [0.16, -0.22, 0.52], r: 0.50, b: [0.10, 0.96, 0.22], e: [1, 0, 0.3] } },
  kL: { hip: [0.04, -0.30, -0.10], sp: [12, 4, -4], wR: { to: [0.18, -0.24, 0.46], r: 0.46, b: [0.16, 0.94, 0.20], e: [1, 0, 0.3] } },
  pR: { pel: [14, -10, 0], sp: [18, -24, 0], hd: [-12, 20, 0], wR: { to: [-0.32, -0.14, 0.72], r: 0.66, b: [-0.20, 0.95, 0.15], e: [-1, 0, 0.3] } },
  kR: { hip: [-0.04, -0.30, -0.10], sp: [12, -30, 6], wR: { to: [-0.36, -0.18, 0.62], r: 0.64, b: [-0.35, 0.90, 0], e: [-1, 0, 0.3] } },
  pH: { hip: [0, -0.30, -0.02], pel: [8, 8, 0], sp: [4, -4, 0], hd: [4, 0, 0], wR: { to: [0.26, 0.44, 0.40], r: 0.56, b: [0.92, 0.22, 0.18], e: [0, 1, 0.1] }, cl: [16, 16] },
  kH: { hip: [0, -0.38, -0.08], sp: [10, -4, 0], wR: { to: [0.28, 0.38, 0.36], r: 0.54, b: [0.94, 0.14, 0.18], e: [0, 1, 0.1] } },
};
const WC = {
  run: CLYDE.run.f(0).wR, walk: { to: [-0.30, -0.85, -0.10], r: 0.90, b: [-0.12, -0.35, -1], e: [0, 1, 0] },
  air: { to: [-0.55, -0.55, -0.10], r: 0.90, b: [-0.40, -0.25, -0.88], e: [0, 1, 0] },
  slide: { to: [-0.16, -0.44, 0.24], r: 0.60, b: [0.34, 0.22, 0.91], e: [0, 1, 0] }, slideTwo: 1, twoAt: 'rail',
  heavy: { to: [-0.75, -0.40, 0.10], r: 0.90, b: [-0.60, -0.12, 0.78], e: [0, 1, 0] },
  down: { to: [-0.88, -0.08, 0.24], r: 0.86, b: [-0.26, 0.04, 0.96], e: [1, 0, 0] },
  trail: { to: [-0.35, -0.85, -0.10], r: 0.88, b: [-0.15, -0.50, -1], e: [0, 1, 0] },
  guard: { hip: [0, -0.34, -0.08], pel: [14, -14, 0], sp: [16, 8, 0], hd: [-12, 8, 0], fR: [-0.25, -0.32, -20, 0, 0], wR: { to: [-0.20, -0.42, 0.40], r: 0.60, b: [0.54, 0.76, 0.26], e: [0.2, -0.2, 0.96] }, cl: [10, 10], two: 1 },
  pL: { pel: [14, 10, 0], sp: [14, 18, 0], wR: { to: [-0.12, -0.36, 0.40], r: 0.58, b: [0.68, 0.66, 0.22], e: [0.25, -0.2, 0.94] } },
  kL: { hip: [0.04, -0.38, -0.10], wR: { to: [-0.10, -0.38, 0.36], r: 0.56, b: [0.72, 0.64, 0.18], e: [0.25, -0.2, 0.94] } },
  pR: { pel: [14, -30, 0], sp: [14, -14, 0], wR: { to: [-0.36, -0.44, 0.46], r: 0.68, b: [0.34, 0.86, 0.28], e: [-0.15, -0.2, 0.96] } },
  kR: { hip: [-0.04, -0.38, -0.10], wR: { to: [-0.34, -0.46, 0.40], r: 0.64, b: [0.38, 0.84, 0.24], e: [-0.15, -0.2, 0.96] } },
  pH: { hip: [0, -0.40, -0.04], pel: [8, -10, 0], sp: [2, 4, 0], hd: [6, 0, 0], wR: { to: [-0.28, 0.42, 0.34], r: 0.68, b: [0.92, 0.16, 0.14], e: [0, 0.2, 0.98] }, cl: [16, 16] },
  kH: { hip: [0, -0.48, -0.10], wR: { to: [-0.28, 0.34, 0.30], r: 0.64, b: [0.92, 0.08, 0.14], e: [0, 0.2, 0.98] } },
};

// ── bake (with exact off-hand grip-reach audit across every 2H frame!) ──
function bake(hero, set) {
  const K = skeleton(hero), bones = K.keyed, bi = bones.map((n) => K.ix[n]), out = { v: 2, hero, fps: FPS, bones, clips: {} };
  const b64 = (A) => Buffer.from(A.buffer, A.byteOffset, A.byteLength).toString('base64'), r2 = (x) => Math.round(x * 100) / 100;
  let twistActive = 0;
  const twistIdx = ['UpperArmTwistR', 'ForeArmTwistR', 'UpperArmTwistL', 'ForeArmTwistL'].map((n) => bones.indexOf(n)).filter((i) => i >= 0);
  const gripWarnings = [];
  const wGrip = K.wSkel?.grip || {};
  const ix = K.ix, H0 = K.H0;
  const palmLenL = ix.Middle1L !== undefined && ix.HandL !== undefined ? H0[ix.Middle1L].distanceTo(H0[ix.HandL]) * 0.55 : 0.04;
  for (const [name, c] of Object.entries(set)) {
    if (!c) continue;
    const n = Math.max(2, Math.round(c.D * FPS) + (c.loop ? 0 : 1)), q = new Int16Array(n * bones.length * 4), hip = new Float32Array(n * 3), root = new Float32Array(n * 3), ch = { gripR: [], gripL: [], two: [], glow: [] };
    let prevQ = null, maxGap = 0, maxGapT = 0;
    for (let f = 0; f < n; f++) {
      const t = Math.min(c.D, f / FPS), p = poseAt(c, t);
      const { E, hip: h } = solve(K, p);
      // Verify off-hand grip reach on every 2H frame (mirrors js/rigwear.js RigWeapon.place + RigWear.reach + clavicle protraction)
      if ((p.two || 0) > 0.7 && ix.Index1R !== undefined && ix.UpperArmL !== undefined) {
        const F = fk(K, E); const off = new V().subVectors(h, H0[ix.Hips]); F.X.forEach((x) => x.add(off));
        const yw = new V().subVectors(F.X[ix.Index1R], F.X[ix.Pinky1R]).normalize();
        const zw = new V().subVectors(F.X[ix.Middle1R], F.X[ix.HandR]); zw.addScaledVector(yw, -zw.dot(yw)).normalize();
        const xw = new V().crossVectors(yw, zw);
        const ow = F.X[ix.HandR].clone().lerp(F.X[ix.Middle1R], 0.55);
        const WM = new M4().makeBasis(xw, yw, zw).setPosition(ow);
        const mode = c.twoAt === 'rail' ? 'rail' : 'two';
        const gp = wGrip[mode] || [0, 0, 0];
        const at = new V(gp[0], gp[1], gp[2]).applyMatrix4(WM);
        if (mode === 'rail' && wGrip.railB) {
          const atB = new V(...wGrip.railB).applyMatrix4(WM);
          if (atB.distanceToSquared(F.X[ix.UpperArmL]) < at.distanceToSquared(F.X[ix.UpperArmL])) at.copy(atB);
        }
        const shL = F.X[ix.UpperArmL];
        // Clavicle protraction adds ~0.075 * k m real reach toward target
        const reachMax = K.arm.L + palmLenL + 0.072 * K.k;
        const gap = Math.max(0, shL.distanceTo(at) - reachMax);
        if (gap > maxGap) { maxGap = gap; maxGapT = t; }
      }
      bi.forEach((b, j) => {
        const e = E[b] || new Q(), o = (f * bones.length + j) * 4;
        let s = 1;
        if (prevQ) { const pq = prevQ[j]; if (pq && pq.x * e.x + pq.y * e.y + pq.z * e.z + pq.w * e.w < 0) s = -1; }
        q[o] = Math.round(e.x * s * 32767); q[o + 1] = Math.round(e.y * s * 32767); q[o + 2] = Math.round(e.z * s * 32767); q[o + 3] = Math.round(e.w * s * 32767);
        if (twistIdx.includes(j) && Math.abs(q[o]) + Math.abs(q[o + 1]) + Math.abs(q[o + 2]) > 80) twistActive++;
      });
      prevQ = bi.map((b, j) => { const o = (f * bones.length + j) * 4; return { x: q[o], y: q[o + 1], z: q[o + 2], w: q[o + 3] }; });
      hip.set([h.x, h.y, h.z], f * 3); root.set([0, (c.travel ? c.travel(t) : (c.v || 0) * t) * K.k, 0], f * 3);
      ch.gripR.push(r2(p.gR == null ? 0.25 : p.gR)); ch.gripL.push(r2(p.gL == null ? 0.25 : p.gL)); ch.two.push(r2(p.two || 0)); ch.glow.push(r2(p.glow == null ? 1 : p.glow));
    }
    if (maxGap > 0.03) gripWarnings.push(`${name}@${maxGapT.toFixed(2)}s:${(maxGap * 100).toFixed(1)}cm`);
    out.clips[name] = { n, loop: !!c.loop, rootMotion: !!c.rootMotion, fade: c.fade, twoAt: c.twoAt, q: b64(q), hip: b64(hip), root: b64(root), ...ch };
  }
  const file = path.join(ROOT, 'models', 'clips', 'club.' + hero + '.json'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
  console.log(`baked ${hero}: ${Object.keys(out.clips).length} clips, ${twistActive} twist frames, floor guard ${K.guarded || 0}, grip gaps >3cm: ${gripWarnings.length ? gripWarnings.join(', ') : 'NONE'} -> ${path.relative(ROOT, file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
}

export { skeleton, solve, poseAt, keys, mix, bake, pz, flat, runPose, stride, sm, fast, snap, slow, coil, whip, through, overshoot, clamp, lerp, WHIP };
if (process.argv[1] && url.pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const heroes = process.argv.slice(2).length ? process.argv.slice(2) : ['vee', 'clyde'];
  for (const h of heroes) bake(h, h === 'vee' ? { ...VEE, ...shared(VS, WV) } : { ...CLYDE, ...shared(CS, WC) });
}
