// Dev-only (2026-11-28, the Club Fight slice): skeletal clips hand-keyed for the rigged heroes and baked for js/rigwear.js's RigClipPlayer.
// No capture: each clip is a function of its time giving a pose in a few plain terms, solved on the hero's own skeleton (its rig.json) and
// written as every bone's turn from its parent, 30 a second. The terms (the root's frame: x the figure's left, y up, z its front; lengths
// in metres for a body whose hips stand 0.95 m, scaled to the hero's own):
//   hip [x, y, z]            the hips moved from where they stand at rest
//   pel [pitch, yaw, roll]   the pelvis turned (degrees: pitch + tips it forward, yaw + turns it to its left, roll + lifts its left)
//   sp  [lean, twist, side]  the spine bent over its four bones (lean + forward, twist + to the left, side + over to the right)
//   hd  [pitch, yaw, roll]   the neck and head together
//   fR, fL [x, z, yaw, pitch, lift]   a foot: its ankle over the ground at x, z, turned yaw (+ out to the left), pitched (+ toes down), lifted;
//                             the leg reaches it with its two bones, the knee toward the foot's front (its toes kept flat when pitched)
//   aR, aL { d: [x,y,z], e } an arm by its upper arm's direction and the elbow's bend (degrees, the forearm toward the front)
//          { to: [x,y,z], r } or its palm reached to a point: a direction from its shoulder, r of the arm's whole reach along it
//   wR { to, r, b: [x,y,z], e: [x,y,z] }  the weapon in the right hand: the palm reached as above, the blade along b, its edge toward e
//   cl [right, left]         the shoulders lifted (degrees)
//   gR, gL  how closed a hand is (0-1); two  the left hand on the weapon's second grip (0-1); glow  the Weight in the seams (1 its rest)
//   node dev/motion/rigclips.mjs [hero ...]   → models/clips/club.<hero>.json (vee, clyde)
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { createRequire } from 'node:module';

const ROOT = process.cwd();
const THREE = await import(url.pathToFileURL(createRequire(path.join(ROOT, 'package.json')).resolve('three')).href);
const { Vector3: V, Quaternion: Q, Matrix4: M4 } = THREE;
const D = Math.PI / 180, FPS = 30, UP = new V(0, 1, 0);
const sm = (u) => u * u * (3 - 2 * u), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const qe = (x, y, z) => new Q().setFromAxisAngle(new V(0, 1, 0), y * D).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), x * D)).multiply(new Q().setFromAxisAngle(new V(0, 0, 1), z * D));
// a frame from a direction (its y) and a hint (its z): as js/rigwear.js rigBasis
const basis = (y, z) => { const a = y.clone().normalize(), b = z.clone().addScaledVector(a, -z.dot(a)); if (b.lengthSq() < 1e-10) b.set(0, 0, 1).addScaledVector(a, -a.z); b.normalize(); const c = new V().crossVectors(a, b); return new M4().makeBasis(c, a, b); };
const turnOf = (d, h, d0, h0) => new Q().setFromRotationMatrix(basis(d, h).multiply(basis(d0, h0).transpose()));

// ── a hero's skeleton ──
function skeleton(hero) {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', hero + '_b.rig.json'), 'utf8')), B = S.bones, ix = Object.fromEntries(B.map((b, i) => [b.name, i]));
  const H0 = B.map((b) => new V(...b.head)), Q0 = B.map((b) => new Q().setFromRotationMatrix(new M4().fromArray(b.rest))), par = B.map((b) => b.parent);
  const order = []; const seen = new Set(); const go = (i) => { if (seen.has(i)) return; if (par[i] >= 0) go(par[i]); seen.add(i); order.push(i); }; B.forEach((_, i) => go(i));
  const keyed = B.map((b) => b.name).filter((n) => !/^(Index|Middle|Ring|Pinky|Thumb|Tail|Skirt)/.test(n));
  const len = (a, b) => H0[ix[a]].distanceTo(H0[ix[b]]);
  const arm = { R: len('UpperArmR', 'ForeArmR') + len('ForeArmR', 'HandR'), L: len('UpperArmL', 'ForeArmL') + len('ForeArmL', 'HandL') };
  return { S, B, ix, H0, Q0, par, order, keyed, k: S.build.hipH / 0.95, ankleH: S.build.ankleH, arm };
}
function fk(K, E) {
  const G = K.B.map(() => new Q()), X = K.B.map(() => new V());
  for (const i of K.order) { const p = K.par[i]; if (p < 0) { G[i].identity(); X[i].copy(K.H0[i]); } else { G[i].copy(G[p]); X[i].subVectors(K.H0[i], K.H0[p]).applyQuaternion(G[p]).add(X[p]); } if (E[i]) G[i].multiply(E[i]); }
  return { G, X };
}
// two bones reaching a point: the joint between toward `pole`; their world turns, by their directions and the hinge (rest hinge n0)
function twoBone(A, B0, C0, T, pole, r1, r2, n0) {
  const la = A.distanceTo(B0), lb = B0.distanceTo(C0), dv = new V().subVectors(T, A), dl = clamp(dv.length(), Math.abs(la - lb) + 1e-4, la + lb - 1e-4); dv.normalize();
  const pp = pole.clone().addScaledVector(dv, -pole.dot(dv)).normalize(), ca = (la * la + dl * dl - lb * lb) / (2 * la * dl), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const Bn = A.clone().addScaledVector(dv, la * ca).addScaledVector(pp, la * sa), Tn = A.clone().addScaledVector(dv, dl), d1 = new V().subVectors(Bn, A).normalize(), d2 = new V().subVectors(Tn, Bn).normalize();
  let n = new V().crossVectors(d1, d2); if (n.lengthSq() < 1e-6) n = new V().crossVectors(d1, pp).negate(); n.normalize();
  return { g1: turnOf(d1, n, r1, n0), g2: turnOf(d2, n, r2, n0), elbow: Bn };
}

