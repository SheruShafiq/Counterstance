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
//   Under ?slice=club only (ClubSlice.on), both heroes wear their rigged models (Clyde models/clyde_b, 2.18 m: the user, "tall and huge,
//   like a 7ft something guy"); their builds are the models' own (the rig files' lengths), so the game's joints land on their skeletons'.
//   Everywhere else (the plain Playground, the story) the heroes are the procedural ones (js/dress.js): no ?crig=, ?rclip= or stored flag.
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

const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rc = new THREE.Vector3(), _rd = new THREE.Vector3(), _re = new THREE.Vector3(), _rf = new THREE.Vector3(), _rU = new THREE.Vector3(0, 1, 0), _rm = new THREE.Matrix4(), _rn = new THREE.Matrix4(), _rq = new THREE.Quaternion(), _rq2 = new THREE.Quaternion(), _rq3 = new THREE.Quaternion(), _rq4 = new THREE.Quaternion();
const _gameNow = () => (typeof Time !== 'undefined' && Time.game !== undefined ? Time.game : performance.now() / 1000);
const _realNow = () => (typeof Time !== 'undefined' && Time.real !== undefined ? Time.real : performance.now() / 1000);
// swing-twist decomposition of q about unit axis `ax`: q = swing * twist (rightTwist) or twist * swing (leftTwist)
function _splitTwist(q, ax, outSwing, outTwist, leftTwist) {
  const dot = q.x * ax.x + q.y * ax.y + q.z * ax.z;
  outTwist.set(ax.x * dot, ax.y * dot, ax.z * dot, q.w);
  const len = outTwist.length();
  if (len < 1e-6) outTwist.identity();
  else { outTwist.normalize(); if (outTwist.w < 0) outTwist.set(-outTwist.x, -outTwist.y, -outTwist.z, -outTwist.w); }
  const inv = _rq4.copy(outTwist).invert();
  if (leftTwist) outSwing.multiplyQuaternions(inv, q); else outSwing.multiplyQuaternions(q, inv);
  outSwing.normalize();
  return 2 * Math.atan2(outTwist.x * ax.x + outTwist.y * ax.y + outTwist.z * ax.z, outTwist.w);
}
// a frame from a direction (its y) and a hint (its z, made square to y): x = y × z
function rigBasis(out, y, z) {
  _ra.copy(y).normalize(); _rb.copy(z).addScaledVector(_ra, -z.dot(_ra));
  if (_rb.lengthSq() < 1e-10) { _rb.set(0, 0, 1).addScaledVector(_ra, -_ra.z); if (_rb.lengthSq() < 1e-10) _rb.set(1, 0, 0).addScaledVector(_ra, -_ra.x); }
  _rb.normalize(); _rc.crossVectors(_ra, _rb); return out.makeBasis(_rc, _ra, _rb);
}

