// ─── Counterstance · the cast: Tombaugh's people built like the heroes (CS-191) ──────────────────────────────────────────────────────────
// The card: "the seven enemy types and the townsfolk are shadows in clothes on the heroes' build, told apart at a glance from the play
// camera, seven to twenty at once on a phone's budget" (the user, 2026-10-07: "Enemies will be like our player characters"; 2026-10-19:
// "design enemy models eventually!"). HQ, 2026-10-28: "Tombaugh's people, not feudal Japan" (FB-014: "we have too much samurai, japan katana
// lingo"): the taken are the colony's own; and "the ink figure's law holds for the cast: near-black shapes with a crisp rim, as the heroes
// are. Colour only as small accents (a visor, a band, a hazard stripe, the taken's blue eyes)".
// The method (docs/guide/models-from-sheets.md): one continuous envelope a person, the clothes as swells and hems of that same surface,
// never parts bolted on. Here: rings lofted along the rig's own bones (the torso, the head, each arm and leg), each ring a rounded square
// (a superellipse), the garments as further rings outside the body's (a jacket's shell and its open skirt, a collar, a cuff), all of it in
// one geometry, GPU-skinned to eleven bones taken from the rig's joints each frame, its colours and its few lit accents in the vertices:
// one draw call a person, the ink shader's own light (dress.js's makeShadow, its vertex shader given three's skinning). dress.js is used as
// a library, never edited. A CastFigure is the rig's Figure (its weapons, its eye, its accessories, its update) with the mannequin's
// seventeen primitives hidden and this one mesh in their place. Localhost first: pause → Try options → The cast (today's mannequins, A).
'use strict';

// the ink shader, skinned, its albedo and its accents per vertex (aCol; aEm: a small light of the vertex's own colour)
const CAST_VS = InkShader.vertexShader
  .replace('#include <clipping_planes_pars_vertex>', '#include <clipping_planes_pars_vertex>\n    #include <skinning_pars_vertex>\n    attribute vec3 aCol; attribute float aEm; varying vec3 vCol; varying float vEm;')
  .replace('vec4 wp = modelMatrix * vec4(position, 1.0);', 'vec3 transformed = vec3(position); vec3 objectNormal = vec3(normal);\n      #include <skinbase_vertex>\n      #include <skinnormal_vertex>\n      #include <skinning_vertex>\n      vCol = aCol; vEm = aEm;\n      vec4 wp = modelMatrix * vec4(transformed, 1.0);')
  .replace('vN = normalize(transpose(inverse(nm)) * normal);', 'vN = normalize(transpose(inverse(nm)) * objectNormal);');
const CAST_FS = (() => { const f = ShadowShader.fragmentShader, i = f.indexOf('void main() {') + 'void main() {'.length;
  return f.slice(0, i).replace('varying vec3 vN; varying vec3 vW; varying vec3 vV;', 'varying vec3 vN; varying vec3 vW; varying vec3 vV; varying vec3 vCol; varying float vEm;')
    + '\n      vec3 alb = uAlbedo * vCol;' + f.slice(i).replace(/uAlbedo/g, 'alb').replace('gl_FragColor = vec4(col, uAlpha);', 'col += vCol * vEm * 2.4 * (0.4 + 0.6 * uLit);\n      gl_FragColor = vec4(col, uAlpha);'); })();
function castMaterial() { const m = makeShadow('#ffffff', { side: THREE.DoubleSide }); m.vertexShader = CAST_VS; m.fragmentShader = CAST_FS; m.needsUpdate = true; return m; }