// ── a pose (the terms above) solved into every keyed bone's turn from its parent ──
function solve(K, p) {
  const ix = K.ix, H0 = K.H0, k = K.k, E = K.B.map(() => null), set = (n, q) => { if (ix[n] !== undefined) E[ix[n]] = q; };
  const hip = p.hip || [0, 0, 0], hipPos = H0[ix.Hips].clone().add(new V(hip[0] * k, hip[1] * k, hip[2] * k));
  const pel = p.pel || [0, 0, 0]; set('Hips', qe(pel[0], pel[1], pel[2]));
  const sp = p.sp || [0, 0, 0], share = [0.18, 0.24, 0.28, 0.3];['Spine', 'Spine1', 'Spine2', 'Chest'].forEach((n, i) => set(n, qe(sp[0] * share[i], sp[1] * share[i], sp[2] * share[i])));
  const hd = p.hd || [0, 0, 0]; set('Neck', qe(hd[0] * 0.4, hd[1] * 0.4, hd[2] * 0.4)); set('Head', qe(hd[0] * 0.6, hd[1] * 0.6, hd[2] * 0.6));
  const cl = p.cl || [0, 0]; set('ClavicleR', qe(0, 0, -cl[0])); set('ClavicleL', qe(0, 0, cl[1]));
  let F = fk(K, E); const off = new V().subVectors(hipPos, H0[ix.Hips]); F.X.forEach((x) => x.add(off)); // (the hips moved: everything with them)
  const rest = (a, b) => new V().subVectors(H0[ix[b]], H0[ix[a]]).normalize();
  // the legs: each ankle to its foot's place, the knee toward the foot's front and a little out
  for (const sd of ['R', 'L']) { const f = p['f' + sd] || [sd === 'R' ? -0.12 : 0.12, 0, 0, 0, 0], s = sd === 'R' ? -1 : 1;
    const yaw = f[2] * D, ff = new V(Math.sin(yaw), 0, Math.cos(yaw)), T = new V(f[0] * k, K.ankleH + (f[4] || 0) * k, f[1] * k), pole = ff.clone().addScaledVector(new V(1, 0, 0), 0.2 * s);
    const r = twoBone(F.X[ix['UpLeg' + sd]], F.X[ix['Leg' + sd]], F.X[ix['Foot' + sd]], T, pole, rest('UpLeg' + sd, 'Leg' + sd), rest('Leg' + sd, 'Foot' + sd), new V(1, 0, 0));
    const gH = F.G[ix.Hips]; set('UpLeg' + sd, gH.clone().invert().multiply(r.g1)); set('Leg' + sd, r.g1.clone().invert().multiply(r.g2));
    const gF = qe(f[3] || 0, f[2] || 0, 0); set('Foot' + sd, r.g2.clone().invert().multiply(gF)); set('Toe' + sd, qe(-Math.max(0, f[3] || 0), 0, 0)); }
  // the arms: by direction and bend, or reached to a point (the weapon's hand: its blade and edge first, the wrist back from the grip)
  F = fk(K, E); F.X.forEach((x) => x.add(off));
  for (const sd of ['R', 'L']) { const a = sd === 'R' && p.wR ? p.wR : p['a' + sd], s = sd === 'R' ? -1 : 1; if (!a) continue;
    const U = ix['UpperArm' + sd], Fo = ix['ForeArm' + sd], Ha = ix['Hand' + sd], n0 = new V(0, -s, 0), r1 = rest('UpperArm' + sd, 'ForeArm' + sd), r2 = rest('ForeArm' + sd, 'Hand' + sd);
    let g1, g2, gHand = null;
    if (a.to) { const sh = F.X[U], palm0 = new V().subVectors(H0[ix['Middle1' + sd]], H0[Ha]).multiplyScalar(0.55);
      if (a.b) { // (the weapon held: the knuckles' line along the blade, the fingers toward its edge, as js/rigwear.js RigWeapon.place takes it)
        const y0 = new V().subVectors(H0[ix['Index1' + sd]], H0[ix['Pinky1' + sd]]).normalize(), z0 = new V().subVectors(H0[ix['Middle1' + sd]], H0[Ha]); z0.addScaledVector(y0, -z0.dot(y0)).normalize();
        const b = new V(...a.b).normalize(), e = new V(...a.e); gHand = turnOf(b, e, y0, z0); }
      const reach = (a.r == null ? 0.85 : a.r) * (K.arm[sd] + palm0.length()), T = sh.clone().addScaledVector(new V(...a.to).normalize(), reach);
      if (gHand) T.sub(palm0.clone().applyQuaternion(gHand)); else T.addScaledVector(new V(...a.to).normalize(), -palm0.length());
      const pole = new V(...(a.pole || [0.5 * s, -1, -0.5])).normalize();
      ({ g1, g2 } = twoBone(sh, F.X[Fo], F.X[Ha], T, pole, r1, r2, n0)); }
    else { const d1 = new V(...a.d).normalize(), bh = new V(...(a.bh || [0, 0.3, 1])); bh.addScaledVector(d1, -bh.dot(d1)); if (bh.lengthSq() < 1e-6) bh.set(0, 1, 0); bh.normalize();
      const e = (a.e || 0) * D, d2 = d1.clone().multiplyScalar(Math.cos(e)).addScaledVector(bh, Math.sin(e)).normalize(); let n = new V().crossVectors(d1, d2); if (n.lengthSq() < 1e-6) n = new V().crossVectors(d1, bh).negate(); n.normalize();
      g1 = turnOf(d1, n, r1, n0); g2 = turnOf(d2, n, r2, n0); }
    set('UpperArm' + sd, F.G[ix['Clavicle' + sd]].clone().invert().multiply(g1)); set('ForeArm' + sd, g1.clone().invert().multiply(g2));
    set('Hand' + sd, gHand ? g2.clone().invert().multiply(gHand) : qe(...(a.h || [0, 0, 0]))); }
  return { E, hip: hipPos };
}

