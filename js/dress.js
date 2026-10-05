// ─── Counterstance · the heroes' bodies and clothes (CS-006) ────────────────────────────────────────────────────────
// The heroes are shadows in the shapes of their clothes. The user chose it (2026-10-03, after two dressed passes: "Clyde, especially
// his face and hair look god awful... I don't think expressions are working at all... both their animations continue to look much
// worse now that they are much more humanoid"; then, from four looks side by side: "Shadow shapes"):
//   THE INK FIGURE'S LAW: near-black, a crisp rim from the moon and the fires (the dark silhouette "makes the animations look WAY
//   better than they are", 2026-09-28), so the line of action reads, and the motion with it.
//   THEIR CLOTHES AS SHAPES: each limb and the torso one surface lofted through the solved joints every frame, the clothes the same
//   kind of surface shaped as the garment: the outfits the user and their wife chose (Vee's cropped shirt, wide trousers and 2B's
//   boots cut at the ankle; Clyde's hooded henley, cargo joggers and wrapped shins), Vee busty with exaggerated hips, Clyde "like
//   David after Episode 6".
//   COLOUR ONLY IN THE LIGHT: the rim takes the colour of what it lands on, the dark keeps a breath of it, and a parry's flash shows
//   them in full for a moment.
//   ONE BRIGHT THING THAT MOVES (Journey's scarf, and the old look's real star): Vee's scarf, Clyde's trailing wraps; both turn gold
//   with the Weight.
//   CLOTH THAT MOVES: loose rings ride on springs (Vee's trousers flow and flare, her shirt pulls and billows; Clyde's hem sways, his
//   hood bounces); hair and the wraps' ends are ropes.
//   NO FACES: emotion is body language, and a close-up of their eyes at the big moments (CutIn, hud.js).
// Settings → Characters: "Ink silhouettes" (the old capsule figures). The pose system, hitboxes and co-op are untouched.
'use strict';

// ── the shadow: shared numbers, so the whole cast is tuned together. uHint: how much of its colour the dark keeps (linear light:
// 0.02 of a cream shirt is about 13% warm grey on screen, of black trousers nothing); uRimMix: how much the edge takes the colour it lands
// on; uShow: how much of it a parry's flash shows ──
const SHADE = { uBase: { value: new THREE.Color('#0a0910') }, uHint: { value: 0.02 }, uRimMix: { value: 0.65 }, uRimB: { value: 1.0 }, uShow: { value: 0.28 } };
const ShadowShader = {
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uAlbedo: { value: new THREE.Color('#888888') }, uRim: { value: new THREE.Color('#efe8d8') }, uRimI: { value: 1.0 }, uTint: { value: 1 }, uKeep: { value: 0 }, uGloss: { value: 0 },
    uFlat: { value: 0 }, uFlatColor: { value: new THREE.Color('#000') }, uHit: { value: 0 }, uVein: { value: 0 }, uVeinT: { value: 0 },
    uBandLo: { value: 0.64 }, uBandHi: { value: 0.9 }, uBandSide: { value: 0 },
    uAlpha: { value: 1 }, uLit: { value: 1 }, uMoonDir: { value: LightRig.moonDir }, uFireDir: { value: LightRig.fireDir },
    uFlashPos: { value: LightRig.flashPos }, uFlashColor: { value: LightRig.flashColor }, uFlashI: { value: 0 },
  }]),
  vertexShader: InkShader.vertexShader,
  fragmentShader: /* glsl */`
    #include <common>
    #include <fog_pars_fragment>
    #include <clipping_planes_pars_fragment>
    uniform vec3 uAlbedo, uBase, uRim, uFlatColor, uMoonDir, uFireDir, uFlashPos, uFlashColor;
    uniform float uRimI, uTint, uKeep, uGloss, uFlat, uHit, uFlashI, uAlpha, uLit, uVein, uVeinT, uHint, uRimMix, uRimB, uShow, uBandLo, uBandHi, uBandSide;
    varying vec3 vN; varying vec3 vW; varying vec3 vV;
    void main() {
      #include <clipping_planes_fragment>
      if (uFlat > 0.5) { gl_FragColor = vec4(uFlatColor, 1.0); return; }
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; // (an open garment's inside is in its own shadow, not all edge)
      float edge = 1.0 - clamp(dot(n, vV), 0.0, 1.0);
      float moon = clamp(dot(n, uMoonDir) * 0.75 + 0.35, 0.0, 1.0), fire = clamp(dot(n, -uFireDir) * 1.2 - 0.1, 0.0, 1.0);
      // the ink figure's rim: crisp, not a glow. uBandSide > 0 (the suits, after the user's Alien X references): wide and hard on the lit
      // side, thinning to nothing on the far one, so it ends in tapered points
      float lo = uBandLo + uBandSide * (1.0 - moon) * 0.45;
      float band = smoothstep(lo, lo + (uBandHi - uBandLo), edge) * (1.0 - 0.6 * smoothstep(0.55, 0.95, n.y));
      vec3 col = mix(uBase, uAlbedo, uHint + uKeep) * (0.8 + 0.4 * moon); // the dark, with a breath of the colour (a signature keeps more)
      float l = dot(uAlbedo, vec3(0.3, 0.59, 0.11));
      vec3 rimA = uAlbedo * (max(l, 0.25) / max(l, 0.001)) * 1.7 + 0.04; // the colour it lands on, lifted so a dark cloth's edge still shows its hue
      col += mix(uRim, rimA, uRimMix * uTint) * uRimI * uRimB * band * (0.3 + moon * moon); // (0.3: a faint edge on the moon's far side too, so a shape always closes; uTint: less colour while the rim is a signal, the gather's gold, a tier)
      col += vec3(1.0, 0.36, 0.14) * band * fire * 0.7; // the fires' warm edge
      if (uGloss > 0.0) { vec3 h = normalize(uMoonDir + vV); col += vec3(0.9, 0.92, 1.0) * uGloss * smoothstep(0.93, 0.975, dot(n, h)) * 0.6; } // patent leather: one tiny hard highlight
      col *= uLit; // lights out takes them, as it takes the world
      vec3 toF = uFlashPos - vW; float fd = length(toF);
      float fdot = dot(n, toF / fd), flash = uFlashI / (1.0 + fd * fd * 0.6);
      col += uFlashColor * flash * (uAlbedo * uShow * smoothstep(0.1, 0.32, fdot) + (0.04 + 1.4 * band) * clamp(fdot * 0.8 + 0.2, 0.0, 1.0)); // a flash shows who they are, for a moment: their colours on the side it lights, a hard edge (a flat fill made a grey mannequin)
      if (uVein > 0.0) { float vn = abs(sin(vW.x * 7.0 + sin(vW.y * 11.0 + uVeinT * 1.5) * 1.6) * sin(vW.z * 9.0 + vW.y * 5.0)); col += vec3(1.0, 0.16, 0.22) * uVein * smoothstep(0.06, 0.0, vn) * (0.4 + band); }
      col = mix(col, vec3(1.0), uHit * (0.15 + 0.85 * band));
      gl_FragColor = vec4(col, uAlpha);
      #include <fog_fragment>
    }`,
};
function makeShadow(albedo, { gloss = 0, side = THREE.FrontSide, rimK = 1, keep = 0 } = {}) {
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(ShadowShader.uniforms), vertexShader: ShadowShader.vertexShader, fragmentShader: ShadowShader.fragmentShader, fog: true, clipping: true, side });
  m.uniforms.uAlbedo.value.set(albedo); m.uniforms.uGloss.value = gloss; m.uniforms.uKeep.value = keep; m._rimK = rimK; Object.assign(m.uniforms, SHADE); // (the shared numbers, by reference)
  m.uniforms.uMoonDir.value = LightRig.moonDir; m.uniforms.uFireDir.value = LightRig.fireDir; m.uniforms.uFlashPos.value = LightRig.flashPos; m.uniforms.uFlashColor.value = LightRig.flashColor;
  Lit.shader(m); inkMats.push(m); // (the ink frames flatten it like every figure)
  return m;
}