// ── the bones: eleven, from the rig's joints (in the figure's own space, so its group's squash and a body's lie carry them as they carry
// the rest of the figure); X the body's right, Y along the bone, Z its front ──
const CAST_BONES = ['torso', 'head', 'uaR', 'faR', 'uaL', 'faL', 'thR', 'shR', 'thL', 'shL'];
const _cX = new THREE.Vector3(), _cY = new THREE.Vector3(), _cZ = new THREE.Vector3(), _cM = new THREE.Matrix4();
function castBoneEnds(J, k) {
  switch (k) {
    case 'torso': return [J.hip, J.neck]; case 'head': return [J.neck, J.head];
    case 'uaR': return [J.shR, J.elR]; case 'faR': return [J.elR, J.haR]; case 'uaL': return [J.shL, J.elL]; case 'faL': return [J.elL, J.haL];
    case 'thR': return [J.hpR, J.knR]; case 'shR': return [J.knR, J.ftR]; case 'thL': return [J.hpL, J.knL]; case 'shL': return [J.knL, J.ftL];
  }
}
function castBoneMatrix(J, k, flip, out) {
  const [a, b] = castBoneEnds(J, k); _cY.subVectors(b, a); const L = _cY.length() || 1; _cY.divideScalar(L);
  if (k === 'torso') _cY.copy(J.torsoUp);
  _cX.copy(J.cRt).addScaledVector(_cY, -J.cRt.dot(_cY)); if (_cX.lengthSq() < 1e-6) _cX.copy(J.Rt).addScaledVector(_cY, -J.Rt.dot(_cY)); _cX.normalize(); if (flip) _cX.negate();
  _cZ.crossVectors(_cX, _cY); return out.makeBasis(_cX, _cY, _cZ).setPosition(a);
}

// ── the envelope builder: rings in a bone's own frame (y along it, in metres; x right, z front), each a rounded square; weights by a rule
// per vertex; colours and accents per ring ──
class CastShape {
  constructor() { this.p = []; this.c = []; this.e = []; this.si = []; this.sw = []; this.ix = []; }
  vert(x, y, z, bind, w, col, em) {
    _cX.set(x, y, z).applyMatrix4(bind); this.p.push(_cX.x, _cX.y, _cX.z); this.c.push(col.r, col.g, col.b); this.e.push(em);
    const ws = w.slice(0, 4).sort((q, r) => r[1] - q[1]), tot = ws.reduce((q, r) => q + r[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(ws[i] ? ws[i][0] : 0); this.sw.push(ws[i] ? ws[i][1] / tot : 0); }
    return this.p.length / 3 - 1;
  }
  // a loft: rows [y, rx, rz, opts?] (opts: { col, em, dx, dz (the ring's centre), pow }); open: [from, to] angles (radians from the front,
  // the arc left without faces: a jacket's open front); weight(x, y, z) → [[bone, w], ...]; caps at the ends unless open
  loft(bind, rows, { n = 14, pow = 2.4, col, em = 0, weight, cap = [true, true], open = null }) {
    const base = this.p.length / 3, C = new THREE.Color(), rings = [];
    for (const [y, rx, rz, o = {}] of rows) {
      const ring = []; C.set(o.col || col); const e = o.em ?? em, pw = o.pow || pow;
      for (let i = 0; i < n; i++) { const th = i / n * TAU, c = Math.cos(th), s = Math.sin(th), px = Math.sign(s) * Math.pow(Math.abs(s), 2 / pw) * rx + (o.dx || 0), pz = Math.sign(c) * Math.pow(Math.abs(c), 2 / pw) * rz + (o.dz || 0);
        ring.push(this.vert(px, y, pz, bind, weight(px, y, pz), C, e)); }
      rings.push(ring);
    }
    const skip = (i) => { if (!open) return false; let th = (i + 0.5) / n * TAU; if (th > Math.PI) th -= TAU; return th > open[0] && th < open[1]; };
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { if (skip(i)) continue; const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][i], d = rings[r + 1][(i + 1) % n]; this.ix.push(a, c, b, b, c, d); }
    if (!open) for (const [end, k] of [[0, cap[0]], [rings.length - 1, cap[1]]]) { if (!k) continue; const [y, rx, rz, o = {}] = rows[end]; C.set(o.col || col); const cv = this.vert(o.dx || 0, y + (end ? 0.002 : -0.002), o.dz || 0, bind, weight(0, y, 0), C, o.em ?? em); const R = rings[end];
      for (let i = 0; i < n; i++) end ? this.ix.push(R[i], R[(i + 1) % n], cv) : this.ix.push(R[(i + 1) % n], R[i], cv); }
    return base;
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aEm', new THREE.Float32BufferAttribute(this.e, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ix); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 50; return g; // (skinned: the bounds of the bind pose don't hold, so never culled by them)
  }
}

