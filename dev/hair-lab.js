// The hair lab (CS-208, FB-1020; the user, 2026-10-21: "their hairstyles don't look as cool and stylish anymore with their newly imrpvoed
// faces"): candidate cuts for the approved sheet heads, swapped onto the live figure for renders only. Dev only, loaded by
// dev/scenarios/hair-lab.js; the game and js/dress.js (Codex's until its chain is done) are untouched. A cut here is the same three parts
// dress.js builds (the cap on the skull, the clumps over it, the strands on ropes), so the build into dress.js is a copy of its numbers.
//   HairLab.apply(Player.fig, 'vee', 'whip')   ('today' puts the figure's own hair back)
'use strict';
(() => {
  const D = Math.PI / 180, C = (g, x, r) => [g * D, x, r];
  // the refit's numbers (round 3): how far each hairline comes down (head units) at the sides and the nape, and in front how it follows the brow (a slight peak, the temples a little higher); the clumps' relief (how far
  // they stand off the skull, as a share of today's); how far the comb lines reach down to the new hairline (degrees, at the sides and
  // behind); Clyde's crown, as a share of today's lift; where Vee's ear locks root (in the head's own frame, [back, up, side])
  const FIT = { vee: { side: 0.34, nape: 0.34, peak: 0.05, temple: 0.04, relief: 0.55, reach: 16, lock: [-0.1, 0.12, 0.9] }, clyde: { side: 0.36, nape: 0.36, peak: 0.04, temple: 0.05, crown: 0.8, sideX: 1.3, reach: 18 } };
  // the cap's hairline (in head units, φ 0 the front) and its standing off the skull (θ down from the top)
  const CAP = {
    veeHigh: [(ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3), (th, ph) => 0.012 + 0.008 * lobe(ph, Math.PI, 1.2) * Math.sin(th)],
    // (a widow's peak, high temples: the sheet face's own V answered at the hairline, so the forehead reads as one long shape to the crown)
    veePeak: [(ph) => 0.5 - 0.6 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.16 * lobe(ph, 0, 0.16) - 0.12 * (lobe(ph, 0.55, 0.28) + lobe(ph, -0.55, 0.28)), (th, ph) => 0.012 + 0.01 * lobe(ph, Math.PI, 1.2) * Math.sin(th)],
    // (the crop: the cap a little fuller at the crown and the back, so the short cut has a skull of hair under its blades)
    crop: [(ph) => 0.5 - 0.6 * (1 - Math.cos(ph)) * 0.5 * 1.25 + 0.06 * lobe(ph, 0.4, 0.3), (th, ph) => 0.03 + 0.03 * Math.cos(th * 0.8) + 0.02 * lobe(ph, Math.PI, 1.1) * Math.sin(th)],
    // (the fountain's: shaved high on the right (φ −π/2, the head's −x), so the hair is all on the crown and the left)
    shaved: [(ph) => 0.52 - 0.62 * (1 - Math.cos(ph)) * 0.5 * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) + 0.55 * lobe(ph, -1.5, 0.9), (th, ph) => 0.012 + 0.008 * lobe(ph, Math.PI, 1.2) * Math.sin(th)],
    // (the refits, round 3, 2026-10-21, the user: "there hairstyles were fine, just needed to be refined according to their new face shape":
    // today's lines, drawn in the old round head's units, end high on The sheet's taller skull, so the sides above the ears and the back
    // down to the nape show bare and the hair sits on top as a shell. The same lines, lowered at the temples, the sides and the nape:
    // d is 0 at the front and 1 behind)
    veeFit: [(ph) => { const d = (1 - Math.cos(ph)) * 0.5; return 0.52 - 0.62 * d * 1.3 + 0.1 * lobe(ph, 0.35, 0.3) - 0.22 * lobe(ph, -0.3, 0.3) - FIT.vee.side * Math.sin(Math.PI * d) - FIT.vee.nape * d * d - FIT.vee.peak * lobe(ph, 0, 0.22) + FIT.vee.temple * (lobe(ph, 0.62, 0.22) + lobe(ph, -0.62, 0.22)); }, (th, ph) => 0.008 + 0.006 * lobe(ph, Math.PI, 1.2) * Math.sin(th)],
    clydeFit: [(ph) => { const d = (1 - Math.cos(ph)) * 0.5; return 0.4 - 0.34 * d - 0.38 * lobe(ph, Math.PI, 0.9) + 0.08 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)) - FIT.clyde.side * Math.sin(Math.PI * d) - FIT.clyde.nape * d * d - FIT.clyde.peak * lobe(ph, 0, 0.22) + FIT.clyde.temple * (lobe(ph, 0.62, 0.22) + lobe(ph, -0.62, 0.22)); }, (th) => 0.018 + 0.012 * Math.cos(th)],
    // Clyde: today's (dress.js CLYDE_CAP), and tight ones for the cuts whose sides are short
    clyde: [(ph) => 0.4 - 0.34 * (1 - Math.cos(ph)) * 0.5 - 0.38 * lobe(ph, Math.PI, 0.9) + 0.08 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.03 + 0.02 * Math.cos(th)],
    tight: [(ph) => 0.42 - 0.36 * (1 - Math.cos(ph)) * 0.5 - 0.3 * lobe(ph, Math.PI, 0.9) + 0.06 * (lobe(ph, 1.0, 0.3) + lobe(ph, -1.0, 0.3)), (th) => 0.006 + 0.008 * Math.cos(th)],
  };
  // a few big blades instead of many comb lines (the sheet's language: long tapering crescents, its horns and contour lines, as hair)
  const blade = (w, path, o = {}) => ({ w, flat: 0.32, leaf: 0.55, sway: false, seg: 22, sides: 10, rootFade: 0.12, path, ...o });
  const CUT = {
    vee: {
      // (round 2, HQ 2026-10-21: Crescent and Long were today's with small changes; at the play camera every row was one silhouette. Combat
      // Gods' fighters are bald silhouettes: what reads there is one solid shape and the line it trails at speed, the blade or the smear, and
      // the films' own sources, Dragon Ball and Naruto, draw hair as one big graphic mass. So each cut below is one shape plus one line)
      // A, Whip: a high tie and one long tail, wrapped at intervals down its length (bands in the suit's black, the tie's), to her hip: at a
      // stand a single line down her back, at a sprint a whip streaming a metre behind her, the bands ticking along it as it swings
      whip: { cap: 'veeHigh', tie: [0.62, 0.84], clumps: [
        ...[-0.36, 0, 0.36].map((x0) => blade(0.15, [C(34, x0 * 0.6, 1.006), C(70, x0 * 0.85, 1.02), C(104, x0 * 0.45, 1.02), C(124, x0 * 0.05, 1.012)], { leaf: 0.8, flat: 0.45 })),
        ...[1, -1].map((sd) => blade(0.14, [C(60, sd * 1.12, 1.006), C(98, sd * 1.12, 1.02), C(116, sd * 0.5, 1.02), C(125, sd * 0.06, 1.012)], { leaf: 0.8, flat: 0.45 })),
        ...[1, -1].map((sd) => blade(0.14, [C(200, sd * 0.42, 1.006), C(172, sd * 0.38, 1.02), C(148, sd * 0.2, 1.02), C(127, sd * 0.05, 1.012)], { leaf: 0.8, flat: 0.45 })),
      ], strands: [
        { at: [0.64, 0.86, 0], n: 34, seg: 0.03, r0: 0.024, bulge: 0.006, taper: 4, flat: 0.8, tip: 0.002, lift: [0.75, 0.6, 0], stiff: 0.7, stiffN: 6 },
      ], beads: [0, [3, 7, 11, 15, 19, 23, 27], 0.021] },
      // B, Fountain: one side of her head shaved close (the right, the hairline high over the ear), the rest swept across and up into a tail
      // tied on top of her crown that fountains up and falls to the left: from behind and at a sprint a tall plume over her head, off centre
      fountain: { cap: 'shaved', tie: [0.5, 1.58], clumps: [
        ...[-0.5, -0.2, 0.1].map((x0) => blade(0.16, [C(30, x0, 1.006), C(55, x0 * 0.6, 1.02), C(82, x0 * 0.2, 1.02), C(92, 0.02, 1.012)], { leaf: 0.8, flat: 0.45 })),
        ...[-1].map((sd) => blade(0.16, [C(62, sd * 1.15, 1.006), C(80, sd * 0.9, 1.02), C(90, sd * 0.3, 1.02), C(94, 0, 1.012)], { leaf: 0.8, flat: 0.45 })),
        ...[-0.4, 0, 0.3].map((x0) => blade(0.16, [C(210, x0, 1.006), C(160, x0 * 0.8, 1.02), C(118, x0 * 0.4, 1.02), C(96, 0, 1.012)], { leaf: 0.8, flat: 0.45 })),
        // (the plume's rise, rigid: a column up off the tie, leaning back and left, so it stands at any speed; the falling hair its ropes)
        { w: 0.3, flat: 0.85, taper: 0.25, sway: false, seg: 16, sides: 10, path: [C(92, 0, 1.0), C(96, -0.03, 1.25), C(104, -0.08, 1.5), C(116, -0.16, 1.7)] },
        ...[0.62, 0.78, 0.94].map((x0) => ({ w: 0.035, flat: 0.5, sway: false, seg: 18, sides: 6, path: [C(40, x0 * 1.6, 1.004), C(110, x0 * 1.4, 1.006), C(170, x0 * 1.2, 1.004)] })),
      ], strands: [
        { at: [0.5, 1.6, -0.18], n: 24, seg: 0.03, r0: 0.036, bulge: 0.014, taper: 2, flat: 0.6, tip: 0.0008, lift: [0.6, 0.5, -0.5], stiff: 0.8, stiffN: 9, flick: [0.3, -0.6, -0.6], flickN: 8, flickW: 0.06, flickFade: 7 },
        { at: [0.48, 1.58, -0.22], n: 20, seg: 0.03, r0: 0.022, bulge: 0.006, taper: 1.6, flat: 0.5, tip: 0.0006, lift: [0.5, 0.4, -0.8], stiff: 0.8, stiffN: 8, flick: [0.3, -0.6, -0.8], flickN: 7, flickW: 0.06, flickFade: 7 },
        { at: [0.52, 1.58, -0.14], n: 18, seg: 0.03, r0: 0.02, bulge: 0.006, taper: 1.6, flat: 0.5, tip: 0.0006, lift: [0.8, 0.4, -0.2], stiff: 0.8, stiffN: 8, flick: [0.6, -0.6, -0.3], flickN: 7, flickW: 0.06, flickFade: 7 },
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
      // A, Quiff: tight at the sides, and on top one tall mass swept up and forward off his forehead, its front a few separate points that
      // flutter (the Dragon Ball read: hair as one graphic shape bigger than the skull): from the play camera a crest standing over his head,
      // so he reads taller and is told from her at any distance
      quiff: { cap: 'tight', clumps: [
        ...[-0.3, -0.15, 0, 0.15, 0.3].map((x0, i) => ({ w: 0.34, flat: 0.55, taper: 1.0, seg: 26, sides: 10, feather: 0.3, rootFade: 0.2, flow: true, path: [C(150, x0 * 0.7, 1.02), C(118, x0 * 0.9, 1.2), C(86, x0, 1.46 + 0.05 * (i % 2)), C(72, x0 * 1.15, 1.72 + 0.06 * (i % 3)), C(70 - 5 * (i % 2), x0 * 1.3, 1.92 + 0.1 * (i % 3))] })),
        ...[-0.22, 0, 0.22].map((x0, i) => ({ w: 0.3, flat: 0.55, taper: 1.0, seg: 22, sides: 10, feather: 0.3, rootFade: 0.2, path: [C(34, x0, 1.0), C(52, x0, 1.25), C(66, x0 * 1.1, 1.5 + 0.06 * i)] })),
        ...[1, -1].map((sd) => ({ w: 0.3, flat: 0.45, taper: 1.0, seg: 20, sides: 10, feather: 0.3, rootFade: 0.2, path: [C(44, sd * 0.62, 1.0), C(80, sd * 0.6, 1.2), C(110, sd * 0.45, 1.3), C(138, sd * 0.32, 1.12)] })),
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
  // today's cuts as dress.js builds them on the sheet heads (line 1702: Vee's clumps with a root fade, Clyde's feathered and his crown's
  // lift cut to 40% over the front), then refitted
  const relief = (c, k) => ({ ...c, path: c.path.map(([a, x, r]) => [a, x, 1 + (r - 1) * k]) });
  const reach = (c, dg) => { const p = c.path.map((q) => q.slice()), a0 = p[0][0], dir = a0 > p[p.length - 1][0] ? 1 : -1; if (Math.abs(p[0][1]) > 0.8) p[0][1] *= 1 + dg / 60; else if (a0 > 2.6) p[0][0] = a0 + dir * dg * D; return { ...c, path: p }; };
  const clydeBase = (c, crown = 1) => ({ ...c, seg: Math.max(c.seg || 12, 28), sides: 10, feather: 0.4, rootFade: 0.24, flat: (c.flat || 0.45) * 0.8, path: c.path.map(([a, x, r], i) => [a, x, i === 0 && !c.flow ? 0.997 : 1 + (r - 1) * lerp(0.4 * crown, 1, sstep(2.1, 2.9, a))]) });
  CUT.vee.refit = { cap: 'veeFit', fit: true, tie: VEE_HAIR.blade.tie, get clumps() { return HAIR.veeHigh.map((c) => reach(relief({ ...c, rootFade: 0.15 }, FIT.vee.relief), FIT.vee.reach)); },
    get strands() { return VEE_HAIR.blade.strands.map((sp) => sp.wrap ? { ...sp, at: [FIT.vee.lock[0], FIT.vee.lock[1], Math.sign(sp.at[2]) * FIT.vee.lock[2]] } : sp); } };
  CUT.clyde.refit = { cap: 'clydeFit', fit: true, get clumps() { return HAIR.clydeF.map((c) => { const k = clydeBase(c, FIT.clyde.crown); return { ...k, path: k.path.map(([a, x, r], i) => [i === 0 && Math.abs(x) > 0.8 ? a + FIT.clyde.reach * D * 0.5 : (i === 0 && a > 2.2 ? a + FIT.clyde.reach * D : a), Math.abs(x) > 0.8 ? x * FIT.clyde.sideX / 1.1 : x, r]) }; }); } };
  // the refit's cap (dress.js hairGeometry with three numbers changed): a finer grid round (today's 48 round by 14 down, on the sheet head's finer
  // facets, ends in teeth: the skin breaks through between its columns all along the hairline, a sawtooth in clay and in the dark), and its
  // edge laid onto the skin at FIT.edge
  FIT.cap = { NA: 112, NL: 18, edge: 1.006, ease: 0.6 };
  const fitCap = (R, line, vol, skull) => {
    const { NA, NL, edge, ease } = FIT.cap, pos = [], idx = [], uv = [], q = new THREE.Vector3();
    for (let i = 0; i <= NL; i++) for (let j = 0; j <= NA; j++) {
      uv.push(j / NA, i / NL); const ph = (j / NA) * TAU - Math.PI, yl = clamp(line(ph), -0.98, 0.98), thMax = Math.acos(yl), th = (i / NL) * thMax;
      const e = sstep(ease, 1, th / thMax); skull(th, ph, q).multiplyScalar(lerp(1.009 + vol(th, ph), edge, e)); pos.push(q.x, q.y, q.z);
    }
    for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  window.HairFit = FIT;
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
        f._hairPost = null; for (const m of f._beads || []) f.dress.remove(m); f._beads = [];
        if (S.scalp) f.hairM.material.uniforms.uScalp.value.copy(S.scalp);
        f.hairM.geometry = S.cap; f.hairC = S.hairC; f.clumpM.geometry = S.hairC.geo; f.hairStyle = S.style; f.tieM = S.tie;
        if (S.tie) S.tie.visible = true;
        for (const r of S.ropes) { r.ra.mesh.visible = true; r.ok = false; f.ropes.push(r); }
        return this.cost(f);
      }
      const cut = CUT[hero][key], cp = CAP[cut.cap];
      f.hairM.geometry = cut.fit ? fitCap(R, cp[0], cp[1], sk) : hairGeometry(R, cp[0], cp[1], sk);
      // (the cap's roots fade to uScalp, set to the skin tone; since FB-994 (2026-10-19) the head is drawn in the suit's colour, so the refit
      // fades them to the head's own: a tan line along the hairline otherwise)
      const U = f.hairM.material.uniforms; if (U.uScalp) { if (!S.scalp) S.scalp = U.uScalp.value.clone(); U.uScalp.value.copy(cut.fit ? f.mHead.uniforms.uAlbedo.value : S.scalp); }
      f.hairC = clumpHair(R, cut.clumps, sk); f.clumpM.geometry = f.hairC.geo;
      if (S.tie) S.tie.visible = false; f.tieM = null; f.hairStyle = { tie: cut.tie || [0.95, 0.5], strands: cut.strands || [] };
      if (cut.tie) { const [a, b] = cut.tieR || [0.018, 0.007], m = new THREE.Mesh(new THREE.TorusGeometry(a, b, 6, 12), f.mSuit || f.mHair); m.frustumCulled = false; f.dress.add(m); f.tieM = m; }
      f._hairPost = null; for (const m of f._beads || []) f.dress.remove(m); f._beads = [];
      if (cut.beads) { const [si, at, r] = cut.beads, g = new THREE.TorusGeometry(r, r * 0.42, 6, 14), Z = new THREE.Vector3(0, 0, 1), tg = new THREE.Vector3();
        f._beads = at.map(() => { const m = new THREE.Mesh(g, f.mSuit || f.mHair); m.frustumCulled = false; f.dress.add(m); return m; });
        f._hairPost = () => { const r0 = f.ropes.filter((r) => r.hair)[si]; if (!r0) return; const pts = r0.a.pts; at.forEach((i, k) => { const a = pts[i], b = pts[Math.min(pts.length - 1, i + 1)], m = f._beads[k]; m.position.set(a.x, a.y, a.z); tg.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); m.quaternion.setFromUnitVectors(Z, tg); }); }; }
      if (!f._hairWrapped) { f._hairWrapped = true; const u0 = f.update; f.update = function (...a) { const r = u0.apply(this, a); if (this._hairPost) this._hairPost(); return r; }; }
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
