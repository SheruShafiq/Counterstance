// ─── Counterstance · a rigged model worn on a hero (2026-11-26) ────────────────────────────────────────────────────────────────────────
// The user, 2026-11-26: "extensively rig them first ... hopefully doing it once right will improve our future rigging work too" (the priest,
// young and baby Clyde and Vee to come the same way). A character model rigged once, off line (dev/tools/blender/rig-model.py: one human
// skeleton of 60 bones, three spine bones, twist bones in the arms, three-bone fingers, a chain for a tail; skin weights from bone heat), and
// driven here from the game's own rig: every bone aimed from the joints js/rig.js solveRig gives each frame (and the pose's feet), so every
// pose, clip and IK the game has moves it, with no animation of its own. How a bone is turned: the frame it makes from where it points and a
// second direction (its hint) now, against the same frame made the same way at rest, applied to its rest turn. The hints carry the twist:
//   the spine     shares the turn from the pelvis's facing to the chest's out over its three bones, and the lean
//   an arm/leg    turns about its own length to follow its elbow's or knee's bend, as the rig's IK bent it (its pole), so a biceps faces
//                 the way the elbow folds; the forearm's twist bone halfway between the elbow's turn and the hand's
//   a hand        the open hand's law (the palm toward the body and a little back, the figure's dress.js), its fingers curled at three
//                 joints each and its thumb swung across them, by how closed the hand is (a gun in it, a fist; empty, his own hand's curl)
//   a foot        the pose's turn and pitch (fRa, tR), the toes kept flat on the ground
//   what follows  (the tail) rides its parent as at rest
//   ?crig=1: Clyde wears models/clyde_b (his battle outfit, 2.18 m: the user, "tall and huge, like a 7ft something guy"); kept across
//   reloads, ?crig=0 takes it off. His build is the model's own (the rig file's lengths), so the game's joints land on its skeleton's.
'use strict';

const RigModel = {
  // a .rig file (the mesh, its skin) and its .rig.json (the skeleton, the joints at rest, the build)
  parse(buf, skel) {
    const dv = new DataView(buf), mg = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)); if (mg !== 'CSR1' && mg !== 'CSR2') throw new Error('not a CSR rig');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), nb = dv.getUint32(12, true); let o = 16;
    const take = (C, n, pad = 0) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT + pad; return a; };
    const pos = take(Float32Array, nv * 3), nor8 = take(Int8Array, nv * 3, (4 - ((nv * 3) % 4)) % 4), uv = take(Float32Array, nv * 2), ji = take(Uint8Array, nv * 4), jw = take(Uint8Array, nv * 4), glow = mg === 'CSR2' ? take(Uint8Array, nv, (4 - (nv % 4)) % 4) : null, idx = take(Uint32Array, ni);
    if (nb !== skel.bones.length) throw new Error('rig: ' + nb + ' bones in the mesh, ' + skel.bones.length + ' in the skeleton');
    return { nv, ni, nb, pos, nor8, uv, ji, jw, glow, idx, skel };
  },
  load(base) {
    return Promise.all([fetch(base + '.rig?v=' + (CRig.v || 1)).then((r) => { if (!r.ok) throw new Error(base + '.rig: ' + r.status); return r.arrayBuffer(); }), fetch(base + '.rig.json?v=' + (CRig.v || 1)).then((r) => r.json())]).then(([b, s]) => RigModel.parse(b, s));
  },
};

const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rc = new THREE.Vector3(), _rd = new THREE.Vector3(), _rU = new THREE.Vector3(0, 1, 0), _rm = new THREE.Matrix4(), _rn = new THREE.Matrix4(), _rq = new THREE.Quaternion();
// a frame from a direction (its y) and a hint (its z, made square to y): x = y × z
function rigBasis(out, y, z) {
  _ra.copy(y).normalize(); _rb.copy(z).addScaledVector(_ra, -z.dot(_ra));
  if (_rb.lengthSq() < 1e-10) { _rb.set(0, 0, 1).addScaledVector(_ra, -_ra.z); if (_rb.lengthSq() < 1e-10) _rb.set(1, 0, 0).addScaledVector(_ra, -_ra.x); }
  _rb.normalize(); _rc.crossVectors(_ra, _rb); return out.makeBasis(_rc, _ra, _rb);
}