class RigWear {
  constructor(fig, d, tex, maps = null) {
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
    // (its hair: how much of each vertex the hair chains carry, from its skin weights; the shader keeps a hair strand's rim a razor-thin grazing
    // silhouette, satin-matte and metal-free, so thin edge-on ponytail ribbons never flare broad white)
    const hairSet = new Set(); for (const c of S.chains || []) if (c.kind === 'hair') for (const bn of c.bones || []) if (this.ix[bn] !== undefined) hairSet.add(this.ix[bn]);
    if (hairSet.size) { const hr = new Float32Array(d.nv); for (let i = 0; i < d.nv; i++) { let h = 0; for (let k = 0; k < 4; k++) if (hairSet.has(d.ji[i * 4 + k])) h += d.jw[i * 4 + k] / 255; hr[i] = Math.min(1, Math.max(0, h)); } g.setAttribute('hair', new THREE.BufferAttribute(hr, 1)); }
    this.glowU = { value: 1.6 }; // (the Weight in its seams: how bright its lines are, set each frame by what it plays and RigClip.weight)
    // (a Taken's (S.kind 'taken', wave 4): its lines the overload's electric blue, crackling, their strength its own, never the heroes' Weight)
    this.taken = S.kind === 'taken'; this.crackle = this.taken ? { value: 0 } : null;
    this.mat = ModelSkin.material(tex, this, { skinned: true, maps, eyes: S.eyes && S.eyes.length ? S.eyes : null, glow: !!d.glow, hair: hairSet.size > 0, glowU: this.glowU, glowCol: this.taken ? [0.03, 0.3, 2.3] : null, crackle: this.crackle }); fig.mats.push(this.mat);
    const m = this.mesh = new THREE.SkinnedMesh(g, this.mat); m.frustumCulled = false; m.isModelWear = true; m.visible = false;
    m.bind(new THREE.Skeleton(this.bones, this.rest.map((r) => r.clone().invert())), new THREE.Matrix4());
    fig.dress.add(m);
    this.curl = [{ c: 0 }, { c: 0 }];
    this.chains = (S.chains || []).filter((c) => c.bones.length && c.bones.every((n) => this.ix[n] !== undefined)).map((c) => new RigChain(this, c));
    this.parent = S.bones.map((b) => b.parent); this.Q0 = this.rest.map((r) => new THREE.Quaternion().setFromRotationMatrix(_rm.extractRotation(r)));
    this.player = null; this.weapon = null; // (RigClip: the clips it plays, the weapon in its hand)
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
    if (this.player && this.player.active(ent)) { if (this.fresh) { this.fresh = false; this.writeJ(J, ent, ent.scale || 1); return; } return this.played(J, ent); } // (fresh: played already this tick, at the game's own solve)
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
    if (this.chains.length && !this.rigidOnly) { const now = _gameNow(), dt = this.lastP != null ? Math.max(0, now - this.lastP) : 0; this.lastP = now;
      const caps = this.capsules(J, s); this.legTurns(J, W); for (const c of this.chains) c.step(W, dt, s, caps); RigChain.ring(this.chains.filter((c) => c.kind === 'skirt'), s); for (const c of this.chains) c.apply(W, s); }
    this.fitEyes();
    for (let i = 0; i < this.bones.length; i++) this.bones[i].matrixWorld.copy(W[i]);
    this.mesh.visible = true;
    if (this.frames % 30 === 0) this.show(this.mode);
    this.ms += performance.now() - t0; this.frames++;
  }
  // ── played from a clip (RigClip): every bone from the clip's own turns, the 15 joints the game reads written back out of them ──
  // Each bone's turn in a clip is in the figure's axes at rest (x its left, y up, z its front), relative to its parent: its world turn
  // since rest is its parent's and its own (G = G_parent · E), its place its parent's carried by the parent's turn, the hips the clip's
  // own place in the root's frame (the root: where the game has the hero, turned by its yaw). Nothing of the game's own pose moves it;
  // what the game reads of a body (the joints: hitboxes, trails, parries, the ragdoll's start, co-op) is then taken from it.
  played(J, ent) {
    const t0 = performance.now(), s = ent.scale || 1, P = this.player, fr = P.step(ent), E = fr.E;
    if (!this.G) { this.G = this.names.map(() => new THREE.Quaternion()); this.X = this.names.map(() => new THREE.Vector3()); this.rootP = new THREE.Vector3(); this.rootQ = new THREE.Quaternion(); }
    this.rootP.set(ent.x || 0, ent.y || 0, ent.z || 0); this.rootQ.setFromAxisAngle(_rU, ent.yaw || 0);
    // impact recoil micro-vibration during hitstop or per-enemy hit freeze: holds peak pose while trembling with kinetic tension
    const hs = typeof Time !== 'undefined' ? (Time.hitstop || 0) : 0, ef = ent && ent.frozenT > 0 ? ent.frozenT : 0;
    const vibAmt = !RigClip.hold && (ef > 1e-4 || (hs > 1e-4 && ent && (ent.state === 'attack' || ent.state === 'hurt' || ent.state === 'hitstun' || ent.state === 'stagger' || ent.state === 'sliceBlast' || ent.state === 'sliceRam' || (ent.cpParry && ent.time - ent.cpParry.at < 0.14)))) ? Math.min(1, Math.max(hs, ef) / 0.075) : 0;
    let hipUse = fr.hip;
    if (vibAmt > 0.01) {
      const rt = _realNow(), seed = this._vseed || (this._vseed = Math.random() * 17);
      const sx = Math.sin(rt * 118 + seed) * 0.0065 * vibAmt, sz = Math.cos(rt * 97 + seed * 1.7) * 0.0055 * vibAmt;
      hipUse = (this._vibHip || (this._vibHip = new THREE.Vector3())).copy(fr.hip);
      hipUse.x += sx; hipUse.z += sz;
    }
    this.fk(E, hipUse, s);
    // the weapon in the right hand; the other hand on its second grip, as much as the clip asks (an arm's two bones + twist + wrist aligned)
    const Wp = this.weapon, armed = !!(Wp && Wp.ready);
    if (armed) { Wp.place(this, s); const tw = fr.two || 0;
      if (tw > 0.01) { const at = Wp.point(fr.twoAt === 'rail' ? 'rail' : 'two', this._reachPt || (this._reachPt = new THREE.Vector3())); this.reach('L', at, tw, fr.twoAt, s); this.fk(E, hipUse, s); Wp.place(this, s); } }
    // the fingers: as their parent carries them, each bent by how closed its hand is (the clip's grip; a hand on the weapon shut)
    this.curl[0].c = armed ? 1 : fr.grip[0]; this.curl[1].c = armed && (fr.two || 0) > 0.3 ? 1 : fr.grip[1];
    const W = this.world, R = this.rest;
    for (const i of this.fingers) { const pi = this.parent[i]; _rm.copy(R[pi]).invert().premultiply(W[pi]); W[i].multiplyMatrices(_rm, R[i]); const f = this.fingerTurn(i); if (f) W[i].multiply(f); }
    this.writeJ(J, ent, s);
    if (this.chains.length && !this.rigidOnly) { const now = _gameNow(), dt = RigClip.hold ? RigClip.holdDt || 0 : this.lastP != null ? Math.max(0, now - this.lastP) : 0; this.lastP = now;
      const caps = this.capsules(J, s); this.legTurns(J, W); for (const c of this.chains) c.step(W, dt, s, caps); RigChain.ring(this.chains.filter((c) => c.kind === 'skirt'), s); for (const c of this.chains) c.apply(W, s); }
    if (this.taken) { const now = _gameNow(); this.crackle.value = now + (this.ph || (this.ph = Math.random() * 100));
      this.glowU.value = 1.9 * Math.min(2.4, fr.glow == null ? 1 : fr.glow) * (0.8 + 0.35 * Math.abs(Math.sin(now * 37 + this.ph) * Math.sin(now * 13.7))); } // (held under the bloom's white: the blue must read as blue)
    else this.glowU.value = 1.6 * (fr.glow == null ? 1 : fr.glow) * RigClip.weight;
    this.fitEyes();
    for (let i = 0; i < this.bones.length; i++) this.bones[i].matrixWorld.copy(W[i]);
    this.mesh.visible = true; if (armed) Wp.mesh.visible = true;
    if (this.frames % 30 === 0) this.show(this.mode);
    this.ms += performance.now() - t0; this.frames++; RigClip.wearers.set(ent, this);
  }
  // forward kinematics: the turns (E, one a bone, null for none) and the hips' place in the root's frame → every bone's turn, place, matrix
  fk(E, hip, s) {
    const G = this.G, X = this.X, Q0 = this.Q0, H0 = this.head0, W = this.world, rq = this.rootQ, ord = this.order || (this.order = RigWear.order(this.parent));
    for (const i of ord) { const pi = this.parent[i], e = E[i];
      if (pi < 0) { G[i].copy(rq); X[i].copy(hip).multiplyScalar(s).applyQuaternion(rq).add(this.rootP); }
      else { G[i].copy(G[pi]); X[i].subVectors(H0[i], H0[pi]).multiplyScalar(s).applyQuaternion(G[pi]).add(X[pi]); }
      if (e) G[i].multiply(e);
      _rq.multiplyQuaternions(G[i], Q0[i]); W[i].compose(X[i], _rq, _ra.set(s, s, s)); }
  }
  // An arm's two bones + twist bones + wrist aimed cleanly onto a weapon's second grip or side rail; w how much
  reach(X_, at, w, mode = 'two', s = 1) {
    const ix = this.ix, a = ix['UpperArm' + X_], atw = ix['UpperArmTwist' + X_], b = ix['ForeArm' + X_], btw = ix['ForeArmTwist' + X_], c = ix['Hand' + X_];
    const m = ix['Middle1' + X_], idx1 = ix['Index1' + X_], pnk1 = ix['Pinky1' + X_];
    const G = this.G, P = this.X, H0 = this.head0, E = this.player.E;
    if (a === undefined || b === undefined || c === undefined) return;
    const A = P[a], B = P[b], C = P[c], la = A.distanceTo(B), lb = B.distanceTo(C);
    // 1. Target hand orientation aligned to weapon hilt ('two') or side rail ('rail')
    let gHand = null;
    const Wp = this.weapon;
    if (Wp && Wp.placed && m !== undefined && idx1 !== undefined && pnk1 !== undefined) {
      const y0 = _ra.subVectors(H0[idx1], H0[pnk1]).normalize();
      const z0 = _rb.subVectors(H0[m], H0[c]); z0.addScaledVector(y0, -z0.dot(y0)).normalize();
      const wpY = _rc.setFromMatrixColumn(Wp.M, 1).normalize();
      const wpZ = _rd.setFromMatrixColumn(Wp.M, 2).normalize();
      const gripY = _re.copy(wpY);
      const gripZ = _rf.copy(wpZ);
      if (mode === 'rail') {
        // palm presses toward the slab center from the rail
        const wpO = new THREE.Vector3().setFromMatrixPosition(Wp.M);
        gripZ.subVectors(wpO, at);
        gripZ.addScaledVector(gripY, -gripZ.dot(gripY));
        if (gripZ.lengthSq() < 1e-6) gripZ.copy(wpZ);
        else gripZ.normalize();
      }
      rigBasis(_rm, gripY, gripZ);
      rigBasis(_rn, y0, z0);
      _rm.multiply(_rn.transpose());
      gHand = new THREE.Quaternion().setFromRotationMatrix(_rm);
    }
    // 2. Palm center to wrist target using the TARGET hand orientation (not stale pre-IK wrist!)
    const T = at.clone();
    if (m !== undefined) {
      const palm0 = _ra.subVectors(H0[m], H0[c]).multiplyScalar(0.55 * s);
      if (gHand) palm0.applyQuaternion(gHand); else palm0.applyQuaternion(G[c]);
      T.sub(palm0);
    }
    // 2b. Anatomical scapular/clavicle protraction when target stretches near/past arm reach (+7-10 cm real human reach)
    const clav = ix['Clavicle' + X_];
    let Ause = A;
    let qParA = G[this.parent[a]];
    let eClav = null;
    if (clav !== undefined && this.parent[a] === clav) {
      const rawDist = A.distanceTo(T), maxReach = la + lb;
      if (rawDist > maxReach * 0.84) {
        const Cpos = P[clav];
        const vCur = new THREE.Vector3().subVectors(A, Cpos);
        const clavLen = vCur.length();
        const vTo = new THREE.Vector3().subVectors(T, Cpos);
        if (clavLen > 1e-4 && vTo.lengthSq() > 1e-6) {
          vCur.divideScalar(clavLen); vTo.normalize();
          const need = Math.min(1, (rawDist - maxReach * 0.84) / Math.max(0.05, maxReach * 0.24));
          const maxAng = (24 * Math.PI / 180) * need * w;
          const qFull = new THREE.Quaternion().setFromUnitVectors(vCur, vTo);
          const ang = 2 * Math.acos(Math.max(-1, Math.min(1, Math.abs(qFull.w))));
          if (ang > 1e-4) {
            const qStep = new THREE.Quaternion().identity().slerp(qFull, Math.min(1, maxAng / ang));
            const gClavNew = qStep.clone().multiply(G[clav]);
            const pClav = this.parent[clav];
            eClav = (pClav >= 0 ? G[pClav].clone().invert() : this.rootQ.clone().invert()).multiply(gClavNew);
            Ause = new THREE.Vector3().subVectors(H0[a], H0[clav]).multiplyScalar(s).applyQuaternion(gClavNew).add(Cpos);
            qParA = gClavNew;
          }
        }
      }
    }
    // 3. Two-bone IK with anatomical chest-relative elbow pole
    const dv = new THREE.Vector3().subVectors(T, Ause), dl = Math.min(la + lb - 1e-4, Math.max(Math.abs(la - lb) + 1e-4, dv.length()));
    if (dv.lengthSq() < 1e-10) return;
    dv.normalize();
    const sd = X_ === 'L' ? 1 : -1;
    const chestQ = ix.Chest !== undefined ? G[ix.Chest] : this.rootQ;
    const pole = new THREE.Vector3(sd * 0.9, -0.75, -0.65).applyQuaternion(chestQ);
    pole.addScaledVector(dv, -pole.dot(dv));
    if (pole.lengthSq() < 1e-6) pole.set(sd, -1, 0).applyQuaternion(this.rootQ).addScaledVector(dv, -dv.y);
    pole.normalize();
    const ca = Math.max(-1, Math.min(1, (la * la + dl * dl - lb * lb) / (2 * la * dl))), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const Bn = Ause.clone().addScaledVector(dv, la * ca).addScaledVector(pole, la * sa), Tn = Ause.clone().addScaledVector(dv, dl);
    const d1 = new THREE.Vector3().subVectors(Bn, Ause).normalize(), d2 = new THREE.Vector3().subVectors(Tn, Bn).normalize();
    const r1 = new THREE.Vector3().subVectors(H0[b], H0[a]).normalize(), r2 = new THREE.Vector3().subVectors(H0[c], H0[b]).normalize();
    const n0 = new THREE.Vector3(0, -sd, 0);
    let n = new THREE.Vector3().crossVectors(d1, d2);
    if (n.lengthSq() < 1e-6) n = new THREE.Vector3().crossVectors(d1, pole).negate();
    n.normalize();
    rigBasis(_rm, d1, n); rigBasis(_rn, r1, n0); _rm.multiply(_rn.transpose());
    const Ga = new THREE.Quaternion().setFromRotationMatrix(_rm);
    rigBasis(_rm, d2, n); rigBasis(_rn, r2, n0); _rm.multiply(_rn.transpose());
    const Gb = new THREE.Quaternion().setFromRotationMatrix(_rm);
    // 4. Parent-relative local turns + clean swing-twist distribution across UpperArmTwist & ForeArmTwist
    const qArmTot = qParA.clone().invert().multiply(Ga);
    let ea = qArmTot, eatw = null;
    if (atw !== undefined && this.parent[b] === atw && this.parent[atw] === a) {
      const qSw = new THREE.Quaternion(), qTw = new THREE.Quaternion();
      const th1 = _splitTwist(qArmTot, r1, qSw, qTw, false);
      ea = qSw.multiply(new THREE.Quaternion().setFromAxisAngle(r1, th1 * 0.55));
      eatw = new THREE.Quaternion().setFromAxisAngle(r1, th1 * 0.45);
    }
    const eb = Ga.clone().invert().multiply(Gb);
    let ebtw = null, ec = null;
    if (gHand) {
      const qHandTot = Gb.clone().invert().multiply(gHand);
      if (btw !== undefined && this.parent[c] === btw && this.parent[btw] === b) {
        const qSw = new THREE.Quaternion(), qTw = new THREE.Quaternion();
        const th2 = _splitTwist(qHandTot, r2, qSw, qTw, true);
        ebtw = new THREE.Quaternion().setFromAxisAngle(r2, th2 * 0.65);
        ec = new THREE.Quaternion().setFromAxisAngle(r2, th2 * 0.35).multiply(qSw);
      } else {
        ec = qHandTot;
      }
    }
    const blend = (bi, target) => {
      if (bi === undefined || !target) return;
      const buf = this._rqBuf || (this._rqBuf = {});
      const dst = buf[bi] || (buf[bi] = new THREE.Quaternion());
      if (E[bi]) dst.copy(E[bi]).slerp(target, w); else dst.identity().slerp(target, w);
      E[bi] = dst;
    };
    if (eClav) blend(clav, eClav);
    blend(a, ea); blend(atw, eatw); blend(b, eb); blend(btw, ebtw); blend(c, ec);
  }
  // the joints the game reads, from the bones: each joint the head of the bone that starts there, the trunk's frame the chest's, the
  // blade's tip and pommel the weapon's
  writeJ(J, ent, s) {
    const ix = this.ix, X = this.X, G = this.G, B = this.d.skel.build, o = this.jOff || (this.jOff = RigWear.jointOffsets(this));
    const put = (k, v) => { if (J[k]) J[k].copy(v); };
    put('hip', X[ix.Hips]);
    for (const sd of 'RL') { put('sh' + sd, X[ix['UpperArm' + sd]]); put('el' + sd, X[ix['ForeArm' + sd]]); put('ha' + sd, X[ix['Hand' + sd]]); put('hp' + sd, X[ix['UpLeg' + sd]]); put('kn' + sd, X[ix['Leg' + sd]]);
      if (J['ft' + sd]) J['ft' + sd].copy(X[ix['Foot' + sd]]).y -= B.ankleH * s; }
    const qc = G[ix.Chest], qh = G[ix.Head];
    if (J.torsoUp) J.torsoUp.set(0, 1, 0).applyQuaternion(qc); if (J.cF) J.cF.set(0, 0, 1).applyQuaternion(qc); if (J.cRt) J.cRt.set(-1, 0, 0).applyQuaternion(qc);
    if (J.faceF) J.faceF.set(0, 0, 1).applyQuaternion(qh); if (J.F) J.F.set(0, 0, 1).applyQuaternion(this.rootQ); if (J.Rt) J.Rt.set(-1, 0, 0).applyQuaternion(this.rootQ); if (J.root) J.root.copy(this.rootP);
    if (J.neck) J.neck.copy(o.neck).multiplyScalar(s).applyQuaternion(qc).add(X[ix.Chest]);
    if (J.head) J.head.copy(o.head).multiplyScalar(s).applyQuaternion(qh).add(X[ix.Head]);
    const Wp = this.weapon; if (Wp && Wp.ready) { if (J.tip) Wp.point('tip', J.tip); if (J.pom) Wp.point('pom', J.pom); if (J.bDir && J.tip && J.pom) J.bDir.subVectors(J.tip, J.pom).normalize(); }
  }
  // (where the game's neck and head points lie from the chest's and the head's bones, at rest)
  static jointOffsets(w) { const R = RigWear.restJoints(w.d.skel), H0 = w.head0, ix = w.ix; return { neck: R.neck.clone().sub(H0[ix.Chest]), head: R.head.clone().sub(H0[ix.Head]) }; }
  // the bones, parents before children
  static order(par) { const out = [], seen = new Uint8Array(par.length), go = (i) => { if (seen[i]) return; if (par[i] >= 0) go(par[i]); seen[i] = 1; out.push(i); }; for (let i = 0; i < par.length; i++) go(i); return out; }
  get fingers() { return this._fg || (this._fg = RigWear.order(this.parent).filter((i) => /^(Index|Middle|Ring|Pinky|Thumb)[123][LR]$/.test(this.names[i]))); }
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
    const f = this.fig, G = f.guns, now = _gameNow(), dt = this.lastC != null ? Math.min(0.1, Math.max(0, now - this.lastC)) : 1; this.lastC = now;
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
    const keep = new Set(); if (!this.weapon) for (const w of f.weaponParts || []) for (const o of [w.g, w.saya, w.kojiri]) if (o) o.traverse((c) => keep.add(c)); if (f.guns && !this.weapon) for (const k in f.guns) f.guns[k].traverse((c) => keep.add(c));
    if (f.eyes && this.eyes) { f.eyes.g.traverse((c) => keep.add(c)); for (const t of f.eyes.tr) keep.add(t.m); }
    const hide = mode === 'model'; f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow || (this.weapon && o === this.weapon.mesh)) return; if (keep.has(o)) { if (o.userData.msLayer !== undefined) o.layers.mask = o.userData.msLayer; return; } if (o.userData.msLayer === undefined) o.userData.msLayer = o.layers.mask; o.layers.mask = hide ? 0 : o.userData.msLayer; });
  }
  gunsIn() {}
  dispose() { this.geo.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); if (this.weapon) this.weapon.dispose(); }
  stats() { return { msPerFrame: +(this.ms / Math.max(1, this.frames)).toFixed(2), frames: this.frames, bones: this.bones.length, rig: true, clip: this.player ? this.player.now() : null, weapon: this.weapon ? this.weapon.name : null, chains: this.chains.length, eyes: !!this.eyes, swing: this.chains.map((c) => +c.dev().toFixed(3)) }; }
}

