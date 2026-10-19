// ─── Counterstance 3D · the heroes' heads, rebuilt from the user's sheets (CS-208, 2026-10-19) ───
'use strict';
// Try options → Vee → Her head → Rebuilt, Clyde → His head → Rebuilt: the third head beside Today's and The sheet (HQ, 2026-10-19: its own
// table and regions, so Codex's work on The sheet and this never write the same lines). The user on the last sheet heads (2026-10-19): Vee
// "slightly better, but it still doesn't look great ... the eyes not sitting right or some parts being too pointy or too slim"; Clyde "just
// godawful. It doesn't feel like you account for the hair and eyes at all... or the overall look".
// How this one is built: the envelope first, read off the sheets row by row (dev/refs/heads/2026-10-18_user_*_face_sheet.jpg, measured with
// dev/tools/head-hull.py's silhouettes: at each height the half-width from the front view, the face's front and the skull's back from the
// profile), each row a cross-section whose front half and back half have their own squareness (2 a round skull, 3.5 a jaw with corners);
// then the features sculpted onto it as a sculptor would, each read against the sheet's panel in that view: the brow a ridge over each eye,
// the eyes set in shallow sockets under it, the cheekbones a pair under the eyes' outer corners, Vee's nose, Clyde's median ridge, and the
// jaw's underside climbing from the chin. The sheet head (dress.js HEAD_SHEET) joined a dozen primitives, every feature a lump and no
// planes; its loft of plain superellipses can make no brow, socket, cheekbone or jaw corner at all. The field is read by dress.js headField
// (H.rebuilt), marched onto the same fine grid by sheetHead, so the hair, the eyes and the neck fit it as they fit The sheet.
// Head units: y 1 the crown, -1 the chin; z toward the face; x across (the hero's left +). rows: [y, half-width, front z, back z, the front
// half's squareness, the back half's]; widest: where across the depth a row is widest (0 the back, 1 the front); brow: [centre (x the hero's
// left), radii, blend, tilt in degrees (negative: the inner end lower)]; socket: [centre, radii, tilt, blend], cut; cheek: [centre, radii,
// blend]; nose: a capsule [from, to, radius, blend]; ridge: a thin rounded box down the middle [centre, half-sizes, rounding, blend]; under:
// the jaw's underside from the chin [the chin's z, its climb in degrees, softness, the z behind which it stops]; eyeAt: the eyes' centres
// [x, y] (the sheets' front panels: Vee's at the head's middle, Clyde's a little above it); eye: the lens on this head [how much taller, the
// lid's slant, how much wider, 0, 0, 0] (dress.js's eye uniforms); eyeRot: the whole almond turned, the outer corner up, in degrees (the
// sheets' "slight upward tilt"); size: the head scaled about its chin (Vee's 1.09: 8 heads tall, as her model sheet draws her); girth: the
// neck's; c0, c1: the points the surface is marched out from (dress.js headPoint)
const HEAD_R = {
  vee: { rebuilt: true, girth: 0.95, size: 1.09, c0: [0, -0.45, 0.2], c1: [0, 0.1, 0.05], widest: 0.42,
    rows: [
      [1, 0.03, 0.02, -0.08, 2, 2], [0.9, 0.43, 0.4, -0.48, 2, 2], [0.8, 0.55, 0.56, -0.62, 2, 2], [0.7, 0.66, 0.66, -0.7, 2, 2], [0.6, 0.71, 0.74, -0.77, 2.1, 2],
      [0.5, 0.72, 0.8, -0.8, 2.2, 2], [0.4, 0.72, 0.84, -0.835, 2.3, 2], [0.3, 0.715, 0.855, -0.855, 2.3, 2], [0.2, 0.71, 0.855, -0.86, 2.3, 2], [0.1, 0.705, 0.855, -0.855, 2.3, 2],
      [0, 0.695, 0.85, -0.845, 2.3, 2], [-0.1, 0.675, 0.845, -0.825, 2.3, 2], [-0.2, 0.655, 0.84, -0.79, 2.5, 2.1], [-0.3, 0.625, 0.835, -0.74, 2.5, 2.1], [-0.4, 0.59, 0.83, -0.68, 2.4, 2.1],
      [-0.5, 0.55, 0.83, -0.62, 2.2, 2.1], [-0.6, 0.5, 0.825, -0.57, 2.2, 2.1], [-0.7, 0.44, 0.82, -0.45, 2.1, 2.1], [-0.84, 0.35, 0.81, -0.2, 2, 2], [-0.95, 0.23, 0.8, 0.15, 2, 2], [-1, 0.1, 0.78, 0.5, 2, 2]],
    brow: [[0.3, 0.17, 0.66], [0.34, 0.14, 0.21], 0.32, -12], socket: [[0.37, -0.07, 0.93], [0.3, 0.14, 0.1], 20, 0.26],
    cheek: [[0.57, -0.24, 0.3], [0.1, 0.2, 0.34], 0.3], nose: [[0, 0.05, 0.74], [0, -0.4, 0.84], 0.05, 0.2], ridge: null,
    under: null,
    eyeAt: [0.37, -0.07], eye: [0.85, 1.0, 1.23, 0, 0, 0], eyeRot: 16 },
  clyde: { rebuilt: true, girth: 0.8, c0: [0, -0.4, 0.2], c1: [0, 0.1, 0.05], widest: 0.45,
    rows: [
      [1, 0.03, 0.0, -0.1, 2, 2], [0.9, 0.35, 0.4, -0.49, 2, 2], [0.8, 0.51, 0.54, -0.61, 2, 2], [0.7, 0.6, 0.6, -0.68, 2.1, 2], [0.6, 0.64, 0.65, -0.725, 2.2, 2],
      [0.5, 0.645, 0.71, -0.755, 2.3, 2], [0.4, 0.645, 0.775, -0.775, 2.4, 2], [0.3, 0.645, 0.775, -0.78, 2.6, 2], [0.2, 0.645, 0.775, -0.78, 2.8, 2], [0.1, 0.645, 0.775, -0.775, 2.8, 2],
      [0, 0.64, 0.775, -0.755, 2.8, 2], [-0.1, 0.63, 0.775, -0.72, 2.8, 2.1], [-0.2, 0.61, 0.775, -0.68, 2.9, 2.1], [-0.3, 0.585, 0.775, -0.64, 3, 2.1], [-0.4, 0.56, 0.775, -0.6, 3.2, 2.1],
      [-0.5, 0.535, 0.775, -0.57, 3.4, 2.1], [-0.6, 0.49, 0.775, -0.55, 3.6, 2.1], [-0.7, 0.44, 0.775, -0.45, 3.8, 2.1], [-0.8, 0.38, 0.77, -0.12, 3.6, 2], [-0.9, 0.3, 0.765, 0.26, 3.2, 2], [-1, 0.2, 0.72, 0.58, 2.5, 2]],
    brow: [[0.33, 0.25, 0.6], [0.38, 0.15, 0.24], 0.3, -8], socket: [[0.355, 0.08, 0.86], [0.28, 0.14, 0.1], 22, 0.26],
    cheek: [[0.54, -0.2, 0.3], [0.1, 0.22, 0.34], 0.3], nose: null, ridge: [[0, -0.3, 0.7], [0.025, 0.5, 0.09], 0.025, 0.1],
    under: null,
    eyeAt: [0.355, 0.08], eye: [0.8, 1.0, 1.2, 0, 0, 0], eyeRot: 18 },
};
// Clyde's cut on the rebuilt skull: his approved F (slicked back, heavy volume, points flicking out behind) refitted to a head whose brow
// sits at 0.25 and whose forehead is tall: the hairline at about 0.6 (γ 43°, the temples receding to 50°), every clump rising out of the
// scalp over its first third (feather) from a root on the skin, the lift coming on over the crown and not at the hairline (a fringe lifted
// at the roots was the helmet's rim at 0.7 m), the two layers lifted unequally so the mass breaks into locks instead of one dome; the cap
// under them ends just above the roots so the roots stand on skin, not on a cap's edge (the sheet head's clumps stood on the cap's edge: a
// hat's brim). Paths as HAIR's: [γ, x, r], r in the skull's own radii (skullAt)
HEAD_R.clyde.clumps = (() => { const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r], out = [], jit = (i, a) => 1 + a * Math.sin(i * 12.9898 + 4.1);
  [-0.4, -0.27, -0.13, 0, 0.13, 0.27, 0.4].forEach((x0, i) => {
    const up = i % 2 ? 1.09 : 0.98, g0 = 34 + (i % 2) * 4 + 3 * Math.abs(x0) * 2.5;
    out.push({ w: (Math.abs(x0) > 0.33 ? 0.3 : 0.36) * jit(i, 0.08), flat: 0.5, taper: 0.72, seg: 16, feather: 0.3, path: [C(g0, x0, 1.0), C(g0 + 11, x0 * 0.98, 1.12), C(80, x0 * 0.9, 1.3 * up), C(130, x0 * 0.66, 1.24 * up), C(180, x0 * 0.42, 1.1), C(214, x0 * 0.3, 1.07), C(240, x0 * 0.27, 1.16)] });
  });
  for (const sd of [1, -1]) {
    out.push({ w: 0.3, flat: 0.4, feather: 0.3, path: [C(52, sd * 1.1, 1.0), C(120, sd * 1.3, 1.07), C(165, sd * 0.9, 1.08), C(190, sd * 0.42, 1.07), C(206, sd * 0.36, 1.12)] }); // swept back over the ear
    out.push({ w: 0.34, flat: 0.45, seg: 13, feather: 0.3, path: [C(50, sd * 0.68, 1.0), C(92, sd * 0.7, 1.19), C(148, sd * 0.55, 1.14), C(198, sd * 0.33, 1.07), C(228, sd * 0.27, 1.13)] });
    out.push({ w: 0.36, flat: 0.48, seg: 14, path: [C(110, sd * 0.26, 1.2), C(166, sd * 0.24, 1.14), C(210, sd * 0.21, 1.07), C(240, sd * 0.2, 1.12), C(258, sd * 0.25, 1.32)] }); // the back, past the nape, the ends flicking out
    out.push({ w: 0.28, flat: 0.45, seg: 12, path: [C(140, sd * 0.08, 1.16), C(190, sd * 0.07, 1.09), C(228, sd * 0.06, 1.08), C(250, sd * 0.07, 1.24)] });
  }
  [-0.36, -0.12, 0.12, 0.36].forEach((x0, i) => out.push({ flow: true, w: 0.25, flat: 0.5, taper: 0.85, seg: 14, path: [C(96, x0, 1.2), C(134, x0 * 0.92, 1.22), C(157, x0 * 0.88, 1.33 + 0.03 * (i % 2)), C(169, x0 * 0.86, 1.56 + 0.06 * (i % 2))] })); // F's points
  for (const sd of [1, -1]) out.push({ flow: true, w: 0.23, flat: 0.48, taper: 0.85, seg: 12, path: [C(80, sd * 0.86, 1.16), C(128, sd * 0.84, 1.18), C(156, sd * 0.72, 1.3), C(168, sd * 0.68, 1.5)] });
  return out; })();