class RigWear {
  constructor(fig, d, tex) {
    const S = d.skel, nb = d.nb;
    this.fig = fig; this.d = d; this.frames = 0; this.ms = 0; this.mode = 'model'; this.isRig = true;
    this.names = S.bones.map((b) => b.name); this.ix = Object.fromEntries(this.names.map((n, i) => [n, i]));
    this.rest = S.bones.map((b) => new THREE.Matrix4().fromArray(b.rest)); this.head0 = S.bones.map((b) => new THREE.Vector3(...b.head)); this.tail0 = S.bones.map((b) => new THREE.Vector3(...b.tail));
    this.len = S.bones.map((b, i) => this.head0[i].distanceTo(this.tail0[i]));
    this.bones = S.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; });
    this.world = S.bones.map(() => new THREE.Matrix4());
    const g = this.geo = new THREE.BufferGeometry(), nor = new Float32Array(d.nv * 3); for (let i = 0; i < d.nv * 3; i++) nor[i] = d.nor8[i] / 127;
    const sw = new Float32Array(d.nv * 4); for (let i = 0; i < d.nv * 4; i++) sw[i] = d.jw[i] / 255;
    g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Uint16Array.from(d.ji), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
    if (d.glow) { const gl = new Float32Array(d.nv); for (let i = 0; i < d.nv; i++) gl[i] = d.glow[i] / 255; g.setAttribute('glow', new THREE.BufferAttribute(gl, 1)); }
    this.mat = ModelSkin.material(tex, this, { skinned: true, eyes: S.eyes && S.eyes.length ? S.eyes : null, glow: !!d.glow }); fig.mats.push(this.mat);
    const m = this.mesh = new THREE.SkinnedMesh(g, this.mat); m.frustumCulled = false; m.isModelWear = true; m.visible = false;
    m.bind(new THREE.Skeleton(this.bones, this.rest.map((r) => r.clone().invert())), new THREE.Matrix4());
    fig.dress.add(m);
    this.curl = [{ c: 0 }, { c: 0 }];
    this.chains = (S.chains || []).filter((c) => c.bones.length && c.bones.every((n) => this.ix[n] !== undefined)).map((c) => new RigChain(this, c));
    this.restSpec = this.spec(RigWear.restJoints(S), null, 1).map((o) => ({ pos: o.pos.clone(), dir: o.dir.clone(), hint: o.hint.clone(), on: o.on })); this.specOut = null; // (every bone's frame at rest, made as it is made each frame)
  }
  // the game's joints as the skeleton stands at rest (yaw 0: the front +z, the figure's right −x), the build's own
  static restJoints(S) {
    const J = {}, P = S.joints, v = (a) => new THREE.Vector3(...a);
    for (const k in P) J[k] = v(P[k]);
    J.neckA = J.neck; J.neck = new THREE.Vector3(0, J.hip.y + S.build.torso, J.hip.z); // (the game's neck point, 5 cm over the shoulders; neckA the skeleton's)
    J.head = J.neck.clone().add(new THREE.Vector3(0, S.build.neck + S.build.headR, 0)); // (where the game puts the head, straight over the neck: from the skull's own place, a little forward, every frame tipped the head back 15°)
    for (const s of 'RL') J['ft' + s] = J['an' + s].clone().setY(0);
    J.F = new THREE.Vector3(0, 0, 1); J.Rt = new THREE.Vector3(-1, 0, 0); J.cF = J.F.clone(); J.cRt = J.Rt.clone(); J.torsoUp = _rU.clone(); J.faceF = J.F.clone();
    J.yaw = 0; return J;
  }
  // each bone's place, where it points and its hint, from the joints (J: the game's, or restJoints; p: the pose, for the feet)
  spec(J, p, s) {
    const S = this.d.skel, B = S.build, ix = this.ix, out = this.specOut || (this.specOut = this.names.map(() => ({ pos: new THREE.Vector3(), dir: new THREE.Vector3(), hint: new THREE.Vector3(), on: false })));
    const rest = !p, R0 = this.restSpec, set = (n, pos, dir, hint) => { const o = out[ix[n]]; if (!o) return null; o.pos.copy(pos); o.dir.copy(dir).normalize(); o.hint.copy(hint); o.on = true; return o; };
    for (const o of out) o.on = false;
    // the pelvis: up, a little with the trunk; its facing the hip joints' own (they carry the hips' yaw and tilt)
    const hipRt = new THREE.Vector3().subVectors(J.hpR, J.hpL).normalize(), up = _rU.clone().lerp(J.torsoUp, 0.25).normalize(), hipF = new THREE.Vector3().crossVectors(up, hipRt).normalize();
    set('Hips', J.hip, up, hipF);
    // the spine: on the line from the hips to the neck point, the lean and the turn shared out
    const C = J.neck, sp = ['Spine', 'Spine1', 'Spine2', 'Chest'], H0 = this.head0;
    if (rest) { this.frac = sp.map((n) => (H0[ix[n]].y - J.hip.y) / (J.neck.y - J.hip.y)); }
    sp.forEach((n, i) => { const t = (i + 1) / 4, pos = J.hip.clone().lerp(C, this.frac[i]); set(n, pos, up.clone().lerp(J.torsoUp, t), hipF.clone().lerp(J.cF, t)); });
    // a point carried in the chest's frame (offsets from the neck point, at rest)
    const chest = (name) => { if (rest) { const o = H0[ix[name]].clone().sub(C); (this.cOff || (this.cOff = {}))[name] = [o.dot(J.cRt), o.dot(J.torsoUp), o.dot(J.cF)]; } const q = this.cOff[name]; return C.clone().addScaledVector(J.cRt, q[0] * s).addScaledVector(J.torsoUp, q[1] * s).addScaledVector(J.cF, q[2] * s); };
    const nk = chest('Neck'), hd = J.head.clone(), nd = hd.clone().sub(nk).normalize();
    set('Neck', nk, nd, J.cF.clone().add(J.faceF)); set('Head', nk.clone().addScaledVector(nd, this.len[ix.Neck] * s), nd, J.faceF);
    // the arms and legs: each turned about its length to follow the bend the rig's IK gave it (its pole, as solveRig makes it)
    // (at rest, the bend a body's own: in the T-pose an elbow folds forward, a knee back. The game's poles are aimed for limbs that hang,
    // and taken at rest they made the elbow fold upward: every hanging arm was turned a quarter about its length, the wrist wrung)
    const limb = (S0, E0, W0, pole, upN, twN, loN, restFlex) => {
      const du = new THREE.Vector3().subVectors(E0, S0).normalize(), df = new THREE.Vector3().subVectors(W0, E0).normalize();
      let flex = df.clone().addScaledVector(du, -df.dot(du)); if (rest) flex = restFlex.clone().addScaledVector(du, -restFlex.dot(du)); else if (flex.lengthSq() < 0.02) flex = pole.clone().negate().addScaledVector(du, pole.dot(du));
      flex.normalize(); const h = new THREE.Vector3().crossVectors(du, flex).normalize(), fh = new THREE.Vector3().crossVectors(h, df);
      set(upN, S0, du, flex); set(twN, S0.clone().lerp(E0, 0.5), du, flex);
      set(loN, E0, df, fh); return { df, fh };
    };
    for (const [sd, X, i] of [[1, 'R', 0], [-1, 'L', 1]]) {
      const sh = J['sh' + X], el = J['el' + X], ha = J['ha' + X];
      set('Clavicle' + X, chest('Clavicle' + X), sh.clone().sub(chest('Clavicle' + X)), J.cF);
      const pole = _rU.clone().negate().addScaledVector(J.cF, -0.35).addScaledVector(J.cRt, 0.55 * sd), { df, fh } = limb(sh, el, ha, pole, 'UpperArm' + X, 'UpperArmTwist' + X, 'ForeArm' + X, J.cF);
      // the hand: as the forearm turns (a T-pose's palm down, brought down to the side, faces the thigh: no twist of its own needed)
      set('Hand' + X, ha, df, fh); set('ForeArmTwist' + X, el.clone().lerp(ha, 0.5), df, fh);
      // the legs: the knee's pole toward the front and out (solveRig)
      const pk = (J.F).clone().addScaledVector(J.Rt, 0.25 * sd), ft = J['ft' + X], an = ft.clone().addScaledVector(_rU, B.ankleH * s);
      limb(J['hp' + X], J['kn' + X], an, pk, 'UpLeg' + X, null, 'Leg' + X, J.F.clone().negate()); // (the knee goes toward its pole, the shin folds away from it)
      // the foot: the pose's turn and pitch, the toes kept flat (at rest: as the skeleton stands)
      const yw = (J.yaw || 0) - (p ? (sd > 0 ? p.fRa : p.fLa) || 0 : 0), pt = p ? (sd > 0 ? p.tR : p.tL) || 0 : 0, fF = new THREE.Vector3(Math.sin(yw), 0, Math.cos(yw)), fR = new THREE.Vector3(-Math.cos(yw), 0, Math.sin(yw));
      const kn = J['kn' + X], shin = an.clone().sub(kn).normalize(), fpos = kn.clone().addScaledVector(shin, this.len[ix['Leg' + X]] * s);
      const q = _rq.setFromAxisAngle(fR, -pt), d0 = this.footDir0 || (this.footDir0 = {}); if (rest) d0[X] = this.tail0[ix['Foot' + X]].clone().sub(H0[ix['Foot' + X]]).normalize();
      const fd = fF.clone().multiplyScalar(d0[X].z).addScaledVector(_rU, d0[X].y).applyQuaternion(q), fu = _rU.clone().applyQuaternion(q);
      set('Foot' + X, fpos, fd, fu); set('Toe' + X, fpos.clone().addScaledVector(fd, this.len[ix['Foot' + X]] * s), fF.clone().multiplyScalar(d0[X].z), _rU);
    }
    return out;
  }
  // the joints now (HeroFigure.update) → every bone's world matrix → the skeleton
  pose(J, ent) {
    const t0 = performance.now(), s = ent.scale || 1, p = ent.anim && ent.anim.pose, R0 = this.restSpec, ix = this.ix, W = this.world, rest = this.rest;
    const yawJ = J.yaw; J.yaw = ent.yaw || 0; const L = this.spec(J, p || {}, s); J.yaw = yawJ;
    const done = new Uint8Array(this.names.length);
    // aimed bones: the frame now, against the frame at rest, on the rest turn
    for (let i = 0; i < L.length; i++) { const o = L[i]; if (!o.on) continue; const r = R0[i];
      rigBasis(_rm, o.dir, o.hint); rigBasis(_rn, r.dir, r.hint); _rm.multiply(_rn.transpose());
      W[i].extractRotation(rest[i]).premultiply(_rm).scale(_ra.set(s, s, s)).setPosition(o.pos); done[i] = 1; }
    // what follows its parent as at rest (the fingers, the tail): its parent's move since rest, then its own
    this.curlStep(ent);
    const S = this.d.skel.bones;
    for (let i = 0; i < S.length; i++) { if (done[i]) continue; const pi = S[i].parent; if (pi < 0) { W[i].copy(rest[i]); continue; }
      _rm.copy(rest[pi]).invert().premultiply(W[pi]); W[i].multiplyMatrices(_rm, rest[i]); const f = this.fingerTurn(i); if (f) W[i].multiply(f); }
    // what hangs (the tail, the skirt): swung by its own momentum, fallen, drawn back toward where the body carries it, out of the legs
    if (this.chains.length && !this.rigidOnly) { const now = (typeof Time !== 'undefined' && Time.real !== undefined ? Time.real : performance.now() / 1000), dt = this.lastP ? now - this.lastP : 0; this.lastP = now;
      const caps = this.capsules(J, s); this.legTurns(J, W); for (const c of this.chains) c.step(W, dt, s, caps); RigChain.ring(this.chains.filter((c) => c.kind === 'skirt'), s); for (const c of this.chains) c.apply(W, s); }
    this.fitEyes();
    for (let i = 0; i < this.bones.length; i++) this.bones[i].matrixWorld.copy(W[i]);
    this.mesh.visible = true;
    if (this.frames % 30 === 0) this.show(this.mode);
    this.ms += performance.now() - t0; this.frames++;
  }
  // Each thigh's turn since rest, past what the hips carry (the shortest way from where the hips carry its rest direction to where it points
  // now): a skirt's panel lying over a thigh follows it, more toward its hem (hung from the hips alone, every stride drove the thighs
  // through the panels in patches; the physics then only sways it)
  legTurns(J, W) {
    const H = this.ix.Hips, D = (this._hd || (this._hd = new THREE.Matrix4())).copy(this.rest[H]).invert().premultiply(W[H]), R0 = this.d.skel.joints;
    this.legQ = this.legQ || { R: new THREE.Quaternion(), L: new THREE.Quaternion() };
    for (const X of 'RL') { const a = new THREE.Vector3().subVectors(new THREE.Vector3(...R0['kn' + X]), new THREE.Vector3(...R0['hp' + X])).transformDirection(D), b = new THREE.Vector3().subVectors(J['kn' + X], J['hp' + X]).normalize(); this.legQ[X].setFromUnitVectors(a, b); }
    this.legJ = J;
  }
  // the body the hanging parts keep out of (the joints now): each thigh and shin, the hips, the back
  capsules(J, s) {
    const C = this._caps || (this._caps = []); C.length = 0; const B = this.d.skel.build, up = _rU;
    const hipRt = new THREE.Vector3().subVectors(J.hpR, J.hpL).normalize(), hipF = new THREE.Vector3().crossVectors(up, hipRt).normalize();
    // (each with a side of reference square to it, the same on the body at rest and now: the legs and the back their right, the hips their front)
    for (const X of 'RL') { const an = J['ft' + X].clone().addScaledVector(up, B.ankleH * s); C.push([J['hp' + X], J['kn' + X], 0.4 * s, hipRt], [J['kn' + X], an, 0.3 * s, hipRt]); }
    C.push([J.hpR, J.hpL, 0.35 * s, hipF], [J.hip, J.neck, 0.35 * s, J.cRt]); return C; // (radii past the clothes: each point keeps to no nearer than it hung at rest, capsLim, so a lifted knee pushes the skirt out and nothing sinks into the trousers)
  }
  // The game's own eyes on the model's face (its painted ones put out in its material): each almond's patch cut from the model's face round
  // the eye the rig file found, in the head's frame at rest; the eyes' group carried each frame by the head bone's move from rest
  fitEyes() {
    const f = this.fig, E = f.eyes, S = this.d.skel; if (!E || !S.eyes || S.eyes.length < 2) return;
    const H = this.ix.Head, g = E.g;
    if (!this.eyes) {
      const d = this.d, at = S.eyes.map((e) => ({ c: new THREE.Vector3(...e.c), r: e.r })), P = [], N = [], ix = [], map = new Map();
      const head = (i) => d.ji[i * 4] === H && d.jw[i * 4] >= 200, near = (i) => at.some((e) => Math.hypot(d.pos[i * 3] - e.c.x, d.pos[i * 3 + 1] - e.c.y, d.pos[i * 3 + 2] - e.c.z) < 0.06);
      const put = (i) => { let k = map.get(i); if (k !== undefined) return k; k = P.length / 3; map.set(i, k); P.push(d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]); N.push(d.nor8[i * 3] / 127, d.nor8[i * 3 + 1] / 127, d.nor8[i * 3 + 2] / 127); return k; };
      for (let t = 0; t < d.ni; t += 3) { const a = d.idx[t], b = d.idx[t + 1], c = d.idx[t + 2]; if (head(a) && head(b) && head(c) && near(a)) ix.push(put(a), put(b), put(c)); }
      const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); face.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); face.setIndex(ix);
      // (the almond's half-width a little over the painted eye's: the patch is 1 / (0.86 / 1.7) of it, the almond's law, js/webgpu/figure.js)
      this.eyes = E.mm.map((m, q) => { const e = at.find((o) => Math.sign(o.c.x) === Math.sign(m.position.x)) || at[q]; return { m, g0: m.geometry, p0: m.position.clone(), geo: headEyePatch(face, e.c.x, e.c.y, e.r[0] * 1.15 / (0.86 / 1.7), 1, e.c), p: e.c.clone() }; });
      face.dispose(); g.matrixAutoUpdate = false; g.matrixWorldAutoUpdate = false;
      this.eyes.forEach((e, q) => { e.m.geometry = e.geo; e.m.position.copy(e.p); e.m.updateMatrix(); if (E.st[q]) E.st[q].position.copy(e.p).add(_ra.set(0, 0, 0.004)); });
    }
    // (rest space → the world, as the head bone has moved it)
    g.matrixWorld.copy(this.rest[H]).invert().premultiply(this.world[H]); g.matrixWorldNeedsUpdate = false;
    for (const c of g.children) { c.updateMatrix(); c.matrixWorld.multiplyMatrices(g.matrixWorld, c.matrix); }
  }
  // how closed each hand is now, eased (~55 ms, as his own fingers): a gun in it, a fist; empty, his own hand's curl
  curlStep(ent) {
    const f = this.fig, G = f.guns, now = (typeof Time !== 'undefined' && Time.real !== undefined ? Time.real : performance.now() / 1000), dt = this.lastC ? Math.min(0.1, now - this.lastC) : 1; this.lastC = now;
    for (let h = 0; h < 2; h++) { const grip = !!G && (h ? G.smgL && G.smgL.visible : (G.pistol && G.pistol.visible) || (G.shotgun && G.shotgun.visible) || (G.sniper && G.sniper.visible) || (G.smgR && G.smgR.visible) || (G.cannon && G.cannon.visible));
      const want = grip ? 1 : Math.max(0, Math.min(1, (f.handC && f.handC[h]) || 0)) * 0.6 + 0.12; this.curl[h].c += (want - this.curl[h].c) * Math.min(1, dt * 18); }
  }
  // a finger bone's own bend, in its rest frame: about the knuckles' line (the hand's front-to-back at rest), the thumb across the palm
  fingerTurn(i) {
    const n = this.names[i], m = /^(Index|Middle|Ring|Pinky|Thumb)([123])([LR])$/.exec(n); if (!m) return null;
    const sd = m[3] === 'L' ? 1 : -1, c = this.curl[m[3] === 'R' ? 0 : 1].c, j = +m[2], A = RigWear.FIST;
    const M = this._fm || (this._fm = new THREE.Matrix4()), ax = this._fa || (this._fa = new THREE.Vector3());
    // (in the bone's own frame: the world axis at rest taken into it)
    _rn.extractRotation(this.rest[i]).transpose();
    if (m[1] === 'Thumb') { const a = (j === 1 ? A.thumb[0] : A.thumb[1]) * c; ax.set(j === 1 ? 1 : 0, j === 1 ? 0 : 1, 0).applyMatrix4(_rn).normalize(); return M.makeRotationAxis(ax, j === 1 ? a : sd * a); }
    ax.set(0, 0, 1).applyMatrix4(_rn).normalize(); return M.makeRotationAxis(ax, -sd * A.finger[j - 1] * c);
  }
  // 'model': the model alone (the figure's own body and clothes off the camera's layers; its weapons and shadow kept); 'ours': the figure
  show(mode) {
    const f = this.fig; this.mode = mode; this.mesh.layers.mask = mode === 'ours' ? 0 : 1;
    const keep = new Set(); for (const w of f.weaponParts || []) for (const o of [w.g, w.saya, w.kojiri]) if (o) o.traverse((c) => keep.add(c)); if (f.guns) for (const k in f.guns) f.guns[k].traverse((c) => keep.add(c));
    if (f.eyes && this.eyes) { f.eyes.g.traverse((c) => keep.add(c)); for (const t of f.eyes.tr) keep.add(t.m); }
    const hide = mode === 'model'; f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow) return; if (keep.has(o)) { if (o.userData.msLayer !== undefined) o.layers.mask = o.userData.msLayer; return; } if (o.userData.msLayer === undefined) o.userData.msLayer = o.layers.mask; o.layers.mask = hide ? 0 : o.userData.msLayer; });
  }
  gunsIn() {}
  dispose() { this.geo.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); }
  stats() { return { msPerFrame: +(this.ms / Math.max(1, this.frames)).toFixed(2), frames: this.frames, bones: this.bones.length, rig: true, chains: this.chains.length, eyes: !!this.eyes, swing: this.chains.map((c) => +c.dev().toFixed(3)) }; }
}

