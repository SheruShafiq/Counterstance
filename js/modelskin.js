// ─── Counterstance · a whole model worn on a hero's own rig (2026-11-25, a proof: loaded only by dev/tools/model-proof.mjs) ────────────
// A generated model (the user's Meshy 2 Clyde: one fused mesh, no bones) is what is seen; the hero's figure is what moves it. The figure
// already carries a skin on rings of frames along the torso and each limb (dress.js Skin, kernels.js skin) and rigid parts placed from the
// joints (the head, the hands, the feet). Every vertex of the model is tied to those same frames, so each pose, clip and squash the rig
// makes moves the model with no bones of its own:
//   conform: the model (stood straight, arms out) laid onto the rig stood the same way: one scale, and each arm's length mapped onto the
//     rig's shoulder, elbow and wrist (fit: where those are on the model, measured once per model);
//   weights: each vertex takes the frames of the figure's own skin nearest it (its own side's limb only, so a trouser leg never follows
//     the other leg), the head, hands and feet taken over by those rigid parts across a short band; smoothed over the model's surface;
//   each frame: every frame's move since the bind as a dual quaternion, blended per vertex (the skin kernel's own math); normals turned
//     with it.
// ModelSkin.parse(buf): a .body file (dev/tools/blender/bake-body.py). new ModelSkin(model, textureUrl).bind(fig, ent, fit): in the pose
// the figure stands in now. update() after the figure's body is finished each frame (bind hooks it).
'use strict';