// the cap under them: [its line's height round the head (φ 0 the front, ±π/2 the sides, π the back), how far it stands off the skull]
HEAD_R.clyde.cap = [(ph) => 0.5 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.4 * lobe(ph, Math.PI, 0.9) + 0.06 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.012 + 0.012 * Math.cos(th)];
// the table's column k at height y: a monotone cubic through the rows (no overshoot between rows, so a jaw stays a jaw and a chin a chin)
function headRow(S, y, k) {
  let i = 0; while (i < S.length - 2 && y < S[i + 1][0]) i++;
  const a = S[i], b = S[i + 1], h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), d = (b[k] - a[k]) / h;
  const sl = (u, v) => (u * v <= 0 ? 0 : 2 * u * v / (u + v));
  const m0 = i > 0 ? sl((a[k] - S[i - 1][k]) / (a[0] - S[i - 1][0]), d) : d, m1 = i + 2 < S.length ? sl(d, (S[i + 2][k] - b[k]) / (S[i + 2][0] - b[0])) : d;
  const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * h * m1;
}
// the head's field at a point (negative inside): the envelope's row, then the features
function rebuiltField(H, x, y, z) {
  const S = H.rows, yy = clamp(y, -1, 1), w = Math.max(0.02, headRow(S, yy, 1)), f = headRow(S, yy, 2), b = headRow(S, yy, 3);
  const zm = lerp(b, f, H.widest), dz = z - zm, front = dz >= 0, c = Math.max(0.02, front ? f - zm : zm - b), p = headRow(S, yy, front ? 4 : 5), ax = Math.abs(x);
  let e = (Math.pow(Math.pow(ax / w, p) + Math.pow(Math.abs(dz) / c, p), 1 / p) - 1) * Math.min(w, c);
  e = Math.max(e, Math.abs(y) - 1);
  const D = Math.PI / 180;
  { const B = H.brow, a = B[3] * D, lx = ax - B[0][0], ly = y - B[0][1], rx = lx * Math.cos(a) + ly * Math.sin(a), ry = -lx * Math.sin(a) + ly * Math.cos(a); e = sminK(e, sdEll(rx, ry, z, [0, 0, B[0][2]], B[1]), B[2]); }
  if (H.cheek) { const C = H.cheek; e = sminK(e, sdEll(ax, y, z, C[0], C[1]), C[2]); }
  if (H.nose) { const N = H.nose; e = sminK(e, sdCap(x, y, z, N[0], N[1], N[2]), N[3]); }
  if (H.ridge) { const G = H.ridge; e = sminK(e, sdBox(x, y, z, G[0], G[1], G[2]), G[3]); }
  if (H.under) { const U = H.under, t = Math.tan(U[1] * D), d1 = (-1 + (U[0] - z) * t - y) / Math.sqrt(1 + t * t); e = smaxK(e, sminK(d1, z - U[3], 0.3), U[2]); }
  { const K = H.socket, a = K[2] * D, lx = ax - K[0][0], ly = y - K[0][1], rx = lx * Math.cos(a) + ly * Math.sin(a), ry = -lx * Math.sin(a) + ly * Math.cos(a); e = smaxK(e, -sdEll(rx, ry, z, [0, 0, K[0][2]], K[1]), K[3]); }
  return e;
}