const _LV = [0, 0, 0], _XZ = [0, 0];
// ── a lofted surface: rings of vertices, each placed by its own frame; normals from the grid (cheap, smooth, every frame) ──
class Loft {
  constructor(R, S, mat, closed = true) {
    this.R = R; this.S = S; this.closed = closed; const C = this.C = closed ? S + 1 : S, n = R * C;
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); const uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const k = i * C + j; uv[k * 2] = j / (C - 1); uv[k * 2 + 1] = i / (R - 1); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.geo = g; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  // ring i: from c along x/z (the ring's plane) and y (along the surface), fn(θ, j) → [lx, ly, lz]; θ over [t0, t1]
  ring(i, c, X, Y, Z, fn, t0 = 0, t1 = TAU) {
    const P = this.pos, C = this.C; let o = i * C * 3;
    for (let j = 0; j < C; j++) { const th = this.closed ? t0 + (t1 - t0) * (j / this.S) : t0 + (t1 - t0) * (j / (C - 1)), l = fn(th, j); P[o++] = c.x + X.x * l[0] + Y.x * l[1] + Z.x * l[2]; P[o++] = c.y + X.y * l[0] + Y.y * l[1] + Z.y * l[2]; P[o++] = c.z + X.z * l[0] + Y.z * l[1] + Z.z * l[2]; }
  }
  commit() {
    const P = this.pos, N = this.nor, R = this.R, C = this.C, cl = this.closed;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      let jm = j - 1, jp = j + 1; if (cl) { if (jm < 0) jm = C - 2; if (jp >= C) jp = 1; } else { jm = Math.max(0, jm); jp = Math.min(C - 1, jp); }
      const im = Math.max(0, i - 1), ip = Math.min(R - 1, i + 1), a = (i * C + jm) * 3, b = (i * C + jp) * 3, c = (im * C + j) * 3, d = (ip * C + j) * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1, k = (i * C + j) * 3; N[k] = nx / L; N[k + 1] = ny / L; N[k + 2] = nz / L;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
}

// ── along a joint chain: corners rounded (so an elbow or a knee bends as a curve), sampled by arc length ──
const _dc = { p: new V3(), t: new V3() }, _da = new V3(), _db = new V3(), _dx = new V3(), _dz = new V3(), _dr = new V3(), _du = new V3(0, 1, 0), _dv = new V3();
class Chain {
  constructor() { this.pts = []; this.dirs = []; this.lens = []; this.L = 0; }
  set(pts, round = 0.06) {
    this.pts = pts; this.round = round; this.L = 0; this.lens.length = 0;
    while (this.dirs.length < pts.length - 1) this.dirs.push(new V3());
    for (let k = 0; k < pts.length - 1; k++) { const d = this.dirs[k].subVectors(pts[k + 1], pts[k]), l = d.length() || 1e-4; d.divideScalar(l); this.lens.push(l); this.L += l; }
    return this;
  }
  at(s) { // → _dc.p, _dc.t
    const n = this.lens.length; let k = 0, s0 = 0; s = clamp(s, 0, this.L);
    while (k < n - 1 && s > s0 + this.lens[k]) { s0 += this.lens[k]; k++; }
    const loc = s - s0, P = this.pts, D = this.dirs, near = (l0, l1) => Math.min(this.round, 0.45 * l0, 0.45 * l1);
    if (k > 0) { const d = near(this.lens[k - 1], this.lens[k]); if (loc < d) return this.bez(P[k], D[k - 1], D[k], d, (loc + d) / (2 * d)); }
    if (k < n - 1) { const d = near(this.lens[k], this.lens[k + 1]); if (loc > this.lens[k] - d) return this.bez(P[k + 1], D[k], D[k + 1], d, (loc - (this.lens[k] - d)) / (2 * d)); }
    _dc.p.copy(P[k]).addScaledVector(D[k], loc); _dc.t.copy(D[k]); return _dc;
  }
  bez(B, t1, t2, d, w) {
    _da.copy(B).addScaledVector(t1, -d); _db.copy(B).addScaledVector(t2, d); const a = (1 - w) * (1 - w), b = 2 * (1 - w) * w, c = w * w;
    _dc.p.set(_da.x * a + B.x * b + _db.x * c, _da.y * a + B.y * b + _db.y * c, _da.z * a + B.z * b + _db.z * c);
    _dc.t.set((B.x - _da.x) * (1 - w) + (_db.x - B.x) * w, (B.y - _da.y) * (1 - w) + (_db.y - B.y) * w, (B.z - _da.z) * (1 - w) + (_db.z - B.z) * w).normalize(); return _dc;
  }
}
// a ring's frame round a direction t: x toward ref (the front of a limb), z = t × x
function limbFrame(t, ref, X, Z) {
  X.copy(ref).addScaledVector(t, -t.dot(ref)); let l = X.length();
  if (l < 0.35) { _dr.copy(_du).addScaledVector(t, -t.dot(_du)); X.addScaledVector(_dr, (0.35 - l) * 3); l = X.length(); } // pointing along its own front: lean on up, smoothly
  X.divideScalar(l || 1); Z.crossVectors(t, X);
}
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const shoulderDome = (u) => u < 0.03 ? Math.sqrt(Math.max(0.06, 1 - ((0.03 - u) / 0.075) ** 2)) : 1; // a sleeve's top rounds off just above the joint, under the shoulder line (higher, it stood up like a pad)
const lobe = (th, c, w) => { const d = wrapAngle(th - c) / w; return Math.exp(-d * d); };
// a profile: rows of [v, ...values] sampled smoothly (Catmull-Rom on each column)
function profileAt(rows, v, out) {
  let i = 0; while (i < rows.length - 2 && v > rows[i + 1][0]) i++;
  const r1 = rows[i], r2 = rows[i + 1], r0 = rows[Math.max(0, i - 1)], r3 = rows[Math.min(rows.length - 1, i + 2)], t = clamp01((v - r1[0]) / ((r2[0] - r1[0]) || 1));
  for (let c = 1; c < r1.length; c++) { const p0 = r0[c], p1 = r1[c], p2 = r2[c], p3 = r3[c]; out[c - 1] = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); }
  return out;
}
// the head's jaw: the lower half drawn in (Vee's to a soft point, Clyde's square); the face patch wears the same shape
function jawShape(g, R, jaw, long = 0) { // long: the lower face drawn down further (a longer face, a firmer chin; Clyde's bodies B-D)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / R; if (y < 0) { const q = Math.pow(-y, 1.6); p.setX(i, p.getX(i) * (1 - jaw * q)); p.setZ(i, p.getZ(i) * (1 - jaw * 0.45 * q)); p.setY(i, p.getY(i) * (1 + (0.1 + long) * -y)); } }
  g.computeVertexNormals(); return g;
}
// the head (CS-192): a skull, not a ball. In the dark a head is all outline, so its profile carries it: the cranium fuller behind and
// above, the face a flatter plane with a brow, a small nose and a chin, the temples drawn in, the cheekbones out; then the jaw
function headGeometry(R, jaw, long = 0) {
  const g = new THREE.SphereGeometry(R, 40, 28), p = g.attributes.position, G = (x, w) => Math.exp(-(x / w) * (x / w));
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = x / R, ny = y / R, nz = z / R, front = Math.max(0, nz);
    if (nz < 0) z *= 1 + 0.12 * -nz * sstep(-0.45, 0.35, ny); // the back of the skull
    if (ny > 0) y *= 1 + 0.05 * ny;
    if (nz > 0.3) z *= 1 - 0.07 * sstep(0.3, 0.9, nz) * sstep(-0.85, -0.3, ny) * (1 - sstep(0.35, 0.6, ny)); // the face's plane
    x *= (1 - 0.05 * G(ny - 0.15, 0.3) * sstep(0, 0.6, nz)) * (1 + 0.035 * G(ny + 0.12, 0.16) * sstep(0.2, 0.7, nz)); // temples in, cheekbones out
    z += R * (0.03 * G(ny - 0.24, 0.07) * G(nx, 0.38) * front + 0.085 * G(nx, 0.085) * G(ny + 0.12, 0.13) * front * front + 0.03 * G(nx, 0.2) * G(ny + 0.74, 0.09) * front); // brow, nose, chin
    p.setXYZ(i, x, y, z);
  }
  return jawShape(g, R, jaw, long);
}
// hair as clumps, the way anime draws it (RESEARCH "The models": "start with small, almost jagged shapes at the hairline, then let
// everything open up into bigger, flowing sections as it moves back"; slicked back, the clumps converge at the back of the head;
// volume is lift at the roots). Each clump is a tube along a path over the scalp, wide across the head and thin off it, tapering to
// its tip. A path's points are [γ, x, r]: γ up from the front over the crown to the back (24° the hairline, 90° the crown, 180°
// straight back, 220° the nape), x across (+ one side, − the other), r in head radii. Each vertex keeps how far along its clump it
// is (the tips sway: w)
function clumpHair(R, clumps) {
  const pos = [], idx = [], wt = [], c = new V3(), t = new V3(), n = new V3(), bn = new V3(), q = new V3();
  for (const cl of clumps) {
    const pts = cl.path, N = cl.seg || 12, S = cl.sides || 8, base = pos.length / 3, m = pts.length - 1;
    const at = (u, out) => {
      const f = Math.min(m - 1e-6, Math.max(0, u) * m), i = Math.floor(f), k = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(m, i + 2)];
      const cr = (a, b, e, d) => 0.5 * (2 * b + (-a + e) * k + (2 * a - 5 * b + 4 * e - d) * k * k + (-a + 3 * b - 3 * e + d) * k * k * k);
      const g = cr(p0[0], p1[0], p2[0], p3[0]); return out.set(cr(p0[1], p1[1], p2[1], p3[1]), Math.sin(g), Math.cos(g)).normalize().multiplyScalar(cr(p0[2], p1[2], p2[2], p3[2]) * R);
    };
    for (let i = 0; i <= N; i++) {
      const u = i / N; at(u, c); at(u + 0.01, q); t.subVectors(q, c).normalize();
      n.copy(c).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); bn.crossVectors(t, n); // n: off the head, bn: across it
      const w = cl.w * R * Math.pow(Math.max(0, 1 - u), cl.taper ?? 0.9) * (u < 0.1 ? 0.7 + 3 * u : 1) + 0.0008, th = w * (cl.flat ?? 0.45);
      for (let j = 0; j < S; j++) { const a = j / S * TAU, ca = Math.cos(a), sa = Math.sin(a), ln = th * (sa > 0 ? sa : sa * 0.55) * (0.4 + 0.6 * Math.abs(sa)); pos.push(c.x + bn.x * ca * w + n.x * ln, c.y + bn.y * ca * w + n.y * ln, c.z + bn.z * ca * w + n.z * ln); wt.push(cl.sway === false ? 0 : u); } // a lens, not a tube: sharp at its sides like a drawn clump, full on top, flatter underneath
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = base + i * S + j, b = base + i * S + (j + 1) % S; idx.push(a, a + S, b, b, a + S, b + S); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.computeVertexNormals();
  return { geo: g, base: Float32Array.from(pos), w: Float32Array.from(wt) };
}
const HAIR = {
  // Clyde: slicked back with heavy volume (the user, 2026-10-04: "just make it flowy heavy volume slick back"): five broad clumps
  // lifting off the hairline, high over the crown, converging behind; two at each side swept back over the ears; two at the back
  // falling to the nape. The ends past the skull sway
  clyde: (() => { const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r], out = [], jit = (i, a) => 1 + a * Math.sin(i * 12.9898 + 4.1);
    [-0.4, -0.27, -0.13, 0, 0.13, 0.27, 0.4].forEach((x0, i) => { // the top: seven broad clumps in two layers, lifting hard off the hairline (a pompadour's volume), high over the crown, converging behind
      const up = i % 2 ? 1 : 1.04, lay = i % 2 ? 0.985 : 1;
      out.push({ w: (Math.abs(x0) > 0.33 ? 0.34 : 0.41) * jit(i, 0.08), flat: 0.5, taper: 0.72, seg: 16, path: [C(23 + (i % 2) * 4, x0, lay), C(48, x0 * 0.97, 1.27 * up), C(86, x0 * 0.88, 1.34 * up), C(134, x0 * 0.66, 1.23 * up), C(180, x0 * 0.42, 1.1), C(214, x0 * 0.3, 1.07), C(240, x0 * 0.27, 1.16)] });
    });
    for (const sd of [1, -1]) {
      out.push({ w: 0.3, flat: 0.4, path: [C(40, sd * 1.1, 1.0), C(120, sd * 1.3, 1.06), C(165, sd * 0.9, 1.07), C(190, sd * 0.42, 1.07), C(206, sd * 0.36, 1.12)] }); // swept back over the ear
      out.push({ w: 0.35, flat: 0.45, seg: 13, path: [C(30, sd * 0.66, 1.03), C(90, sd * 0.68, 1.2), C(148, sd * 0.55, 1.13), C(198, sd * 0.33, 1.07), C(228, sd * 0.27, 1.13)] });
      out.push({ w: 0.36, flat: 0.48, seg: 14, path: [C(110, sd * 0.26, 1.2), C(166, sd * 0.24, 1.14), C(210, sd * 0.21, 1.07), C(240, sd * 0.2, 1.12), C(258, sd * 0.25, 1.32)] }); // the back, flowing past the nape, the ends flicking out
      out.push({ w: 0.28, flat: 0.45, seg: 12, path: [C(140, sd * 0.08, 1.16), C(190, sd * 0.07, 1.09), C(228, sd * 0.06, 1.08), C(250, sd * 0.07, 1.24)] });
    }
    return out; })(),
  // Vee: swept back off her face and gathered into the ponytail at the back of her crown (not round her ears: FB-088)
  vee: (() => { const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r], out = [];
    for (const x0 of [-0.42, -0.14, 0.14, 0.42]) out.push({ w: Math.abs(x0) > 0.3 ? 0.34 : 0.4, flat: 0.4, taper: 0.45, sway: false, path: [C(31, x0, 1.03), C(78, x0 * 0.85, 1.11), C(122, x0 * 0.45, 1.09), C(151, x0 * 0.08, 1.05)] });
    for (const sd of [1, -1]) out.push({ w: 0.3, flat: 0.4, taper: 0.45, sway: false, path: [C(52, sd * 1.15, 1.0), C(108, sd * 1.15, 1.05), C(140, sd * 0.5, 1.05), C(152, sd * 0.08, 1.04)] });
    return out; })(),
};