// A chain that hangs (a tail of hair, a skirt's panel): its joints as points that keep their momentum, fall, are drawn back toward where the
// body carries them (the chain as its parent holds it at rest), keep their lengths, stay within a reach of that place, and stay out of the
// body's capsules no nearer than they were at rest; each bone then turned from where the body carries it to where its points went.
class RigChain {
  constructor(w, c) {
    this.w = w; this.kind = c.kind; this.ring = c.ring; this.nRing = c.kind === 'skirt' ? (w.d.skel.chains || []).filter((q) => q.kind === 'skirt').length : null; this.b = c.bones.map((n) => w.ix[n]); const n = this.b.length + 1;
    this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.q = Array.from({ length: n }, () => new THREE.Vector3()); this.t = Array.from({ length: n }, () => new THREE.Vector3());
    const K = RigChain.KIND[c.kind] || RigChain.KIND.hair; Object.assign(this, K, c.phys || {}); this.ok = false; // (c.phys: a chain's own swing, its rig file's: Vee's long ponytail heavier, looser, further from where the head carries it) this.lim = null;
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
    if (!this.ok) { for (let j = 0; j < n; j++) { p[j].copy(t[j]); q[j].copy(t[j]); } this.ok = true; return; } // (never stepped: where the body has them, even with the clock held)
    if (dt <= 0) return; // (the clock held: as they were left, the viewer's hold, a film's frame drawn twice)
    if (dt > 0.25 || p[0].distanceTo(t[0]) > 1) { for (let j = 0; j < n; j++) { p[j].copy(t[j]); q[j].copy(t[j]); } this.ok = true; return; } // (the first frame, a cut, a long gap: at rest where the body has them)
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

// ── A weapon in a rigged hand (2026-11-28, the Club Fight slice): a one-bone rig file (dev/tools/blender/weapon-model.py), its own frame
// the grip's middle at the origin, +y to the tip, +z its edge's (or its bores') way. Held in the right hand: its grip across the palm, along
// the knuckles' line from the little finger to the index (a fist round a hilt), its edge the way the fingers point; so whatever turns the
// hand turns the blade, in every clip, with nothing of its own to key ──
class RigWeapon {
  constructor(w, d, tex, name) {
    this.w = w; this.d = d; this.name = name; this.skel = d.skel; this.M = new THREE.Matrix4(); this.ready = true;
    const g = this.geo = new THREE.BufferGeometry(), nor = new Float32Array(d.nv * 3); for (let i = 0; i < d.nv * 3; i++) nor[i] = d.nor8[i] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
    const gl = new Float32Array(d.nv); for (let i = 0; i < d.nv; i++) gl[i] = d.glow[i] / 255; g.setAttribute('glow', new THREE.BufferAttribute(gl, 1));
    this.glowU = { value: 1.8 }; this.mat = ModelSkin.material(tex, this, { skinned: true, glow: true, glowU: this.glowU }); w.fig.mats.push(this.mat);
    const m = this.mesh = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.visible = false; m.isModelWear = true; m.layers.mask = w.mesh.layers.mask;
    w.fig.dress.add(m);
  }
  // the grip in the right hand, from its bones now (w.X: their places)
  place(w, s) {
    const X = w.X, ix = w.ix, y = _ra.subVectors(X[ix.Index1R], X[ix.Pinky1R]).normalize(), z = _rb.subVectors(X[ix.Middle1R], X[ix.HandR]); z.addScaledVector(y, -z.dot(y)).normalize();
    const x = _rc.crossVectors(y, z), o = _rd.copy(X[ix.HandR]).lerp(X[ix.Middle1R], 0.55);
    this.M.makeBasis(x, y, z).scale(new THREE.Vector3(s, s, s)).setPosition(o); if (this.inGroup) this.mesh.matrix.copy(this.M); else this.mesh.matrixWorld.copy(this.M); this.mesh.layers.mask = w.mesh.layers.mask; this.placed = true;
    this.glowU.value = 1.8 * RigClip.weight * (w.player && w.player.frame && w.player.frame.glow != null ? w.player.frame.glow : 1);
  }
  // a point of it in the world: its tip, its pommel, or a named grip of the file's (two: the second hand's; rail: the side rail's)
  point(k, out) { const S = this.skel, p = k === 'tip' ? [0, S.tip, 0] : k === 'pom' ? [0, S.pommel, 0] : (S.grip && S.grip[k]) || [0, 0, 0]; out.set(p[0], p[1], p[2]).applyMatrix4(this.M);
    // (a rail on each face, rail and railB: the off hand takes the one on its own side, nearer its shoulder)
    const q = k === 'rail' && S.grip && S.grip.railB, w = this.w; if (q && w.X) { const sh = w.X[w.ix.UpperArmL], b = _rd.set(q[0], q[1], q[2]).applyMatrix4(this.M); if (sh && b.distanceToSquared(sh) < out.distanceToSquared(sh)) out.copy(b); }
    return out; }
  // its barrel mouths in the world (wave 5, the Bulkhead's three bores, top to bottom: the file's muzzles) and the way they fire (its +y);
  // null for a weapon without them or not yet placed
  muzzles(out, dir) { const m = this.skel.muzzles; if (!m || !this.placed) return null;
    for (let i = 0; i < m.length; i++) (out[i] || (out[i] = new THREE.Vector3())).set(m[i][0], m[i][1], m[i][2]).applyMatrix4(this.M);
    if (dir) dir.setFromMatrixColumn(this.M, 1).normalize(); return out; }
  dispose() { this.geo.dispose(); this.mat.dispose(); if (this.mesh.parent) this.mesh.parent.remove(this.mesh); }
}

// ── RigClip: a rigged body played from baked skeletal clips (2026-11-28; ?slice=club only) ──
// A clip pack (dev/motion/rigclips.mjs bakes it: models/clips/<pack>.<hero>.json): 30 frames a second, each frame every keyed bone's turn
// from its parent in the figure's axes at rest (int16 quaternions), the hips' place in the root's frame, the root's own travel (its motion,
// taken out of the body and handed to whoever moves the hero: rootDelta), and channels: how closed each hand is, the second hand on the
// weapon, the Weight's glow in the seams. Clips are chosen from what the game's animator plays (RigClip.rules: its clip's name), else from
// the speed; between two the turns are eased across (fade). With no pack, or a body thrown (a ragdoll), the 15-point rig drives it as before.
const _LOCO_CLIPS = new Set(['walk', 'run', 'sprint', 'ram']);
const _LAYERABLE_CLIPS = new Set(['guard', 'charge', 'hookFire', 'hookReel', 'parryL', 'parryR', 'parryHigh']);
const _LOWER_RE = /^(UpLeg|Leg|Foot|Toe)[LR]$/;

class RigClipPlayer {
  constructor(w, pack) {
    this.w = w; this.pack = pack; const nb = w.names.length; this.map = pack.bones.map((n) => (w.ix[n] === undefined ? -1 : w.ix[n]));
    this.isLower = new Uint8Array(nb);
    this.hipsIdx = w.ix.Hips !== undefined ? w.ix.Hips : -1;
    for (let i = 0; i < nb; i++) if (_LOWER_RE.test(w.names[i])) this.isLower[i] = 1;
    this.E = new Array(nb).fill(null);
    this.q = w.names.map(() => new THREE.Quaternion());
    this.curQ = w.names.map(() => new THREE.Quaternion());
    this.snapQ = w.names.map(() => new THREE.Quaternion());
    this.lowQ = w.names.map(() => new THREE.Quaternion());
    this.hip = new THREE.Vector3(); this.curHip = new THREE.Vector3(); this.snapHip = new THREE.Vector3(); this.lowHip = new THREE.Vector3();
    this.curCh = { grip: [0, 0], two: 0, glow: 1, twoAt: 'two' };
    this.snapCh = { grip: [0, 0], two: 0, glow: 1, twoAt: 'two' };
    this.hasCur = false; this.snapOn = false;
    this.a = null; this.low = null; this.lowWeight = 0;
    this.fade = 1; this.fadeDur = 0.12; this.last = null;
    this.rootDelta = { x: 0, z: 0, yaw: 0 }; this.frame = null; this.atk = 0; this.lastAnim = null;
  }
  has(name) { return !!this.pack.clips[name]; }
  now() { return this.a ? this.a.name : null; }
  active(ent) { return RigClip.on && !(ent && (ent.ragdoll || ent.rag || ent.ragOn)); }
  play(name, o = {}) {
    const c = this.pack.clips[name]; if (!c) return false; if (this.a && this.a.name === name && !o.restart) return true;
    const prev = this.a;
    // capture the exact currently-displayed blended pose so rapid mid-fade interrupts NEVER pop
    if (this.hasCur) {
      for (const bi of this.map) if (bi >= 0) this.snapQ[bi].copy(this.curQ[bi]);
      this.snapHip.copy(this.curHip);
      this.snapCh.grip[0] = this.curCh.grip[0]; this.snapCh.grip[1] = this.curCh.grip[1];
      this.snapCh.two = this.curCh.two; this.snapCh.glow = this.curCh.glow; this.snapCh.twoAt = this.curCh.twoAt;
      this.snapOn = true;
    } else {
      this.snapOn = false;
    }
    // stride-phase preservation across walk / run / sprint / ram loops
    let t0 = 0;
    if (!o.restart && o.t == null && prev && _LOCO_CLIPS.has(prev.name) && _LOCO_CLIPS.has(name)) {
      const Dp = prev.c.n / this.pack.fps, Dn = c.n / this.pack.fps;
      if (Dp > 1e-4 && Dn > 1e-4) t0 = (((prev.t % Dp) + Dp) % Dp / Dp) * Dn;
    }
    this.a = { name, c, t: t0, speed: o.speed || 1 };
    this.fade = this.snapOn ? 0 : 1;
    this.fadeDur = o.fade != null ? o.fade : c.fade != null ? c.fade : (_LOCO_CLIPS.has(name) && prev && _LOCO_CLIPS.has(prev.name) ? 0.14 : 0.09);
    return true;
  }
  // a clip's data, unpacked once
  static unpack(c, nb) {
    if (c._q) return c; const b64 = (t, C) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new C(u.buffer); };
    c._q = b64(c.q, Int16Array); c._h = b64(c.hip, Float32Array); c._r = b64(c.root, Float32Array); c.nb = nb; return c;
  }
  // a clip at its time: the turns (Q: one a bone, the player's own), the hips, the channels
  sample(st, Q, hip, ch) {
    const c = RigClipPlayer.unpack(st.c, this.pack.bones.length), n = c.n, f = st.t * this.pack.fps, i0 = Math.min(n - 1, Math.floor(f)), i1 = c.loop ? (i0 + 1) % n : Math.min(n - 1, i0 + 1), u = Math.min(1, f - Math.floor(f)), nb = c.nb, q = c._q, k = 1 / 32767;
    for (let j = 0; j < nb; j++) { const bi = this.map[j]; if (bi < 0) continue; const a = (i0 * nb + j) * 4, b = (i1 * nb + j) * 4, sg = q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3] < 0 ? -1 : 1;
      Q[bi].set((q[a] + (q[b] * sg - q[a]) * u) * k, (q[a + 1] + (q[b + 1] * sg - q[a + 1]) * u) * k, (q[a + 2] + (q[b + 2] * sg - q[a + 2]) * u) * k, (q[a + 3] + (q[b + 3] * sg - q[a + 3]) * u) * k).normalize(); }
    const h = c._h; hip.set(h[i0 * 3] + (h[i1 * 3] - h[i0 * 3]) * u, h[i0 * 3 + 1] + (h[i1 * 3 + 1] - h[i0 * 3 + 1]) * u, h[i0 * 3 + 2] + (h[i1 * 3 + 2] - h[i0 * 3 + 2]) * u);
    const lin = (A) => (A ? A[i0] + (A[i1] - A[i0]) * u : null);
    if (ch) { ch.grip[0] = lin(c.gripR) || 0; ch.grip[1] = lin(c.gripL) || 0; ch.two = lin(c.two) || 0; ch.glow = c.glow ? lin(c.glow) : 1; ch.twoAt = c.twoAt || 'two'; }
  }
  // the root's travel over a clip from t0 to t1 (its own frame: x its left, z its front, and its turn)
  travel(st, t0, t1) {
    const c = st.c, R = c._r, n = c.n; if (n < 2) return [0, 0, 0];
    const at = (t) => { const f = Math.min(n - 1, Math.max(0, t * this.pack.fps)), i = Math.min(n - 2, Math.floor(f)), u = f - i; return [R[i * 3] + (R[i * 3 + 3] - R[i * 3]) * u, R[i * 3 + 1] + (R[i * 3 + 4] - R[i * 3 + 1]) * u, R[i * 3 + 2] + (R[i * 3 + 5] - R[i * 3 + 2]) * u]; };
    if (t1 >= t0) { const a = at(t0), b = at(t1); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }
    const D = (n - 1) / this.pack.fps, a = at(t0), e = at(D), z = at(0), b = at(t1); return [e[0] - a[0] + b[0] - z[0], e[1] - a[1] + b[1] - z[1], e[2] - a[2] + b[2] - z[2]]; // (wrapped: a loop's end, then its start)
  }
  // this frame: runs on Time.game (true hitstop freeze & slow-mo), pose-capture inertialization, stride-phase sync, upper/lower layering
  step(ent) {
    const now = _gameNow();
    let dt = this.last == null || RigClip.hold ? 0 : Math.min(0.1, Math.max(0, now - this.last));
    this.last = now;
    if (ent && ent.frozenT > 1e-4 && !RigClip.hold) dt = 0; // per-enemy hit freeze holds exact impact pose
    RigClip.choose(ent, this);
    const adv = (st) => { if (!st) return 0; const D = st.c.n / this.pack.fps, t0 = st.t; st.t += dt * st.speed; if (st.c.loop) st.t = ((st.t % D) + D) % D; else st.t = Math.min(st.t, D - 1e-4); return t0; };
    const t0 = adv(this.a);
    this.fade = Math.min(1, this.fade + (this.fadeDur > 0 ? dt / this.fadeDur : 1));
    if (this.fade >= 1) this.snapOn = false;
    const ch = this.ch || (this.ch = { grip: [0, 0], two: 0, glow: 1, twoAt: 'two' }), E = this.E;
    for (let i = 0; i < E.length; i++) E[i] = null;
    if (this.a) {
      this.sample(this.a, this.q, this.hip, ch);
      const d = this.travel(this.a, t0, this.a.t); this.rootDelta.x = d[0]; this.rootDelta.z = d[1]; this.rootDelta.yaw = d[2];
    } else {
      this.hip.copy(this.w.head0[this.w.ix.Hips]);
    }
    // upper/lower body layering: moving while guarding, charging, hooking, or exiting a parry drives legs from locomotion instead of skating
    const sp = ent ? Math.hypot(ent.vx || 0, ent.vz || 0) : 0;
    const wantLow = !RigClip.hold && this.a && _LAYERABLE_CLIPS.has(this.a.name) && ent && ent.onGround && sp > 0.65;
    if (wantLow) {
      const ln = sp > 3.2 && this.has('run') ? 'run' : this.has('walk') ? 'walk' : null;
      if (ln) {
        const lc = this.pack.clips[ln];
        if (!this.low || this.low.name !== ln) {
          let lt = 0;
          if (this.low) { const Dp = this.low.c.n / this.pack.fps, Dn = lc.n / this.pack.fps; if (Dp > 1e-4) lt = (((this.low.t % Dp) + Dp) % Dp / Dp) * Dn; }
          this.low = { name: ln, c: lc, t: lt, speed: 1 };
        }
        this.low.speed = Math.max(0.65, Math.min(1.45, sp / (ln === 'run' ? 3.6 : 1.7)));
        adv(this.low);
        const targetW = Math.min(1, Math.max(0, (sp - 0.65) / 1.35));
        this.lowWeight += (targetW - this.lowWeight) * Math.min(1, dt * 14 + (dt === 0 ? 0 : 0.05));
      }
    } else {
      this.lowWeight = Math.max(0, this.lowWeight - dt * 10);
      if (this.lowWeight <= 1e-3) this.low = null;
    }
    if (this.low && this.lowWeight > 0.01 && this.a) {
      this.sample(this.low, this.lowQ, this.lowHip, null);
      const lw = this.lowWeight;
      for (const bi of this.map) {
        if (bi < 0) continue;
        if (this.isLower[bi]) this.q[bi].slerp(this.lowQ[bi], lw);
        else if (bi === this.hipsIdx) this.q[bi].slerp(this.lowQ[bi], lw * 0.4);
      }
      this.hip.y += (this.lowHip.y - this.hip.y) * lw * 0.35;
    }
    // pose-capture inertialized blend from outgoing snapshot (zero mid-fade pops, zero heap allocations)
    if (this.snapOn && this.fade < 1 && this.a) {
      const k = 1 - Math.pow(1 - this.fade, 2.6);
      for (const bi of this.map) {
        if (bi < 0) continue;
        _rq2.copy(this.snapQ[bi]).slerp(this.q[bi], k);
        this.q[bi].copy(_rq2);
      }
      _ra.copy(this.snapHip).lerp(this.hip, k); this.hip.copy(_ra);
      ch.grip[0] = this.snapCh.grip[0] + (ch.grip[0] - this.snapCh.grip[0]) * k;
      ch.grip[1] = this.snapCh.grip[1] + (ch.grip[1] - this.snapCh.grip[1]) * k;
      ch.two = this.snapCh.two + (ch.two - this.snapCh.two) * k;
      ch.glow = this.snapCh.glow + (ch.glow - this.snapCh.glow) * k;
    }
    if (this.a) {
      for (const bi of this.map) if (bi >= 0) { E[bi] = this.q[bi]; this.curQ[bi].copy(this.q[bi]); }
      this.curHip.copy(this.hip);
      this.curCh.grip[0] = ch.grip[0]; this.curCh.grip[1] = ch.grip[1];
      this.curCh.two = ch.two; this.curCh.glow = ch.glow; this.curCh.twoAt = ch.twoAt;
      this.hasCur = true;
    }
    if (RigClip.rootMotion && ent && this.a && this.a.c.rootMotion) { const y = ent.yaw || 0, c = Math.cos(y), s = Math.sin(y), sc = ent.scale || 1; ent.x += (this.rootDelta.x * c + this.rootDelta.z * s) * sc; ent.z += (-this.rootDelta.x * s + this.rootDelta.z * c) * sc; }
    return (this.frame = { E, hip: this.hip, grip: ch.grip, two: ch.two, twoAt: ch.twoAt, glow: ch.glow });
  }
}