class ModelSkin {
  static parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'CSB1') throw new Error('not a CSB1 body');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true); let o = 12;
    const take = (C, n) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return a; };
    return { nv, ni, pos: take(Float32Array, nv * 3), nor: take(Float32Array, nv * 3), uv: take(Float32Array, nv * 2), weld: take(Uint32Array, nv), idx: take(Uint32Array, ni) };
  }
  constructor(model, tex) { this.m = model; this.tex = tex; this.ms = 0; this.frames = 0; }

  // fit: the model's own landmarks, in its units (y up, +z its front, +x its left): k its scale to metres; sole, shoulderY (the arms' axis),
  // headY (the head's middle), chinY; armZ (the arms' axis, front to back); shX, elX, wrX (the shoulder joint, the elbow, the wrist, out
  // along an arm)
  bind(fig, ent, fit, opts = {}) {
    const m = this.m, n = m.nv, S = fig.skin, B = S.b, J = ent.J, k = fit.k, s = ent.scale || 1; this.fig = fig; this.ent = ent; this.s = s;
    const P0 = new THREE.Vector3(ent.x, ent.y, ent.z), F = J.F.clone(), L = J.Rt.clone().multiplyScalar(-1), U = new THREE.Vector3(0, 1, 0);
    const loc = (v) => { const d = v.clone().sub(P0); return [d.dot(L), d.y, d.dot(F)]; };
    const shR = loc(J.shR), elR = loc(J.elR), haR = loc(J.haR), SW = Math.abs(shR[0]), EL = Math.abs(elR[0]), WR = Math.abs(haR[0]), YS = shR[1], ZS = shR[2];
    // ── conform: model units → the rig's own space (metres from its root: x its left, y up, z its front) ──
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const armX = (ax) => ax < fit.elX ? SW + (ax - fit.shX) * (EL - SW) / (fit.elX - fit.shX) : ax < fit.wrX ? EL + (ax - fit.elX) * (WR - EL) / (fit.wrX - fit.elX) : WR + (ax - fit.wrX) * k;
    const R = this.rest = new Float32Array(n * 3), N0 = this.n0 = new Float32Array(n * 3), lp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], ax = Math.abs(x), sg = x < 0 ? -1 : 1;
      let lx = x * k, ly = (y - fit.sole) * k, lz = z * k;
      const a = sm(fit.shX - 0.05, fit.shX + 0.04, ax) * sm(fit.shoulderY - 0.2, fit.shoulderY - 0.1, y); // (an arm: out past the shoulder, at the arms' height)
      if (a > 0) { lx += (sg * armX(ax) - lx) * a; ly += (YS + (y - fit.shoulderY) * k - ly) * a; lz += (ZS + (z - fit.armZ) * k - lz) * a; }
      lp[i * 3] = lx; lp[i * 3 + 1] = ly; lp[i * 3 + 2] = lz;
      R[i * 3] = P0.x + (L.x * lx + F.x * lz) * s; R[i * 3 + 1] = P0.y + ly * s; R[i * 3 + 2] = P0.z + (L.z * lx + F.z * lz) * s;
      const nx = m.nor[i * 3], ny = m.nor[i * 3 + 1], nz = m.nor[i * 3 + 2]; N0[i * 3] = L.x * nx + F.x * nz; N0[i * 3 + 1] = ny; N0[i * 3 + 2] = L.z * nx + F.z * nz;
    }
    // ── the frames: the skin's rings, then the rigid parts ──
    const v3 = new THREE.Vector3(), nS = B.nS, near = (J0, min) => { let best = null, bd = 0.2; fig.dress.traverse((o) => { if (!o.isMesh || o.geometry.attributes.position.count < min) return; o.updateWorldMatrix(true, false); const d = v3.setFromMatrixPosition(o.matrixWorld).distanceTo(J0); if (d < bd) { bd = d; best = o; } }); return best; },
      rig = this.rigid = [fig.headM, fig.openHands[0], fig.openHands[1], near(J.ftR, 200) || fig.footR, near(J.ftL, 200) || fig.footL].map((o) => { o.updateWorldMatrix(true, false); return { o, inv: o.matrixWorld.clone().invert() }; });
    const NF = this.NF = nS + rig.length, HEAD = nS, HANDR = nS + 1, HANDL = nS + 2, FOOTR = nS + 3, FOOTL = nS + 4;
    this.M0 = Float64Array.from(S.M); this.Q = new Float64Array(NF * 8);
    // ── weights from the figure's skin, as it stands now ──
    const sp = S.pos, sv = B.n, par = skinParams(B), sl = new Float32Array(sv * 3);
    for (let i = 0; i < sv; i++) { const l = loc(v3.set(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2])); sl[i * 3] = l[0] / s; sl[i * 3 + 1] = l[1] / s; sl[i * 3 + 2] = l[2] / s; }
    const CELL = 0.06, key = (a, b, c) => (a + 512) + (b + 512) * 1024 + (c + 512) * 1048576, grid = new Map();
    for (let i = 0; i < sv; i++) { const kk = key(Math.floor(sl[i * 3] / CELL), Math.floor(sl[i * 3 + 1] / CELL), Math.floor(sl[i * 3 + 2] / CELL)); (grid.get(kk) || grid.set(kk, []).get(kk)).push(i); }
    // (the parts: 0 the torso, 1 the neck, 2 the right arm, 3 the left, 4 the right leg, 5 the left, 6 a hip's bridge, 7 a shoulder's; the
    // character's right is the model's -x)
    const hipY = loc(J.hpR)[1], W = this.W = new Array(n), nearOut = [];
    const allowed = (part, lx, ly) => {
      if (Math.abs(lx) > SW + 0.07) return part === (lx < 0 ? 2 : 3) || part === 7;
      if (part === 2) return lx < -SW + 0.1; if (part === 3) return lx > SW - 0.1;
      if (ly < hipY - 0.06) { if (part === 4) return lx < 0.02; if (part === 5) return lx > -0.02; }
      return true;
    };
    let far = 0;
    for (let i = 0; i < n; i++) {
      const lx = lp[i * 3], ly = lp[i * 3 + 1], lz = lp[i * 3 + 2], cx = Math.floor(lx / CELL), cy = Math.floor(ly / CELL), cz = Math.floor(lz / CELL); nearOut.length = 0;
      let d0 = Infinity;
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
    const wid = m.weld, nw = Math.max(...wid) + 1, rep = new Int32Array(nw).fill(-1), nb = Array.from({ length: nw }, () => new Set());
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
    // ── the rigid parts take their own: the head above the chin, each hand past its wrist, each foot under its ankle ──
    const chin = (fit.chinY - fit.sole) * k, ankle = opts.ankle ?? 0.1, ii = this.ii = new Uint16Array(n * 4), ww = this.ww = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const lx = lp[i * 3], ly = lp[i * 3 + 1], w = new Map(WW[wid[i]]); let rf = -1, rw = 0;
      if (Math.abs(lx) > WR - 0.04) { rf = lx < 0 ? HANDR : HANDL; rw = sm(WR - 0.04, WR + 0.03, Math.abs(lx)); }
      else if (ly > chin - 0.07 && Math.abs(lx) < SW) { rf = HEAD; rw = sm(chin - 0.07, chin + 0.01, ly); }
      else if (ly < ankle) { rf = lx < 0 ? FOOTR : FOOTL; rw = sm(ankle, ankle - 0.06, ly); }
      if (rw > 0) { for (const [f, v] of w) w.set(f, v * (1 - rw)); w.set(rf, rw); }
      const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4); let t = 0; for (const e of top) t += e[1];
      for (let e = 0; e < 4; e++) { ii[i * 4 + e] = e < top.length ? top[e][0] : 0; ww[i * 4 + e] = e < top.length && t > 0 ? top[e][1] / t : 0; }
      if (!top.length) { ii[i * 4] = 0; ww[i * 4] = 1; }
    }
    // ── what is drawn ──
    const g = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(R); this.nor = new Float32Array(N0);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    const tex = new THREE.TextureLoader().load(this.tex); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = this.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uKey: { value: new THREE.Vector3(0.35, 0.75, 0.55).normalize() }, uGain: { value: opts.gain ?? 1 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }',
      // (a plain studio light for the proof, not the game's figure material: a key from the camera's upper left, a sky fill, a soft edge)
      fragmentShader: 'uniform sampler2D uMap; uniform vec3 uKey; uniform float uGain; varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 a = texture2D(uMap, vUv).rgb; vec3 kd = normalize(uKey + vV * 0.6); float d = max(dot(n, kd), 0.0), sky = 0.5 + 0.5 * n.y, e = pow(1.0 - max(dot(n, vV), 0.0), 3.0); vec3 h = normalize(kd + vV); float sp = pow(max(dot(n, h), 0.0), 40.0); vec3 c = a * (0.22 * sky + 1.25 * d) + vec3(0.9) * sp * 0.18 + vec3(0.75, 0.8, 0.9) * e * 0.22; gl_FragColor = vec4(c * uGain, 1.0);\n#include <colorspace_fragment>\n }',
      side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; fig.dress.add(this.mesh);
    const orig = fig.bodyFinish.bind(fig), self = this; fig.bodyFinish = function () { const p = this._bpend; orig(); if (p) self.update(); };
    { const pc = {}; for (let j = 0; j < sv; j++) { const q = par[j * 4], e = pc[q] || (pc[q] = [0, 0, 0, 0]); e[0]++; e[1] += sl[j * 3]; e[2] += sl[j * 3 + 1]; e[3] += sl[j * 3 + 2]; } this.dbgParts = Object.fromEntries(Object.entries(pc).map(([q, e]) => [q + ':' + (B.parts[q] ? B.parts[q].name : ''), [e[0], +(e[1] / e[0]).toFixed(2), +(e[2] / e[0]).toFixed(2), +(e[3] / e[0]).toFixed(2)]])); }
    return { dbg: this.dbg, parts: this.dbgParts, vertices: n, frames: NF, skinVertices: sv, noSkinNear: far, rig: { SW, EL, WR, YS, ZS, hipY }, build: { ...ent.build, r: undefined } };
  }

  update() {
    const t0 = performance.now(), S = this.fig.skin, M = S.M, M0 = this.M0, nS = S.b.nS, Q = this.Q, s = this.s, m4 = this._m4 || (this._m4 = new THREE.Matrix4());
    const put = (k, r00, r01, r02, r10, r11, r12, r20, r21, r22, tx, ty, tz) => {
      let qx, qy, qz, qw; const tr = r00 + r11 + r22;
      if (tr > 0) { const A = 0.5 / Math.sqrt(tr + 1); qw = 0.25 / A; qx = (r21 - r12) * A; qy = (r02 - r20) * A; qz = (r10 - r01) * A; }
      else if (r00 > r11 && r00 > r22) { const A = 2 * Math.sqrt(1 + r00 - r11 - r22); qw = (r21 - r12) / A; qx = 0.25 * A; qy = (r01 + r10) / A; qz = (r02 + r20) / A; }
      else if (r11 > r22) { const A = 2 * Math.sqrt(1 + r11 - r00 - r22); qw = (r02 - r20) / A; qx = (r01 + r10) / A; qy = 0.25 * A; qz = (r12 + r21) / A; }
      else { const A = 2 * Math.sqrt(1 + r22 - r00 - r11); qw = (r10 - r01) / A; qx = (r02 + r20) / A; qy = (r12 + r21) / A; qz = 0.25 * A; }
      const o = k * 8; Q[o] = qx; Q[o + 1] = qy; Q[o + 2] = qz; Q[o + 3] = qw;
      Q[o + 4] = 0.5 * (tx * qw + ty * qz - tz * qy); Q[o + 5] = 0.5 * (ty * qw + tz * qx - tx * qz); Q[o + 6] = 0.5 * (tz * qw + tx * qy - ty * qx); Q[o + 7] = -0.5 * (tx * qx + ty * qy + tz * qz);
    };
    // a ring's move since the bind: A = X(now) · X(bind)⁻¹, each X the kernel's own (a turn R and a shift t, the body's scale after)
    for (let k = 0; k < nS; k++) { const o = k * 12, a = M, b = M0;
      const r00 = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2], r01 = a[o] * b[o + 3] + a[o + 1] * b[o + 4] + a[o + 2] * b[o + 5], r02 = a[o] * b[o + 6] + a[o + 1] * b[o + 7] + a[o + 2] * b[o + 8];
      const r10 = a[o + 3] * b[o] + a[o + 4] * b[o + 1] + a[o + 5] * b[o + 2], r11 = a[o + 3] * b[o + 3] + a[o + 4] * b[o + 4] + a[o + 5] * b[o + 5], r12 = a[o + 3] * b[o + 6] + a[o + 4] * b[o + 7] + a[o + 5] * b[o + 8];
      const r20 = a[o + 6] * b[o] + a[o + 7] * b[o + 1] + a[o + 8] * b[o + 2], r21 = a[o + 6] * b[o + 3] + a[o + 7] * b[o + 4] + a[o + 8] * b[o + 5], r22 = a[o + 6] * b[o + 6] + a[o + 7] * b[o + 7] + a[o + 8] * b[o + 8];
      const bx = b[o + 9] * s, by = b[o + 10] * s, bz = b[o + 11] * s;
      put(k, r00, r01, r02, r10, r11, r12, r20, r21, r22, a[o + 9] * s - (r00 * bx + r01 * by + r02 * bz), a[o + 10] * s - (r10 * bx + r11 * by + r12 * bz), a[o + 11] * s - (r20 * bx + r21 * by + r22 * bz)); }
    this.rigid.forEach((r, j) => { r.o.updateWorldMatrix(true, false); const e = m4.multiplyMatrices(r.o.matrixWorld, r.inv).elements; put(nS + j, e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10], e[12], e[13], e[14]); });
    const R = this.rest, N0 = this.n0, P = this.pos, N = this.nor, II = this.ii, WW = this.ww;
    for (let v = 0, n = this.m.nv; v < n; v++) {
      const v4 = v * 4, v3 = v * 3, q0 = II[v4] * 8; let rx = 0, ry = 0, rz = 0, rw = 0, dx = 0, dy = 0, dz = 0, dw = 0;
      for (let e = 0; e < 4; e++) { let w = WW[v4 + e]; if (w === 0) continue; const q = II[v4 + e] * 8; if (Q[q] * Q[q0] + Q[q + 1] * Q[q0 + 1] + Q[q + 2] * Q[q0 + 2] + Q[q + 3] * Q[q0 + 3] < 0) w = -w; rx += Q[q] * w; ry += Q[q + 1] * w; rz += Q[q + 2] * w; rw += Q[q + 3] * w; dx += Q[q + 4] * w; dy += Q[q + 5] * w; dz += Q[q + 6] * w; dw += Q[q + 7] * w; }
      const il = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw); rx *= il; ry *= il; rz *= il; rw *= il; dx *= il; dy *= il; dz *= il; dw *= il;
      const px = R[v3], py = R[v3 + 1], pz = R[v3 + 2], ax = ry * pz - rz * py + rw * px, ay = rz * px - rx * pz + rw * py, az = rx * py - ry * px + rw * pz;
      P[v3] = px + 2 * (ry * az - rz * ay) + 2 * (rw * dx - dw * rx + ry * dz - rz * dy); P[v3 + 1] = py + 2 * (rz * ax - rx * az) + 2 * (rw * dy - dw * ry + rz * dx - rx * dz); P[v3 + 2] = pz + 2 * (rx * ay - ry * ax) + 2 * (rw * dz - dw * rz + rx * dy - ry * dx);
      const nx = N0[v3], ny = N0[v3 + 1], nz = N0[v3 + 2], bx = ry * nz - rz * ny + rw * nx, by = rz * nx - rx * nz + rw * ny, bz = rx * ny - ry * nx + rw * nz;
      N[v3] = nx + 2 * (ry * bz - rz * by); N[v3 + 1] = ny + 2 * (rz * bx - rx * bz); N[v3 + 2] = nz + 2 * (rx * by - ry * bx);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    this.ms += performance.now() - t0; this.frames++;
  }

  // 'model': the model alone (the figure's own parts not drawn, its shadow kept); 'ours': the figure alone; 'both'
  show(mode) {
    const f = this.fig; this.mesh.visible = mode !== 'ours';
    f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow) return; if (o.userData.msVis === undefined) o.userData.msVis = o.material.visible; });
    const keep = new Set(); for (const w of f.weaponParts || []) for (const o of [w.g, w.saya, w.kojiri]) if (o) o.traverse((c) => keep.add(c)); if (f.guns) for (const k in f.guns) f.guns[k].traverse((c) => keep.add(c));
    const hide = mode === 'model'; f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow || keep.has(o)) return; if (o.userData.msLayer === undefined) o.userData.msLayer = o.layers.mask; o.layers.mask = hide ? 0 : o.userData.msLayer; });
  }
  stats() { return { msPerFrame: +(this.ms / Math.max(1, this.frames)).toFixed(2), frames: this.frames }; }
}