// ── the people: each a builder over the bind's bones (ctx: bind matrices by bone, lengths, the build's radii at this scale, sides) ──
// near-black cloth, the ink's law; accents small (HQ: "a visor, a band, a hazard stripe")
const CAST_INK = { skin: '#17151a', top: '#1b1d24', jacket: '#1d2027', trousers: '#141318', boots: '#0d0c11', band: '#d8a640' };
function castBody(S, X, o = {}) { // the body itself: torso, head, arms, legs, hands, boots (the clothes over it pass their own rings)
  const r = X.r, s = X.s, I = X.i, W = X.w, k = o.bulk || 1;
  const tw = r.torsoW * s * k, td = r.torsoD * s * k, TL = X.L.torso, tc = o.top || CAST_INK.top;
  // the torso: the crotch blends into the thighs by side; the neck's root into the head
  S.loft(X.B.torso, [[-0.2 * TL, tw * 0.82, td * 0.9, { col: o.legs || CAST_INK.trousers }], [-0.06 * TL, tw * 0.95, td * 0.98, { col: o.legs || CAST_INK.trousers }], [0.05 * TL, tw * 0.94, td * 0.94], [0.4 * TL, tw * 0.9, td * 0.92], [0.72 * TL, tw * 1.04, td], [0.9 * TL, tw * 0.94, td * 0.86], [1.0 * TL, r.neck * s * 1.5, r.neck * s * 1.4]],
    { col: tc, weight: (x, y) => y < 0 ? [[I.torso, 1], [x > 0 === W.right ? I.thR : I.thL, clamp01(-y / (0.2 * TL)) * 0.7]] : y > 0.9 * TL ? [[I.torso, 1], [I.head, (y - 0.9 * TL) / (0.1 * TL) * 0.5]] : [[I.torso, 1]] });
  // the head: the neck, then a rounded-square skull a little taller than wide, the face a plain plane (PROJECT0 §6: "maybe faces without detail")
  const hr = X.b.headR * s * (o.head || 1), HL = X.L.head;
  S.loft(X.B.head, [[0, r.neck * s * 1.15, r.neck * s * 1.1, { col: CAST_INK.skin }], [HL - hr * 0.9, r.neck * s * 1.05, r.neck * s, { col: CAST_INK.skin }], [HL - hr * 0.7, hr * 0.78, hr * 0.86, { dz: hr * 0.05 }], [HL - hr * 0.2, hr * 0.92, hr * 0.98], [HL + hr * 0.4, hr * 0.9, hr * 0.96, { pow: 2.2 }], [HL + hr * 0.85, hr * 0.62, hr * 0.68, { pow: 2 }], [HL + hr * 1.05, hr * 0.18, hr * 0.2, { pow: 2 }]],
    { col: o.headCol || CAST_INK.skin, pow: 2.6, n: 16, weight: (x, y) => y < 0.04 * HL ? [[I.head, 1], [I.torso, 0.6]] : [[I.head, 1]] });
  // the limbs: each a loft from inside its joint to past its end; elbows and knees blended half and half; hands and boots as their ends
  const limb = (k1, k2, rr0, rr1, end, colU, colL, more = {}) => {
    const L1 = X.L[k1], L2 = X.L[k2], ra = rr0 * s * (more.cu || 1), rb = rr1 * s * (more.cl || 1);
    S.loft(X.B[k1], [[-ra * 0.6, ra * 1.02, ra], [0.5 * L1, ra * 0.98, ra * 0.95], [L1 + rb * 0.3, rb * 1.05, rb * 1.02]], { col: colU, n: 12, pow: 2.2, weight: (x, y) => y < 0.15 * L1 ? [[I[k1], 1], [I.torso, (0.15 * L1 - y) / (0.15 * L1 + ra) * 0.6]] : y > L1 - rb ? [[I[k1], 1], [I[k2], (y - L1 + rb) / (2 * rb)]] : [[I[k1], 1]] });
    S.loft(X.B[k2], end(L2, rb), { col: colL, n: 12, pow: 2.2, weight: (x, y) => y < rb ? [[I[k2], 1], [I[k1], (rb - y) / (2 * rb)]] : [[I[k2], 1]] });
  };
  const arm = (L, rb) => [[-rb * 0.4, rb * 1.02, rb], [0.55 * L, rb * 0.92, rb * 0.88], [L - 0.02 * s, rb * 0.82, rb * 0.78, o.cuff ? { col: o.cuff } : {}], [L + 0.035 * s, rb * 1.15, rb * 0.72, { col: o.hands || CAST_INK.skin }], [L + 0.1 * s, rb * 1.05, rb * 0.62, { col: o.hands || CAST_INK.skin }], [L + 0.13 * s, rb * 0.6, rb * 0.45, { col: o.hands || CAST_INK.skin }]];
  const leg = (L, rb) => [[-rb * 0.4, rb * 1.02, rb], [0.6 * L, rb * 0.88, rb * 0.86], [L - 0.14 * s, rb * 0.96, rb * 0.98, { col: o.boots || CAST_INK.boots }], [L - 0.03 * s, rb * 1.08, rb * 1.4, { col: o.boots || CAST_INK.boots, dz: rb * 0.55 }], [L + 0.01 * s, rb * 1.02, rb * 1.75, { col: o.boots || CAST_INK.boots, dz: rb * 0.85 }]];
  for (const sd of ['R', 'L']) { limb('ua' + sd, 'fa' + sd, r.ua * k, r.fa * k, arm, o.sleeves || tc, o.sleeves || tc, { cu: o.sleeveK || 1, cl: o.sleeveK || 1 }); limb('th' + sd, 'sh' + sd, r.th * k, r.sh * k, leg, o.legs || CAST_INK.trousers, o.legs || CAST_INK.trousers, { cu: o.thighK || 1 }); }
}
// a jacket over the torso: its shell from the collar to the hem, open at the front below the chest, the skirt below the hips swinging with the
// thighs by side; a stand collar; the sleeves come with the body's (o.sleeves)
function castJacket(S, X, { col = CAST_INK.jacket, hem = 0.55, flare = 1.18, collar = true, open = 0.42, bulk = 1 } = {}) {
  const r = X.r, s = X.s, I = X.i, W = X.w, tw = r.torsoW * s * bulk, td = r.torsoD * s * bulk, TL = X.L.torso, H = -hem * X.L.thR, t = 0.03 * s;
  const rows = [[0.92 * TL, tw * 0.98 + t, td * 0.9 + t], [0.72 * TL, tw * 1.06 + t, td * 1.04 + t], [0.4 * TL, tw * 0.95 + t, td * 0.97 + t], [0.05 * TL, tw * 1.0 + t, td * 1.0 + t], [H * 0.45, tw * (1 + (flare - 1) * 0.5) + t, td * (1 + (flare - 1) * 0.5) + t], [H, tw * flare + t, td * flare * 1.05 + t]];
  S.loft(X.B.torso, rows, { col, n: 18, pow: 2.5, open: [-open, open], weight: (x, y) => y < 0 ? [[I.torso, 1], [x > 0 === W.right ? I.thR : I.thL, clamp01(y / H) * 1.1]] : [[I.torso, 1]] });
  if (collar) S.loft(X.B.torso, [[0.9 * TL, r.neck * s * 2.1, r.neck * s * 1.9, { dz: -0.01 * s }], [TL + 0.05 * s, r.neck * s * 2.0, r.neck * s * 1.8, { dz: -0.015 * s }]], { col, n: 16, pow: 2.2, open: [-0.55, 0.55], weight: () => [[I.torso, 1]] });
}
// a band round a limb (an armband's colour, lit a little: the accent)
function castBand(S, X, bone, at, w, col = CAST_INK.band, em = 0.35) { const k = X.L[bone], rr = X.r[bone.slice(0, 2)] * X.s * 1.08 + 0.012 * X.s; S.loft(X.B[bone], [[k * at - w / 2, rr, rr], [k * at + w / 2, rr, rr]], { col, em, n: 12, pow: 2.2, cap: [false, false], weight: () => [[X.i[bone], 1]] }); }

