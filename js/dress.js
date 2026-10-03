// ─── Counterstance · the heroes' bodies, clothes and faces (CS-006) ─────────────────────────────────────────────────
// The user (2026-10-03): "they need to be skin colored, not pitch black"; "me and my wife have selected clothing for both of
// them. So I want to perfect our character models with these cloth designs to the best possible extend you can pull it off";
// "Make vee quite busty, and exxagerated on the hips, and clyde extremely wide in frame, like David after Episode 6 in Cyberpunk
// edgerunners, big buff guy"; Vee's boots "like 2B's ... except not as long, so they terminate at her ankles"; Clyde's shoes
// wrapped, "with long ribbons tailing behind them"; "can we do smiles? Can we do eyes? Like stickman eyes?"; and earlier (FB-070)
// "one full soft body with bones ... and then clothes on top".
// A hero is no longer primitives placed between the joints. Each limb and the torso is one continuous surface lofted through the
// solved joints every frame (rings along the chain, each with its own radius and shape), so elbows and knees bend without a seam
// and the rim light runs in one line. Clothes are the same kind of surface, shaped like the garment (a flared trouser leg, a cuffed
// sleeve, a shirt open down the front), and only the skin that shows is skin. Shaded like an anime cel: two tones from the moon, a
// warm fill from the fires, the hero's rim on top; lights out takes them like everything else. Faces are drawn on the head (two
// eyes, a mouth, brows) and change with what's happening. Settings → Display: "Ink silhouettes" brings back the old look, "Faces".
// The pose system, the hitboxes and co-op are untouched: everything here is drawn from the joints the rig already solves.
'use strict';