// ── keys: a pose at each time, eased between (the terms are numbers: each eased from one key to the next; a key's `ease` its way in) ──
function keys(K_, t, loop, D_) {
  let i = 0; while (i < K_.length - 1 && K_[i + 1].t <= t) i++;
  const a = K_[i], b = K_[i + 1] || (loop ? { ...K_[0], t: D_ } : a); if (a === b) return a.p;
  const u0 = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1), u = (b.ease || sm)(u0);
  return mix(a.p, b.p, u);
}
function mix(a, b, u) { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k];
  if (x === undefined) o[k] = y; else if (y === undefined) o[k] = x; else if (typeof x === 'number') o[k] = lerp(x, y, u); else if (Array.isArray(x)) o[k] = x.map((v, j) => lerp(v, y[j], u)); else if (typeof x === 'object') o[k] = mix(x, y, u); else o[k] = u < 0.5 ? x : y; }
  return o; }
const fast = (u) => 1 - Math.pow(1 - u, 3), snap = (u) => 1 - Math.pow(1 - u, 5), slow = (u) => u * u * u;

// ── the clips ──
// A run's feet over a cycle: on the ground from its front to its back as the body passes (`st` of the cycle), then lifted and carried forward
function stride(ph, st, len, lift, x, yawOut) {
  ph = ((ph % 1) + 1) % 1; if (ph < st) { const u = ph / st; return [x, len / 2 - u * len, yawOut, u > 0.7 ? (u - 0.7) / 0.3 * 25 : 0, 0]; }
  const u = (ph - st) / (1 - st), z = -len / 2 + sm(u) * len, l = Math.sin(Math.PI * Math.min(1, u * 1.15)) * lift;
  return [x, z, yawOut, u < 0.3 ? 25 * (1 - u / 0.3) : -12 * Math.sin(Math.PI * (u - 0.3) / 0.7), l]; }
function runPose(t, D_, o) {
  const ph = t / D_, c = Math.cos(2 * Math.PI * ph), s2 = Math.sin(4 * Math.PI * ph + o.bobPh);
  const p = { hip: [0, o.hipY + s2 * o.bob, o.hipZ], pel: [o.lean * 0.35, -c * o.twist, 0], sp: [o.lean, c * o.twist * 1.4, 0], hd: [-o.lean * 0.7, -c * o.twist * 0.4, 0],
    fR: stride(ph, o.st, o.len, o.lift, -0.11, -6), fL: stride(ph + 0.5, o.st, o.len, o.lift, 0.11, 6), gL: 0.7, gR: 0.8, cl: [3 + 4 * c, 3 - 4 * c] };
  // the arms: against the legs (the left forward when the right leg is), bent at the elbow, driven from the shoulder
  p.aL = { d: [0.25, -0.75, -c * o.swing], e: 70 + 25 * c }; return p; }

