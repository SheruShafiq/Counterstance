// The suits' one skin in motion (2026-10-06, after the critic's survey that found the hips wrung in every somersault, which frozen poses
// never showed: skin-folds.js holds each pose with the flip off). Real play at 60 fps, the fingerprint's segments and more (the double
// jump, the air wheel, the Counter gathers, a sprint into a slide), and each frame measured on the skin as it lies:
//   folds: triangles facing against the normals at their own corners (folded over their neighbours), at a junction (a corner that
//   blends parts) or not (inside a bent elbow or knee, as the tubes fold); pinch / stretch: junction triangles under 20% or over 4x
//   their area in the bind; apart: the most two parts a vertex blends are turned apart (180° has no shortest way: the blend pops);
//   flips: a vertex's blended turn changing hemisphere between two frames; pop: the largest jump of a junction vertex's offset from its
//   main ring, in that ring's own frame (so the body's own move isn't counted), with the joints' largest move that frame beside it;
//   twist: a limb's first ring turned about its own axis against its parent's swing (the frames ride the parent: about 0).
//   node dev/tools/run.mjs dev/scenarios/skin-motion.js --arg hero=vee|clyde [--arg segs=double-jump,counter] [--arg top=8]
//   [--arg over='{"clyde":{"armU":0.2}}' (SKIN, to compare)] [--arg body=B (Clyde's)]
const P = Player, HERO = ARGS.hero || 'vee', TOP = ARGS.top || 8, out = { hero: HERO, segs: {} };
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
if (ARGS.over) { const o = JSON.parse(ARGS.over); for (const h in o) Object.assign(SKIN[h], o[h]); }
if (ARGS.body) Variant.set('clydeBody', String(ARGS.body));
Variant.set('veeLook', 'B'); Variant.set('clydeLook', 'B'); Variant.set('suitSkin', 'B');
if (P.figs) for (const h of ['vee', 'clyde']) if (P.figs[h]) { P.figs[h].setVisible(false); P.figs[h].dispose(); delete P.figs[h]; }
const mouse = (i, on) => { hold('Mouse' + i, on); Input.mouse.b[i] = on; };
const reset = (hero) => {
  if (window.__reseed) __reseed(3);
  Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  P.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; Combat.debt = 0;
  Object.assign(P, { time: 0, lastParryAt: -9, prevParryAt: -9, caught: false, backstep: false, runPhase: 0, rimT: undefined, hitTick: undefined, parryVar: 0, parrySide: 0, idleT: 0, chiburiAt: 0, lastDashAt: -9, wheelUsed: false, airCuts: 0, pendingCuts: [] });
  Object.assign(Cam, { roll: 0, rollV: 0, rollBias: 0, idleT: 0 }); Time.real = 0;
  if (window.__reseed) __reseed(7); __run(0.2);
};
const foe = (type, dx, dz, hp = 400, attack = false) => { const e = Enemies.spawn(type, P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; if (!attack) e.cooldown = 99; return e; };
const NEAR = ['shR', 'shL', 'hpR', 'hpL', 'neck', 'elR', 'elL', 'knR', 'knL', 'hip'], nearJ = (x, y, z) => { let b = '', bd = 9; for (const k of NEAR) { const q = P.J[k], d = (x - q.x) ** 2 + (y - q.y) ** 2 + (z - q.z) ** 2; if (d < bd) { bd = d; b = k; } } return b; };
const JN = ['hip', 'neck', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
let cur = '', fi = 0, pre = null, prevOff = null, prevR = null, prevJ = null; const worst = [];
const keep = (k, v, extra) => worst.push({ k, v: +v.toFixed(2), seg: cur, f: fi, ...extra });
const measure = () => {
  const sk = P.fig.skin; if (!sk) return;
  if (!pre || pre.sk !== sk) { // the bind's areas, which triangles blend
    const B = sk.b, I = B.idx, p0 = B.p0, nT = I.length / 3, bA = new Float32Array(nT), jn = new Uint8Array(nT);
    for (let t = 0; t < nT; t++) { const a = I[t * 3] * 3, c = I[t * 3 + 1] * 3, e = I[t * 3 + 2] * 3, ux = p0[c] - p0[a], uy = p0[c + 1] - p0[a + 1], uz = p0[c + 2] - p0[a + 2], vx = p0[e] - p0[a], vy = p0[e + 1] - p0[a + 1], vz = p0[e + 2] - p0[a + 2]; bA[t] = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); jn[t] = B.cnt[I[t * 3]] > 1 || B.cnt[I[t * 3 + 1]] > 1 || B.cnt[I[t * 3 + 2]] > 1 ? 1 : 0; }
    pre = { sk, nT, bA, jn }; prevOff = prevR = prevJ = null;
  }
  const B = sk.b, I = B.idx, pos = sk.pos, nor = sk.nor, M = sk.M, Q = sk.Q, s = P.scale || 1, { nT, bA, jn } = pre;
  let fold = 0, foldJ = 0, pinch = 0, stretch = 0; const at = {};
  for (let t = 0; t < nT; t++) {
    const A3 = I[t * 3] * 3, C3 = I[t * 3 + 1] * 3, E3 = I[t * 3 + 2] * 3, ux = pos[C3] - pos[A3], uy = pos[C3 + 1] - pos[A3 + 1], uz = pos[C3 + 2] - pos[A3 + 2], vx = pos[E3] - pos[A3], vy = pos[E3 + 1] - pos[A3 + 1], vz = pos[E3 + 2] - pos[A3 + 2];
    const px = uy * vz - uz * vy, py = uz * vx - ux * vz, pz = ux * vy - uy * vx, ap = Math.hypot(px, py, pz) / (s * s);
    if (px * (nor[A3] + nor[C3] + nor[E3]) + py * (nor[A3 + 1] + nor[C3 + 1] + nor[E3 + 1]) + pz * (nor[A3 + 2] + nor[C3 + 2] + nor[E3 + 2]) < 0) { fold++; if (jn[t]) foldJ++; const k = nearJ(pos[A3], pos[A3 + 1], pos[A3 + 2]) + (jn[t] ? '' : ' (alone)'); at[k] = (at[k] || 0) + 1; }
    if (jn[t] && ap < 0.2 * bA[t]) pinch++; if (jn[t] && ap > 4 * bA[t]) stretch++;
  }
  const n = B.n, P0 = B.p0, off = new Float32Array(n * 3), R4 = new Float32Array(n * 24); let pop = 0, popV = -1, apart = 0, flips = 0;
  for (let v = 0; v < n; v++) {
    const c = B.cnt[v]; if (c < 2) continue; const o = B.ii[v * 6] * 12, x0 = P0[v * 3], y0 = P0[v * 3 + 1], z0 = P0[v * 3 + 2];
    const wx = pos[v * 3] / s - (M[o] * x0 + M[o + 1] * y0 + M[o + 2] * z0 + M[o + 9]), wy = pos[v * 3 + 1] / s - (M[o + 3] * x0 + M[o + 4] * y0 + M[o + 5] * z0 + M[o + 10]), wz = pos[v * 3 + 2] / s - (M[o + 6] * x0 + M[o + 7] * y0 + M[o + 8] * z0 + M[o + 11]);
    off[v * 3] = M[o] * wx + M[o + 3] * wy + M[o + 6] * wz; off[v * 3 + 1] = M[o + 1] * wx + M[o + 4] * wy + M[o + 7] * wz; off[v * 3 + 2] = M[o + 2] * wx + M[o + 5] * wy + M[o + 8] * wz;
    if (prevOff) { const d = Math.hypot(off[v * 3] - prevOff[v * 3], off[v * 3 + 1] - prevOff[v * 3 + 1], off[v * 3 + 2] - prevOff[v * 3 + 2]); if (d > pop) { pop = d; popV = v; } }
    const a = B.ii[v * 6] * 8;
    for (let e = 1; e < c; e++) {
      const b = B.ii[v * 6 + e] * 8, k4 = (v * 6 + e) * 4; let rw = Q[a + 3] * Q[b + 3] + Q[a] * Q[b] + Q[a + 1] * Q[b + 1] + Q[a + 2] * Q[b + 2], rx = Q[a + 3] * Q[b] - Q[b + 3] * Q[a] - (Q[a + 1] * Q[b + 2] - Q[a + 2] * Q[b + 1]), ry = Q[a + 3] * Q[b + 1] - Q[b + 3] * Q[a + 1] - (Q[a + 2] * Q[b] - Q[a] * Q[b + 2]), rz = Q[a + 3] * Q[b + 2] - Q[b + 3] * Q[a + 2] - (Q[a] * Q[b + 1] - Q[a + 1] * Q[b]);
      if (rw < 0) { rw = -rw; rx = -rx; ry = -ry; rz = -rz; } R4[k4] = rx; R4[k4 + 1] = ry; R4[k4 + 2] = rz; R4[k4 + 3] = rw;
      if (B.ww[v * 6 + e] >= 0.05) { apart = Math.max(apart, 2 * Math.acos(Math.min(1, rw)) * 180 / Math.PI); if (prevR && rx * prevR[k4] + ry * prevR[k4 + 1] + rz * prevR[k4 + 2] + rw * prevR[k4 + 3] < 0) flips++; }
    }
  }
  const J = JN.map((k) => P.J[k].clone()); let jm = 0; if (prevJ) for (let i = 0; i < J.length; i++) jm = Math.max(jm, J[i].distanceTo(prevJ[i]));
  // each limb's first ring against its parent's swing: the bind frame carried by the parent's turn (the torso's ring nearest), then
  // the shortest turn of its axis
  let twist = 0; { const F = sk.F, F0 = B.F0, tq = B.parts[0], v3 = (A, o) => new V3(A[o], A[o + 1], A[o + 2]);
    for (let pi = 2; pi < 6; pi++) { const q = B.parts[pi], o = q.k0 * 12, ot = (tq.k0 + (pi < 4 ? tq.n - 4 : 1)) * 12, Rn = new THREE.Matrix4().makeBasis(v3(F, ot + 3), v3(F, ot + 6), v3(F, ot + 9)), R0 = new THREE.Matrix4().makeBasis(v3(F0, ot + 3), v3(F0, ot + 6), v3(F0, ot + 9)), Rc = Rn.multiply(R0.transpose());
      const T0 = v3(F0, o + 6).applyMatrix4(Rc).normalize(), X0 = v3(F0, o + 3).applyMatrix4(Rc), T1 = v3(F, o + 6), X1 = v3(F, o + 3), Xs = X0.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(T0, T1));
      twist = Math.max(twist, Math.abs(Math.atan2(new V3().crossVectors(Xs, X1).dot(T1), Xs.dot(X1)) * 180 / Math.PI)); } }
  const S = out.segs[cur] || (out.segs[cur] = { frames: 0, folds: 0, foldsSum: 0, juncFolds: 0, juncFoldsSum: 0, pinch: 0, pinchSum: 0, stretch: 0, stretchSum: 0, apart: 0, flips: 0, popCm: 0, twist: 0 });
  S.frames++; S.folds = Math.max(S.folds, fold); S.foldsSum += fold; S.juncFolds = Math.max(S.juncFolds, foldJ); S.juncFoldsSum += foldJ; S.pinch = Math.max(S.pinch, pinch); S.pinchSum += pinch; S.stretch = Math.max(S.stretch, stretch); S.stretchSum += stretch;
  S.apart = Math.max(S.apart, +apart.toFixed(1)); S.flips += flips; S.twist = Math.max(S.twist, +twist.toFixed(1));
  if (prevOff) { S.popCm = Math.max(S.popCm, +(pop * 100).toFixed(2)); keep('pop', pop * 100, { at: popV >= 0 ? nearJ(pos[popV * 3], pos[popV * 3 + 1], pos[popV * 3 + 2]) : '', jointsMovedCm: +(jm * 100).toFixed(1) }); }
  if (foldJ) keep('juncFolds', foldJ, { at }); keep('apart', apart); if (flips) keep('flips', flips);
  prevOff = off; prevR = R4; prevJ = J;
};
const run = (sec, each) => __run(sec, (i) => { if (each) each(i); fi++; measure(); });
const seg = (name, fn) => { if (ARGS.segs && !String(ARGS.segs).split(',').includes(name)) return; cur = name; fi = 0; reset(HERO); pre = null; fn(); };
seg('stand', () => run(1.5));
seg('double-jump', () => { tap('Space'); run(0.35); tap('Space'); run(1.2); });
seg('run-double-jump', () => { hold('KeyW', true); run(0.6); tap('Space'); run(0.3); tap('Space'); run(1.1); hold('KeyW', false); run(0.4); });
seg('run-sprint-jump-slide', () => { hold('KeyW', true); run(0.8); tap('ShiftLeft'); run(0.6); tap('Space'); run(0.9); tap('KeyC'); run(0.8); hold('KeyW', false); run(0.6); });
seg('parry', () => { const e = foe('ronin', 0, -2.2, 400, true); e.cooldown = 0; run(3, (i) => { if (i % 7 === 0) tap('Mouse2'); }); });
seg('hit', () => { const e = foe('brute', 0, -2.2, 400, true); e.cooldown = 0; run(3); });
if (HERO === 'vee') {
  seg('air-wheel', () => { foe('ronin', 0, -5); run(0.2); tap('Space'); run(0.3); mouse(0, true); run(1.0); mouse(0, false); run(1.2); });
  seg('turns', () => { hold('KeyW', true); run(0.5); hold('KeyW', false); hold('KeyS', true); run(0.5); hold('KeyS', false); hold('KeyA', true); run(0.5); hold('KeyA', false); hold('KeyD', true); run(0.5); hold('KeyD', false); run(0.4); });
  seg('string', () => { foe('ronin', 0, -2.5); run(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); run(0.22); } run(0.6); });
  seg('launcher', () => { foe('ronin', 0, -2.5); run(0.2); tap('Mouse0'); run(0.15); mouse(0, true); run(0.45); mouse(0, false); run(0.2); tap('Mouse0'); run(1.2); });
  seg('charge', () => { foe('ronin', 0, -6); foe('ronin', 1.5, -7); run(0.2); mouse(0, true); run(1.4); mouse(0, false); run(1.5); });
  seg('level3', () => { const e = foe('ronin', 0, -5, 900); foe('ronin', 2, -6, 900); run(0.2); P.hardLock = P.target = e; mouse(0, true); run(1.8); mouse(0, false); run(3); });
  seg('wheel', () => { foe('caster', 0, -6); run(0.3); tap('Mouse0'); run(1.6); });
  seg('counter', () => { foe('ronin', 0, -5); foe('brute', 2, -7); run(0.2); Combat.debt = 10; hold('KeyE', true); run(0.8); hold('KeyE', false); run(3); });
  seg('counter-big', () => { foe('ronin', 0, -5); foe('brute', 2, -7); run(0.2); Combat.debt = 40; hold('KeyE', true); run(1.6); hold('KeyE', false); run(4); });
  seg('air', () => { foe('ronin', 0, -3); run(0.2); tap('Space'); run(0.2); for (let i = 0; i < 4; i++) { tap('Mouse0'); run(0.2); } run(1); });
} else {
  seg('shots', () => { foe('ronin', 0, -8); foe('ronin', 2, -10); run(0.2); for (let i = 0; i < 8; i++) { tap('Mouse0'); run(0.2); } });
  seg('gunfu', () => { foe('ronin', 0, -1.6); run(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); run(0.25); } });
  seg('breaker', () => { foe('ronin', 0, -8); run(0.2); mouse(0, true); run(0.6); mouse(0, false); run(0.3); P.gun.ammo = 0; tap('Mouse0'); run(0.6); tap('KeyR'); run(1.2); });
  seg('form', () => { foe('ronin', 0, -8); foe('brute', 2, -9); run(0.2); Combat.debt = 18; hold('KeyE', true); run(0.8); hold('KeyE', false); run(0.3); mouse(0, true); run(1.5); mouse(0, false); run(0.3); });
  seg('fpp-aim', () => { foe('ronin', 0, -8); run(0.2); P.fpp = true; run(0.3); for (let i = 0; i < 5; i++) { tap('Mouse0'); run(0.2); } hold('KeyA', true); run(0.6); hold('KeyA', false); P.fpp = false; run(0.3); });
  seg('akimbo-spree', () => { foe('ronin', 0, -6); foe('ronin', 2, -7); run(0.2); Combat.debt = 40; hold('KeyE', true); run(1.2); hold('KeyE', false); for (let i = 0; i < 10; i++) { tap('Mouse0'); run(0.15); } run(1); });
}
const tot = { frames: 0, foldsSum: 0, juncFoldsSum: 0, pinchSum: 0, stretchSum: 0, flips: 0 }, mx = { folds: 0, juncFolds: 0, pinch: 0, stretch: 0, apart: 0, popCm: 0, twist: 0 };
for (const S of Object.values(out.segs)) { for (const k in tot) tot[k] += S[k]; for (const k in mx) mx[k] = Math.max(mx[k], S[k]); }
out.all = { ...tot, ...mx };
const by = {}; for (const w of worst) (by[w.k] = by[w.k] || []).push(w); out.worst = {}; for (const k in by) out.worst[k] = by[k].sort((a, b) => b.v - a.v).slice(0, TOP);
out.errs = __errs.slice(0, 3);
return out;