// ── the heroes ──
// The torso's shape, bottom (the crotch, v below 0) to the neck (v 1): [v, half-width, front depth, back depth, bust, glutes]
// (metres; the ring an ellipse, a little squarer for Clyde; the bust two lobes either side of the breastbone, the glutes two behind)
const VEE_TORSO = [[-0.24, 0.105, 0.08, 0.095, 0, 0.01], [-0.12, 0.185, 0.098, 0.125, 0, 0.05], [0.0, 0.192, 0.095, 0.118, 0, 0.045], [0.14, 0.158, 0.086, 0.1, 0, 0.015], [0.3, 0.11, 0.072, 0.077, 0, 0], [0.44, 0.118, 0.077, 0.081, 0.022, 0], [0.56, 0.132, 0.083, 0.086, 0.1, 0], [0.66, 0.14, 0.082, 0.086, 0.085, 0], [0.76, 0.146, 0.074, 0.084, 0.02, 0], [0.86, 0.148, 0.064, 0.074, 0, 0], [0.93, 0.128, 0.056, 0.064, 0, 0], [0.975, 0.088, 0.05, 0.054, 0, 0], [1.0, 0.048, 0.042, 0.045, 0, 0]]; // (the shoulders round over to the neck and meet the arms)
// Clyde: athletic, a V from the shoulders to a narrower waist (the user, 2026-10-04: "a little too bulky and wide"; it was 15% wider)
const CLYDE_TORSO = [[-0.24, 0.12, 0.092, 0.104, 0, 0], [-0.08, 0.148, 0.1, 0.11, 0, 0.01], [0.1, 0.138, 0.096, 0.1, 0, 0], [0.28, 0.142, 0.1, 0.098, 0, 0], [0.45, 0.172, 0.112, 0.106, 0, 0], [0.6, 0.214, 0.128, 0.117, 0.022, 0], [0.72, 0.238, 0.126, 0.117, 0.017, 0], [0.82, 0.238, 0.11, 0.11, 0, 0], [0.89, 0.21, 0.096, 0.1, 0, 0], [0.95, 0.165, 0.084, 0.088, 0, 0], [0.985, 0.11, 0.074, 0.076, 0, 0], [1.0, 0.08, 0.07, 0.072, 0, 0]];
BUILD.vee = { hipH: 0.96, torso: 0.5, neck: 0.07, headR: 0.098, ua: 0.28, fa: 0.26, th: 0.48, sh: 0.48, sw: 0.16, blade: 0.98, hilt: 0.26, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.05, fa: 0.042, th: 0.08, sh: 0.058, neck: 0.036 } };
BUILD.clyde = { hipH: 0.99, torso: 0.6, neck: 0.06, headR: 0.104, ua: 0.32, fa: 0.3, th: 0.49, sh: 0.49, sw: 0.225, blade: 0.98, hilt: 0.26, r: { torsoW: 0.235, torsoD: 0.13, ua: 0.072, fa: 0.058, th: 0.088, sh: 0.064, neck: 0.062 } };
const DRESS = {
  vee: { build: BUILD.vee, torso: VEE_TORSO, round: 2.0, skin: '#e2ae8c', hair: '#1c1416', ponytail: true, jaw: 0.34,
    cloth: { shirt: '#e6d3ad', cami: '#ecdcbb', trousers: '#1c1a22', boots: '#121118', snap: '#c9c3b8', button: '#2a2630' } },
  clyde: { build: BUILD.clyde, torso: CLYDE_TORSO, round: 2.15, skin: '#b07a52', hair: '#17110f', ponytail: false, jaw: 0.12,
    cloth: { henley: '#2a3d60', button: '#d9d2c3', cord: '#0f0f13', joggers: '#18171c', cuff: '#1e1d23', wraps: '#3b3631', shoes: '#55565e', sole: '#a39c93', pocket: '#141318' } },
};

// Clyde's body, as options (CS-208; the user, 2026-10-05: "he doesn't look great... at all... faar too muscular torso? Bizzarely small
// and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design"). A is him as he was
// (a chest 52 cm across on 0.25 m shoulders, a 0.6 m torso, a head ~9 times into his height: tiny on that frame, the jaw barely
// drawn in). B-D: a bigger, longer head (about 7.5 heads tall), a firmer jaw, a torso and arms a person has. Pause → Try options.
// (the sleeves' and legs' scale is against the 10-04 models pass's clothes, merged 2026-10-05)
// clydeTorso(hip, waist, chest, depth): the ring widths and depths up the torso, from the crotch to the neck, in CLYDE_TORSO's shape
const clydeTorso = (hip, waist, chest, d, neck = 0.085) => [[-0.24, hip * 0.8, d * 0.68, d * 0.76, 0, 0], [-0.08, hip, d * 0.75, d * 0.83, 0, 0.012], [0.1, waist, d * 0.72, d * 0.76, 0, 0], [0.28, lerp(waist, chest, 0.2), d * 0.76, d * 0.75, 0, 0],
  [0.45, lerp(waist, chest, 0.55), d * 0.85, d * 0.8, 0, 0], [0.6, chest * 0.94, d * 0.95, d * 0.86, 0.018, 0], [0.72, chest, d * 0.94, d * 0.86, 0.014, 0], [0.82, chest * 0.97, d * 0.82, d * 0.8, 0, 0],
  [0.89, chest * 0.8, d * 0.7, d * 0.72, 0, 0], [0.95, chest * 0.6, d * 0.62, d * 0.64, 0, 0], [1.0, neck, d * 0.52, d * 0.53, 0, 0]];
const CLYDE_BODIES = {
  A: { build: JSON.parse(JSON.stringify(BUILD.clyde)), torso: CLYDE_TORSO, jaw: 0.12, long: 0 },
  B: { build: { hipH: 1.01, torso: 0.52, neck: 0.09, headR: 0.115, ua: 0.29, fa: 0.27, th: 0.5, sh: 0.5, sw: 0.18, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.052, fa: 0.044, th: 0.08, sh: 0.06, neck: 0.046 } },
    torso: clydeTorso(0.145, 0.135, 0.18, 0.135, 0.07), jaw: 0.3, long: 0.26, armK: 0.76, legK: 0.92 }, // lean: a runner's frame, long legs
  C: { build: { hipH: 0.99, torso: 0.54, neck: 0.085, headR: 0.116, ua: 0.3, fa: 0.28, th: 0.49, sh: 0.49, sw: 0.21, r: { torsoW: 0.22, torsoD: 0.125, ua: 0.064, fa: 0.054, th: 0.09, sh: 0.066, neck: 0.055 } },
    torso: clydeTorso(0.152, 0.142, 0.218, 0.15, 0.08), jaw: 0.26, long: 0.28, armK: 0.88, legK: 1.0 }, // athletic: a clear V, broad shoulders on a chest a person has
  D: { build: { hipH: 0.93, torso: 0.53, neck: 0.075, headR: 0.12, ua: 0.28, fa: 0.26, th: 0.46, sh: 0.46, sw: 0.2, r: { torsoW: 0.24, torsoD: 0.145, ua: 0.07, fa: 0.06, th: 0.1, sh: 0.074, neck: 0.062 } },
    torso: clydeTorso(0.185, 0.19, 0.205, 0.185, 0.084), jaw: 0.2, long: 0.2, armK: 0.94, legK: 1.12 }, // sturdy: thick through the middle, heavy not ripped, shorter legs
  // the suit's (2026-10-06, after the user's Alien X references, RESEARCH): all chest and lats over a narrow waist, a long neck, long
  // arms, a small head drawn to a chin (8.5-9 heads tall: the old complaint was a *round* head, not a small one)
  S: { build: { hipH: 1.0, torso: 0.55, neck: 0.1, headR: 0.1, ua: 0.31, fa: 0.29, th: 0.5, sh: 0.5, sw: 0.22, r: { torsoW: 0.24, torsoD: 0.13, ua: 0.062, fa: 0.05, th: 0.085, sh: 0.06, neck: 0.058 } },
    torso: clydeTorso(0.14, 0.122, 0.248, 0.15, 0.072), jaw: 0.34, long: 0.32 },
};
function applyClydeBody(key) { // into the objects everything already holds (BUILD.clyde for the rig, DRESS.clyde for the clothes)
  const v = CLYDE_BODIES[key] || CLYDE_BODIES.A; Object.assign(BUILD.clyde, v.build, { r: { ...CLYDE_BODIES.A.build.r, ...v.build.r } });
  DRESS.clyde.torso = v.torso; DRESS.clyde.jaw = v.jaw; DRESS.clyde.long = v.long; DRESS.clyde.armK = v.armK || 1; DRESS.clyde.legK = v.legK || 1;
}
// The heroes' outfits (2026-10-06, CS-208; GDD 16.1, agreed with the user over several rounds): full black latex-like bodysuits on
// sleek, attractive bodies; light only in the suits (a core at the lumbar spine, razor-thin streaks from it, two shades of white); over
// them, full black: Vee's flowing trousers, a high ponytail, a thin ribbon at her neck; Clyde's baggy trousers wrapped high up the calf,
// his hands wrapped. Built in steps (the bodies first, then the lights, then the clothes) behind Try options → "Vee's outfit" /
// "Clyde's outfit" (A: the 10-04 outfit, B: the suit), off by default until the user approves.
const OUTFIT = { vee: () => Variant.get('veeLook'), clyde: () => Variant.get('clydeLook') };
function clydeBodyKey() { const b = Variant.get('clydeBody'); return OUTFIT.clyde() !== 'A' && b === 'A' ? 'S' : b; } // (a suit wants a body a person has: C unless another is picked)
applyClydeBody(clydeBodyKey());