const RigClip = {
  on: false, weight: 1, rootMotion: false, hold: false, holdDt: 0, forced: {}, _names: null, wearers: new WeakMap(),
  // The flow turned round: the game solves a hero's joints from its pose (js/rig.js solveRig) and reads them for the rest of the tick (hits,
  // trails, parries, co-op). With a clip playing, the body is played right there and its joints written over the solved ones, so every
  // reader that tick has the clip's body; the figure's own update then only draws it (fresh)
  hookSolve() {
    if (this._hooked || typeof solveRig !== 'function') return; this._hooked = true; const sr = solveRig, self = this;
    window.solveRig = function (ent, J) { const r = sr.apply(this, arguments); const w = self.on && ent && J && J === ent.J && self.wearers.get(ent);
      if (w && w.player && w.player.active(ent)) { try { w.played(J, ent); w.fresh = true; } catch (e) { console.warn('RigClip: solve', e); } } return r; };
  },
  // what the game's animator plays, by its clip's name, to the clip played (attack: the pack's attack1, 2, 3 in turn, a new one each new swing)
  rules: [[/stagger|hurt|flinch|reel|knock/i, 'stagger'], [/parry|deflect|guard|block|counter/i, 'parry'], [/dash|dodge|slide|evade|roll/i, 'dash'], [/blast|breach|shoot|fire/i, 'blast'],
    [/ram|shove|bulldoz|charge/i, 'ram'], [/dive|plunge|aerial|slam|meteor/i, 'air'], [/slash|cut|strike|swing|attack|combo|cleave|stroke|heavy|light/i, 'attack']],
  // a clip held on a hero whatever the game plays (the dev tools' films; null lets go)
  force(hero, name) { if (name) this.forced[hero] = name; else delete this.forced[hero]; },
  nameOf(clip) {
    if (!clip) return ''; if (typeof clip === 'function') return clip.name || '';
    if (!this._names && typeof A !== 'undefined') { this._names = new Map(); for (const k in A) { const v = A[k]; if (v && (typeof v === 'object' || typeof v === 'function')) this._names.set(v, k); } }
    return (this._names && this._names.get(clip)) || clip.name || '';
  },
  // the state's own choice (2026-11-28, wave 3: js/clubslice.js sets it): what the body is doing (its state, its attack, in the air or
  // landing, parrying which way) to the clip, before any guess from the animator's clip name. It answers a name, or { n, id, t, speed, fade }:
  // a new id restarts the clip (a new cut of the same name), t holds the clip to the game's own clock (a cut's hit on its frame)
  pick: null,
  choose(ent, P) {
    const f = (ent && ent.rclipForce) || this.forced[P.w.hero]; if (f) { P.play(f); return; } // (ent.rclipForce: one body's own, the films' Taken)
    if (this.pick) { let r = null; try { r = this.pick(ent, P); } catch (e) { r = null; }
      if (r) { const o = typeof r === 'string' ? { n: r } : r, n = P.has(o.n) ? o.n : o.alt && P.has(o.alt) ? o.alt : null;
        if (n) { const fresh = o.id !== undefined && o.id !== P.pickId; P.pickId = o.id; P.play(n, { restart: fresh, fade: o.fade });
          if (o.t != null && P.a) P.a.t = Math.max(0, Math.min(o.t, P.a.c.n / P.pack.fps - 1e-4)); if (P.a) P.a.speed = o.speed != null ? o.speed : o.t != null ? 0 : 1; P.lastAnim = null; return; } } }
    const an = ent && ent.anim, cur = an && (an.clip || an.proc), name = this.nameOf(cur);
    for (const [re, to] of this.rules) if (name && re.test(name)) {
      if (to === 'attack') { if (cur !== P.lastAnim) { P.atk = P.atk % 3 + 1; P.lastAnim = cur; P.play('attack' + P.atk, { restart: true }); } return; }
      if (P.has(to)) { if (cur !== P.lastAnim) { P.lastAnim = cur; P.play(to, { restart: true }); } return; }
    }
    P.lastAnim = null; const sp = ent ? Math.hypot(ent.vx || 0, ent.vz || 0) : 0, name2 = sp < 0.35 ? 'idle' : sp < 4.6 || !P.has('sprint') ? 'run' : 'sprint';
    P.play(name2); if (P.a && P.a.name !== 'idle') P.a.speed = Math.max(0.7, Math.min(1.35, sp / (P.a.name === 'run' ? 3.6 : 6.5)));
  },
};

