// ─── Counterstance · the heads and the hair (from dress.js, 2026-12-09): HEAD_SHEET for every hero, the head's fields and geometry,
// the hair clumps and Vee's Shion hair shells. Loads after dress.js. ───
'use strict';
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
