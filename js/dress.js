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
// The heroes are always dressed (the ink capsules went with the options cleanup, 2026-10-07). The pose system, hitboxes and co-op are untouched.
'use strict';

// ── the shadow: shared numbers, so the whole cast is tuned together. uHint: how much of its colour the dark keeps (linear light:
// 0.02 of a cream shirt is about 13% warm grey on screen, of black trousers nothing); uRimMix: how much the edge takes the colour it lands
// on; uShow: how much of it a parry's flash shows ──
const SHADE = { uBase: { value: new THREE.Color('#0a0910') }, uHint: { value: 0.02 }, uRimMix: { value: 0.65 }, uRimB: { value: 1.0 }, uShow: { value: 0.28 } };
// The shadow's uniforms, which the game writes; drawn by js/webgpu/figure.js (Figures.shade): the dark with a breath of the cloth's
// colour (uHint, uKeep), the ink figure's rim, crisp, not a glow (uBandLo/Hi; uBandSide > 0, the suits after the user's Alien X references:
// wide and hard on the lit side, thinning to nothing on the far one, so it ends in tapered points), the colour it lands on (uRimMix, less
// while the rim is a signal: uTint), the fires' warm edge, patent leather's one hard highlight (uGloss), the heads' soft sheen that shows
// every plane (uSheen; 2026-10-18, HQ: "The sheets are glossy black with a soft sheen that shows every plane"), lights out (uLit), a flash
// that shows who they are for a moment (uShow: their colours on the side it lights, a hard edge), the tier's veins, the hit's white
const ShadowShader = {
  uniforms: ({
    uAlbedo: { value: new THREE.Color('#888888') }, uRim: { value: new THREE.Color('#efe8d8') }, uRimI: { value: 1.0 }, uTint: { value: 1 }, uKeep: { value: 0 }, uGloss: { value: 0 }, uSheen: { value: 0 },
    uFlat: { value: 0 }, uFlatColor: { value: new THREE.Color('#000') }, uHit: { value: 0 }, uVein: { value: 0 }, uVeinT: { value: 0 },
    uBandLo: { value: 0.64 }, uBandHi: { value: 0.9 }, uBandSide: { value: 0 },
    uAlpha: { value: 1 }, uLit: { value: 1 }, uMoonDir: { value: LightRig.moonDir }, uFireDir: { value: LightRig.fireDir },
    uFlashPos: { value: LightRig.flashPos }, uFlashColor: { value: LightRig.flashColor }, uFlashI: { value: 0 },
  }),
};
// ── the suits' lights (GDD 16.1; the user, 2026-10-06, night: "their core at the lower back like we discussed as well and small little data
// lines, razer thin streaks here and there across the body for a stylish look"): lines drawn into the suit's own surface, so they stay a
// razor's width at any distance (each pixel asks how far it is from each line, in metres along and round the body: aPar, skinParams),
// fading to their share of a pixel far away rather than flickering; tapered at both ends, some broken into dashes; a packet of light runs
// along each, faster with the Weight. Two whites, one a hero, never red or blue (combat mode and the hack). They go out with every
// parry, with the world (uLit) ──
// (drawn by js/webgpu/figure.js suitMarks: the data lines along the limbs, Clyde's traces on his bind pose seen flat, round pads at
// their ends, a packet of light running along each from the core)
// his console's screen (2026-10-06, night; bigger and plainer to see, 2026-10-07): drawn here, so it lives: a frame, a ring near the wrist end
// filling with the Weight, rows of his log scrolling toward the elbow, a cursor blinking; the glass between them lit a little, so far off
// the whole screen reads as a panel of light. In his white, out with every parry (uLit)
// (drawn by js/webgpu/figure.js Figures.console)
function makeShadow(albedo, { gloss = 0, side = THREE.FrontSide, rimK = 1, keep = 0, lines = false } = {}) {
  const m = WGPU.Figures.shade(THREE.UniformsUtils.clone(ShadowShader.uniforms), { fog: true, side }, lines);
  if (lines) Object.assign(m.uniforms, { uL0: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uL1: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uLN: { value: 0 }, uLen: { value: new THREE.Vector4(0.5, 0.55, 0.95, 0.2) }, uLineCol: { value: new THREE.Color('#fff') }, uLineI: { value: 0.6 }, uLineT: { value: 0 },
    uT0: { value: Array.from({ length: 64 }, () => new THREE.Vector4()) }, uT1: { value: Array.from({ length: 64 }, () => new THREE.Vector4()) }, uTN: { value: 0 }, uTP: { value: Array.from({ length: 40 }, () => new THREE.Vector4()) }, uTPN: { value: 0 }, uTK: { value: 2.5 }, uTI: { value: 1 } });
  m.uniforms.uAlbedo.value.set(albedo); m.uniforms.uGloss.value = gloss; m.uniforms.uKeep.value = keep; m._rimK = rimK; Object.assign(m.uniforms, SHADE); // (the shared numbers, by reference)
  m.uniforms.uMoonDir.value = LightRig.moonDir; m.uniforms.uFireDir.value = LightRig.fireDir; m.uniforms.uFlashPos.value = LightRig.flashPos; m.uniforms.uFlashColor.value = LightRig.flashColor;
  Lit.shader(m); inkMats.push(m); // (the ink frames flatten it like every figure)
  return m;
}

Variant.defs.sheetShade = { def: 'B', name: 'Alien X white shading', short: 'White shading', group: 'both',
  opts: [['A', 'Today', 'the current moon and fire rim'], ['B', 'The sheet', 'a narrow white contour, soft black sheen and sparse stars, with the existing body lines']],
  onSet() { Variant.rebuild('vee'); Variant.rebuild('clyde'); } };
// The sheet's narrow white contour; q/fwidth(q) estimates pixel distance to a curved silhouette (GLSL §8.13).
// Applied only to skin, head and suit. The approved hair, cloth, eyes and combat cues keep their own materials.
function sheetWhiteMaterial(m, stars = false) {
  m.look.sheet = true; // (the narrow white contour, about a pixel and a half at any distance; its rim lighter on the moon's side)
  if (stars) { m.uniforms.uSheen.value = 0.08; m.look.stars = true; } // (the suit's sparse stars, about a pixel at any distance, the lines at 0.6)
  m.needsUpdate = true;
}

// FB-1026, 2026-10-24: a thin black ribbon, with a rose-to-white thread travelling through its tiny star pattern.
// Lines on the heroes scales the pattern; Motion effects at 0 stills it. FB-1032: constant rose emission, out with the world on a parry.
function ribbonPattern(m, ring = false) {
  Object.assign(m.uniforms, { uRibbonT: { value: 0 }, uRibbonI: { value: 1 }, uRibbonGlow: { value: 1 }, uRibbonRing: { value: ring ? 1 : 0 } });
  m.needsUpdate = true; // (the thread, the stars, the wave and the lit core: js/webgpu/figure.js ribbonMarks)
}

const _LV = [0, 0, 0], _XZ = [0, 0];
// an array a worker can read: itself when it is already in shared memory (or nothing is shared), else a shared copy of it, made once
const shareOf = (v) => { if (!Jobs.shared || !ArrayBuffer.isView(v) || v.buffer instanceof SharedArrayBuffer) return v; const c = new v.constructor(new SharedArrayBuffer(v.byteLength)); c.set(v); return c; };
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
  // each column's θ as ring() works it out over the whole turn, with its cos and sin: [θ, cos θ, sin θ] per column
  trig() { const C = this.C, T = new Float64Array(C * 3); for (let j = 0; j < C; j++) { const th = this.closed ? 0 + (TAU - 0) * (j / this.S) : 0 + (TAU - 0) * (j / (C - 1)); T[j * 3] = th; T[j * 3 + 1] = Math.cos(th); T[j * 3 + 2] = Math.sin(th); } return T; }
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
const _dc = { p: new V3(), t: new V3() }, _da = new V3(), _db = new V3(), _dx = new V3(), _dz = new V3(), _dz1 = new V3(), _dr = new V3(), _du = new V3(0, 1, 0), _dv = new V3(), _DOWN = new V3(0, -1, 0);
const _fqx = new THREE.Quaternion(), _dx1 = new V3(1, 0, 0);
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
// the shortest turn taking unit a onto unit b, applied to v, into out (R = c·I + [a×b]× + (a×b)(a×b)ᵀ/(1 + c), c = a·b): a and b must
// not be opposite (the suits' skin keeps them apart: the bind's direction is chosen so no pose points a limb away from it)
function swingTo(a, b, v, out) {
  const c = a.dot(b), kx = a.y * b.z - a.z * b.y, ky = a.z * b.x - a.x * b.z, kz = a.x * b.y - a.y * b.x, vx = v.x, vy = v.y, vz = v.z, kv = (kx * vx + ky * vy + kz * vz) / Math.max(1 + c, 1e-6);
  return out.set(vx * c + (ky * vz - kz * vy) + kx * kv, vy * c + (kz * vx - kx * vz) + ky * kv, vz * c + (kx * vy - ky * vx) + kz * kv);
}
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lobe = (th, c, w) => { const d = wrapAngle(th - c) / w; return Math.exp(-d * d); };
// a profile: rows of [v, ...values] sampled smoothly (Catmull-Rom on each column)
function profileAt(rows, v, out) {
  if (rows.monotone) { for (let c = 1; c < rows[0].length; c++) out[c - 1] = headSection(rows, v, c); return out; }
  let i = 0; while (i < rows.length - 2 && v > rows[i + 1][0]) i++;
  const r1 = rows[i], r2 = rows[i + 1], r0 = rows[Math.max(0, i - 1)], r3 = rows[Math.min(rows.length - 1, i + 2)], t = clamp01((v - r1[0]) / ((r2[0] - r1[0]) || 1));
  for (let c = 1; c < r1.length; c++) { const p0 = r0[c], p1 = r1[c], p2 = r2[c], p3 = r3[c]; out[c - 1] = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); }
  return out;
}
// the torso's ring at v, angle θ (0 right, 90° front, 180° left, 270° back): its local x (right) and z (forward) into out. rows: the
// torso's shape ([v, half-width, front depth, back depth, bust, glutes]), read up to vTop; round: how square the ring is; off: an offset
// out; sm: how much the bust and glutes smooth into one; s: the body's scale; sw: the breath's swell (1: none). The torso's loft and the
// suits' one skin both draw from it
// (the row at v is the same for every θ round a ring: kept from the last call, 2026-10-06; the same numbers for a third of the work)
// (and a ring's angles are the same ring after ring: the cosine, the sine and their powers kept by angle, 2026-10-06, round 2, where his
// suit's torso grew to 49 rings of 41 to carry the neck and the pecs' edges; the same numbers, bit for bit)
const _trow = [0, 0, 0, 0, 0]; let _trR = null, _trV = NaN;
const _tpT = new Float64Array(256).fill(NaN), _tpE = new Float64Array(256), _tpV = new Float64Array(1024);
function torsoXZ(rows, vTop, round, v, th, off, sm, s, sw, out, drape = 0) {
  const vv = Math.min(v, vTop); if (rows !== _trR || vv !== _trV) { profileAt(rows, vv, _trow); _trR = rows; _trV = vv; } const row = _trow, ex = 2 / (rows.sheetPower ? headSection(rows.sheetPower, vv, 1) : round);
  const k = ((th * 40.74366543152521) | 0) & 255, k4 = k * 4; if (_tpT[k] !== th || _tpE[k] !== ex) { const c = Math.cos(th), n = Math.sin(th); _tpT[k] = th; _tpE[k] = ex; _tpV[k4] = c; _tpV[k4 + 1] = n; _tpV[k4 + 2] = Math.sign(c) * Math.pow(Math.abs(c), ex); _tpV[k4 + 3] = Math.sign(n) * Math.pow(Math.abs(n), ex); }
  const co = _tpV[k4], si = _tpV[k4 + 1];
  let x = (row[0] * s + off) * _tpV[k4 + 2], z = ((si >= 0 ? row[1] : row[2]) * s + off) * _tpV[k4 + 3];
  // (rows of 8, his suit body's, 2026-10-06, round 2: the bust is his pecs, [..., bust, glutes, reach, edge]: each pec as thick as the bust
  // from a shallow sternum valley out to its reach round the ring (radians from the front), softened over edge; the reach grows with
  // height, so the pecs' lower border climbs from the sternum to the armpit, as the reference's does. Two round lobes read as breasts)
  // (rows of 10, round 3: [..., reach, edge, mid, midW]: the bust at the sternum is mid of its full thickness, reached by midW radians out;
  // the lower rows 0 at the sternum, so each pec's lower border ends short of the middle and the chest flows into the abdomen there, as
  // the reference's sweeps do; one U across the sternum read as a bra line. Rows of 8: a 1 cm sternum valley, 0.8 over 0.16)
  if (rows.form) { const F = rows.form; if (F.bust.volume) { bustVolume(F.bust, v, x / s, th, _bustVol); x += _bustVol[0] * s; z += _bustVol[1] * s; } else z += formAt(F.bust, v, th, Math.PI / 2, drape) * s; z -= formAt(F.glutes, v, th, Math.PI * 1.5, drape) * s; }
  else if (rows[0].length > 7) { if (row[3] > 0 && si > 0) { const d = Math.abs(th - Math.PI / 2); z += row[3] * s * (rows[0].length > 8 ? row[7] + (1 - row[7]) * sstep(0, row[8], d) : 0.8 + 0.2 * sstep(0, 0.16, d)) * (1 + (rows[0].length > 8 ? 0.05 : 0.15) * Math.sin(Math.PI * Math.min(1, d / row[5]))) * (1 - sstep(row[5] - row[6], row[5] + row[6], d)); } }
  else if (row[3] > 0 && si > -0.2) z += row[3] * s * (1 - sm) * (lobe(th, Math.PI / 2 - 0.42, 0.4) + lobe(th, Math.PI / 2 + 0.42, 0.4) + sm * 0.5 * lobe(th, Math.PI / 2, 0.6));
  // (the forms replace the lobes, the glutes' too: both ran at once for an hour, 2026-10-06, night, twice the glutes, a bustle from the side)
  if (row[4] > 0 && !rows.form) z -= row[4] * s * (1 - sm * 0.6) * (lobe(th, Math.PI * 1.5 - 0.45, 0.42) + lobe(th, Math.PI * 1.5 + 0.45, 0.42));
  // (rows of 10, round 3: a cleft between the glutes, narrow, a third of their depth: from behind they were one pouch)
  if (row[4] > 0 && rows[0].length > 8 && !rows.form) z += row[4] * s * 0.34 * lobe(th, Math.PI * 1.5, 0.12);
  if (rows.sheetFeatures) for (const F of rows.sheetFeatures) z += F[0] * Math.exp(-(((v - F[1]) / F[2]) ** 2) - ((wrapAngle(th - F[3]) / F[4]) ** 2)) * s;
  out[0] = x * sw; out[1] = z * sw;
  // FB-1071: neck remains approved; Vee's lower anchor opens for the requested sheet hips. No change to A.
  if (rows.sheetBase) { const bx=out[0],bz=out[1],a=rows.sheetAnchor,k=sstep(a[0],a[1],v)*(1-sstep(a[2],a[3],v)); torsoXZ(rows.sheetBase,vTop,round,v,th,off,sm,s,sw,out,drape);out[0]=lerp(out[0],bx,k);out[1]=lerp(out[1],bz,k); }
  return out;
}
// The upper pole blends gradually into the chest. The rounder lower pole tucks
// in over a shorter distance, with the greatest projection low on the form.
const VEE_BUST = { volume: true, v: 0.534, d: 0.055, lat: 0.023, lo: 0.108, hi: 0.246, apart: 0.057, wide: 0.067 };
const _bustVol = [0, 0];
function bustVolume(F, v, x, th, out) {
  out[0] = 0; out[1] = 0;
  const dv = v - F.v, si = Math.sin(th);
  if (dv <= -F.lo || dv >= F.hi || si < -0.08) return out;
  const y = dv < 0 ? dv / F.lo : dv / F.hi;
  const width = F.wide * (1 - 0.20 * sstep(0, 1, y));
  const dome = (r2) => {
    const u = Math.max(0, 1 - r2);
    return u * u * (1 + (y < 0 ? 1.25 : 0.15) * y * y);
  };
  const dr = (x - F.apart) / width, dl = (x + F.apart) / width;
  const hR = dome(dr * dr + y * y), hL = dome(dl * dl + y * y);
  const h = hR + hL - hR * hL;
  out[1] = F.d * h * sstep(-0.08, 0.55, si);
  if (F.lat) {
    const outer = sstep(-0.18, 0.42, si);
    out[0] = F.lat * (hR * sstep(0, 0.055, x - F.apart * 0.42) - hL * sstep(0, 0.055, -x - F.apart * 0.42)) * outer;
  }
  return out;
}
// one of the forms (VEE_FORM) at v, θ: how far it stands out there, centred round the ring at c (the front, or the back). drape: cloth
// laid over them (her trousers' seat, 2026-10-06): the hollow between the pair filled toward their full depth, as fabric bridges it
function formAt(F, v, th, c, drape = 0) {
  const dv = v - F.v; if (dv < -F.lo || dv > F.hi) return 0;
  // (the upper slope an S, level at the apex and at its top: a straight slope off the apex left a point there, a nipple's cone)
  const g = dv < 0 ? Math.pow(Math.max(0, 1 - (dv / F.lo) ** 2), F.pow) : Math.pow(1 - sstep(0, F.hi, dv), F.top);
  const d = wrapAngle(th - c), dome = (t) => t * t < 1 ? Math.pow(1 - t * t, 1.3) : 0, a = Math.max(dome((d - F.apart) / F.wide), dome((d + F.apart) / F.wide));
  return F.d * g * (Math.abs(d) < F.apart ? smax(a, drape ? lerp(F.fill, 1, drape) : F.fill, 0.25) : a);
}
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
// the pelvis's right (Rp) and own up (Up), from the hip joints (they turn with a flip or a spin: world up here knotted the torso in the
// wheel); returns the torso's length
// (Beat 0B, 2026-12-01: where the rig gives Vee's walk its own spine (J.spineSeg, rig.js rigTorso), the pelvis's frame is its pelvis
// segment's; every other body as it always was)
function pelvisFrame(J, Rp, Up) {
  const sg = J.spineSeg; if (sg) { Rp.copy(sg.pelvRt).normalize(); Up.copy(sg.pelvUp).normalize(); return J.neck.distanceTo(J.hip) || 0.5; }
  Rp.subVectors(J.hpR, J.hpL).normalize(); const Lt = J.neck.distanceTo(J.hip) || 0.5;
  Up.copy(J.hip).multiplyScalar(2).sub(J.hpR).sub(J.hpL); Up.addScaledVector(Rp, -Up.dot(Rp)); if (Up.lengthSq() < 1e-8) Up.set(0, 1, 0); Up.normalize();
  return Lt;
}
// the torso's frame at v (what its rings ride on), into C (on the spine), Tn (along it), X (right), Z (forward): the spine straight
// down below the hips, a curve up to the neck, on up its line past v 1; the pelvis's right turning into the chest's between them
// (Beat 0B: with J.spineSeg the curve's middle point is the rig's lumbar joint, so it leaves the hips along the lumbar segment and meets
// the neck along the chest's, and the chest's right (roll included) turns in above; without it, the exact curve it always was)
function torsoFramer(J, Rp, Up, Lt, C, Tn, X, Z) {
  const sg = J.spineSeg, lum = sg && J.lumbar, cR = sg ? sg.chestRt : J.cRt;
  const spine = (v, out, tOut) => {
    if (v < 0) { out.copy(J.hip).addScaledVector(Up, v * Lt); tOut.copy(Up); return; }
    const p1x = lum ? lum.x : J.hip.x + Up.x * Lt * 0.5, p1y = lum ? lum.y : J.hip.y + Up.y * Lt * 0.5, p1z = lum ? lum.z : J.hip.z + Up.z * Lt * 0.5, a = (1 - v) * (1 - v), bb = 2 * (1 - v) * v, cc = v * v;
    out.set(J.hip.x * a + p1x * bb + J.neck.x * cc, J.hip.y * a + p1y * bb + J.neck.y * cc, J.hip.z * a + p1z * bb + J.neck.z * cc);
    tOut.set((p1x - J.hip.x) * (1 - v) + (J.neck.x - p1x) * v, (p1y - J.hip.y) * (1 - v) + (J.neck.y - p1y) * v, (p1z - J.hip.z) * (1 - v) + (J.neck.z - p1z) * v).normalize();
  };
  return (v) => { spine(Math.min(v, 1), C, Tn); if (v > 1) C.addScaledVector(Tn, (v - 1) * Lt); const w = sstep(0.1, 0.75, v); X.copy(Rp).lerp(cR, w); X.addScaledVector(Tn, -Tn.dot(X)).normalize(); Z.crossVectors(Tn, X); }; // (Z: forward, X: right)
}
// the suit's neck as the torso's own rows (2026-10-06, round 2: a tube of its own met the trapezius in a crease, a wavy collar, its flat
// top showing under the skull): above the trapezius each row is carried from the spine's line onto the head's (hu, from the neck joint),
// its right from the chest's onto the face's, b from 0 at dz 0.04 to 1 at 0.16 (metres above the neck joint, the body's own; s its
// scale), so a nod or a turn bends the neck as one surface while the trapezius stays with the chest
const _nb = new V3(), _nh = new V3();
function neckBend(J, hu, dz, s, C, Tn, X, Z) {
  const b = sstep(0.04, 0.16, dz); if (b <= 0) return;
  _nb.copy(Tn).multiplyScalar(1 - b).addScaledVector(hu, b); C.copy(J.neck).addScaledVector(_nb, dz * s); Tn.copy(_nb).normalize();
  _nh.crossVectors(J.faceF, hu); const l = _nh.length(); if (l > 1e-4) X.multiplyScalar(1 - b).addScaledVector(_nh, b / l);
  X.addScaledVector(Tn, -Tn.dot(X)).normalize(); Z.crossVectors(Tn, X);
}
// the head's jaw: the lower half drawn in (Vee's to a soft point, Clyde's square); the face patch wears the same shape
// chin: the lower face brought forward, so the chin stands out over the throat (the suit's, 2026-10-06: the reference's head ends in a
// pointed chin in front of its neck; drawn in round the head's own axis, the bottom of ours was a dome sitting on the neck)
function jawShape(g, R, jaw, long = 0, chin = 0) { // long: the lower face drawn down further (a longer face, a firmer chin; Clyde's bodies B-D)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / R; if (y < 0) { const q = Math.pow(-y, 1.6); p.setX(i, p.getX(i) * (1 - jaw * q)); p.setZ(i, p.getZ(i) * (1 - jaw * 0.45 * q) + chin * R * q); p.setY(i, p.getY(i) * (1 + (0.1 + long) * -y)); } }
  g.computeVertexNormals(); return g;
}
// the head (CS-192): a skull, not a ball. In the dark a head is all outline, so its profile carries it: the cranium fuller behind and
// above, the face a flatter plane with a brow, a small nose and a chin, the temples drawn in, the cheekbones out; then the jaw
// the suit's lower face (2026-10-06, round 2 of the Alien X sculpt; the judges: the egg's point of a jaw hid inside a neck wider than it,
// "a dome on a pillar"; the reference's head is long and straight-sided down to its jaw, its chin the lowest point, in front of its
// throat): rows [t, side, front, back, ex] over the lower half (t 0 at the ball's middle, 1 at its bottom; head radii), read from t
// 0.25 down (above it the ball as it was: the hair is fitted to it). The sides held wide to the jaw's corners, then cut in to the chin;
// the front held forward to the chin; the back drawn in over the neck; ex below 1 squares the ring off at the jaw. long: the chin
// dropped below the ball, the drop growing below the cheeks
function squareJaw(g, R, rows, long) {
  const p = g.attributes.position, r = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const t = -p.getY(i) / R; if (t < 0.25) continue;
    const tt = Math.min(1, t), s = Math.sqrt(Math.max(1e-4, 1 - tt * tt)), a = p.getX(i) / (R * s), c = p.getZ(i) / (R * s); profileAt(rows, tt, r);
    const e = r[3], ex = Math.sign(a) * Math.pow(Math.abs(a), e), ez = Math.sign(c) * Math.pow(Math.abs(c), e) * (c > 0 ? r[1] : r[2]);
    // (rows of 6, round 3: the lower face tilted, each point raised by tilt for each head radius it lies behind the chin's front, so the
    // jaw's underside climbs from the chin toward the ear, as the reference's jaw line does; it was a flat shelf under a box)
    // (rows of 7, 2026-10-06, night: [.., ease] the lift eased in behind the chin, so the chin's underside stays low and curves up toward
    // the neck: linear, the lift began at the chin's front and cut a notch behind it, Clyde's from the side)
    const lin = Math.min(1.1, Math.max(0, 0.85 - ez)), e7 = r[5] || 0;
    p.setXYZ(i, ex * r[0] * R, -R * (tt + long * Math.max(0, (tt - 0.45) / 0.55) ** 2) + (r[4] || 0) * R * (e7 ? lerp(lin, lin * lin / 0.85, e7) : lin), ez * R);
  }
  g.computeVertexNormals(); return g;
}
// The heads (CS-208): The sheet, the one head of both heroes since 2026-10-19, the user's pick from three ("Oh my god it's perfect ... it's
// perfect, I LOVE IT! FINALLY! OH MY GOD"): Codex's rebuild of the complete sheet heads with fitted hair and almond eyes (f51614c). Today's
// head (its option, its jaw ridge, its ears) and the Rebuilt option (head.js) went with the pick, 2026-10-19; nothing here changed by a value.
// The sheet heads (CS-208, 2026-10-19): the user asked to judge the entire head, hair and eyes from close angles.
// Keep one continuous forehead/cheek/jaw envelope, a rounded chin and a skull the hair can fit. Head units: crown +1, chin -1.
// Eye: opening, angle, width, reserved, vertical offset, outward offset. Vee keeps the approved eight-head body proportion.
const HEAD_SHEET = {
  // (v8.3, 2026-12-02: Vee's opening 1.44 times what it was, for the Alien-X almond (js/webgpu/figure.js), its middle a mm lower to clear the bangs)
  // (2026-12-06, the director: "Vee's eyes, they are a bit too aggressive on idle no? and her chin a bit too long? It's missing that anime like
  // face sizing"; the pick, D of four drafts, scratch/vee_face: the eyes 2 cm lower (the eye line 35% up the head, was 41%), a resting tilt
  // of 5.6 deg (was 16.5: this angle and figure.js's chord), a shorter head (size 0.96) with fuller cheeks to a small V chin, the eye-to-chin
  // 0.54 of the face's width (was 0.67); the sockets and the nose bridge lowered with the eyes (headField), the neck a little slimmer)
  vee: { girth: 0.84, size: 0.96, eye: [0.84, 0.12, 1.08, 0, -0.31, 0.018], bridgeY: 0.35, socketY: 0.24, jawEase: 0.08, c0: [0, -0.45, 0.2], c1: [0, 0.1, 0.1] },
  clyde: { girth: 0.8, eye: [0.86, 1.2, 1.05, 0, 0.06, 0.14], c0: [0, -0.4, 0.2], c1: [0, 0.1, 0.1] },
};
// 2026-10-19: judge the complete head, with its hair and eyes. A continuous cheek-to-chin envelope avoids the old joined lumps.
// [height, half-width, face, back], crown +1/chin -1. Smooth monotone sections keep the jaw round without a hanging chin or a brow shelf.
HEAD_SHEET.clyde.sections = [
  [-1, 0.02, 0.36, 0.34], [-0.96, 0.25, 0.44, 0.27], [-0.84, 0.37, 0.49, 0.10], [-0.64, 0.48, 0.52, -0.20],
  [-0.4, 0.58, 0.55, -0.52], [-0.18, 0.66, 0.58, -0.73], [0.06, 0.67, 0.60, -0.87], [0.3, 0.69, 0.59, -0.92],
  [0.55, 0.65, 0.53, -0.86], [0.77, 0.53, 0.40, -0.71], [0.93, 0.29, 0.19, -0.43], [1, 0.02, -0.10, -0.12]
];
// his look B's head (2026-11-23, the user: "The face shape just doesnt look cool enough"; the sheet, dev/look-2026-11-23/concepts/
// clyde_closeups.webp): a square chin, a strong jaw with its corner under the ear and a flat underside running back to the neck, cheekbones,
// the brow and crown as A's, the face longer than wide; the eyes narrow slits tilted up at the outer corner. square: the jaw's sections drawn
// boxier (headField's power) below the cheekbones (at 1.6 it was a bucket)
HEAD_SHEET.clydeB = { girth: 0.90, size: 0.955, eye: [0.56, 1.2, 1.15, 0, -0.12, 0.085],
  c0: [0, -0.4, 0.2], c1: [0, 0.1, 0.1], square: 0.14, wide: 1.12, sections: [
  // (2026-12-03, the user: "his face shape is still awful, such a wide ass jaw from the front": concept_8's face is a long narrow wedge,
  // cheekbones the widest point, the jaw cut straight in from them to a small firm chin; the profile columns as they were)
  // (round 2, the same day, beside the sheet's close-ups at the same crop, front, 3/4 and profile (scratch/clyde_fix/headcmp.py): ours was an
  // egg. From the front the chin came to a round point; from the side the face was a flat upright slab with the jaw's underside climbing
  // steeply, a long blade of a chin hanging under the ear. Now the chin is a small flat plane, a quarter of the cheekbones' width; the
  // jaw's underside runs back nearly level to its corner under the ear; the face a wedge from the side, the brow over the eyes, the
  // forehead leaning back from it, furthest forward at the nose's level and the chin a little behind that. Widths above the chin as they
  // were: nothing wider. The eyes 6 mm lower, a fifth longer and a little further apart: the sheet's long slits at mid head)
  // (and the skull: 0.74 as deep as the head is tall, a mask on a post from the side, the sheet's nearer 0.85 before its hair. The back of
  // the skull a sixth further back, the face 3 mm further forward, so the throat sits well behind the chin and the jaw's line shows)
  // (round 3, the same day, the hub: "the head is now a tall narrow mask; the sheet's face is more compact, with the cheek width carried
  // lower before the wedge to a small chin, and the eyes sitting relatively lower/larger". Measured on the sheet's front close-up, its
  // black-on-black jaw lifted out (scratch/clyde_fix/r3_ref_face_lift.png): the skull's width to its height and the eyes-to-chin length
  // were already the sheet's. What made a mask of it: the eyes ran out to nine tenths of the face's half width as thin slits (the sheet's
  // stop at seven tenths, a clear cheek beside each, and are half as tall as they are long), they sat 8 mm above mid head (the sheet's are
  // at it), the hairline came down to just over them (HAIR.clydeKnot, CLYDE_B_CAP), and the jaw ran straight in from the cheekbone (the
  // sheet's keeps 0.9 of the cheek's width halfway down and 0.8 at the jaw's corner, two thirds of the way, then cuts in to the chin).
  // Now: the eyes a tenth shorter, nearer the nose, a third again as open, slanted as the sheet's, 13 mm lower (laid beside the sheet's
  // face at one scale, scratch/clyde_fix/t_r3f_face.png); the jaw 0.82 and 0.68 at those two heights (was 0.72, 0.56: still well inside
  // the sheet's, and a fifth narrower at its corner than the jaw the user called wide), the chin as it was.
  // And the forehead: the sheet's stands nearly upright from the brow to a hairline three quarters of the way up, a tall dark mask;
  // ours leaned back from the brow so fast that a hairline at that height lay on top of the head. The face's column above the brow
  // comes forward (a fifth of a head unit at the hairline's height), the crown's top as it was)
  [-1, 0.16, 0.48, 0.26], [-0.94, 0.215, 0.54, 0.09], [-0.82, 0.30, 0.59, -0.18], [-0.60, 0.435, 0.63, -0.52],
  [-0.36, 0.53, 0.64, -0.68], [-0.12, 0.575, 0.625, -0.85], [0.12, 0.60, 0.63, -0.95], [0.34, 0.61, 0.615, -0.98],
  [0.58, 0.575, 0.57, -0.92], [0.79, 0.47, 0.445, -0.76], [0.93, 0.27, 0.215, -0.44], [1, 0.02, -0.04, -0.16]
] };
// (hers, 2026-11-30, the user: "She looks quite nice, face shape isn't quite right": the old sections were a tall narrow egg, 0.68 wide to
// its height, the jaw hanging long and the chin sloping back under the brow. Now a heart: a full cranium and temples, soft cheekbones, a
// clean V down the jaw to a small rounded point of a chin; from the side the face upright, the chin under the brow, the jaw's underside
// running back to the nape. size 1.02 (was 1.09): a shorter head, so the wider one keeps her eight-head body)
// (Pass 3, the same day, the user: "her side profile of face looks great but from front it looks too wide and not sleek and cute/cool at all
// like the concept art did": the face and back columns as they were (the profile approved); only the half-width slimmed, 0.775 → 0.70 at
// the temples, the cheekbones a little higher and finer, then a crisp heart-V down the jaw to a small pointed-round chin)
// (2026-12-06, the face pick above: the cheeks fuller down to the jaw's corner, then a crisp V to a small chin, the jaw a fifth shorter)
HEAD_SHEET.vee.sections = [
  [-1, 0.05, 0.46, 0.34], [-0.95, 0.13, 0.52, 0.18], [-0.86, 0.235, 0.56, -0.06], [-0.65, 0.45, 0.59, -0.42],
  [-0.42, 0.615, 0.605, -0.65], [-0.18, 0.705, 0.615, -0.8], [0.08, 0.74, 0.62, -0.89], [0.28, 0.735, 0.6, -0.92],
  [0.48, 0.7, 0.53, -0.9], [0.7, 0.59, 0.4, -0.78], [0.88, 0.38, 0.22, -0.55], [1, 0.03, -0.08, -0.15]
];
// Noor's head (cast.js) is Vee's sheet as it was before the 2026-12-06 face pick: hers unchanged
HEAD_SHEET.noor = { c0: [0, -0.45, 0.2], c1: [0, 0.1, 0.1], sections: [
  [-1, 0.04, 0.44, 0.37], [-0.95, 0.11, 0.50, 0.22], [-0.86, 0.18, 0.548, -0.02], [-0.65, 0.35, 0.58, -0.39],
  [-0.42, 0.50, 0.60, -0.64], [-0.18, 0.63, 0.61, -0.80], [0.08, 0.685, 0.62, -0.89], [0.28, 0.70, 0.60, -0.92],
  [0.48, 0.68, 0.53, -0.90], [0.70, 0.58, 0.40, -0.78], [0.88, 0.37, 0.22, -0.55], [1, 0.03, -0.08, -0.15]
] };
function headSection(S, y, k) {
  let i = 0; while (i < S.length - 2 && y > S[i + 1][0]) i++;
  const a = S[i], b = S[i + 1], prev = S[Math.max(0, i - 1)], next = S[Math.min(S.length - 1, i + 2)], h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), d = (b[k] - a[k]) / h;
  const slope = (u, v) => u * v <= 0 ? 0 : 2 * u * v / (u + v), m0 = i ? slope((a[k] - prev[k]) / (a[0] - prev[0]), d) : d, m1 = i + 2 < S.length ? slope(d, (next[k] - b[k]) / (next[0] - b[0])) : d;
  return (2 * t ** 3 - 3 * t * t + 1) * a[k] + (t ** 3 - 2 * t * t + t) * h * m0 + (-2 * t ** 3 + 3 * t * t) * b[k] + (t ** 3 - t * t) * h * m1;
}
// the field's pieces: smooth minimum and maximum (k their blend's width), an ellipsoid's distance (approximate, good near its surface), a
// rounded box's, a capsule's
// the heads' sheen (ShadowShader uSheen): how bright the soft highlight that shows the head's planes is
const HEAD_SHEEN = 0.08; // (production too since the pick, 2026-10-19: the user saw it on)
const sminK = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
const smaxK = (a, b, k) => -sminK(-a, -b, k);
const sdEll = (x, y, z, c, r) => { const X = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2], k0 = Math.sqrt(X * X + Y * Y + Z * Z), k1 = Math.sqrt(X * X / (r[0] * r[0]) + Y * Y / (r[1] * r[1]) + Z * Z / (r[2] * r[2])); return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(r[0], r[1], r[2]); };
const sdCap = (x, y, z, a, b, r) => { const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - r; };
const sdBox = (x, y, z, c, h, rr) => { const qx = Math.abs(x - c[0]) - h[0] + rr, qy = Math.abs(y - c[1]) - h[1] + rr, qz = Math.abs(z - c[2]) - h[2] + rr; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rr; };
// the head's field at a point (head units)
// (bridgeY, socketY: where the nose bridge and the eye sockets sit, head units below the middle; jawEase: the jaw's sections a little
// rounder across; each the sheet's own, Clyde's the defaults)
function headField(H, x, y, z) {
  const S = H.sections, yy = clamp(y, -1, 1), w = headSection(S, yy, 1) * (H.wide || 1), bridge = 0.045 * Math.exp(-((x / 0.14) ** 2) - (((y + (H.bridgeY ?? 0.17)) / 0.25) ** 2)), socket = 0.025 * Math.exp(-(((Math.abs(x) - 0.31) / 0.18) ** 2) - (((y + (H.socketY ?? -0.03)) / 0.15) ** 2));
  const front = headSection(S, yy, 2) + bridge - socket, back = headSection(S, yy, 3), mid = (front + back) * 0.5, deep = (front - back) * 0.5, power = 2 + 0.35 * (1 - sstep(0.2, 0.8, yy)) - (H.jawEase || 0) * (1 - sstep(-0.75, -0.25, yy)) + (H.square || 0) * (1 - sstep(-0.45, -0.05, yy));
  return Math.max(Math.abs(y) - 1, (Math.pow(Math.pow(Math.abs(x) / w, power) + Math.pow(Math.abs(z - mid) / deep, power), 1 / power) - 1) * Math.min(w, deep));
}
// the head's surface along a direction, into out: marched from an inner point, then halved down. The point slides with the direction, low and
// forward for the chin (c0), up behind the eyes for the brow and the crown (c1): from below, rays grazed the brow's underside and the vertices
// alternated between its edge and the sockets' floor, a comb of fins
function headPoint(H, dx, dy, dz, out) {
  const k = sstep(-0.35, 0.25, dy), C1 = H.c1 || H.c0, cx = lerp(H.c0[0], C1[0], k), cy = lerp(H.c0[1], C1[1], k), cz = lerp(H.c0[2], C1[2], k); let a = 0, b = 0;
  for (let t = 0.02; t < 2.4; t += 0.02) { if (headField(H, cx + dx * t, cy + dy * t, cz + dz * t) > 0) { b = t; break; } a = t; }
  if (b) for (let q = 0; q < 14; q++) { const m = (a + b) / 2; if (headField(H, cx + dx * m, cy + dy * m, cz + dz * m) > 0) b = m; else a = m; }
  const r = b ? (a + b) / 2 : a; out[0] = cx + dx * r; out[1] = cy + dy * r; out[2] = cz + dz * r; return out;
}
// its extent: [the half-width, the reach behind], in head units, for the figure's ellipsoid (headS)
function headExtent(H) {
  if (H.ext) return H.ext; let w = 0, bk = 0; const P = [0, 0, 0];
  for (let i = 0; i <= 24; i++) for (let j = 0; j < 32; j++) { const th = Math.PI * i / 24, ph = TAU * j / 32; headPoint(H, Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph), P); w = Math.max(w, Math.abs(P[0])); bk = Math.max(bk, -P[2]); }
  return (H.ext = [w, bk]);
}
// the sheet's head as a geometry: a sphere's grid (finer than today's; skullAt reads its size off the geometry, the eyes their nearest point), each
// point carried along its direction to the field's surface. box: [the middle's height, half the length] of today's head in metres; hS the
// ellipsoid the figure scales it by (headS), so the hair's anchors and its collision keep a head of about the right size
function sheetHead(R, H, box, hS) {
  // (96 by 72, 2026-10-18: at 48 by 36, at 2 m from the game's camera the grid showed as facets and the brow, the nose and the chin as steps:
  // HQ, "everything is faceted". Marched once per hero and size, kept: a second figure, or the hero made again, copies it)
  const [cy, L] = box, key = [R, cy, L, ...hS].map((v) => v.toFixed(5)).join(), C = H.geoCache || (H.geoCache = new Map());
  const g = new THREE.SphereGeometry(R, 96, 72), p = g.attributes.position; g.userData.grid = [96, 72];
  if (C.has(key)) { const K = C.get(key); p.array.set(K.pos); p.needsUpdate = true; g.userData.rad = K.rad; g.computeVertexNormals(); return g; }
  if (DressAhead.on) { DressAhead.push(sheetHeadSteps(R, H, box, hS, key, C, p)); g.userData.rad = new Float32Array(97 * 73).fill(R); g.computeVertexNormals(); return g; } // (made ahead: a stand-in now, the march as steps)
  const it = sheetHeadSteps(R, H, box, hS, key, C, p); while (!it.next().done); g.userData.rad = C.get(key).rad; g.computeVertexNormals(); return g;
}
function* sheetHeadSteps(R, H, box, hS, key, C, p) {
  const [cy, L] = box;
  const d = new V3(), P = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { if (i % 200 === 199) yield;
    d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); headPoint(H, d.x, d.y, d.z, P);
    p.setXYZ(i, P[0] * L / hS[0], (cy + P[1] * L) / hS[1], P[2] * L / hS[2]);
  }
  // (and the surface's distance from the geometry's middle along each grid direction, for skullAt: the hair's cap and clumps)
  const rad = new Float32Array(97 * 73), fx = hS[0] / L, fy = hS[1] / L, fz = hS[2] / L, oy = -cy / L;
  for (let i = 0; i <= 72; i++) { yield; for (let j = 0; j <= 96; j++) { const th = Math.PI * i / 72, ph = TAU * j / 96 - Math.PI / 2, x = Math.sin(th) * Math.sin(ph), y = Math.cos(th), z = Math.sin(th) * Math.cos(ph), at = (t) => headField(H, x * t * fx, oy + y * t * fy, z * t * fz);
    let a = 0, b = 0; for (let t = R * 0.04; t < R * 3; t += R * 0.04) { if (at(t) > 0) { b = t; break; } a = t; }
    if (b) for (let q = 0; q < 14; q++) { const m = (a + b) / 2; if (at(m) > 0) b = m; else a = m; } rad[i * 97 + j] = b ? (a + b) / 2 : a; } }
  C.set(key, { pos: Float32Array.from(p.array), rad });
}
// 2026-10-19: the sheet eyes are light on the face, not flat lenses hovering over it. Reuse the face's triangles and offset 0.2 mm.
// Keep a patch large enough for the expressions and moving gaze; only its shader moves, never its surface away from the skin.
function headEyePatch(head, cx, cy, hw, span, anchor) {
  const P = head.attributes.position, N = head.attributes.normal, ids = head.index.array, out = [], uv = [], norm = [], ix = [], used = new Map();
  const pad = hw * span * 1.8;
  for (let q = 0; q < ids.length; q += 3) {
    const a = ids[q], b = ids[q + 1], c = ids[q + 2];
    if (![a, b, c].some((i) => P.getZ(i) > 0 && N.getZ(i) > 0.05 && Math.abs(P.getX(i) - cx) < pad && Math.abs(P.getY(i) - cy) < pad)) continue;
    for (const i of [a, b, c]) {
      if (used.has(i)) { ix.push(used.get(i)); continue; } const k = out.length / 3; used.set(i, k); ix.push(k);
      out.push(P.getX(i) + N.getX(i) * 0.0002 - anchor.x, P.getY(i) + N.getY(i) * 0.0002 - anchor.y, P.getZ(i) + N.getZ(i) * 0.0002 - anchor.z);
      norm.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(0.5 + (P.getX(i) - cx) / (2 * hw * span), 0.5 + (P.getY(i) - cy) / (2 * hw * span));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
function headGeometry(R, jaw, long = 0, chin = 0, face = null) {
  // (48 round, 36 down, 2026-10-06, night: at 40 by 28 the jaw had five rows from the jaw's angle to the chin, and the chin's turn under
  // showed as a ledge)
  const g = new THREE.SphereGeometry(R, 48, 36), p = g.attributes.position, G = (x, w) => Math.exp(-(x / w) * (x / w));
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = x / R, ny = y / R, nz = z / R, front = Math.max(0, nz);
    if (nz < 0) z *= 1 + 0.12 * -nz * sstep(-0.45, 0.35, ny); // the back of the skull
    if (ny > 0) y *= 1 + 0.05 * ny;
    if (nz > 0.3) z *= 1 - 0.07 * sstep(0.3, 0.9, nz) * sstep(-0.85, -0.3, ny) * (1 - sstep(0.35, 0.6, ny)); // the face's plane
    x *= (1 - 0.05 * G(ny - 0.15, 0.3) * sstep(0, 0.6, nz)) * (1 + 0.035 * G(ny + 0.12, 0.16) * sstep(0.2, 0.7, nz)); // temples in, cheekbones out
    z += R * (0.03 * G(ny - 0.24, 0.07) * G(nx, 0.38) * front + 0.085 * G(nx, 0.085) * G(ny + 0.12, 0.13) * front * front + 0.03 * G(nx, 0.2) * G(ny + 0.74, 0.09) * front); // brow, nose, chin
    p.setXYZ(i, x, y, z);
  }
  return face ? squareJaw(g, R, face, long) : jawShape(g, R, jaw, long, chin);
}
// hair as clumps, the way anime draws it (RESEARCH "The models": "start with small, almost jagged shapes at the hairline, then let
// everything open up into bigger, flowing sections as it moves back"; slicked back, the clumps converge at the back of the head;
// volume is lift at the roots). Each clump is a tube along a path over the scalp, wide across the head and thin off it, tapering to
// its tip. A path's points are [γ, x, r]: γ up from the front over the crown to the back (24° the hairline, 90° the crown, 180°
// straight back, 220° the nape), x across (+ one side, − the other), r in head radii. Each vertex keeps how far along its clump it
// is (the tips sway: w)
// a point on the head's surface by direction (th down from the top, ph round from the front, as hairGeometry's), read off its sphere's
// grid (SphereGeometry(R, 48, 36), deformed in place by headGeometry)
function skullAt(g, W = (g.userData.grid || [48])[0], H = (g.userData.grid || [0, 36])[1]) { // (the sheet heads' finer grid carried on the geometry)
  const p = g.attributes.position, a = new V3(), b = new V3(), c = new V3(), d = new V3(), RT = g.userData.rad;
  // (the sheet head: its vertices are marched from points inside it, not from its middle, so the grid's (th, ph) is not the direction from the
  // middle and a cut read off it floated or sank (HQ, 2026-10-18: "on the sheet head it floats with gaps you can see into"); it carries its
  // surface's distance from the middle by direction instead, rad, read here)
  if (RT) return (th, ph, out) => { const fj = ((ph + Math.PI / 2) / TAU % 1 + 1) % 1 * W, ft = clamp(th / Math.PI, 0, 1) * H, j = Math.min(W - 1, Math.floor(fj)), i = Math.min(H - 1, Math.floor(ft)), u = fj - j, v = ft - i, k = (ii, jj) => RT[ii * (W + 1) + jj];
    const r = (k(i, j) * (1 - u) + k(i, j + 1) * u) * (1 - v) + (k(i + 1, j) * (1 - u) + k(i + 1, j + 1) * u) * v, st = Math.sin(th); return out.set(st * Math.sin(ph) * r, Math.cos(th) * r, st * Math.cos(ph) * r); };
  return (th, ph, out) => {
    const fj = ((ph + Math.PI / 2) / TAU % 1 + 1) % 1 * W, ft = clamp(th / Math.PI, 0, 1) * H, j = Math.min(W - 1, Math.floor(fj)), i = Math.min(H - 1, Math.floor(ft)), u = fj - j, v = ft - i, k = (ii, jj) => ii * (W + 1) + jj;
    a.fromBufferAttribute(p, k(i, j)).lerp(b.fromBufferAttribute(p, k(i, j + 1)), u); c.fromBufferAttribute(p, k(i + 1, j)).lerp(d.fromBufferAttribute(p, k(i + 1, j + 1)), u);
    return out.copy(a).lerp(c, v);
  };
}
// a flat cable's cross-section (Shion's molded rubber hair, 2026-12-01, the user: "it isnt typical pointy end hair but kike rubber flat
// canle looking hair almost with like some kinda weird clamp ends"): a chamfered rectangle, 16 points round it from its +x edge, flat
// faces (so they catch the light as planes), crisp bevelled edges (where the rim lands), and a shallow molded channel down the middle of
// each face. Rows: [x in w, x in b, z in t, z in b, the channel]; w, t its half width and thickness, b the chamfer, g the channel's depth
const CABLE_RING = [[1, 0, 0, 0], [1, 0, 1, -1], [1, -1, 1, 0], [0.16, 0, 1, 0], [0, 0, 1, 0, 1], [-0.16, 0, 1, 0], [-1, 1, 1, 0], [-1, 0, 1, -1],
  [-1, 0, 0, 0], [-1, 0, -1, 1], [-1, 1, -1, 0], [-0.16, 0, -1, 0], [0, 0, -1, 0, 1], [0.16, 0, -1, 0], [1, -1, -1, 0], [1, 0, -1, 1]];
const cableXZ = (j, w, t, b, g, out) => { const r = CABLE_RING[j % 16]; out[0] = r[0] * w + r[1] * b; out[1] = r[2] * t + r[3] * b - (r[4] ? r[2] * g : 0); return out; };
// a sculpted plate's section (v8, Shion's back plates and chest ribbons): the cable's chamfered rectangle with nine stations across each
// face, so it can camber (x = f·(w − b), f from +1 to −1 across the outer face and back along the inner one), its walls and bevels square.
// Rows: [x in w, x in b, z in t, z in b, f (across, −1..1; null on a wall)]; PANEL_U its uv.x (0..1 across each face, the walls outside it)
const PANEL_F = [1, 0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.75, -1];
const PANEL_RING = [[1, 0, 0, 0, null], [1, 0, 1, -1, null], ...PANEL_F.map((f) => [f, -f, 1, 0, f]), [-1, 0, 1, -1, null], [-1, 0, 0, 0, null], [-1, 0, -1, 1, null], ...PANEL_F.slice().reverse().map((f) => [f, -f, -1, 0, f]), [1, 0, -1, 1, null]];
const PANEL_U = PANEL_RING.map((r) => r[4] === null ? (r[0] > 0 ? 1.06 : -0.06) : 0.5 + 0.5 * r[4]);
function clumpHair(R, clumps, skull = null) {
  const pos = [], idx = [], wt = [], fw = [], ph = [], c = new V3(), t = new V3(), n = new V3(), bn = new V3(), q = new V3(), sk = new V3(), xz = [0, 0];
  for (let ci = 0; ci < clumps.length; ci++) { const cl = clumps[ci];
    const pts = cl.worldPts || cl.path, N = cl.seg || 12, base = pos.length / 3, m = pts.length - 1;
    const at = (u, out) => {
      const f = Math.min(m - 1e-6, Math.max(0, u) * m), i = Math.floor(f), k = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(m, i + 2)];
      const cr = (a, b, e, d) => 0.5 * (2 * b + (-a + e) * k + (2 * a - 5 * b + 4 * e - d) * k * k + (-a + 3 * b - 3 * e + d) * k * k * k);
      if (cl.worldPts) return out.set(cr(p0[0], p1[0], p2[0], p3[0]) * R, cr(p0[1], p1[1], p2[1], p3[1]) * R, cr(p0[2], p1[2], p2[2], p3[2]) * R);
      const g = cr(p0[0], p1[0], p2[0], p3[0]); out.set(cr(p0[1], p1[1], p2[1], p3[1]), Math.sin(g), Math.cos(g)).normalize();
      if (skull) return out.multiplyScalar(skull(Math.acos(clamp(out.y, -1, 1)), Math.atan2(out.x, out.z), sk).length() * cr(p0[2], p1[2], p2[2], p3[2])); // (on the skull: r in its own radii)
      return out.multiplyScalar(cr(p0[2], p1[2], p2[2], p3[2]) * R);
    };
    if (cl.slab) { // (slab, 2026-12-01: a molded flat plate of Shion's hair: the cable's section (CABLE_RING), its width constant (flare: a little
      // wider toward its end), bent round the skull across its width (bend), a blunt cut end, bevelled and closed (two more rings), slanted
      // by cut (its +x side that much longer, in its own half widths) over the last cutL of it; no point anywhere)
      const S = 16, RN = N + 3;
      for (let i = 0; i < RN; i++) {
        const e = Math.max(0, i - N), u = Math.min(i, N) / N, u0 = Math.min(u, 0.99); at(u0, q); at(u0 + 0.01, c); t.subVectors(c, q).normalize(); at(u, c);
        n.copy(c).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); bn.crossVectors(t, n);
        let w = cl.w * R * (cl.rootFade ? 0.4 + 0.6 * sstep(0, cl.rootFade, u) : 1) * (1 + (cl.flare || 0) * u), th = (cl.thick ?? 0.045) * R * (cl.feather ? 0.12 + 0.88 * sstep(0, cl.feather, u) : 1);
        const bv = Math.min(th * 0.5, w * 0.3), g = th * 0.22, cr = c.length(), cut = (cl.cut || 0) * sstep(1 - (cl.cutL || 0.14), 1, u);
        let along = 0; if (e) { along = bv * 0.9; if (e === 1) { w -= bv; th -= bv * 0.6; } else { w = th = 0; } }
        for (let j = 0; j < S; j++) { cableXZ(j, w, th, bv, g, xz); const x = xz[0], z = xz[1] - (cl.bend ?? 1) * x * x / (2 * cr), a = along + cut * x;
          pos.push(c.x + bn.x * x + n.x * z + t.x * a, c.y + bn.y * x + n.y * z + t.y * a, c.z + bn.z * x + n.z * z + t.z * a); wt.push(cl.sway === false ? 0 : u); fw.push(cl.flow ? u * (cl.flowK != null ? Math.pow(cl.flowK, 0.625) : 1) : 0); ph.push(ci * 1.7); }
      }
      for (let i = 0; i < RN - 1; i++) for (let j = 0; j < S; j++) { const a = base + i * S + j, b = base + i * S + (j + 1) % S; idx.push(a, a + S, b, b, a + S, b + S); }
      continue;
    }
    const S = cl.sides || 8, refU = cl.up ? new V3(cl.up[0], cl.up[1], cl.up[2]).normalize() : null;
    for (let i = 0; i <= N; i++) {
      const u = i / N, u0 = Math.min(u, 0.99); at(u0, c); at(u0 + 0.01, q); t.subVectors(q, c).normalize(); at(u, c);
      if (refU) { n.copy(refU); n.addScaledVector(t, -n.dot(t)); if (n.lengthSq() < 1e-4) n.set(1, 0, 0).addScaledVector(t, -t.x); n.normalize(); bn.crossVectors(t, n).normalize(); }
      else { n.copy(c).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); bn.crossVectors(t, n); } // n: off the head, bn: across it
      if (cl.roll) { const rc = Math.cos(cl.roll), rs = Math.sin(cl.roll), bx = bn.x, by = bn.y, bz = bn.z; bn.set(bx * rc + n.x * rs, by * rc + n.y * rs, bz * rc + n.z * rs); n.set(n.x * rc - bx * rs, n.y * rc - by * rs, n.z * rc - bz * rs); }
      // (feather: over that share of its length the clump rises out of the scalp, thin to full, so a hairline has no ledge, 2026-10-06, night)
      // (leaf: the clump a leaf's outline instead, pointed at both ends, sin(πu) to that power: a comb line drawn up the scalp)
      // (flame, his look B's plume, round 3: full by two fifths of its length, kept past half, then drawn to a point: a flame's outline; swell's is widest a third of the way out and tapers from there, a spike)
      const swell = cl.flame ? (0.55 + 0.45 * sstep(0, 0.4, u)) * Math.pow(Math.max(0, 1 - Math.pow(u, cl.flame)), 0.85) : cl.swell ? (0.42 + 0.62 * Math.sin(Math.min(1, u * 1.75) * Math.PI * 0.65)) * Math.pow(Math.max(0, 1 - u), cl.taper ?? 1.25) : null;
      const w = cl.w * R * (cl.rootFade ? sstep(0, cl.rootFade, u) : 1) * (swell !== null ? swell : cl.leaf ? Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u))), cl.leaf) : Math.pow(Math.max(0, 1 - u), cl.taper ?? 0.9) * (u < 0.1 ? 0.7 + 3 * u : 1)) + 0.0008, th = w * (cl.flat ?? 0.45) * (cl.feather ? 0.08 + 0.92 * sstep(0, cl.feather, u) : 1);
      for (let j = 0; j < S; j++) { const a = j / S * TAU, ca = Math.cos(a), sa = Math.sin(a), ln = th * (sa > 0 ? sa : sa * 0.52) * (cl.blade ? 0.18 + 0.82 * Math.pow(Math.abs(sa), 0.55) : cl.ridge ? 0.35 + 0.65 * Math.pow(Math.abs(sa), 0.7) : 0.4 + 0.6 * Math.abs(sa)); const cx = cl.blade ? Math.sign(ca) * Math.pow(Math.abs(ca), 0.82) : ca; pos.push(c.x + bn.x * cx * w + n.x * ln, c.y + bn.y * cx * w + n.y * ln, c.z + bn.z * cx * w + n.z * ln); wt.push(cl.sway === false ? 0 : u); fw.push(cl.flow ? u * (cl.flowK != null ? Math.pow(cl.flowK, 0.625) : 1) : 0); ph.push(ci * 1.7); } // a sharp anime blade or lens, not a round tube
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = base + i * S + j, b = base + i * S + (j + 1) % S; idx.push(a, a + S, b, b, a + S, b + S); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.computeVertexNormals();
  // (flowK, look B's plume, round 3: a lock's share of that swing. The swing is one length for every strand, a hand's width at a sprint: it
  // laid a plume of locks from two to nine inches long out flat behind him as a broom of straight needles. Each now swings by its own length)
  // (fw: how much of a strand flows on its own spring and flutters (Clyde's points), along it; ph: each strand's phase, so they don't move as one)
  return { geo: g, base: Float32Array.from(pos), w: Float32Array.from(wt), fw: Float32Array.from(fw), ph: Float32Array.from(ph), flow: fw.some((x) => x > 0) };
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
  // his hair (2026-10-06, the user: "I love his C silhouette the most because of those hair strands sticking out but overall A is his
  // best hair", then of F: "the one with points, it looks great from the side too"): A as it is, and from under the back of its crown
  // strands lifting off behind it in points, flowing on their own (fw, update)
  clydeF: null,
};
// (2026-10-06, evening, the user: "I like the pony tail the most on her but that's only because it's the one that looks the most normal... I
// need something cooler for her"; the loose hair and the braid lost to the ponytail and went)
// the high tail's scalp: everything drawn up to a tie high on the crown (γ ~126°): off the face over the top, the temples swept up and back,
// the nape pulled up the back of the head
HAIR.veeHigh = (() => { const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r], out = [];
  // (2026-10-06, night: in clay the clumps were plates standing 6-12% off her skull, grooves between them and a ledge at the hairline: a
  // helmet; the cap under them alone is already sleek. Now the cap carries the shape, thin (VEE_HAIR.blade.cap), and on it a few fine comb
  // lines drawn up to the tie, each a leaf pointed at both ends (leaf), beginning a little behind the hairline so it stays a clean edge)
  // (2026-11-30, the procedural rebuild: the six forehead comb lines went (from the front they read as a ribbed helmet); the cap alone is the
  // scalp drawn up to the tie. In their place sharp asymmetric curtain bangs from a part on the upper forehead, swept round the temples to
  // the cheekbones, every point kept above the eyes' almonds or outside their outer corners (measured on the sheet head, its own frame: the
  // almond from 19° to 63° round from the nose, up to ~15°; the curtains pass it at ≥ 74° round below 16° up, the fringe's tips stop ≥ 24°
  // up), sway off so no spring ever swings one across an eye. Paths as the others': [up from the face (deg), across, radius])
  // (Pass 2, 2026-11-30: the two small fringe points read as eyebrows on a bare forehead; now eight layered wedges off a part a little to
  // her right: four fringe blades fanning both ways across the upper forehead, every tip held >= 26 deg up (the almond tops out at ~15 deg:
  // >= 2.2 cm clear), and two curtains a side, front and a longer layer behind, swept round the temples (>= 73 deg round while under 18 deg
  // up) down past the cheekbones to the jaw)
  // (Pass 3, 2026-11-30, the user: "Her hair is also not as good looking as I wanted": from the front the bangs lay flat on the cap and her
  // head read as a bare egg. Now, after the battle sheet, sculpted and standing off the scalp (free: no refit relief): four upper bangs arching
  // from the part out over the brows (tips >= 33 deg up, clear of the almonds), two wispy asymmetric tips between the brows, and two
  // curtains a side swept round the temples (>= 76 deg round while under 20 deg up) down past the cheekbones, flaring out off the narrow jaw
  // in crescent points, so the heart-V face is framed from the front and the 3/4)
  // (Pass 4, 2026-11-30, the RTX probe: from the front at r 1.07 the bangs still merged into the dark cap, the forehead and temples bare.
  // The same angles (so the same eye clearance: every point >= 33 deg up over the almonds, or >= 76 deg round below 20 deg up), now standing
  // further off the scalp (r 1.12 to 1.24), broader and thicker (flat ~0.4), the curtains flaring out past the temples and cheekbones so
  // they break her head's outline from the front and the 3/4)
  // (Pass 5, 2026-11-30, the user: "the hair looks mad nice, save for the bangs or whatever she has at the very front of her head": standing
  // 12-24% off the scalp the forehead bangs read as beetle horns over her brows and the curtains as detached brackets ( ) beside her cheeks.
  // Now sleek parted curtain bangs that grow flush out of the hairline (r 1.0 → 1.075) and hug the head all the way: from a part on the
  // upper forehead each sweeps diagonally across the outer forehead (>= 30° up there, clear of the almonds), round the temple (>= 74° round
  // while under 20° up) and down along the cheekbone to a fine point beside the V of the jaw, a longer layer behind it; two hair-fine wisps
  // across the forehead, close to it. Flat tapered blades with flatness 0.22. Waypoints written as [round from the nose, up, r] (P))
  const B = (w, flat, path, o = {}) => out.push({ w, flat, feather: 0.4, taper: 1.0, sway: false, seg: 18, free: true, path, ...o });
  const P = (ph, el, r) => { const p = ph * D, e = el * D, cx = Math.sin(p) * Math.cos(e), y = Math.sin(e), z = Math.cos(p) * Math.cos(e); return [Math.atan2(y, z), cx / Math.hypot(y, z), r]; };
  for (const sd of [1, -1]) {
    const L = sd > 0 ? 1 : 1.06; // (not mirrored: her right (sd -1) a touch longer)
    // the front curtain: across the forehead, round the temple, down the cheekbone to a point at the jaw
    B(0.22, 0.22, [P(sd * 6, 65, 1.0), P(sd * 26, 53, 1.03), P(sd * 50, 39, 1.05), P(sd * 70, 25, 1.06), P(sd * 80, 6, 1.065), P(sd * 80, -14, 1.065), P(sd * 76, -32 * L, 1.07), P(sd * 70, -46 * L, 1.075)], { taper: 0.95, seg: 26, feather: 0.3 });
    // its longer layer behind, over the ear's front, ending a little lower
    B(0.19, 0.22, [P(sd * 14, 67, 1.0), P(sd * 42, 55, 1.028), P(sd * 70, 38, 1.045), P(sd * 84, 18, 1.05), P(sd * 86, -6, 1.055), P(sd * 85, -28, 1.06), P(sd * 82, -48 * L, 1.068), P(sd * 76, -60 * L, 1.075)], { taper: 0.95, seg: 26, feather: 0.3 });
  }
  // two hair-fine wisps off the part across the forehead, lying close to it, tips well above the brows (>= 38° up)
  B(0.055, 0.18, [P(-2, 67, 1.0), P(-12, 56, 1.02), P(-22, 46, 1.022), P(-28, 38, 1.022)], { taper: 1.2, feather: 0.5 });
  B(0.045, 0.18, [P(4, 66, 1.0), P(12, 55, 1.02), P(17, 45, 1.022), P(19, 39, 1.022)], { taper: 1.2, feather: 0.5 });
  for (const sd of [1, -1]) {
    out.push({ w: 0.13, flat: 0.24, feather: 0.6, leaf: 0.7, sway: false, seg: 14, path: [C(200, sd * 0.42, 0.998), C(170, sd * 0.38, 1.024), C(142, sd * 0.2, 1.027), C(120, sd * 0.05, 1.018)] }); // (to the tie, higher since Pass 3)
  }
  return out; })();
// Shion's hime cut on Vee (2026-12-01, the user: "I really love what over watch did with Shion's hair ... Recreate shion's hair on Vee?"),
// in her own monochrome: a blunt fringe, hime cheek locks, flat rubber cables behind (VEE_HAIR.shion).
// (Seamless pass, 2026-12-01, the user: "they feel disconnected to the top, feels like she has a cap on top of her hair, from the front
// especially it looks like a vinland saga era helm, from the side it's even more disconnected". The crown was its own dome with a raised
// brow arch and a bright rim across the forehead, the fringe a second sheet tucked under it, each cheek lock a third plate hung by the ear,
// and at the back the dome stopped on a level shelf the cables came out from under.) Now ONE sheet of hair: from the crown in one smooth
// curve down into the blunt fringe at the front (its two inverted-V slits), round the temples straight on into the asymmetric cheek locks
// (their rows hang from the dome's own hem vertices: one surface, its normals shared, no seam), and at the back thinned to a feathered
// edge high on the crown that the nine back cables root under and flow out of (VEE_HAIR.shion: skullK, hug), the crown's faint panel
// lines falling on the gaps between them so each cable reads as running from the crown to its stepped hem. Outlines only where hair is
// cut: the fringe's hem and slits, the locks' fronts and ends; none across the forehead, none round the back.
// (Single-mass pass, 2026-12-01, the user: "The hair still reads like to compartments... from your wording you very much have two separate
// pieces. The 'crown' and the locks". The dome stood 10-12% off the skull, a round helmet the back cables came out from under, and they
// then followed the skull in under the occiput: a ball on a pinched nape.) Now Shion's hood: the shell only the front of it, sleek at 5% off
// the skull (the fringe, the top, the hime curtains dropping straight down the cheeks); behind the ears it sinks to a scalp liner (1.004)
// under the back cables, which themselves run from the crown's apex, over the top of the head and straight off the back of it in one
// taut A-line (shionGuide) into the cape: one ribbon per panel, crown to hem, no cap, no nape
HAIR.veeShion = [];
// (v8, 2026-12-01, the user's crops of Shion's front: "we really need to get the FRONT right". The v6 shell carved its fringe as shallow
// notches out of one dome, a flat bar high over her eyes, and hung its cheek locks straight down off the temples' widest point, standing off
// her narrowing jaw: a helmet from the front. Now Shion's own sculpt: the crown's top layer combed over to her left (the user: "it's left
// going hair"; a symmetric double band round the face read as a scarf), its rolled edge rising steeply up her right temple, over a peak
// just right of centre and sweeping down across the forehead to her left temple, two faint combed grooves fanning over the crown with it;
// out from under it three separate solid bevelled bang plates fall to a flat chiselled cut skimming her brows, parted by real open
// V-partings leaning with the sweep (her forehead shows through them); the hime curtains leave the crown at the temples and hug her cheeks,
// every row held a few mm off the face's own surface as it narrows, to a crisp blunt cut at lip/jaw height. And (the user, the same day:
// "You need to connect those back hair with the top ... It still looks like two separate layers of hair") the shell is the whole crown
// every way round, down the back of the head to just under the occiput, and the back plates grow out of it: each starts just under its
// surface at the apex and rises through it over the back of the crown (shionGuide's rApex, ease), in the shell's own black and gloss,
// its seams and its tier's shade fading in from nothing, so the top and the fall are one head of hair.)
// the shell's hem behind the ears (deg from the crown, by |ph|): from the curtains' tops round to just under the occiput (under the plates)
const SHION_BACK_HEM = (aPh) => lerp(80, 96, sstep(92, 100, aPh));
// the crown's swept edge over the bangs (deg from the crown, by ph deg, + her left: the dome's hem in front): steep up her right temple,
// its peak just right of centre, then a long diagonal down to her left temple
const shionSweep = (ph) => { const P = -22, T = 30; return ph < P ? T + 50 * clamp01((P - ph) / 27) ** 2.6 : T + 48 * clamp01((ph - P) / 71) ** 1.35; };
// a back plate's line over the head (2026-12-01, single-mass pass): in the skull's plane at ph (deg), from the crown's apex (th0) over the
// top of the head at its own radius (rHug of the skull's, easing from rApex at the apex), then the taut string over the back of the
// skull: wherever the skull curves in under it (the occiput, the nape) the line leaves it on its tangent and runs straight on down and a
// little out (A deg off vertical) to y1 (head radii under its middle), where the cape takes it. The convex hull of the skull's profile and
// that end point. Returns points every ~2 mm in the head's own frame (metres: x her left, y up, z her face's way), their arc lengths, and
// each one's distance from the head's vertical axis (rho, for the panel's width round the head)
// (v8: rApex, ease: the plates start just over the dome's apex and settle onto their own tier's radius by ease deg, skull-hugging)
function shionGuide(skull, phDeg, rHug, R, th0 = 5, A = 10, y1 = -1.3, rApex = 1.054, ease = 40) {
  const D = Math.PI / 180, ph = phDeg * D, sp = Math.sin(ph), cp = Math.cos(ph), q = new V3(), P = [];
  for (let t = th0; t <= 160; t += 1) { skull(t * D, ph, q); const k = lerp(rApex, rHug, sstep(0, ease, t)); q.multiplyScalar(k); P.push([q.x * sp + q.z * cp, q.y]); }
  let im = 0; for (let i = 1; i < P.length; i++) if (P[i][0] > P[im][0]) im = i;
  const yT = y1 * R, T = [P[im][0] + (P[im][1] - yT) * Math.tan(A * D), yT]; P.push(T);
  const hull = [P[0]]; let cur = 0;
  while (cur < P.length - 1) { let best = cur + 1;
    for (let k = cur + 2; k < P.length; k++) { const a0 = P[best][0] - P[cur][0], a1 = P[best][1] - P[cur][1], b0 = P[k][0] - P[cur][0], b1 = P[k][1] - P[cur][1]; if (a0 * b1 - a1 * b0 > 0) best = k; }
    hull.push(P[best]); cur = best; }
  const pts = [], Ls = [], rho = []; let L = 0;
  for (let i = 0; i < hull.length - 1; i++) { const a = hull[i], b = hull[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.002));
    for (let j = i ? 1 : 0; j <= n; j++) { const u = j / n, h = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u); pts.push([h * sp, y, h * cp]); rho.push(h); Ls.push(L + d * u); } L += d; }
  // (v8.1: Lfree, where the line leaves the skull for its straight run on down: the hull's last corner)
  let Lfree = 0; { let acc = 0; for (let i = 0; i < hull.length - 2; i++) acc += Math.hypot(hull[i + 1][0] - hull[i][0], hull[i + 1][1] - hull[i][1]); Lfree = acc; }
  return { pts, Ls, rho, L, Lfree,
    at(l, out) { const n = Ls.length; let i = 0; if (l >= L) i = n - 2; else while (i < n - 2 && Ls[i + 1] < l) i++; const u = clamp01((l - Ls[i]) / ((Ls[i + 1] - Ls[i]) || 1)), a = pts[i], b = pts[i + 1];
      out[0] = lerp(a[0], b[0], u); out[1] = lerp(a[1], b[1], u); out[2] = lerp(a[2], b[2], u); out[3] = lerp(rho[i], rho[i + 1], u); return out; } };
}
// (S: the head's drawn scale, headS, so the printed circuit on the front blades (aPrint) is measured in true metres)
function shionHairShell(skull, R, S = [1, 1, 1]) {
  const pos = [], uvs = [], idx = [], prt = [], D = Math.PI / 180, q = new V3();
  const pushV = (v, u, w = 1) => { pos.push(v.x, v.y, v.z); uvs.push(u, w); prt.push(0, 0, 0, 0); return pos.length / 3 - 1; };
  const P3 = (id) => new V3(pos[id * 3], pos[id * 3 + 1], pos[id * 3 + 2]);
  // a solid's wall between a row of its outer vertices and the matching inner ones, on its own copies (a crisp edge), each quad wound to
  // face away from ref (a point inside the solid, or a function of the quad's index giving one near it); u its outline (0: a lit cut edge, 1: plain)
  const wall = (As, Bs, u, ref) => { const a = As.map((id) => pushV(P3(id), u)), b = Bs.map((id) => pushV(P3(id), u)), e1 = new V3(), e2 = new V3(), n = new V3(), m = new V3();
    for (let k = 0; k < a.length - 1; k++) { const A0 = P3(a[k]), A1 = P3(a[k + 1]), B0 = P3(b[k]); e1.subVectors(A1, A0); e2.subVectors(B0, A0); n.crossVectors(e1, e2); m.copy(A0).add(A1).add(B0).multiplyScalar(1 / 3).sub(typeof ref === 'function' ? ref(k) : ref);
      if (n.dot(m) >= 0) idx.push(a[k], a[k + 1], b[k], a[k + 1], b[k + 1], b[k]); else idx.push(a[k], b[k], a[k + 1], a[k + 1], b[k], b[k + 1]); } };
  const COLS = 360, ROWS = 96, LROWS = 26;
  // the hime curtains: [phA, phB (deg, back to front)], dy: how much longer its three stepped cuts hang (head radii: her right a touch longer)
  const LOCKS = [{ a: -91, b: -49, dy: -0.025 }, { a: 91, b: 49, dy: 0 }];
  const lockOf = (ph) => LOCKS.find((L) => ph >= Math.min(L.a, L.b) - 1e-6 && ph <= Math.max(L.a, L.b) + 1e-6) || null;
  const lockU = (L, ph) => clamp01((ph - L.a) / (L.b - L.a)); // 0 its back edge, 1 its front edge
  const LOCK_TOP = 80; // where a curtain leaves the dome (deg)
  // the dome's hem, every way round: the inner band's edge over the bangs, the curtains' tops at the sides, high on the crown behind
  const hemDeg = (phDeg) => { const a = Math.abs(phDeg); if (lockOf(phDeg)) return LOCK_TOP; if (a < 47) return shionSweep(phDeg); if (a < 91) return lerp(shionSweep(Math.sign(phDeg) * 47), LOCK_TOP, sstep(47, 49, a)); return SHION_BACK_HEM(a); };
  // its radius on the skull: sleek, 5.5% off it all round, a whisper fuller at the crown; in front its swept edge rolls under a little into
  // its cut, and two faint combed grooves fan over the crown with the sweep (offsets of the edge, wider toward her left)
  const domeR = (th, phDeg, hem) => { const a = Math.abs(phDeg), td = th / D;
    let r = 1.055 + 0.005 * (1 - sstep(0.14, 1.38, th));
    const fz = 1 - sstep(45, 49, a); if (fz > 0) r -= fz * 0.012 * sstep(hem - 2.2 * D, hem, th);
    const fg = 1 - sstep(46, 64, a); if (fg > 0) { const e = shionSweep(clamp(phDeg, -47, 47)), k = 0.45 + 0.55 * clamp01((phDeg + 50) / 100);
      for (const d of [9, 19]) { const gt = e - d * k; r -= fg * 0.006 * Math.exp(-(((td - gt) / 1.2) ** 2)) * sstep(6, 14, gt); } }
    return r; };
  const thick = (v, phDeg) => { const a = Math.abs(phDeg), back = 0.042 * lerp(0.55 + 0.45 * sstep(0.45, 0.92, v), lerp(1, 0.3, sstep(0.7, 1, v)), sstep(100, 122, a)); return R * lerp(back, 0.03, 1 - sstep(44, 50, a)); };
  const outlineW = (a) => 1 - sstep(88, 94, a); // the hem outlined in front and at the sides, not behind (the liner, under the plates)
  // each column's rows: crown to just over its edge's roll, then a fifth of them across the roll itself, so the rolled edge is a smooth curve
  // on the same rows every way round (crossing rows on a slant, an edge reads as a dashed seam)
  const thOf = (v, phDeg, hem) => { const s0 = hem - 2.4 * D; return v < 0.8 ? lerp(0.008, s0, v / 0.8) : lerp(s0, hem, (v - 0.8) / 0.2); };
  // ── the dome: crown to hem, all the way round (shared seam column at the back middle) ──
  const outG = [], inG = [];
  for (let iv = 0; iv <= ROWS; iv++) { const ro = [], ri = []; outG.push(ro); inG.push(ri);
    for (let iu = 0; iu < COLS; iu++) {
      const phDeg = -180 + 360 * iu / COLS, ph = phDeg * D, hem = hemDeg(phDeg) * D, v = iv / ROWS, th = thOf(v, phDeg, hem), a = Math.abs(phDeg), L = lockOf(phDeg);
      skull(th, ph, q); const o = q.clone().multiplyScalar(domeR(th, phDeg, hem)), rl = o.length(), inn = o.clone().multiplyScalar(Math.max(0.88, (rl - thick(v, phDeg)) / rl));
      // uv.x: how far to a cut edge that is outlined (the shader draws a fine line near 0)
      let ux = 1; if (!L) ux = lerp(1, clamp01((hem - th) / (25 * D)), outlineW(a));
      ro.push(pushV(o, ux)); ri.push(pushV(inn, Math.min(1, ux + 0.12), 1));
    }
  }
  const quad = (G, iv, iu, flip) => { const j = (iu + 1) % COLS, a = G[iv][iu], b = G[iv][j], c = G[iv + 1][iu], d = G[iv + 1][j]; if (!flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); };
  for (let iv = 0; iv < ROWS; iv++) for (let iu = 0; iu < COLS; iu++) { quad(outG, iv, iu, false); quad(inG, iv, iu, true); }
  // the hem's cut wall, wherever no curtain carries the hair on down: outlined in front (the swept edge over the bangs), plain behind
  for (let iu = 0; iu < COLS; iu++) {
    const p0 = -180 + 360 * iu / COLS, p1 = -180 + 360 * ((iu + 1) % COLS) / COLS;
    if (lockOf(p0) && lockOf(p1)) continue;
    const j = (iu + 1) % COLS, u0 = outlineW(Math.abs(p0)) > 0.5 ? 0 : 1, u1 = outlineW(Math.abs(p1)) > 0.5 ? 0 : 1;
    const a = pushV(P3(outG[ROWS][iu]), u0), b = pushV(P3(outG[ROWS][j]), u1), c = pushV(P3(inG[ROWS][iu]), u0), d = pushV(P3(inG[ROWS][j]), u1);
    idx.push(a, c, b, b, c, d);
  }
  // ── the hime curtains (v8): each a solid band grown out of the crown and down the side of the head to the jaw (no smooth bulge at the
  // temple: the user, "just a fat blob that goes nowhere"): from just under the shell's surface high on the crown it rises through it,
  // cambered a little so the gloss runs down it, its front edge framing the face over the swept layer's side, its back edge a clean layer
  // line against the back plates; at the temple it leaves the skull and falls straight down past the cheek (v8.3: no longer drawn in
  // round the narrowing jaw), to a crisp blunt cut at lip/jaw height ──
  // (rhoAt: the skull's horizontal radius at a height (geometry units) along an azimuth (rad), by bisection down its side)
  const rhoAt = (ph, y) => { let lo = 20 * D, hi = 172 * D; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; skull(m, ph, q); if (q.y > y) lo = m; else hi = m; } skull((lo + hi) / 2, ph, q); return Math.hypot(q.x, q.z); };
  const CURT_TOP = 20, NUc = 24, NVU = 28, THK = 0.034 * R;
  // (v8.3, the user's circuit-hair reference: "can one of the hairs have like those line patterns?") a front blade's outer face carries
  // its print's coordinates (aPrint: across from its middle, + toward the face; up from its cut, both true metres; which print; how
  // strong, VEE_SHION_SHADE.printK), drawn as fine glowing traces by js/webgpu/figure.js. Her right's longer blade the main trace (1),
  // her left's a shorter echo (2)
  const mDist = (a, b) => Math.hypot((pos[a * 3] - pos[b * 3]) * S[0], (pos[a * 3 + 1] - pos[b * 3 + 1]) * S[1], (pos[a * 3 + 2] - pos[b * 3 + 2]) * S[2]);
  const printBlade = (og, NV, NB, kind) => { const cm = NB >> 1, k0 = VEE_SHION_SHADE.printK[kind === 1 ? 'curtain' : 'echo'], Y = new Array(NV + 1).fill(0);
    for (let k = NV - 1; k >= 0; k--) Y[k] = Y[k + 1] + mDist(og[k][cm], og[k + 1][cm]);
    for (let k = 0; k <= NV; k++) { let X = 0; for (let c = cm; c <= NB; c++) { if (c > cm) X += mDist(og[k][c - 1], og[k][c]); prt.splice(og[k][c] * 4, 4, X, Y[k], kind, k0); }
      X = 0; for (let c = cm - 1; c >= 0; c--) { X -= mDist(og[k][c + 1], og[k][c]); prt.splice(og[k][c] * 4, 4, X, Y[k], kind, k0); } } };
  for (const L of LOCKS) {
    // its edges round the head (deg) by height on it (deg from the crown): narrowing a little toward the crown, as the head does
    const sg = Math.sign(L.a), phF = (td) => 49 - 7 * (1 - sstep(30, 80, td)), phB = (td) => 92 + 4 * (1 - sstep(30, 80, td));
    const phAt = (j, td) => { const lo = sg < 0 ? -phB(td) : phF(td), hi = sg < 0 ? -phF(td) : phB(td); return lerp(lo, hi, j / NUc); }; // (columns by rising ph)
    // (v8.2, the user: "that big blob of hair still on her left, which if you zoom into Shion's design has three cuts": her right curtain
    // was one smooth cambered shell from the crown to the jaw (v8.1 cut only her left, and by stepping its strands outward, a fuller
    // helmet). Now each curtain is Shion's three blades, both sides alike: the front one framing the face, a mid-temple band and the back
    // panel by the ear, each its own solid with its own bevelled walls, shingled as roof tiles are (each blade's back edge lying over the
    // front of the one behind it: its surface carved in under the blade in front, never out past the curtain's line, so the side stays
    // slim and flat-planed), parted by a narrow V-groove, its proud back lip catching a faint warm-white line, and cut in three steps
    // at the jaw, the front blade longest. uF: across the curtain, 0 its back edge, 1 its front)
    const BANDS = [{ a: 0, b: 0.375, cut: [-0.53, -0.505], tuck: 0.05 }, { a: 0.375, b: 0.708, cut: [-0.635, -0.61], tuck: 0.05 }, { a: 0.708, b: 1, cut: [-0.745, -0.72], tuck: 0.018, front: true }];
    const NB = 8, GAP = 0.018; // (columns per blade; the groove's half width at a parting, in uF)
    const xOf = (uF) => sg < 0 ? uF * NUc : (1 - uF) * NUc; // (a column's place in the curtain's rising-ph columns)
    for (const B of BANDS) {
      const ua = B.a + (B.a > 0 ? GAP : 0), ub = B.b - (B.b < 1 ? GAP : 0), uAt = (c) => lerp(ua, ub, c / NB), tAt = (c) => 1 - c / NB; // (t: 0 its front edge, 1 its back)
      // carved in under the blade in front toward its front edge, a light camber across, flush with the curtain's line at its proud back
      const off = (c) => { const t = tAt(c); return -B.tuck * (1 - sstep(0, 0.8, t)) + 0.008 * (1 - (2 * t - 1) ** 2); };
      const camB = (c) => 1 - (2 * c / NB - 1) ** 2, wDeg = (td) => (ub - ua) * (phB(td) - phF(td));
      const edgeUx = (c, w, td) => { const dF = (NB - c) / NB * w / 3, dB = c / NB * w / 3; // (its outer edges always outlined; a parting's from where it leaves the crown)
        const fF = ub >= 1 ? 1 : sstep(CURT_TOP + 10, 44, td), fB = ua <= 0 ? 1 : sstep(CURT_TOP + 10, 44, td); return Math.min(lerp(1, clamp01(dF), fF), lerp(1, clamp01(dB), fB)); };
      // (the fine warm-white accents: the front blade's front edge framing the face, her left's stronger (it leaves the swept crown); each
      // blade's proud back lip over a parting)
      const hlAt = (c) => { const t = tAt(c); return (B.front ? (sg > 0 ? 0.8 : 0.5) * (1 - sstep(0.12, 0.3, t)) : 0) + (ua > 0 ? 0.45 * sstep(0.78, 0.92, t) : 0); };
      const og = [], ig = [];
      for (let k = 0; k <= NVU; k++) { const td = lerp(CURT_TOP, LOCK_TOP, k / NVU), ro = [], ri = []; og.push(ro); ig.push(ri);
        for (let c = 0; c <= NB; c++) { skull(td * D, phAt(xOf(uAt(c)), td) * D, q);
          const o = q.clone().multiplyScalar(lerp(1.036, 1.074, sstep(CURT_TOP, 46, td)) + off(c) * sstep(CURT_TOP + 8, 44, td)), l = o.length(), inn = o.clone().multiplyScalar((l - THK) / l);
          const ux = edgeUx(c, wDeg(td), td); ro.push(pushV(o, ux, 1 - hlAt(c) * sstep(36, 60, td))); ri.push(pushV(inn, Math.min(1, ux + 0.12))); } }
      // (v8.3, 2026-12-02, the user: the hair round her face "for some reason weirdly converge to her chin rather than just hanging freely
      // like they would usually or like they do on Shion, making it look like a weird covered up scarf or hijab": every row below the
      // temple was held a few mm off the face as it narrows to the chin, so the curtains bent in round the jaw. Now each blade falls
      // straight down from where it leaves the temple, at its own radius there, flaring out ~1.5 deg as it drops (FLARE), the skull's own
      // radius only a floor, so there is open air between the curtains and her cheeks and chin, as on Shion)
      const FLARE = Math.tan(1.5 * D);
      const info = og[NVU].map((id, c) => { const m = P3(id), ph = phAt(xOf(uAt(c)), LOCK_TOP) * D, yB = (lerp(B.cut[0], B.cut[1], 1 - tAt(c)) + L.dy) * R, rT = Math.hypot(m.x, m.z), gapB = (0.082 + 0.004 * camB(c)) * R;
        return { ph, m, yB, rT, g0: rT - rhoAt(ph, m.y), gapB, sR: off(c) * rT / 1.08 }; }); // (sR: its carve, carried on down to the cut)
      for (let k = 1; k <= LROWS; k++) { const t = k / LROWS, ro = [], ri = []; og.push(ro); ig.push(ri);
        for (let c = 0; c <= NB; c++) { const I = info[c], y = lerp(I.m.y, I.yB, t), rr = Math.max(I.rT - I.sR + (I.m.y - y) * FLARE, rhoAt(I.ph, y) + lerp(I.g0 - I.sR, I.gapB, t)) + I.sR, sx = Math.sin(I.ph), cz = Math.cos(I.ph);
          const o = new V3(sx * rr, y, cz * rr), inn = new V3(sx * (rr - THK), y, cz * (rr - THK)), ux = Math.min(clamp01((1 - t) * 1.45), edgeUx(c, (ub - ua) * 43, 90));
          ro.push(pushV(o, ux, 1 - hlAt(c) * (1 - sstep(0.5, 0.88, t)))); ri.push(pushV(inn, Math.min(1, ux + 0.12))); } }
      const NV = og.length - 1, flip = sg > 0; // (columns run toward her back on her left: the faces wound the other way)
      if (B.front) printBlade(og, NV, NB, sg < 0 ? 1 : 2);
      for (let k = 0; k < NV; k++) for (let c = 0; c < NB; c++) {
        if (!flip) { idx.push(og[k][c], og[k + 1][c], og[k][c + 1], og[k][c + 1], og[k + 1][c], og[k + 1][c + 1]); idx.push(ig[k][c], ig[k][c + 1], ig[k + 1][c], ig[k][c + 1], ig[k + 1][c + 1], ig[k + 1][c]); }
        else { idx.push(og[k][c], og[k][c + 1], og[k + 1][c], og[k][c + 1], og[k + 1][c + 1], og[k + 1][c]); idx.push(ig[k][c], ig[k + 1][c], ig[k][c + 1], ig[k][c + 1], ig[k + 1][c], ig[k + 1][c + 1]); } }
      const mid = (k, c = NB >> 1) => P3(og[k][c]).add(P3(ig[k][c])).multiplyScalar(0.5);
      wall(og[NV], ig[NV], 0, mid(NV - 4)); // its cut (outlined)
      wall(og.map((r) => r[0]), ig.map((r) => r[0]), 0, (k) => mid(k)); // its back edge (outlined: a parting's groove, or the layer line against the back plates)
      wall(og.map((r) => r[NB]), ig.map((r) => r[NB]), 0, (k) => mid(k)); // its front edge (outlined: framing the face, or a parting's step)
      wall(og[0], ig[0], 1, mid(4)); // its top, in the crown (plain)
    }
  }
  // ── the bangs: three solid bevelled plates out from under the swept edge, to a flat chiselled cut skimming the brows, parted by open
  // V-partings that run high up toward it, leaning with the sweep (narrow at the top, a finger's width at the cut; the long one from just
  // right of her brows' middle up to the sweep's peak, the short one to her left) ──
  const cutDeg = (ph) => 96 + 5 * Math.min(1, Math.abs(ph) / 47) ** 2;
  const PLATES = [ // [its left edge's ph at the top and at the cut, its right edge's] (deg; + her left), which edges are partings
    { L: [-49, -47], R: [-26.4, -12.6], pl: false, pr: true, hl: [0, 0.5] },
    { L: [-24.8, -3.6], R: [11.0, 19.6], pl: true, pr: true, hl: [1, 0.75] },
    { L: [12.6, 26.2], R: [49, 47], pl: true, pr: false, hl: [0.4, 0] },
  ];
  // (v8.1, the user: "very subtle and selective stylistic white highlighting ... between some of the cable? To make the individual slits look
  // cooler": hl, how strongly each plate's lip along a parting catches a fine warm-white line (its left edge, its right), strongest on the
  // long parting, a stroke along the middle of the plate's length that fades out toward its top and its cut)
  const lipHl = (P, u, v) => sstep(0.1, 0.32, v) * (1 - sstep(0.68, 0.92, v)) * Math.max(P.hl[0] * (1 - sstep(0.3, 0.5, u)), P.hl[1] * sstep(0.5, 0.7, u));
  for (const P of PLATES) {
    const NU = 22, NV = 40, phL = (v) => lerp(P.L[0], P.L[1], v), phR = (v) => lerp(P.R[0], P.R[1], v);
    const thT = (ph) => shionSweep(ph) - 2.6; // tucked under the swept edge
    // the cut, its corners beside a parting chamfered up a little (chiselled)
    const thB = (ph, u) => cutDeg(ph) - 2.4 * ((P.pr ? sstep(0.86, 1, u) : 0) + (P.pl ? sstep(0.14, 0, u) : 0));
    // out from the skull: tucked at the top, standing off the brow at the cut, a slight camber across
    const rO = (u, v) => lerp(1.012, 1.066, sstep(0, 0.85, v)) + 0.008 * (1 - (2 * u - 1) ** 2) * sstep(0.1, 0.6, v);
    const og = [], ig = [];
    for (let iv = 0; iv <= NV; iv++) { const v = iv / NV, ro = [], ri = []; og.push(ro); ig.push(ri);
      for (let iu = 0; iu <= NU; iu++) { const u = iu / NU, ph = lerp(phL(v), phR(v), u), t1 = thB(ph, u), td = lerp(thT(ph), t1, v);
        skull(td * D, ph * D, q); const o = q.clone().multiplyScalar(rO(u, v)), l = o.length(), inn = o.clone().multiplyScalar((l - 0.048 * R) / l);
        const w = phR(v) - phL(v), dS = Math.min(u, 1 - u) * w, ux = Math.min(clamp01(dS / 3), clamp01((t1 - td) / 5));
        ro.push(pushV(o, ux, 1 - lipHl(P, u, v))); ri.push(pushV(inn, 1)); } }
    for (let iv = 0; iv < NV; iv++) for (let iu = 0; iu < NU; iu++) {
      idx.push(og[iv][iu], og[iv + 1][iu], og[iv][iu + 1], og[iv][iu + 1], og[iv + 1][iu], og[iv + 1][iu + 1]);
      idx.push(ig[iv][iu], ig[iv][iu + 1], ig[iv + 1][iu], ig[iv][iu + 1], ig[iv + 1][iu + 1], ig[iv + 1][iu]); }
    const ref = P3(og[NV >> 1][NU >> 1]).add(P3(ig[NV >> 1][NU >> 1])).multiplyScalar(0.5);
    wall(og[NV], ig[NV], 0, ref); // the chiselled cut over the brows (outlined)
    wall(og.map((r) => r[0]), ig.map((r) => r[0]), 0, ref); // its sides (outlined: the partings' walls)
    wall(og.map((r) => r[NU]), ig.map((r) => r[NU]), 0, ref);
    wall(og[0], ig[0], 1, ref); // its top, tucked under the band (plain)
  }
  // ── the swept temple lock (v8.1, her left, the user: "a big fat blob" on that side of her head): the swept layer's lowest band, where it
  // runs down her left temple, as a solid lock of its own a step proud of the crown, out from under it just left of her parting, over the
  // temple along the sweep's edge (its own lower edge rolled under onto it) and in under the front of her left curtain, so the side of the
  // head reads as layered hair: crown, swept lock, curtain, each with its own cut edge ──
  { const NV = 48, NU = 14, ph0 = -6, ph1 = 55, og = [], ig = [], out = new V3();
    const Wd = (v) => 4 + 10 * sstep(0, 0.3, v) * (1 - 0.35 * sstep(0.7, 1, v)); // its width (deg)
    const rO = (u, v) => lerp(1.048, 1.073, sstep(0, 0.16, v)) - 0.016 * sstep(0.8, 1, v) + 0.005 * (1 - (2 * u - 1) ** 2) - 0.011 * sstep(0.86, 1, u); // (out from under the crown, tucked under the curtain, its lower edge rolled under)
    for (let iv = 0; iv <= NV; iv++) { const v = iv / NV, ph = lerp(ph0, ph1, v), hem = hemDeg(ph), W = Wd(v), ro = [], ri = []; og.push(ro); ig.push(ri);
      for (let iu = 0; iu <= NU; iu++) { const u = iu / NU, td = hem - W + (W + 0.3) * u; skull(td * D, ph * D, q);
        const o = q.clone().multiplyScalar(rO(u, v)), l = o.length(), inn = o.clone().multiplyScalar((l - 0.026 * R) / l), ux = clamp01(Math.min(u, 1 - u) * W / 3);
        const hl = 0.55 * (1 - sstep(0.18, 0.42, u)) * sstep(0.18, 0.38, v) * (1 - sstep(0.66, 0.86, v)); // (a fine line along its top lip, mid-length)
        ro.push(pushV(o, ux, 1 - hl)); ri.push(pushV(inn, 1)); } }
    const face = (a, b, c, inward) => { const A = P3(a), B = P3(b), C = P3(c), n = new V3().subVectors(B, A).cross(new V3().subVectors(C, A)); out.copy(A).add(B).add(C); return (n.dot(out) > 0) !== inward ? [a, b, c] : [a, c, b]; };
    for (let iv = 0; iv < NV; iv++) for (let iu = 0; iu < NU; iu++) {
      idx.push(...face(og[iv][iu], og[iv + 1][iu], og[iv][iu + 1], false), ...face(og[iv][iu + 1], og[iv + 1][iu], og[iv + 1][iu + 1], false));
      idx.push(...face(ig[iv][iu], ig[iv + 1][iu], ig[iv][iu + 1], true), ...face(ig[iv][iu + 1], ig[iv + 1][iu], ig[iv + 1][iu + 1], true)); }
    const ref = P3(og[NV >> 1][NU >> 1]).add(P3(ig[NV >> 1][NU >> 1])).multiplyScalar(0.5), refAt = (k) => P3(og[k][NU >> 1]).add(P3(ig[k][NU >> 1])).multiplyScalar(0.5);
    wall(og.map((r) => r[0]), ig.map((r) => r[0]), 0, (k) => refAt(k)); // its top edge: the layer's step on the crown (outlined)
    wall(og.map((r) => r[NU]), ig.map((r) => r[NU]), 0, (k) => refAt(k)); // its lower edge over the bangs (outlined)
    wall(og[0], ig[0], 1, ref); wall(og[NV], ig[NV], 1, ref); } // its ends, under the crown and under the curtain (plain)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aPrint', new THREE.Float32BufferAttribute(prt, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nV = pos.length / 3;
  return { geo: g, base: Float32Array.from(pos), w: new Float32Array(nV), fw: new Float32Array(nV), ph: new Float32Array(nV), flow: false };
}
// Vee's hair in the suit (2026-10-06; the user: "Vee's hair also aren't great... it's just not good, I don't
// like the style"): the scalp's clumps, and strands on ropes, each anchored on her head at [back, up, side] in head radii (the head's own
// frame), n points `seg` apart, a tube round it: r0 at the root swelling by `bulge` near it, tapering to `tip` by the power `taper`;
// `flat` its thickness against its width (the width across her head). All of them lie against her
// head, neck, shoulders and back (hairCollide)
// (her hair, 2026-10-17: Fuller v2, the user's pick: "As for the hair I think fuller v2 is the way to go, except her side hairs, the one next to
// her ears are too thick". Its line: the blade tail of her final design (2026-10-06, night: "This is it, this is our final design"), made
// fuller (2026-10-16: "Iam sure they can look much prettier"; "I like the little upgrade he did"), then cleaner against Combat Gods (2026-10-17:
// "further improvements"). The blade tail as it was, Fuller v1, a crop and its v2, a whip, a swallowtail and a bound tail went with the option)
const VEE_HAIR = {
  // tied high on the crown, it rises out of the tie and arcs over before it falls (lift: the first points drawn toward a curve leaving
  // the tie along a direction in the head's frame, [back, up, side], bending down, as much as stiff, fading over stiffN points). The root a
  // round cord, narrow (Fuller v1's root was a slab on her crown from behind, 6.8 cm either side); the side locks leave the tie together and
  // fan only toward their tips, so from behind a brush and not a spike; full to two thirds, then pointed (taper above 1), their lengths
  // staggered and not mirrored; the tips curl softly out off her back (flick: the last flickN points drawn toward down-and-back, more toward
  // the tip, a bias each frame so it still swings), and the curl lets go as she speeds up (flickFade: gone by 6 m/s), so standing it is
  // anime's S and running one line off her head, as Combat Gods draws speed. The core low on her back stays clear. Two short locks at her
  // ears, to the cheekbone, hanging at a stand and swept back along her temples at speed: fine lines (2026-10-17, "too thick": at 3 cm
  // across, from the front at a run they stood out either side of her head like wings; 1.5 now, about Today's 2)
  // (2026-11-30, the procedural rebuild: four sparse noodles read as a spider's legs from behind; now twelve layered ribbons out of one
  // wrapped tie, so from behind and the side the tail is one lush mass: four broad ones packed at its core, four in a middle tier fanned a
  // little wider and staggered in length, four long thin outer ones held more loosely (stiff 0.58) so they trail and whip through dashes,
  // turns and cuts; the two cheek locks as before. All still on hairCollide and cap(1))
  // (Pass 3, 2026-11-30, after the battle sheet: the tail tied higher on the crown (a knot and a wrapped tie: HeroFigure) so it crowns her
  // silhouette from the front, and fanned into three tiers of crescent blades instead of one broom, swept to her right-back (RT: her right
  // is the head frame's -x) so from the front it frames her right shoulder; flickFade lets the sweep go at speed, a straight plume when she
  // sprints. Two short spikes stand out of the knot; four face-framing locks (two a side, staggered) hang past the cheekbones and flare out
  // at the jaw (own: their own anchors, not HAIR_FIT's)
  // (Pass 4, 2026-11-30, from the RTX probe sheets: the tie and the strands' roots now on one anchor (the tie wore no headS: a kink in
  // profile); the bun-sized knot and the two spikes went, and the upper plumes no longer swing out sideways (from the front a croissant
  // over her right brow, from behind a beret). Each blade now has a roll about its own line (fanned both ways about the tail's middle) and
  // is twice as thick (flat 0.5): all lying across her head, at 0.24, from the side every one went edge-on, a fringe of noodles. They
  // leave the tie up and back in one fountain, then fall back and a little to her right in three tiers)
  blade: { clumps: 'veeHigh', tie: [0.58, 0.86], cap: [0.012, 0.008], strands: (() => { const RT = -1, T = (o) => ({ seg: 0.032, bulge: 0.016, tip: 0.0008, ...o }), at = (sd) => [0.58, 0.86, sd * 0.025];
    return [
      // the upper plumes: broad crescent blades arching high up and back out of the tie
      T({ at: at(0), n: 18, r0: 0.036, taper: 1.9, flat: 0.52, roll: 0.35, lift: [0.58, 0.72, 0.18 * RT], stiff: 0.86, stiffN: 12, flick: [0.8, -0.3, 0.2 * RT], flickN: 7, flickW: 0.1, flickFade: 6 }),
      T({ at: at(1), n: 16, r0: 0.033, taper: 1.9, flat: 0.52, roll: -0.55, lift: [0.66, 0.68, 0.02 * RT], stiff: 0.84, stiffN: 11, flick: [0.85, -0.3, 0.05 * RT], flickN: 7, flickW: 0.1, flickFade: 6 }),
      T({ at: at(-1), n: 17, r0: 0.033, taper: 1.9, flat: 0.52, roll: 0.75, lift: [0.54, 0.70, 0.34 * RT], stiff: 0.86, stiffN: 12, flick: [0.75, -0.3, 0.35 * RT], flickN: 7, flickW: 0.1, flickFade: 6 }),
      // the main body: lush blades down behind her right-back shoulder to the waist, staggered tips
      T({ at: at(1), n: 22, r0: 0.04, bulge: 0.018, taper: 2.1, flat: 0.5, roll: -0.3, lift: [0.72, 0.62, 0.1 * RT], stiff: 0.76, stiffN: 10, flick: [0.6, -0.8, 0.15 * RT], flickN: 8, flickW: 0.08, flickFade: 6 }),
      T({ at: at(-1), n: 20, r0: 0.038, bulge: 0.018, taper: 2.1, flat: 0.5, roll: 0.9, lift: [0.7, 0.6, 0.3 * RT], stiff: 0.74, stiffN: 10, flick: [0.55, -0.8, 0.35 * RT], flickN: 8, flickW: 0.08, flickFade: 6 }),
      T({ at: at(0), n: 23, r0: 0.038, bulge: 0.018, taper: 2.1, flat: 0.5, roll: 0.25, lift: [0.76, 0.6, 0.18 * RT], stiff: 0.74, stiffN: 10, flick: [0.6, -0.8, 0.22 * RT], flickN: 8, flickW: 0.08, flickFade: 6 }),
      T({ at: at(1), n: 19, r0: 0.034, bulge: 0.016, taper: 2.1, flat: 0.5, roll: -0.9, lift: [0.74, 0.58, -0.05 * RT], stiff: 0.72, stiffN: 9, flick: [0.55, -0.8, 0.0], flickN: 7, flickW: 0.08, flickFade: 6 }),
      T({ at: at(-1), n: 21, r0: 0.033, bulge: 0.016, taper: 2.1, flat: 0.5, roll: 0.55, lift: [0.78, 0.56, 0.24 * RT], stiff: 0.72, stiffN: 9, flick: [0.55, -0.8, 0.3 * RT], flickN: 7, flickW: 0.08, flickFade: 6 }),
      // the long outer wisps: sleek, looser, down to the hips, fanned a little wider; they trail and whip through dashes, turns and cuts
      T({ at: at(0), n: 28, r0: 0.027, bulge: 0.012, taper: 1.8, flat: 0.48, roll: 1.05, lift: [0.7, 0.6, 0.32 * RT], stiff: 0.6, stiffN: 11, flick: [0.5, -0.8, 0.4 * RT], flickN: 9, flickW: 0.06, flickFade: 5 }),
      T({ at: at(1), n: 25, r0: 0.025, bulge: 0.012, taper: 1.8, flat: 0.48, roll: -0.7, lift: [0.8, 0.55, -0.1 * RT], stiff: 0.52, stiffN: 8, flick: [0.55, -0.8, -0.05 * RT], flickN: 8, flickW: 0.06, flickFade: 5 }),
      T({ at: at(-1), n: 27, r0: 0.024, bulge: 0.012, taper: 1.8, flat: 0.48, roll: 0.45, lift: [0.66, 0.62, 0.42 * RT], stiff: 0.58, stiffN: 11, flick: [0.45, -0.75, 0.5 * RT], flickN: 9, flickW: 0.06, flickFade: 5 }),
      T({ at: at(0), n: 23, r0: 0.022, bulge: 0.012, taper: 1.8, flat: 0.48, roll: -0.4, lift: [0.82, 0.5, 0.05 * RT], stiff: 0.48, stiffN: 7, flick: [0.55, -0.8, 0.05 * RT], flickN: 7, flickW: 0.06, flickFade: 5 }),
      // the face-framing locks: two a side, front and a longer one behind, staggered and not mirrored; down past the cheekbones, their
      // points flaring out off the jaw (flick, held to a run: flickFade 9)
      ...[1, -1].flatMap((sd) => [
        { at: [-0.26, 0.3, 0.8 * sd], n: sd === RT ? 7 : 6, seg: 0.016, r0: 0.011, bulge: 0.002, taper: 1.3, flat: 0.3, tip: 0.0006, wrap: true, own: true, lift: [0.02, -0.98, 0.1 * sd], stiff: 0.78, stiffN: 6, flick: [-0.05, -0.85, 0.2 * sd], flickN: 4, flickW: 0.04, flickFade: 9 },
        { at: [-0.08, 0.36, 0.86 * sd], n: sd === RT ? 9 : 8, seg: 0.016, r0: 0.010, bulge: 0.002, taper: 1.3, flat: 0.3, tip: 0.0006, wrap: true, own: true, lift: [0.08, -0.97, 0.12 * sd], stiff: 0.78, stiffN: 6, flick: [0.05, -0.85, 0.22 * sd], flickN: 5, flickW: 0.04, flickFade: 9 }, // (Pass 5: slimmer (1.7/1.5 → 1.2/1.1 cm), rooted closer, shorter (to the jaw, not the shoulder, where they glanced off the trapezius as whiskers) and hanging nearer the cheek, the flare at the jaw a quarter of what it was: they floated off it as whiskers)
      ]),
    ]; })() },
  // Shion's hime cut (2026-12-01; the scalp's still pieces are HAIR.veeShion): no tie. Its hanging hair all live (Rope3, hairCollide, cap(1)).
  // (Pass 2, 2026-12-01, the user: "it isnt typical pointy end hair but kike rubber flat canle looking hair almost with like some kinda weird
  // clamp ends, you just gave Vee typical human hairs with pointy ends": flat molded plates cut square, never a point, the long ones
  // clamped (hairClasp))
  // (v8, 2026-12-01: v6's seven strips all the same width, outlined in bright wire both edges crown to waist, ended in a boxy row: a barcode
  // from behind; v7's three slabs a plastic poncho. Now, as Shion's back (her 4K photo, the panel close-up): seven sculpted plates from the
  // crown's apex, narrow and skull-hugging over the head (each on its own tier's radius, a few mm off the skull, so the crown is one sleek
  // head of hair, its seams faint), down the back of the head in a slim column the head's own width, then fanning through the shoulder
  // blades into a layered A-line: each plate a little wider toward its cut (panel: wN at the nape, wH at the hem, half widths), cambered
  // across (camber: the light runs across it as on glossy anime hair), shingled like roof tiles (the centre on top, each pair a tier under
  // the one inside it, a step darker: VEE_SHION_SHADE.tiers), and cut in clean steps: the outer wings shortest (to the shoulder blades) and
  // slanted up outward (cut: how much higher its outer corner, m), each pair inside a clear step longer, the centre longest (to the waist),
  // its cut a shallow V (v). The user, the same day: "the clamps ... were also gorgeous": the lit clamps back, on the centre and the two
  // pairs beside it (clasp, their scale) and on the chest ribbons.)
  shion: { clumps: 'veeShion', cap: [0.004, 0.004, 0.0], strands: (() => {
    const T = (o) => ({ seg: 0.034, bulge: 0, tip: 0, taper: 1, flat: 0.2, own: true, wrap: true, cable: true, root: 0.58, ...o }), D = Math.PI / 180;
    const at = (ph, up, k = 1.01) => { const p = ph * D, h = Math.sqrt(Math.max(0, 1.0 - up * up)) * k; return [-Math.cos(p) * h, up * k, Math.sin(p) * h]; };
    const out = [];
    // Rows: [phDeg, nFree (below the guide's end), wNape, wHem (half widths, m), fanX, zBack, tilt (rad), rollRunSign, rHug, cut (m), clasp, tier]
    const backTiers = [
      [180, 14, 0.024, 0.052, 0.000, 0.027, 0.00, 1, 1.080, 0.024, [1.42, 1.0, 0.8], 0],
      [154, 12, 0.022, 0.048, 0.070, 0.019, 0.12, -1, 1.074, 0.014, [1.22, 0.92, 0.75], 1],
      [-154, 12, 0.022, 0.048, 0.070, 0.019, 0.12, 1, 1.074, 0.014, [1.22, 0.92, 0.75], 1],
      [128, 11, 0.020, 0.044, 0.125, 0.011, 0.24, 1, 1.068, 0.018, [1.08, 0.86, 0.7], 2],
      [-128, 11, 0.020, 0.044, 0.125, 0.011, 0.24, -1, 1.068, 0.018, [1.08, 0.86, 0.7], 2],
      [110, 9, 0.018, 0.040, 0.170, 0.003, 0.36, -1, 1.062, 0.04, null, 3],
      [-110, 9, 0.018, 0.040, 0.170, 0.003, 0.36, 1, 1.062, 0.04, null, 3],
    ];
    for (const [ph, n, wN, wH, fanX, zBack, tilt, rr, rHug, cut, clasp, tier] of backTiers) {
      const sideSign = ph === 180 ? 0 : Math.sign(Math.sin(ph * D));
      out.push(T({ at: at(ph, 0.99, 1), guide: [rHug, 26, 1.022, 10, 72], n, seg: 0.025, r0: wN, thick: 0.0016, rollRun: rr * 0.80, cape: [sideSign * fanX, zBack, sideSign * tilt], root: 1,
        panel: { wN, wH, cut, v: !sideSign, out: -sideSign, tier, camber: 0.0024, cutD: 0.075 }, clasp }));
    }
    // The twin chest ribbons (v8): rooted under the hime curtains just above their cut (on the skull: skullK), out from beneath them at the
    // jaw and down over the collarbones and the front of her chest, flat ribbons 4 cm wide, a touch narrower at the root and toward their
    // clamped ends; held off her face by the skull itself (jaw), not the head's collision ball, which stood them 2 cm off her narrow jaw
    // (v8.3: rooted out under the curtains, which now hang straight (shionHairShell), 6.3 cm off her middle as the lane they lie in down her
    // chest (clingX), and let fall straight down: rooted on the jaw 4.3 cm off it, they ran out in a V from under her chin)
    for (const sd of [-1, 1]) out.push(T({ at: [-Math.cos(70 * D) * 0.86, -0.5, sd * Math.sin(70 * D) * 0.86], n: 11, seg: 0.036, r0: 0.020, thick: 0.0016, root: 0.6, wrap: false, twist: 0.3, twist0: 0.08, roll: -sd * 0.16,
      panel: { w: 0.020, rootL: 0.06, wEnd: 0.86, taperL: 0.07, cut: 0, tier: 4, camber: 0.0016, cutD: 0.05, ribbon: true }, front: true, jaw: 1.0, clasp: [0.9, 0.9, 0.8], claspT: true,
      cling: 0.006, clingX: [0.062, 0.084], clingF: 0.085, lift: [-0.1, -0.99, 0], stiff: 0.42, stiffN: 4 }));
    return out; })() },
};
// her hair's shade (2026-12-01, the user: "Iam not a fan of the hair and pants color, the weird gray purpulish"): true jet carbon-black,
// no purple in it; it separates from her void suit by its rim and its cable outlines, not by a tint
const VEE_HAIR_SHADE = { hex: '#14161b', o: { rimK: 0.84, keep: 0.16 } };
// Shion's molded hair (v8): jet ink, a neutral cool-graphite sheen; a restrained dark-silver bevel catch only where a plate's edge lies on
// the one under it and on the cuts (edgeCol/edgeK; faint over the crown), never a chalk-white wire. The back plates by tier, the centre (on
// top) to the outer wings (tucked under): [albedo, keep, sheen], each a step down in value and gloss, so the layers part without lines
const VEE_SHION_SHADE = {
  hex: '#14161b', o: { rimK: 1.0, keep: 0.16 }, sheen: 0.5,
  edgeCol: '#6e7788', edgeK: 0.62, shellEdgeK: 0.36, gloss: 0.16, accentK: 0.78,
  // (the plates in the shell's own black and gloss where they grow out of the crown; each tier's shade (tierK) fading in below it)
  // (v8.1: the chest ribbons a touch lighter, with a brighter bevel catch [.., edgeK, edgeCol], so they read over the black suit above their clamps)
  tiers: [['#14161b', 0.16, 1, 1.0], ['#14161b', 0.16, 1, 0.84], ['#14161b', 0.16, 1, 0.7], ['#14161b', 0.16, 1, 0.58], ['#1d2027', 0.26, 1.2, 1.0, 1.0, '#a9b0be']],
  // (v8.3, 2026-12-02, the user: "can one of the hairs have like those line patterns? ... Shion had some prints on her hair": fine glowing
  // circuit traces in her body prints' warm-white, 45 deg kinks and small hollow round pads, js/webgpu/figure.js hairPrint. How strong each
  // print glows (0: none): her right front blade's main trace, her left's shorter echo, the chest ribbons' micro-trace into their clamps,
  // the centre back plate's spine motif, the accent on the pair beside it)
  printK: { curtain: 1, echo: 0.8, ribbon: 0.75, back: 1, flank: 0.6 }, printCol: '#fff3e7',
};
// her hair, the style (2026-12-01): Shion's hime cut the default; the approved high ponytail kept whole beside it
Variant.defs.veeHair = { def: 'shion', name: 'Vee hair', short: 'Hair', group: 'vee',
  opts: [['shion', 'Shion hime', 'hime-cut blunt bangs, twin front chest ribbons & layered Verlet back cascade'], ['blade', 'High ponytail', 'high crown tie & 12-blade Verlet ponytail']],
  onSet() { Variant.rebuild('vee'); } };
// Shion's hardware, the clamps on the chest ribbons' ends and the back plates' (v8, the user: "the clamps ... were also gorgeous, but god
// knows where they went"). (v8.1, the user: their lit cores in Vee's own warm-white, her body prints' glow, not crimson): a sleek dark
// gunmetal-obsidian housing, quiet dark gunmetal rails and trim, the core in the jaws and the tip on the collar lit warm-white
const VEE_CLASP = { body: '#1d2029', trim: '#3b404d', core: '#fff3e7', tip: '#fff3e7' };
// Shion's back fall, its shape (sp.cape = [fanX, zBack, tilt]): where each plate's point L metres down its length wants to lie, across the
// back (lat, from its root's own lat out to its fanX: a slim column off the nape, the A-line opening through the shoulder blades, full by
// 17 cm, so even the short outer wings reach theirs) and behind the spine (back: its shingle depth, settling a touch off the back lower down,
// the outer tiers curving in round her shoulder blades as a mantle does). Unscaled metres
const capeLat = (cape, rootLat, L) => lerp(rootLat, -cape[0], sstep(0.02, 0.17, L));
const capeBack = (cape, L) => 0.100 + cape[1] + 0.012 * sstep(0.10, 0.50, L) - 1.0 * cape[0] * cape[0] * sstep(0.02, 0.17, L);
// (v8.2) how far under the occiput, in segments' lengths, a guided back plate's m-th point past it must lie at least (its jump guard): each
// segment allowed to lean ~41° off plumb just off the skull, opening by steps to ~70° by the sixth (lo: the sine of it; ~60° off the ground),
// so even a jump's fall streams the plates off the back of the head in a curve, never folded level at it
const shionCeil = (m, lo = 0.35) => m <= 6 ? 0.75 * m - (0.75 - lo) * 0.1 * m * (m - 1) : 4.5 - (0.75 - lo) * 3 + lo * (m - 6);
// the spheres keeping a front-draping strand outside her body (hairCollide, front): [slot, v up the hip→neck line, ahead (cF), across (cRt), r], metres
const HAIR_FRONT_BODY = [[7, 0.575, 0.061, 0.060, 0.065], [8, 0.575, 0.061, -0.060, 0.065], [9, 0.80, 0.010, 0.070, 0.063], [10, 0.80, 0.010, -0.070, 0.063]];
// The chest supports the broad face of a draped lock. If the lock hangs clear, only the scalp sets its roll.
function chestRibbonSupport(pts, spheres, width, start) {
  let support = 0;
  for (let j = start; j < pts.length; j++) {
    let gap = Infinity;
    for (const [i] of HAIR_FRONT_BODY) {
      const [center, radius] = spheres[i];
      gap = Math.min(gap, center.distanceTo(pts[j]) - radius);
    }
    support += 1 - sstep(1.5 * width, 3 * width, gap);
  }
  return support / (pts.length - start);
}
HAIR.clydeF = (() => { const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r], out = [...HAIR.clyde];
  [-0.36, -0.12, 0.12, 0.36].forEach((x0, i) => out.push({ flow: true, w: 0.25, flat: 0.5, taper: 0.85, seg: 14, path: [C(96, x0, 1.2), C(134, x0 * 0.92, 1.22), C(157, x0 * 0.88, 1.33 + 0.03 * (i % 2)), C(169, x0 * 0.86, 1.56 + 0.06 * (i % 2))] }));
  for (const sd of [1, -1]) out.push({ flow: true, w: 0.23, flat: 0.48, taper: 0.85, seg: 12, path: [C(80, sd * 0.86, 1.16), C(128, sd * 0.84, 1.18), C(156, sd * 0.72, 1.3), C(168, sd * 0.68, 1.5)] });
  return out; })();
// his look B's knot (round 3, 2026-12-03): where it sits and how big it is, in head units (crown +1, chin −1, his face +z): behind and above
// the back of the crown, overhanging it, a fist across. r: its half width, half length along its own axis, half depth; axis: from the
// tuck at its lower back, where the wound hair comes to a point, to where the plume leaves it, up and forward
const CLYDE_B_BUN = { at: [0, 1.0, -1.0], r: [0.48, 0.45, 0.45], axis: [0, 0.80, 0.60] };
// the cap's comb: how far the hair stands off the skull at a direction (th down from the top, ph round from the front), in the head's
// radii. Its strands run along the great circles through the knot's place on the skull, so they converge on it from every side: thirty
// rounded ridges with crisp grooves between, gathered unevenly into eleven broader hanks (so no two strands stand the same), over a
// body of hair a fifteenth of the radius thick, fuller over the crown. hairGeometry lays the cap's edge onto the skin, so the ridges
// die away into a clean hairline
const CLYDE_B_COMB = (th, ph) => { const st = Math.sin(th), x = st * Math.sin(ph), y = Math.cos(th), z = st * Math.cos(ph), be = Math.atan2(x, -0.717 * y - 0.697 * z);
  return 0.062 + 0.03 * y + 0.019 * Math.pow(Math.abs(Math.cos(15 * be)), 0.7) + 0.016 * (0.5 + 0.5 * Math.cos(11 * be + 1.3)) + 0.008 * Math.cos(5 * be - 0.6); };
// his look B's hair (2026-11-23, from the concepts made from the user's Hanzo): drawn tight off the face and the temples up to a knot high on
// the back of the crown (the knot itself a bun and a band: HeroFigure, cB), its end standing up out of it and falling back in a spray of
// points that sway; a loose lock from each temple (ropes). No beard: the concepts have none (the user, 2026-11-23). Paths as the others':
// [angle up from the face (deg), across, radius on the skull]
HAIR.clydeKnot = (() => { const D = Math.PI / 180, out = [];
  // (round 3, 2026-12-03: the scalp's hair was nineteen leaf-shaped bands laid over the cap, each pointed at its root: wherever they began,
  // the hairline was a row of teeth or a fringe of lobes hanging over the forehead. They went. The cap itself is the hair, one sheet from a
  // clean hairline, combed: its strands are ridges that all run to the knot (CLYDE_B_COMB), as the sheet's swept-back hair does from
  // the forehead, the temples and the nape alike)
  // (round 3, 2026-12-03, the hub beside the sheet's four heads: "a fan of straight stiff quills of similar length radiating from a point,
  // no bun". The sheet's hair is gathered into a round knot the size of a fist on the back of the crown (CLYDE_B_BUN, a mesh of its own on
  // the tie: HeroFigure), and its ends burst out of the knot's top and sides as a plume: soft flames, each broad where it leaves the knot,
  // curving over as it goes and tapering to a point, no two the same length or width. A crest stands over the knot, the ones behind it
  // arch back and droop, the longest hang behind the head to the nape's height, and more of it is thrown to his right than his left.
  // Every lock starts inside the knot, so there is no point they all radiate from, and none leaves through the knot's rear face, which
  // stays whole from behind as the sheet's does. Measured in head units (crown +1, chin −1, his left +x, his face +z), as the sheet is;
  // the geometry's own are the head's radius, which HeroFigure draws 0.683 as wide and 0.977 as deep as it is tall)
  const HU = (X, Y, Z) => [X / 0.683, Y - 0.024, Z / 0.977], B = CLYDE_B_BUN.at;
  const dir = (a, sx) => { const n = Math.hypot(sx, 1); return [sx / n, Math.cos(a * D) / n, -Math.sin(a * D) / n]; }, nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const slerp = (p, q, k) => { const c = clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1), th = Math.acos(c), s = Math.sin(th); if (s < 1e-4) return p; const u = Math.sin((1 - k) * th) / s, v = Math.sin(k * th) / s; return [p[0] * u + q[0] * v, p[1] * u + q[1] * v, p[2] * u + q[2] * v]; };
  // a lock: [the way it leaves the knot: angle from up toward the back (deg), throw across; the way its end points: the same two;
  // length, half width, 1: its face in the plane it curves in (broad seen across that plane), 0: its face out of its own curve;
  // the tip's flick back toward the way it left]
  // (the first cut of this round left the knot all round and tapered from a third of the way out: a pineapple's crown of spikes on a ball
  // that could not be seen. Now each keeps its width past half its length before it comes to its point (flame, clumpHair), is a flat
  // ribbon and not a cone, and leaves from the knot's upper half only, arching over it)
  // (and each lock is a clump: its main strand, a shorter one lying beside it and, on the big ones, a third on its other side, parting
  // toward their tips: a forked flame with the strands' lines where they meet, not one smooth leaf)
  // (laid over the sheet's outlines at the same scale (scratch/clyde_fix/headcmp3.py): the plume is not a comet's tail straight back off
  // the knot. Its crest stands over the knot; the body of it is thrown back and to his right; and a good third of it falls behind the
  // head, close to the skull, to the nape's height. Little goes to his left)
  for (const [aE, sE, aG, sG, L, w, face, flick = 0] of [
    // the crest over the knot: the foremost curls forward, the rest lean back and to his right
    [-14, 0.10, -52, 0.25, 0.60, 0.15, 1], [-6, -0.25, 36, -0.95, 1.50, 0.20, 0, 0.14], [2, 0.15, 32, 0.70, 1.22, 0.19, 1, 0.10], [6, 0.25, 56, 0.50, 0.86, 0.18, 1], [8, -0.55, 52, -1.55, 1.68, 0.21, 0, 0.16],
    // up and back, arching over
    [18, -0.30, 86, -0.60, 1.60, 0.22, 1, 0.16], [16, 0.30, 84, 0.50, 1.18, 0.19, 0, 0.10], [24, -0.80, 88, -1.30, 1.56, 0.21, 1, 0.14],
    // back off the knot's top and over, their ends falling behind the head
    [34, -0.15, 132, -0.20, 1.78, 0.23, 1, 0.10], [40, -0.65, 138, -0.60, 1.72, 0.22, 1, 0.14], [40, 0.40, 142, 0.40, 1.30, 0.20, 0, 0.08],
    // down behind the head, either side of the knot, to the nape's height
    [56, -1.00, 180, -0.15, 2.16, 0.21, 1, 0.14], [58, 0.95, 180, 0.15, 1.82, 0.19, 1, 0.12], [70, -1.60, 176, -0.35, 1.62, 0.19, 0, 0.10], [74, 1.60, 176, 0.30, 1.22, 0.18, 0, 0.10],
    // thrown out to his right: long sickles, out and over and down again, the sheet's front view
    [10, -1.10, 104, -2.10, 2.00, 0.22, 1, 0.16], [38, -2.00, 168, -0.90, 2.05, 0.22, 1, 0.12], [56, -2.60, 176, -0.50, 1.70, 0.20, 0, 0.14], [22, -1.00, 112, -1.80, 1.70, 0.20, 0, 0.14],
    // two short ones to his left
    [28, 1.10, 80, 1.50, 0.82, 0.17, 1], [52, 1.60, 140, 1.00, 0.90, 0.17, 0, 0.10],
    // short broad flames round the knot, between the long ones: the plume a mass with a ragged edge, not spokes
    [0, -0.70, 24, -1.20, 0.68, 0.17, 0], [15, 0.70, 56, 0.90, 0.60, 0.16, 1], [35, -1.00, 88, -1.20, 0.78, 0.18, 1], [38, 0.20, 108, 0.20, 0.84, 0.19, 0], [40, -0.30, 104, -0.40, 0.90, 0.19, 0], [-10, 0.40, -34, 0.70, 0.58, 0.15, 0],
  ]) {
    const e = dir(aE, sE), g = dir(aG, sG), cx = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], n = nrm(face ? cx : [e[0] - g[0], e[1] - g[1], e[2] - g[2]]), bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
    const draw = Math.hypot(bn[0] * 0.683, bn[1], bn[2] * 0.977); // (its width as drawn: the head is drawn narrower across than it is tall)
    // [beside the main strand (in its half widths), its length, its width, how far it parts from it at the tip, lifted off it]
    for (const [off, kl, kw, part, lift] of L > 0.9 ? [[0, 1, 1, 0, 0], [0.78, 0.78, 0.72, 0.30, 0.16], [-0.74, 0.60, 0.62, -0.36, 0.30]] : [[0, 1, 1, 0, 0], [0.74, 0.72, 0.70, 0.34, 0.2]]) {
      const N = 8, d0 = 0.16, gg = nrm([g[0] + bn[0] * part, g[1] + bn[1] * part, g[2] + bn[2] * part]), pts = []; let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0; pts.push(HU(X, Y, Z));
      for (let i = 1; i <= N; i++) { const t = i / N, d = slerp(e, gg, sstep(0.04, 0.82, t) - flick * 2.2 * sstep(0.7, 1, t)), st = (L * kl - d0) / N, o = off * w * sstep(0, 0.35, t), l = lift * w * sstep(0, 0.35, t);
        X += d[0] * st; Y += d[1] * st; Z += d[2] * st; pts.push(HU(X + bn[0] * o + n[0] * l, Y + bn[1] * o + n[1] * l, Z + bn[2] * o + n[2] * l)); }
      out.push({ flow: true, flowK: 0.7 * L * kl / 2.16, flame: 2.8, blade: true, w: w * kw * 0.86 / draw, flat: 0.5, seg: 24, sides: 10, rootFade: 0.10, worldPts: pts, up: [n[0] * 0.683, n[1], n[2] * 0.977] });
    }
  }
  return out; })();
const CLYDE_B_HEAD = null; // pure procedural HEAD_SHEET.clydeB + HAIR.clydeKnot
const CLYDE_CHEEK_LOCK = { n: 12, seg: 0.020, r0: 0.0092, bulge: 0.0016, taper: 1.0, flat: 0.6, tip: 0.0007, wrap: true, front: true }; // (round 3: a fifth narrower and the hair's own black: at 23 mm across in a lighter grey it read as a helmet's strap down the side of the face)
// (round 3, 2026-12-03: the sheet's hairline, read off its front and profile close-ups: high and nearly level across the forehead and the
// temples, two thirds of the way from the eyes to the crown, a small peak in the middle; it comes down only in front of the ear, to the
// ear's top, and runs on round the nape as it did. It was a third of the way up, the hair pulled down to the brow: the face read as a
// narrow mask with no forehead)
const CLYDE_B_CAP = (ph) => { const a = Math.abs(wrapAngle(ph)), front = 0.78 + 0.05 * lobe(a, 0.42, 0.3) - 0.07 * lobe(a, 0, 0.24) - 0.10 * sstep(0.7, 1.3, a), k = sstep(1.22, 1.84, a);
  return front * (1 - k) + (0.10 - 0.44 * sstep(1.85, 3.0, a)) * k; };
// the cap under Clyde's clumps: [how far its line comes down, how far it stands off the skull]
const CLYDE_CAP = [(ph) => 0.4 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.38 * lobe(ph, Math.PI, 0.9) + 0.08 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.03 + 0.02 * Math.cos(th)];

// ── the heroes ──
// The torso's shape, bottom (the crotch, v below 0) to the neck (v 1): [v, half-width, front depth, back depth, bust, glutes]
// (metres; the ring an ellipse, a little squarer for Clyde; the bust two lobes either side of the breastbone, the glutes two behind)
const VEE_TORSO = [[-0.24, 0.105, 0.08, 0.095, 0, 0.01], [-0.12, 0.185, 0.098, 0.125, 0, 0.05], [0.0, 0.192, 0.095, 0.118, 0, 0.045], [0.14, 0.158, 0.086, 0.1, 0, 0.015], [0.3, 0.11, 0.072, 0.077, 0, 0], [0.44, 0.118, 0.077, 0.081, 0.022, 0], [0.56, 0.132, 0.083, 0.086, 0.1, 0], [0.66, 0.14, 0.082, 0.086, 0.085, 0], [0.76, 0.146, 0.074, 0.084, 0.02, 0], [0.86, 0.148, 0.064, 0.074, 0, 0], [0.93, 0.128, 0.056, 0.064, 0, 0], [0.975, 0.088, 0.05, 0.054, 0, 0], [1.0, 0.048, 0.042, 0.045, 0, 0]]; // (the shoulders round over to the neck and meet the arms)
// Clyde: athletic, a V from the shoulders to a narrower waist (the user, 2026-10-04: "a little too bulky and wide"; it was 15% wider)
const CLYDE_TORSO = [[-0.24, 0.12, 0.092, 0.104, 0, 0], [-0.08, 0.148, 0.1, 0.11, 0, 0.01], [0.1, 0.138, 0.096, 0.1, 0, 0], [0.28, 0.142, 0.1, 0.098, 0, 0], [0.45, 0.172, 0.112, 0.106, 0, 0], [0.6, 0.214, 0.128, 0.117, 0.022, 0], [0.72, 0.238, 0.126, 0.117, 0.017, 0], [0.82, 0.238, 0.11, 0.11, 0, 0], [0.89, 0.21, 0.096, 0.1, 0, 0], [0.95, 0.165, 0.084, 0.088, 0, 0], [0.985, 0.11, 0.074, 0.076, 0, 0], [1.0, 0.08, 0.07, 0.072, 0, 0]];
// (hipW, 2026-10-06, night, the user: "her ass is still INSANE, it needs to match the rest of her physicuqe, tone her hip down by like at
// least 35%": measured bare, her hips 38 cm across on an 18 cm waist, 2.1 times (image 20's own extreme; a woman's ~1.4, a drawn heroine's
// ~1.6), the side 25 cm deep at the glutes. Her hip joints 2.3 cm in each side, the hips' curve below the waist half as much (VEE_SUIT_W),
// the thighs' tops narrower from the front (suitShape), the glutes 45% less proud (VEE_FORM))
// (Alien X fem sculpt pass 3, 2026-12-01: graceful 13.3 cm shoulder joints, sleek sculpted arm radii 3.9 / 3.3 cm)
BUILD.vee = { hipW: 0.077, hipH: 0.96, torso: 0.5, neck: 0.056, headR: 0.104, ua: 0.28, fa: 0.26, th: 0.48, sh: 0.48, sw: 0.133, blade: 0.98, hilt: 0.26, r: { torsoW: 0.19, torsoD: 0.11, ua: 0.039, fa: 0.033, th: 0.08, sh: 0.058, neck: 0.036 } };
// (2026-11-30, the procedural rebuild: a fuller head (9.8 → 10.4 cm) on a slimmer, shorter neck (7 → 5.6 cm), so the crown stays where it was
// (~1.78 m) and every clip's reach and contact with it; the shoulders 6 mm wider each side, the forearm a millimetre fuller: from the RTX close-ups
// a pin head on a pillar over a narrow shelf)
// (2026-11-30, the femininity pass, the user: "her arms and body proportions are not sleek and pretty, its a little manly": the shoulder
// joints 3.8 cm in each side (16 → 12.2 cm; her outer shoulders ~2 heads across, were ~2.6), the arms' own girth 5 → 3.8 cm at the top and
// 4.3 → 3.2 at the wrist, so the cap and the wrist the sheet's rows don't reach are a woman's too)
// (the 360° pass, 2026-11-30, the user: "her torso and arms ... look kinda alright from one side and then fall apart on the other": the joints
// 12.6 → 14.4 cm out, so the arms hang free of the ribcage front and back, the yoke sloping ~25° onto a lower, rounder cap (domeV, u0A); the
// arms' own girth 4.1 / 3.5 cm to meet BODY_SHEET.vee's round rows)
// Vee's body (Try options → "Vee's body", 2026-10-06; the user: "still looks no where near as sleek as the original design reference").
// Measured off image 20, her thigh and shin are about the reference's length; its legs are longer because it stands on pointed feet
// (a foot's length below the ankle) and its torso is shorter. B: the shins 5 cm longer, the thighs 2, the torso 2 cm shorter (she stands
// 5 cm taller)
// (her heels went the same day, the user: "Her feet flat look better")
// (her legs the longer ones, 2026-10-06: the hips 7 cm higher, the shins 5 cm longer, the thighs 2, the torso 2 cm shorter, nearer image 20;
// settled with her design, the night of 2026-10-06, "Vee as of now is perfected": the option went)
Object.assign(BUILD.vee, { hipH: 1.03, torso: 0.48, th: 0.5, sh: 0.53 });
BUILD.clyde = { hipH: 0.99, torso: 0.6, neck: 0.06, headR: 0.104, ua: 0.32, fa: 0.3, th: 0.49, sh: 0.49, sw: 0.225, blade: 0.98, hilt: 0.26, r: { torsoW: 0.235, torsoD: 0.13, ua: 0.072, fa: 0.058, th: 0.088, sh: 0.064, neck: 0.062 } };
const DRESS = {
  vee: { build: BUILD.vee, torso: VEE_TORSO, round: 2.0, skin: '#e2ae8c', hair: '#121116', ponytail: true, jaw: 0.34, // (hair: a deep matte obsidian, 2026-11-30)
    cloth: { shirt: '#e6d3ad', cami: '#ecdcbb', trousers: '#1c1a22', boots: '#121118', snap: '#c9c3b8', button: '#2a2630' } },
  clyde: { build: BUILD.clyde, torso: CLYDE_TORSO, round: 2.15, skin: '#b07a52', hair: '#17110f', ponytail: false, jaw: 0.12,
    cloth: { henley: '#2a3d60', button: '#d9d2c3', cord: '#0f0f13', joggers: '#18171c', cuff: '#1e1d23', wraps: '#3b3631', shoes: '#55565e', sole: '#a39c93', pocket: '#141318' } },
};

// Clyde's body, as options (CS-208; the user, 2026-10-05: "he doesn't look great... at all... faar too muscular torso? Bizzarely small
// and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design"). A is him as he was
// (a chest 52 cm across on 0.25 m shoulders, a 0.6 m torso, a head ~9 times into his height: tiny on that frame, the jaw barely
// drawn in). B-D: a bigger, longer head (about 7.5 heads tall), a firmer jaw, a torso and arms a person has. Pause → Try options.
// (the sleeves' and legs' scale is against the 10-04 models pass's clothes, merged 2026-10-05)
const CLYDE_BASE_R = { ...BUILD.clyde.r }; // (the rig's radii before the suit body: the base its build.r merges over)
const CLYDE_BODIES = {
  // the suit's (2026-10-06, after the user's Alien X references, RESEARCH): all chest and lats over a narrow waist, a long neck, long
  // arms, a small head drawn to a chin (8.5-9 heads tall: the old complaint was a *round* head, not a small one)
  // (2026-10-06, measured against the reference's silhouette, dev/scenarios/body-match.js: shoulders out to its width, a neck as thick as
  // the head for the trapezius to climb, the elbow down at its 62% and the knee up at its ~30% (long shins), the head ~8 into the height)
  // (round 2: 1.5 cm more from the torso to the neck, the head where it was: read to the reference's true skull top, 0.958 of the drawing
  // under its horns, the shoulder line stood 1.5 cm high; the upper arm 1 cm shorter, so the elbow stays at 63.5%)
  S: { build: { hipH: 1.0, torso: 0.485, neck: 0.165, headR: 0.092, ua: 0.29, fa: 0.28, th: 0.44, sh: 0.56, sw: 0.24, r: { torsoW: 0.24, torsoD: 0.13, ua: 0.07, fa: 0.056, th: 0.08, sh: 0.06, neck: 0.08 } },
    // (own: its rows are the suit's as they stand, crotch to collarbones, sculpted against the reference's silhouette, 2026-10-06, round 1:
    // hips no wider than the waist, 15% of the height against 14%; the lats a sharp V just under the armpits, 15% wide at 63% to 23% at
    // 67%, the chest above held inside the arms; the pecs high and square, their mass at 76-80% over a lower chest that falls back
    // under them. The others' rows go through suitShape's shaping)
    // (round 2, the chest: the ribcage set back 1.2 cm under two pecs whose lower border climbs from 72% of the height at the sternum to
    // 79% at the armpit, the last two columns, torsoXZ: it was one flat plate, a breastplate on a mannequin)
    // (and the side: the shoulder blades 1.4 cm fuller at 72-74%, the lower back and the waist 1 cm in each side, the waist 1.4 times as
    // wide as deep, and the glutes' peak down to 51.5% and fuller; from the side he was a column)
    // (round 3, the judges: from the side the chest was a dome, a bust: now a high square plate, the ribcage 1.5 cm forward under pecs
    // 3.4-3.6 cm proud, their underside a short step, each pec's lower border dying out short of the sternum (rows of 10: mid, midW);
    // the upper chest filled at 78-82%, the shoulder blades' fullness 3% higher and the upper back fuller; the hips' shell a little wider
    // where the thighs leave it, the glutes receding gradually into the thigh with a shallow cleft, no shelf)
    torso: [[-0.26, 0.02, 0.035, 0.05, 0, 0, 0.42, 0.4, 0.8, 0.16], [-0.24, 0.0507, 0.0714, 0.09, 0, 0.01, 0.42, 0.4, 0.8, 0.16], [-0.19, 0.09, 0.092, 0.112, 0, 0.03, 0.42, 0.4, 0.8, 0.16], [-0.14, 0.122, 0.104, 0.122, 0, 0.04, 0.42, 0.4, 0.8, 0.16], [-0.08, 0.134, 0.11, 0.12, 0, 0.03, 0.42, 0.4, 0.8, 0.16], [0, 0.129, 0.102, 0.11, 0, 0.004, 0.42, 0.4, 0.8, 0.16],
      [0.1, 0.126, 0.093, 0.103, 0, 0.0001, 0.42, 0.4, 0.8, 0.16], [0.28, 0.139, 0.096, 0.106, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.33, 0.142, 0.102, 0.113, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.37, 0.165, 0.109, 0.12, 0, 0, 0.3, 0.14, 0.8, 0.16], [0.41, 0.192, 0.115, 0.126, 0, 0, 0.3, 0.14, 0.8, 0.16], [0.46, 0.205, 0.121, 0.13, 0, 0, 0.3, 0.14, 0.8, 0.16],
      // (2026-10-06, night, the user: "why does clyde have middle boobs": each pec was a mound centred ~18° off the sternum, its lower edge
      // low in its middle and rising to the sternum (mid 0 low down): two breasts with a cleavage, and the narrower chest bunched them. Now a
      // man's pec: a plate full to the sternum but for a faint line (mid 0.85), its lower edge lowest by the sternum and climbing out to the
      // armpit (reach 0.35 → 1.4 rad up the rows), 20-25% thinner, the swell in its middle smaller (torsoXZ))
      [0.56, 0.219, 0.123, 0.136, 0, 0, 0.32, 0.16, 0.85, 0.1], [0.6, 0.223, 0.123, 0.139, 0, 0, 0.35, 0.16, 0.85, 0.1], [0.625, 0.2245, 0.1225, 0.14, 0.018, 0, 0.55, 0.18, 0.85, 0.1], [0.65, 0.2275, 0.122, 0.141, 0.026, 0, 0.8, 0.18, 0.85, 0.1], [0.7, 0.2305, 0.121, 0.142, 0.027, 0, 1.05, 0.18, 0.85, 0.1], [0.76, 0.232, 0.119, 0.146, 0.027, 0, 1.25, 0.18, 0.85, 0.1],
      [0.82, 0.2335, 0.117, 0.143, 0.028, 0, 1.35, 0.18, 0.85, 0.1], [0.86, 0.2352, 0.112, 0.137, 0.028, 0, 1.4, 0.18, 0.85, 0.1]], own: true, jaw: 0.45, long: 0.07, chin: 0.2,
    // (round 2: the head's lower half its own shape, squareJaw: the sides straight down to the jaw's corners at 91% of the height, as
    // wide as the neck, then cut in to a chin at 88%, its lowest and most forward point, in front of the throat)
    // (round 3: [.., tilt]: the taper starts at the cheekbones, 80% of the width at 0.62, a long wedge; the jaw's underside climbs toward
    // the ear, squareJaw)
    // (2026-10-06, the user, with the chin line on: "it also highlights how humanly incorrect his chin is": the reference's long wedge to
    // a point read as a beak from the side. Now a man's jaw: wide to its angle under the ear, the underside rising to it, a square
    // chin rounding into it, the lower face shorter (long 0.1, below))
    // (and softer, the same evening, the user: "the jawline on Clyde still looks a bit too extreme": the jaw's angle narrower (the sides
    // 5-10% in from the cheeks down), the ring rounder there (ex), the chin a little less forward and its underside rising less steeply)
    // (2026-10-06, night, the user: "The jaw needs imrpvoement on both characters"; in clay: a boot from the side, the chin jutting with a
    // hard corner under it and the jaw's underside a flat shelf back to the neck; a V from the front. Now a man's chin, broad and a little
    // square, rounding under (the lift eased in behind it, the rows' 7th column), then the jawline climbing to the neck; the jaw's angle
    // wide (0.68 at 0.74) and squarer there (ex 0.9); the lower face a touch shorter (long 0.1 → 0.07); the jaw lab that shaped it went with the old head, 2026-10-19)
    face: [[0.15, 0.99, 0.99, 0.99, 1, 0, 0], [0.25, 0.97, 0.97, 0.97, 1, 0, 0], [0.35, 0.94, 0.94, 0.95, 1, 0, 0], [0.5, 0.88, 0.9, 0.86, 0.96, 0.02, 0], [0.62, 0.8, 0.87, 0.72, 0.92, 0.12, 0], [0.74, 0.68, 0.84, 0.5, 0.9, 0.3, 0.3], [0.84, 0.54, 0.8, 0.3, 0.92, 0.48, 0.6], [0.92, 0.38, 0.75, 0.12, 0.95, 0.55, 1], [0.97, 0.26, 0.66, 0.03, 0.98, 0.6, 1], [1, 0.16, 0.54, 0, 1, 0.66, 1]],
    // (round 2: the yoke and the neck its own data too, rows [dz, half-width, front, back, bust, glutes, reach, edge], dz metres above the
    // neck joint (the neck's rows set 1.5 cm higher when the torso gave the neck 1.5 cm, so they stay with the head):
    // the trapezius climbing the back and sides of the neck, the neck a trapezoid from under the skull, as wide as the jaw, into the head
    // as one surface with the torso, bent onto the head's line above the trapezius: neckBend)
    // (round 3: the throat 3 cm back under the chin, so the chin overhangs it; the trapezius convex and leaving the neck higher, as the
    // reference's rises from just under the jaw's corners)
    // (2026-10-06, evening, the user: "his neck and shoulders are bit too extreme": measured, the neck was 16 cm wide where the jaw (12 cm)
    // meets it, so from the front the head sat on a cone, and 15 cm deep, a hump behind. Now the neck 14 cm wide and 13.5 deep, the
    // trapezius leaving it ~2.5 cm lower, at ~26° where it climbed at 33°, as concave; the shoulders' width where it was)
    yoke: [[-0.05, 0.24, 0.103, 0.131, 0.04, 0, 0.88, 0.14, 0.8, 0.16], [-0.025, 0.2496, 0.095, 0.129, 0.034, 0, 0.9, 0.15, 0.8, 0.16], [0, 0.252, 0.09, 0.127, 0.02, 0, 0.9, 0.16, 0.8, 0.16], [0.02, 0.196, 0.084, 0.125, 0.008, 0, 0.8, 0.2, 0.8, 0.16], [0.038, 0.152, 0.07, 0.121, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.056, 0.112, 0.056, 0.116, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.074, 0.084, 0.046, 0.11, 0, 0, 0.42, 0.4, 0.8, 0.16],
      [0.09, 0.075, 0.04, 0.105, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.107, 0.072, 0.036, 0.1, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.125, 0.071, 0.034, 0.095, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.143, 0.0705, 0.036, 0.091, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.161, 0.07, 0.038, 0.088, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.179, 0.069, 0.04, 0.085, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.197, 0.067, 0.04, 0.081, 0, 0, 0.42, 0.4, 0.8, 0.16], [0.215, 0.062, 0.037, 0.075, 0, 0, 0.42, 0.4, 0.8, 0.16]] },
};
// (his suit body's frame 5% narrower across the shoulders and chest, 2026-10-06, the user: "Clyde also looks incredible from the front,
// his chest/frame feels a little too wide": the shoulder joints, the chest's rows above the waist and the yoke to where it leaves the neck)
// (and narrower again, 2026-10-06, night, the user: "Clyde's frame remains still too wide": measured, his shoulders spanned 37.7% of his
// height, the pair sheet's front view 34%, its back 31.6%; now 13% narrower than the approved body at the shoulders all told, the
// deltoids' caps slimmer at the side below)
{ const S = CLYDE_BODIES.S, K = 0.87; S.build.sw *= K; S.build.r.torsoW *= K; S.build.r.ua *= 0.95; // (the upper arms 5% slimmer: they were the pads' other half)
  // (from the lats up, sstep(0.3, 0.45): faded in from 0.45 to 0.75, the narrowing left the lats their width, wider than the chest above
  // them, and from the front and behind they swelled out beside the biceps, the user: "from front and back he has two fat boobs right next
  // to each of his bicep". Now his half-width climbs steadily from the waist to the armpit: a V)
  S.torso = S.torso.map((r) => { const q = r.slice(); q[1] *= 1 - (1 - K) * sstep(0.3, 0.45, r[0]); return q; });
  S.yoke = S.yoke.map((r) => { const q = r.slice(); q[1] *= lerp(K, 1, sstep(0, 0.06, r[0])); return q; }); }
// his look B's proportions (2026-11-23, beside the concepts: "dev/look-2026-11-23/clydeB_vs_concept.jpg"): a short thick neck (S's is
// 16.5 cm), a fuller head, the shoulders 3 cm further out each side; the build's numbers over S's (the rig's), and CLYDE_B_BULK on the suit's
// measured girths (bulkShape): the chest and shoulders broader, the arms heavier. The legs and the hips as S's
// Athletic Void-Ronin powerhouse proportions (concept_8 / concept_10): keeps approved ~2.12 m stature vs Vee,
// lean sculpted V-taper torso (no swollen barrel chest!) paired with huge powerful muscular deltoids, biceps, forearms & sturdy athletic legs
const CLYDE_B_BUILD = { hipW: 0.114, hipH: 1.15, torso: 0.558, neck: 0.166, headR: 0.106, ua: 0.336, fa: 0.324, th: 0.54, sh: 0.61, sw: 0.212,
  r: { torsoW: 0.220, torsoD: 0.128, ua: 0.094, fa: 0.078, th: 0.106, sh: 0.078, neck: 0.088 } };
const CLYDE_B_SEAT = -0.034;
const CLYDE_B_BULK = { chest: 1.0, arms: 1.02, neck: 1.04, neckTop: 0.0 };
const CLYDE_B_NECK_FWD = 0.0;
const CLYDE_B_DEEP = [0.012, 0.024, 0.012, 0.018]; // (metres added to the torso's depth: the chest's front, the collarbones' over it; the back's, the trapezius' over it: sheetBodyShape)
function applyClydeBody() { // his suit body (S, the only one since the cleanup of 2026-10-07) into the objects everything already holds (BUILD.clyde for the rig, DRESS.clyde for the clothes)
  const v = CLYDE_BODIES.S, isB = Variant.is('cLook', 'B');
  Object.assign(BUILD.clyde, v.build, { r: { ...CLYDE_BASE_R, ...v.build.r } });
  if (isB) Object.assign(BUILD.clyde, CLYDE_B_BUILD, { r: { ...BUILD.clyde.r, ...CLYDE_B_BUILD.r } });
  // Scale S.torso cleanly to athletic lean-muscular depth (no swollen barrel) & tall sloping warrior traps (concept_8)
  DRESS.clyde.torso = isB ? v.torso.map((r) => [r[0], r[1] * (r[0] < 0.35 ? 1.15 : 1.07), r[2] * 1.02, r[3] * 1.02, r[4] * 1.02, r[5] * 1.04, ...r.slice(6)]) : v.torso;
  DRESS.clyde.own = !!v.own; DRESS.clyde.jaw = v.jaw; DRESS.clyde.long = v.long; DRESS.clyde.chin = v.chin || 0; DRESS.clyde.face = v.face || null;
  DRESS.clyde.yoke = isB && v.yoke ? v.yoke.map((r) => {
    // (2026-12-03, in head-units beside concept_8: lifted 1.26 the traps were a cone from the deltoids to the jaw, 0.7 of a head too wide
    // a quarter-head under the chin; the sheet's slope gently to a neck that stands as a column)
    // (same day, the neck 3 cm longer so the deltoids sit a head and a half under the crown as the sheet's do: its trapezius is one straight
    // slope from the deltoid's top to the neck right under the jaw, 1.9 heads across a quarter-head below the chin, and the neck 0.8 of
    // the head wide. S's four trapezius rows carried up that slope, the neck's rows above them)
    const TRAP = { 0.02: [0.034, 0.230], 0.038: [0.066, 0.192], 0.056: [0.094, 0.160], 0.074: [0.118, 0.106], 0.09: [0.138, 0.090] }[r[0]]; // (each row inside the deltoid's top where it crosses it: wider, its corner stood up over the shoulder as a nub)
    if (TRAP) return [TRAP[0], TRAP[1], r[2] * 1.06, r[3] * 1.04, ...r.slice(4)];
    if (r[0] > 0.09) return [0.138 + (r[0] - 0.09) * 0.8, r[1] * 1.40, r[2] * 1.15, r[3] * 1.10, ...r.slice(4)];
    return [r[0], r[1] * 1.06, r[2] * 1.04, r[3] * 1.04, ...r.slice(4)];
  }) : (v.yoke || null);
  DRESS.clyde.armK = v.armK || 1; DRESS.clyde.legK = v.legK || 1;
}
// The heroes' outfits (2026-10-06, CS-208; GDD 16.1, agreed with the user over several rounds; both designs final 2026-10-06/07): full black
// latex-like bodysuits on sleek, attractive bodies; light only in the suits (a core at the lumbar spine, razor-thin streaks from it, two
// shades of white); over them, full black: Vee's flowing trousers, a high ponytail, a thin ribbon at her neck; Clyde's baggy trousers
// wrapped high up the calf, his hands wrapped. (The 10-04 outfits, the suit as tubes and his old bodies went with the cleanup of 2026-10-07.)
applyClydeBody();

// hair, made once: rings from the crown down to a hairline that runs round the head (line(φ): the height it stops at, in head
// radii; φ 0 the front, ±π/2 the sides, π the back), bulked out by vol(θ, φ)
// skull: the head's own surface (skullAt), so the cap lies on it and thins to nothing at the hairline (Clyde's new cuts, 2026-10-06:
// on a round ball over the head's narrower, taller skull, the cap stood proud at the sides and ended in a visor's edge; 0.9% off it,
// clear of the skull's own facets, or the two shimmer where they meet)
// HQ's refit (b409c02, dev/hair-lab.js FIT): the approved cuts fitted lower on the sheet skull, localhost first.
const HAIR_FIT = { vee: { side: 0.34, nape: 0.34, peak: 0.05, temple: 0.04, relief: 0.55, reach: 16, lock: [-0.1, 0.12, 0.9] }, clyde: { side: 0.36, nape: 0.36, peak: 0.04, temple: 0.05, crown: 0.8, sideX: 1.3, reach: 18 }, cap: { NA: 112, NL: 18, edge: 1.006, ease: 0.6 } };
function hairFitLine(who, ph, line) {
  const F = HAIR_FIT[who], d = (1 - Math.cos(ph)) * 0.5;
  return line - F.side * Math.sin(Math.PI * d) - F.nape * d * d - F.peak * lobe(ph, 0, 0.22) + F.temple * (lobe(ph, 0.62, 0.22) + lobe(ph, -0.62, 0.22));
}
function hairFitClumps(who, clumps) {
  const F = HAIR_FIT[who], D = Math.PI / 180;
  return clumps.map((c) => {
    // (free: drawn at its own stand-off, Pass 3's sculpted bangs)
    if (who === 'vee') { const rel = c.free ? 1 : F.relief, path = c.path.map(([a, x, r]) => [a, x, 1 + (r - 1) * rel]), p = path[0]; if (Math.abs(p[1]) > 0.8) p[1] *= 1 + F.reach / 60; else if (p[0] > 2.6) p[0] += (p[0] > path[path.length - 1][0] ? 1 : -1) * F.reach * D; return { ...c, path }; }
    return { ...c, path: c.path.map(([a, x, r], i) => [i === 0 && Math.abs(x) > 0.8 ? a + F.reach * D * 0.5 : (i === 0 && a > 2.2 ? a + F.reach * D : a), Math.abs(x) > 0.8 ? x * F.sideX / 1.1 : x, r]) };
  });
}
function hairGeometry(R, line, vol, skull = null, fit = false, grid = null) { // (grid: [round, down, where the edge begins to ease onto the skin], a finer cap than the style's own: look B's combed ridges need it, and its hair stands off the hairline sooner)
  const NA = grid ? grid[0] : fit ? HAIR_FIT.cap.NA : skull ? 48 : 32, NL = grid ? grid[1] : fit ? HAIR_FIT.cap.NL : skull ? 14 : 10, pos = [], idx = [], uv = [], q = new V3();
  for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
    uv.push(j / NA, i / NL); const ph = (j / NA) * TAU - Math.PI, yl = clamp(line(ph), -0.98, 0.98), thMax = Math.acos(yl), th = (i / NL) * thMax;
    if (skull) { const e = sstep(grid && grid[2] ? grid[2] : fit ? HAIR_FIT.cap.ease : 0.55, 1, th / thMax); skull(th, ph, q).multiplyScalar(lerp(1.009 + vol(th, ph), fit ? HAIR_FIT.cap.edge : 1.004, e)); pos.push(q.x, q.y, q.z); continue; } // (the edge laid onto the skin, eased over its last 45% (tucked under it, the skin broke through it in teeth): standing off it, the fringe's underside read as a hat's brim round the head at 0.7 m, HQ 2026-10-18)
    const r = R * (1 + vol(th, ph)); pos.push(Math.sin(th) * Math.sin(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.cos(ph) * r);
  }
  for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a hand, made once: most of the time it holds a grip, so a fist, a block rounded between a cube and a sphere (an ellipsoid read as
// a blob up close); the thumb is its own small shape
function fistGeometry() {
  const g = new THREE.SphereGeometry(1, 14, 11), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.pow(Math.abs(x) ** 3.2 + Math.abs(y) ** 3.2 + Math.abs(z) ** 3.2, -1 / 3.2); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
// his suit's open hand, made once (2026-10-06, round 2; the judges: the reference's relaxed hands are open, long and flat, the fingers
// together and gently curled, the thumb apart, reaching 38.5% of the height at rest, where a fist ended at 42%): lofts in metres (y along
// the hand from the wrist, x across it, the thumb's side +, z off the palm): the palm from inside the wrist, as wide there as the
// forearm's end, to 8.4 cm across the knuckles; four fingers side by side, the middle reaching 18.5 cm from the wrist, each curling
// toward the palm (34° at its tip); the thumb off the palm's front edge, 28° out. A mitten read as a paddle
function openHandGeometry(curl = 0) { // curl: 0 the approved relaxed hand, 1 a fist, -1 flat (the knife-hand); the same mesh at every curl, so they blend (handShape)
  const pos = [], idx = [];
  // a loft along a centreline from P0 along D0, turned about A (⊥ D0) by curl(s); rows [s, half across (A), half thick (A × d)], N
  // round; its ends closed by fans
  const tube = (rows, P0, D0, A, curl, N) => {
    const base = pos.length / 3, p = P0.slice(), dir = (sv) => { const c = curl(sv), co = Math.cos(c), si = Math.sin(c), k = [A[1] * D0[2] - A[2] * D0[1], A[2] * D0[0] - A[0] * D0[2], A[0] * D0[1] - A[1] * D0[0]]; return [D0[0] * co + k[0] * si, D0[1] * co + k[1] * si, D0[2] * co + k[2] * si]; };
    let sPrev = rows[0][0];
    rows.forEach(([sv, hw, ht], r) => {
      for (let k = 1; k <= 4 && r; k++) { const d = dir(sPrev + (sv - sPrev) * (k - 0.5) / 4); for (let q = 0; q < 3; q++) p[q] += d[q] * (sv - sPrev) / 4; } sPrev = sv;
      const d = dir(sv), T = [A[1] * d[2] - A[2] * d[1], A[2] * d[0] - A[0] * d[2], A[0] * d[1] - A[1] * d[0]];
      for (let j = 0; j < N; j++) { const a = j / N * TAU, c = Math.cos(a), sn = Math.sin(a), u = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * hw, w = Math.sign(sn) * Math.pow(Math.abs(sn), 0.85) * ht; pos.push(p[0] + A[0] * u + T[0] * w, p[1] + A[1] * u + T[1] * w, p[2] + A[2] * u + T[2] * w); }
      if (r) for (let j = 0; j < N; j++) { const a = base + (r - 1) * N + j, b = base + (r - 1) * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
    });
    const R = rows.length, c0 = pos.length / 3; let m = [0, 0, 0]; for (let j = 0; j < N; j++) for (let q = 0; q < 3; q++) m[q] += pos[(base + j) * 3 + q] / N; pos.push(...m);
    m = [0, 0, 0]; for (let j = 0; j < N; j++) for (let q = 0; q < 3; q++) m[q] += pos[(base + (R - 1) * N + j) * 3 + q] / N; pos.push(...m);
    for (let j = 0; j < N; j++) { idx.push(c0, base + (j + 1) % N, base + j); idx.push(c0 + 1, base + (R - 1) * N + j, base + (R - 1) * N + (j + 1) % N); }
  };
  // (round 3, the judges: big and back-on as the reference's, 9.6 cm across the knuckles, the middle fingertip 21 cm from the wrist (k,
  // 1.14 of round 2's), the fingers fanned a little and curled further, the thumb along the hand's edge; its root from inside the forearm
  // to just outside the wrist's end, so the forearm runs on into the back of the hand: flush with it, the rim drew a cuff there)
  const Y = [0, 1, 0], X = [1, 0, 0], k = 1.14;
  tube([[-0.045, 0.026, 0.024], [-0.02, 0.0355, 0.0325], [0, 0.0355, 0.033], [0.015, 0.0385, 0.028], [0.03, 0.042, 0.022], [0.05 * k, 0.0395 * k, 0.016 * k], [0.075 * k, 0.0395 * k, 0.0145 * k], [0.092 * k, 0.038 * k, 0.0128 * k], [0.101 * k, 0.035 * k, 0.0105 * k], [0.107 * k, 0.029 * k, 0.007 * k]], [0, 0, 0], Y, X, () => 0, 14);
  // the fingers: [across, where they leave the palm, length, half width, fan (radians toward the thumb's side)], their backs level with the
  // knuckles' (centred on the palm, they stepped down from it like a shelf), curling toward the palm mostly near the tips
  for (const [x, y0, L, hw, f] of [[0.029, 0.084, 0.088, 0.0095, 0.1], [0.0095, 0.086, 0.1, 0.0098, 0.035], [-0.0095, 0.084, 0.094, 0.0095, -0.035], [-0.028, 0.079, 0.076, 0.0085, -0.1]]) {
    const D = [Math.sin(f), Math.cos(f), 0], Ax = [Math.cos(f), -Math.sin(f), 0];
    tube([[0, hw * k, 0.0095 * k], [0.015 * k, hw * k, 0.0088 * k], [L * k * 0.5, hw * k * 0.9, 0.0078 * k], [L * k * 0.8, hw * k * 0.78, 0.007 * k], [L * k - 0.006, hw * k * 0.6, 0.0058 * k], [L * k, hw * k * 0.2, 0.002 * k]], [x * k, y0 * k, -0.0035 * k], D, Ax, (sv) => { const u = Math.max(0, sv) / (L * k), r = 0.55 * Math.pow(u, 1.6); return curl >= 0 ? lerp(r, 1.45 * Math.min(1, u / 0.12) + 2.9 * u, curl) : lerp(r, 0.04 * u, -curl); }, 10); // (a fist bends at the knuckle, then down the finger into the palm)
  }
  const D0 = [0.26, 0.93, 0.26], l = Math.hypot(...D0); D0.forEach((v, q) => { D0[q] = v / l; }); const A = [D0[1], -D0[0], 0], la = Math.hypot(...A); A.forEach((v, q) => { A[q] = v / la; });
  tube([[0, 0.0125 * k, 0.0115 * k], [0.023 * k, 0.0125 * k, 0.011 * k], [0.046 * k, 0.0112 * k, 0.0102 * k], [0.063 * k, 0.0095 * k, 0.009 * k], [0.074 * k, 0.007 * k, 0.007 * k], [0.08 * k, 0.003 * k, 0.003 * k]], [0.029 * k, 0.012, 0.006], D0, A, (sv) => (curl >= 0 ? lerp(0.25, 1.1, curl) : lerp(0.25, 0.05, -curl)) * sv / (0.08 * k), 12);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// his hand's three shapes, made once (2026-10-08, the user: "his hands are just wide open at all times, either make his hands less detailed
// like Vee or make sure his fingers positioning and bends make sense"): the fingers' bend blended between them per hand, every frame it
// changes: -1 flat (a chop, a slap, a palm), 0 the approved relaxed hand, 1 a fist. What he wants comes from his definition (ent.handPose)
// The restored sprint keeps both hands on their grips when sheathed. A drawn rush has one free lead hand (HQ, 2026-10-25).
// Read only replicated state/velocity/grip: the partner has no local rush timer or VeeMove state.
function veeRushHand(ent, i) {
  const n = ent.net, state = n ? n.st : ent.state, grip = n ? n.vg : ent.vGrip, ground = n ? n.og : ent.onGround;
  return i === 1 && state === 'free' && !!ground && (grip === 2 || grip === 3) && Math.hypot(n ? n.vx || 0 : ent.vx || 0, n ? n.vz || 0 : ent.vz || 0) > MV.SPRINT + 1 && (ent.anim.pose.grip || 0) < 0.25;
}
// A free balancing hand opens in the air and on a slide; the replicated pose also identifies her hair/stretch gestures.
function veeGestureHand(ent, i) {
  const n = ent.net, state = n ? n.st : ent.state, grip = n ? n.vg : ent.vGrip, ground = n ? n.og : ent.onGround, p = ent.anim.pose;
  if (state === 'free' && grip === 1 && p.yR > 0.12 && p.yL > 0.12 && p.grip < 0.25) return true;
  return i === 1 && (grip === 2 || grip === 3) && p.grip < 0.25 && ((state === 'free' && !ground) || state === 'slide');
}
const HAND_SHAPES = {
  make() { if (this.base) return; this.base = openHandGeometry(0); this.flat = openHandGeometry(-1).attributes.position.array; this.fist = openHandGeometry(1).attributes.position.array; this.rest = this.base.attributes.position.array.slice(); },
  blend(g, c) { const P = g.attributes.position, a = P.array, r = this.rest, o = c >= 0 ? this.fist : this.flat, k = Math.abs(c); for (let i = 0; i < a.length; i++) a[i] = r[i] + (o[i] - r[i]) * k; P.needsUpdate = true; g.computeVertexNormals(); },
};
// a static shoe or boot, made once: a lofted sole from the heel (z −) to the toe (z +), its height and width along it; heel: lift
// seal: both ends drawn closed (the suit's foot, 2026-10-06: its open ends read from the side as a slab cut off at the toe and heel)
// a foot in a sock (2026-10-06, the user: "the Alien X female designs essentially just have human shaped sleek fleet without toes. Like
// how beautiful feet would look in perfect socks or latex"; the wedge before it read as "little paper boats" from everywhere but the
// front). Rows along the foot from the back of the heel to the toe's tip, z metres from the ankle joint (which stands on the ground):
// [z, half-width, the top's height, the inner arch's lift, how far the line leans to the big toe's side]. The ring is flat underneath
// (the heel and the ball on the ground, the inner arch raised), round on top; the sides a little square. medial: +1 the right foot, -1
// the left (the big toe's side is toward the body). k scales it (his feet)
// (the instep high at the ankle's front and falling in one curve to the toes, so the shin's front runs into it: lower, they met in a corner)
const SOCK_FOOT = [[-0.058, 0.004, 0.024, 0, 0], [-0.052, 0.015, 0.042, 0, 0], [-0.04, 0.024, 0.06, 0, 0], [-0.024, 0.028, 0.074, 0, 0], [-0.006, 0.029, 0.084, 0, 0],
  [0.012, 0.03, 0.088, 0.002, 0], [0.032, 0.031, 0.077, 0.008, 0.001], [0.06, 0.034, 0.061, 0.013, 0.002], [0.09, 0.038, 0.047, 0.011, 0.002], [0.115, 0.042, 0.036, 0.004, 0.003],
  [0.135, 0.041, 0.03, 0, 0.004], [0.152, 0.037, 0.026, 0, 0.006], [0.166, 0.03, 0.022, 0, 0.008], [0.176, 0.02, 0.018, 0, 0.01], [0.182, 0.008, 0.013, 0, 0.011], [0.184, 0.002, 0.009, 0, 0.011]];
// hers (2026-10-06, evening, the user: "Her heel is also a little too fat, I think it's called Calcaneus"): the heel 1.2 cm shorter behind
// the ankle (it stood 3.6 cm past the Achilles' line, now 2.4) and narrower (5.2 cm across at most, was 5.8), rising more steeply into the
// tendon; the inner arch higher (1.6 cm) and the outer edge lifted too (outer), so from either side the sole is a foot's, not a plank's
const VEE_SOCK = [[-0.046, 0.004, 0.02, 0, 0], [-0.042, 0.012, 0.036, 0, 0], [-0.034, 0.019, 0.052, 0, 0], [-0.022, 0.023, 0.068, 0, 0], [-0.006, 0.026, 0.082, 0, 0],
  [0.012, 0.028, 0.088, 0.002, 0], [0.032, 0.03, 0.077, 0.009, 0.001], [0.06, 0.034, 0.061, 0.016, 0.002], [0.09, 0.038, 0.047, 0.014, 0.002], [0.115, 0.042, 0.036, 0.005, 0.003],
  [0.135, 0.041, 0.03, 0, 0.004], [0.152, 0.037, 0.026, 0, 0.006], [0.166, 0.03, 0.022, 0, 0.008], [0.176, 0.02, 0.018, 0, 0.01], [0.182, 0.008, 0.013, 0, 0.011], [0.184, 0.002, 0.009, 0, 0.011]];
// Vee's stiletto bootie (2026-12-01, veeBoot): sections along the foot [z, half width, bottom, top, the toe's lean toward the big toe], metres
// in the foot's frame. The shaft hugs the shin's end (centred ~1 cm behind the joint), its bottom the heel seat 7.6-8 cm off the floor;
// from there the arch drops to the ball (z ~0.1) and the almond toe runs out flat to a point at 0.212
const VEE_HEEL_ROWS = [
  [-0.050, 0.020, 0.084, 0.140, 0], [-0.045, 0.029, 0.079, 0.150, 0], [-0.036, 0.034, 0.077, 0.155, 0], [-0.022, 0.036, 0.076, 0.158, 0],
  [-0.006, 0.036, 0.075, 0.158, 0], [0.010, 0.035, 0.071, 0.150, 0], [0.026, 0.033, 0.061, 0.124, 0.001], [0.042, 0.032, 0.047, 0.101, 0.002],
  [0.058, 0.032, 0.031, 0.082, 0.003], [0.074, 0.033, 0.016, 0.066, 0.004], [0.090, 0.035, 0.005, 0.053, 0.004], [0.106, 0.036, 0.000, 0.044, 0.004],
  [0.124, 0.035, 0.000, 0.037, 0.004], [0.142, 0.031, 0.000, 0.031, 0.005], [0.160, 0.025, 0.000, 0.025, 0.006], [0.176, 0.018, 0.000, 0.019, 0.007],
  [0.190, 0.011, 0.000, 0.014, 0.008], [0.202, 0.005, 0.000, 0.009, 0.008], [0.212, 0.0012, 0.0005, 0.005, 0.008],
];
// its stiletto: the tip on the floor [z, y], the top inside the seat (y), its radii [top, tip], raked forward (rad: the top further back)
const VEE_HEEL_SPIKE = { tip: [-0.031, 0], top: 0.082, r: [0.0085, 0.0026], rake: 0.07 };
// a lofted shoe: each section a rounded box between its bottom and top (flatter underneath, rounded over the top), widths along the length
// read through a smooth curve (profileAt); lift raises every bottom (the upper standing on its sole), solo the sole itself: a thin plate
// from the bottom up that far, its width k of the upper's. Both ends closed
function heelBootGeometry(rows, medial, lift = 0, solo = 0, k = 1) {
  const S = 24, C = S + 1, pos = [], idx = [], r = [0, 0, 0, 0], N = 56;
  for (let i = 0; i < N; i++) {
    const z = lerp(rows[0][0], rows[rows.length - 1][0], i / (N - 1)); profileAt(rows, z, r);
    const hw = Math.max(0.0006, r[0]) * k, b0 = r[1] + lift, t0 = solo ? r[1] + solo * (0.08 + 0.92 * sstep(rows[0][0], rows[0][0] + 0.03, z)) : Math.max(b0 + 0.002, r[2]), lean = r[3] * medial; // (a sole thins to nothing at its back edge: no end face to catch the eye)
    const yc = b0 + (t0 - b0) * (solo ? 0.5 : 0.38);
    for (let j = 0; j <= S; j++) {
      const a = j / S * TAU, c = Math.cos(a), sn = Math.sin(a);
      const x = hw * Math.sign(c) * Math.pow(Math.abs(c), sn >= 0 ? 0.8 : 0.45) * (sn < 0 && !solo ? 0.94 : 1);
      const y = sn >= 0 ? yc + (t0 - yc) * Math.pow(sn, solo ? 0.5 : 0.75) : yc - (yc - b0) * Math.pow(-sn, solo ? 0.5 : 0.3);
      pos.push(x + lean, y, z);
    }
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < S; j++) { const a = i * C + j, b = i * C + j + 1, c = a + C, d = b + C; idx.push(a, b, c, b, d, c); }
  for (const end of [0, N - 1]) { const centre = pos.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < S; j++) { const a = (end * C + j) * 3; x += pos[a]; y += pos[a + 1]; z += pos[a + 2]; }
    pos.push(x / S, y / S, z / S); for (let j = 0; j < S; j++) { const a = end * C + j, b = end * C + j + 1; if (end) idx.push(centre, a, b); else idx.push(centre, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Faceted hard-surface armored combat boot builder for Clyde (concept_8 bottom-right / concept_10):
// True 30.8 cm tank-proportioned multi-part mecha-combat boot (zero clown-shoe length, zero blobby duck-slipper toe, zero cardboard brick)
function clydeArmorSection(secs, medial = 0, flatFacet = true) {
  // secs: [z, halfWidth, bottom, top, lean, topChamfer, botChamfer]
  const ring = ([z, w, b, t, ln = 0, ct = 0.010, cb = 0.006]) => {
    const x = ln * medial, h = Math.max(0.004, t - b);
    const tC = Math.min(ct, w * 0.48, h * 0.45), bC = Math.min(cb, w * 0.44, h * 0.42);
    const mw = w * 1.02, my = b + h * 0.46;
    return [
      [x + w - tC, t, z], [x + w, t - tC, z], [x + mw, my, z], [x + w, b + bC, z], [x + w - bC, b, z],
      [x - w + bC, b, z], [x - w, b + bC, z], [x - mw, my, z], [x - w, t - tC, z], [x - w + tC, t, z],
    ];
  };
  const R = secs.map(ring), n = R[0].length, P = [];
  const mid = secs.map(([z, , b, t, ln = 0]) => [ln * medial, (b + t) * 0.5, z]);
  const tri = (a, b, d, m) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ox = (a[0] + b[0] + d[0]) / 3 - m[0], oy = (a[1] + b[1] + d[1]) / 3 - m[1], oz = (a[2] + b[2] + d[2]) / 3 - m[2];
    if (nx * ox + ny * oy + nz * oz < 0) P.push(...a, ...d, ...b); else P.push(...a, ...b, ...d);
  };
  for (let s = 0; s < R.length - 1; s++) {
    const m = [(mid[s][0] + mid[s + 1][0]) * 0.5, (mid[s][1] + mid[s + 1][1]) * 0.5, (mid[s][2] + mid[s + 1][2]) * 0.5];
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; tri(R[s][k], R[s + 1][k], R[s][k2], m); tri(R[s + 1][k], R[s + 1][k2], R[s][k2], m); }
  }
  for (const [s, dz] of [[0, -1], [R.length - 1, 1]]) {
    const m = [mid[s][0], mid[s][1], mid[s][2] - dz * 0.05];
    for (let k = 1; k < n - 1; k++) tri(R[s][0], R[s][k], R[s][k + 1], m);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (!flatFacet) g.computeVertexNormals(); else g.computeVertexNormals();
  return g;
}
function sockFootGeometry(medial = 1, k = 1, rows = SOCK_FOOT, outer = 0) { // outer: the outer edge's lift, as a share of the inner arch's
  const S = 20, C = S+1, pos = [], idx = [], r = [0, 0, 0, 0];
  const zs = []; for (let i = 0; i < 46; i++) zs.push(lerp(rows[0][0], rows[rows.length - 1][0], i / 45));
  for (const z of zs) {
    profileAt(rows, z, r); const hw = Math.max(0.0005, r[0]), top = r[1], arch = r[2], lean = r[3] * medial;
    for (let j = 0; j <= S; j++) {
      const a = j / S * TAU, c = Math.cos(a), sn = Math.sin(a), x = hw * Math.sign(c) * Math.pow(Math.abs(c), 0.8);
      // (hers, outer > 0: the side wall stands on the arch's edge, so wall and sole meet; from the sole's edge, the inner side folded in a
      // notch under the arch. His stays as approved)
      const inner = Math.max(0, (x * medial) / hw), side = inner * inner + outer * Math.max(0, -(x * medial) / hw) ** 2, base = 0.004 + (outer ? arch * side : 0);
      const y = sn >= 0 ? base + (top - base) * Math.pow(sn, 0.7) : 0.004 * (1 - Math.pow(-sn, 0.5)) + arch * side * (1 - Math.pow(-sn, 3) * 0.3);
      pos.push((x + lean) * k, y * k, z * k);
    }
  }
  // (one winding for both feet: the rows aren't mirrored, only the arch and the lean. The right foot's was the other way, so it was drawn
  // inside out, found 2026-10-06, evening: from the side you saw through its near wall to the inside of its sole, which faces up and
  // caught the rim, a lit flat line along the ground, "it looks like she's walking with flat feet")
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < S; j++) { const a = i*C+j, b = i*C+(j+1)%S, c = a+C, d = b+C; idx.push(a,b,c,b,d,c); }
  // FB-1178: the old foot stopped at two open rings; the holes read as notches in the toe and heel. Close both ends.
  for(const end of [0,zs.length-1]){const centre=pos.length/3;let x=0,y=0,z=0;for(let j=0;j<S;j++){const a=(end*C+j)*3;x+=pos[a];y+=pos[a+1];z+=pos[a+2];}pos.push(x/S,y/S,z/S);for(let j=0;j<S;j++){const a=end*C+j,b=end*C+(j+1)%S;if(end)idx.push(centre,a,b);else idx.push(centre,b,a);}}
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // castFeet samples the original 46 × 21 grid. Keep that layout; indexed faces weld the seam, its spare column copies the normal.
  const N=g.attributes.normal;for(let i=0;i<zs.length;i++){const a=i*C,b=a+S;N.setXYZ(b,N.getX(a),N.getY(a),N.getZ(a));}return g;
}
// his suit's foot, made once (2026-10-06, round 1 of the Alien X sculpt): a wedge, the reference's: the top one straight line from the
// front of the ankle (high: its height there, ankleZ from the joint) down to a pointed toe, so the shin's front runs on into it; a
// narrow sole, flat; the heel rounded up into the Achilles. (The slipper before it was 8 cm tall and level on top: the shin bent into
// it and it read as a slab from the side.) (Round 2: the top falls steeply off the ankle and flattens toward the toe, cv, so the shin's
// front curves into it rather than meeting it in a corner; the heel a corner under the Achilles, not a block behind it)
// (round 3, the judges: a higher instep with a straight top, the reference's wedge (the concave top's front half was a blade, "a flipper
// on a stick"); fil: of the height at the ankle, how much rises in a fillet just in front of the shin, so the shin's front turns into
// the instep in a curve rather than meeting it in a corner)
function wedgeFootGeometry(len, back, wide, high, ankleZ, heelH, cv = 1, fil = 0) {
  const R = 22, S = 14, pos = [], idx = [];
  for (let i = 0; i < R; i++) {
    const u = i / (R - 1), z = -back + u * len, ua = (ankleZ + back) / len, seal = Math.min(1, 1.3 * Math.sqrt(Math.sin(Math.PI * Math.min(1, u * 1.02)))) || 0;
    // the top: up from the heel's back to the ankle, then straight down to the toe's tip; the width: the heel, the ball, the point
    const h = (u < ua ? lerp(heelH, high, sstep(0, ua, u)) : 0.014 + (high - fil - 0.014) * Math.pow(1 - (u - ua) / (1 - ua), cv) + fil * Math.max(0, 1 - (u - ua) / (1 - ua) / 0.25) ** 2) * Math.min(1, 1.6 * Math.sqrt(Math.sin(Math.PI * Math.min(1, u)))), w = seal * wide * (u < 0.62 ? lerp(0.84, 1, sstep(0.05, 0.62, u)) : lerp(1, 0.12, sstep(0.62, 1, u)));
    for (let j = 0; j <= S; j++) { const a = j / S * TAU, c = Math.cos(a), sn = Math.sin(a); pos.push(c * w * (sn < 0 ? 1 : 1 - 0.25 * sn * sn), sn > 0 ? sn * Math.max(h - 0.006, 0.002) + 0.006 : 0.006 + sn * 0.006, z); }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ── the suits' one skin (2026-10-06, CS-208; pause → Try options → "The suits' skin") ─────────────────────────────────────────────────
// The suit was tubes stuck together at the joints (the torso, each arm and leg, the neck, each lofted through the joints every frame),
// and every problem of the week was where two met: pads at the shoulders, flaps at the hips, a collar at the neck, a step at the hips.
// The references (Alien X, the female Celestialsapien) are one flowing surface. So the suit can be one skin, made once per body (and
// shared by everyone wearing it):
//   THE SAME SHAPE, AS DATA: each part's solid is its loft (the torso's rows, the limbs' girth profiles: sculpt by editing those) in a
//   bind pose with the arms and legs out from the body; the body is their smooth union (a smooth minimum, after Quilez), so every join
//   is rounded by construction, by a radius per junction (SKIN).
//   ONE MESH: the lofts' own rings and columns where a part is alone (each vertex a ray out from its part's axis to the union's
//   surface); the torso's grid opens where a limb takes over (a hole at each shoulder; at the hips its bottom ring parts round each
//   leg, a seam under the crotch) and rings bridge each opening to the limb's first ring: a film spanning the two, carried onto the
//   surface, then whatever still folds over untangled. Wound one way by its topology, and audited (buildSkin's end, the suitSkin check).
//   FRAMES THAT FOLLOW THE BODY MOVE IT: the torso's ride its spine (as the loft's), the neck's its head; each limb's rings ride its
//   parent (the chest's frame at the shoulders, the pelvis's), swung the shortest way from the bind onto where the limb points and
//   carried along its chain (Skin.limbs: the tubes' fixed reference wrung the hips in every somersault). Where parts meet it blends
//   their moves as dual quaternions (Kavan et al. 2007: no joint collapsing or twisting like a sweet wrapper), weighted across the
//   junction's bridge and smoothed over the skin itself (so an armpit never webs to the chest, as a blend by straight-line distance
//   does). A vertex alone on a part follows its ring's frame: there the skin is the loft through that frame. Its normals come from the
//   surface as it lies each frame, as the lofts' did.
// The principles, for any character: one surface, blended by construction, never parts that meet; the shape as data the build reads;
// the motion as frames the surface rides, each limb's turned against its parent only by a swing, never a twist; a bind pose no move
// points a limb away from (a blend of two turns 180° apart has no shortest way); blend weights spread over the surface, not through
// the air; a build that audits itself.
const SKIN = {
  // arms: the bind pose's, [degrees from straight down, degrees from straight ahead toward the side] (the arms high: a skin turned far
  // from its bind folds, and folds on top of a raised shoulder show where folds in a lowered arm's armpit hide; and no move may point
  // an arm straight away from its bind: over every clip and a survey of play, Clyde's lateral bind was reached to within 0.6° of its
  // opposite, the forward one leaves 39°; Vee's lateral one leaves 16°); legs: degrees out from the sides; k: how round each junction is
  // (the smooth union's radius in metres: arm to torso, leg to torso, leg to leg, neck to torso); cut: where the legs part from the
  // torso (v); armU, legU: where a limb's own rings begin (u: past its junction); bridge: rings across a shoulder, a hip; spread: how
  // far a junction's bend reaches into the skin (rounds of smoothing its weights: the upper body, the hips); dome: the top of an arm,
  // a leg rounded off inside the body (metres of u; Vee's thighs end open, which stood out as a shelf at the hip); rows: the torso's
  // rings, the neck's. (2026-10-06, measured over play with the folds counted each frame: her blend 12 rounds over the upper body halved
  // the folds and matched her reference no worse; his arms' rings from 0.2 halved his, where a wider blend widened his neck)
  vee: { arms: [60, 90], legs: 12, k: [0.034, 0.03, 0.015, 0.02], cut: 0.0, armU: 0.15, legU: 0.16, bridge: [4, 12], spread: [12, 20], dome: [0, 0.07], rows: [32, 6] }, // (Alien X fem sculpt: silky rounded shoulder fillet k[0]=0.034; 36 torso rings, 12 across each hip)
  clyde: { arms: [80, 40], legs: 12, k: [0.03, 0.03, 0.015, 0.02], cut: 0.0, armU: 0.2, legU: 0.16, bridge: [4, 6], spread: [8, 20], dome: [0, 0], rows: [29, 6] },
};
// columns round the torso (a multiple of 4: the hips part at its front and back), an arm, a leg (a leg's opening is half the torso's
// ring and the seam under the crotch, so the seam's points are the leg's columns less half the torso's, and the hip's bridge is all quads)
// a body made ahead (the prologue lane, 2026-11-07): while on, a figure's cold head and skin push their making here as steps and hand
// back stand-ins (the figure built is a dry run, thrown away); run() then makes them a few ms at a time, into the caches the real build finds
const DressAhead = { on: false, q: [], push(g) { this.q.push(g); },
  run(ms) { const end = performance.now() + ms; while (this.q.length && performance.now() < end) { if (this.q[0].next().done) this.q.shift(); } return this.q.length; } };
const SKIN_COLS = [32, 18, 24], SKIN_CACHE = new Map();
// (the check sets it: every build then audits itself in full, as the bind's audit)
let SKIN_AUDIT = false;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const putFrame = (F, k, C, X, T, Z) => { const o = k * 12; F[o] = C.x; F[o + 1] = C.y; F[o + 2] = C.z; F[o + 3] = X.x; F[o + 4] = X.y; F[o + 5] = X.z; F[o + 6] = T.x; F[o + 7] = T.y; F[o + 8] = T.z; F[o + 9] = Z.x; F[o + 10] = Z.y; F[o + 11] = Z.z; };
// along frames F (12 a sample: the point, X, T, Z), where p's plane falls: the sample before it and how far on (i, f); clamped at the
// ends, with how far past them (cap, metres; negative inside)
const _brk = { i: 0, f: 0, cap: 0 };
function frameBracket(F, n, px, py, pz) {
  const dot = (k) => (px - F[k * 12]) * F[k * 12 + 6] + (py - F[k * 12 + 1]) * F[k * 12 + 7] + (pz - F[k * 12 + 2]) * F[k * 12 + 8];
  // the sample before p's plane, between i0 and i1, nearest p if several
  const scan = (i0, i1) => {
    let best = -1, bd = 1e9, bf = 0, prev = dot(i0);
    for (let i = i0; i < i1; i++) {
      const o = (i + 1) * 12, next = dot(i + 1);
      if (prev >= 0 && next < 0) { const f = prev / (prev - next), a = i * 12, cx = F[a] + (F[o] - F[a]) * f - px, cy = F[a + 1] + (F[o + 1] - F[a + 1]) * f - py, cz = F[a + 2] + (F[o + 2] - F[a + 2]) * f - pz, d = cx * cx + cy * cy + cz * cz; if (d < bd) { bd = d; best = i; bf = f; } }
      prev = next;
    }
    _brk.i = best; _brk.f = bf; return best;
  };
  // first near where p falls along the line from the first sample to the last (the parts are near straight where the skin is made),
  // then, if its plane isn't there, along the whole part
  const e = (n - 1) * 12, lx = F[e] - F[0], ly = F[e + 1] - F[1], lz = F[e + 2] - F[2], l2 = lx * lx + ly * ly + lz * lz;
  const g = l2 > 1e-9 ? Math.round(((px - F[0]) * lx + (py - F[1]) * ly + (pz - F[2]) * lz) / l2 * (n - 1)) : 0;
  _brk.cap = -1; if (scan(Math.max(0, Math.min(n - 2, g - 3)), Math.max(1, Math.min(n - 1, g + 3))) >= 0 || scan(0, n - 1) >= 0) return _brk;
  const first = dot(0); if (first < 0) { _brk.i = 0; _brk.f = 0; _brk.cap = -first; } else { _brk.i = n - 2; _brk.f = 1; _brk.cap = dot(n - 1); }
  return _brk;
}
// a ring's radii at even angles round it (its own angles rise round it once), from its points in order
function polarRing(ph, rh, n, tab, o, NP) {
  const u = new Float64Array(n + 1), r = new Float64Array(n + 1); u[0] = ph[0]; r[0] = rh[0];
  for (let a = 1; a < n; a++) { let d = ph[a] - ph[a - 1]; if (d < -Math.PI) d += TAU; else if (d > Math.PI) d -= TAU; u[a] = u[a - 1] + d; r[a] = rh[a]; }
  u[n] = u[0] + TAU; r[n] = rh[0];
  for (let m = 0; m < NP; m++) {
    let t = m / NP * TAU; while (t < u[0]) t += TAU; while (t >= u[0] + TAU) t -= TAU;
    let lo = 0, hi = n; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (u[md] <= t) lo = md; else hi = md; }
    tab[o + m] = r[lo] + (r[hi] - r[lo]) * ((t - u[lo]) / ((u[hi] - u[lo]) || 1));
  }
}

// (the prologue lane, 2026-11-07: a body's first skin took 0.3-0.7 s in one go, a freeze at the montage's cuts, HQ: "build the next memory
// ahead ... in small steps (a few ms a frame)". So it is made as steps, a yield between its statements: buildSkin runs them straight
// through, the same numbers as before; DressAhead runs a few a frame)
// ── making the skin (once per body): spec { b (the build), seat (the head's seat on its point), torso: { rows, vTop, round, off, sm,
// v0, v1 }, neck (its girth), arm: { u0, u1, n, r(u, θ) }, leg: { u0, u1, n, r: [right, left] } } ──
function* buildSkinSteps(who, sp) {
  // Six rings spread the shoulder's curvature into the trunk; each hero keeps its own width and bind pose.
  const base = SKIN[who], D = sp.torso.rows.sheetBase ? {...base,k:[who==='clyde'?.042:.034,...base.k.slice(1)],bridge:[6,base.bridge[1]]} : base, b = sp.b, NC = sp.torso.rows.sheetDensity?.[1] || SKIN_COLS[0], NA_ = SKIN_COLS[1], NG = SKIN_COLS[2], NP = 96;
  // the bind pose: the rig's own solve, the arms out from the sides, the legs apart, all else at rest
  const pose = basePose(), La = (b.ua + b.fa) * 0.995, ae = D.arms[0] * Math.PI / 180, az = D.arms[1] * Math.PI / 180, la = D.legs * Math.PI / 180;
  yield;
  Object.assign(pose, { hx: 0, hy: 0, hz: 0, yaw: 0, lean: 0, roll: 0, cYaw: 0, cLean: 0, hdP: 0, hdY: 0, grip: 0, bY: 0, bP: 0, bR: 0, lY: 0, lP: 0, eR: 0, eL: 0, kR: 0, kL: 0, flip: 0, sq: 1, aR: Math.PI / 2, aL: -Math.PI / 2 });
  // (the arms ae from straight down and az from straight ahead toward the side: the hand's target round the neck, as the rig reads it)
  { const fw = La * Math.sin(ae) * Math.cos(az), sd = b.sw + La * Math.sin(ae) * Math.sin(az); pose.rR = pose.rL = Math.hypot(fw, sd); pose.aR = Math.atan2(sd, fw); pose.aL = -pose.aR; pose.yR = pose.yL = -0.05 - La * Math.cos(ae); }
  yield;
  pose.fRx = 0.1 + (b.hipH - 0.04) * Math.tan(la); pose.fLx = -pose.fRx; pose.fRz = pose.fLz = pose.fRy = pose.fLy = 0;
  yield;
  const J = solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose }, scale: 1 }, newJoints());
  yield;
  const Rp = new V3(), Up = new V3(), Lt = pelvisFrame(J, Rp, Up), C = new V3(), T = new V3(), X = new V3(), Z = new V3(), tf = torsoFramer(J, Rp, Up, Lt, C, T, X, Z);
  yield;
  const chain = (pts, rd) => new Chain().set(pts, rd), hu = new V3().subVectors(J.head, J.neck).normalize(), hc = J.head.clone().addScaledVector(hu, sp.seat);
  yield;
  const ch = { armR: chain([J.shR, J.elR, J.haR], 0.05), armL: chain([J.shL, J.elL, J.haL], 0.05), legR: chain([J.hpR, J.knR, J.ftR], 0.07), legL: chain([J.hpL, J.knL, J.ftL], 0.07), neck: chain([J.neck.clone().addScaledVector(hu, -0.04), hc.clone().addScaledVector(hu, -0.03)], 0.01) };
  // the parts: each one's span of params, its frame at a param (into C, X, T, Z, as update() makes it), its ring (local x, z at θ)
  // the limbs' parents here (the chest's frame at the shoulders' height, the pelvis's: [right, up, forward]); each limb's first
  // direction, and its front: the front it would have hanging straight down, swung out with it to the bind (so hanging down, an arm or
  // a leg faces ahead as the tubes' did). Each ring's frame: that front swung the shortest way onto the ring's direction (in the bind
  // the chain is all but straight, so this is the frame Skin.limbs carries along it)
  const vs = 1 - 0.05 / b.torso; tf(vs); const pc = [X.clone(), T.clone(), Z.clone()], pp = [Rp.clone(), Up.clone(), new V3().crossVectors(Up, Rp)], lim = {};
  yield;
  for (const nm of ['armR', 'armL', 'legR', 'legL']) { const P3 = nm[0] === 'a' ? pc : pp, t0 = ch[nm].at(0).t.clone(), X0 = swingTo(P3[1].clone().negate(), t0, P3[2], new V3()); X0.addScaledVector(t0, -t0.dot(X0)).normalize(); lim[nm] = { t0, X0, par: nm[0] === 'a' ? 0 : 1, tL: P3.map((a) => a.dot(t0)), xL: P3.map((a) => a.dot(X0)) }; }
  yield;
  const limbAt = (nm) => { const c = ch[nm], l = lim[nm]; return (u) => { let at; if (u < 0) { at = c.at(0); C.copy(at.p).addScaledVector(at.t, u * c.L); } else { at = c.at(u * c.L); C.copy(at.p); } T.copy(at.t); swingTo(l.t0, T, l.X0, X); X.addScaledVector(T, -T.dot(X)).normalize(); Z.crossVectors(T, X); }; };
  yield;
  const domed = (r, d, u0) => d ? (u, th) => r(u, th) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (u0 + d - u) / d) ** 2)) : r;
  yield;
  const ring = (r) => (u, th, o) => { const q = r(u, th); o[0] = Math.cos(th) * q; o[1] = Math.sin(th) * q; return o; };
  yield;
  const to = sp.torso, A = sp.arm, L = sp.leg;
  yield;
  const parts = [
    { name: 'torso', p0: to.v0, p1: to.v1, n: to.rows.sheetDensity?.[0] || D.rows[0], dn: 96, at: tf, xz: (v, th, o) => torsoXZ(to.rows, to.vTop, to.round, v, th, to.off, to.sm, 1, 1, o), cols: NC, ph: 0 },
    // (the neck's frame faces the face: its 0 is the front, so its columns turn a quarter to meet the torso's, whose 0 is the right; its
    // foot is rounded off inside the torso: cut flat, as wide as the chest there, it stood out round the chest as a collar's ledge)
    { name: 'neck', p0: 0, p1: 1, n: D.rows[1], dn: 16, at: (f) => { const at = ch.neck.at(f * ch.neck.L); C.copy(at.p); T.copy(at.t); limbFrame(T, J.faceF, X, Z); }, xz: (f, th, o) => { const dm = Math.sqrt(Math.max(0.02, 1 - Math.max(0, (0.4 - f) / 0.4) ** 2)) * (sp.neckTaper ? lerp(1, sp.neckTaper, sstep(0.72, 0.95, f)) : 1); if (sp.neckXZ) { sp.neckXZ(f, th, o); o[0] *= dm; o[1] *= dm; return o; } const r = sp.neck * (f < 1 / 3 ? lerp(1.18, 1, f * 3) : 1) * dm; o[0] = Math.cos(th) * r; o[1] = Math.sin(th) * r * 1.05; return o; }, cols: NC, ph: -Math.PI / 2 },
    { name: 'armR', polar: true, p0: A.u0, p1: A.u1, n: A.n, dn: 64, at: limbAt('armR'), xz: ring(domed(A.r[0], D.dome[0], A.u0)), cols: NA_, ph: 0, start: D.armU },
    { name: 'armL', polar: true, p0: A.u0, p1: A.u1, n: A.n, dn: 64, at: limbAt('armL'), xz: ring(domed(A.r[1], D.dome[0], A.u0)), cols: NA_, ph: 0, start: D.armU },
    { name: 'legR', polar: true, p0: L.u0, p1: L.u1, n: L.n, dn: 64, at: limbAt('legR'), xz: ring(domed(L.r[0], D.dome[1], L.u0)), cols: NG, ph: 0, start: D.legU },
    { name: 'legL', polar: true, p0: L.u0, p1: L.u1, n: L.n, dn: 64, at: limbAt('legL'), xz: ring(domed(L.r[1], D.dome[1], L.u0)), cols: NG, ph: 0, start: D.legU },
  ];
  // ── the field: each part's solid (frames at dense samples, its rings as radius tables), their smooth union ──
  const xz = [0, 0], NA = NP * 4, ph = new Float64Array(NA), rh = new Float64Array(NA);
  yield;
  for (const q of parts) {
    const m = q.dn; q.dF = new Float64Array(m * 12); q.tab = new Float64Array(m * NP); q.lo = [1e9, 1e9, 1e9]; q.hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < m; i++) { if (i % 12 === 11) yield;
      const s = lerp(q.p0, q.p1, i / (m - 1)); q.at(s); putFrame(q.dF, i, C, X, T, Z); let rmax = 0;
      // (a limb's ring is its radius at each angle already; the torso's, a squared ellipse with lobes, is resampled to even angles)
      if (q.polar) for (let a = 0; a < NP; a++) { q.xz(s, a / NP * TAU, xz); rmax = Math.max(rmax, q.tab[i * NP + a] = Math.hypot(xz[0], xz[1])); }
      else { for (let a = 0; a < NA; a++) { q.xz(s, a / NA * TAU, xz); ph[a] = Math.atan2(xz[1], xz[0]); rh[a] = Math.hypot(xz[0], xz[1]); rmax = Math.max(rmax, rh[a]); } polarRing(ph, rh, NA, q.tab, i * NP, NP); }
      const e = rmax + 0.08; q.lo[0] = Math.min(q.lo[0], C.x - e); q.lo[1] = Math.min(q.lo[1], C.y - e); q.lo[2] = Math.min(q.lo[2], C.z - e); q.hi[0] = Math.max(q.hi[0], C.x + e); q.hi[1] = Math.max(q.hi[1], C.y + e); q.hi[2] = Math.max(q.hi[2], C.z + e);
    }
  }
  // a part's radius at dense sample i (f on toward the next) and polar angle φ: linear round the ring, Catmull-Rom along the part
  const radAt = (q, i, f, phi) => {
    const u = (phi < 0 ? phi + TAU : phi) / TAU * NP, m0 = Math.floor(u), t = u - m0, m = m0 % NP, m1 = (m + 1) % NP, n = q.dn, tab = q.tab;
    const r = (k) => { const o = (k < 0 ? 0 : k >= n ? n - 1 : k) * NP; return tab[o + m] + (tab[o + m1] - tab[o + m]) * t; };
    const p0 = r(i - 1), p1 = r(i), p2 = r(i + 1), p3 = r(i + 2);
    return 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
  };
  // a part's signed distance at p (metres, below 0 inside)
  const fieldOf = (q, px, py, pz) => {
    if (px < q.lo[0] || py < q.lo[1] || pz < q.lo[2] || px > q.hi[0] || py > q.hi[1] || pz > q.hi[2]) return 1;
    const F = q.dF, k = frameBracket(F, q.dn, px, py, pz), a = k.i * 12, o = a + 12, f = k.f, g = 1 - f, cap = k.cap;
    const dx = px - (F[a] * g + F[o] * f), dy = py - (F[a + 1] * g + F[o + 1] * f), dz = pz - (F[a + 2] * g + F[o + 2] * f);
    const x = dx * (F[a + 3] * g + F[o + 3] * f) + dy * (F[a + 4] * g + F[o + 4] * f) + dz * (F[a + 5] * g + F[o + 5] * f), z = dx * (F[a + 9] * g + F[o + 9] * f) + dy * (F[a + 10] * g + F[o + 10] * f) + dz * (F[a + 11] * g + F[o + 11] * f);
    return Math.max(Math.hypot(x, z) - radAt(q, k.i, f, Math.atan2(z, x)), cap);
  };
  yield;
  const fs = new Float64Array(6), K = D.k;
  yield;
  const fU = (px, py, pz) => { for (let k = 0; k < 6; k++) fs[k] = fieldOf(parts[k], px, py, pz); const f = smin(smin(smin(smin(fs[0], fs[1], K[3]), fs[2], K[0]), fs[3], K[0]), smin(fs[4], fs[5], K[2]), K[1]); return f; };
  // the union's gradient: central differences for the normals; forward, with the value at hand, to step onto the surface
  const grad = (p, out, f0) => { const h = 4e-4; if (f0 === undefined) return out.set(fU(p.x + h, p.y, p.z) - fU(p.x - h, p.y, p.z), fU(p.x, p.y + h, p.z) - fU(p.x, p.y - h, p.z), fU(p.x, p.y, p.z + h) - fU(p.x, p.y, p.z - h)).normalize(); return out.set(fU(p.x + h, p.y, p.z) - f0, fU(p.x, p.y + h, p.z) - f0, fU(p.x, p.y, p.z + h) - f0).normalize(); };
  // out from p (inside the body, or on its surface) along dir to the surface
  const castOut = (p, dir, out) => {
    if (fU(p.x, p.y, p.z) > -2e-5) return out.copy(p);
    let t0 = 0, t1 = 0; for (let t = 0.003; t < 0.32; t += 0.003) if (fU(p.x + dir.x * t, p.y + dir.y * t, p.z + dir.z * t) > 0) { t1 = t; t0 = t - 0.003; break; }
    if (!t1) return out.copy(p);
    for (let it = 0; it < 14; it++) { const tm = (t0 + t1) / 2; if (fU(p.x + dir.x * tm, p.y + dir.y * tm, p.z + dir.z * tm) > 0) t1 = tm; else t0 = tm; }
    return out.copy(p).addScaledVector(dir, (t0 + t1) / 2);
  };
  // a point onto the surface where it is nearest (Newton)
  const _pg = new V3(), project = (p, out) => { out.copy(p); for (let it = 0; it < 8; it++) { const f = fU(out.x, out.y, out.z); if (Math.abs(f) < 2e-5) break; grad(out, _pg, f); out.addScaledVector(_pg, -f); } return out; };
  // ── the skinning rows: each part's rings, their frames in the bind pose ──
  let nS = 0; for (const q of parts) { q.k0 = nS; nS += q.n; q.rp = new Float64Array(q.n); for (let i = 0; i < q.n; i++) q.rp[i] = lerp(q.p0, q.p1, i / (q.n - 1)); }
  // the torso's rings, though, evenly spaced along its steepest meridian, not in height: where its side runs steeply in (the tops of
  // the shoulders, nearly flat) even rings jumped from the shoulder to the neck in one step, and the shoulder's opening with them
  { const q = parts[0], m = q.dn, sl = new Float64Array(m); for (let i = 1; i < m; i++) { const a = (i - 1) * 12, o = i * 12; let ds = 0; const dc = Math.hypot(q.dF[o] - q.dF[a], q.dF[o + 1] - q.dF[a + 1], q.dF[o + 2] - q.dF[a + 2]); for (let k = 0; k < NP; k++) ds = Math.max(ds, Math.hypot(dc, q.tab[i * NP + k] - q.tab[(i - 1) * NP + k])); sl[i] = sl[i - 1] + ds; }
    for (let r = 0, i = 0; r < q.n; r++) { const t = sl[m - 1] * r / (q.n - 1); while (i < m - 2 && sl[i + 1] < t) i++; q.rp[r] = lerp(q.p0, q.p1, (i + (t - sl[i]) / ((sl[i + 1] - sl[i]) || 1)) / (m - 1)); } }
  yield;
  const F0 = new Float64Array(nS * 12); for (const q of parts) { q.F0 = new Float64Array(q.n * 12); for (let i = 0; i < q.n; i++) { q.at(q.rp[i]); putFrame(F0, q.k0 + i, C, X, T, Z); putFrame(q.F0, i, C, X, T, Z); } }
  // ── the vertices ──
  const PX = [], PY = [], PZ = [], Wt = [], GP = [], GR = [], FR = [], idx = [], p = new V3(), dir = new V3(), out = new V3();
  yield;
  const addV = (v, w, gp = -1, gr = -1, fr = 0) => { PX.push(v.x); PY.push(v.y); PZ.push(v.z); for (let k = 0; k < 6; k++) Wt.push(w[k] || 0); GP.push(gp); GR.push(gr); FR.push(fr); return PX.length - 1; };
  yield;
  const posOf = (i, o) => o.set(PX[i], PY[i], PZ[i]);
  yield;
  const onGrid = (pi, i, j, w) => { const q = parts[pi], s = q.rp[i]; q.at(s); q.xz(s, j / q.cols * TAU + q.ph, xz); p.copy(C).addScaledVector(X, xz[0]).addScaledVector(Z, xz[1]); dir.copy(p).sub(C).normalize(); castOut(p, dir, out); return addV(out, w, pi, i); };
  yield;
  const quad = (a, b2, c, d) => { idx.push(a, b2, c, b2, d, c); };
  // the torso's tube, on up the neck: its rings from the cut, then the neck's above the torso's top
  const to0 = parts[0], nk = parts[1]; let iCut = 0; for (let i = 0; i < to0.n; i++) if (Math.abs(to0.rp[i] - D.cut) < Math.abs(to0.rp[iCut] - D.cut)) iCut = i;
  yield;
  const tubeRows = []; for (let i = iCut; i < to0.n; i++) tubeRows.push([0, i]);
  yield;
  { const top = (to0.n - 1) * 12; for (let i = 0; i < nk.n; i++) { const o = i * 12; if ((nk.F0[o] - F0[top]) * hu.x + (nk.F0[o + 1] - F0[top + 1]) * hu.y + (nk.F0[o + 2] - F0[top + 2]) * hu.z > 0.015) tubeRows.push([1, i]); } }
  yield;
  const tube = tubeRows.map(([pi, i]) => { const w = [0, 0, 0, 0, 0, 0]; if (pi === 1) w[1] = 1; else { const v = to0.rp[i], nw = to.v1 > 1 ? sstep(1.0, to.v1, v) : 0; w[0] = 1 - nw; w[1] = nw; } return Array.from({ length: NC }, (_, j) => onGrid(pi, i, j, w)); });
  // each limb's own rings, from where it's past its junction
  const limbs = {}; for (let pi = 2; pi < 6; pi++) { const q = parts[pi]; let i0 = 0; for (let i = 0; i < q.n; i++) if (Math.abs(q.rp[i] - q.start) < Math.abs(q.rp[i0] - q.start)) i0 = i; const w = [0, 0, 0, 0, 0, 0]; w[pi] = 1; limbs[q.name] = { i0, ids: [] }; for (let i = i0; i < q.n; i++) limbs[q.name].ids.push(Array.from({ length: q.cols }, (_, j) => onGrid(pi, i, j, w))); }
  // the shoulders' holes: the torso's vertices the arm's surface owns (nearer the arm's solid than the torso's), as a box of rows and
  // columns round the side (its border stays: the opening's rim), clear of the cut and of the neck
  const hole = (pi, mid) => {
    let rlo = 1e9, rhi = -1, clo = 1e9, chi = -1;
    for (let r = 1; r < tubeRows.length; r++) { if (tubeRows[r][0] !== 0) continue; for (let j = 0; j < NC; j++) { const v = tube[r][j]; fU(PX[v], PY[v], PZ[v]); let own = 0; for (let k = 1; k < 6; k++) if (fs[k] < fs[own]) own = k; if (own !== pi) continue; const c = ((j - mid + NC * 1.5) % NC) - NC / 2; rlo = Math.min(rlo, r); rhi = Math.max(rhi, r); clo = Math.min(clo, c); chi = Math.max(chi, c); } }
    // (up to the torso's last two rings: the deltoid's cap can rise past the neck joint's height, and a ring kept across it stood out
    // as a shelf; nothing owned: a small opening where the arm meets the side)
    let topR = 0; for (let r = 0; r < tubeRows.length; r++) if (tubeRows[r][0] === 0) topR = r;
    if (rhi < 0) { rlo = rhi = Math.max(2, topR - 6); clo = chi = 0; }
    rlo = Math.max(rlo, 2); rhi = Math.min(rhi, topR - 2); clo = Math.max(clo, -NC / 4 + 2); chi = Math.min(chi, NC / 4 - 2);
    return { rlo, rhi, clo, chi, mid };
  };
  yield;
  const holes = [hole(2, 0), hole(3, NC / 2)];
  // the quad at row r, column j touches an opening
  const inHole = (r, j) => holes.some((h) => { const c = ((j - h.mid + NC * 1.5) % NC) - NC / 2; return r >= h.rlo - 1 && r <= h.rhi && c >= h.clo - 1 && c <= h.chi; });
  yield;
  for (let r = 0; r < tube.length - 1; r++) for (let j = 0; j < NC; j++) if (!inHole(r, j)) quad(tube[r][j], tube[r][(j + 1) % NC], tube[r + 1][j], tube[r + 1][(j + 1) % NC]);
  yield;
  for (const nm in limbs) { const g = limbs[nm].ids, nc = g[0].length; for (let i = 0; i < g.length - 1; i++) for (let j = 0; j < nc; j++) quad(g[i][j], g[i][(j + 1) % nc], g[i + 1][j], g[i + 1][(j + 1) % nc]); }
  // ── bridges: from an opening (loop A) to a limb's first ring (B), rings between them on the union's surface ──
  const dist = (a, c) => Math.hypot(PX[c] - PX[a], PY[c] - PY[a], PZ[c] - PZ[a]);
  // a strip of triangles between two closed loops the same way round, from their closest pair: the strip of least total edge length
  // (Fuchs, Kedem & Uselton 1977, by dynamic programming; a greedy shorter-diagonal walk fanned one vertex across a whole opening)
  const zipper = (Aa, Bb) => {
    const na = Aa.length, nb = Bb.length, W1 = nb + 1; let i0 = 0, j0 = 0, bd = 1e9; for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const d = dist(Aa[i], Bb[j]); if (d < bd) { bd = d; i0 = i; j0 = j; } }
    const A_ = (k) => Aa[(i0 + k) % na], B_ = (k) => Bb[(j0 + k) % nb], cost = new Float64Array((na + 1) * W1).fill(Infinity), from = new Uint8Array((na + 1) * W1); cost[0] = 0;
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) {
      const o = i * W1 + j;
      if (i > 0) { const c = cost[o - W1] + dist(A_(i - 1), A_(i)) + dist(A_(i), B_(j)) + dist(B_(j), A_(i - 1)); if (c < cost[o]) { cost[o] = c; from[o] = 1; } }
      if (j > 0) { const c = cost[o - 1] + dist(A_(i), B_(j - 1)) + dist(B_(j - 1), B_(j)) + dist(B_(j), A_(i)); if (c < cost[o]) { cost[o] = c; from[o] = 2; } }
    }
    for (let i = na, j = nb; i || j;) { if (from[i * W1 + j] === 1) { idx.push(A_(i - 1), B_(j), A_(i)); i--; } else { idx.push(A_(i), B_(j - 1), B_(j)); j--; } }
  };
  // (2026-10-06, after the critic: each ring was the straight blend between the two loops put on the surface at its nearest point; over
  // a shoulder's top that took the chord through the body and landed past the opening, and with the opening's few points zipped to the
  // ring's many, the strip folded over itself, in Vee's bind and in a sculpt's ordinary edits: a glute, a width, the shoulders.) The
  // rings between take the opening's count of points, quads from the opening out, the last ring zipped to the limb's (where both are
  // rounds of a tube, a zip is clean); where they lie is settled below, as a film spanning the two loops, then put on the surface
  const bridge = (Aa, Bb, nK, pT, pL) => {
    const a = new V3(), c = new V3(), e = new V3(), tg = new V3();
    // the two loops the same way round: their area vectors (each about its own centre) agree (a winding round the joint's axis was
    // unreliable where the joint sits near the opening's plane: a ring ran backwards and fanned across it)
    const area = (ids) => { const m = new V3(), A2 = new V3(); for (const i of ids) m.add(posOf(i, a)); m.divideScalar(ids.length); for (let i = 0; i < ids.length; i++) { posOf(ids[i], a).sub(m); posOf(ids[(i + 1) % ids.length], c).sub(m); A2.add(e.crossVectors(a, c)); } return A2; };
    if (area(Aa).dot(area(Bb)) < 0) Aa = Aa.slice().reverse();
    const na = Aa.length, nb = Bb.length, same = na === nb, sA = [0], sB = [0];
    for (let i = 0; i < na; i++) sA.push(sA[i] + dist(Aa[i], Aa[(i + 1) % na])); for (let i = 0; i < nb; i++) sB.push(sB[i] + dist(Bb[i], Bb[(i + 1) % nb]));
    // where on the limb's ring each point of the opening goes: the same share of the way round (turned by the offset that brings the
    // two closest); with as many points on each, point to point
    const onB = (f, o) => { const t = (((f % 1) + 1) % 1) * sB[nb]; let i = 0; while (i < nb - 1 && sB[i + 1] < t) i++; posOf(Bb[i], o); return o.lerp(posOf(Bb[(i + 1) % nb], c), (t - sB[i]) / ((sB[i + 1] - sB[i]) || 1)); };
    const NO = same ? nb : 72, tgtOf = (i, off, o) => same ? posOf(Bb[(i + off) % nb], o) : onB(sA[i] / sA[na] + off / NO, o);
    let best = 0, bc = 1e9; for (let off = 0; off < NO; off++) { let cost = 0; for (let i = 0; i < na; i++) cost += posOf(Aa[i], a).distanceToSquared(tgtOf(i, off, e)); if (cost < bc) { bc = cost; best = off; } }
    const loops = []; for (let k = 1; k < nK; k++) loops.push([]);
    for (let i = 0; i < na; i++) { tgtOf(i, best, tg); posOf(Aa[i], a); for (let k = 1; k < nK; k++) { e.copy(a).lerp(tg, k / nK); const w = [0, 0, 0, 0, 0, 0]; w[pT] = 1 - k / nK; w[pL] = k / nK; loops[k - 1].push(addV(e, w, -1, -1, 1)); } }
    for (let m = 0; m < na; m++) quad(Aa[m], Aa[(m + 1) % na], loops[0][m], loops[0][(m + 1) % na]);
    for (let k = 0; k < loops.length - 1; k++) for (let m = 0; m < na; m++) quad(loops[k][m], loops[k][(m + 1) % na], loops[k + 1][m], loops[k + 1][(m + 1) % na]);
    const last = loops[loops.length - 1]; if (same) for (let m = 0; m < nb; m++) quad(last[m], last[(m + 1) % nb], Bb[(m + best) % nb], Bb[(m + 1 + best) % nb]); else zipper(last, Bb);
  };
  // the shoulders: the opening's rim, round the box
  holes.forEach((h, s2) => {
    const pi = 2 + s2, rim = [], col = (c) => (h.mid + c + NC) % NC;
    for (let c = h.clo - 1; c <= h.chi + 1; c++) rim.push(tube[h.rlo - 1][col(c)]);
    for (let r = h.rlo; r <= h.rhi + 1; r++) rim.push(tube[r][col(h.chi + 1)]);
    for (let c = h.chi; c >= h.clo - 1; c--) rim.push(tube[h.rhi + 1][col(c)]);
    for (let r = h.rhi; r >= h.rlo; r--) rim.push(tube[r][col(h.clo - 1)]);
    bridge(rim, limbs[parts[pi].name].ids[0], D.bridge[0], 0, pi);
  });
  // the hips: the cut ring parts at its front and back, a seam runs under the crotch between, and each half and the seam bridge to a leg
  { const cutR = tube[0], q = parts[0]; q.at(q.rp[iCut]); const cc = C.clone(), tz = Z.clone(), tt = T.clone(), seam = [];
    const ns = NG - NC / 2 - 1; for (let m = 1; m <= ns; m++) { const ps = Math.PI * m / (ns + 1); dir.copy(tz).multiplyScalar(Math.cos(ps)).addScaledVector(tt, -Math.sin(ps)).normalize(); castOut(cc, dir, out); seam.push(addV(out, [1, 0, 0, 0, 0, 0])); }
    const right = [], left = []; for (let j = NC * 3 / 4; j <= NC + NC / 4; j++) right.push(cutR[j % NC]); right.push(...seam);
    for (let j = NC / 4; j <= NC * 3 / 4; j++) left.push(cutR[j]); left.push(...seam.slice().reverse());
    bridge(right, limbs.legR.ids[0], D.bridge[1], 0, 4); bridge(left, limbs.legL.ids[0], D.bridge[1], 0, 5);
  }
  yield;
  const nV = PX.length, nb2 = Array.from({ length: nV }, () => new Set());
  yield;
  for (let t = 0; t < idx.length; t += 3) { if (t % 6000 === 5997) yield; const a = idx[t], c = idx[t + 1], e = idx[t + 2]; nb2[a].add(c).add(e); nb2[c].add(a).add(e); nb2[e].add(a).add(c); }
  // ── the triangles all wound one way, by their neighbours (each edge once each way: a closed surface's two sides, by its topology),
  // then turned to face out where most do. (Each turned out by itself, by the gradient, a fold in the surface stayed hidden: the
  // triangle turned over to face out, and its edges ran the same way as its neighbours') ──
  { const nT = idx.length / 3, E = new Map(), seen = new Uint8Array(nT), key = (a, b) => a < b ? a * 1048576 + b : b * 1048576 + a;
    for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const ek = key(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]), l = E.get(ek); if (l) l.push(t); else E.set(ek, [t]); }
    const dirOf = (t, a, b) => { for (let k = 0; k < 3; k++) if (idx[t * 3 + k] === a && idx[t * 3 + (k + 1) % 3] === b) return 1; return -1; };
    for (let t0 = 0; t0 < nT; t0++) { if (seen[t0]) continue; seen[t0] = 1; const st = [t0];
      while (st.length) { const t = st.pop(); for (let k = 0; k < 3; k++) { const a = idx[t * 3 + k], b = idx[t * 3 + (k + 1) % 3]; for (const u of E.get(key(a, b))) { if (seen[u]) continue; seen[u] = 1; if (dirOf(u, a, b) === 1) { const q = u * 3; [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]]; } st.push(u); } } } }
    let agree = 0; const g1 = new V3(); for (let t = 0; t < nT; t++) { const a = idx[t * 3], c = idx[t * 3 + 1], e = idx[t * 3 + 2]; if (GP[a] !== 0) continue; posOf(a, p).add(posOf(c, dir)).add(posOf(e, out)).divideScalar(3); grad(p, g1); posOf(c, dir).sub(posOf(a, p)); posOf(e, out).sub(p); agree += Math.sign(dir.cross(out).dot(g1)); if (Math.abs(agree) > 60) break; }
    if (agree < 0) for (let t = 0; t < nT; t++) { const q = t * 3; [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]]; } }
  // ── where the bridges' rings lie: first a film spanning each opening and its limb's ring (each point to its neighbours' mean, off the
  // surface: a Tutte embedding of the strip, which doesn't fold), then each point carried onto the surface along the film's normal
  // there (the film lies close under the junction's fillet, or just over a hollow, so its normals don't cross before they reach it).
  // Where a triangle still folds over (its normal, as wound, against the surface's at its corners: 41 of 45 builds had some, up to
  // 24, mostly at a shoulder's crease), its quad split the other way, its points relaxed on the surface with their neighbours, and
  // what still folds untangled point by point. Over every body and 40 sculpting and tuning edits, none left (2026-10-06); the check
  // (dev/checks.js, suitSkin) builds the bodies and eight edits each run ──
  const nrm = (t, o) => { const a = idx[t * 3], c = idx[t * 3 + 1], e = idx[t * 3 + 2]; dir.set(PX[c] - PX[a], PY[c] - PY[a], PZ[c] - PZ[a]); out.set(PX[e] - PX[a], PY[e] - PY[a], PZ[e] - PZ[a]); return o.crossVectors(dir, out); };
  yield;
  const free = []; for (let v = 0; v < nV; v++) if (FR[v]) free.push(v);
  yield;
  for (let it = 0; it < 80; it++) { if (it % 3 === 2) yield; for (const v of free) { let x = 0, y = 0, z = 0; for (const u of nb2[v]) { x += PX[u]; y += PY[u]; z += PZ[u]; } const k = 1 / nb2[v].size; PX[v] = x * k; PY[v] = y * k; PZ[v] = z * k; } }
  yield;
  { const FN = new Float64Array(nV * 3), fn0 = new V3(), q = new V3(), gq = new V3();
    for (let t = 0; t < idx.length / 3; t++) { nrm(t, fn0); for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (!FR[v]) continue; FN[v * 3] += fn0.x; FN[v * 3 + 1] += fn0.y; FN[v * 3 + 2] += fn0.z; } }
    let nf = 0; for (const v of free) { if (++nf % 15 === 0) yield;
      // (both ways along it, the first crossing each way; the one whose surface faces the way the film does, the nearer if both: the
      // nearer alone could be the far wall of a crease, between an arm held forward and the chest)
      posOf(v, p); dir.set(FN[v * 3], FN[v * 3 + 1], FN[v * 3 + 2]).normalize(); const f0 = fU(p.x, p.y, p.z); let best = null, bs = -1e9;
      for (const sg of [1, -1]) {
        let t0 = 0, t1 = 0; for (let t = 0.002; t < 0.15; t += 0.002) { q.copy(p).addScaledVector(dir, sg * t); if ((fU(q.x, q.y, q.z) < 0) !== (f0 < 0)) { t1 = t; t0 = t - 0.002; break; } }
        if (!t1) continue; for (let it = 0; it < 12; it++) { const tm = (t0 + t1) / 2; q.copy(p).addScaledVector(dir, sg * tm); if ((fU(q.x, q.y, q.z) < 0) === (f0 < 0)) t0 = tm; else t1 = tm; }
        q.copy(p).addScaledVector(dir, sg * (t0 + t1) / 2); grad(q, gq); const sc = gq.dot(dir) - (t0 + t1) * 4; if (sc > bs) { bs = sc; best = q.clone(); }
      }
      if (!best || bs < 0) { project(p, q); best = q; }
      PX[v] = best.x; PY[v] = best.y; PZ[v] = best.z;
    } }
  // (each vertex's surface normal, kept, and made again where a vertex moves)
  const GN = new Float64Array(nV * 3), gOf = (v) => { posOf(v, dir); grad(dir, gn); GN[v * 3] = gn.x; GN[v * 3 + 1] = gn.y; GN[v * 3 + 2] = gn.z; }, fn = new V3(), gn = new V3();
  yield;
  const relax = (vs, n) => { for (let it = 0; it < n; it++) for (const v of vs) { p.set(0, 0, 0); for (const u of nb2[v]) p.add(posOf(u, dir)); p.divideScalar(nb2[v].size); project(p, out); PX[v] = out.x; PY[v] = out.y; PZ[v] = out.z; } for (const v of vs) gOf(v); };
  yield;
  for (let v = 0; v < nV; v++) { if (v % 800 === 799) yield; gOf(v); }
  // (a triangle a, b, c faces out: against its corners' normals; centre: also against the surface's normal at its middle, put on the
  // surface, where a big triangle across a crease can face aside while its corners agree)
  // (the surface's normal near a point: one Newton step onto it, the gradient there, by forward differences: eight field samples)
  const surfN = (q, o) => { let f = fU(q.x, q.y, q.z); grad(q, o, f); q.addScaledVector(o, -f); f = fU(q.x, q.y, q.z); return grad(q, o, f); };
  yield;
  const cq0 = new V3(), cg0 = new V3(), faces = (a, b, c, centre) => {
    dir.set(PX[b] - PX[a], PY[b] - PY[a], PZ[b] - PZ[a]); out.set(PX[c] - PX[a], PY[c] - PY[a], PZ[c] - PZ[a]); fn.crossVectors(dir, out);
    if (fn.x * (GN[a * 3] + GN[b * 3] + GN[c * 3]) + fn.y * (GN[a * 3 + 1] + GN[b * 3 + 1] + GN[c * 3 + 1]) + fn.z * (GN[a * 3 + 2] + GN[b * 3 + 2] + GN[c * 3 + 2]) <= 0) return false;
    if (!centre || !(FR[a] || FR[b] || FR[c])) return true;
    cq0.set((PX[a] + PX[b] + PX[c]) / 3, (PY[a] + PY[b] + PY[c]) / 3, (PZ[a] + PZ[b] + PZ[c]) / 3); surfN(cq0, cg0); return fn.dot(cg0) > 0;
  };
  yield;
  const folded = (centre) => { const bad = []; for (let t = 0; t < idx.length / 3; t++) if (!faces(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2], centre)) bad.push(t); return bad; };
  // (a folded triangle whose quad was split along the wrong diagonal: split along the other, where both halves then face out)
  const flips = (list, centre) => {
    const E = new Map(), key = (a, b) => a < b ? a * 1048576 + b : b * 1048576 + a, okT = (a, b, c) => faces(a, b, c, centre);
    for (let t = 0; t < idx.length / 3; t++) for (let k = 0; k < 3; k++) { const ek = key(idx[t * 3 + k], idx[t * 3 + (k + 1) % 3]), l = E.get(ek); if (l) l.push(t); else E.set(ek, [t]); }
    let n = 0;
    for (const t of list) for (let k = 0; k < 3; k++) {
      const a = idx[t * 3 + k], b = idx[t * 3 + (k + 1) % 3], ct = idx[t * 3 + (k + 2) % 3], l = E.get(key(a, b)); if (!l || l.length !== 2) continue;
      const u = l[0] === t ? l[1] : l[0]; let cu = -1; for (let j = 0; j < 3; j++) { const w2 = idx[u * 3 + j]; if (w2 !== a && w2 !== b) cu = w2; }
      if (cu < 0 || E.has(key(ct, cu)) || !okT(a, cu, ct) || !okT(cu, b, ct)) continue;
      idx[t * 3] = a; idx[t * 3 + 1] = cu; idx[t * 3 + 2] = ct; idx[u * 3] = cu; idx[u * 3 + 1] = b; idx[u * 3 + 2] = ct; n++;
      // (the edges kept in step: a-b gone, ct-cu new, b-ct now u's, a-cu now t's)
      E.delete(key(a, b)); E.set(key(ct, cu), [t, u]); const bc = E.get(key(b, ct)), ac = E.get(key(a, cu)); bc[bc.indexOf(t)] = u; ac[ac.indexOf(u)] = t; break;
    }
    if (n) { for (const sV of nb2) sV.clear(); for (let t = 0; t < idx.length; t += 3) { const a = idx[t], c = idx[t + 1], e = idx[t + 2]; nb2[a].add(c).add(e); nb2[c].add(a).add(e); nb2[e].add(a).add(c); } }
    return n;
  };
  yield;
  let bad = folded();
  yield;
  for (let round = 0; round < 8 && bad.length; round++) { yield; if (flips(bad)) { yield; bad = folded(); if (!bad.length) break; } yield; const near = new Set(); for (const t of bad) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; for (const u of [v, ...nb2[v]]) { if (FR[u]) near.add(u); for (const w2 of nb2[u]) if (FR[w2]) near.add(w2); } } { const nr = [...near]; for (let q = 0; q < 10; q++) { relax(nr, 1); yield; } } bad = folded(); }
  // (what still folds: each free point of it moved, on the surface, to wherever round it its triangles are best opened out: the
  // smallest of their areas, signed by which way they face, made as large as it will go, from its neighbours' mean, a third of the
  // way to each neighbour, and small steps round it)
  const tri = new Map(); for (let t = 0; t < idx.length / 3; t++) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (FR[v]) { const l = tri.get(v); if (l) l.push(t); else tri.set(v, [t]); } }
  yield;
  let centre = false; const cg = new V3(), cq = new V3(), tu = new V3(), tw = new V3(), worst = (v, x, y, z, nx, ny, nz) => { let m = 1e9; for (const t of tri.get(v) || []) { const q = [0, 1, 2].map((k) => idx[t * 3 + k]), P3 = q.map((w2) => w2 === v ? [x, y, z] : [PX[w2], PY[w2], PZ[w2]]), N3 = q.map((w2) => w2 === v ? [nx, ny, nz] : [GN[w2 * 3], GN[w2 * 3 + 1], GN[w2 * 3 + 2]]);
    const ux = P3[1][0] - P3[0][0], uy = P3[1][1] - P3[0][1], uz = P3[1][2] - P3[0][2], wx = P3[2][0] - P3[0][0], wy = P3[2][1] - P3[0][1], wz = P3[2][2] - P3[0][2], gx = N3[0][0] + N3[1][0] + N3[2][0], gy = N3[0][1] + N3[1][1] + N3[2][1], gz = N3[0][2] + N3[1][2] + N3[2][2], gl = Math.hypot(gx, gy, gz) || 1;
    const sx = uy * wz - uz * wy, sy = uz * wx - ux * wz, sz = ux * wy - uy * wx; m = Math.min(m, (sx * gx + sy * gy + sz * gz) / gl);
    if (centre) { cq0.set((P3[0][0] + P3[1][0] + P3[2][0]) / 3, (P3[0][1] + P3[1][1] + P3[2][1]) / 3, (P3[0][2] + P3[1][2] + P3[2][2]) / 3); surfN(cq0, cg0); m = Math.min(m, sx * cg0.x + sy * cg0.y + sz * cg0.z); } } return m; };
  yield;
  const untangle = (vs) => { for (const v of vs) {
    if (!FR[v]) continue; let bq = worst(v, PX[v], PY[v], PZ[v], GN[v * 3], GN[v * 3 + 1], GN[v * 3 + 2]), bx = PX[v], by = PY[v], bz = PZ[v]; const cands = [];
    p.set(0, 0, 0); for (const u of nb2[v]) p.add(posOf(u, dir)); cands.push(p.divideScalar(nb2[v].size).clone()); for (const u of nb2[v]) cands.push(posOf(v, p).lerp(posOf(u, dir), 0.33).clone());
    gn.set(GN[v * 3], GN[v * 3 + 1], GN[v * 3 + 2]); tu.crossVectors(gn, Math.abs(gn.y) < 0.9 ? _du : dir.set(1, 0, 0)).normalize(); tw.crossVectors(gn, tu); let L = 0; for (const u of nb2[v]) L += dist(u, v); L /= nb2[v].size;
    for (let a = 0; a < 8; a++) for (const r of [0.25, 0.5]) cands.push(posOf(v, p).addScaledVector(tu, Math.cos(a * Math.PI / 4) * r * L).addScaledVector(tw, Math.sin(a * Math.PI / 4) * r * L).clone());
    for (const c of cands) { project(c, cq); grad(cq, cg); const q = worst(v, cq.x, cq.y, cq.z, cg.x, cg.y, cg.z); if (q > bq) { bq = q; bx = cq.x; by = cq.y; bz = cq.z; } }
    PX[v] = bx; PY[v] = by; PZ[v] = bz; gOf(v);
  } };
  yield;
  for (let round = 0; round < 6 && bad.length; round++) { yield; const vs = new Set(); for (const t of bad) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; vs.add(v); for (const u of nb2[v]) vs.add(u); } untangle([...vs]); yield; bad = folded(); }
  // (then the same, each triangle against the surface at its middle too: across the crotch's crease a big one faced aside)
  centre = true; bad = folded(true);
  yield;
  for (let round = 0; round < 4 && bad.length; round++) { yield; if (flips(bad, true)) { yield; bad = folded(true); } yield; const vs = new Set(); for (const t of bad) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; vs.add(v); for (const u of nb2[v]) vs.add(u); } tri.clear(); for (let t = 0; t < idx.length / 3; t++) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (FR[v]) { const l = tri.get(v); if (l) l.push(t); else tri.set(v, [t]); } } untangle([...vs]); yield; bad = folded(true); }
  // ── the weights: smoothed over the skin (each vertex toward its neighbours' mean), so a junction's bend spreads along the surface ──
  // (the upper body and the hips each their own reach: spread wide round a shoulder, the arm's weight reached the trapezius and lowering
  // the arms widened the neck and chest in the most common pose of all; round the hips a wide blend folds less in kicks and crouches)
  let Wa = Float64Array.from(Wt), Wb = new Float64Array(nV * 6); const upper = new Uint8Array(nV); for (let v = 0; v < nV; v++) upper[v] = PY[v] > J.hip.y + (J.neck.y - J.hip.y) * 0.45 ? 1 : 0;
  yield;
  for (let it = 0; it < Math.max(D.spread[0], D.spread[1]); it++) { yield; for (let v = 0; v < nV; v++) { if (v % 1500 === 1499) yield; const o = v * 6; for (let k = 0; k < 6; k++) Wb[o + k] = Wa[o + k]; if (it >= D.spread[upper[v] ? 0 : 1]) continue; for (const u of nb2[v]) for (let k = 0; k < 6; k++) Wb[o + k] += Wa[u * 6 + k]; const d = 1 / (1 + nb2[v].size); for (let k = 0; k < 6; k++) Wb[o + k] *= d; } [Wa, Wb] = [Wb, Wa]; }
  // ── each vertex's rows to ride (up to six: three parts, each two rings round where it lies) ──
  const used = new Int32Array(nV).fill(-1); let n = 0; for (const v of idx) if (used[v] < 0) used[v] = n++;
  yield;
  const p0 = new Float32Array(n * 3), n0 = new Float32Array(n * 3), br = new Float32Array(n * 3), cnt = new Uint8Array(n), ii = new Uint16Array(n * 6), ww = new Float32Array(n * 6), head = new Uint8Array(n), g = new V3();
  yield;
  for (let v = 0; v < nV; v++) {
    const k = used[v]; if (k < 0) continue; posOf(v, p); const o = v * 6, cand = [];
    for (let pi = 0; pi < 6; pi++) if (Wa[o + pi] > 0.015) cand.push([pi, Wa[o + pi]]);
    cand.sort((x, y) => y[1] - x[1]); cand.length = Math.min(3, cand.length); const tot = cand.reduce((x, c2) => x + c2[1], 0); let e = 0;
    for (const [pi, w0] of cand) {
      const q = parts[pi], w = w0 / tot; let i, f;
      if (GP[v] === pi) { i = GR[v]; f = 0; } else { const r = frameBracket(q.F0, q.n, p.x, p.y, p.z); i = r.i; f = r.f; }
      if (f > 0.999) { i++; f = 0; }
      ii[k * 6 + e] = q.k0 + i; ww[k * 6 + e] = w * (1 - f); e++;
      if (f > 1e-4) { ii[k * 6 + e] = q.k0 + i + 1; ww[k * 6 + e] = w * f; e++; }
      // the breath swells the chest's rings: the vertex's offset from the spine there, in the ring's plane
      if (pi === 0) {
        const a = (q.k0 + i) * 12, c = a + 12 < (q.k0 + q.n) * 12 ? a + 12 : a, v2 = lerp(q.rp[i], q.rp[Math.min(q.n - 1, i + 1)], f), sw = Math.exp(-(((v2 - 0.7) / 0.16) ** 2)) * w;
        const dx = p.x - lerp(F0[a], F0[c], f), dy = p.y - lerp(F0[a + 1], F0[c + 1], f), dz = p.z - lerp(F0[a + 2], F0[c + 2], f), tx = lerp(F0[a + 6], F0[c + 6], f), ty = lerp(F0[a + 7], F0[c + 7], f), tz = lerp(F0[a + 8], F0[c + 8], f), al = dx * tx + dy * ty + dz * tz;
        br[k * 3] = (dx - tx * al) * sw; br[k * 3 + 1] = (dy - ty * al) * sw; br[k * 3 + 2] = (dz - tz * al) * sw;
      }
    }
    cnt[k] = e; p0[k * 3] = p.x; p0[k * 3 + 1] = p.y; p0[k * 3 + 2] = p.z;
    // the normal: the union's gradient (at a part's open end, a little inside it, where the end's cut doesn't bend it)
    if (GP[v] >= 0 && GR[v] === parts[GP[v]].n - 1) { const a = (parts[GP[v]].k0 + GR[v]) * 12; p.x -= F0[a + 6] * 0.004; p.y -= F0[a + 7] * 0.004; p.z -= F0[a + 8] * 0.004; grad(p, g); } else g.set(GN[v * 3], GN[v * 3 + 1], GN[v * 3 + 2]);
    n0[k * 3] = g.x; n0[k * 3 + 1] = g.y; n0[k * 3 + 2] = g.z;
    head[k] = (GP[v] === 1 || (GP[v] === 0 && parts[0].rp[GR[v]] >= 1.0)) ? 1 : 0;
  }
  // the triangles as wound above, the neck's last (first person leaves them out)
  const body = [], neck = [];
  yield;
  for (let t = 0; t < idx.length; t += 3) { const a = used[idx[t]], c = used[idx[t + 1]], e = used[idx[t + 2]]; (head[a] && head[c] && head[e] ? neck : body).push(a, c, e); }
  // which part's grid each vertex is on, and its row (-1: a bridge's), for the tools and the check
  const gp = new Int8Array(n), gr = new Int16Array(n); for (let v = 0; v < nV; v++) if (used[v] >= 0) { gp[used[v]] = GP[v]; gr[used[v]] = GR[v]; }
  // ── the build's own audit (2026-10-06, after the critic: "none inside out" was this build's own orientation test run again, so it could
  // never fail): always, how many triangles still fold over; with SKIN_AUDIT, each edge used once each way (once at the five open
  // ends: the wrists, the ankles, the neck's top), none by three, no triangle facing against the field's gradient at its centre, and
  // the smallest triangle ──
  const audit = { folds: bad.length };
  yield;
  if (SKIN_AUDIT) {
    const E = new Map(), K = 1048576; for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const ek = idx[t + k] * K + idx[t + (k + 1) % 3]; E.set(ek, (E.get(ek) || 0) + 1); }
    let open = 0, three = 0, same = 0, cf = 0, minA = 1e9; for (const [ek, c] of E) { const a = Math.floor(ek / K), b = ek % K, r = E.get(b * K + a) || 0; if (c > 1) same++; if (a < b || !r) { if (c + r === 1) open++; if (c + r > 2) three++; } }
    for (let t = 0; t < idx.length / 3; t++) { nrm(t, fn); minA = Math.min(minA, fn.length() / 2); const a = idx[t * 3], c = idx[t * 3 + 1], e = idx[t * 3 + 2]; p.set((PX[a] + PX[c] + PX[e]) / 3, (PY[a] + PY[c] + PY[e]) / 3, (PZ[a] + PZ[c] + PZ[e]) / 3); surfN(p, gn); if (fn.dot(gn) <= 0) cf++; }
    Object.assign(audit, { open, ends: 2 * NA_ + 2 * NG + NC, three, sameWay: same, centreFolds: cf, minAreaMm2: +(minA * 1e6).toFixed(2), tris: idx.length / 3 });
  }
  yield;
  return { who, n, nS, p0, n0, br, cnt, ii, ww, F0, idx: (n > 65535 ? Uint32Array : Uint16Array).from([...body, ...neck]), nBody: body.length / 3, parts: parts.map((q) => ({ name: q.name, k0: q.k0, n: q.n, rp: q.rp })), J, gp, gr, audit, pose: copyPose(pose), vs, lim: ['armR', 'armL', 'legR', 'legL'].map((nm) => ({ par: lim[nm].par, tL: lim[nm].tL, xL: lim[nm].xL })) };
}
function buildSkin(who, sp) { const g = buildSkinSteps(who, sp); let r = g.next(); while (!r.done) r = g.next(); return r.value; }

// Sparse per-vertex soft-tissue weights on Vee's bust for subtle secondary spring jiggle (built once per skin bind)
function bustVerts(B) {
  if (B.bustVerts !== undefined) return B.bustVerts;
  if (B.who !== 'vee') return (B.bustVerts = null);
  const par = skinParams(B), n = B.n, out = [];
  const { v: apex, apart, lo, hi } = VEE_BUST;
  for (let k = 0; k < n; k++) {
    const p4 = k * 4;
    if (par[p4] !== 0) continue;
    const v = par[p4 + 1], x = par[p4 + 2], z = par[p4 + 3];
    if (v < 0.42 || v > 0.76 || z < 0.042 || Math.abs(x) > 0.145) continue;
    const dv = v - apex;
    const falloff = 1 - sstep(0, dv < 0 ? lo : hi * 0.68, Math.abs(dv));
    const front = sstep(0.048, 0.102, z) * falloff;
    const wr = Math.exp(-0.5 * ((x - apart) / 0.052) ** 2) * front * sstep(-0.012, 0.024, x);
    const wl = Math.exp(-0.5 * ((x + apart) / 0.052) ** 2) * front * sstep(-0.012, 0.024, -x);
    if (wr + wl > 0.03) out.push(k, wr, wl);
  }
  return (B.bustVerts = out.length ? new Float32Array(out) : null);
}

// ── a figure's skin: the shared bind, its own vertices, moved every frame by the rows' frames ──
class Skin {
  constructor(bind, mat) {
    const B = this.b = bind, n = B.n; this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.pos.set(B.p0); this.nor.set(B.n0);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(B.idx, 1));
    g.setAttribute('aPar', new THREE.BufferAttribute(skinParams(B), 4)); g.setAttribute('aRest', new THREE.BufferAttribute(skinChart(B), 4)); // (where each vertex lies on the body, and on the bind seen flat: the suit's lines)
    bustVerts(B);
    this.jiggle = B.bustVerts ? new Float32Array(6) : null;
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
    this.F = Jobs.f64(B.nS * 12); this.F.set(B.F0); this.M = Jobs.f64(B.nS * 12); this.Q = Jobs.f64(B.nS * 8); this.kpos = Jobs.shared ? Jobs.f32(n * 3) : this.pos; this.knor = Jobs.shared ? Jobs.f32(n * 3) : this.nor; // (shared, so a worker can move it: bodyStart)
    this.pa = [0, 1, 2, 3, 4, 5].map(() => new V3()); this._t = new V3(); this._x = new V3(); this._tp = new V3();
  }
  showHead(v) { this.geo.setDrawRange(0, v ? Infinity : this.bodyIndexCount ?? this.b.nBody * 3); }
  hideTrouserLining() {
    const B = this.b, par = skinParams(B), index = [], bodyEnd = B.nBody * 3;
    const covered = (i) => {
      const k = i * 4;
      return (par[k] === 4 || par[k] === 5) && par[k + 1] > 0.28 && par[k + 1] < 0.89;
    };
    // Keep the full bind and deformed skin for the sewn seat. Opaque cloth
    // owns the surface here, including when a hard bend folds the cloth.
    for (let t = 0; t < bodyEnd; t += 3) {
      const a = B.idx[t], b = B.idx[t + 1], c = B.idx[t + 2];
      if (!(covered(a) && covered(b) && covered(c))) index.push(a, b, c);
    }
    this.bodyIndexCount = index.length;
    for (let t = bodyEnd; t < B.idx.length; t++) index.push(B.idx[t]);
    this.geo.setIndex(new THREE.BufferAttribute(new B.idx.constructor(index), 1));
  }
  // the rings' frames now, made as the lofts make them: the torso's (update's torsoFrame), each limb's (its chain), the neck's
  torso(tf, C, T, X, Z) { const q = this.b.parts[0]; for (let i = 0; i < q.n; i++) { tf(q.rp[i]); putFrame(this.F, q.k0 + i, C, X, T, Z); } }
  // where a leg's carried frame starts (limbs, below), for the cloth over it: t the way the bind's leg points, x its front, both on the pelvis now
  limbStart(nm, Rp, Up, t, x) {
    const l = this.b.lim[this.b.parts.findIndex((q) => q.name === nm) - 2], F = this._t.crossVectors(Up, Rp);
    t.set(0, 0, 0).addScaledVector(Rp, l.tL[0]).addScaledVector(Up, l.tL[1]).addScaledVector(F, l.tL[2]);
    return x.set(0, 0, 0).addScaledVector(Rp, l.xL[0]).addScaledVector(Up, l.xL[1]).addScaledVector(F, l.xL[2]);
  }
  // each limb's rings now (2026-10-06, after the critic: the tubes' frames took their roll from a fixed reference, the facing for the
  // legs, the chest's level forward for the arms, so in a somersault or a deep lean the limbs turned against the body they hang from
  // and the skin between was wrung): the first ring's frame is the bind's, carried by the limb's parent (the chest's frame at the
  // shoulders' height, the pelvis's) and swung the shortest way onto where the limb points now; each ring after it is carried on from
  // the one before along the limb's chain (a rotation-minimizing frame: its roll never turns over). A limb's roll so follows the body,
  // and its turn against it is only ever a swing, never a twist
  limbs(chains, tf, C, Tn, X, Z, Rp, Up) {
    const B = this.b, A = this.pa, t = this._t, x = this._x, tp = this._tp;
    tf(B.vs); A[0].copy(X); A[1].copy(Tn); A[2].copy(Z); A[3].copy(Rp); A[4].copy(Up); A[5].crossVectors(Up, Rp);
    for (let pi = 2; pi < 6; pi++) {
      const q = B.parts[pi], ch = chains[q.name], l = B.lim[pi - 2], o = l.par * 3, L = ch.L;
      t.set(0, 0, 0).addScaledVector(A[o], l.tL[0]).addScaledVector(A[o + 1], l.tL[1]).addScaledVector(A[o + 2], l.tL[2]);
      x.set(0, 0, 0).addScaledVector(A[o], l.xL[0]).addScaledVector(A[o + 1], l.xL[1]).addScaledVector(A[o + 2], l.xL[2]);
      for (let i = 0; i < q.n; i++) {
        const u = q.rp[i]; let at; if (u < 0) { at = ch.at(0); _da.copy(at.p).addScaledVector(at.t, u * L); at.p.copy(_da); } else at = ch.at(u * L);
        swingTo(i ? tp : t, at.t, x, x); x.addScaledVector(at.t, -at.t.dot(x)).normalize(); tp.copy(at.t); Z.crossVectors(at.t, x); putFrame(this.F, q.k0 + i, at.p, x, at.t, Z);
      }
    }
  }
  neck(ch, faceF, X, Z) { const q = this.b.parts[1]; for (let i = 0; i < q.n; i++) { const at = ch.at(ch.L * q.rp[i]); limbFrame(at.t, faceF, X, Z); putFrame(this.F, q.k0 + i, at.p, X, at.t, Z); } }
  // every vertex to where its rows' frames carry it: one row's move as a matrix, a blend of several as dual quaternions; s the body's
  // scale, bre the breath
  // (the math is KERNELS.skin's, js/kernels.js: a worker can do it while the frame goes on, bodyStart; ka its arguments, done its result drawn)
  apply(s, bre) { KERNELS.skin(this.ka(s, bre)); this.done(); }
  ka(s, bre) { const B = this.b, a = this._ka || (this._ka = { B: { F0: shareOf(B.F0), nS: B.nS, p0: shareOf(B.p0), br: shareOf(B.br), cnt: shareOf(B.cnt), ii: shareOf(B.ii), ww: shareOf(B.ww), n: B.n, idx: shareOf(B.idx) }, F: this.F, M: this.M, Q: this.Q, pos: this.kpos, nor: this.knor, s: 1, bre: 0 }); a.s = s; a.bre = bre; return a; }
  done() {
    if (this.kpos !== this.pos) { this.pos.set(this.kpos); this.nor.set(this.knor); }
    const bv = this.b.bustVerts, j = this.jiggle;
    if (bv && j && (j[0] * j[0] + j[1] * j[1] + j[2] * j[2] + j[3] * j[3] + j[4] * j[4] + j[5] * j[5] > 1e-12)) {
      const P = this.pos, N = this.nor;
      const rx = j[0], ry = j[1], rz = j[2], lx = j[3], ly = j[4], lz = j[5];
      for (let i = 0; i < bv.length; i += 3) {
        const k3 = (bv[i] | 0) * 3, wR = bv[i + 1], wL = bv[i + 2];
        const dx = wR * rx + wL * lx, dy = wR * ry + wL * ly, dz = wR * rz + wL * lz;
        P[k3] += dx; P[k3 + 1] += dy; P[k3 + 2] += dz;
        // Subtle normal tilt following displacement so the Fresnel rim glides softly during motion
        const nx = N[k3] + dx * 6.5, ny = N[k3 + 1] + dy * 6.5, nz = N[k3 + 2] + dz * 6.5;
        const il = 1 / (Math.hypot(nx, ny, nz) || 1);
        N[k3] = nx * il; N[k3 + 1] = ny * il; N[k3 + 2] = nz * il;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  }
}

// each vertex of a skin, where it lies on the body (2026-10-06, night, for the clothes and the suit's lights): [part, along, x, z]:
// the part (0 the torso, 1 the neck, 2-5 the arms and legs, 6 a hip's bridge, 7 a shoulder's), how far along it (the torso's v, a limb's
// u) and round it (θ 0 the torso's right or a limb's front, as their rings run), read off the bind pose; made once per bind
function skinParams(B) {
  if (B.par) return B.par;
  const n = B.n, par = new Float32Array(n * 4), F0 = B.F0, P0 = B.p0, hipY = B.J.hip.y;
  for (let k = 0; k < n; k++) {
    const px = P0[k * 3], py = P0[k * 3 + 1], pz = P0[k * 3 + 2], own = B.gp[k] >= 0, pi = own ? B.gp[k] : 0, q = B.parts[pi]; let i = 0, f = 0;
    if (own) i = B.gr[k]; else { const r = frameBracket(F0.subarray(q.k0 * 12, (q.k0 + q.n) * 12), q.n, px, py, pz); i = r.i; f = r.f; }
    const i1 = Math.min(q.n - 1, i + 1), a = (q.k0 + i) * 12, c = (q.k0 + i1) * 12, L = (o) => F0[a + o] + (F0[c + o] - F0[a + o]) * f;
    const dx = px - L(0), dy = py - L(1), dz = pz - L(2), x = dx * L(3) + dy * L(4) + dz * L(5), z = dx * L(9) + dy * L(10) + dz * L(11);
    par[k * 4] = own ? pi : py < hipY + 0.05 ? 6 : 7; par[k * 4 + 1] = lerp(q.rp[i], q.rp[i1], f); par[k * 4 + 2] = x; par[k * 4 + 3] = z; // (in metres: their angle is θ, their length the radius there)
  }
  return (B.par = par);
}
// each vertex of a skin on its bind pose seen flat from the front or from behind (2026-10-06, night, Clyde's lines: a line drawn there is
// straight on the body and bends sharp, where one drawn round the body, by θ, curved and wavered over the chest): [x, y, side (1 the front,
// -1 the back, by the bind's normal), on (1 the torso, the neck and the shoulders' bridges by the chest; 0 the limbs, which cross the
// front in the bind)]; made once per bind
function skinChart(B) {
  if (B.chart) return B.chart;
  const n = B.n, out = new Float32Array(n * 4), P0 = B.p0, N0 = B.n0, par = skinParams(B);
  for (let k = 0; k < n; k++) { const c = par[k * 4], x = P0[k * 3]; out[k * 4] = x; out[k * 4 + 1] = P0[k * 3 + 1]; out[k * 4 + 2] = N0[k * 3 + 2] >= 0 ? 1 : -1; out[k * 4 + 3] = c <= 1 || (c === 7 && Math.abs(x) < 0.2) ? 1 : 0; }
  return (B.chart = out);
}
// the neck's own surface round a height f up its chain, from a skin's bind (2026-10-06, night, her ribbon: neckXZ is the neck part's
// shape alone, and where the torso's top blends into it the surface stands out of it, so a band drawn on it sank into her neck): the
// radius at 36 angles round it (θ 0 the face's way), from the bind's edges at that exact height; made once per bind
function neckRadii(B, seat, f) {
  const key = 'nr' + seat + ':' + f; if (B[key]) return B[key];
  const J = B.J, hu = new V3().subVectors(J.head, J.neck).normalize(), hc = J.head.clone().addScaledVector(hu, seat), a = J.neck.clone().addScaledVector(hu, -0.04), b = hc.clone().addScaledVector(hu, -0.03);
  const T = new V3().subVectors(b, a), L = T.length(); T.divideScalar(L || 1); const C = a.clone().addScaledVector(T, L * f), X = new V3(), Z = new V3(); limbFrame(T, J.faceF, X, Z);
  const N = 36, r = new Float64Array(N).fill(-1), P = B.p0, d = new V3();
  // A band between sparse neck rows can miss every vertex: intersect the bind's edges there instead of drawing the -1 sentinel.
  { const I = B.idx, h = (k) => (P[k * 3] - C.x) * T.x + (P[k * 3 + 1] - C.y) * T.y + (P[k * 3 + 2] - C.z) * T.z;
    for (let t = 0; t < I.length; t += 3) for (let j = 0; j < 3; j++) { const i0 = I[t + j], i1 = I[t + (j + 1) % 3], h0 = h(i0), h1 = h(i1); if (h0 * h1 > 0 || Math.abs(h0 - h1) < 1e-8) continue;
      const u = h0 / (h0 - h1); d.set(lerp(P[i0 * 3], P[i1 * 3], u) - C.x, lerp(P[i0 * 3 + 1], P[i1 * 3 + 1], u) - C.y, lerp(P[i0 * 3 + 2], P[i1 * 3 + 2], u) - C.z);
      const x = d.dot(X), z = d.dot(Z), rr = Math.hypot(x, z); if (rr > 0.1) continue; const i = Math.round((((Math.atan2(z, x) / TAU) % 1) + 1) % 1 * N) % N; r[i] = Math.max(r[i], rr);
    }
  }
  for (let it = 0; it < N; it++) for (let i = 0; i < N; i++) if (r[i] < 0) { const a2 = r[(i + N - 1) % N], b2 = r[(i + 1) % N]; if (a2 > 0 || b2 > 0) r[i] = a2 > 0 && b2 > 0 ? (a2 + b2) / 2 : Math.max(a2, b2); }
  return (B[key] = r);
}
// ── a garment that fits, laid on the skin (2026-10-06, night): the body's own surface where the garment covers it, pushed out by the cloth's
// thickness and bridging the hollows a cloth bridges (between the glutes, the fold under them), moved with the body every frame, so it
// fits in any pose (a garment of its own rings parted from the hips' bridges in a stride, and from the front read as shorts with tubes
// under them). keep(part, along, θ): a vertex is in it (a triangle is, if all three are); push(...): how far out it stands; fill: how
// much of each hollow it bridges ──
// ── a hanging panel of cloth (2026-11-25, Clyde's look B: the Meshy model's torn panels over his trousers): columns of rope (rig.js
// Rope3), each pinned along a line on the body (the belt) and hanging under its own weight, held to their neighbours across so the panel
// keeps its width, pushed out of the legs, drawn as one sheet with a torn hem (each column its own length). Any garment that hangs from a
// line can be one: a skirt's panel, a coat's tail, a tabard ──
class Drape {
  // (slant, 2026-11-30, Vee's sash: the hem cut on a diagonal, each column longer toward the last by that share; 0 as his)
  // (prof, 2026-12-03, his over-skirt: the hem's own outline, a share of the length at points across the panel, straight between them: a
  // torn corner, a notch, a tail)
  constructor(mat, cols, rows, len, jag = 0, slant = 0, prof = null) {
    this.cols = cols; this.rows = rows; this.ropes = []; this.L = [];
    const cut = (c) => { if (!prof) return 1; const x = c / Math.max(1, cols - 1) * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(x)); return lerp(prof[i], prof[i + 1], x - i); };
    for (let c = 0; c < cols; c++) { const l = len * cut(c) * (1 + slant * (c / Math.max(1, cols - 1) * 2 - 1)) * (1 - jag * (0.5 + 0.5 * Math.sin(c * 2.7 + 1.3)) * (0.35 + 0.65 * ((c * 7919) % 11) / 10)); this.L.push(l); this.ropes.push(new Rope3(rows, l / (rows - 1), 0, 0, 0)); }
    const g = this.geo = new THREE.BufferGeometry(), n = cols * rows; this.pos = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const ix = []; for (let c = 0; c < cols - 1; c++) for (let r = 0; r < rows - 1; r++) { const a = c * rows + r, b = a + rows; ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.fresh = true;
  }
  // pins: the top of each column now (V3s); o: the ropes' options; caps: capsules to keep out of ([ax,ay,az,bx,by,bz,ra,rb]); push(X3, c)
  update(pins, dt, o, caps, push) {
    const R = this.ropes, C = this.cols, X3 = this._x || (this._x = new Float32Array(3));
    for (let c = 0; c < C; c++) { const p = pins[c]; if (this.fresh) R[c].reset(p.x, p.y, p.z); R[c].update(p.x, p.y, p.z, dt, o); }
    this.fresh = false;
    for (let it = 0; it < 2; it++) for (let c = 0; c < C - 1; c++) { const w = pins[c].distanceTo(pins[c + 1]), A = R[c].pts, B = R[c + 1].pts, n = Math.min(A.length, B.length);
      for (let r = 1; r < n; r++) { const a = A[r], b = B[r], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, k = (d - w * (1 + 0.15 * r / n)) / d * 0.5; a.x += dx * k; a.y += dy * k; a.z += dz * k; b.x -= dx * k; b.y -= dy * k; b.z -= dz * k; } }
    for (const rp of R) { for (let r = 1; r < rp.pts.length; r++) { const pt = rp.pts[r]; X3[0] = pt.x; X3[1] = pt.y; X3[2] = pt.z; for (const cp of caps) push(X3, cp); const dx = X3[0] - pt.x, dy = X3[1] - pt.y, dz = X3[2] - pt.z; pt.x += dx; pt.y += dy; pt.z += dz; pt.px += dx; pt.py += dy; pt.pz += dz; } rp.cap(1.02);
      // (pushLast, Vee's sash, 2026-11-30: out of the legs once more after the length is held, which drew points back into the trousers)
      if (this.pushLast) for (let it = 0; it < (this.iters || 1); it++) for (let r = 1; r < rp.pts.length; r++) { const pt = rp.pts[r]; X3[0] = pt.x; X3[1] = pt.y; X3[2] = pt.z; for (const cp of caps) push(X3, cp); pt.px += X3[0] - pt.x; pt.py += X3[1] - pt.y; pt.pz += X3[2] - pt.z; pt.x = X3[0]; pt.y = X3[1]; pt.z = X3[2]; } }
    const P = this.pos; for (let c = 0; c < C; c++) { const pts = R[c].pts; for (let r = 0; r < this.rows; r++) { const k = (c * this.rows + r) * 3, pt = pts[r]; P[k] = pt.x; P[k + 1] = pt.y; P[k + 2] = pt.z; } }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
    if (this.sewn) this.stitch();
  }
  // a mended tear (2026-12-03, his over-skirt, concept_8's): a dark slit along a line on the panel from grid point a to b ([column, row],
  // fractions allowed) and n cross-stitches over it, each `size` long, on both faces; mats [the slit's, the thread's]. They ride the cloth
  sew(mats, a, b, n, size) {
    const g = new THREE.BufferGeometry(), nv = n * 24, ix = [[], []];
    for (let k = 0; k < n; k++) for (let q = 0; q < 6; q++) { const v = k * 24 + q * 4; ix[q < 2 ? 0 : 1].push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(ix[0].concat(ix[1])); g.addGroup(0, ix[0].length, 0); g.addGroup(ix[0].length, ix[1].length, 1);
    const mesh = new THREE.Mesh(g, mats); mesh.frustumCulled = false; this.sewn = { g, a, b, n, size, mesh }; return mesh;
  }
  stitch() {
    const S = this.sewn, P = this.pos, R = this.rows, O = S.g.attributes.position.array, NO = S.g.attributes.normal.array, at = (c, r, x) => P[(c * R + r) * 3 + x];
    const p = [0, 0, 0], U = [0, 0, 0], V = [0, 0, 0], N = [0, 0, 0], T = [0, 0, 0], Q = [0, 0, 0], A = [0, 0, 0], B = [0, 0, 0], dc = (S.b[0] - S.a[0]) / S.n, dr = (S.b[1] - S.a[1]) / S.n;
    const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1e-6; v[0] /= l; v[1] /= l; v[2] /= l; return l; }, cross = (a, b, o) => { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; };
    let v = 0; const quad = (da, ha, db, hb, off) => { for (const [sa, sb] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { for (let x = 0; x < 3; x++) { O[v * 3 + x] = p[x] + da[x] * ha * sa + db[x] * hb * sb + N[x] * off; NO[v * 3 + x] = N[x] * Math.sign(off); } v++; } };
    for (let k = 0; k < S.n; k++) {
      const t = (k + 0.5) / S.n, c = lerp(S.a[0], S.b[0], t), r = lerp(S.a[1], S.b[1], t), i = Math.min(this.cols - 2, Math.floor(c)), j = Math.min(R - 2, Math.floor(r)), fc = c - i, fr = r - j;
      for (let x = 0; x < 3; x++) { const p00 = at(i, j, x), p10 = at(i + 1, j, x), p01 = at(i, j + 1, x), p11 = at(i + 1, j + 1, x);
        p[x] = lerp(lerp(p00, p10, fc), lerp(p01, p11, fc), fr); U[x] = lerp(p10 - p00, p11 - p01, fr); V[x] = lerp(p01 - p00, p11 - p10, fc); T[x] = U[x] * dc + V[x] * dr; }
      cross(U, V, N); unit(N); const seg = unit(T); cross(N, T, Q); unit(Q);
      for (const sd of [1, -1]) quad(T, seg * 0.52, Q, S.size * 0.07, sd * 0.0014); // the slit
      for (const tilt of [0.62, -0.62]) { for (let x = 0; x < 3; x++) { A[x] = Q[x] * Math.cos(tilt) + T[x] * Math.sin(tilt); } cross(N, A, B); for (const sd of [1, -1]) quad(A, S.size * 0.5, B, S.size * 0.09, sd * 0.0026); } // the cross
    }
    S.g.attributes.position.needsUpdate = true; S.g.attributes.normal.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); if (this.sewn) this.sewn.g.dispose(); }
}
class Shell {
  constructor(skin, mat, keep, push, fill = 0, rounds = 3) {
    const B = skin.b, par = skinParams(B), n = B.n, at = (k) => [par[k * 4], par[k * 4 + 1], Math.atan2(par[k * 4 + 3], par[k * 4 + 2])];
    this.skin = skin; this.fill = fill; this.rounds = rounds; const inn = new Int32Array(n).fill(-1), ids = [];
    for (let k = 0; k < n; k++) if (keep(...at(k))) { inn[k] = ids.length; ids.push(k); }
    const I = B.idx, tri = []; for (let t = 0; t < B.nBody * 3; t += 3) { const a = inn[I[t]], b = inn[I[t + 1]], c = inn[I[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) tri.push(a, b, c); }
    const m = ids.length; this.ids = Int32Array.from(ids); this.push = Float32Array.from(ids, (k) => push(...at(k)));
    const nb = Array.from({ length: m }, () => new Set()); for (let t = 0; t < tri.length; t += 3) { const a = tri[t], b = tri[t + 1], c = tri[t + 2]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    const nl = []; this.nbo = new Int32Array(m + 1); for (let i = 0; i < m; i++) { this.nbo[i] = nl.length; nl.push(...nb[i]); } this.nbo[m] = nl.length; this.nbl = Int32Array.from(nl);
    this.pos = new Float32Array(m * 3); this.nor = new Float32Array(m * 3); this.tmp = new Float32Array(m * 3); this.tri = Uint32Array.from(tri); const K = (v) => Jobs.shared ? Jobs.f32(v.length) : v; this.kpos = K(this.pos); this.knor = K(this.nor); this.ktmp = K(this.tmp);
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(this.tri, 1));
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  // after the skin's apply: out along its normals, the hollows bridged (each point moved out, never in, toward its neighbours' mean, a
  // few rounds), the normals from the surface as it lies
  apply(s) { KERNELS.shell(this.ka(s)); this.done(); } // (the math is KERNELS.shell's: js/kernels.js)
  ka(s) { const S = this.skin, a = this._ka || (this._ka = { sp: S.kpos, sn: S.knor, ids: shareOf(this.ids), pos: this.kpos, nor: this.knor, push: shareOf(this.push), tmp: this.ktmp, nbo: shareOf(this.nbo), nbl: shareOf(this.nbl), tri: shareOf(this.tri), rounds: this.rounds, fill: this.fill, s: 1 }); a.s = s; return a; }
  done() { if (this.kpos !== this.pos) { this.pos.set(this.kpos); this.nor.set(this.knor); } this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true; }
}

function pushOutCapsule(P, i, c) {
  const ax = c[3] - c[0], ay = c[4] - c[1], az = c[5] - c[2];
  const t = clamp01(((P[i] - c[0]) * ax + (P[i + 1] - c[1]) * ay + (P[i + 2] - c[2]) * az) / (ax * ax + ay * ay + az * az || 1e-9));
  const x = c[0] + ax * t, y = c[1] + ay * t, z = c[2] + az * t;
  const dx = P[i] - x, dy = P[i + 1] - y, dz = P[i + 2] - z;
  const d2 = dx * dx + dy * dy + dz * dz, r = lerp(c[6], c[7], t);
  if (d2 >= r * r || d2 <= 1e-12) return false;
  const f = r / Math.sqrt(d2);
  P[i] = x + dx * f; P[i + 1] = y + dy * f; P[i + 2] = z + dz * f;
  return true;
}
function clearTrouserLeg(P, start, end, caps, floorY) {
  let corrected = false;
  for (let i = start; i < end; i += 3) {
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      for (const c of caps) moved = pushOutCapsule(P, i, c) || moved;
      if (P[i + 1] < floorY) { P[i + 1] = floorY; moved = true; }
      if (!moved) break;
      corrected = true;
    }
  }
  return corrected;
}
// Shared vertices and normals join the simulated legs to the skinned seat.
class Trousers {
  constructor(shell, legs, mat, joinAt = .42) {
    this.shell=shell;this.legs=legs;this.ready=false;this.joinAt=joinAt;
    this.geo=new THREE.BufferGeometry();this.mesh=new THREE.Mesh(this.geo,mat);this.mesh.frustumCulled=false;this.mesh.visible=false;
  }
  init() {
    const sh=this.shell,edges=new Map(),I=sh.tri,par=skinParams(sh.skin.b),loops=[];
    for(let t=0;t<I.length;t+=3)for(let j=0;j<3;j++){const a=I[t+j],b=I[t+(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b);if(edges.has(k))edges.delete(k);else edges.set(k,[a,b]);}
    const next=new Map([...edges.values()]);while(next.size){const start=next.keys().next().value,L=[];let a=start;do{L.push(a);const b=next.get(a);next.delete(a);a=b;}while(a!==start&&next.has(a));loops.push(L);}
    const tri=Array.from(I),sources=[{pos:sh.pos,offset:0,n:sh.ids.length}],joins=[],ease=[];let n=sh.ids.length;
    const foldFaces = Array.isArray(this.mesh.material) ? new Set() : null;
    this.legRanges = [];
    for(let i=0;i<sh.ids.length;i++){const k=sh.ids[i]*4,part=par[k];if(part===4||part===5){const leg=this.legs[part-4],l=leg.l,r=clamp01((par[k+1]-leg.u0)/(leg.u1-leg.u0))*(l.R-1),a=Math.floor(r),angle=(Math.atan2(par[k+3],par[k+2])+TAU)%TAU/TAU*l.S,b=Math.floor(angle);ease.push({out:i,pos:l.pos,a:a*l.C+b,b:a*l.C+(b+1)%l.S,c:Math.min(a+1,l.R-1)*l.C+b,d:Math.min(a+1,l.R-1)*l.C+(b+1)%l.S,u:r-a,v:angle-b,w:.8*sstep(.16,.29,par[k+1])});}}
    for(let side=0;side<2;side++){
      const leg=this.legs[side],l=leg.l,S=l.S,C=l.C,row=Math.ceil((this.joinAt-leg.u0)/(leg.u1-leg.u0)*(l.R-1)),rim=loops.find(L=>L.every(i=>par[sh.ids[i]*4]===4+side));
      if(!rim)throw Error('trousers: missing seat-to-leg opening');
      const offset=n,nr=l.R-row;for(let r=0;r<nr;r++)sources.push({pos:l.pos,offset:n+r*S,n:S,first:(row+r)*C});n+=nr*S;
      for(let r=0;r<nr-1;r++)for(let j=0;j<S;j++){
        const a=offset+r*S+j,b=offset+r*S+(j+1)%S,c=a+S,d=b+S;
        if (foldFaces && leg.foldSector(row + r, j)) { foldFaces.add(tri.length / 3); foldFaces.add(tri.length / 3 + 1); }
        tri.push(a,b,c,b,d,c);
      }
      let best=Infinity,shift=0,dir=1;
      for(const sign of [-1,1])for(let o=0;o<S;o++){let d=0;for(let j=0;j<rim.length;j++){const k=sh.ids[rim[j]]*4,th=Math.atan2(par[k+3],par[k+2]);d+=wrapAngle(th-(o+sign*j/rim.length*S)/S*TAU)**2;}if(d<best){best=d;shift=o;dir=sign;}}
      const target=j=>offset+(shift+dir*j+S*2)%S,na=rim.length,rows=[rim],N=5;
      for(let r=1;r<N;r++){const ring=[];for(let j=0;j<na;j++){const u=j/na*S,k=Math.floor(u),f=u-k;ring.push(n);joins.push({out:n++,a:rim[j],b:target(k),c:target((k+1)%S),f,t:r/N});}rows.push(ring);}
      for(let r=0;r<rows.length-1;r++)for(let j=0;j<na;j++){const a=rows[r][j],b=rows[r][(j+1)%na],c=rows[r+1][j],d=rows[r+1][(j+1)%na];tri.push(a,c,b,b,c,d);}
      const A=rows[rows.length-1];let a=0,b=0;while(a<na||b<S){if((a+1)/na<=(b+1)/S){tri.push(A[a%na],target(b%S),A[(a+1)%na]);a++;}else{tri.push(A[a%na],target(b%S),target((b+1)%S));b++;}}
      this.legRanges.push([offset * 3, n * 3]);
    }
    // Wind neighbours consistently, starting with the already outward seat. The only open loops are waist and two hems.
    const edgeTri=new Map(),nt=tri.length/3;for(let t=0;t<nt;t++)for(let j=0;j<3;j++){const a=tri[t*3+j],b=tri[t*3+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);if(!edgeTri.has(key))edgeTri.set(key,[]);edgeTri.get(key).push(t);}
    const seen=new Uint8Array(nt),stack=[0];seen[0]=1;while(stack.length){const t=stack.pop();for(let j=0;j<3;j++){const a=tri[t*3+j],b=tri[t*3+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);for(const u of edgeTri.get(key)){if(seen[u])continue;for(let k=0;k<3;k++)if(tri[u*3+k]===a&&tri[u*3+(k+1)%3]===b){const v=tri[u*3+1];tri[u*3+1]=tri[u*3+2];tri[u*3+2]=v;break;}seen[u]=1;stack.push(u);}}}
    this.sources=sources;this.joins=joins;this.ease=ease;this.tri=Uint32Array.from(tri);this.pos=new Float32Array(n*3);this.nor=new Float32Array(n*3);
    this.geo.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));this.geo.setAttribute('normal',new THREE.BufferAttribute(this.nor,3).setUsage(THREE.DynamicDrawUsage));
    if (foldFaces) {
      const faces = [[], []];
      for (let t = 0; t < nt; t++) faces[+foldFaces.has(t)].push(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]);
      this.geo.setIndex(faces[0].concat(faces[1]));
      this.geo.addGroup(0, faces[0].length, 0); this.geo.addGroup(faces[0].length, faces[1].length, 1);
    } else this.geo.setIndex(new THREE.BufferAttribute(this.tri,1));
    this.audit={connected:seen.every(x=>x===1),nonmanifold:[...edgeTri.values()].filter(a=>a.length>2).length,openEdges:[...edgeTri.values()].filter(a=>a.length===1).length,expectedOpen:loops.find(L=>par[sh.ids[L[0]]*4]===0).length+this.legs[0].l.S+this.legs[1].l.S,vertices:n,triangles:nt};
    // Cloth tension spreads the change of girth over the seat and upper thigh, not a ridge on one row.
    const nb=Array.from({length:n},()=>new Set());for(let i=0;i<tri.length;i+=3)for(let j=0;j<3;j++){const a=tri[i+j],b=tri[i+(j+1)%3];nb[a].add(b);nb[b].add(a);}
    const weight=new Float32Array(n);for(let i=0;i<sh.ids.length;i++){const k=sh.ids[i]*4;weight[i]=par[k]===0?.5*(1-sstep(.06,.15,par[k+1])):.5;}
    for(const j of joins)weight[j.out]=.5;for(const leg of this.legs){const src=sources.filter(x=>x.pos===leg.l.pos);for(let r=0;r<Math.min(3,src.length);r++)weight.fill(.5*(1-r/3),src[r].offset,src[r].offset+src[r].n);}
    this.smooth=nb.map((a,i)=>({i,w:weight[i],nb:Uint32Array.from(a)})).filter(a=>a.w>0);this.scratch=new Float32Array(n*3);
    // the same smoothing flattened for apply (2026-11-04, the body's cost): each point's index, weight and neighbours in typed arrays
    const sm=this.smooth;this.smI=Int32Array.from(sm,a=>a.i);this.smW=Float64Array.from(sm,a=>a.w);this.smO=new Int32Array(sm.length+1);let so=0;for(let q=0;q<sm.length;q++){this.smO[q]=so;so+=sm[q].nb.length;}this.smO[sm.length]=so;
    this.smN=new Int32Array(so);for(let q=0;q<sm.length;q++)this.smN.set(sm[q].nb,this.smO[q]);
    this.ready=true;
  }
  // A mount is bound once to an actual cloth triangle, then follows that triangle throughout the simulation.
  bind(point) {
    const tri=new THREE.Triangle(),q=new V3(),w=new V3(),out={a:0,b:0,c:0,x:0,y:0,z:0};let best=Infinity;
    for(let i=0;i<this.tri.length;i+=3){const a=this.tri[i],b=this.tri[i+1],c=this.tri[i+2];tri.a.fromArray(this.pos,a*3);tri.b.fromArray(this.pos,b*3);tri.c.fromArray(this.pos,c*3);tri.closestPointToPoint(point,q);const d=q.distanceToSquared(point);if(d<best){best=d;tri.getBarycoord(q,w);Object.assign(out,{a,b,c,x:w.x,y:w.y,z:w.z});}}
    return out;
  }
  sample(b,point,normal) {
    const P=this.pos,N=this.nor,a=b.a*3,c=b.b*3,d=b.c*3;point.set(P[a]*b.x+P[c]*b.y+P[d]*b.z,P[a+1]*b.x+P[c+1]*b.y+P[d+1]*b.z,P[a+2]*b.x+P[c+2]*b.y+P[d+2]*b.z);
    normal.set(N[a]*b.x+N[c]*b.y+N[d]*b.z,N[a+1]*b.x+N[c+1]*b.y+N[d+1]*b.z,N[a+2]*b.x+N[c+2]*b.y+N[d+2]*b.z).normalize();
  }
  // (the math is KERNELS.trousers's, js/kernels.js: the sources, the eased rows and the joins flattened once into arrays a worker can read; b0,
  // b1 the legs' cloth as drawn this frame)
  apply(scale) { KERNELS.trousers(this.ka(scale, this.legs[0].l.pos, this.legs[1].l.pos)); this.done(); }
  ka(scale, b0, b1) {
    if (!this.ready) this.init(); let a = this._ka;
    if (!a) { const sh = this.shell, bi = (pos) => pos === sh.pos ? 0 : this.legs.findIndex((p) => p.l.pos === pos) + 1, K = (n, v) => Jobs.shared ? Jobs.f32(n) : v, n = this.pos.length;
      this.kP = K(n, this.pos); this.kN = K(n, this.nor); this.kQ = K(n, this.scratch);
      a = this._ka = { P: this.kP, N: this.kN, Q: this.kQ, bufs: [sh.kpos, null, null], src: shareOf(Int32Array.from(this.sources.flatMap((x) => [bi(x.pos), x.offset, x.n, x.first || 0]))),
        eI: shareOf(Int32Array.from(this.ease.flatMap((e) => [e.out, bi(e.pos), e.a, e.b, e.c, e.d]))), eF: shareOf(Float64Array.from(this.ease.flatMap((e) => [e.u, e.v, e.w]))),
        jI: shareOf(Int32Array.from(this.joins.flatMap((j) => [j.out, j.a, j.b, j.c]))), jF: shareOf(Float64Array.from(this.joins.flatMap((j) => [j.f, j.t]))),
        smI: shareOf(this.smI), smW: shareOf(this.smW), smO: shareOf(this.smO), smN: shareOf(this.smN), SP: sh.skin.kpos, SN: sh.skin.knor, ids: sh.ka(1).ids, push: sh.ka(1).push, tri: shareOf(this.tri), scale: 1 }; }
    a.bufs[1] = b0; a.bufs[2] = b1; a.scale = scale; return a;
  }
  done() {
    if (this.kP !== this.pos) { this.pos.set(this.kP); this.nor.set(this.kN); }
    // Both the offset filter and the seam smoothing can pull the cloth back
    // into the leg. Check the actual sewn vertices after those steps.
    let corrected = false;
    for (let side = 0; side < this.legs.length; side++) {
      const { cp, caps, floorY } = this.legs[side];
      if (caps !== 'vee' || !cp) continue;
      const [start, end] = this.legRanges[side];
      corrected = clearTrouserLeg(this.pos, start, end, cp, floorY) || corrected;
    }
    if (corrected) this.geo.computeVertexNormals();
    this.geo.attributes.position.needsUpdate=this.geo.attributes.normal.needsUpdate=true;
    this.shell.mesh.visible=false;for(const p of this.legs)p.l.mesh.visible=false;this.mesh.visible=true;
  }
}

// ── the suit's shapes (2026-10-06, CS-208), as a function of the hero, its build and its look: the tubes and the one skin read the same
// ones, and a skin can be made ahead of the figure that wears it (prebuildSuits) ──
// Vee's suit, the crotch to the chest: [v, half-width] (v 0 at her hip, her torso 0.5 m; the hip joints at v -0.08, 10 cm out)
// (and her neck in the suit, a thinner one: image 20's is 3.5% of her height across, hers was 5.2)
const VEE_NECK = 0.84;
// her face in the suit, below the cheekbones (squareJaw: [t, side, front, back, ex, tilt], t 0 the head's middle, 1 its bottom)
// (the jaw's underside rising ~4.5 cm from the chin to its angle under the ear, as a person's, and the chin rounding into it: flatter and
// squarer, it read as a box from the side)
// (2026-10-06, night, the user: "The jaw needs imrpvoement on both characters"; in clay her jaw's underside was a flat shelf back to the
// neck, the chin a corner in front of it, a boot from the side. Now the underside climbs from the chin at once, ~20° steepening to ~40°
// toward the neck (tilt up to 0.86, behind the chin), the chin smaller and under the face (front 0.84 → 0.77 at the jaw), as the
// references' female heads: a long smooth V to a fine point, the jawline rising to behind the ear)
const VEE_FACE = [[0.15, 0.99, 0.99, 0.99, 1, 0], [0.25, 0.965, 0.97, 0.97, 1, 0], [0.35, 0.92, 0.94, 0.94, 1, 0], [0.5, 0.84, 0.89, 0.84, 0.97, 0.03], [0.62, 0.73, 0.86, 0.68, 0.95, 0.16],
  [0.74, 0.58, 0.82, 0.46, 0.96, 0.36], [0.84, 0.44, 0.77, 0.26, 0.98, 0.56], [0.92, 0.3, 0.69, 0.1, 1, 0.72], [0.97, 0.19, 0.57, 0.02, 1, 0.82], [1, 0.09, 0.42, 0, 1, 0.86]];
// her bust and glutes in the suit as shapes, not lobes (2026-10-06, night; the user: "the butt and boobs on Vee are not quite right yet";
// in clay the bust was one shelf across the chest, a wedge from the side, and the glutes a pad behind ending in a wedge's point: two
// lobes per ring so close they merged, and a depth read off four rows a hand apart). Each a pair of domes on the torso's ring, round
// across, apart, the suit filling the valley between them partway; up and down a long upper slope and a round lower curve. v: the
// apex's height (the torso's own: 0 the hips, 1 the neck); d: how far it stands out (m); lo, hi: how far below and above the apex it
// reaches (v); apart, wide: the domes' centres either side of the middle and their half-width (radians round the ring); fill: how much
// of the valley between them the suit fills (0 a cleft to the body, 1 none); pow: the lower curve's fullness (under 1 rounder); top: the
// upper slope's (over 1 a longer, straighter slope). dev/scenarios/closeup.js --arg form= reshapes them live
// lumbar: the small of her back drawn in, [metres, v, half-width in v], so the glutes rise out of a hollow (a straight back made them a
// bump stuck on)
// (round 1, against the design sheets in dev/scenarios/torso-lab.js: the bust's lower curve fuller and rounder, a hemisphere from the side
// where it was a cone; the glutes where they were, out of a hollowed small of the back, the cleft a little clearer)
const VEE_FORM = { bust: { v: 0.6, d: 0.07, lo: 0.17, hi: 0.25, apart: 0.62, wide: 0.55, fill: 0.45, pow: 0.8, top: 1 }, glutes: { v: -0.06, d: 0.03, lo: 0.16, hi: 0.3, apart: 0.46, wide: 0.56, fill: 0.24, pow: 1, top: 1 }, lumbar: [0.012, 0.22, 0.1], thigh: [0.11, 0.15] };
// her head in the suit, in one place (the old head's shape; since 2026-10-19 only the measuring stick for the sheet head's size)
// (neck: her neck's girth against the build's; flare: how much wider its foot is, and over what share of it; top: how much wider under
// the jaw)
// (2026-10-06, night: a pole under the jaw in clay, 6 cm across with a turtleneck's block at its foot; the user, watching: "the biggest
// thing missing for her to make her face look right is a slightly thicker neck/throat, It's WAY too thin". Now 8.8 cm, about half her
// head's width (the references' slender necks are 40-45%; a person's ~70%), the throat as full as the nape (it was 80% as deep), the
// foot 20% wider over its lower 45% into the shoulders' top, a touch wider under the jaw)
// (seat: the head seated that far down its point; the user, watching the fuller neck: "Now her neck+body suit is a bit too long, like
// distance of her head to her torso", then "the distance between her head and torso vs the provided design sheet, doesn't match".
// Measured (dev/scenarios/proportions.js) against the pair sheet's front view, in heads below the chin: the neck widening into the
// shoulders 0.21, the shoulder line 0.41, the bust's apex 1.07; hers at -0.006 were 0.30 (with the neck fuller), 0.60, 1.24. At -0.05:
// ~0.2, ~0.47, ~1.12)
// where each hero's data lines run (GDD 16.1; the user, 2026-10-06, night: "small little data lines, razer thin streaks here and there
// across the body for a stylish look"): [part, along from, round from, along to, round to, width in mm, dashes, phase]. Part 0 the torso
// (along its v; round its θ: 0 her right, a quarter round her front, three quarters her back), 1 the neck (θ 0 the face's way), 2 and 3
// the right and left arm (along u from the shoulder; θ 0 the arm's front, a quarter round the hero's right). Hers few and off the middle,
// up from the core and over one shoulder; his more, in pairs, a machine's, none on his forearms (wrapped). Below the waistband they'd
// be under the trousers, so none start there
const _Q = Math.PI / 2, _B = Math.PI * 1.5;
const SUIT_LINES = {
  vee: [[0, 0.35, _B, 0.6, _B, 1.6, 3, 0], [0, 0.32, _B + 0.2, 0.47, _B + 0.9, 1.4, 0, 0.3], [0, 0.32, _B - 0.2, 0.43, _B - 0.75, 1.4, 0, 0.6],
    [0, 0.7, _B + 0.45, 0.8, _B + 0.8, 1.3, 0, 0.1], [0, 0.74, _B - 0.5, 0.82, _B - 0.78, 1.3, 2, 0.5], [0, 0.86, _Q + 0.3, 0.84, _Q + 0.75, 1.2, 0, 0.8],
    [0, 0.4, Math.PI - 0.05, 0.55, Math.PI + 0.05, 1.2, 2, 0.2], [2, 0.1, _Q, 0.4, _Q + 0.1, 1.4, 0, 0.4], [3, 0.6, -_Q, 0.9, -_Q - 0.2, 1.3, 3, 0.7], [1, 0.35, Math.PI - 0.45, 0.62, Math.PI - 0.6, 1.1, 0, 0.9]],
  // (his torso's and neck's went to CLYDE_TRACES, 2026-10-06, night; the two down his upper arms, straight already, stay)
  clyde: [[2, 0.04, _Q, 0.38, _Q, 1.6, 0, 0.35], [3, 0.04, -_Q, 0.38, -_Q, 1.6, 0, 0.75]],
};
// Clyde's lines on his torso and neck (the user, 2026-10-06, night: "like current lines in in neck going into his
// chest or something, and not like shaky rounded lines, like tech patterns"; his were drawn round the body by θ, so over the chest's
// curve they bent and wavered): paths on his bind pose seen flat from the front or from behind (skinChart: x across, + his left; y up; in
// metres: the hip 1.0, the core's centre 0, 1.123 on the back, the waist 1.06-1.12, the pecs' lower edge 1.29, their fullest 1.32-1.40,
// the sternal notch 1.53, the neck's top 1.678), so a line is straight on him and a bend sharp, however the body curves under it. Each
// { f: 1 the front, -1 the back, w: width in mm, m: drawn again mirrored on his right, p: a pad at its start (a), its end (b), s: how far
// the light has run when it starts (metres from the core: up the spine first, then from the neck down into the chest), pts: x, y, ... }.
// A circuit board's traces: a bus of three down each side of the neck, bending 45° out over the collarbones and down onto the chest,
// peeling off into pads, the inner one jogging in toward the sternum; one down the sternum; a branch to his left shoulder, a stub on his
// right; a pair up the spine from the core, two out of it to the lats. (The user, seeing it: "WOW I just saw Clyde's pattern popup in my
// viewer, ITS SO GOOD!"; the other option, the suit's panels outlined, went)
const CLYDE_TRACES = {
  circuit: [
    { f: 1, w: 1.0, m: true, p: 'ab', s: 0.55, pts: [0.024, 1.655, 0.024, 1.54, 0.082, 1.482, 0.082, 1.37, 0.055, 1.343, 0.055, 1.3] },
    { f: 1, w: 1.0, m: true, p: 'ab', s: 0.55, pts: [0.033, 1.648, 0.033, 1.5437, 0.091, 1.4857, 0.091, 1.405] },
    { f: 1, w: 1.0, m: true, p: 'ab', s: 0.55, pts: [0.042, 1.641, 0.042, 1.5475, 0.1, 1.4895, 0.1, 1.44] },
    { f: 1, w: 1.0, p: 'ab', s: 0.6, pts: [0, 1.515, 0, 1.335] },
    { f: 1, w: 1.0, p: 'b', s: 0.78, pts: [0.1, 1.4895, 0.135, 1.4545, 0.178, 1.4545] },
    { f: 1, w: 1.0, p: 'ab', s: 0.72, pts: [-0.03, 1.47, -0.03, 1.425] },
    { f: -1, w: 1.0, p: 'b', s: 0, pts: [0.0065, 1.149, 0.0065, 1.62] },
    { f: -1, w: 1.0, p: 'b', s: 0, pts: [-0.0065, 1.149, -0.0065, 1.605] },
    { f: -1, w: 1.0, m: true, p: 'b', s: 0, pts: [0.0175, 1.1403, 0.06, 1.1828, 0.06, 1.31] },
  ],
};
// the paths as the shader takes them: segments [x0, y0, x1, y1] and [side, width, s at their start, brightness]; pads [x, y, radius (a
// ring; below 0 a dot), side]. A path may also have pr (its pads' radius), k (its brightness) and o (pads of their own, [x, y, r])
function traceSet(paths) {
  const seg = [], pad = [];
  for (const q of paths) for (const sg of q.m ? [1, -1] : [1]) {
    const P = q.pts || [], pr = q.pr || 0.0022; let at = q.s;
    for (let i = 0; i + 3 < P.length; i += 2) { const x0 = P[i] * sg, y0 = P[i + 1], x1 = P[i + 2] * sg, y1 = P[i + 3]; seg.push([x0, y0, x1, y1, q.f, q.w, at, q.k || 1]); at += Math.hypot(x1 - x0, y1 - y0); }
    if (q.p.includes('a')) pad.push([P[0] * sg, P[1], pr, q.f]); if (q.p.includes('b')) pad.push([P[P.length - 2] * sg, P[P.length - 1], pr, q.f]);
    for (const o of q.o || []) if (sg > 0 || o[0] !== 0) pad.push([o[0] * sg, o[1], o[2], q.f]);
  }
  return { seg, pad };
}
// Vee's marks (the user, 2026-10-10: "giver her data patters on the boobs like Clyde has them on throat and one on her womb area like the
// typical Succubus one, but then with the datapattern shape"): Clyde's traces in her warm white, on her bind seen flat from the front
// (her landmarks there: the neck's base 1.50, the sternal notch 1.48, the bust fullest at y 1.32, x ±0.074, its underside 1.25; the waist
// narrowest at 1.18, her trousers' waistband top at 1.15 in front, so the crest sits on the 8 cm of belly above it, its tail running on
// under the cloth). The bus on her chest and the hearts on her belly, always on (picked 2026-10-12); the light runs
// down from the throat over the chest, out of the crest's middle
// (picked 2026-10-12, the user: on her chest "I like 'The bus' keep that, for her belly/womb I like the hearts": the frame, the chip,
// the thorns and the crest's bus deleted with their Try options rows)
const VEE_MARKS = [
  // the bus: Clyde's own, down from her throat in three, 45° out over the collarbones and down onto each breast, one down the sternum
  { f: 1, w: 0.9, m: true, p: 'ab', s: 0, pts: [0.018, 1.55, 0.018, 1.485, 0.05, 1.453, 0.05, 1.35] },
  { f: 1, w: 0.9, m: true, p: 'ab', s: 0, pts: [0.027, 1.545, 0.027, 1.4887, 0.059, 1.4567, 0.059, 1.385, 0.078, 1.366] },
  { f: 1, w: 0.9, m: true, p: 'ab', s: 0, pts: [0.036, 1.54, 0.036, 1.4925, 0.068, 1.4605, 0.068, 1.415] },
  { f: 1, w: 0.9, p: 'ab', s: 0.06, pts: [0, 1.47, 0, 1.3] },
  // the hearts: each arm of the crest in three runs, a closed loop on its outer side (the reference's heart), a prong in from its middle,
  // a barb at its top
  { f: 1, w: 1.0, m: true, p: 'b', s: 0, pts: [0.012, 1.14, 0.012, 1.158, 0.048, 1.194, 0.048, 1.228, 0.066, 1.246] },
  { f: 1, w: 0.9, m: true, p: '', s: 0.08, pts: [0.048, 1.198, 0.064, 1.214, 0.064, 1.226, 0.057, 1.233, 0.048, 1.224] },
  { f: 1, w: 0.9, m: true, p: 'b', s: 0.1, pts: [0.048, 1.215, 0.034, 1.229, 0.034, 1.244] },
  { f: 1, w: 0.9, m: true, p: 'b', pr: -0.0017, s: 0.16, pts: [0.06, 1.24, 0.074, 1.24] },
  { f: 1, w: 0.9, m: true, p: '', s: 0, pts: [0, 1.174, 0.009, 1.165, 0, 1.156], o: [[0, 1.165, -0.0022]] },
];
const SUIT_WHITE = { vee: '#ffeedd', clyde: '#d8e8ff' }, SUIT_CORE_V = { vee: 0.31, clyde: 0.285 }; // (the two whites: hers warm, his cool)

// (under her trousers, 2026-10-06, night, the user: "Unlike a human's butt that gets like flattened a little by their pants and more
// defined and attractive since it's so soft, our Vee's 3D butt is hard and when the pants go over it, from the side prespective especially
// it looks even more bizzare": fabric presses soft glutes, so dressed, hers are a third shallower, their fullness a little higher, spread
// wider round her and the hollow between them closed; the bare suit keeps VEE_FORM's, as approved)
const VEE_DRESSED = { glutes: { d: 0.013, v: -0.045, wide: 0.64, fill: 0.5 } };
// her neck's girth, the sheet's (HEAD_SHEET.vee.girth: the sheet's neck is 0.53 of her head's width, the old head's 0.68, so a head on a
// pillar beside it); the skin is cached by it
const vNeck = () => HEAD_SHEET.vee.girth;
// (jaw, long, chin, face: the old head's shape, headGeometry; since the pick only the measuring stick for the sheet head's size)
const VEE_HEAD = { jaw: 0.46, long: 0.12, chin: 0.1, face: VEE_FACE, flare: [1.2, 0.45], top: 0.05, throat: 0.8, nape: 1.85, seat: -0.045 }; // (throat 0.8 and nape 1.85 of the neck's radius, 2026-10-19: the face sheet's)
const VEE_SUIT_W = [[-0.24, 0.1], [-0.18, 0.158], [-0.12, 0.174], [-0.06, 0.177], [0, 0.171], [0.06, 0.157], [0.12, 0.137], [0.18, 0.114], [0.24, 0.095], [0.3, 0.080], [0.36, 0.078], [0.42, 0.084], [0.48, 0.092], [0.54, 0.099], [0.6, 0.105], [0.66, 0.111], [0.72, 0.115], [0.78, 0.119]]; // (Alien X fem sculpt pass 3, 2026-12-01: graceful 15.4 cm hourglass waist into rounded deltoids)
// FB-1178: the user's whole-character refinement is the live default; the previous body remains available for comparison.
Variant.defs.sheetBody = { def: 'B', name: 'Bodies', short: 'Bodies', group: 'both',
  opts: [['A', 'Previous', 'the earlier bodies'], ['B', 'Refined', 'continuous chest and shoulder shapes, fitted proportions and trousers joined from waist to hem']],
  onSet() { Variant.rebuild('vee'); Variant.rebuild('clyde'); } };
// FB-1071: round 3's profile readings and fitted ratios: dev/refs/bodies/2026-10-28-round3/. Joint lengths and approved head/feet stay anchored.
const BODY_SHEET = {"clyde":{"torso":[[-0.227945,24,24,32,2],[-0.157808,125,56,69,2.1],[-0.070137,179,65,75,2.1],[0.0,188,65,75,2.1],[0.131507,170,60,70,2.15],[0.263014,173,62,72,2.2],[0.394521,203,86,78,2.25],[0.508493,249,110,83,2.3],[0.613699,282,112,87,2.3],[0.718904,308,112,87,2.25],[0.789041,328,102,85,2.15],[0.876712,326,70,82,2.1],[0.929315,252,62,78,2.05],[0.981918,180,49,73,2],[1.034521,126,32,66,2],[1.087123,96,25,60,2]],"torsoPx":365,"upperArm":{"span":190,"rows":[[0,77,40,39,2],[0.18,81,44,44,2],[0.38,75,42,42,2],[0.58,69,40,39,2.05],[0.78,63,35,34,2.1],[1,54,28,29,2.2]]},"forearm":{"span":175,"rows":[[0,54,28,29,2.2],[0.18,74,38,34,2.3],[0.35,76,39,35,2.4],[0.52,66,34,30,2.4],[0.74,48,25,23,2.35],[1,32,19,19,2.3]]},"thigh":{"span":275,"rows":[[0,105,51,68,2.05],[0.18,103,58,68,2.05],[0.38,94,59,61,2.1],[0.6,81,53,50,2.1],[0.82,66,42,39,2.2],[1,55,34,29,2.35]]},"shin":{"span":280,"rows":[[0,55,34,29,2.35],[0.16,70,33,42,2.3],[0.3,76,29,48,2.25],[0.48,62,22,38,2.35],[0.67,47,17,27,2.45],[0.84,35,16,19,2.4],[1,36,19,18,2.3]]},"fit":{"arm":1,"leg":0.78}},"clydeB":{"torso":[[-0.227945,30,26,32,2],[-0.157808,150,60,68,2.05],[-0.070137,222,74,80,2.1],[0.0,236,78,82,2.15],[0.131507,236,80,80,2.25],[0.263014,238,82,80,2.3],[0.394521,250,88,84,2.3],[0.508493,266,96,88,2.3],[0.613699,280,104,92,2.3],[0.718904,290,108,94,2.25],[0.789041,292,104,92,2.2],[0.876712,282,84,86,2.1],[0.929315,234,66,80,2.05],[0.981918,176,50,72,2],[1.034521,126,36,64,2],[1.087123,98,28,58,2]],"torsoPx":365,"upperArm":{"span":190,"rows":[[0,108,56,56,2.05],[0.18,120,63,63,2.05],[0.38,116,62,62,2.05],[0.58,106,57,56,2.1],[0.78,92,48,47,2.15],[1,78,41,41,2.2]]},"forearm":{"span":175,"rows":[[0,78,41,41,2.2],[0.18,100,51,49,2.25],[0.35,102,52,49,2.3],[0.52,88,45,42,2.3],[0.74,68,36,35,2.25],[1,50,27,27,2.2]]},"thigh":{"span":275,"rows":[[0,118,58,74,2.05],[0.18,116,64,74,2.05],[0.38,106,64,66,2.1],[0.6,92,58,56,2.1],[0.82,78,48,46,2.2],[1,66,40,36,2.3]]},"shin":{"span":280,"rows":[[0,66,40,36,2.3],[0.16,80,38,48,2.25],[0.3,80,33,48,2.25],[0.48,62,25,35,2.3],[0.67,50,21,27,2.35],[0.84,44,20,23,2.3],[1,46,23,23,2.25]]},"fit":{"arm":1.0,"leg":0.84}},"vee":{"torso":[[-0.201429,30,25,27,2],[-0.1175,165,45,48,2],[0.0,181,47,51,2],[0.1175,158,43,45,2],[0.23,112,39,40,2],[0.33,90,37,38,2],[0.44,101,38,38,2],[0.56,118,40,41,2],[0.66,128,41,43,2],[0.76,136,39,43,2.05],[0.84,140,36,41,2.05],[0.896,129,33,38,2],[0.945,90,28,34,2],[0.985,58,24,30,2]],"torsoPx":280,"upperArm":{"span":118,"rows":[[0,35.6,17.8,17.8,2],[0.18,35.2,17.8,17.8,2],[0.4,33.4,17.5,17.4,2],[0.65,30.4,15.6,15.5,2.05],[0.84,28.1,14.2,14.2,2.1],[1,26.8,13.4,13.4,2.15]]},"forearm":{"span":132,"rows":[[0,32.3,16.15,16.15,2.15],[0.22,35.6,17.8,17.8,2.2],[0.4,33.6,16.8,16.8,2.25],[0.62,29.0,14.5,14.5,2.25],[0.82,25.4,12.7,12.7,2.2],[1,23.2,11.6,11.6,2.15]]},"thigh":{"span":230,"rows":[[0,84,48,51,2],[0.18,87,49,52,2],[0.38,82,46,48,2.05],[0.62,68,39,40,2.1],[0.82,55,32,30,2.15],[1,47,27,23,2.25]]},"shin":{"span":220,"rows":[[0,47,27,23,2.25],[0.16,54,25,32,2.2],[0.32,56,21,37,2.15],[0.52,48,17,29,2.2],[0.74,35,13,20,2.3],[1,28,13,15,2.25]]},"fit":{"arm":0.91,"leg":0.77}}}; // (clydeB: lean sculpted V-taper warrior torso + huge muscular deltoids/biceps/forearms + sturdy legs matching concept_8; Vee untouched)
// A ring measured in two views, with its own squareness. The limb frame's X faces ahead, Z sideways.
function sheetLimb(rows, u, th) {
  const w = headSection(rows,u,1), f = headSection(rows,u,2), b = headSection(rows,u,3), p = headSection(rows,u,4), c = Math.cos(th), s = Math.sin(th);
  return Math.pow(Math.pow(Math.abs(c)/(c>=0?f:b),p)+Math.pow(Math.abs(s)/w,p),-1/p);
}
function sheetBodyShape(who,b,look,S) {
  const isCB = who === 'clyde' && Variant.is('cLook', 'B');
  const D = isCB ? BODY_SHEET.clydeB : BODY_SHEET[who], he = who === 'clyde', k = b.torso / D.torsoPx, measured = D.torso.map(([v,w,f,bk,p])=>[v,w*k/2,f*k,bk*k,p]);
  const torsoRows = S.torsoRows.map((r) => {
    const v=r[0], blend = sstep(he?0.16:-0.22,he?0.38:-0.02,v)*(1-sstep(he?0.82:0.80,he?0.94:0.93,v)), w=headSection(measured,v,1), f=headSection(measured,v,2), bk=headSection(measured,v,3);
    // FB-1071: Vee's sheet hips/waist and sloped yoke, keeping the fixed arm ports bridged. Clyde keeps round 2's narrow hips.
    const a=r.slice();a[1]=lerp(r[1],w,blend);a[2]=lerp(r[2],f,blend);a[3]=lerp(r[3],bk,blend);a[4]*=1-blend;a[5]*=1-blend;return a;
  });
  // FB-1176: blend back above the pecs, not through them; skip swollen Alien-X chest depth override on Void-Ronin Clyde B
  if(he && !isCB){const front=[[.72,.149],[.82,.142],[.90,.132],[.96,.118],[1.02,.0987],[1.06,.080]],scale=b.torso/.485;
    for(const r of torsoRows){if(r[0]>=.72&&r[0]<1.06)r[2]=headSection(front,r[0],1)*scale;if(r[0]>=.72)r[4]=0;}}
  if(isCB){const front=[[.72,.160],[.82,.156],[.90,.140],[.96,.118],[1.02,.094],[1.06,.074]],scale=b.torso/.558;
    for(const r of torsoRows){if(r[0]>=.72&&r[0]<1.06)r[2]=headSection(front,r[0],1)*scale;if(r[0]>=.72)r[4]=0;}
    // (2026-12-03, round 2, concept_8's side views in head units: from the side he was a plank, 0.1 to 0.4 of a head leaner than the sheet
    // from the ribs to the shoulders. A barrel: the chest carried forward from the ribs up to the collarbones, the back out from the lats up
    // over the shoulder blades into the trapezius; the widths, the front view, as they were)
    for(const r of torsoRows){const v=r[0],up=1-sstep(1.15,1.26,v);
      r[2]+=(CLYDE_B_DEEP[0]*sstep(.44,.70,v)+CLYDE_B_DEEP[1]*sstep(.86,1.0,v))*up*scale;
      r[3]+=(CLYDE_B_DEEP[2]*sstep(.44,.72,v)+CLYDE_B_DEEP[3]*sstep(.90,1.04,v))*up*scale;}}
  torsoRows.monotone=true;torsoRows.sheetBase=S.torsoRows;torsoRows.sheetAnchor=he?[.16,.30,1.04,1.12]:[-.22,-.02,.84,.94];torsoRows.sheetPower=torsoRows.map((r)=>[r[0],lerp(look.round,headSection(measured,r[0],4),sstep(he?0.16:-0.22,he?0.38:-0.02,r[0])*(1-sstep(he?0.82:0.80,he?0.94:0.93,r[0])))]);
  // Broad shallow changes in the same envelope: Clyde's pec/scapula planes; Vee's delicate clavicle hollow, solar-plexus tuck & Alien-X spinal furrow.
  torsoRows.sheetFeatures = he
    ? [[0.003,0.65,0.21,Math.PI/2,0.95],[0.009,0.66,0.145,1.05,0.5],[0.009,0.66,0.145,2.09,0.5],[-0.005,0.69,0.2,Math.PI/2,0.10],[-0.005,0.73,0.23,Math.PI*1.5,0.9]]
    : [[-0.0045,0.87,0.08,Math.PI/2,0.24],[-0.0035,0.43,0.10,Math.PI/2,0.28],[-0.0055,0.56,0.26,Math.PI*1.5,0.17]];
  if (S.torsoRows.form) torsoRows.form = he ? S.torsoRows.form : { ...S.torsoRows.form, bust: VEE_BUST };
  if(!he)torsoRows.sheetDensity=[36,64]; // Alien X fem: silky vertical & circumferential resolution across bust hemisphere and hourglass waist
  const limbRows=(a,c,L0,L1)=>{
    const A=D[a],C=D[c],e=L0/(L0+L1),fit=D.fit[a==='upperArm'?'arm':'leg'],rows=A.rows.map(([t,w,f,bk,p])=>[t*e,w/2*L0/A.span*fit,f*L0/A.span*fit,bk*L0/A.span*fit,p]);
    // Shared joint is measured once; taper over the first forearm/shin interval instead of a mismatched seam at the elbow/knee.
    for(const [t,w,f,bk,p] of C.rows.slice(1))rows.push([e+t*(1-e),w/2*L1/C.span*fit,f*L1/C.span*fit,bk*L1/C.span*fit,p]);
    return rows;
  };
  const arms=limbRows('upperArm','forearm',b.ua,b.fa),legs=limbRows('thigh','shin',b.th,b.sh), ae=b.ua/(b.ua+b.fa),le=b.th/(b.th+b.sh);
  const armRad=S.armRad.map((old,i)=> (u,th)=>{const blend=sstep(0.08,0.22,u)*(1-sstep(0.88,0.99,u)), r=sheetLimb(arms,u,th), bulge=he?0.003*Math.exp(-(((u-ae*0.62)/0.12)**2))*Math.max(0,Math.cos(th))**2:0;return lerp(old(u,th),r+bulge,blend)*(he?1:1-.02*(1-sstep(0,.22,u))*Math.max(0,(i?1:-1)*Math.sin(th))**2);});
  const legRad=(side)=>{const old=S.legRad(side);return (u,th)=>{const blend=sstep(0.06,0.24,u)*(1-sstep(0.86,0.97,u)),r=sheetLimb(legs,u,th),knee=0.003*Math.exp(-(((u-le)/0.055)**2))*Math.max(0,Math.cos(th))**4;return lerp(old(u,th),r+knee,blend);};};
  // The ribbon still samples approved A; changing the sheet's shoulders must never change its approved fit.
  return {...S,torsoRows,armRad,legRad,approvedShape:S};
}
function suitShape(who, b, look, body = Variant.get('sheetBody')) {
  const R = b.r, he = who === 'clyde';
  const eA = b.ua / (b.ua + b.fa), eL = b.th / (b.th + b.sh); // where the elbow and the knee fall along the limb
  // [u, girth, front, back, side]: girth in metres; the bulges as fractions of it
  // his (2026-10-06, the user's Alien X: "recreate that alien X look one for one... it's the body shape and design"): a deltoid
  // that caps the shoulder wide, the biceps forward, a forearm swelling hard below the elbow to a slim wrist; thighs lean at the
  // hip (the reference's hips are hardly wider than its waist), a long shin tapering to a thin ankle
  // (2026-10-06, round 1: the deltoid fuller at its top and below its peak, so the outline runs in one arc from the trapezius with no
  // dip under it; the elbow a little wider; the forearm the reference's club: a plateau from a sixth of the way down to nearly half,
  // 15 cm across, then a late, steady taper to a 7 cm wrist; it was a bulb under the elbow, then a cone)
  const fF = (f) => eA + (1 - eA) * f;
  // (round 2: the deltoid a cap, its lower part 12% fuller than the arm below and pinched in on the outside where it ends, 69-70% of the
  // height (pin, armRad), the biceps and triceps under it and the inner arm full; it was the round end of an even tube. The forearm's
  // club 5% fuller at its peak)
  // (round 3: the upper arm holds the pinch's line down to the elbow, no lump above it (deltoid, lump, club read as three); the
  // biceps and triceps kept in profile by the front and back bulges)
  // (2026-10-06, night: the cap's side bulge 0.16/0.24/0.12 → 0.1/0.15/0.08: from the front it stood past the shoulder line, part of "too wide")
  const ARMC = [[-0.06, R.ua * 0.85, 0, 0, 0.05], [0.0, R.ua * 1.06, 0.03, 0.05, 0.1], [eA * 0.2, R.ua * 1.12, 0.04, 0.06, 0.15], [eA * 0.4, R.ua * 1.04, 0.08, 0.06, 0.08], [eA * 0.58, R.ua * 0.98, 0.18, 0.12, 0.04], [eA * 0.73, R.ua * 0.95, 0.28, 0.2, 0], [eA * 0.86, R.ua * 0.9, 0.06, 0.06, 0],
    [eA, R.fa * 1.08, 0, 0.04, 0.04], [fF(0.12), R.fa * 1.04, 0.04, 0.04, 0.24], [fF(0.28), R.fa * 1.21, 0.06, 0.04, 0.3], [fF(0.42), R.fa * 1.19, 0.04, 0.02, 0.3], [fF(0.55), R.fa * 0.99, 0.02, 0, 0.26], [fF(0.7), R.fa * 0.82, 0, 0, 0.22], [fF(0.84), R.fa * 0.68, 0, 0, 0.2], [0.97, R.fa * 0.6, 0, 0, 0.18], [1.02, R.fa * 0.56, 0, 0, 0.16]];
  // (2026-10-06, round 1: the calf a little higher and the shin under it slimming faster, to the reference's widths: 6.7% of the height
  // at the calf, 5% a third of the way down, 2.7% at three fifths; it stayed a fifth fuller all down the lower leg)
  const fL = (f) => eL + (1 - eL) * f;
  // (round 2: the knee a touch slimmer and the calf fuller at its peak, calf to knee 1.3 as the reference's, 1.17 before)
  // (and the thigh's back full at its top, the lower buttock, so the glutes round into it at a fold, not a shelf over a thin thigh)
  // (round 3: the hamstrings full at their top, so the glute falls into the thigh no faster than its own slope; the shin's narrowest
  // up at 9-10% of the height, flaring into the instep below it)
  // (2026-10-06, from the side, after Vee's: the thigh ~1.43 the calf's depth, a man's, where it was 1.18: the quadriceps fuller in front
  // down to the teardrop above the knee, the hamstrings behind; the calf a little leaner)
  const LEGC = [[-0.05, R.th * 1.0, 0.04, 0.3, -0.2], [0.04, R.th * 1.12, 0.1, 0.62, -0.28], [0.1, R.th * 1.08, 0.16, 0.46, -0.2], [eL * 0.34, R.th * 1.04, 0.22, 0.16, -0.08], [eL * 0.6, R.th * 0.92, 0.2, 0.1, -0.02], [eL * 0.8, R.th * 0.8, 0.14, 0.02, 0.02], [eL, R.sh * 0.82, 0.08, 0, 0],
    [fL(0.12), R.sh * 1.04, 0.02, 0.22, 0.08], [fL(0.28), R.sh * 0.86, 0, 0.14, 0], [fL(0.42), R.sh * 0.66, 0, 0.06, 0], [fL(0.6), R.sh * 0.5, 0, 0.03, 0], [fL(0.72), R.sh * 0.46, 0, 0.02, 0], [fL(0.86), R.sh * 0.48, 0, 0, 0], [0.97, R.sh * 0.52, 0, 0, 0]]; // (the ankle a man's, 2.8 cm, over the sock foot: the reference's 2.3 was spindly over it, 2026-10-06)
  const ARM = he ? ARMC : [[-0.04, R.ua * 0.74, 0, 0, 0], [0.03, R.ua * 0.92, 0.02, 0.03, 0.02], [eA * 0.26, R.ua * 1.0, 0.04, 0.05, he ? 0.04 : 0.06], [eA * 0.58, R.ua * 0.98, he ? 0.16 : 0.1, 0.08, 0], [eA * 0.86, R.ua * 0.86, 0.04, 0.02, 0],
    [eA, R.fa * 0.86, 0, 0.04, 0], [eA + (1 - eA) * 0.24, R.fa * 1.06, 0.04, 0.02, he ? 0.1 : 0.06], [eA + (1 - eA) * 0.6, R.fa * 0.82, 0, 0, 0.02], [0.96, R.fa * 0.6, 0, 0, 0]];
  const hk = 1; // (her thighs were fuller: "a bit much", 2026-10-06; the references are slender)
  // (hers, 2026-10-06, image 20: the thigh's top no wider than the hip's line (the joints are 10 cm out, so its radius is the hips'
  // width), tapering all the way to a knee 4.3 cm in radius, a calf, an ankle of 2.2; they were a fifth fuller, the knee 5 cm)
  // (and from the side, the same day, the user: "Her thighs are also very thin, her thigh to calves ratio don't match at all, from the
  // side": a thigh is deeper than it is wide, the quadriceps in front, the hamstrings behind; mid-thigh 17.5 cm deep where it was 15.4,
  // the calf a little leaner, so the thigh is ~1.45 the calf's depth as a person's, not 1.2. From the front it stays as it was, +5%)
  const tb = !he && VEE_FORM.thigh ? VEE_FORM.thigh : [0.14, 0.2]; // (her thigh's top behind, under the glutes: VEE_FORM.thigh)
  // (her thighs' tops narrower from the front, the hips' line, 2026-10-06, night: "tone her hip down")
  const LEG = he ? LEGC : [[-0.05, R.th * 1.02 * hk, 0.04, tb[0], -0.12], [0.04, R.th * 1.05 * hk, 0.1, tb[1], -0.11], [eL * 0.34, R.th * 0.95 * hk, 0.16, 0.14, -0.03], [eL * 0.76, R.th * 0.7, 0.12, 0.06, 0], [eL, R.sh * 0.76, 0.08, 0, 0],
    [eL + (1 - eL) * 0.26, R.sh * 0.96, 0, 0.16, 0.02], [eL + (1 - eL) * 0.62, R.sh * 0.6, 0, 0.04, 0], [0.97, R.sh * 0.38, 0, 0, 0]];
  // the torso, the suit's: the shoulders slope down into the arms (the shirt's square shoulder line stood up past them like pads),
  // the hips widen to take the tops of the thighs in (her more: the hip line)
  // the torso, the suit's: its top rebuilt from the shoulder joints (2026-10-06: the arms' tops stood up as pads because the torso was
  // narrower than the joints at their height; found by hiding the arms, then the torso, on the model sheet): full width across the
  // collarbones at the joints, then the trapezius sloping up to the neck; below, the chest held inside the joints so the arms hang
  // outside it (the references' lats flare under the armpit); the hips a little wider to take the thighs in (her more)
  const base = look.torso, nk = base[base.length - 1], sw = b.sw, own = he && look.own;
  // (his suit body's own rows, S, are the suit's as they stand up to the collarbones: CLYDE_BODIES.S)
  // (hers, 2026-10-06, measured off image 20 (dev/refs/alienx/20.spec.json; the user: "still looks no where near as sleek as the original
  // design reference"): her own half-widths from the crotch to the chest, one arc from the hips into a waist of ~10% of her height,
  // the hips' widest just above the crotch at ~18 cm a side; the depths, the bust and the glutes as her torso's. Her hips were a box
  // from 50% to 58% of her height, shorts, and the waist and hips a quarter wider than the reference's)
  // (with the forms, the base's own bulge behind, at the glutes, eased off: the glutes' domes make it, VEE_FORM)
  // (the hips' curve below the waist half as much, and the seat 1.8 cm less deep behind, 2026-10-06, night: "tone her hip down by like at least 35%")
  const veeRows = () => VEE_SUIT_W.map(([v, w0]) => { const r = [], L = VEE_FORM.lumbar, w = v < 0.3 ? 0.083 + (w0 - 0.083) * 0.5 : w0; profileAt(base, v, r); r[2] -= 0.034 * Math.exp(-(((v + 0.07) / 0.14) ** 2)) + L[0] * Math.exp(-(((v - L[1]) / L[2]) ** 2)); return [v, w, r[1], r[2], r[3], r[4]]; });
  const below = own ? base.filter((r) => r[0] < 0.88) : !he ? veeRows() : base.filter((r) => r[0] < 0.8).map(([v, w, f, bk, bu, gl]) => {
    const wc = Math.min(w, lerp(w, sw * (he ? 0.96 : 0.9), sstep(0.55, 0.8, v))) * (1 + (he ? 0.07 : 0.06) * sstep(0.32, 0.02, v) * sstep(-0.3, -0.12, v));
    if (!he) return [v, wc, f, bk, bu, gl];
    // his: the lats flaring under the arms (the reference's V); the crotch drawn in (its bottom showed between the thighs as a box's);
    // from the side, the chest a plate over a flat belly, the glutes round (he read as a tube in profile)
    const cr = sstep(-0.08, -0.24, v);
    return [v, wc * (1 + 0.09 * Math.exp(-(((v - 0.54) / 0.12) ** 2))) * lerp(1, 0.48, sstep(-0.1, -0.24, v)), f * lerp(1, 0.7, cr) * (1 - 0.1 * Math.exp(-(((v - 0.22) / 0.15) ** 2))), bk * lerp(1, 0.86, cr), bu * 2.2, gl * 2 + 0.016 * Math.exp(-(((v + 0.08) / 0.08) ** 2))];
  });
  const at = (v) => { const r = []; profileAt(base, v, r); return r; }, top = (v, w) => { const r = at(v); return [v, w, r[1], r[2], 0, 0]; };
  // (hers, 2026-10-06, the focused pass after the user's "start with Vee too": the shoulders slope from the joints up into a longer,
  // slimmer neck, as the reference's do; full width held to 0.92 then dropping to the neck, they read as a shelf with pads at its ends)
  // (her rows at and above the neck joint, 2026-10-19, FB-994: the front drawn back to just behind the chin, the back ramping out into the nape under
  // the skull, as the face sheet's profile (the joint's row 1.07 of the torso's, not 0.9: at 0.9 the nape stood proud of it as a ledge); before, her neck stood 0.17 of a head forward of the sheet's and 0.13 shallower, its back a step inside the skull's: dev/tools/neck-compare.py)
  let torsoRows = he ? [...below, top(0.86, sw * 0.96), top(0.92, sw * 0.92), top(0.96, lerp(sw * 0.62, nk[1], 0.35)), [1.0, nk[1], nk[2], nk[3], 0, 0]]
    // (2026-11-30, the procedural rebuild: the yoke carried out over the arms' tops (0.9/0.82/0.66 → 0.92/0.92/0.8 of the joints' width), so
    // the trapezius runs in one soft slope from the neck onto the deltoid; narrower, the arm's round cap stood above a flat shelf, a doll's
    // ball socket, in every close-up)
        // (the femininity pass, 2026-11-30: on the narrower joints (sw 0.122) the yoke slopes from the neck in one soft convex line, ~25°, onto
    // rounded shoulders, no flat table at the top: held at 0.88 only to 0.865, then falling away through 0.91 / 0.95)
    // (Alien X fem sculpt pass 3, 2026-12-01: snug armpit bridge at v=0.835..0.870, then a long graceful concave trapezius sweep into the slender swan neck)
    : [...below, top(0.835, sw * 0.90), top(0.870, sw * 0.85), top(0.905, sw * 0.72), top(0.942, sw * 0.52), top(0.972, lerp(sw * 0.36, nk[1] * 0.86, 0.5)), [1.0, nk[1] * 0.85, nk[2] * 0.9, nk[3] * 1.07, 0, 0],
      ...(() => { const rn = R.neck * vNeck(); return [[1.04, rn * 1.14, rn * 0.75, rn * 1.4, 0, 0], [1.1, rn * 0.98, rn * 0.55, rn * 1.6, 0, 0]]; })()], vTop, vSkin = 0, neckIn = false;
  // (hers above the neck joint, 2026-10-06, night: the skin carries her torso on to 1.1 of its length, and past its last row it held that
  // row's width, 8.4 cm round a 6.5 cm neck: a turtleneck's block under the neck in clay. Now it narrows into the neck's own girth)
  if (!he) vTop = 1.1; // (read to 1.1: torsoXZ holds a ring past vTop at vTop's)
  if (!he) torsoRows.form = { ...VEE_FORM, glutes: { ...VEE_FORM.glutes, ...VEE_DRESSED.glutes } }; // (her bust and glutes as shapes: VEE_FORM, torsoXZ; pressed by her trousers, which she always wears)
  // his: the trapezius, a long slope from the shoulder joints up the neck (the reference's neck rises out of it, as thick as the
  // head); above the neck joint the rows run on up the spine's line, the back deeper than the front, the top tucked inside the neck
  // (2026-10-06, round 1 of the Alien X sculpt: the yoke 5 cm lower, the torso 5 cm shorter and the neck as much longer. The rows above the
  // shoulders are placed in metres above the neck joint (dz), so the yoke keeps its shape whatever the torso's length: the trapezius
  // one straight slope of ~26° from where it leaves the neck to the deltoids' tops, as the reference's, which leaves the neck at 87% of
  // the height and reaches the deltoids at 82-83%; it rose from 90% at 32° and swallowed the neck)
  // (the slope a touch concave, steeper where it leaves the neck, as the reference's: 32° there, 20-23° on toward the shoulder; from the
  // neck to just past the shoulder joints, so it fits any of his bodies: for S, 0.089 m from the middle where it leaves the neck to 0.252
  // at the joints' height. k: the depths in the body's own, S's 0.13)
  if (he) { const nr = R.neck, vz = (dz) => 1 + dz / b.torso, k = R.torsoD / 0.13, tt = (dz) => [[0, 1], [0.02, 0.706], [0.038, 0.448], [0.056, 0.2025], [0.074, 0]].find((q) => q[0] === dz)[1];
    const trap = (dz) => [vz(dz), lerp(nr * 1.11, sw * 1.05, tt(dz)), lerp(nr * 0.875, 0.095 * k, tt(dz)), lerp(nr * 1.075, 0.104 * k, tt(dz)), 0, 0]; vTop = vz(0.11);
    // (S's pecs' top rounds up into its collarbones; dropping 3 cm in 2, it caught the rim as a hard line across the chest)
    const sh = own ? [[vz(-0.05), sw, 0.113, 0.1061, 0.03, 0]] : [[-0.26, 0.02, 0.035, 0.05, 0, 0], top(0.86, sw * 0.98), top(vz(-0.05), sw)];
    torsoRows = [...(own ? below : [sh.shift(), ...below]), ...sh, [vz(-0.025), sw * 1.04, 0.104 * k, 0.108 * k, own ? 0.018 : 0, 0], [...trap(0).slice(0, 4), own ? 0.006 : 0, 0], trap(0.02), trap(0.038), trap(0.056), trap(0.074), [vz(0.092), nr * 0.98, nr * 0.68, nr * 0.98, 0, 0], [vTop, nr * 0.84, nr * 0.52, nr * 0.9, 0, 0]];
    // (S's yoke and neck are its own rows, up into the head: the tubes' torso carries the neck, the one skin's stops at the old top)
    // (the sheet's head, Try options → His head → The sheet: his neck slimmed to 0.8 above the trapezius, eased in from 3 to 8 cm above the
    // neck joint: at 14 cm it was wider than the sheet's narrower jaw; the sheet's neck is 0.79 of his head. Above 9 cm the rows, inside his
    // head, drawn in by up to half: their top stood out round the narrower jaw as a flange. The trapezius as approved)
    // (0.75 and 0.8 above 9 cm, 2026-10-19, FB-994: at 0.55 and 0.6 the column between the jaw and the trapezius was a stalk under a shelf; the
    // sheet's neck is thick, its back under the skull)
    const yoke = !look.yoke ? null : look.yoke.map((r) => { const k = lerp(1, HEAD_SHEET.clyde.girth, sstep(0.03, 0.08, r[0])) * lerp(1, 0.75, sstep(0.09, 0.2, r[0])), kd = lerp(1, 0.9, sstep(0.03, 0.08, r[0])) * lerp(1, 0.8, sstep(0.09, 0.2, r[0])); return [r[0], r[1] * k, r[2] * kd, r[3] * kd, ...r.slice(4)]; });
    if (own && yoke) { torsoRows = [...below, ...yoke.map((r) => [vz(r[0]), ...r.slice(1)])]; vSkin = vTop; vTop = torsoRows[torsoRows.length - 1][0]; neckIn = true; } }
  const row = [0, 0, 0, 0]; let rowR = null, rowU = NaN;
  // (the row at u kept from the last call: the same for every θ round a ring)
  const girth = (rows, u, th, flat = 1) => { if (rows !== rowR || u !== rowU) { profileAt(rows, u, row); rowR = rows; rowU = u; } const co = Math.cos(th), si = Math.sin(th), g = row[0] * (1 + row[1] * Math.max(0, co) ** 2 + row[2] * Math.max(0, -co) ** 2 + row[3] * si * si); return g * (1 - (1 - flat) * si * si); };
  // his limbs' tops round off inside the body: the thigh's stood out past the hip as a shelf, the deltoid's above the trapezius as a knob
  // (the arm's in metres along it, Lc: its top 5 cm above the joint, squarer than a circle, so the cap reaches out under the trapezius'
  // line as the reference's does, 0.29 m from the middle at 82% of the height)
  const Lc = b.ua + b.fa, domeA = (u) => { const d = (0.02 - u * Lc) / 0.07; return d > 0 ? Math.cbrt(Math.max(0.05, 1 - d * d * d)) : 1; }, domeL = he && look.own ? (u) => u < 0.06 ? Math.sqrt(Math.max(0.1, 1 - ((0.06 - u) / 0.112) ** 2)) : 1 : (u) => u < 0.03 ? Math.sqrt(Math.max(0.1, 1 - ((0.03 - u) / 0.09) ** 2)) : 1;
  // (his deltoid's top rises over the joint, as a shoulder's does, and rounds off under the trapezius)
  // (inS: which side of the ring is the body's, −1 the right arm, +1 the left, as the legs'; his deltoid's pinch is on the outside only)
  // (what depends on u alone kept from the last call, as girth's row: the same for every θ round a ring)
  // (hers, 2026-10-06: the cap rounds off over 6 cm, not 4, so it sinks under the sloped shoulder; it stood above it as a pad)
  // (2026-11-30: the rounding starts a little lower down the arm (u 0.1, was 0.08) and narrows the cap's top more (0.64 of the girth at the
  // joint, was 0.75), so it sinks under the wider yoke: no knob over the shoulder line)
  // (the femininity pass, 2026-11-30: on her slimmer arm the cap rounds over a longer run (to u 0.13 over 0.17), so the shoulder is one soft
  // curve off the sloped yoke, not a corner)
  const domeV = (u) => u < 0.125 ? Math.sqrt(Math.max(0.12, 1 - ((0.125 - u) / 0.155) ** 2)) : 1;
  const pin = (u) => 0.2 * Math.exp(-(((u - eA * 0.65) / 0.13) ** 2)), armRadS = (inS) => { let lu = NaN, ld = 1, lp = 0; return (u, th) => { if (u !== lu) { lu = u; ld = he ? domeA(u) : domeV(u); lp = he ? pin(u) : 0; } return girth(ARM, u, th, u > eA ? (he ? 0.92 : 0.86) : 0.94) * ld * (lp ? 1 - lp * Math.max(0, -inS * Math.sin(th)) ** 2 : 1); }; }, armRad = [armRadS(-1), armRadS(1)];
  // (his thighs: the inner side full at the top, the adductors, so they meet at the crotch while the outer line stays lean; the
  // ring's +Z is the hero's right, so the inner side is −Z on the right leg, +Z on the left)
  // (and the outer side of the top lean: the hip line is the thighs' outer edge, 6.5 cm outside joints at ±0.1 m, and it stood 3.5 cm
  // per side past the reference's; 2026-10-06, round 1)
  // (round 2, S: the inner side fuller a little lower, so the thighs part under the crotch in a V, and the outer side leaner and over a
  // wider arc (lp: the hip's outline was the back-outer diagonal, which the lean hardly touched); it parted all at once at 48%, a
  // swimsuit's bottom)
  const add = (u) => (he && look.own ? 0.5 : 0.32) * (1 - sstep(he && look.own ? 0.07 : 0.04, eL * 0.6, u)), lean = (u) => (he && look.own ? 0.66 : 0.5) * (1 - sstep(0.02, eL * (he && look.own ? 0.85 : 0.75), u)) + (he && look.own ? 0.24 * (1 - sstep(-0.03, 0.06, u)) : 0);
  const lp = he && look.own ? 0.75 : 2, legRad = (inS) => { let lu = NaN, ld = 1, la = 0, ll = 0; return (u, th) => { if (u !== lu) { lu = u; ld = domeL(u); la = add(u); ll = lean(u); } return girth(LEG, u, th, u < eL ? 0.95 : 0.9) * (he ? ld * (1 + la * Math.max(0, inS * Math.sin(th)) ** 2) * (1 - ll * Math.max(0, -inS * Math.sin(th)) ** lp) : 1); }; };
  const u0A = he ? -0.05 / Lc : -0.03, u1A = he ? 1.0 : 0.97, v0T = he ? -0.26 : -0.24;
  // (the tubes' arm rings, his: 1 cm apart over the deltoid's cap, where they were 3 cm and the cap two facets; 1.5 cm round the
  // elbow; 2.5-3 cm between)
  const spaced = (u0, segs, L) => { const o = [u0]; let a = u0; for (const [e, st] of segs) { const n = Math.max(1, Math.round((e - a) * L / st)); for (let i = 1; i <= n; i++) o.push(lerp(a, e, i / n)); a = e; } return o; };
  const armU = he ? spaced(u0A, [[0.035 / Lc, 0.01], [eA - 0.04 / Lc, 0.03], [eA + 0.05 / Lc, 0.015], [u1A, 0.025]], Lc) : null;
  // his neck (f 0 at its foot inside the torso, 1 at its top inside the head; θ 0 the front): narrower than the head and shallower
  // front to back, its top set back behind the jaw so the chin stands out over the throat (2026-10-06: as deep as the head and up to
  // the nose, it swallowed the jaw, a dome on a pillar; the reference's neck is ~85% of its head's width, the chin in front of it)
  const neckXZ = neckIn ? (() => { const L = b.neck + b.headR - 0.064, o2 = [0, 0]; return (f, th, o) => { const dz = Math.max(0.074, -0.04 + f * (L + 0.04)); torsoXZ(torsoRows, vTop, look.round, 1 + dz / b.torso, th + Math.PI / 2, 0, 0, 1, 1, o2); o[0] = o2[1]; o[1] = -o2[0]; return o; }; })()
    : he ? (f, th, o) => { const r = R.neck * (f < 1 / 3 ? lerp(1.18, 1, f * 3) : 1), c = Math.cos(th); o[0] = c * r * (c > 0 ? 0.7 : 0.85) - 0.02 * sstep(0.25, 1, f); o[1] = Math.sin(th) * r * (1 - 0.06 * sstep(0.5, 1, f)); return o; }
    // (hers, 2026-10-06, the user: "Her face looks perfect from front but looks very wrong from the side, her chin is all sinked into her
    // throat": the throat drawn back toward the top, so the chin stands in front of it; the nape round)
    // (and its front sloping, forward at the base and tucked under the jaw at the top, so throat and jaw meet at a person's open angle,
    // not a box's square corner)
    // (and the nape, 2026-10-19, FB-994, the user at high zoom: "the head doesn't quite connect to the body quite right, maybe the neck doesn't
    // match": her neck's back was a step inside the skull's, 0.18 of a head short of the face sheet's profile, so the skull hung over it as a
    // bowl's rim and the neck read as a stalk from the side; now its back fills out under the skull from the base up (N.nape; the neck the eye sees is the
    // chain's lower third, the rest inside the head), the throat a touch further back: measured against the sheet by dev/tools/neck-compare.py)
    : (f, th, o) => { const N = VEE_HEAD, r = R.neck * vNeck() * (f < N.flare[1] ? lerp(N.flare[0], 1, f / N.flare[1]) : 1) * (1 + N.top * sstep(0.6, 1, f)), c = Math.cos(th); o[0] = c * r * (c > 0 ? N.throat : lerp(1.15, N.nape, sstep(0, 0.45, f))) + (c > 0 ? c * 0.014 * (1 - sstep(0, 0.6, f)) : 0) - 0.018 * sstep(0.3, 1, f); o[1] = Math.sin(th) * r; return o; };
  // (the tubes' torso rings, his: ~2.5 cm apart up to the chest, ~1.3 cm through the yoke, where the trapezius turns into the neck and
  // the deltoids; evenly spaced every 2.6 cm, the slope's top corner was cut round and wide)
  // (S's, round 2: 1.5 cm apart over the chest, where the pecs' border runs across the rings, 2.5 cm stepped it; 1.3 cm through the
  // yoke; 2 cm up the neck)
  const torsoV = neckIn ? spaced(v0T, [[0.5, 0.025], [1 - 0.09 / b.torso, 0.015], [1 + 0.08 / b.torso, 0.013], [vTop, 0.02]], b.torso)
    : he ? (() => { const vm = 1 - 0.09 / b.torso, a = Math.round((vm - v0T) * b.torso / 0.025), c = Math.round((vTop - vm) * b.torso / 0.013), o = []; for (let i = 0; i < a; i++) o.push(lerp(v0T, vm, i / a)); for (let i = 0; i <= c; i++) o.push(lerp(vm, vTop, i / c)); return o; })() : null;
  const legU1 = who === 'vee' ? 0.91 : 0.97; // (hers stops above her stilettos' heel seat, 2026-12-01: veeBoot's shaft takes the ankle; lower, it hung in the open arch)
  const shape = { torsoRows, vTop, vSkin, neckIn, armRad, legRad, u0A, u1A, v0T, neckXZ, torsoV, armU, legU1 };
  return body === 'B' ? sheetBodyShape(who, b, look, shape) : shape;
}
// a head, the same way: the page keeps a copy of each it makes, and the partner's game takes a copy of the page's (its own object: a
// figure disposes its head when it remakes it, and the page's renderer must never see the partner's disposal)
const HEAD_CACHE = new Map();
function keptHead(R0, sheet, chin, S) {
  const key = JSON.stringify([R0, sheet, chin, S]); let g = HEAD_CACHE.get(key);
  if (!g) try { const H = window.parent !== window && /[?&]bot=1/.test(location.search) && window.parent.eval('HEAD_CACHE'); g = H && H.get(key); } catch (e) { g = null; }
  if (g) return g.clone();
  g = sheetHead(R0, sheet, chin, S); HEAD_CACHE.set(key, g.clone()); while (HEAD_CACHE.size > 6) HEAD_CACHE.delete(HEAD_CACHE.keys().next().value); return g;
}
// the solo partner's hidden game (?bot=1, js/bot.js) takes a skin the player's page has made already: a skin is only read once made (Skin
// copies its positions), and the partner's boot is one task the player's frames wait on (its two heroes' skins were most of it, 2026-11-22)
const hostSkin = (key) => { try { const H = window.parent !== window && /[?&]bot=1/.test(location.search) && window.parent.eval('SKIN_CACHE'), b = H && H.get(key); if (b) SKIN_CACHE.set(key, b); return b || null; } catch (e) { return null; } };
// a body's skin: made once and kept (the last eight bodies: a live edit to a row or a build number makes a new one each time); a
// suitShape may be handed in when the caller has it
// The cast uses the original template when no shape is supplied; a hero's visual choice must not redesign every townsperson.
// a body's girths scaled (look B's proportions, CLYDE_B_BULK): the torso's width, front and back by K.chest from the ribs up (the waist and
// the hips as they were), the arms by K.arms down to the forearm, easing back toward the wrist (the hands are their own size). A copy:
// the shape it was made from is untouched
function knotsAt(K, v) { // (a smooth curve through [x, y] knots, held past its ends: straight between them, a body's back bent at each knot and lit in bands)
  const n = K.length; if (v <= K[0][0]) return K[0][1]; if (v >= K[n - 1][0]) return K[n - 1][1];
  let i = 1; while (K[i][0] < v) i++; const [x0, y0] = K[i - 1], [x1, y1] = K[i], h = x1 - x0, t = (v - x0) / h;
  const sl = (a, b) => (K[b][1] - K[a][1]) / (K[b][0] - K[a][0]), m0 = (i - 2 >= 0 ? sl(i - 2, i) : sl(i - 1, i)) * h, m1 = (i + 1 < n ? sl(i - 1, i + 1) : sl(i - 1, i)) * h;
  return (2 * t * t * t - 3 * t * t + 1) * y0 + (t * t * t - 2 * t * t + t) * m0 + (-2 * t * t * t + 3 * t * t) * y1 + (t * t * t - t * t) * m1; }
function bulkShape(S, K, b = null, look = null) {
  const rows = (R) => { const out = R.map((r) => { const v = r[0], k = 1 + (K.chest - 1) * sstep(0.38, 0.68, v) * (1 - sstep(0.84, 0.98, v)), n = lerp(1, K.neck || 1, sstep(0.98, 1.06, v)); /* (back to its own at the base of the neck: carried up, the traps rose in a mound to his jaw and the neck was gone; the neck itself, the torso's top rows, slimmer by K.neck) */ const nk = sstep(0.96, 1.04, v), df = lerp(1, K.neckFront || 1, nk), db = K.back ? knotsAt(K.back, v) : lerp(1, K.neckBack || 1, sstep(0.88, 1.0, v)); /* (the neck's front and back on their own: the Meshy head's neck sits further forward than the suit's, its throat ahead, its nape in) */ const a = r.slice(); a[1] *= k * n; a[2] *= k * n * df; a[3] *= k * n * db; return a; }); for (const key of Object.keys(R)) if (isNaN(+key)) out[key] = R[key]; return out; };
  const torsoRows = rows(S.torsoRows); if (S.torsoRows.sheetBase) torsoRows.sheetBase = rows(S.torsoRows.sheetBase);
  const armRad = S.armRad.map((f) => (u, th) => f(u, th) * lerp(K.arms, 1.06, sstep(0.7, 0.98, u)));
  // (the neck's own rings read the torso's rows through neckXZ, which suitShape made round the rows it had: made again round these, or no
  // change to the neck's rows ever reached the neck)
  const neckXZ = S.neckXZ && b ? (() => { const L = b.neck + b.headR - 0.064, o2 = [0, 0], vTop = S.vTop; return (f, th, o) => { const dz = Math.max(0.074, -0.04 + f * (L + 0.04)); torsoXZ(torsoRows, vTop, look.round, 1 + dz / b.torso, th + Math.PI / 2, 0, 0, 1, 1, o2); o[0] = o2[1]; o[1] = -o2[0]; return o; }; })() : S.neckXZ;
  return { ...S, torsoRows, armRad, neckXZ, neckTaper: K.neckTop || 0, vSkin: K.vSkin || S.vSkin }; // (neckTaper: the neck narrowing over its top, inside the head; vSkin: where the torso's tube ends and the neck's takes over)
}
function suitBind(who, b, look, S = suitShape(who, b, look, 'A')) {
  const he = who === 'clyde', key = who + JSON.stringify([b, S.torsoRows, S.torsoRows.form || 0, S.torsoRows.sheetPower || 0, S.torsoRows.sheetFeatures || 0, S.torsoRows.sheetAnchor || 0, S.torsoRows.sheetDensity || 0, S.torsoRows.sheetBase ? BODY_SHEET[who] : 0, SKIN[who], S.legU1, he ? 0 : vNeck(), S.neckTaper || 0]); let bind = SKIN_CACHE.get(key) || hostSkin(key); // (the forms too: the rows' array alone hid them from the key)
  if (bind) { SKIN_CACHE.delete(key); SKIN_CACHE.set(key, bind); return bind; }
  const sp = { b, seat: he ? -0.034 : VEE_HEAD.seat, neck: b.r.neck * (he ? 1 : vNeck()), neckXZ: S.neckXZ, neckTaper: S.neckTaper || 0, torso: { rows: S.torsoRows, vTop: S.vTop || 1, round: look.round, off: 0.002, sm: 0.3, v0: S.v0T, v1: he ? S.vSkin || S.vTop : 1.1 }, arm: { u0: S.u0A, u1: S.u1A, n: 22, r: S.armRad }, leg: { u0: -0.05, u1: S.legU1, n: 24, r: [S.legRad(-1), S.legRad(1)] } };
  if (DressAhead.on) { const stand = [...SKIN_CACHE.entries()].reverse().find(([k]) => k.startsWith(who)); if (stand) { DressAhead.push((function* () { const b2 = yield* buildSkinSteps(who, sp); SKIN_CACHE.set(key, b2); while (SKIN_CACHE.size > 8) SKIN_CACHE.delete(SKIN_CACHE.keys().next().value); })()); return stand[1]; } } // (made ahead: the hero's last skin as a stand-in, this one as steps)
  SKIN_CACHE.set(key, bind = buildSkin(who, sp)); while (SKIN_CACHE.size > 8) SKIN_CACHE.delete(SKIN_CACHE.keys().next().value);
  return bind;
}
// (2026-10-06, after the critic: a skin took 31-39 ms to make on the M4, the first time a suited hero appeared: a swap, a co-op partner
// joining mid-fight, an option. Both heroes' skins are made ahead, one between frames each, at boot and whenever an option that
// shapes them changes, so a figure finds its skin made)
function prebuildSuits() {
  const todo = ['vee', 'clyde'], next = () => { const w = todo.shift(); if (!w) return; suitBind(w, BUILD[w], DRESS[w], suitShape(w, BUILD[w], DRESS[w])); if (todo.length) setTimeout(next, 0); };
  setTimeout(next, 0);
}
setTimeout(prebuildSuits, 1000);

// calm (Vee's animation pass, 2026-10-15): the kernel's own steps (hz, iters, tether, flap, tcv: the step-length correction) and the drawn
// cloth's smoothing (tau, s): measured with dev/scenarios/cloth-jitter.js, the cloth's jolts against the leg's
// (measured 2026-10-15, cloth-jitter.js, her hem's jolts against her leg's: today 1.9× at a walk, 1.7× in a jump from standing, 1.7× at a
// run; with the drawn offset smoothed over 50 ms and the step correction, 1.2×, 1.0×, 1.0×, the flow 7.6 → 6.8 cm at a walk. Steeper
// steps, more constraint passes and a soft tether measured worse; stepping by the simulation's clock, mixed: left out)
const CLOTH_CALM = { hz: 120, iters: 2, tether: 1, flap: 1, tcv: true, tau: 0.05 };
// FB-997 to FB-999, 2026-10-21: the accent answers Beat, never how long a fight lasts. The expressions keep speaking between beats.
const EyeAccent = {
  state(e) {
    let a = e.eyeAccent;
    if (!a || a.fig !== e.fig || a.hero !== e.hero || Time.real < a.clock || (e.time || 0) < a.time) a = e.eyeAccent = { fig: e.fig, hero: e.hero, at: -9, rage: false };
    a.clock = Time.real; a.time = e.time || 0; return a;
  },
  pulse(e, force = false, send = true) {
    if (!e || e.state === 'dead') return;
    const a = this.state(e), age = Time.real - a.at;
    if (!force && age < 0.95) return; // a Counter always starts a fresh accent, even during the previous beat's cooldown (HQ, 2026-10-21)
    a.at = Time.real;
    // Existing effect replay maps the sender's Player/Partner to the receiver's Partner/Player. Reliable, once per beat; no gameplay hooks.
    if (send && Net.connected && !Net.replaying && !Net.silent && (e === Player || e === Partner)) Net.send('ev', { t: 'fx', q: [['f', 'eyeAccent', [Net.enc(e), force]]] });
  },
  step(e) {
    this.install(); const a = this.state(e), rage = (e.eyeSay || window.__eyeForce) === 'rage';
    if (rage && !a.rage) this.pulse(e, true); a.rage = rage;
    if (e.state === 'dead') a.at = -9; return a;
  },
  install() {
    if (this.installed) return; this.installed = true;
    FX.eyeAccent = (e, force) => { if (e === Player || e === Partner) EyeAccent.pulse(e, !!force, false); };
    if (Net.repOK) Net.repOK.f.add('eyeAccent'); // installed after Net.init in ordinary play, before its capture pass during some previews
    // Damage can be scaled or absorbed. Read the weight at the accepted hit,
    // before the figure sees only the resulting health and animation state.
    const takeHit = Player.takeHit;
    Player.takeHit = function (hit) {
      if (this.fig?.headKey !== 'vee' || (PG.active && PG.invulnerable)) return takeHit.call(this, hit);
      const gather = this.state === 'gather', hp = this.hp, over = this.over;
      const result = takeHit.call(this, hit);
      if (this.state === 'hurt' || this.hp < hp || this.over < over) {
        const eye = EyeAccent.state(this);
        eye.impact = gather || hit.weight === 'heavy' || eye.impact === 'shock' ? 'shock' : 'hurt';
      }
      return result;
    };
    Beat.listen((kind, P) => {
      if (kind !== 'charge' && kind !== 'counter' && kind !== 'catch' && kind !== 'kill') return;
      EyeAccent.pulse(P, kind === 'counter'); // Beat names the killer on their own machine (lastHitBy, 7b501f4)
    });
  },
};

const VEE_MANPU = {
  // Lifetime, minimum half-size, temple height and inward extent of the ink.
  cues: {
    shock: [0.32, 0.047, 0.077, 0.62], alert: [0.36, 0.042, 0.078, 0.25], rage: [0.36, 0.043, 0.078, 0.76],
    smirk: [0.62, 0.041, 0.060, 0.72], hurt: [0.27, 0.039, 0.046, 0.57], sweat: [0.74, 0.044, 0.082, 0.48]
  },
  cooldown: { alert: 3.2, hurt: 3.4, smirk: 4.5, rage: 1.6, shock: 1.6 },
  cutscene: { life: 1.24, rise: 0.036, angularSize: 0.031, maxSize: 0.132, reach: 0.103, lift: 0, depth: 0.021 },
  stroll: { life: 1.52, rise: 0.083, angularSize: 0.040, maxSize: 0.195, reach: 0.118, lift: 0.078, depth: 0.043 },
  combat: { life: 1, rise: 0.022, angularSize: 0.057, maxSize: 0.280, reach: 0.123, lift: 0.035, depth: 0.067 }
};
const _manpuCam = new V3(), _manpuUp = new V3(), _manpuBack = new V3();
function startVeeManpu(V, name, t, scripted = false) {
  const priority = name === 'shock' || name === 'rage' ? 2 : 1;
  const cooldown = VEE_MANPU.cooldown[name];
  if (!scripted) {
    if (t < V.manpuHighUntil || (priority === 1 && (t < V.manpuCoolUntil || (name === 'smirk' && t < V.manpuSmirkUntil)))) return;
    if (t < V.manpuAt + (V.manpuLife || 0) && priority < V.manpuPrio) return;
    if (priority === 2) {
      V.manpuHighUntil = t + cooldown;
      V.manpuCoolUntil = Math.max(V.manpuCoolUntil, t + 3.2);
    } else {
      V.manpuCoolUntil = t + cooldown;
      if (name === 'smirk') V.manpuSmirkUntil = t + cooldown;
    }
  }
  V.manpuName = name;
  V.manpuAt = t;
  V.manpuSide = 0;
  V.manpuPrio = priority;
}
function veeManpuContext(expression, distance, fight) {
  if (Game.state === 'cutscene' || (Cam.cine && !Cam.cine.menu && Settings.get('cinematic')) || distance < 1.32) return 'cutscene';
  const talking = Dialogue.cur || Dialogue.asides.length || Campaign.dialogue;
  const combatCue = expression === 'shock' || expression === 'hurt' || expression === 'rage' || expression === 'alert';
  return fight || (combatCue && !talking) ? 'combat' : 'stroll';
}
function updateVeeManpu(figure, fight, scale, dt) {
  const { vee: V, t } = figure.eyes;
  const headPos = figure._hc, headRight = figure._hX, headForward = figure._hZ;
  const mesh = V.manpu, U = mesh.userData.manpu;
  const name = V.manpuName;
  const cue = VEE_MANPU.cues[name];
  const age = t - V.manpuAt;
  if (!cue || (V.manpuSide && age >= V.manpuLife)) {
    V.manpuName = null;
    U.strength = 0;
    mesh.visible = false;
    return;
  }
  const [baseLife, halfSize, height, inside] = cue;
  const camera = R.camera;
  const cameraRight = V.cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  const cameraBack = _manpuBack.set(0, 0, 1).applyQuaternion(camera.quaternion);
  _manpuCam.subVectors(camera.position, headPos);
  const distance = _manpuCam.length();
  const depth = Math.max(0.01, cameraBack.dot(_manpuCam));
  const headX = -cameraRight.dot(_manpuCam);
  const front = headForward.dot(_manpuCam.normalize());
  const rear = sstep(0.12, -0.77, front);
  const nose = cameraRight.dot(headForward);
  const context = veeManpuContext(name, distance, fight);

  // Pick the open side on entry. During a camera orbit, keep that side and
  // give the ink more room where the back of the hair moves underneath it.
  if (!V.manpuSide) {
    const profile = VEE_MANPU[context];
    const screenX = headX * camera.projectionMatrix.elements[0] / depth;
    const temple = name === 'hurt' ? V.flinchSide || 1 : name === 'smirk' ? V.smirkSide : -1;
    const preferred = rear > 0.72 && Math.abs(screenX) > 0.07 ? Math.sign(screenX)
      : temple * (cameraRight.dot(headRight) < 0 ? -1 : 1);
    V.manpuSide = Math.abs(screenX) > 0.51 ? -Math.sign(screenX)
      : Math.abs(nose) > 0.37 ? Math.sign(nose) : preferred;
    V.manpuLife = baseLife * profile.life;
    V.manpuRise = profile.rise;
    V.manpuScene = Number(context === 'cutscene');
    V.manpuCombat = Number(context === 'combat');
    V.manpuClearance = 0;
  }
  const side = V.manpuSide;
  const life = V.manpuLife, rise = V.manpuRise;
  U.strength = sstep(0, rise, age) * (1 - sstep(life * 0.64, life, age));
  mesh.visible = U.strength >= 0.005;
  if (!mesh.visible) return;

  const scene = V.manpuScene = damp(V.manpuScene, Number(context === 'cutscene'), 19, dt);
  const combat = V.manpuCombat = damp(V.manpuCombat, Number(context === 'combat'), 19, dt);
  const stroll = Math.max(0, 1 - scene - combat);
  const tuning = (key) => VEE_MANPU.cutscene[key] * scene + VEE_MANPU.stroll[key] * stroll + VEE_MANPU.combat[key] * combat;
  const growth = Ease.outCubic(clamp01(age / (rise * 2.1)));
  const impact = name === 'shock' || name === 'hurt' || name === 'rage';
  const pulse = impact ? Math.sin(age * 42) * Math.exp(-age * 12) * (0.08 + 0.12 * combat) : 0;
  const tremor = impact ? Math.sin(age * 91) * Math.exp(-age * 14) * (0.004 + 0.008 * combat) : 0;
  const slide = name === 'sweat' ? (0.026 + 0.030 * stroll) * sstep(rise, life * 0.9, age) : 0;
  const bob = (0.005 * Number(name === 'smirk') + 0.011 * stroll) * Math.sin(age * 5.2);

  const size = clamp(distance * tuning('angularSize'), halfSize * scale, tuning('maxSize') * scale);
  U.size = size * (0.56 + 0.44 * growth + pulse);
  const hairSide = sstep(0.04, 0.84, -side * nose);
  const hairBack = figure.mHairShell ? 0.065 : figure.tieM ? 0.044 : 0;
  const clearance = hairBack * (0.56 * rear + 0.44 * hairSide);
  const reach = (tuning('reach') + 0.029 * rear + clearance + tremor) * scale + U.size * inside;
  const lift = (height + tuning('lift') + 0.041 * rear + clearance * 0.7 - slide + bob) * scale;
  const pull = (tuning('depth') + 0.126 * rear + 0.060 * Math.abs(nose) + clearance) * scale;

  // Measure the posed hair in the same projected space as the ink. Strands
  // approaching the mark ease it out past their silhouette at temple height.
  const cameraUp = _manpuUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  const headY = -cameraUp.dot(_manpuCam.subVectors(camera.position, headPos));
  const inner = reach - U.size * inside, inkHeight = U.size * 0.72;
  const feather = (figure.tieM ? 0.11 : 0.034) * scale;
  let hairReach = 0;
  for (const { hair, sp, a, ra } of figure.ropes) {
    if (!hair || !sp || !ra.mesh.visible) continue;
    const radius = (sp.r0 * (1 + (sp.flare || 0)) + (sp.bulge || 0) + sp.seg * 0.3) * scale;
    for (const p of a.pts) {
      _manpuCam.set(p.x - headPos.x, p.y - headPos.y, p.z - headPos.z);
      const projection = depth / Math.max(0.08, depth - cameraBack.dot(_manpuCam));
      const x = side * ((headX + cameraRight.dot(_manpuCam)) * projection - headX);
      const r = radius * projection;
      const y = (headY + cameraUp.dot(_manpuCam)) * projection - headY;
      const overlap = sstep(inkHeight + r + feather, inkHeight + r, Math.abs(y - lift));
      hairReach = Math.max(hairReach, (x + r + 0.009 * scale - inner) * overlap);
    }
  }
  V.manpuClearance = Math.max(hairReach, damp(V.manpuClearance, hairReach, 18, dt));
  U.anchor.set(side * (reach + V.manpuClearance), lift, pull);
  U.kind = WGPU.Figures.manpuKinds[name];
  U.age = age;
  U.side = side;
}

// ── Vee's katana and saya, Canon 7755 (2026-12-02): the feudal brass, round iron and gold cap went. Year 7755 has free personal EM
// fields, so a fight is decided by a high-momentum mono-edge; hers is still a curved, single-edged Japanese katana, built in her suit's
// own language: a matte carbon-obsidian back sweeping into a polished silver-white hamon and edge, a recessed micro-conduit fuller
// (bo-hi) along the shinogi, cold gunmetal at rest and warm-white only when it is energised; a chamfered gunmetal habaki with a
// hairline induction seam; an elongated-hexagonal obsidian guard with angled vents, chamfered like her obi clasp and her hair clamps; a
// diamond-ribbed obsidian grip with a deep crimson under-inlay showing through its recesses (her stilettos' hidden sole); a chamfered
// kashira with a warm-white tick. The saya a faceted obsidian composite along the blade's own curve (cx), so the rim light runs down
// its chamfers as separate ridges; a gunmetal koiguchi with a recessed mag-lock slit (dim at rest, a pulse at each draw and noto); a
// mag-gimbal housing on its upper third, its hub toward her slung keeper; a restrained warm-white circuit trace along its outer face; a
// beveled gunmetal kojiri. Rig.js's frame and numbers kept exactly (the guard at y 0, +y the blade, back +x, edge −x, the blade's and
// the hilt's lengths, the curve): reach, hitboxes and the hand don't move. The eight children in their order (VeeMove.render): blade,
// edge, habaki, tsuba, tsuka, kashira, saya, kojiri ──
const VEE_GRIP_Y = 0.055; // (the fist's centre below the tsuba along the grip, m: at 4.5 cm its knuckles still lapped the guard's rim)
const VEE_KATANA = { rest: '#2a2f3a', warm: '#fff3e7', gun: '#262b36', trim: '#3b404d', obsidian: '#12141b', grip: '#14171f', rib: '#232734', crimson: '#6b1020' };
// a faceted prism along y: rings [y, x (its centre), half-width in x, in z, z (its centre, 0 if left out)], the profile's corners [x, z] (unit) round it; each facet its
// own strip (smooth along it, a crisp edge across, so a chamfer catches the rim as its own line); each turned to face out; ends capped
function facetPrism(prof, rings, cap0 = true, cap1 = true) {
  const pos = [], idx = [], n = prof.length, at = (r, k) => [r[1] + prof[k][0] * r[2], r[0], (r[4] || 0) + prof[k][1] * r[3]];
  for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, base = pos.length / 3, ox = prof[k][0] + prof[k2][0], oz = prof[k][1] + prof[k2][1];
    for (const r of rings) pos.push(...at(r, k), ...at(r, k2));
    const A = at(rings[0], k), B = at(rings[0], k2), C = at(rings[1], k), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const flip = (u[1] * v[2] - u[2] * v[1]) * ox + (u[0] * v[1] - u[1] * v[0]) * oz < 0;
    for (let i = 0; i < rings.length - 1; i++) { const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  for (const [r, s, on] of [[rings[0], -1, cap0], [rings[rings.length - 1], 1, cap1]]) {
    if (!on) continue; const base = pos.length / 3, zc = r[4] || 0; pos.push(r[1], r[0], zc); for (let k = 0; k < n; k++) pos.push(...at(r, k));
    for (let k = 0; k < n; k++) { const a = base + 1 + k, b = base + 1 + (k + 1) % n, A = at(r, k), B = at(r, (k + 1) % n), ny = (A[2] - zc) * (B[0] - r[1]) - (A[0] - r[1]) * (B[2] - zc); if (ny * s > 0) idx.push(base, a, b); else idx.push(base, b, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// the saya's section (back +x, edge −x): flat faces either side, chamfered to a narrow back and a narrower roof over the edge
const SAYA_PROF = [[1, 0.42], [0.68, 1], [-0.6, 1], [-1, 0.3], [-1, -0.3], [-0.6, -1], [0.68, -1], [1, -0.42]];
const OCT_PROF = [[1, 0.42], [0.42, 1], [-0.42, 1], [-1, 0.42], [-1, -0.42], [-0.42, -1], [0.42, -1], [1, -0.42]];
// (2026-12-02, the user on the canon katana: "the sheath feels too thin and long ... it's not a cool sword at all"; "A makes the most sense?
// B also sounds attractive, do both, let's compare") two concepts behind one switch, both shorter and far bolder than the thin 0.98 m stick:
// the visible blade 0.88 to 0.90 m with a 4.3 to 4.4 cm chord and a scabbard 5.5 to 5.8 cm deep, tapering hard. Only the mesh: the rig's blade
// length, the reach and the hitboxes stay as they were
Variant.defs.veeSword = { def: 'hfTachi', name: 'Vee sword', short: 'Sword', group: 'vee',
  opts: [['hfTachi', 'Cyber-Tachi (A)', 'high-frequency stepped tachi & armor-clamped split-rail saya'], ['voidEdge', 'Void-Edge (B)', 'Alien-X void-core blade with blazing white contour & segmented mag-saya']],
  onSet() { Variant.rebuild('vee'); } };
// a blade's loft: each station {y, ring}, the ring half a section from the back (z 0) over the +z face to the edge (z 0), [x, z, colour]
// (a number: dark ones a cold blue-black, bright ones near-neutral steel; or [r, g, b] as is), mirrored down the −z face
function bladeLoft(st) {
  const pos = [], col = [], idx = [], tint = (v) => Array.isArray(v) ? v : v > 1 ? [v, v * 1.02, v * 1.04] : [v, v * 1.02, v * 1.2];
  const n = st[0].ring.length, R = 2 * n - 2;
  for (const { y, ring } of st) {
    for (const [x, z, c] of ring) { pos.push(x, y, z); col.push(...tint(c)); }
    for (let q = n - 2; q >= 1; q--) { const [x, z, c] = ring[q]; pos.push(x, y, -z); col.push(...tint(c)); }
  }
  for (let i = 0; i < st.length - 1; i++) for (let q = 0; q < R; q++) { const a = i * R + q, b = i * R + (q + 1) % R, c2 = a + R, d = b + R; idx.push(a, c2, b, b, c2, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a flat ribbon from triangles' corner lists: quads [[A, B, C, D], ...] (A-B one side, C-D the next), and plain triangles
function quadGeo(quads, tris = []) {
  const pos = [], idx = [];
  for (const [A, B, C, D] of quads) { const a = pos.length / 3; pos.push(...A, ...B, ...C, ...D); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  for (const [A, B, C] of tris) { const a = pos.length / 3; pos.push(...A, ...B, ...C); idx.push(a, a + 1, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
// the edge's line (ch[1], the rig's additive edgeMat) along [x, y] points, a hair narrower toward the tip
function edgeLine(pts) {
  const ep = [], ei = [], N = pts.length - 1;
  pts.forEach(([x, y], i) => { const wd = 0.0009 * (1 - Math.pow(i / N, 6)); ep.push(x, y, -wd, x, y, wd); if (i) { const a = (i - 1) * 2; ei.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3)); g.setIndex(ei); return g;
}
// bend a geometry's vertices (fn(x, y, z) → its new y): a guard's wings swept toward the blade, a kojiri's end cut on a slant
function bendY(geo, fn) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fn(p.getX(i), p.getY(i), p.getZ(i))); p.needsUpdate = true; geo.computeVertexNormals(); return geo; }
// a closed outline from a polar radius r(θ) in the shape's plane (n points), optionally scaled
function polarShape(r, n = 120, k = 1, holeK = 0) {
  const pt = (i, kk) => { const a = i / n * Math.PI * 2, rr = r(a) * kk; return [Math.cos(a) * rr, Math.sin(a) * rr]; }, s = new THREE.Shape();
  for (let i = 0; i < n; i++) { const [x, y] = pt(i, k); if (i) s.lineTo(x, y); else s.moveTo(x, y); } s.closePath();
  if (holeK) { const h = new THREE.Path(); for (let i = 0; i < n; i++) { const [x, y] = pt(i, holeK); if (i) h.lineTo(x, y); else h.moveTo(x, y); } h.closePath(); s.holes.push(h); }
  return s;
}
// the scabbard's kit, one per concept: its centre line sc(y) along the blade's curve, its depth sx(y) and thickness sz(y), its section
function sayaKit(H, prof, Ls, sx, sz, sc) {
  const { mesh } = H, ring = (y, k = 1, kz = k) => [y, sc(y), sx(y) * k, sz(y) * kz];
  const rings = (y0, y1, n, k = 1, kz = k) => { const o = []; for (let i = 0; i <= n; i++) o.push(ring(lerp(y0, y1, i / n), k, kz)); return o; };
  // a band round it (a collar, a clamp): chamfered in at both ends
  const band = (y0, y1, k, mat, ch = 0.003, kin = 0.05) => mesh(facetPrism(prof, [ring(y0, k - kin), ring(y0 + ch, k), ring(y1 - ch, k), ring(y1, k - kin)]), mat);
  const hoop = (y, w, k, mat) => mesh(facetPrism(prof, [ring(y - w / 2, k), ring(y + w / 2, k)], false, false), mat);
  // a thin glowing tube along the body at the section's point (fx, fz) (in units of sx, sz), from y0 to y1
  const tube = (fx, fz, y0, y1, r, mat, n = 40) => { const o = []; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); o.push([y, sc(y) + fx * sx(y), r, r, fz * sz(y)]); } return mesh(facetPrism(OCT_PROF, o), mat); };
  // a strip on a flat face (+z, or −z with sg −1) across from s0 to s1 (in units of sx about sc), raised dz
  const strip = (s0, s1, y0, y1, dz, mat, sg = 1, n = 24) => { const q = [], P = (s, y) => [sc(y) + s * sx(y), y, sg * (sz(y) + dz)];
    for (let i = 0; i < n; i++) { const ya = lerp(y0, y1, i / n), yb = lerp(y0, y1, (i + 1) / n); q.push([P(s0, ya), P(s1, ya), P(s0, yb), P(s1, yb)]); }
    const m = mesh(quadGeo(q), mat); m.material.side = THREE.DoubleSide; return m; };
  return { ring, rings, band, hoop, tube, strip, Ls, sx, sz, sc };
}

// ── Concept A, the Cyber-Tachi: a high-frequency tachi in her suit's own language (Raiden's, 2B's, Kagurabachi's cyber-samurai). A
// matte carbon-obsidian back stepped down in a machined notch above the habaki, a brushed mirror-silver cutting bevel, a reverse-tanto
// kissaki cut on a straight angle, and a segmented warm-white high-frequency channel between them, quiet at rest and white-gold hot when
// she works it. A chunky habaki with twin micro-locks; a swept, faceted wing guard with angled vents; an angular grip of machined plates
// over a crimson core; a heavy kashira with a status bar. The saya an armoured composite 5.8 cm deep at its mouth, three chamfered clamp
// bands (her hair clamps' own, white-ticked), a recessed side rail with the induction rail gleaming inside, a chisel-cut kojiri ──
const VEE_TACHI = { len: 0.88, tk: 0.9 };
function hfTachiBlade() {
  const { len, tk } = VEE_TACHI, cx = (t) => 0.024 * t * t, W = (t) => lerp(0.044, 0.035, t);
  // the spine's machined notch just over the habaki: down 6.8 mm, half back up, then flush again, each a steep chamfered step
  const notch = (y) => 0.0068 * sstep(0.029, 0.031, y) * (1 - 0.5 * sstep(0.054, 0.056, y)) * (1 - sstep(0.075, 0.077, y));
  // (2026-12-02: true swept chu-o-kissaki: unbroken spine curve all the way to the needle tip, crisp yokote at tk, taut convex fukura arc
  // on the cutting edge instead of the old 11.4 cm straight box-cutter wedge with a drooping spine)
  const S = (t) => { const y = t * len, u = t > tk ? (t - tk) / (1 - tk) : 0, c = cx(t), w = W(t), back = c + w / 2 - notch(y);
    const edK = cx(tk) - W(tk) / 2, tip = cx(1) + W(1) / 2, fuk = 0.22 * u + 0.78 * Math.pow(u, 1.55);
    const ed = u > 0 ? lerp(edK, tip, fuk) : c - w / 2, h = lerp(0.0088, 0.006, t) * (1 - 0.92 * u * u) / 2;
    return { y, back, ed, h, ch: Math.max(0, back - ed), u }; };
  const ts = []; for (let i = 0; i <= 96; i++) ts.push(i / 96);
  for (const y of [0.029, 0.031, 0.054, 0.056, 0.075, 0.077]) ts.push(y / len);
  for (let i = 1; i <= 10; i++) ts.push(lerp(tk, 1, i / 10));
  ts.push(tk - 0.0004, tk + 0.0004);
  ts.sort((a, b) => a - b);
  const st = [], edge = [];
  for (const t of ts) { const { y, back, ed, h, ch, u } = S(t), kb = u > 0 ? 1.15 : 1;
    // the back's peak, its shoulder, the matte carbon flat, the channel's floor band, the shinogi, the brushed bevel down to the edge
    st.push({ y, ring: [[back, 0, 0.045], [back - 0.0016, h * 0.7, 0.05], [back - ch * 0.1, h * 0.97, 0.03], [back - ch * 0.4, h, 0.04], [back - ch * 0.54, h, 0.07],
      [back - ch * 0.546, h * 0.985, 0.7 * kb], [back - ch * 0.8, h * 0.5, 1.3 * kb], [back - ch * 0.95, h * 0.12, 2.1 * kb], [ed, 0, 2.7]] });
    edge.push([ed - 0.0004, y]); }
  // the high-frequency channel: segments of warm-white light along the floor band, both faces, a short dark gap between each
  const q = [];
  for (let y0 = 0.088; y0 < tk * len - 0.03; y0 += 0.072) { const y1 = Math.min(y0 + 0.064, tk * len - 0.03);
    for (let i = 0; i < 8; i++) { const a = S(lerp(y0, y1, i / 8) / len), b = S(lerp(y0, y1, (i + 1) / 8) / len);
      for (const sg of [1, -1]) { const P = (s, o) => [o.back - o.ch * s, o.y, sg * (o.h + 0.00018)]; q.push([P(0.43, a), P(0.51, a), P(0.43, b), P(0.51, b)]); } } }
  return { blade: bladeLoft(st), edge: edgeLine(edge), channel: quadGeo(q) };
}
function hfTachi(H) {
  const { b, K, M, G, glow, mesh, grp, ext, flat, chamferShape } = H, hilt = b.hilt, { len } = VEE_TACHI, Ls = len + 0.035;
  const B = hfTachiBlade();
  G.channel = glow(K.warm, 0.6); G.channel.side = THREE.DoubleSide;
  const bm = grp(mesh(B.blade, H.fig.bladeMat), mesh(B.channel, G.channel)), edge = mesh(B.edge, H.fig.edgeMat);
  // [2] the habaki: a chunky chamfered gunmetal block, twin warm-white micro-locks on each face
  const hs = new THREE.Shape(); hs.moveTo(-0.0245, 0); hs.lineTo(0.0255, 0); hs.lineTo(0.0255, 0.021); hs.lineTo(0.0205, 0.028); hs.lineTo(-0.019, 0.028); hs.lineTo(-0.0245, 0.022); hs.closePath();
  const habaki = grp(mesh(ext(hs, 0.0128, 0.0008).translate(0, 0, -0.0064), M.gun), mesh(new THREE.BoxGeometry(0.052, 0.0012, 0.0148), M.trim, 0.0005, 0.0035),
    ...[-1, 1].flatMap((sg) => [-0.009, 0.01].map((x) => mesh(new THREE.BoxGeometry(0.0055, 0.0018, 0.0007), G.tick, x, 0.016, sg * 0.0075))));
  // [3] the tsuba: a swept, faceted wing guard, its long wing over the back, angled vents through it, a bright chamfer round its rim; the
  // wings' tips swept up toward the blade
  const wing = [[0.058, 0], [0.046, 0.0095], [0.033, 0.0305], [0.012, 0.0345], [-0.022, 0.0335], [-0.038, 0.025], [-0.05, 0.008]];
  const guard = (k) => { const P = [...wing, ...wing.slice(1).reverse().map(([x, z]) => [x, -z])], s = new THREE.Shape(); P.forEach(([x, z], i) => { if (i) s.lineTo(x * k, z * k); else s.moveTo(x * k, z * k); }); s.closePath(); return s; };
  const vent = (sx0, sg) => { const h = new THREE.Path(), z0 = sg * 0.0135, z1 = sg * 0.0245; h.moveTo(sx0, z0); h.lineTo(sx0 + 0.011, z0); h.lineTo(sx0 + 0.016, z1); h.lineTo(sx0 + 0.005, z1); h.closePath(); return h; };
  const plate = guard(1); for (const sg of [1, -1]) plate.holes.push(vent(-0.03, sg), vent(0.006, sg));
  const sweep = (geo, k = 1) => bendY(geo, (x, y) => y + 0.0065 * Math.pow(clamp01((Math.abs(x) / k - 0.026) / 0.028), 2));
  const tsuba = grp(mesh(sweep(flat(ext(plate, 0.0044, 0.0008), -0.0058)), M.obs), mesh(sweep(flat(ext(guard(1.04), 0.0015, 0), -0.0043), 1.04), glow('#8d97a8', 0.95)),
    ...[-0.0072, -0.0004].map((y) => mesh(sweep(flat(ext(guard(0.56), 0.0007, 0.0002), y), 0.56), M.gun)),
    ...[[0.0585, 0.0045], [-0.0505, 0.0035]].map(([x, w]) => mesh(new THREE.BoxGeometry(w, 0.0012, 0.0012), G.tick, x - Math.sign(x) * 0.004, -0.0034 + 0.0065 * 0.75, 0)));
  // [4] the tsuka: an angular octagonal grip, a touch waisted; machined gunmetal plates on its flats with recessed crimson slits between
  // them; a chamfered gunmetal fuchi under the guard
  const ty0 = -0.008, ty1 = -0.004 - hilt, wst = (y) => 1 - 0.06 * Math.sin(Math.PI * clamp01((ty0 - y) / (ty0 - ty1)));
  const gr = []; for (let i = 0; i <= 12; i++) { const y = lerp(ty0, ty1, i / 12); gr.push([y, 0, 0.0154 * wst(y), 0.0128 * wst(y)]); }
  const crim = glow(K.crimson, 1.7), plates = [], nP = 3, pl = (ty0 - ty1 - 0.02) / nP;
  for (let i = 0; i < nP; i++) { const yc = ty0 - 0.012 - pl * (i + 0.5);
    for (const sg of [1, -1]) { plates.push(mesh(ext(chamferShape(0.018, pl - 0.011, 0.0035), 0.0016, 0.0005), M.gun, 0, yc, sg > 0 ? 0.0118 * wst(yc) : -0.0118 * wst(yc) - 0.0016));
      if (i < nP - 1) plates.push(mesh(new THREE.BoxGeometry(0.014, 0.0028, 0.0008), crim, 0, yc - pl / 2, sg * (0.0128 * wst(yc - pl / 2) + 0.0002))); } }
  const tsuka = grp(mesh(facetPrism(OCT_PROF, gr), M.grip), ...plates,
    mesh(facetPrism(OCT_PROF, [[-0.0058, 0, 0.0172, 0.0142], [-0.0142, 0, 0.0172, 0.0142], [-0.0168, 0, 0.016, 0.0133]]), M.gun));
  // [5] the kashira: a heavy chamfered gunmetal cap, a warm-white status bar across each face
  const ky = ty1;
  const kashira = grp(mesh(facetPrism(OCT_PROF, [[ky + 0.006, 0, 0.0158, 0.0132], [ky + 0.003, 0, 0.0174, 0.0146], [ky - 0.011, 0, 0.0174, 0.0146], [ky - 0.016, 0, 0.0128, 0.0104]]), M.gun),
    mesh(facetPrism(OCT_PROF, [[ky + 0.0032, 0, 0.0177, 0.0149], [ky + 0.0015, 0, 0.0177, 0.0149]], false, false), M.trim),
    ...[-1, 1].map((sg) => mesh(new THREE.BoxGeometry(0.016, 0.0017, 0.0008), G.tick, 0, ky - 0.006, sg * 0.0148)));
  // [6] the saya: the armoured body along the blade's curve, 5.8 cm deep at the mouth, tapering hard toward the tip
  const sx = (y) => 0.029 * (1 - 0.33 * Math.pow(clamp01(y / Ls), 1.5)), sz = (y) => 0.0146 * (1 - 0.26 * Math.pow(clamp01(y / Ls), 1.5)), sc = (y) => 0.024 * Math.pow(Math.min(1, y / len), 2) + 0.002;
  const S = sayaKit(H, SAYA_PROF, Ls, sx, sz, sc), yG = H.yG;
  const body = mesh(facetPrism(SAYA_PROF, S.rings(0, Ls - 0.03, 40), false, true), M.obs);
  // (the koiguchi: a substantial chamfered collar, a bright chamfer at its lip, the mag-lock's slit across each face)
  const koi = [S.band(-0.002, 0.042, 1.16, M.gun, 0.004, 0.08), S.hoop(0.0365, 0.002, 1.175, M.trim), S.hoop(0.0015, 0.0016, 1.165, M.trim)];
  const mouth = mesh(new THREE.BoxGeometry(0.044, 0.0005, 0.0092), glow('#050508'), 0.002, -0.0024);
  const slits = [-1, 1].map((sg) => mesh(new THREE.BoxGeometry(0.034, 0.0019, 0.0006), G.slit, sc(0.019) - 0.002, 0.019, sg * (sz(0.019) * 1.16 + 0.0002)));
  // (three clamp bands, her hair clamps' own: chamfered gunmetal with a bright edge each side and two warm-white ticks on the outer face)
  const clamps = [];
  for (const yc of [yG, Ls * 0.43, Ls * 0.65]) { const w = 0.026, k = 1.13;
    clamps.push(S.band(yc - w / 2, yc + w / 2, k, M.gun, 0.0035, 0.06), S.hoop(yc - w / 2 + 0.0034, 0.0013, k + 0.012, M.trim), S.hoop(yc + w / 2 - 0.0034, 0.0013, k + 0.012, M.trim),
      ...[-0.0055, 0.0055].map((dy) => mesh(new THREE.BoxGeometry(0.013, 0.0024, 0.0007), G.tick, S.sc(yc + dy) - 0.004, yc + dy, S.sz(yc + dy) * k + 0.0005))); }
  // (the side rail: a recessed slot down the outer face's middle, the induction rail gleaming in it, from the koiguchi to past half way)
  const silver = glow('#d5dcea', 1.35), slot = glow('#030305'), rail = [];
  for (const [y0, y1] of [[0.045, yG - 0.014], [yG + 0.014, Ls * 0.43 - 0.014], [Ls * 0.43 + 0.014, Ls * 0.56]]) rail.push(S.strip(-0.2, 0.3, y0, y1, 0.00022, slot), S.strip(0.01, 0.11, y0 + 0.002, y1 - 0.002, 0.0004, silver), S.strip(-0.13, -0.1, y0 + 0.004, y1 - 0.004, 0.0004, G.tick));
  // (the mag-gimbal hub toward her keeper (−z on the hip): a gunmetal drum, an obsidian face, a warm-white ring)
  const hz = -sz(yG) * 1.13, hub = (geo) => geo.rotateX(Math.PI / 2);
  const gim = [mesh(hub(new THREE.CylinderGeometry(0.0135, 0.0145, 0.009, 8)), M.gun, sc(yG), yG, hz - 0.0044), mesh(hub(new THREE.CylinderGeometry(0.0092, 0.0092, 0.0012, 8)), M.obs, sc(yG), yG, hz - 0.0094),
    mesh(new THREE.TorusGeometry(0.0112, 0.0007, 4, 24), G.slit, sc(yG), yG, hz - 0.0092)];
  const saya = grp(body, ...koi, mouth, ...slits, ...clamps, ...rail, ...gim);
  // [7] the kojiri: an armoured gunmetal cap cut off on a hard slant (a chisel's), a bright chamfer at its top
  const yk = Ls - 0.05, cut = (geo) => bendY(geo, (x, y) => y + 0.75 * (x - sc(Ls)) * sstep(yk, Ls + 0.014, y));
  const kojiri = grp(mesh(cut(facetPrism(SAYA_PROF, [S.ring(yk, 1.08), S.ring(yk + 0.004, 1.12), S.ring(Ls - 0.004, 1.12), S.ring(Ls + 0.014, 0.82, 0.78)])), M.gun),
    mesh(facetPrism(SAYA_PROF, [S.ring(yk + 0.0045, 1.13), S.ring(yk + 0.0065, 1.13)], false, false), M.trim),
    mesh(new THREE.BoxGeometry(0.009, 0.0016, 0.0007), G.tick, sc(yk + 0.02) - 0.004, yk + 0.02, sz(yk + 0.02) * 1.12 + 0.0005));
  const hot = new THREE.Color('#ffe9c8').multiplyScalar(2.1);
  return { bm, edge, habaki, tsuba, tsuka, kashira, saya, kojiri, glows: [[G.channel, G.channel.color.clone(), hot, true]] };
}

// ── Concept B, the Void-Edge: her Alien-X body made a blade. A pitch-black void core with a blazing pure-white contour round its whole
// edge, over the tip and along the spine's ridge, so its silhouette is a white line from any distance; a faint starfield in the dark
// fuller that wakes when she works it. An obsidian habaki ringed in white; an asymmetric crescent guard, its horns swept toward the
// blade, traced in white; a smooth obsidian grip split by a white seam; a pointed kashira with a white diamond core. The saya sleek
// obsidian, 5.5 cm at the mouth tapering to a faceted spear tip, shingled mag-collar plates over its upper third (her hair's plates),
// white contour lines along its ridges and each plate's bevel ──
const VEE_VOID = { len: 0.9, tk: 0.885 };
function voidEdgeBlade() {
  const { len, tk } = VEE_VOID, cx = (t) => 0.032 * t * t, W = (t) => lerp(0.043, 0.031, t);
  // (2026-12-02: unbroken katana spine curve to a razor needle tip and a smooth convex fukura edge arc from tk — replaces the old
  // sstep(0.83,1) pinched rat-tail beak and forked contour tip)
  const S = (t) => { const y = t * len, u = t > tk ? (t - tk) / (1 - tk) : 0, c = cx(t), w = W(t), back = c + w / 2;
    const edK = cx(tk) - W(tk) / 2, tip = cx(1) + W(1) / 2, fuk = 0.14 * u + 0.86 * Math.pow(u, 1.75);
    const ed = u > 0 ? lerp(edK, tip, fuk) : c - w / 2;
    return { y, back, ed, h: lerp(0.0082, 0.0054, t) * (1 - 0.92 * u * u) / 2, ch: Math.max(0, back - ed), u }; };
  // (white under the blade's steel tint (the rig's bladeMat, ~#8e9aac): each channel lifted so the product is a neutral white)
  const WH = (v) => [3.7 * v, 3.1 * v, 2.44 * v], VD = [0.03, 0.028, 0.03], VD2 = [0.075, 0.07, 0.068], VD3 = [0.045, 0.042, 0.042];
  const N = 108, st = [], edge = [], rim = [], P = [];
  for (let i = 0; i <= N; i++) { const o = S(i / N), { y, back, ed, h, ch } = o; P.push(o);
    st.push({ y, ring: [[back, 0, WH(1.25)], [back - 0.0011, h * 0.66, WH(1.0)], [back - 0.0019, h * 0.9, VD], [back - ch * 0.3, h, VD], [back - ch * 0.6, h, VD2],
      [back - ch * 0.62, h * 0.97, VD2], [back - ch * 0.85, h * 0.36, VD3], [back - ch * 0.862, h * 0.33, WH(1.1)], [ed, 0, WH(1.4)]] });
    edge.push([ed - 0.0004, y]); }
  // the contour: a flat white rim in the blade's plane outside the edge (2.4 mm) and spine (1.3 mm), tapering cleanly into one shared needle
  // tip so both rims fuse into a single razor point (never forked prongs past the kissaki)
  const tipO = P[N], tipPrev = P[N - 1], tdx = tipO.back - tipPrev.back, tdy = tipO.y - tipPrev.y, tl = Math.hypot(tdx, tdy) || 1;
  const tipPt = [tipO.back + tdx / tl * 0.0032, tipO.y + tdy / tl * 0.0032, 0];
  const out = (i, key, sg, wd) => {
    if (i === N) return [[tipO.back, tipO.y, 0], tipPt];
    const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = b[key] - a[key], dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, o = P[i];
    const tap = 1 - 0.72 * Math.pow(o.u, 1.5);
    return [[o[key] - sg * dy / l * 0.0003 * tap, o.y + sg * dx / l * 0.0003 * tap, 0], [o[key] + sg * dy / l * wd * tap, o.y - sg * dx / l * wd * tap, 0]];
  };
  for (let i = 0; i < N; i++) for (const [key, sg, wd] of [['ed', -1, 0.0024], ['back', 1, 0.0013]]) {
    const w0 = wd * (0.55 + 0.45 * sstep(0, 0.08, i / N)), w1 = wd * (0.55 + 0.45 * sstep(0, 0.08, (i + 1) / N));
    const [A, B] = out(i, key, sg, w0), [C, D] = out(i + 1, key, sg, w1); rim.push([A, B, C, D]); }
  // the starfield: small four-point stars scattered over the void fuller on both faces (a seeded scatter, the same every build)
  let sd = 7755; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, stars = [];
  for (let n = 0; n < 170; n++) { const t = lerp(0.06, 0.8, rnd()), f = lerp(0.12, 0.58, rnd()), r = rnd(), s = 0.0006 + 0.0019 * r * r * r, sg = n % 2 ? 1 : -1, o = S(t);
    const x = o.back - o.ch * f, y = o.y, z = sg * (o.h + 0.0004), w = s * 0.24;
    stars.push([[x, y, z], [x + s, y, z], [x, y + w, z]], [[x, y, z], [x, y + s, z], [x - w, y, z]], [[x, y, z], [x - s, y, z], [x, y - w, z]], [[x, y, z], [x, y - s, z], [x + w, y, z]],
      [[x, y, z], [x, y - w, z], [x + s, y, z]], [[x, y, z], [x + w, y, z], [x, y + s, z]], [[x, y, z], [x, y + w, z], [x - s, y, z]], [[x, y, z], [x - w, y, z], [x, y - s, z]]); }
  return { blade: bladeLoft(st), edge: edgeLine(edge), rim: quadGeo(rim), stars: quadGeo([], stars) };
}
function voidEdge(H) {
  const { b, K, M, G, glow, mesh, grp, ext, flat } = H, hilt = b.hilt, { len } = VEE_VOID, Ls = len + 0.035;
  const B = voidEdgeBlade();
  G.contour = glow('#ffffff', 1.45); G.contour.side = THREE.DoubleSide; G.stars = glow('#a8b8ff', 0.32); G.stars.side = THREE.DoubleSide;
  const line = glow('#ffffff', 1.3); line.side = THREE.DoubleSide; // (the hilt's and the saya's white lines: their own, steady, so a cut's glow never lights the hip)
  const bm = grp(mesh(B.blade, H.fig.bladeMat), mesh(B.rim, G.contour), mesh(B.stars, G.stars)), edge = mesh(B.edge, H.fig.edgeMat);
  // [2] the habaki: sculpted obsidian, a white contour collar round its top
  const hs = new THREE.Shape(); hs.moveTo(-0.0238, 0); hs.lineTo(0.0248, 0); hs.lineTo(0.0236, 0.02); hs.lineTo(0.0196, 0.0262); hs.lineTo(-0.0182, 0.0262); hs.lineTo(-0.0226, 0.0205); hs.closePath();
  const habaki = grp(mesh(ext(hs, 0.0118, 0.0007).translate(0, 0, -0.0059), M.obs), mesh(facetPrism(SAYA_PROF, [[0.0196, 0.0006, 0.0262, 0.0079], [0.0224, 0.0006, 0.0262, 0.0079]], false, false), line));
  // [3] the tsuba: an asymmetric crescent, a long horn hooking off the back and a shorter one off the edge, both swept toward the blade
  // (her horns' sweep); obsidian, a white contour line round its rim (a thin white copy a size up through its middle) and an inner one
  const horn = (a, c, amp, wl, wr) => { let d = a - c; d = Math.atan2(Math.sin(d), Math.cos(d)); const w = d < 0 ? wl : wr; return amp * Math.pow(Math.max(0, 1 - Math.abs(d) / w), 2.2); };
  const R = (a) => Math.hypot(0.034 * Math.cos(a), 0.027 * Math.sin(a)) / Math.hypot(Math.cos(a), Math.sin(a)) + horn(a, 0.42, 0.032, 0.7, 0.2) + horn(a, Math.PI + 0.42, 0.02, 0.6, 0.2) + horn(a, -0.5, 0.008, 0.35, 0.3);
  const sweep = (geo, k = 1) => bendY(geo, (x, y, z) => y + 11 * Math.pow(Math.max(0, Math.hypot(x, z) / k - 0.033), 2));
  const tsuba = grp(mesh(sweep(flat(ext(polarShape(R), 0.0046, 0.0007), -0.0058)), M.obs), mesh(sweep(flat(ext(polarShape(R, 120, 1.055), 0.0013, 0), -0.0042), 1.055), line),
    ...[-0.0071, -0.0003].map((y) => mesh(sweep(flat(ext(polarShape(R, 120, 0.86, 0.82), 0.0004, 0), y), 0.84), line)));
  // [4] the tsuka: smooth matte obsidian, an oval a little waisted, a white contour seam down each face; an obsidian fuchi ringed in white
  const ty0 = -0.008, ty1 = -0.004 - hilt, hl = ty0 - ty1, wst = (y) => 1 - 0.07 * Math.sin(Math.PI * clamp01((ty0 - y) / hl));
  const cyl = new THREE.CylinderGeometry(1, 1, hl, 24, 24).translate(0, ty0 - hl / 2, 0);
  { const p = cyl.attributes.position; for (let i = 0; i < p.count; i++) { const k = wst(p.getY(i)); p.setX(i, p.getX(i) * 0.0152 * k); p.setZ(i, p.getZ(i) * 0.0126 * k); } cyl.computeVertexNormals(); }
  const seam = [], sq = []; for (let i = 0; i < 24; i++) { const ya = lerp(ty0 - 0.004, ty1 + 0.004, i / 24), yb = lerp(ty0 - 0.004, ty1 + 0.004, (i + 1) / 24);
    for (const sg of [1, -1]) { const z = (y) => sg * (0.0126 * wst(y) + 0.00025); sq.push([[-0.0009, ya, z(ya)], [0.0009, ya, z(ya)], [-0.0009, yb, z(yb)], [0.0009, yb, z(yb)]]); } }
  seam.push(mesh(quadGeo(sq), line));
  const tsuka = grp(mesh(cyl, M.matte), ...seam, mesh(facetPrism(OCT_PROF, [[-0.0058, 0, 0.0168, 0.0139], [-0.0142, 0, 0.0168, 0.0139], [-0.0166, 0, 0.0156, 0.013]]), M.obs),
    mesh(facetPrism(OCT_PROF, [[-0.0128, 0, 0.0171, 0.0142], [-0.0141, 0, 0.0171, 0.0142]], false, false), line));
  // [5] the kashira: a pointed obsidian cap, a white diamond core set in each face, a white contour where it meets the grip
  const ky = ty1;
  const kashira = grp(mesh(facetPrism(OCT_PROF, [[ky + 0.006, 0, 0.0152, 0.0126], [ky + 0.002, 0, 0.0164, 0.0136], [ky - 0.008, 0, 0.0158, 0.0131], [ky - 0.026, 0, 0.0018, 0.0016]]), M.obs),
    mesh(facetPrism(OCT_PROF, [[ky + 0.0028, 0, 0.0167, 0.0139], [ky + 0.0012, 0, 0.0167, 0.0139]], false, false), line),
    ...[-1, 1].map((sg) => mesh(new THREE.OctahedronGeometry(1, 0).scale(0.0036, 0.0062, 0.0012), G.core, 0, ky - 0.006, sg * 0.0128)));
  // [6] the saya: a sharper section (a pointed ridge at the back), 5.5 cm at the mouth tapering hard to a faceted spear tip
  const PROF = [[1, 0], [0.62, 0.8], [-0.55, 1], [-1, 0.34], [-1, -0.34], [-0.55, -1], [0.62, -0.8]];
  const sx = (y) => 0.0275 * (1 - 0.38 * Math.pow(clamp01(y / Ls), 1.4)), sz = (y) => 0.0138 * (1 - 0.3 * Math.pow(clamp01(y / Ls), 1.4)), sc = (y) => 0.032 * Math.pow(Math.min(1, y / len), 2) + 0.002;
  const S = sayaKit(H, PROF, Ls, sx, sz, sc), yG = H.yG, yK = Ls - 0.06;
  const body = mesh(facetPrism(PROF, S.rings(0, yK + 0.012, 40), false, true), M.obs);
  // (the white lines: along the back's ridge and the edge's two corners, from the mouth to the spear tip)
  const lines = [S.tube(1.0, 0, 0.04, yK, 0.0013, line), ...[-1, 1].map((sg) => S.tube(-1.0, sg * 0.34, 0.24 * Ls, yK, 0.0009, line))];
  // (the koiguchi: an obsidian collar, a white contour round its lip, the mag-lock's warm-white slit)
  const koi = [S.band(-0.002, 0.038, 1.17, M.obs, 0.005, 0.08), S.hoop(0.0045, 0.0022, 1.185, line), S.hoop(0.0345, 0.0016, 1.155, line)];
  const mouth = mesh(new THREE.BoxGeometry(0.042, 0.0005, 0.0088), glow('#050508'), 0.002, -0.0024);
  const slits = [-1, 1].map((sg) => mesh(new THREE.BoxGeometry(0.03, 0.0017, 0.0006), G.slit, sc(0.02) - 0.003, 0.02, sg * (sz(0.02) * 1.17 + 0.0002)));
  // (four shingled mag-collar plates over the upper third, each flaring at its top and tucked under the one above, a white contour on
  // each plate's top bevel)
  const plates = [];
  for (let i = 0; i < 4; i++) { const y0 = 0.05 + i * 0.044, y1 = y0 + 0.052, k = 1.15 - 0.012 * i;
    plates.push(mesh(facetPrism(PROF, [S.ring(y0, k - 0.06), S.ring(y0 + 0.004, k + 0.04), S.ring(y0 + 0.012, k + 0.02), S.ring(y1, k - 0.04)]), M.obs), S.hoop(y0 + 0.0042, 0.0018, k + 0.045, line)); }
  // (the mag-gimbal dock toward her keeper: an obsidian drum, a white ring)
  const hz = -sz(yG) * 1.16, hub = (geo) => geo.rotateX(Math.PI / 2);
  const gim = [mesh(hub(new THREE.CylinderGeometry(0.013, 0.014, 0.009, 10)), M.obs, sc(yG), yG, hz - 0.0044), mesh(new THREE.TorusGeometry(0.0108, 0.0008, 4, 28), G.slit, sc(yG), yG, hz - 0.0091)];
  const saya = grp(body, ...lines, ...koi, mouth, ...slits, ...plates, ...gim);
  // [7] the kojiri: a faceted spear tip, cut on a slant, its back ridge and its collar traced in white
  const tipR = [[yK, 1.05], [yK + 0.006, 1.1], [Ls - 0.004, 0.86], [Ls + 0.03, 0.34], [Ls + 0.046, 0.05]], kk = (y) => { for (let i = 1; i < tipR.length; i++) if (y <= tipR[i][0]) return lerp(tipR[i - 1][1], tipR[i][1], (y - tipR[i - 1][0]) / (tipR[i][0] - tipR[i - 1][0])); return 0.05; };
  const slant = (geo) => bendY(geo, (x, y) => y + 0.45 * (x - sc(Ls)) * sstep(yK + 0.01, Ls + 0.046, y));
  const ridge = []; for (let i = 0; i <= 16; i++) { const y = lerp(yK + 0.006, Ls + 0.04, i / 16); ridge.push([y, sc(y) + sx(y) * kk(y), 0.0011, 0.0011, 0]); }
  const kojiri = grp(mesh(slant(facetPrism(PROF, tipR.map(([y, k]) => S.ring(y, k)))), M.obs), mesh(slant(facetPrism(OCT_PROF, ridge)), line), S.hoop(yK + 0.0062, 0.0018, 1.115, line));
  return { bm, edge, habaki, tsuba, tsuka, kashira, saya, kojiri,
    glows: [[G.contour, G.contour.color.clone(), new THREE.Color('#ffffff').multiplyScalar(2.6), false], [G.stars, G.stars.color.clone(), new THREE.Color('#fff3e7').multiplyScalar(2.3), true]] };
}

// the shared shell: clears the rig's hero katana, gives both concepts their materials and tools, builds the chosen one into the eight
// children in VeeMove.render's order (blade, edge, habaki, tsuba, tsuka, kashira, saya, kojiri), all VEE_GRIP_Y up the grip's axis
function veeKatana(fig, T, b) {
  const w0 = fig.weaponParts[0]; if (!w0 || !w0.habaki) return null;
  const g = w0.g, K = VEE_KATANA;
  for (const c of [...g.children]) { g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== fig.bladeMat && o.material !== fig.edgeMat) o.material.dispose(); }); }
  const M = { gun: T(K.gun, { gloss: 0.9, rimK: 1.3, keep: 0.36 }), trim: T(K.trim, { gloss: 1.4, rimK: 1.3, keep: 0.72 }), obs: T(K.obsidian, { gloss: 0.55, rimK: 1.25, keep: 0.3 }),
    grip: T(K.grip, { gloss: 0.45, rimK: 1.2, keep: 0.3 }), matte: T(K.obsidian, { gloss: 0.22, rimK: 1.3, keep: 0.28 }) };
  const glow = (hex, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: hex, fog: true }); m.color.multiplyScalar(k); return m; };
  const G = { slit: glow(K.warm), tick: glow(K.warm, 0.85), core: glow('#ffffff', 1.6) };
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }, grp = (...a) => { const o = new THREE.Group(); o.add(...a); return o; };
  const chamferShape = (w, h, c) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath(); return s; };
  const ext = (sh, d, bv = 0.0006) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 1 });
  const flat = (geo, y) => geo.rotateX(-Math.PI / 2).translate(0, y, 0);
  fig.bladeMat.vertexColors = true;
  // (the gimbal hub where it always was down the saya, at a fifth of the rig's blade, so it still meets her slung keeper)
  const H = { fig, b, K, M, G, glow, mesh, grp, ext, flat, chamferShape, yG: 0.2 * (b.blade + 0.035) };
  const P = (Variant.is('veeSword', 'voidEdge') ? voidEdge : hfTachi)(H), { bm, edge, habaki, tsuba, tsuka, kashira, saya, kojiri } = P;
  saya.visible = kojiri.visible = false;
  for (const o of [bm, edge, habaki, tsuba, tsuka, kashira, saya, kojiri]) o.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
  // (the hand's grip, 2026-12-02: the fist (the group's origin) on the upper tsuka just under the guard, not round the tsuba, so the
  // tsuba and the habaki show in her hand; everything VEE_GRIP_Y up the grip's axis. VeeMove.render sets the hip's copy back by the
  // same, so the koiguchi stays at VeeMove.hip()'s mouth)
  for (const o of [bm, edge, habaki, tsuba, tsuka, kashira, saya, kojiri]) o.position.y += VEE_GRIP_Y;
  g.add(bm, edge, habaki, tsuba, tsuka, kashira, saya, kojiri);
  Object.assign(w0, { bm, edge, habaki, saya, kojiri });
  return { G, glows: P.glows, e: 0, pulse: 0, vg: null, t: null, warm: new THREE.Color(K.warm), c: new THREE.Color() };
}
// every frame: the blade's light warms with what it is doing (a parry's window, a catch's flash, the rush and its charge, a cut, a fresh
// draw): A's channel to a white-gold, B's contour to a blaze and its stars awake; and the koiguchi's slit flares for 0.28 s whenever the
// blade leaves or locks into the saya (vGrip to or from the sheath)
function veeKatanaStep(k, ent) {
  const now = Time.real, dt = k.t === null ? 0 : clamp(now - k.t, 0, 0.1); k.t = now;
  const vg = ent.vGrip || 0; if (vg !== k.vg) { if (k.vg && (vg === 1 || k.vg === 1)) k.pulse = 0.28; k.vg = vg; }
  k.pulse = Math.max(0, k.pulse - dt);
  const st = ent.state, cut = st === 'attack' || st === 'wheel' || st === 'wheelCharge' || st === 'vThrowC' || st === 'vImpaleCharge', drawn = vg !== 1;
  const want = drawn ? Math.max(ent.parryWin > 0 ? 1 : 0, ent.bladeFlash || 0, ent.rush ? 0.85 : 0, (ent.rushCharge || 0) * 0.9, cut ? 0.75 : 0, k.pulse > 0 ? 1 : 0) : 0;
  k.e += (want - k.e) * (1 - Math.exp(-dt * (want > k.e ? 22 : 5)));
  const sh = 0.85 + 0.15 * Math.sin(now * 14);
  for (const [m, rest, hot, shimmer] of k.glows) m.color.copy(rest).lerp(k.c.copy(hot).multiplyScalar(shimmer ? sh : 1), clamp01(k.e));
  const p = k.pulse / 0.28; k.G.slit.color.copy(k.warm).multiplyScalar(0.42 + 2.1 * p * p);
}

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
      if (Math.abs(ox) + Math.abs(oy) + Math.abs(oz) > 1e-5 || H.moved || F2) {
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
        const G = this.guns, he = look === DRESS.clyde, grip = he ? !!G && (i ? G.smgL.visible : G.pistol.visible || G.shotgun.visible || G.sniper.visible || G.smgR.visible || G.cannon.visible) : !(veeRushHand(ent, i) || veeGestureHand(ent, i)); oh.visible = !grip; h.visible = t.visible = grip;
        if (!grip) { const want = he ? (ent.handPose ? ent.handPose[i] : 0.4) : 0, c = this.handC[i] += (want - this.handC[i]) * Math.min(1, dt * 18); if (this.handDrawn[i] === null || Math.abs(c - this.handDrawn[i]) > 0.02) { HAND_SHAPES.blend(oh.geometry, clamp(c, -1, 1)); this.handDrawn[i] = c; } } // (the fingers: ~55 ms to close or open)
        if (!grip) { _oh1.copy(J.cRt).multiplyScalar(-0.4 * sd).addScaledVector(J.cF, -1).addScaledVector(_du, -0.3); _oh1.addScaledVector(_da, -_oh1.dot(_da)); if (_oh1.lengthSq() < 1e-6) _oh1.copy(J.cF); _oh1.normalize(); _oh2.crossVectors(_da, _oh1); _ohm.makeBasis(_oh2, _da, _oh1); oh.quaternion.setFromRotationMatrix(_ohm); oh.position.copy(ha); const hs = s * (he ? 1 : 0.74); oh.scale.set(sd * hs, hs, hs); continue; }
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
const _cg = new THREE.Color(), _oh1 = new V3(), _oh2 = new V3(), _ohm = new THREE.Matrix4(), _hang = new V3();