const CAST = {
  // Hal (Storyboard: "a security officer at the reactor, a regular at the garage"; "a big figure ... his wrist servo"): HQ, 2026-10-28,
  // "Hal's security jacket ... shoulders to mid-thigh, open at the front, a collar"; cargo trousers, boots; his station's amber band on the
  // left arm; the servo's light stays the rig's accessory (it flares with each tell: boss.js)
  hal(S, X) {
    castBody(S, X, { bulk: 1, sleeves: CAST_INK.jacket, cuff: '#22252c', thighK: 1.12, legs: CAST_INK.trousers, head: 1.05 });
    castJacket(S, X, { hem: 0.55, flare: 1.16, open: 0.4 });
    castBand(S, X, 'uaL', 0.45, 0.05 * X.s);
  },
};

// ── the figure ──
class CastFigure extends Figure {
  constructor(build, opts) {
    super(build, { ...opts, weapon: opts.weapon ?? 'none' }); this.kind = opts.cast; this.castMat = castMaterial(); this.castMat.uniforms.uRim.value.set(opts.rim || '#efe8d8');
    for (const m of [this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL]) { m.visible = false; m.userData.castHidden = true; }
    this.body = null; // (built at the first update: the entity's own scale is known only then)
  }
  build0(ent) {
    const b = this.build, s = ent.scale || 1, J = newJoints(), B0 = { build: b, scale: s, x: 0, y: 0, z: 0, yaw: 0, anim: { pose: copyPose(ent.stancePose || A.B_STANCE) } }; solveRig(B0, J, B0.anim.pose);
    const flip = J.cRt.clone().cross(J.torsoUp).dot(J.F) < 0; this.flip = flip; // (X × Y the front)
    const X = { b, s, r: b.r, B: {}, L: {}, i: {}, w: {} }; CAST_BONES.forEach((k, i) => { X.i[k] = i; X.B[k] = castBoneMatrix(J, k, flip, new THREE.Matrix4()); const [a, c] = castBoneEnds(J, k); X.L[k] = a.distanceTo(c); });
    X.r = { ...b.r }; X.w.right = new THREE.Vector3().subVectors(J.hpR, J.hip).applyMatrix4(new THREE.Matrix4().copy(X.B.torso).invert().setPosition(0, 0, 0)).x > 0; // (which side local +x is: the right thigh's)
    X.r.th = b.r.th; X.r.sh = b.r.sh; X.r.ua = b.r.ua; X.r.fa = b.r.fa;
    const S = new CastShape(); (CAST[this.kind] || CAST.hal)(S, X);
    const bones = CAST_BONES.map(() => new THREE.Bone()), inv = CAST_BONES.map((k) => X.B[k].clone().invert());
    const mesh = new THREE.SkinnedMesh(S.geometry(), this.castMat); mesh.frustumCulled = false; mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    for (const bn of bones) bn.matrixAutoUpdate = false;
    this.group.add(mesh); this.body = mesh; this.bones = bones; this.verts = S.p.length / 3;
  }
  update(J, ent) {
    super.update(J, ent); if (!this.body) this.build0(ent);
    CAST_BONES.forEach((k, i) => castBoneMatrix(J, k, this.flip, this.bones[i].matrixWorld));
  }
  setRim(c, i) { super.setRim(c, i); this.castMat.uniforms.uRim.value.set(c); if (i !== undefined) this.castMat.uniforms.uRimI.value = i; }
  setHit(v) { super.setHit(v); this.castMat.uniforms.uHit.value = v; }
  setVein(v, t) { super.setVein(v, t); this.castMat.uniforms.uVein.value = v; this.castMat.uniforms.uVeinT.value = t; }
  setHeadVisible(v) { super.setHeadVisible(v); this.head.visible = false; if (this.neckM) this.neckM.visible = false; }
}
const Cast = {
  // which figure an enemy of this config wears: the cast's when the option is on and it has a person (cfg.cast), else today's
  kind(cfg) { return Variant.is('cast', 'B') && cfg.cast && CAST[cfg.cast] ? cfg.cast : null; },
  figure(build, opts, cfg) { const k = this.kind(cfg); return k ? new CastFigure(build, { ...opts, cast: k }) : new Figure(build, opts); },
};
Variant.defs.cast = { dev: true, name: 'The cast (CS-191)', short: 'Cast', group: 'both',
  opts: [['A', 'Today', 'the ink mannequins'], ['B', 'The cast', "Tombaugh's people built like the heroes: one surface each, clothes and all (Hal first; the rest follow)"]] };
