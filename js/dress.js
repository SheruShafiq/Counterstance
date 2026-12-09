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
// (2026-12-09, the figure's CPU pass: two of each, one a rows: Vee's sheet torso reads its base rows inside every call, and one of each
// was emptied by the other every call, two profiles and four powers a point; and the rows kept by height, the exponent with each: her belt's
// dipped rings ask a height a point, the same ones every frame (up to 4,096 heights a rows, then begun again). The same numbers)
const _trS = [0, 1].map(() => ({ r: null, v: NaN, rd: NaN, m: new Map(), row: null, ex: 0, T: new Float64Array(256).fill(NaN), E: new Float64Array(256), V: new Float64Array(1024) })); let _trU = 0;
function torsoXZ(rows, vTop, round, v, th, off, sm, s, sw, out, drape = 0) {
  const vv = Math.min(v, vTop); let S = _trS[_trU]; if (S.r !== rows) { _trU ^= 1; S = _trS[_trU]; if (S.r !== rows) { S.r = rows; S.v = NaN; S.m.clear(); } }
  if (S.v !== vv || S.rd !== round) { if (S.rd !== round) { S.m.clear(); S.rd = round; } let e = S.m.get(vv);
    if (!e) { if (S.m.size >= 4096) S.m.clear(); e = { row: [0, 0, 0, 0, 0], ex: 0 }; profileAt(rows, vv, e.row); e.ex = 2 / (rows.sheetPower ? headSection(rows.sheetPower, vv, 1) : round); S.m.set(vv, e); }
    S.row = e.row; S.ex = e.ex; S.v = vv; }
  const row = S.row, ex = S.ex, _tpT = S.T, _tpE = S.E, _tpV = S.V;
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

// ── the skin, the drapes, the shell and the trousers (lines once further down; moved up beside the other shared geometry, 2026-12-09) ──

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
