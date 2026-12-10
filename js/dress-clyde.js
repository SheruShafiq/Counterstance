// ─── Counterstance · Clyde 7755 Alien-X Tank (DRAFT, cLook = 'C', 2026-12-10) ───────────────────────────────────────────
// Built per the director's direction (Pass 4 overhaul):
//   - Scale: keeps approved ~2.17 m towering stature (+39 cm over Vee).
//   - Upper body: cool, toned, stylized Alien-X inverted-triangle male physique — proud angled heroic chest plane & strong
//     upper back sweeping into a taut flat abdomen & hollow lumbar S-curve (ZERO "fridge" side profile!), broad sweeping
//     Alien-X shoulders as the undisputed widest point, arms hanging cleanly inside the shoulder line (zero gorilla flare or
//     armpit fold steps), 100% smooth uninterrupted flat void-black with ZERO internal muscle lumps/glare + 45-deg PCB circuit bus
//     & glowing circular lumbar core. Completely bare above the waist.
//   - Head, chin & stylish hair: crisp jawline/chin overhang clearing a set-back athletic throat (chin NEVER sinks into throat!),
//     smooth faceless Alien-X wedge mask, glowing white slanted eyes, flush silver-gunmetal temple neural debug bar (no human
//     ears), crisp brushed silver-gunmetal topknot collar ring, and cohesive wide S-curved flowing anime hair ribbons +
//     sculpted dual cheek/temple framing locks (NO chaotic porcupine spikes).
//   - Stylized non-fingered hands: unified sleek Alien-X/anime sculpted cyber-hand blade + thumb block (NO static splayed 5-finger
//     doll hands), matching his armored left-forearm monolith cyberdeck (live screen + backlit chord-keyboard) & right twin cuffs.
//   - Unified lower body proportions (Draft C3): sleek wide obsidian tech-waistband -> crisp tailored structured techwear
//     trousers ending cleanly right above the knee (ZERO flabby thigh bags!) -> close-fitting sculpted chevron outer-thigh
//     wing-panels with fine cool-white trim -> custom-sculpted substantial heroic obsidian cyber-greaves (strong athletic calf
//     silhouette, NOT thin sticks!) -> custom-sculpted 35 cm grounded heavy-hero angular lugged combat boots.
// Isolated here (loaded right after dress-figure.js) so Vee and Clyde A/B remain bit-identical while C is a DRAFT.
'use strict';

