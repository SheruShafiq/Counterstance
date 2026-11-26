// ─── Counterstance · a whole model worn on a hero's own rig (2026-11-25) ───────────────────────────────────────────────────────────────
// A generated model (the user's Meshy 2 Clyde: one fused mesh, no bones) is what is seen; the hero's figure is what moves it. The figure
// already carries a skin on rings of frames along the torso and each limb (dress.js Skin, kernels.js skin) and rigid parts placed from the
// joints (the head, the hands, the boots). Every vertex of the model is tied to those same frames, so each pose, clip and squash the rig
// makes moves the model with no bones of its own. The figure's own body and clothes are still made each frame, and not drawn.
//   ?cmodel=1 (the user, 2026-11-25: "the actual in game him moving around the playground"): Clyde wears models/clyde_m2.skin wherever
//   he is a HeroFigure, on WebGPU and WebGL; kept across reloads (localStorage), ?cmodel=0 takes it off. Off, this file changes nothing.
//   His look is held at A while it is on: the file is bound to that body's frames.
// The bind is made once, off line (dev/tools/model-proof.mjs bake=): ModelSkin.bind stands the model (straight, arms out) on the rig stood
// the same way and gives each vertex the frames of the figure's skin nearest it (its own side's limb only), the head, hands and boots
// taking over across a short band, smoothed over the model's surface; ModelSkin.pack writes it in the figure's own space, so one file
// serves every figure with that body, anywhere. Each frame (ModelWear.update, after the figure's body is finished): every frame's move
// since the bind as a dual quaternion, blended per vertex (the skin kernel's own math), normals turned with it.
// First version: the cloth and the hair are rigid on the body (no simulation yet), the eyes are the model's painted ones, the skinning
// is on the CPU.
'use strict';