// ── the cel material ──
const ToonShader = {
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uAlbedo: { value: new THREE.Color('#888888') }, uShade: { value: new THREE.Color().setRGB(0.32, 0.3, 0.46) }, uMoonCol: { value: new THREE.Color().setRGB(0.74, 0.76, 0.86) },
    uRim: { value: new THREE.Color('#efe8d8') }, uRimI: { value: 1.0 }, uGloss: { value: 0 },
    uFlat: { value: 0 }, uFlatColor: { value: new THREE.Color('#000') }, uHit: { value: 0 }, uVein: { value: 0 }, uVeinT: { value: 0 },
    uAlpha: { value: 1 }, uLit: { value: 1 }, uMoonDir: { value: LightRig.moonDir }, uFireDir: { value: LightRig.fireDir },
    uFlashPos: { value: LightRig.flashPos }, uFlashColor: { value: LightRig.flashColor }, uFlashI: { value: 0 },
  }]),
  vertexShader: InkShader.vertexShader,
  fragmentShader: /* glsl */`
    #include <common>
    #include <fog_pars_fragment>
    #include <clipping_planes_pars_fragment>
    uniform vec3 uAlbedo, uShade, uMoonCol, uRim, uFlatColor, uMoonDir, uFireDir, uFlashPos, uFlashColor;
    uniform float uRimI, uGloss, uFlat, uHit, uFlashI, uAlpha, uLit, uVein, uVeinT;
    varying vec3 vN; varying vec3 vW; varying vec3 vV;
    void main() {
      #include <clipping_planes_fragment>
      if (uFlat > 0.5) { gl_FragColor = vec4(uFlatColor, 1.0); return; }
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; // (open garments: the inside of a shirt is cloth too)
      float edge = 1.0 - clamp(dot(n, vV), 0.0, 1.0);
      float band = smoothstep(0.68, 0.92, edge) * (1.0 - 0.6 * smoothstep(0.55, 0.95, n.y)); // the anime rim, as the ink figures have
      float ndl = dot(n, uMoonDir), lit = smoothstep(-0.06, 0.1, ndl); // the terminator: two tones with a soft edge (a cel, not a gradient)
      vec3 col = uAlbedo * mix(uShade, uMoonCol, lit);
      float fire = clamp(dot(n, -uFireDir) * 1.1 - 0.05, 0.0, 1.0);
      col += uAlbedo * vec3(1.0, 0.42, 0.18) * fire * 0.1 + vec3(1.0, 0.36, 0.14) * band * fire * 0.5; // the fires: their warm edge, and a little fill
      if (uGloss > 0.0) { vec3 h = normalize(uMoonDir + vV); col += uMoonCol * uGloss * smoothstep(0.86, 0.93, dot(n, h)); } // patent leather: one hard highlight
      col += uRim * uRimI * band * 0.55;
      col *= uLit; // lights out takes the moon and the fires, as it takes the world's
      vec3 toF = uFlashPos - vW; float fd = length(toF);
      col += uFlashColor * uFlashI * clamp(dot(n, toF / fd) * 0.8 + 0.2, 0.0, 1.0) / (1.0 + fd * fd * 0.6) * (0.25 + 1.2 * band);
      if (uVein > 0.0) { float vn = abs(sin(vW.x * 7.0 + sin(vW.y * 11.0 + uVeinT * 1.5) * 1.6) * sin(vW.z * 9.0 + vW.y * 5.0)); col += vec3(1.0, 0.16, 0.22) * uVein * smoothstep(0.06, 0.0, vn) * (0.25 + band); }
      col = mix(col, vec3(1.0), uHit * (0.15 + 0.85 * band));
      gl_FragColor = vec4(col, uAlpha);
      #include <fog_fragment>
    }`,
};
function makeToon(albedo, { shade = [0.32, 0.3, 0.46], gloss = 0, side = THREE.FrontSide, rimK = 1 } = {}) { // shade: the shadow side, as a fraction of the lit colour (cool: night)
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(ToonShader.uniforms), vertexShader: ToonShader.vertexShader, fragmentShader: ToonShader.fragmentShader, fog: true, clipping: true, side });
  m.uniforms.uAlbedo.value.set(albedo); m.uniforms.uShade.value.setRGB(shade[0], shade[1], shade[2]); m.uniforms.uGloss.value = gloss; m._rimK = rimK;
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
const _dc = { p: new V3(), t: new V3() }, _da = new V3(), _db = new V3(), _dx = new V3(), _dz = new V3(), _dr = new V3(), _du = new V3(0, 1, 0);
class Chain {
  constructor() { this.pts = []; this.dirs = []; this.lens = []; this.L = 0; }
  set(pts, round = 0.06) {
    this.pts = pts; this.round = round; this.L = 0; this.lens.length = 0; this.dirs.length = 0;
    for (let k = 0; k < pts.length - 1; k++) { const d = new V3().subVectors(pts[k + 1], pts[k]), l = d.length() || 1e-4; this.dirs.push(d.divideScalar(l)); this.lens.push(l); this.L += l; }
    return this;
  }
  at(s) { // → _dc.p, _dc.t
    const n = this.lens.length; let k = 0, s0 = 0; s = clamp(s, 0, this.L);
    while (k < n - 1 && s > s0 + this.lens[k]) { s0 += this.lens[k]; k++; }
    const loc = s - s0, P = this.pts, D = this.dirs;
    const near = (corner, l0, l1) => Math.min(this.round, 0.45 * l0, 0.45 * l1);
    if (k > 0) { const d = near(k, this.lens[k - 1], this.lens[k]); if (loc < d) return this.bez(P[k], D[k - 1], D[k], d, (loc + d) / (2 * d)); }
    if (k < n - 1) { const d = near(k + 1, this.lens[k], this.lens[k + 1]); if (loc > this.lens[k] - d) return this.bez(P[k + 1], D[k], D[k + 1], d, (loc - (this.lens[k] - d)) / (2 * d)); }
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

// ── the face: stickman eyes, brows and a mouth, drawn on a canvas worn on the front of the head (the user, 2026-10-03: "can we do
// smiles? Can we do eyes? Like stickman eyes? They'd go really far in conveying alot of emotions") ──
class Face {
  constructor(r, ink = '#1b1214') {
    const c = this.canvas = document.createElement('canvas'); c.width = c.height = 128; this.ctx = c.getContext('2d'); this.ink = ink;
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, 24, 16, Math.PI * 0.5 - 0.95, 1.9, Math.PI * 0.5 - 0.62, 1.3), this.mat); // a patch of the head's front
    this.mesh.renderOrder = 2; this.key = '';
  }
  set(expr, blink, look = 0) {
    const key = expr + (blink ? 'b' : '') + Math.round(look * 4); if (key === this.key) return; this.key = key;
    const g = this.ctx; g.clearRect(0, 0, 128, 128); g.strokeStyle = g.fillStyle = this.ink; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5;
    const ex = [44, 84], ey = 62, lx = look * 3; g.lineWidth = 6;
    const line = (pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    const eye = (x, w, h) => { g.beginPath(); g.ellipse(x + lx, ey, w, h, 0, 0, TAU); g.fill(); };
    const shut = (x) => { g.beginPath(); g.arc(x, ey - 2, 8, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }; // closed: a soft line
    if (blink && expr !== 'dead' && expr !== 'pain' && expr !== 'happy') { for (const x of ex) shut(x); }
    else if (expr === 'happy') for (const x of ex) { g.beginPath(); g.arc(x, ey + 4, 8, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); } // ^ ^
    else if (expr === 'pain') { line([ex[0] - 8, ey - 7, ex[0] + 6, ey, ex[0] - 8, ey + 7]); line([ex[1] + 8, ey - 7, ex[1] - 6, ey, ex[1] + 8, ey + 7]); } // > <
    else if (expr === 'dead') for (const x of ex) { line([x - 7, ey - 7, x + 7, ey + 7]); line([x + 7, ey - 7, x - 7, ey + 7]); }
    else if (expr === 'focus') for (const x of ex) shut(x);
    else if (expr === 'fierce') { for (const x of ex) eye(x, 5.5, 6.5); line([30, ey - 18, 54, ey - 11]); line([98, ey - 18, 74, ey - 11]); } // narrowed, brows down to the middle
    else if (expr === 'tired') { for (const x of ex) { g.beginPath(); g.ellipse(x + lx, ey + 3, 6, 6, 0, 0, Math.PI); g.fill(); } line([32, ey - 9, 54, ey - 13]); line([96, ey - 9, 74, ey - 13]); }
    else if (expr === 'smirk') { eye(ex[0], 6, 10); eye(ex[1], 6, 7); line([72, ey - 16, 92, ey - 14]); }
    else { for (const x of ex) eye(x, 7, 13); } // neutral: two ovals
    // the mouth
    const my = 94; g.lineWidth = 4.5;
    if (expr === 'happy') { g.beginPath(); g.arc(64, my - 10, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
    else if (expr === 'smirk') { g.beginPath(); g.moveTo(54, my); g.quadraticCurveTo(68, my + 4, 78, my - 6); g.stroke(); }
    else if (expr === 'pain') { g.beginPath(); g.ellipse(64, my + 2, 7, 5, 0, 0, TAU); g.fill(); }
    else if (expr === 'fierce') { line([52, my, 76, my]); g.lineWidth = 2; line([56, my - 3, 56, my + 3]); line([64, my - 3, 64, my + 3]); line([72, my - 3, 72, my + 3]); } // teeth set
    else if (expr === 'tired' || expr === 'dead') { g.beginPath(); g.moveTo(54, my + 3); g.quadraticCurveTo(64, my - 3, 74, my + 3); g.stroke(); }
    else if (expr === 'focus') line([58, my, 70, my]);
    else { g.beginPath(); g.moveTo(56, my); g.quadraticCurveTo(64, my + 3, 72, my); g.stroke(); }
    this.tex.needsUpdate = true;
  }
}

// ── the heroes ──
// The torso's shape, bottom (the crotch, v below 0) to the neck (v 1): [v, half-width, front depth, back depth, bust, glutes]
// (metres; the ring is a slightly boxy ellipse, the bust two lobes either side of the breastbone, the glutes two at the back)
const VEE_TORSO = [[-0.24, 0.11, 0.08, 0.095, 0, 0.01], [-0.1, 0.19, 0.1, 0.13, 0, 0.055], [0.04, 0.198, 0.096, 0.122, 0, 0.045], [0.18, 0.158, 0.086, 0.096, 0, 0.012], [0.32, 0.114, 0.074, 0.078, 0, 0], [0.46, 0.124, 0.08, 0.084, 0.02, 0], [0.58, 0.142, 0.086, 0.088, 0.105, 0], [0.7, 0.15, 0.082, 0.088, 0.07, 0], [0.8, 0.158, 0.07, 0.085, 0.01, 0], [0.88, 0.142, 0.062, 0.074, 0, 0], [0.94, 0.1, 0.054, 0.062, 0, 0], [1.0, 0.05, 0.045, 0.048, 0, 0]];
const CLYDE_TORSO = [[-0.24, 0.13, 0.1, 0.11, 0, 0.008], [-0.08, 0.17, 0.112, 0.124, 0, 0.012], [0.08, 0.166, 0.11, 0.116, 0, 0], [0.26, 0.17, 0.114, 0.112, 0, 0], [0.44, 0.198, 0.124, 0.12, 0, 0], [0.6, 0.232, 0.14, 0.13, 0.024, 0], [0.74, 0.252, 0.138, 0.13, 0.018, 0], [0.84, 0.25, 0.118, 0.118, 0, 0], [0.9, 0.205, 0.1, 0.104, 0, 0], [0.95, 0.15, 0.088, 0.09, 0, 0], [1.0, 0.085, 0.074, 0.074, 0, 0]];
BUILD.vee = { hipH: 0.95, torso: 0.5, neck: 0.075, headR: 0.106, ua: 0.28, fa: 0.26, th: 0.47, sh: 0.47, sw: 0.165, blade: 0.98, hilt: 0.26, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.05, fa: 0.042, th: 0.08, sh: 0.058, neck: 0.04 } };
BUILD.clyde = { hipH: 0.98, torso: 0.58, neck: 0.09, headR: 0.112, ua: 0.31, fa: 0.29, th: 0.48, sh: 0.48, sw: 0.235, blade: 0.98, hilt: 0.26, r: { torsoW: 0.26, torsoD: 0.15, ua: 0.08, fa: 0.066, th: 0.095, sh: 0.07, neck: 0.066 } };
const DRESS = {
  vee: { build: BUILD.vee, torso: VEE_TORSO, skin: '#e2ae8c', hair: '#1c1416', ponytail: true, faceInk: '#24161a',
    cloth: { shirt: '#e6d3ad', cami: '#ecdcbb', trousers: '#18161c', boots: '#0e0d12', snap: '#a7a29a', button: '#232026' } },
  clyde: { build: BUILD.clyde, torso: CLYDE_TORSO, skin: '#b07a52', hair: '#17110f', ponytail: false, faceInk: '#1d120d',
    cloth: { henley: '#243552', button: '#d9d2c3', cord: '#0f0f13', joggers: '#151418', cuff: '#1b1a1f', wraps: '#2e7d8c', shoes: '#55565e', sole: '#a39c93', pocket: '#121115' } },
};

// hair, made once: rings from the crown down to a hairline that runs round the head (line(φ): the height it stops at, in head
// radii; φ 0 the front, ±π/2 the sides, π the back), bulked out by vol(θ, φ)
function hairGeometry(R, line, vol) {
  const NA = 28, NL = 10, pos = [], idx = [];
  for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
    const ph = (j / NA) * TAU - Math.PI, yl = clamp(line(ph), -0.98, 0.98), thMax = Math.acos(yl), th = (i / NL) * thMax, r = R * (1 + vol(th, ph));
    pos.push(Math.sin(th) * Math.sin(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.cos(ph) * r);
  }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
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
    this.look = look; this.toon = []; this.lofts = []; this.chains = {}; this.ropes = []; this.lastT = null;
    this.prim = [this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL, this.eye];
    const D = this.dress = new THREE.Group(); this.group.add(D);
    const T = (hex, o) => { const m = makeToon(hex, o); this.toon.push(m); return m; };
    const loft = (R, S, mat, closed = true) => { const l = new Loft(R, S, mat, closed); D.add(l.mesh); this.lofts.push(l); return l; };
    const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; D.add(m); return m; };
    const L = look, c = L.cloth, b = build;
    this.mSkin = T(L.skin, { shade: [0.42, 0.3, 0.42] }); this.L = L; this.mHair = T(L.hair, { shade: [0.4, 0.38, 0.55], rimK: 0.6 });
    // the head: a slightly tall egg, the hair a cap tilted back (a high hairline at the front, down to the nape behind), the face
    // the head: a sphere drawn down into a jaw (Vee's narrowing to a soft point, Clyde's square)
    const hg = new THREE.SphereGeometry(b.headR, 28, 20), hp = hg.attributes.position, jaw = L.ponytail ? 0.3 : 0.14;
    for (let i = 0; i < hp.count; i++) { const y = hp.getY(i) / b.headR; if (y < 0) { const k = 1 - jaw * Math.pow(-y, 1.6); hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * (1 - jaw * 0.5 * Math.pow(-y, 1.6))); hp.setY(i, hp.getY(i) * (1 + 0.08 * -y)); } }
    hg.computeVertexNormals(); this.headM = mesh(hg, this.mSkin); this.headM.scale.set(0.92, 1.06, 0.98);
    // Vee: long hair swept back off the face into the ponytail, a fringe falling to one side; Clyde: a short crop, full on top
    const hl = L.ponytail ? (ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3) : (ph) => 0.5 - 0.3 * (1 - Math.cos(ph)) * 0.5 - 0.5 * lobe(ph, Math.PI, 0.9) + 0.1 * (lobe(ph, 0.9, 0.25) + lobe(ph, -0.9, 0.25)) + 0.035 * Math.sin(ph * 14);
    const hv = L.ponytail ? (th, ph) => 0.07 + 0.05 * lobe(ph, Math.PI, 1.2) * Math.sin(th) : (th, ph) => 0.04 + 0.09 * Math.cos(th) * (1 - 0.5 * lobe(ph, Math.PI, 1)) + 0.012 * Math.abs(Math.sin(ph * 9 + th * 7));
    this.hairM = mesh(hairGeometry(b.headR, hl, hv), this.mHair); this.hairM.material.side = THREE.DoubleSide;
    this.face = new Face(b.headR, L.faceInk); D.add(this.face.mesh); this.face.mesh.frustumCulled = false;
    this.neck = loft(4, 10, this.mSkin);
    this.chains = { armR: new Chain(), armL: new Chain(), legR: new Chain(), legL: new Chain() };
    // hands: a mitt and a thumb
    const handG = new THREE.SphereGeometry(1, 10, 8); this.hands = [mesh(handG, this.mSkin), mesh(handG, this.mSkin)]; this.thumbs = [mesh(handG, this.mSkin), mesh(handG, this.mSkin)];
    this.parts = [];
    if (L === DRESS.vee) this.makeVee(T, loft, mesh); else this.makeClyde(T, loft, mesh);
    // what the body blur smears for each segment (torso, the arms, the legs, the head, the blade): the cloth's colour, not ink black
    this.segBase = L === DRESS.vee ? [c.shirt, c.shirt, L.skin, c.shirt, L.skin, c.trousers, c.trousers, c.trousers, c.trousers, L.skin, '#000'] : [c.henley, c.henley, L.skin, c.henley, L.skin, c.joggers, c.joggers, c.joggers, c.joggers, L.skin, '#000'];
    this.segBase = this.segBase.map((h) => { const k = new THREE.Color(h); return [k.r * 0.5, k.g * 0.5, k.b * 0.5]; });
  }