(() => {
  if (typeof Variant === 'undefined' || !Variant.defs?.cLook || typeof HeroFigure === 'undefined') return;

  if (!Variant.defs.cLook.opts.some((o) => o[0] === 'C')) {
    Variant.defs.cLook.opts.push([
      'C',
      '7755 Tank (DRAFT)',
      'towering Alien-X void-black tank, S-curve athletic torso with PCB traces, crisp chin clearance, flowing topknot, stylized hands, monolith forearm cyberdeck, tailored wing-panel trousers, sculpted cyber-greaves and heavy lugged boots',
    ]);
  }
  const isClydeC = () => Variant.is('cLook', 'C');

  // ── 1. Approved ~2.17 m Towering Tank Scale + Cohesive Stylized Alien-X Male Proportions ──
  // Long athletic legs (hipH 1.18, th 0.56, sh 0.62) + taut V-taper torso (0.585) + clear athletic neck (0.184) -> ~2.17 m skull crown!
  // Shoulder joints sw = 0.258 sit cleanly at the edge of the broad upper chest so arms fold naturally in idle/walk/run AND
  // shoulders remain the undisputed widest point of the entire figure (~0.84-0.86 m outer span -> ~0.30 m tight waist!).
  const CLYDE_C_BUILD = {
    hipW: 0.114,
    hipH: 1.18,
    torso: 0.585,
    neck: 0.184,
    headR: 0.106,
    ua: 0.355,
    fa: 0.345,
    th: 0.560,
    sh: 0.620,
    sw: 0.264,
    r: { torsoW: 0.284, torsoD: 0.156, ua: 0.090, fa: 0.072, th: 0.102, sh: 0.080, neck: 0.078 },
  };
  const CLYDE_C_BULK = { chest: 1.0, arms: 1.0, neck: 1.0, neckTop: 0.0 };

  // Cool toned stylized Alien-X male torso with crisp athletic S-curve side profile (ZERO "fridge" slab, ZERO pec/ab lumps!):
  // - Front: proud high angled heroic ribcage/chest plane (v=0.60..0.82 -> 0.174 m), sweeping sharply IN to a tight flat stomach (0.096 m)!
  // - Back: strong sculpted upper-back scapula arch (v=0.64..0.82 -> 0.162 m), pulling IN to a sculpted hollow lumbar (0.092 m)
  //   where the glowing circular core sits, then clean athletic glute curve (0.130 m)!
  // - Width: dramatic Alien-X inverted-triangle V-taper: tight 0.296 m athletic waist -> colossal 0.564 m upper chest/lats!
  const CLYDE_C_TORSO = [
    [-0.26, 0.028, 0.036, 0.048, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.21, 0.072, 0.076, 0.084, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.12, 0.132, 0.104, 0.106, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.04, 0.146, 0.106, 0.108, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.05, 0.148, 0.100, 0.102, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.16, 0.148, 0.096, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14], // lean athletic waist + smooth lumbar curve!
    [0.28, 0.162, 0.102, 0.096, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.40, 0.196, 0.122, 0.114, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.52, 0.236, 0.148, 0.136, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.64, 0.266, 0.170, 0.156, 0, 0, 0.42, 0.4, 0.85, 0.14], // proud angled chest & strong upper back
    [0.74, 0.280, 0.174, 0.162, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.82, 0.282, 0.162, 0.158, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.88, 0.278, 0.144, 0.148, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // Sweeping ~18-deg Alien-X diagonal trapezius slope into a sleek, clearly-defined, SET-BACK athletic throat column!
  const CLYDE_C_YOKE = [
    [-0.055, 0.288, 0.150, 0.152, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.018, 0.286, 0.136, 0.146, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.014, 0.268, 0.114, 0.138, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.042, 0.220, 0.090, 0.128, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.070, 0.162, 0.066, 0.118, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.098, 0.112, 0.046, 0.108, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.128, 0.094, 0.039, 0.100, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.158, 0.092, 0.037, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.188, 0.090, 0.039, 0.088, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.218, 0.084, 0.037, 0.080, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // BODY_SHEET.clydeC (torsoPx = 365 -> * 0.585 / 365 = 0.0016027 m/px).
  // Sculpted S-curve torso depths + bold broad Alien-X V-taper (360 -> 180 px).
  BODY_SHEET.clydeC = {
    torso: [
      [-0.228, 34, 24, 30, 2.04],
      [-0.158, 150, 58, 62, 2.10],
      [-0.070, 178, 64, 66, 2.14],
      [0.000, 180, 62, 64, 2.16],
      [0.140, 180, 58, 56, 2.18],
      [0.265, 196, 62, 58, 2.20],
      [0.390, 240, 74, 68, 2.22],
      [0.510, 290, 92, 84, 2.24],
      [0.625, 332, 106, 96, 2.24],
      [0.730, 354, 108, 100, 2.22],
      [0.805, 360, 102, 98, 2.18],
      [0.880, 352, 88, 92, 2.14],
      [0.935, 304, 72, 86, 2.10],
      [0.990, 224, 54, 78, 2.06],
      [1.045, 146, 40, 68, 2.04],
      [1.100, 106, 34, 60, 2.02],
    ],
    torsoPx: 365,
    // Sleek, powerful, angular-tapered Alien-X arms with silky smooth shoulder blend (ZERO square idle step!)
    upperArm: {
      span: 196,
      rows: [
        [0.00, 86, 45, 45, 2.14],
        [0.20, 100, 52, 52, 2.16],
        [0.40, 94, 49, 49, 2.16],
        [0.60, 84, 44, 44, 2.14],
        [0.80, 75, 39, 39, 2.12],
        [1.00, 65, 34, 34, 2.14],
      ],
    },
    forearm: {
      span: 182,
      rows: [
        [0.00, 66, 35, 35, 2.14],
        [0.22, 82, 42, 41, 2.24],
        [0.40, 78, 40, 39, 2.26],
        [0.60, 66, 34, 34, 2.24],
        [0.80, 52, 27, 27, 2.20],
        [1.00, 40, 22, 22, 2.18],
      ],
    },
    thigh: {
      span: 280,
      rows: [
        [0.00, 114, 58, 66, 2.12],
        [0.18, 112, 60, 66, 2.12],
        [0.38, 102, 56, 60, 2.14],
        [0.60, 88, 50, 51, 2.16],
        [0.82, 76, 44, 43, 2.20],
        [1.00, 68, 40, 38, 2.24],
      ],
    },
    shin: {
      span: 280,
      rows: [
        [0.00, 68, 40, 38, 2.24],
        [0.18, 84, 40, 50, 2.22],
        [0.34, 82, 36, 48, 2.22],
        [0.52, 68, 29, 38, 2.26],
        [0.72, 56, 25, 31, 2.26],
        [0.88, 52, 24, 28, 2.24],
        [1.00, 54, 26, 26, 2.22],
      ],
    },
    fit: { arm: 1.0, leg: 0.88 },
  };

  // ── 2. Crisp Faceless Alien-X Wedge Head (Sharp Chin Clearance!) & Stylish Sweeping S-Curved Anime Hair ──
  // Chin sits slightly sharper & further forward (0.53 / 0.24) over the set-back throat so jawline cuts cleanly in profile!
  HEAD_SHEET.clydeC = {
    girth: 0.88,
    size: 0.99,
    eye: [0.54, 1.32, 1.24, 0, -0.09, 0.088],
    bridgeY: 0.16,
    socketY: -0.02,
    c0: [0, -0.4, 0.2],
    c1: [0, 0.1, 0.1],
    square: 0.18,
    wide: 1.14,
    sections: [
      [-1.00, 0.165, 0.54, 0.22],
      [-0.93, 0.220, 0.59, 0.02],
      [-0.80, 0.310, 0.62, -0.26],
      [-0.58, 0.445, 0.64, -0.58],
      [-0.35, 0.545, 0.645, -0.74],
      [-0.12, 0.590, 0.635, -0.89],
      [0.12, 0.615, 0.635, -0.98],
      [0.34, 0.625, 0.620, -1.00],
      [0.58, 0.590, 0.578, -0.94],
      [0.79, 0.480, 0.452, -0.78],
      [0.93, 0.280, 0.220, -0.45],
      [1.00, 0.020, -0.040, -0.16],
    ],
  };

  // Sleek high swept-back hairline with sharp stylish center peak & clean sculpted temple cuts (replaces flat bowl line)
  const CLYDE_C_CAP = (ph) => {
    const a = Math.abs(wrapAngle(ph));
    const front = 0.74 + 0.08 * lobe(a, 0.48, 0.28) - 0.11 * lobe(a, 0, 0.20) - 0.12 * sstep(0.68, 1.25, a);
    const k = sstep(1.22, 1.82, a);
    return front * (1 - k) + (0.06 - 0.46 * sstep(1.84, 3.0, a)) * k;
  };
  // Stronger swept-back sculpted combed ridges converging into the high silver-gunmetal hair clasp
  const CLYDE_C_COMB = (th, ph) => {
    const base = typeof CLYDE_B_COMB === 'function' ? CLYDE_B_COMB(th, ph) : 0.04;
    const groove = 0.018 * Math.pow(Math.abs(Math.sin(ph * 9 + th * 1.4)), 0.7) * sstep(0.20, 0.95, th);
    return base + groove;
  };

  // Cohesive, flowing, S-curved anime ponytail plume (REPLACES spiky porcupine starburst!):
  // Wide sculpted scythe-ribbons erupting UP-AND-BACK in unified cascading layers from the silver clasp ring!
  const CLYDE_C_BUN = { at: [0, 1.04, -1.00], r: [0.48, 0.46, 0.46], axis: [0, 0.74, 0.67] };
  HAIR.clydeTank = (() => {
    const D = Math.PI / 180, out = [];
    const HU = (X, Y, Z) => [X / 0.70, Y - 0.02, Z / 0.99], B = CLYDE_C_BUN.at;
    const dir = (a, sx) => { const n = Math.hypot(sx, 1); return [sx / n, Math.cos(a * D) / n, -Math.sin(a * D) / n]; };
    const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const slerp = (p, q, k) => {
      const c = clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1), th = Math.acos(c), s = Math.sin(th);
      if (s < 1e-4) return p;
      const u = Math.sin((1 - k) * th) / s, v = Math.sin(k * th) / s;
      return [p[0] * u + q[0] * v, p[1] * u + q[1] * v, p[2] * u + q[2] * v];
    };
    // 16 bold, wide, gracefully arching S-curve anime scythe ribbons in ONE cohesive full fountain-mane (fills TOP-DOWN center!)
    for (const [aE, sE, aG, sG, L, w, face, flick = 0.14, duo = true] of [
      // Tier 1: Iconic high sweeping anime crest + broad central canopy ribbons (face=0 so broad sculpted face shows from BACK & TOP!)
      [-6, 0.00, 68, 0.00, 2.10, 0.34, 0, 0.20, true],
      [-4, -0.16, 74, -0.24, 2.12, 0.30, 1, 0.20, true],
      [-2, 0.16, 76, 0.22, 1.98, 0.29, 1, 0.18, true],
      [6, -0.34, 90, -0.52, 2.42, 0.32, 0, 0.22, true],
      // Tier 2: Main lush parallel back-swept mane waves (unified sweeping plume from side, 3/4, back & top!)
      [16, 0.00, 114, 0.00, 2.92, 0.36, 0, 0.19, true],
      [18, -0.18, 116, -0.26, 2.80, 0.33, 1, 0.19, true],
      [20, 0.22, 118, 0.26, 2.62, 0.31, 1, 0.18, true],
      [26, -0.44, 128, -0.58, 2.86, 0.33, 0, 0.20, true],
      [28, 0.42, 128, 0.48, 2.48, 0.30, 0, 0.16, true],
      // Tier 3: Sleek lower cascading tails sweeping down cleanly behind the nape
      [40, 0.00, 150, 0.00, 2.90, 0.34, 1, 0.16, true],
      [44, -0.20, 154, -0.22, 2.78, 0.32, 1, 0.16, true],
      [46, 0.22, 154, 0.22, 2.58, 0.30, 1, 0.14, true],
      [52, -0.44, 162, -0.32, 2.62, 0.29, 1, 0.16, false],
      [56, 0.42, 164, 0.28, 2.34, 0.28, 0, 0.14, false],
      // Subtle heroic asymmetric sweep peeking gracefully past the crown in Front/3/4
      [10, -0.64, 108, -1.04, 2.30, 0.30, 1, 0.22, true],
      [26, -0.78, 138, -0.84, 2.40, 0.29, 0, 0.18, false],
    ]) {
      const e = dir(aE, sE), g = dir(aG, sG);
      const cx = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const n = nrm(face ? cx : [e[0] - g[0], e[1] - g[1], e[2] - g[2]]);
      const bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
      const draw = Math.hypot(bn[0] * 0.70, bn[1], bn[2] * 0.99);
      const subs = duo ? [[0, 1, 1, 0, 0], [0.52, 0.78, 0.72, 0.16, 0.14]] : [[0, 1, 1, 0, 0]];
      for (const [off, kl, kw, part, lift] of subs) {
        const N = 10, d0 = 0.12, gg = nrm([g[0] + bn[0] * part, g[1] + bn[1] * part, g[2] + bn[2] * part]), pts = [];
        let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0;
        pts.push(HU(X, Y, Z));
        for (let i = 1; i <= N; i++) {
          const t = i / N;
          // Smooth graceful S-curve sweep with subtle upward tail flick at the sharp blade tip
          const curve = sstep(0.02, 0.86, t) - flick * 1.45 * sstep(0.72, 1.0, t);
          const d = slerp(e, gg, clamp01(curve));
          const st = (L * kl - d0) / N;
          const o = off * w * sstep(0, 0.42, t), l = lift * w * sstep(0, 0.42, t);
          X += d[0] * st; Y += d[1] * st; Z += d[2] * st;
          pts.push(HU(X + bn[0] * o + n[0] * l, Y + bn[1] * o + n[1] * l, Z + bn[2] * o + n[2] * l));
        }
        out.push({
          flow: true,
          flowK: 0.56 * L * kl / 2.86,
          flame: 2.35, // broader sculpted anime ribbon taper (not skinny needles!)
          blade: true,
          w: w * kw * 0.92 / draw,
          flat: 0.42, // crisp sculptural ribbon flatness!
          seg: 26,
          sides: 10,
          rootFade: 0.08,
          worldPts: pts,
          up: [n[0] * 0.70, n[1], n[2] * 0.99],
        });
      }
    }
    return out;
  })();

  // ── 3. Hook applyClydeBody & sheetBodyShape cleanly for cLook === 'C' (zero impact on Vee or Clyde A/B) ──
  const origApplyClydeBody = window.applyClydeBody;
  window.applyClydeBody = function applyClydeBodyWithC() {
    if (!isClydeC()) return origApplyClydeBody();
    const v = CLYDE_BODIES.S;
    Object.assign(BUILD.clyde, v.build, CLYDE_C_BUILD, { r: { ...CLYDE_BASE_R, ...v.build.r, ...CLYDE_C_BUILD.r } });
    DRESS.clyde.torso = CLYDE_C_TORSO;
    DRESS.clyde.own = true;
    DRESS.clyde.jaw = v.jaw;
    DRESS.clyde.long = v.long;
    DRESS.clyde.chin = v.chin || 0;
    DRESS.clyde.face = v.face || null;
    DRESS.clyde.yoke = CLYDE_C_YOKE;
    DRESS.clyde.armK = 1;
    DRESS.clyde.legK = 1;
  };
  if (isClydeC()) window.applyClydeBody();

  const origSheetBodyShape = window.sheetBodyShape;
  window.sheetBodyShape = function sheetBodyShapeWithC(who, b, look, S) {
    if (!(who === 'clyde' && isClydeC())) return origSheetBodyShape(who, b, look, S);
    const D = BODY_SHEET.clydeC, k = b.torso / D.torsoPx;
    const measured = D.torso.map(([v, w, f, bk, p]) => [v, w * k / 2, f * k, bk * k, p]);
    const torsoRows = S.torsoRows.map((r) => {
      const v = r[0], blend = sstep(0.10, 0.30, v) * (1 - sstep(0.92, 1.04, v));
      const w = headSection(measured, v, 1), f = headSection(measured, v, 2), bk = headSection(measured, v, 3);
      const a = r.slice();
      a[1] = lerp(r[1], w, blend);
      a[2] = lerp(r[2], f, blend);
      a[3] = lerp(r[3], bk, blend);
      a[4] = 0; // ZERO pectoral domes
      a[5] = 0; // ZERO glute lobes
      return a;
    });
    torsoRows.monotone = true;
    torsoRows.sheetBase = S.torsoRows;
    torsoRows.sheetAnchor = [0.14, 0.28, 1.04, 1.12];
    torsoRows.sheetPower = torsoRows.map((r) => [
      r[0],
      lerp(2.12, headSection(measured, r[0], 4), sstep(0.10, 0.30, r[0]) * (1 - sstep(0.92, 1.04, r[0]))),
    ]);
    torsoRows.sheetFeatures = [];
    const limbRows = (a, c, L0, L1) => {
      const A = D[a], C = D[c], e = L0 / (L0 + L1), fit = D.fit[a === 'upperArm' ? 'arm' : 'leg'];
      const rows = A.rows.map(([t, w, f, bk, p]) => [t * e, w / 2 * L0 / A.span * fit, f * L0 / A.span * fit, bk * L0 / A.span * fit, p]);
      for (const [t, w, f, bk, p] of C.rows.slice(1)) rows.push([e + t * (1 - e), w / 2 * L1 / C.span * fit, f * L1 / C.span * fit, bk * L1 / C.span * fit, p]);
      return rows;
    };
    const arms = limbRows('upperArm', 'forearm', b.ua, b.fa), legs = limbRows('thigh', 'shin', b.th, b.sh);
    // Smooth monolithic Alien-X arms with clean tucked deltoid cap (zero idle armpit step!)
    const armRad = S.armRad.map((old) => (u, th) => {
      const blend = sstep(0.08, 0.22, u) * (1 - sstep(0.90, 0.99, u));
      const cap = u < 0.16 ? lerp(0.68, 1.0, sstep(-0.04, 0.16, u)) : 1.0;
      return lerp(old(u, th) * cap, sheetLimb(arms, u, th), blend);
    });
    const legRad = (side) => {
      const old = S.legRad(side);
      return (u, th) => {
        const blend = sstep(0.06, 0.20, u) * (1 - sstep(0.86, 0.97, u));
        return lerp(old(u, th), sheetLimb(legs, u, th), blend);
      };
    };
    return { ...S, torsoRows, armRad, legRad, approvedShape: S };
  };

  // ── Helper: custom beveled architectural wing-panel fairing (Draft C3) with curved top edge so zero rear butt poke! ──
  function buildWingPanel(yTopFn, yBotFn, rFn, a0, a1, th, rows = 8, cols = 12) {
    const pos = [], idx = [];
    const ring = (row, col, out) => {
      const u = col / cols, v = row / rows;
      const a = lerp(a0, a1, u);
      const y = lerp(yTopFn(u), yBotFn(u), v);
      const rr = rFn(v, a, u) + (out ? th * 0.5 : -th * 0.5);
      return [Math.sin(a) * rr, y, Math.cos(a) * rr];
    };
    const R = rows + 1, C = cols + 1;
    for (const out of [true, false]) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) pos.push(...ring(r, c, out));
    }
    const pushQuad = (a, b, c, d) => { idx.push(a, b, c, b, d, c); };
    const O = (r, c) => r * C + c, I = (r, c) => R * C + r * C + c;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      pushQuad(O(r, c), O(r + 1, c), O(r, c + 1), O(r + 1, c + 1));
      pushQuad(I(r, c), I(r, c + 1), I(r + 1, c), I(r + 1, c + 1));
    }
    for (let c = 0; c < cols; c++) {
      pushQuad(I(0, c), O(0, c), I(0, c + 1), O(0, c + 1));
      pushQuad(O(rows, c), I(rows, c), O(rows, c + 1), I(rows, c + 1));
    }
    for (let r = 0; r < rows; r++) {
      pushQuad(O(r, 0), I(r, 0), O(r + 1, 0), I(r + 1, 0));
      pushQuad(I(r, cols), O(r, cols), I(r + 1, cols), O(r + 1, cols));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function buildPipingStrip(pts, width = 0.0040) {
    const pos = [], idx = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(n - 1, i + 1)];
      const tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
      const rl = Math.hypot(p[0], p[2]) || 1;
      const nx = p[0] / rl, ny = 0, nz = p[2] / rl;
      let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx = bx / bl * width * 0.5; by = by / bl * width * 0.5; bz = bz / bl * width * 0.5;
      const px = p[0] + nx * 0.0020, py = p[1], pz = p[2] + nz * 0.0020;
      pos.push(px - bx, py - by, pz - bz, px + bx, py + by, pz + bz);
      if (i < n - 1) {
        const k = i * 2;
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // ── Helper: Custom Stylized Non-Fingered Alien-X / Anime Hand Geometry ──
  // Sleek unified sculpted cyber-hand blade + gentle knuckle curve + separate thumb wedge (NO static splayed 5-finger doll hands!).
  // Built in hand local space: +Y points down the forearm from wrist (0) to fingertips (+0.155 m), +Z = back of hand / dorsal,
  // +X = thumb/radial side (mirrored via x-scale for left/right).
  function buildStylizedHandGeo() {
    // Sections along +Y (using clydeArmorSection along Z then rotating +Z -> +Y so back of hand stays on +Z!)
    // clydeArmorSection(rows, 0): [zAlong, halfW (x), yLo (palm -z), yHi (dorsal +z), xOff, bevelTop, bevelBot]
    const raw = clydeArmorSection([
      [-0.008, 0.036, -0.022, 0.024, 0.000, 0.010, 0.009], // wrist root tucked cleanly into cuff
      [0.032, 0.046, -0.021, 0.026, 0.002, 0.011, 0.009],  // broad heroic palm & metacarpals
      [0.072, 0.049, -0.020, 0.026, 0.003, 0.012, 0.008],  // angular heroic knuckle ridge
      [0.104, 0.043, -0.026, 0.016, 0.002, 0.011, 0.008],  // unified curved upper finger blade (slight relaxed curl toward palm!)
      [0.132, 0.034, -0.036, 0.002, 0.000, 0.010, 0.007],  // sleek tapered lower finger blade
      [0.152, 0.022, -0.044, -0.014, -0.002, 0.008, 0.006], // crisp anime stylized blade tip
    ], 0);
    // Map (x, y, z) -> (x, z, y) so length is +Y and dorsal is +Z (preserve outward winding by scaling or rotating)
    raw.rotateX(-Math.PI / 2); // +Z -> +Y, +Y -> -Z (so palm/dorsal align cleanly with HeroFigure's hand basis!)
    raw.computeVertexNormals();
    return raw;
  }

  function buildStylizedThumbGeo() {
    const raw = clydeArmorSection([
      [0.000, 0.017, -0.014, 0.015, 0, 0.006, 0.006],
      [0.032, 0.016, -0.013, 0.014, 0, 0.006, 0.006],
      [0.062, 0.012, -0.011, 0.011, 0, 0.005, 0.005],
      [0.078, 0.008, -0.008, 0.008, 0, 0.004, 0.004],
    ], 0);
    raw.rotateX(-Math.PI / 2);
    raw.computeVertexNormals();
    return raw;
  }

  // ── 4. Extend HeroFigure cleanly for Clyde C3 Alien-X Tank without touching js/dress-figure.js ──
  const origMakeSuit = HeroFigure.prototype.makeSuit;
  const origMakeClothes = HeroFigure.prototype.makeClothes;
  const origUpdate = HeroFigure.prototype.update;

  HeroFigure.prototype.setupClydeTankHead = function setupClydeTankHead(T, loft, mesh) {
    const b = this.build, D = this.dress;
    for (const m of [this.headM, this.hairM, this.clumpM]) {
      if (m) { D.remove(m); m.geometry.dispose(); }
    }
    this.headKey = 'clydeC';
    const sheet = HEAD_SHEET.clydeC;
    this.mHead.uniforms.uAlbedo.value.set('#0c0d12');
    this.mHead.uniforms.uKeep.value = 0.0;
    this.mHead.uniforms.uSheen.value = 0.012;
    this.headS = [0.95, 1.06, 0.98];
    const tmpGeo = headGeometry(b.headR, this.look.jaw, this.look.long || 0, this.look.chin || 0, this.look.face || null);
    const bb = new THREE.Box3().setFromBufferAttribute(tmpGeo.attributes.position);
    const L0 = (bb.max.y - bb.min.y) / 2 * this.headS[1], cy = (bb.max.y + bb.min.y) / 2 * this.headS[1];
    tmpGeo.dispose();
    const R0 = b.headR, ext = headExtent(sheet), k = sheet.size || 1, L1 = L0 * k, cy1 = cy + (k - 1) * L0;
    this.headS = [ext[0] * L1 / R0, L1 / R0, ext[1] * L1 / R0];
    this.headM = mesh(keptHead(R0, sheet, [cy1, L1], this.headS), this.mHead);
    this.skullFn = skullAt(this.headM.geometry);

    // Stylish obsidian anime hair materials with crisp subtle sheen to reveal flowing sculpted ribbon planes
    const hairMat = this.mHair = T('#161822', { rimK: 1.02, keep: 0.16 });
    hairMat.uniforms.uSheen.value = 0.036;
    hairMat.uniforms.uBandLo.value = 0.88;
    hairMat.uniforms.uBandHi.value = 0.99;
    hairMat.uniforms.uFireDir = { value: new V3() };
    const capMat = T('#161822', { rimK: 0.96, keep: 0.16, side: THREE.DoubleSide });
    capMat.uniforms.uSheen.value = 0.040;
    capMat.uniforms.uFireDir = { value: new V3() };

    this.hairM = mesh(hairGeometry(b.headR, CLYDE_C_CAP, CLYDE_C_COMB, this.skullFn, false, [216, 40, 0.64]), capMat);
    this.hairC = clumpHair(b.headR, HAIR.clydeTank, this.skullFn);
    this.clumpM = mesh(this.hairC.geo, hairMat);

    // ZERO realistic human ears! Sleek flush behind-ear/temple Year 7755 neural debug bar
    const barMat = T('#525b6e', { gloss: 0.58, rimK: 1.40, keep: 0.44 });
    barMat.uniforms.uFireDir = { value: new V3() };
    const barGlow = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true });
    this._cTankGlows = this._cTankGlows || [];
    this._cTankGlows.push(barGlow);
    for (const sd of [1, -1]) {
      const p0 = this.skullFn(Math.PI * 0.49, sd * Math.PI * 0.56, new V3());
      const gBar = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.013, 0.052), barMat);
      body.frustumCulled = false;
      gBar.add(body);
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0030, 0.028), barGlow);
      tick.position.set(sd * 0.0034, 0, -0.002);
      tick.frustumCulled = false;
      gBar.add(tick);
      gBar.position.set(p0.x * 1.025, p0.y + 0.006, p0.z - 0.003);
      gBar.rotation.set(0.18, sd * -0.16, 0);
      gBar.scale.set(1 / this.headS[0], 1 / this.headS[1], 1 / this.headS[2]);
      this.headM.add(gBar);
    }

    // Prominent brushed silver-gunmetal machined topknot collar ring (Draft C3!) + clean gathered bun
    this.hairStyle = { tie: [0.76, 0.72] };
    const knot = this.tieM = new THREE.Group();
    const claspMat = T('#687288', { gloss: 0.75, rimK: 1.50, keep: 0.56 });
    claspMat.uniforms.uFireDir = { value: new V3() };
    const claspTrim = T('#252a36', { gloss: 0.40, rimK: 1.24, keep: 0.26 });
    claspTrim.uniforms.uFireDir = { value: new V3() };
    const ax = new V3(0, 0.62, -0.78).normalize();
    const qTie = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
    for (const [R0c, tr, off, mat] of [[0.041, 0.0078, -0.005, claspTrim], [0.041, 0.0110, 0.009, claspMat], [0.037, 0.0072, 0.023, claspTrim]]) {
      const tm = new THREE.Mesh(new THREE.TorusGeometry(R0c, tr, 14, 28), mat);
      tm.frustumCulled = false; tm.quaternion.copy(qTie); tm.position.copy(ax).multiplyScalar(off); knot.add(tm);
    }
    const neckH = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.039, 0.042, 16), hairMat);
    neckH.frustumCulled = false; neckH.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax); neckH.position.copy(ax).multiplyScalar(0.009); knot.add(neckH);

    // Sleek sculpted gathered bun
    {
      const BN = CLYDE_C_BUN, hu = b.headR * this.headS[1], g = new THREE.SphereGeometry(1, 52, 34), p = g.attributes.position, ta = this.hairStyle.tie;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lon = Math.atan2(z, x), eq = Math.sqrt(Math.max(0, 1 - y * y));
        const ridge = Math.pow(Math.abs(Math.sin(7.0 * lon + 1.2 * y)), 0.6), r = 1 - 0.07 * (1 - ridge) * Math.pow(eq, 0.7);
        const tuck = y < 0 ? 1 + 0.25 * y * y * y * y : 1 - 0.10 * y * y;
        p.setXYZ(i, x * r * BN.r[2] * hu * (y < 0 ? 1 - 0.14 * y * y : 1), y * tuck * BN.r[1] * hu, z * r * BN.r[0] * hu);
      }
      g.computeVertexNormals();
      const bun = new THREE.Mesh(g, hairMat);
      const ay = new V3(BN.axis[0], BN.axis[1], BN.axis[2]).normalize(), axx = new V3(0, ay.z, -ay.y), az = new V3().crossVectors(axx, ay);
      bun.frustumCulled = false; bun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(axx, ay, az));
      bun.position.set(0, (BN.at[1] - 0.02 - ta[1]) * hu, (BN.at[2] / 0.99 + ta[0]) * b.headR * this.headS[2]);
      knot.add(bun);
    }
    D.add(knot);

    // Bold ribbon-tapered signature right-cheek framing lock (curves snugly along his sharp right cheek & jaw — zero stray back thread!)
    const lockMat = T('#161822', { rimK: 1.02, keep: 0.16 });
    lockMat.uniforms.uFireDir = { value: new V3() };
    const spR = { ...CLYDE_CHEEK_LOCK, r0: 0.0145, bulge: 0.0020, flat: 0.36, seg: 0.0225 };
    const rootR = this.skullFn(0.70, -0.62, new V3()).multiplyScalar(1.07 / b.headR);
    const tubeR = loft(spR.n, 8, lockMat);
    this.ropes.push({ hair: 'strand', sp: spR, at: [-rootR.z, rootR.y, rootR.x], cheek: true, cTightCheek: true, a: new Rope3(spR.n, spR.seg, 0, 1.6, 0), tube: tubeR, ra: { mesh: tubeR.mesh, dispose() {} } });
  };

  // Custom-Sculpted Sleek Grounded Athletic Combat Boot (Draft C3 / concept_8 bottom-right callout — ZERO Lego-brick bulk!)
  // Sleek ~32 cm heavy-hero combat boot with slim sculpted ankle shaft (5.6 cm half-width matching tapered greave!),
  // gracefully sloped organic-angular obsidian toe-cap & vamp, subtle thin gunmetal instep compression strap,
  // rounded armored heel counter, sleek 2.6 cm multi-lugged outsole with clean arch recess, and flush circular ankle pivot hub!
  HeroFigure.prototype.clydeTankBoot = function clydeTankBoot(side, mesh, T) {
    const noFire = { value: new V3() };
    const bootUpper = this.mBootC3 || (this.mBootC3 = T('#13151d', { gloss: 0.15, rimK: 1.14, keep: 0.15 }));
    const bootArmor = this.mBootArmC3 || (this.mBootArmC3 = T('#222735', { gloss: 0.24, rimK: 1.24, keep: 0.22 }));
    const bootGun = this.mBootGunC3 || (this.mBootGunC3 = T('#303748', { gloss: 0.38, rimK: 1.32, keep: 0.28 }));
    const soleMat = this.mSoleC3 || (this.mSoleC3 = T('#0b0d12', { gloss: 0.08, rimK: 1.05, keep: 0.10 }));
    for (const m of [bootUpper, bootArmor, bootGun, soleMat]) m.uniforms.uFireDir = noFire;
    const glow = this.mBootGlow || (this.mBootGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(SUIT_WHITE.clyde), fog: true }));
    const medial = side === 'R' ? 1 : -1;

    // 1. Sleek contoured obsidian boot upper (organic athletic silhouette from slim 5.4 cm ankle shaft down sloped instep to low toe!)
    const core = clydeArmorSection([
      [-0.082, 0.044, 0.025, 0.138, 0.0, 0.016, 0.008],
      [-0.056, 0.053, 0.024, 0.152, 0.001, 0.017, 0.008],
      [-0.006, 0.055, 0.024, 0.152, 0.002, 0.017, 0.008],
      [0.044, 0.054, 0.024, 0.114, 0.003, 0.016, 0.008],
      [0.096, 0.057, 0.024, 0.084, 0.004, 0.016, 0.008],
      [0.150, 0.060, 0.024, 0.066, 0.004, 0.015, 0.008],
      [0.198, 0.052, 0.024, 0.052, 0.001, 0.014, 0.007],
      [0.230, 0.033, 0.024, 0.039, -0.002, 0.010, 0.005],
    ], medial);

    // 2. Sleek Grounded Multi-Lugged Tactical Outsole (2.5-2.8 cm thick, clean heel block, arched midfoot shank, subtle toe rocker!)
    const soleHeel = clydeArmorSection([
      [-0.088, 0.048, 0.007, 0.027, 0.0, 0.006, 0.005],
      [-0.072, 0.057, 0.000, 0.027, 0.001, 0.005, 0.004],
      [-0.012, 0.059, 0.000, 0.027, 0.002, 0.005, 0.004],
      [0.000, 0.055, 0.010, 0.027, 0.002, 0.005, 0.004],
    ], medial);
    const soleArch = clydeArmorSection([
      [-0.006, 0.050, 0.014, 0.026, 0.002, 0.005, 0.004],
      [0.074, 0.053, 0.014, 0.026, 0.004, 0.005, 0.004],
    ], medial);
    const soleFore = clydeArmorSection([
      [0.068, 0.059, 0.008, 0.026, 0.004, 0.005, 0.004],
      [0.086, 0.064, 0.000, 0.026, 0.004, 0.005, 0.004],
      [0.158, 0.066, 0.000, 0.026, 0.004, 0.005, 0.004],
      [0.208, 0.057, 0.000, 0.026, 0.001, 0.006, 0.004],
      [0.234, 0.042, 0.006, 0.029, -0.002, 0.007, 0.004],
      [0.242, 0.026, 0.014, 0.032, -0.003, 0.006, 0.004],
    ], medial);

    // Subtle crisp outsole tread notches along the sole bottom
    const lugs = [];
    for (const lz of [-0.060, -0.028, 0.104, 0.136, 0.168, 0.194]) {
      const hw = lz < 0 ? 0.059 : lz < 0.18 ? 0.066 : 0.057;
      const lug = new THREE.BoxGeometry(hw * 2, 0.009, 0.017).translate(0.003 * medial, 0.0045, lz);
      lugs.push(mesh(lug, soleMat));
    }

    // 3. Sleek Low-Profile Armored Toe-Cap hugging the curved boot front
    const toeCap = clydeArmorSection([
      [0.148, 0.062, 0.025, 0.069, 0.004, 0.017, 0.004],
      [0.184, 0.058, 0.025, 0.058, 0.002, 0.016, 0.004],
      [0.214, 0.046, 0.025, 0.046, -0.001, 0.013, 0.004],
      [0.235, 0.030, 0.025, 0.036, -0.003, 0.009, 0.003],
    ], medial);

    // 4. Thin Form-Fitting Beveled Instep Strap (hugs the sloped vamp tightly — NOT a blocky Lego bar!)
    const vampStrap = clydeArmorSection([
      [0.068, 0.060, 0.028, 0.098, 0.003, 0.015, 0.004],
      [0.114, 0.062, 0.028, 0.079, 0.004, 0.015, 0.004],
    ], medial);

    // 5. Rounded Contoured Heel Counter (curved athletic heel, NOT a flat 90-deg box wall!)
    const heelPlate = clydeArmorSection([
      [-0.086, 0.045, 0.026, 0.088, 0.0, 0.016, 0.005],
      [-0.068, 0.055, 0.026, 0.116, 0.001, 0.018, 0.005],
      [-0.018, 0.058, 0.026, 0.120, 0.002, 0.017, 0.005],
    ], medial);

    // 6. Sleek Tapered Ankle Collar + Flush Circular Ankle Pivot Hub (matching Draft C3 callout #6!)
    const up = (secs) => clydeArmorSection(secs, 0).rotateX(-Math.PI / 2);
    const ankleCuff = up([
      [0.116, 0.057, -0.054, 0.058, 0, 0.015, 0.015],
      [0.136, 0.059, -0.055, 0.060, 0, 0.016, 0.016],
      [0.154, 0.055, -0.046, 0.055, 0, 0.016, 0.016],
    ]);
    const hubOut = new THREE.CylinderGeometry(0.022, 0.024, 0.010, 18).rotateZ(Math.PI / 2).translate(-medial * 0.058, 0.128, -0.008);
    const hubCap = new THREE.CylinderGeometry(0.012, 0.012, 0.013, 16).rotateZ(Math.PI / 2).translate(-medial * 0.060, 0.128, -0.008);
    const hubRing = new THREE.TorusGeometry(0.0175, 0.0018, 8, 20).rotateY(Math.PI / 2).translate(-medial * 0.064, 0.128, -0.008);
    const hubIn = new THREE.CylinderGeometry(0.017, 0.018, 0.009, 16).rotateZ(Math.PI / 2).translate(medial * 0.057, 0.128, -0.008);
    const heelTick = new THREE.BoxGeometry(0.036, 0.0032, 0.004).translate(0.0, 0.032, -0.087);

    return {
      k: 'boot',
      side,
      m: mesh(core, bootUpper),
      sole: mesh(soleFore, soleMat),
      extra: [
        ...lugs,
        mesh(soleHeel, soleMat),
        mesh(soleArch, soleMat),
        mesh(toeCap, bootArmor),
        mesh(vampStrap, bootGun),
        mesh(heelPlate, bootArmor),
        mesh(ankleCuff, bootArmor),
        mesh(hubOut, bootGun),
        mesh(hubCap, soleMat),
        mesh(hubRing, glow),
        mesh(hubIn, bootGun),
        mesh(heelTick, glow),
      ],
    };
  };

  HeroFigure.prototype.makeSuit = function makeSuitWithC(T, loft, mesh, who) {
    if (!(who === 'clyde' && isClydeC())) return origMakeSuit.call(this, T, loft, mesh, who);
    this.cC = true;
    this.cB = true;
    this._cTankGlows = [];
    this.setupClydeTankHead(T, loft, mesh);

    const P = this.parts, b = this.build;
    // Pure uninterrupted flat Alien-X void-black pressure-skinsuit: zero specular sheen, bold crisp white contour rim
    const suit = this.mSuit = T('#0b0c10', { gloss: 0, rimK: 1.22, keep: 0.0, lines: true });
    {
      const SL = SUIT_LINES.clyde, U = suit.uniforms;
      U.uLN.value = SL.length;
      SL.forEach((l, i) => { U.uL0.value[i].set(l[1], l[2], l[3], l[4]); U.uL1.value[i].set(l[0], l[5] / 1000, l[7], l[6]); });
      U.uLen.value.set(b.torso, b.ua + b.fa, b.th + b.sh, (b.neck + b.headR) * 0.8);
      U.uLineCol.value.set(SUIT_WHITE.clyde);
      // Remap Clyde's 45-deg PCB circuit bus cleanly onto the new S-curve Alien-X torso, neck & spine!
      const sx = b.sw / 0.194, sy = b.torso / 0.485;
      const TP = CLYDE_TRACES.circuit.map((q) => ({
        ...q,
        w: q.w * 1.16,
        pts: q.pts.map((val, idx) => idx % 2 === 0
          ? (Math.abs(val) > 0.045 ? val * sx : val * 1.10)
          : b.hipH + (val - 1.0) * sy),
      }));
      const TS = traceSet(TP);
      U.uTN.value = Math.min(64, TS.seg.length);
      U.uTPN.value = Math.min(40, TS.pad.length);
      TS.seg.slice(0, 64).forEach((q, i) => { U.uT0.value[i].set(q[0], q[1], q[2], q[3]); U.uT1.value[i].set(q[4], q[5], q[6], q[7]); });
      TS.pad.slice(0, 40).forEach((q, i) => { U.uTP.value[i].set(q[0], q[1], q[2], q[3]); });

      const g = this.coreM = new THREE.Group();
      const mk = (geo, z) => {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.frustumCulled = false; m.position.z = z; g.add(m); return m;
      };
      this.core = {
        v: 0.285, // seated right in the sculpted hollow lumbar of his back!
        col: new THREE.Color(SUIT_WHITE.clyde),
        disc: mk(new THREE.CircleGeometry(0.022, 32), 0),
        ring: mk(new THREE.RingGeometry(0.022, 0.0275, 40), 0.0004),
        dot: mk(new THREE.CircleGeometry(0.0070, 20), 0.0008),
      };
      this.dress.add(g);
      this.core.find = (B) => {
        const par = skinParams(B);
        let best = -1, bd = 1e9;
        for (let k = 0; k < B.n; k++) {
          if (par[k * 4] !== 0) continue;
          const th = Math.atan2(par[k * 4 + 3], par[k * 4 + 2]), dth = wrapAngle(th - Math.PI * 1.5);
          const r = Math.hypot(par[k * 4 + 2], par[k * 4 + 3]);
          const d = ((par[k * 4 + 1] - this.core.v) * b.torso) ** 2 + (dth * r) ** 2;
          if (d < bd) { bd = d; best = k; }
        }
        return best;
      };
    }

    let shp = suitShape(who, b, this.look);
    shp = bulkShape(shp, CLYDE_C_BULK, b, this.look);
    const { torsoRows, vTop, vSkin, armRad, legRad, u0A, u1A, v0T, neckXZ, legU1 } = shp;
    this.torsoRows = torsoRows;
    if (vTop) this.vTop = vTop;
    this.neckXZ = neckXZ;
    this.limbR = { armR: armRad[0], armL: armRad[1], legR: legRad(-1), legL: legRad(1) };

    this.skin = new Skin(suitBind(who, b, this.look, { torsoRows, vTop, vSkin, armRad, legRad, u0A, u1A, v0T, neckXZ, legU1, neckTaper: 0 }), suit);
    this.dress.add(this.skin.mesh);
    P.push({ k: 'skin' });
    this.neck.mesh.visible = false;
    this.ribbonBind = this.skin.b;

    // Custom-sculpted grounded 35 cm heavy-hero angular lugged combat boots!
    for (const side of ['R', 'L']) P.push(this.clydeTankBoot(side, mesh, T));

    this.neck.mesh.material = suit;
    // STYLIZED NON-FINGERED ALIEN-X / ANIME HANDS (NO splayed static 5-finger doll hands!)
    // Replace default hand & thumb meshes with custom sculpted blade-hand + articulated thumb block; leave openHands = null.
    const handGeo = buildStylizedHandGeo();
    const thumbGeo = buildStylizedThumbGeo();
    for (let i = 0; i < 2; i++) {
      this.hands[i].geometry.dispose();
      this.hands[i].geometry = handGeo.clone();
      this.hands[i].material = suit;
      this.thumbs[i].geometry.dispose();
      this.thumbs[i].geometry = thumbGeo.clone();
      this.thumbs[i].material = suit;
    }
    this.openHands = null;
  };

  HeroFigure.prototype.makeClothes = function makeClothesWithC(T, loft, mesh, who) {
    if (!(who === 'clyde' && this.cC)) return origMakeClothes.call(this, T, loft, mesh, who);
    this.shells = [];
    this.chainsW = { legR: new Chain(), legL: new Chain() };
    const cloth = this.mCloth = T('#181a21', { rimK: 1.00, keep: 0.28, side: THREE.DoubleSide });
    this.clydeTankClothes(T, loft, mesh, cloth);
    if (this.torsoRows.sheetBase && this.shells[0]) {
      const legs = ['R', 'L'].map((side) => this.parts.find((p) => p.k === 'limb' && p.ch === 'leg' + side && p.cloth));
      this.trousers = new Trousers(this.shells[0], legs, [cloth, this.mClothFold], 0.23);
      this.dress.add(this.trousers.mesh);
    }
  };

  // Custom-Sculpted Heroic Obsidian Cyber-Greave (Draft C3 — substantial athletic calf proportions matching the 35 cm boots!)
  HeroFigure.prototype.clydeTankGreave = function clydeTankGreave(K, side, lr, plate, joint, trim, glowMat) {
    const Ls = this.build.sh, N = 12, leg = [], a = 'kn' + side, b = 'ft' + side, sg = side === 'R' ? 1 : -1;
    for (let i = 0; i <= N; i++) {
      const u = 0.5 + 0.48 * i / N;
      leg.push([0, lr(u, 0), Math.max(lr(u, Math.PI / 2), lr(u, -Math.PI / 2)), lr(u, Math.PI)]);
    }
    // Sleek sculpted athletic cyber-greave profile (strong knee -> curved heroic calf swell -> graceful taper into slim 5.4 cm ankle!)
    // [q down shin (0=knee, 1=sole), front, side, back]
    const GRV = [
      [0.00, 0.084, 0.084, 0.076],
      [0.10, 0.092, 0.095, 0.090],
      [0.24, 0.092, 0.100, 0.106], // sculpted athletic gastrocnemius calf swell!
      [0.38, 0.080, 0.088, 0.096],
      [0.54, 0.064, 0.068, 0.074],
      [0.70, 0.054, 0.056, 0.059], // sleek athletic concave taper into cyber-ankle (NOT a stovepipe!)
      [0.84, 0.052, 0.055, 0.056], // locks seamlessly into the sleek 5.6 cm boot collar!
      [0.92, 0.054, 0.056, 0.057],
    ];
    const grv = (q, k) => {
      let i = 0;
      while (i < GRV.length - 2 && q > GRV[i + 1][0]) i++;
      const A = GRV[i], B = GRV[i + 1], x = clamp01(q) * N, j = Math.min(N - 1, Math.floor(x));
      return Math.max(lerp(A[k], B[k], clamp01((q - A[0]) / (B[0] - A[0]))), lerp(leg[j][k], leg[j + 1][k], x - j) + 0.004);
    };
    const rOut = (q, a2) => {
      const c = Math.cos(a2), s2 = Math.sin(a2) ** 2;
      return grv(q, c > 0 ? 1 : 3) * (1 - s2) + grv(q, 2) * s2;
    };
    const at = { a, b, ref: 'knee' };
    const keel = (k, w = 0.56) => (a2) => k * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / w);
    const plateAt = (q0, q1, a0, a1, mat, { lift = 0, kl = 0, cols = 8, rows = 6, t = 0.0085, bev = 0.0036 } = {}) => {
      const kf = keel(kl), r = (v, a2 = 0) => rOut(lerp(q0, q1, v), a2) + lift + kf(a2);
      Hard.add(K, Hard.shell({ y0: -q0 * Ls, y1: -q1 * Ls, r, a0, a1, th: t, rows, cols, bev }), mat, at);
    };

    // 1. Dark sculpted undersleeve core sealing knee to ankle boot cuff
    plateAt(0.02, 0.88, 0, TAU, joint, { lift: -0.004, cols: 14, rows: 7, t: 0.005 });

    // 2. Sleek proportional angular hexagonal knee-guard cap bridging tailored trouser cuff cleanly into greave
    const knR = (v, a2) => grv(lerp(0, 0.14, v), 1) + 0.007 + 0.013 * Math.sin(Math.PI * clamp01(v * 0.85 + 0.10)) * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / 0.80);
    Hard.add(K, Hard.shell({ y0: 0.042, y1: -0.086, r: knR, a0: -1.14, a1: 1.14, th: 0.009, rows: 4, cols: 8, bev: 0.0034 }), trim, at);
    const knV = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, ang = lerp(-0.60, 0.60, u), vv = lerp(0.72, 0.25, Math.abs(2 * u - 1));
      const y = lerp(0.042, -0.086, vv), r = knR(vv, ang) + 0.0048;
      knV.push([Math.sin(ang) * r, y, Math.cos(ang) * r]);
    }
    Hard.add(K, buildPipingStrip(knV, 0.0032), glowMat, at);

    // 3. Sculpted curved obsidian front shin keel + smooth matte curved athletic calf shells (cols: 8 -> zero grey rectangular facets!)
    plateAt(0.11, 0.78, -1.42, 1.42, plate, { kl: 0.012, cols: 8, rows: 8, t: 0.009, bev: 0.0038 });
    plateAt(0.12, 0.64, sg > 0 ? 1.46 : -Math.PI + 0.16, sg > 0 ? Math.PI - 0.16 : -1.46, plate, { cols: 8, rows: 7, t: 0.0085 });
    plateAt(0.12, 0.62, sg > 0 ? -Math.PI + 0.16 : 1.46, sg > 0 ? -1.46 : Math.PI - 0.16, plate, { lift: -0.001, cols: 8, rows: 7, t: 0.008 });
    // Sleek lower ankle transition cuff hugging into the boot collar
    plateAt(0.74, 0.86, -2.55, 2.55, trim, { lift: 0.003, kl: 0.004, cols: 10, rows: 2, t: 0.007 });

    // Clean vertical cool-white highlight seams (Draft C3 front/side)
    Hard.add(K, Hard.seam(-0.12 * Ls, -0.76 * Ls, (v) => rOut(lerp(0.12, 0.76, v), 0) + 0.013, 0, 0.0022), null, at, true);
    for (const e of [1, -1]) {
      Hard.add(K, Hard.seam(-0.14 * Ls, -0.58 * Ls, (v) => rOut(lerp(0.14, 0.58, v), e * 1.32) + 0.0012, e * 1.32, 0.0018), null, at, true);
    }
    const yk = -0.066, xk = grv(0.10, 2) + 0.002, so = -sg;
    Hard.add(K, Hard.disc(0.024, 0.012, 14), joint, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.015, 0.015, 12), trim, { ...at, off: [xk, yk, -0.004], side: so });
  };

  // ── 5. Clyde C3 Year 7755 Outfit: ZERO Torso Clothing + Monolith Cyberdeck + Tailored Wing-Panel Trousers + Sculpted Greaves ──
  HeroFigure.prototype.clydeTankClothes = function clydeTankClothes(T, loft, mesh, cloth) {
    const P = this.parts, LR = this.limbR, push = 0.011;
    const noFire = { value: new V3() };
    cloth.uniforms.uAlbedo.value.set('#1c1f27');
    cloth.uniforms.uKeep.value = 0.36;
    cloth.uniforms.uSheen.value = 0.012;
    cloth.uniforms.uFireDir = noFire;
    cloth.uniforms.uBandLo.value = 0.82;
    cloth.uniforms.uBandHi.value = 0.97;

    const fold = this.mClothFold = T('#14171d', { rimK: 0.78, keep: 0.38, side: THREE.DoubleSide });
    fold.uniforms.uFireDir = noFire;
    const beltMat = T('#252a36', { gloss: 0.32, rimK: 1.22, keep: 0.34 });
    beltMat.uniforms.uFireDir = noFire;
    const plate = this.plateMat(T);
    plate.uniforms.uFireDir = noFire;
    const joint = this.mJoint = T('#11131b', { gloss: 0.24, rimK: 1.12, keep: 0.16 });
    joint.uniforms.uFireDir = noFire;
    const trim = this.mTrim = T('#303646', { gloss: 0.42, rimK: 1.28, keep: 0.30 });
    trim.uniforms.uFireDir = noFire;
    const wingMat = T('#1e222c', { gloss: 0.10, rimK: 1.06, keep: 0.36, side: THREE.DoubleSide });
    wingMat.uniforms.uSheen.value = 0.008;
    wingMat.uniforms.uFireDir = noFire;
    wingMat.uniforms.uBandLo.value = 0.82;
    wingMat.uniforms.uBandHi.value = 0.96;

    const steel = this.steel = Hard.kit(this.dress, SUIT_WHITE.clyde);
    if (this.mBootGlow) steel.glow.push(this.mBootGlow);
    for (const g of (this._cTankGlows || [])) steel.glow.push(g);
    const glowMat = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true, side: THREE.DoubleSide });
    steel.glow.push(glowMat);

    // 1. Sleek Pelvic Shell & Structured Obsidian Tech-Waistband (NO hemp rope, NO torso straps!)
    const dip = (th) => 0.016 * lobe(th, Math.PI * 1.5, 0.65);
    const top = (th) => 0.188 - dip(th);
    if (this.skin) {
      this.shells.push(new Shell(
        this.skin,
        cloth,
        (c, v, th) => c === 6 || (c === 0 && v <= top(th) - 0.010) || ((c === 4 || c === 5) && v <= 0.21),
        () => push,
        1,
        8,
      ));
    }
    for (const sh of this.shells) this.dress.add(sh.mesh);

    // Crisp chamfered obsidian tech-waistband belt (v = 0.088..0.214) hugging his lean athletic waist
    P.push({
      k: 'torso',
      l: loft(9, 48, beltMat),
      vs: [0.088, 0.098, 0.114, 0.130, 0.150, 0.170, 0.186, 0.202, 0.214],
      offTh: (v, th) => {
        const edge = sstep(0.088, 0.104, v) * (1 - sstep(0.198, 0.214, v));
        const groove = (v > 0.122 && v < 0.135) || (v > 0.168 && v < 0.181) ? -0.0034 : 0;
        const facet = 0.004 * (lobe(th, Math.PI / 2, 0.35) + lobe(th, Math.PI * 1.5, 0.45));
        return push + 0.005 + (0.014 + groove + facet) * edge;
      },
      dip,
      dipW: () => 1,
    });

    // Draft C3 Front Clasp Buckle with beveled gunmetal frame & flush illuminated cool-white horizontal pill bar
    {
      const bg = new THREE.Group();
      const buckleMat = T('#3b4254', { gloss: 0.55, rimK: 1.36, keep: 0.38 });
      buckleMat.uniforms.uFireDir = noFire;
      const base = new THREE.Mesh(
        clydeArmorSection([
          [-0.011, 0.060, -0.032, 0.032, 0, 0.011, 0.011],
          [0.017, 0.048, -0.024, 0.024, 0, 0.009, 0.009],
        ], 0),
        buckleMat,
      );
      base.frustumCulled = false; bg.add(base);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.011), joint);
      housing.position.set(0, 0, 0.015); housing.frustumCulled = false; bg.add(housing);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.0085, 0.005), glowMat);
      bar.position.set(0, 0, 0.0205); bar.frustumCulled = false; bg.add(bar);
      this.dress.add(bg);
      P.push({ k: 'tmount', m: bg, v: 0.150, th: Math.PI / 2, off: push + 0.019 });
    }

    // Rear Docked Year 7755 Firmware Hardware Module nestled cleanly below the circular lumbar core
    {
      const rg = new THREE.Group();
      const slab = new THREE.Mesh(
        clydeArmorSection([
          [-0.014, 0.074, -0.032, 0.032, 0, 0.010, 0.010],
          [0.021, 0.062, -0.025, 0.025, 0, 0.008, 0.008],
        ], 0),
        plate,
      );
      slab.frustumCulled = false; rg.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.009, 0.012), trim);
      rail.position.set(0, 0.015, 0.019); rail.frustumCulled = false; rg.add(rail);
      for (const lx of [-0.026, 0.026]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0038, 0.004), glowMat);
        led.position.set(lx, -0.010, 0.0225); led.frustumCulled = false; rg.add(led);
      }
      this.dress.add(rg);
      P.push({ k: 'tmount', m: rg, v: 0.140, th: Math.PI * 1.5, off: push + 0.019 });
    }

    // 2. Crisp Tailored Architectural Techwear Trousers (ZERO flabby thigh bags! Ends cleanly right above the knee shield!)
    const PANT = [
      [-0.04, 0.110, 0.098, 0.112, 0.112],
      [0.08, 0.115, 0.100, 0.118, 0.116],
      [0.24, 0.116, 0.098, 0.120, 0.116],
      [0.36, 0.108, 0.092, 0.112, 0.108],
      [0.425, 0.096, 0.086, 0.100, 0.095],
      [0.465, 0.085, 0.082, 0.088, 0.084], // cinches crisply right into the top of the sleek knee armor!
    ];
    const pantAt = (u, k) => {
      let i = 0;
      while (i < PANT.length - 2 && u > PANT[i + 1][0]) i++;
      const a = PANT[i], b = PANT[i + 1];
      return lerp(a[k], b[k], clamp01((u - a[0]) / (b[0] - a[0])));
    };
    const Lth = this.build.th;

    for (const side of ['R', 'L']) {
      const lr = LR['leg' + side], outA = side === 'R' ? Math.PI / 2 : -Math.PI / 2, sg = side === 'R' ? 1 : -1;
      const boneOut = side === 'R' ? -Math.PI / 2 : Math.PI / 2;
      const l = loft(24, 36, cloth);
      const foldSector = (i, j) => {
        const th = (j + 0.5) / l.S * TAU;
        return Math.abs(Math.sin(th - outA)) < 0.16;
      };
      P.push({
        k: 'limb',
        ch: 'leg' + side,
        l,
        u0: -0.04,
        u1: 0.465, // ends cleanly right at the upper knee collar!
        wide: true,
        caps: 'clyde',
        outA,
        foldSector,
        // Structured heavy-weave techwear: taut, clean, ZERO sagging/flabby ballooning!
        cloth: { w: (u) => sstep(0.14, 0.28, u) * (1 - sstep(0.40, 0.45, u)), grav: 1, shape: 0.16, hold: 0.90, air: 1.8, flap: 0.28, max: 0.008, bend: 0.22, bendU: 0.26, damp: 0.08 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th);
          const a = pantAt(u, x > 0 ? 3 : 4), b2 = pantAt(u, z > 0 ? 1 : 2);
          const p = lerp(2.20, 2.55, sstep(0.08, 0.34, u));
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b2, p), -1 / p);
          const crease = 0.012 * Math.cos(th * 4) * sstep(0.10, 0.34, u) * (1 - sstep(0.39, 0.45, u));
          return box * (1 + crease);
        },
      });

      // Sleek Close-Fitting Architectural Chevron Outer-Thigh Wing-Panels (cleanly on OUTER thigh -> ZERO rear butt fin in side view!)
      const wingAt = { a: 'hp' + side, b: 'kn' + side, ref: 'F' };
      const aFront = boneOut * 0.34; // clean front-outer line
      const aBack = boneOut * 1.54;  // stays cleanly on outer side of hamstring, clear of glutes in side profile!
      const aLo = Math.min(aFront, aBack), aHi = Math.max(aFront, aBack);
      const yTopFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const rearK = clamp01(-Math.cos(a) * 1.15);
        return lerp(0.088, 0.022, rearK); // curves cleanly down at rear edge so ZERO triangular poke behind butt!
      };
      const yBotFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const da = Math.abs(wrapAngle(a - boneOut)) / (0.60 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const edgeY = Math.cos(a) < 0 ? -Lth * 0.52 : -Lth * 0.46;
        return lerp(edgeY, -Lth * 0.72, Math.pow(outerK, 0.85));
      };
      const wingR = (v, a2) => {
        const da = Math.abs(wrapAngle(a2 - boneOut)) / (0.60 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const rearTuck = Math.max(0, -Math.cos(a2)) * 0.016; // pulls rear seam flush against trouser leg!
        const hipFlush = lerp(0.110, 0.118, outerK) - rearTuck;
        const flareOut = lerp(0.001, 0.026, Math.pow(outerK, 0.80)) * Math.pow(v, 0.88);
        return hipFlush + flareOut;
      };
      Hard.add(steel, buildWingPanel(yTopFn, yBotFn, wingR, aLo, aHi, 0.008, 8, 12), wingMat, wingAt);

      const ptOnWing = (v, u) => {
        const a = lerp(aLo, aHi, u);
        const y = lerp(yTopFn(u), yBotFn(u), v);
        const rr = wingR(v, a, u) + 0.0044;
        return [Math.sin(a) * rr, y, Math.cos(a) * rr];
      };
      const frontEdge = [], backEdge = [], botEdge = [], midAccent = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        frontEdge.push(ptOnWing(v, 0.015));
        backEdge.push(ptOnWing(v, 0.985));
      }
      for (let i = 0; i <= 16; i++) botEdge.push(ptOnWing(0.985, i / 16));
      for (let i = 0; i <= 8; i++) midAccent.push(ptOnWing(lerp(0.06, 0.44, i / 8), 0.50));
      Hard.add(steel, buildPipingStrip(frontEdge, 0.0038), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(backEdge, 0.0038), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(botEdge, 0.0040), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(midAccent, 0.0022), glowMat, wingAt);

      // Custom-sculpted substantial heroic obsidian cyber-greave & proportional knee shield!
      this.clydeTankGreave(steel, side, lr, plate, joint, trim, glowMat);
    }

    // 3. Left Forearm — Draft C3 Sleek Monolith Obsidian Cyberdeck (live curved display + front-outer backlit chord-keyboard!)
    this.clydeCyberdeck(steel, T, LR.armL, plate, joint, trim, glowMat);

    // 4. Right Forearm — Minimal Sleek Twin-Band Anodized Gunmetal Wireless Wrist Cuffs with cool-white outer status ticks
    this.clydeRightCuffs(steel, LR.armR, plate, joint, trim, glowMat);
  };

  HeroFigure.prototype.clydeCyberdeck = function clydeCyberdeck(K, T, ar, plate, joint, trim, glowMat) {
    const Lf = this.build.fa, N = 8, samp = [];
    for (let i = 0; i <= N; i++) {
      let m = 0;
      for (let k = 0; k < 16; k++) m = Math.max(m, ar(0.5 + 0.48 * i / N, k / 16 * TAU));
      samp.push(m);
    }
    const rAt = (q) => { const x = clamp01(q) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(samp[i], samp[i + 1], x - i); };
    const at = { a: 'elL', b: 'haL', ref: 'elbow' };

    Hard.add(K, Hard.shell({
      y0: -0.14 * Lf,
      y1: -0.94 * Lf,
      r: (v) => rAt(lerp(0.14, 0.94, v)) + 0.0055,
      a0: 0,
      a1: TAU,
      th: 0.0048,
      rows: 4,
      cols: 12,
      bev: 0.0020,
    }), joint, at);

    const deckR = (v, a2) => {
      const base = rAt(lerp(0.18, 0.88, v));
      const crest = 0.012 * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 1.05);
      const arch = Math.sin(Math.PI * clamp01(v * 0.9 + 0.05));
      return base + 0.0085 + crest * (0.65 + 0.35 * arch);
    };
    Hard.add(K, Hard.shell({
      y0: -0.18 * Lf,
      y1: -0.88 * Lf,
      r: deckR,
      a0: Math.PI - 1.38,
      a1: Math.PI + 1.38,
      th: 0.0085,
      rows: 5,
      cols: 8,
      bev: 0.0036,
    }), plate, at);

    for (const [q0, q1, lift] of [[0.14, 0.22, 0.0105], [0.85, 0.95, 0.0095]]) {
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0065,
        rows: 2,
        cols: 12,
        bev: 0.0022,
      }), trim, at);
    }

    Hard.add(K, Hard.seam(-0.22 * Lf, -0.84 * Lf, (v) => deckR(v, Math.PI - 1.12) + 0.001, Math.PI - 1.12, 0.0022), null, at, true);
    Hard.add(K, Hard.seam(-0.22 * Lf, -0.84 * Lf, (v) => deckR(v, Math.PI + 1.12) + 0.001, Math.PI + 1.12, 0.0022), null, at, true);

    // 8 Illuminated Cool-White Tactile Chord-Keyboard Keys on the FRONT-OUTER bevel
    for (let k = 0; k < 8; k++) {
      const f = k / 7, q = lerp(0.30, 0.76, f), y = -q * Lf, aKey = Math.PI - 0.54;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0020;
      const keyGeo = new THREE.BoxGeometry(0.010, 0.012, 0.0044);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    for (let k = 0; k < 4; k++) {
      const f = (k + 0.5) / 4, q = lerp(0.32, 0.74, f), y = -q * Lf, aKey = Math.PI - 0.80;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0018;
      const keyGeo = new THREE.BoxGeometry(0.008, 0.018, 0.0040);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    // 6-key macro/debug strip on the rear-outer bevel
    for (let k = 0; k < 6; k++) {
      const f = k / 5, q = lerp(0.34, 0.74, f), y = -q * Lf, aKey = Math.PI + 0.62;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0018;
      const keyGeo = new THREE.BoxGeometry(0.0085, 0.0115, 0.0040);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }

    // Armored cyber-glove backplate sitting seamlessly over his stylized left hand
    const rw = rAt(1) + 0.0055;
    Hard.add(K, Hard.shell({
      y0: -0.95 * Lf,
      y1: -1.14 * Lf,
      r: (v, a2) => rw + 0.0055 * (1 - 0.3 * v) + 0.0045 * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 0.9),
      a0: Math.PI - 1.00,
      a1: Math.PI + 1.00,
      th: 0.0060,
      rows: 3,
      cols: 5,
      bev: 0.0022,
    }), plate, at);
    Hard.add(K, Hard.band(-1.11 * Lf, rw + 0.0062, Math.PI - 0.62, Math.PI + 0.62, 0.0020), null, at, true);

    this.makeConsole(T, trim, this.limbR, true);
    this.consoleOff = 0.018;
  };

  HeroFigure.prototype.clydeRightCuffs = function clydeRightCuffs(K, ar, plate, joint, trim, glowMat) {
    const Lf = this.build.fa, N = 8, samp = [];
    for (let i = 0; i <= N; i++) {
      let m = 0;
      for (let k = 0; k < 16; k++) m = Math.max(m, ar(0.5 + 0.48 * i / N, k / 16 * TAU));
      samp.push(m);
    }
    const rAt = (q) => { const x = clamp01(q) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(samp[i], samp[i + 1], x - i); };
    const at = { a: 'elR', b: 'haR', ref: 'elbow' };

    Hard.add(K, Hard.shell({
      y0: -0.58 * Lf,
      y1: -0.93 * Lf,
      r: (v) => rAt(lerp(0.58, 0.93, v)) + 0.0032,
      a0: 0,
      a1: TAU,
      th: 0.0038,
      rows: 3,
      cols: 12,
      bev: 0.0018,
    }), joint, at);

    for (const [q0, q1, lift] of [[0.56, 0.68, 0.0085], [0.80, 0.94, 0.0080]]) {
      const qMid = (q0 + q1) * 0.5;
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0064,
        rows: 2,
        cols: 12,
        bev: 0.0024,
      }), trim, at);
      for (const aOut of [Math.PI, Math.PI + 0.58, Math.PI - 0.58]) {
        const rTick = rAt(qMid) + lift + 0.0018;
        const tickGeo = new THREE.BoxGeometry(aOut === Math.PI ? 0.024 : 0.016, 0.0070, 0.0036);
        tickGeo.rotateY(aOut); tickGeo.translate(Math.sin(aOut) * rTick, -qMid * Lf, Math.cos(aOut) * rTick);
        Hard.add(K, tickGeo, glowMat, at);
      }
    }
  };

  // Scratch vectors for our stylized hand orientation & left-temple framing wisp
  const _cHa = new V3(), _cHb = new V3(), _cHc = new V3(), _cHm = new THREE.Matrix4(), _cUp = new V3(0, 1, 0);

  HeroFigure.prototype.update = function updateWithC(J, ent) {
    if (this.cC && !this._cTankTuned) {
      this._cTankTuned = true;
      if (this.mSuit?.uniforms?.uSheen) this.mSuit.uniforms.uSheen.value = 0.004;
      if (this.mHead?.uniforms?.uSheen) this.mHead.uniforms.uSheen.value = 0.012;
      if (this.mSuit?.uniforms?.uRimI) this.mSuit.uniforms.uRimI.value = 1.24;
    }
    const res = origUpdate.call(this, J, ent);
    if (!this.cC) return res;

    const s = ent.scale || 1;
    // 1. Keep PCB circuit traces active (bodyMarks) & cyberdeck terminal cleanly readable
    if (this.mSuit?.uniforms?.uTI) this.mSuit.uniforms.uTI.value = Settings.get('bodyMarks');
    if (this.con?.ui) {
      const wt = ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk);
      for (const mt of this.con.ui) mt.uniforms.uLit.value = FX.lit * (0.95 + 0.95 * wt);
    }

    // 2. Orient our custom stylized non-fingered Alien-X hands cleanly along each forearm (palm inward, thumb forward!)
    for (const [i, el, ha, sd] of [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      const h = this.hands[i], t = this.thumbs[i];
      if (!h || !t || !el || !ha) continue;
      h.visible = t.visible = true;
      // Forearm axis (+Y of hand)
      _cHa.subVectors(ha, el).normalize();
      // Palm normal (inward toward torso, slightly angled back for heroic anime stance)
      _cHb.copy(J.cRt).multiplyScalar(-sd * 0.92).addScaledVector(J.cF, -0.38);
      _cHb.addScaledVector(_cHa, -_cHb.dot(_cHa));
      if (_cHb.lengthSq() < 1e-6) _cHb.copy(J.cF);
      _cHb.normalize(); // +Z = palm inward (matching rotateX(-PI/2) where dorsal is -Z / outer side!)
      _cHc.crossVectors(_cHa, _cHb).normalize(); // +X = thumb forward/radial axis
      _cHm.makeBasis(_cHc, _cHa, _cHb);
      h.quaternion.setFromRotationMatrix(_cHm);
      h.position.copy(ha);
      // Grip slightly compact when holding a weapon; sleek sculpted anime blade-hand when empty!
      const G = this.guns;
      const grip = !!G && (i ? G.smgL?.visible : G.pistol?.visible || G.shotgun?.visible || G.sniper?.visible || G.smgR?.visible || G.cannon?.visible);
      const lenK = grip ? 0.78 : 1.04;
      h.scale.set(sd * s * 0.98, s * lenK, s * (grip ? 1.15 : 0.96));

      // Articulated stylized thumb block anchored on radial side pointing cleanly forward-down
      t.quaternion.copy(h.quaternion);
      t.position.copy(ha)
        .addScaledVector(_cHa, 0.036 * s)
        .addScaledVector(_cHc, sd * 0.038 * s)
        .addScaledVector(_cHb, 0.012 * s);
      t.scale.set(sd * s * 0.95, s * (grip ? 0.88 : 1.0), s * 0.95);
    }

    return res;
  };
})();
