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
    uAlpha: { value: 1 }, uLit: { value: 1 }, uMoonDir: { value: LightRig.moonDir }, uFireDir: { value: LightRig.fireDir },
    uFlashPos: { value: LightRig.flashPos }, uFlashColor: { value: LightRig.flashColor }, uFlashI: { value: 0 },
  }]),
  vertexShader: InkShader.vertexShader,
  fragmentShader: /* glsl */`
    #include <common>
    #include <fog_pars_fragment>
    #include <clipping_planes_pars_fragment>
    uniform vec3 uAlbedo, uBase, uRim, uFlatColor, uMoonDir, uFireDir, uFlashPos, uFlashColor;
    uniform float uRimI, uTint, uKeep, uGloss, uFlat, uHit, uFlashI, uAlpha, uLit, uVein, uVeinT, uHint, uRimMix, uRimB, uShow;
    varying vec3 vN; varying vec3 vW; varying vec3 vV;
    void main() {
      #include <clipping_planes_fragment>
      if (uFlat > 0.5) { gl_FragColor = vec4(uFlatColor, 1.0); return; }
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; // (an open garment's inside is in its own shadow, not all edge)
      float edge = 1.0 - clamp(dot(n, vV), 0.0, 1.0);
      float band = smoothstep(0.64, 0.9, edge) * (1.0 - 0.6 * smoothstep(0.55, 0.95, n.y)); // the ink figure's rim: crisp, not a glow
      float moon = clamp(dot(n, uMoonDir) * 0.75 + 0.35, 0.0, 1.0), fire = clamp(dot(n, -uFireDir) * 1.2 - 0.1, 0.0, 1.0);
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

// ── the heroes ──
// The torso's shape, bottom (the crotch, v below 0) to the neck (v 1): [v, half-width, front depth, back depth, bust, glutes]
// (metres; the ring an ellipse, a little squarer for Clyde; the bust two lobes either side of the breastbone, the glutes two behind)
const VEE_TORSO = [[-0.24, 0.105, 0.08, 0.095, 0, 0.01], [-0.12, 0.185, 0.098, 0.125, 0, 0.05], [0.0, 0.192, 0.095, 0.118, 0, 0.045], [0.14, 0.158, 0.086, 0.1, 0, 0.015], [0.3, 0.11, 0.072, 0.077, 0, 0], [0.44, 0.118, 0.077, 0.081, 0.022, 0], [0.56, 0.132, 0.083, 0.086, 0.1, 0], [0.66, 0.14, 0.082, 0.086, 0.085, 0], [0.76, 0.146, 0.074, 0.084, 0.02, 0], [0.86, 0.138, 0.064, 0.074, 0, 0], [0.93, 0.098, 0.055, 0.062, 0, 0], [1.0, 0.045, 0.042, 0.045, 0, 0]];
const CLYDE_TORSO = [[-0.24, 0.13, 0.1, 0.112, 0, 0], [-0.08, 0.165, 0.11, 0.122, 0, 0.01], [0.1, 0.158, 0.108, 0.112, 0, 0], [0.28, 0.165, 0.112, 0.11, 0, 0], [0.45, 0.2, 0.125, 0.12, 0, 0], [0.6, 0.24, 0.142, 0.13, 0.026, 0], [0.72, 0.262, 0.14, 0.13, 0.02, 0], [0.82, 0.262, 0.12, 0.12, 0, 0], [0.89, 0.215, 0.1, 0.106, 0, 0], [0.95, 0.155, 0.088, 0.092, 0, 0], [1.0, 0.088, 0.076, 0.078, 0, 0]];
BUILD.vee = { hipH: 0.96, torso: 0.5, neck: 0.07, headR: 0.098, ua: 0.28, fa: 0.26, th: 0.48, sh: 0.48, sw: 0.16, blade: 0.98, hilt: 0.26, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.05, fa: 0.042, th: 0.08, sh: 0.058, neck: 0.036 } };
BUILD.clyde = { hipH: 0.99, torso: 0.6, neck: 0.055, headR: 0.104, ua: 0.32, fa: 0.3, th: 0.49, sh: 0.49, sw: 0.25, blade: 0.98, hilt: 0.26, r: { torsoW: 0.26, torsoD: 0.15, ua: 0.085, fa: 0.068, th: 0.1, sh: 0.072, neck: 0.07 } };
const DRESS = {
  vee: { build: BUILD.vee, torso: VEE_TORSO, round: 2.0, skin: '#e2ae8c', hair: '#1c1416', ponytail: true, jaw: 0.34, scarf: true,
    cloth: { shirt: '#e6d3ad', cami: '#ecdcbb', trousers: '#1c1a22', boots: '#121118', snap: '#c9c3b8', button: '#2a2630' } },
  clyde: { build: BUILD.clyde, torso: CLYDE_TORSO, round: 2.15, skin: '#b07a52', hair: '#17110f', ponytail: false, jaw: 0.12,
    cloth: { henley: '#2a3d60', button: '#d9d2c3', cord: '#0f0f13', joggers: '#18171c', cuff: '#1e1d23', wraps: '#2e7d8c', shoes: '#55565e', sole: '#a39c93', pocket: '#141318' } },
};

// Clyde's body, as options (CS-208; the user, 2026-10-05: "he doesn't look great... at all... faar too muscular torso? Bizzarely small
// and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design"). A is him as he was
// (a chest 52 cm across on 0.25 m shoulders, a 0.6 m torso, a head ~9 times into his height: tiny on that frame, the jaw barely
// drawn in). B-D: a bigger, longer head (about 7.5 heads tall), a firmer jaw, a torso and arms a person has. Pause → Try options.
// clydeTorso(hip, waist, chest, depth): the ring widths and depths up the torso, from the crotch to the neck, in CLYDE_TORSO's shape
const clydeTorso = (hip, waist, chest, d, neck = 0.085) => [[-0.24, hip * 0.8, d * 0.68, d * 0.76, 0, 0], [-0.08, hip, d * 0.75, d * 0.83, 0, 0.012], [0.1, waist, d * 0.72, d * 0.76, 0, 0], [0.28, lerp(waist, chest, 0.2), d * 0.76, d * 0.75, 0, 0],
  [0.45, lerp(waist, chest, 0.55), d * 0.85, d * 0.8, 0, 0], [0.6, chest * 0.94, d * 0.95, d * 0.86, 0.018, 0], [0.72, chest, d * 0.94, d * 0.86, 0.014, 0], [0.82, chest * 0.97, d * 0.82, d * 0.8, 0, 0],
  [0.89, chest * 0.8, d * 0.7, d * 0.72, 0, 0], [0.95, chest * 0.6, d * 0.62, d * 0.64, 0, 0], [1.0, neck, d * 0.52, d * 0.53, 0, 0]];
const CLYDE_BODIES = {
  A: { build: JSON.parse(JSON.stringify(BUILD.clyde)), torso: CLYDE_TORSO, jaw: 0.12, long: 0 },
  B: { build: { hipH: 1.01, torso: 0.52, neck: 0.09, headR: 0.115, ua: 0.29, fa: 0.27, th: 0.5, sh: 0.5, sw: 0.18, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.052, fa: 0.044, th: 0.08, sh: 0.06, neck: 0.046 } },
    torso: clydeTorso(0.145, 0.135, 0.18, 0.135, 0.07), jaw: 0.3, long: 0.26, armK: 0.68, legK: 0.74 }, // lean: a runner's frame, long legs
  C: { build: { hipH: 0.99, torso: 0.54, neck: 0.085, headR: 0.116, ua: 0.3, fa: 0.28, th: 0.49, sh: 0.49, sw: 0.21, r: { torsoW: 0.22, torsoD: 0.125, ua: 0.064, fa: 0.054, th: 0.09, sh: 0.066, neck: 0.055 } },
    torso: clydeTorso(0.152, 0.142, 0.218, 0.15, 0.08), jaw: 0.26, long: 0.28, armK: 0.8, legK: 0.82 }, // athletic: a clear V, broad shoulders on a chest a person has
  D: { build: { hipH: 0.93, torso: 0.53, neck: 0.075, headR: 0.12, ua: 0.28, fa: 0.26, th: 0.46, sh: 0.46, sw: 0.2, r: { torsoW: 0.24, torsoD: 0.145, ua: 0.07, fa: 0.06, th: 0.1, sh: 0.074, neck: 0.062 } },
    torso: clydeTorso(0.185, 0.19, 0.205, 0.185, 0.084), jaw: 0.2, long: 0.2, armK: 0.85, legK: 0.95 }, // sturdy: thick through the middle, heavy not ripped, shorter legs
};
function applyClydeBody(key) { // into the objects everything already holds (BUILD.clyde for the rig, DRESS.clyde for the clothes)
  const v = CLYDE_BODIES[key] || CLYDE_BODIES.A; Object.assign(BUILD.clyde, v.build, { r: { ...CLYDE_BODIES.A.build.r, ...v.build.r } });
  DRESS.clyde.torso = v.torso; DRESS.clyde.jaw = v.jaw; DRESS.clyde.long = v.long; DRESS.clyde.armK = v.armK || 1; DRESS.clyde.legK = v.legK || 1;
}
applyClydeBody(Variant.get('clydeBody'));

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
// spiky hair (Clyde: an anime crop, the strands swept back, a few falling over the forehead): four-sided spikes off the scalp, one
// geometry. Each: [θ from the crown, φ round the head, length, base radius, sweep (+ back, − forward/down)]
function spikesGeometry(R, spikes) {
  const pos = [], idx = [], n = new V3(), d = new V3(), a = new V3(), b = new V3(), up = new V3(0, 1, 0), back = new V3(0, 0, -1), fwd = new V3(0, 0, 1);
  for (const [th, ph, len, rad, sweep] of spikes) {
    n.set(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)); const base = n.clone().multiplyScalar(R * 0.98);
    d.copy(n).addScaledVector(sweep >= 0 ? back : fwd, Math.abs(sweep)).addScaledVector(up, sweep >= 0 ? 0.15 : -0.5).normalize();
    a.crossVectors(d, Math.abs(d.y) > 0.9 ? fwd : up).normalize(); b.crossVectors(d, a).normalize(); const o = pos.length / 3;
    for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2); pos.push(base.x + (a.x * c + b.x * s) * rad, base.y + (a.y * c + b.y * s) * rad, base.z + (a.z * c + b.z * s) * rad); }
    pos.push(base.x + d.x * len, base.y + d.y * len, base.z + d.z * len);
    for (let k = 0; k < 4; k++) idx.push(o + k, o + (k + 1) % 4, o + 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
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
    this.mSkin = T(L.skin); this.mHair = T(L.hair, { rimK: 0.6 }); // (hair keeps a thinner edge than skin and cloth)
    this.headM = mesh(jawShape(new THREE.SphereGeometry(b.headR, 28, 20), b.headR, L.jaw, L.long || 0), this.mSkin);
    if (L.ponytail) { // Vee: long hair swept back off the face, parted, into the ponytail (a rope)
      this.hairM = mesh(hairGeometry(b.headR, (ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3), (th, ph) => 0.07 + 0.05 * lobe(ph, Math.PI, 1.2) * Math.sin(th)), this.mHair);
    } else { // Clyde: short at the sides, the top in strands swept back, a few over the forehead
      const sp = []; for (let i = 0; i < 26; i++) { const ring = i < 8 ? 0 : i < 17 ? 1 : 2, k = ring === 0 ? i : ring === 1 ? i - 8 : i - 17, nr = [8, 9, 9][ring], ph = (k / nr) * TAU * (ring === 2 ? 0.55 : 1) - (ring === 2 ? 0.86 : 0) + ring * 0.21, th = [0.32, 0.72, 1.05][ring];
        const front = Math.cos(ph) > 0.55 && ring > 0; sp.push([th, ph, b.headR * (front ? 0.62 : 0.75 + 0.15 * Math.sin(i * 2.3)), b.headR * (0.24 + 0.05 * Math.cos(i * 1.7)), front ? -0.55 : 0.65 + 0.2 * Math.cos(ph)]); }
      const cap = hairGeometry(b.headR, (ph) => 0.36 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.36 * lobe(ph, Math.PI, 0.9) + 0.14 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th, ph) => 0.035 + 0.03 * Math.cos(th));
      this.hairM = mesh(cap, this.mHair); this.spikesM = mesh(spikesGeometry(b.headR * 1.03, sp), this.mHair);
    }
    this.hairM.material.side = THREE.DoubleSide;
    this.neck = loft(4, 12, this.mSkin);
    this.chains = { armR: new Chain(), armL: new Chain(), legR: new Chain(), legL: new Chain(), neck: new Chain() };
    const handG = new THREE.SphereGeometry(1, 10, 8); this.hands = [mesh(handG, this.mSkin), mesh(handG, this.mSkin)]; this.thumbs = [mesh(handG, this.mSkin), mesh(handG, this.mSkin)];
    this.parts = [];
    if (L === DRESS.vee) this.makeVee(T, loft, mesh); else this.makeClyde(T, loft, mesh);
    for (const p of this.parts) if (p.sim && p.l) { p.sp = new Float32Array(p.l.R * 3); p.sv = new Float32Array(p.l.R * 3); p.warm = false; }
    // what the body blur smears for each segment (torso, the arms, the legs, the head, the blade): the dark, a breath of the cloth's colour
    const seg = L === DRESS.vee ? [c.shirt, c.shirt, L.skin, c.shirt, L.skin, c.trousers, c.trousers, c.trousers, c.trousers, L.hair, '#000'] : [c.henley, c.henley, L.skin, c.henley, L.skin, c.joggers, c.joggers, c.joggers, c.joggers, L.hair, '#000'];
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
    P.push({ k: 'torso', l: loft(9, 24, trousers), v0: -0.26, v1: 0.21, off: 0.016, smooth: 0.5 }); // the seat, over the hips
    for (const side of ['R', 'L']) {
      // the sleeve to below the elbow, gathered, then the wide cuff (it flutters at speed); the forearm and the hand
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(12, 14, shirt), u0: -0.06, u1: 0.68, r: (u, th) => lerp(0.056, 0.048, u) + 0.006 * Math.sin(u * 46 + th * 2) * sstep(0.45, 0.6, u) + 0.004 * sstep(0.62, 0.68, u) });
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(4, 16, shirt, true), u0: 0.62, u1: 0.73, flutter: 0.02, r: (u) => lerp(0.058, 0.08, (u - 0.62) / 0.11) }); // the cuff, standing off the arm and belling out
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(6, 12, this.mSkin), u0: 0.66, u1: 1.0, r: (u) => lerp(0.034, 0.025, (u - 0.66) / 0.34) });
      // the trouser leg: fitted at the hip, then falling wide and loose to just off the floor; its lower half rides on springs (it
      // swings, trails behind her at speed, and the hem flares and ripples)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(16, 22, trousers), u0: 0.02, u1: 0.945, hang: true, flare: 0.32, sim: { w: (u) => sstep(0.22, 1.0, u), k0: 260, k1: 24, d: 0.3, drag: 0.024, max: 0.27 }, r: (u, th) => lerp(0.088, 0.13, sstep(0.0, 1.0, u)) * (1 + 0.03 * Math.cos(th * 5) * Math.max(0, Math.cos(th)) * (1 - u)) }); // (wide, not a bell: her boots show under it)
      P.push({ k: 'boot', side, m: mesh(footGeometry(0.255, 0.065, 0.044, 0.08, 0.16, 0.06), boots), shaft: mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.11, 12, 1, true), boots) });
    }
    P.push({ k: 'studs', mat: metal, at: [[0.325, 0], [0.355, 0]], r: 0.009, off: 0.024, list: [] }); // the band's two snaps
    P.push({ k: 'studs', mat: btn, at: [[0.225, 0], [0.255, 0], [0.285, 0]], r: 0.008, off: 0.022, list: [] }); // the waistband's three buttons
    for (const p of P) if (p.k === 'studs') for (let i = 0; i < p.at.length; i++) p.list.push(mesh(new THREE.SphereGeometry(p.r, 8, 6), p.mat));
    this.tieM = mesh(new THREE.TorusGeometry(0.018, 0.007, 6, 12), cami); // the hair tie
    // the ponytail, long (to her waist) and full: in the dark, hair is a shape that moves (the locks at her temples went: "her weird
    // hair coming around her ears", FB-088)
    this.ropes.push({ hair: 'tail', a: new Rope3(11, 0.07, 0, 1.6, 0), ra: new Ribbon(11, 0.15, 0.024, this.look.hair) });
    // her cutter's goggles, pushed up on her head (the salvage cutter, LORE "Their jobs"): round lenses in brass rims on a strap. A
    // shape nobody else has, and the rims catch the light; they never glow (glowing eyes are the hack's, LORE 26)
    const brass = T('#8a6a3c', { gloss: 2.2 }), glass = T('#151b22', { gloss: 3 }), strapM = T('#16110e'), R0 = this.build.headR, G = this.gog = new THREE.Group(); this.dress.add(G);
    const fx = 0, fy = 0.819 * R0, fz = 0.831 * R0; // where they rest: on the hairline above the forehead, tipped up and out (higher, they read as ears from behind)
    for (const sd of [1, -1]) for (const m of [new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 8), glass), new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0048, 6, 18), brass)]) { if (m.material === glass) m.scale.z = 0.4; m.position.set(fx + sd * 0.031, fy, fz); m.rotation.x = -0.78; G.add(m); }
    { const m = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.005, 0.006), brass); m.position.set(0, fy + 0.002, fz + 0.002); m.rotation.x = -0.78; G.add(m); } // the bridge
    { const m = new THREE.Mesh(new THREE.TorusGeometry(R0 * 1.064, 0.0055, 5, 32), strapM); m.position.set(0, 0.33 * R0, -0.114 * R0); m.rotation.x = -2.048; G.add(m); } // the strap: through the rims, low round the back
    for (const m of G.children) m.frustumCulled = false;
  }

  // ── Clyde: the navy linen hooded henley (the hood down on his back, a three-button placket, drawstrings, the sleeves rolled to the
  // forearm, a curved hem that sways); black cargo joggers (baggy, big flap pockets, long ribbed cuffs); his shins wrapped in teal
  // cloth over grey slip-on shoes, the wrap's ends trailing behind ──
  makeClyde(T, loft, mesh) {
    const c = this.look.cloth, P = this.parts, ka = this.look.armK || 1, kl = this.look.legK || 1; // the sleeves and trouser legs follow the body option (CS-208)
    const henley = T(c.henley, { side: THREE.DoubleSide }), joggers = T(c.joggers, { rimK: 1.15 }), cuff = T(c.cuff), wraps = T(c.wraps, { keep: 0.2 }), shoes = T(c.shoes, { gloss: 0.3 }), sole = T(c.sole), btn = T(c.button, { gloss: 1.8 }), pocket = T(c.pocket);
    P.push({ k: 'torso', l: loft(15, 26, henley, false), v0: -0.27, v1: 1.0, off: 0.02, offAt: (v) => 0.02 + 0.022 * sstep(0.2, -0.27, v), open: (v) => 0.3 * sstep(0.86, 1.0, v), billow: 0.032, sim: { w: (v) => sstep(0.16, -0.27, v), k0: 240, k1: 38, d: 0.34, drag: 0.014, max: 0.11 }, bottom: (th) => -0.1 * lobe(th, Math.PI * 1.5, 0.9) - 0.06 * lobe(th, Math.PI * 0.5, 0.8) + 0.03 * (lobe(th, 0, 0.5) + lobe(th, Math.PI, 0.5)) }); // fitted over the shoulders and chest (his width), oversized below: the shirt-tail hem, long at the back and front, swings like a short coat
    P.push({ k: 'torso', l: loft(5, 18, this.mSkin, false), v0: 0.86, v1: 1.0, off: 0.021, open: () => 0.0, skinV: true }); // the skin in the placket's V
    P.push({ k: 'placket', m: mesh(new THREE.BoxGeometry(0.034, 0.17, 0.012), henley), studs: [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.009, 8, 6), btn)) });
    P.push({ k: 'hood', l: loft(9, 22, henley, false), sim: { w: (v) => sstep(1.0, 0.6, v), k0: 200, k1: 46, d: 0.28, drag: 0.006, max: 0.09 } }); // down on his back: a roll round the neck, the cloth lying on his shoulder blades
    for (const side of ['R', 'L']) {
      // the sleeve over a big arm: the deltoid rounding into the shoulder, the biceps, then the roll at the forearm
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(13, 16, henley), u0: -0.04, u1: 0.62, r: (u, th) => ka * (u < 0.14 ? lerp(0.06, 0.092, Math.sin(clamp01((u + 0.04) / 0.18) * Math.PI / 2)) : lerp(0.092, 0.074, (u - 0.14) / 0.48) + 0.01 * lobe(u * 7, 2.0, 0.6) * Math.max(0, Math.cos(th))) * (1 + 0.03 * Math.sin(u * 30 + th) * sstep(0.35, 0.55, u)) });
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(5, 16, henley), u0: 0.55, u1: 0.66, r: (u) => ka * (0.086 + 0.007 * Math.sin((u - 0.55) / 0.11 * Math.PI)) }); // the roll
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(7, 14, this.mSkin), u0: 0.6, u1: 1.0, r: (u) => Math.sqrt(ka) * (lerp(0.06, 0.04, (u - 0.6) / 0.4) + 0.009 * Math.sin((u - 0.6) / 0.4 * Math.PI)) }); // a forearm like a cable
      // the jogger leg: baggy, gathered down into a long ribbed cuff above the wraps (its middle swings a little)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(16, 18, joggers), u0: -0.06, u1: 0.7, sim: { w: (u) => sstep(0.25, 0.5, u) * (1 - sstep(0.5, 0.7, u)), k0: 300, k1: 105, d: 0.4, drag: 0.006, max: 0.055 }, r: (u, th) => (u < 0.56 ? kl * lerp(0.16, 0.132, u / 0.56) : lerp(0.128 * kl, 0.074, sstep(0.56, 0.7, u))) * (1 + 0.05 * Math.sin(u * 22 + th * 3) * sstep(0.3, 0.6, u)) });
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(6, 16, cuff), u0: 0.68, u1: 0.79, r: (u, th) => 0.066 + 0.003 * Math.cos(th * 16) });
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(10, 16, wraps), u0: 0.77, u1: 0.96, r: (u, th) => lerp(0.062, 0.053, (u - 0.77) / 0.19) + 0.005 * Math.abs(Math.sin(th * 0.5 + u * 60)) }); // the cloth wound round the shin
      P.push({ k: 'pocket', ch: 'leg' + side, m: mesh(new THREE.BoxGeometry(0.022, 0.13, 0.12), pocket), flap: mesh(new THREE.BoxGeometry(0.026, 0.03, 0.13), joggers) }); // (soft and flat: deeper, they read as boxes)
      P.push({ k: 'shoe', side, m: mesh(footGeometry(0.275, 0.075, 0.052, 0.07, 0.62, 0, 1.4), shoes), sole: mesh(footGeometry(0.28, 0.077, 0.055, 0.012, 0.64, 0, 1.4), sole) });
      this.ropes.push({ side, a: new Rope3(6, 0.07, 0, 0.2, 0), b: new Rope3(5, 0.062, 0, 0.2, 0), ra: new Ribbon(6, 0.058, 0.03, c.wraps), rb: new Ribbon(5, 0.05, 0.026, c.wraps) }); // the wrap's ends, trailing
    }
    for (const side of [1, -1]) this.ropes.push({ cord: side, a: new Rope3(5, 0.045, 0, 1.5, 0), ra: new Ribbon(5, 0.012, 0.012, c.cord) }); // the hood's drawstrings
    // his field rig on the left forearm (the tech man: "He makes the salvaged kinetic-field rigs and firearms work again", LORE): a
    // gunmetal bracer with a small screen, teal, filling gold with the Weight (the field catches a blow's energy: the Weight in the
    // fiction). His alone; on his arm, not his face, so it never reads as eyes
    const rig = T('#2a2d33', { gloss: 1.6, rimK: 1.2 });
    P.push({ k: 'limb', ch: 'armL', l: loft(6, 14, rig), u0: 0.7, u1: 0.9, r: (u, th) => 0.067 + 0.005 * Math.max(0, Math.cos(th)) * sstep(0.72, 0.76, u) * (1 - sstep(0.84, 0.88, u)) });
    this.screen = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.05), new THREE.MeshBasicMaterial({ color: '#3ce6d6', fog: true })); this.screen.frustumCulled = false; this.dress.add(this.screen);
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
    this.headM.visible = this.hairM.visible = this.neck.mesh.visible = v; if (this.spikesM) this.spikesM.visible = v; if (this.tieM) this.tieM.visible = v; if (this.gog) this.gog.visible = v;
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

  update(J, ent) {
    super.update(J, ent);
    const on = this.dressed; for (const m of this.prim) m.visible = !on; this.dress.visible = on; if (this.acc.headband) this.acc.headband.visible = !on;
    if (on) { this.headM.visible = this.hairM.visible = this.neck.mesh.visible = true; if (this.spikesM) this.spikesM.visible = true; if (this.tieM) this.tieM.visible = true; if (this.gog) this.gog.visible = true; }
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
      profileAt(look.torso, Math.min(v, 1), row); const co = Math.cos(th), si = Math.sin(th), ex = 2 / look.round, sw = 1 + bre * Math.exp(-(((v - 0.7) / 0.16) ** 2));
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
          const u = i / (R - 1), v = lerp(1.06, 0.58, u); torsoFrame(v); if (p.sim) { const w = p.sim.w(v); if (w > 0.001) this.follow(p, i, C, w, dt); }
          const hw = lerp(2.2, 0.32, Math.pow(u, 0.75)), roll = i === 1 ? 0.045 : i === 2 ? 0.02 : 0, off = lerp(0.07, 0.022, u) + roll;
          p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(v, th, off); _LV[0] = q[0]; _LV[1] = (i === R - 1 ? -0.03 * Math.cos((th - Math.PI * 1.5) / hw * Math.PI / 2) : 0); _LV[2] = q[1]; return _LV; }, Math.PI * 1.5 - hw, Math.PI * 1.5 + hw);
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
        const kl = this.look.legK || 1; p.m.position.copy(at.p).addScaledVector(Z, out * 0.148 * kl * s); p.m.quaternion.setFromRotationMatrix(_m4); p.m.scale.setScalar(s);
        p.flap.position.copy(at.p).addScaledVector(Z, out * 0.152 * kl * s).addScaledVector(at.t, -0.09 * s); p.flap.quaternion.copy(p.m.quaternion); p.flap.scale.setScalar(s);
      } else if (p.k === 'placket') {
        torsoFrame(0.9); const q = xsec(0.9, Math.PI / 2, 0.024); _m4.makeBasis(X, Tn, Z); p.m.quaternion.setFromRotationMatrix(_m4);
        p.m.position.copy(C).addScaledVector(Z, q[1]).addScaledVector(Tn, -0.02 * s); p.m.scale.setScalar(s);
        p.studs.forEach((m, i) => { m.position.copy(p.m.position).addScaledVector(Tn, (0.045 - i * 0.045) * s).addScaledVector(Z, 0.008 * s); m.scale.setScalar(s); });
      }
    }
    for (const p of this.parts) if (p.sim) p.warm = true;
    { const S = this.segs, big = look === DRESS.clyde, rad = big ? [0.22, 0.09, 0.066, 0.09, 0.066, 0.14, 0.11, 0.14, 0.11, 0.115] : [0.16, 0.056, 0.045, 0.056, 0.045, 0.1, 0.12, 0.1, 0.12, 0.1]; for (let i = 0; i < rad.length; i++) S[i][2] = rad[i] * s; } // the afterimages and blur take the dressed shape
    // the neck, the head, the hair
    const hu = this._hu || (this._hu = new V3()); hu.subVectors(J.head, J.neck).normalize();
    const hc = this._hc || (this._hc = new V3()); hc.copy(J.head).addScaledVector(hu, (look === DRESS.clyde ? -0.034 : -0.024) * s); // seated a little lower than the rig's head point: a shorter neck
    this.chains.neck.set([_da.copy(J.neck).addScaledVector(hu, -0.04 * s), _dv.copy(hc).addScaledVector(hu, -0.03 * s)], 0.01);
    for (let i = 0; i < 4; i++) { const at = this.chains.neck.at(this.chains.neck.L * i / 3); limbFrame(at.t, J.faceF, X, Z); const r = b.r.neck * s * (i === 0 ? 1.18 : 1); this.neck.ring(i, at.p, X, at.t, Z, (th) => { _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r * 1.05; return _LV; }); }
    this.neck.commit();
    _dz.copy(J.faceF); _dx.crossVectors(hu, _dz).normalize(); _dr.crossVectors(_dz, _dx).normalize(); _m4.makeBasis(_dx, _dr, _dz);
    const hq = this._hq2 || (this._hq2 = new THREE.Quaternion()); hq.setFromRotationMatrix(_m4);
    for (const m of [this.headM, this.hairM, this.spikesM]) if (m) { m.position.copy(hc); m.quaternion.copy(hq); }
    this.headM.scale.set(0.93 * s, 1.05 * s, 0.98 * s); this.hairM.scale.setScalar(s); if (this.spikesM) this.spikesM.scale.setScalar(s);
    if (this.gog) { this.gog.position.copy(hc); this.gog.quaternion.copy(hq); this.gog.scale.setScalar(s); }
    if (this.tieM) { this.tieM.position.copy(hc).addScaledVector(_dz, -b.headR * 0.95 * s).addScaledVector(_dr, b.headR * 0.5 * s); this.tieM.quaternion.copy(hq); }
    // the hands: mitts along the forearm, the thumb on the inside
    for (const [i, el, ha, sd] of [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      _da.subVectors(ha, el).normalize(); const h = this.hands[i], t = this.thumbs[i], big = look === DRESS.clyde ? 1.25 : 1;
      h.position.copy(ha).addScaledVector(_da, 0.035 * s * big); h.quaternion.setFromUnitVectors(_du, _da); h.scale.set(0.03 * s * big, 0.052 * s * big, 0.042 * s * big);
      _db.crossVectors(_da, J.cRt).normalize(); t.position.copy(ha).addScaledVector(_da, 0.02 * s).addScaledVector(J.cRt, -sd * 0.025 * s * big).addScaledVector(_db, 0.012 * s); t.quaternion.copy(h.quaternion); t.scale.set(0.012 * s * big, 0.028 * s * big, 0.013 * s * big);
    }
    // the ropes: the ponytail, the wrap's ends trailing from the back of the ankles, the drawstrings
    const wind = [World.wind * 2 - this.vel.x * 3, 0.6, -this.vel.z * 3], o = { gravity: 4.5, wind, drag: 0.08, flutter: 14 + spd * 2.4, time: tt, floor: ent.y + 0.02 };
    const wk = clamp01(Combat.debt / 18) * (ent === Player ? 1 : 0); // the Weight glows in Clyde's wraps, as it did on the scarf
    for (const r of this.ropes) {
      const fresh = !r.ok; r.ok = true;
      if (r.hair) {
        _da.copy(hc).addScaledVector(_dz, -b.headR * 0.98 * s).addScaledVector(_dr, b.headR * 0.5 * s);
        if (fresh || Math.abs(r.a.pts[0].x - _da.x) + Math.abs(r.a.pts[0].z - _da.z) > 2) r.a.reset(_da.x, _da.y, _da.z);
        r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 8, flutter: 4 + spd * 0.8, wind: [wind[0] * 0.8, 1.2, wind[2] * 0.8] });
        r.ra.update(r.a.pts); r.ra.mat.color.set(look.hair).multiplyScalar(FX.lit * 1.6); continue;
      }
      if (r.cord) { torsoFrame(0.97); const q = xsec(0.97, Math.PI / 2 + r.cord * 0.35, 0.03); _da.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); if (fresh || Math.abs(r.a.pts[0].x - _da.x) > 2) r.a.reset(_da.x, _da.y, _da.z); r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 12, flutter: 2 }); r.ra.update(r.a.pts); r.ra.mat.color.set(look.cloth.cord).multiplyScalar(FX.lit); continue; }
      const ft = r.side === 'R' ? J.ftR : J.ftL, kn = r.side === 'R' ? J.knR : J.knL; _da.subVectors(kn, ft).normalize();
      _db.copy(ft).addScaledVector(_da, 0.22 * s).addScaledVector(J.F, -0.055 * s); // the knot, at the top of the wraps behind
      if (fresh || Math.abs(r.a.pts[0].x - _db.x) + Math.abs(r.a.pts[0].z - _db.z) > 2) { r.a.reset(_db.x, _db.y, _db.z); r.b.reset(_db.x, _db.y, _db.z); }
      const ow = { ...o, gravity: 3.2, drag: 0.1, wind: [wind[0] - J.F.x * 0.9, 0.4, wind[2] - J.F.z * 0.9] }; // light cloth: it rests behind the heel at a stand (it splayed on the floor like claws) and streams on the move
      r.a.update(_db.x, _db.y, _db.z, dt, ow); r.b.update(_db.x, _db.y - 0.01, _db.z, dt, { ...ow, flutter: o.flutter * 1.3, time: tt + 0.7 });
      r.ra.update(r.a.pts); r.rb.update(r.b.pts);
      for (const rb of [r.ra, r.rb]) rb.mat.color.set(look.cloth.wraps).lerp(_cg.set(COL.gold), wk * 0.85).multiplyScalar(FX.lit * (0.95 + wk * 0.45)); // his bright thing that moves, as Vee's scarf is hers
    }
    if (this.screen) { // the rig's screen, on the back of his left wrist: a few pixels of light, gold as the Weight fills
      const ch = this.chains.armL, at = ch.at(0.8 * ch.L); // it faces out from his side with the arm down, up when the forearm comes across his chest
      _da.copy(J.cRt).negate().addScaledVector(at.t, at.t.dot(J.cRt)).multiplyScalar(0.6); _db.copy(_du).addScaledVector(at.t, -at.t.y); _da.addScaledVector(_db, 0.8).normalize();
      _db.crossVectors(_da, at.t).normalize(); _m4.makeBasis(_db, _da, at.t); this.screen.quaternion.setFromRotationMatrix(_m4);
      this.screen.position.copy(at.p).addScaledVector(_da, 0.071 * s); this.screen.scale.setScalar(s);
      this.screen.material.color.set('#3ce6d6').lerp(_cg.set(COL.gold), wk * 0.9).multiplyScalar(FX.lit * 1.25);
    }
  }
}
const _cg = new THREE.Color();