  // ── Vee: the cream cropped shirt (a spread collar, open in a deep V down to a fitted band with two snaps, the elbow sleeves
  // gathered into wide turned-back cuffs) over a cream camisole with a sweetheart top; black wide-leg trousers, high-waisted, three
  // buttons, pleated, falling to the floor; glossy black heeled ankle boots (2B's, cut at the ankle) ──
  makeVee(T, loft, mesh) {
    const c = this.look.cloth, P = this.parts;
    const shirt = T(c.shirt, { shade: [0.36, 0.35, 0.5], side: THREE.DoubleSide }), cami = T(c.cami, { shade: [0.38, 0.36, 0.5] }), trousers = T(c.trousers, { shade: [0.5, 0.5, 0.7], rimK: 1.1 }), boots = T(c.boots, { shade: [0.5, 0.5, 0.7], gloss: 0.9, rimK: 1.2 });
    const metal = T(c.snap, { shade: [0.4, 0.4, 0.5], gloss: 1 }), btn = T(c.button, { shade: [0.5, 0.5, 0.7] });
    P.push({ k: 'torso', l: loft(13, 22, this.mSkin), v0: 0.56, v1: 1.0, off: 0 }); // the chest above the camisole, and the shoulders under the shirt
    P.push({ k: 'torso', l: loft(9, 22, cami), v0: 0.38, v1: 0.66, off: 0.004, top: (th) => -0.075 * lobe(th, Math.PI / 2, 0.2) + 0.02 * (lobe(th, Math.PI / 2 - 0.42, 0.4) + lobe(th, Math.PI / 2 + 0.42, 0.4)) - 0.07 * lobe(th, Math.PI * 1.5, 1.1) }); // sweetheart: dipping between the bust, low at the back
    P.push({ k: 'torso', l: loft(15, 26, shirt, false), v0: 0.38, v1: 1.0, off: 0.016, open: (v) => v < 0.42 ? 0.0 : lerp(0.0, 0.62, sstep(0.4, 0.66, v)) - 0.24 * sstep(0.8, 1.0, v), shirt: true }); // open down the front to the band
    P.push({ k: 'torso', l: loft(4, 22, shirt), v0: 0.3, v1: 0.39, off: 0.014 }); // the fitted band
    P.push({ k: 'collar', l: loft(3, 18, shirt, false) });
    P.push({ k: 'torso', l: loft(4, 22, trousers), v0: 0.2, v1: 0.31, off: 0.012 }); // the trousers' high waistband
    P.push({ k: 'torso', l: loft(9, 22, trousers), v0: -0.26, v1: 0.21, off: 0.016, smooth: 0.5 }); // the seat, over the hips
    for (const side of ['R', 'L']) {
      // the sleeve to below the elbow, gathered, then the wide cuff; the forearm and the hand
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(12, 14, shirt), u0: -0.06, u1: 0.68, r: (u, th) => lerp(0.058, 0.05, u) + 0.006 * Math.sin(u * 46 + th * 2) * sstep(0.45, 0.6, u) + 0.004 * sstep(0.62, 0.68, u) });
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(4, 16, shirt, true), u0: 0.62, u1: 0.73, r: (u) => lerp(0.06, 0.07, (u - 0.62) / 0.11), dbl: true }); // the cuff, standing off the arm
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(6, 12, this.mSkin), u0: 0.66, u1: 1.0, r: (u) => lerp(0.035, 0.026, (u - 0.66) / 0.34) });
      // the trouser leg: wide from the hip, pleated at the front, falling straight to just off the floor (it hangs: the hem stays level)
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(16, 20, trousers), u0: 0.02, u1: 0.955, hang: true, r: (u, th) => lerp(0.088, 0.168, sstep(0.0, 1.0, u)) * (1 + 0.035 * Math.cos(th * 5) * Math.max(0, Math.cos(th)) * (1 - u)) }); // fitted at the hip, widening all the way down
      P.push({ k: 'boot', side, m: mesh(footGeometry(0.255, 0.065, 0.044, 0.08, 0.16, 0.06), boots), shaft: mesh(new THREE.CylinderGeometry(0.046, 0.05, 0.11, 12, 1, true), boots) });
    }
    P.push({ k: 'studs', mat: metal, at: [[0.325, 0], [0.355, 0]], r: 0.009, off: 0.024, list: [] }); // the band's two snaps
    P.push({ k: 'studs', mat: btn, at: [[0.225, 0], [0.255, 0], [0.285, 0]], r: 0.008, off: 0.022, list: [] }); // the waistband's three buttons
    for (const p of P) if (p.k === 'studs') for (let i = 0; i < p.at.length; i++) p.list.push(mesh(new THREE.SphereGeometry(p.r, 8, 6), p.mat));
    if (this.look.ponytail) this.tieM = mesh(new THREE.TorusGeometry(0.018, 0.007, 6, 12), T(c.cami, { shade: [0.38, 0.36, 0.5] })); // the hair tie
  }

  // ── Clyde: the navy linen hooded henley (the hood down on his back, a three-button placket, drawstrings, the sleeves rolled to the
  // forearm, a curved hem); black cargo joggers (dropped seat, baggy, big flap pockets on the thighs, long ribbed cuffs); his
  // shins wrapped in teal cloth over dark slip-on shoes, the wrap's ends trailing behind ──
  makeClyde(T, loft, mesh) {
    const c = this.look.cloth, P = this.parts;
    const henley = T(c.henley, { shade: [0.4, 0.42, 0.6], side: THREE.DoubleSide }), joggers = T(c.joggers, { shade: [0.5, 0.5, 0.7], rimK: 1.1 }), cuff = T(c.cuff, { shade: [0.5, 0.5, 0.7] }), wraps = T(c.wraps, { shade: [0.38, 0.42, 0.55] }), shoes = T(c.shoes, { shade: [0.45, 0.45, 0.6], gloss: 0.25 }), sole = T(c.sole, { shade: [0.42, 0.4, 0.5] }), btn = T(c.button, { shade: [0.4, 0.4, 0.5] }), pocket = T(c.pocket, { shade: [0.5, 0.5, 0.7] });
    P.push({ k: 'torso', l: loft(15, 24, henley, false), v0: -0.22, v1: 1.0, off: 0.02, open: (v) => 0.3 * sstep(0.86, 1.0, v), bottom: (th) => -0.08 * lobe(th, Math.PI * 1.5, 0.9) - 0.05 * lobe(th, Math.PI * 0.5, 0.8) + 0.03 * (lobe(th, 0, 0.5) + lobe(th, Math.PI, 0.5)) }); // the shirt-tail hem: low at the back and front, up at the sides
    P.push({ k: 'torso', l: loft(5, 18, this.mSkin, false), v0: 0.86, v1: 1.0, off: 0.021, open: (v) => 0.0, skinV: true }); // the skin in the placket's V
    P.push({ k: 'placket', m: mesh(new THREE.BoxGeometry(0.034, 0.17, 0.012), henley), studs: [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.009, 8, 6), btn)) });
    P.push({ k: 'hood', m: mesh(new THREE.SphereGeometry(1, 16, 10, 0, TAU, 0, Math.PI * 0.62), henley), rim: mesh(new THREE.TorusGeometry(1, 0.16, 6, 20, Math.PI * 1.25), henley) });
    for (const side of ['R', 'L']) {
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(12, 14, henley), u0: -0.04, u1: 0.62, r: (u, th) => (u < 0.16 ? lerp(0.06, 0.108, Math.sin(clamp01((u + 0.04) / 0.2) * Math.PI / 2)) : lerp(0.108, 0.088, (u - 0.16) / 0.46)) * (1 + 0.035 * Math.sin(u * 30 + th) * sstep(0.35, 0.55, u)) }); // the deltoid rounds into the shoulder
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(5, 14, henley), u0: 0.55, u1: 0.66, r: (u) => 0.098 + 0.007 * Math.sin((u - 0.55) / 0.11 * Math.PI) }); // the roll
      P.push({ k: 'limb', ch: 'arm' + side, l: loft(7, 12, this.mSkin), u0: 0.6, u1: 1.0, r: (u) => lerp(0.064, 0.042, (u - 0.6) / 0.4) + 0.008 * Math.sin((u - 0.6) / 0.4 * Math.PI) }); // a forearm like a cable
      // the jogger leg: baggy, gathered down into a long ribbed cuff above the wraps
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(16, 18, joggers), u0: -0.06, u1: 0.7, r: (u, th) => (u < 0.56 ? lerp(0.135, 0.118, u / 0.56) : lerp(0.118, 0.07, sstep(0.56, 0.7, u))) * (1 + 0.05 * Math.sin(u * 22 + th * 3) * sstep(0.3, 0.6, u)) });
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(6, 16, cuff), u0: 0.68, u1: 0.79, r: (u, th) => 0.062 + 0.003 * Math.cos(th * 16) });
      P.push({ k: 'limb', ch: 'leg' + side, l: loft(10, 16, wraps), u0: 0.77, u1: 0.96, r: (u, th) => lerp(0.058, 0.05, (u - 0.77) / 0.19) + 0.005 * Math.abs(Math.sin(th * 0.5 + u * 60)) }); // the cloth wound round the shin
      P.push({ k: 'pocket', ch: 'leg' + side, m: mesh(new THREE.BoxGeometry(0.035, 0.16, 0.15), pocket), flap: mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), joggers) });
      P.push({ k: 'shoe', side, m: mesh(footGeometry(0.275, 0.075, 0.052, 0.07, 0.62, 0, 1.4), shoes), sole: mesh(footGeometry(0.28, 0.077, 0.055, 0.012, 0.64, 0, 1.4), sole) });
      const r1 = new Rope3(6, 0.075, 0, 0.2, 0), r2 = new Rope3(5, 0.07, 0, 0.2, 0); // the wrap's ends, trailing
      this.ropes.push({ side, a: r1, b: r2, ra: new Ribbon(6, 0.05, 0.026, c.wraps), rb: new Ribbon(5, 0.042, 0.022, c.wraps), cord: false });
    }
    for (const side of [1, -1]) this.ropes.push({ cord: side, a: new Rope3(5, 0.045, 0, 1.5, 0), ra: new Ribbon(5, 0.012, 0.012, c.cord) }); // the hood's drawstrings
  }

  get dressed() { return !Settings.get('inkLook'); }
  ribbonOn(k) { return !this.dressed || (k === 'hair' && this.look.ponytail); } // their outfits have no scarf or coat tails (the Weight's gold moved to Clyde's wraps)
  setRim(c, i) { super.setRim(c, i); for (const m of this.toon) { m.uniforms.uRim.value.set(c); if (i !== undefined) m.uniforms.uRimI.value = i * m._rimK; } }
  setHit(v) { super.setHit(v); for (const m of this.toon) m.uniforms.uHit.value = v; }
  setVein(v, t) { super.setVein(v, t); this.mSkin.uniforms.uVein.value = v; this.mSkin.uniforms.uVeinT.value = t; }
  setVisible(v) { super.setVisible(v); for (const r of this.ropes) { r.ra.mesh.visible = v && this.dressed; if (r.rb) r.rb.mesh.visible = v && this.dressed; } }
  setHeadVisible(v) { if (!this.dressed) return super.setHeadVisible(v); this.headM.visible = this.hairM.visible = this.neck.mesh.visible = v; this.face.mesh.visible = v && Settings.get('faces'); if (this.tieM) this.tieM.visible = v; } // (dressed: the ink head and its band stay hidden)
  dispose() { for (const r of this.ropes) { r.ra.dispose(); if (r.rb) r.rb.dispose(); } super.dispose(); }

  update(J, ent) {
    super.update(J, ent);
    const on = this.dressed; for (const m of this.prim) m.visible = !on; this.dress.visible = on; if (this.acc.headband) this.acc.headband.visible = !on;
    if (on) { this.headM.visible = this.hairM.visible = this.neck.mesh.visible = true; if (this.tieM) this.tieM.visible = true; }
    for (const r of this.ropes) { r.ra.mesh.visible = on && this.group.visible; if (r.rb) r.rb.mesh.visible = on && this.group.visible; }
    if (!on) return;
    const b = this.build, s = ent.scale || 1, look = this.look, now = Time.real, dt = this.lastT === null ? 0.016 : clamp(now - this.lastT, 0.0001, 0.05); this.lastT = now;
    // the frames: the pelvis (from the hip joints), the chest, the spine between them
    const Rp = _dx.subVectors(J.hpR, J.hpL).normalize(), Lt = J.neck.distanceTo(J.hip) || 0.5;
    const spine = (v, out, tOut) => { // a point (and its direction) on the spine: straight down below the hips, a curve up to the neck
      if (v < 0) { out.copy(J.hip).addScaledVector(_du, v * Lt); tOut.copy(_du); return; }
      const p1x = J.hip.x, p1y = J.hip.y + Lt * 0.5, p1z = J.hip.z, a = (1 - v) * (1 - v), bb = 2 * (1 - v) * v, cc = v * v;
      out.set(J.hip.x * a + p1x * bb + J.neck.x * cc, J.hip.y * a + p1y * bb + J.neck.y * cc, J.hip.z * a + p1z * bb + J.neck.z * cc);
      tOut.set((p1x - J.hip.x) * (1 - v) + (J.neck.x - p1x) * v, (p1y - J.hip.y) * (1 - v) + (J.neck.y - p1y) * v, (p1z - J.hip.z) * (1 - v) + (J.neck.z - p1z) * v).normalize();
    };
    const C = this._C || (this._C = new V3()), Tn = this._T || (this._T = new V3()), X = this._X || (this._X = new V3()), Z = this._Z || (this._Z = new V3()), row = this._row || (this._row = []);
    const torsoFrame = (v) => { spine(v, C, Tn); const w = sstep(0.1, 0.75, v); X.copy(Rp).lerp(J.cRt, w); X.addScaledVector(Tn, -Tn.dot(X)).normalize(); Z.crossVectors(Tn, X); }; // (Z: forward, X: right)
    const xsec = (v, th, off, sm = 0) => { // the torso's ring at v, angle θ (0 right, 90° front, 180° left, 270° back)
      profileAt(look.torso, v, row); const co = Math.cos(th), si = Math.sin(th), n = 2.35, ex = 2 / n;
      let x = (row[0] * s + off) * Math.sign(co) * Math.pow(Math.abs(co), ex), z = ((si >= 0 ? row[1] : row[2]) * s + off) * Math.sign(si) * Math.pow(Math.abs(si), ex);
      if (row[3] > 0 && si > -0.2) z += row[3] * s * (1 - sm) * (lobe(th, Math.PI / 2 - 0.42, 0.38) + lobe(th, Math.PI / 2 + 0.42, 0.38) + sm * 0.5 * lobe(th, Math.PI / 2, 0.6));
      if (row[4] > 0) z -= row[4] * s * (1 - sm * 0.6) * (lobe(th, Math.PI * 1.5 - 0.45, 0.42) + lobe(th, Math.PI * 1.5 + 0.45, 0.42));
      _XZ[0] = x; _XZ[1] = z; return _XZ;
    };
    const legRef = J.F, armRef = J.cF;
    const ankR = this._aR || (this._aR = new V3()), ankL = this._aL || (this._aL = new V3());
    this.chains.armR.set([J.shR, J.elR, J.haR], 0.05 * s); this.chains.armL.set([J.shL, J.elL, J.haL], 0.05 * s);
    this.chains.legR.set([J.hpR, J.knR, J.ftR], 0.07 * s); this.chains.legL.set([J.hpL, J.knL, J.ftL], 0.07 * s);
    for (const p of this.parts) {
      if (p.k === 'torso') {
        const R = p.l.R, cols = p.l.C;
        for (let i = 0; i < R; i++) {
          const v = lerp(p.v0, p.v1, i / (R - 1)); torsoFrame(v); const op = p.open ? p.open(v) : 0, edge = i === R - 1 ? p.top : i === 0 ? p.bottom : null;
          const t0 = p.open ? Math.PI / 2 + op : 0, t1 = p.open ? Math.PI / 2 - op + TAU : TAU;
          if (p.skinV) { // only the V of the placket: a narrow strip at the front
            const t0s = Math.PI / 2 - 0.34 * (v - p.v0) / (p.v1 - p.v0), t1s = Math.PI / 2 + 0.34 * (v - p.v0) / (p.v1 - p.v0);
            p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(v, th, 0.003); _LV[0] = q[0]; _LV[1] = 0; _LV[2] = q[1]; return _LV; }, t0s, t1s); continue;
          }
          p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(v, th, p.off, p.smooth || (p.shirt ? 0.25 : 0)); _LV[0] = q[0]; _LV[1] = edge ? edge(th) * Lt : 0; _LV[2] = q[1]; return _LV; }, t0, t1);
        }
        p.l.commit();
      } else if (p.k === 'limb') {
        const ch = this.chains[p.ch], Lc = ch.L, R = p.l.R, ref = p.ch[0] === 'l' ? legRef : armRef;
        for (let i = 0; i < R; i++) {
          const u = lerp(p.u0, p.u1, i / (R - 1)); let at;
          if (u < 0) { at = ch.at(0); _da.copy(at.p).addScaledVector(at.t, u * Lc); _dc.p.copy(_da); at = _dc; } else at = ch.at(u * Lc);
          C.copy(at.p); Tn.copy(at.t);
          if (p.hang) { const h = sstep(0.55, 1.0, u); Tn.lerp(_db.set(0, -1, 0), h * 0.85).normalize(); } // a wide hem hangs: its rings tip level
          limbFrame(Tn, ref, X, Z);
          p.l.ring(i, C, X, Tn, Z, (th) => { const r = p.r(u, th) * s; _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r; return _LV; });
        }
        p.l.commit();
      } else if (p.k === 'collar') { // a spread collar round the back of the neck, open at the front: up the neck, then folded down and out
        const R = 3, op = 0.5;
        for (let i = 0; i < R; i++) {
          const v = i === 0 ? 0.985 : i === 1 ? 1.07 : 0.975; torsoFrame(Math.min(v, 1.0)); if (v > 1) C.addScaledVector(Tn, (v - 1) * Lt);
          p.l.ring(i, C, X, Tn, Z, (th) => { const q = xsec(1.0, th, i === 0 ? 0.012 : i === 1 ? 0.016 : 0.05); const pts = lobe(th, Math.PI / 2 + op, 0.25) + lobe(th, Math.PI / 2 - op + TAU, 0.25); _LV[0] = q[0] * (1 + (i === 2 ? 0.25 * pts : 0)); _LV[1] = i === 2 ? -pts * 0.06 : 0; _LV[2] = q[1] + (i === 2 ? pts * 0.03 : 0); return _LV; }, Math.PI / 2 + op, Math.PI / 2 - op + TAU);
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
        p.m.position.copy(at.p).addScaledVector(Z, out * 0.13 * s); p.m.quaternion.setFromRotationMatrix(_m4); p.m.scale.setScalar(s);
        p.flap.position.copy(at.p).addScaledVector(Z, out * 0.135 * s).addScaledVector(at.t, -0.09 * s); p.flap.quaternion.copy(p.m.quaternion); p.flap.scale.setScalar(s);
      } else if (p.k === 'placket') {
        torsoFrame(0.9); const q = xsec(0.9, Math.PI / 2, 0.024); _m4.makeBasis(X, Tn, Z); p.m.quaternion.setFromRotationMatrix(_m4);
        p.m.position.copy(C).addScaledVector(Z, q[1]).addScaledVector(Tn, -0.02 * s); p.m.scale.setScalar(s);
        p.studs.forEach((m, i) => { m.position.copy(p.m.position).addScaledVector(Tn, (0.045 - i * 0.045) * s).addScaledVector(Z, 0.008 * s); m.scale.setScalar(s); });
      } else if (p.k === 'hood') { // down on his back: a soft shell below the head, its rim round the back of the neck
        torsoFrame(0.95); _m4.makeBasis(X, Tn, Z); const qh = this._hq || (this._hq = new THREE.Quaternion()).setFromRotationMatrix(_m4);
        p.m.position.copy(C).addScaledVector(Z, -0.13 * s).addScaledVector(Tn, -0.07 * s); p.m.quaternion.copy(qh); p.m.rotateX(-1.9); p.m.scale.set(0.15 * s, 0.11 * s, 0.1 * s);
        p.rim.position.copy(C).addScaledVector(Tn, 0.0); p.rim.quaternion.copy(qh); p.rim.rotateX(Math.PI / 2); p.rim.rotateZ(-Math.PI * 0.125 + Math.PI); p.rim.scale.set(0.1 * s, 0.1 * s, 0.1 * s);
      }
    }
    // the neck, the head and its face, the hair
    const hu = this._hu || (this._hu = new V3()); hu.subVectors(J.head, J.neck).normalize();
    this.chains.neck = this.chains.neck || new Chain(); this.chains.neck.set([_da.copy(J.neck).addScaledVector(hu, -0.04 * s), _dr.copy(J.head).addScaledVector(hu, -0.04 * s)], 0.01);
    for (let i = 0; i < 4; i++) { const at = this.chains.neck.at(this.chains.neck.L * i / 3 * 0.85); limbFrame(at.t, J.faceF, X, Z); const r = (look === DRESS.clyde ? 0.07 : 0.042) * s * (i === 0 ? 1.15 : 1); this.neck.ring(i, at.p, X, at.t, Z, (th) => { _LV[0] = Math.cos(th) * r; _LV[1] = 0; _LV[2] = Math.sin(th) * r * 1.05; return _LV; }); }
    this.neck.commit();
    _dz.copy(J.faceF); _dx.crossVectors(hu, _dz).normalize(); _dr.crossVectors(_dz, _dx).normalize(); _m4.makeBasis(_dx, _dr, _dz);
    const hq = this._hq2 || (this._hq2 = new THREE.Quaternion()); hq.setFromRotationMatrix(_m4);
    _db.copy(J.head).addScaledVector(hu, -0.022 * s); // seated a little lower than the rig's head point: a shorter neck
    for (const m of [this.headM, this.hairM, this.face.mesh]) { m.position.copy(_db); m.quaternion.copy(hq); }
    this.headM.scale.set(0.92 * s, 1.06 * s, 0.98 * s); this.hairM.scale.setScalar(s * (look === DRESS.clyde ? 1 : 1.02)); this.face.mesh.scale.set(0.92 * s, 1.06 * s, 0.98 * s);
    if (this.tieM) { this.tieM.position.copy(J.head).addScaledVector(_dz, -b.headR * 0.95 * s).addScaledVector(_dr, b.headR * 0.55 * s); this.tieM.quaternion.copy(hq); }
    this.updateFace(ent, dt);
    // the hands: mitts along the forearm, the thumb on the inside
    for (const [i, el, ha, sd] of [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      _da.subVectors(ha, el).normalize(); const h = this.hands[i], t = this.thumbs[i], big = look === DRESS.clyde ? 1.25 : 1;
      h.position.copy(ha).addScaledVector(_da, 0.035 * s * big); h.quaternion.setFromUnitVectors(_du, _da); h.scale.set(0.03 * s * big, 0.052 * s * big, 0.042 * s * big);
      _db.crossVectors(_da, J.cRt).normalize(); t.position.copy(ha).addScaledVector(_da, 0.02 * s).addScaledVector(J.cRt, -sd * 0.025 * s * big).addScaledVector(_db, 0.012 * s); t.quaternion.copy(h.quaternion); t.scale.set(0.012 * s * big, 0.028 * s * big, 0.013 * s * big);
    }
    // the ropes: the wrap's ends trailing from the back of the ankles, the drawstrings hanging off the hood
    const wind = [World.wind * 2 - (ent.vx || 0) * 3.2, 0.6, -(ent.vz || 0) * 3.2], o = { gravity: 4.5, wind, drag: 0.08, flutter: 14 + Math.hypot(ent.vx || 0, ent.vz || 0) * 2.4, time: ent.time || now, floor: ent.y + 0.02 };
    for (const r of this.ropes) {
      const fresh = !r.ok; r.ok = true;
      if (r.cord) { torsoFrame(0.97); const q = xsec(0.97, Math.PI / 2 + r.cord * 0.35, 0.03); _da.copy(C).addScaledVector(X, q[0]).addScaledVector(Z, q[1]); if (fresh || r.a.pts[0].x - _da.x > 2 || _da.x - r.a.pts[0].x > 2) r.a.reset(_da.x, _da.y, _da.z); r.a.update(_da.x, _da.y, _da.z, dt, { ...o, gravity: 12, flutter: 2 }); r.ra.update(r.a.pts); r.ra.mat.color.set(look.cloth.cord).multiplyScalar(FX.lit); continue; }
      const ft = r.side === 'R' ? J.ftR : J.ftL, kn = r.side === 'R' ? J.knR : J.knL; _da.subVectors(kn, ft).normalize();
      _db.copy(ft).addScaledVector(_da, 0.2 * s).addScaledVector(J.F, -0.055 * s); // the knot, at the top of the wraps behind
      if (fresh || Math.abs(r.a.pts[0].x - _db.x) + Math.abs(r.a.pts[0].z - _db.z) > 2) { r.a.reset(_db.x, _db.y, _db.z); r.b.reset(_db.x, _db.y, _db.z); }
      r.a.update(_db.x, _db.y, _db.z, dt, o); r.b.update(_db.x, _db.y - 0.01, _db.z, dt, { ...o, flutter: o.flutter * 1.3, time: (ent.time || now) + 0.7 });
      r.ra.update(r.a.pts); r.rb.update(r.b.pts);
      const wk = clamp01(Combat.debt / 18) * (ent === Player ? 1 : 0); // the Weight glows in them, as it did on the scarf
      for (const rb of [r.ra, r.rb]) rb.mat.color.set(look.cloth.wraps).lerp(_cg.set(COL.gold), wk * 0.85).multiplyScalar(FX.lit * (0.55 + wk * 0.35));
    }
  }
  // which face, from what's happening: hurt, down, charging a Counter (eyes shut), in a fight (fierce), a parry just landed (a
  // smirk), a deep streak (happy), worn out (tired); a blink every few seconds
  updateFace(ent, dt) {
    const on = Settings.get('faces'); this.face.mesh.visible = on && this.headM.visible; if (!on) return;
    const st = ent.state || (ent.net && ent.net.st) || 'free', t = ent.time || Time.real;
    let e = 'neutral';
    if (st === 'dead') e = 'dead';
    else if (st === 'hurt' || (ent.iframes > 0.15 && ent.state === 'hurt')) e = 'pain';
    else if (st === 'gather') e = 'focus';
    else if (ent === Player && t - (ent.lastParryAt ?? -9) < 0.6) e = 'smirk';
    else if (['attack', 'release', 'wheel', 'wheelCharge', 'spreeDash', 'spreeSpin', 'dome', 'iai', 'iaiCharge', 'elim', 'finisher', 'dragSlam', 'strain'].includes(st)) e = 'fierce';
    else if (ent === Player && Combat.tier >= 3) e = 'happy';
    else if ((ent.hp || 100) < 30) e = 'tired';
    else if (ent === Player && Enemies.list.some((q) => q.alive && Math.hypot(q.x - ent.x, q.z - ent.z) < 6)) e = 'fierce';
    this.blinkT = (this.blinkT ?? 2) - dt; if (this.blinkT < -0.12) this.blinkT = 2.5 + ((t * 7.31) % 1) * 2.5; // (not Math.random: the game shares it, CS-170)
    this.face.set(e, this.blinkT < 0);
  }
}
const _cg = new THREE.Color();
