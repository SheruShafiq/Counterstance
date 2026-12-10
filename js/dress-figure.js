// ─── Counterstance · HeroFigure (from dress.js, 2026-12-09): the dressed figure itself, whole. Loads last of the dress files. ───
'use strict';
class HeroFigure extends Figure {
  // the bodies a worker is finishing (bodyStart), finished before anything is drawn: R.render
  static pending = new Set();
  static finishAll() { for (const f of HeroFigure.pending) f.bodyFinish(); }
  constructor(build, look, opts) {
    super(build, { ...opts, katana: 'hero' }); // (the heroes' katana, rig.js: katanaGeometry)
    this.look = look; this.mats = []; this.lofts = []; this.ropes = []; this.lastT = null; this.vel = new V3(); this.lastPos = null; this.speedK = 0;
    this.prim = [this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL, this.eye];
    const D = this.dress = new THREE.Group(); this.group.add(D);
    const T = (hex, o) => { const m = makeShadow(hex, o); this.mats.push(m); return m; };
    const loft = (R, S, mat, closed = true) => { const l = new Loft(R, S, mat, closed); D.add(l.mesh); this.lofts.push(l); return l; };
    const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; D.add(m); return m; };
    const L = look, c = L.cloth, b = build;
    const isC = L === DRESS.clyde, refit = DEV_HOST;
    this.cB = isC && Variant.is('cLook', 'B'); // (his new look, 2026-11-23: cloth and steel; Try options or the model viewer, His look)
    const hShade = !isC && Variant.is('veeHair', 'shion') ? VEE_SHION_SHADE : VEE_HAIR_SHADE; // (Shion's cables their own polymer, 2026-12-01)
    this.mSkin = T(L.skin); this.mHair = isC ? T(L.hair, { rimK: 0.45 }) : T(hShade.hex, hShade.o); // (hers, Pass 3 2026-11-30: VEE_HAIR_SHADE)
    this.mSkin.uniforms.uSheen.value = HEAD_SHEEN; this.mHair.uniforms.uSheen.value = HEAD_SHEEN * (isC ? 0.4 : hShade.sheen || 0.4); // (the hair too, much less: unlit beside the sheened skin, its edge was a dark band round the head; at 0.8 of the skin's it read as glossy plastic, a helmet)
    // (the head's own material, 2026-10-19, FB-994 (the user at high zoom: "the head doesn't quite connect to the body quite right"): the suit's
    // colour, not the skin tone, so its rim and its 2% hint match the body's at the neck (at 0.4 m the jaw's edge drew itself in a warm tan line
    // against the suit's white-grey rim, a mask's edge on a collar); the rim's band stays the head's (the face as approved); the sheen on it)
    this.mHead = T(isC ? '#15161b' : '#17151a'); this.mHead.uniforms.uSheen.value = HEAD_SHEEN;
    // (hair keeps a thinner edge than skin and cloth: brighter, its clumps striped like a helmet)
    // (her head in the suit, 2026-10-06: image 20's is a long oval, 1.45 times as tall as wide, to a pointed chin; hers was nearly round)
    // (and from the side, the same day: the egg's bottom of a chin curved straight into her throat; now a jaw of her own, squareJaw's rows,
    // narrower and finer than his: the chin small and a little forward, the jaw's underside rising from it toward the ear)
    const veeSuit = !isC, HD = veeSuit ? VEE_HEAD : L; this.headS = veeSuit ? [0.86, 1.06, 0.96] : [0.93, 1.05, 0.98]; if (veeSuit) this.neckK = vNeck();
    this.headM = mesh(headGeometry(b.headR, HD.jaw, HD.long || 0, HD.chin || 0, HD.face || L.face || null), this.mHead);
    // (the head: The sheet (HEAD_SHEET, sheetHead), the one head since the user's pick of 2026-10-19; the old head's geometry above is kept
    // only as the measuring stick: the sheet head is scaled about its chin to the old head's crown and chin, so the neck meets it where it always did)
    const sheet = HEAD_SHEET[this.headKey = isC ? (this.cB ? 'clydeB' : 'clyde') : 'vee'];
    const bb = new THREE.Box3().setFromBufferAttribute(this.headM.geometry.attributes.position), L0 = (bb.max.y - bb.min.y) / 2 * this.headS[1], cy = (bb.max.y + bb.min.y) / 2 * this.headS[1]; // (the old head's crown and chin: the sheet's head keeps them)
    // (size: the sheet head scaled about its chin, which stays where the old head's is, so the neck still meets it; HEAD_SHEET's size)
    { const R0 = b.headR, ext = headExtent(sheet), k = sheet.size || 1, L1 = L0 * k, cy1 = cy + (k - 1) * L0;
      this.headS = [ext[0] * L1 / R0, L1 / R0, ext[1] * L1 / R0]; this.headM.geometry.dispose(); this.headM.geometry = keptHead(R0, sheet, [cy1, L1], this.headS); }
    const hairWho = isC ? 'clyde' : 'vee', capLine = this.cB ? CLYDE_B_CAP : isC ? CLYDE_CAP[0] : (ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3);
    const shion = veeSuit && Variant.is('veeHair', 'shion'); // (her hair's style, 2026-12-01: Shion's hime cut, or the approved high ponytail)
    const capVol = this.cB ? CLYDE_B_COMB : isC ? (refit ? (th) => 0.018 + 0.012 * Math.cos(th) : CLYDE_CAP[1]) : shion ? (th, ph) => VEE_HAIR.shion.cap[0] + VEE_HAIR.shion.cap[1] * lobe(ph, Math.PI, 1.2) * Math.sin(th) + VEE_HAIR.shion.cap[2] * (1 - sstep(0.95, 1.85, th)) * sstep(-0.6, 0.3, Math.sin(th) * Math.cos(ph)) : (th, ph) => (refit ? 0.008 : VEE_HAIR.blade.cap[0]) + (refit ? 0.006 : VEE_HAIR.blade.cap[1]) * lobe(ph, Math.PI, 1.2) * Math.sin(th); // (the hime cut's cap fuller, a sculpted crown under its panels)
    this.hairM = mesh(hairGeometry(b.headR, this.cB ? capLine : (refit ? (ph) => hairFitLine(hairWho, ph, capLine(ph)) : capLine), capVol, skullAt(this.headM.geometry), refit, this.cB ? [216, 40, 0.64] : null), this.mHair);
    this.hairStyle = shion ? VEE_HAIR.shion : veeSuit ? { ...VEE_HAIR.blade, strands: VEE_HAIR.blade.strands.map((sp) => sp.wrap && !sp.own ? { ...sp, at: refit ? [HAIR_FIT.vee.lock[0], HAIR_FIT.vee.lock[1], Math.sign(sp.at[2]) * HAIR_FIT.vee.lock[2]] : [-0.04, 0.23, Math.sign(sp.at[2]) * 0.88] } : sp) } : null;
    // Fit the approved cuts to the sheet skull: feathered roots, a lower crown, the same flowing points at the back.
    let clumps = this.cB ? HAIR.clydeKnot : (L.ponytail ? HAIR[this.hairStyle.clumps] : HAIR.clydeF).map((c) => L.ponytail ? { ...c, rootFade: 0.15 } : { ...c, seg: Math.max(c.seg || 12, 28), sides: 10, feather: 0.4, rootFade: 0.24, flat: (c.flat || 0.45) * 0.8, path: c.path.map(([a, x, r], i) => [a, x, i === 0 && !c.flow ? 0.997 : 1 + (r - 1) * lerp(0.4 * (refit ? HAIR_FIT.clyde.crown : 1), 1, sstep(2.1, 2.9, a))]) });
    if (refit && !this.cB) clumps = hairFitClumps(hairWho, clumps); // (look B's are drawn on the sheet skull as they are)
    if (shion) {
      // Distinct cable vs sculpted-shell materials so every Shion flat cable and cut hem gets its crisp subtle outline.
      this.mHair.look.cableEdge = 'cable';
      this.mHair.uniforms.uCableEdge = { value: VEE_SHION_SHADE.edgeK };
      this.mHair.uniforms.uCableEdgeCol = { value: new THREE.Color(VEE_SHION_SHADE.edgeCol) };
      this.mHairShell = T(hShade.hex, hShade.o);
      this.mHairShell.uniforms.uSheen.value = this.mHair.uniforms.uSheen.value;
      this.mHairShell.look.cableEdge = 'shell';
      this.mHairShell.uniforms.uCableEdge = { value: VEE_SHION_SHADE.shellEdgeK };
      this.mHairShell.uniforms.uCableEdgeCol = { value: new THREE.Color(VEE_SHION_SHADE.edgeCol) };
      this.mHairShell.uniforms.uGlossK = { value: VEE_SHION_SHADE.gloss * 1.1 }; // (v8: black hair's anime gloss, FigureMaterial; v8.1: drawn as a level hair band on the shell)
      this.mHairShell.uniforms.uSheen.value *= 0.6; // (v8.1: the soft moonlit sheen's round spot on the crown quieter, so the band reads)
      this.mHairShell.uniforms.uAccentK = { value: VEE_SHION_SHADE.accentK }; // (v8.1: the fine warm-white lips on the slits, the curtains' front edges, the temple lock)
      this.mHairShell.look.print = true; this.mHairShell.uniforms.uPrintCol = { value: new THREE.Color(VEE_SHION_SHADE.printCol) }; // (v8.3: the front blades' circuit print, aPrint)
    }
    this.skullFn = shion || this.cB ? skullAt(this.headM.geometry) : null; // (the sheet skull, for the cables' roots and Clyde's cheek lock collision)
    this.hairC = shion ? shionHairShell(this.skullFn, b.headR, this.headS) : clumpHair(b.headR, clumps, skullAt(this.headM.geometry)); this.clumpM = mesh(this.hairC.geo, shion ? this.mHairShell : this.mHair); this.hsw = { o: [0, 0, 0], v: [0, 0, 0] };
    { // (the cap's roots fade to the scalp's colour, so the hairline is hair growing from skin, not a cap's edge)
      const capMat = isC ? T(L.hair, { rimK: 0.45 }) : T(hShade.hex, hShade.o); capMat.uniforms.uSheen.value = HEAD_SHEEN * (isC ? 0.4 : hShade.sheen || 0.4);
      capMat.look.rootK = HEAD_SHEEN * 0.6; // (its roots, the top 22% of the cap, fade to the scalp's colour with that much more sheen: js/webgpu/figure.js)
      capMat.uniforms.uScalp = { value: refit ? this.mHead.uniforms.uAlbedo.value.clone() : new THREE.Color(L.skin) }; this.hairM.material = capMat;
    }
    this.hairM.material.side = THREE.DoubleSide;
    // Pure procedural Clyde Look B stylized ears, sculpted cloth-wrapped hair tie & dynamic loose cheek-framing locks (concept_8 / concept_10)
    if (this.cB) {
      // Sculpted stylized ears anchored cleanly on headM's side jawline so all 360° angles read as an anime warrior mask, never an alien skull
      const earSh = new THREE.Shape();
      earSh.moveTo(0, -0.020); earSh.bezierCurveTo(0.010, -0.018, 0.017, -0.004, 0.018, 0.014);
      earSh.bezierCurveTo(0.018, 0.026, 0.006, 0.028, -0.006, 0.018);
      earSh.bezierCurveTo(-0.010, 0.006, -0.008, -0.012, 0, -0.020);
      const earGeo = new THREE.ExtrudeGeometry(earSh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2, curveSegments: 10 });
      earGeo.center();
      const earPos = new V3();
      for (const sd of [1, -1]) {
        this.skullFn(Math.PI * 0.56, sd * Math.PI * 0.55, earPos);
        const ear = new THREE.Mesh(earGeo, this.mHead); ear.frustumCulled = false;
        ear.position.set(earPos.x * 0.99, earPos.y, earPos.z);
        ear.rotation.set(0.06, Math.PI / 2 - sd * 0.32, sd * -0.08);
        ear.scale.set(1 / this.headS[0], 1 / this.headS[1], 1 / this.headS[2]);
        this.headM.add(ear);
      }
      for (const m of [this.mHair, this.hairM.material]) { m.uniforms.uAlbedo.value.set('#16171f'); m.uniforms.uKeep.value = 0.14; m.uniforms.uRimI.value = 0.94; m.uniforms.uSheen.value = HEAD_SHEEN * 1.15; }
      this.hairM.material.uniforms.uScalp.value.set('#16171f'); this.hairM.material.look.rootK = null; // (round 3: the cap's roots faded to look A's brown skin with a sheen, a taupe sliver at each temple and a pale wedge under the widow's peak once the hairline went up; black hair on a black head has one clean edge)
      // Grazing light on the overlapping plume facets read as exposed scalp below the tie.
      this.mHair.uniforms.uBandLo.value = 0.91;
      this.mHair.uniforms.uBandHi.value = 0.99;
      this.mHair.uniforms.uFireDir = this.hairM.material.uniforms.uFireDir = { value: new V3() }; // (round 3: the cap too; the fire's orange caught the combed cap's rising edge as a salmon line along the hairline)
      this.mHair.uniforms.uSheen.value = 0.037;
      this.hairStyle = { tie: [0.81, 0.66] };
      const knot = this.tieM = new THREE.Group(), bandMat = T('#2e2d36', { gloss: 0.22, rimK: 1.08, keep: 0.18 });
      const ax = new V3(0, 0.62, -0.78).normalize(), qTie = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
      for (const [R0, tr, off] of [[0.032, 0.0082, -0.004], [0.029, 0.0078, 0.009], [0.027, 0.0072, 0.021]]) {
        const tm = new THREE.Mesh(new THREE.TorusGeometry(R0, tr, 10, 22), bandMat);
        tm.frustumCulled = false; tm.quaternion.copy(qTie); tm.position.copy(ax).multiplyScalar(off); knot.add(tm);
      }
      // Tight gathered hair neck inside the cloth band (no detached tumor ball!)
      const neckH = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.036, 12), this.mHair);
      neckH.frustumCulled = false; neckH.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax); neckH.position.copy(ax).multiplyScalar(0.008); knot.add(neckH);
      // (round 3, 2026-12-03, the hub: "no bun"; the sheet's rear close-up: "a big rounded knot") the knot itself (CLYDE_B_BUN): the hair wound
      // into a ball that overhangs the back of the crown, a little wider than it is deep, its strands running over it from where the plume
      // leaves it to a soft point at its lower back where they tuck under (an onion from behind, as the sheet's), thirteen of them, turning
      // a little as they go; each a rounded ridge, so the rim light picks the winding out of the black. Rigid on the head: the plume's
      // locks start inside it and sway out of it
      { const BN = CLYDE_B_BUN, hu = b.headR * this.headS[1], g = new THREE.SphereGeometry(1, 52, 34), p = g.attributes.position, ta = this.hairStyle.tie;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lon = Math.atan2(z, x), eq = Math.sqrt(Math.max(0, 1 - y * y));
          const ridge = Math.pow(Math.abs(Math.sin(6.5 * lon + 1.3 * y)), 0.6), r = 1 - 0.085 * (1 - ridge) * Math.pow(eq, 0.7), tuck = y < 0 ? 1 + 0.30 * y * y * y * y : 1 - 0.10 * y * y;
          p.setXYZ(i, x * r * BN.r[2] * hu * (y < 0 ? 1 - 0.16 * y * y : 1), y * tuck * BN.r[1] * hu, z * r * BN.r[0] * hu); }
        g.computeVertexNormals();
        const bun = new THREE.Mesh(g, this.mHair), ay = new V3(BN.axis[0], BN.axis[1], BN.axis[2]).normalize(), axx = new V3(0, ay.z, -ay.y), az = new V3().crossVectors(axx, ay); // (the sphere's seam, at its own −x, turned in toward the skull)
        bun.frustumCulled = false; bun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(axx, ay, az));
        bun.position.set(0, (BN.at[1] - 0.024 - ta[1]) * hu, (BN.at[2] / 0.977 + ta[0]) * b.headR * this.headS[2]); knot.add(bun); }
      D.add(knot);
      const sp = CLYDE_CHEEK_LOCK, root = this.skullFn(0.73, -0.67, new V3()).multiplyScalar(1.09 / b.headR);
      const at = [-root.z, root.y, root.x], tube = loft(sp.n, 8, T('#16171f', { rimK: 0.94, keep: 0.14 })); tube.mesh.material.uniforms.uFireDir = { value: new V3() }; // (no fire's orange on it, as on the rest of his hair)
      this.ropes.push({ hair: 'strand', sp, at, cheek: true, a: new Rope3(sp.n, sp.seg, 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} } });
    }
    this.neck = loft(4, 12, this.mSkin);
    this.chains = { armR: new Chain(), armL: new Chain(), legR: new Chain(), legL: new Chain(), neck: new Chain() };
    const handG = fistGeometry(), thumbG = new THREE.SphereGeometry(1, 10, 8); this.hands = [mesh(handG, this.mSkin), mesh(handG, this.mSkin)]; this.thumbs = [mesh(thumbG, this.mSkin), mesh(thumbG, this.mSkin)];
    this.parts = [];
    const who = L === DRESS.vee ? 'vee' : 'clyde';
    this.makeSuit(T, loft, mesh, who); this.makeClothes(T, loft, mesh, who);
    if (this.meshHead) { this.headBMaterial(T); if (this.skin && typeof Stitch !== 'undefined') { if (this.neckGuide) this.wrap = new Wrap(this.skin, this.neckGuide, this.headM, () => this._nax); this.stitch = new Stitch(this.headM, this.skin, () => this._nax); } } // (look B: the Meshy head lit as the suit is, swaying, sewn onto the neck)
    // (her suit without the sheet's sparse stars, 2026-11-30: at 0.95 m the RTX close-ups showed them as stray white pixels over her chest,
    // shoulders and arms, noise beside the seams; and without their extra sheen, a plastic gloss on the matte suit. His as approved)
    if (Variant.is('sheetShade', 'B')) { sheetWhiteMaterial(this.mHead); sheetWhiteMaterial(this.mSkin); sheetWhiteMaterial(this.mSuit, isC); }
    for (const p of this.parts) if (p.sim && p.l) { p.sp = new Float32Array(p.l.R * 3); p.sv = new Float32Array(p.l.R * 3); p.warm = false; }
    // (each FigureMaterial gets its own pipeline key on WebGPU so materials with identical side/geometry never alias uniforms; kept for Vee and Clyde Look B)
    if (!isC) this.vk = veeKatana(this, T, b); // (hers alone: Canon 7755's katana and mag-lock saya; his and every other figure's as rig.js builds them)
    if (!isC || this.cB) for (const m of this.mats) m.figureKey = (isC ? 'clydeB' : 'vee') + (HeroFigure.keySeq = (HeroFigure.keySeq || 0) + 1);
  }

  // look B's head (the Meshy model's, CLYDE_B_HEAD): lit as the head is, and where it's sewn onto the neck (js/stitch.js), by the file's
  // third weight, as the suit is (its band and sheen; the suit's settings over the whole head threw a wide white band over the hair), so the
  // light runs on across the join; drawn a hair in front where the two lie on each other; and its hair sways: the file's
  // first two weights (the topknot's spray, the temple lock) move it by two springs (swayStep), in the vertex shader
  headBMaterial(T) {
    const su = this.mSuit, hd = this.mHead, m = T('#121318');
    for (const k of ['uBandLo', 'uBandHi', 'uBandSide', 'uSheen', 'uGloss', 'uKeep']) m.uniforms[k] = { value: hd.uniforms[k].value }; // (the head's own look)
    for (const k of ['uBandLo', 'uBandHi', 'uBandSide', 'uSheen', 'uRimI']) m.uniforms[k + '2'] = su.uniforms[k]; // (the suit's own, live, at the join)
    m.uniforms.uSw0 = { value: new THREE.Vector3() }; m.uniforms.uSw1 = { value: new THREE.Vector3() };
    this.headM.material = m; this.mHeadB = m;
  }
  // the hair's springs: a point out on the spray, and the lock's end, followed as the head carries them; each a spring the point's
  // acceleration drives the other way (it lags, overshoots, settles), and at speed it streams back (the body's speed, the model viewer's
  // running on the spot too: this.vel). Their offsets, into the head's own space, move the weighted hair (headBMaterial)
  swayStep(dt, s) {
    const m = this.headM, U = this.mHeadB && this.mHeadB.uniforms; if (!U) return; m.updateMatrix();
    const S = this.swayS || (this.swayS = [CLYDE_B_HEAD.sway.spray, CLYDE_B_HEAD.sway.lock].map((c) => ({ c, o: new V3(), v: new V3(), last: null, lv: new V3(), p: new V3() })));
    const iq = this._swq || (this._swq = new THREE.Quaternion()); iq.copy(m.quaternion).invert(); const hS = this.headS, sub = Math.max(1, Math.ceil(dt / 0.008)), h = dt / sub;
    for (let k = 0; k < 2; k++) {
      const st = S[k], c = st.c, p = st.p.set(c.at[0] / hS[0], c.at[1] / hS[1], c.at[2] / hS[2]).applyMatrix4(m.matrix);
      if (!st.last) { st.last = p.clone(); st.lv.set(0, 0, 0); }
      const vx = (p.x - st.last.x) / dt, vy = (p.y - st.last.y) / dt, vz = (p.z - st.last.z) / dt; let ax = (vx - st.lv.x) / dt, ay = (vy - st.lv.y) / dt, az = (vz - st.lv.z) / dt;
      st.last.copy(p); st.lv.set(vx, vy, vz); if (ax * ax + ay * ay + az * az > 160000) ax = ay = az = 0; // (a teleport isn't a shake)
      const tx = -this.vel.x * c.stream, ty = -this.vel.y * c.stream * 0.5, tz = -this.vel.z * c.stream;
      for (let i = 0; i < sub; i++) { const o = st.o, v = st.v;
        v.x += (-c.K * (o.x - tx) - c.D * v.x - ax * c.inertia) * h; v.y += (-c.K * (o.y - ty) - c.D * v.y - ay * c.inertia) * h; v.z += (-c.K * (o.z - tz) - c.D * v.z - az * c.inertia) * h;
        o.addScaledVector(v, h); const l = o.length(); if (l > c.max) { o.multiplyScalar(c.max / l); v.multiplyScalar(0.5); } }
      _dv.copy(st.o).applyQuaternion(iq); (k ? U.uSw1 : U.uSw0).value.set(_dv.x / (hS[0] * s), _dv.y / (hS[1] * s), _dv.z / (hS[2] * s));
    }
    // (the hair moved in the positions themselves, not the WebGL shader: under WebGPU, the game's renderer by default, the shader's sway
    // never ran and his topknot stood still. Only the hair's vertices, past the sewn block, and only their stretch of the buffer is sent)
    const g = m.geometry, P = g.attributes.position, W = g.attributes.aW; if (!W) return;
    if (!this.swayIx) { const n0 = g.userData.nStitch || 0, ix = [], w0 = [], w1 = []; for (let i = n0; i < P.count; i++) { const a = W.getX(i), b = W.getY(i); if (a > 0.004 || b > 0.004) { ix.push(i); w0.push(Math.pow(a, 1.4)); w1.push(Math.pow(b, 1.4)); } }
      this.swayIx = Uint32Array.from(ix); this.swayW0 = Float32Array.from(w0); this.swayW1 = Float32Array.from(w1); this.swayP0 = Float32Array.from(ix.flatMap((i) => [P.getX(i), P.getY(i), P.getZ(i)])); this.swayLo = ix.length ? ix[0] : 0; this.swayHi = ix.length ? ix[ix.length - 1] + 1 : 0; }
    const a = U.uSw0.value, b = U.uSw1.value, pa = P.array, I = this.swayIx, w0 = this.swayW0, w1 = this.swayW1, p0 = this.swayP0;
    for (let j = 0; j < I.length; j++) { const k = I[j] * 3, q = j * 3, x = w0[j], y = w1[j]; pa[k] = p0[q] + a.x * x + b.x * y; pa[k + 1] = p0[q + 1] + a.y * x + b.y * y; pa[k + 2] = p0[q + 2] + a.z * x + b.z * y; }
    if (I.length) { P.addUpdateRange(this.swayLo * 3, (this.swayHi - this.swayLo) * 3); P.needsUpdate = true; }
  }

  // ── The suit (GDD 16.1, 2026-10-06): a full black latex-like bodysuit, the body under it shaped as a body is. Step 1 of 3: the bodies
  // alone (the four quick options looked "god awful": tubes, a ball of a head, mittens). Each limb's girth runs from a profile of
  // [u, girth, front, back, side] (u along the limb, 0 at the joint it hangs from; the extras bulge on that side of it): the deltoid
  // capping the shoulder, the biceps in front and the triceps behind, the forearm's swell near the elbow; the glute behind and the quads
  // in front, the knee, the calf behind. All in the hero's own girths (build.r), so the same law dresses both. Latex: one hard, glossy
  // highlight, which shows the form (and every lump: hence the profiles) ──
  makeSuit(T, loft, mesh, who) {
    const P = this.parts, b = this.build, he = who === 'clyde';
    const suit = this.mSuit = T(he ? (this.cB ? '#121318' : '#15161b') : '#111015', { gloss: 0, rimK: he ? 1.08 : 0.9, keep: he && this.cB ? 0.1 : 0, lines: true });
    // the suit's lights: its data lines (SUIT_LINES), and the core at the small of the back (a ring, a disc, a point), just above the
    // trousers' waistband; both brighten with the Weight and go out with every parry, with the world
    { const SL = SUIT_LINES[who], U = suit.uniforms; U.uLN.value = SL.length; SL.forEach((l, i) => { U.uL0.value[i].set(l[1], l[2], l[3], l[4]); U.uL1.value[i].set(l[0], l[5] / 1000, l[7], l[6]); });
      U.uLen.value.set(b.torso, b.ua + b.fa, b.th + b.sh, (b.neck + b.headR) * 0.8); U.uLineCol.value.set(SUIT_WHITE[who]);
      // For Clyde Beat 0's taller/wider torso, remap circuit trace coordinates proportionally so every chest, throat and spine trace sits right on anatomy.
      const TP = who === 'clyde'
        ? (this.cB ? CLYDE_TRACES.circuit.map((q) => ({ ...q, pts: q.pts.map((val, idx) => idx % 2 === 0 ? (Math.abs(val) > 0.05 ? val * (b.sw / 0.2088) : val) : b.hipH + (val - 1.0) * (b.torso / 0.485)) })) : CLYDE_TRACES.circuit)
        : VEE_MARKS;
      if (TP.length) { const TS = traceSet(TP); U.uTN.value = Math.min(64, TS.seg.length); U.uTPN.value = Math.min(40, TS.pad.length);
        TS.seg.slice(0, 64).forEach((q, i) => { U.uT0.value[i].set(q[0], q[1], q[2], q[3]); U.uT1.value[i].set(q[4], q[5], q[6], q[7]); }); TS.pad.slice(0, 40).forEach((q, i) => U.uTP.value[i].set(q[0], q[1], q[2], q[3])); }
      const g = this.coreM = new THREE.Group(), mk = (geo, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: SUIT_WHITE[who], fog: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.frustumCulled = false; m.position.z = z; g.add(m); return m; };
      this.core = { v: SUIT_CORE_V[who], col: new THREE.Color(SUIT_WHITE[who]), disc: mk(new THREE.CircleGeometry(0.0195, 32), 0), ring: mk(new THREE.RingGeometry(0.0195, 0.0238, 40), 0.0004), dot: mk(new THREE.CircleGeometry(0.0062, 20), 0.0008) }; this.dress.add(g);
      // (on the one skin, the surface's own point: the vertex nearest the core's place on the back's middle line, read every frame; on the
      // torso's shape alone it sank half into his back, where the hips' blend fills it out, 2026-10-06, night)
      this.core.find = (B) => { const par = skinParams(B); let best = -1, bd = 1e9; for (let k = 0; k < B.n; k++) { if (par[k * 4] !== 0) continue; const th = Math.atan2(par[k * 4 + 3], par[k * 4 + 2]), dth = wrapAngle(th - Math.PI * 1.5), r = Math.hypot(par[k * 4 + 2], par[k * 4 + 3]), d = ((par[k * 4 + 1] - this.core.v) * b.torso) ** 2 + (dth * r) ** 2; if (d < bd) { bd = d; best = k; } } return best; }; } // the wide hard rim on the lit side // matte: the shine made him "a robot" (2026-10-06); the references are told by the edge alone
    let shp = suitShape(who, b, this.look); if (this.cB) shp = bulkShape(shp, CLYDE_B_BULK, b, this.look); // (look B: his heavier frame)
    const { torsoRows, vTop, vSkin, neckIn, armRad, legRad, u0A, u1A, v0T, neckXZ, torsoV, armU, legU1, approvedShape } = shp; this.torsoRows = torsoRows; if (vTop) this.vTop = vTop; this.neckXZ = neckXZ;
    this.limbR = { armR: armRad[0], armL: armRad[1], legR: legRad(-1), legL: legRad(1) }; // (the suit's girths, for what's wound round it: his wraps)
    // the one skin (SKIN above; the tubes went with the cleanup of 2026-10-07): the same shapes made one surface, once per body and shared
    this.skin = new Skin(suitBind(who, b, this.look, { torsoRows, vTop, vSkin, armRad, legRad, u0A, u1A, v0T, neckXZ, legU1, neckTaper: shp.neckTaper }), suit); this.dress.add(this.skin.mesh); P.push({ k: 'skin' }); this.neck.mesh.visible = false;
    // The approved ribbon's fit is an anchor, independent of a body's Try row (FB-1048).
    this.ribbonBind = !he && approvedShape ? suitBind(who,b,this.look,approvedShape) : this.skin.b;
    for (const side of ['R', 'L']) {
      // (the suit's own feet: a foot in a sock, 2026-10-06, the right one's big toe to the body's side; his 12% bigger. His were the
      // reference's wedge, a long flat blade from the side)
      // (hers, 2026-10-06, evening: her own rows, VEE_SOCK)
      if (he && this.cB) { P.push(this.steelFoot(side, mesh, T)); continue; }
      if (!he) { P.push(this.veeBoot(side, mesh, T)); continue; } // (hers: combat boots, 2026-11-30: veeBoot)
      P.push({ k: 'boot', side, m: mesh(he ? sockFootGeometry(side === 'R' ? 1 : -1, 1.12) : sockFootGeometry(side === 'R' ? 1 : -1, 1, VEE_SOCK, 0.35), suit) });
    }
    this.neck.mesh.material = suit; for (const h of [...this.hands, ...this.thumbs]) h.material = suit; // gloved; the suit to the jaw
    // (his free hand open, a fist round a grip: the reference's at rest are open; update() picks by what's in each hand)
    // HQ passed the drawn-rush free hand (FB-1049); the same grip rule in production and co-op.
    HAND_SHAPES.make(); this.openHands = [mesh(HAND_SHAPES.base.clone(), suit), mesh(HAND_SHAPES.base.clone(), suit)]; this.handC = [0.4, 0.4]; this.handDrawn = [null, null];
    if (!he) { // her hair's strands, the style picked (VEE_HAIR); the tie for the ponytail
      // (the tie, 2026-11-30: a crisp wrapped band, two turns stepping out along the tail's way off the crown (the lift's direction, [back,
      // up] in the head's frame: the group's +Z is the face's way, +Y up), so it rings the strands' roots instead of lying flat on the scalp)
      const st = this.hairStyle || VEE_HAIR.blade;
      // (Pass 3: higher on the crown, its axis more upright, and under it a knot of hair, so the top-knot crowns her silhouette from the front)
      if (st.tie) { const g = this.tieM = new THREE.Group(), band = T('#26242d', { gloss: 0.6, rimK: 1.05, keep: 0.16 }), ax = new V3(0, 0.86, -0.5).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
        // (Pass 4: no knot under the tie, a tight gathered core, no bun)
        for (const [R0, t, o] of [[0.0175, 0.0058, 0.016], [0.0158, 0.0052, 0.026]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(R0, t, 10, 24), band); m.frustumCulled = false; m.quaternion.copy(q); m.position.copy(ax).multiplyScalar(o); g.add(m); }
        this.dress.add(g); }
      const hasClasp = st.strands.some((sp) => sp.clasp);
      const claspM = hasClasp ? [ // (v8.1: gunmetal-obsidian body, quiet dark rails and trim, a lit warm-white core in the jaws and tip on its collar)
        T(VEE_CLASP.body, { gloss: 0.95, rimK: 1.35, keep: 0.36 }),
        T(VEE_CLASP.trim, { gloss: 1.4, rimK: 1.3, keep: 0.72 }),
        new THREE.MeshBasicMaterial({ color: VEE_CLASP.core, fog: true }),
        new THREE.MeshBasicMaterial({ color: VEE_CLASP.tip, fog: true }),
      ] : null;
      // (v8: the plates' own materials, one a tier (VEE_SHION_SHADE.tiers, the centre's to the outer wings', then the chest ribbons'), with
      // FigureMaterial's 'panel' edge)
      const SS = VEE_SHION_SHADE, tierM = st.strands.some((sp) => sp.panel) ? SS.tiers.map(([hex, keep, sh, tk, eK, eC]) => { const m = T(hex, { rimK: SS.o.rimK, keep });
        m.uniforms.uSheen.value = HEAD_SHEEN * SS.sheen * sh; m.look.cableEdge = 'panel'; m.uniforms.uCableEdge = { value: eK ?? SS.edgeK }; m.uniforms.uCableEdgeCol = { value: new THREE.Color(eC || SS.edgeCol) }; m.uniforms.uGlossK = { value: SS.gloss }; m.uniforms.uTierK = { value: tk }; m.look.print = true; m.uniforms.uPrintCol = { value: new THREE.Color(SS.printCol) }; return m; }) : null;
      // (a cable, sp.cable: two more rings than points, its blunt end bevelled and closed; 16 round it for the chamfered section, CABLE_RING)
      // (a cable's uv.y, 2026-12-01: 0 to 0.86 down its length, its end's bevel ring 0.93 and its closing ring 1, so FigureMaterial's cableEdge
      // draws the cut-end hem the same thin line on every cable whatever its number of points)
      const cableUv = (tube, n) => { const uv = tube.geo.attributes.uv, C = tube.C; for (let i = 0; i < n + 2; i++) for (let j = 0; j < C; j++) uv.setY(i * C + j, i < n ? 0.86 * i / (n - 1) : i === n ? 0.93 : 1); uv.needsUpdate = true; };
      // (a plate, sp.panel (v8): PANEL_RING round it, two more rings than points; uv.x across each face (PANEL_U), uv.y down it: its line over the
      // head 0 to 0.1, its fall to 0.85, its cut's rings 0.9 / 0.95 / 1 (a ribbon, with no line over the head, from 0.15))
      const panelUv = (tube, n, K) => { const uv = tube.geo.attributes.uv, C = tube.C, S = PANEL_RING.length;
        for (let i = 0; i < n + 2; i++) { const y = i >= n - 1 ? 0.9 + 0.05 * (i - n + 1) : K >= 0 ? (i <= K ? 0.1 * i / Math.max(1, K) : 0.1 + 0.75 * (i - K) / Math.max(1, n - 1 - K)) : 0.15 + 0.7 * i / Math.max(1, n - 1);
          for (let j = 0; j < C; j++) { uv.setX(i * C + j, PANEL_U[j % S]); uv.setY(i * C + j, y); } }
        uv.needsUpdate = true; };
      // (v8.3, a plate's printed circuit, aPrint as on the front blades (shionHairShell): across from its middle and down it (metres, from its
      // root on a ribbon, from where it leaves the head on a back plate), which print, how strong (VEE_SHION_SHADE.printK). The chest
      // ribbons (3), the centre back plate (4) and the pair beside it (5); the rest, and every wall, unprinted. Its width as drawn
      // (update's ringAt), unscaled)
      const panelPrint = (tube, sp, n, K) => { const P = sp.panel, C = tube.C, S = PANEL_RING.length, pr = new Float32Array((n + 2) * C * 4), PK = VEE_SHION_SHADE.printK;
        const kind = P.ribbon ? 3 : P.tier === 0 ? 4 : P.tier === 1 ? 5 : 0, k0 = kind === 3 ? PK.ribbon : kind === 4 ? PK.back : kind === 5 ? PK.flank : 0, Ltot = (n - 1) * sp.seg;
        if (kind) for (let i = 0; i < n; i++) { const Lr = i * sp.seg, Lf = (i - K) * sp.seg; if (!P.ribbon && i <= K) continue;
          const w = P.ribbon ? P.w * lerp(sp.root ?? 1, 1, sstep(0, P.rootL, Lr)) * lerp(1, P.wEnd, sstep(Ltot - P.taperL, Ltot, Lr)) : lerp(P.wN, P.wH, sstep(0.03, 0.30, Lf));
          for (let j = 0; j < C; j++) { const f = PANEL_RING[j % S][4]; if (f === null) continue; pr.set([(PANEL_U[j % S] - 0.5) * 2 * w, P.ribbon ? Lr : Lf, kind, k0], (i * C + j) * 4); } }
        tube.geo.setAttribute('aPrint', new THREE.BufferAttribute(pr, 4)); };
      // (skullK, 2026-12-01: a root set on the sheet skull itself, that much of its radius out along the anchor's direction, so a cable
      // rooted high on the crown tucks just under the dome's edge wherever the skull bulges; at, as its anchor, in head radii)
      const skAt = (sp) => { if (!sp.skullK || !this.skullFn) return null; const [bk, up, sd] = sp.at, l = Math.hypot(bk, up, sd) || 1, th = Math.acos(clamp(up / l, -1, 1)), ph = Math.atan2(sd, -bk), k = sp.skullK * this.skullFn(th, ph, new V3()).length() / (this.build.headR * l); return [bk * k, up * k, sd * k]; };
      // (guide, 2026-12-01, the single-mass pass: a back plate's first K+1 points held on its line over the head (shionGuide), in the head's
      // own frame, rigid with it; its free points after them. gp: those points (metres, the head's frame), gw: its half width there, as wide
      // as its share of the head's girth (rho · its spacing, overlapping a little; a plate's in metres up to its nape width, v8); gt: the
      // line's direction where it lets go. guide: [its radius on the skull, its spacing (deg), its radius at the apex, its lean (deg)])
      const guideOf = (sp) => { if (!sp.guide || !this.skullFn) return null; const [bk, , sd] = sp.at, ph = Math.atan2(sd, -bk) / Math.PI * 180, G = shionGuide(this.skullFn, ph, sp.guide[0], b.headR, 5, sp.guide[3] ?? 10, -1.3, sp.guide[2] ?? 1.054, sp.guide[4] ?? 40), K = Math.floor(G.L / sp.seg), o = [0, 0, 0, 0];
        const gp = new Float32Array((K + 1) * 3), gw = new Float32Array(K + 1); for (let i = 0; i <= K; i++) { G.at(i * sp.seg, o); gp.set(o.slice(0, 3), i * 3); const share = o[3] * sp.guide[1] * Math.PI / 180; gw[i] = sp.panel ? clamp(share * 0.62, 0.0022, sp.panel.wN) : Math.min(1, Math.max(0.12, share * 0.66 / sp.r0)); }
        const e0 = G.at(G.L - 0.02, [0, 0, 0, 0]), e1 = G.at(G.L, [0, 0, 0, 0]), gt = new V3(e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]).normalize();
        // (v8.1, the nape, the user: "it feels like there's a constant bend inwards keeping the hair down right at her nape": the line was
        // held rigid with the head all the way down its straight run past the occiput to the top of the neck, so every swing hinged at the
        // nape. Now only its part on the skull is held (Kp: a point past where it leaves it); its straight run on down (to K, as drawn) is
        // free, eased toward that line (update), so the plates leave the back of the skull on its tangent and swing from there)
        const Kp = Math.min(K, Math.ceil(G.Lfree / sp.seg) + 1);
        return { K, Kp, gp, gw, gt, L: K * sp.seg, at: [-gp[2] / b.headR, gp[1] / b.headR, gp[0] / b.headR] }; };
      for (const sp of st.strands) { const g = guideOf(sp), n = sp.n + (g ? g.K + 1 : 0), tube = sp.panel ? loft(n + 2, PANEL_RING.length, tierM[sp.panel.tier]) : loft(sp.cable ? n + 2 : n, sp.cable ? 16 : 8, this.mHair);
        if (sp.panel) { panelUv(tube, n, g ? g.K : -1); panelPrint(tube, sp, n, g ? g.K : -1); } else if (sp.cable) cableUv(tube, n);
        this.ropes.push({ hair: 'strand', sp, g, at: g ? g.at : skAt(sp), a: new Rope3(n, sp.seg, 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} }, clasp: sp.clasp ? this.hairClasp(claspM, sp.clasp, !!sp.claspT) : null }); }
    }
  }

  // ── The clothes over the suits (GDD 16.1; the user, 2026-10-06, night: "lets put some clothes and accessories on them"): full black,
  // fitted at the frame, loose at the ends. Their edge is the plain ink rim, thinner and softer than the suit's wide hard band, so black
  // cloth reads as cloth on the black suit. Try options → "Clothes" takes them off (the bare suit, as approved) ──
  makeClothes(T, loft, mesh, who) {
    const P = this.parts, he = who === 'clyde'; this.shells = []; this.chainsW = { legR: new Chain(), legL: new Chain() };
    // Vee's wide trousers: a true matte dark carbon-charcoal, no purple or blue in it (2026-12-01, the user: "the weird gray purpulish"),
    // a step up from her pitch-black void suit so the fabric still reads as fabric on it
    const cloth = this.mCloth = T(he ? '#1b1a20' : '#1b1c20', { rimK: 1.15, keep: he ? 0 : 0.15, side: THREE.DoubleSide });
    if (!he) this.veeClothes(T, loft, mesh, cloth); // (hers: veeClothes, 2026-11-30)
    else if (this.cB) this.clothAndSteel(T, loft, mesh, cloth);
    else {
      // his: big baggy trousers (the user: "give Clyde big baggy pants"), gathered into wraps wound high up the calf ("Gogetas very high leg
      // wraps, nothing else": Gogeta's leg bands), the core showing above the waistband behind; his forearms wrapped from the elbow to the
      // wrist, the hands bare ("forearms, al the way to wrists, not the hands": his hands are approved), the wraps' ends loose
      // (his trousers, 2026-10-06, night: after his balloons ("his pants just look a little too fluff ... like he looked better naked") the user's
      // eight references, techwear cargo joggers, "just the pants though not the socks or the shoes, the leg wraps and current feet stay as is";
      // then "his straps on pants are great but maybe one too many, don't bother with pockets": roomy through the seat and thigh and tapering,
      // stacked in soft folds above the wraps it's gathered into, two webbing straps on the outside of each thigh, each from under its own
      // small tab, a clip at its end (the cloth that moves now, where the balloons were); the pockets went, and the long strap from his right
      // hip. PT: the shell's ease over the seat, the leg's radius, how free its cloth is)
      const wrap = this.mWrap = T('#1d1b20', { rimK: 1.3 }), dip = (th) => 0.03 * lobe(th, Math.PI * 1.5, 0.6), top = (th) => 0.22 - dip(th), LR = this.limbR;
      const cut = (u) => (u < 0.2 ? lerp(0.104, 0.128, sstep(-0.04, 0.16, u)) : u < 0.56 ? lerp(0.128, 0.086, sstep(0.2, 0.56, u)) : lerp(0.086, 0.058, sstep(0.56, 0.69, u))) * (1 + 0.06 * Math.sin((u - 0.5) * 110) * sstep(0.47, 0.53, u) * (1 - sstep(0.6, 0.65, u))); // (the stacks above the wraps: two soft folds)
      const PT = { push: 0.017, back: 0.3, max: 0.06, shape: 0.06, r: cut, fold: 0.015 };
      if (this.skin) this.shells.push(new Shell(this.skin, cloth, (c, v, th) => c === 6 || (c === 0 && v <= top(th) - 0.012) || ((c === 4 || c === 5) && v <= (this.torsoRows.sheetBase ? .32 : .26)), () => PT.push, 1, 8)); // (the seat bridged smooth, not two lumps)
      else P.push({ k: 'torso', l: loft(10, 32, cloth), v0: -0.16, v1: 0.2, off: PT.push, dip, dipW: (v) => sstep(-0.02, 0.17, v) });
      P.push({ k: 'torso', l: loft(4, 32, cloth), vs: [0.165, 0.175, 0.21, 0.22], offAt: (v) => v < 0.17 || v > 0.215 ? PT.push : PT.push + 0.006, dip, dipW: () => 1 }); // the waistband (as hers, higher than first drawn)
      for (const sh of this.shells) this.dress.add(sh.mesh);
      const mClip = this.mClip = T('#3b3e46', { gloss: 2.4, rimK: 1.4 });
      for (const side of ['R', 'L']) {
        const lr = LR['leg' + side], ar = LR['arm' + side];
        // the leg: out of the shell on the upper thigh, gathered into the wraps below the knee (tucked in: its last ring inside them), free in
        // the middle; its back full from the top over the seat (a loose seat; the shell alone showed his glutes as two lumps); its top ring
        // tucked inside the shell (at full width it stood out of his hips as a flat cut)
        const outA = side === 'R' ? Math.PI / 2 : -Math.PI / 2;
        const leg = { k: 'limb', ch: 'leg' + side, l: loft(24, 30, cloth), u0: -0.04, u1: 0.7, wide: true, caps: 'clyde', outA,
          cloth: { w: (u) => sstep(0.12, 0.34, u) * (1 - sstep(0.5, 0.66, u)), grav: 1, shape: PT.shape, hold: 0.5, air: 6, flap: 1.5, max: PT.max, bend: 0.4, bendU: 0.3, damp: 0.04 },
          r: (u, th) => PT.r(u) * (0.62 + 0.38 * sstep(-0.04, 0.07, u)) * (1 + PT.fold * Math.sin(th * 6 + u * 9) * sstep(0.1, 0.3, u) * (1 - sstep(0.55, 0.68, u)) + PT.back * Math.max(0, -Math.cos(th)) ** 2 * (1 - sstep(0.06, 0.32, u))) };
        P.push(leg);
        // its straps: from the side seam a hand under the hip, one just in front of it and longer, one just behind it, each out from under a
        // small tab of the same webbing
        for (const [u, dth, len, n] of [[0.262, -0.24, 0.4, 10], [0.29, 0.26, 0.28, 8]]) { const tube = loft(n, 6, cloth); this.ropes.push({ strap: leg, u, th: outA + dth * (side === 'R' ? 1 : -1), a: new Rope3(n, len / (n - 1), 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} }, clip: mesh(new THREE.BoxGeometry(0.028, 0.005, 0.018), mClip), tab: mesh(new THREE.BoxGeometry(0.024, 0.016, 0.0035), cloth) }); }
        // the wraps round the calf, from the ankle to just under the knee: the suit's own girth, a cloth's thickness, each turn a ridge
        P.push({ k: 'limb', ch: 'leg' + side, l: loft(30, 22, wrap), u0: 0.6, u1: 0.965, r: (u, th) => lr(u, th) + 0.006 + 0.0028 * Math.abs(Math.sin(th * 0.5 + u * 80)) * sstep(0.6, 0.62, u) + 0.004 * (1 - sstep(0.6, 0.63, u)) });
        P.push({ k: 'limb', ch: 'arm' + side, l: loft(26, 20, wrap), u0: 0.62, u1: 0.995, r: (u, th) => ar(u, th) + 0.0026 + 0.0016 * Math.abs(Math.sin(th * 0.5 - u * 90)) + 0.0015 * (1 - sstep(0.62, 0.64, u)) }); // (thin: thicker, they read as gauntlets on forearms already heavy)
        // their ends: knotted where each wrap finishes, on the outside of the ankle and of the wrist (the user: "his leg wraps knot shot be at
        // the bottom end of his straps, like next to his ankles ... I need something similar on his arms as well"; under the knee they "seem
        // misplaced"), two ends each, wide ("a little too thin" before), turning a quarter down their length so they show from the front and
        // the side; at the ankle the knot sits 12 cm up, over the ankle bone, its ends short, so they hang clear of the floor at a stand (lower,
        // they splayed on it behind the heel, as the first ones did) and trail on the move
        for (const [lim, len, n, k] of [['leg', 0.1, 5, 0], ['leg', 0.075, 4, 1], ['arm', 0.15, 6, 0], ['arm', 0.11, 5, 1]]) { const tube = loft(n, 6, wrap); this.ropes.push({ tail: lim + side, k, a: new Rope3(n, len / (n - 1), 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} }, knot: k ? null : mesh(new THREE.SphereGeometry(1, 10, 8), wrap) }); }
      }
      // his console (the user picked it, 2026-10-06, night; the tech man's: "Every log. Every capture.", the one Hal's fist goes through), on the
      // outside of his left forearm toward the wrist (the user, the same night: "His arm console doesn't look great": it was a flat card stood
      // off the arm, a grey screen; of three, the deck: "I like the display on Clyde's arm alot, the console, just wish it was a little bigger
      // and more obvious to see", 2026-10-07): a wrist computer curved underneath to the forearm (its middle on the surface, its sides round
      // a cylinder of the forearm's mean girth there), a flat top with chamfered sides, held on by two turns of the wraps round its ends; its
      // screen drawn live (Figures.console) in his white: a ring that fills with the Weight, his log scrolling, a cursor; out with every parry.
      // 11 cm long and 5 across its top (it was 8 and 3.7), the glass lit between the marks, so far off it still reads as a panel of light
      this.makeConsole(T, wrap, LR);
    }
    if(this.torsoRows.sheetBase&&this.shells[0]){const legs=['R','L'].map(side=>P.find(p=>p.k==='limb'&&p.ch==='leg'+side&&p.cloth));this.trousers=new Trousers(this.shells[0],legs,this.cB ? [cloth, this.mClothFold] : cloth,this.cB ? .25 : undefined);this.dress.add(this.trousers.mesh);}
  }
  // ── Her battle outfit (2026-11-30, the procedural rebuild, after the monochrome battle sheet: dev/refs/models-2026-11-26/characters/
  // vee_s_monochrome_battle_outfit.png). Over the matte suit: her floor-length wide trousers (iteration 6's, restored in Pass 3) over short
  // combat boots (now her stiletto booties); a layered obsidian obi with a gunmetal clasp and warm-white piping, a slim keeper strap slung
  // low across her left hip (v8.1; the white sash went 2026-11-30); her arms the bare fitted suit's (Pass 4) ──
  veeClothes(T, loft, mesh, cloth) {
    const P = this.parts, sheet = !!this.torsoRows.sheetBase;
    this.skin?.hideTrouserLining();
    // (v8.1, the belt, the user: "I am not a fan of the shade of belt around her waist either, am sure we can do something more fun with it":
    // the muddy oxblood leather and its plain steel buckle went. Now a layered tactical obi in the suit's own matte obsidian, its hardware
    // chamfered dark gunmetal plates, and the warm-white of her circuit prints and her hair's lit clamps run through it as fine piping)
    const M = { obi: T('#14171f', { gloss: 0.2, rimK: 1.1, keep: 0.24 }), plate: T('#222633', { gloss: 0.85, rimK: 1.28, keep: 0.34 }),
      lining: T('#2c0f16', { gloss: 0.3, rimK: 0.95, keep: 0.42 }), glow: new THREE.MeshBasicMaterial({ color: VEE_CLASP.tip, fog: true }), boot: this.mBoot };
    // the seat: the suit a cloth's thickness out from the hips to the thighs, its top tucked under the belt (dipping behind, so the core shows)
    const dip = (th) => 0.035 * lobe(th, Math.PI * 1.5, 0.6), top = (th) => 0.245 - dip(th);
    if (this.skin) this.shells.push(new Shell(this.skin, cloth, (c, v, th) => c === 6 || (c === 0 && v <= top(th) - 0.008) || ((c === 4 || c === 5) && v <= (sheet ? .32 : .3)), (c, v) => c === 6 ? 0.020 : 0.015, 1, 6));
    else P.push({ k: 'torso', l: loft(10, 32, cloth), v0: -0.14, v1: 0.22, off: 0.012, drape: 1, dip, dipW: (v) => sstep(0.0, 0.2, v) });
    for (const sh of this.shells) this.dress.add(sh.mesh);
    // the belts (vs: the rings' heights; xsec's θ as measured on her, 2026-12-02, the keeper's world position against her hip joints:
    // π/2 her front, 3π/2 her back, 0 her right, π her left): the obi a band a step proud over the trousers' top, its edges rounded in, a hairline of crimson lining under its lower
    // edge; a slim keeper strap slung at an angle across her left hip, where the saya rides
    const band = (v0, v1, lo, hi) => (v) => (v < v0 + 0.004 || v > v1 - 0.004 ? lo : hi);
    P.push({ k: 'torso', l: loft(4, 40, M.lining), vs: [0.157, 0.159, 0.166, 0.168], offAt: band(0.157, 0.168, 0.0135, 0.0175), drape: 0.3, dip, dipW: () => 1 });
    P.push({ k: 'torso', l: loft(4, 40, M.obi), vs: [0.162, 0.168, 0.238, 0.244], offAt: band(0.162, 0.244, 0.016, 0.0215), drape: 0.3, dip, dipW: () => 1 });
    const sling = (th) => 0.0225 - 0.0225 * Math.cos(th) + 0.035 * lobe(th, Math.PI * 1.5, 0.6); // (lowest at π, her left hip, under the saya: 2026-12-02, it was slung on her right)
    P.push({ k: 'torso', l: loft(4, 40, M.plate), vs: [0.131, 0.135, 0.152, 0.156], offAt: band(0.131, 0.156, 0.0185, 0.0225), drape: 0.3, dip: sling, dipW: () => 1 });
    // the piping: open arcs a hair proud of the obi's face, round her front (band, path: [v, θ] along it; v less the obi's own dip there)
    const pipe = (v, a, b, off, w, mat) => P.push({ k: 'band', l: loft(33, 6, mat), n: 32, w, off, open: true, path: (u) => { const th = lerp(a, b, u); return [v - dip(th), th]; } });
    pipe(0.2325, Math.PI / 2 - 1.25, Math.PI / 2 + 1.25, 0.0223, 0.0011, M.glow);
    pipe(0.1735, Math.PI / 2 - 0.9, Math.PI / 2 - 0.12, 0.0223, 0.0008, M.glow); pipe(0.1735, Math.PI / 2 + 0.12, Math.PI / 2 + 0.9, 0.0223, 0.0008, M.glow);
    // its hardware (tmount: on the torso at [v, θ], facing out; x across, y up, z out): chamfered plates, extruded with a bevel
    const chamfer = (w, h, c, d, b = 0.0008) => { const sh = new THREE.Shape(), x = w / 2, y = h / 2; sh.moveTo(-x + c, -y); sh.lineTo(x - c, -y); sh.lineTo(x, -y + c); sh.lineTo(x, y - c); sh.lineTo(x - c, y); sh.lineTo(-x + c, y); sh.lineTo(-x, y - c); sh.lineTo(-x, -y + c); sh.closePath();
      return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }); };
    const tmount = (v, th, off, ...parts) => { const g = new THREE.Group(); for (const [geo, mat] of parts) { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; g.add(o); } this.dress.add(g); P.push({ k: 'tmount', v, th, off, m: g }); return g; };
    // the clasp: a wide chamfered gunmetal plate, a raised obsidian inlay in it, a lit warm-white slit across that and two short ticks either side
    tmount(0.2025, Math.PI / 2, 0.0222, [chamfer(0.058, 0.046, 0.011, 0.003), M.plate], [chamfer(0.038, 0.026, 0.006, 0.0016, 0.0006).translate(0, 0, 0.0034), M.obi],
      [new THREE.BoxGeometry(0.026, 0.0017, 0.0012).translate(0, 0, 0.0058), M.glow],
      ...[-1, 1].map((sg) => [new THREE.BoxGeometry(0.0013, 0.012, 0.001).translate(sg * 0.0235, 0, 0.0042), M.glow]));
    // the obi's side plates, either side of the clasp, each with a short lit seam down it
    for (const sg of [-1, 1]) tmount(0.2025, Math.PI / 2 + sg * 0.95, 0.0219, [chamfer(0.022, 0.054, 0.006, 0.0024), M.plate], [new THREE.BoxGeometry(0.0011, 0.03, 0.001).translate(sg * 0.004, 0.003, 0.0038), M.glow]);
    // the keeper on the slung strap, where the saya's mount hangs (a chamfered gunmetal loop, a lit tick on it)
    { const th = Math.PI - 0.35; tmount(0.1435 - sling(th), th, 0.0245, [chamfer(0.03, 0.03, 0.006, 0.003), M.plate], [chamfer(0.018, 0.012, 0.003, 0.0012, 0.0004).translate(0, 0, 0.0036), M.obi], [new THREE.BoxGeometry(0.012, 0.0012, 0.001).translate(0, -0.009, 0.0042), M.glow]); }
    // (Pass 4, 2026-11-30, the user: "The jacket or whatever it is on her arms make her look weirdly buff": the bloused sleeves, their
    // bicep bands and buckles went; her arms are the fitted suit's, its arm circuit lines showing)
    // the trouser legs (Pass 3, 2026-11-30, the user: "Not a fan of the pants, her original pants from iteration 6 looked better, these don't
    // seem to have any flow": the tapered joggers, their thigh straps, the white ankle cuffs and the tall boot shafts went; back are her
    // floor-length wide trousers as b38dd659 drew them, falling wide from the top of the thigh, their lower part free in the air (clothStep),
    // over the short combat boots' feet (veeBoot))
    for (const side of ['R', 'L']) P.push({ k: 'limb', ch: 'leg' + side, side, l: loft(24, 28, cloth), u0: 0.02, u1: 0.875, hang: true, hangC: [0.52, 0.38], wide: true, caps: 'vee', wrap: 0.2, // (wrap: the run's air in production too, v8.1; it was dev-only)
      boot: P.find(p => p.veeBoot && p.side === side),
      cloth: {
        // Hold the panel over the kneecap on quick bends and give the hem its own swing.
        w: (u) => sstep(0.12, 0.75, u) * (1 - 0.52 * sstep(0.29, 0.46, u) * (1 - sstep(0.62, 0.78, u))),
        grav: 1, shape: 0.012, hold: 0.7, air: 8, flap: 2, max: 0.095, bend: 0.35, bendU: 0.25, damp: 0.045
      },
      r: (u, th) => lerp(0.082, 0.13, sstep(0.0, 0.45, u)) * (1 + 0.035 * Math.cos(th * 5) * Math.max(0, Math.cos(th)) * (1 - u) + 0.025 * Math.sin(th * 7 + 0.6) * sstep(0.35, 1, u) + 0.12 * Math.max(0, -Math.cos(th)) ** 2 * sstep(0.08, 0.24, u) * (1 - sstep(0.2, 0.55, u))) });
    this.seamLegs = ['R', 'L'].map((side) => P.find((p) => p.k === 'limb' && p.ch === 'leg' + side)); // (her Weight seams run down these: seamsAt)
    // (the white sash went, 2026-11-30, the user: "what's that random white piece on her pants? It doesn't look great": her trousers, belt and
    // steel alone; this.drapes stays his look B's)
  }
  // ── Void-Ronin Shotgunner (concept_8 / concept_10): bare muscular void-black torso with existing circuit prints & lumbar core,
  // bold 3-coil braided dark hemp rope obi with woven knot & twin heavy braided tassels, layered angled waist-tasset aprons,
  // wide crisp knife-pleated hakama overhanging chiseled sturdy multi-plate cyber-shins & faceted hard-surface combat boots ──
  clydeHarness(T, mesh) {
    const side = THREE.DoubleSide;
    const mats = [
      T('#2b2e35', { rimK: 0.80, keep: 0.58, side }),
      T('#393c44', { rimK: 0.73, keep: 0.46, side }),
      T('#4a4e56', { rimK: 0.64, keep: 0.50, side }),
      T('#8d919a', { gloss: 0.35, rimK: 0.95, keep: 0.57, side }),
    ];
    this.clydeDetailMats = mats.slice();
    const coords = [], faces = mats.map(() => []), g = new THREE.BufferGeometry(), sample = [0, 0, 0, 0, 0];
    // [along strap, torso height, angle, edge height delta, edge angle delta, lift]
    const across = [
      [0, .16, -2.35, -.034, .20, .026], [.15, .38, -1.96, -.055, .23, .017],
      [.30, .61, -1.32, -.058, .23, .026], [.44, .78, -.87, -.046, .24, .034],
      [.53, .968, -.58, -.041, .16, .038], [.62, 1.047, .02, -.050, .06, .030],
      [.71, .943, .62, -.038, -.18, .036], [.82, .81, 1.47, -.065, -.18, .021],
      [.92, .69, 2.37, -.058, -.21, .018], [1, .57, 2.91, -.045, -.18, .014],
    ];
    const straight = [
      [0, .17, -2.50, -.010, -.21, .023], [.26, .54, -2.38, -.022, -.19, .017],
      [.43, .76, -2.24, -.023, -.18, .032], [.53, .960, -2.50, -.035, -.15, .037],
      [.62, 1.050, -3.18, -.039, -.04, .028], [.72, .938, -3.74, -.032, .15, .034],
      [.80, .81, -3.94, -.021, .13, .021], [.88, .70, -3.85, -.018, .09, .013],
    ];
    const patch = (path, a, b, x0, x1, lift, mat, rows = 2, cols = 2) => {
      const base = coords.length / 3, ix = faces[mat];
      for (let r = 0; r < rows; r++) {
        profileAt(path, lerp(a, b, r / (rows - 1)), sample);
        const [v, th, dv, dth, off] = sample;
        for (let j = 0; j < cols; j++) {
          const x = lerp(x0, x1, j / (cols - 1));
          coords.push(v + x * dv, (th + 3 * Math.PI + x * dth) % TAU, off + lift + .004 * (1 - x * x));
          if (r && j) { const i = base + r * cols + j; ix.push(i - cols - 1, i - cols, i - 1, i - cols, i, i - 1); }
        }
      }
    };
    for (const path of [across, straight]) {
      const end = path[path.length - 1][0];
      patch(path, 0, end, -1, 1, 0, 0, 40, 7);
      for (const sign of [-1, 1]) {
        patch(path, 0, end, sign * .91, sign * 1.02, .002, 1, 40);
        // The small interrupted marks sit inside the continuous bound edge.
        for (let t = .058; t < end - .03; t += .027) patch(path, t, t + .008, sign * .72, sign * .84, .0035, 2);
      }
    }
    // (2026-12-03: the square buckle is on his right shoulder's strap in concept_8, high on the chest; the wide band across has none)
    const a = .385, b = .475;
    for (const [t0, t1, x0, x1] of [[a, b, -1.0, -.76], [a, b, .76, 1.0], [a, a + .016, -.76, .76], [b - .016, b, -.76, .76], [a + .016, b - .03, -.07, .07]]) {
      patch(straight, t0, t1, x0, x1, .010, 3, 5);
    }
    g.setIndex(faces.flat());
    let start = 0;
    faces.forEach((face, i) => { g.addGroup(start, face.length, i); start += face.length; });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(coords.length), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(coords.length), 3).setUsage(THREE.DynamicDrawUsage));
    this.parts.push({ k: 'harness', m: mesh(g, mats), coords });
  }
  clothAndSteel(T, loft, mesh, cloth) {
    const P = this.parts, LR = this.limbR, wrap = this.mWrap = T('#22252b', { rimK: 1.12, keep: 0.25 }), push = 0.016;
    cloth.uniforms.uAlbedo.value.set('#26292f'); cloth.uniforms.uKeep.value = 0.45; cloth.uniforms.uSheen.value = 0.025; cloth._rimK = 0.90;
    this.clydeHarness(T, mesh);
    const fold = this.mClothFold = T('#1e2127', { rimK: 0.78, keep: 0.55, side: THREE.DoubleSide });
    this.clydeDetailMats.push(fold);
    const dip = (th) => 0.022 * lobe(th, Math.PI * 1.5, 0.6), top = (th) => 0.215 - dip(th);
    if (this.skin) this.shells.push(new Shell(this.skin, cloth, (c, v, th) => c === 6 || (c === 0 && v <= top(th) - 0.012) || ((c === 4 || c === 5) && v <= (this.torsoRows.sheetBase ? .19 : .26)), () => push, 1, 8));
    else P.push({ k: 'torso', l: loft(10, 32, cloth), v0: -0.16, v1: 0.2, off: push, dip, dipW: (v) => sstep(-0.02, 0.17, v) });
    // (2026-12-03, concept_8: a cloth wrap round the waist under the rope, showing a hand above it, folded over at its top edge)
    P.push({ k: 'torso', l: loft(7, 40, cloth), vs: [0.085, 0.10, 0.20, 0.27, 0.325, 0.352, 0.362],
      offTh: (v, th) => v < 0.09 || v > 0.358 ? push : push + 0.006 + 0.0015 * sstep(0.29, 0.335, v) + 0.0028 * Math.abs(Math.sin(th * 1.5 + v * 34)), dip, dipW: () => 1 });
    for (const sh of this.shells) this.dress.add(sh.mesh);

    // (2026-12-03, round 2. The user: "His pants still look weird and baloony". Round 1 had gone to concept_8's blouse: full from the hip,
    // widest in a pouch over the knee and drawn in under it over 14 cm, a pear on each leg from every side. A departure from the sheet,
    // on purpose: a hakama's leg. Four flat panels falling straight from the hip, a little wider and deeper all the way down (an A, never
    // a bulge), ending at the knee in a hard level hem whose underside turns in at once to the greave's top; seven knife pleats a leg,
    // nothing at the hip and deepest at the hem, each a plane and a corner for the rim to catch. The sheet's side volume is the front
    // panel standing forward of the thigh and the hem at the knee, not a seat: the back falls flat from the seat, so nothing round is
    // left behind him at a run. [u, outside, inside, front, back] radii off the leg's line; knee at 0.47)
    const HAK = [[-0.04, 0.140, 0.132, 0.140, 0.140], [0.06, 0.150, 0.134, 0.152, 0.146], [0.22, 0.160, 0.138, 0.176, 0.156], [0.34, 0.168, 0.140, 0.196, 0.172],
      [0.444, 0.176, 0.142, 0.212, 0.188], [0.4643, 0.178, 0.142, 0.215, 0.191], [0.4845, 0.108, 0.104, 0.112, 0.108], [0.5047, 0.096, 0.095, 0.098, 0.096], [0.545, 0.092, 0.092, 0.092, 0.092]]; // (the hem and its turn-in each on a ring of the leg's thirty: a level edge, the underside all but flat)
    const hak = (u, k) => { let i = 0; while (i < HAK.length - 2 && u > HAK[i + 1][0]) i++; const a = HAK[i], b = HAK[i + 1]; return lerp(a[k], b[k], clamp01((u - a[0]) / (b[0] - a[0]))); };
    const NP = 7, pleat = (f) => { f -= Math.floor(f); return f < 1 / 3 ? f * 3 : (1 - f) * 1.5; }; // (a knife pleat round the leg: a short steep face, a long flat one)
    const steel = this.steel = Hard.kit(this.dress, SUIT_WHITE.clyde); if (this.mBootGlow) steel.glow.push(this.mBootGlow); // (the boots' seams brighten with the rest)
    const plate = this.plateMat(T);
    const joint = this.mJoint = T('#10121a', { gloss: 0.28, rimK: 1.12, keep: 0.14 });
    const trim = this.mTrim = T('#262b38', { gloss: 0.36, rimK: 1.24, keep: 0.21 });
    for (const side of ['R', 'L']) {
      const lr = LR['leg' + side], outA = side === 'R' ? Math.PI / 2 : -Math.PI / 2, sg = side === 'R' ? 1 : -1;
      const sewn = !!this.torsoRows.sheetBase, l = loft(30, 42, sewn ? cloth : [cloth, fold]); // (42 round: six to a pleat, its corners on the columns)
      const pleatPhase = (u, th) => sg * th * NP / TAU;
      const foldSector = (i, j) => { // (the pleats' steep faces, in the darker cloth)
        const f = pleatPhase(0, (j + .5) / l.S * TAU);
        return f - Math.floor(f) < 1 / 3;
      };
      if (!sewn) {
        const indices = l.geo.index.array, faces = [[], []];
        for (let i = 0; i < l.R - 1; i++) for (let j = 0; j < l.S; j++) {
          const k = (i * l.S + j) * 6, face = faces[+foldSector(i, j)];
          for (let n = 0; n < 6; n++) face.push(indices[k + n]);
        }
        l.geo.setIndex(faces[0].concat(faces[1]));
        l.geo.addGroup(0, faces[0].length, 0); l.geo.addGroup(faces[0].length, faces[1].length, 1);
      }
      P.push({ k: 'limb', ch: 'leg' + side, l, u0: -0.04, u1: 0.545, wide: true, caps: 'clyde', outA, foldSector,
        cloth: { w: (u) => sstep(0.10, 0.30, u) * (1 - sstep(0.47, 0.50, u)), grav: 1, shape: 0.14, hold: 0.72, air: 3.2, flap: 0.6, max: 0.022, bend: 0.34, bendU: 0.30, damp: 0.05 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th), a = hak(u, x > 0 ? 3 : 4), b = hak(u, z > 0 ? 1 : 2), p = lerp(2.3, 3.4, sstep(0.10, 0.40, u)); // (rounder at the hip, four panels by the hem)
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b, p), -1 / p);
          const deep = 0.085 * sstep(0.10, 0.44, u) * (1 - sstep(0.47, 0.50, u)) * (0.45 + 0.55 * Math.max(Math.abs(x), z > 0 ? z : 0)); // (shallow between the legs)
          return box * (1 + deep * (pleat(pleatPhase(u, th)) - 0.55));
        } });
      // snug dark cloth wrap tucked cleanly under the hakama overhang into the knee armor
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(8, 22, wrap), u0: 0.495, u1: 0.555, r: (u, th) => lr(u, th) + 0.015 + 0.003 * Math.sin((u - 0.5) * 140) });
      this.steelLeg(steel, side, lr, plate, joint, trim);
    }

    // Asymmetric Void-Ronin arms scaled cleanly onto his powerful muscular forearms:
    // Left arm: faceted dark-gunmetal cyber-gauntlet + integrated low-glare tactical console
    // Right arm: lower-bicep tactical band + heavy overlapping dark martial cloth forearm wraps
    this.steelGauntlet(steel, LR.armL, plate, joint, trim);
    this.makeConsole(T, plate, LR, true);
    {
      const arR = LR.armR;
      P.push({ k: 'limb', ch: 'armR', l: loft(8, 24, wrap), u0: 0.32, u1: 0.41, r: (u, th) => {
        const edge = sstep(0.32, 0.34, u) * (1 - sstep(0.39, 0.41, u));
        return arR(u, th) + 0.004 + 0.006 * edge + 0.0018 * Math.sin((u - 0.32) * 180 + th);
      } });
      // (2026-12-03, concept_8's right arm: no sleeve. A riveted bracer below the elbow and a cuff at the wrist, the forearm bare between)
      for (const [u0, u1, lip] of [[0.60, 0.715, 0.0045], [0.865, 0.965, 0.004]]) P.push({ k: 'limb', ch: 'armR', l: loft(9, 24, trim), u0, u1, r: (u, th) => {
        const t = (u - u0) / (u1 - u0), edge = (1 - sstep(0.0, 0.14, t)) + sstep(0.86, 1.0, t), inn = sstep(0, 0.05, t) * (1 - sstep(0.95, 1, t));
        return arR(u, th) + 0.002 + 0.0075 * inn + lip * edge * inn;
      } });
    }

    // Bold 3-coil weathered charcoal-hemp braided rope obi (concept_8 bottom-center / concept_10): snug waist wrap + sculpted samurai overhand knot + twin heavy braided tassels
    const rope = this.mRope = T('#5c5d64', { rimK: 0.90, keep: 0.46 }); // (a cool grey, the lightest thing on him; never taupe)
    const ropeDark = this.mRopeDark = T('#222026', { rimK: 1.04, keep: 0.14 });
    const coils = [[0.100, 0.156, 0], [0.152, 0.208, 2.1], [0.204, 0.260, 4.2]]; // (2026-12-03: the sheet's rope is 0.42 of a head deep, three fat coils standing well proud of the waist)
    for (const [v0, v1, ph] of coils) {
      P.push({ k: 'torso', l: loft(8, 52, rope),
        vs: [0, 0.07, 0.24, 0.42, 0.58, 0.76, 0.93, 1].map((u) => lerp(v0, v1, u)),
        offTh: (v, th, i) => {
          const u = clamp01((v - v0) / (v1 - v0));
          const round = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)); // (a round rope's section: the sine's was a flange)
          const braid = 0.0045 * Math.sin(th * 20 + i * 1.2 + ph);
          return push + 0.016 + 0.0185 * round + braid * round; // (round 2: 0.27 of a head leaner at the belt from the side than the sheet: the coils stand a centimetre further off him all round)
        }, dip, dipW: () => 1 });
    }
    // Sculpted bold samurai overhand braided obi knot seated snugly against the coils
    const knotG = this.sashKnot = new THREE.Group();
    const kAdd = (geo, mat, px, py, pz, rx, ry, rz, sx = 1, sy = 1, sz = 1) => {
      const o = new THREE.Mesh(geo, mat); o.frustumCulled = false;
      o.position.set(px, py, pz); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); knotG.add(o);
    };
    // (2026-12-03: the sheet's knot is the centrepiece, half a head across: a trefoil of the rope itself, two turns crossing over it)
    kAdd(new THREE.TorusKnotGeometry(0.031, 0.0155, 72, 10, 2, 3), rope, 0, -0.004, 0.024, 0, 0, 0.5, 1.25, 1.25, 0.9);
    { const turn = new THREE.TorusGeometry(0.036, 0.0145, 10, 20, Math.PI * 1.15);
      kAdd(turn, rope, -0.006, 0.012, 0.026, 0.25, 0.5, 2.2, 1.2, 1.2, 0.9); kAdd(turn, rope, 0.008, -0.024, 0.028, -0.2, -0.45, -0.7, 1.2, 1.2, 0.9); }
    this.dress.add(knotG);
    const makeTassel = () => {
      const tg = new THREE.Group();
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.023, 0.030, 10), ropeDark); collar.position.y = 0.050; collar.frustumCulled = false; tg.add(collar);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.034, 0.155, 14, 4), rope); body.position.y = -0.040; body.frustumCulled = false;
      { const pos = body.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)), y = pos.getY(i), flare = clamp01((0.0775 - y) / 0.155); const r = 1 + 0.14 * Math.sin(a * 7) * flare; pos.setX(i, pos.getX(i) * r); pos.setZ(i, pos.getZ(i) * r); } body.geometry.computeVertexNormals(); }
      tg.add(body);
      this.dress.add(tg); return tg;
    };
    for (const [len, n, k] of [[0.30, 12, 0], [0.22, 11, 1]]) { // (the braids; each tassel hangs 0.16 m more)
      const tube = loft(n, 10, rope);
      this.ropes.push({ sash: k, a: new Rope3(n, len / (n - 1), 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} }, tassel: makeTassel() });
    }

    const flap = this.mFlap = T('#3e424a', { rimK: 0.84, keep: 0.52, side: THREE.DoubleSide });
    const midFlap = T('#31343b', { rimK: 0.88, keep: 0.50, side: THREE.DoubleSide });
    const underFlap = T('#25282e', { rimK: 0.92, keep: 0.48, side: THREE.DoubleSide });
    const noFire = { value: new V3() };
    for (const m of [cloth, fold, wrap, flap, midFlap, underFlap, ...this.clydeDetailMats.slice(0, 3)]) {
      m.uniforms.uFireDir = noFire;
      m.uniforms.uBandLo.value = 0.79;
      m.uniforms.uBandHi.value = 0.96;
    }
    // (2026-12-03, concept_8: the over-skirt is a big layered ragged garment hung from under the rope, not a few hip panels)
    // (round 2, the same day: twelve clean rectangles in two greys read as a plain apron. Three layers in three cool charcoals, dark under
    // to pale over, each shorter than the one beneath so every hem shows: the under one long and torn to a fringe all round; the middle
    // one cut on diagonals; over them three unlike pieces, a short ragged one on his right hip, a long one across his left thigh falling
    // to a torn corner, and the back's, cut the other way, with its mended tear. No two hems at one height.
    // [angle round the waist (-π/2 his front, 0 his left, π his right), half-width, length, off the body, ragged, slant, cloth, hem's outline])
    const FR = -Math.PI / 2, BK = Math.PI / 2, LF = Math.PI;
    this.drapes = [
      [FR + 0.58, 0.52, 0.55, 0.040, 0.20, 0.06, underFlap, [1, 0.84, 0.97, 0.78, 1, 0.90, 0.72, 0.95, 0.86]], [FR - 0.58, 0.52, 0.52, 0.040, 0.20, -0.06, underFlap, [0.9, 1, 0.76, 0.94, 0.82, 1, 0.88, 0.70, 0.96]],
      [0.04, 0.52, 0.58, 0.042, 0.20, 0.05, underFlap, [0.95, 0.80, 1, 0.88, 0.72, 0.97, 0.84, 1, 0.78]], [LF - 0.04, 0.52, 0.54, 0.042, 0.20, -0.05, underFlap, [0.82, 1, 0.90, 0.74, 0.98, 0.86, 1, 0.80, 0.93]],
      [BK - 0.52, 0.54, 0.57, 0.040, 0.20, -0.06, underFlap, [1, 0.86, 0.74, 0.96, 0.82, 1, 0.90, 0.76, 0.94]], [BK + 0.52, 0.54, 0.54, 0.040, 0.20, 0.06, underFlap, [0.88, 1, 0.80, 0.95, 0.70, 0.92, 1, 0.84, 0.97]],
      [FR + 0.02, 0.36, 0.44, 0.050, 0.10, 0.0, midFlap, [0.78, 0.9, 1, 0.94, 0.80, 0.62]], // (the front closed under the knot)
      [-0.30, 0.50, 0.46, 0.052, 0.10, 0.0, midFlap, [0.70, 0.82, 1, 0.92, 0.98, 0.76]], [LF + 0.28, 0.50, 0.44, 0.052, 0.10, 0.0, midFlap, [0.72, 0.90, 0.84, 1, 0.95, 0.68]],
      [BK + 0.10, 0.62, 0.46, 0.050, 0.10, 0.0, midFlap, [0.74, 1, 0.92, 0.80, 0.86, 0.66, 0.78]],
      [FR - 0.66, 0.46, 0.32, 0.064, 0.12, 0.0, flap, [0.58, 0.88, 0.66, 0.92, 0.74, 1, 0.80]],
      [FR + 0.80, 0.64, 0.52, 0.066, 0.06, 0.0, flap, [0.50, 0.54, 0.60, 0.68, 0.78, 0.90, 1, 0.88, 0.70]], // (longest down his left thigh, to its torn corner)
      [BK - 0.22, 0.66, 0.44, 0.064, 0.08, 0.0, flap, [0.60, 0.82, 1, 0.90, 0.80, 0.70, 0.62]],
    ].map(([th, half, len, off, jag, slant, mat, prof]) => {
      const d = new Drape(mat, 11, 9, len, jag, slant, prof); d.th = th; d.half = half; d.off = off; d.pushLast = true; d.iters = 2; d.over = mat === flap ? 2 : mat === midFlap ? 1 : 0;
      d.pins = Array.from({ length: d.cols }, () => new V3()); this.dress.add(d.mesh); return d;
    });
    // (concept_8's mended tears: one across the back's piece on his left, one low on the long piece down his left thigh)
    { const thread = [T('#0d0e12', { rimK: 0.5, keep: 0.2, side: THREE.DoubleSide }), T('#5f636c', { rimK: 0.35, keep: 0.6, side: THREE.DoubleSide })], D = this.drapes;
      this.dress.add(D[12].sew(thread, [1.2, 4.6], [5.0, 3.4], 5, 0.021)); this.dress.add(D[11].sew(thread, [5.2, 4.4], [8.4, 5.4], 4, 0.020)); }
  }
  plateMat(T) { return this.mPlate || (this.mPlate = T('#1d212c', { gloss: 0.28, rimK: 1.26, keep: 0.19 })); }
  // Left forearm Void-Ronin cyber-gauntlet (concept_8 / concept_10): sturdy faceted dark-gunmetal vambrace plates fitting his powerful forearms
  steelGauntlet(K, ar, plate, joint, trim) {
    const Lf = this.build.fa, N = 8, samp = [];
    for (let i = 0; i <= N; i++) { let m = 0; for (let k = 0; k < 16; k++) m = Math.max(m, ar(0.5 + 0.48 * i / N, k / 16 * TAU)); samp.push(m); }
    const rAt = (q) => { const x = clamp01(q) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(samp[i], samp[i + 1], x - i); };
    const at = { a: 'elL', b: 'haL', ref: 'elbow' }, th = 0.009;
    const keelOut = (k) => (a2) => k * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 0.85);
    // (round 2, 2026-12-03, beside concept_8: its gauntlet is the biggest thing on the arm, its plates standing well off the forearm and the
    // one under the elbow flared. The plates 6 mm further out all round, the upper one flaring toward the elbow)
    const shell = (q0, q1, a0, a1, mat, { gap = 0.003, kl = 0, cols = 5, rows = 4, t = th, flare = 0 } = {}) => {
      const kf = keelOut(kl), r = (v, a2) => rAt(lerp(q0, q1, v)) + gap + t + kf(a2 || Math.PI) + flare * (1 - v) ** 2;
      Hard.add(K, Hard.shell({ y0: -q0 * Lf, y1: -q1 * Lf, r, a0, a1, th: t, rows, cols, bev: 0.0034 }), mat, at);
      return r;
    };
    shell(0.06, 0.90, 0, TAU, joint, { gap: 0.0015, cols: 10, rows: 3, t: 0.005 });
    const re = rAt(0) + 0.015;
    const reFn = (v, a2) => re + 0.010 * Math.sin(Math.PI * clamp01(v * 0.88 + 0.1)) + keelOut(0.009)(a2);
    Hard.add(K, Hard.shell({ y0: 0.038, y1: -0.090, r: reFn, a0: Math.PI - 1.32, a1: Math.PI + 1.32, th: 0.0095, rows: 4, cols: 5, bev: 0.0036 }), plate, at);
    Hard.add(K, Hard.seam(0.016, -0.072, (v) => reFn(v, Math.PI), Math.PI, 0.0022), null, at, true);
    Hard.add(K, Hard.disc(0.025, 0.013), joint, { ...at, off: [re + 0.003, -0.008, -0.004], side: -1 });
    const rv1 = shell(0.14, 0.56, Math.PI - 1.48, Math.PI + 1.48, plate, { gap: 0.010, kl: 0.012, cols: 5, rows: 4, flare: 0.012 });
    const rv2 = shell(0.58, 0.84, Math.PI - 1.38, Math.PI + 1.38, trim, { gap: 0.0085, kl: 0.009, cols: 5, rows: 3, flare: 0.006 });
    Hard.add(K, Hard.seam(-0.17 * Lf, -0.54 * Lf, (v) => rv1(v, Math.PI), Math.PI, 0.0022), null, at, true);
    Hard.add(K, Hard.seam(-0.60 * Lf, -0.82 * Lf, (v) => rv2(v, Math.PI), Math.PI, 0.0020), null, at, true);
    shell(0.24, 0.78, -0.90, 0.90, joint, { gap: 0.0025, cols: 5, rows: 2, t: 0.005 });
    shell(0.82, 0.92, 0, TAU, plate, { gap: 0.010, cols: 10, rows: 2, t: 0.008 });
    shell(0.925, 0.99, 0, TAU, trim, { gap: 0.0075, cols: 10, rows: 2, t: 0.007 });
    const rw = rAt(1) + 0.006;
    Hard.add(K, Hard.shell({ y0: -0.96 * Lf, y1: -1.14 * Lf, r: (v, a2) => rw + 0.006 * (1 - 0.35 * v) + keelOut(0.006)(a2), a0: Math.PI - 1.0, a1: Math.PI + 1.0, th: 0.007, rows: 3, cols: 5, bev: 0.0028 }), plate, at);
    Hard.add(K, Hard.band(-1.12 * Lf, rw + 0.007, Math.PI - 0.65, Math.PI + 0.65, 0.0022), null, at, true);
  }
  // His shins (concept_8's two leg close-ups). Round 2, 2026-12-03, measured a leg at a time beside the sheet: ours were tubes, 0.9 of a
  // head wide under the knee and still 0.55 at the ankle, round, with one seam; the sheet's are a head wide and deep under the knee and
  // 0.45 at the ankle. A bell: broad flat plates from the knee to mid shin (four faces across the front meeting at a crest, a wing each
  // side of the calf), cut in hard to a slim ankle sleeve; a lit seam down the crest, one down each edge of the front plate (they
  // converge to the ankle as the sheet's do), one on the calf; the knee's disc on the outside under the trousers' hem. Over the boot's
  // top a cuff of two flared lames with a lit rim and rivets, a gauntlet's (the user: "the top end looked more like a gauntlet").
  // GRV: [down the shin (0 the knee, 1 the sole), front, side, back] the plates' outer radius off the bone
  steelLeg(K, side, lr, plate, joint, trim) {
    const Ls = this.build.sh, N = 12, leg = [], a = 'kn' + side, b = 'ft' + side, sg = side === 'R' ? 1 : -1;
    for (let i = 0; i <= N; i++) { const u = 0.5 + 0.48 * i / N; leg.push([0, lr(u, 0), Math.max(lr(u, Math.PI / 2), lr(u, -Math.PI / 2)), lr(u, Math.PI)]); } // (the leg inside: the plates never thinner than it)
    const GRV = [[0, 0.092, 0.094, 0.082], [0.05, 0.102, 0.106, 0.092], [0.12, 0.106, 0.112, 0.106], [0.26, 0.101, 0.109, 0.112], [0.35, 0.089, 0.094, 0.100], [0.43, 0.073, 0.076, 0.083],
      [0.51, 0.063, 0.065, 0.070], [0.62, 0.052, 0.052, 0.057], [0.80, 0.049, 0.050, 0.053], [0.92, 0.050, 0.052, 0.054]];
    const grv = (q, k) => { let i = 0; while (i < GRV.length - 2 && q > GRV[i + 1][0]) i++; const A = GRV[i], B = GRV[i + 1], x = clamp01(q) * N, j = Math.min(N - 1, Math.floor(x));
      return Math.max(lerp(A[k], B[k], clamp01((q - A[0]) / (B[0] - A[0]))), lerp(leg[j][k], leg[j + 1][k], x - j) + 0.006); };
    const rOut = (q, a2) => { const c = Math.cos(a2), s2 = Math.sin(a2) ** 2; return grv(q, c > 0 ? 1 : 3) * (1 - s2) + grv(q, 2) * s2; };
    const th = 0.010, at = { a, b, ref: 'knee' }, keel = (k, w = 0.62) => (a2) => k * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / w);
    const plateAt = (q0, q1, a0, a1, mat, { lift = 0, kl = 0, flare = 0, cols = 4, rows = 5, t = th, bev = 0.004 } = {}) => {
      const kf = keel(kl), r = (v, a2 = 0) => rOut(lerp(q0, q1, v), a2) + lift + flare * (1 - v) ** 1.5 + kf(a2);
      Hard.add(K, Hard.shell({ y0: -q0 * Ls, y1: -q1 * Ls, r, a0, a1, th: t, rows, cols, bev }), mat, at);
      return r;
    };
    const seamAt = (q0, q1, ang, lift, w = 0.0024) => Hard.add(K, Hard.seam(-q0 * Ls, -q1 * Ls, (v) => rOut(lerp(q0, q1, v), ang) + lift, ang, w), null, at, true);
    // the dark core the plates sit on
    plateAt(0.04, 0.90, 0, TAU, joint, { lift: -0.004, cols: 10, rows: 6, t: 0.005 });
    // the bell: the front plate, four flat faces to a crest; a wing each side of the calf, the Achilles open between them
    plateAt(0.055, 0.50, -1.50, 1.50, plate, { kl: 0.012, cols: 4, rows: 6, bev: 0.0045 });
    plateAt(0.10, 0.47, sg > 0 ? 1.56 : -Math.PI + 0.20, sg > 0 ? Math.PI - 0.20 : -1.56, plate, { cols: 3, rows: 5 });
    plateAt(0.10, 0.44, sg > 0 ? -Math.PI + 0.20 : 1.56, sg > 0 ? -1.56 : Math.PI - 0.20, trim, { lift: -0.001, cols: 3, rows: 5, t: 0.0085 });
    // where it cuts in: a raised band, then the slim sleeve to the ankle
    plateAt(0.485, 0.535, -1.62, 1.62, trim, { lift: 0.0035, kl: 0.007, cols: 4, rows: 2, t: 0.008 });
    plateAt(0.53, 0.70, -1.30, 1.30, plate, { lift: 0.0015, kl: 0.007, cols: 4, rows: 4, t: 0.008 });
    // the boot's top, a gauntlet's cuff: two lames, each flared at its upper edge, open down the back
    plateAt(0.665, 0.775, -2.70, 2.70, plate, { lift: 0.003, flare: 0.013, cols: 8, rows: 3, t: 0.007 });
    plateAt(0.745, 0.900, -2.80, 2.80, trim, { lift: 0.006, flare: 0.015, cols: 8, rows: 3, t: 0.008 });
    Hard.add(K, Hard.band(-0.752 * Ls, rOut(0.752, 0) + 0.0205, -1.25, 1.25, 0.003), null, at, true);
    for (const o of [1, -1]) Hard.add(K, Hard.disc(0.0085, 0.006, 8), joint, { ...at, off: [o * (rOut(0.80, Math.PI / 2) + 0.016), -0.80 * Ls, 0.012], side: sg });
    // the seams: the crest, the front plate's two edges, the calf's wing, the sleeve
    seamAt(0.075, 0.475, 0, 0.0125, 0.0026); seamAt(0.55, 0.69, 0, 0.0085, 0.0022);
    for (const e of [1, -1]) seamAt(0.085, 0.455, e * 1.36, 0.0008, 0.0022);
    seamAt(0.12, 0.44, -sg * 2.2, 0.0008, 0.0022);
    Hard.add(K, Hard.band(-0.51 * Ls, rOut(0.51, 0) + 0.0105, -0.85, 0.85, 0.0028), null, at, true);
    // the knee's shield, under the trousers' hem
    const rk = grv(0, 1) + 0.010;
    const rkFn = (v, a2) => rk + 0.022 * Math.sin(Math.PI * clamp01(v * 0.8 + 0.2)) + keel(0.020, 0.78)(a2 || 0);
    Hard.add(K, Hard.shell({ y0: 0.060, y1: -0.105, r: rkFn, a0: -1.30, a1: 1.30, th: 0.012, rows: 4, cols: 4, bev: 0.0038 }), plate, at);
    Hard.add(K, Hard.seam(0.040, -0.088, rkFn, 0, 0.0024), null, at, true);
    // the knee's disc on the outside, a smaller one inside, the rod from it to the ankle, the Achilles' rod
    // (the bone's +x is his left: the outside of a right leg is −x. The disc and its ring had been on the inside of each knee)
    const yk = -0.088, xk = grv(0.145, 2) + 0.002, so = -sg;
    Hard.add(K, Hard.disc(0.043, 0.020, 16), joint, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.026, 0.024, 12), trim, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.028, 0.016), joint, { ...at, off: [-xk, yk, -0.004], side: so });
    Hard.add(K, Hard.ring(0.030, 0.0345), null, { ...at, off: [xk + 0.0108, yk, -0.004], side: so }, true);
    Hard.add(K, Hard.strut([0, -0.48 * Ls, -(grv(0.48, 3) + 0.004)], [0, -0.80 * Ls, -(grv(0.80, 3) + 0.010)], 0.0082), trim, at);
  }
  // High-fidelity multi-part faceted hard-surface Void-Ronin mecha-combat boot (concept_8 bottom-right / concept_10):
  // True 30.8 cm tank proportions, segmented lugged outsole with arch recess, angular toe-shield, stepped vamp armor plates,
  // faceted heel counter, interlocking ankle cuff & machined dual circular ankle rotor hubs
  steelFoot(side, mesh, T) {
    const bootCore = this.mBootC || (this.mBootC = T('#13151d', { gloss: 0.14, rimK: 1.12, keep: 0.12 }));
    const bootPlate = this.mBootTrimC || (this.mBootTrimC = T('#222634', { gloss: 0.26, rimK: 1.28, keep: 0.20 }));
    const bootTrim = this.mBootAccC || (this.mBootAccC = T('#191c26', { gloss: 0.20, rimK: 1.22, keep: 0.16 }));
    const soleMat = this.mSoleC || (this.mSoleC = T('#0d0f14', { gloss: 0.08, rimK: 1.04, keep: 0.10 }));
    const rotorMat = this.mRotorC || (this.mRotorC = T('#2d3344', { gloss: 0.40, rimK: 1.34, keep: 0.26 }));
    const medial = side === 'R' ? 1 : -1;
    // 1. Sealed contoured dark inner tactical boot core (-0.082 to +0.214 m = clean 30 cm tank boot!)
    const core = clydeArmorSection([
      [-0.082, 0.044, 0.028, 0.132, 0.0, 0.014, 0.006],
      [-0.056, 0.054, 0.028, 0.146, 0.001, 0.016, 0.006],
      [-0.004, 0.056, 0.028, 0.148, 0.002, 0.016, 0.006],
      [0.040, 0.054, 0.028, 0.118, 0.003, 0.015, 0.006],
      [0.086, 0.056, 0.028, 0.088, 0.004, 0.014, 0.006],
      [0.138, 0.059, 0.028, 0.068, 0.004, 0.014, 0.006],
      [0.184, 0.051, 0.028, 0.054, 0.002, 0.014, 0.006],
      [0.214, 0.034, 0.026, 0.040, -0.001, 0.010, 0.005],
    ], medial);
    // 2. Heavy segmented lugged tactical combat outsole with clear heel block, arched midfoot shank & forefoot tread blocks
    const soleHeel = clydeArmorSection([
      [-0.088, 0.048, 0.008, 0.032, 0.0, 0.004, 0.004],
      [-0.076, 0.056, 0.000, 0.032, 0.001, 0.004, 0.003],
      [-0.014, 0.059, 0.000, 0.032, 0.002, 0.004, 0.003],
      [-0.006, 0.056, 0.010, 0.032, 0.002, 0.004, 0.003],
    ], medial);
    const soleArch = clydeArmorSection([
      [-0.012, 0.051, 0.016, 0.031, 0.002, 0.004, 0.003],
      [0.066, 0.053, 0.016, 0.031, 0.004, 0.004, 0.003],
    ], medial);
    const soleFore = clydeArmorSection([
      [0.062, 0.058, 0.009, 0.030, 0.004, 0.004, 0.003],
      [0.076, 0.063, 0.000, 0.030, 0.004, 0.004, 0.003],
      [0.146, 0.066, 0.000, 0.030, 0.004, 0.004, 0.003],
      [0.194, 0.057, 0.000, 0.030, 0.002, 0.005, 0.003],
      [0.218, 0.042, 0.006, 0.032, -0.001, 0.006, 0.004],
      [0.226, 0.026, 0.014, 0.034, -0.002, 0.006, 0.004],
    ], medial);
    // 3. Faceted angular armored toe-cap shield (concept_10 faceted toe)
    const toeArmor = clydeArmorSection([
      [0.132, 0.063, 0.030, 0.073, 0.004, 0.018, 0.004],
      [0.168, 0.060, 0.030, 0.063, 0.003, 0.018, 0.004],
      [0.200, 0.048, 0.030, 0.050, 0.000, 0.015, 0.004],
      [0.220, 0.031, 0.029, 0.038, -0.002, 0.009, 0.003],
    ], medial);
    // 4. Stepped beveled instep armor bridge plates + central armored tongue spine (concept_8 bottom-right)
    const vampLow = clydeArmorSection([
      [0.088, 0.061, 0.034, 0.094, 0.004, 0.018, 0.004],
      [0.126, 0.063, 0.032, 0.076, 0.004, 0.018, 0.004],
    ], medial);
    const vampHigh = clydeArmorSection([
      [0.042, 0.060, 0.048, 0.124, 0.003, 0.018, 0.004],
      [0.080, 0.061, 0.038, 0.100, 0.004, 0.018, 0.004],
    ], medial);
    const tongue = clydeArmorSection([
      [0.014, 0.032, 0.102, 0.154, 0.002, 0.010, 0.004],
      [0.058, 0.034, 0.082, 0.116, 0.003, 0.010, 0.004],
      [0.112, 0.032, 0.064, 0.084, 0.004, 0.010, 0.004],
    ], medial);
    // 5. Sleek tapered faceted armored heel counter curving cleanly into the Achilles (concept_10 rear)
    const heelArmor = clydeArmorSection([
      [-0.086, 0.044, 0.031, 0.088, 0.0, 0.016, 0.004],
      [-0.072, 0.054, 0.031, 0.118, 0.001, 0.018, 0.004],
      [-0.022, 0.059, 0.031, 0.122, 0.002, 0.016, 0.004],
    ], medial);
    // 7. Precision machined circular ankle rotor joints (outer + inner, concept_8 bottom-right & concept_10)
    const rotorOut = new THREE.CylinderGeometry(0.023, 0.025, 0.012, 16).rotateZ(Math.PI / 2).translate(-medial * 0.060, 0.116, -0.010);
    const rotorCap = new THREE.CylinderGeometry(0.013, 0.013, 0.015, 14).rotateZ(Math.PI / 2).translate(-medial * 0.062, 0.116, -0.010);
    const rotorRim = new THREE.TorusGeometry(0.0185, 0.0016, 6, 16).rotateY(Math.PI / 2).translate(-medial * 0.067, 0.116, -0.010);
    const rotorIn = new THREE.CylinderGeometry(0.018, 0.019, 0.010, 14).rotateZ(Math.PI / 2).translate(medial * 0.060, 0.116, -0.010);
    // The ankle strap closes at the hinge; the lames flare only over the vamp, leaving the Achilles free.
    // up sections: [y, half width, -front z, -back z, ...]
    const up = (secs) => clydeArmorSection(secs, 0).rotateX(-Math.PI / 2);
    const toeKeel = clydeArmorSection([
      [0.118, 0.017, 0.060, 0.086, 0.004, 0.007, 0.003],
      [0.168, 0.015, 0.050, 0.072, 0.003, 0.007, 0.003],
      [0.216, 0.009, 0.032, 0.047, -0.002, 0.004, 0.003],
    ], medial);
    const toeLip = clydeArmorSection([
      [0.190, 0.061, 0.003, 0.031, 0.002, 0.006, 0.003],
      [0.222, 0.044, 0.004, 0.031, -0.001, 0.006, 0.003],
      [0.236, 0.024, 0.008, 0.030, -0.002, 0.006, 0.003],
    ], medial);
    const strapA = clydeArmorSection([[0.044, 0.0645, 0.030, 0.130, 0.003, 0.012, 0.003], [0.061, 0.0655, 0.030, 0.119, 0.003, 0.012, 0.003]], medial);
    const strapB = clydeArmorSection([[0.094, 0.0665, 0.030, 0.098, 0.004, 0.012, 0.003], [0.109, 0.067, 0.030, 0.090, 0.004, 0.012, 0.003]], medial);
    const buckleA = new THREE.BoxGeometry(0.009, 0.026, 0.024).translate(-medial * 0.0685, 0.086, 0.052);
    const buckleB = new THREE.BoxGeometry(0.009, 0.022, 0.022).translate(-medial * 0.070, 0.064, 0.101);
    const cuffBand = up([
      [.111, .058, -.055, .061, 0, .014, .014],
      [.124, .061, -.056, .064, 0, .016, .016],
      [.142, .057, -.043, .057, 0, .017, .017],
    ]);
    const cuffBell = up([
      [.126, .050, -.073, -.024, 0, .012, .012],
      [.151, .058, -.064, -.020, 0, .014, .013],
      [.157, .050, -.057, -.022, 0, .012, .011],
    ]);
    const shinSpade = up([
      [.149, .045, -.066, -.027, 0, .010, .010],
      [.173, .052, -.064, -.023, 0, .013, .010],
      [.185, .046, -.058, -.027, 0, .012, .009],
      [.197, .024, -.052, -.032, 0, .009, .008],
    ]);
    // (round 2, 2026-12-03, beside concept_8: its boots are 0.9 of a head across where ours were 0.65; and the user: "I do wish they had a
    // little bit more going on on the front". The same boot a quarter wider and a tenth longer (BOOT_K, below), a stepped lame across the
    // toe box and a seam of light down the toe's keel and across the vamp, the suit's white)
    const glow = this.mBootGlow || (this.mBootGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(SUIT_WHITE.clyde), fog: true }));
    const toeLame = clydeArmorSection([[0.150, 0.0655, 0.040, 0.0745, 0.004, 0.016, 0.004], [0.176, 0.0625, 0.038, 0.0665, 0.003, 0.016, 0.004], [0.181, 0.0600, 0.036, 0.0610, 0.003, 0.014, 0.004]], medial);
    const keelSeam = clydeArmorSection([[0.126, 0.0022, 0.080, 0.0872, 0.004, 0.0008, 0.0008], [0.168, 0.0022, 0.066, 0.0732, 0.003, 0.0008, 0.0008], [0.212, 0.0020, 0.040, 0.0486, -0.002, 0.0008, 0.0008]], medial);
    const vampSeam = new THREE.BoxGeometry(0.086, 0.0022, 0.0030).translate(0.004 * medial, 0.0792, 0.1285);
    const out = { k: 'boot', side, m: mesh(core, bootCore), sole: mesh(soleFore, soleMat), extra: [
      mesh(toeLame, bootTrim), mesh(keelSeam, glow), mesh(vampSeam, glow),
      mesh(toeKeel, rotorMat), mesh(toeLip, bootTrim), mesh(strapA, bootTrim), mesh(strapB, bootTrim), mesh(buckleA, rotorMat), mesh(buckleB, rotorMat),
      mesh(cuffBand, bootPlate), mesh(cuffBell, rotorMat), mesh(shinSpade, bootPlate),
      mesh(soleHeel, soleMat), mesh(soleArch, soleMat),
      mesh(toeArmor, bootPlate), mesh(vampLow, bootTrim), mesh(vampHigh, bootPlate), mesh(tongue, bootPlate),
      mesh(heelArmor, bootPlate),
      mesh(rotorOut, rotorMat), mesh(rotorCap, soleMat), mesh(rotorRim, rotorMat), mesh(rotorIn, rotorMat),
    ] };
    for (const m of [out.m, out.sole, ...out.extra]) m.geometry.scale(1.25, 1.05, 1.12); // (BOOT_K: about the ankle's point on the floor)
    return out;
  }
  // her cyber-combat stiletto booties (2026-12-01, the user: "Can they be heels? I know impractical combat wise, but it'd be sick"; the
  // short combat boots of 2026-11-30 went): in the foot's own frame (y up from the floor the ankle joint stands on, z to the toes, +x the
  // right foot's inside). A sleek obsidian polymer upper (heelBootGeometry): a snug ankle shaft round the shin's end (her suit's leg now
  // stops above the heel seat, suitShape legU1), its heel seat ~8 cm up, the instep and arch falling steeply to the ball, then a long
  // tapered almond toe; open air under the arch, so the heel reads from the side, the 3/4, behind and mid-stride. Under it a thin warm
  // crimson sole under the forefoot (it shows when she lifts a foot), and a forward-raked brushed-steel stiletto from the seat to the floor.
  // tread: the points that can touch the floor ([z, , , y]): the spike's tip, the ball, the toe; the plant below stands on whichever is lowest
  veeBoot(side, mesh, T) {
    const up = this.mBoot || (this.mBoot = T('#181920', { gloss: 0.42, rimK: 1.16, keep: 0.22 })), so = this.mSole || (this.mSole = T('#7a1e2e', { gloss: 0.3, rimK: 1.0, keep: 0.3 }));
    const medial = side === 'R' ? 1 : -1;
    // [z, half width, bottom, top, inward lean of the toe]
    const rows = VEE_HEEL_ROWS, upper = heelBootGeometry(rows, medial, 0.0045, 0);
    const sole = heelBootGeometry(rows.filter((r) => r[0] >= 0.042), medial, 0, 0.0047, 0.96); // (the forefoot only: flat on the floor it is a thin crimson edge, the underside shows as she lifts a foot; under the arch it showed from behind as a red block)
    // (v8.1, the user, walk_05x.mp4: "floating on sticks": a pale brushed-steel toothpick under a hovering hem. Now an architectural blade
    // heel in the boot's own dark: a sculpted heel cup flaring out of the seat in the upper's obsidian, flowing into a slim blade (narrow
    // across, deep front to back) in dark gunmetal, a hairline of brushed dark chrome down its back edge for the light to catch and a deep
    // crimson line down its front, the sole's red, under the arch)
    const sp = VEE_HEEL_SPIKE, h = sp.top - sp.tip[1], gun = this.mHeelV || (this.mHeelV = T('#262932', { gloss: 0.9, rimK: 1.02, keep: 0.3 }));
    const chrome = this.mHeelEdgeV || (this.mHeelEdgeV = T('#767c88', { gloss: 1.25, rimK: 1.2, keep: 0.4 }));
    const atY = (y) => sp.tip[0] - Math.tan(sp.rake) * (y - sp.tip[1]); // (the blade's middle line, raked: z at height y)
    const blade = new THREE.CylinderGeometry(sp.r[0], sp.r[1], h, 16, 6); blade.scale(0.6, 1, 1.75); blade.translate(0, h / 2, 0); blade.rotateX(-sp.rake); blade.translate(0, sp.tip[1], sp.tip[0]);
    // (the cup: its radius growing as the square of its height, so its sides sweep in to the blade, a waist and not a cone)
    const cupH = 0.034, rT = 0.0165, rB = sp.r[0] * 0.9, cup = new THREE.CylinderGeometry(rT, rB, cupH, 18, 6);
    { const P = cup.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / cupH + 0.5, lin = rB + (rT - rB) * t, k = (rB + (rT - rB) * t * t) / lin; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } }
    cup.scale(0.78, 1, 1.25); cup.translate(0, sp.top - cupH / 2 + 0.002, atY(sp.top - cupH / 2)); cup.computeVertexNormals();
    // (an edge line down the blade, its back (zSide -1) or its front (+1), just proud of it)
    const edge = (zSide, r0, r1, mat) => { const yT = sp.top - 0.006, yB = 0.004, half = (y) => lerp(sp.r[1], sp.r[0], (y - sp.tip[1]) / h) * 1.75 + 0.0003, zT = atY(yT) + zSide * half(yT), zB = atY(yB) + zSide * half(yB);
      const a = new V3(0, yB, zB), b = new V3(0, yT, zT), d = new V3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 6, 1);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return mesh(g, mat); };
    const cap = new THREE.CylinderGeometry(sp.r[1] * 1.12, sp.r[1] * 1.02, 0.004, 12).scale(0.6, 1, 1.75).translate(0, 0.002, sp.tip[0]); // (its rubber-hard tip)
    const tread = [[sp.tip[0], 0, 0, 0], [0.098, 0, 0, 0], [0.13, 0, 0, 0], [0.165, 0, 0, 0.0004], [0.2, 0, 0, 0.0016], [0.212, 0, 0, 0.0028]];
    return { k: 'boot', veeBoot: true, side, tread, m: mesh(upper, up), sole: mesh(sole, so), extra: [mesh(blade, gun), mesh(cup, up), edge(-1, 0.0007, 0.0011, chrome), edge(1, 0.0006, 0.0009, so), mesh(cap, up)] };
  }
  // his console (makeClothes says what it is): on the left forearm, held by two turns of the wraps
  makeConsole(T, wrap, LR, onGauntlet = false) {
    const g = this.consoleM = new THREE.Group(), body = T(onGauntlet ? '#151720' : '#24262c', { gloss: onGauntlet ? 0.35 : 0.85, rimK: 1.25, keep: 0.18 }), col = new THREE.Color(SUIT_WHITE.clyde);
    this.consoleOff = onGauntlet ? 0.013 : 0.004; // (round 2: out with the larger gauntlet's plates)
    const m = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; g.add(o); return o; }, C = this.con = { ui: [] };
    let R0 = 0; for (let i = 0; i < 16; i++) R0 += LR.armL(0.78, i / 16 * TAU) / 16; R0 += this.consoleOff; // (the forearm's girth there, plus gauntlet or wraps)
    const arc = (sh, a0, a1, rho, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; sh.lineTo(rho * Math.sin(a), -R0 + rho * Math.cos(a)); } }; // (round the forearm's axis, R0 below the middle)
    const ext = (sh, d, bt, bs) => { const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 1, curveSegments: 4 }); geo.translate(0, 0, -d / 2); return geo; };
    const P0 = onGauntlet ? 0.85 : 1.0, ex = R0 * Math.sin(P0), ey = -R0 * (1 - Math.cos(P0)), top = onGauntlet ? 0.009 : 0.012, half = onGauntlet ? 0.017 : 0.022, len = onGauntlet ? 0.088 : 0.112, sh = new THREE.Shape();
    sh.moveTo(ex, ey); sh.lineTo(ex + 0.0015, ey + 0.004); sh.lineTo(half, top); sh.lineTo(-half, top); sh.lineTo(-ex - 0.0015, ey + 0.004); arc(sh, -P0, P0, R0, 16);
    m(ext(sh, len, 0.0025, 0.0018), body);
    const sw = onGauntlet ? 0.028 : 0.038, sl = onGauntlet ? 0.068 : 0.086;
    const ui = WGPU.Figures.console({ uCol: { value: col.clone() }, uFill: { value: 0 }, uT: { value: 0 }, uLit: { value: 1 }, uSize: { value: new THREE.Vector2(sw, sl) } });
    C.ui.push(ui); const scr = m(new THREE.PlaneGeometry(sw, sl), ui); scr.rotation.x = -Math.PI / 2; scr.position.y = top + 0.0021;
    const P2 = P0 + 0.09, bx = R0 * Math.sin(P2), by = -R0 * (1 - Math.cos(P2)), bs = new THREE.Shape(); // (the turns: over its top and sides, down to the forearm)
    bs.moveTo(bx, by); bs.lineTo(ex + 0.0032, ey + 0.0046); bs.lineTo(half + 0.0016, top + 0.0034); bs.lineTo(-half - 0.0016, top + 0.0034); bs.lineTo(-ex - 0.0032, ey + 0.0046); arc(bs, -P2, P2, R0, 18);
    const band = ext(bs, 0.008, 0.0006, 0.0004); for (const z of [-len * 0.45, len * 0.45]) m(band, wrap).position.z = z;
    this.dress.add(g);
  }
  // the legs inside a trouser leg, for its cloth to rest on: the thigh, the shin in two (the calf swells under the knee), the foot; each
  // [a, b, radius at a, at b], from the hero's own girths (2026-10-06: the old numbers were the 10-04 legs')
  clothCaps(p, J, s) {
    const R = p.ch === 'legR', a = R ? J.hpR : J.hpL, k = R ? J.knR : J.knL, f = R ? J.ftR : J.ftL, he = p.caps === 'clyde';
    const cp = p.cp || (p.cp = Array.from({ length: he ? 4 : 6 }, () => new Float32Array(8)));
    const r = this.build.r, th = r.th * (he ? 1.25 : 1.27), kn = r.sh * (he ? 0.92 : 1.04), ca = r.sh * (he ? 1.2 : 1.20), an = r.sh * (he ? 0.55 : 0.64);
    const mx = lerp(k.x, f.x, 0.3), my = lerp(k.y, f.y, 0.3), mz = lerp(k.z, f.z, 0.3);
    cp[0].set([a.x, a.y, a.z, k.x, k.y, k.z, th * s, kn * s]); cp[1].set([k.x, k.y, k.z, mx, my, mz, kn * s, ca * s]); cp[2].set([mx, my, mz, f.x, f.y + 0.02 * s, f.z, ca * s, an * s]);
    if (he) {
      _da.copy(J.F).addScaledVector(J.Rt, R ? 0.12 : -0.12).setY(0).normalize();
      cp[3].set([f.x, f.y - 0.03 * s, f.z, f.x + _da.x * 0.15 * s, f.y - 0.05 * s, f.z + _da.z * 0.15 * s, 0.034 * s, 0.028 * s]);
    } else {
      const boot = p.boot.m;
      _da.set(0, 0.125 * s, -0.012 * s).applyQuaternion(boot.quaternion).add(boot.position); // (the stiletto bootie's shaft, then its instep)
      _db.set(0, 0.072 * s, 0.05 * s).applyQuaternion(boot.quaternion).add(boot.position);
      cp[3].set([_da.x, _da.y, _da.z, _db.x, _db.y, _db.z, 0.046 * s, 0.04 * s]);
      // (v8.1: its heel counter and the blade heel's cup behind the shaft, which the hem, lowered onto the collar, slid through standing)
      _da.set(0, 0.125 * s, -0.03 * s).applyQuaternion(boot.quaternion).add(boot.position); _db.set(0, 0.05 * s, -0.036 * s).applyQuaternion(boot.quaternion).add(boot.position);
      cp[5].set([_da.x, _da.y, _da.z, _db.x, _db.y, _db.z, 0.056 * s, 0.046 * s]); // (a cloth vertex spacing wide of it: touching, the counter poked through between them)
      // The wider trouser chain rounds off the bend. The patella still
      // follows the sharper skin chain, with room for cloth between rings.
      _da.copy(k).addScaledVector(J.F, 0.006 * s);
      const radius = r.sh * 1.33 * s;
      cp[4].set([_da.x, _da.y, _da.z, _da.x, _da.y, _da.z, radius, radius]);
    }
    return cp;
  }

  // hair against the body (2026-10-06, the strands): each point pushed out of the head, the neck, the shoulders and three spheres down the
  // back, and its speed into them dropped with it (Verlet: the old position moves too)
  // (front, 2026-12-01: the hime cut's front ribbons also kept outside her collarbones and her bust, two spheres each at the bust's
  // apexes (v 0.595 up the torso, 5.6 cm out, reaching 11.2 cm ahead of the spine) and over the
  // upper chest, so they drape over her and never through her, standing, breathing, turning or at a sprint)
  // a guided back cable's line over the head (single-mass pass, 2026-12-01, r.g: shionGuide's points) set on the head as it is drawn now
  // (headS), still: its first K+1 points ride the head rigidly, so the crown never parts from the fall
  shionPin(r, hc, s, upto = r.g.Kp) {
    const g = r.g, pts = r.a.pts, hS = this.headS, X = this._hX, Y = this._hR, Z = this._hZ;
    for (let i = 0; i <= upto && i < pts.length; i++) { const x = g.gp[i * 3] * hS[0] * s, y = g.gp[i * 3 + 1] * hS[1] * s, z = g.gp[i * 3 + 2] * hS[2] * s, p = pts[i];
      p.x = p.px = hc.x + X.x * x + Y.x * y + Z.x * z; p.y = p.py = hc.y + X.y * x + Y.y * y + Z.y * z; p.z = p.pz = hc.z + X.z * x + Y.z * y + Z.z * z; }
  }
  // (v8.1) where a guided cable's point i lies on its line as the head is drawn now (its free run past Kp is eased toward it)
  shionGuideAt(r, hc, s, i, out) {
    const g = r.g, hS = this.headS, X = this._hX, Y = this._hR, Z = this._hZ, x = g.gp[i * 3] * hS[0] * s, y = g.gp[i * 3 + 1] * hS[1] * s, z = g.gp[i * 3 + 2] * hS[2] * s;
    return out.set(hc.x + X.x * x + Y.x * y + Z.x * z, hc.y + X.y * x + Y.y * y + Z.y * z, hc.z + X.z * x + Y.z * y + Z.z * z);
  }
  hairCollide(pts, hc, J, s, from = 1, noHead = false, front = false) {
    const S = front ? this._hcolF || (this._hcolF = Array.from({ length: 11 }, () => [new V3(), 0])) : this._hcol || (this._hcol = Array.from({ length: 7 }, () => [new V3(), 0]));
    if (front) for (const [i, v, f, x, r] of HAIR_FRONT_BODY) { S[i][0].copy(J.hip).lerp(J.neck, v).addScaledVector(J.cF, f * s).addScaledVector(J.cRt, x * s); S[i][1] = r * s; }
    S[0][0].copy(hc); S[0][1] = this.build.headR * 1.04 * s; S[1][0].copy(J.neck).lerp(hc, 0.4); S[1][1] = (front ? 0.046 : 0.055) * s; // (front: Shion's chest ribbons, v8: closer under the jaw, out from beneath the curtains)
    S[2][0].copy(J.shR); S[2][1] = 0.075 * s; S[3][0].copy(J.shL); S[3][1] = 0.075 * s;
    for (let k = 0; k < 3; k++) { S[4 + k][0].copy(J.neck).lerp(J.hip, 0.12 + k * 0.25); S[4 + k][1] = (front ? 0.088 - k * 0.006 : 0.13 - k * 0.012) * s; } // (front: the spine's balls only as deep as her chest and waist (the front spheres hold the bust), or the ribbons stood 4 cm off her collarbones)
    // (the head as the ellipsoid it's drawn as, headS: as a ball, hair stood 1.7 cm off her temples, her head being 14% narrower, 2026-10-06)
    const hS = this.headS, X = this._hX, Y = this._hR, Z = this._hZ, rh = S[0][1];
    for (let i = from; i < pts.length; i++) { const p = pts[i];
      if (!noHead) { const dx = p.x - hc.x, dy = p.y - hc.y, dz = p.z - hc.z, a = (dx * X.x + dy * X.y + dz * X.z) / hS[0], b = (dx * Y.x + dy * Y.y + dz * Y.z) / hS[1], c = (dx * Z.x + dy * Z.y + dz * Z.z) / hS[2], d2 = a * a + b * b + c * c;
        if (d2 < rh * rh && d2 > 1e-10) { const k = rh / Math.sqrt(d2) - 1, ox = (X.x * a * hS[0] + Y.x * b * hS[1] + Z.x * c * hS[2]) * k, oy = (X.y * a * hS[0] + Y.y * b * hS[1] + Z.y * c * hS[2]) * k, oz = (X.z * a * hS[0] + Y.z * b * hS[1] + Z.z * c * hS[2]) * k; p.x += ox; p.y += oy; p.z += oz; p.px += ox; p.py += oy; p.pz += oz; } }
      for (let q = 1; q < S.length; q++) { const [c, r] = S[q], dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r && d2 > 1e-10) { const k = r / Math.sqrt(d2) - 1; p.x += dx * k; p.y += dy * k; p.z += dz * k; p.px += dx * k; p.py += dy * k; p.pz += dz * k; } } }
  }
  // a clamp gripping the cut end of one of Shion's flat cables (VEE_HAIR.shion, sp.clasp; 2026-12-01, the user: "rubber flat canle looking
  // hair almost with like some kinda weird clamp ends"; her red clamps, in Vee's gunmetal and warm white): one extruded, bevelled block
  // in its front outline: a collar gripping the cable's last 2.6 cm, a stepped waist, and below the cable's end two jaws round a notch;
  // raised rails up the collar's edges either face, a warm-white inlay bar across it and down each jaw, a warm-white tab hanging in the notch. Its own frame:
  // y up the cable toward the root, x across its width, z through it; origin the cable's cut end. Drawn for a 4.5 cm cable, k its scale
  // (a number, or [across, along, through]); placed each frame (update)
  // (v8.1, tee: the chest ribbons' clamps a little wider at the base, as Shion's sculpted T: a chamfered bar under the jaws, its lit seam across)
  hairClasp(M, k = 1, tee = false) {
    const g = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.position.set(x, y, z); g.add(o); return o; };
    const sh = new THREE.Shape(), P = [[-0.0235, -0.02], [-0.0185, -0.026], [-0.0095, -0.026], [-0.0085, -0.011], [0.0085, -0.011], [0.0095, -0.026], [0.0185, -0.026], [0.0235, -0.02],
      [0.0235, 0.002], [0.021, 0.004], [0.021, 0.007], [0.0245, 0.009], [0.0245, 0.028], [0.021, 0.032], [-0.021, 0.032], [-0.0245, 0.028], [-0.0245, 0.009], [-0.021, 0.007], [-0.021, 0.004], [-0.0235, 0.002]];
    sh.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) sh.lineTo(P[i][0], P[i][1]); sh.closePath();
    const D = 0.01, BT = 0.0018, body = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelThickness: BT, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 1 }); body.translate(0, 0, -D / 2);
    add(body, M[0], 0, 0, 0); const face = D / 2 + BT;
    for (const z of [1, -1]) {
      for (const x of [1, -1]) add(new THREE.BoxGeometry(0.0034, 0.017, 0.0018), M[1], x * 0.0196, 0.0185, z * (face + 0.0007)); // (warm-white edge rails)
      add(new THREE.BoxGeometry(0.029, 0.0036, 0.0010), M[1], 0, 0.0185, z * (face + 0.0004)); // (warm-white crossbar)
      for (const x of [1, -1]) add(new THREE.BoxGeometry(0.0020, 0.012, 0.0010), M[1], x * 0.0128, -0.018, z * (face + 0.0004)); // (warm-white jaw trim)
    }
    add(new THREE.BoxGeometry(0.0080, 0.0105, 0.0092), M[2], 0, -0.0158, 0); // (the lit core in the jaw notch: v8.1, warm-white)
    if (M[3]) add(new THREE.BoxGeometry(0.0090, 0.0032, 0.0074), M[3], 0, 0.0335, 0); // (v8: a small lit warm-white tip on the collar's top, as Shion's clamp's)
    if (tee) { const tb = new THREE.Shape(), x = 0.031, y0 = -0.039, y1 = -0.026, c = 0.005; tb.moveTo(-x + c, y0); tb.lineTo(x - c, y0); tb.lineTo(x, y0 + c); tb.lineTo(x - 0.004, y1); tb.lineTo(-x + 0.004, y1); tb.lineTo(-x, y0 + c); tb.closePath();
      const bar = new THREE.ExtrudeGeometry(tb, { depth: D * 1.15, bevelEnabled: true, bevelThickness: BT, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 1 }); bar.translate(0, 0, -D * 0.575); add(bar, M[0], 0, 0, 0);
      for (const z of [1, -1]) { add(new THREE.BoxGeometry(0.044, 0.0016, 0.001), M[3] || M[2], 0, -0.0335, z * (D * 0.575 + BT + 0.0004)); add(new THREE.BoxGeometry(0.056, 0.0022, 0.0012), M[1], 0, -0.0385, z * (D * 0.575 + BT + 0.0003)); } }
    g.userData.k = Array.isArray(k) ? k : [+k || 1, +k || 1, +k || 1]; this.dress.add(g); return g;
  }
  ribbonOn(k) { return k === 'scarf' && !!this.look.scarf; } // dressed, a hero wears their own hair, and Vee her scarf (Clyde's bright thing is his wraps)
  setRim(c, i) { super.setRim(c, i); const tint = i === undefined ? 1 : clamp(1 - (i - 1) * 1.4, 0.12, 1); for (const m of this.mats) { m.uniforms.uRim.value.set(c); m.uniforms.uTint.value = tint; if (i !== undefined) m.uniforms.uRimI.value = i * m._rimK; } } // (a brighter rim is a signal: the gather's gold, a tier; it keeps its own colour)
  setHit(v) { super.setHit(v); for (const m of this.mats) m.uniforms.uHit.value = v; }
  setVein(v, t) { super.setVein(v, t); const m = this.mSkin; m.uniforms.uVein.value = v; m.uniforms.uVeinT.value = t; }
  showRopes(v) { for (const r of this.ropes) { r.ra.mesh.visible = v; if (r.rb) r.rb.mesh.visible = v; if (r.clasp) r.clasp.visible = v; } }
  setVisible(v) { super.setVisible(v); this.showRopes(v); }
  setHeadVisible(v) { // (first person: the head and its hair step out of the way; the ink head and its band stay hidden)
    this.headM.visible = this.hairM.visible = this.neck.mesh.visible = this.clumpM.visible = v; if (this.tieM) this.tieM.visible = v;
    // (the one skin's neck: its last triangles, left out)
    if (this.skin) { this.neck.mesh.visible = false; this.skin.showHead(v); }
    if (this.neckIn) { this.neck.mesh.visible = false; this.neckIn.l.geo.setDrawRange(0, v ? Infinity : this.neckIn.firstPerson); }
    for (const r of this.ropes) if (r.hair || r.band) r.ra.mesh.visible = v;
    if (this.band) { this.band.l.mesh.visible = v; this.knotM.visible = v; }
  }
  dispose() {
    for (const r of this.ropes) { r.ra.dispose(); if (r.rb) r.rb.dispose(); } if (this.drapes) for (const d of this.drapes) d.dispose();
    for (const m of this.clydeDetailMats || []) { const i = inkMats.indexOf(m); if (i >= 0) inkMats.splice(i, 1); m.dispose(); }
    super.dispose();
  }

  // a ring of loose cloth riding on a spring: it lags the body, swings, and trails behind at speed (w: how loose it is here)
  follow(p, i, C, w, dt) {
    const S = p.sim, k = i * 3, X = p.sp, V = p.sv, vel = this.vel;
    if (!p.warm || Math.abs(X[k] - C.x) + Math.abs(X[k + 1] - C.y) + Math.abs(X[k + 2] - C.z) > 1.5) { X[k] = C.x; X[k + 1] = C.y; X[k + 2] = C.z; V[k] = V[k + 1] = V[k + 2] = 0; }
    const K = lerp(S.k0, S.k1, w), D = 2 * Math.sqrt(K) * S.d, tx = C.x - vel.x * S.drag * w, ty = C.y + Math.abs(vel.y) * S.drag * w * 0.3, tz = C.z - vel.z * S.drag * w;
    for (let t = dt; t > 1e-5; t -= 1 / 240) { const h = Math.min(t, 1 / 240); for (const [q, tg] of [[0, tx], [1, ty], [2, tz]]) { V[k + q] += (K * (tg - X[k + q]) - D * V[k + q]) * h; X[k + q] += V[k + q] * h; } }
    let ox = X[k] - C.x, oy = X[k + 1] - C.y, oz = X[k + 2] - C.z; const L = Math.hypot(ox, oy, oz), mx = S.max * w;
    if (L > mx && L > 0) { const f = mx / L; ox *= f; oy *= f; oz *= f; X[k] = C.x + ox; X[k + 1] = C.y + oy; X[k + 2] = C.z + oz; }
    C.set(X[k], X[k + 1], X[k + 2]);
  }

  // ── cloth that moves (CS-192; the user, 2026-10-04: "Vee's pants ... only animate and flow when she comes to a still stand and are
  // more or less static for the most part during motion"): position-based dynamics (Müller et al. 2007) on the garment's own grid.
  // The rings drawn on the limb this frame are each particle's target, and how free it is grows toward the hem (cloth.w). Verlet steps
  // it under gravity and the air's drag (so it trails what moves through it and swings with the stride); constraints keep the rings'
  // spacing and girth at the drawn lengths, tether it near its target (it never flies off), push it out of the leg inside it and up
  // off the floor. A spring per ring (the old way) followed the leg too faithfully to show anything until she stopped ──
  // (cloth.damp, the same night, the user: "Clyde's trousers ... waay to reactive when in motion, when idle they look so good, so did Vee's":
  // a cloth loses its swing fast, to the air and itself; with almost none, each stride set it bouncing again)
  // (the air, cloth.air, 2026-10-06, night: the drag toward still air was the same on every particle, so at a run the whole leg trailed
  // to its tether and held there, one rigid shape: FB-176 again. Now each panel is pushed by the air across it, the share of its speed
  // through the air along its normal: the front of a trouser leg is pressed to the shin and the back billows, as running in wide
  // trousers does; a little drag along it; and a flap that runs round and down the cloth, growing with its speed (cloth.flap). The
  // shape is held only near the waist, so the rest moves)
  // The cloth runs as a job (js/kernels.js KERNELS.cloth, the same Verlet as before, moved there unchanged; js/jobs.js, CS-139, 2026-10-13): this
  // hands it the drawn shape and the leg's capsules and starts it (in a worker when the page is isolated, else at once, here); clothFinish,
  // after the rest of the body is built, waits for it and draws it. Its memory is the jobs' (shared, so the worker writes it in place).
  clothStep(p, dt, caps, floorY) {
    const l = p.l, R = l.R, C = l.C, S = l.closed ? C - 1 : C, T = l.pos, cf = p.cloth, n = R * C * 3;
    if (!p.cx) { const F = (k) => Jobs.f32(k); p.cx = F(n); p.cxp = F(n); p.cn = F(n); p.cT = F(n); p.ccap = F(8 * caps.length); p.cst = Jobs.f64(2); p.cw = F(R); p.rv = F(R * S); p.ra = F(R * S); p.rb2 = F(R * S); p.rc2 = F(R * S); for (let i = 0; i < R; i++) p.cw[i] = cf.w(lerp(p.u0, p.u1, i / (R - 1))); p.cargs = null; }
    if (p.keepT) (p.tg || (p.tg = new Float32Array(n))).set(T); // (the drawn shape kept for a tool to measure the cloth against: cloth-motion.js)
    p.cT.set(T); for (let i = 0; i < caps.length; i++) p.ccap.set(caps[i], i * 8);
    const a = p.cargs || (p.cargs = { R, C, S, closed: l.closed, X: p.cx, Xp: p.cxp, N: p.cn, W: p.cw, RV: p.rv, RA: p.ra, RB: p.rb2, RC: p.rc2, T: p.cT, caps: p.ccap, st: p.cst });
    a.ncaps = caps.length; a.floorY = floorY; a.dt = dt; a.warm = !!p.cwarm; a.wind = World.wind || 0; a.airX = this.air[0]; a.airZ = this.air[1]; const VPc = this.pullC; a.pinK = VPc ? VPc[2] : 0; if (VPc) { a.pinX = VPc[0]; a.pinZ = VPc[1]; } // (her coil: the hems drawn in)
    // calm (Vee's animation pass, 2026-10-15, live 2026-10-17; the user: "They shake and wiggle too much. They look cool in ultra slow mo when the cloth sim isn't
    // freaking the fuck out"): her trousers stepped the way slow motion steps them (KERNELS.cloth: small steps, the step's change taken out)
    a.calm = this.look === DRESS.vee; a.cc = (typeof window !== 'undefined' && window.__clothCfg) || CLOTH_CALM; p.calm = a.calm;
    p.cdt = dt;
    a.grav = (cf.grav ?? 1) * (1 + (this.pullG || 0)); a.drag = cf.drag ?? 3; a.max = (cf.max ?? 0.2) * (1 + 1.3 * (p.slack || 0)); a.shape = (cf.shape ?? 0.03) * (1 - 0.6 * (p.slack || 0)); a.damp = cf.damp ?? 0.002; a.air = cf.air || 0; a.flap = cf.flap || 0; a.hold = (cf.hold || 0) * (1 - 0.6 * (p.slack || 0)); a.bend = cf.bend || 0; a.bendU = cf.bendU ?? 1;
    p.cwarm = true; p.job = Jobs.run('cloth', a); return true;
  }
  // the body after its rings' frames (2026-11-04, the body's cost): the cloth's jobs, the calm cloth's smoothing, the skin, the shells and
  // the trousers, as one job (KERNELS.body) a worker does while the frame goes on when the figure is drawn by the play (defer: the player and
  // the partner, finished at the next draw, R.render: HeroFigure.finishAll; window.__bodyInline keeps it here, to compare), else here and now in the same order; bodyFinish draws what it
  // made and places what sits on it (the core, the trousers' straps)
  bodyStart(s, bre, ent) {
    const cl = this._cloth || (this._cloth = []), A = this._ba || (this._ba = { wait: [], flags: null, smooth: [], skin: null, shells: [], trousers: null }), T = this.trousers;
    A.wait.length = 0; A.smooth.length = 0; A.shells.length = 0; let ok = (ent === Player || (typeof Partner !== 'undefined' && ent === Partner)) && Jobs.on && Jobs.shared && !window.__bodyInline;
    for (const p of cl) {
      A.wait.push(p.job); const n = p.cx.length;
      if (p.calm && (CLOTH_CALM.tau > 0 || (window.__clothCfg && window.__clothCfg.tau > 0))) {
        const tau = (window.__clothCfg && window.__clothCfg.tau) ?? CLOTH_CALM.tau, c = p.csa || (p.csa = { cx: p.cx, T: p.cT, D: null, pos: p.csm || (p.csm = Jobs.shared ? Jobs.f32(n) : p.l.pos), k: 0, init: false });
        c.init = !p.coff || p.coff.length !== n; if (c.init) p.coff = Jobs.f32(n); c.D = p.coff; c.k = 1 - Math.exp(-(p.cdt || 0.016) / tau); A.smooth.push(c); p.cout = c.pos;
      } else p.cout = p.cx;
    }
    const lb = (p) => (p.job !== undefined && cl.includes(p) ? p.cout : p.l.pos);
    A.skin = this.skin.ka(s, bre); if (this.shells) for (const sh of this.shells) A.shells.push(sh.ka(s)); A.trousers = T ? T.ka(s, lb(T.legs[0]), lb(T.legs[1])) : null; A.flags = Jobs.flags;
    if (ok) ok = this.skin.kpos.buffer instanceof SharedArrayBuffer && (!T || (T.kP.buffer instanceof SharedArrayBuffer && A.trousers.bufs.every((b) => b.buffer instanceof SharedArrayBuffer)));
    if (ok) { this._bj = Jobs.run('body', A); HeroFigure.pending.add(this); }
    else { for (const p of cl) Jobs.join(p.job); A.wait.length = 0; KERNELS.body(A); this._bj = -1; }
    this._bpend = true;
  }
  bodyFinish() {
    if (!this._bpend) return; this._bpend = false; Jobs.join(this._bj); this._bj = -1; HeroFigure.pending.delete(this);
    const cl = this._cloth; for (const p of cl) this.clothFinish(p); cl.length = 0; // (a cloth part is drawn when its job is joined)
    this.skin.done(); if (this.wrap) this.wrap.apply(); if (this.stitch) this.stitch.apply(); /* (look B: our neck drawn onto the model's, then its head sewn onto that) */ if (this.shells) for (const sh of this.shells) sh.done(); if (this.trousers) this.trousers.done();
    this.coreAt(); if (this.seamS) this.seamsAt(); if (this._straps && this._straps.length) { const x = this._sx0; for (const r of this._straps) this.strapAt(r, x.J, this._X, this._Z, x.o, x.wind, x.dt, x.s, x.spd, x.tt); this._straps.length = 0; }
  }
  // Subtle, tasteful damped-spring bust secondary motion (Vee only; responds softly to jump/land, sprint strides, stops & sword slashes)
  stepBustJiggle(J, dt, s, bre) {
    const sk = this.skin, out = sk && sk.jiggle;
    if (!out || !sk.b.bustVerts) return;
    const st = this._bjig || (this._bjig = {
      warm: false, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, rx: 1, rz: 0, pbre: 0,
      pR: new Float32Array(3), vR: new Float32Array(3), pL: new Float32Array(3), vL: new Float32Array(3),
    });
    const apex = VEE_BUST.v;
    const cx = lerp(J.hip.x, J.neck.x, apex), cy = lerp(J.hip.y, J.neck.y, apex), cz = lerp(J.hip.z, J.neck.z, apex);
    if (!st.warm || dt <= 1e-4 || Math.abs(cx - st.px) + Math.abs(cy - st.py) + Math.abs(cz - st.pz) > 0.75) {
      st.warm = true; st.px = cx; st.py = cy; st.pz = cz; st.vx = st.vy = st.vz = 0; st.rx = J.cRt.x; st.rz = J.cRt.z; st.pbre = bre;
      st.pR.fill(0); st.vR.fill(0); st.pL.fill(0); st.vL.fill(0); out.fill(0); return;
    }
    const idt = 1 / Math.max(dt, 1 / 240);
    const nvx = (cx - st.px) * idt, nvy = (cy - st.py) * idt, nvz = (cz - st.pz) * idt;
    let ax = (nvx - st.vx) * idt, ay = (nvy - st.vy) * idt, az = (nvz - st.vz) * idt;
    const al = Math.hypot(ax, ay, az); if (al > 34) { const f = 34 / al; ax *= f; ay *= f; az *= f; }
    // Subtle yaw angular swing for natural left/right phase difference on quick slashes and turns
    const yawRate = clamp((st.rx * J.cRt.z - st.rz * J.cRt.x) * idt, -14, 14);
    const breVel = clamp((bre - st.pbre) * idt, -1.5, 1.5);
    st.px = cx; st.py = cy; st.pz = cz; st.vx = nvx; st.vy = nvy; st.vz = nvz; st.rx = J.cRt.x; st.rz = J.cRt.z; st.pbre = bre;
    // Project acceleration into chest local frame (right, up, forward)
    const laX = ax * J.cRt.x + ay * J.cRt.y + az * J.cRt.z;
    const laY = ax * J.torsoUp.x + ay * J.torsoUp.y + az * J.torsoUp.z;
    const laZ = ax * J.cF.x + ay * J.cF.y + az * J.cF.z;
    // Slight forward lean gravity settle (~1.2 mm max)
    const leanZ = clamp(-J.cF.y, -0.5, 0.7) * 0.0018;
    const Kx = 215, Ky = 235, Kz = 255, Dx = 13.0, Dy = 13.2, Dz = 15.0;
    const fx = -laX * 0.30, fy = -laY * 0.39 + breVel * 0.12, fz = -laZ * 0.23;
    const steps = Math.min(4, Math.max(1, Math.ceil(dt * 120))), h = dt / steps;
    const pR = st.pR, vR = st.vR, pL = st.pL, vL = st.vL;
    for (let i = 0; i < steps; i++) {
      // Softly coupled right & left springs with subtle yaw torque differential
      const zDiff = yawRate * 0.032, yDiff = yawRate * 0.014;
      vR[0] += (fx - Kx * pR[0] - Dx * vR[0]) * h; pR[0] += vR[0] * h;
      vR[1] += (fy + yDiff - Ky * pR[1] - Dy * vR[1]) * h; pR[1] += vR[1] * h;
      vR[2] += (fz + zDiff - Kz * (pR[2] - leanZ) - Dz * vR[2]) * h; pR[2] += vR[2] * h;
      vL[0] += (fx - Kx * pL[0] - Dx * vL[0]) * h; pL[0] += vL[0] * h;
      vL[1] += (fy - yDiff - Ky * pL[1] - Dy * vL[1]) * h; pL[1] += vL[1] * h;
      vL[2] += (fz - zDiff - Kz * (pL[2] - leanZ) - Dz * vL[2]) * h; pL[2] += vL[2] * h;
    }
    const lim = (v, m) => m * Math.tanh(v / m);
    const rx = lim(pR[0], 0.0046) * s, ry = lim(pR[1], 0.0088) * s, rz = lim(pR[2], 0.0042) * s;
    const lx = lim(pL[0], 0.0046) * s, ly = lim(pL[1], 0.0088) * s, lz = lim(pL[2], 0.0042) * s;
    out[0] = J.cRt.x * rx + J.torsoUp.x * ry + J.cF.x * rz;
    out[1] = J.cRt.y * rx + J.torsoUp.y * ry + J.cF.y * rz;
    out[2] = J.cRt.z * rx + J.torsoUp.z * ry + J.cF.z * rz;
    out[3] = J.cRt.x * lx + J.torsoUp.x * ly + J.cF.x * lz;
    out[4] = J.cRt.y * lx + J.torsoUp.y * ly + J.cF.y * lz;
    out[5] = J.cRt.z * lx + J.torsoUp.z * ly + J.cF.z * lz;
  }
  // Vee's Weight seams (2026-12-07, the director: "work those in that make sense with the lore"; the cast law: white Weight circuit seams):
  // thin white lines down her trouser legs, the front, the outer side and the back, a few millimetres proud of the cloth on the leg's own
  // columns (the lofts the trousers are drawn from), lit from the hem up to her hips by the fill (ent.seam, veemove.js seamTick: lvl its
  // brightness, fill 0 dark to 1 her hips (past 1 the suit's own lines, above), pulse a footfall's, flash the Weight firing); additive, so
  // dark they are nothing at all and her look at rest is the same
  seamsAt() {
    const S = this.seamS, legs = this.seamLegs; if (!legs || !legs[0] || !legs[0].l) return;
    const I0 = FX.lit * (S.lvl * (0.8 + 2.6 * S.lvl) + 5 * S.flash), O = S.ov && S.ov.I > 0.01 ? S.ov : null, on = I0 > 0.01 || S.pulse > 0.02 || !!O; // (O: one leg's own light, veemove.js seamLeg)
    if (!this.seamM) { // (built at the first call, hidden while dark: a load's warming draws it, not her first lit seam in play, 2 pipelines and a hitch, 2026-12-08)
      const R = legs[0].l.R, n = 2 * 3 * R * 2, g = new THREE.BufferGeometry(), idx = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      for (let s = 0; s < 6; s++) for (let i = 0; i < R - 1; i++) { const a = (s * R + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
      this.seamM = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -2 }));
      this.seamM.frustumCulled = false; this.seamM.renderOrder = 2; this.dress.add(this.seamM);
      // the columns: at the rest it was first lit, each leg's front, outer side and back (its own frame: they turn with the leg)
      const mid = (l, i) => { const c = [0, 0, 0]; for (let j = 0; j < l.S; j++) for (let a = 0; a < 3; a++) c[a] += l.pos[(i * l.C + j) * 3 + a] / l.S; return c; };
      const fw = [Math.sin(this.seamYaw || 0), Math.cos(this.seamYaw || 0)], i0 = Math.round(R * 0.6), cR = mid(legs[0].l, i0), cL = mid(legs[1].l, i0);
      this.seamCols = legs.map((p, k) => { const l = p.l, c = k ? cL : cR, o = k ? cR : cL, out = [c[0] - o[0], c[2] - o[2]], ol = Math.hypot(out[0], out[1]) || 1, best = (fx, fz) => { let bj = 0, bd = -1e9; for (let j = 0; j < l.S; j++) { const q = (i0 * l.C + j) * 3, d = (l.pos[q] - c[0]) * fx + (l.pos[q + 2] - c[2]) * fz; if (d > bd) { bd = d; bj = j; } } return bj; };
        return [best(fw[0], fw[1]), best(out[0] / ol, out[1] / ol), best(-fw[0], -fw[1])]; });
    }
    this.seamM.visible = on; if (!on) return;
    const P = this.seamM.geometry.attributes.position.array, Cl = this.seamM.geometry.attributes.color.array, s = this.seamScale || 1, w = 0.0042 * s * (1 + 0.45 * Math.min(1, S.lvl + 0.5 * S.pulse)), lift = 0.0035 * s, fill = Math.min(1, S.fill), cam = R.camera.position;
    const cap = (x) => 1.15 * (1 - Math.exp(-x / 1.15)); // (2026-12-07, Neon: crisp lines, never a bloom fog over her legs: the light saturates just past white)
    let v = 0;
    // (2026-12-07: on the trousers as drawn, below their join: the drawn cloth is the loft pushed clear of her leg (clearTrouserLeg), at a
    // rush's stride centimetres out, and a line on the loft went under it)
    const T = this.trousers, TL = T && T.ready && T.legRanges && T.pos && T.legs;
    for (let k = 0; k < 2; k++) { const l = legs[k].l, R = l.R, C = l.C, Sx = l.S, tk = TL && T.legs[k] && T.legs[k].l === l && T.legRanges[k] ? T.legs[k] : null;
      const row = tk ? Math.ceil((T.joinAt - tk.u0) / (tk.u1 - tk.u0) * (R - 1)) : R, off = tk ? T.legRanges[k][0] / 3 : 0;
      const ok = O && (O.k < 0 || O.k === k);
      for (const j of this.seamCols[k]) for (let i = 0; i < R; i++) {
        const onT = i >= row, A = onT ? T.pos : l.pos, Nn = onT ? T.nor : l.nor, at = (jj) => (onT ? off + (i - row) * Sx + jj : i * C + jj) * 3;
        const q = at(j), qa = at((j + 1) % Sx), qb = at((j + Sx - 1) % Sx); let tx = A[qa] - A[qb], ty = A[qa + 1] - A[qb + 1], tz = A[qa + 2] - A[qb + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        const nx = Nn[q], ny = Nn[q + 1], nz = Nn[q + 2], px = A[q] + nx * lift, py = A[q + 1] + ny * lift, pz = A[q + 2] + nz * lift;
        const h = 1 - i / (R - 1), m = Math.max(clamp01((fill - h) / 0.07), S.flash), lead = S.rise > 0 ? Math.exp(-(((fill - h) / 0.06) ** 2)) * S.rise : 0; // (h: 0 at the hem, 1 at the hip; lit up to the fill, its front a bright packet while it climbs)
        const vx = cam.x - px, vy = cam.y - py, vz = cam.z - pz, vd = Math.hypot(vx, vy, vz) || 1, face = sstep(0.18, 0.5, (nx * vx + ny * vy + nz * vz) / vd), ww = Math.max(w, vd * 0.0009); // (face: a line turning to her silhouette fades before it meets her rim light; ww: never under ~1.5 px wide)
        const ov = ok ? O.I * (clamp01((O.f - h) / 0.07) + 1.6 * O.front * Math.exp(-(((O.f - h) / 0.06) ** 2))) : 0;
        const I = cap((I0 * m + FX.lit * (2.2 * lead + 2.4 * S.pulse * m * (1 - 0.5 * h) + 2.2 * ov)) * (0.35 + 0.65 * sstep(0, 0.12, i / (R - 1)) * sstep(1, 0.88, i / (R - 1)))) * face; // (each end tapered)
        for (const sg of [-1, 1]) { P[v * 3] = px + tx * ww * sg; P[v * 3 + 1] = py + ty * ww * sg; P[v * 3 + 2] = pz + tz * ww * sg; Cl[v * 3] = I; Cl[v * 3 + 1] = I * 0.985; Cl[v * 3 + 2] = I * 0.96; v++; }
      } }
    this.seamM.geometry.attributes.position.needsUpdate = true; this.seamM.geometry.attributes.color.needsUpdate = true;
  }
  coreAt() {
    const c = this.core; if (!c || !c.due) return; c.due = false; const cz = c.z, cr = c.r, cx = c.x, s = c.s, Tn = c.tn;
    const P = this.skin.pos, N = this.skin.nor, k = c.k * 3; cz.set(N[k], N[k + 1], N[k + 2]); this.coreM.position.set(P[k], P[k + 1], P[k + 2]).addScaledVector(cz, 0.0025 * s); cr.copy(Tn).addScaledVector(cz, -Tn.dot(cz)).normalize(); cx.crossVectors(cr, cz);
    _m4.makeBasis(cx, cr, cz); this.coreM.quaternion.setFromRotationMatrix(_m4); this.coreM.scale.setScalar(s);
  }
  // a trouser strap, from its point on the leg's cloth (J: the joints it hangs by as they were when the body was posed: bodyFinish's)
  strapAt(r, J, X, Z, o, wind, dt, s, spd, tt) {
      // the trousers' straps: from their point on the leg's cloth as it lies now, out of the trousers' own girth, flat webbing lying
        // along it, a clip at the end catching the light
        const p = r.strap, l = p.l, Rn = l.R, Cn = l.C, S2 = l.closed ? Cn - 1 : Cn, i = Math.round(clamp01((r.u - p.u0) / (p.u1 - p.u0)) * (Rn - 1)), j = Math.round(((((r.th / TAU) % 1) + 1) % 1) * S2) % S2, k = (i * Cn + j) * 3, LP = l.pos, LN = l.nor;
        const nrm = this._sn || (this._sn = new V3()); nrm.set(LN[k], LN[k + 1], LN[k + 2]); _da.set(LP[k], LP[k + 1], LP[k + 2]); const cc = this._sc || (this._sc = new V3()); cc.copy(J[p.ch === 'legR' ? 'hpR' : 'hpL']); if (nrm.dot(_db.subVectors(_da, cc)) < 0) nrm.negate();
        if(this.trousers){if(!r.clothBind)r.clothBind=this.trousers.bind(_da);this.trousers.sample(r.clothBind,_da,nrm);}
        if (r.tab) { // (its tab: flat on the cloth there, across the thigh, the strap coming out from under it)
          const ty = this._ty || (this._ty = new V3()), tx = this._tx || (this._tx = new V3()); ty.subVectors(cc, J[p.ch === 'legR' ? 'knR' : 'knL']); ty.addScaledVector(nrm, -ty.dot(nrm)).normalize(); tx.crossVectors(ty, nrm);
          _m4.makeBasis(tx, ty, nrm); r.tab.quaternion.setFromRotationMatrix(_m4); r.tab.position.copy(_da).addScaledVector(nrm, 0.0035 * s).addScaledVector(ty, -0.004 * s); r.tab.scale.setScalar(s); }
        _da.addScaledVector(nrm, 0.006 * s);
        if (r.fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) r.a.reset(_da.x, _da.y, _da.z);
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 11, drag: 0.13, flutter: 2 + spd * 0.8, time: tt + r.u * 7 + r.th, wind: [wind[0] * 0.6 - J.F.x * 0.25, 0.2, wind[2] * 0.6 - J.F.z * 0.25] }); // (webbing is heavier than a ribbon: it swings, it doesn't stream like a kite's tail)
        const R2 = p.ch === 'legR', hp = R2 ? J.hpR : J.hpL, kn = R2 ? J.knR : J.knL, fo = R2 ? J.ftR : J.ftL, cp = this._scap || (this._scap = [new Float32Array(8), new Float32Array(8)]);
        cp[0].set([hp.x, hp.y, hp.z, kn.x, kn.y, kn.z, 0.128 * s, 0.1 * s]); cp[1].set([kn.x, kn.y, kn.z, fo.x, fo.y, fo.z, 0.098 * s, 0.07 * s]);
        const pts = r.a.pts, n = pts.length, X3 = this._sx || (this._sx = new Float32Array(3));
        for (let q = 2; q < n; q++) { const pt = pts[q]; X3[0] = pt.x; X3[1] = pt.y; X3[2] = pt.z; for (const c of cp) this.pushOut(X3, 0, c); const dx = X3[0] - pt.x, dy = X3[1] - pt.y, dz = X3[2] - pt.z; pt.x += dx; pt.y += dy; pt.z += dz; pt.px += dx; pt.py += dy; pt.pz += dz; }
        r.a.cap(1);
        const tg = this._tg || (this._tg = new V3()), rf = this._tref || (this._tref = new V3());
        for (let q = 0; q < n; q++) { const a = pts[Math.max(0, q - 1)], e = pts[Math.min(n - 1, q + 1)]; tg.set(e.x - a.x, e.y - a.y, e.z - a.z).normalize(); rf.crossVectors(nrm, tg); if (rf.lengthSq() < 1e-6) rf.copy(J.Rt); limbFrame(tg, rf, X, Z); const w = 0.0125 * s;
          r.tube.ring(q, pts[q], X, tg, Z, (th) => { _LV[0] = Math.cos(th) * w; _LV[1] = 0; _LV[2] = Math.sin(th) * w * 0.16; return _LV; }); }
        r.tube.commit();
        const e = pts[n - 1], e2 = pts[n - 2]; tg.set(e.x - e2.x, e.y - e2.y, e.z - e2.z).normalize(); r.clip.position.set(e.x, e.y, e.z).addScaledVector(tg, 0.006 * s); limbFrame(tg, rf, X, Z); _m4.makeBasis(X, Z, tg); r.clip.quaternion.setFromRotationMatrix(_m4); r.clip.scale.setScalar(s);
  }
  clothJoin() { if (this._cloth && this._cloth.length) { for (const p of this._cloth) this.clothFinish(p); this._cloth.length = 0; } }
  // (p.cout: the cloth as the body's job left it, smoothed or not: bodyStart)
  clothFinish(p) {
    Jobs.join(p.job); p.job = -1;
    if (p.cout) {
      if (p.cout !== p.l.pos) p.l.pos.set(p.cout);
      p.cout = null;
    } else if (p.calm && (CLOTH_CALM.tau > 0 || (window.__clothCfg && window.__clothCfg.tau > 0))) this.clothSmooth(p);
    else p.l.pos.set(p.cx);
    if (p.caps === 'vee' && !this.trousers) clearTrouserLeg(p.l.pos, 0, p.l.pos.length, p.cp, p.floorY);
    p.l.commit();
  }
  // calm (Vee's animation pass): what's drawn is the leg's shape plus the cloth's own offset from it smoothed over tau seconds: the leg's motion
  // passes untouched, the cloth's swing and trail stay, its frame-to-frame jolts are filtered out (the slow-motion look at full speed)
  clothSmooth(p) {
    const n = p.cx.length, tau = (window.__clothCfg && window.__clothCfg.tau) ?? CLOTH_CALM.tau, k = 1 - Math.exp(-(p.cdt || 0.016) / tau), O = p.coff || (p.coff = null), pos = p.l.pos, T = p.cT;
    if (!O || O.length !== n) { p.coff = new Float32Array(n); for (let i = 0; i < n; i++) p.coff[i] = p.cx[i] - T[i]; }
    const D = p.coff; for (let i = 0; i < n; i++) { D[i] += (p.cx[i] - T[i] - D[i]) * k; pos[i] = T[i] + D[i]; }
  }
  pushOut(X, k, c) { pushOutCapsule(X, k, c); }

  update(J, ent) {
    if (this._bpend) this.bodyFinish(); // (drawn again before the last frame's body was finished: finish it first)
    EyeAccent.step(ent);
    super.update(J, ent);
    if (this.vk) veeKatanaStep(this.vk, ent);
    const on = true; for (const m of this.prim) m.visible = false; this.dress.visible = true; if (this.acc.headband) this.acc.headband.visible = false; // (always dressed: the ink capsules went, 2026-10-07)
    if (on) { this.headM.visible = this.hairM.visible = this.neck.mesh.visible = this.clumpM.visible = true; if (this.tieM) this.tieM.visible = true; if (this.skin) { this.neck.mesh.visible = false; this.skin.showHead(true); } if (this.neckIn) { this.neck.mesh.visible = false; this.neckIn.l.geo.setDrawRange(0, Infinity); } }
    this.showRopes(on && this.group.visible);
    if (!on) { this.lastPos = null; return; }
    const b = this.build, s = ent.scale || 1, look = this.look, now = Time.real, dt = this.lastT === null ? 0.016 : clamp(now - this.lastT, 0.0001, 0.05); this.lastT = now;
    // how fast the body is going (what the cloth answers): from where the hips were (and, running on the spot in the model viewer, how fast
    // it would be going: ent.drift)
    if (this.impA) { this.vel.add(this.impA); this.impA = null; } // (last frame's push taken back off: below)
    if (this.lastPos && dt > 0.0005) { const k = 1 - Math.exp(-dt * 12), dr = ent.drift; this.vel.x += ((J.hip.x - this.lastPos.x) / dt + (dr ? dr.x : 0) - this.vel.x) * k; this.vel.y += ((J.hip.y - this.lastPos.y) / dt - this.vel.y) * k; this.vel.z += ((J.hip.z - this.lastPos.z) / dt + (dr ? dr.z : 0) - this.vel.z) * k; }
    (this.lastPos || (this.lastPos = new V3())).copy(J.hip); if (this.vel.length() > 40) this.vel.set(0, 0, 0); // (a teleport isn't speed)
    // a body's transient push on its hair and cloth (ent.clothImpulse, m/s, added once; Vee's brake and pivot, veemove.js): the air they move
    // through as if she still went the other way, so a stop throws the hair and the cuffs forward past her; it dies away at 14/s. None, nothing changes
    if (ent.clothImpulse) { const I = this.imp || (this.imp = new V3()); I.x += ent.clothImpulse[0]; I.y += ent.clothImpulse[1]; I.z += ent.clothImpulse[2]; this.impK = ent.clothImpulse[3] ?? 14; this.impCloth = !!ent.vCloth; ent.vCloth = false; ent.clothImpulse = null; this.impNew = true; this.impT = 0; } else { this.impNew = false; this.impT = (this.impT ?? 99) + dt; } // ([3]: its fade, /s: a stop's bite throws the hair on for ~0.25 s)
    if (this.imp) { this.imp.multiplyScalar(Math.exp(-(this.impK ?? 14) * dt)); if (this.imp.lengthSq() < 1e-6) { this.imp = null; this.impCloth = false; } else { this.vel.sub(this.imp); this.impA = this.imp.clone(); } }
    const spd = Math.hypot(this.vel.x, this.vel.z), sk = this.speedK = clamp01((spd - 2) / 10), hk = clamp01(spd / 1.2), tt = ent.time || now; // (hk: moving at all: a hanging trouser leg follows the leg from a walk, 2026-10-06, night, the user: "everytime she walks they bounce around so much I can see her whole leg")
    // the air the cloth moves through: the wind, and, running on the spot in the model viewer, the air going past as it would (ent.drift)
    const air = this.air || (this.air = [0, 0]); air[0] = (World.wind || 0) - (ent.drift ? ent.drift.x : 0); air[1] = -(ent.drift ? ent.drift.z : 0);
    if (this.imp && this.impCloth) { air[0] += this.imp.x; air[1] += this.imp.z; } // (Vee's cue sheets: the impulse reaches her trouser cloth too, as the air it moves through)
    const VP = ent.vPull; this.pullG = VP ? VP.g : 0; this.pullC = VP && VP.pin ? [VP.x, VP.z, VP.pin] : null; if (VP) { const px = VP.x - J.hip.x, pz = VP.z - J.hip.z, pl = Math.hypot(px, pz); if (pl > 1e-3) { air[0] += px / pl * (VP.ck ?? VP.k); air[1] += pz / pl * (VP.ck ?? VP.k); } } // (a pull toward a point under her: down by the gravity, in by the air: her coil)
    // the frames: the pelvis (from the hip joints), the chest, the spine between them
    const Rp = _dx, Up = this._up || (this._up = new V3()), Lt = pelvisFrame(J, Rp, Up);
    const C = this._C || (this._C = new V3()), Tn = this._T || (this._T = new V3()), X = this._X || (this._X = new V3()), Z = this._Z || (this._Z = new V3());
    const torsoFrame = torsoFramer(J, Rp, Up, Lt, C, Tn, X, Z);
    const bre = (ent.breathV ?? Math.sin((ent.time || 0) * 1.5) * 0.8) * 0.011; // the breath: the ribcage swells with it (manner, anims.js)
    // the torso's ring at v, angle θ (the suit has its own torso: sloped shoulders, hips that take the thighs in)
    const xsec = (v, th, off, sm = 0, dr = 0) => torsoXZ(this.torsoRows || look.torso, this.vTop || 1, look.round, v, th, off, sm, s, 1 + bre * Math.exp(-(((v - 0.7) / 0.16) ** 2)), _XZ, dr);
    const legRef = J.F, armRef = J.cF, hu = this._hu || (this._hu = new V3()); hu.subVectors(J.head, J.neck).normalize();
    this.chains.armR.set([J.shR, J.elR, J.haR], 0.05 * s); this.chains.armL.set([J.shL, J.elL, J.haL], 0.05 * s);
    this.chains.legR.set([J.hpR, J.knR, J.ftR], 0.07 * s); this.chains.legL.set([J.hpL, J.knL, J.ftL], 0.07 * s);
    // (a wide trouser leg bends round the knee on a wider curve than the leg: drawn on the leg's own, its rings crossed on the inside of a
    // high knee and folded into a flat box, 2026-10-06, night)
    if (this.chainsW) { const bend = this.headKey === 'vee' ? 0.092 : 0.17; this.chainsW.legR.set([J.hpR, J.knR, J.ftR], bend * s); this.chainsW.legL.set([J.hpL, J.knL, J.ftL], bend * s); }
    // (the club slice's rigged heroes, js/rigwear.js mode 'model': this body, its clothes and ropes are off the camera's layers, so they are
    // not built: 4.5 ms a frame of the slice's CPU for two heroes, 2026-11-28. The head's frame and the eyes, which the model keeps, still are)
    const rigHid = !!(this.wear && this.wear.isRig && this.wear.mode === 'model');
    if (!rigHid) for (const p of this.parts) {
      if (p.k === 'torso') {
        const R = p.l.R;
        // the motion across this ring (local): a shirt billows on the side away from where it's going, and its open front pulls back
        for (let i = 0; i < R; i++) {
          const v = p.vs ? p.vs[i] : lerp(p.v0, p.v1, i / (R - 1)); torsoFrame(v); if (p.bend && v > 1) neckBend(J, hu, (v - 1) * b.torso, s, C, Tn, X, Z); const op = p.open ? p.open(v) : 0, edge = i === R - 1 ? p.top : i === 0 ? p.bottom : null;
          if (p.sim) { const w = p.sim.w(v); if (w > 0.001) this.follow(p, i, C, w, dt); }
          const t0 = p.open ? Math.PI / 2 + op : 0, t1 = p.open ? Math.PI / 2 - op + TAU : TAU;
          if (p.skinV) { // only the V of the placket: a narrow strip at the front
            const t0s = Math.PI / 2 - 0.34 * (v - p.v0) / (p.v1 - p.v0), t1s = Math.PI / 2 + 0.34 * (v - p.v0) / (p.v1 - p.v0);
            p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(v, th, 0.003); _LV[0] = q[0]; _LV[1] = 0; _LV[2] = q[1]; return _LV; }, t0s, t1s); continue;
          }
          const vx = this.vel.dot(X), vz = this.vel.dot(Z), vl = Math.hypot(vx, vz) || 1, bil = p.billow ? p.billow * sk * sstep(0.95, 0.5, v) : 0, off = p.offAt ? p.offAt(v) : p.off, dw = p.dip ? p.dipW(v) : 0;
          p.l.ring(i, C, X, Tn, Z, (th) => {
            const dv = dw ? p.dip(th) * dw : 0, o2 = p.offTh ? p.offTh(v, th, i) : off, q = xsec(v - dv, th, o2, p.smooth || (p.shirt ? 0.25 : 0), p.drape || 0); let x = q[0], z = q[1]; // (dip: the ring lower round there, a waistband sitting low behind)
            if (bil) { const co = Math.cos(th), si = Math.sin(th), away = Math.max(0, -(co * vx + si * vz) / vl), f = bil * (away + 0.35 * Math.sin(tt * 21 + th * 4 + v * 14)); x += co * f; z += si * f;
              if (p.open) { const ed = Math.max(lobe(th, Math.PI / 2 + op, 0.5), lobe(th, Math.PI / 2 - op + TAU, 0.5)); x -= vx / vl * ed * bil * 0.8; z -= vz / vl * ed * bil * 0.8; } } // the open edges pulled back
            _LV[0] = x; _LV[1] = (edge ? edge(th) * Lt : 0) - dv * Lt; _LV[2] = z; return _LV; }, t0, t1);
        }
        p.l.commit();
      } else if (p.k === 'harness') {
        const g = p.m.geometry, pos = g.attributes.position.array, coords = p.coords;
        for (let i = 0; i < coords.length; i += 3) {
          const v = coords[i], q = xsec(v, coords[i + 1], coords[i + 2] * s);
          torsoFrame(v);
          _da.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]).toArray(pos, i);
        }
        g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      } else if (p.k === 'limb') {
        const ch = p.wide && this.chainsW ? this.chainsW[p.ch] : this.chains[p.ch], Lc = ch.L, R = p.l.R, ref = p.ch[0] === 'l' ? legRef : armRef;
        // (carry, 2026-12-03, the user: "side angles make her legs look a little funny": the facing says nothing of where the kneecap is on a shin
        // folded straight back, and limbFrame leaned it on up there while the rings above faced down: half a turn between two rings, the leg cut
        // in pieces. Her trousers take their roll as the skin under them does (Skin.limbs): from the pelvis, carried on ring by ring)
        const carry = p.caps === 'vee' && this.skin ? this.skin.limbStart(p.ch, Rp, Up, this._lt || (this._lt = new V3()), this._lx || (this._lx = new V3())) : null;
        for (let i = 0; i < R; i++) {
          const u = p.us ? p.us[i] : lerp(p.u0, p.u1, i / (R - 1)); let at;
          if (u < 0) { at = ch.at(0); _da.copy(at.p).addScaledVector(at.t, u * Lc); _dc.p.copy(_da); at = _dc; } else at = ch.at(u * Lc);
          C.copy(at.p); Tn.copy(at.t);
          // (hangC [from, how much], 2026-10-06, night: a wide trouser leg hangs from the thigh, not along the shin: below `from` its rings
          // fall straight down from where the leg was there, part of the way; drawn along the bent leg it was a banana from the side)
          if (p.hangC && u > p.hangC[0]) { const hw = p.hangC[1] * sstep(p.hangC[0], p.hangC[0] + 0.3, u) * (1 - 0.9 * hk), h0 = ch.at(p.hangC[0] * Lc); _hang.copy(h0.p); _hang.y -= (u - p.hangC[0]) * Lc; C.lerp(_hang, hw); if (u >= 0) { const a2 = ch.at(u * Lc); Tn.copy(a2.t); } Tn.lerp(_db.set(0, -1, 0), hw).normalize(); }
          if (p.hang) { const h = sstep(0.55, 1.0, u) * (p.hangC ? 1 - 0.7 * hk : 1); Tn.lerp(_db.set(0, -1, 0), h * 0.85).normalize(); } // a wide hem hangs: its rings tip level (less at a run, where the leg leads it)
          if (p.boot) {
            const boot = p.boot.m.position, hk0 = sstep(0.68, p.u1, u), hem = 0.82 * hk0, med = 0.009 * s * sstep(0.7, p.u1, u) * (p.side === 'L' ? -1 : 1);
            C.x = lerp(C.x, boot.x, hem) + J.Rt.x * med;
            C.z = lerp(C.z, boot.z, hem) + J.Rt.z * med;
            // (v8.1, the user, walk_05x.mp4: "floating on sticks": the hem stood ~10 cm up the boot's shaft with the walk's ankle 10.5 cm off the
            // floor (Beat 0A). Now the last ring sits 6.5 cm over the boot's tread whichever way the ankle is solved, draping onto the collar
            // and vamp, the lowest fifth of each leg a centimetre off the other's (med) so from behind the passing legs part)
            C.y = lerp(C.y, boot.y + 0.065 * s, hk0);
            // (hemLift, veemove.js's brake: the biting boot's hem drawn up off the vamp and in, the pivot's push foot's cuff cleared)
            if (p.hlT !== tt) { p.hlT = tt; p.hl = lerp(p.hl || 0, ent.hemLift?.[p.side] || 0, 1 - Math.exp(-24 * dt)); } const hl = p.hl; if (hl > 0.001) { C.y += 0.07 * s * hl * hk0; p.hlK = hl * hk0; } else p.hlK = 0;
            Tn.lerp(_db.set(0, -1, 0), hem * (0.82 - 0.28 * hk)).normalize();
          }
          let w = 0; if (p.sim) { w = p.sim.w(u); if (w > 0.001) this.follow(p, i, C, w, dt); }
          if (carry) { swingTo(this._lt, Tn, carry, carry); carry.addScaledVector(Tn, -Tn.dot(carry)).normalize(); this._lt.copy(Tn); X.copy(carry); Z.crossVectors(Tn, X); }
          else limbFrame(Tn, ref, X, Z);
          // (wrap: a wide leg pressed to the limb by the air at speed, its lower part narrowing: Vee's trousers, 2026-10-17, FB-973, below)
          const wf = p.wrap ? (legMin(u, this.build.r) + 0.012) * s : 0; // (a wrapped leg never narrower than the limb inside it, plus the cloth)
          const fl = (p.flare ? 1 + p.flare * sk * sstep(0.5, 1, u) : 1) * (p.wrap ? 1 - p.wrap * sk * sstep(0.15, 0.7, u) : 1) * (p.hlK ? 1 - 0.3 * p.hlK : 1), rip = p.flare ? 0.02 * (0.3 + sk) * w : 0, flut = p.flutter ? p.flutter * sk : 0;
          // (p.r is a fixed shape of (u, θ), and both are the same every frame for a ring's vertex: worked out once, kept at full precision;
          // 2026-11-04, the second hero's body cost: his wraps' sheet girths were ~2 ms a frame, re-evaluated per vertex)
          const rc = p.rc && p.rcR === p.r ? p.rc : (p.rcR = p.r, p.rc = new Float64Array(R * p.l.C).fill(NaN)), ro = i * p.l.C;
          // (Loft.ring's own sums, written out: its θ, cos and sin kept per column, the ripple's sines only where there is one)
          const L = p.l, LP = L.pos, LC = L.C, cs = L.cs || (L.cs = L.trig()), wave = rip !== 0 || flut !== 0; let o = ro * 3;
          for (let j = 0; j < LC; j++) {
            const th = cs[j * 3]; let r0 = rc[ro + j]; if (r0 !== r0) r0 = rc[ro + j] = p.r(u, th);
            const r = Math.max(wf, r0 * s * fl * (wave ? 1 + rip * Math.sin(th * 3 - tt * 13 + u * 7) + flut * Math.sin(tt * 30 + th * 5) : 1)), l0 = cs[j * 3 + 1] * r, l2 = cs[j * 3 + 2] * r;
            LP[o++] = C.x + X.x * l0 + Tn.x * 0 + Z.x * l2; LP[o++] = C.y + X.y * l0 + Tn.y * 0 + Z.y * l2; LP[o++] = C.z + X.z * l0 + Tn.z * 0 + Z.z * l2;
          }
        }
        if (p.cloth && p.caps) {
          const groundY = p.boot && !ent.onGround ? World.groundAt(ent.x, ent.z, ent.y) : ent.y;
          p.floorY = groundY + (p.boot ? 0.031 * s : 0.006);
          if (Settings.get('clothSim') !== false) {
            (this._cloth || (this._cloth = [])).push(p);
            p.slack = ent.hemSlack || 0; // (round 3, Neon: a hard landing's level shin stood the hem's ring up round the boot, a hook: its tether let out and the drawn shape's pull eased, so it drapes)
            this.clothStep(p, dt, this.clothCaps(p, J, s), p.floorY);
          } else {
            p.cx = null;
            if (p.boot) {
              p.cwarm = false;
              clearTrouserLeg(p.l.pos, 0, p.l.pos.length, this.clothCaps(p, J, s), p.floorY);
            }
          }
        }
        else if (p.cloth) { const L = p.ch === 'legR', a = L ? J.hpR : J.hpL, k = L ? J.knR : J.knL, f = L ? J.ftR : J.ftL, cp = p.cp0 || (p.cp0 = [new Float32Array(8), new Float32Array(8)]);
          cp[0].set([a.x, a.y, a.z, k.x, k.y, k.z, 0.084 * s, 0.062 * s]); cp[1].set([k.x, k.y, k.z, f.x, f.y + 0.03 * s, f.z, 0.06 * s, 0.047 * s]); // the leg inside it: thigh, knee, calf
          (this._cloth || (this._cloth = [])).push(p); this.clothStep(p, dt, cp, ent.y + 0.006); }
        if (!(this._cloth && this._cloth[this._cloth.length - 1] === p)) p.l.commit(); // (a cloth part is drawn when its job is joined, below)
      } else if (p.k === 'skin') {
        // the one skin: its rings' frames now (the neck's, and the move itself, wait for the neck below)
        this.skin.torso(torsoFrame, C, Tn, X, Z); this.skin.limbs(this.chains, torsoFrame, C, Tn, X, Z, Rp, Up);
      } else if (p.k === 'collar') { // a spread collar round the back of the neck, open at the front: up the neck, then folded down and out
        const op = 0.5;
        for (let i = 0; i < 3; i++) {
          const v = i === 0 ? 0.985 : i === 1 ? 1.07 : 0.975; torsoFrame(v);
          p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(1.0, th, i === 0 ? 0.012 : i === 1 ? 0.016 : 0.05); const pts = lobe(th, Math.PI / 2 + op, 0.25) + lobe(th, Math.PI / 2 - op + TAU, 0.25); _LV[0] = q[0] * (1 + (i === 2 ? 0.25 * pts : 0)); _LV[1] = i === 2 ? -pts * 0.06 : 0; _LV[2] = q[1] + (i === 2 ? pts * 0.03 : 0); return _LV; }, Math.PI / 2 + op, Math.PI / 2 - op + TAU);
        }
        p.l.commit();
      } else if (p.k === 'hood') { // round the back of the neck (a thick roll, wrapping the sides), the cloth lying down the shoulder blades to a rounded end
        const R = p.l.R;
        for (let i = 0; i < R; i++) {
          const u = i / (R - 1), v = lerp(1.02, 0.58, u); torsoFrame(v); if (p.sim) { const w = p.sim.w(v); if (w > 0.001) this.follow(p, i, C, w, dt); }
          const hw = lerp(1.72, 0.32, Math.pow(u, 0.75)), roll = i === 1 ? 0.034 : i === 2 ? 0.015 : 0, off = lerp(0.06, 0.02, u) + roll; // (round the back and sides of his neck, not to its front: its ends stood up past his shoulders)
          p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(v, th, off * Math.max(0.05, 1 - Math.pow(Math.abs(th - Math.PI * 1.5) / hw, 2))); _LV[0] = q[0]; _LV[1] = (i === R - 1 ? -0.03 * Math.cos((th - Math.PI * 1.5) / hw * Math.PI / 2) : 0); _LV[2] = q[1]; return _LV; }, Math.PI * 1.5 - hw, Math.PI * 1.5 + hw);
        }
        p.l.commit();
      } else if (p.k === 'band') { // (look B) a band round the torso on a slant, v(θ), or along an open path(u) → [v, θ] (xsec's angle: 0 his right, π/2 his front, π his left, −π/2 his back: measured 2026-11-23): the points on
        // the torso's surface, a flat strap through them, and a buckle where buckleTh puts it
        const N = p.n, pts = p.pts || (p.pts = Array.from({ length: N + 1 }, () => new V3())), nr = p.nr || (p.nr = Array.from({ length: N + 1 }, () => new V3()));
        for (let i = 0; i <= N; i++) { let th, v; if (p.path) [v, th] = p.path(i / N); else { th = (i % N) / N * TAU; v = p.v(th); } torsoFrame(v); const q = xsec(v, th, p.off); pts[i].copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); nr[i].subVectors(pts[i], C).normalize(); }
        const tg = this._btg || (this._btg = new V3()), wd = this._bwd || (this._bwd = new V3()), w = p.w * s;
        for (let i = 0; i <= N; i++) { tg.subVectors(pts[i === N ? (p.open ? N : 1) : i + 1], pts[i === 0 ? (p.open ? 0 : N - 1) : i - 1]).normalize(); wd.crossVectors(nr[i], tg); limbFrame(tg, wd, X, Z);
          p.l.ring(i, pts[i], X, tg, Z, (t) => { _LV[0] = Math.cos(t) * w; _LV[1] = 0; _LV[2] = Math.sin(t) * w * 0.14; return _LV; }); }
        p.l.commit();
        if (p.buckle) { const i = Math.round(((((p.buckleTh / TAU) % 1) + 1) % 1) * N) % N; tg.subVectors(pts[i + 1], pts[i === 0 ? N - 1 : i - 1]).normalize(); wd.crossVectors(nr[i], tg).normalize();
          _m4.makeBasis(tg, wd, nr[i]); p.buckle.quaternion.setFromRotationMatrix(_m4); p.buckle.position.copy(pts[i]).addScaledVector(nr[i], 0.005 * s); p.buckle.scale.setScalar(s); }
      } else if (p.k === 'studs') {
        p.at.forEach(([v, th0], i) => { torsoFrame(v); const q = xsec(v, Math.PI / 2 + th0, p.off); p.list[i].position.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); p.list[i].scale.setScalar(s); });
      } else if (p.k === 'mount') { // (hers, 2026-11-30) a piece of hardware on a limb at (u, θ), r(u, θ) out from its axis: facing out, upright along it
        const ch = p.wide && this.chainsW ? this.chainsW[p.ch] : this.chains[p.ch], at = ch.at(p.u * ch.L), out = this._mo || (this._mo = new V3()), ax = this._mx || (this._mx = new V3()), ty = this._my || (this._my = new V3());
        ty.copy(at.t); limbFrame(ty, p.ch[0] === 'l' ? legRef : armRef, X, Z); const r = p.r(p.u, p.th) * s; out.copy(X).multiplyScalar(Math.cos(p.th)).addScaledVector(Z, Math.sin(p.th));
        ax.crossVectors(ty, out).normalize(); _m4.makeBasis(ax, ty, out); p.m.quaternion.setFromRotationMatrix(_m4); p.m.position.copy(at.p).addScaledVector(out, r); p.m.scale.setScalar(s);
      } else if (p.k === 'tmount') { // (hers) a piece on the torso at [v, θ], off out from it: facing out, upright with the torso
        torsoFrame(p.v); const q = xsec(p.v, p.th, p.off), out = this._mo || (this._mo = new V3()), ax = this._mx || (this._mx = new V3());
        out.copy(X).multiplyScalar(q[0]).addScaledVector(Z, q[1]); p.m.position.copy(C).add(out); out.addScaledVector(Tn, -out.dot(Tn)); if (out.lengthSq() < 1e-10) out.copy(J.F); out.normalize();
        ax.crossVectors(Tn, out).normalize(); _m4.makeBasis(ax, Tn, out); p.m.quaternion.setFromRotationMatrix(_m4); p.m.scale.setScalar(s);
      } else if (p.k === 'boot' || p.k === 'shoe') {
        const ft = p.side === 'R' ? J.ftR : J.ftL, kn = p.side === 'R' ? J.knR : J.knL, q = this._fq || (this._fq = new THREE.Quaternion());
        const po = ent.anim && ent.anim.pose, fa = po ? (p.side === 'R' ? po.fRa : po.fLa) || 0 : 0, fp = po ? (p.side === 'R' ? po.tR : po.tL) || 0 : 0; // (each foot's own turn and pitch, rig.js: a planted foot, the push-off)
        _db.copy(J.F).multiplyScalar(Math.cos(fa)).addScaledVector(J.Rt, Math.sin(fa) + (p.side === 'R' ? 0.12 : -0.12)).setY(0).normalize(); q.setFromUnitVectors(_dz.set(0, 0, 1), _db);
        if (fp) q.multiply(_fqx.setFromAxisAngle(_dx1, fp)); // (about the foot's own side to side: + lifts the heel, the toes down)
        const anchor = _da.copy(ft), jb = p.veeBoot && !(po && po.flip) ? J['boot' + p.side] : null;
        // (Beat 0B: the walk's boot (J.bootR / J.bootL, rig.js) is the one transform the leg's ankle was solved from: the boot drawn on it,
        // no duck-foot yaw of its own and no floor shift of its own, so the boot and the shin it holds never part)
        if (jb && jb.origin && jb.quaternion) { anchor.copy(jb.origin); q.copy(jb.quaternion); }
        else if (p.veeBoot && ent.onGround) {
          const cos = Math.cos(fp), sin = Math.sin(fp);
          let bottom = Infinity;
          for (const [z, , , y] of p.tread) bottom = Math.min(bottom, y * cos - z * sin);
          const clearance = ft.y + bottom * s - ent.y;
          const plant = 1 - sstep(0.015 * s, 0.05 * s, clearance);
          anchor.y -= clearance * plant;
        }
        for (const m of [p.m, p.sole]) if (m) { m.position.copy(anchor); m.quaternion.copy(q); m.scale.setScalar(s); }
        if (p.extra) for (const m of p.extra) { m.position.copy(anchor); m.quaternion.copy(q); m.scale.setScalar(s); } // (her boots' strap and buckle)
        if (p.shaft) { _da.subVectors(kn, ft).normalize(); p.shaft.position.copy(ft).addScaledVector(_da, 0.1 * s); p.shaft.quaternion.setFromUnitVectors(_du, _da); p.shaft.scale.setScalar(s); }
      } else if (p.k === 'pocket') { // a flap pocket on the outer thigh
        const ch = this.chains[p.ch], at = ch.at(0.36 * ch.L); limbFrame(at.t, legRef, X, Z); const out = p.ch === 'legR' ? 1 : -1;
        _m4.makeBasis(_da.copy(Z).multiplyScalar(out), _db.copy(at.t).negate(), _dz.crossVectors(_da, _db));
        const kl = this.look.legK || 1;
        p.m.position.copy(at.p).addScaledVector(Z, out * 0.118 * kl * s); p.m.quaternion.setFromRotationMatrix(_m4); p.m.scale.setScalar(s);
        p.flap.position.copy(at.p).addScaledVector(Z, out * 0.122 * kl * s).addScaledVector(at.t, -0.09 * s); p.flap.quaternion.copy(p.m.quaternion); p.flap.scale.setScalar(s);
      } else if (p.k === 'placket') {
        torsoFrame(0.9); const q = xsec(0.9, Math.PI / 2, 0.024); _m4.makeBasis(X, Tn, Z); p.m.quaternion.setFromRotationMatrix(_m4);
        p.m.position.copy(C).addScaledVector(Z, q[1]).addScaledVector(Tn, -0.02 * s); p.m.scale.setScalar(s);
        p.studs.forEach((m, i) => { m.position.copy(p.m.position).addScaledVector(Tn, (0.045 - i * 0.045) * s).addScaledVector(Z, 0.008 * s); m.scale.setScalar(s); });
      }
    }
    // the cloth jobs are joined after the rest of the body was built, the skin too (they ran meanwhile), just before the trousers that sew
    // onto them: clothJoin (2026-11-04: joined before the neck, the head and the skin, the main thread had caught up and waited on them)
    for (const p of this.parts) if (p.sim) p.warm = true;
    // (in the suits the afterimages and the blur take the suit's own girths, from the body's: the clothes' were up to three times a
    // suited limb's, and stood off it as translucent blocks, 2026-10-06)
    { const S = this.segs, big = look === DRESS.clyde, R0 = b.r, rad = [R0.torsoW * (big ? 0.66 : 0.58), R0.ua * 0.9, R0.fa * (big ? 1 : 0.85), R0.ua * 0.9, R0.fa * (big ? 1 : 0.85), R0.th * 0.85, R0.sh * 0.72, R0.th * 0.85, R0.sh * 0.72, b.headR * 0.9]; for (let i = 0; i < rad.length; i++) S[i][2] = rad[i] * s; } // the afterimages and blur take the dressed shape
    // the neck, the head, the hair
    const hc = this._hc || (this._hc = new V3()); hc.copy(J.head).addScaledVector(hu, (this.cB ? CLYDE_B_SEAT : look === DRESS.clyde ? -0.034 : VEE_HEAD.seat) * s); // seated a little lower than the rig's head point: a shorter neck (hers in the suit: VEE_HEAD.seat)
    this.chains.neck.set([_da.copy(J.neck).addScaledVector(hu, -0.04 * s), _dv.copy(hc).addScaledVector(hu, -0.03 * s).addScaledVector(J.faceF, (this.cB ? CLYDE_B_NECK_FWD : 0) * s)], 0.01); // (look B: the neck's top lower and back, inside the skull behind the jaw: up at the head's middle it stood out through his jaw and cheeks, the face a pear)
    if (this.stitch || this.wrap) { const nx = this._nax || (this._nax = [new V3(), new V3()]); nx[0].copy(J.neck).addScaledVector(hu, -0.04 * s); nx[1].copy(hc).addScaledVector(hu, -0.03 * s).addScaledVector(J.faceF, CLYDE_B_NECK_FWD * s); } // (the neck's axis this frame, for the stitch: the chain keeps the shared scratch vectors it was given, which the rest of the frame reuses)
    if (this.band && this.skin) { // her ribbon's band, round the neck's own surface (neckRadii; θ 0 the face's way), a hair proud of it
      const B = this.band, nc = this.chains.neck, rad = B.rad || (B.rad = B.f.map((f) => neckRadii(this.ribbonBind, VEE_HEAD.seat, f))), rAt = (i, th) => { const t = ((((th / TAU) % 1) + 1) % 1) * 36, k = Math.floor(t) % 36, r = rad[i]; return lerp(r[k], r[(k + 1) % 36], t - Math.floor(t)); };
      for (let i = 0; i < B.f.length; i++) { const at = nc.at(nc.L * B.f[i]); limbFrame(at.t, J.faceF, X, Z); const o = B.off[i]; B.l.ring(i, at.p, X, at.t, Z, (th) => { const r = (rAt(i, th) + o) * s; _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r; return _LV; }); }
      B.l.commit();
      if (B.pattern) { B.phase = ((B.phase || 0) + dt * 0.32 * Settings.get('motionFx')) % 1; for (const m of B.pattern) { m.uniforms.uRibbonT.value = B.phase; m.uniforms.uRibbonI.value = Settings.get('bodyMarks'); m.uniforms.uRibbonGlow.value = clamp(Settings.get('ribbonGlow') ?? 1, 0, 1.5); } }
      const mid = (B.f.length - 1) >> 1, at = nc.at(nc.L * B.f[mid]); limbFrame(at.t, J.faceF, X, Z); const rk = (rAt(mid, B.knot) + 0.006) * s, ck = Math.cos(B.knot), sk2 = Math.sin(B.knot);
      B.at = (B.at || new V3()).copy(at.p).addScaledVector(X, ck * rk).addScaledVector(Z, sk2 * rk); B.out = (B.out || new V3()).copy(X).multiplyScalar(ck).addScaledVector(Z, sk2);
      this.knotM.position.copy(B.at); this.knotM.quaternion.setFromUnitVectors(_dz.set(0, 0, 1), B.out); this.knotM.scale.set(0.009 * s, 0.007 * s, 0.005 * s);
    }
    // (the one skin is the neck too: its rings' frames, then every vertex moved)
    if (rigHid) { /* (the rigged model is the body) */ } else if (this.skin) { this.skin.neck(this.chains.neck, J.faceF, X, Z); this.stepBustJiggle(J, dt, s, bre); this.bodyStart(s, bre, ent); } else this.clothJoin();
    if (this.steel) { Hard.place(this.steel, J, s); Hard.lit(this.steel, ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk)); } // (look B: his steel on its bones; its seams brighten with the Weight)
    if (this.consoleM) { // his console: on the outside of the left forearm, toward the wrist, lying along it, its face out and a little back (to
      // the play camera behind him; up when the forearm crosses his chest)
      const ch = this.chains.armL, at = ch.at(0.78 * ch.L), cg = this.consoleM, o = this._cso || (this._cso = [new V3(), new V3(), new V3()]), [ou, al, sd] = o;
      ou.copy(J.cRt).negate().addScaledVector(at.t, at.t.dot(J.cRt)).multiplyScalar(0.6); al.copy(_du).addScaledVector(at.t, -at.t.y); ou.addScaledVector(al, 0.8).addScaledVector(J.cF, -0.3); ou.addScaledVector(at.t, -ou.dot(at.t)).normalize();
      // (its middle on the forearm's own surface that way: the suit's girth there, the widest within a few degrees, and the wraps)
      al.copy(at.t); sd.crossVectors(ou, al).normalize(); limbFrame(at.t, J.cF, X, Z); const th = Math.atan2(ou.dot(Z), ou.dot(X)), lr = this.limbR.armL; let rr = 0; for (const d of [-0.35, 0, 0.35]) rr = Math.max(rr, lr(0.78, th + d));
      _m4.makeBasis(sd, ou, al); cg.quaternion.setFromRotationMatrix(_m4); cg.position.copy(at.p).addScaledVector(ou, (rr + (this.consoleOff || 0.004)) * s); cg.scale.setScalar(s);
      const wt = ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk);
      for (const mt of this.con.ui) { const U = mt.uniforms; U.uFill.value = 0.08 + 0.92 * wt; U.uT.value = tt; U.uLit.value = FX.lit * (this.cB ? 0.24 + 0.79 * wt : 1.3 + 0.9 * wt); /* (round 2: at rest its pale panels read as stickers on the gauntlet; a third dimmer there, as bright as before at full Weight) */ }
    }
    if (this.core) { // (after the skin has moved this frame) the core, on the small of the back, a hair proud of it, facing out; the Weight brightens it and quickens the lines' pulse
      const c = this.core, cz = c.z || (c.z = new V3()), cr = c.r || (c.r = new V3()), cx = c.x || (c.x = new V3()); torsoFrame(c.v);
      if (c.k === undefined) c.k = this.skin ? c.find(this.skin.b) : -1;
      if (this.skin && c.k >= 0) { (c.tn || (c.tn = new V3())).copy(Tn); c.s = s; c.due = true; } // (placed on the skin once it has moved this frame: coreAt, from bodyFinish)
      else { const q = xsec(c.v, Math.PI * 1.5, 0.0025); this.coreM.position.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); cz.copy(Z).negate(); cr.copy(Tn); cx.crossVectors(cr, cz);  _m4.makeBasis(cx, cr, cz); this.coreM.quaternion.setFromRotationMatrix(_m4); this.coreM.scale.setScalar(s); }
      const cg = (ent.coilGlow || 0) + 2 * (ent.coilFlash || 0), wt = Math.max(Math.min(1, cg), ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk)), L = FX.lit * (1 + 1.6 * cg), U = this.mSuit.uniforms; // (cg: Vee's coil loading, veemove.js coil: the core and the seams flare with the charge, readable from the chase camera)
      c.ring.material.color.copy(c.col).multiplyScalar(L * (1.3 + 1.7 * wt)); c.dot.material.color.copy(c.col).multiplyScalar(L * (1.8 + 2.2 * wt)); c.disc.material.color.copy(c.col).multiplyScalar(L * (0.16 + 0.4 * wt + 0.8 * cg));
      U.uLineI.value = 0.55 + 1.2 * wt + 1.6 * cg + 1.8 * cg * cg; this.seamS = ent.seam || null; this.seamYaw = ent.visYaw ?? ent.yaw; this.seamScale = ent.scale || 1; if (this.seamS) { const S = this.seamS; U.uLineI.value += 5 * S.lvl * clamp01((S.fill - 1) / 0.3) + 6 * S.flash + 2.5 * S.pulse * clamp01(S.fill - 0.9); } // (Vee's Weight as light: veemove.js seamTick) U.uTI.value = Settings.get('bodyMarks'); this.lineT = (this.lineT || 0) + dt * (0.22 + 0.9 * wt); U.uLineT.value = this.lineT % 1000; // (round 3: the seams escalating through the overload, a flash as it tops out)
    }
    else if (!this.neckIn) {
      for (let i = 0; i < 4; i++) { const at = this.chains.neck.at(this.chains.neck.L * i / 3); limbFrame(at.t, J.faceF, X, Z); const r = b.r.neck * s * (i === 0 ? 1.18 : 1) * (this.neckK || 1), nx = this.neckXZ; this.neck.ring(i, at.p, X, at.t, Z, nx ? (th) => { nx(i / 3, th, _XZ); _LV[0] = _XZ[0] * s; _LV[1] = 0; _LV[2] = _XZ[1] * s; return _LV; } : (th) => { _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r * 1.05; return _LV; }); }
      this.neck.commit();
    }
    // (2026-12-06, the head never upside down: in a deep enough lean the neck (hu) dropped past the gaze (faceF), their cross product turned
    // over and the face with it, Bow's "her face is literally upside down". Near collinear (under ~14°), or turned over against the chest's
    // own side to side (-J.cRt, the head's right in every upright pose), the head takes the chest's, squared to the gaze, blended in by 7°;
    // every other frame exactly as before)
    _dz.copy(J.faceF); _dx.crossVectors(hu, _dz);
    { const L = _dx.length(), side = -_dx.dot(J.cRt);
      if (L < 0.25 || side <= 0) { const k = side <= 0 ? 0 : sstep(0.12, 0.25, L); _dz1.copy(J.cRt).negate().addScaledVector(_dz, J.cRt.dot(_dz)); if (_dz1.lengthSq() < 1e-8) _dz1.crossVectors(_du, _dz); _dz1.normalize(); _dx.multiplyScalar(k / (L || 1)).addScaledVector(_dz1, 1 - k); }
      _dx.normalize(); }
    if (J.headRoll) _dx.applyAxisAngle(_dz, J.headRoll); _dr.crossVectors(_dz, _dx).normalize(); _m4.makeBasis(_dx, _dr, _dz); // (J.headRoll: Beat 0B, the walk's head roll about its gaze)
    const hq = this._hq2 || (this._hq2 = new THREE.Quaternion()); hq.setFromRotationMatrix(_m4);
    for (const m of [this.headM, this.hairM, this.clumpM]) if (m) { m.position.copy(hc); m.quaternion.copy(hq); }
    this.headM.scale.set(this.headS[0] * s, this.headS[1] * s, this.headS[2] * s); this.hairM.scale.copy(this.headM.scale); this.clumpM.scale.copy(this.headM.scale); // (the cuts, fitted to the skull, wear the head's own scale)
    if (this.meshHead) this.swayStep(dt, s); // (look B: its hair's springs)
    // the eyes (CS-190, 2026-10-17, the user: "Eyes alone can convey so much!"; RESEARCH "Jhanzou's Combat Gods", standard 12: "the eyes
    // are the only light a body carries", two glints that locate the head in a wide shot). The films' eyes picked, 2026-10-24; their Try row gone.
    // Two lit shapes on the shadow head and nothing else on the face, in the hero's white. The expression from what the body already knows (manner, anims.js: the exert, the
    // threat, the hurt; the charges, the Counter): calm, focus, strain, hurt, rage, and a blink. Each shape is a lens drawn in a shader
    // (open, the top lid's slant, the lower lid's lift), kept under the bloom's reach so the shape survives it (brighter, they blurred
    // into round blobs and every expression read the same; a round glint in front of each floated off the cheek at three-quarters: out).
    // On a serious beat a thin streak runs level through each eye, as the films draw a glint in profile and far off (Remake 0:39, 1:06, 1:12;
    // II 2:01): from the play camera the shapes alone are a few pixels, the streak is what finds the head; the head hides it from behind.
    // Anime's own tricks (2026-10-18, the user: "if we are creative we can do alot more! anime does it tremendously"; they picked four):
    // the eyes lead the look (the shapes slide to the threat, or into a run, before the head turns; idle, a glance now and then); light
    // Clyde carries a trail at speed and a star glint as the Counter starts. Vee wears a clenched wince and solid shock blades,
    // with a floating manpu cue above the temple. A heavy hit or a broken gather causes shock, and the eyes go dark (all but out through
    // the gather, the calm before the Counter, then the glint and the glare; out on death)
    // (a scene drives them itself: ent.eyeSay an expression, ent.eyeAt where to look, ent.eyeGlint
    // fires the glint once; cutscene.js, the talk test)
    let manpuFight;
    { const stylized = this.headKey === 'vee';
      const eyeTrail = () => { const NT = 20, tg = new THREE.BufferGeometry(), ix = []; for (let q = 0; q < NT - 1; q++) ix.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 6), 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NT * 6), 3).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(ix); const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); tm.frustumCulled = false; tm.visible = false; tm.renderOrder = 3; this.dress.add(tm); return { m: tm, p: new Float32Array(NT * 3), t: new Float64Array(NT).fill(-9), n: 0, NT }; };
      let E = this.eyes;
      if (!E) {
        const R = b.headR, P = this.headM.geometry.attributes.position, N = this.headM.geometry.attributes.normal, EH = HEAD_SHEET[this.headKey].eye, ey = (0.05 + (EH[4] || 0)) * R, ex = (0.39 + (EH[5] || 0)) * R, hw = 0.27 * R, M = stylized ? 2.45 : 1.7;
        // (a hard edge, the glow inside it, 2026-10-18, HQ at 0.7 m: "hard-edged tilted almonds ... the glow inside the shape, not a blob around it":
        // no halo outside the almond, its body just under the frame's bloom threshold (0.86) so only the white-hot centre blooms, inside the shape;
        // at 0.84 + 0.9 hot the whole almond bloomed into a soft disc)
        // (the lens: x across, 1 the outer corner; the top lid open × (1 − x²), pointed at both ends as the films' blades (Remake 1:07, 1:12), slanting down to the inner corner by tilt (focus, rage)
        // or up (hurt); the lower lid follows it up by low (a squint); a soft glow round it; a white-hot core that travels further than the
        // lens with the look, as a pupil does (the lens alone moving read as nothing, 2026-10-18))
        // (drawn by js/webgpu/figure.js Figures.eye, from these uniforms; M the patch's half-size in the almond's units)
        if (!stylized && !HeroFigure.streakTex) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16; const g = cv.getContext('2d'); for (let y = 0; y < 16; y++) { const gr = g.createLinearGradient(0, 0, 128, 0), a = Math.exp(-(((y - 7.5) / 3.2) ** 2)); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y, 128, 1); } HeroFigure.streakTex = new THREE.CanvasTexture(cv); }
        const near = (sx) => { let bi = 0, bd = 1e9; for (let i = 0; i < P.count; i++) { if (P.getZ(i) <= 0) continue; const d = (P.getX(i) - sx) ** 2 + (P.getY(i) - ey) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
        // (each expression: [open, the top lid's slant to the inner corner, the lower lid's lift, brightness, width]; a narrower lens burns
        // brighter; shock a small round point, dark a dim slit)
        HeroFigure.EYES = { calm: [0.5, 0, 0, 0.95, 1], focus: [0.42, 0.8, 0.3, 1.1, 1], strain: [0.26, 0.95, 0.6, 1.25, 1], hurt: [0.46, -1.0, 0.1, 0.8, 1], rage: [0.52, 1.3, 0.25, 1.5, 1],
          shock: [0.36, 0, 0, 1.6, 0.3], dark: [0.12, 0.6, 0.5, 0.12, 0.9], dead: [0, 0, 0, 0, 1] };
        if (!stylized && !HeroFigure.starTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (const [a, L] of [[0, 62], [Math.PI / 2, 62], [Math.PI / 4, 30], [-Math.PI / 4, 30]]) { g.save(); g.translate(64, 64); g.rotate(a); g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -L * 0.06); g.lineTo(L, 0); g.lineTo(0, L * 0.06); g.closePath(); g.fill(); g.restore(); } HeroFigure.starTex = new THREE.CanvasTexture(cv); } // (the glint: a four-point star, the diagonals short)
        E = this.eyes = { g: new THREE.Group(), m: [], st: [], fightK: 0, cur: [0.42, 0, 0, 1.4, 1], expr: 'calm', mm: [], va: new V3(), vb: new V3(), vc: new V3(), gz: [0, 0], gzT: [0, 0], glance: 2, ps: '', shockT: 0, beatAt: -9, glT: 0, glEye: 0, tk: 0, tr: [], hurtT: 0, hp: undefined, bl: 2 + crand() * 2, bk: 0, col: new THREE.Color(), white: new THREE.Color(SUIT_WHITE[look === DRESS.clyde ? 'clyde' : 'vee']), t: 0 };
        if (stylized) {
          HeroFigure.VEE_EYES ??= {
            // Opening, tilt, lower-lid lift, light, width, smile, core brilliance, brow, asymmetry.
            // (2026-12-06, the face pick: calm a cool level almond; the old resting glare now focus, strain and rage, tilted 29-34 deg;
            // alert wide and level; the glances held longer, the blink a touch slower to open, the breath on the lids softer)
            calm: [0.72, 0.00, 0.00, 0.94, 1.00, 0.00, 0.85, 0.00, 0.00],
            smirk: [0.46, 0.30, 0.50, 1.00, 1.04, 0.08, 0.96, 0.30, 1.00], // (2026-12-07: cold, not cheerful: a narrow level blade, the lower lid up, one eye lower)
            alert: [0.70, 0.30, 0.06, 1.00, 1.06, 0.00, 1.04, 0.34, 0.00], // (2026-12-07: sharp, not round: a little brow keeps the needle corners)
            focus: [0.72, 0.76, 0.18, 0.98, 1.02, 0.00, 0.95, 0.72, 0.00],
            strain: [0.54, 0.88, 0.56, 1.04, 0.98, 0.00, 1.28, 0.95, 0.16],
            rage: [0.60, 1.02, 0.42, 1.16, 1.08, 0.00, 1.40, 1.10, 0.00],
            hurt:   [0.47,  0.34,  0.45, 1.05, 1.00, 0.00, 0.76, 0.64, 0.00],
            shock:  [0.83,  0.00,  0.00, 1.05, 1.00, 0.00, 1.20, 0.00, 0.00],
            comedic: [0.62, -0.60,  0.29, 1.05, 1.00, 0.00, 0.76, 0.00, 0.12],
            sweat:  [0.43, -0.17,  0.39, 0.96, 1.02, 0.00, 0.00, 0.00, 0.15],
            dark:   [0.14,  0.10,  0.54, 0.12, 0.92, 0.00, 0.00, 0.37, 0.00],
            dead:   [0,     0,     0,    0,    1,    0,    0,    0,    0]
          };
          HeroFigure.VEE_EYE_POP ??= {
            // Peak X/Y at 40 ms, then the resting X/Y of the expression.
            shock: [1.06, 1.33, 1.02, 1.11],
            hurt:  [1.12, 0.84, 1.00, 1.00],
            comedic: [1.26, 0.80, 1.06, 1.00],
            alert: [1.16, 1.06, 1.04, 0.98],
            smirk: [1.08, 0.90, 1.02, 0.96],
            rage:  [1.22, 0.90, 1.09, 0.98],
            rest:  [1, 1, 1, 1]
          };
          E.cur = HeroFigure.VEE_EYES.calm.slice();
          const manpu = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), WGPU.Figures.manpu());
          manpu.name = 'Vee temple manpu';
          manpu.visible = false;
          manpu.frustumCulled = false;
          manpu.renderOrder = 5;
          manpu.userData.manpu = { anchor: new V3(), size: 1, kind: 0, age: 0, strength: 0, side: 1 };
          E.g.add(manpu);
          E.vee = {
            seed: Math.floor(E.bl * 1e9), rand(lo, hi) {
              // Eye timing has its own random stream so rendered frames don't affect the fight.
              this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
              return lerp(lo, hi, this.seed / 4294967296);
            },
            blinkAmount(age) { return sstep(0, 0.044, age) * (1 - sstep(0.072, 0.175, age)); },
            blinkAt: -9, nextBlink: lerp(1.35, 2.45, (E.bl - 2) * 0.5), secondBlink: false, blink: 0, blinkLead: 1,
            glanceAt: 0.42, glanceStep: 0, glanceSide: E.bl < 3 ? 1 : -1, idleLid: 0, lidBias: 0,
            gazeFrom: [0, 0], gazeAt: -9, gazeDur: 0.06, gazeTarget: null,
            turn: 0, turnLook: 0, lastTurnBlink: -9, face: new V3().copy(_dz), yaw: ent.yaw || 0,
            alertUntil: -9, smirkUntil: -9, recoverUntil: -9, rageUntil: -9, flareAt: -9, twinkleAt: -9, exprAt: 0,
            noticed: new WeakSet(), manpuNoticed: new WeakSet(), beat: ent.beat, parryAt: ent.lastParryAt, pressAt: -9,
            cleanParryAt: -Infinity, counter: false,
            kill: ent.vflKill, sheathe: null, flinchSide: 0, smirkSide: E.bl < 3 ? 1 : -1,
            shape: new V3(), sweat: 0, scale: new THREE.Vector2(1, 1), scaleFrom: new THREE.Vector2(1, 1), accents: [],
            manpu, cameraRight: new V3(), manpuName: null, manpuSide: 0, manpuAt: -9,
            manpuPrio: 0, manpuCoolUntil: -9, manpuHighUntil: -9, manpuSmirkUntil: -9
          };
        }
        for (const sd of [1, -1]) {
          const i = near(sd * ex), U = { uSheet: { value: 1 }, uSize: { value: 1 }, uOpen: { value: 0.42 }, uTilt: { value: 0 }, uLow: { value: 0 }, uSide: { value: sd }, uW: { value: 1 }, uShift: { value: new THREE.Vector2() }, uCol: { value: new THREE.Color() } };
          if (stylized) Object.assign(U, {
            uStyle: { value: 1 }, uBlink: { value: 0 }, uSmile: { value: 0 }, uBrilliance: { value: 1 },
            uBrow: { value: 0 }, uHurt: { value: 0 }, uShock: { value: 0 }, uComedic: { value: 0 }, uSweat: { value: 0 },
            uClench: { value: 0 }, uAsym: { value: 0 }, uFlare: { value: 0 },
            uScale: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2() }, uJitter: { value: new THREE.Vector2() },
            uAlert: { value: 0 }, uStrain: { value: 0 }
          });
          const mt = WGPU.Figures.eye(U, M, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
          // (the eye is a patch of the skin itself, so the whole almond follows the cheek in profile; the old head's flat lens went with it)
          const anchor = new V3(P.getX(i), P.getY(i), P.getZ(i));
          const m = new THREE.Mesh(headEyePatch(this.headM.geometry, sd * ex, ey, hw, M, anchor), mt);
          m.position.copy(anchor); m.frustumCulled = false; m.renderOrder = 3;
          E.g.add(m); E.m.push(mt); E.mm.push(m);
          if (stylized) {
            const span = 4.15;
            const FX = { uAccent: true, uSize: U.uSize, uSide: U.uSide, uCol: U.uCol, uSlash: { value: 0 }, uTwinkle: { value: 0 } };
            const accent = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw * span, 2 * hw * span), WGPU.Figures.eye(FX, span, {
              transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
            }));
            accent.position.set(sd * ex, ey, m.position.z + 0.003);
            accent.visible = false; accent.renderOrder = 4;
            E.g.add(accent); E.vee.accents.push(accent);
            E.tr.push(eyeTrail()); // (2026-12-07, the cue sheets: her eyes' light drawn out by a dash, ent.vEyeTrail)
            continue;
          }
          const n = new V3(N.getX(i), N.getY(i), N.getZ(i)).normalize();
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: HeroFigure.streakTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.copy(m.position).addScaledVector(n, 0.004); sp.renderOrder = 3;
          E.g.add(sp); E.st.push(sp);
          E.tr.push(eyeTrail()); // (its trail: a ribbon through the eye's last points, in the world, so it hangs where the head was)
        }
        if (!stylized) {
          E.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: HeroFigure.starTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); E.glint.visible = false; E.glint.renderOrder = 4; E.g.add(E.glint);
        }
        this.headM.add(E.g);
      }
      { E.g.visible = true;
        // what the body says: the Counter is rage; a blow taken, hurt; a charge, strain; a fight near (effort, a threat, a busy move), focus
        const beat = EyeAccent.state(ent), impact = stylized ? beat.impact : null;
        if (impact) beat.impact = null;
        const st = ent.state, hp = ent.hp, hurt = !!impact || (hp !== undefined && E.hp !== undefined && hp < E.hp - 0.01);
        if (hurt) { E.hurtT = 0.7; E.bk = 0.1; } E.hp = hp; E.hurtT = Math.max(0, E.hurtT - dt); E.t += dt;
        const charge = st === 'gather' || st === 'wheelCharge' || st === 'iaiCharge' || (ent.rushCharge || 0) > 0.05 || (ent.jumpCharge || 0) > 0.05
          || (stylized && (st === 'strain' || st === 'vImpaleCharge' || st === 'vThrowC'));
        const nearby = typeof Enemies !== 'undefined' ? nearestThreat(ent, 14) : null;
        const fight = (ent.exert || 0) > 0.35 || BUSY.has(st) || !!nearby;
        // Replicated actors can still react from the state and health they receive.
        const shockDamage = (stylized ? 0.16 : 0.08) * (ent.maxHp || 100);
        if (impact === 'shock' || (E.ps === 'gather' && st === 'hurt')
          || (!impact && hp !== undefined && E.hp0 !== undefined && E.hp0 - hp > shockDamage)) E.shockT = stylized ? 0.33 : 0.5;
        else if (impact === 'hurt') E.shockT = 0;
        E.hp0 = hp;
        const counter = st === 'release' || !!(ent.gun && ent.gun.form) || (ent === Player && !!Game.release);
        const enteringHurt = st === 'hurt' && E.ps !== 'hurt';
        E.ps = st; E.shockT = Math.max(0, E.shockT - dt);
        const glintRequested = ent.eyeGlint;
        if (glintRequested) { EyeAccent.pulse(ent); ent.eyeGlint = false; }
        const age = now - beat.at, accent = age >= 0 && age < 0.72 && st !== 'dead' ? sstep(0, 0.06, age) * (1 - sstep(0.06, 0.72, age)) : 0;
        if (E.beatAt !== beat.at) { E.beatAt = beat.at; E.glT = age >= 0 && age < 0.34 ? 0.34 - age : 0; }
        const forced = ent.eyeSay || window.__eyeForce;
        let ex = st === 'dead' ? 'dead' : E.shockT > 0 ? 'shock' : counter ? 'rage' : st === 'gather' ? 'dark' : st === 'hurt' || E.hurtT > 0 ? 'hurt' : charge ? 'strain' : fight ? 'focus' : 'calm';
        let bf = 1;
        if (stylized) {
          const V = E.vee, t = E.t;
          // A close spawn or a windup aimed at Vee owns the gaze for one beat.
          let cue = null, cueTarget = null, cueDist = 100, alertTime = 0, manpuAlert = false;
          if (typeof Enemies !== 'undefined') for (const foe of Enemies.list) {
            if (!foe.alive) continue;
            const at = foe.atk;
            const windup = foe.state === 'attack' && (foe.P === ent || foe.tgt === ent) && at?.played === 0;
            const heavy = windup && at.def?.hits?.[0]?.weight === 'heavy';
            const event = windup ? at : foe.state === 'spawn' ? foe : null;
            if (!event) continue;
            const d = (foe.x - ent.x) ** 2 + (foe.z - ent.z) ** 2;
            if (!foe.passive && (heavy && d < 36 || !windup && d < 12.25) && !V.manpuNoticed.has(event)) {
              V.manpuNoticed.add(event);
              manpuAlert = true;
            }
            if (V.noticed.has(event)) continue;
            if (d >= cueDist || (windup && !heavy && d > 25)) continue;
            cue = event; cueTarget = foe; cueDist = d;
            alertTime = windup && !heavy ? 0.16 : 0.27;
          }
          if (cue) {
            V.noticed.add(cue);
            V.alertUntil = t + alertTime;
            V.alertTarget = cueTarget;
          }
          const tr = ent.vm?.tr;
          const sheathe = tr?.swapped && (tr.how === 'sheathe' || tr.how === 'noto') ? tr : null;
          const newParry = ent === Player && ent.lastParryAt !== V.parryAt;
          const cleanParry = newParry && ent.parryPressAt !== V.pressAt
            && Math.abs(Game.lastParryAt - ent.parryPressAt) <= 0.09;
          const newBeat = ent.beat !== V.beat ? ent.beat : null;
          const cleanStreak = cleanParry && t - V.cleanParryAt < 2.4;
          if (newParry) V.cleanParryAt = cleanParry ? t : -Infinity;
          const counterMark = (counter && !V.counter) || newBeat?.kind === 'counter' || newBeat?.kind === 'catch';
          V.counter = counter;
          if (newParry || newBeat?.kind === 'catch' || newBeat?.kind === 'counter') {
            V.rageUntil = t + 0.19;
            V.flareAt = t;
          }
          if (newParry) V.pressAt = ent.parryPressAt;
          const kill = ent.vflKill && ent.vflKill !== V.kill;
          const flourish = cleanParry || kill || (sheathe && sheathe !== V.sheathe);
          if (flourish) {
            V.smirkUntil = t + (st === 'strain' ? 1.18 : 0.64);
            V.smirkSide = cleanParry ? (ent.parrySide ? -1 : 1) : -V.smirkSide;
          }
          V.parryAt = ent.lastParryAt; V.kill = ent.vflKill; V.sheathe = sheathe; V.beat = ent.beat;

          if (hurt || enteringHurt) {
            V.cleanParryAt = -Infinity;
            V.recoverUntil = t + 1.04;
            V.flinchSide = V.rand(0, 1) < 0.5 ? -1 : 1;
            V.smirkUntil = V.rageUntil = -9;
          }
          const alertTarget = t < V.alertUntil + 0.55 && V.alertTarget?.alive ? V.alertTarget : null;
          if (ex === 'calm' || ex === 'focus') {
            if (t < V.alertUntil) ex = 'alert';
            else if (t < V.smirkUntil) ex = 'smirk';
            else if (alertTarget || t < V.recoverUntil) ex = 'focus';
          }
          if (t < V.rageUntil && ex !== 'dead' && ex !== 'shock' && ex !== 'hurt' && ex !== 'dark') ex = 'rage';
          if (forced === 'counter') ex = 'rage';
          else if (Object.hasOwn(HeroFigure.VEE_EYES, forced)) ex = forced;
          // A comic cut-in from the same hit or kill would hide the combat lids.
          const comic = ent.manpu?.name;
          if (comic && typeof Manpu !== 'undefined' && (ex === 'hurt' || ex === 'shock' || ex === 'rage' || ex === 'sweat' || ex === 'comedic'
            || (ex === 'smirk' && comic === 'star'))) Manpu.end(ent);
          const entering = ex !== E.expr;
          const counterFlash = ex === 'rage' && (entering || newParry || newBeat?.kind === 'counter' || newBeat?.kind === 'catch');
          if (glintRequested || counterFlash) V.flareAt = t;
          if (ex === 'smirk' && (entering || flourish)) V.twinkleAt = t;
          if (entering || counterFlash || (ex === 'alert' && cue) || ((hurt || enteringHurt) && (ex === 'hurt' || ex === 'shock'))) {
            V.exprAt = t;
            V.scaleFrom.copy(V.scale);
          }
          // A mark gets one presentation window of its own. Eye changes and
          // single parries still happen immediately, even during cooldown.
          const mark = ex === 'comedic' ? 'sweat' : ex;
          const hitCue = hurt || enteringHurt;
          if (ex === 'dead') V.manpuName = null;
          else if (forced && entering && VEE_MANPU.cues[mark]) startVeeManpu(V, mark, t, true);
          else if (ex === 'shock' && hitCue) startVeeManpu(V, 'shock', t);
          else if (counterMark) startVeeManpu(V, 'rage', t);
          else if (ex === 'hurt' && hitCue) startVeeManpu(V, 'hurt', t);
          else if (manpuAlert) startVeeManpu(V, 'alert', t);
          else if (kill || cleanStreak) startVeeManpu(V, 'smirk', t);
          const age = t - V.exprAt;
          const pop = HeroFigure.VEE_EYE_POP[ex] || HeroFigure.VEE_EYE_POP.rest;
          if (age < 0.040) {
            const snap = sstep(0, 0.040, age);
            V.scale.set(lerp(V.scaleFrom.x, pop[0], snap), lerp(V.scaleFrom.y, pop[1], snap));
          } else {
            const tail = age - 0.040, spring = Math.exp(-tail * 17) * Math.cos(tail * 34);
            V.scale.set(lerp(pop[2], pop[0], spring), lerp(pop[3], pop[1], spring));
          }
          const T = HeroFigure.VEE_EYES[ex];
          const snap = ex === 'alert' || ex === 'shock' || ex === 'hurt' || ex === 'comedic' || ex === 'rage';
          const k = 1 - Math.exp(-dt * (snap ? 56 : ex === 'dark' ? 7 : 21));
          const sign = ex === 'comedic' ? V.flinchSide || 1 : ex === 'smirk' ? V.smirkSide : 1;
          for (let q = 0; q < T.length; q++) E.cur[q] = lerp(E.cur[q], q === 8 ? T[q] * sign : T[q], k);
          const morph = 1 - Math.exp(-dt * (snap ? 62 : 43));
          V.shape.set(lerp(V.shape.x, Number(ex === 'hurt'), morph), lerp(V.shape.y, Number(ex === 'shock'), morph),
            lerp(V.shape.z, Number(ex === 'comedic'), morph));
          V.sweat = lerp(V.sweat, Number(ex === 'sweat'), morph);

          const yaw = ent.yaw || 0, dy = Math.atan2(Math.sin(yaw - V.yaw), Math.cos(yaw - V.yaw));
          const headTurn = V.face.angleTo(_dz);
          V.yaw = yaw; V.face.copy(_dz);
          V.turn = V.turn * Math.exp(-dt * 9) + Math.max(Math.abs(dy), headTurn);
          V.turnLook = Math.abs(dy) > 0.025 ? clamp(dy * 2.6, -0.61, 0.61) : V.turnLook * Math.exp(-dt * 8);
          const turnBlink = V.turn > 0.85 && t - V.lastTurnBlink > 0.65;
          if (turnBlink) { V.lastTurnBlink = t; V.turn = 0; }

          const lookAt = ent.eyeAt || window.__eyeLook;
          const target = lookAt || alertTarget || (ent.hardLock?.alive ? ent.hardLock : nearby);
          const speed = Math.hypot(ent.vx || 0, ent.vz || 0), camera = R.camera.position;
          let gx = E.gzT[0], gy = E.gzT[1];
          if (target || speed > 1.4 || Math.abs(V.turnLook) > 0.055) {
            const v = E.vc;
            if (target) v.set(target.x - hc.x, (target.y || 0) + (lookAt ? 0 : 1.35) - hc.y, target.z - hc.z);
            else v.set(ent.vx || 0, 0, ent.vz || 0);
            const x = v.dot(_dx), y = v.dot(_dr), z = v.dot(_dz);
            gx = clamp(Math.atan2(x, Math.max(z, 0.05)) / 0.67, -1, 1) * 0.65;
            gy = clamp(Math.atan2(y, Math.hypot(x, z)) / 0.60, -1, 1) * 0.31;
            if (!target && Math.abs(V.turnLook) > 0.055) gx = V.turnLook;
            V.glanceAt = t + 0.27;
            V.idleLid = 0;
          } else if (t >= V.glanceAt) {
            const step = V.glanceStep++ % 4;
            const toCamera = E.vc.subVectors(camera, hc);
            if (step === 1 || (step === 3 && !ent.vGrip)) {
              const canMeet = toCamera.lengthSq() < 4 && toCamera.dot(_dz) > 0.1;
              gx = canMeet ? clamp(toCamera.dot(_dx) / toCamera.length(), -0.75, 0.75) * 0.64 : 0;
              gy = canMeet ? clamp(toCamera.dot(_dr) / toCamera.length(), -0.5, 0.5) * 0.29 : 0.035;
              V.glanceAt = t + V.rand(1.1, 2.2);
              V.idleLid = 0.031;
            } else if (step === 3) {
              // A quick look down to the hilt by her left hip.
              gx = 0.54; gy = -0.40; V.glanceAt = t + V.rand(0.45, 0.70);
              V.idleLid = -0.042;
            } else {
              // (2026-12-07: half again as far, so a glance reads on her pupil-less eyes)
              gx = V.glanceSide * (step === 0 ? 1 : -1) * V.rand(0.70, 0.92);
              gy = V.rand(-0.11, 0.15);
              V.glanceAt = t + V.rand(0.7, 1.3);
              V.idleLid = V.rand(-0.038, 0.012);
            }
          }
          V.lidBias = lerp(V.lidBias, V.idleLid, 1 - Math.exp(-dt * 13));
          const gazeAge = t - V.gazeAt, newTarget = target !== V.gazeTarget;
          if (newTarget || cue || (gazeAge >= V.gazeDur && Math.hypot(gx - E.gzT[0], gy - E.gzT[1]) > 0.07)) {
            V.gazeFrom[0] = E.gz[0]; V.gazeFrom[1] = E.gz[1];
            E.gzT[0] = gx; E.gzT[1] = gy;
            V.gazeAt = t; V.gazeDur = cue ? 0.034 : V.rand(0.045, 0.070); V.gazeTarget = target;
          } else if (target && gazeAge > V.gazeDur) {
            const track = 1 - Math.exp(-dt * 26);
            E.gzT[0] = lerp(E.gzT[0], gx, track); E.gzT[1] = lerp(E.gzT[1], gy, track);
          }
          // The eyes land quickly, overshoot by a few percent, then hold their fixation.
          const travel = clamp((t - V.gazeAt + dt * 0.5) / V.gazeDur, 0, 1);
          const settle = Ease.outCubic(travel) + Math.sin(Math.PI * travel) * travel * travel * 0.14;
          E.gz[0] = lerp(V.gazeFrom[0], E.gzT[0], settle);
          E.gz[1] = lerp(V.gazeFrom[1], E.gzT[1], settle);

          const blinkNow = ent === Player && window.__eyeBlinkNow === true;
          if (blinkNow) window.__eyeBlinkNow = false;
          const canBlink = ex !== 'rage' && ex !== 'shock' && ex !== 'alert' && ex !== 'dark' && ex !== 'dead';
          const reflex = hurt || enteringHurt;
          if (blinkNow || reflex || (canBlink && (turnBlink || t >= V.nextBlink))) {
            const natural = !reflex && !turnBlink && !blinkNow;
            V.blinkAt = t + (reflex && ex === 'shock' ? 0.045 : 0);
            V.flinch = reflex;
            V.blinkLead = reflex ? V.flinchSide : turnBlink ? Math.sign(V.turnLook) || 1 : -V.blinkLead;
            V.secondBlink = natural && !V.secondBlink && V.rand(0, 1) < 0.27;
            V.nextBlink = V.secondBlink ? t + 0.26 : t + V.rand(1.95, 4.45);
          }
          V.blink = V.blinkAmount(t - V.blinkAt);
        } else {
          if (Object.hasOwn(HeroFigure.EYES, forced)) ex = forced;
          const T = HeroFigure.EYES[ex], k = 1 - Math.exp(-dt * (ex === 'rage' || ex === 'hurt' || ex === 'shock' ? 30 : ex === 'dark' ? 5 : 12)); for (let q = 0; q < 5; q++) E.cur[q] += (T[q] - E.cur[q]) * k;
          // Clyde's eyes lead the look with the approved motion and blink.
          const L = ent.eyeAt || window.__eyeLook, tg = L || (ent.hardLock && ent.hardLock.alive ? ent.hardLock : nearby), sp = Math.hypot(ent.vx || 0, ent.vz || 0);
          let tx = 0, ty = 0, tz = 0, has = false;
          if (tg) { tx = tg.x - hc.x; ty = (tg.y || 0) + (L ? 0 : 1.2) - hc.y; tz = tg.z - hc.z; has = true; } else if (sp > 2) { tx = ent.vx; tz = ent.vz; has = true; }
          if (has) { const lx = tx * _dx.x + ty * _dx.y + tz * _dx.z, ly = tx * _dr.x + ty * _dr.y + tz * _dr.z, lz = tx * _dz.x + ty * _dz.y + tz * _dz.z; E.gzT[0] = clamp(Math.atan2(lx, Math.max(lz, 0.05)) / 0.7, -1, 1) * 0.5; E.gzT[1] = clamp(Math.atan2(ly, Math.hypot(lx, lz)) / 0.6, -1, 1) * 0.24; }
          else { E.glance -= dt; if (E.glance <= 0) { E.glance = 1.5 + crand() * 2.5; const g = crand() < 0.6; E.gzT[0] = g ? (crand() * 2 - 1) * 0.22 : 0; E.gzT[1] = g ? (crand() * 2 - 1) * 0.06 : 0; } }
          const kg = 1 - Math.exp(-dt * 22); E.gz[0] += (E.gzT[0] - E.gz[0]) * kg; E.gz[1] += (E.gzT[1] - E.gz[1]) * kg;
          E.bl -= dt; if (E.bl <= 0 && ex !== 'rage' && ex !== 'shock' && ex !== 'dark' && ex !== 'dead') { E.bk = 0.13; E.bl = 2.2 + crand() * 3.6; } bf = E.bk > 0 ? 1 - Math.sin(Math.PI * (1 - E.bk / 0.13)) : 1; E.bk = Math.max(0, E.bk - dt);
        }
        E.expr = ex;
        const [eyeOpen, eyeTilt, lowerLift, intensity, eyeWidth, smile, brilliance, brow, asymmetry] = E.cur;
        const shake = ex === 'strain' ? Math.sin(E.t * 61) * 0.025 : !stylized && ex === 'shock' ? Math.sin(E.t * 73) * 0.04 : 0;
        const flick = ex === 'hurt' && !stylized ? 0.75 + 0.25 * Math.sin(E.t * 47) * Math.sin(E.t * 13) : 1;
        // (the world's light: a parry's dark dims them, never all the way out: the last light a figure carries; the picked look, Q175 closed)
        const I = intensity * flick * Math.max(FX.lit, 0.35); E.col.copy(E.white).multiplyScalar(I);
        E.fightK = accent;
        // (about two pixels tall wherever the camera is, and long: a head and a half across at the play camera's distance; quieter up close, where the shapes speak)
        const cd = R.camera.position.distanceTo(hc), ht = Math.max(0.005, cd * 0.0045), len = Math.max(0.16, cd * 0.04) * (0.7 + 0.3 * E.fightK);
        if (stylized) manpuFight = fight;
        // FB-1025, 2026-10-24: the approved close almond stays its true size; only a little brightness carries it at distance.
        for (const m of E.mm) { m.scale.setScalar(1); m.material.uniforms.uSize.value = 0.86; }
        for (const sp of E.st) { sp.visible = E.fightK > 0.02; sp.material.color.copy(E.col).multiplyScalar(1.1 * E.fightK * bf * clamp((cd - 0.5) / 4, 0.3, 1)); sp.scale.set(len / (s * this.headS[0]), ht / (s * this.headS[1]), 1); }
        const EK = HEAD_SHEET[this.headKey].eye; // (the almond of the user's eye panel, taller and tilted up at the outer corner; at the old height they read as slits at 2 m)
        for (const [i, mt] of E.m.entries()) {
          const U = mt.uniforms;
          U.uOpen.value = Math.max(0, (eyeOpen + shake) * (stylized ? 1 : bf)) * EK[0];
          U.uTilt.value = eyeTilt + EK[1]; U.uLow.value = lowerLift; U.uW.value = eyeWidth * EK[2];
          U.uShift.value.set(E.gz[0] + (!stylized && ex === 'shock' ? shake : 0), E.gz[1]);
          U.uCol.value.copy(E.col).multiplyScalar(lerp(1, 1.18, sstep(2, 8, cd)));
          if (stylized) {
            const V = E.vee, life = ex === 'calm' || ex === 'smirk' ? 1 : 0, t = E.t;
            const breath = (ent.breathV ?? Math.sin(E.t * 1.5) * 0.8) * life;
            const side = U.uSide.value, leading = side === V.blinkLead;
            const blinkAge = E.t - V.blinkAt - (leading || !V.flinch ? 0 : 0.019); // (2026-12-07: a natural blink shuts and opens both lids on the same frame)
            const blink = V.blinkAmount(blinkAge), asym = side * asymmetry;
            const flashAge = t - V.flareAt;
            const streak = sstep(-0.015, 0.040, flashAge) * (1 - sstep(0.075, 0.34, flashAge));
            const expressionAge = t - V.exprAt;
            const lightPulse = (ex === 'alert' || ex === 'smirk' ? 0.34 : 0) * (1 - sstep(0.025, 0.21, expressionAge));
            const chargePulse = ex === 'strain' ? 0.5 + 0.5 * Math.sin(expressionAge * 26) : 0;
            const recoil = ex === 'hurt' || ex === 'comedic' ? Math.exp(-expressionAge * 14) * Math.sin(expressionAge * 74) : 0;
            const bounce = ex === 'smirk' ? Math.exp(-expressionAge * 13) * Math.sin(expressionAge * 33) * 0.3 : 0; // (2026-12-07: a cold smirk barely hops)
            const impact = ex === 'hurt' ? Math.exp(-expressionAge * 11) * Math.sin(expressionAge * 91 + side * 0.4) : 0;
            const clench = side === (V.flinchSide || 1);
            U.uBlink.value = blink * (V.flinch ? (leading ? 0.84 : 0.55) : 1);
            U.uOpen.value = Math.max(0, U.uOpen.value + (breath * 0.013 + V.lidBias) * life);
            U.uTilt.value += asym * 0.11 - 0.025 * breath * life;
            U.uSmile.value = smile;
            U.uBrilliance.value = brilliance + lightPulse + chargePulse * 0.34;
            U.uBrow.value = brow;
            U.uHurt.value = V.shape.x;
            U.uShock.value = V.shape.y;
            U.uComedic.value = V.shape.z;
            U.uSweat.value = V.sweat;
            U.uClench.value = Number(clench);
            U.uAsym.value = asym;
            U.uScale.value.set(V.scale.x, V.scale.y);
            U.uOffset.value.set(recoil * (V.flinchSide || 1) * 0.12, bounce * 0.14 - recoil * 0.09 + impact * (clench ? 0.025 : 0.078) - 0.2 * V.shape.x - 0.08 * V.shape.z); // (the hurt and comic shapes a touch lower, clear of the bangs' middle tip since the 2026-12-06 face)
            const tremor = ex === 'shock' ? Math.exp(-expressionAge * 16) : 0;
            U.uJitter.value.set(Math.sin(expressionAge * 97 + side * 0.61) * 0.068 * tremor,
              Math.sin(expressionAge * 117 + side) * 0.056 * tremor);
            U.uAlert.value = ex === 'alert' ? sstep(0, 0.033, expressionAge) * (1 - sstep(0.049, 0.18, expressionAge)) * 0.62 : 0;
            U.uStrain.value = chargePulse;
            U.uFlare.value = ex === 'dead' ? 0 : (streak + (ex === 'rage' ? 0.24 : 0) + (ent.vEyeGlow || 0)) * (1 - U.uBlink.value); // (vEyeGlow: her coil's, veemove.js SHEETS.cjump)

            const accent = V.accents[i], fx = accent.material.uniforms, twinkleAge = t - V.twinkleAt;
            const faceView = sstep(0.05, 0.42, E.vc.subVectors(R.camera.position, hc).normalize().dot(_dz));
            fx.uSlash.value = ex === 'rage' ? faceView * (streak * 0.89 + 0.22) : 0;
            fx.uTwinkle.value = ex === 'smirk' && side === V.smirkSide
              ? faceView * sstep(0, 0.062, twinkleAge) * (1 - sstep(0.082, 0.34, twinkleAge)) : 0;
            accent.visible = Math.max(fx.uSlash.value, fx.uTwinkle.value) > 0.005;
          }
        }
        // the glint: on the eye nearer the camera, out in 0.06 s to its size, a quarter turn, gone by a third of a second; a few pixels at least
        if (E.glint) {
          if (E.glT > 0) { if (E.glT >= 0.339) E.glEye = E.mm[0].getWorldPosition(E.va).distanceTo(R.camera.position) < E.mm[1].getWorldPosition(E.vb).distanceTo(R.camera.position) ? 0 : 1;
            const f = 1 - E.glT / 0.34, a = f < 0.18 ? f / 0.18 : 1 - (f - 0.18) / 0.82, G = E.glint, sz = Math.max(0.11, cd * 0.045) * a * a, m = E.mm[E.glEye];
            G.visible = true; G.position.copy(m.position).add(E.vc.set(0, 0, 0.012)); G.material.rotation = f * 0.8; G.material.color.copy(E.white).multiplyScalar(1.6 * a); G.scale.set(sz / (s * this.headS[0]), sz / (s * this.headS[1]), 1); E.glT -= dt; }
          else E.glint.visible = false;
        }
        // the trails: at speed during the same bounded accent, each eye's last points as a ribbon facing the camera, thin at the tail
        if (!stylized || E.tr.length) { const lh = E.lh || (E.lh = new V3().copy(hc)), v = lh.distanceTo(hc) / Math.max(dt, 1e-4); lh.copy(hc);
          E.tk = stylized ? clamp01(ent.vEyeTrail || 0) : accent * clamp((v - 4.5) / 5, 0, 1); this.headM.updateMatrixWorld(true); // (Vee: only when a cue asks, ent.vEyeTrail: veemove.js SHEETS)
          const life = stylized ? 0.12 : 0.2, cam = R.camera.position, w0 = stylized ? Math.max(0.012, cd * 0.0032) : Math.max(0.022, cd * 0.005) * E.cur[0] * 2;
          for (let i = 0; i < 2; i++) { const Tr = E.tr[i], NT = Tr.NT, p = Tr.p, tt = Tr.t; E.mm[i].getWorldPosition(E.va);
            for (let q = NT - 1; q > 0; q--) { p[q * 3] = p[q * 3 - 3]; p[q * 3 + 1] = p[q * 3 - 2]; p[q * 3 + 2] = p[q * 3 - 1]; tt[q] = tt[q - 1]; } p[0] = E.va.x; p[1] = E.va.y; p[2] = E.va.z; tt[0] = now;
            Tr.m.visible = E.tk > 0.01 && !!R.camera; if (!Tr.m.visible) continue;
            const P = Tr.m.geometry.attributes.position.array, C = Tr.m.geometry.attributes.color.array;
            for (let q = 0; q < NT; q++) { const age = now - tt[q], f = clamp(age / life, 0, 1), j = Math.min(q, NT - 2), o = q * 6;
              E.vb.set(p[j * 3] - p[j * 3 + 3], p[j * 3 + 1] - p[j * 3 + 4], p[j * 3 + 2] - p[j * 3 + 5]); E.vc.set(cam.x - p[q * 3], cam.y - p[q * 3 + 1], cam.z - p[q * 3 + 2]); E.vb.cross(E.vc); const bl = E.vb.length(), w = age > life ? 0 : w0 * (1 - f) / Math.max(bl, 1e-6);
              if (bl < 1e-6) E.vb.set(0, 1, 0).multiplyScalar(w0 * (1 - f)); else E.vb.multiplyScalar(w);
              P[o] = p[q * 3] + E.vb.x; P[o + 1] = p[q * 3 + 1] + E.vb.y; P[o + 2] = p[q * 3 + 2] + E.vb.z; P[o + 3] = p[q * 3] - E.vb.x; P[o + 4] = p[q * 3 + 1] - E.vb.y; P[o + 5] = p[q * 3 + 2] - E.vb.z;
              const c = age > life ? 0 : E.tk * (1 - f) ** 1.5 * 0.9, cr = stylized ? 1 : E.col.r, cg = stylized ? 1 : E.col.g, cb = stylized ? 1 : E.col.b; C[o] = C[o + 3] = cr * c; C[o + 1] = C[o + 4] = cg * c; C[o + 2] = C[o + 5] = cb * c; }
            Tr.m.geometry.attributes.position.needsUpdate = true; Tr.m.geometry.attributes.color.needsUpdate = true; } }
      } }
    if (!rigHid) { // (not under the rigged model) the clumps' ends lag the head and swing back (a spring in the head's own frame; the roots stay on the scalp)
      const hp = this._hpos || (this._hpos = new V3().copy(hc)), hv = this._hv || (this._hv = new V3()); hv.subVectors(hc, hp).divideScalar(Math.max(dt, 1e-4)); hp.copy(hc); if (hv.lengthSq() > 900) hv.set(0, 0, 0);
      const W = this.hsw, tg = [-hv.dot(_dx) * 0.011, -hv.dot(_dr) * 0.008 - 0.004, -hv.dot(_dz) * 0.011], K = 110, Dm = 2 * Math.sqrt(K) * 0.28;
      for (let t = dt; t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); for (let q = 0; q < 3; q++) { W.v[q] += (K * (tg[q] - W.o[q]) - Dm * W.v[q]) * h; W.o[q] = clamp(W.o[q] + W.v[q] * h, -0.045, 0.045); } }
      const H = this.hairC, P = H.geo.attributes.position.array, B = H.base, Wt = H.w, ox = W.o[0] / s, oy = W.o[1] / s, oz = W.o[2] / s;
      // (Clyde's points, 2026-10-06, the user: "a bit more physics I think, like if his hair could be just a bit more flowy, the points":
      // a spring of their own, looser, lagging further, and a flutter that grows with speed, each strand a step out of phase)
      let F2 = null;
      if (H.flow) {
        const W2 = this.hsw2 || (this.hsw2 = { o: [0, 0, 0], v: [0, 0, 0], t: 0 }), K2 = 40, D2 = 2 * Math.sqrt(K2) * 0.16;
        for (let t = dt; t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); for (let q = 0; q < 3; q++) { W2.v[q] += (K2 * (tg[q] * 1.8 - W2.o[q]) - D2 * W2.v[q]) * h; W2.o[q] = clamp(W2.o[q] + W2.v[q] * h, -0.1, 0.1); } }
        const sp = Math.min(12, hv.length()); W2.t += dt * (7 + 0.9 * sp); F2 = [W2.o[0] / s, W2.o[1] / s, W2.o[2] / s, (0.004 + 0.0018 * sp) / s, W2.t];
      }
      // (2026-12-09, the figure's CPU pass: a point with no weight and no flutter is written its base every frame, the same numbers; once
      // written, only the points that move are walked. Her shell's 86,572 points have none: it was 0.9 ms a frame and a 1 MB upload)
      if (H.moved && !H.act) { const a = []; for (let i = 0; i < Wt.length; i++) if (Wt[i] > 0.45 || H.fw[i] > 0) a.push(i); H.act = Int32Array.from(a); }
      if (H.act && (F2 || Math.abs(ox) + Math.abs(oy) + Math.abs(oz) > 1e-5 || H.moved)) {
        const A = H.act; for (let q = 0; q < A.length; q++) { const i = A[q], k = i * 3;
          const f = F2 ? H.fw[i] : 0;
          if (f > 0) { const wf = f ** 1.6, a = F2[3] * wf, ph = H.ph[i], tt = F2[4]; P[k] = B[k] + F2[0] * wf + Math.sin(tt + ph) * a; P[k + 1] = B[k + 1] + F2[1] * wf + Math.cos(tt * 0.7 + ph * 1.3) * a * 0.6; P[k + 2] = B[k + 2] + F2[2] * wf + Math.sin(tt * 0.5 + ph) * a * 0.4; continue; }
          const w = Wt[i] > 0.45 ? ((Wt[i] - 0.45) / 0.55) ** 2 : 0; P[k] = B[k] + ox * w; P[k + 1] = B[k + 1] + oy * w; P[k + 2] = B[k + 2] + oz * w;
        }
        if (A.length) H.geo.attributes.position.needsUpdate = true;
      } else if (Math.abs(ox) + Math.abs(oy) + Math.abs(oz) > 1e-5 || H.moved || F2) {
        for (let i = 0, k = 0; i < Wt.length; i++, k += 3) {
          const f = F2 ? H.fw[i] : 0;
          if (f > 0) { const wf = f ** 1.6, a = F2[3] * wf, ph = H.ph[i], tt = F2[4]; P[k] = B[k] + F2[0] * wf + Math.sin(tt + ph) * a; P[k + 1] = B[k + 1] + F2[1] * wf + Math.cos(tt * 0.7 + ph * 1.3) * a * 0.6; P[k + 2] = B[k + 2] + F2[2] * wf + Math.sin(tt * 0.5 + ph) * a * 0.4; continue; }
          const w = Wt[i] > 0.45 ? ((Wt[i] - 0.45) / 0.55) ** 2 : 0; P[k] = B[k] + ox * w; P[k + 1] = B[k + 1] + oy * w; P[k + 2] = B[k + 2] + oz * w;
        }
        H.geo.attributes.position.needsUpdate = true; H.moved = true;
      }
    }
    (this._hX || (this._hX = new V3())).copy(_dx); (this._hR || (this._hR = new V3())).copy(_dr); (this._hZ || (this._hZ = new V3())).copy(_dz); // (the head's frame, for the hair's strands below)
    if (this.tieM) { const ta = this.hairStyle && Array.isArray(this.hairStyle.tie) ? this.hairStyle.tie : [0.95, 0.5]; const hS = this.headS; this.tieM.position.copy(hc).addScaledVector(_dz, -b.headR * ta[0] * s * hS[2]).addScaledVector(_dr, b.headR * ta[1] * s * hS[1]); this.tieM.quaternion.copy(hq); } // (Pass 4: on the head as drawn (headS), as the strands' roots are: without it the tie sat off their anchor, a kink in profile) // (where the style ties it: the blade tail's high on the crown)
    // the hands: mitts along the forearm, the thumb on the inside
    for (const [i, el, ha, sd] of rigHid ? [] : [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      // (his suit's fists the reference's: big, as wide as the wrist they end and near the forearm's girth, 2026-10-06; at 0.6 of the
      // forearm they read as a doll's hands on the new club of a forearm)
      _da.subVectors(ha, el).normalize(); const h = this.hands[i], t = this.thumbs[i], big = look === DRESS.clyde ? 1.5 : 1, hl = look === DRESS.clyde ? 1.1 : 1;
      // (his suit, 2026-10-06, round 2: a hand holding nothing is open, its palm to the body and turned a little back, the thumb ahead, so
      // its back shows from the front as the reference's do; a gun in it, a fist. What it holds is read from the guns as the last frame left
      // them, clyde.js)
      const oh = this.openHands && this.openHands[i];
      if (oh) {
        // (a palm planted on a surface, ent.vPalm (Vee's speed vault, vee-air.js svPose): open, flattened and laid on it by its weight k,
        // fingers along f, the palm down; the wrist bends back to it from the forearm)
        const G = this.guns, he = look === DRESS.clyde, pv = !he && ent.vPalm && ent.vPalm[i], grip = he ? !!G && (i ? G.smgL.visible : G.pistol.visible || G.shotgun.visible || G.sniper.visible || G.smgR.visible || G.cannon.visible) : !(pv || veeRushHand(ent, i) || veeGestureHand(ent, i)); oh.visible = !grip; h.visible = t.visible = grip;
        if (!grip) { const want = he ? (ent.handPose ? ent.handPose[i] : 0.4) : pv ? -pv.k : 0, c = this.handC[i] += (want - this.handC[i]) * Math.min(1, dt * 18); if (this.handDrawn[i] === null || Math.abs(c - this.handDrawn[i]) > 0.02) { HAND_SHAPES.blend(oh.geometry, clamp(c, -1, 1)); this.handDrawn[i] = c; } } // (the fingers: ~55 ms to close or open)
        if (!grip) { _oh1.copy(J.cRt).multiplyScalar(-0.4 * sd).addScaledVector(J.cF, -1).addScaledVector(_du, -0.3); _oh1.addScaledVector(_da, -_oh1.dot(_da)); if (_oh1.lengthSq() < 1e-6) _oh1.copy(J.cF); _oh1.normalize(); _oh2.crossVectors(_da, _oh1); _ohm.makeBasis(_oh2, _da, _oh1); oh.quaternion.setFromRotationMatrix(_ohm); oh.position.copy(ha);
          if (pv) { _oh1.set(pv.fx, pv.fy, pv.fz).normalize(); _hang.set(0, -1, 0); _oh2.crossVectors(_oh1, _hang); _ohm.makeBasis(_oh2, _oh1, _hang); _ohq.setFromRotationMatrix(_ohm); oh.quaternion.slerp(_ohq, clamp01(pv.k)); } const hs = s * (he ? 1 : 0.74); oh.scale.set(sd * hs, hs, hs); continue; }
      }
      h.position.copy(ha).addScaledVector(_da, 0.03 * s * big * hl); h.quaternion.setFromUnitVectors(_du, _da); h.scale.set(0.026 * s * big, 0.04 * s * big * hl, 0.034 * s * big);
      _db.crossVectors(_da, J.cRt).normalize(); t.position.copy(ha).addScaledVector(_da, 0.02 * s).addScaledVector(J.cRt, -sd * 0.025 * s * big).addScaledVector(_db, 0.012 * s); t.quaternion.copy(h.quaternion); t.scale.set(0.012 * s * big, 0.028 * s * big, 0.013 * s * big);
    }
    // the ropes: the ponytail, the wrap's ends trailing from the back of the ankles, the drawstrings
    const wind = [World.wind * 2 - this.vel.x * 3, 0.6, -this.vel.z * 3], o = { gravity: 4.5, wind, drag: 0.08, flutter: 14 + spd * 2.4, time: tt, floor: ent.y + 0.02 };
    const wk = streakGlow(ent === Player ? Combat.streak : ent.net && ent.net.sk); // the streak's glow (his rig's screen; Vee's is her blade, player.js)
    { const x = this._sx0 || (this._sx0 = { J: { hpR: new V3(), hpL: new V3(), knR: new V3(), knL: new V3(), ftR: new V3(), ftL: new V3(), F: new V3(), Rt: new V3() } }); for (const k in x.J) x.J[k].copy(J[k]); x.o = o; x.wind = wind; x.dt = dt; x.s = s; x.spd = spd; x.tt = tt; } // (what the straps hang by: strapAt)
    // (a throw on the hair itself (Vee's brake bite, veemove.js: the one impulse that sets its own fade): each strand flung on along it, the
    // tips most, the strands staggered in strength so they fan in layers; the wind term alone never reached them)
    const kick = this.impA && this.impK !== 14 && this.impT < 0.045 ? this.impA : null, kickG = 32 * dt * dt, settle = this.impK !== 14 && this.impT >= 0.045 && this.impT < 0.6 ? (this.impT < 0.12 ? 0.12 : 0.22) : 0, hT = this.impA && this.impK !== 14 && this.impT >= 0.12, calmW = this.impK !== 14 && this.impT >= 0.045 && this.impT < 1.1 ? lerp(0, 1, sstep(0.7, 1.1, this.impT)) : 1; // (calmW: the stop's rise step carries the hips on ~2 m/s, and its wind held the back strands out level for a quarter second after she had stopped; it is eased off the hair until she stands)
    for (const r of rigHid ? [] : this.ropes) {
      const fresh = !r.ok; r.ok = true;
      if (settle && r.hair && r.a?.pts && !fresh) { const ia = this.impA, bx = (this.vel.x + (ia ? ia.x : 0)) * dt, bz = (this.vel.z + (ia ? ia.z : 0)) * dt; for (const q of r.a.pts) { q.px += (q.x - q.px - bx) * settle; q.pz += (q.z - q.pz - bz) * settle; } } // (then it falls back, not hung out on its own swing: its swing relative to her body damped, firmer from 0.4 s, so as her rise step carries her on the strands come with her and hang, never left trailing out level behind)
      if (kick && r.hair && r.a?.pts && !fresh) { const pts = r.a.pts, n = pts.length, kI = r.kI ??= (this._kN = (this._kN || 0) + 1), st = 0.65 + 0.7 * ((kI * 0.618) % 1), sd = ((kI * 0.382 + 0.5) % 1) - 0.5, h = Math.hypot(kick.x, kick.z) || 1;
        const lx = -kick.z / h * sd * 1.7, lz = kick.x / h * sd * 1.7, dr = 0.1 + 0.5 * ((kI * 0.7549) % 1); // (each strand its own strength, ±35%, and its own way off to the side: a fan, not a plank)
        const fr = r.sp && r.sp.front ? 0.5 : 1; // (the two front ribbons, held stiff off the tie: thrown at half, they bow down off her chin instead of standing out as two rods)
        for (let i = 1; i < n; i++) { const u = i / (n - 1), w = kickG * st * u * (1 - 0.7 * u) * 1.35 * fr, wd = kickG * st * u * u * (0.5 + dr) * (2 - fr); pts[i].px -= (kick.x + lx * h) * w; pts[i].pz -= (kick.z + lz * h) * w; pts[i].py += h * wd; } } // (the tips thrown less than straight-on and dropping most: each strand arcs, never pulled out to a rod)
      if (r.hair) { // (after a brake's throw the body's speed reads its impulse taken off it, the air it moved for the cloth (above): the hair has its own throw, so from 0.12 s on it reads her true speed, or it streams as at a sprint for half a second after she has stopped)
        const vS = this.vel, hv = hT ? (this._hv || (this._hv = new V3())).copy(vS).add(this.impA) : vS; this.vel = hv; const hs = hT ? Math.hypot(hv.x, hv.z) : spd, hw = hT ? [World.wind * 2 - hv.x * 3, 0.6, -hv.z * 3] : wind;
        const sp = r.sp, R0 = b.headR * s, fk = r.fk = (() => { const t = ent.onGround === false ? sstep(2, 7, -this.vel.y) : 0, f = r.fk || 0; return f + (t - f) * Math.min(1, dt * (t > f ? 12 : 5)); })(); // (fk: a fall's air rushing up past her, off the ground only: jumps round 3)
        if (sp) { const hS = this.headS, A = r.at || sp.at; _da.copy(hc).addScaledVector(this._hZ, -A[0] * R0 * hS[2]).addScaledVector(this._hR, A[1] * R0 * hS[1]).addScaledVector(this._hX, A[2] * R0 * hS[0]); } // (on the head as it's drawn, headS; r.at: set on the sheet skull, skullK)
        else _da.copy(hc).addScaledVector(_dz, -b.headR * 0.98 * s).addScaledVector(_dr, b.headR * 0.5 * s);
        if (fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) { r.a.reset(_da.x, _da.y, _da.z);
          if (sp && sp.front && sp.lift) { const L = sp.lift, d = (this._lift || (this._lift = new V3())).copy(this._hZ).multiplyScalar(-L[0]).addScaledVector(this._hR, L[1]).addScaledVector(this._hX, L[2]).normalize(), q = this._liftQ || (this._liftQ = new V3()), pts = r.a.pts; // (a front ribbon laid out down her front from the start: from one point it fell behind her shoulder and took seconds to swing round)
            for (let k = 1; k < pts.length; k++) { const f = Math.min(1, k / (sp.stiffN + 1)); q.copy(d).lerp(_DOWN, f * 0.9).addScaledVector(J.cF, 0.3 * f).normalize(); const p = pts[k], a = pts[k - 1]; p.x = p.px = a.x + q.x * sp.seg * s; p.y = p.py = a.y + q.y * sp.seg * s; p.z = p.pz = a.z + q.z * sp.seg * s; } }
          if (sp && sp.cape) { // Pre-lay Shion's back fall on frame 0, already in its A-line and its shingled tiers (capeLat, capeBack)
            const pts = r.a.pts, n = pts.length, K = r.g ? r.g.K : 0; if (r.g) this.shionPin(r, hc, s, K);
            const top = pts[K], rootLat = ((top.x - J.neck.x) * J.cRt.x + (top.z - J.neck.z) * J.cRt.z) / s;
            for (let k = K + 1; k < n; k++) { const p = pts[k], L = (k - K) * sp.seg, y = top.y - (k - K) * sp.seg * s * 0.97, v = clamp((y - J.hip.y) / (J.neck.y - J.hip.y), 0, 1);
              const mx = lerp(J.hip.x, J.neck.x, v), mz = lerp(J.hip.z, J.neck.z, v), wantLat = capeLat(sp.cape, rootLat, L) * s, wantBack = capeBack(sp.cape, L) * s;
              p.x = p.px = mx + J.cRt.x * wantLat - J.cF.x * wantBack; p.y = p.py = y; p.z = p.pz = mz + J.cRt.z * wantLat - J.cF.z * wantBack; } } }
        if (kick && r.a.pts) { const pts = r.a.pts, n = pts.length, dx = _da.x - pts[0].x, dy = _da.y - pts[0].y, dz = _da.z - pts[0].z; // (while thrown, the strands carried most of the head's own plunge: no snap back as it drops)
          for (let i = 1; i < n; i++) { const c = 0.85 * i / (n - 1); pts[i].x += dx * c; pts[i].y += dy * c; pts[i].z += dz * c; pts[i].px += dx * c; pts[i].py += dy * c; pts[i].pz += dz * c; } }
        const VPh = ent.vPull, pw = VPh ? this._pw || (this._pw = [0, 0, 0]) : null; if (VPh) { const qx = VPh.x - _da.x, qy = VPh.y - _da.y, qz = VPh.z - _da.z, ql = Math.hypot(qx, qy, qz) || 1; pw[0] = qx / ql * VPh.k * 2; pw[1] = qy / ql * VPh.k; pw[2] = qz / ql * VPh.k * 2; } // (her coil: each strand drawn down and in toward the floor point)
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: (sp && sp.front ? 12.5 : sp && sp.panel ? 17 : sp && sp.cable ? 11.5 : 8) * (1 + (VPh ? VPh.g : 0)), drag: sp && sp.panel ? 0.045 : sp && sp.cable ? 0.022 : o.drag, flutter: sp && sp.front ? 2 + hs * 0.5 : sp && sp.cable ? 2 + hs * 0.5 : 4 + hs * 0.8, wind: sp && sp.cable ? [hw[0] * (sp.panel ? 0.1 : 0.3) * calmW + (pw ? pw[0] : 0), 0.4 + (pw ? pw[1] : 0), hw[2] * (sp.panel ? 0.1 : 0.3) * calmW + (pw ? pw[2] : 0)] : [hw[0] * 0.8 * calmW + (pw ? pw[0] : 0), 1.2 + (pw ? pw[1] : 0), hw[2] * 0.8 * calmW + (pw ? pw[2] : 0)] }); // (v8: a sculpted plate heavier still in the run's wind: at 7 m/s v6's trailed ~60° off vertical, a flag) // (a cable heavy rubber: more weight, less drag (it damps the points' own speed, so more of it trails them further behind a moving root), flutter and run-wind, so a spin swings it and a sprint trails it at a slant, not flagged level like silk)
        if (sp && sp.lift) { // (a tie's lift: the root's first points drawn toward a curve that leaves the tie along the style's direction and bends down, held less and less, so the tail arcs out of it and falls; pushed straight out, it hung in a hook)
          const L = sp.lift, d = this._lift || (this._lift = new V3()), q = this._liftQ || (this._liftQ = new V3()), pts = r.a.pts, sideK = sp.flickFade ? Math.max(0.25, 1 - hs / (sp.flickFade * 1.4)) : 1; d.copy(this._hZ).multiplyScalar(-L[0]).addScaledVector(this._hR, L[1]).addScaledVector(this._hX, L[2] * sideK).normalize(); // (sideK: a styled sweep to one side lets go at speed, Pass 3)
          for (let i = 1; i <= sp.stiffN && i < pts.length; i++) { const p = pts[i], a = pts[i - 1], f = i / (sp.stiffN + 1), w = sp.stiff * (1 - f) * (1 - f) * (sp.front ? 1 - fk : 1); q.copy(d).lerp(_DOWN, f * 0.9).normalize(); p.x += (a.x + q.x * sp.seg - p.x) * w; p.y += (a.y + q.y * sp.seg - p.y) * w; p.z += (a.z + q.z * sp.seg - p.z) * w; }
        }
        if (sp && sp.flick) { // (the tips' curl, VEE_HAIR.blade: the last flickN points drawn along the style's direction (back off her, up), more toward the tip; a bias each frame, so it still swings)
          const F = sp.flick, d = this._flk || (this._flk = new V3()), pts = r.a.pts, n = pts.length; d.copy(this._hZ).multiplyScalar(-F[0]).addScaledVector(this._hR, F[1]).addScaledVector(this._hX, F[2]).normalize();
          for (let i = Math.max(1, n - sp.flickN); i < n; i++) { const p = pts[i], a = pts[i - 1], w = sp.flickW * (1 - (n - 1 - i) / sp.flickN) * (sp.flickFade ? Math.max(0, 1 - hs / sp.flickFade) : 1); p.x += (a.x + d.x * sp.seg - p.x) * w; p.y += (a.y + d.y * sp.seg - p.y) * w; p.z += (a.z + d.z * sp.seg - p.z) * w; }
        }
        if (sp && sp.cape) {
          // Shion's back fall, held in its shape (capeLat, capeBack): at a stand or a walk each point eased toward its place in the A-line and its
          // shingle tier (a bias each frame, capped, so it still swings); let go with speed (calm), so a sprint, a turn or a cut streams the
          // cables back and they settle into the stepped mantle again when she stops
          // (Seamless pass, 2026-12-01: rooted high on the crown, a cable's first hug[2] m lie on the back of the head (the skull hold below)
          // and the cape's pull only fades in past the nape (onK), so it never lifts a cable off the skull; its shape counts from where the
          // cables used to root (hug[3] down), so the A-line and the stepped hems stay where they were)
          // (single-mass pass, 2026-12-01: a guided cable's cape counts from its guide's end (K), where it leaves the head, and its shape eases
          // in from where that end lies (lat0, back0), so the line off the head runs on into the mantle without a kink)
          // (v8.2, the user: "the hairs still have a bend around the nape": a plate's calm never fell under 0.45, so at a full run its whole fall
          // was still drawn in toward its resting place behind her spine and glued to her nape. Now held at a stand and a walk, let go almost
          // entirely by a run, so a run, a turn or a jump streams the plates off the back of the skull)
          const pts = r.a.pts, n = pts.length, calm = sp.panel ? lerp(1, 0.06, sstep(2.0, 5.0, hs)) : Math.max(0.20, 1 - hs / 7.2), bvx = this.vel.x * dt, bvz = this.vel.z * dt, K = r.g ? r.g.K : 0;
          // (v8, the jump, from the RTX video: out of a 1.6 m jump her body falls faster than the plates' own gravity, and the whole fall rose
          // off her back and stood up over her head. Heavy sculpted plates move with her in the air: each one's rise or fall drawn toward her
          // body's while she is off the ground (vy: her own, so a jump's lift and its landing still swing it a little), and never above its nape)
          // (v8.2, the nape: v8.1 still drew a plate's free run past the skull (Kp..K) back onto the head's line every frame and clamped it
          // under it, so it hinged at the nape at a stand and at a run alike. Now that run is the rope's own, with a bending stiffness: each
          // point drawn toward the straight continuation of the two above it (a position-based bend: the correction its own speed, so a run's drag
          // can't fold it back at the occiput frame after frame), stiffest where it leaves the skull and
          // easing off down the plate, so the plates carry the occiput's tangent on and bend smoothly, never at a crease. The jump's guard
          // stays: off the ground each point falls with her, and none rises over a slope (~70° off vertical) down from the occiput (Kp))
          const gEnd = r.g ? this.shionGuideAt(r, hc, s, K, this._gEnd || (this._gEnd = new V3())) : null, Kp = r.g ? r.g.Kp : 0;
          const bvy = this.vel.y * dt, air = r.g ? (ent.onGround === false ? 0.85 : clamp01((Math.abs(this.vel.y) - 0.3) / 1.2) * 0.85) : clamp01((Math.abs(this.vel.y) - 0.6) / 2.5) * 0.3, capY = r.g ? pts[Kp].y : pts[0].y + 0.03 * s, ceilLo = ent.onGround === false ? 0.5 : 0.35; // (v8.2: a guided plate held to her rise and fall more firmly the whole time she is off the ground, so a jump never flags it out level; where its guard stops a point, its rise stops with it, so it never piles up there and folds)
          // (v8.2, the stream: with its resting shape let go at a run, a free plate lay over the balls of her leaning back and curled over
          // them. So at speed its place is a straight line off the occiput (Kp), trailing her travel at up to ~40° off plumb: a gentle pull in
          // her travel's own vertical plane only (the fan across her back is the lateral pull's), so it still swings, and streams clean; firmer off the
          // ground, where held to her fall it has no weight of its own against her speed and would flag out level)
          const sv = Math.hypot(this.vel.x, this.vel.z), sw = (1 - calm) * (ent.onGround === false ? 0.2 : 0.07) * (r.g ? 1 : 0) * calmW, sTh = 0.70 * sstep(1.5, 7, sv), sbx = sv > 0.05 ? -this.vel.x / sv : 0, sbz = sv > 0.05 ? -this.vel.z / sv : 0;
          const sH = Math.sin(sTh), sC = Math.cos(sTh), P0 = pts[Kp];
          const stream = (i, p) => { if (sw <= 0) return; const l = (i - Kp) * sp.seg * s, m = 0.012 * s;
            const oh = clamp(((P0.x + sbx * sH * l - p.x) * sbx + (P0.z + sbz * sH * l - p.z) * sbz) * sw, -m, m), oy = clamp((P0.y - sC * l - p.y) * sw, -m, m);
            p.x += sbx * oh; p.z += sbz * oh; p.y += oy; p.px += sbx * oh * 0.85; p.pz += sbz * oh * 0.85; p.py += oy * 0.85; };
          // (at a stand and a walk the bend is held firmer (two passes), so the run off the occiput keeps its tangent's line down to the
          // shoulder blades instead of sagging into the hollow of her neck and being pushed back out below it, an S)
          if (r.g) { this.shionPin(r, hc, s); const nB = Math.min(n, K + 8), wb0 = 0.5, its = 2;
            for (let it = 0; it < its; it++) for (let i = Kp + 1; i < nB; i++) { const p = pts[i], a = pts[i - 1], a2 = pts[i - 2], f = (i - Kp - 1) / (nB - Kp), w = wb0 * (1 - f);
              const ox = (2 * a.x - a2.x - p.x) * w, oy = (2 * a.y - a2.y - p.y) * w, oz = (2 * a.z - a2.z - p.z) * w;
              p.x += ox; p.y += oy; p.z += oz;
              if (it) continue;
              if (i > K) continue; stream(i, p); if (air > 0) { const vy = p.y - p.py; p.py = p.y - lerp(vy, bvy, air); }
              const cy = capY - shionCeil(i - Kp, ceilLo) * sp.seg * s; if (p.y > cy) { const vy = Math.min(0, p.y - p.py); p.y = cy; p.py = cy - vy; } } }
          const gtop = gEnd || pts[K], vT = clamp((gtop.y - J.hip.y) / (J.neck.y - J.hip.y), 0, 1), tdx = gtop.x - lerp(J.hip.x, J.neck.x, vT), tdz = gtop.z - lerp(J.hip.z, J.neck.z, vT);
          const rootLat = (tdx * J.cRt.x + tdz * J.cRt.z) / s, back0 = -(tdx * J.cF.x + tdz * J.cF.z) / s;
          // (v8.1, the nape, the user: "a constant bend inwards keeping the hair down right at her nape": the guide left the skull leaning
          // ~9° back and the cape's place for it, a flat 1 cm further out, dropped it plumb within 5 cm. Now its place carries on along the
          // guide's own lean where it lets go (tanL), easing to vertical over ~25 cm (arc), so the fall sweeps off the back of the head)
          // (v8.2: that ease still turned plumb within a few cm of the nape (a smoothstep, flat at its start, then the arc's 10 cm decay), a
          // kink seen side-on. Now its place is one exponential from where it lets go (back0, leaning tanL) out to its tier's depth (bInf, never
          // inside the line it leaves on): its lean only ever eases off from the occiput down, no S, no crease)
          let tanL = 0; if (r.g) { const gd = this._gtw || (this._gtw = new V3()); gd.copy(this._hX).multiplyScalar(r.g.gt.x * this.headS[0]).addScaledVector(this._hR, r.g.gt.y * this.headS[1]).addScaledVector(this._hZ, r.g.gt.z * this.headS[2]).normalize();
            tanL = clamp(-(gd.x * J.cF.x + gd.z * J.cF.z) / Math.max(0.3, -gd.y), 0, 0.36); }
          const bInf = Math.max(capeBack(sp.cape, 0.6), back0 + 0.045 * tanL + 0.004), Lc = clamp((bInf - back0) / Math.max(tanL, 0.04), 0.05, 0.3);
          const backAt = (L) => r.g ? bInf - (bInf - back0) * Math.exp(-L / Lc) + Math.min(0, capeBack(sp.cape, L) - capeBack(sp.cape, 0.6)) * sstep(0.05, 0.3, L) : capeBack(sp.cape, L);
          for (let i = K + 1; i < n; i++) {
            const p = pts[i], L = (i - K) * sp.seg, onK = 1, v = clamp((p.y - J.hip.y) / (J.neck.y - J.hip.y), 0, 1);
            const dx = p.x - lerp(J.hip.x, J.neck.x, v), dz = p.z - lerp(J.hip.z, J.neck.z, v);
            const lat = dx * J.cRt.x + dz * J.cRt.z, back = -(dx * J.cF.x + dz * J.cF.z);
            // (head +X is her left, the chest's cRt her right: capeLat's -fanX lands on sp.at[2]'s side, no crossover)
            const wantLat = capeLat(sp.cape, rootLat, L) * s, wantBack = backAt(L) * s;
            const dLat = clamp((wantLat - lat) * 0.28, -0.018 * s, 0.018 * s) * Math.max(calm, 0.4) * onK; // (v8.2: the fan held at a run too: across her back, not in toward it)
            const dBack = clamp((wantBack - back) * 0.24, -0.014 * s, 0.014 * s) * calm * onK;
            const ox = J.cRt.x * dLat - J.cF.x * dBack, oz = J.cRt.z * dLat - J.cF.z * dBack;
            p.x += ox; p.z += oz; p.px += ox * 0.85; p.pz += oz * 0.85; stream(i, p);
            // (the stop, 2026-12-01, from the RTX video: out of a sprint the trailing cables kept their speed as her body stopped and the whole fall
            // swung forward over her head for a third of a second. Heavy rubber in air: its speed forward of her body's bled off each frame (a
            // swing forward still shows, it never carries over), never ahead of the plane 5 cm behind her spine, never above its root)
            const rf = (p.x - p.px - bvx) * J.cF.x + (p.z - p.pz - bvz) * J.cF.z;
            if (rf > 0) { p.px += J.cF.x * rf * 0.24; p.pz += J.cF.z * rf * 0.24; }
            const bk = back + dBack;
            if (onK > 0.5 && bk < 0.05 * s) { const k = 0.05 * s - bk; p.x -= J.cF.x * k; p.z -= J.cF.z * k; p.px -= J.cF.x * k; p.pz -= J.cF.z * k; }
            if (air > 0) { const vy = p.y - p.py; p.py = p.y - lerp(vy, bvy, air); }
            const cy = r.g ? capY - shionCeil(i - Kp, ceilLo) * sp.seg * s : capY; if (p.y > cy) { if (r.g) { const vy = Math.min(0, p.y - p.py); p.y = cy; p.py = cy - vy; } else { p.py += cy - p.y; p.y = cy; } } // (v8.1: a slope, ~70° off vertical at most, not a level shelf a streaming plate folded over; v8.2: from the occiput, graded: shionCeil)
          }
        }
        if (sp && sp.cling) {
          const pts = r.a.pts, k = sp.cling * s * Math.max(0, 1 - hs / 5);
          { const capY = pts[0].y - 0.01 * s, bvy = this.vel.y * dt, air = clamp01((Math.abs(this.vel.y) - 0.6) / 2.5) * 0.3; // (v8: a chest ribbon, as the back plates, falls with her in a jump and never rises over its root under the curtain)
            for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (air > 0) { const vy = p.y - p.py; p.py = p.y - lerp(vy, bvy, air * (1 - fk)); } if (p.y > capY + fk * s) { p.py += capY + fk * s - p.y; p.y = capY + fk * s; } } }
          const sideSign = Math.sign(sp.at[2]) || 1;
          // The head basis points left and the chest basis points right.
          const chestSide = -sideSign;
          for (let i = sp.stiffN || 1; i < pts.length; i++) {
            const p = pts[i], v = clamp((p.y - J.hip.y) / (J.neck.y - J.hip.y), 0, 1);
            const dx = p.x - lerp(J.hip.x, J.neck.x, v), dz = p.z - lerp(J.hip.z, J.neck.z, v);
            const f = dx * J.cF.x + dz * J.cF.z, sd = dx * J.cRt.x + dz * J.cRt.z;
            const across = sd * chestSide;
            const lane = sp.clingX || [0.05, 0.075], side = chestSide * clamp((across - clamp(across, lane[0] * s, lane[1] * s)) * 0.3, -k, k); // (clingX: the lane across her chest it is held in, metres from her middle)
            // (clingF, 2026-12-01: below the collarbones held at least that far ahead of her middle, so a heavy cable never rolls back off the
            // shoulder ball and hangs behind her (the probe: one at 4.5 cm behind her spine); a positional push, its speed kept, eased at a sprint)
            const keep = sp.clingF ? -clamp((sp.clingF * s - f) * 0.35, 0, 0.012 * s) * sstep(1, 0.86, v) * Math.max(0.35, 1 - hs / 8) : 0;
            const pull = clamp(f * 0.04, 0, k) + keep;
            const x = (J.cF.x * pull + J.cRt.x * side) * (1 - fk), z = (J.cF.z * pull + J.cRt.z * side) * (1 - fk);
            p.x -= x; p.z -= z; p.px -= x; p.pz -= z;
          }
        }
        if (sp) this.hairCollide(r.a.pts, hc, J, s, 1, !!sp.jaw || !!r.g, !!sp.front);
        if (sp && (sp.jaw || r.g) && this.skullFn) { // (v8: a chest ribbon held off the face by the sheet skull itself (jaw of its radius) from its root down
          // past the chin, not by the head's collision ball, which reaches 2 cm past her narrow jaw and stood the ribbons out through the curtains)
          // (v8.2, a guided back plate too, from just past where it leaves the skull (Kp): the ball bulges past the skull's underside behind,
          // so a plate leaving the occiput was shoved straight out by it the moment her head tipped forward (a run, a jump): a hinge right
          // there. Held off the skull itself, it lies on over the nape)
          const pts = r.a.pts, hS = this.headS, X0 = this._hX, Y0 = this._hR, Z0 = this._hZ, sk = this._skq || (this._skq = new V3()), jw = sp.jaw || 1.03;
          for (let i = r.g ? r.g.Kp + 1 : 1; i < pts.length; i++) { const p = pts[i], dx = p.x - hc.x, dy = p.y - hc.y, dz = p.z - hc.z;
            const lx = (dx * X0.x + dy * X0.y + dz * X0.z) / (hS[0] * s), ly = (dx * Y0.x + dy * Y0.y + dz * Y0.z) / (hS[1] * s), lz = (dx * Z0.x + dy * Z0.y + dz * Z0.z) / (hS[2] * s), l = Math.hypot(lx, ly, lz);
            if (l < 1e-6) continue; const th = Math.acos(clamp(ly / l, -1, 1)); if (th > 2.75) continue;
            const want = jw * this.skullFn(th, Math.atan2(lx, lz), sk).length(); if (l >= want) continue;
            const k = want / l - 1, ox = (X0.x * lx * hS[0] + Y0.x * ly * hS[1] + Z0.x * lz * hS[2]) * s * k, oy = (X0.y * lx * hS[0] + Y0.y * ly * hS[1] + Z0.y * lz * hS[2]) * s * k, oz = (X0.z * lx * hS[0] + Y0.z * ly * hS[1] + Z0.z * lz * hS[2]) * s * k;
            p.x += ox; p.y += oy; p.z += oz; p.px += ox; p.py += oy; p.pz += oz; }
        }
        if (sp && sp.hug && this.skullFn) { // (the back cables on the back of the head, 2026-12-01: each point above the nape held out of the
          // sheet skull itself at hug[0] of its radius (the collision ball sits inside the skull's bulge behind), so from the crown's edge down
          // each cable lies on the head as the hair of it, not inside it, and falls free where the skull curves in under it)
          const pts = r.a.pts, hS = this.headS, X0 = this._hX, Y0 = this._hR, Z0 = this._hZ, sk = this._skq || (this._skq = new V3()), hth = r.hth || (r.hth = new Float32Array(pts.length));
          for (let i = 0; i < pts.length; i++) { const p = pts[i], dx = p.x - hc.x, dy = p.y - hc.y, dz = p.z - hc.z;
            const lx = (dx * X0.x + dy * X0.y + dz * X0.z) / (hS[0] * s), ly = (dx * Y0.x + dy * Y0.y + dz * Y0.z) / (hS[1] * s), lz = (dx * Z0.x + dy * Z0.y + dz * Z0.z) / (hS[2] * s), l = Math.hypot(lx, ly, lz);
            if (l < 1e-6) continue; const th = Math.acos(clamp(ly / l, -1, 1)); hth[i] = th; if (i === 0 || th > 1.95) continue; // (hth: each point's angle from the crown, for its width)
            const want = sp.hug[0] * this.skullFn(th, Math.atan2(lx, lz), sk).length(); if (l >= want) continue;
            const k = want / l - 1, ox = (X0.x * lx * hS[0] + Y0.x * ly * hS[1] + Z0.x * lz * hS[2]) * s * k, oy = (X0.y * lx * hS[0] + Y0.y * ly * hS[1] + Z0.y * lz * hS[2]) * s * k, oz = (X0.z * lx * hS[0] + Y0.z * ly * hS[1] + Z0.z * lz * hS[2]) * s * k;
            p.x += ox; p.y += oy; p.z += oz; p.px += ox; p.py += oy; p.pz += oz; }
        }
        if (r.g) { this.shionPin(r, hc, s); // (single-mass pass: the line over the head held with it, and the first free points eased on along
          // its direction where it lets go (a bias, less at speed), so the A-line runs straight off the back of the head before it swings)
          const pts = r.a.pts, K = r.g.Kp, d = this._gtw || (this._gtw = new V3()), w0 = 0.5 * Math.max(0.3, 1 - hs / 7);
          d.copy(this._hX).multiplyScalar(r.g.gt.x * this.headS[0]).addScaledVector(this._hR, r.g.gt.y * this.headS[1]).addScaledVector(this._hZ, r.g.gt.z * this.headS[2]).normalize();
          for (let i = K + 1; i <= K + 3 && i < pts.length; i++) { const p = pts[i], a = pts[i - 1], w = w0 * (1 - (i - K - 1) / 3); p.x += (a.x + d.x * sp.seg * s - p.x) * w; p.y += (a.y + d.y * sp.seg * s - p.y) * w; p.z += (a.z + d.z * sp.seg * s - p.z) * w; } }
        r.a.cap(1); // (hair keeps its length at any speed: 1.1 would let it give a tenth, the user: "ideally none. 110% is acceptable", 2026-10-07)
        if (r.cheek) {
          // Keep the swing within the right cheek's lane so it cannot sweep across the eye.
          const pts = r.a.pts, hS = this.headS, [back, up, side] = r.at;
          for (let i = 1; i < pts.length; i++) {
            // (round 3, 2026-12-03: the sheet's lock hangs in a long loose wave, out at the brow, in by the cheekbone, out again at the jaw, its
            // tip turned in; the lane was one plain bow hugging the face's edge. The wave grows down the lock, a centimetre and a half at its
            // widest, and the lane stands a finger clear of the cheek and ends below the jaw)
            const u = i / (pts.length - 1), arc = Math.sin(Math.PI * u), wv = Math.sin(TAU * 1.15 * u + 0.5) * Math.sqrt(u), p = pts[i];
            _da.copy(hc).addScaledVector(this._hX, (lerp(side, -.80, u) - .66 * arc - .20 * wv) * R0 * hS[0])
              .addScaledVector(this._hR, lerp(up, -.86, u) * R0 * hS[1])
              .addScaledVector(this._hZ, (lerp(-back, .67, u) + .12 * arc + .07 * Math.cos(TAU * 1.15 * u + 0.5) * u) * R0 * hS[2]);
            _db.set(p.x - _da.x, p.y - _da.y, p.z - _da.z);
            _da.add(_db.multiplyScalar(lerp(.30, .65, u)).clampLength(0, lerp(.003, .014, u) * s));
            p.px += _da.x - p.x; p.py += _da.y - p.y; p.pz += _da.z - p.z;
            p.x = _da.x; p.y = _da.y; p.z = _da.z;
          }
        }
        if (sp && sp.panel) { // (v8: last of all, after the collisions and the lengths, a back plate never rises over its nape nor a chest ribbon over its root)
          const pts = r.a.pts, K0 = r.g ? r.g.Kp : 0, capY = r.g ? pts[K0].y : pts[0].y - 0.01 * s + fk * s; // (a falling chest ribbon let up: fk, above)
          for (let i = K0 + 1; i < pts.length; i++) { const p = pts[i], cy = r.g ? capY - shionCeil(i - K0, ent.onGround === false ? 0.5 : 0.35) * sp.seg * s : capY; if (p.y > cy) { const vy = Math.min(0, p.y - p.py); p.y = cy; p.py = cy - vy; } }
          // (jumps round 3, Neon: in a fall the cap above laid a chest ribbon out level at its root and the chest's hold pushed it ahead, a 45-50
          // cm rod out of her face. Falling, the air rushes up past her: the ribbon is let up (fk, the cap raised) and drawn, last of all, toward a
          // line swept up and back off its root, ~50° behind plumb up and out past her ear, bowed (its first stretch still leaving the jaw
          // downward), a pull each frame by the fall's speed so it still swings; eased out over ~0.2 s on the landing, so it falls back and down)
          if (!r.g && fk > 0.01) { const sg = Math.sign(sp.at[2]) || 1, d = this._fkD || (this._fkD = new V3()), q = this._fkQ || (this._fkQ = new V3()), n = pts.length;
            d.copy(this._hR).multiplyScalar(0.48).addScaledVector(this._hZ, -0.86).addScaledVector(this._hX, 0.16 * sg).normalize(); q.copy(pts[0]);
            for (let i = 1; i < n; i++) { const u = i / (n - 1), p = pts[i], dir = _db.copy(_DOWN).multiplyScalar(Math.max(0, 1 - 3 * u)).addScaledVector(this._hX, 0.35 * sg * Math.max(0, 1 - 3 * u)).addScaledVector(d, Math.min(1, 3 * u)).normalize();
              q.addScaledVector(dir, sp.seg * s); const w = 0.45 * fk, ox = (q.x - p.x) * w, oy = (q.y - p.y) * w, oz = (q.z - p.z) * w; p.x += ox; p.y += oy; p.z += oz; p.px += ox * 0.9; p.py += oy * 0.9; p.pz += oz * 0.9; } } }
        if (r.tube) { // the strand's tube along the rope: full at the root, swelling a little, then tapering to its point
          const pts = r.a.pts, n = pts.length, tg = this._tg || (this._tg = new V3()), r0 = sp ? sp.r0 : 0.031, bu = sp ? sp.bulge : 0.017, tp = sp ? sp.taper : 1.5, tip = sp ? sp.tip : 0.003, fl = sp ? sp.flat : 0.72;
          // (wrap: its width round the head at its root, so a strand at the side lies flat on it; across the head, as the tail's, it stood out
          // from the temples as a fin)
          // Back cape strips lie cleanly across the curved back mantle (J.cRt rotated subtly by sp.cape[2]) so every wide flat face
          // and its subtle left/right outlines show boldly from behind & 3/4-back instead of turning edge-on.
          const wr = sp && sp.cape ? (this._wr || (this._wr = new V3())).copy(J.cRt).multiplyScalar(Math.cos(sp.cape[2])).addScaledVector(J.cF, Math.sin(sp.cape[2])).normalize()
            : sp && (sp.wrap || sp.twist) ? (this._wr || (this._wr = new V3())).subVectors(pts[0], hc).cross(this._hR).normalize() : this._hX;
          // (twist, 2026-12-01: the hime cut's front ribbons lie round the head at their root, flat beside the ear and jaw, and turn over their
          // first stretch (to u = twist) to lie across her chest; across the head from the root they stood off her cheeks as flaps)
          const tw = sp && sp.twist ? (this._twv || (this._twv = new V3())) : null, wr0 = tw ? (this._tw0 || (this._tw0 = new V3())).copy(wr).multiplyScalar(Math.sign(wr.dot(this._hZ)) || 1) : null;
          let support, lastT, seam, bindNormal;
          if (tw) {
            const chestStart = Math.ceil(((sp.twist0 || 0) + sp.twist) * (n - 1));
            support = chestRibbonSupport(pts, this._hcolF, sp.panel.w * s, chestStart);
            lastT = (this._ribbonT || (this._ribbonT = new V3())).copy(this._hR).negate();
            seam = (this._ribbonW || (this._ribbonW = new V3())).copy(wr0);
            bindNormal = (this._ribbonN || (this._ribbonN = new V3())).crossVectors(lastT, seam);
          }
          // (rollRun, 2026-12-01: the hime curtain's panels turn their faces up into the stream as she speeds up, fanned both ways, so a sprint
          // from the side shows a sheet of hair and not a few lines edge-on)
          // (roll, Pass 4: a tail blade's width turned about its own line from the head's side by that angle; all across the head (_hX), every
          // blade went edge-on from the side, and flipped flat as it swept sideways)
          const rl = sp ? (sp.roll || 0) + (sp.rollRun || 0) * clamp01(hs / 6) : 0, rc = Math.cos(rl), rs = Math.sin(rl), wq = this._wq || (this._wq = new V3());
          for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)]; tg.set(e.x - a.x, e.y - a.y, e.z - a.z).normalize();
            // (hug, 2026-12-01: on the back of the head a cable's width lies round the skull (its tangent there), turning to the cape's across
            // her back as it leaves the nape (hk), so high on the crown it lies flat on the head and never stands off it as a fin)
            const hk = sp && sp.hug ? sstep(sp.hug[2] - 0.02, sp.hug[2] + 0.06, i * sp.seg) : r.g ? sstep(r.g.L - 0.04, r.g.L + 0.08, i * sp.seg) : 1;
            // (twist0: a front cable held round the head past the jaw before it turns across her chest)
            if (tw) {
              // Carry the cheek's seam through the rope's bends. At a hairpin the half-turn is about the seam itself.
              if (!tg.lengthSq()) tg.copy(lastT);
              if (lastT.dot(tg) > -0.9999) swingTo(lastT, tg, seam, seam);
              seam.addScaledVector(tg, -tg.dot(seam)).normalize();
              lastT.copy(tg);
              const t0 = sp.twist0 || 0, k = support * sstep(t0, t0 + sp.twist, i / (n - 1));
              tw.copy(wr0).multiplyScalar(1 - k).addScaledVector(this._hX, k * Math.sign(sp.at[2])).normalize();
              Z.crossVectors(tg, seam);
              X.copy(seam).multiplyScalar(tw.dot(wr0)).addScaledVector(Z, tw.dot(bindNormal));
              // On the chest the styled face lies flat. Ease out its projection as it turns edge-on to the tangent.
              const flat = support * sstep(0, 0.7, X.dot(tw));
              X.lerp(tw, flat).addScaledVector(tg, -X.dot(tg)).normalize();
              Z.crossVectors(tg, X);
            } else if (hk < 1) { const hw = this._hwv || (this._hwv = new V3()); hw.subVectors(pts[i], hc).cross(this._hR); if (hw.dot(wr) < 0) hw.negate(); hw.normalize().multiplyScalar(1 - hk).addScaledVector(wr, hk); limbFrame(tg, hw, X, Z); }
            else limbFrame(tg, wr, X, Z);
            if (rl) { const c = hk < 1 ? Math.cos(rl * hk) : rc, sn = hk < 1 ? Math.sin(rl * hk) : rs; wq.copy(X); X.multiplyScalar(c).addScaledVector(Z, sn); Z.multiplyScalar(c).addScaledVector(wq, -sn); }
            const u = i / (n - 1);
            if (sp && sp.panel) { // (v8, a sculpted plate: PANEL_RING, cambered across; its width the guide's share of the head over it (gw),
              // its nape width below, widening through the shoulder blades to its hem (wN → wH); a ribbon its own width, narrower at its root and
              // toward its clamp. Its cut: its last cutD remapped so its end lies on the cut's line (cut: its outer corner that much higher; v: a
              // shallow V, the middle lowest), then a bevel ring and a closing one)
              const P = sp.panel, K = r.g ? r.g.K : -1, Lf = (i - K) * sp.seg, Lr = i * sp.seg, Ltot = (n - 1) * sp.seg;
              let w = r.g && i <= K ? r.g.gw[i] : P.ribbon ? P.w * lerp(sp.root ?? 1, 1, sstep(0, P.rootL, Lr)) * lerp(1, P.wEnd, sstep(Ltot - P.taperL, Ltot, Lr)) : lerp(P.wN, P.wH, sstep(0.03, 0.30, Lf));
              w *= s; const t = sp.thick * s, bv = Math.min(t * 0.5, w * 0.16), p = pts[i];
              // (its camber outward: off the head over it, off her spine (or her chest) below the neck)
              let ox, oy, oz; if (p.y > J.neck.y) { ox = p.x - hc.x; oy = p.y - hc.y; oz = p.z - hc.z; } else { const v = clamp((p.y - J.hip.y) / (J.neck.y - J.hip.y), 0, 1); ox = p.x - lerp(J.hip.x, J.neck.x, v); oy = 0; oz = p.z - lerp(J.hip.z, J.neck.z, v); }
              const cam = Math.min(P.camber * s, w * 0.08) * ((Z.x * ox + Z.y * oy + Z.z * oz) >= 0 ? 1 : -1);
              const dEnd = (n - 1 - i) * sp.seg * s, cutD = P.cutD * s, ck = P.cut && dEnd < cutD ? 1 - dEnd / cutD : 0, cutH = (f) => P.cut * s * (P.v ? Math.abs(f) : (f * P.out + 1) * 0.5);
              const ringAt = (k, wk, tk, along, cutK, fFix) => r.tube.ring(k, p, X, tg, Z, (th, j) => { const PR = PANEL_RING[j % PANEL_RING.length], f = PR[4];
                _LV[0] = PR[0] * wk + PR[1] * bv; _LV[2] = PR[2] * tk + PR[3] * bv + (f !== null && tk > 0 ? cam * (1 - f * f) * tk / t : 0); _LV[1] = along - (cutK ? cutH(fFix ?? (f === null ? Math.sign(PR[0]) : f)) * cutK : 0); return _LV; });
              ringAt(i, w, t, 0, ck);
              if (i === n - 1) { ringAt(n, w - bv, t - bv * 0.6, bv * 0.9, P.cut ? 1 : 0); ringAt(n + 1, 0, 0, bv * 0.9, P.cut ? 1 : 0, 0); }
              continue;
            }
            if (sp && sp.cable) { // (Shion's flat rubber cable, 2026-12-01: its width constant all the way down (flare: a touch wider toward the
              // clamp), never tapering to a point; a constant thickness; the chamfered section (CABLE_RING); a little narrower only at the root,
              // where it leaves the scalp (root); after its last point a bevel ring and a closing one, so its end is cut square)
              const w = r0 * (1 + (sp.flare || 0) * u) * (r.g ? (i <= r.g.K ? r.g.gw[i] : 1) : sp.hug ? lerp(sp.hug[1] * (r.hth ? clamp(Math.sin(r.hth[i]) / 0.985, 0.3, 1) : 1), 1, sstep(sp.hug[2] - 0.01, sp.hug[2] + 0.08, i * sp.seg)) : lerp(sp.root ?? 1, 1, sstep(0, 0.14, u))) * s, t = (sp.thick || 0.0045) * s, bv = Math.min(t * 0.45, w * 0.18), g = t * 0.05, xz = this._cxz || (this._cxz = [0, 0]);
              r.tube.ring(i, pts[i], X, tg, Z, (th, j) => { cableXZ(j, w, t, bv, g, xz); _LV[0] = xz[0]; _LV[1] = 0; _LV[2] = xz[1]; return _LV; });
              if (i === n - 1) for (const e of [1, 2]) r.tube.ring(n - 1 + e, pts[i], X, tg, Z, (th, j) => { cableXZ(j, e === 1 ? w - bv : 0, e === 1 ? t - bv * 0.6 : 0, bv, 0, xz); _LV[0] = xz[0]; _LV[1] = bv * 0.9; _LV[2] = xz[1]; return _LV; });
              continue;
            }
            const rr = ((r0 + bu * Math.sin(Math.min(1, u * 2.5) * Math.PI)) * (1 - Math.pow(u, tp)) + tip) * s;
            r.tube.ring(i, pts[i], X, tg, Z, (th) => { _LV[0] = Math.cos(th) * rr; _LV[1] = 0; _LV[2] = Math.sin(th) * rr * fl; return _LV; }); }
          r.tube.commit();
          if (r.clasp) { const a = pts[n - 2], e = pts[n - 1], m = this._clM || (this._clM = new THREE.Matrix4()), zz = this._clZ || (this._clZ = new V3()); tg.set(e.x - a.x, e.y - a.y, e.z - a.z).normalize(); limbFrame(tg, X, X, Z); zz.copy(Z).negate(); tg.negate(); zz.negate(); // (its own up along the strand back toward the root: the cuff's step hangs below)
            m.makeBasis(X, tg, zz); r.clasp.quaternion.setFromRotationMatrix(m); const ck = r.clasp.userData.k, h0 = sp && sp.panel && sp.panel.cut && !sp.panel.v ? sp.panel.cut * s * 0.5 : 0; r.clasp.position.set(e.x + tg.x * h0, e.y + tg.y * h0, e.z + tg.z * h0); r.clasp.scale.set(s * ck[0], s * ck[1], s * ck[2]); } // (on the cable's cut end: its collar grips the last few cm, its jaws hang below)
        } else { r.ra.update(r.a.pts); r.ra.mat.color.set(look.hair).multiplyScalar(FX.lit * 1.6); }
        this.vel = vS; continue;
      }
      if (r.band) { // her ribbon's ends: from the knot, kept off the head, neck and back (the hair's spheres), flat ribbons tapering to points
        const B = this.band; if (!B.at) continue; _da.copy(B.at).addScaledVector(J.cRt, r.band * 0.004 * s);
        if (fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) r.a.reset(_da.x, _da.y, _da.z);
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 7, drag: 0.07, flutter: 6 + spd * 1.6, time: tt + r.band * 0.9, wind: [wind[0] - J.F.x * 0.6, 0.5, wind[2] - J.F.z * 0.6] });
        this.hairCollide(r.a.pts, hc, J, s, 3, true); // (not the head's ball: it reaches down round the neck, and pushed the ends out sideways from the knot)
        r.a.cap(1); // (every rope on the outfits keeps its length too: her ribbon's ends were 1.6 times theirs at a sprint, Clyde's wrap ends 3.3, the user: "it's not just her hair, her scarf too", 2026-10-07)
        const pts = r.a.pts, n = pts.length, tg = this._tg || (this._tg = new V3());
        for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)]; tg.set(e.x - a.x, e.y - a.y, e.z - a.z).normalize(); limbFrame(tg, J.cRt, X, Z); const u = i / (n - 1), w = (0.008 * (1 - u ** 4) + 0.0008) * s;
          // The broad face rolls in the wind; a permanently horizontal strip disappears edge-on during her run.
          { const k = clamp01(spd / 5), roll = k * 1.05 + (0.04 + 0.16 * k) * Math.sin(tt * 6 - u * 5), c = Math.cos(roll), sn = Math.sin(roll); _db.copy(X); X.multiplyScalar(c).addScaledVector(Z, sn); Z.multiplyScalar(c).addScaledVector(_db, -sn); }
          r.tube.ring(i, pts[i], X, tg, Z, (th) => { _LV[0] = Math.cos(th) * w; _LV[1] = 0; _LV[2] = Math.sin(th) * (0.0008 * s); return _LV; }); }
        r.tube.commit(); continue;
      }
      if (r.strap) { r.fresh = fresh; (this._straps || (this._straps = [])).push(r); continue; } // (on the trousers as they lie once the body is done: strapAt, from bodyFinish)
      if (r.sash !== undefined) { // (look B) the sash's ends: from its knot on the front of the waist, a hand to his left, hanging over the trousers, a tassel on each
        const v = 0.174; torsoFrame(v); const q = xsec(v, -Math.PI / 2 + 0.28, 0.050); // (xsec's −π/2 is his front, π/2 his back)
        _da.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]);
        if (!r.sash) { const kz = this._kz || (this._kz = new V3()); _db.subVectors(_da, C).normalize(); this.sashKnot.position.copy(_da); this.sashKnot.quaternion.setFromUnitVectors(kz.set(0, 0, 1), _db); this.sashKnot.scale.setScalar(s); }
        _da.addScaledVector(_du, -0.014 * s).addScaledVector(J.Rt, (r.sash ? 0.012 : -0.011) * s);
        if (fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) r.a.reset(_da.x, _da.y, _da.z);
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, floor: -1e9, gravity: 15, drag: 0.16, flutter: 1 + spd * 0.35, time: tt + r.sash * 1.7, wind: [wind[0] * 0.22, 0, wind[2] * 0.22] });
        r.a.cap(1);
        const pts = r.a.pts, n = pts.length, X3 = this._sx || (this._sx = new Float32Array(3)), cp = this._sashCap || (this._sashCap = [new Float32Array(8), new Float32Array(8)]);
        cp[0].set([J.hpR.x, J.hpR.y, J.hpR.z, J.knR.x, J.knR.y, J.knR.z, 0.196 * s, 0.200 * s]); cp[1].set([J.hpL.x, J.hpL.y, J.hpL.z, J.knL.x, J.knL.y, J.knL.z, 0.196 * s, 0.200 * s]); // (over the skirt and trousers)
        for (let k = 1; k < n; k++) { const pt = pts[k]; X3[0] = pt.x; X3[1] = pt.y; X3[2] = pt.z; for (const c of cp) this.pushOut(X3, 0, c); const dx = X3[0] - pt.x, dy = X3[1] - pt.y, dz = X3[2] - pt.z; pt.x += dx; pt.y += dy; pt.z += dz; pt.px += dx; pt.py += dy; pt.pz += dz; }
        const tg = this._tg || (this._tg = new V3()), rf = this._tref || (this._tref = new V3()), w = 0.0195 * s;
        for (let k = 0; k < n; k++) { const a2 = pts[Math.max(0, k - 1)], e = pts[Math.min(n - 1, k + 1)]; tg.set(e.x - a2.x, e.y - a2.y, e.z - a2.z).normalize(); rf.copy(J.F); limbFrame(tg, rf, X, Z);
          r.tube.ring(k, pts[k], X, tg, Z, (th) => { const br = w * (1 + 0.17 * Math.sin(th * 3 + k * 1.5)); _LV[0] = Math.cos(th) * br; _LV[1] = 0; _LV[2] = Math.sin(th) * br; return _LV; }); }
        r.tube.commit();
        const e = pts[n - 1], e2 = pts[n - 2]; tg.set(e.x - e2.x, e.y - e2.y, e.z - e2.z).normalize(); r.tassel.position.set(e.x, e.y, e.z).addScaledVector(tg, 0.042 * s); r.tassel.quaternion.setFromUnitVectors(_du, _db.copy(tg).negate()); r.tassel.scale.setScalar(s);
        continue;
      }
      if (r.tail) { // his wraps' ends: two from a knot where each wrap finishes, on the outside of the ankle and of the wrist; flat, cut square, turning
        // a quarter down their length so they show from the front and the side
        const leg = r.tail[0] === 'l', R2 = r.tail.endsWith('R'), sg = R2 ? 1 : -1, ch = this.chains[r.tail], u = leg ? 0.88 : 0.95, at = ch.at(u * ch.L), Rt = leg ? J.Rt : J.cRt;
        const out = this._tout || (this._tout = new V3()); out.copy(Rt).multiplyScalar(sg).addScaledVector(at.t, -at.t.dot(Rt) * sg); if (out.lengthSq() < 0.05) out.copy(_du).addScaledVector(at.t, -at.t.y); out.normalize(); // (the limb's outside; a forearm pointing out sideways: its top)
        limbFrame(at.t, leg ? J.F : J.cF, X, Z); const rr = (this.limbR[r.tail](u, Math.atan2(out.dot(Z), out.dot(X))) + (leg ? 0.008 : 0.005)) * s;
        if (r.knot) { const kz = this._kz || (this._kz = new V3()); r.knot.position.copy(at.p).addScaledVector(out, rr); r.knot.quaternion.setFromUnitVectors(kz.set(0, 0, 1), out); r.knot.scale.set((leg ? 0.014 : 0.011) * s, (leg ? 0.012 : 0.009) * s, 0.0075 * s); }
        _da.copy(at.p).addScaledVector(out, rr + 0.005 * s).addScaledVector(at.t, (r.k ? 0.005 : -0.003) * s);
        if (fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) r.a.reset(_da.x, _da.y, _da.z);
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: leg ? 4 : 6, drag: 0.09, flutter: (leg ? 9 : 7) + spd * 2, time: tt + r.k * 0.8 + (R2 ? 0 : 2.1) + (leg ? 0 : 1.3), wind: [wind[0] - J.F.x * 0.8, 0.4, wind[2] - J.F.z * 0.8] });
        r.a.cap(1);
        const pts = r.a.pts, n = pts.length, tg = this._tg || (this._tg = new V3()), W0 = leg ? 0.022 : 0.016, rf = this._tref || (this._tref = new V3()), fw = leg ? J.F : J.cF;
        for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)]; tg.set(e.x - a.x, e.y - a.y, e.z - a.z).normalize(); const uu = i / (n - 1);
          rf.copy(fw).multiplyScalar(Math.cos(uu * 1.4)).addScaledVector(out, Math.sin(uu * 1.4)); limbFrame(tg, rf, X, Z); const w = W0 * (1 - 0.45 * uu ** 2) * s; // (a cloth strip's end, cut, not a point)
          r.tube.ring(i, pts[i], X, tg, Z, (th) => { _LV[0] = Math.cos(th) * w; _LV[1] = 0; _LV[2] = Math.sin(th) * w * 0.2; return _LV; }); }
        r.tube.commit(); continue;
      }
      if (r.cord) { torsoFrame(0.97); const q = xsec(0.97, Math.PI / 2 + r.cord * 0.35, 0.03); _da.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); if (fresh || Math.abs(r.a.pts[0].x - _da.x) > 2) r.a.reset(_da.x, _da.y, _da.z); r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 12, flutter: 2 }); r.a.cap(1); r.ra.update(r.a.pts); r.ra.mat.color.set(look.cloth.cord).multiplyScalar(FX.lit); continue; }
      const ft = r.side === 'R' ? J.ftR : J.ftL, kn = r.side === 'R' ? J.knR : J.knL; _da.subVectors(kn, ft).normalize();
      _db.copy(ft).addScaledVector(_da, 0.22 * s).addScaledVector(J.F, -0.055 * s); // the knot, at the top of the wraps behind
      if (fresh || Math.abs(r.a.pts[0].x - _db.x) + Math.abs(r.a.pts[0].z - _db.z) > 2) { r.a.reset(_db.x, _db.y, _db.z); r.b.reset(_db.x, _db.y, _db.z); }
      const ow = { ...o, gravity: 3.2, drag: 0.1, wind: [wind[0] - J.F.x * 0.9, 0.4, wind[2] - J.F.z * 0.9] }; // light cloth: it rests behind the heel at a stand (it splayed on the floor like claws) and streams on the move
      r.a.update(_db.x, _db.y, _db.z, dt, ow); r.b.update(_db.x, _db.y - 0.01, _db.z, dt, { ...ow, flutter: o.flutter * 1.3, time: tt + 0.7 }); r.a.cap(1); r.b.cap(1);
      r.ra.update(r.a.pts); r.rb.update(r.b.pts);
      for (const rb of [r.ra, r.rb]) rb.mat.color.set(look.cloth.wraps).multiplyScalar(FX.lit * 0.55); // dark cloth, like the rest of him (the user, 2026-10-04: "why are Clyde's shoe straps blue still")
    }
    if (manpuFight !== undefined) updateVeeManpu(this, manpuFight, s, dt);
    if (this.drapes) { // (look B) the torn panels: pinned round the waist under the rope, out of the legs
      const cp = this._drCap || (this._drCap = [new Float32Array(8), new Float32Array(8)]), v0 = 0.145;
      const po = this._drO || (this._drO = {}), push = this._drPush || (this._drPush = (X3, c) => this.pushOut(X3, 0, c)); const pw = po.wind || (po.wind = [0, 0, 0]); Object.assign(po, o, { gravity: 16, drag: 0.16, flutter: 0.6 + spd * 0.25, floor: -1e9, wind: pw }); pw[0] = o.wind[0] * 0.22; pw[1] = 0; pw[2] = o.wind[2] * 0.22; // (heavy cloth: the ropes' run-wind streamed the panels out level behind him like wings)
      for (const d of this.drapes) {
        // (over the trousers as they are now, each panel by where it hangs: the legs are deeper than wide, so a back panel's capsule stands
        // back with the seat and the blouse, a front one's forward at the blouse. One fat capsule for the seat threw the panels' side edges out as fins)
        // (round 2: the hakama's panels, deeper at the front than the sides and widest at the hem, so the skirt lies on them and hangs clear)
        const sb = Math.sin(d.th), bk = Math.max(0, sb) ** 2, fr = Math.max(0, -sb) ** 2, r = (0.146 + 0.004 * fr + d.off * 0.33 + 0.004 * d.over) * s, k = (0.178 + 0.012 * fr + 0.004 * bk + d.off * 0.33 + 0.006 * d.over) * s;
        const hs = -0.016 * bk * s, ks = 0, fx = J.F.x, fz = J.F.z;
        cp[0].set([J.hpR.x + fx * hs, J.hpR.y, J.hpR.z + fz * hs, J.knR.x + fx * ks, J.knR.y, J.knR.z + fz * ks, r, k]); cp[1].set([J.hpL.x + fx * hs, J.hpL.y, J.hpL.z + fz * hs, J.knL.x + fx * ks, J.knL.y, J.knL.z + fz * ks, r, k]);
        torsoFrame(v0);
        for (let c = 0; c < d.cols; c++) { const q = xsec(v0, d.th + d.half * (c / (d.cols - 1) * 2 - 1), (d.off + .008 * Math.cos(c * Math.PI / 2)) * s); d.pins[c].copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); }
        d.update(d.pins, dt, po, cp, push);
      }
    }
    if (this.screen) { // the rig's screen, on the back of his left wrist: a few pixels of amber light, brightening to gold-white with his parry streak
      const ch = this.chains.armL, at = ch.at(0.8 * ch.L); // it faces out from his side with the arm down, up when the forearm comes across his chest
      _da.copy(J.cRt).negate().addScaledVector(at.t, at.t.dot(J.cRt)).multiplyScalar(0.6); _db.copy(_du).addScaledVector(at.t, -at.t.y); _da.addScaledVector(_db, 0.8).normalize();
      _db.crossVectors(_da, at.t).normalize(); _m4.makeBasis(_db, _da, at.t); this.screen.quaternion.setFromRotationMatrix(_m4);
      this.screen.position.copy(at.p).addScaledVector(_da, 0.071 * s); this.screen.scale.setScalar(s);
      this.screen.material.color.set('#8a4e16').lerp(_cg.set('#ffe0a0'), wk).multiplyScalar(FX.lit * (0.7 + 0.9 * wk));
    }
    if (!HeroFigure.pending.has(this)) this.bodyFinish();
  }
}
// the leg's own radius down a trouser leg (u 0 the hip, 1 the ankle): the cloth's capsules' (clothCaps: thigh, knee, calf, ankle)
const legMin = (u, r) => u < 0.5 ? lerp(r.th * 1.22, r.sh * 0.86, u / 0.5) : u < 0.65 ? lerp(r.sh * 0.86, r.sh * 1.12, (u - 0.5) / 0.15) : lerp(r.sh * 1.12, r.sh * 0.5, (u - 0.65) / 0.35);
const _cg = new THREE.Color(), _oh1 = new V3(), _oh2 = new V3(), _ohm = new THREE.Matrix4(), _hang = new V3(), _ohq = new THREE.Quaternion();