const ModelSkin = {
  // a .body file (dev/tools/blender/bake-body.py): the model as Blender left it
  parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'CSB1') throw new Error('not a CSB1 body');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true); let o = 12;
    const take = (C, n) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return a; };
    return { nv, ni, pos: take(Float32Array, nv * 3), nor: take(Float32Array, nv * 3), uv: take(Float32Array, nv * 2), weld: take(Uint32Array, nv), idx: take(Uint32Array, ni) };
  },
  // the figure's rigid parts a model's head, hands and boots ride on, in the order a bind keeps them
  rigid(fig, J, s = 1) {
    const v = new THREE.Vector3(), near = (J0) => { let best = null, bd = 0.2; fig.dress.traverse((o) => { if (!o.isMesh || o.isModelWear || o.geometry.attributes.position.count < 200) return; o.updateWorldMatrix(true, false); const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(J0); if (d < bd) { bd = d; best = o; } }); return best; };
    return [fig.headM, ...ModelSkin.hands(fig, J, s), near(J.ftR) || fig.footR, near(J.ftL) || fig.footL];
  },
  // A hand's frame, from the joints alone: at the wrist, along the forearm, its palm turned by the chest's frame (the open hand's own law,
  // dress.js), whichever hand the figure draws there. (The model's hands rode the figure's open-hand meshes at first, and a hand that
  // closes round a gun is drawn as a fist: its open mesh is not placed, so the model's hand stayed where that mesh last was, or at the
  // world's origin if it had never been placed, the wrist's skin drawn out to it: the user's "enormous scythe coming out of him")
  hands(fig, J, s) {
    const H = fig._wearHands || (fig._wearHands = [new THREE.Object3D(), new THREE.Object3D()]), a = ModelSkin._a || (ModelSkin._a = new THREE.Vector3()), b = ModelSkin._b || (ModelSkin._b = new THREE.Vector3()), c = ModelSkin._c || (ModelSkin._c = new THREE.Vector3()), m = ModelSkin._m || (ModelSkin._m = new THREE.Matrix4());
    for (let i = 0; i < 2; i++) { const el = i ? J.elL : J.elR, ha = i ? J.haL : J.haR, sd = i ? -1 : 1, o = H[i];
      a.subVectors(ha, el); if (!(a.lengthSq() > 1e-10)) continue; a.normalize(); // (a forearm of no length: the frame kept as it was)
      b.copy(J.cRt).multiplyScalar(-0.4 * sd).addScaledVector(J.cF, -1); b.y -= 0.3; b.addScaledVector(a, -b.dot(a)); if (b.lengthSq() < 1e-6) b.copy(J.cF).addScaledVector(a, -J.cF.dot(a)); b.normalize();
      c.crossVectors(a, b); o.quaternion.setFromRotationMatrix(m.makeBasis(c, a, b)); o.position.copy(ha); o.scale.setScalar(s); o.updateMatrix(); o.matrixWorld.copy(o.matrix); }
    return H;
  },
  sum(F0) { let t = 0; for (let i = 0; i < F0.length; i++) t += Math.abs(F0[i]) * (1 + (i % 7)); return t; },

  // The bind (dev): model m on figure fig as ent stands now (straight, arms out, at scale 1). fit: the model's own landmarks, in its units
  // (y up, +z its front, +x its left): k its scale to metres; sole, shoulderY (the arms' axis), chinY; armZ (the arms' axis, front to
  // back); shX, elX, wrX (the shoulder joint, the elbow, the wrist, out along an arm). → the data ModelWear draws from (pack writes it).
  bind(m, fig, ent, fit, opts = {}) {
    const n = m.nv, S = fig.skin, B = S.b, J = ent.J, k = fit.k; if ((ent.scale || 1) !== 1) throw new Error('bind at scale 1');
    const P0 = new THREE.Vector3(ent.x, ent.y, ent.z), F = J.F.clone(), L = J.Rt.clone().multiplyScalar(-1), v3 = new THREE.Vector3();
    const loc = (v) => { const d = v.clone().sub(P0); return [d.dot(L), d.y, d.dot(F)]; };
    const shR = loc(J.shR), SW = Math.abs(shR[0]), EL = Math.abs(loc(J.elR)[0]), WR = Math.abs(loc(J.haR)[0]), YS = shR[1], ZS = shR[2], hipY = loc(J.hpR)[1];
    // ── conform: model units → the rig's own space (metres from its root: x its left, y up, z its front) ──
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const armX = (ax) => ax < fit.elX ? SW + (ax - fit.shX) * (EL - SW) / (fit.elX - fit.shX) : ax < fit.wrX ? EL + (ax - fit.elX) * (WR - EL) / (fit.wrX - fit.elX) : WR + (ax - fit.wrX) * k;
    const lp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], ax = Math.abs(x), sg = x < 0 ? -1 : 1;
      let lx = x * k, ly = (y - fit.sole) * k, lz = z * k;
      const a = sm(fit.shX - 0.05, fit.shX + 0.04, ax) * sm(fit.shoulderY - 0.2, fit.shoulderY - 0.1, y); // (an arm: out past the shoulder, at the arms' height)
      if (a > 0) { lx += (sg * armX(ax) - lx) * a; ly += (YS + (y - fit.shoulderY) * k - ly) * a; lz += (ZS + (z - fit.armZ) * k - lz) * a; }
      lp[i * 3] = lx; lp[i * 3 + 1] = ly; lp[i * 3 + 2] = lz;
    }
    // ── the frames: the skin's rings, then the rigid parts ──
    const nS = B.nS, rig = ModelSkin.rigid(fig, J), NF = nS + rig.length, HEAD = nS, HANDR = nS + 1, HANDL = nS + 2, FOOTR = nS + 3, FOOTL = nS + 4;
    // ── weights from the figure's skin, as it stands now ──
    const sp = S.pos, sv = B.n, par = skinParams(B), sl = new Float32Array(sv * 3);
    for (let i = 0; i < sv; i++) { const l = loc(v3.set(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2])); sl[i * 3] = l[0]; sl[i * 3 + 1] = l[1]; sl[i * 3 + 2] = l[2]; }
    const CELL = 0.06, key = (a, b, c) => (a + 512) + (b + 512) * 1024 + (c + 512) * 1048576, grid = new Map();
    for (let i = 0; i < sv; i++) { const kk = key(Math.floor(sl[i * 3] / CELL), Math.floor(sl[i * 3 + 1] / CELL), Math.floor(sl[i * 3 + 2] / CELL)); (grid.get(kk) || grid.set(kk, []).get(kk)).push(i); }
    // (the parts: 0 the torso, 1 the neck, 2 the right arm, 3 the left, 4 the right leg, 5 the left, 6 a hip's bridge, 7 a shoulder's; the
    // character's right is the model's -x)
    const W = new Array(n), nearOut = [];
    const allowed = (part, lx, ly) => {
      if (Math.abs(lx) > SW + 0.07) return part === (lx < 0 ? 2 : 3) || part === 7;
      if (part === 2) return lx < -SW + 0.1; if (part === 3) return lx > SW - 0.1;
      if (ly < hipY - 0.06) { if (part === 4) return lx < 0.02; if (part === 5) return lx > -0.02; }
      return true;
    };
    let far = 0;
    for (let i = 0; i < n; i++) {
      const lx = lp[i * 3], ly = lp[i * 3 + 1], lz = lp[i * 3 + 2], cx = Math.floor(lx / CELL), cy = Math.floor(ly / CELL), cz = Math.floor(lz / CELL); let d0 = Infinity;
      for (let r = 1; r <= 9; r++) { nearOut.length = 0; d0 = Infinity; const r2 = (r * CELL) ** 2;
        for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const g = grid.get(key(cx + a, cy + b, cz + c)); if (!g) continue;
          for (const j of g) { if (!allowed(par[j * 4], lx, ly)) continue; const dx = sl[j * 3] - lx, dy = sl[j * 3 + 1] - ly, dz = sl[j * 3 + 2] - lz, d = dx * dx + dy * dy + dz * dz; if (d <= r2) { nearOut.push(d, j); if (d < d0) d0 = d; } } }
        if (d0 < Infinity && Math.sqrt(d0) + 0.06 <= r * CELL) break; } // (far enough out to hold everything within 6 cm of the nearest)
      const w = W[i] = new Map(); if (d0 === Infinity) { far++; continue; }
      // (every skin vertex within 6 cm of the nearest one, each by 1 / (d² + 2 cm²): the weights change smoothly across the model's surface)
      const lim = (Math.sqrt(d0) + 0.06) ** 2;
      for (let e = 0; e < nearOut.length; e += 2) { const d = nearOut[e], j = nearOut[e + 1]; if (d > lim) continue; const wj = 1 / (d + 0.0004); for (let c = 0; c < B.cnt[j]; c++) { const f = B.ii[j * 6 + c]; w.set(f, (w.get(f) || 0) + wj * B.ww[j * 6 + c]); } }
    }
    // ── smoothed over the model's own surface (its welded points: the vertices split by their UVs are one) ──
    const wid = m.weld; let nw = 0; for (let i = 0; i < n; i++) if (wid[i] >= nw) nw = wid[i] + 1;
    const rep = new Int32Array(nw).fill(-1), nb = Array.from({ length: nw }, () => new Set());
    for (let i = 0; i < n; i++) if (rep[wid[i]] < 0) rep[wid[i]] = i;
    for (let t = 0; t < m.ni; t += 3) { const a = wid[m.idx[t]], b = wid[m.idx[t + 1]], c = wid[m.idx[t + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    const norm = (w) => { let t = 0; for (const v of w.values()) t += v; if (t > 0) for (const [f, v] of w) w.set(f, v / t); return w; };
    let WW = Array.from({ length: nw }, (_, q) => norm(new Map(rep[q] >= 0 ? W[rep[q]] : [])));
    for (let it = 0; it < (opts.smooth ?? 12); it++) { const nx = new Array(nw);
      for (let q = 0; q < nw; q++) { const w = new Map(); for (const [f, v] of WW[q]) w.set(f, v * 1.5); for (const o of nb[q]) for (const [f, v] of WW[o]) w.set(f, (w.get(f) || 0) + v / nb[q].size); nx[q] = norm(w); }
      WW = nx; }
    // (loose cloth that hangs between two limbs, the skirts between the legs and what lies over a shoulder: smoothed much further, so it
    // is shared out across the gap instead of parting at a line down the middle)
    { const wide = new Uint8Array(nw), yw = new Float32Array(nw), xw = new Float32Array(nw); for (let i = 0; i < n; i++) { yw[wid[i]] = lp[i * 3 + 1]; xw[wid[i]] = Math.abs(lp[i * 3]); }
      for (let q = 0; q < nw; q++) wide[q] = (yw[q] > 0.5 && yw[q] < hipY + 0.12 && xw[q] < 0.3) || (yw[q] > YS - 0.22 && yw[q] < YS + 0.12 && xw[q] > SW - 0.13 && xw[q] < SW + 0.1) ? 1 : 0;
      for (let it = 0; it < (opts.smoothWide ?? 40); it++) { const nx = WW.slice();
        for (let q = 0; q < nw; q++) { if (!wide[q]) continue; const w = new Map(); for (const [f, v] of WW[q]) w.set(f, v); for (const o of nb[q]) for (const [f, v] of WW[o]) w.set(f, (w.get(f) || 0) + v / nb[q].size); if (w.size > 8) { const t = [...w].sort((p, r) => r[1] - p[1]).slice(0, 8); w.clear(); for (const [f, v] of t) w.set(f, v); } nx[q] = norm(w); }
        WW = nx; } }
    // ── the rigid parts take their own: the head above the chin, each hand past its wrist, each boot under its ankle ──
    const chin = (fit.chinY - fit.sole) * k, ankle = opts.ankle ?? 0.1, ii = new Uint8Array(n * 4), ww = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const lx = lp[i * 3], ly = lp[i * 3 + 1], w = new Map(WW[wid[i]]); let rf = -1, rw = 0;
      if (Math.abs(lx) > WR - 0.04) { rf = lx < 0 ? HANDR : HANDL; rw = sm(WR - 0.04, WR + 0.03, Math.abs(lx)); }
      else if (ly > chin - 0.07 && Math.abs(lx) < SW) { rf = HEAD; rw = sm(chin - 0.07, chin + 0.01, ly); }
      else if (ly < ankle) { rf = lx < 0 ? FOOTR : FOOTL; rw = sm(ankle, ankle - 0.06, ly); }
      if (rw > 0) { for (const [f, v] of w) w.set(f, v * (1 - rw)); w.set(rf, rw); }
      const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4); let t = 0; for (const e of top) t += e[1];
      if (!top.length || !(t > 0)) { ii[i * 4] = 0; ww[i * 4] = 255; continue; }
      let left = 255; for (let e = 0; e < top.length; e++) { const q = e === top.length - 1 ? left : Math.min(left, Math.round(top[e][1] / t * 255)); ii[i * 4 + e] = top[e][0]; ww[i * 4 + e] = q; left -= q; }
    }
    // ── into the figure's own space: each ring's and each rigid part's place at the bind, undone (D: a ring's X(bind)⁻¹ after the
    // root's frame; E: a part's matrix at the bind, inverted, after it), so a figure anywhere, facing anywhere, wears the same file ──
    const Cm = new THREE.Matrix4().makeBasis(L, new THREE.Vector3(0, 1, 0), F).setPosition(P0), ce = Cm.elements, M = S.M, D = new Float64Array(nS * 12);
    for (let q = 0; q < nS; q++) { const o = q * 12, dx = P0.x - M[o + 9], dy = P0.y - M[o + 10], dz = P0.z - M[o + 11];
      for (let r = 0; r < 3; r++) { // row r of R(bind)ᵀ is column r of R(bind): M[o + r], M[o + 3 + r], M[o + 6 + r]
        const a = M[o + r], b = M[o + 3 + r], c = M[o + 6 + r];
        D[o + r * 3] = a * ce[0] + b * ce[1] + c * ce[2]; D[o + r * 3 + 1] = a * ce[4] + b * ce[5] + c * ce[6]; D[o + r * 3 + 2] = a * ce[8] + b * ce[9] + c * ce[10];
        D[o + 9 + r] = a * dx + b * dy + c * dz; } }
    const E = new Float32Array(rig.length * 16); rig.forEach((o, j) => { o.updateWorldMatrix(true, false); E.set(new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(Cm).elements, j * 16); });
    const nor = new Int8Array(n * 3); for (let i = 0; i < n * 3; i++) nor[i] = Math.round(Math.max(-1, Math.min(1, m.nor[i])) * 127);
    return { nv: n, ni: m.ni, nS, nR: rig.length, f0: ModelSkin.sum(B.F0), lp, nor, uv: m.uv, ii, ww, D, E, idx: m.idx, info: { vertices: n, frames: NF, noSkinNear: far, rig: { SW, EL, WR, YS, hipY, headY: loc(J.head)[1], neckY: loc(J.neck)[1], headR: ent.build.headR } } };
  },
  // 'CSW1', uint32 vertices, indices, rings, rigid parts; float64 the skin's bind checked (sum); float32 positions (xyz, the figure's own
  // space), int8 normals (padded to 4), float32 uvs, uint8 frames (4 a vertex), uint8 weights (4, of 255), float64 D (12 a ring), float32
  // E (16 a part), uint32 indices
  pack(d) {
    const pad = (n) => (4 - (n % 4)) % 4, size = 20 + 8 + d.nv * 12 + d.nv * 3 + pad(d.nv * 3) + d.nv * 8 + d.nv * 8 + d.nS * 96 + d.nR * 64 + d.ni * 4, out = new Uint8Array(size), dv = new DataView(out.buffer); let o = 0;
    for (const c of 'CSW1') out[o++] = c.charCodeAt(0); for (const v of [d.nv, d.ni, d.nS, d.nR]) { dv.setUint32(o, v, true); o += 4; } dv.setFloat64(o, d.f0, true); o += 8;
    const put = (a, p = 0) => { out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o); o += a.byteLength + p; };
    put(d.lp); put(d.nor, pad(d.nv * 3)); put(d.uv); put(d.ii); put(d.ww); put(d.D); put(d.E); put(d.idx); return out;
  },
  unpack(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'CSW1') throw new Error('not a CSW1 skin');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), nS = dv.getUint32(12, true), nR = dv.getUint32(16, true), f0 = dv.getFloat64(20, true); let o = 28;
    const take = (C, n, p = 0) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT + p; return a; };
    return { nv, ni, nS, nR, f0, lp: take(Float32Array, nv * 3), nor: take(Int8Array, nv * 3, (4 - ((nv * 3) % 4)) % 4), uv: take(Float32Array, nv * 2), ii: take(Uint8Array, nv * 4), ww: take(Uint8Array, nv * 4), D: take(Float64Array, nS * 12), E: take(Float32Array, nR * 16), idx: take(Uint32Array, ni) };
  },
  // does this figure carry the body a bind was made on?
  fits(d, fig) { const S = fig.skin; return !!S && S.b.nS === d.nS && Math.abs(ModelSkin.sum(S.b.F0) - d.f0) < 1e-6 * Math.max(1, d.f0); },

  // ── the model's material: its own picture, lit, with every sign the game gives a figure (the rim's colour and strength, a hit's
  // white, a flash, the fade, lights out, the impact frames' flat colour). The uniforms are a figure material's own (makeShadow), so
  // whatever the game writes to a figure's materials reaches it; on WebGPU the same uniforms read by nodes, lit by the place's lights ──
  material(tex) {
    const U = makeShadow('#15161b').uniforms; U.uMap = { value: tex }; let m;
    if (window.CS_GPU && window.TSL) {
      const T = window.TSL, r = (k, t) => T.reference('value', t, U[k]), white = window.WGPU.Light.whiteNode(), lit = r('uLit', 'float');
      m = new THREE.MeshStandardNodeMaterial(); m.roughness = 0.5; m.metalness = 0; m.side = THREE.DoubleSide;
      const a = T.texture(tex, T.uv()).rgb, n = T.normalWorld, V = T.cameraPosition.sub(T.positionWorld).normalize(), edge = T.float(1).sub(T.dot(n, V).abs().clamp(0, 1));
      const band = T.smoothstep(0.64, 0.9, edge).mul(T.float(1).sub(T.smoothstep(0.55, 0.95, n.y).mul(0.6))), hit = r('uHit', 'float');
      m.colorNode = a.mul(lit);
      // (the rim and the hit's white are light the figure gives off: the camera's white, as the figures' own)
      // (and its own picture under the moon, the WebGL law's numbers: the figures are drawn by that law where a place has no light of its own)
      const moon = T.dot(n, r('uMoonDir', 'vec3')).mul(0.75).add(0.35).clamp(0, 1);
      m.emissiveNode = a.mul(moon.mul(1.3).add(0.3)).add(r('uRim', 'color').mul(r('uRimI', 'float')).mul(band).mul(moon.mul(moon).add(0.3)).mul(0.5)).mul(lit).add(T.vec3(1).mul(hit.mul(band.mul(0.85).add(0.15)))).mul(white);
      m.opacityNode = r('uAlpha', 'float');
      m.outputNode = T.select(r('uFlat', 'float').greaterThan(0.5), T.vec4(r('uFlatColor', 'color'), 1), T.output);
    } else {
      m = new THREE.ShaderMaterial({ uniforms: U, fog: true, side: THREE.DoubleSide,
        vertexShader: '#include <common>\n#include <fog_pars_vertex>\nvarying vec3 vN; varying vec3 vW; varying vec3 vV; varying vec2 vUv;\nvoid main() { vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vW = wp.xyz; vV = normalize(cameraPosition - wp.xyz); vUv = uv; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
        fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D uMap; uniform vec3 uRim, uFlatColor, uMoonDir, uFireDir, uFlashPos, uFlashColor; uniform float uRimI, uFlat, uHit, uAlpha, uLit, uFlashI;
varying vec3 vN; varying vec3 vW; varying vec3 vV; varying vec2 vUv;
void main() {
  if (uFlat > 0.5) { gl_FragColor = vec4(uFlatColor, 1.0); return; }
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 a = texture2D(uMap, vUv).rgb; float edge = 1.0 - clamp(dot(n, vV), 0.0, 1.0);
  float moon = clamp(dot(n, uMoonDir) * 0.75 + 0.35, 0.0, 1.0), fire = clamp(dot(n, -uFireDir) * 1.2 - 0.1, 0.0, 1.0);
  float band = smoothstep(0.64, 0.9, edge) * (1.0 - 0.6 * smoothstep(0.55, 0.95, n.y));
  vec3 h = normalize(uMoonDir + vV); float sp = pow(clamp(dot(n, h), 0.0, 1.0), 24.0);
  vec3 col = a * (0.3 + 1.3 * moon) + vec3(0.82, 0.86, 1.0) * sp * 0.1; // its own picture under the moon, a soft sheen
  col += uRim * uRimI * band * (0.3 + moon * moon) * 0.5 + vec3(1.0, 0.36, 0.14) * band * fire * 0.7; // the figures' rim, and the fires' warm edge
  col *= uLit;
  vec3 toF = uFlashPos - vW; float fd = length(toF), fdot = dot(n, toF / fd), flash = uFlashI / (1.0 + fd * fd * 0.6);
  col += uFlashColor * flash * (a * 2.0 * smoothstep(0.1, 0.32, fdot) + (0.04 + 1.4 * band) * clamp(fdot * 0.8 + 0.2, 0.0, 1.0));
  col = mix(col, vec3(1.0), uHit * (0.15 + 0.85 * band));
  gl_FragColor = vec4(col, uAlpha);
  #include <fog_fragment>
}` });
    }
    m.uniforms = U; m._rimK = 1; m.isFigure = true; m.isModelWear = true; return m; // (_rimK: the rim's share setRim multiplies by, as makeShadow's own)
  },
};

// one figure wearing a bound model: its own vertices, moved each frame by the figure's frames
class ModelWear {
  constructor(fig, d, tex) {
    this.fig = fig; this.d = d; this.rigid = null; this.ms = 0; this.frames = 0; this.Q = new Float64Array((d.nS + d.nR) * 8); this._m4 = new THREE.Matrix4();
    const g = this.geo = new THREE.BufferGeometry(), n = d.nv; this.pos = Float32Array.from(d.lp); this.nor = new Float32Array(n * 3); this.n0 = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) this.n0[i] = d.nor[i] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
    this.mat = ModelSkin.material(tex); fig.mats.push(this.mat);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.isModelWear = true; this.mesh.visible = false; fig.dress.add(this.mesh);
  }
  // after the figure's body is finished (HeroFigure.bodyFinish): s the body's scale
  update(s = 1) {
    const t0 = performance.now(), f = this.fig, d = this.d, S = f.skin, M = S.M, D = d.D, nS = d.nS, Q = this.Q, m4 = this._m4;
    if (!this.rigid) { const J = f._wearJ; if (!J) return; this.rigid = ModelSkin.rigid(f, J, s); }
    const put = (k, r00, r01, r02, r10, r11, r12, r20, r21, r22, tx, ty, tz) => {
      let qx, qy, qz, qw; const tr = r00 + r11 + r22;
      if (tr > 0) { const A = 0.5 / Math.sqrt(tr + 1); qw = 0.25 / A; qx = (r21 - r12) * A; qy = (r02 - r20) * A; qz = (r10 - r01) * A; }
      else if (r00 > r11 && r00 > r22) { const A = 2 * Math.sqrt(1 + r00 - r11 - r22); qw = (r21 - r12) / A; qx = 0.25 * A; qy = (r01 + r10) / A; qz = (r02 + r20) / A; }
      else if (r11 > r22) { const A = 2 * Math.sqrt(1 + r11 - r00 - r22); qw = (r02 - r20) / A; qx = (r01 + r10) / A; qy = 0.25 * A; qz = (r12 + r21) / A; }
      else { const A = 2 * Math.sqrt(1 + r22 - r00 - r11); qw = (r10 - r01) / A; qx = (r02 + r20) / A; qy = (r12 + r21) / A; qz = 0.25 * A; }
      const o = k * 8; Q[o] = qx; Q[o + 1] = qy; Q[o + 2] = qz; Q[o + 3] = qw;
      Q[o + 4] = 0.5 * (tx * qw + ty * qz - tz * qy); Q[o + 5] = 0.5 * (ty * qw + tz * qx - tx * qz); Q[o + 6] = 0.5 * (tz * qw + tx * qy - ty * qx); Q[o + 7] = -0.5 * (tx * qx + ty * qy + tz * qz);
    };
    // a ring now: X(now) · D, X the kernel's own (a turn R and a shift t, the body's scale after): R = Rn · Rd, t = s (Rn · td + tn)
    for (let k = 0; k < nS; k++) { const o = k * 12, a = M, b = D;
      const r00 = a[o] * b[o] + a[o + 1] * b[o + 3] + a[o + 2] * b[o + 6], r01 = a[o] * b[o + 1] + a[o + 1] * b[o + 4] + a[o + 2] * b[o + 7], r02 = a[o] * b[o + 2] + a[o + 1] * b[o + 5] + a[o + 2] * b[o + 8];
      const r10 = a[o + 3] * b[o] + a[o + 4] * b[o + 3] + a[o + 5] * b[o + 6], r11 = a[o + 3] * b[o + 1] + a[o + 4] * b[o + 4] + a[o + 5] * b[o + 7], r12 = a[o + 3] * b[o + 2] + a[o + 4] * b[o + 5] + a[o + 5] * b[o + 8];
      const r20 = a[o + 6] * b[o] + a[o + 7] * b[o + 3] + a[o + 8] * b[o + 6], r21 = a[o + 6] * b[o + 1] + a[o + 7] * b[o + 4] + a[o + 8] * b[o + 7], r22 = a[o + 6] * b[o + 2] + a[o + 7] * b[o + 5] + a[o + 8] * b[o + 8];
      const dx = b[o + 9], dy = b[o + 10], dz = b[o + 11];
      put(k, r00, r01, r02, r10, r11, r12, r20, r21, r22, s * (a[o] * dx + a[o + 1] * dy + a[o + 2] * dz + a[o + 9]), s * (a[o + 3] * dx + a[o + 4] * dy + a[o + 5] * dz + a[o + 10]), s * (a[o + 6] * dx + a[o + 7] * dy + a[o + 8] * dz + a[o + 11])); }
    // a rigid part now: its matrix · E (its size against the bind's taken out of the turn: the vertices are scaled themselves)
    for (let j = 0; j < d.nR; j++) { const o = this.rigid[j]; o.updateWorldMatrix(true, false); m4.fromArray(d.E, j * 16).premultiply(o.matrixWorld); const e = m4.elements;
      const ia = 1 / (Math.hypot(e[0], e[1], e[2]) || 1), ib = 1 / (Math.hypot(e[4], e[5], e[6]) || 1), ic = 1 / (Math.hypot(e[8], e[9], e[10]) || 1);
      put(nS + j, e[0] * ia, e[4] * ib, e[8] * ic, e[1] * ia, e[5] * ib, e[9] * ic, e[2] * ia, e[6] * ib, e[10] * ic, e[12], e[13], e[14]); }
    const R = d.lp, N0 = this.n0, P = this.pos, N = this.nor, II = d.ii, WW = d.ww;
    for (let v = 0, n = d.nv; v < n; v++) {
      const v4 = v * 4, v3 = v * 3, q0 = II[v4] * 8; let rx = 0, ry = 0, rz = 0, rw = 0, dx = 0, dy = 0, dz = 0, dw = 0;
      for (let e = 0; e < 4; e++) { let w = WW[v4 + e]; if (w === 0) continue; const q = II[v4 + e] * 8; if (Q[q] * Q[q0] + Q[q + 1] * Q[q0 + 1] + Q[q + 2] * Q[q0 + 2] + Q[q + 3] * Q[q0 + 3] < 0) w = -w; rx += Q[q] * w; ry += Q[q + 1] * w; rz += Q[q + 2] * w; rw += Q[q + 3] * w; dx += Q[q + 4] * w; dy += Q[q + 5] * w; dz += Q[q + 6] * w; dw += Q[q + 7] * w; }
      const il = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw); rx *= il; ry *= il; rz *= il; rw *= il; dx *= il; dy *= il; dz *= il; dw *= il;
      const px = R[v3] * s, py = R[v3 + 1] * s, pz = R[v3 + 2] * s, ax = ry * pz - rz * py + rw * px, ay = rz * px - rx * pz + rw * py, az = rx * py - ry * px + rw * pz;
      P[v3] = px + 2 * (ry * az - rz * ay) + 2 * (rw * dx - dw * rx + ry * dz - rz * dy); P[v3 + 1] = py + 2 * (rz * ax - rx * az) + 2 * (rw * dy - dw * ry + rz * dx - rx * dz); P[v3 + 2] = pz + 2 * (rx * ay - ry * ax) + 2 * (rw * dz - dw * rz + rx * dy - ry * dx);
      const nx = N0[v3], ny = N0[v3 + 1], nz = N0[v3 + 2], bx = ry * nz - rz * ny + rw * nx, by = rz * nx - rx * nz + rw * ny, bz = rx * ny - ry * nx + rw * nz;
      N[v3] = nx + 2 * (ry * bz - rz * by); N[v3 + 1] = ny + 2 * (rz * bx - rx * bz); N[v3 + 2] = nz + 2 * (rx * by - ry * bx);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true; this.mesh.visible = true;
    if (this.frames % 30 === 0) this.show(this.mode || 'model'); // (a part the figure makes later is not drawn either)
    this.ms += performance.now() - t0; this.frames++;
  }
  // 'model': the model alone (the figure's own body and clothes not drawn: off the camera's layers, so nothing the figure sets each frame
  // brings them back; its weapons and its shadow kept); 'ours': the figure alone; 'both'
  show(mode) {
    const f = this.fig; this.mode = mode; this.mesh.layers.mask = mode === 'ours' ? 0 : 1;
    const keep = new Set(); for (const w of f.weaponParts || []) for (const o of [w.g, w.saya, w.kojiri]) if (o) o.traverse((c) => keep.add(c)); if (f.guns) for (const k in f.guns) f.guns[k].traverse((c) => keep.add(c));
    const hide = mode === 'model'; f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow || keep.has(o)) return; if (o.userData.msLayer === undefined) o.userData.msLayer = o.layers.mask; o.layers.mask = hide ? 0 : o.userData.msLayer; });
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
  stats() { return { msPerFrame: +(this.ms / Math.max(1, this.frames)).toFixed(2), frames: this.frames }; }
}

// ── ?cmodel=1: Clyde wears the model ──
const CModel = {
  on: false, data: null, tex: null, file: 'models/clyde_m2.skin', v: 2, pic: 'models/clyde_m2.jpg', told: false, // (v: the file's version, in its address, so no browser wears an old bind on new frames)
  // his trunk, neck and shoulders the model's own lengths while he wears it (its fit, dev/look-2026-11-25/clyde_m2.fit.json, at its scale
  // of 1.04: the shoulders' line 1.52 m up, the head's middle 1.73 m, the shoulder joints 0.225 m out; his own body is a shorter trunk
  // under a longer neck, and the model's head would turn about a point at its crown). His hips, legs and arms are his own.
  build: { torso: 0.5705, neck: 0.0717, sw: 0.2246 },
  init() {
    const q = /[?&]cmodel=([01])/.exec(location.search); let v = q && q[1];
    try { if (q) localStorage.setItem('cs3_cmodel', q[1]); else v = localStorage.getItem('cs3_cmodel'); } catch (e) { /* storage blocked: the link's own word */ }
    this.on = v === '1'; if (!this.on || typeof HeroFigure === 'undefined') return;
    // (his look held at A: the file is bound to that body's frames; the user's saved pick is not touched)
    const get = Variant.get.bind(Variant), body = applyClydeBody, self = this; Variant.get = (id) => (id === 'cLook' ? 'A' : get(id));
    window.applyClydeBody = function () { body(); BUILD.clyde.neck = self.build.neck + (0.092 - BUILD.clyde.headR); BUILD.clyde.torso = self.build.torso + (1 - BUILD.clyde.hipH); BUILD.clyde.sw = self.build.sw; }; window.applyClydeBody();
    fetch(this.file + '?v=' + this.v).then((r) => { if (!r.ok) throw new Error(this.file + ': ' + r.status); return r.arrayBuffer(); }).then((b) => { this.data = ModelSkin.unpack(b); }).catch((e) => console.warn('CModel', e));
    this.hook();
  },
  texture() { if (!this.tex) { const t = this.tex = new THREE.TextureLoader().load(this.pic); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return this.tex; },
  wear(fig, d = this.data) { return (fig.wear = new ModelWear(fig, d, this.texture())); },
  hook() {
    const H = HeroFigure.prototype, up = H.update, fin = H.bodyFinish, dis = H.dispose, self = this;
    H.update = function (J, ent) {
      const r = up.apply(this, arguments);
      if (this.wear === undefined && self.data && this.look === DRESS.clyde && this.skin) { if (ModelSkin.fits(self.data, this)) { try { self.wear(this); } catch (e) { this.wear = false; console.warn('CModel: not worn', e); } } else { this.wear = false; if (!self.told) { self.told = true; console.warn('CModel: this body is not the one the model was bound to; not worn'); } } }
      if (this.wear) { this._wearJ = J; ModelSkin.hands(this, J, ent.scale || 1); }
      return r;
    };
    H.bodyFinish = function () { const p = this._bpend; fin.apply(this, arguments); if (p && this.wear) { try { this.wear.update(this.skin._ka ? this.skin._ka.s : 1); } catch (e) { console.warn('CModel: taken off', e); this.wear.show('ours'); this.wear.mesh.visible = false; this.wear = false; } } }; // (a fault takes the model off and leaves him as he was: the flag never stops the game)
    H.dispose = function () { if (this.wear) { this.wear.dispose(); this.wear = null; } return dis.apply(this, arguments); };
  },
};
CModel.init();