const VEE = { // the Long Cutter: 3 m, two-handed in a guard, one-handed trailing behind in a run
  idle: { D: 2.0, loop: true, f: (t) => { const b = Math.sin(t / 2 * 2 * Math.PI);
    return { hip: [0.02, -0.08 + b * 0.008, 0], pel: [8, 28, 0], sp: [10 + b * 1.5, -22, 0], hd: [-12, -8, 0], fR: [-0.17, -0.16, -28, 0, 0], fL: [0.13, 0.18, 12, 0, 0], cl: [4, 2],
      wR: { to: [-0.3, -0.75, 0.6], r: 0.85, b: [0.25, -0.3, -1], e: [0, -1, -0.2] }, aL: { d: [0.3, -0.6, 0.75], e: 55 }, gL: 0.4, glow: 1 + 0.08 * b }; } },
  run: { D: 0.68, loop: true, rootMotion: true, v: 3.6, f: (t) => { const p = runPose(t, 0.68, { hipY: -0.04, hipZ: 0.04, bob: 0.025, bobPh: 0.6, lean: 20, twist: 11, swing: 0.7, st: 0.36, len: 0.92, lift: 0.26 });
    p.wR = { to: [-0.35, -0.85, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }; return p; } },
  sprint: { D: 0.58, loop: true, rootMotion: true, v: 6.5, f: (t) => { const p = runPose(t, 0.58, { hipY: -0.06, hipZ: 0.08, bob: 0.03, bobPh: 0.6, lean: 30, twist: 14, swing: 0.95, st: 0.32, len: 1.25, lift: 0.34 });
    p.wR = { to: [-0.3, -0.6, -0.7], r: 0.9, b: [-0.1, 0.05, -1], e: [0, -1, 0] }; return p; } },
  dash: { D: 0.42, rootMotion: true, v: 7.5, fade: 0.05, k: [
    { t: 0, p: { hip: [0, -0.1, 0], pel: [10, 20, 0], sp: [15, -10, 0], fR: [-0.15, -0.1, -20, 0, 0], fL: [0.13, 0.15, 10, 0, 0], wR: { to: [-0.35, -0.8, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }, aL: { d: [0.3, -0.6, 0.6], e: 60 } } },
    { t: 0.1, ease: snap, p: { hip: [0, -0.32, 0.1], pel: [25, 10, 0], sp: [32, -6, 0], hd: [-25, 0, 0], fR: [-0.14, -0.75, -10, 30, 0.05], fL: [0.15, 0.5, 15, 0, 0], wR: { to: [-0.3, -0.5, -0.8], r: 0.95, b: [-0.1, 0.1, -1], e: [0, -1, 0] }, aL: { d: [0.4, -0.3, 0.8], e: 20 }, glow: 1.6 } },
    { t: 0.42, p: { hip: [0, -0.16, 0.03], pel: [12, 18, 0], sp: [18, -10, 0], hd: [-12, 0, 0], fR: [-0.16, -0.25, -20, 0, 0], fL: [0.13, 0.2, 10, 0, 0], wR: { to: [-0.35, -0.8, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }, aL: { d: [0.3, -0.6, 0.6], e: 60 }, glow: 1 } }] },
  parry: { D: 0.5, fade: 0.05, k: [
    { t: 0, p: { hip: [0, -0.1, 0], pel: [8, 25, 0], sp: [10, -18, 0], fR: [-0.17, -0.16, -28, 0, 0], fL: [0.13, 0.18, 12, 0, 0], wR: { to: [-0.3, -0.75, 0.6], r: 0.85, b: [0.25, -0.3, -1], e: [0, -1, -0.2] }, two: 0, aL: { d: [0.3, -0.6, 0.75], e: 55 } } },
    { t: 0.08, ease: snap, p: { hip: [0, -0.12, 0.04], pel: [4, 8, 0], sp: [6, -4, 0], hd: [-6, 0, 0], fR: [-0.17, -0.2, -25, 0, 0], fL: [0.13, 0.22, 10, 0, 0], wR: { to: [0.05, 0.1, 1], r: 0.78, b: [0.45, 1, 0.12], e: [0, 0, 1] }, two: 1, glow: 2.6 } },
    { t: 0.16, ease: fast, p: { hip: [0, -0.15, -0.08], pel: [-2, 6, 0], sp: [-4, -2, 0], hd: [6, 0, 0], fR: [-0.17, -0.2, -25, 0, 0], fL: [0.13, 0.22, 10, 0, 0], wR: { to: [0.1, 0.2, 1], r: 0.7, b: [0.6, 1, 0.05], e: [0, 0, 1] }, two: 1, glow: 1.8 } },
    { t: 0.5, p: { hip: [0, -0.1, 0], pel: [6, 20, 0], sp: [8, -14, 0], fR: [-0.17, -0.16, -28, 0, 0], fL: [0.13, 0.18, 12, 0, 0], wR: { to: [-0.2, -0.5, 0.8], r: 0.8, b: [0.25, 0.2, 1], e: [0, -1, 0.2] }, two: 0.6, glow: 1 } }] },
  // three slashes: across from the right, rising from low left, then over the top
  attack1: { D: 0.55, fade: 0.06, k: [
    { t: 0, p: { hip: [0, -0.1, 0], pel: [8, -30, 0], sp: [12, -25, 0], hd: [-8, 25, 0], fR: [-0.17, -0.18, -30, 0, 0], fL: [0.12, 0.16, 10, 0, 0], wR: { to: [-1, 0.15, -0.35], r: 0.85, b: [-0.7, 0.35, -0.6], e: [-0.2, 0.2, 1] }, two: 0.8 } },
    { t: 0.1, ease: slow, p: { hip: [0.02, -0.12, 0.05], pel: [10, -40, 0], sp: [14, -30, 0], hd: [-8, 35, 0], fR: [-0.17, -0.2, -30, 0, 0], fL: [0.14, 0.3, 10, 0, 0.06], wR: { to: [-1, 0.3, -0.5], r: 0.8, b: [-0.9, 0.4, -0.5], e: [0, 0.1, 1] }, two: 1, glow: 1.3 } },
    { t: 0.2, ease: snap, p: { hip: [0.02, -0.2, 0.18], pel: [14, 35, 0], sp: [20, 30, 0], hd: [-12, -30, 0], fR: [-0.15, -0.35, -25, 15, 0], fL: [0.15, 0.42, 20, 0, 0], wR: { to: [0.7, 0.05, 0.8], r: 0.85, b: [1, 0.05, 0.25], e: [0.2, 0, -1] }, two: 1, glow: 2.4 } },
    { t: 0.55, ease: sm, p: { hip: [0.02, -0.14, 0.12], pel: [10, 30, 0], sp: [14, 18, 0], hd: [-10, -20, 0], fR: [-0.15, -0.3, -25, 0, 0], fL: [0.15, 0.4, 20, 0, 0], wR: { to: [0.4, -0.5, 0.8], r: 0.85, b: [0.8, -0.3, 0.6], e: [0, -1, 0] }, two: 0.7, glow: 1.1 } }] },
  attack2: { D: 0.55, fade: 0.05, k: [
    { t: 0, p: { hip: [0.02, -0.14, 0.12], pel: [10, 30, 0], sp: [14, 18, 0], hd: [-10, -20, 0], fR: [-0.15, -0.3, -25, 0, 0], fL: [0.15, 0.4, 20, 0, 0], wR: { to: [0.4, -0.5, 0.8], r: 0.85, b: [0.8, -0.3, 0.6], e: [0, -1, 0] }, two: 0.7 } },
    { t: 0.12, ease: slow, p: { hip: [0.02, -0.22, 0.1], pel: [16, 40, 0], sp: [24, 30, 0], hd: [-15, -25, 0], fR: [-0.15, -0.3, -25, 0, 0], fL: [0.17, 0.42, 25, 0, 0], wR: { to: [0.5, -0.9, 0.4], r: 0.85, b: [0.7, -0.6, 0.3], e: [-0.3, 0.2, 1] }, two: 1, glow: 1.4 } },
    { t: 0.24, ease: snap, p: { hip: [-0.02, -0.04, 0.2], pel: [0, -38, 0], sp: [2, -32, 0], hd: [-4, 30, 0], fR: [-0.22, 0.05, -15, 0, 0], fL: [0.12, 0.25, 10, 20, 0], wR: { to: [-0.8, 0.9, 0.5], r: 0.85, b: [-0.6, 1, -0.1], e: [-0.4, 0.4, -1] }, two: 1, glow: 2.4 } },
    { t: 0.55, p: { hip: [0, -0.1, 0.12], pel: [6, -25, 0], sp: [8, -22, 0], hd: [-6, 20, 0], fR: [-0.2, 0, -20, 0, 0], fL: [0.12, 0.25, 10, 0, 0], wR: { to: [-0.6, 0.5, 0.6], r: 0.85, b: [-0.5, 1, -0.3], e: [0, 0, -1] }, two: 0.8, glow: 1.1 } }] },
  attack3: { D: 0.7, fade: 0.05, k: [
    { t: 0, p: { hip: [0, -0.1, 0.12], pel: [6, -25, 0], sp: [8, -22, 0], hd: [-6, 20, 0], fR: [-0.2, 0, -20, 0, 0], fL: [0.12, 0.25, 10, 0, 0], wR: { to: [-0.6, 0.5, 0.6], r: 0.85, b: [-0.5, 1, -0.3], e: [0, 0, -1] }, two: 0.8 } },
    { t: 0.18, ease: slow, p: { hip: [0, 0.02, 0.05], pel: [-12, 5, 0], sp: [-18, 0, 0], hd: [10, 0, 0], fR: [-0.15, -0.15, -15, 0, 0], fL: [0.13, 0.2, 10, 25, 0.04], wR: { to: [-0.1, 1, 0.1], r: 0.9, b: [0.05, 0.6, -1], e: [0, 1, 0] }, two: 1, cl: [10, 10], glow: 1.8 } },
    { t: 0.3, ease: snap, p: { hip: [0, -0.34, 0.25], pel: [30, 0, 0], sp: [40, 0, 0], hd: [-30, 0, 0], fR: [-0.14, -0.4, -12, 30, 0], fL: [0.15, 0.55, 8, 0, 0], wR: { to: [0, -0.35, 1], r: 0.9, b: [0, -0.55, 1], e: [0, -1, -0.5] }, two: 1, glow: 3.0 } },
    { t: 0.7, p: { hip: [0, -0.26, 0.22], pel: [22, 5, 0], sp: [28, -4, 0], hd: [-20, 0, 0], fR: [-0.14, -0.38, -12, 0, 0], fL: [0.15, 0.52, 8, 0, 0], wR: { to: [0, -0.5, 1], r: 0.88, b: [0.05, -0.6, 1], e: [0, -1, -0.4] }, two: 1, glow: 1.4 } }] },
  // the aerial dive: up, the blade turned point-down, driven into the floor in front
  air: { D: 0.8, fade: 0.06, k: [
    { t: 0, p: { hip: [0, -0.2, 0], pel: [18, 0, 0], sp: [22, 0, 0], fR: [-0.14, -0.15, -10, 0, 0], fL: [0.14, 0.12, 10, 0, 0], wR: { to: [-0.3, -0.75, 0.3], r: 0.85, b: [0, -0.2, -1], e: [0, -1, 0] } } },
    { t: 0.22, ease: fast, p: { hip: [0, 0.75, 0.1], pel: [-10, 0, 0], sp: [-15, 0, 0], hd: [10, 0, 0], fR: [-0.12, -0.25, -10, 20, 0.6], fL: [0.12, 0.2, 10, 20, 0.75], wR: { to: [-0.1, 1, 0.2], r: 0.95, b: [0, 1, 0.15], e: [0, 0, 1] }, two: 1, glow: 1.8 } },
    { t: 0.4, ease: sm, p: { hip: [0, 0.6, 0.25], pel: [25, 0, 0], sp: [35, 0, 0], hd: [-25, 0, 0], fR: [-0.12, -0.35, -10, 35, 0.55], fL: [0.12, 0.05, 10, 35, 0.65], wR: { to: [0, 0.1, 1], r: 0.9, b: [0, -1, 0.2], e: [0, 0, 1] }, two: 1, glow: 2.2 } },
    { t: 0.52, ease: slow, p: { hip: [0, -0.4, 0.3], pel: [35, 0, 0], sp: [42, 0, 0], hd: [-30, 0, 0], fR: [-0.14, -0.45, -10, 30, 0], fL: [0.15, 0.5, 10, 0, 0], wR: { to: [0, -0.5, 1], r: 0.9, b: [0, -1, 0.15], e: [0, 0, 1] }, two: 1, glow: 3.2 } },
    { t: 0.8, p: { hip: [0, -0.32, 0.25], pel: [28, 0, 0], sp: [34, 0, 0], hd: [-20, 0, 0], fR: [-0.14, -0.42, -10, 0, 0], fL: [0.15, 0.48, 10, 0, 0], wR: { to: [0, -0.6, 1], r: 0.9, b: [0, -1, 0.2], e: [0, 0, 1] }, two: 1, glow: 1.4 } }] },
};

const CLYDE = { // the Bulkhead: a slab of a sword with three bores in its face, the off hand on its hilt or on its side rail
  idle: { D: 2.4, loop: true, f: (t) => { const b = Math.sin(t / 2.4 * 2 * Math.PI);
    return { hip: [0, -0.07 + b * 0.007, 0], pel: [6, 22, 0], sp: [12 + b * 1.2, -15, 0], hd: [-10, -6, 0], fR: [-0.2, -0.18, -25, 0, 0], fL: [0.16, 0.2, 12, 0, 0], cl: [6, 4],
      wR: { to: [-0.35, -0.8, 0.45], r: 0.85, b: [-0.15, -0.38, 1], e: [0, 1, 0.3] }, two: 0.9, gL: 0.5, aL: { d: [0.2, -0.7, 0.5], e: 60 }, glow: 1 + 0.06 * b }; } },
  run: { D: 0.74, loop: true, rootMotion: true, v: 3.6, f: (t) => { const p = runPose(t, 0.74, { hipY: -0.05, hipZ: 0.04, bob: 0.03, bobPh: 0.6, lean: 18, twist: 9, swing: 0.6, st: 0.38, len: 0.9, lift: 0.24 });
    p.wR = { to: [-0.3, -0.85, -0.35], r: 0.9, b: [-0.15, -0.4, -1], e: [0, 1, 0] }; return p; } },
  sprint: { D: 0.62, loop: true, rootMotion: true, v: 6.2, f: (t) => { const p = runPose(t, 0.62, { hipY: -0.07, hipZ: 0.08, bob: 0.035, bobPh: 0.6, lean: 26, twist: 12, swing: 0.85, st: 0.34, len: 1.2, lift: 0.3 });
    p.wR = { to: [-0.3, -0.7, -0.6], r: 0.9, b: [-0.12, -0.2, -1], e: [0, 1, 0] }; return p; } },
  dash: { ...VEE.dash },
  // the slab up as a wall, the off hand on its side rail
  parry: { D: 0.5, fade: 0.05, twoAt: 'rail', k: [
    { t: 0, p: { hip: [0, -0.08, 0], pel: [6, 20, 0], sp: [12, -14, 0], fR: [-0.2, -0.18, -25, 0, 0], fL: [0.16, 0.2, 12, 0, 0], wR: { to: [-0.35, -0.8, 0.45], r: 0.85, b: [-0.15, -0.38, 1], e: [0, 1, 0.3] }, two: 0, aL: { d: [0.2, -0.7, 0.5], e: 60 } } },
    { t: 0.08, ease: snap, p: { hip: [0, -0.16, 0.02], pel: [6, 0, 0], sp: [10, 0, 0], hd: [-8, 0, 0], fR: [-0.2, -0.3, -20, 0, 0], fL: [0.16, 0.25, 10, 0, 0], wR: { to: [-0.25, -0.35, 1], r: 0.75, b: [-0.05, 1, 0.1], e: [0, 0, 1] }, two: 1, glow: 2.6 } },
    { t: 0.18, ease: fast, p: { hip: [0, -0.2, -0.1], pel: [0, 0, 0], sp: [2, 0, 0], hd: [0, 0, 0], fR: [-0.2, -0.32, -20, 0, 0], fL: [0.16, 0.2, 10, 0, 0], wR: { to: [-0.25, -0.3, 1], r: 0.7, b: [-0.05, 1, 0.2], e: [0, 0, 1] }, two: 1, glow: 1.8 } },
    { t: 0.5, p: { hip: [0, -0.1, 0], pel: [6, 15, 0], sp: [12, -10, 0], fR: [-0.2, -0.2, -25, 0, 0], fL: [0.16, 0.2, 12, 0, 0], wR: { to: [-0.35, -0.8, 0.45], r: 0.85, b: [-0.15, -0.38, 1], e: [0, 1, 0.3] }, two: 0.4, aL: { d: [0.2, -0.7, 0.5], e: 60 }, glow: 1 } }] },
  // the greatsword cleave: over the right shoulder, down through the front
  attack1: { D: 0.75, fade: 0.06, k: [
    { t: 0, p: { hip: [0, -0.08, 0], pel: [6, 22, 0], sp: [12, -15, 0], fR: [-0.2, -0.18, -25, 0, 0], fL: [0.16, 0.2, 12, 0, 0], wR: { to: [-0.35, -0.8, 0.45], r: 0.85, b: [-0.15, -0.38, 1], e: [0, 1, 0.3] }, two: 0.9 } },
    { t: 0.25, ease: slow, p: { hip: [0, 0, -0.05], pel: [-10, -30, 0], sp: [-15, -30, 0], hd: [5, 25, 0], fR: [-0.2, -0.25, -30, 0, 0], fL: [0.16, 0.3, 10, 20, 0.04], wR: { to: [-0.45, 1, -0.15], r: 0.85, b: [-0.25, 0.55, -1], e: [0, 1, 0.2] }, two: 1, cl: [12, 8], glow: 1.8 } },
    { t: 0.38, ease: snap, p: { hip: [0, -0.38, 0.28], pel: [30, 15, 0], sp: [40, 10, 0], hd: [-30, -8, 0], fR: [-0.18, -0.5, -20, 30, 0], fL: [0.18, 0.6, 10, 0, 0], wR: { to: [-0.1, -0.45, 1], r: 0.9, b: [0.05, -0.55, 1], e: [0, -0.3, 1] }, two: 1, glow: 3.0 } },
    { t: 0.75, p: { hip: [0, -0.3, 0.25], pel: [24, 15, 0], sp: [30, 6, 0], hd: [-22, -6, 0], fR: [-0.18, -0.48, -20, 0, 0], fL: [0.18, 0.58, 10, 0, 0], wR: { to: [-0.1, -0.55, 1], r: 0.9, b: [0.05, -0.6, 1], e: [0, -0.2, 1] }, two: 1, glow: 1.4 } }] },
  // a flat sweep from the right across the front
  attack2: { D: 0.65, fade: 0.06, k: [
    { t: 0, p: { hip: [0, -0.3, 0.25], pel: [24, 15, 0], sp: [30, 6, 0], fR: [-0.18, -0.48, -20, 0, 0], fL: [0.18, 0.58, 10, 0, 0], wR: { to: [-0.1, -0.55, 1], r: 0.9, b: [0.05, -0.6, 1], e: [0, -0.2, 1] }, two: 1 } },
    { t: 0.2, ease: slow, p: { hip: [0, -0.18, 0.1], pel: [10, -45, 0], sp: [12, -35, 0], hd: [-6, 35, 0], fR: [-0.2, -0.3, -30, 0, 0], fL: [0.16, 0.35, 10, 0, 0], wR: { to: [-1, 0.05, -0.3], r: 0.88, b: [-0.9, 0.1, -0.6], e: [0.2, 0, 1] }, two: 1, glow: 1.6 } },
    { t: 0.32, ease: snap, p: { hip: [0, -0.24, 0.22], pel: [14, 40, 0], sp: [16, 30, 0], hd: [-10, -30, 0], fR: [-0.2, -0.4, -20, 20, 0], fL: [0.2, 0.45, 25, 0, 0], wR: { to: [0.8, 0, 0.7], r: 0.88, b: [1, 0.05, 0.2], e: [0.2, 0, -1] }, two: 1, glow: 2.8 } },
    { t: 0.65, p: { hip: [0, -0.16, 0.18], pel: [10, 30, 0], sp: [12, 20, 0], hd: [-8, -20, 0], fR: [-0.2, -0.35, -20, 0, 0], fL: [0.2, 0.45, 25, 0, 0], wR: { to: [0.4, -0.5, 0.8], r: 0.88, b: [0.7, -0.4, 0.6], e: [0, 1, 0] }, two: 1, glow: 1.2 } }] },
  attack3: null, // (the cleave again, harder: set below)
  // the Bulldozer Ram: the slab pointed ahead, the off hand on its rail, the whole body driven behind it
  ram: { D: 0.7, rootMotion: true, v: 5, fade: 0.06, twoAt: 'rail', k: [
    { t: 0, p: { hip: [0, -0.1, 0], pel: [8, 15, 0], sp: [12, -10, 0], fR: [-0.2, -0.2, -25, 0, 0], fL: [0.16, 0.2, 12, 0, 0], wR: { to: [-0.35, -0.8, 0.45], r: 0.85, b: [-0.15, -0.38, 1], e: [0, 1, 0.3] }, two: 0.5 } },
    { t: 0.15, ease: slow, p: { hip: [0, -0.3, -0.12], pel: [20, 10, 0], sp: [25, -6, 0], hd: [-25, 0, 0], fR: [-0.2, -0.45, -15, 25, 0], fL: [0.17, 0.2, 10, 0, 0], wR: { to: [-0.3, -0.3, 1], r: 0.6, b: [0.05, 0.08, 1], e: [0, 1, 0] }, two: 1, glow: 1.6 } },
    { t: 0.32, ease: snap, p: { hip: [0, -0.32, 0.3], pel: [28, 5, 0], sp: [32, -4, 0], hd: [-30, 0, 0], fR: [-0.2, -0.7, -10, 35, 0.04], fL: [0.17, 0.55, 10, 0, 0], wR: { to: [-0.2, -0.2, 1], r: 0.85, b: [0.05, 0.05, 1], e: [0, 1, 0] }, two: 1, glow: 2.8 } },
    { t: 0.7, p: { hip: [0, -0.24, 0.25], pel: [20, 8, 0], sp: [22, -4, 0], hd: [-20, 0, 0], fR: [-0.2, -0.45, -15, 0, 0], fL: [0.17, 0.5, 10, 0, 0], wR: { to: [-0.25, -0.3, 1], r: 0.8, b: [0.05, 0.05, 1], e: [0, 1, 0] }, two: 1, glow: 1.3 } }] },
  // the Breach Blast: the bores to the front, both hands braced, the kick through the body
  blast: { D: 0.75, fade: 0.06, twoAt: 'rail', k: [
    { t: 0, p: { hip: [0, -0.1, 0], pel: [8, 15, 0], sp: [12, -10, 0], fR: [-0.2, -0.2, -25, 0, 0], fL: [0.16, 0.2, 12, 0, 0], wR: { to: [-0.35, -0.8, 0.45], r: 0.85, b: [-0.15, -0.38, 1], e: [0, 1, 0.3] }, two: 0.4 } },
    { t: 0.2, ease: sm, p: { hip: [0, -0.22, -0.05], pel: [10, 18, 0], sp: [12, -10, 0], hd: [-12, -6, 0], fR: [-0.22, -0.4, -30, 0, 0], fL: [0.18, 0.3, 10, 0, 0], wR: { to: [-0.25, -0.15, 1], r: 0.75, b: [0.06, 0.04, 1], e: [0, 1, 0] }, two: 1, glow: 1.6 } },
    { t: 0.28, ease: snap, p: { hip: [0, -0.16, -0.2], pel: [-6, 20, 0], sp: [-10, -8, 0], hd: [6, -6, 0], fR: [-0.22, -0.42, -30, 0, 0], fL: [0.18, 0.25, 10, 0, 0], wR: { to: [-0.25, 0.15, 1], r: 0.6, b: [0.06, 0.3, 1], e: [0, 1, -0.2] }, two: 1, glow: 3.2 } },
    { t: 0.75, p: { hip: [0, -0.2, -0.08], pel: [6, 18, 0], sp: [8, -10, 0], hd: [-8, -6, 0], fR: [-0.22, -0.4, -30, 0, 0], fL: [0.18, 0.28, 10, 0, 0], wR: { to: [-0.25, -0.15, 1], r: 0.72, b: [0.06, 0.05, 1], e: [0, 1, 0] }, two: 1, glow: 1.2 } }] },
};
CLYDE.attack3 = { ...CLYDE.attack1, D: 0.85, k: CLYDE.attack1.k.map((q, i) => ({ ...q, t: q.t * 0.85 / 0.75, p: { ...q.p, glow: (q.p.glow || 1) * (i === 2 ? 1.2 : 1), hip: i === 2 ? [0, -0.45, 0.32] : q.p.hip } })) };
CLYDE.air = { ...VEE.air };

// both: a Taken's lunge (the arms thrown ahead, clawing) and a hit's stagger (the trunk thrown back, a step back to catch it)
const SHARED = {
  lunge: { D: 0.6, rootMotion: true, v: 5, fade: 0.05, k: [
    { t: 0, p: { hip: [0, -0.15, 0], pel: [15, 0, 0], sp: [20, 0, 0], hd: [-15, 0, 0], fR: [-0.14, -0.2, -10, 0, 0], fL: [0.14, 0.15, 10, 0, 0], aR: { d: [-0.4, -0.5, -0.4], e: 70 }, aL: { d: [0.4, -0.5, -0.4], e: 70 }, gR: 0.6, gL: 0.6 } },
    { t: 0.2, ease: snap, p: { hip: [0, -0.3, 0.35], pel: [30, 0, 0], sp: [38, 0, 0], hd: [-30, 0, 0], fR: [-0.14, -0.6, -10, 30, 0.05], fL: [0.15, 0.55, 10, 0, 0], aR: { d: [-0.25, 0.1, 1], e: 15 }, aL: { d: [0.25, 0.2, 1], e: 20 }, gR: 0.3, gL: 0.3, glow: 2 } },
    { t: 0.6, p: { hip: [0, -0.22, 0.3], pel: [22, 0, 0], sp: [28, 0, 0], hd: [-20, 0, 0], fR: [-0.14, -0.45, -10, 0, 0], fL: [0.15, 0.5, 10, 0, 0], aR: { d: [-0.3, -0.4, 0.8], e: 40 }, aL: { d: [0.3, -0.3, 0.8], e: 45 }, gR: 0.7, gL: 0.7, glow: 1 } }] },
  stagger: { D: 0.55, fade: 0.03, k: [
    { t: 0, p: { hip: [0, -0.08, 0], pel: [6, 15, 0], sp: [10, -10, 0], fR: [-0.17, -0.16, -25, 0, 0], fL: [0.13, 0.18, 12, 0, 0], aL: { d: [0.3, -0.6, 0.6], e: 55 } } },
    { t: 0.07, ease: snap, p: { hip: [0.03, -0.05, -0.16], pel: [-14, -12, 6], sp: [-22, 10, 8], hd: [25, 10, 8], fR: [-0.17, -0.2, -25, 0, 0], fL: [0.13, 0.05, 12, -20, 0.08], aL: { d: [0.8, 0.1, -0.3], e: 30 }, gL: 0, glow: 2.4 } },
    { t: 0.25, ease: fast, p: { hip: [0, -0.18, -0.12], pel: [6, -6, 2], sp: [12, 4, 4], hd: [-6, 4, 0], fR: [-0.17, -0.2, -25, 0, 0], fL: [0.14, -0.12, 12, 0, 0], aL: { d: [0.5, -0.5, 0.2], e: 40 }, glow: 1.3 } },
    { t: 0.55, p: { hip: [0, -0.1, -0.05], pel: [6, 12, 0], sp: [10, -8, 0], fR: [-0.17, -0.18, -25, 0, 0], fL: [0.13, 0.1, 12, 0, 0], aL: { d: [0.3, -0.6, 0.6], e: 55 }, glow: 1 } }] },
};

// ── baked ──
function bake(hero, set) {
  const K = skeleton(hero), bones = K.keyed, bi = bones.map((n) => K.ix[n]), out = { v: 1, hero, fps: FPS, bones, clips: {} };
  const b64 = (A) => Buffer.from(A.buffer, A.byteOffset, A.byteLength).toString('base64'), r2 = (x) => Math.round(x * 100) / 100;
  for (const [name, c] of Object.entries(set)) { if (!c) continue;
    const n = Math.max(2, Math.round(c.D * FPS) + (c.loop ? 0 : 1)), q = new Int16Array(n * bones.length * 4), hip = new Float32Array(n * 3), root = new Float32Array(n * 3), ch = { gripR: [], gripL: [], two: [], glow: [] };
    const hand = c.k ? null : null; let prevQ = null;
    for (let f = 0; f < n; f++) { const t = Math.min(c.D, f / FPS), p = c.f ? c.f(t) : keys(c.k, t, c.loop, c.D); const { E, hip: h } = solve(K, p);
      bi.forEach((b, j) => { const e = E[b] || new Q(), o = (f * bones.length + j) * 4; let s = 1; if (prevQ) { const pq = prevQ[j]; if (pq && pq.x * e.x + pq.y * e.y + pq.z * e.z + pq.w * e.w < 0) s = -1; } q[o] = Math.round(e.x * s * 32767); q[o + 1] = Math.round(e.y * s * 32767); q[o + 2] = Math.round(e.z * s * 32767); q[o + 3] = Math.round(e.w * s * 32767); });
      prevQ = bi.map((b, j) => { const o = (f * bones.length + j) * 4; return { x: q[o], y: q[o + 1], z: q[o + 2], w: q[o + 3] }; });
      hip.set([h.x, h.y, h.z], f * 3); root.set([0, (c.v || 0) * t * K.k, 0], f * 3);
      ch.gripR.push(r2(p.gR == null ? 0.25 : p.gR)); ch.gripL.push(r2(p.gL == null ? 0.25 : p.gL)); ch.two.push(r2(p.two || 0)); ch.glow.push(r2(p.glow == null ? 1 : p.glow)); }
    out.clips[name] = { n, loop: !!c.loop, rootMotion: !!c.rootMotion, fade: c.fade, twoAt: c.twoAt, q: b64(q), hip: b64(hip), root: b64(root), ...ch };
  }
  const file = path.join(ROOT, 'models', 'clips', 'club.' + hero + '.json'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
  console.log('wrote', path.relative(ROOT, file), Object.keys(out.clips).join(' '), (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
}
const heroes = process.argv.slice(2).length ? process.argv.slice(2) : ['vee', 'clyde'];
for (const h of heroes) bake(h, { ...(h === 'vee' ? VEE : CLYDE), ...SHARED });
