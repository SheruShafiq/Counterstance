// ─── Counterstance · Vee's katana and saya (from dress.js, 2026-12-09): the blades (hfTachi, voidEdge, veeKatana) and the saya kit.
// Loads after dress-suits.js. ───
'use strict';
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