// ── who wears a rigged model: under ?slice=club (and not the stand-in's ?bot=1 frame), both heroes, each with their weapon in hand and the
// Club Fight's clips playing them; nowhere else (a stale localStorage cs3_crig from the old ?crig=1 is ignored) ──
const CRig = {
  on: false, slice: false, v: 24, // (24: studio-rigged Meshy Vee with isolated sculpted ponytail, skirt chains, normal & roughness maps)
  heroes: { clyde: { base: 'models/clyde_b', weapon: 'models/w_bulkhead', clips: 'models/clips/club.clyde.json' }, vee: { base: 'models/vee_b', weapon: 'models/w_long_cutter', clips: 'models/clips/club.vee.json' } },
  // the Taken (wave 4, ?slice=club): every slice enemy (a CastFigure of kind 'taken', js/cast.js) wears the Taken colonist built clean in
  // Blender (dev/tools/blender/taken-model.py: 9.7k triangles on the heroes' skeleton and a ring of 8 skirt chains), the ripped club pipe in
  // its hand, its own clip pack (dev/motion/takenclips.mjs); each its coat's shade (one of three) and its height its own (js/clubslice.js)
  taken: { base: 'models/taken_b', weapon: 'models/w_pipe', clips: 'models/clips/club.taken.json' },
  get data() { return this.heroes.clyde.data; },
  init() {
    this.slice = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search) && !/[?&]bot=1\b/.test(location.search); // (ClubSlice.on's own test: js/clubslice.js loads after this file)
    this.on = this.slice; RigClip.on = this.slice; if (this.slice) RigClip.hookSolve();
    if (!this.on || typeof HeroFigure === 'undefined') return;
    for (const hero of this.slice ? ['clyde', 'vee'] : ['clyde']) { const h = this.heroes[hero];
      RigModel.load(h.base).then((d) => { h.data = d; this.build(hero, d.skel.build); }).catch((e) => console.warn('CRig', hero, e));
      if (this.slice) {
        RigModel.load(h.weapon).then((d) => { h.wdata = d; }).catch((e) => console.warn('CRig weapon', hero, e));
        fetch(h.clips + '?v=' + this.v).then((r) => (r.ok ? r.json() : Promise.reject(new Error(h.clips + ': ' + r.status)))).then((p) => { h.pack = p; }).catch((e) => console.warn('CRig clips', hero, e));
      } }
    if (this.slice) { const T = this.taken;
      RigModel.load(T.base).then((d) => { T.data = d; }).catch((e) => console.warn('CRig taken', e));
      { const im = new Image(); im.onload = () => { T.img = im; }; im.onerror = () => { console.warn('CRig taken: no palette'); T.img = false; }; im.src = T.base + '.jpg?v=' + this.v; }
      RigModel.load(T.weapon).then((d) => { T.wdata = d; }).catch((e) => console.warn('CRig taken weapon', e));
      fetch(T.clips + '?v=' + this.v).then((r) => (r.ok ? r.json() : Promise.reject(new Error(T.clips + ': ' + r.status)))).then((p) => { T.pack = p; }).catch((e) => console.warn('CRig taken clips', e)); } // (worn by hookTaken, which js/clubslice.js calls: js/cast.js loads after this file)
    this.hook();
  },
  // the Taken's coat in three shades (the palette's coat and lining columns, x 64-127 of models/taken_b.jpg, tinted on a canvas): a crowd of
  // one cut of cloth, each its own wear of it
  // (made once the palette's picture has come (taken.img, a part of the Taken being ready): a canvas texture made empty and filled later
  // kept its first size on the GPU, and the bodies drew black)
  takenTex(i) { const T = this._ttex || (this._ttex = []), k = i % 3; if (T[k]) return T[k]; const im = this.taken.img; if (!im) return this.texture(this.taken.base);
    const K = [[1, 1, 1], [0.8, 0.82, 0.86], [1.08, 1.04, 0.98]][k], c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0); const w = im.width, x0 = Math.round(w * 64 / 256), x1 = Math.round(w * 128 / 256), D = g.getImageData(x0, 0, x1 - x0, im.height);
    for (let j = 0; j < D.data.length; j += 4) for (let q = 0; q < 3; q++) D.data[j + q] = Math.min(255, D.data[j + q] * K[q]);
    g.putImageData(D, x0, 0); const t = T[k] = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; },
  // a Taken body (CastFigure kind 'taken') wearing the model: its game body set to the model's lengths, the rig's clips playing it, the
  // procedural shade never built; its rim and hit's white reach the model's material. A body thrown dead (a ragdoll) is the rig's 15 joints
  // driving the same bones (RigWear.pose), as the heroes'
  hookTaken() {
    if (this._takenHooked || typeof CastFigure === 'undefined') return; this._takenHooked = true; const C = CastFigure.prototype, up = C.update, dis = C.dispose, self = this, T = this.taken;
    C.update = function (J, ent) {
      if (this.wear === undefined && this.kind === 'taken' && T.data && T.wdata && T.pack && T.img !== undefined) {
        try { const B = T.data.skel.build; this.mats = this.mats || []; if (!this.dress) { this.dress = new THREE.Group(); this.group.add(this.dress); }
          if (ent && ent.build && !ent.takenBuild) { ent.build = ent.takenBuild = { ...ent.build, hipH: B.hipH, torso: B.torso, neck: B.neck, headR: B.headR, ua: B.ua, fa: B.fa, th: B.th, sh: B.sh, sw: B.sw, hipW: B.hipW }; this.build = ent.build; }
          const w = this.wear = new RigWear(this, T.data, self.takenTex(ent && ent.takenShade != null ? ent.takenShade : (CastFigure.tk = (CastFigure.tk || 0) + 1)));
          w.hero = 'taken'; w.player = new RigClipPlayer(w, T.pack); w.weapon = new RigWeapon(w, T.wdata, self.texture(T.weapon), 'w_pipe'); w.show('model');
          // (a body thrown, lying, getting up is turned about its hips by its figure's group (js/bodies.js bodyRender): the skin bound detached so
          // the group's turn reaches it (attached, three took the group's turn back out and the downed stood upright), the pipe the group's child)
          w.mesh.bindMode = 'detached'; w.mesh.bindMatrixInverse.identity(); w.weapon.inGroup = true; w.weapon.mesh.matrixWorldAutoUpdate = true;
          // (its rim the slice's cool white Fresnel, as the targets light them; the game's own signs kept: a hit's white, a broken guard's gold)
          const U = w.mat.uniforms, sr = this.setRim, sh = this.setHit, rim0 = ent && ent.cfg ? ent.cfg.rim : null;
          this.setRim = function (c, i) { sr.call(this, c, i); U.uRim.value.set(c === rim0 ? '#c4d8ff' : c); if (i !== undefined) U.uRimI.value = i; };
          this.setHit = function (v) { sh.call(this, v); U.uHit.value = v; };
        } catch (e) { console.warn('CRig: Taken not worn', e); this.wear = false; } }
      const w = this.wear;
      if (w && w.isRig) { Figure.prototype.update.call(this, J, ent);
        try { w.pose(J, ent); return; } catch (e) { console.warn('CRig: Taken taken off', e); w.show('ours'); w.mesh.visible = false; if (w.weapon) w.weapon.mesh.visible = false; this.wear = false; } }
      return up.apply(this, arguments);
    };
    C.dispose = function () { if (this.wear && this.wear.isRig) { this.wear.dispose(); this.wear = null; } return dis.apply(this, arguments); };
  },
  // the body the model's (the rig file's lengths): the game's joints then land on its skeleton's (with a clip playing they are its own)
  build(hero, B) { const L = { hipH: B.hipH, torso: B.torso, neck: B.neck, headR: B.headR, ua: B.ua, fa: B.fa, th: B.th, sh: B.sh, sw: B.sw, hipW: B.hipW };
    if (hero === 'vee') { Object.assign(BUILD.vee, L); return; }
    const body = window.applyClydeBody; window.applyClydeBody = function () { if (body) body(); Object.assign(BUILD.clyde, L); }; window.applyClydeBody(); },
  texture(base, suffix = '.jpg', linear = false) { const key = base + suffix, T = this._tex || (this._tex = {}); if (!T[key]) { const t = T[key] = new THREE.TextureLoader().load(key + '?v=' + this.v); t.flipY = false; t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; } return T[key]; },
  maps(base, skel) { const m = skel && skel.maps; if (!m) return null; return { normal: m.normal ? this.texture(base, m.normal, true) : null, rough: m.rough ? this.texture(base, m.rough, true) : null }; },
  hook() {
    const H = HeroFigure.prototype, up = H.update, dis = H.dispose, self = this;
    H.update = function (J, ent) {
      const r = up.apply(this, arguments), hero = this.look === DRESS.clyde ? 'clyde' : this.look === DRESS.vee && self.slice ? 'vee' : null, h = hero && self.heroes[hero];
      if (this.wear === undefined && h && h.data) { try { this.wear = new RigWear(this, h.data, self.texture(h.base), self.maps(h.base, h.data.skel)); this.wear.hero = hero; } catch (e) { this.wear = false; console.warn('CRig: not worn', e); } }
      const w = this.wear;
      if (w && w.isRig && h && self.slice) { // (what may arrive after the body: its clips, its weapon)
        if (!w.player && h.pack) w.player = new RigClipPlayer(w, h.pack);
        if (w.weapon === null && h.wdata) try { w.weapon = new RigWeapon(w, h.wdata, self.texture(h.weapon), h.weapon.split('/').pop()); w.show(w.mode); } catch (e) { console.warn('CRig: no weapon', e); w.weapon = false; } }
      if (w && w.isRig) { try { w.pose(J, ent); } catch (e) { console.warn('CRig: taken off', e); w.show('ours'); w.mesh.visible = false; if (w.weapon) w.weapon.mesh.visible = false; this.wear = false; } }
      return r;
    };
    H.dispose = function () { if (this.wear && this.wear.isRig) { this.wear.dispose(); this.wear = null; } return dis.apply(this, arguments); };
  },
};
CRig.init();