// A chain that hangs (a tail of hair, a skirt's panel): its joints as points that keep their momentum, fall, are drawn back toward where the
// body carries them (the chain as its parent holds it at rest), keep their lengths, stay within a reach of that place, and stay out of the
// body's capsules no nearer than they were at rest; each bone then turned from where the body carries it to where its points went.
class RigChain {
  constructor(w, c) {
    this.w = w; this.kind = c.kind; this.ring = c.ring; this.nRing = c.kind === 'skirt' ? (w.d.skel.chains || []).filter((q) => q.kind === 'skirt').length : null; this.b = c.bones.map((n) => w.ix[n]); const n = this.b.length + 1;
    this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.q = Array.from({ length: n }, () => new THREE.Vector3()); this.t = Array.from({ length: n }, () => new THREE.Vector3());
    const K = RigChain.KIND[c.kind] || RigChain.KIND.hair; Object.assign(this, K); this.ok = false; this.lim = null;
  }
  // where the body carries the chain's points now (its bones as their parent holds them, the followers' pass: W)
  targets(W) { const t = this.t; for (let j = 0; j < this.b.length; j++) { const i = this.b[j], M = W[i]; t[j].setFromMatrixPosition(M); if (j === this.b.length - 1) t[j + 1].set(0, this.w.len[i], 0).applyMatrix4(M); }
    // (a skirt's: carried round each hip joint by that thigh's turn, by how far over that leg it hangs (its angle round him: the sides
    // wholly their own leg's, the front and back half each) and how far down it is)
    const w = this.w; if (this.kind !== 'skirt' || !w.legQ || this.nRing == null) return;
    const th = 2 * Math.PI * this.ring / this.nRing, wl = Math.min(1, Math.max(0, 0.5 + 0.8 * Math.sin(th))), K = RigChain.LEG, n = t.length, o = _rc, u = _rd;
    for (let j = 1; j < n; j++) { const f = K * j / (n - 1); o.set(0, 0, 0);
      for (const [X, wx] of [['L', wl], ['R', 1 - wl]]) { if (wx <= 0) continue; const hp = w.legJ['hp' + X]; u.subVectors(t[j], hp).applyQuaternion(w.legQ[X]).add(hp); o.addScaledVector(u, wx); }
      t[j].lerp(o, f); }
  }
  step(W, dt, s, caps) {
    this.targets(W); const p = this.p, q = this.q, t = this.t, n = p.length;
    if (!this.lim) this.capsLim(s);
    if (dt <= 0) return; // (the clock held: as they were left, the viewer's hold, a film's frame drawn twice)
    if (!this.ok || dt > 0.25 || p[0].distanceTo(t[0]) > 1) { for (let j = 0; j < n; j++) { p[j].copy(t[j]); q[j].copy(t[j]); } this.ok = true; return; } // (the first frame, a cut, a long gap: at rest where the body has them)
    const Fr = caps.map((c) => RigChain.frame(c[0], c[1], c[3]));
    const steps = Math.max(1, Math.min(4, Math.round(dt / (1 / 120)))), h = dt / steps, g = 9.81 * this.grav * h * h;
    for (let k = 0; k < steps; k++) {
      p[0].copy(t[0]); q[0].copy(t[0]);
      for (let j = 1; j < n; j++) { const a = p[j], v = _ra.subVectors(a, q[j]).multiplyScalar(1 - this.damp); q[j].copy(a); a.add(v); a.y -= g; a.lerp(t[j], 1 - Math.pow(1 - this.pull, h * 60)); }
      for (let it = 0; it < 2; it++) for (let j = 1; j < n; j++) {
        const a = p[j], L = this.w.len[this.b[j - 1]] * s, d = _rb.subVectors(a, p[j - 1]), l = d.length() || 1e-6; a.copy(p[j - 1]).addScaledVector(d, L / l);
        // (within its reach of where the body carries it, and out of the body)
        const e = _rc.subVectors(a, t[j]), el = e.length(), R = this.reach * s * j / (n - 1); if (el > R) a.copy(t[j]).addScaledVector(e, R / el);
        for (let c = 0; c < caps.length; c++) { const kk = j * caps.length + c, lim = this.lim[kk]; if (lim > 0.01) RigChain.push(a, caps[c], lim, Fr[c], this.way, kk * 3); }
      }
    }
  }
  // each point's least distance from each capsule's axis: the capsule's radius, or nearer if it lay nearer at rest (it must not be thrown out)
  // (measured on the skeleton at rest, standing straight: measured on the first frame drawn, mid-stride, a point the thigh had already
  // reached kept no distance from it)
  // and the way out of each: from the axis to the point at rest, in the limb's own frame (its length, its side of reference), so a thigh
  // lifted to the front lifts what hung in front of it over it (pushed straight out from the axis, the panel went under the thigh)
  capsLim(s) { const w = this.w, caps = w.capsules(RigWear.restJoints(w.d.skel), 1).map((c) => [c[0].clone(), c[1].clone(), c[2], c[3].clone()]); w._caps = null; const n = this.p.length, R = [w.head0[this.b[0]], ...this.b.map((i) => w.tail0[i])], nc = caps.length; this.lim = new Float32Array(n * nc); this.way = new Float32Array(n * nc * 3);
    for (let j = 0; j < n; j++) for (let c = 0; c < nc; c++) { const [A, B, Rc, ref] = caps[c], d = RigChain.dist(R[j], A, B), k = j * nc + c; this.lim[k] = Math.min(Rc, d + (c < 4 ? 0.02 : -0.005)) * s; // (the legs' 2 cm further than it hung: baggy trousers swell as the leg bends, and cloth 17 cm off the thigh's axis showed it through)
      const o = RigChain.off(R[j], A, B).normalize(), F = RigChain.frame(A, B, ref); this.way[k * 3] = o.dot(F[0]); this.way[k * 3 + 1] = o.dot(F[1]); this.way[k * 3 + 2] = o.dot(F[2]); } }
  static off(a, A, B) { const u = new THREE.Vector3().subVectors(B, A), f = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(a, A).dot(u) / (u.lengthSq() || 1e-9))); return new THREE.Vector3().subVectors(a, A).addScaledVector(u, -f); }
  static frame(A, B, ref) { const u = new THREE.Vector3().subVectors(B, A).normalize(), r = ref.clone().addScaledVector(u, -ref.dot(u)); if (r.lengthSq() < 1e-8) r.set(0, 1, 0).addScaledVector(u, -u.y); r.normalize(); return [u, r, new THREE.Vector3().crossVectors(u, r)]; }
  static dist(a, A, B) { const u = _rd.subVectors(B, A), l2 = u.lengthSq() || 1e-9, f = Math.max(0, Math.min(1, ((a.x - A.x) * u.x + (a.y - A.y) * u.y + (a.z - A.z) * u.z) / l2)); return Math.hypot(a.x - A.x - u.x * f, a.y - A.y - u.y * f, a.z - A.z - u.z * f); }
  // (only while it is inside: moved along its way out until it is R from the axis)
  static push(a, cap, R, F, way, k) {
    const A = cap[0], B = cap[1], u = _rd.subVectors(B, A), l2 = u.lengthSq() || 1e-9, f = Math.max(0, Math.min(1, ((a.x - A.x) * u.x + (a.y - A.y) * u.y + (a.z - A.z) * u.z) / l2));
    const cx = a.x - A.x - u.x * f, cy = a.y - A.y - u.y * f, cz = a.z - A.z - u.z * f, d2 = cx * cx + cy * cy + cz * cz; if (d2 >= R * R) return;
    const nx = F[0].x * way[k] + F[1].x * way[k + 1] + F[2].x * way[k + 2], ny = F[0].y * way[k] + F[1].y * way[k + 1] + F[2].y * way[k + 2], nz = F[0].z * way[k] + F[1].z * way[k + 1] + F[2].z * way[k + 2];
    const b = cx * nx + cy * ny + cz * nz, m = -b + Math.sqrt(Math.max(0, b * b - d2 + R * R)); a.x += nx * m; a.y += ny * m; a.z += nz * m;
  }
  // a skirt's panels kept together: each point no further from its neighbours round the ring than at rest (a little more), nor much nearer
  static ring(cs, s) {
    if (cs.length < 3) return; cs.sort((a, b) => a.ring - b.ring);
    for (let i = 0; i < cs.length; i++) { const A = cs[i], B = cs[(i + 1) % cs.length]; if (!A.r0) A.r0 = A.t.map((v, j) => v.distanceTo(B.t[j]) / s);
      for (let j = 1; j < A.p.length; j++) { const a = A.p[j], b = B.p[j], d = a.distanceTo(b), lo = A.r0[j] * s * 0.7, hi = A.r0[j] * s * 1.12; if (d > 1e-6 && (d > hi || d < lo)) { const m = ((d > hi ? hi : lo) - d) / d * 0.5; _ra.subVectors(b, a).multiplyScalar(m); b.add(_ra); a.sub(_ra); } } }
  }
  // how far its points are from where the body carries them (m)
  dev() { let m = 0; for (let j = 0; j < this.p.length; j++) m = Math.max(m, this.p[j].distanceTo(this.t[j])); return m; }
  // the bones turned to their points: each from where the body carries it, the shortest way to where its points are
  apply(W, s) {
    for (let j = 0; j < this.b.length; j++) { const i = this.b[j], M = W[i];
      if (j > 0) { const pi = this.b[j - 1]; _rm.copy(this.w.rest[pi]).invert().premultiply(W[pi]); M.multiplyMatrices(_rm, this.w.rest[i]); } // (from its parent as it is now)
      const from = _ra.set(0, 1, 0).transformDirection(M), to = _rb.subVectors(this.p[j + 1], this.p[j]).normalize();
      _rq.setFromUnitVectors(from, to); _rn.makeRotationFromQuaternion(_rq); _rc.setFromMatrixPosition(M); M.setPosition(0, 0, 0).premultiply(_rn).setPosition(this.p[j]); }
  }
}
// how each kind hangs: gravity's share, the damping of its swing, how hard it is drawn back toward where the body carries it (a 60th of a
// second's share), its reach from there at its tip (m)
RigChain.KIND = { hair: { grav: 0.3, damp: 0.12, pull: 0.1, reach: 0.16 }, skirt: { grav: 0.25, damp: 0.22, pull: 0.3, reach: 0.12 } }; // (damped: frame to frame it shimmered)
RigChain.LEG = 0.85; // (how wholly a panel's hem follows the thigh under it) // (the skirt's reach short: its torn hems flung out behind in spikes) // (gravity a share only: the model's rest shape already hangs, the skirt flared; at 1 the panels fell straight and sank into the trousers)
// a fist's bends (radians): the fingers' three joints, the thumb across the palm and then over the fingers
RigWear.FIST = { finger: [1.35, 1.6, 1.0], thumb: [0.7, 0.6] };

