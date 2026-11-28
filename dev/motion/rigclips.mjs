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
// (2026-11-28, wave 4: importable; its solver and baker serve dev/motion/takenclips.mjs too, the Taken's pack: models/taken_b, models/w_pipe)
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

// ── a hero's skeleton (or the Taken's: models/<who>_b.rig.json, its weapon's file for the floor guard) ──
const WEAPON = { vee: 'w_long_cutter', clyde: 'w_bulkhead', taken: 'w_pipe' };
function skeleton(hero) {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', hero + '_b.rig.json'), 'utf8')), B = S.bones, ix = Object.fromEntries(B.map((b, i) => [b.name, i]));
  const H0 = B.map((b) => new V(...b.head)), Q0 = B.map((b) => new Q().setFromRotationMatrix(new M4().fromArray(b.rest))), par = B.map((b) => b.parent);
  const order = []; const seen = new Set(); const go = (i) => { if (seen.has(i)) return; if (par[i] >= 0) go(par[i]); seen.add(i); order.push(i); }; B.forEach((_, i) => go(i));
  const keyed = B.map((b) => b.name).filter((n) => !/^(Index|Middle|Ring|Pinky|Thumb|Tail|Skirt)/.test(n));
  const len = (a, b) => H0[ix[a]].distanceTo(H0[ix[b]]);
  const arm = { R: len('UpperArmR', 'ForeArmR') + len('ForeArmR', 'HandR'), L: len('UpperArmL', 'ForeArmL') + len('ForeArmL', 'HandL') };
  const tip = JSON.parse(fs.readFileSync(path.join(ROOT, 'models', WEAPON[hero] + '.rig.json'), 'utf8')).tip; // (the weapon's tip from the grip: the floor guard, solve)
  return { S, B, ix, H0, Q0, par, order, keyed, k: S.build.hipH / 0.95, ankleH: S.build.ankleH, arm, tip };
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
        const b = new V(...a.b).normalize(), e = new V(...a.e);
        // the floor guard (wave 3): a 3 m blade (or the 2 m slab) whose tip a pose put under the floor is pitched up to graze it: a drag
        // scrapes the floor, a low guard rests its tip on it, nothing passes through it
        const hp = sh.clone().addScaledVector(new V(...a.to).normalize(), (a.r == null ? 0.85 : a.r) * (K.arm[sd] + palm0.length())), floor = 0.03;
        if (hp.y + b.y * K.tip < floor) { const by = clamp((floor - hp.y) / K.tip, -1, 1), hl = Math.hypot(b.x, b.z) || 1, hs = Math.sqrt(Math.max(0, 1 - by * by)) / hl; b.set(b.x * hs, by, b.z * hs); K.guarded = (K.guarded || 0) + 1; }
        gHand = turnOf(b, e, y0, z0); }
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

// ── a clip's pose at a time: its keys eased, then (lag) each part of the body sampled a little ahead of or behind the clip's clock (the
// hips and feet lead, the chest follows, the arms and the blade trail: a whip through the body, never every joint arriving together), and
// (steps) a foot lifted as it moves from one place to the next (keys alone slid it along the floor) ──
const GROUP = { hip: 0, pel: 0, fR: 0, fL: 0, sp: 1, cl: 1, hd: 1, glow: 1, wR: 2, aR: 2, aL: 2, two: 2, gR: 2, gL: 2 };
const WHIP = [0.035, 0.012, -0.014]; // (s: the hips 35 ms ahead, the chest 12, the blade 14 behind)
function poseAt(c, t) {
  if (c.f) return c.f(t);
  let p; if (c.lag) { const at = (g) => keys(c.k, clamp(t + c.lag[g], 0, c.D), c.loop, c.D), P = [at(0), at(1), at(2)]; p = {}; for (const k of new Set([...Object.keys(P[0]), ...Object.keys(P[1]), ...Object.keys(P[2])])) { const g = GROUP[k] ?? 1; p[k] = P[g][k] !== undefined ? P[g][k] : P[1][k]; } }
  else p = { ...keys(c.k, t, c.loop, c.D) };
  for (const st of c.steps || []) if (t > st.t0 && t < st.t1 && p[st.foot]) { const u = (t - st.t0) / (st.t1 - st.t0), f = p[st.foot].slice(); f[4] = (f[4] || 0) + Math.sin(Math.PI * u) * st.h; if (st.toe) f[3] = (f[3] || 0) + Math.sin(Math.PI * u) * st.toe; p[st.foot] = f; }
  return p;
}
// a pose with some terms changed (the keys below are a stance and what moves from it)
const pz = (base, o) => ({ ...base, ...o });
// a blade swung flat: pointing θ round from the front (+ toward the figure's left), pitched φ up; its edge leading the way it travels (dir +1:
// toward the left, −1 toward the right)
const flat = (th, ph, dir, to, r) => { const a = th * D, b = ph * D; return { to, r, b: [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], e: [dir * Math.cos(a), 0, -dir * Math.sin(a)] }; };

// ── Vee: the Long Cutter (3 m), two hands on its long grip, a fencer's low stance: the right foot ahead, the blade low and forward ──
const VS = { hip: [0, -0.17, -0.02], pel: [12, 20, 0], sp: [14, -10, 0], hd: [-10, -10, 0], fR: [-0.17, 0.24, -10, 0, 0], fL: [0.21, -0.26, 35, 0, 0], cl: [4, 4],
  wR: { to: [0.15, -0.75, 0.55], r: 0.8, b: [0.12, -0.38, 1], e: [0, -1, -0.38] }, two: 1, glow: 1 };
