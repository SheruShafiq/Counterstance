// The hair lab (CS-208, FB-1020; the user, 2026-10-21: "their hairstyles don't look as cool and stylish anymore with their newly imrpvoed
// faces"): candidate cuts for the approved sheet heads, swapped onto the live figure for renders only. Dev only, loaded by
// dev/scenarios/hair-lab.js; the game and js/dress.js (Codex's until its chain is done) are untouched. A cut here is the same three parts
// dress.js builds (the cap on the skull, the clumps over it, the strands on ropes), so the build into dress.js is a copy of its numbers.
//   HairLab.apply(Player.fig, 'vee', 'crescent')   ('today' puts the figure's own hair back)
'use strict';
(() => {
  const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r];
  // the cap's hairline (in head units, φ 0 the front) and its standing off the skull (θ down from the top)
  const CAP = {
    veeHigh: [(ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3), (th, ph) => 0.012 + 0.008 * lobe(ph, Math.PI, 1.2) * Math.sin(th)],
    // (a widow's peak, high temples: the sheet face's own V answered at the hairline, so the forehead reads as one long shape to the crown)
    veePeak: [(ph) => 0.5 - 0.6 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.16 * lobe(ph, 0, 0.16) - 0.12 * (lobe(ph, 0.55, 0.28) + lobe(ph, -0.55, 0.28)), (th, ph) => 0.012 + 0.01 * lobe(ph, Math.PI, 1.2) * Math.sin(th)],
    // (the crop: the cap a little fuller at the crown and the back, so the short cut has a skull of hair under its blades)
    crop: [(ph) => 0.5 - 0.6 * (1 - Math.cos(ph)) * 0.5 * 1.25 + 0.06 * lobe(ph, 0.4, 0.3), (th, ph) => 0.03 + 0.03 * Math.cos(th * 0.8) + 0.02 * lobe(ph, Math.PI, 1.1) * Math.sin(th)],
    // Clyde: today's (dress.js CLYDE_CAP), and tight ones for the cuts whose sides are short
    clyde: [(ph) => 0.4 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.38 * lobe(ph, Math.PI, 0.9) + 0.08 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.03 + 0.02 * Math.cos(th)],
    tight: [(ph) => 0.42 - 0.36 * (1 - Math.cos(ph)) * 0.5 - 0.3 * lobe(ph, Math.PI, 0.9) + 0.06 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.006 + 0.008 * Math.cos(th)],
  };
  // a few big blades instead of many comb lines (the sheet's language: long tapering crescents, its horns and contour lines, as hair)
  const blade = (w, path, o = {}) => ({ w, flat: 0.32, leaf: 0.55, sway: false, seg: 22, sides: 10, rootFade: 0.12, path, ...o });
  const CUT = {
    vee: {
      // A, Crescent: Fuller v2's line (the approved tail and its ear locks) in fewer, bigger shapes: the scalp four broad flat sweeps to the
      // tie, not ten grooves; the tail one thick crescent leaving the tie, three blades only at its end; the locks at her ears longer, down to
      // the jaw, curving in toward the chin as the sheet's white contour runs round her face
      crescent: { cap: 'veePeak', tie: [0.6, 0.86], clumps: [
        ...[-0.36, 0, 0.36].map((x0) => blade(0.15, [C(34, x0 * 0.6, 1.006), C(70, x0 * 0.85, 1.02), C(104, x0 * 0.45, 1.02), C(126, x0 * 0.05, 1.012)], { leaf: 0.8, flat: 0.45 })),
        ...[1, -1].map((sd) => blade(0.14, [C(60, sd * 1.12, 1.006), C(98, sd * 1.12, 1.02), C(118, sd * 0.5, 1.02), C(127, sd * 0.06, 1.012)], { leaf: 0.8, flat: 0.45 })),
      ], strands: [
        { at: [0.62, 0.88, 0], n: 22, seg: 0.031, r0: 0.042, bulge: 0.014, taper: 1.9, flat: 0.62, tip: 0.0008, lift: [0.55, 0.85, 0], stiff: 0.85, stiffN: 12, flick: [0.6, -0.7, 0], flickN: 8, flickW: 0.09, flickFade: 6 },
        { at: [0.63, 0.86, 0.05], n: 19, seg: 0.03, r0: 0.022, bulge: 0.006, taper: 1.5, flat: 0.45, tip: 0.0006, lift: [0.58, 0.82, 0.06], stiff: 0.82, stiffN: 12, flick: [0.5, -0.7, 0.4], flickN: 7, flickW: 0.09, flickFade: 6 },
        { at: [0.63, 0.86, -0.05], n: 17, seg: 0.03, r0: 0.02, bulge: 0.006, taper: 1.5, flat: 0.45, tip: 0.0006, lift: [0.58, 0.82, -0.06], stiff: 0.82, stiffN: 12, flick: [0.5, -0.7, -0.4], flickN: 7, flickW: 0.09, flickFade: 6 },
        ...[1, -1].map((sd) => ({ at: [-0.04, 0.24, 0.88 * sd], n: 13, seg: 0.021, r0: 0.014, bulge: 0.004, taper: 1.6, flat: 0.3, tip: 0.0005, wrap: true, lift: [-0.25, -1, -0.12 * sd], stiff: 0.7, stiffN: 9 })),
      ] },
      // B, Long tail: everything pulled clean back off the face (the face is the star now) to a tie at the back of the crown, and one heavy
      // tail to the middle of her back, which streams out flat behind her at a sprint: a speed line drawn by her own hair
      long: { cap: 'veeHigh', tie: [0.86, 0.5], clumps: [
        ...[-0.4, 0, 0.4].map((x0) => blade(0.15, [C(34, x0 * 0.7, 1.006), C(80, x0 * 0.8, 1.02), C(130, x0 * 0.45, 1.02), C(157, x0 * 0.05, 1.012)], { leaf: 0.8, flat: 0.45 })),
        ...[1, -1].map((sd) => blade(0.14, [C(62, sd * 1.12, 1.006), C(110, sd * 1.05, 1.02), C(145, sd * 0.45, 1.02), C(158, sd * 0.05, 1.012)], { leaf: 0.8, flat: 0.45 })),
      ], strands: [
        { at: [0.9, 0.52, 0], n: 30, seg: 0.03, r0: 0.03, bulge: 0.012, taper: 2.2, flat: 0.55, tip: 0.0008, lift: [0.9, 0.35, 0], stiff: 0.6, stiffN: 7, flick: [0.4, -0.9, 0], flickN: 6, flickW: 0.05, flickFade: 5 },
        { at: [0.9, 0.5, 0.04], n: 24, seg: 0.03, r0: 0.018, bulge: 0.005, taper: 1.6, flat: 0.45, tip: 0.0006, lift: [0.9, 0.3, 0.05], stiff: 0.55, stiffN: 6 },
        { at: [0.9, 0.5, -0.04], n: 21, seg: 0.03, r0: 0.016, bulge: 0.005, taper: 1.6, flat: 0.45, tip: 0.0006, lift: [0.9, 0.3, -0.05], stiff: 0.55, stiffN: 6 },
      ] },
      // C, Side blade: short and close everywhere but one long blade, from a side parting over the forehead and down past her cheek to the
      // jaw on one side (the sheet's crescent sweep, as hair; one accent, asymmetric, so she reads from any side), clear of the eyes; the
      // nape cut in short points. The blade's end on a rope, so it swings and streams back at speed (the crop the user liked on 2026-10-17,
      // "I liked crop and fuller the most", sharpened to one shape)
      sweep: { cap: 'tight', tie: null, clumps: [
        { w: 0.5, flat: 0.42, taper: 0.55, sway: false, seg: 28, sides: 10, feather: 0.25, rootFade: 0.15, path: [C(120, 0.3, 1.02), C(70, 0.34, 1.06), C(38, 0.2, 1.08), C(22, -0.25, 1.08), C(14, -0.8, 1.07), C(6, -1.5, 1.06)] },
        { w: 0.36, flat: 0.4, taper: 0.7, sway: false, seg: 22, sides: 10, feather: 0.25, rootFade: 0.15, path: [C(130, 0.5, 1.02), C(84, 0.7, 1.05), C(48, 0.9, 1.04), C(34, 1.4, 1.03)] },
        ...[-0.4, -0.1, 0.2].map((x0) => blade(0.14, [C(140, x0, 1.006), C(110, x0 * 1.2, 1.02), C(82, x0 * 1.4, 1.02)], { leaf: 0.8, flat: 0.45 })),
        ...[-0.32, 0, 0.32].map((x0, i) => ({ w: 0.26, flat: 0.35, taper: 1.1, sway: true, seg: 16, sides: 8, feather: 0.3, rootFade: 0.15, path: [C(150, x0, 1.02), C(190, x0, 1.05), C(214 + 6 * (i % 2), x0 * 1.1, 1.08), C(224 + 6 * (i % 2), x0 * 1.2, 1.18)] })),
        ...[1, -1].map((sd) => ({ w: 0.24, flat: 0.35, taper: 1.1, sway: true, seg: 14, sides: 8, feather: 0.3, rootFade: 0.15, path: [C(120, sd * 1.0, 1.02), C(170, sd * 1.1, 1.04), C(196, sd * 1.15, 1.08), C(204, sd * 1.3, 1.16)] })),
      ], strands: [
        { at: [-0.62, 0.08, -0.66], n: 9, seg: 0.019, r0: 0.026, bulge: 0.004, taper: 1.5, flat: 0.3, tip: 0.0005, wrap: true, lift: [-0.5, -1, -0.35], stiff: 0.85, stiffN: 8 },
      ] },
    },
    clyde: {
      // A, Swept arrow: his approved F (slicked back, the points flicking out behind) made one sleek shape: flat over the crown, a higher
      // hairline (the sheet's tall forehead), and the length run on past the back of his head into long separate points; with the sheet's
      // pointed chin the head reads as one arrow, chin forward and hair back, and at speed the points stream as speed lines
      arrow: { cap: 'clyde', clumps: [
        ...[-0.36, -0.18, 0, 0.18, 0.36].map((x0, i) => ({ w: 0.36, flat: 0.4, taper: 1.15, seg: 28, sides: 10, feather: 0.35, rootFade: 0.2, flow: true, path: [C(30 + (i % 2) * 5, x0, 1.0), C(58, x0, 1.12), C(108, x0 * 0.88, 1.12), C(158, x0 * 0.72, 1.07), C(196, x0 * 0.62, 1.08), C(222, x0 * 0.6, 1.1)] })),
        ...[-0.4, -0.2, 0, 0.2, 0.4].map((x0, i) => ({ flow: true, w: 0.24, flat: 0.45, taper: 0.9, seg: 16, sides: 10, path: [C(104, x0, 1.1), C(140, x0 * 0.94, 1.12), C(166, x0 * 0.92, 1.36 + 0.05 * (i % 2)), C(176, x0 * 0.95, 1.8 + 0.12 * (i % 3))] })),
        ...[1, -1].map((sd) => ({ w: 0.3, flat: 0.38, taper: 1.15, seg: 22, sides: 10, feather: 0.35, rootFade: 0.2, flow: true, path: [C(44, sd * 1.05, 1.0), C(110, sd * 1.12, 1.05), C(160, sd * 0.85, 1.12), C(172, sd * 0.85, 1.6)] })),
        ...[1, -1].map((sd) => ({ w: 0.3, flat: 0.42, taper: 0.9, seg: 18, sides: 10, rootFade: 0.2, path: [C(150, sd * 0.25, 1.06), C(200, sd * 0.22, 1.04), C(232, sd * 0.2, 1.05), C(248, sd * 0.24, 1.16)] })),
      ] },
      // B, Top knot: the samurai's: everything drawn tight up to a knot at the back of the crown, the sides close to the skull, one short stiff
      // tail kicking back off the knot (a single accent that moves, where the shell had none)
      knot: { cap: 'tight', tie: [0.7, 0.72], tieR: [0.024, 0.009], clumps: [
        ...[-0.4, -0.13, 0.13, 0.4].map((x0) => blade(0.34, [C(28, x0 * 0.7, 1.012), C(70, x0 * 0.85, 1.035), C(108, x0 * 0.45, 1.035), C(132, x0 * 0.06, 1.03)], { leaf: 0.5 })),
        ...[1, -1].map((sd) => blade(0.3, [C(52, sd * 1.15, 1.012), C(104, sd * 1.1, 1.03), C(124, sd * 0.5, 1.035), C(133, sd * 0.06, 1.03)], { leaf: 0.5 })),
        ...[1, -1].map((sd) => blade(0.32, [C(220, sd * 0.42, 1.012), C(180, sd * 0.36, 1.03), C(152, sd * 0.18, 1.035), C(134, sd * 0.04, 1.03)], { leaf: 0.5 })),
        { w: 0.24, flat: 0.9, taper: 0.2, sway: false, seg: 12, sides: 10, path: [C(116, 0, 1.08), C(126, 0, 1.2), C(136, 0, 1.24), C(146, 0, 1.14)] },
      ], strands: [
        { at: [0.78, 0.72, 0], n: 8, seg: 0.022, r0: 0.026, bulge: 0.008, taper: 1.6, flat: 0.55, tip: 0.0008, lift: [0.95, 0.4, 0], stiff: 0.95, stiffN: 7, flick: [0.8, 0.2, 0], flickN: 4, flickW: 0.12 },
        { at: [0.78, 0.7, 0.03], n: 7, seg: 0.021, r0: 0.016, bulge: 0.005, taper: 1.5, flat: 0.5, tip: 0.0006, lift: [0.95, 0.3, 0.2], stiff: 0.95, stiffN: 6, flick: [0.8, 0.1, 0.3], flickN: 4, flickW: 0.12 },
        { at: [0.78, 0.7, -0.03], n: 7, seg: 0.021, r0: 0.016, bulge: 0.005, taper: 1.5, flat: 0.5, tip: 0.0006, lift: [0.95, 0.3, -0.2], stiff: 0.95, stiffN: 6, flick: [0.8, 0.1, -0.3], flickN: 4, flickW: 0.12 },
      ] },
      // C, Undercut curtain: the sides short to the skull, the top long, parted in the middle and falling forward and out to both sides in
      // long blades that end beside his brows, clear of the eyes (Attack on Titan's Levi, the user's standard for the action); the ends loose
      curtain: { cap: 'tight', clumps: [
        ...[1, -1].flatMap((sd) => [0.08, 0.3, 0.52].map((x0, i) => ({ w: 0.36 - i * 0.03, flat: 0.4, taper: 1.25, seg: 26, sides: 10, feather: 0.3, rootFade: 0.2, flow: true, path: [C(150 - i * 10, sd * (x0 * 0.4 + 0.04), 1.06), C(110, sd * (x0 * 0.6 + 0.1), 1.16), C(70, sd * (x0 + 0.22), 1.15), C(44, sd * (x0 * 1.3 + 0.5), 1.11), C(28, sd * (x0 * 1.5 + 0.95), 1.09), C(14 - i * 6, sd * (x0 * 1.4 + 1.45), 1.1)] }))),
        ...[1, -1].map((sd) => ({ w: 0.3, flat: 0.4, taper: 1.0, seg: 18, sides: 10, rootFade: 0.2, flow: true, path: [C(150, sd * 0.3, 1.06), C(178, sd * 0.3, 1.08), C(200, sd * 0.28, 1.12), C(214, sd * 0.3, 1.24)] })),
      ] },
    },
  };
  const saved = new WeakMap();
  window.HairLab = {
    CUT,
    keys: (hero) => ['today', ...Object.keys(CUT[hero])],
    apply(f, hero, key) {
      if (!saved.has(f)) saved.set(f, { cap: f.hairM.geometry, hairC: f.hairC, ropes: f.ropes.filter((r) => r.hair), style: f.hairStyle, tie: f.tieM || null });
      const S = saved.get(f), R = f.build.headR, sk = skullAt(f.headM.geometry);
      for (const r of f.ropes.filter((r) => r.hair)) { r.ra.mesh.visible = false; f.ropes.splice(f.ropes.indexOf(r), 1); }
      if (f.tieM && f.tieM !== S.tie) { f.dress.remove(f.tieM); }
      f.hsw = { o: [0, 0, 0], v: [0, 0, 0] }; f.hsw2 = null; f._hpos = null;
      if (key === 'today') {
        f.hairM.geometry = S.cap; f.hairC = S.hairC; f.clumpM.geometry = S.hairC.geo; f.hairStyle = S.style; f.tieM = S.tie;
        if (S.tie) S.tie.visible = true;
        for (const r of S.ropes) { r.ra.mesh.visible = true; r.ok = false; f.ropes.push(r); }
        return this.cost(f);
      }
      const cut = CUT[hero][key], cp = CAP[cut.cap];
      f.hairM.geometry = hairGeometry(R, cp[0], cp[1], sk);
      f.hairC = clumpHair(R, cut.clumps, sk); f.clumpM.geometry = f.hairC.geo;
      if (S.tie) S.tie.visible = false; f.tieM = null; f.hairStyle = { tie: cut.tie || [0.95, 0.5], strands: cut.strands || [] };
      if (cut.tie) { const [a, b] = cut.tieR || [0.018, 0.007], m = new THREE.Mesh(new THREE.TorusGeometry(a, b, 6, 12), f.mSuit || f.mHair); m.frustumCulled = false; f.dress.add(m); f.tieM = m; }
      for (const sp of cut.strands || []) { const tube = new Loft(sp.n, 8, f.mHair); f.dress.add(tube.mesh); f.lofts.push(tube); f.ropes.push({ hair: 'strand', sp, a: new Rope3(sp.n, sp.seg, 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} } }); }
      return this.cost(f);
    },
    // what the cut costs: its triangles, and its rope points (the CPU's share: each point a Verlet step and a collision against 7 spheres)
    cost(f) {
      const tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
      const ropes = f.ropes.filter((r) => r.hair);
      return { tris: Math.round(tri(f.hairM.geometry) + tri(f.clumpM.geometry) + ropes.reduce((a, r) => a + (r.sp.n - 1) * 8 * 2, 0)), ropePts: ropes.reduce((a, r) => a + r.sp.n, 0), clumpVerts: f.hairC.w.length };
    },
  };
})();
