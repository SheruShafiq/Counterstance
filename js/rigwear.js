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
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'CSR1') throw new Error('not a CSR1 rig');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), nb = dv.getUint32(12, true); let o = 16;
    const take = (C, n, pad = 0) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT + pad; return a; };
    const pos = take(Float32Array, nv * 3), nor8 = take(Int8Array, nv * 3, (4 - ((nv * 3) % 4)) % 4), uv = take(Float32Array, nv * 2), ji = take(Uint8Array, nv * 4), jw = take(Uint8Array, nv * 4), idx = take(Uint32Array, ni);
    if (nb !== skel.bones.length) throw new Error('rig: ' + nb + ' bones in the mesh, ' + skel.bones.length + ' in the skeleton');
    return { nv, ni, nb, pos, nor8, uv, ji, jw, idx, skel };
  },
  load(base) {
    return Promise.all([fetch(base + '.rig').then((r) => { if (!r.ok) throw new Error(base + '.rig: ' + r.status); return r.arrayBuffer(); }), fetch(base + '.rig.json').then((r) => r.json())]).then(([b, s]) => RigModel.parse(b, s));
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
    this.mat = ModelSkin.material(tex, this, { skinned: true, eyes: null }); fig.mats.push(this.mat);
    const m = this.mesh = new THREE.SkinnedMesh(g, this.mat); m.frustumCulled = false; m.isModelWear = true; m.visible = false;
    m.bind(new THREE.Skeleton(this.bones, this.rest.map((r) => r.clone().invert())), new THREE.Matrix4());
    fig.dress.add(m);
    this.curl = [{ c: 0 }, { c: 0 }];
    this.restSpec = this.spec(RigWear.restJoints(S), null, 1).map((o) => ({ pos: o.pos.clone(), dir: o.dir.clone(), hint: o.hint.clone(), on: o.on })); this.specOut = null; // (every bone's frame at rest, made as it is made each frame)
  }
  // the game's joints as the skeleton stands at rest (yaw 0: the front +z, the figure's right −x), the build's own
  static restJoints(S) {
    const J = {}, P = S.joints, v = (a) => new THREE.Vector3(...a);
    for (const k in P) J[k] = v(P[k]);
    J.neckA = J.neck; J.neck = new THREE.Vector3(0, J.hip.y + S.build.torso, J.hip.z); // (the game's neck point, 5 cm over the shoulders; neckA the skeleton's)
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
    const limb = (S0, E0, W0, pole, upN, twN, loN, lotN) => {
      const du = new THREE.Vector3().subVectors(E0, S0).normalize(), df = new THREE.Vector3().subVectors(W0, E0).normalize();
      let flex = df.clone().addScaledVector(du, -df.dot(du)); if (flex.lengthSq() < 0.02) flex = pole.clone().negate().addScaledVector(du, pole.dot(du));
      flex.normalize(); const h = new THREE.Vector3().crossVectors(du, flex).normalize(), fh = new THREE.Vector3().crossVectors(h, df);
      set(upN, S0, du, flex); set(twN, S0.clone().lerp(E0, 0.5), du, flex);
      set(loN, E0, df, fh); return { df, fh };
    };
    for (const [sd, X, i] of [[1, 'R', 0], [-1, 'L', 1]]) {
      const sh = J['sh' + X], el = J['el' + X], ha = J['ha' + X];
      set('Clavicle' + X, chest('Clavicle' + X), sh.clone().sub(chest('Clavicle' + X)), J.cF);
      const pole = _rU.clone().negate().addScaledVector(J.cF, -0.35).addScaledVector(J.cRt, 0.55 * sd), { df, fh } = limb(sh, el, ha, pole, 'UpperArm' + X, 'UpperArmTwist' + X, 'ForeArm' + X);
      // the hand: the open hand's law (dress.js), its palm toward the body and a little back
      const b = J.cRt.clone().multiplyScalar(-0.4 * sd).addScaledVector(J.cF, -1).addScaledVector(_rU, -0.3); b.addScaledVector(df, -b.dot(df));
      set('Hand' + X, ha, df, b); set('ForeArmTwist' + X, el.clone().lerp(ha, 0.5), df, fh.clone().normalize().add(b.clone().normalize()));
      // the legs: the knee's pole toward the front and out (solveRig)
      const pk = (J.F).clone().addScaledVector(J.Rt, 0.25 * sd), ft = J['ft' + X], an = ft.clone().addScaledVector(_rU, B.ankleH * s);
      limb(J['hp' + X], J['kn' + X], an, pk, 'UpLeg' + X, null, 'Leg' + X); // (the knee goes toward its pole, the shin folds away from it)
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
    for (let i = 0; i < this.bones.length; i++) this.bones[i].matrixWorld.copy(W[i]);
    this.mesh.visible = true;
    if (this.frames % 30 === 0) this.show(this.mode);
    this.ms += performance.now() - t0; this.frames++;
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
    const hide = mode === 'model'; f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow) return; if (keep.has(o)) { if (o.userData.msLayer !== undefined) o.layers.mask = o.userData.msLayer; return; } if (o.userData.msLayer === undefined) o.userData.msLayer = o.layers.mask; o.layers.mask = hide ? 0 : o.userData.msLayer; });
  }
  gunsIn() {}
  dispose() { this.geo.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); }
  stats() { return { msPerFrame: +(this.ms / Math.max(1, this.frames)).toFixed(2), frames: this.frames, bones: this.bones.length, rig: true }; }
}
// a fist's bends (radians): the fingers' three joints, the thumb across the palm and then over the fingers
RigWear.FIST = { finger: [1.35, 1.6, 1.0], thumb: [0.7, 0.6] };

// ── ?crig=1: Clyde wears the rigged model ──
const CRig = {
  on: false, data: null, tex: null, base: 'models/clyde_b', v: 1, told: false,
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