// hair, made once: rings from the crown down to a hairline that runs round the head (line(φ): the height it stops at, in head
// radii; φ 0 the front, ±π/2 the sides, π the back), bulked out by vol(θ, φ)
function hairGeometry(R, line, vol) {
  const NA = 32, NL = 10, pos = [], idx = [];
  for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
    const ph = (j / NA) * TAU - Math.PI, yl = clamp(line(ph), -0.98, 0.98), thMax = Math.acos(yl), th = (i / NL) * thMax, r = R * (1 + vol(th, ph));
    pos.push(Math.sin(th) * Math.sin(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.cos(ph) * r);
  }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a hand, made once: most of the time it holds a grip, so a fist, a block rounded between a cube and a sphere (an ellipsoid read as
// a blob up close); the thumb is its own small shape
function fistGeometry() {
  const g = new THREE.SphereGeometry(1, 14, 11), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.pow(Math.abs(x) ** 3.2 + Math.abs(y) ** 3.2 + Math.abs(z) ** 3.2, -1 / 3.2); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
// a static shoe or boot, made once: a lofted sole from the heel (z −) to the toe (z +), its height and width along it; heel: lift
function footGeometry(len, back, wide, high, toe, heel = 0, round = 1) {
  const R = 14, S = 12, pos = [], idx = [];
  for (let i = 0; i < R; i++) {
    const u = i / (R - 1), z = -back + u * len, w = wide * (Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) * 0.75 + 0.25) * (u > 0.82 ? 1 - (u - 0.82) / 0.18 * (1 - toe) : 1);
    const h = high * (1 - u * 0.62) + 0.012, lift = heel * (1 - sstep(0.25, 0.62, u)); // the heel raised, the ball on the ground
    for (let j = 0; j <= S; j++) { const a = j / S * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(c * w, lift + Math.max(0, s) * h + Math.min(0, s) * 0.012 + h * 0.02, z + Math.abs(c) * 0.004 * round); }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

class HeroFigure extends Figure {
  constructor(build, look, opts) {
    super(build, opts);
    this.look = look; this.mats = []; this.lofts = []; this.ropes = []; this.lastT = null; this.vel = new V3(); this.lastPos = null; this.speedK = 0;
    this.prim = [this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL, this.eye];
    const D = this.dress = new THREE.Group(); this.group.add(D);
    const T = (hex, o) => { const m = makeShadow(hex, o); this.mats.push(m); return m; };
    const loft = (R, S, mat, closed = true) => { const l = new Loft(R, S, mat, closed); D.add(l.mesh); this.lofts.push(l); return l; };
    const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; D.add(m); return m; };
    const L = look, c = L.cloth, b = build;
    this.mSkin = T(L.skin); this.mHair = T(L.hair, { rimK: 0.45 }); // (hair keeps a thinner edge than skin and cloth: brighter, its clumps striped like a helmet)
    this.headM = mesh(headGeometry(b.headR, L.jaw, L.long || 0), this.mSkin);
    { const eg = new THREE.SphereGeometry(1, 12, 9), R0 = b.headR, mE = T(L.skin, { rimK: 0.3 }); for (const sd of [1, -1]) { const e = new THREE.Mesh(eg, mE); e.scale.set(R0 * 0.09, R0 * 0.27, R0 * 0.19); e.position.set(sd * R0 * 0.93, -R0 * 0.1, -R0 * 0.08); e.rotation.y = -sd * 0.22; e.frustumCulled = false; this.headM.add(e); } } // the ears, small and close, a quiet edge (a head without them reads as an egg; bigger, they glowed like headphones)
    if (L.ponytail) { // Vee: swept back off her face into the ponytail; the cap under the clumps
      this.hairM = mesh(hairGeometry(b.headR, (ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3), (th, ph) => 0.05 + 0.04 * lobe(ph, Math.PI, 1.2) * Math.sin(th)), this.mHair);
    } else { // Clyde: tight at the sides under the clumps
      this.hairM = mesh(hairGeometry(b.headR, (ph) => 0.4 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.38 * lobe(ph, Math.PI, 0.9) + 0.08 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th, ph) => 0.03 + 0.02 * Math.cos(th)), this.mHair);
    }
    this.hairC = clumpHair(b.headR, L.ponytail ? HAIR.vee : HAIR.clyde); this.clumpM = mesh(this.hairC.geo, this.mHair); this.hsw = { o: [0, 0, 0], v: [0, 0, 0] };
    this.hairM.material.side = THREE.DoubleSide;
    this.neck = loft(4, 12, this.mSkin);
    this.chains = { armR: new Chain(), armL: new Chain(), legR: new Chain(), legL: new Chain(), neck: new Chain() };
    const handG = fistGeometry(), thumbG = new THREE.SphereGeometry(1, 10, 8); this.hands = [mesh(handG, this.mSkin), mesh(handG, this.mSkin)]; this.thumbs = [mesh(thumbG, this.mSkin), mesh(thumbG, this.mSkin)];
    this.parts = [];
    const who = L === DRESS.vee ? 'vee' : 'clyde', fit = this.outfit = OUTFIT[who]();
    if (fit !== 'A') this.makeSuit(T, loft, mesh, who, fit); else if (who === 'vee') this.makeVee(T, loft, mesh); else this.makeClyde(T, loft, mesh);
    for (const p of this.parts) if (p.sim && p.l) { p.sp = new Float32Array(p.l.R * 3); p.sv = new Float32Array(p.l.R * 3); p.warm = false; }
    // what the body blur smears for each segment (torso, the arms, the legs, the head, the blade): the dark, a breath of the cloth's colour
    const seg = fit !== 'A' ? Array(11).fill('#20232a') : L === DRESS.vee ? [c.shirt, c.shirt, L.skin, c.shirt, L.skin, c.trousers, c.trousers, c.trousers, c.trousers, L.hair, '#000'] : [c.henley, c.henley, L.skin, c.henley, L.skin, c.joggers, c.joggers, c.joggers, c.joggers, L.hair, '#000'];
    this.segBase = seg.map((h) => { const k = new THREE.Color(h); return [0.01 + k.r * 0.06, 0.01 + k.g * 0.06, 0.012 + k.b * 0.06]; });
  }

  // ── Vee: the cream cropped shirt (a spread collar, open in a deep V down to a fitted band with two snaps, the elbow sleeves
  // gathered into wide turned-back cuffs) over a cream camisole with a sweetheart top; black wide-leg trousers, high-waisted, three
  // buttons, flowing to the floor; glossy black heeled ankle boots (2B's, cut at the ankle); the long ponytail ──
  makeVee(T, loft, mesh) {
    const c = this.look.cloth, P = this.parts;
    const shirt = T(c.shirt, { side: THREE.DoubleSide }), cami = T(c.cami), trousers = T(c.trousers, { rimK: 1.15, side: THREE.DoubleSide }), boots = T(c.boots, { gloss: 1, rimK: 1.2 });
    const metal = T(c.snap, { gloss: 2.6 }), btn = T(c.button, { gloss: 1.4 }); // (metal catches the light in tiny bright points: the direction's highlights)
    P.push({ k: 'torso', l: loft(13, 24, this.mSkin), v0: 0.56, v1: 1.0, off: 0 }); // the chest above the camisole, and the shoulders under the shirt
    P.push({ k: 'torso', l: loft(9, 24, cami), v0: 0.38, v1: 0.71, off: 0.004, top: (th) => -0.07 * lobe(th, Math.PI / 2, 0.2) + 0.02 * (lobe(th, Math.PI / 2 - 0.42, 0.4) + lobe(th, Math.PI / 2 + 0.42, 0.4)) - 0.07 * lobe(th, Math.PI * 1.5, 1.1) }); // sweetheart: dipping between the bust, low at the back
    P.push({ k: 'torso', l: loft(15, 28, shirt, false), v0: 0.38, v1: 1.0, off: 0.016, open: (v) => v < 0.42 ? 0.0 : lerp(0.0, 0.6, sstep(0.4, 0.66, v)) - 0.22 * sstep(0.8, 1.0, v), shirt: true, billow: 0.036 }); // open down the front to the band; pulls and billows at speed
    P.push({ k: 'torso', l: loft(4, 24, shirt), v0: 0.3, v1: 0.39, off: 0.014 }); // the fitted band
    P.push({ k: 'collar', l: loft(3, 20, shirt, false) });
    P.push({ k: 'torso', l: loft(4, 24, trousers), v0: 0.2, v1: 0.31, off: 0.012 }); // the trousers' high waistband
    P.push({ k: 'torso', l: loft(7, 24, trousers), v0: -0.13, v1: 0.21, off: 0.016, smooth: 0.85 }); // the seat, over the hips: it stops where the legs take over, so the cloth falls from her hips (lower, it wrapped under her like a balloon)
    for (const side of ['R', 'L']) {
      // the sleeve to below the elbow, gathered, then the wide cuff (it flutters at speed); the forearm and the hand
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(13, 14, shirt), u0: -0.045, u1: 0.68, r: (u, th) => (lerp(0.056, 0.048, u) + 0.006 * Math.sin(u * 46 + th * 2) * sstep(0.45, 0.6, u) + 0.004 * sstep(0.62, 0.68, u)) * shoulderDome(u) });
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(4, 16, shirt, true), u0: 0.62, u1: 0.73, flutter: 0.02, r: (u) => lerp(0.058, 0.08, (u - 0.62) / 0.11) }); // the cuff, standing off the arm and belling out
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(6, 12, this.mSkin), u0: 0.66, u1: 1.0, r: (u) => lerp(0.034, 0.025, (u - 0.66) / 0.34) });
      // the trouser leg: fitted at the hip, then falling wide and loose to just off the floor; its lower half rides on springs (it
      // swings, trails behind her at speed, and the hem flares and ripples)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(16, 22, trousers), u0: -0.04, u1: 0.945, hang: true, flare: 0.18, cloth: { w: (u) => sstep(0.24, 0.92, u), drag: 2.6, grav: 1, shape: 0.03, max: 0.1 }, r: (u, th) => lerp(0.104, 0.13, sstep(0.0, 1.0, u)) * (1 + 0.03 * Math.cos(th * 5) * Math.max(0, Math.cos(th)) * (1 - u)) });
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(8, 10, trousers), u0: 0.42, u1: 0.95, r: (u) => lerp(0.05, 0.04, (u - 0.42) / 0.53) }); // the leg inside them, dark: when the cloth swings away it isn't empty // (wide, not a bell: her boots show under it)
      P.push({ k: 'boot', side, m: mesh(footGeometry(0.255, 0.065, 0.044, 0.08, 0.16, 0.06), boots), shaft: mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.11, 12, 1, true), boots) });
    }
    P.push({ k: 'studs', mat: metal, at: [[0.325, 0], [0.355, 0]], r: 0.009, off: 0.024, list: [] }); // the band's two snaps
    P.push({ k: 'studs', mat: btn, at: [[0.225, 0], [0.255, 0], [0.285, 0]], r: 0.008, off: 0.022, list: [] }); // the waistband's three buttons
    for (const p of P) if (p.k === 'studs') for (let i = 0; i < p.at.length; i++) p.list.push(mesh(new THREE.SphereGeometry(p.r, 8, 6), p.mat));
    this.tieM = mesh(new THREE.TorusGeometry(0.018, 0.007, 6, 12), cami); // the hair tie
    // the ponytail, long (to her waist) and full: in the dark, hair is a shape that moves (the locks at her temples went: "her weird
    // hair coming around her ears", FB-088)
    { const tube = loft(11, 8, this.mHair); this.ropes.push({ hair: 'tail', a: new Rope3(11, 0.07, 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} } }); } // a tube now: it catches the rim like the rest of her (a flat ribbon didn't)
  }

  // ── Clyde: the navy linen hooded henley (the hood down on his back, a three-button placket, drawstrings, the sleeves rolled to the
  // forearm, a curved hem that sways); black cargo joggers (baggy, big flap pockets, long ribbed cuffs); his shins wrapped in teal
  // cloth over grey slip-on shoes, the wrap's ends trailing behind ──
  makeClyde(T, loft, mesh) {
    const c = this.look.cloth, P = this.parts, ka = this.look.armK || 1, kl = this.look.legK || 1; // the sleeves and trouser legs follow the body option (CS-208)
    const henley = T(c.henley, { side: THREE.DoubleSide }), joggers = T(c.joggers, { rimK: 1.15 }), cuff = T(c.cuff), wraps = T(c.wraps), shoes = T(c.shoes, { gloss: 0.3 }), sole = T(c.sole), btn = T(c.button, { gloss: 0.5, rimK: 0.5 }), pocket = T(c.pocket);
    P.push({ k: 'torso', l: loft(15, 26, henley, false), v0: -0.27, v1: 1.0, off: 0.02, offAt: (v) => 0.018 + 0.016 * sstep(0.2, -0.27, v), open: (v) => 0.3 * sstep(0.86, 1.0, v), billow: 0.032, sim: { w: (v) => sstep(0.16, -0.27, v), k0: 240, k1: 38, d: 0.34, drag: 0.014, max: 0.11 }, bottom: (th) => -0.1 * lobe(th, Math.PI * 1.5, 0.9) - 0.06 * lobe(th, Math.PI * 0.5, 0.8) + 0.03 * (lobe(th, 0, 0.5) + lobe(th, Math.PI, 0.5)) }); // fitted over the shoulders and chest (his width), oversized below: the shirt-tail hem, long at the back and front, swings like a short coat
    P.push({ k: 'torso', l: loft(5, 18, this.mSkin, false), v0: 0.86, v1: 1.0, off: 0.021, open: () => 0.0, skinV: true }); // the skin in the placket's V
    P.push({ k: 'placket', m: mesh(new THREE.BoxGeometry(0.034, 0.17, 0.012), henley), studs: [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.009, 8, 6), btn)) });
    P.push({ k: 'hood', l: loft(9, 22, henley, false), sim: { w: (v) => sstep(1.0, 0.6, v), k0: 200, k1: 46, d: 0.28, drag: 0.006, max: 0.09 } }); // down on his back: a roll round the neck, the cloth lying on his shoulder blades
    for (const side of ['R', 'L']) {
      // the sleeve over a big arm: the deltoid rounding into the shoulder, the biceps, then the roll at the forearm
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(14, 16, henley), u0: -0.045, u1: 0.62, r: (u, th) => ka * shoulderDome(u) * (u < 0.14 ? lerp(0.056, 0.084, Math.sin(clamp01((u + 0.04) / 0.18) * Math.PI / 2)) : lerp(0.084, 0.066, (u - 0.14) / 0.48) + 0.008 * lobe(u * 7, 2.0, 0.6) * Math.max(0, Math.cos(th))) * (1 + 0.03 * Math.sin(u * 30 + th) * sstep(0.35, 0.55, u)) });
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(5, 16, henley), u0: 0.55, u1: 0.66, r: (u) => ka * (0.074 + 0.006 * Math.sin((u - 0.55) / 0.11 * Math.PI)) }); // the roll
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(7, 14, this.mSkin), u0: 0.6, u1: 1.0, r: (u) => Math.sqrt(ka) * (lerp(0.052, 0.035, (u - 0.6) / 0.4) + 0.007 * Math.sin((u - 0.6) / 0.4 * Math.PI)) }); // a forearm like a cable
      // the jogger leg: baggy, gathered down into a long ribbed cuff above the wraps (its middle swings a little)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(16, 18, joggers), u0: -0.06, u1: 0.7, sim: { w: (u) => sstep(0.25, 0.5, u) * (1 - sstep(0.5, 0.7, u)), k0: 300, k1: 105, d: 0.4, drag: 0.006, max: 0.055 }, r: (u, th) => (u < 0.56 ? kl * lerp(0.118, 0.108, u / 0.56) : lerp(0.108 * kl, 0.068, sstep(0.56, 0.7, u))) * (1 + 0.05 * Math.sin(u * 22 + th * 3) * sstep(0.3, 0.6, u)) }); // (the legs inside his hip line: they stood out past his body, FB-099)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(6, 16, cuff), u0: 0.68, u1: 0.79, r: (u, th) => 0.061 + 0.003 * Math.cos(th * 16) });
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(10, 16, wraps), u0: 0.77, u1: 0.96, r: (u, th) => lerp(0.057, 0.049, (u - 0.77) / 0.19) + 0.004 * Math.abs(Math.sin(th * 0.5 + u * 60)) }); // the cloth wound round the shin
      P.push({ k: 'pocket', ch: 'leg' + side, m: mesh(new THREE.BoxGeometry(0.022, 0.13, 0.12), pocket), flap: mesh(new THREE.BoxGeometry(0.026, 0.03, 0.13), joggers) }); // (soft and flat: deeper, they read as boxes)
      P.push({ k: 'shoe', side, m: mesh(footGeometry(0.275, 0.075, 0.052, 0.07, 0.62, 0, 1.4), shoes), sole: mesh(footGeometry(0.28, 0.077, 0.055, 0.012, 0.64, 0, 1.4), sole) });
      this.ropes.push({ side, a: new Rope3(6, 0.07, 0, 0.2, 0), b: new Rope3(5, 0.062, 0, 0.2, 0), ra: new Ribbon(6, 0.058, 0.03, c.wraps), rb: new Ribbon(5, 0.05, 0.026, c.wraps) }); // the wrap's ends, trailing
    }
    for (const side of [1, -1]) this.ropes.push({ cord: side, a: new Rope3(5, 0.045, 0, 1.5, 0), ra: new Ribbon(5, 0.012, 0.012, c.cord) }); // the hood's drawstrings
    // his field rig on the left forearm (the tech man: "He makes the salvaged kinetic-field rigs and firearms work again", LORE): a
    // gunmetal bracer with a small amber screen that brightens with his parry streak. His alone; on his arm, not his face, so it
    // never reads as eyes
    const rig = T('#2a2d33', { gloss: 1.6, rimK: 1.2 });
    P.push({ k: 'limb', ch: 'armL', l: loft(6, 14, rig), u0: 0.7, u1: 0.9, r: (u, th) => 0.067 + 0.005 * Math.max(0, Math.cos(th)) * sstep(0.72, 0.76, u) * (1 - sstep(0.84, 0.88, u)) });
    this.screen = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.05), new THREE.MeshBasicMaterial({ color: '#8a4e16', fog: true })); this.screen.frustumCulled = false; this.dress.add(this.screen);
  }

  // ── The suit (GDD 16.1, 2026-10-06): a full black latex-like bodysuit, the body under it shaped as a body is. Step 1 of 3: the bodies
  // alone (the four quick options looked "god awful": tubes, a ball of a head, mittens). Each limb's girth runs from a profile of
  // [u, girth, front, back, side] (u along the limb, 0 at the joint it hangs from; the extras bulge on that side of it): the deltoid
  // capping the shoulder, the biceps in front and the triceps behind, the forearm's swell near the elbow; the glute behind and the quads
  // in front, the knee, the calf behind. All in the hero's own girths (build.r), so the same law dresses both. Latex: one hard, glossy
  // highlight, which shows the form (and every lump: hence the profiles) ──
  makeSuit(T, loft, mesh, who) {
    const P = this.parts, b = this.build, R = b.r, he = who === 'clyde';
    const suit = this.mSuit = T(he ? '#15161b' : '#17151a', { gloss: 0, rimK: 1.1 }); Object.assign(suit.uniforms, { uBandLo: { value: 0.36 }, uBandHi: { value: 0.42 }, uBandSide: { value: 1 } }); // the wide hard rim on the lit side // matte: the shine made him "a robot" (2026-10-06); the references are told by the edge alone
    const eA = b.ua / (b.ua + b.fa), eL = b.th / (b.th + b.sh); // where the elbow and the knee fall along the limb
    // [u, girth, front, back, side]: girth in metres; the bulges as fractions of it
    const ARM = [[-0.04, R.ua * 0.78, 0, 0, 0], [0.03, R.ua * 0.98, 0.02, 0.03, 0.02], [eA * 0.26, R.ua * 1.06, 0.04, 0.05, he ? 0.04 : 0.06], [eA * 0.58, R.ua * 0.98, he ? 0.16 : 0.1, 0.08, 0], [eA * 0.86, R.ua * 0.86, 0.04, 0.02, 0],
      [eA, R.fa * 0.86, 0, 0.04, 0], [eA + (1 - eA) * 0.24, R.fa * 1.06, 0.04, 0.02, he ? 0.1 : 0.06], [eA + (1 - eA) * 0.6, R.fa * 0.82, 0, 0, 0.02], [0.96, R.fa * 0.6, 0, 0, 0]];
    const hk = 1; // (her thighs were fuller: "a bit much", 2026-10-06; the references are slender)
    const LEG = [[-0.05, R.th * 1.12 * hk, 0.02, 0.1, 0.06], [0.04, R.th * 1.24 * hk, 0.06, 0.16, 0.1], [eL * 0.34, R.th * 1.08 * hk, 0.1, 0.04, 0.05], [eL * 0.76, R.th * 0.8, 0.06, 0, 0], [eL, R.sh * 0.86, 0.08, 0, 0],
      [eL + (1 - eL) * 0.26, R.sh * 1.02, 0, 0.2, 0.02], [eL + (1 - eL) * 0.62, R.sh * 0.7, 0, 0.04, 0], [0.97, R.sh * 0.44, 0, 0, 0]]; // (tapering hard to a slim ankle, as the references do)
    // the torso, the suit's: the shoulders slope down into the arms (the shirt's square shoulder line stood up past them like pads),
    // the hips widen to take the tops of the thighs in (her more: the hip line)
    // the torso, the suit's: its top rebuilt from the shoulder joints (2026-10-06: the arms' tops stood up as pads because the torso was
    // narrower than the joints at their height; found by hiding the arms, then the torso, on the model sheet): full width across the
    // collarbones at the joints, then the trapezius sloping up to the neck; below, the chest held inside the joints so the arms hang
    // outside it (the references' lats flare under the armpit); the hips a little wider to take the thighs in (her more)
    const base = this.look.torso, nk = base[base.length - 1], sw = b.sw;
    const below = base.filter((r) => r[0] < 0.8).map(([v, w, f, bk, bu, gl]) => [v, Math.min(w, lerp(w, sw * 0.9, sstep(0.55, 0.8, v))) * (1 + (he ? 0.03 : 0.06) * sstep(0.32, 0.02, v) * sstep(-0.3, -0.12, v)), f, bk, bu, gl]);
    const at = (v) => { const r = []; profileAt(base, v, r); return r; }, top = (v, w) => { const r = at(v); return [v, w, r[1], r[2], 0, 0]; };
    this.torsoRows = [...below, top(0.86, sw * 0.96), top(0.92, sw * 0.92), top(0.96, lerp(sw * 0.62, nk[1], 0.35)), [1.0, nk[1], nk[2], nk[3], 0, 0]];
    const row = [0, 0, 0, 0];
    const girth = (rows, u, th, flat = 1) => { profileAt(rows, u, row); const co = Math.cos(th), si = Math.sin(th), g = row[0] * (1 + row[1] * Math.max(0, co) ** 2 + row[2] * Math.max(0, -co) ** 2 + row[3] * si * si); return g * (1 - (1 - flat) * si * si); };
    P.push({ k: 'torso', l: loft(18, 30, suit), v0: -0.24, v1: 1.0, off: 0.002, smooth: 0.3 }); // the body: the hero's own torso, sealed
    P.push({ k: 'torso', l: loft(4, 22, suit), v0: 1.0, v1: 1.1, off: 0.004 }); // the suit up the neck: a close collar under the jaw (from the trapezius it flared like a turtleneck)
    for (const side of ['R', 'L']) {
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(22, 18, suit), u0: he ? -0.015 : -0.04, u1: 0.97, r: (u, th) => girth(ARM, u, th, u > eA ? 0.86 : 0.94) * shoulderDome(u) }); // (his cap sat up past his shoulder line like a pad: it starts lower)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(24, 18, suit), u0: -0.05, u1: 0.97, r: (u, th) => girth(LEG, u, th, u < eL ? 0.95 : 0.9) });
      P.push({ k: 'boot', side, m: mesh(footGeometry(he ? 0.27 : 0.245, he ? 0.068 : 0.06, he ? 0.046 : 0.038, he ? 0.085 : 0.08, he ? 0.42 : 0.3, he ? 0.012 : 0.03, 1.1), suit) }); // the suit's own feet: sleek, sealed, a lifted heel (hers a little more), the toe drawn to a soft point
    }
    this.neck.mesh.material = suit; for (const h of [...this.hands, ...this.thumbs]) h.material = suit; // gloved; the suit to the jaw
    if (!he) { // her high ponytail (GDD 16.1: kept high, so it swings clear of the core on her back), its tie
      this.tieM = mesh(new THREE.TorusGeometry(0.018, 0.007, 6, 12), suit);
      const tube = loft(11, 8, this.mHair); this.ropes.push({ hair: 'tail', a: new Rope3(11, 0.07, 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} } });
    }
  }

  get dressed() { return !Settings.get('inkLook'); }
  ribbonOn(k) { return !this.dressed || (k === 'scarf' && !!this.look.scarf); } // dressed, a hero wears their own hair, and Vee her scarf (Clyde's bright thing is his wraps)
  setRim(c, i) { super.setRim(c, i); const tint = i === undefined ? 1 : clamp(1 - (i - 1) * 1.4, 0.12, 1); for (const m of this.mats) { m.uniforms.uRim.value.set(c); m.uniforms.uTint.value = tint; if (i !== undefined) m.uniforms.uRimI.value = i * m._rimK; } } // (a brighter rim is a signal: the gather's gold, a tier; it keeps its own colour)
  setHit(v) { super.setHit(v); for (const m of this.mats) m.uniforms.uHit.value = v; }
  setVein(v, t) { super.setVein(v, t); const m = this.mSkin; m.uniforms.uVein.value = v; m.uniforms.uVeinT.value = t; }
  showRopes(v) { for (const r of this.ropes) { r.ra.mesh.visible = v; if (r.rb) r.rb.mesh.visible = v; } }
  setVisible(v) { super.setVisible(v); this.showRopes(v && this.dressed); }
  setHeadVisible(v) { // (first person: the head and its hair step out of the way; the ink head and its band stay hidden)
    if (!this.dressed) return super.setHeadVisible(v);
    this.headM.visible = this.hairM.visible = this.neck.mesh.visible = this.clumpM.visible = v; if (this.tieM) this.tieM.visible = v;
    for (const r of this.ropes) if (r.hair) r.ra.mesh.visible = v;
  }
  dispose() { for (const r of this.ropes) { r.ra.dispose(); if (r.rb) r.rb.dispose(); } super.dispose(); }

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
  clothStep(p, dt, caps, floorY) {
    const l = p.l, R = l.R, C = l.C, S = l.closed ? C - 1 : C, T = l.pos, cf = p.cloth, n = R * C * 3;
    if (!p.cx) { p.cx = new Float32Array(n); p.cxp = new Float32Array(n); p.cw = new Float32Array(R); p.rv = new Float32Array(R * S); p.ra = new Float32Array(R * S); for (let i = 0; i < R; i++) p.cw[i] = cf.w(lerp(p.u0, p.u1, i / (R - 1))); }
    const X = p.cx, Xp = p.cxp, W = p.cw, RV = p.rv, RA = p.ra, L3 = (a, b) => { const x = T[a] - T[b], y = T[a + 1] - T[b + 1], z = T[a + 2] - T[b + 2]; return Math.sqrt(x * x + y * y + z * z); };
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const k = (i * C + j) * 3; RA[i * S + j] = L3(k, (i * C + (j + 1) % S) * 3); RV[i * S + j] = i ? L3(k, k - C * 3) : 0; } // the drawn lengths, once a frame
    if (!p.cwarm || Math.abs(X[0] - T[0]) + Math.abs(X[1] - T[1]) + Math.abs(X[2] - T[2]) > 1.5) { X.set(T); Xp.set(T); p.cwarm = true; }
    const steps = Math.max(1, Math.min(4, Math.round(dt * 120))), h = dt / steps, g = 9.8 * (cf.grav ?? 1) * h * h, kd = Math.min(1, (cf.drag ?? 3) * h), ax = (World.wind || 0) * h, tether = cf.max ?? 0.2, shape = cf.shape ?? 0.03;
    for (let st = 0; st < steps; st++) {
      for (let i = 0; i < R; i++) { // integrate: the air drags each particle toward still air, gravity pulls, the drawn shape is remembered
        const w = W[i], a = shape + (1 - w) * (1 - w) * 0.6;
        for (let j = 0; j < C; j++) {
          const k = (i * C + j) * 3;
          if (w < 0.002) { Xp[k] = X[k] = T[k]; Xp[k + 1] = X[k + 1] = T[k + 1]; Xp[k + 2] = X[k + 2] = T[k + 2]; continue; }
          let vx = X[k] - Xp[k], vy = X[k + 1] - Xp[k + 1], vz = X[k + 2] - Xp[k + 2]; vx += (ax - vx) * kd; vy -= vy * kd; vz -= vz * kd;
          Xp[k] = X[k]; Xp[k + 1] = X[k + 1]; Xp[k + 2] = X[k + 2];
          X[k] += vx * 0.998 + (T[k] - X[k]) * a; X[k + 1] += vy * 0.998 - g * w + (T[k + 1] - X[k + 1]) * a; X[k + 2] += vz * 0.998 + (T[k + 2] - X[k + 2]) * a;
        }
      }
      for (let it = 0; it < 2; it++) {
        for (let i = 1; i < R; i++) { const wa = W[i - 1], wb = W[i]; if (wa + wb < 0.004) continue; for (let j = 0; j < S; j++) this.dist(X, ((i - 1) * C + j) * 3, (i * C + j) * 3, RV[i * S + j], wa, wb); } // down the garment
        for (let i = 0; i < R; i++) { const w = W[i]; if (w < 0.002) continue; for (let j = 0; j < S; j++) this.dist(X, (i * C + j) * 3, (i * C + (j + 1) % S) * 3, RA[i * S + j], w, w); } // round it
        for (let i = 0; i < R; i++) { // the leg inside it, the floor, the tether
          const w = W[i]; if (w < 0.002) continue; const mx = tether * w;
          for (let j = 0; j < S; j++) {
            const k = (i * C + j) * 3; for (const c of caps) this.pushOut(X, k, c); if (X[k + 1] < floorY) X[k + 1] = floorY;
            const dx = X[k] - T[k], dy = X[k + 1] - T[k + 1], dz = X[k + 2] - T[k + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > mx * mx) { const d = Math.sqrt(d2); const f = mx / d; X[k] = T[k] + dx * f; X[k + 1] = T[k + 1] + dy * f; X[k + 2] = T[k + 2] + dz * f; }
          }
        }
      }
    }
    if (l.closed) for (let i = 0; i < R; i++) { const a = i * C * 3, b = (i * C + S) * 3; X[b] = X[a]; X[b + 1] = X[a + 1]; X[b + 2] = X[a + 2]; }
    T.set(X); // the loft draws the cloth
  }
  dist(X, a, b, rest, wa, wb) { // two particles at their drawn distance (the inverse masses wa, wb: a pinned one doesn't move)
    const dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, c = (d - rest) / (d * (wa + wb));
    X[a] += dx * c * wa; X[a + 1] += dy * c * wa; X[a + 2] += dz * c * wa; X[b] -= dx * c * wb; X[b + 1] -= dy * c * wb; X[b + 2] -= dz * c * wb;
  }
  pushOut(X, k, c) { // out of a tapered capsule (a bone and its flesh): [ax, ay, az, bx, by, bz, ra, rb]
    const abx = c[3] - c[0], aby = c[4] - c[1], abz = c[5] - c[2], t = clamp01(((X[k] - c[0]) * abx + (X[k + 1] - c[1]) * aby + (X[k + 2] - c[2]) * abz) / (abx * abx + aby * aby + abz * abz || 1e-9));
    const qx = c[0] + abx * t, qy = c[1] + aby * t, qz = c[2] + abz * t, dx = X[k] - qx, dy = X[k + 1] - qy, dz = X[k + 2] - qz, d2 = dx * dx + dy * dy + dz * dz, r = c[6] + (c[7] - c[6]) * t;
    if (d2 < r * r && d2 > 1e-12) { const f = r / Math.sqrt(d2); X[k] = qx + dx * f; X[k + 1] = qy + dy * f; X[k + 2] = qz + dz * f; }
  }

  update(J, ent) {
    super.update(J, ent);
    const on = this.dressed; for (const m of this.prim) m.visible = !on; this.dress.visible = on; if (this.acc.headband) this.acc.headband.visible = !on;
    if (on) { this.headM.visible = this.hairM.visible = this.neck.mesh.visible = this.clumpM.visible = true; if (this.tieM) this.tieM.visible = true; }
    this.showRopes(on && this.group.visible);
    if (!on) { this.lastPos = null; return; }
    const b = this.build, s = ent.scale || 1, look = this.look, now = Time.real, dt = this.lastT === null ? 0.016 : clamp(now - this.lastT, 0.0001, 0.05); this.lastT = now;
    // how fast the body is going (what the cloth answers): from where the hips were
    if (this.lastPos && dt > 0.0005) { const k = 1 - Math.exp(-dt * 12); this.vel.x += ((J.hip.x - this.lastPos.x) / dt - this.vel.x) * k; this.vel.y += ((J.hip.y - this.lastPos.y) / dt - this.vel.y) * k; this.vel.z += ((J.hip.z - this.lastPos.z) / dt - this.vel.z) * k; }
    (this.lastPos || (this.lastPos = new V3())).copy(J.hip); if (this.vel.length() > 40) this.vel.set(0, 0, 0); // (a teleport isn't speed)
    const spd = Math.hypot(this.vel.x, this.vel.z), sk = this.speedK = clamp01((spd - 2) / 10), tt = ent.time || now;
    // the frames: the pelvis (from the hip joints), the chest, the spine between them
    const Rp = _dx.subVectors(J.hpR, J.hpL).normalize(), Lt = J.neck.distanceTo(J.hip) || 0.5;
    // the pelvis's own up (from the hip joints, which turn with a flip or a spin): world up here knotted the torso in the wheel
    const Up = this._up || (this._up = new V3()); Up.copy(J.hip).multiplyScalar(2).sub(J.hpR).sub(J.hpL); Up.addScaledVector(Rp, -Up.dot(Rp)); if (Up.lengthSq() < 1e-8) Up.set(0, 1, 0); Up.normalize();
    const spine = (v, out, tOut) => { // a point (and its direction) on the spine: straight down below the hips, a curve up to the neck
      if (v < 0) { out.copy(J.hip).addScaledVector(Up, v * Lt); tOut.copy(Up); return; }
      const p1x = J.hip.x + Up.x * Lt * 0.5, p1y = J.hip.y + Up.y * Lt * 0.5, p1z = J.hip.z + Up.z * Lt * 0.5, a = (1 - v) * (1 - v), bb = 2 * (1 - v) * v, cc = v * v;
      out.set(J.hip.x * a + p1x * bb + J.neck.x * cc, J.hip.y * a + p1y * bb + J.neck.y * cc, J.hip.z * a + p1z * bb + J.neck.z * cc);
      tOut.set((p1x - J.hip.x) * (1 - v) + (J.neck.x - p1x) * v, (p1y - J.hip.y) * (1 - v) + (J.neck.y - p1y) * v, (p1z - J.hip.z) * (1 - v) + (J.neck.z - p1z) * v).normalize();
    };
    const C = this._C || (this._C = new V3()), Tn = this._T || (this._T = new V3()), X = this._X || (this._X = new V3()), Z = this._Z || (this._Z = new V3()), row = this._row || (this._row = []);
    const torsoFrame = (v) => { spine(Math.min(v, 1), C, Tn); if (v > 1) C.addScaledVector(Tn, (v - 1) * Lt); const w = sstep(0.1, 0.75, v); X.copy(Rp).lerp(J.cRt, w); X.addScaledVector(Tn, -Tn.dot(X)).normalize(); Z.crossVectors(Tn, X); }; // (Z: forward, X: right)
    const bre = (ent.breathV ?? Math.sin((ent.time || 0) * 1.5) * 0.8) * 0.011; // the breath: the ribcage swells with it (manner, anims.js)
    const xsec = (v, th, off, sm = 0) => { // the torso's ring at v, angle θ (0 right, 90° front, 180° left, 270° back)
      // (the suit has its own torso: sloped shoulders, hips that take the thighs in)
      profileAt(this.torsoRows || look.torso, Math.min(v, 1), row); const co = Math.cos(th), si = Math.sin(th), ex = 2 / look.round, sw = 1 + bre * Math.exp(-(((v - 0.7) / 0.16) ** 2));
      let x = (row[0] * s + off) * Math.sign(co) * Math.pow(Math.abs(co), ex), z = ((si >= 0 ? row[1] : row[2]) * s + off) * Math.sign(si) * Math.pow(Math.abs(si), ex);
      if (row[3] > 0 && si > -0.2) z += row[3] * s * (1 - sm) * (lobe(th, Math.PI / 2 - 0.42, 0.4) + lobe(th, Math.PI / 2 + 0.42, 0.4) + sm * 0.5 * lobe(th, Math.PI / 2, 0.6));
      if (row[4] > 0) z -= row[4] * s * (1 - sm * 0.6) * (lobe(th, Math.PI * 1.5 - 0.45, 0.42) + lobe(th, Math.PI * 1.5 + 0.45, 0.42));
      _XZ[0] = x * sw; _XZ[1] = z * sw; return _XZ;
    };
    const legRef = J.F, armRef = J.cF;
    this.chains.armR.set([J.shR, J.elR, J.haR], 0.05 * s); this.chains.armL.set([J.shL, J.elL, J.haL], 0.05 * s);
    this.chains.legR.set([J.hpR, J.knR, J.ftR], 0.07 * s); this.chains.legL.set([J.hpL, J.knL, J.ftL], 0.07 * s);
    for (const p of this.parts) {
      if (p.k === 'torso') {
        const R = p.l.R;
        // the motion across this ring (local): a shirt billows on the side away from where it's going, and its open front pulls back
        for (let i = 0; i < R; i++) {
          const v = lerp(p.v0, p.v1, i / (R - 1)); torsoFrame(v); const op = p.open ? p.open(v) : 0, edge = i === R - 1 ? p.top : i === 0 ? p.bottom : null;
          if (p.sim) { const w = p.sim.w(v); if (w > 0.001) this.follow(p, i, C, w, dt); }
          const t0 = p.open ? Math.PI / 2 + op : 0, t1 = p.open ? Math.PI / 2 - op + TAU : TAU;
          if (p.skinV) { // only the V of the placket: a narrow strip at the front
            const t0s = Math.PI / 2 - 0.34 * (v - p.v0) / (p.v1 - p.v0), t1s = Math.PI / 2 + 0.34 * (v - p.v0) / (p.v1 - p.v0);
            p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(v, th, 0.003); _LV[0] = q[0]; _LV[1] = 0; _LV[2] = q[1]; return _LV; }, t0s, t1s); continue;
          }
          const vx = this.vel.dot(X), vz = this.vel.dot(Z), vl = Math.hypot(vx, vz) || 1, bil = p.billow ? p.billow * sk * sstep(0.95, 0.5, v) : 0, off = p.offAt ? p.offAt(v) : p.off;
          p.l.ring(i, C, X, Tn, Z, (th) => {
            const q = xsec(v, th, off, p.smooth || (p.shirt ? 0.25 : 0)); let x = q[0], z = q[1];
            if (bil) { const co = Math.cos(th), si = Math.sin(th), away = Math.max(0, -(co * vx + si * vz) / vl), f = bil * (away + 0.35 * Math.sin(tt * 21 + th * 4 + v * 14)); x += co * f; z += si * f;
              if (p.open) { const ed = Math.max(lobe(th, Math.PI / 2 + op, 0.5), lobe(th, Math.PI / 2 - op + TAU, 0.5)); x -= vx / vl * ed * bil * 0.8; z -= vz / vl * ed * bil * 0.8; } } // the open edges pulled back
            _LV[0] = x; _LV[1] = edge ? edge(th) * Lt : 0; _LV[2] = z; return _LV; }, t0, t1);
        }
        p.l.commit();
      } else if (p.k === 'limb') {
        const ch = this.chains[p.ch], Lc = ch.L, R = p.l.R, ref = p.ch[0] === 'l' ? legRef : armRef;
        for (let i = 0; i < R; i++) {
          const u = lerp(p.u0, p.u1, i / (R - 1)); let at;
          if (u < 0) { at = ch.at(0); _da.copy(at.p).addScaledVector(at.t, u * Lc); _dc.p.copy(_da); at = _dc; } else at = ch.at(u * Lc);
          C.copy(at.p); Tn.copy(at.t);
          if (p.hang) { const h = sstep(0.55, 1.0, u); Tn.lerp(_db.set(0, -1, 0), h * 0.85).normalize(); } // a wide hem hangs: its rings tip level
          let w = 0; if (p.sim) { w = p.sim.w(u); if (w > 0.001) this.follow(p, i, C, w, dt); }
          limbFrame(Tn, ref, X, Z);
          const fl = p.flare ? 1 + p.flare * sk * sstep(0.5, 1, u) : 1, rip = p.flare ? 0.02 * (0.3 + sk) * w : 0, flut = p.flutter ? p.flutter * sk : 0;
          p.l.ring(i, C, X, Tn, Z, (th) => { const r = p.r(u, th) * s * fl * (1 + rip * Math.sin(th * 3 - tt * 13 + u * 7) + flut * Math.sin(tt * 30 + th * 5)); _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r; return _LV; });
        }
        if (p.cloth) { const L = p.ch === 'legR', a = L ? J.hpR : J.hpL, k = L ? J.knR : J.knL, f = L ? J.ftR : J.ftL, cp = p.caps || (p.caps = [new Float32Array(8), new Float32Array(8)]);
          cp[0].set([a.x, a.y, a.z, k.x, k.y, k.z, 0.084 * s, 0.062 * s]); cp[1].set([k.x, k.y, k.z, f.x, f.y + 0.03 * s, f.z, 0.06 * s, 0.047 * s]); // the leg inside it: thigh, knee, calf
          this.clothStep(p, dt, cp, ent.y + 0.006); }
        p.l.commit();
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
      } else if (p.k === 'studs') {
        p.at.forEach(([v, th0], i) => { torsoFrame(v); const q = xsec(v, Math.PI / 2 + th0, p.off); p.list[i].position.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); p.list[i].scale.setScalar(s); });
      } else if (p.k === 'boot' || p.k === 'shoe') {
        const ft = p.side === 'R' ? J.ftR : J.ftL, kn = p.side === 'R' ? J.knR : J.knL, q = this._fq || (this._fq = new THREE.Quaternion());
        _db.copy(J.F).addScaledVector(J.Rt, p.side === 'R' ? 0.12 : -0.12).setY(0).normalize(); q.setFromUnitVectors(_dz.set(0, 0, 1), _db);
        for (const m of [p.m, p.sole]) if (m) { m.position.copy(ft); m.quaternion.copy(q); m.scale.setScalar(s); }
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
    for (const p of this.parts) if (p.sim) p.warm = true;
    { const S = this.segs, big = look === DRESS.clyde, rad = big ? [0.19, 0.078, 0.057, 0.078, 0.057, 0.115, 0.095, 0.115, 0.095, 0.112] : [0.16, 0.056, 0.045, 0.056, 0.045, 0.1, 0.12, 0.1, 0.12, 0.1]; for (let i = 0; i < rad.length; i++) S[i][2] = rad[i] * s; } // the afterimages and blur take the dressed shape
    // the neck, the head, the hair
    const hu = this._hu || (this._hu = new V3()); hu.subVectors(J.head, J.neck).normalize();
    const hc = this._hc || (this._hc = new V3()); hc.copy(J.head).addScaledVector(hu, (look === DRESS.clyde ? -0.034 : -0.024) * s); // seated a little lower than the rig's head point: a shorter neck
    this.chains.neck.set([_da.copy(J.neck).addScaledVector(hu, -0.04 * s), _dv.copy(hc).addScaledVector(hu, -0.03 * s)], 0.01);
    for (let i = 0; i < 4; i++) { const at = this.chains.neck.at(this.chains.neck.L * i / 3); limbFrame(at.t, J.faceF, X, Z); const r = b.r.neck * s * (i === 0 ? 1.18 : 1); this.neck.ring(i, at.p, X, at.t, Z, (th) => { _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r * 1.05; return _LV; }); }
    this.neck.commit();
    _dz.copy(J.faceF); _dx.crossVectors(hu, _dz).normalize(); _dr.crossVectors(_dz, _dx).normalize(); _m4.makeBasis(_dx, _dr, _dz);
    const hq = this._hq2 || (this._hq2 = new THREE.Quaternion()); hq.setFromRotationMatrix(_m4);
    for (const m of [this.headM, this.hairM, this.clumpM]) if (m) { m.position.copy(hc); m.quaternion.copy(hq); }
    this.headM.scale.set(0.93 * s, 1.05 * s, 0.98 * s); this.hairM.scale.setScalar(s); this.clumpM.scale.setScalar(s);
    { // the clumps' ends lag the head and swing back (a spring in the head's own frame; the roots stay on the scalp)
      const hp = this._hpos || (this._hpos = new V3().copy(hc)), hv = this._hv || (this._hv = new V3()); hv.subVectors(hc, hp).divideScalar(Math.max(dt, 1e-4)); hp.copy(hc); if (hv.lengthSq() > 900) hv.set(0, 0, 0);
      const W = this.hsw, tg = [-hv.dot(_dx) * 0.011, -hv.dot(_dr) * 0.008 - 0.004, -hv.dot(_dz) * 0.011], K = 110, Dm = 2 * Math.sqrt(K) * 0.28;
      for (let t = dt; t > 1e-5; t -= 1 / 120) { const h = Math.min(t, 1 / 120); for (let q = 0; q < 3; q++) { W.v[q] += (K * (tg[q] - W.o[q]) - Dm * W.v[q]) * h; W.o[q] = clamp(W.o[q] + W.v[q] * h, -0.045, 0.045); } }
      const H = this.hairC, P = H.geo.attributes.position.array, B = H.base, Wt = H.w, ox = W.o[0] / s, oy = W.o[1] / s, oz = W.o[2] / s;
      if (Math.abs(ox) + Math.abs(oy) + Math.abs(oz) > 1e-5 || H.moved) { for (let i = 0, k = 0; i < Wt.length; i++, k += 3) { const w = Wt[i] > 0.45 ? ((Wt[i] - 0.45) / 0.55) ** 2 : 0; P[k] = B[k] + ox * w; P[k + 1] = B[k + 1] + oy * w; P[k + 2] = B[k + 2] + oz * w; } H.geo.attributes.position.needsUpdate = true; H.moved = true; }
    }
    if (this.tieM) { this.tieM.position.copy(hc).addScaledVector(_dz, -b.headR * 0.95 * s).addScaledVector(_dr, b.headR * 0.5 * s); this.tieM.quaternion.copy(hq); }
    // the hands: mitts along the forearm, the thumb on the inside
    for (const [i, el, ha, sd] of [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      _da.subVectors(ha, el).normalize(); const h = this.hands[i], t = this.thumbs[i], big = look === DRESS.clyde ? 1.14 : 1;
      h.position.copy(ha).addScaledVector(_da, 0.03 * s * big); h.quaternion.setFromUnitVectors(_du, _da); h.scale.set(0.026 * s * big, 0.04 * s * big, 0.034 * s * big);
      _db.crossVectors(_da, J.cRt).normalize(); t.position.copy(ha).addScaledVector(_da, 0.02 * s).addScaledVector(J.cRt, -sd * 0.025 * s * big).addScaledVector(_db, 0.012 * s); t.quaternion.copy(h.quaternion); t.scale.set(0.012 * s * big, 0.028 * s * big, 0.013 * s * big);
    }
    // the ropes: the ponytail, the wrap's ends trailing from the back of the ankles, the drawstrings
    const wind = [World.wind * 2 - this.vel.x * 3, 0.6, -this.vel.z * 3], o = { gravity: 4.5, wind, drag: 0.08, flutter: 14 + spd * 2.4, time: tt, floor: ent.y + 0.02 };
    const wk = streakGlow(ent === Player ? Combat.streak : ent.net && ent.net.sk); // the streak's glow (his rig's screen; Vee's is her blade, player.js)
    for (const r of this.ropes) {
      const fresh = !r.ok; r.ok = true;
      if (r.hair) {
        _da.copy(hc).addScaledVector(_dz, -b.headR * 0.98 * s).addScaledVector(_dr, b.headR * 0.5 * s);
        if (fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) r.a.reset(_da.x, _da.y, _da.z);
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 8, flutter: 4 + spd * 0.8, wind: [wind[0] * 0.8, 1.2, wind[2] * 0.8] });
        if (r.tube) { // the ponytail's tube along the rope: full at the tie, swelling a little, then tapering to its point
          const pts = r.a.pts, n = pts.length, tg = this._tg || (this._tg = new V3());
          for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)]; tg.set(e.x - a.x, e.y - a.y, e.z - a.z).normalize(); limbFrame(tg, _dx, X, Z);
            const u = i / (n - 1), rr = ((0.031 + 0.017 * Math.sin(Math.min(1, u * 2.5) * Math.PI)) * (1 - Math.pow(u, 1.5)) + 0.003) * s;
            r.tube.ring(i, pts[i], X, tg, Z, (th) => { _LV[0] = Math.cos(th) * rr; _LV[1] = 0; _LV[2] = Math.sin(th) * rr * 0.72; return _LV; }); }
          r.tube.commit();
        } else { r.ra.update(r.a.pts); r.ra.mat.color.set(look.hair).multiplyScalar(FX.lit * 1.6); }
        continue;
      }
      if (r.cord) { torsoFrame(0.97); const q = xsec(0.97, Math.PI / 2 + r.cord * 0.35, 0.03); _da.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); if (fresh || Math.abs(r.a.pts[0].x - _da.x) > 2) r.a.reset(_da.x, _da.y, _da.z); r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 12, flutter: 2 }); r.ra.update(r.a.pts); r.ra.mat.color.set(look.cloth.cord).multiplyScalar(FX.lit); continue; }
      const ft = r.side === 'R' ? J.ftR : J.ftL, kn = r.side === 'R' ? J.knR : J.knL; _da.subVectors(kn, ft).normalize();
      _db.copy(ft).addScaledVector(_da, 0.22 * s).addScaledVector(J.F, -0.055 * s); // the knot, at the top of the wraps behind
      if (fresh || Math.abs(r.a.pts[0].x - _db.x) + Math.abs(r.a.pts[0].z - _db.z) > 2) { r.a.reset(_db.x, _db.y, _db.z); r.b.reset(_db.x, _db.y, _db.z); }
      const ow = { ...o, gravity: 3.2, drag: 0.1, wind: [wind[0] - J.F.x * 0.9, 0.4, wind[2] - J.F.z * 0.9] }; // light cloth: it rests behind the heel at a stand (it splayed on the floor like claws) and streams on the move
      r.a.update(_db.x, _db.y, _db.z, dt, ow); r.b.update(_db.x, _db.y - 0.01, _db.z, dt, { ...ow, flutter: o.flutter * 1.3, time: tt + 0.7 });
      r.ra.update(r.a.pts); r.rb.update(r.b.pts);
      for (const rb of [r.ra, r.rb]) rb.mat.color.set(look.cloth.wraps).multiplyScalar(FX.lit * 0.55); // dark cloth, like the rest of him (the user, 2026-10-04: "why are Clyde's shoe straps blue still")
    }
    if (this.screen) { // the rig's screen, on the back of his left wrist: a few pixels of amber light, brightening to gold-white with his parry streak
      const ch = this.chains.armL, at = ch.at(0.8 * ch.L); // it faces out from his side with the arm down, up when the forearm comes across his chest
      _da.copy(J.cRt).negate().addScaledVector(at.t, at.t.dot(J.cRt)).multiplyScalar(0.6); _db.copy(_du).addScaledVector(at.t, -at.t.y); _da.addScaledVector(_db, 0.8).normalize();
      _db.crossVectors(_da, at.t).normalize(); _m4.makeBasis(_db, _da, at.t); this.screen.quaternion.setFromRotationMatrix(_m4);
      this.screen.position.copy(at.p).addScaledVector(_da, 0.071 * s); this.screen.scale.setScalar(s);
      this.screen.material.color.set('#8a4e16').lerp(_cg.set('#ffe0a0'), wk).multiplyScalar(FX.lit * (0.7 + 0.9 * wk));
    }
  }
}
const _cg = new THREE.Color();