const VEE = {
  // wide and low, coiled over the back leg, the blade angled down ahead of her, breathing
  idle: { D: 2.2, loop: true, f: (t) => { const b = Math.sin(t / 2.2 * 2 * Math.PI), b2 = Math.sin(t / 2.2 * 4 * Math.PI + 1);
    return pz(VS, { hip: [0.005 * b2, -0.17 + b * 0.012, -0.02], sp: [14 + b * 1.6, -10, 0], hd: [-10 - b * 1, -10, 0], cl: [4 + b, 4 + b], wR: { ...VS.wR, to: [0.15, -0.75 - b * 0.02, 0.55] }, glow: 1 + 0.08 * b }); } },
  run: { D: 0.68, loop: true, rootMotion: true, v: 3.6, f: (t) => { const p = runPose(t, 0.68, { hipY: -0.04, hipZ: 0.04, bob: 0.025, bobPh: 0.6, lean: 20, twist: 11, swing: 0.7, st: 0.36, len: 0.92, lift: 0.26 });
    p.wR = { to: [-0.35, -0.85, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }; return p; } },
  sprint: { D: 0.58, loop: true, rootMotion: true, v: 6.5, f: (t) => { const p = runPose(t, 0.58, { hipY: -0.06, hipZ: 0.08, bob: 0.03, bobPh: 0.6, lean: 30, twist: 14, swing: 0.95, st: 0.32, len: 1.25, lift: 0.34 });
    p.wR = { to: [-0.3, -0.6, -0.7], r: 0.9, b: [-0.1, 0.05, -1], e: [0, -1, 0] }; return p; } },
  dash: { D: 0.42, rootMotion: true, v: 7.5, fade: 0.05, k: [
    { t: 0, p: { hip: [0, -0.1, 0], pel: [10, 20, 0], sp: [15, -10, 0], fR: [-0.15, -0.1, -20, 0, 0], fL: [0.13, 0.15, 10, 0, 0], wR: { to: [-0.35, -0.8, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }, aL: { d: [0.3, -0.6, 0.6], e: 60 } } },
    { t: 0.1, ease: snap, p: { hip: [0, -0.32, 0.1], pel: [25, 10, 0], sp: [32, -6, 0], hd: [-25, 0, 0], fR: [-0.14, -0.75, -10, 30, 0.05], fL: [0.15, 0.5, 15, 0, 0], wR: { to: [-0.3, -0.5, -0.8], r: 0.95, b: [-0.1, 0.1, -1], e: [0, -1, 0] }, aL: { d: [0.4, -0.3, 0.8], e: 20 }, glow: 1.6 } },
    { t: 0.42, p: { hip: [0, -0.16, 0.03], pel: [12, 18, 0], sp: [18, -10, 0], hd: [-12, 0, 0], fR: [-0.16, -0.25, -20, 0, 0], fL: [0.13, 0.2, 10, 0, 0], wR: { to: [-0.35, -0.8, -0.3], r: 0.9, b: [-0.15, -0.25, -1], e: [0, -1, 0.15] }, aL: { d: [0.3, -0.6, 0.6], e: 60 }, glow: 1 } }] },
  // the parry: snapped into a low diagonal guard across the chest (the close target), the blade rising to her right, edge out; the blow
  // taken into the legs (sunk, pushed back) and given back
  parry: { D: 0.5, fade: 0.04, lag: [0.012, 0, -0.008], k: [
    { t: 0, p: VS },
    { t: 0.06, ease: snap, p: pz(VS, { hip: [0, -0.25, -0.03], pel: [18, 8, 0], sp: [24, -6, 4], hd: [-16, -2, 0], fR: [-0.18, 0.28, -10, 0, 0], wR: { to: [0.28, -0.4, 0.8], r: 0.7, b: [-0.8, 0.42, 0.42], e: [0.1, 0.25, 1] }, cl: [8, 8], glow: 2.6 }) },
    { t: 0.15, ease: fast, p: pz(VS, { hip: [0, -0.29, -0.1], pel: [12, 10, 0], sp: [17, -4, 6], hd: [-10, -2, 0], fR: [-0.18, 0.26, -10, 0, 0], wR: { to: [0.28, -0.35, 0.65], r: 0.64, b: [-0.82, 0.5, 0.3], e: [0.1, 0.25, 1] }, cl: [10, 10], glow: 1.9 }) },
    { t: 0.5, ease: sm, p: VS }] },
  // a flat sweep from her right across the front to her left: coiled right, the hips unwinding first, the front foot driven ahead
  attack1: { D: 0.62, fade: 0.06, lag: WHIP, steps: [{ foot: 'fR', t0: 0.12, t1: 0.23, h: 0.09, toe: -10 }], k: [
    { t: 0, p: VS },
    { t: 0.13, ease: slow, p: pz(VS, { hip: [-0.03, -0.2, -0.06], pel: [10, -35, 0], sp: [10, -28, 0], hd: [-8, 45, 0], wR: flat(-125, 8, 1, [-0.9, -0.2, -0.05], 0.85), cl: [10, 4], glow: 1.3 }) },
    { t: 0.23, ease: snap, p: pz(VS, { hip: [0.02, -0.27, 0.14], pel: [16, 22, 0], sp: [16, 10, 0], hd: [-12, -20, 0], fR: [-0.15, 0.44, -5, 0, 0], wR: flat(0, -6, 1, [0.02, -0.38, 1], 0.92), glow: 2.7 }) },
    { t: 0.31, ease: fast, p: pz(VS, { hip: [0.04, -0.26, 0.12], pel: [16, 48, 0], sp: [16, 30, 0], hd: [-12, -52, 0], fR: [-0.15, 0.42, -5, 0, 0], wR: flat(115, -12, 1, [0.92, -0.3, 0.2], 0.86), glow: 1.8 }) },
    { t: 0.62, ease: sm, p: pz(VS, { hip: [0.02, -0.22, 0.1], pel: [14, 34, 0], sp: [14, 10, 0], hd: [-10, -30, 0], fR: [-0.15, 0.4, -5, 0, 0], wR: { to: [0.55, -0.62, 0.6], r: 0.82, b: [0.6, -0.4, 0.75], e: [0, -1, 0] }, glow: 1.1 }) }] },
  // rising from low on her left up across the front to high on her right: sunk, then the legs and hips throw it up
  attack2: { D: 0.62, fade: 0.05, lag: WHIP, k: [
    { t: 0, p: pz(VS, { hip: [0.02, -0.22, 0.1], pel: [14, 34, 0], sp: [14, 10, 0], hd: [-10, -30, 0], fR: [-0.15, 0.4, -5, 0, 0], wR: { to: [0.55, -0.62, 0.6], r: 0.82, b: [0.6, -0.4, 0.75], e: [0, -1, 0] } }) },
    { t: 0.12, ease: slow, p: pz(VS, { hip: [0.03, -0.32, 0.06], pel: [18, 42, 0], sp: [26, 26, 0], hd: [-16, -48, 0], fR: [-0.15, 0.4, -5, 0, 0], wR: { to: [0.62, -0.78, 0.25], r: 0.8, b: [0.75, -0.55, -0.35], e: [-0.45, 0.6, 0.6] }, cl: [4, 10], glow: 1.4 }) },
    { t: 0.22, ease: snap, p: pz(VS, { hip: [-0.01, -0.12, 0.15], pel: [4, -18, 0], sp: [6, -14, 0], hd: [-4, 20, 0], fR: [-0.15, 0.4, -5, 0, 0], fL: [0.21, -0.24, 35, 22, 0], wR: { to: [0, -0.12, 1], r: 0.92, b: [0, 0.3, 1], e: [-0.85, 0.5, 0] }, glow: 2.7 }) },
    { t: 0.3, ease: fast, p: pz(VS, { hip: [-0.03, -0.06, 0.1], pel: [-4, -40, 0], sp: [-8, -30, 0], hd: [6, 50, 0], fR: [-0.15, 0.4, -5, 0, 0], fL: [0.21, -0.22, 35, 28, 0], wR: { to: [-0.5, 0.55, 0.55], r: 0.86, b: [-0.6, 0.75, -0.25], e: [-0.4, -0.1, -0.9] }, cl: [14, 6], glow: 1.8 }) },
    { t: 0.62, ease: sm, p: pz(VS, { hip: [-0.02, -0.12, 0.08], pel: [2, -30, 0], sp: [0, -20, 0], hd: [0, 35, 0], fR: [-0.15, 0.36, -5, 0, 0], wR: { to: [-0.45, 0.3, 0.7], r: 0.84, b: [-0.5, 0.65, 0.35], e: [-0.3, -0.2, -0.9] }, cl: [10, 4], glow: 1.1 }) }] },
  // the finisher: risen and arched over the right shoulder, then a long lunge and the blade cut down through the front to low on her left
  attack3: { D: 0.8, fade: 0.05, lag: WHIP, steps: [{ foot: 'fR', t0: 0.17, t1: 0.29, h: 0.12, toe: -10 }], k: [
    { t: 0, p: pz(VS, { hip: [-0.02, -0.12, 0.08], pel: [2, -30, 0], sp: [0, -20, 0], hd: [0, 35, 0], fR: [-0.15, 0.36, -5, 0, 0], wR: { to: [-0.45, 0.3, 0.7], r: 0.84, b: [-0.5, 0.65, 0.35], e: [-0.3, -0.2, -0.9] } }) },
    { t: 0.17, ease: slow, p: pz(VS, { hip: [-0.02, -0.02, -0.05], pel: [-10, -35, 0], sp: [-16, -26, 0], hd: [10, 38, 0], fR: [-0.15, 0.3, -5, 0, 0], fL: [0.21, -0.26, 35, 18, 0], wR: { to: [-0.35, 0.8, 0.15], r: 0.86, b: [-0.35, 0.8, -0.5], e: [0.2, 0.55, 0.8] }, cl: [14, 8], glow: 2 }) },
    { t: 0.28, ease: snap, p: pz(VS, { hip: [0.02, -0.4, 0.3], pel: [32, 24, 0], sp: [42, 18, 0], hd: [-32, -28, 0], fR: [-0.14, 0.66, -5, 0, 0], fL: [0.22, -0.36, 35, 32, 0], wR: { to: [0.2, -0.4, 1], r: 0.92, b: [0.45, -0.38, 0.8], e: [0.55, -0.7, -0.45] }, glow: 3 }) },
    { t: 0.37, ease: fast, p: pz(VS, { hip: [0.04, -0.44, 0.3], pel: [36, 40, 0], sp: [44, 30, 0], hd: [-34, -44, 0], fR: [-0.14, 0.66, -5, 0, 0], fL: [0.22, -0.36, 35, 32, 0], wR: { to: [0.62, -0.72, 0.4], r: 0.88, b: [0.75, -0.55, -0.25], e: [0.1, -0.4, -0.9] }, glow: 2 }) },
    { t: 0.8, ease: sm, p: pz(VS, { hip: [0.03, -0.34, 0.26], pel: [22, 30, 0], sp: [24, 14, 0], hd: [-20, -26, 0], fR: [-0.14, 0.62, -5, 0, 0], fL: [0.22, -0.34, 35, 10, 0], wR: { to: [0.3, -0.62, 0.72], r: 0.84, b: [0.4, -0.45, 0.8], e: [0, -1, 0] }, glow: 1.3 }) }] },
  // the diving slash: sunk, sprung, arched with the blade back over her head, then the whole body folded forward behind the blade as it
  // comes over the top and cuts down through the front, landing on one knee
  air: { D: 0.92, fade: 0.06, lag: [0.02, 0.008, -0.012], k: [
    { t: 0, p: VS },
    { t: 0.1, ease: sm, p: pz(VS, { hip: [0, -0.36, 0.02], pel: [26, 6, 0], sp: [26, -4, 0], hd: [-22, -2, 0], fR: [-0.15, 0.18, -10, 0, 0], fL: [0.19, -0.18, 25, 0, 0], wR: { to: [-0.45, -0.7, -0.1], r: 0.85, b: [-0.25, -0.25, -1], e: [0, -1, 0] }, cl: [6, 6], glow: 1.4 }) },
    { t: 0.3, ease: fast, p: { hip: [0, 0.82, 0.05], pel: [-16, 0, 0], sp: [-26, 0, 0], hd: [16, 0, 0], fR: [-0.13, 0.12, -10, 35, 0.6], fL: [0.15, -0.12, 10, 35, 0.75], wR: { to: [-0.12, 1, -0.2], r: 0.9, b: [0, 0.5, -1], e: [0, 0.9, 0.45] }, two: 1, cl: [16, 16], glow: 2.2 } },
    { t: 0.47, ease: sm, p: { hip: [0, 0.5, 0.3], pel: [34, 0, 0], sp: [40, 0, 0], hd: [-30, 0, 0], fR: [-0.13, -0.45, -10, 40, 0.55], fL: [0.15, -0.3, 10, 35, 0.62], wR: { to: [-0.05, 0.75, 0.7], r: 0.92, b: [0, 0.75, 0.7], e: [0, 0.7, -0.75] }, two: 1, cl: [10, 10], glow: 2.6 } },
    { t: 0.57, ease: snap, p: { hip: [0, -0.48, 0.38], pel: [40, 4, 0], sp: [46, 0, 0], hd: [-34, 0, 0], fR: [-0.15, -0.52, -10, 50, 0.02], fL: [0.17, 0.56, 10, 0, 0], wR: { to: [0.05, -0.5, 1], r: 0.92, b: [0.1, -0.72, 0.68], e: [0, -0.7, -0.72] }, two: 1, glow: 3.4 } },
    { t: 0.92, ease: sm, p: { hip: [0, -0.4, 0.32], pel: [30, 8, 0], sp: [32, -4, 0], hd: [-24, 0, 0], fR: [-0.15, -0.5, -10, 40, 0.02], fL: [0.17, 0.54, 10, 0, 0], wR: { to: [0.1, -0.6, 0.85], r: 0.88, b: [0.15, -0.55, 0.8], e: [0, -1, 0] }, two: 1, glow: 1.4 } }] },
};

// ── Clyde: the Bulkhead (a 2.5 m slab with three bores in its face), the left foot ahead, the slab low and forward in both hands ──
const CS = { hip: [0, -0.18, 0], pel: [12, -20, 0], sp: [14, 8, 0], hd: [-10, 10, 0], fR: [-0.24, -0.24, -25, 0, 0], fL: [0.22, 0.28, 15, 0, 0], cl: [6, 4],
  wR: { to: [0.05, -0.8, 0.5], r: 0.78, b: [0.25, -0.6, 1], e: [0, 0.85, 0.5] }, two: 1, glow: 1 };
// (the slab square in front of him, its bores level at whatever is ahead: the right hand back at the hip on the hilt, the left forward on the
// side rail (twoAt), the body turned side-on behind it, left shoulder first)
const AIM = { to: [-0.22, -0.75, 0.25], r: 0.8, b: [0.06, 0.0, 1], e: [0, 1, 0] };
const CLYDE = {
  idle: { D: 2.6, loop: true, f: (t) => { const b = Math.sin(t / 2.6 * 2 * Math.PI);
    return pz(CS, { hip: [0, -0.18 + b * 0.012, 0], sp: [14 + b * 1.4, 8, 0], hd: [-10 - b, 10, 0], cl: [6 + b, 4 + b], wR: { ...CS.wR, to: [0.05, -0.8 - b * 0.015, 0.5] }, glow: 1 + 0.06 * b }); } },
  run: { D: 0.74, loop: true, rootMotion: true, v: 3.6, f: (t) => { const p = runPose(t, 0.74, { hipY: -0.05, hipZ: 0.04, bob: 0.03, bobPh: 0.6, lean: 18, twist: 9, swing: 0.6, st: 0.38, len: 0.9, lift: 0.24 });
    p.wR = { to: [-0.3, -0.85, -0.35], r: 0.9, b: [-0.15, -0.4, -1], e: [0, 1, 0] }; return p; } },
  sprint: { D: 0.62, loop: true, rootMotion: true, v: 6.2, f: (t) => { const p = runPose(t, 0.62, { hipY: -0.07, hipZ: 0.08, bob: 0.035, bobPh: 0.6, lean: 26, twist: 12, swing: 0.85, st: 0.34, len: 1.2, lift: 0.3 });
    p.wR = { to: [-0.3, -0.7, -0.6], r: 0.9, b: [-0.12, -0.2, -1], e: [0, 1, 0] }; return p; } },
  dash: { ...VEE.dash },
  // the heavy parry: the slab planted before him as a barricade, its face to the blow, the off hand on its rail, the body braced behind it
  parry: { D: 0.55, fade: 0.05, twoAt: 'rail', lag: [0.012, 0, -0.008], k: [
    { t: 0, p: CS },
    { t: 0.08, ease: snap, p: pz(CS, { hip: [0, -0.32, -0.02], pel: [18, -12, 0], sp: [22, 4, 0], hd: [-18, 8, 0], fR: [-0.25, -0.32, -20, 0, 0], wR: { to: [0.1, -0.3, 1], r: 0.76, b: [0.05, -0.85, 0.45], e: [1, 0, 0] }, cl: [10, 10], glow: 2.6 }) },
    { t: 0.17, ease: fast, p: pz(CS, { hip: [0, -0.36, -0.1], pel: [13, -12, 0], sp: [17, 6, 0], hd: [-13, 8, 0], fR: [-0.25, -0.32, -20, 0, 0], wR: { to: [0.1, -0.3, 1], r: 0.68, b: [0.05, -0.8, 0.55], e: [1, 0, 0] }, cl: [12, 12], glow: 1.8 }) },
    { t: 0.55, ease: sm, p: CS }] },
  // a heavy flat cleave: wound right onto the back foot, then the weight thrown onto the front foot as the hips unwind and the slab sweeps
  // through the front at the waist to his left
  attack1: { D: 0.78, fade: 0.06, lag: WHIP, steps: [{ foot: 'fL', t0: 0.2, t1: 0.33, h: 0.1, toe: -8 }], k: [
    { t: 0, p: CS },
    { t: 0.2, ease: slow, p: pz(CS, { hip: [-0.06, -0.2, -0.08], pel: [8, -50, 0], sp: [6, -30, 0], hd: [-6, 62, 0], wR: flat(-130, 10, 1, [-0.88, -0.1, -0.12], 0.85), cl: [12, 4], glow: 1.6 }) },
    { t: 0.33, ease: snap, p: pz(CS, { hip: [0.05, -0.32, 0.18], pel: [16, 18, 0], sp: [16, 10, 0], hd: [-12, -24, 0], fL: [0.22, 0.48, 15, 0, 0], wR: flat(0, -4, 1, [0.04, -0.32, 1], 0.92), glow: 3 }) },
    { t: 0.43, ease: fast, p: pz(CS, { hip: [0.07, -0.34, 0.16], pel: [18, 50, 0], sp: [18, 30, 0], hd: [-14, -62, 0], fL: [0.22, 0.48, 15, 0, 0], fR: [-0.24, -0.26, -25, 24, 0], wR: flat(118, -12, 1, [0.88, -0.36, 0.25], 0.88), glow: 2 }) },
    { t: 0.78, ease: sm, p: pz(CS, { hip: [0.05, -0.28, 0.14], pel: [16, 34, 0], sp: [16, 14, 0], hd: [-12, -36, 0], fL: [0.22, 0.46, 15, 0, 0], wR: { to: [0.6, -0.62, 0.5], r: 0.82, b: [0.7, -0.45, 0.55], e: [0, 0.85, 0.5] }, glow: 1.2 }) }] },
  // the overhead cleave: risen, arched, the slab back over his right shoulder; then dropped with all his weight, down through the front
  attack2: { D: 0.88, fade: 0.06, lag: WHIP, steps: [{ foot: 'fL', t0: 0.26, t1: 0.39, h: 0.12, toe: -8 }], k: [
    { t: 0, p: pz(CS, { hip: [0.05, -0.28, 0.14], pel: [16, 34, 0], sp: [16, 14, 0], hd: [-12, -36, 0], fL: [0.22, 0.46, 15, 0, 0], wR: { to: [0.6, -0.62, 0.5], r: 0.82, b: [0.7, -0.45, 0.55], e: [0, 0.85, 0.5] } }) },
    { t: 0.26, ease: slow, p: pz(CS, { hip: [-0.02, -0.06, -0.08], pel: [-10, -14, 0], sp: [-18, -10, 0], hd: [12, 14, 0], fL: [0.22, 0.4, 15, 18, 0], wR: { to: [-0.25, 1, 0], r: 0.9, b: [-0.1, 0.45, -1], e: [0, 0.9, 0.42] }, cl: [16, 12], glow: 1.8 }) },
    { t: 0.39, ease: snap, p: pz(CS, { hip: [0, -0.5, 0.34], pel: [34, 0, 0], sp: [44, 0, 0], hd: [-32, 0, 0], fL: [0.22, 0.62, 15, 0, 0], fR: [-0.24, -0.3, -25, 30, 0], wR: { to: [0, -0.5, 1], r: 0.9, b: [0.05, -0.6, 0.8], e: [0, -0.8, -0.6] }, glow: 3.2 }) },
    { t: 0.5, ease: fast, p: pz(CS, { hip: [0, -0.54, 0.34], pel: [38, 0, 0], sp: [46, 0, 0], hd: [-34, 0, 0], fL: [0.22, 0.62, 15, 0, 0], fR: [-0.24, -0.3, -25, 30, 0], wR: { to: [0, -0.62, 0.95], r: 0.9, b: [0.05, -0.85, 0.5], e: [0, -0.5, -0.85] }, glow: 2.2 }) },
    { t: 0.88, ease: sm, p: pz(CS, { hip: [0, -0.38, 0.26], pel: [24, -6, 0], sp: [28, 4, 0], hd: [-22, 4, 0], fL: [0.22, 0.6, 15, 0, 0], fR: [-0.24, -0.3, -25, 0, 0], wR: { to: [0, -0.62, 0.85], r: 0.86, b: [0.15, -0.6, 0.8], e: [0, 0.8, 0.6] }, glow: 1.3 }) }] },
  // the finisher: wound high on his right, then a stride and the slab hewn down across him to low on his left
  attack3: { D: 0.92, fade: 0.06, lag: WHIP, steps: [{ foot: 'fL', t0: 0.25, t1: 0.38, h: 0.12, toe: -8 }], k: [
    { t: 0, p: pz(CS, { hip: [0, -0.38, 0.26], pel: [24, -6, 0], sp: [28, 4, 0], hd: [-22, 4, 0], fL: [0.22, 0.6, 15, 0, 0], fR: [-0.24, -0.3, -25, 0, 0], wR: { to: [0, -0.62, 0.85], r: 0.86, b: [0.15, -0.6, 0.8], e: [0, 0.8, 0.6] } }) },
    { t: 0.25, ease: slow, p: pz(CS, { hip: [-0.05, -0.12, -0.04], pel: [-6, -46, 0], sp: [-12, -30, 0], hd: [6, 58, 0], fL: [0.22, 0.5, 15, 16, 0], fR: [-0.24, -0.3, -25, 0, 0], wR: { to: [-0.6, 0.75, -0.1], r: 0.88, b: [-0.55, 0.55, -0.65], e: [0.55, 0.8, 0.2] }, cl: [18, 6], glow: 2 }) },
    { t: 0.38, ease: snap, p: pz(CS, { hip: [0.06, -0.52, 0.38], pel: [30, 30, 0], sp: [40, 24, 0], hd: [-30, -40, 0], fL: [0.24, 0.78, 15, 0, 0], fR: [-0.24, -0.34, -25, 34, 0], wR: { to: [0.35, -0.45, 1], r: 0.92, b: [0.6, -0.5, 0.6], e: [0.5, -0.6, -0.6] }, glow: 3.6 }) },
    { t: 0.5, ease: fast, p: pz(CS, { hip: [0.08, -0.54, 0.36], pel: [34, 50, 0], sp: [42, 34, 0], hd: [-32, -58, 0], fL: [0.24, 0.78, 15, 0, 0], fR: [-0.24, -0.34, -25, 34, 0], wR: { to: [0.8, -0.6, 0.3], r: 0.88, b: [0.75, -0.6, -0.2], e: [0.2, -0.1, -0.95] }, glow: 2.2 }) },
    { t: 0.92, ease: sm, p: pz(CS, { hip: [0.04, -0.36, 0.26], pel: [20, 30, 0], sp: [22, 14, 0], hd: [-18, -30, 0], fL: [0.24, 0.74, 15, 0, 0], fR: [-0.24, -0.32, -25, 0, 0], wR: { to: [0.5, -0.62, 0.6], r: 0.84, b: [0.6, -0.5, 0.6], e: [0, 0.8, 0.6] }, glow: 1.3 }) }] },
  // the Bulldozer Ram: gathered low, side-on, the slab square ahead with its bores first; then driven, shoulder first, at a charge
  ram: { D: 0.8, rootMotion: true, v: 5, travel: (t) => 5 * Math.max(0, t - 0.16) * Math.min(1, Math.max(0, t - 0.16) / 0.25), fade: 0.06, twoAt: 'rail', f: (t) => {
    const g = sm(clamp(t / 0.16, 0, 1)), d = sm(clamp((t - 0.16) / 0.14, 0, 1)), ph = Math.max(0, t - 0.2) / 0.44, run = clamp((t - 0.2) / 0.1, 0, 1);
    const lean = lerp(lerp(14, 28, g), 34, d), sR = stride(ph, 0.38, 0.85, 0.22, -0.24, -25), sL = stride(ph + 0.5, 0.38, 0.85, 0.22, 0.22, 15), c = Math.cos(2 * Math.PI * ph);
    const fR0 = lerp(CS.fR[1], -0.45, g), fL0 = lerp(CS.fL[1], 0.3, g);
    return { hip: [0, lerp(-0.18, -0.36, g) + run * 0.03 * Math.sin(4 * Math.PI * ph + 0.6) - d * 0.06, lerp(0, -0.08, g) + d * 0.3], pel: [lean * 0.8, lerp(-20, -42, g) - c * 5 * run, 0], sp: [lean, lerp(8, -18, g), 0], hd: [-lean * 0.85, lerp(10, 52, g), 0],
      fR: run > 0 ? sR.map((v, i) => (i === 1 ? lerp(fR0, v, run) : i === 4 ? v * run : v)) : [-0.24, fR0, -25, g * 20, 0], fL: run > 0 ? sL.map((v, i) => (i === 1 ? lerp(fL0, v, run) : i === 4 ? v * run : v)) : [0.22, fL0, 15, 0, 0],
      wR: { ...AIM, to: [-0.22, -0.75, lerp(0.25, 0.32, d)], b: [0.06, lerp(-0.6, 0, g) - 0.02 * d, 1] }, two: 1, cl: [4, lerp(4, 12, g)], glow: lerp(1, 1.6, g) + d * 1.2 * (1 - 0.4 * run) }; } },
  // the Breach Blast: braced side-on, the bores level; the shot kicks the slab up and drives him back off his front foot, then he settles
  // (wave 5: the bores level by 0.08 s and the shot leaves them then (js/clubslice.js Kit.FIRE_T), the kick 0.04 s after it; it was 0.18 s,
  // and the shot went off on the press, out of a slab still being hauled up)
  blast: { D: 0.85, fade: 0.06, twoAt: 'rail', lag: [0.01, 0, -0.006], k: [
    { t: 0, p: CS },
    { t: 0.08, ease: sm, p: { hip: [0, -0.3, -0.04], pel: [16, -46, 0], sp: [18, -20, 0], hd: [-14, 56, 0], fR: [-0.26, -0.44, -35, 0, 0], fL: [0.24, 0.32, 10, 0, 0], wR: AIM, two: 1, cl: [4, 10], glow: 1.6 } },
    { t: 0.12, ease: snap, p: { hip: [0, -0.24, -0.22], pel: [2, -50, 0], sp: [-10, -24, 0], hd: [6, 56, 0], fR: [-0.26, -0.46, -35, 0, 0], fL: [0.24, 0.3, 10, -18, 0.05], wR: { ...AIM, to: [-0.28, -0.55, 0.05], r: 0.72, b: [0.06, 0.48, 1] }, two: 1, cl: [10, 16], glow: 3.6 } },
    { t: 0.32, ease: fast, p: { hip: [0, -0.34, -0.12], pel: [14, -46, 0], sp: [12, -20, 0], hd: [-12, 56, 0], fR: [-0.26, -0.46, -35, 0, 0], fL: [0.24, 0.3, 10, 0, 0], wR: { ...AIM, to: [-0.24, -0.7, 0.18], r: 0.78, b: [0.06, 0.08, 1] }, two: 1, cl: [4, 10], glow: 1.8 } },
    { t: 0.85, ease: sm, p: { hip: [0, -0.3, -0.06], pel: [16, -46, 0], sp: [18, -20, 0], hd: [-14, 56, 0], fR: [-0.26, -0.44, -35, 0, 0], fL: [0.24, 0.32, 10, 0, 0], wR: AIM, two: 1, cl: [4, 10], glow: 1.2 } }] },
  // the meteor: sunk, sprung, the slab raised overhead behind him; then down with it, slammed upright into the floor ahead, on one knee
  air: { D: 0.98, fade: 0.06, lag: [0.02, 0.008, -0.012], k: [
    { t: 0, p: CS },
    { t: 0.12, ease: sm, p: pz(CS, { hip: [0, -0.4, 0], pel: [26, -10, 0], sp: [24, 2, 0], hd: [-22, 8, 0], cl: [6, 6], glow: 1.5 }) },
    { t: 0.33, ease: fast, p: { hip: [0, 0.8, 0.05], pel: [-12, -8, 0], sp: [-22, 0, 0], hd: [14, 0, 0], fR: [-0.2, 0.05, -15, 30, 0.6], fL: [0.2, 0.1, 15, 30, 0.75], wR: { to: [-0.2, 1, -0.1], r: 0.9, b: [0, 0.6, -0.9], e: [0, 0.85, 0.55] }, two: 1, cl: [18, 18], glow: 2.2 } },
    { t: 0.5, ease: sm, p: { hip: [0, 0.5, 0.2], pel: [22, 0, 0], sp: [30, 0, 0], hd: [-22, 0, 0], fR: [-0.2, -0.3, -15, 30, 0.5], fL: [0.2, 0.25, 15, 20, 0.55], wR: { to: [0, 0.9, 0.45], r: 0.9, b: [0, 1, 0.35], e: [0, 0.3, -1] }, two: 1, cl: [14, 14], glow: 2.8 } },
    { t: 0.6, ease: snap, p: { hip: [0, -0.56, 0.3], pel: [38, 0, 0], sp: [46, 0, 0], hd: [-34, 0, 0], fR: [-0.24, -0.46, -20, 48, 0.02], fL: [0.24, 0.5, 10, 0, 0], wR: { to: [0, -0.55, 1], r: 0.9, b: [0, -0.85, 0.5], e: [0, -0.5, -0.85] }, two: 1, glow: 3.8 } },
    { t: 0.98, ease: sm, p: { hip: [0, -0.48, 0.28], pel: [30, 0, 0], sp: [34, 0, 0], hd: [-26, 0, 0], fR: [-0.24, -0.46, -20, 40, 0.02], fL: [0.24, 0.5, 10, 0, 0], wR: { to: [0, -0.58, 0.95], r: 0.88, b: [0, -0.8, 0.6], e: [0, -0.6, -0.8] }, two: 1, glow: 1.4 } }] },
};

// both: every state a player can reach with the keys (2026-11-28, wave 3: the slice's chooser, js/clubslice.js clubPick, plays one for each,
// never the 15-point puppet): the walk, the directional dashes, the slide, the jump's take-off, the air going up and coming down, the
// landings, the guard and its three deflects (a flurry alternates left and right), the hit's stagger, the knockdown and getting up, and a
// Taken's lunge. S the hero's stance, W the weapon's carries and guards (run: trailed low; air: out to the side, clear of the head)
function shared(S, W) {
  const st = (o) => pz(S, o), back = S.fL[1] < S.fR[1] ? 'fL' : 'fR', front = back === 'fL' ? 'fR' : 'fL', B = S[back], F = S[front];
  const mv = (f, dz) => [f[0], f[1] + dz, f[2], 0, 0];
  // a dash toward (lat, fwd) in the figure's frame (lat + her left): the push off the far foot, the body thrown low ahead of the feet
  const dash = (lat, fwd) => { const lean = fwd * 26 - (fwd < 0 ? 6 : 0), side = -lat * 22;
    const push = [S.fR[0] - lat * 0.32, -fwd * 0.62 + (fwd ? 0 : -0.05), S.fR[2], 30, 0.04], lead = [S.fL[0] + lat * 0.38, fwd * 0.42 + (fwd < 0 ? 0.1 : 0), S.fL[2], 0, 0.1];
    const trail = { ...W.run, to: [W.run.to[0] - lat * 0.3, W.run.to[1], W.run.to[2] - fwd * 0.2] };
    return { D: 0.42, fade: 0.05, rootMotion: true, v: 7.5, k: [
      { t: 0, p: st({ glow: 1.2 }) },
      { t: 0.07, ease: snap, p: { hip: [lat * 0.14, -0.32, fwd * 0.14], pel: [lean * 0.8 + 8, S.pel[1] * 0.4 + lat * 12, -lat * 8], sp: [lean + 8, S.sp[1] * 0.4, side], hd: [-lean * 0.7, -lat * 10, 0], fR: push, fL: lead, wR: trail, two: 0, aL: { d: [0.5 + lat * 0.4, -0.2, -fwd * 0.6], e: 30 }, cl: [8, 8], glow: 2.2 } },
      { t: 0.24, ease: sm, p: { hip: [lat * 0.1, -0.22, fwd * 0.08], pel: [lean * 0.5 + 8, S.pel[1] * 0.6, -lat * 4], sp: [lean * 0.6 + 10, S.sp[1] * 0.6, side * 0.5], hd: [-lean * 0.4, 0, 0], fR: [S.fR[0] - lat * 0.18, S.fR[1] - fwd * 0.3, S.fR[2], 10, 0.08], fL: [S.fL[0] + lat * 0.2, S.fL[1] + fwd * 0.2, S.fL[2], 0, 0], wR: trail, two: 0.3, aL: { d: [0.4, -0.5, 0.2], e: 50 }, glow: 1.5 } },
      { t: 0.42, ease: sm, p: st({ glow: 1 }) }] }; };
  // the air: tucked and rising, then opening for the floor
  const rise = (t) => { const b = Math.sin(t / 0.8 * 2 * Math.PI);
    return { hip: [0, 0.06, 0], pel: [6 + b * 2, S.pel[1] * 0.5, 0], sp: [2 + b * 2, S.sp[1] * 0.5, 0], hd: [-4, S.hd[1] * 0.5, 0], fR: [-0.13, 0.12, -10, 35, 0.42 + b * 0.02], fL: [0.14, -0.16, 10, 30, 0.26 - b * 0.02], wR: W.air, two: 0, aL: { d: [0.75, 0.1, 0.25], e: 40 + b * 6 }, cl: [10, 12], gL: 0.4, glow: 1.3 }; };
  const fall = (t) => { const b = Math.sin(t / 0.7 * 2 * Math.PI);
    return { hip: [0, 0.02, 0], pel: [12, S.pel[1] * 0.5, 0], sp: [10 + b * 2, S.sp[1] * 0.5, 0], hd: [-10, S.hd[1] * 0.5, 0], fR: [-0.15, 0.2, -10, 25, 0.2 + b * 0.03], fL: [0.16, -0.22, 12, 25, 0.12 - b * 0.03], wR: W.air, two: 0, aL: { d: [0.85, 0.3, 0.1], e: 25 }, cl: [6, 14], gL: 0.2, glow: 1.2 }; };
  // a parry's deflect: snapped onto the blow on that side, given back into the legs, then the guard again (a flurry chains from guard)
  const G = st(W.guard), defl = (o, k) => ({ D: 0.42, fade: 0.035, lag: [0.012, 0, -0.008], twoAt: W.twoAt, k: [
    { t: 0, p: G },
    { t: 0.05, ease: snap, p: st({ ...W.guard, ...o, glow: 2.8 }) },
    { t: 0.14, ease: fast, p: st({ ...W.guard, ...o, ...k, glow: 1.9 }) },
    { t: 0.42, ease: sm, p: G }] });
  return {
    walk: { D: 1.0, loop: true, rootMotion: true, v: 1.7, f: (t) => { const p = runPose(t, 1.0, { hipY: -0.13, hipZ: 0.01, bob: 0.012, bobPh: 0.6, lean: 9, twist: 7, swing: 0.3, st: 0.58, len: 0.62, lift: 0.11 });
      p.pel[1] += S.pel[1] * 0.35; p.sp[1] += S.sp[1] * 0.3; p.hd[1] += S.hd[1] * 0.3; p.wR = W.walk; p.two = 0; p.aL = { d: [0.3, -0.85, 0.15], e: 25 }; return p; } },
    dashF: dash(0, 1), dashB: dash(0, -1), dashL: dash(1, 0), dashR: dash(-1, 0),
    // the power-slide: low and leaning back, the lead leg out ahead, the back one folded under, a hand trailing the floor
    slide: { D: 0.7, fade: 0.05, twoAt: W.twoAt, k: [
      { t: 0, p: st({}) },
      { t: 0.1, ease: snap, p: { hip: [0, -0.5, -0.06], pel: [-8, S.pel[1] * 0.4, 0], sp: [-6, S.sp[1] * 0.4, -6], hd: [8, S.hd[1] * 0.4, 0], fR: [-0.14, 0.62, -10, -25, 0.05], fL: [0.16, -0.12, 25, 40, 0], wR: W.slide, two: W.slideTwo || 0, aL: W.slideTwo ? undefined : { d: [0.65, -0.75, -0.15], e: 8 }, gL: 0.1, cl: [6, 10], glow: 1.8 } },
      { t: 0.7, ease: sm, p: { hip: [0, -0.48, -0.06], pel: [-6, S.pel[1] * 0.4, 0], sp: [-2, S.sp[1] * 0.4, -4], hd: [4, S.hd[1] * 0.4, 0], fR: [-0.14, 0.6, -10, -22, 0.05], fL: [0.16, -0.12, 25, 40, 0], wR: W.slide, two: W.slideTwo || 0, aL: W.slideTwo ? undefined : { d: [0.62, -0.78, -0.2], e: 10 }, gL: 0.1, glow: 1.4 } }] },
    // the take-off: sunk, then thrown up off both feet, the knees tucking as they leave
    jump: { D: 0.42, fade: 0.04, k: [
      { t: 0, p: st({ hip: [0, -0.34, 0], pel: [24, S.pel[1] * 0.6, 0], sp: [26, S.sp[1] * 0.6, 0], hd: [-18, S.hd[1] * 0.6, 0], fR: [-0.13, 0.12, -10, 0, 0], fL: [0.14, -0.12, 10, 0, 0], wR: W.run, two: 0, aL: { d: [0.4, -0.8, -0.4], e: 30 }, glow: 1.4 }) },
      { t: 0.08, ease: snap, p: { hip: [0, 0.08, 0.02], pel: [-4, S.pel[1] * 0.5, 0], sp: [-6, S.sp[1] * 0.5, 0], hd: [2, S.hd[1] * 0.5, 0], fR: [-0.13, 0.05, -10, 45, 0.12], fL: [0.14, -0.1, 10, 45, 0.18], wR: W.air, two: 0, aL: { d: [0.6, 0.6, 0.4], e: 20 }, cl: [12, 16], glow: 1.8 } },
      { t: 0.42, ease: sm, p: rise(0) }] },
    rise: { D: 0.8, loop: true, f: rise }, fall: { D: 0.7, loop: true, f: fall },
    // the landing: the weight taken in the legs, and up again; heavy: down on one knee, a hand to the floor
    land: { D: 0.45, fade: 0.03, k: [
      { t: 0, p: fall(0) },
      { t: 0.05, ease: snap, p: st({ hip: [0, -0.42, 0.02], pel: [26, S.pel[1] * 0.7, 0], sp: [30, S.sp[1] * 0.7, 0], hd: [-22, S.hd[1] * 0.7, 0], cl: [10, 10], glow: 1.8 }) },
      { t: 0.14, ease: fast, p: st({ hip: [0, -0.36, 0.01], pel: [20, S.pel[1] * 0.8, 0], sp: [24, S.sp[1] * 0.8, 0], hd: [-18, S.hd[1] * 0.8, 0], glow: 1.4 }) },
      { t: 0.45, ease: sm, p: S }] },
    landHeavy: { D: 0.8, fade: 0.03, k: [
      { t: 0, p: fall(0) },
      { t: 0.06, ease: snap, p: { hip: [0, -0.6, 0.06], pel: [34, S.pel[1] * 0.4, 0], sp: [36, S.sp[1] * 0.3, 0], hd: [-28, 0, 0], fR: [-0.15, 0.36, -10, 0, 0], fL: [0.16, -0.42, 15, 40, 0], wR: W.heavy, two: 0, aL: { d: [0.25, -0.9, 0.45], e: 5 }, gL: 0.1, cl: [12, 6], glow: 3 } },
      { t: 0.36, ease: sm, p: { hip: [0, -0.56, 0.05], pel: [30, S.pel[1] * 0.4, 0], sp: [30, S.sp[1] * 0.3, 0], hd: [-22, 0, 0], fR: [-0.15, 0.36, -10, 0, 0], fL: [0.16, -0.42, 15, 40, 0], wR: W.heavy, two: 0, aL: { d: [0.25, -0.9, 0.45], e: 8 }, gL: 0.1, glow: 2 } },
      { t: 0.8, ease: sm, p: S }] },
    guard: { D: 1.4, loop: true, twoAt: W.twoAt, f: (t) => { const b = Math.sin(t / 1.4 * 2 * Math.PI), g = st(W.guard); return { ...g, hip: [g.hip[0], g.hip[1] + b * 0.008, g.hip[2]], sp: [g.sp[0] + b, g.sp[1], g.sp[2]], glow: 1.7 + 0.15 * b }; } },
    parryL: defl(W.pL, W.kL), parryR: defl(W.pR, W.kR), parryHigh: defl(W.pH, W.kH),
    lunge: { D: 0.6, rootMotion: true, v: 5, fade: 0.05, k: [
      { t: 0, p: { hip: [0, -0.15, 0], pel: [15, 0, 0], sp: [20, 0, 0], hd: [-15, 0, 0], fR: [-0.14, -0.2, -10, 0, 0], fL: [0.14, 0.15, 10, 0, 0], aR: { d: [-0.4, -0.5, -0.4], e: 70 }, aL: { d: [0.4, -0.5, -0.4], e: 70 }, wR: W.trail, gR: 0.6, gL: 0.6 } },
      { t: 0.2, ease: snap, p: { hip: [0, -0.3, 0.35], pel: [30, 0, 0], sp: [38, 0, 0], hd: [-30, 0, 0], fR: [-0.14, -0.6, -10, 30, 0.05], fL: [0.15, 0.55, 10, 0, 0], aR: { d: [-0.25, 0.1, 1], e: 15 }, aL: { d: [0.25, 0.2, 1], e: 20 }, wR: W.trail, gR: 0.3, gL: 0.3, glow: 2 } },
      { t: 0.6, p: { hip: [0, -0.22, 0.3], pel: [22, 0, 0], sp: [28, 0, 0], hd: [-20, 0, 0], fR: [-0.14, -0.45, -10, 0, 0], fL: [0.15, 0.5, 10, 0, 0], aR: { d: [-0.3, -0.4, 0.8], e: 40 }, aL: { d: [0.3, -0.3, 0.8], e: 45 }, wR: W.trail, gR: 0.7, gL: 0.7, glow: 1 } }] },
    // struck: the trunk whipped back, a real step back to catch the weight, thrown forward past upright as it's caught, back into the stance
    stagger: { D: 0.85, fade: 0.03, lag: [0, 0.01, 0.025], steps: [{ foot: back, t0: 0.08, t1: 0.24, h: 0.1, toe: -15 }, { foot: front, t0: 0.18, t1: 0.32, h: 0.05 }, { foot: back, t0: 0.5, t1: 0.68, h: 0.08 }, { foot: front, t0: 0.56, t1: 0.7, h: 0.05 }], k: [
      { t: 0, p: S },
      { t: 0.06, ease: snap, p: st({ hip: [0.03, -0.1, -0.12], pel: [-16, S.pel[1] - 14, 6], sp: [-26, S.sp[1] + 14, 10], hd: [28, S.hd[1] + 12, 10], cl: [14, 8], wR: { ...S.wR, to: [-0.75, -0.25, -0.15], r: 0.9, b: [-0.55, 0.35, -0.75], e: [0, 1, 0] }, two: 0, aL: { d: [0.85, 0.15, -0.3], e: 30 }, gL: 0, glow: 2.4 }) },
      { t: 0.24, ease: fast, p: st({ hip: [0.01, -0.22, -0.3], pel: [2, S.pel[1] - 6, 2], sp: [-6, S.sp[1] + 6, 4], hd: [8, S.hd[1] + 4, 0], [back]: mv(B, -0.36), [front]: mv(F, -0.12), wR: { ...S.wR, to: [-0.55, -0.6, 0.1], r: 0.86 }, two: 0.2, aL: { d: [0.6, -0.4, 0.2], e: 40 }, glow: 1.5 }) },
      { t: 0.38, ease: sm, p: st({ hip: [0, -0.27, -0.24], pel: [16, S.pel[1], 0], sp: [26, S.sp[1] - 4, 0], hd: [-16, S.hd[1], 0], [back]: mv(B, -0.36), [front]: mv(F, -0.12), two: 0.8, glow: 1.2 }) },
      { t: 0.5, ease: sm, p: st({ hip: [0, -0.22, -0.2], pel: [12, S.pel[1], 0], sp: [18, S.sp[1], 0], [back]: mv(B, -0.36), [front]: mv(F, -0.12), two: 1, glow: 1 }) },
      { t: 0.85, ease: sm, p: S }] },
    // knocked down: whipped back off the feet, down on the back, a beat, rolled up onto a knee and up
    knockdown: { D: 1.6, fade: 0.03, k: [
      { t: 0, p: S },
      { t: 0.07, ease: snap, p: st({ hip: [0, -0.16, -0.16], pel: [-24, S.pel[1] * 0.5, 4], sp: [-30, S.sp[1] * 0.5, 8], hd: [30, 0, 6], wR: W.air, two: 0, aL: { d: [0.9, 0.3, -0.1], e: 25 }, cl: [16, 12], glow: 2.6 }) },
      { t: 0.3, ease: slow, p: { hip: [0, -0.52, -0.42], pel: [-48, 0, 0], sp: [-14, 0, 0], hd: [26, 0, 0], fR: [-0.16, 0.3, -15, -10, 0.12], fL: [0.17, 0.15, 15, -10, 0.2], wR: W.air, two: 0, aL: { d: [0.85, -0.2, -0.4], e: 20 }, glow: 1.8 } },
      { t: 0.46, ease: fast, p: { hip: [0, -0.76, -0.5], pel: [-72, 0, 0], sp: [-12, 0, 0], hd: [34, 0, 0], fR: [-0.16, 0.5, -15, -30, 0], fL: [0.18, 0.4, 20, -30, 0.06], wR: W.down, two: 0, aL: { d: [0.75, -0.6, -0.2], e: 10 }, gL: 0.1, glow: 1.4 } },
      { t: 0.8, ease: sm, p: { hip: [0, -0.74, -0.48], pel: [-66, 0, 0], sp: [-10, 0, 0], hd: [28, 0, 0], fR: [-0.16, 0.48, -15, -25, 0], fL: [0.18, 0.3, 20, -20, 0.1], wR: W.down, two: 0, aL: { d: [0.7, -0.65, -0.1], e: 14 }, gL: 0.1, glow: 1.2 } },
      { t: 1.08, ease: sm, p: { hip: [0, -0.58, 0.02], pel: [32, S.pel[1] * 0.4, 0], sp: [34, S.sp[1] * 0.3, 0], hd: [-24, 0, 0], fR: [-0.15, 0.36, -10, 0, 0], fL: [0.16, -0.42, 15, 40, 0], wR: W.heavy, two: 0, aL: { d: [0.25, -0.9, 0.45], e: 5 }, gL: 0.1, glow: 1.6 } },
      { t: 1.6, ease: sm, p: S }] },
  };
}

// ── wave 3 (2026-11-28): every move each hero has under the slice, its own clip (js/clubslice.js clubPick names them) ──
// the weapon's carries and guards, for the shared clips: W.run trailed, W.air out to the side, W.guard the parry's ready, pL/pR/pH a deflect
// to that side (k: where the blow pushes it), W.heavy beside a knee, W.down laid by a body on the floor
const WV = {
  run: VEE.run.f(0).wR, walk: { to: [-0.35, -0.8, 0.2], r: 0.88, b: [-0.3, -0.22, 0.9], e: [0, -1, 0] }, air: { to: [-0.65, -0.3, -0.05], r: 0.9, b: [-0.6, -0.05, -0.8], e: [0, -1, 0] },
  slide: { to: [-0.6, -0.5, -0.2], r: 0.9, b: [-0.4, 0.05, -0.9], e: [0, -1, 0] }, heavy: { to: [-0.75, -0.35, 0.2], r: 0.92, b: [-0.7, -0.05, 0.7], e: [0, -1, 0] },
  down: { to: [-0.85, -0.2, 0.1], r: 0.9, b: [-0.4, 0.15, 0.9], e: [0, 1, 0] }, trail: { to: [-0.4, -0.8, -0.2], r: 0.9, b: [-0.2, -0.4, -1], e: [0, -1, 0] },
  guard: { hip: [0, -0.26, -0.04], pel: [14, 10, 0], sp: [18, -4, 4], hd: [-12, -2, 0], wR: { to: [0.28, -0.38, 0.7], r: 0.66, b: [-0.8, 0.45, 0.38], e: [0.1, 0.25, 1] }, cl: [8, 8], two: 1 },
  pL: { pel: [14, 30, 0], sp: [18, 18, 0], hd: [-12, -20, 0], wR: { to: [0.45, -0.2, 0.75], r: 0.72, b: [0.2, 0.95, 0.15], e: [1, 0, 0.3] } },
  kL: { hip: [0.04, -0.3, -0.1], sp: [12, 24, -6], wR: { to: [0.5, -0.25, 0.6], r: 0.68, b: [0.35, 0.9, 0], e: [1, 0, 0.3] } },
  pR: { pel: [14, -10, 0], sp: [18, -26, 0], hd: [-12, 20, 0], wR: { to: [-0.4, -0.15, 0.75], r: 0.72, b: [-0.2, 0.95, 0.15], e: [-1, 0, 0.3] } },
  kR: { hip: [-0.04, -0.3, -0.1], sp: [12, -32, 6], wR: { to: [-0.45, -0.2, 0.6], r: 0.68, b: [-0.35, 0.9, 0], e: [-1, 0, 0.3] } },
  pH: { hip: [0, -0.32, -0.02], pel: [8, 8, 0], sp: [4, -4, 0], hd: [4, 0, 0], wR: { to: [-0.1, 0.75, 0.55], r: 0.78, b: [1, 0.08, 0.2], e: [0, 1, 0.1] }, cl: [16, 16] },
  kH: { hip: [0, -0.4, -0.08], sp: [10, -4, 0], wR: { to: [-0.1, 0.65, 0.5], r: 0.72, b: [1, -0.05, 0.2], e: [0, 1, 0.1] } },
};
const WC = {
  run: CLYDE.run.f(0).wR, walk: { to: [-0.3, -0.85, -0.1], r: 0.9, b: [-0.12, -0.35, -1], e: [0, 1, 0] }, air: { to: [-0.55, -0.55, -0.1], r: 0.9, b: [-0.4, -0.25, -0.88], e: [0, 1, 0] },
  slide: { to: [-0.2, -0.8, 0.3], r: 0.82, b: [0.05, -0.15, 1], e: [0, 1, 0] }, slideTwo: 1, twoAt: 'rail', heavy: { to: [-0.75, -0.4, 0.1], r: 0.9, b: [-0.6, -0.12, 0.78], e: [0, 1, 0] },
  down: { to: [-0.85, -0.2, 0.1], r: 0.9, b: [-0.3, 0.1, 0.95], e: [1, 0, 0] }, trail: { to: [-0.35, -0.85, -0.1], r: 0.88, b: [-0.15, -0.5, -1], e: [0, 1, 0] },
  guard: { hip: [0, -0.36, -0.1], pel: [13, -12, 0], sp: [17, 6, 0], hd: [-13, 8, 0], fR: [-0.25, -0.32, -20, 0, 0], wR: { to: [0.1, -0.3, 1], r: 0.68, b: [0.05, -0.8, 0.55], e: [1, 0, 0] }, cl: [12, 12], two: 1 },
  pL: { pel: [13, 10, 0], sp: [16, 22, 0], wR: { to: [0.4, -0.3, 0.85], r: 0.72, b: [0.25, -0.75, 0.5], e: [1, 0, -0.3] } },
  kL: { hip: [0.05, -0.4, -0.12], wR: { to: [0.45, -0.35, 0.75], r: 0.68, b: [0.3, -0.75, 0.45], e: [1, 0, -0.3] } },
  pR: { pel: [13, -34, 0], sp: [16, -16, 0], wR: { to: [-0.35, -0.3, 0.85], r: 0.72, b: [-0.25, -0.75, 0.5], e: [-1, 0, -0.3] } },
  kR: { hip: [-0.05, -0.4, -0.12], wR: { to: [-0.4, -0.35, 0.75], r: 0.68, b: [-0.3, -0.75, 0.45], e: [-1, 0, -0.3] } },
  pH: { hip: [0, -0.42, -0.04], pel: [8, -10, 0], sp: [2, 4, 0], hd: [6, 0, 0], wR: { to: [-0.15, 0.7, 0.45], r: 0.78, b: [1, 0.1, 0.15], e: [0, 1, 0] }, cl: [18, 18] },
  kH: { hip: [0, -0.5, -0.1], wR: { to: [-0.15, 0.6, 0.42], r: 0.72, b: [1, 0, 0.15], e: [0, 1, 0] } },
};

// Vee: the four-cut string (the wide diagonal, the reversed rising cut, the spinning cross-cut, the lunging finisher), the held draw and
// its guard-breaking cleave, two cuts in the air, the hang (held through a switch: poised overhead, the seams bright), the dive's landing,
// the Long Cutter Flash (the Counter: drawn back, then through)
const A1END = pz(VS, { hip: [0.02, -0.22, 0.1], pel: [14, 34, 0], sp: [14, 10, 0], hd: [-10, -30, 0], fR: [-0.15, 0.4, -5, 0, 0], wR: { to: [0.55, -0.62, 0.6], r: 0.82, b: [0.6, -0.4, 0.75], e: [0, -1, 0] }, glow: 1.1 });
const A2END = pz(VS, { hip: [-0.02, -0.12, 0.08], pel: [2, -30, 0], sp: [0, -20, 0], hd: [0, 35, 0], fR: [-0.15, 0.36, -5, 0, 0], wR: { to: [-0.45, 0.3, 0.7], r: 0.84, b: [-0.5, 0.65, 0.35], e: [-0.3, -0.2, -0.9] }, cl: [10, 4], glow: 1.1 });
const TUCK = { fR: [-0.13, 0.1, -10, 35, 0.4], fL: [0.14, -0.15, 10, 30, 0.28] };
const VCH = (t) => { const b = Math.sin(t / 1.0 * 2 * Math.PI);
  return { hip: [0, -0.34 + b * 0.008, -0.06], pel: [16, -40, 0], sp: [20 + b, -30, 0], hd: [-14, 40, 0], fR: [-0.17, 0.3, -10, 0, 0], fL: [0.24, -0.32, 40, 0, 0], wR: { to: [-0.5, -0.7, -0.45], r: 0.88, b: [-0.25, -0.15, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.3, -0.2, 0.9], e: 40 }, gL: 0.5, cl: [10, 4], glow: 2.2 + 0.6 * b }; };
const HANG = (t) => { const b = Math.sin(t / 1.6 * 2 * Math.PI);
  return { hip: [0, 0.1 + 0.03 * b, 0], pel: [-6, 0, 0], sp: [-12 + 2 * b, 0, 0], hd: [10, 0, 0], fR: [-0.13, 0.05, -10, 40, 0.5], fL: [0.15, -0.14, 10, 35, 0.32 + 0.02 * b], wR: { to: [-0.15, 0.95, -0.1], r: 0.88, b: [0, 0.55, -1], e: [0, 0.9, 0.45] }, two: 1, cl: [16, 16], glow: 2.6 + 0.5 * b }; };
const VEE2 = {
  attack4: VEE.attack3,
  // the wide diagonal: up over her right shoulder, then down through the front to low on her left, the hips unwinding first
  attack1: { D: 0.62, fade: 0.06, lag: WHIP, steps: [{ foot: 'fR', t0: 0.12, t1: 0.23, h: 0.09, toe: -10 }], k: [
    { t: 0, p: VS },
    { t: 0.13, ease: slow, p: pz(VS, { hip: [-0.03, -0.16, -0.06], pel: [4, -38, 0], sp: [0, -30, 0], hd: [-4, 42, 0], wR: flat(-120, 40, 1, [-0.75, 0.35, -0.05], 0.85), cl: [14, 4], glow: 1.4 }) },
    { t: 0.23, ease: snap, p: pz(VS, { hip: [0.02, -0.3, 0.14], pel: [18, 20, 0], sp: [20, 10, 0], hd: [-14, -20, 0], fR: [-0.15, 0.44, -5, 0, 0], wR: { to: [0.02, -0.3, 1], r: 0.92, b: [0, -0.14, 1], e: [0.7, -0.7, 0] }, glow: 2.8 }) },
    { t: 0.31, ease: fast, p: pz(VS, { hip: [0.04, -0.34, 0.12], pel: [20, 46, 0], sp: [24, 30, 0], hd: [-16, -50, 0], fR: [-0.15, 0.42, -5, 0, 0], wR: { to: [0.85, -0.65, 0.25], r: 0.86, b: [0.75, -0.3, 0.3], e: [0.3, -0.9, -0.6] }, glow: 1.8 }) },
    { t: 0.62, ease: sm, p: A1END }] },
  // the spinning cross-cut: coiled, then the blade out flat at full reach in one hand while the whole body turns once (the game turns it:
  // clubslice.js vC3's spin), the off hand flung wide for balance; it comes round to where the finisher starts
  attack3: { D: 0.78, fade: 0.05, lag: WHIP, k: [
    { t: 0, p: A2END },
    { t: 0.12, ease: slow, p: pz(VS, { hip: [-0.02, -0.3, 0], pel: [14, -45, 0], sp: [16, -35, 0], hd: [-10, 40, 0], fR: [-0.15, 0.3, -5, 0, 0], wR: flat(-150, 4, 1, [-0.8, -0.25, -0.3], 0.88), cl: [10, 4], glow: 1.6 }) },
    { t: 0.16, ease: snap, p: pz(VS, { hip: [0, -0.34, 0.02], pel: [16, -10, 0], sp: [14, -8, 0], hd: [-10, 10, 0], fR: [-0.15, 0.3, -5, 0, 0], wR: flat(-85, -4, 1, [-0.95, -0.2, 0.15], 0.93), two: 0, aL: { d: [0.9, 0.1, 0.1], e: 15 }, gL: 0.2, glow: 3 }) },
    { t: 0.34, ease: sm, p: pz(VS, { hip: [0, -0.36, 0.04], pel: [18, -4, 0], sp: [16, -4, 0], hd: [-12, 6, 0], fR: [-0.15, 0.32, -5, 0, 0], wR: flat(-75, -6, 1, [-0.95, -0.22, 0.25], 0.93), two: 0, aL: { d: [0.9, 0.05, 0.2], e: 15 }, gL: 0.2, glow: 2.6 }) },
    { t: 0.44, ease: fast, p: pz(VS, { hip: [0.02, -0.3, 0.08], pel: [16, 30, 0], sp: [16, 24, 0], hd: [-10, -30, 0], fR: [-0.15, 0.36, -5, 0, 0], wR: flat(60, -12, 1, [0.6, -0.4, 0.75], 0.88), two: 0.5, glow: 1.8 }) },
    { t: 0.78, ease: sm, p: A2END }] },
  charge: { D: 1.0, loop: true, f: VCH },
  // the draw-cut let go: from the drawn crouch, round through the front at full reach (through a guard), the front foot driven far ahead
  chargeCut: { D: 0.7, fade: 0.04, lag: [0.02, 0.008, -0.008], k: [
    { t: 0, p: VCH(0) },
    { t: 0.04, ease: snap, p: pz(VS, { hip: [0, -0.38, 0.06], pel: [18, -20, 0], sp: [20, -16, 0], hd: [-14, 20, 0], fR: [-0.15, 0.45, -5, 0, 0], wR: flat(-70, -4, 1, [-0.8, -0.3, 0.4], 0.92), two: 0, aL: { d: [0.5, -0.2, 0.6], e: 30 }, glow: 3.2 }) },
    { t: 0.08, ease: fast, p: pz(VS, { hip: [0.02, -0.4, 0.2], pel: [20, 10, 0], sp: [22, 6, 0], hd: [-16, -8, 0], fR: [-0.15, 0.6, -5, 0, 0], fL: [0.22, -0.34, 35, 20, 0], wR: flat(10, -6, 1, [0.05, -0.3, 1], 0.94), two: 0, aL: { d: [0.7, -0.4, -0.2], e: 30 }, glow: 3.8 }) },
    { t: 0.14, ease: fast, p: pz(VS, { hip: [0.03, -0.38, 0.22], pel: [20, 34, 0], sp: [20, 24, 0], hd: [-14, -36, 0], fR: [-0.15, 0.62, -5, 0, 0], fL: [0.22, -0.34, 35, 25, 0], wR: flat(80, -8, 1, [0.85, -0.3, 0.4], 0.9), two: 0, aL: { d: [0.7, -0.5, -0.5], e: 30 }, glow: 3 }) },
    { t: 0.7, ease: sm, p: A1END }] },
  // in the air: down through the front from over her right shoulder, then back up across it, the legs tucked under her
  airSlash1: { D: 0.5, fade: 0.05, lag: [0.02, 0.008, -0.01], k: [
    { t: 0, p: { hip: [0, 0.02, 0], pel: [0, -20, 0], sp: [-8, -20, 0], hd: [4, 25, 0], ...TUCK, wR: flat(-110, 45, 1, [-0.7, 0.5, 0], 0.86), two: 1, cl: [14, 6], glow: 1.6 } },
    { t: 0.1, ease: snap, p: { hip: [0, 0, 0.05], pel: [20, 10, 0], sp: [28, 10, 0], hd: [-20, -10, 0], fR: [-0.13, 0.2, -10, 40, 0.42], fL: [0.14, -0.1, 10, 35, 0.3], wR: { to: [0, -0.25, 1], r: 0.92, b: [0, -0.2, 1], e: [0.7, -0.7, 0] }, two: 1, glow: 2.8 } },
    { t: 0.18, ease: fast, p: { hip: [0, 0, 0.05], pel: [24, 36, 0], sp: [30, 28, 0], hd: [-20, -36, 0], ...TUCK, wR: { to: [0.8, -0.65, 0.3], r: 0.86, b: [0.7, -0.45, 0.3], e: [0.3, -0.9, -0.6] }, two: 1, glow: 1.8 } },
    { t: 0.5, ease: sm, p: { hip: [0, 0.04, 0], pel: [12, 24, 0], sp: [14, 14, 0], hd: [-10, -24, 0], ...TUCK, wR: { to: [0.6, -0.55, 0.5], r: 0.84, b: [0.6, -0.3, 0.7], e: [0, -1, 0] }, two: 1, glow: 1.2 } }] },
  airSlash2: { D: 0.55, fade: 0.04, lag: [0.02, 0.008, -0.01], k: [
    { t: 0, p: { hip: [0, 0.04, 0], pel: [12, 24, 0], sp: [14, 14, 0], hd: [-10, -24, 0], ...TUCK, wR: { to: [0.6, -0.55, 0.5], r: 0.84, b: [0.6, -0.3, 0.7], e: [0, -1, 0] }, two: 1, glow: 1.4 } },
    { t: 0.1, ease: snap, p: { hip: [0, 0.06, 0.04], pel: [-4, -18, 0], sp: [-6, -14, 0], hd: [4, 20, 0], fR: [-0.13, 0.05, -10, 35, 0.48], fL: [0.14, -0.2, 10, 30, 0.22], wR: { to: [0, 0, 1], r: 0.92, b: [0, 0.3, 1], e: [-0.85, 0.5, 0] }, two: 1, glow: 2.9 } },
    { t: 0.2, ease: fast, p: { hip: [0, 0.08, 0], pel: [-10, -40, 0], sp: [-14, -30, 0], hd: [8, 44, 0], ...TUCK, wR: { to: [-0.5, 0.6, 0.5], r: 0.86, b: [-0.6, 0.75, -0.25], e: [-0.4, -0.1, -0.9] }, two: 1, cl: [14, 6], glow: 2 } },
    { t: 0.55, ease: sm, p: { hip: [0, 0.06, 0], pel: [6, -10, 0], sp: [2, -6, 0], hd: [-4, 10, 0], ...TUCK, wR: WV.air, two: 0, aL: { d: [0.75, 0.1, 0.25], e: 40 }, glow: 1.3 } }] },
  hang: { D: 1.6, loop: true, f: HANG },
  // up off the knee the dive left her on, the blade drawn back up into the stance
  diveLand: { D: 0.6, fade: 0.03, k: [
    { t: 0, p: VEE.air.k[5].p },
    { t: 0.2, ease: sm, p: { ...VEE.air.k[5].p, hip: [0, -0.36, 0.28], glow: 2 } },
    { t: 0.6, ease: sm, p: VS }] },
  // the Flash: drawn back low behind her, the seams at their brightest; then through, and held there (zanshin), and up
  flash: { D: 1.0, fade: 0.04, k: [
    { t: 0, p: VS },
    { t: 0.12, ease: slow, p: { hip: [0, -0.42, -0.08], pel: [22, -45, 0], sp: [26, -34, 0], hd: [-20, 44, 0], fR: [-0.17, 0.34, -10, 0, 0], fL: [0.24, -0.36, 40, 10, 0], wR: { to: [-0.5, -0.75, -0.4], r: 0.88, b: [-0.25, -0.2, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.3, -0.3, 0.9], e: 30 }, gL: 0.4, cl: [12, 4], glow: 4 } },
    { t: 0.14, p: { hip: [0, -0.44, -0.09], pel: [22, -46, 0], sp: [27, -35, 0], hd: [-20, 45, 0], fR: [-0.17, 0.34, -10, 0, 0], fL: [0.24, -0.36, 40, 10, 0], wR: { to: [-0.5, -0.75, -0.4], r: 0.88, b: [-0.25, -0.2, -1], e: [0, -1, 0] }, two: 0, aL: { d: [0.3, -0.3, 0.9], e: 30 }, gL: 0.4, cl: [12, 4], glow: 4.5 } },
    { t: 0.155, ease: snap, p: { hip: [0, -0.46, 0.15], pel: [26, -5, 0], sp: [30, -4, 0], hd: [-22, 0, 0], fR: [-0.15, 0.55, -5, 0, 0], fL: [0.22, -0.4, 35, 20, 0], wR: flat(-10, -6, 1, [0, -0.3, 1], 0.94), two: 0, aL: { d: [0.6, -0.4, 0.2], e: 30 }, glow: 4.5 } },
    { t: 0.18, ease: fast, p: { hip: [0.02, -0.48, 0.3], pel: [30, 40, 0], sp: [34, 30, 0], hd: [-26, -42, 0], fR: [-0.15, 0.72, -5, 0, 0], fL: [0.22, -0.4, 35, 35, 0], wR: flat(110, -10, 1, [0.9, -0.35, 0.2], 0.92), two: 0, aL: { d: [0.75, -0.4, -0.5], e: 20 }, glow: 4.5 } },
    { t: 0.55, ease: sm, p: { hip: [0.02, -0.46, 0.28], pel: [28, 38, 0], sp: [30, 28, 0], hd: [-24, -40, 0], fR: [-0.15, 0.72, -5, 0, 0], fL: [0.22, -0.4, 35, 30, 0], wR: flat(115, -12, 1, [0.9, -0.38, 0.15], 0.92), two: 0, aL: { d: [0.75, -0.45, -0.5], e: 22 }, glow: 2.2 } },
    { t: 1.0, ease: sm, p: VS }] },
};

// Clyde: the ram in three (gathered and driven off, the drive (a loop), the slab shoved through at the end), the blast out of a slide and
// in the air, the hook thrown and reeled, the meteor's fall and its landing, the Concussive Breach (the Counter: hauled up and back, then
// driven into them), the brace (held through a switch: side-on behind the slab, the seams bright)
const RAMF = CLYDE.ram.f, AIRK = CLYDE.air.k.map((k) => k.p);
const BRACE = (t) => { const b = Math.sin(t / 1.3 * 2 * Math.PI);
  return { hip: [0, -0.32 + 0.01 * b, -0.04], pel: [16, -46, 0], sp: [18 + b, -20, 0], hd: [-14, 56, 0], fR: [-0.26, -0.44, -35, 0, 0], fL: [0.24, 0.32, 10, 0, 0], wR: AIM, two: 1, cl: [4, 10], glow: 2.4 + 0.5 * b }; };
const HOOKOUT = { ...CS, pel: [10, 10, 0], sp: [12, 26, 0], hd: [-8, -14, 0], fL: [0.22, 0.4, 15, 0, 0], wR: { to: [-0.4, -0.75, -0.1], r: 0.88, b: [-0.2, -0.4, -0.9], e: [0, 1, 0] }, two: 0, aL: { d: [0.15, 0.15, 1], e: 4 }, gL: 0.9, cl: [4, 14], glow: 1.8 };
const AIRAIM = { hip: [0, 0.04, 0], pel: [6, -40, 0], sp: [4, -18, 0], hd: [-4, 50, 0], ...TUCK, wR: AIM, two: 1, cl: [4, 10], glow: 1.6 };
const CLYDE2 = {
  parryHeavy: CLYDE.parry,
  ramIn: { D: 0.3, fade: 0.06, twoAt: 'rail', f: (t) => RAMF(t) },
  ram: { D: 0.44, loop: true, twoAt: 'rail', rootMotion: true, v: 5, f: (t) => RAMF(0.64 + t) },
  ramOut: { D: 0.62, fade: 0.04, twoAt: 'rail', k: [
    { t: 0, p: RAMF(0.64) },
    { t: 0.1, ease: snap, p: { hip: [0, -0.48, 0.36], pel: [36, -30, 0], sp: [42, -12, 0], hd: [-34, 40, 0], fR: [-0.24, -0.55, -25, 30, 0.02], fL: [0.22, 0.62, 15, 0, 0], wR: { ...AIM, to: [-0.15, -0.6, 0.6], r: 0.92, b: [0.06, -0.1, 1] }, two: 1, cl: [4, 12], glow: 3.4 } },
    { t: 0.22, ease: fast, p: { hip: [0, -0.44, 0.3], pel: [32, -34, 0], sp: [36, -14, 0], hd: [-30, 44, 0], fR: [-0.24, -0.5, -25, 20, 0.02], fL: [0.22, 0.6, 15, 0, 0], wR: { ...AIM, to: [-0.18, -0.65, 0.5], r: 0.9, b: [0.06, -0.06, 1] }, two: 1, glow: 2.2 } },
    { t: 0.62, ease: sm, p: CS }] },
  blastSlide: { D: 0.6, fade: 0.04, twoAt: 'rail', k: [
    { t: 0, p: { hip: [0, -0.5, -0.06], pel: [-6, -30, 0], sp: [-4, -14, 0], hd: [6, 40, 0], fR: [-0.14, 0.62, -10, -25, 0.05], fL: [0.16, -0.12, 25, 40, 0], wR: AIM, two: 1, glow: 1.8 } },
    { t: 0.04, ease: snap, p: { hip: [0, -0.44, -0.2], pel: [-14, -34, 0], sp: [-16, -18, 0], hd: [10, 44, 0], fR: [-0.14, 0.66, -10, -30, 0.12], fL: [0.16, -0.05, 25, 30, 0.08], wR: { ...AIM, to: [-0.28, -0.5, 0.05], r: 0.72, b: [0.06, 0.5, 1] }, two: 1, glow: 3.6 } },
    { t: 0.22, ease: fast, p: { hip: [0, -0.2, -0.1], pel: [0, -30, 0], sp: [-4, -16, 0], hd: [0, 40, 0], fR: [-0.15, 0.25, -10, 30, 0.25], fL: [0.16, -0.15, 15, 30, 0.35], wR: { ...AIM, to: [-0.26, -0.6, 0.12], r: 0.76, b: [0.06, 0.25, 1] }, two: 1, glow: 2.2 } },
    { t: 0.6, ease: sm, p: AIRAIM }] },
  blastAir: { D: 0.55, fade: 0.04, twoAt: 'rail', k: [
    { t: 0, p: AIRAIM },
    { t: 0.04, ease: snap, p: { ...AIRAIM, hip: [0, 0.1, -0.12], pel: [-14, -44, 0], sp: [-22, -22, 0], hd: [12, 54, 0], fR: [-0.13, 0.3, -10, 20, 0.3], fL: [0.14, 0.2, 10, 20, 0.45], wR: { ...AIM, to: [-0.28, -0.45, 0.05], r: 0.72, b: [0.06, 0.6, 1] }, glow: 3.6 } },
    { t: 0.2, ease: fast, p: { ...AIRAIM, pel: [-4, -42, 0], sp: [-8, -20, 0], wR: { ...AIM, to: [-0.25, -0.6, 0.15], r: 0.76, b: [0.06, 0.25, 1] }, glow: 2.2 } },
    { t: 0.55, ease: sm, p: AIRAIM }] },
  hookFire: { D: 0.42, fade: 0.04, k: [
    { t: 0, p: CS },
    { t: 0.06, ease: snap, p: HOOKOUT },
    { t: 0.42, ease: sm, p: { ...HOOKOUT, aL: { d: [0.15, 0.12, 1], e: 8 }, glow: 1.5 } }] },
  hookReel: { D: 0.5, fade: 0.04, k: [
    { t: 0, p: HOOKOUT },
    { t: 0.1, ease: snap, p: { ...CS, hip: [0, -0.26, -0.12], pel: [4, -24, 0], sp: [-6, -20, 0], hd: [0, 24, 0], fL: [0.22, 0.3, 15, 0, 0], wR: { to: [-0.15, -0.7, 0.4], r: 0.82, b: [0.05, -0.2, 1], e: [0, 1, 0] }, two: 0, aL: { d: [0.6, -0.3, -0.5], e: 110 }, gL: 1, cl: [4, 16], glow: 2.4 } },
    { t: 0.5, ease: sm, p: { ...BRACE(0), glow: 1.6 } }] },
  meteor: { D: 0.45, fade: 0.05, k: [{ t: 0, p: AIRK[2] }, { t: 0.45, ease: sm, p: AIRK[3] }] },
  meteorLand: { D: 0.9, fade: 0.03, k: [{ t: 0, p: AIRK[4] }, { t: 0.35, ease: sm, p: AIRK[5] }, { t: 0.9, ease: sm, p: CS }] },
  breach: { D: 1.1, fade: 0.04, twoAt: 'rail', k: [
    { t: 0, p: CS },
    { t: 0.14, ease: slow, p: { hip: [0, -0.46, -0.12], pel: [20, -50, 0], sp: [16, -26, 0], hd: [-14, 58, 0], fR: [-0.28, -0.5, -35, 0, 0], fL: [0.26, 0.36, 10, 0, 0], wR: { ...AIM, to: [-0.3, -0.4, -0.05], r: 0.72, b: [0.05, 0.55, 0.8] }, two: 1, cl: [10, 18], glow: 4 } },
    { t: 0.16, p: { hip: [0, -0.48, -0.13], pel: [20, -51, 0], sp: [17, -27, 0], hd: [-14, 58, 0], fR: [-0.28, -0.5, -35, 0, 0], fL: [0.26, 0.36, 10, 0, 0], wR: { ...AIM, to: [-0.3, -0.4, -0.05], r: 0.72, b: [0.05, 0.55, 0.8] }, two: 1, cl: [10, 18], glow: 4.5 } },
    { t: 0.19, ease: snap, p: { hip: [0, -0.56, 0.2], pel: [34, -40, 0], sp: [38, -16, 0], hd: [-30, 50, 0], fR: [-0.28, -0.6, -35, 30, 0], fL: [0.26, 0.56, 10, 0, 0], wR: { ...AIM, to: [-0.2, -0.7, 0.55], r: 0.9, b: [0.06, -0.25, 1] }, two: 1, glow: 4.5 } },
    { t: 0.3, ease: fast, p: { hip: [0, -0.42, -0.1], pel: [16, -46, 0], sp: [8, -20, 0], hd: [-8, 56, 0], fR: [-0.28, -0.6, -35, 0, 0], fL: [0.26, 0.5, 10, 0, 0], wR: { ...AIM, to: [-0.28, -0.55, 0.1], r: 0.75, b: [0.06, 0.4, 1] }, two: 1, glow: 3 } },
    { t: 1.1, ease: sm, p: CS }] },
  brace: { D: 1.3, loop: true, twoAt: 'rail', f: BRACE },
};
const VEE_ALL = { ...VEE, ...VEE2, parryHeavy: VEE.parry }, CLYDE_ALL = { ...CLYDE, ...CLYDE2 };

// ── baked ──
function bake(hero, set) {
  const K = skeleton(hero), bones = K.keyed, bi = bones.map((n) => K.ix[n]), out = { v: 1, hero, fps: FPS, bones, clips: {} };
  const b64 = (A) => Buffer.from(A.buffer, A.byteOffset, A.byteLength).toString('base64'), r2 = (x) => Math.round(x * 100) / 100;
  for (const [name, c] of Object.entries(set)) { if (!c) continue;
    const n = Math.max(2, Math.round(c.D * FPS) + (c.loop ? 0 : 1)), q = new Int16Array(n * bones.length * 4), hip = new Float32Array(n * 3), root = new Float32Array(n * 3), ch = { gripR: [], gripL: [], two: [], glow: [] };
    const hand = c.k ? null : null; let prevQ = null;
    for (let f = 0; f < n; f++) { const t = Math.min(c.D, f / FPS), p = poseAt(c, t); const { E, hip: h } = solve(K, p);
      bi.forEach((b, j) => { const e = E[b] || new Q(), o = (f * bones.length + j) * 4; let s = 1; if (prevQ) { const pq = prevQ[j]; if (pq && pq.x * e.x + pq.y * e.y + pq.z * e.z + pq.w * e.w < 0) s = -1; } q[o] = Math.round(e.x * s * 32767); q[o + 1] = Math.round(e.y * s * 32767); q[o + 2] = Math.round(e.z * s * 32767); q[o + 3] = Math.round(e.w * s * 32767); });
      prevQ = bi.map((b, j) => { const o = (f * bones.length + j) * 4; return { x: q[o], y: q[o + 1], z: q[o + 2], w: q[o + 3] }; });
      hip.set([h.x, h.y, h.z], f * 3); root.set([0, (c.travel ? c.travel(t) : (c.v || 0) * t) * K.k, 0], f * 3);
      ch.gripR.push(r2(p.gR == null ? 0.25 : p.gR)); ch.gripL.push(r2(p.gL == null ? 0.25 : p.gL)); ch.two.push(r2(p.two || 0)); ch.glow.push(r2(p.glow == null ? 1 : p.glow)); }
    out.clips[name] = { n, loop: !!c.loop, rootMotion: !!c.rootMotion, fade: c.fade, twoAt: c.twoAt, q: b64(q), hip: b64(hip), root: b64(root), ...ch };
  }
  const file = path.join(ROOT, 'models', 'clips', 'club.' + hero + '.json'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
  console.log('floor guard: blade tips lifted out of the floor in', K.guarded || 0, 'frames');
  console.log('wrote', path.relative(ROOT, file), Object.keys(out.clips).join(' '), (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
}
export { skeleton, solve, poseAt, keys, mix, bake, pz, flat, runPose, stride, sm, fast, snap, slow, clamp, lerp, WHIP };
if (process.argv[1] && url.pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) { // (run, not imported)
  const heroes = process.argv.slice(2).length ? process.argv.slice(2) : ['vee', 'clyde'];
  for (const h of heroes) bake(h, h === 'vee' ? { ...VEE_ALL, ...shared(VS, WV) } : { ...CLYDE_ALL, ...shared(CS, WC) });
}