// ── ?crig=1: Clyde wears the rigged model ──
const CRig = {
  on: false, data: null, tex: null, base: 'models/clyde_b', v: 15, told: false,
  init() {
    const q = /[?&]crig=([01])/.exec(location.search); let v = q && q[1];
    try { if (q) localStorage.setItem('cs3_crig', q[1]); else v = localStorage.getItem('cs3_crig'); } catch (e) { /* storage blocked: the link's own word */ }
    this.on = v === '1'; if (!this.on || typeof HeroFigure === 'undefined') return;
    RigModel.load(this.base).then((d) => { this.data = d; this.build(d.skel.build); }).catch((e) => console.warn('CRig', e));
    this.hook();
  },
  // his body the model's (the rig file's lengths): the game's joints then land on its skeleton's
  build(B) { const self = this, body = window.applyClydeBody; window.applyClydeBody = function () { if (body) body(); Object.assign(BUILD.clyde, { hipH: B.hipH, torso: B.torso, neck: B.neck, headR: B.headR, ua: B.ua, fa: B.fa, th: B.th, sh: B.sh, sw: B.sw, hipW: B.hipW }); }; window.applyClydeBody(); },
  texture() { if (!this.tex) { const t = this.tex = new THREE.TextureLoader().load(this.base + '.jpg?v=' + this.v); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return this.tex; },
  hook() {
    const H = HeroFigure.prototype, up = H.update, dis = H.dispose, self = this;
    H.update = function (J, ent) {
      const r = up.apply(this, arguments);
      if (this.wear === undefined && self.data && this.look === DRESS.clyde) { try { this.wear = new RigWear(this, self.data, self.texture()); } catch (e) { this.wear = false; console.warn('CRig: not worn', e); } }
      if (this.wear && this.wear.isRig) { try { this.wear.pose(J, ent); } catch (e) { console.warn('CRig: taken off', e); this.wear.show('ours'); this.wear.mesh.visible = false; this.wear = false; } }
      return r;
    };
    H.dispose = function () { if (this.wear && this.wear.isRig) { this.wear.dispose(); this.wear = null; } return dis.apply(this, arguments); };
  },
};
CRig.init();
