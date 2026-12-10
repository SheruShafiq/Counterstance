// ─── Counterstance · Clyde 7755 Alien-X Tank (DRAFT, cLook = 'C', 2026-12-10) ───────────────────────────────────────────
// Built per the director's direction (Pass 7 — Draft v3):
//   - Scale: keeps approved ~2.16 m towering stature (+39 cm over Vee).
//   - Upper body: buff heroic Alien-X inverted-triangle tank — S-curve athletic torso (proud chest + strong upper back sweeping
//     into taut flat stomach & hollow lumbar, ZERO fridge side profile), buff powerful arms matching his massive chest, 100% smooth
//     flat void-black with ZERO internal muscle lumps/glare + Clyde's 45-deg PCB circuit bus & glowing lumbar core. Bare above waist.
//   - Head, sharp chiseled side chin & stylish hair: approved front face preserved + chiseled angular side-profile chin & sharp
//     under-jaw cut over set-back throat (NO rounded chin!), smooth faceless Alien-X mask, slanted white eyes, flush temple neural
//     debug bar (no human ears), brushed silver-gunmetal topknot collar ring, cohesive wide S-curved flowing anime hair ribbons +
//     tight sculpted cheek lock.
//   - Stylized non-fingered hands: unified sculpted Alien-X cyber-hand blade + thumb block (no static 5-finger hands), paired with
//     left forearm monolith cyberdeck (live screen + backlit chord-keyboard) & minimal right twin wrist cuffs.
//   - Lower body (Draft C3 baggy tech pants + unmistakable MECHANICAL cyber-legs & feet):
//     * Sturdy heavy-tank legs under cool architectural-baggy structured techwear trousers (widening into crisp stylized baggy
//       lower-thigh drape then cinching sharply above the knee!) flanked over the upper-mid thighs by sleek chevron wing-panels.
//     * Multi-plate MECHANICAL exoskeleton calves & feet (NOT smooth leather boots!): exposed dark internal actuator chassis,
//       segmented beveled obsidian plates, machined brushed titanium knee & ankle servo rotors, exposed steel rear Achilles
//       hydraulic piston assembly, lateral exoskeleton tie-rods, articulated split toe/midfoot cyber-foot plates, & heavy exo-sole.
// Isolated here (loaded right after dress-figure.js) so Vee and Clyde A/B remain bit-identical while C is a DRAFT.
'use strict';

(() => {
  if (typeof Variant === 'undefined' || !Variant.defs?.cLook || typeof HeroFigure === 'undefined') return;

  if (!Variant.defs.cLook.opts.some((o) => o[0] === 'C')) {
    Variant.defs.cLook.opts.push([
      'C',
      '7755 Tank (DRAFT)',
      'towering Alien-X void-black tank, buff arms and S-curve PCB torso, sharp chiseled chin, flowing topknot, stylized hands, monolith forearm cyberdeck, baggy wing-panel tech trousers, and mechanical exoskeleton calves and feet',
    ]);
  }
  const isClydeC = () => Variant.is('cLook', 'C');

  // ── 1. Approved ~2.16 m Towering Tank Scale + Buff Heroic Alien-X Proportions ──
  const CLYDE_C_BUILD = {
    hipW: 0.124,
    hipH: 1.18,
    torso: 0.585,
    neck: 0.184,
    headR: 0.106,
    ua: 0.355,
    fa: 0.345,
    th: 0.560,
    sh: 0.620,
    sw: 0.268,
    r: { torsoW: 0.288, torsoD: 0.158, ua: 0.108, fa: 0.088, th: 0.120, sh: 0.094, neck: 0.078 },
  };
  const CLYDE_C_BULK = { chest: 1.0, arms: 1.0, neck: 1.0, neckTop: 0.0 };

  // Cool toned stylized Alien-X male torso with crisp S-curve side profile & smooth athletic seat (ZERO fridge, ZERO muscle lumps!)
  const CLYDE_C_TORSO = [
    [-0.26, 0.030, 0.038, 0.050, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.21, 0.076, 0.078, 0.086, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.12, 0.140, 0.106, 0.110, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.04, 0.154, 0.108, 0.112, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.05, 0.154, 0.102, 0.104, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.16, 0.152, 0.096, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.28, 0.166, 0.104, 0.098, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.40, 0.202, 0.124, 0.116, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.52, 0.242, 0.150, 0.138, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.64, 0.272, 0.172, 0.158, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.74, 0.286, 0.176, 0.164, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.82, 0.288, 0.164, 0.160, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.88, 0.284, 0.146, 0.150, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // Sweeping ~18-deg Alien-X diagonal trapezius slope into a sleek set-back athletic throat (clean sharp chin overhang!)
  const CLYDE_C_YOKE = [
    [-0.055, 0.292, 0.152, 0.154, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.018, 0.290, 0.138, 0.148, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.014, 0.272, 0.116, 0.140, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.042, 0.224, 0.092, 0.130, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.070, 0.164, 0.068, 0.120, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.098, 0.114, 0.046, 0.108, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.128, 0.094, 0.039, 0.100, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.158, 0.092, 0.037, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.188, 0.090, 0.039, 0.088, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.218, 0.084, 0.037, 0.080, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // BODY_SHEET.clydeC (torsoPx = 365 -> * 0.585 / 365 = 0.0016027 m/px).
  // Broad S-curve Alien-X torso + BUFF powerful heroic arms (+24%) + STURDY heavy-tank legs (+18%)!
  BODY_SHEET.clydeC = {
    torso: [
      [-0.228, 36, 25, 32, 2.04],
      [-0.158, 158, 60, 64, 2.10],
      [-0.070, 188, 66, 68, 2.14],
      [0.000, 190, 64, 66, 2.16],
      [0.140, 186, 58, 56, 2.18],
      [0.265, 202, 62, 58, 2.20],
      [0.390, 246, 74, 68, 2.22],
      [0.510, 296, 92, 84, 2.24],
      [0.625, 338, 108, 96, 2.24],
      [0.730, 360, 110, 100, 2.22],
      [0.805, 366, 104, 98, 2.18],
      [0.880, 358, 88, 92, 2.14],
      [0.935, 308, 72, 86, 2.10],
      [0.990, 226, 54, 78, 2.06],
      [1.045, 148, 40, 68, 2.04],
      [1.100, 106, 34, 60, 2.02],
    ],
    torsoPx: 365,
    // BUFF heroic Alien-X tank arms (+24% girth matching his massive broad torso, smooth shoulder transition!)
    upperArm: {
      span: 196,
      rows: [
        [0.00, 104, 54, 54, 2.16],
        [0.20, 124, 64, 64, 2.18],
        [0.40, 118, 61, 61, 2.18],
        [0.60, 106, 55, 55, 2.16],
        [0.80, 94, 49, 49, 2.14],
        [1.00, 82, 43, 43, 2.16],
      ],
    },
    forearm: {
      span: 182,
      rows: [
        [0.00, 82, 43, 43, 2.16],
        [0.22, 102, 52, 51, 2.26],
        [0.40, 98, 50, 49, 2.28],
        [0.60, 84, 43, 42, 2.26],
        [0.80, 64, 34, 33, 2.22],
        [1.00, 48, 26, 26, 2.20],
      ],
    },
    // STURDY powerful heavy-tank thighs & shins (NO thin slender legs!)
    thigh: {
      span: 280,
      rows: [
        [0.00, 134, 68, 76, 2.14],
        [0.18, 134, 70, 76, 2.14],
        [0.38, 124, 66, 70, 2.16],
        [0.60, 108, 60, 61, 2.18],
        [0.82, 94, 53, 52, 2.20],
        [1.00, 82, 47, 45, 2.24],
      ],
    },
    shin: {
      span: 280,
      rows: [
        [0.00, 82, 47, 45, 2.24],
        [0.18, 98, 46, 58, 2.24],
        [0.34, 96, 42, 56, 2.24],
        [0.52, 80, 34, 45, 2.26],
        [0.72, 66, 30, 36, 2.26],
        [0.88, 60, 28, 32, 2.24],
        [1.00, 62, 30, 30, 2.22],
      ],
    },
    fit: { arm: 1.0, leg: 0.90 },
  };

  // ── 2. Approved Front Face + SHARP CHISELED Side-Profile Chin & Jawline + Stylish Sweeping Anime Hair ──
  // Column 1 (half-width) preserved 100% from the approved front face; front/back columns sculpted into a sleek flat-sloped
  // anime face plane ending in a razor-crisp angular chin tip (0.570 / 0.445 at y=-1.00) cutting straight back along the jaw!
  HEAD_SHEET.clydeC = {
    girth: 0.88,
    size: 0.99,
    eye: [0.54, 1.32, 1.24, 0, -0.09, 0.088],
    bridgeY: 0.18,
    socketY: -0.02,
    c0: [0, -0.45, 0.24],
    c1: [0, 0.1, 0.1],
    square: 0.22,
    wide: 1.14,
    sections: [
      [-1.00, 0.165, 0.572, 0.445], // sharp chiseled anime chin point (thin 0.127 front-to-back tip -> ZERO rounded pouch!)
      [-0.93, 0.220, 0.576, 0.250], // crisp flat straight jawline cutting sharply backward & up!
      [-0.80, 0.310, 0.586, -0.080],
      [-0.58, 0.445, 0.602, -0.470],
      [-0.35, 0.545, 0.615, -0.710],
      [-0.12, 0.590, 0.622, -0.880],
      [0.12, 0.615, 0.630, -0.980],
      [0.34, 0.625, 0.620, -1.000],
      [0.58, 0.590, 0.578, -0.940],
      [0.79, 0.480, 0.452, -0.780],
      [0.93, 0.280, 0.220, -0.450],
      [1.00, 0.020, -0.040, -0.160],
    ],
  };

  const CLYDE_C_CAP = (ph) => {
    const a = Math.abs(wrapAngle(ph));
    const front = 0.74 + 0.08 * lobe(a, 0.48, 0.28) - 0.11 * lobe(a, 0, 0.20) - 0.12 * sstep(0.68, 1.25, a);
    const k = sstep(1.22, 1.82, a);
    return front * (1 - k) + (0.06 - 0.46 * sstep(1.84, 3.0, a)) * k;
  };
  const CLYDE_C_COMB = (th, ph) => {
    const base = typeof CLYDE_B_COMB === 'function' ? CLYDE_B_COMB(th, ph) : 0.04;
    const groove = 0.018 * Math.pow(Math.abs(Math.sin(ph * 9 + th * 1.4)), 0.7) * sstep(0.20, 0.95, th);
    return base + groove;
  };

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
    for (const [aE, sE, aG, sG, L, w, face, flick = 0.14, duo = true] of [
      [-6, 0.00, 68, 0.00, 2.10, 0.34, 0, 0.20, true],
      [-4, -0.16, 74, -0.24, 2.12, 0.30, 1, 0.20, true],
      [-2, 0.16, 76, 0.22, 1.98, 0.29, 1, 0.18, true],
      [6, -0.34, 90, -0.52, 2.42, 0.32, 0, 0.22, true],
      [16, 0.00, 114, 0.00, 2.92, 0.36, 0, 0.19, true],
      [18, -0.18, 116, -0.26, 2.80, 0.33, 1, 0.19, true],
      [20, 0.22, 118, 0.26, 2.62, 0.31, 1, 0.18, true],
      [26, -0.44, 128, -0.58, 2.86, 0.33, 0, 0.20, true],
      [28, 0.42, 128, 0.48, 2.48, 0.30, 0, 0.16, true],
      [40, 0.00, 150, 0.00, 2.90, 0.34, 1, 0.16, true],
      [44, -0.20, 154, -0.22, 2.78, 0.32, 1, 0.16, true],
      [46, 0.22, 154, 0.22, 2.58, 0.30, 1, 0.14, true],
      [52, -0.44, 162, -0.32, 2.62, 0.29, 1, 0.16, false],
      [56, 0.42, 164, 0.28, 2.34, 0.28, 0, 0.14, false],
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
          const curve = sstep(0.02, 0.86, t) - flick * 1.45 * sstep(0.72, 1.0, t);
          const d = slerp(e, gg, clamp01(curve));
          const st = (L * kl - d0) / N;
          const o = off * w * sstep(0, 0.42, t), l = lift * w * sstep(0, 0.42, t);
          X += d[0] * st; Y += d[1] * st; Z += d[2] * st;
          pts.push(HU(X + bn[0] * o + n[0] * l, Y + bn[1] * o + n[1] * l, Z + bn[2] * o + n[2] * l));
        }
        out.push({
          flow: true,
          flowK: 0.56 * L * kl / 2.92,
          flame: 2.35,
          blade: true,
          w: w * kw * 0.92 / draw,
          flat: 0.42,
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

  // ── 3. Hook applyClydeBody & sheetBodyShape cleanly for cLook === 'C' ──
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
      a[4] = 0;
      a[5] = 0;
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
    // Buff smooth Alien-X arms with clean tucked deltoid cap (zero idle armpit step!)
    const armRad = S.armRad.map((old) => (u, th) => {
      const blend = sstep(0.08, 0.22, u) * (1 - sstep(0.90, 0.99, u));
      const cap = u < 0.16 ? lerp(0.72, 1.0, sstep(-0.04, 0.16, u)) : 1.0;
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

  // ── Geometry Helpers ──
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

  // Build an oriented cylinder/strut between two 3D points in boot local space
  function bootStrutGeo(a, b, r) {
    const va = new V3(a[0], a[1], a[2]), vb = new V3(b[0], b[1], b[2]), d = new V3().subVectors(vb, va);
    const L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, 10, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
    return g;
  }

  // Stylized Non-Fingered Alien-X / Anime Cyber-Hand Blade + Thumb Block (scaled to his buff wrists!)
  function buildStylizedHandGeo() {
    const raw = clydeArmorSection([
      [-0.008, 0.041, -0.025, 0.027, 0.000, 0.011, 0.010],
      [0.034, 0.052, -0.024, 0.029, 0.002, 0.012, 0.010],
      [0.076, 0.054, -0.022, 0.028, 0.003, 0.013, 0.009],
      [0.108, 0.047, -0.028, 0.018, 0.002, 0.012, 0.008],
      [0.136, 0.037, -0.038, 0.003, 0.000, 0.010, 0.007],
      [0.156, 0.024, -0.046, -0.015, -0.002, 0.008, 0.006],
    ], 0);
    raw.rotateX(-Math.PI / 2);
    raw.computeVertexNormals();
    return raw;
  }

  function buildStylizedThumbGeo() {
    const raw = clydeArmorSection([
      [0.000, 0.019, -0.016, 0.017, 0, 0.007, 0.006],
      [0.034, 0.018, -0.015, 0.016, 0, 0.006, 0.006],
      [0.064, 0.014, -0.012, 0.012, 0, 0.005, 0.005],
      [0.082, 0.009, -0.009, 0.009, 0, 0.004, 0.004],
    ], 0);
    raw.rotateX(-Math.PI / 2);
    raw.computeVertexNormals();
    return raw;
  }

  // ── 4. Extend HeroFigure cleanly for Clyde C3 Alien-X Tank ──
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

    // Flush behind-ear/temple Year 7755 neural debug bar (no human ears)
    const barMat = T('#525b6e', { gloss: 0.58, rimK: 1.40, keep: 0.44 });
    barMat.uniforms.uFireDir = { value: new V3() };
    const barGlow = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true });
    this._cTankGlows = this._cTankGlows || [];
    this._cTankGlows.push(barGlow);
    for (const sd of [1, -1]) {
      const p0 = this.skullFn(Math.PI * 0.49, sd * Math.PI * 0.56, new V3());
      const gBar = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.013, 0.052), barMat);
      body.frustumCulled = false; gBar.add(body);
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0030, 0.028), barGlow);
      tick.position.set(sd * 0.0034, 0, -0.002); tick.frustumCulled = false; gBar.add(tick);
      gBar.position.set(p0.x * 1.025, p0.y + 0.006, p0.z - 0.003);
      gBar.rotation.set(0.18, sd * -0.16, 0);
      gBar.scale.set(1 / this.headS[0], 1 / this.headS[1], 1 / this.headS[2]);
      this.headM.add(gBar);
    }

    // Prominent brushed silver-gunmetal machined topknot collar ring + gathered bun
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

    const lockMat = T('#161822', { rimK: 1.02, keep: 0.16 });
    lockMat.uniforms.uFireDir = { value: new V3() };
    const spR = { ...CLYDE_CHEEK_LOCK, r0: 0.0145, bulge: 0.0020, flat: 0.36, seg: 0.0225 };
    const rootR = this.skullFn(0.70, -0.62, new V3()).multiplyScalar(1.07 / b.headR);
    const tubeR = loft(spR.n, 8, lockMat);
    this.ropes.push({ hair: 'strand', sp: spR, at: [-rootR.z, rootR.y, rootR.x], cheek: true, a: new Rope3(spR.n, spR.seg, 0, 1.6, 0), tube: tubeR, ra: { mesh: tubeR.mesh, dispose() {} } });
  };

  // ── Custom MECHANICAL Articulated Cyber-Foot / Exoskeleton Foot Chassis (NOT a plain leather boot!) ──
  // Multi-tone monochrome mechanical contrast: dark recessed internal chassis (#0d0f15), faceted matte obsidian armor plates
  // (#242938), machined brushed titanium linkages & ankle servo hubs (#4c566c), bright steel hydraulic axle pins (#73809b),
  // split articulated toe/midfoot hinge gap, exposed lateral exo-bridge struts linking the ankle servo down to heel & forefoot,
  // and heavy segmented mechanical traction exo-sole!
  HeroFigure.prototype.clydeTankBoot = function clydeTankBoot(side, mesh, T) {
    const noFire = { value: new V3() };
    const chassis = this.mMechCore || (this.mMechCore = T('#0d0f15', { gloss: 0.10, rimK: 0.96, keep: 0.08 }));
    const armor = this.mMechArmor || (this.mMechArmor = T('#242938', { gloss: 0.28, rimK: 1.28, keep: 0.26 }));
    const titanium = this.mMechTi || (this.mMechTi = T('#3a4254', { gloss: 0.58, rimK: 1.40, keep: 0.34 }));
    const steel = this.mMechSteel || (this.mMechSteel = T('#6b7790', { gloss: 0.84, rimK: 1.52, keep: 0.52 }));
    const soleMat = this.mSoleC3 || (this.mSoleC3 = T('#11141c', { gloss: 0.14, rimK: 1.12, keep: 0.16 }));
    for (const m of [chassis, armor, titanium, steel, soleMat]) m.uniforms.uFireDir = noFire;
    const glow = this.mBootGlow || (this.mBootGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(SUIT_WHITE.clyde), fog: true }));
    const medial = side === 'R' ? 1 : -1;

    // 1. Dark recessed internal mechanical foot core (visible in the articulated gaps between outer armor plates!)
    const core = clydeArmorSection([
      [-0.080, 0.042, 0.028, 0.132, 0.0, 0.012, 0.008],
      [-0.048, 0.050, 0.028, 0.146, 0.001, 0.013, 0.008],
      [0.002, 0.051, 0.028, 0.142, 0.002, 0.013, 0.008],
      [0.056, 0.050, 0.028, 0.098, 0.003, 0.012, 0.008],
      [0.118, 0.053, 0.028, 0.072, 0.004, 0.012, 0.008],
      [0.174, 0.054, 0.028, 0.058, 0.003, 0.011, 0.008],
      [0.228, 0.036, 0.028, 0.042, -0.002, 0.009, 0.006],
    ], medial);

    // 2. Heavy Segmented Mechanical Exo-Sole: blocky armored heel pad + exposed recessed arch truss + segmented forefoot pad!
    const soleHeel = clydeArmorSection([
      [-0.098, 0.054, 0.006, 0.032, 0.0, 0.005, 0.004],
      [-0.080, 0.064, 0.000, 0.032, 0.001, 0.005, 0.004],
      [-0.010, 0.066, 0.000, 0.032, 0.002, 0.005, 0.004],
      [0.004, 0.060, 0.014, 0.032, 0.002, 0.005, 0.004],
    ], medial);
    // Recessed titanium midfoot arch bridge (visible mechanical span under the arch!)
    const archBridge = clydeArmorSection([
      [-0.004, 0.048, 0.018, 0.031, 0.002, 0.004, 0.004],
      [0.084, 0.050, 0.018, 0.031, 0.004, 0.004, 0.004],
    ], medial);
    const soleFore = clydeArmorSection([
      [0.078, 0.066, 0.010, 0.030, 0.004, 0.005, 0.004],
      [0.098, 0.072, 0.000, 0.030, 0.004, 0.005, 0.004],
      [0.168, 0.074, 0.000, 0.030, 0.004, 0.005, 0.004],
      [0.218, 0.062, 0.000, 0.030, 0.001, 0.005, 0.004],
      [0.246, 0.046, 0.007, 0.034, -0.002, 0.006, 0.004],
      [0.256, 0.030, 0.016, 0.037, -0.003, 0.006, 0.004],
    ], medial);

    // Sculpted side mechanical traction blocks along the outsole
    const lugs = [];
    for (const lz of [-0.066, -0.030, 0.114, 0.148, 0.182, 0.208]) {
      const hw = lz < 0 ? 0.066 : lz < 0.19 ? 0.074 : 0.063;
      lugs.push(mesh(new THREE.BoxGeometry(hw * 2, 0.010, 0.018).translate(0.003 * medial, 0.005, lz), soleMat));
    }

    // 3. SEPARATED Articulated Armored Toe-Shield Plate (distinct dark hinge gap at z=0.145 separating toe from midfoot!)
    const toePlate = clydeArmorSection([
      [0.156, 0.069, 0.031, 0.074, 0.004, 0.016, 0.004],
      [0.194, 0.065, 0.031, 0.064, 0.002, 0.016, 0.004],
      [0.228, 0.052, 0.031, 0.050, -0.001, 0.013, 0.004],
      [0.248, 0.034, 0.031, 0.039, -0.003, 0.009, 0.003],
    ], medial);
    // Machined titanium toe-flex hinge bar bridging the gap between toe plate and midfoot bridge
    const toeHinge = new THREE.CylinderGeometry(0.0075, 0.0075, 0.132, 10).rotateZ(Math.PI / 2).translate(0.004 * medial, 0.060, 0.146);

    // 4. SEPARATED Faceted Mechanical Mid-Foot Bridge Carapace + Central Titanium Dorsal Spine!
    const midBridge = clydeArmorSection([
      [0.054, 0.068, 0.034, 0.116, 0.003, 0.016, 0.004],
      [0.098, 0.070, 0.032, 0.096, 0.004, 0.016, 0.004],
      [0.134, 0.068, 0.032, 0.080, 0.004, 0.015, 0.004],
    ], medial);
    const dorsalSpine = clydeArmorSection([
      [0.034, 0.020, 0.104, 0.132, 0.002, 0.007, 0.003],
      [0.096, 0.020, 0.084, 0.106, 0.004, 0.007, 0.003],
      [0.146, 0.018, 0.066, 0.082, 0.004, 0.006, 0.003],
      [0.214, 0.014, 0.050, 0.062, 0.000, 0.005, 0.003],
    ], medial);

    // 5. Heavy Mechanical Heel Stabilizer Housing + Rear Titanium Achilles Anchor Bracket
    const heelCage = clydeArmorSection([
      [-0.096, 0.056, 0.032, 0.096, 0.0, 0.014, 0.004],
      [-0.076, 0.065, 0.032, 0.122, 0.001, 0.016, 0.004],
      [-0.020, 0.067, 0.032, 0.124, 0.002, 0.015, 0.004],
    ], medial);
    const heelSpur = new THREE.BoxGeometry(0.038, 0.034, 0.026).translate(0, 0.056, -0.096);

    // 6. Exposed Machined Titanium Ankle Servo-Joint Rotors + Steel Axle Pins + Lateral Exoskeleton Link Struts!
    const up = (secs) => clydeArmorSection(secs, 0).rotateX(-Math.PI / 2);
    const ankleYoke = up([
      [0.114, 0.062, -0.058, 0.060, 0, 0.014, 0.014],
      [0.138, 0.064, -0.060, 0.062, 0, 0.015, 0.015],
      [0.156, 0.059, -0.048, 0.058, 0, 0.014, 0.014],
    ]);
    // Outer & inner machined mechanical servo rotors
    const hubOut = new THREE.CylinderGeometry(0.029, 0.031, 0.016, 18).rotateZ(Math.PI / 2).translate(-medial * 0.064, 0.128, -0.008);
    const hubCore = new THREE.CylinderGeometry(0.019, 0.019, 0.019, 16).rotateZ(Math.PI / 2).translate(-medial * 0.066, 0.128, -0.008);
    const hubPin = new THREE.CylinderGeometry(0.009, 0.009, 0.023, 14).rotateZ(Math.PI / 2).translate(-medial * 0.068, 0.128, -0.008);
    const hubRing = new THREE.TorusGeometry(0.0225, 0.0022, 8, 22).rotateY(Math.PI / 2).translate(-medial * 0.075, 0.128, -0.008);
    const hubIn = new THREE.CylinderGeometry(0.023, 0.025, 0.014, 16).rotateZ(Math.PI / 2).translate(medial * 0.063, 0.128, -0.008);
    const hubInPin = new THREE.CylinderGeometry(0.009, 0.009, 0.019, 14).rotateZ(Math.PI / 2).translate(medial * 0.065, 0.128, -0.008);

    // Exposed lateral exoskeleton bridge struts linking ankle servo directly to heel anchor & midfoot hinge (BOTH sides!)
    const struts = [];
    for (const sx of [-medial, medial]) {
      const xo = sx * 0.065;
      // Forward diagonal titanium link bar (ankle servo -> midfoot hinge)
      struts.push(mesh(bootStrutGeo([xo, 0.118, 0.004], [sx * 0.068, 0.058, 0.132], 0.0068), titanium));
      // Rear diagonal titanium hydraulic link (ankle servo -> rear heel stabilizer)
      struts.push(mesh(bootStrutGeo([xo, 0.118, -0.018], [sx * 0.060, 0.048, -0.088], 0.0065), steel));
    }
    // Crisp cool-white rear heel status bar + midfoot seam accent
    const heelTick = new THREE.BoxGeometry(0.036, 0.004, 0.005).translate(0.0, 0.064, -0.1095);
    const toeTick = new THREE.BoxGeometry(0.0036, 0.0036, 0.066).translate(0.003 * medial, 0.072, 0.188);

    return {
      k: 'boot',
      side,
      m: mesh(core, chassis),
      sole: mesh(soleFore, soleMat),
      extra: [
        ...lugs,
        ...struts,
        mesh(soleHeel, soleMat),
        mesh(archBridge, titanium),
        mesh(toePlate, armor),
        mesh(toeHinge, titanium),
        mesh(midBridge, armor),
        mesh(dorsalSpine, titanium),
        mesh(heelCage, armor),
        mesh(heelSpur, titanium),
        mesh(ankleYoke, armor),
        mesh(hubOut, titanium),
        mesh(hubCore, chassis),
        mesh(hubPin, steel),
        mesh(hubRing, glow),
        mesh(hubIn, titanium),
        mesh(hubInPin, steel),
        mesh(heelTick, glow),
        mesh(toeTick, glow),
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
    const suit = this.mSuit = T('#0b0c10', { gloss: 0, rimK: 1.22, keep: 0.0, lines: true });
    {
      const SL = SUIT_LINES.clyde, U = suit.uniforms;
      U.uLN.value = SL.length;
      SL.forEach((l, i) => { U.uL0.value[i].set(l[1], l[2], l[3], l[4]); U.uL1.value[i].set(l[0], l[5] / 1000, l[7], l[6]); });
      U.uLen.value.set(b.torso, b.ua + b.fa, b.th + b.sh, (b.neck + b.headR) * 0.8);
      U.uLineCol.value.set(SUIT_WHITE.clyde);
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
        v: 0.285,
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

    // Articulated MECHANICAL Cyber-Foot Chassis
    for (const side of ['R', 'L']) P.push(this.clydeTankBoot(side, mesh, T));

    this.neck.mesh.material = suit;
    // Stylized Non-Fingered Alien-X Cyber-Hand Blades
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
    const cloth = this.mCloth = T('#191b23', { rimK: 1.02, keep: 0.30, side: THREE.DoubleSide });
    this.clydeTankClothes(T, loft, mesh, cloth);
    if (this.torsoRows.sheetBase && this.shells[0]) {
      const legs = ['R', 'L'].map((side) => this.parts.find((p) => p.k === 'limb' && p.ch === 'leg' + side && p.cloth));
      this.trousers = new Trousers(this.shells[0], legs, [cloth, this.mClothFold], 0.24);
      this.dress.add(this.trousers.mesh);
    }
  };

  // ── Custom MECHANICAL Cyber-Exoskeleton Lower Leg (NOT a smooth shin pad!) ──
  // Multi-plate segmented obsidian armor + exposed dark internal actuator frame + large machined titanium knee servo rotor +
  // exposed brushed-steel rear Achilles hydraulic piston + outer exoskeleton tie-rod + crisp mechanical segmentation!
  HeroFigure.prototype.clydeTankGreave = function clydeTankGreave(K, side, lr, plate, joint, trim, tiMat, steelMat, glowMat) {
    const Ls = this.build.sh, N = 12, leg = [], a = 'kn' + side, b = 'ft' + side, sg = side === 'R' ? 1 : -1;
    for (let i = 0; i <= N; i++) {
      const u = 0.5 + 0.48 * i / N;
      leg.push([0, lr(u, 0), Math.max(lr(u, Math.PI / 2), lr(u, -Math.PI / 2)), lr(u, Math.PI)]);
    }
    // Powerful heavy-tank mechanical cyber-calf profile (strong muscular silhouette tapering cleanly into mechanical ankle yoke!)
    const GRV = [
      [0.00, 0.094, 0.096, 0.084],
      [0.10, 0.104, 0.108, 0.102],
      [0.24, 0.104, 0.114, 0.118], // substantial heavy-tank calf cowling!
      [0.40, 0.090, 0.098, 0.104],
      [0.54, 0.072, 0.076, 0.078], // mechanical waist step revealing inner frame + rear piston!
      [0.68, 0.062, 0.065, 0.064],
      [0.82, 0.058, 0.061, 0.060], // locks into the mechanical ankle servo yoke!
      [0.92, 0.059, 0.062, 0.060],
    ];
    const grv = (q, k) => {
      let i = 0;
      while (i < GRV.length - 2 && q > GRV[i + 1][0]) i++;
      const A = GRV[i], B = GRV[i + 1], x = clamp01(q) * N, j = Math.min(N - 1, Math.floor(x));
      return Math.max(lerp(A[k], B[k], clamp01((q - A[0]) / (B[0] - A[0]))), lerp(leg[j][k], leg[j + 1][k], x - j) + 0.003);
    };
    const rOut = (q, a2) => {
      const c = Math.cos(a2), s2 = Math.sin(a2) ** 2;
      return grv(q, c > 0 ? 1 : 3) * (1 - s2) + grv(q, 2) * s2;
    };
    const at = { a, b, ref: 'knee' };
    const keel = (k, w = 0.56) => (a2) => k * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / w);
    const plateAt = (q0, q1, a0, a1, mat, { lift = 0, kl = 0, cols = 6, rows = 5, t = 0.009, bev = 0.0038 } = {}) => {
      const kf = keel(kl), r = (v, a2 = 0) => rOut(lerp(q0, q1, v), a2) + lift + kf(a2);
      Hard.add(K, Hard.shell({ y0: -q0 * Ls, y1: -q1 * Ls, r, a0, a1, th: t, rows, cols, bev }), mat, at);
    };

    // 1. Dark recessed internal cyber-skeleton actuator core (slim enough so armor plates visibly float/segment over it!)
    plateAt(0.02, 0.88, 0, TAU, joint, { lift: -0.008, cols: 14, rows: 7, t: 0.006 });

    // 2. Articulated Angular Titanium/Obsidian Knee Armor Shield + Dark Mechanical Joint Recess
    const knR = (v, a2) => grv(lerp(0, 0.14, v), 1) + 0.011 + 0.015 * Math.sin(Math.PI * clamp01(v * 0.85 + 0.10)) * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / 0.78);
    Hard.add(K, Hard.shell({ y0: 0.048, y1: -0.092, r: knR, a0: -1.16, a1: 1.16, th: 0.010, rows: 4, cols: 6, bev: 0.0038 }), tiMat, at);
    // Crisp cool-white V-chevron on knee shield
    const knV = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, ang = lerp(-0.62, 0.62, u), vv = lerp(0.74, 0.24, Math.abs(2 * u - 1));
      const y = lerp(0.048, -0.092, vv), r = knR(vv, ang) + 0.0052;
      knV.push([Math.sin(ang) * r, y, Math.cos(ang) * r]);
    }
    Hard.add(K, buildPipingStrip(knV, 0.0034), glowMat, at);

    // 3. SEGMENTED MULTI-PLATE MECHANICAL SHIN & CALF EXOSKELETON (clear gaps between upper & lower plates!)
    // Upper faceted front shin carapace (q = 0.12..0.52) with sharp central ridge keel
    plateAt(0.12, 0.52, -1.28, 1.28, plate, { lift: 0.003, kl: 0.015, cols: 6, rows: 6, t: 0.010, bev: 0.0042 });
    // Machined titanium mid-shin clamping collar separating upper & lower shin armor plates (q = 0.53..0.59)!
    plateAt(0.53, 0.59, -1.42, 1.42, tiMat, { lift: 0.005, kl: 0.009, cols: 6, rows: 2, t: 0.009, bev: 0.0032 });
    // Lower faceted shin armor segment (q = 0.60..0.82)
    plateAt(0.60, 0.82, -1.24, 1.24, plate, { lift: 0.002, kl: 0.010, cols: 6, rows: 4, t: 0.009, bev: 0.0036 });

    // Separate sculpted outer & inner calf actuator cowlings leaving a REAL OPEN REAR ACHILLES CHANNEL!
    plateAt(0.12, 0.50, sg > 0 ? 1.44 : -Math.PI + 0.42, sg > 0 ? Math.PI - 0.42 : -1.44, plate, { lift: 0.002, cols: 6, rows: 6, t: 0.009 });
    plateAt(0.12, 0.48, sg > 0 ? -Math.PI + 0.42 : 1.44, sg > 0 ? -1.44 : Math.PI - 0.42, trim, { lift: 0.001, cols: 6, rows: 6, t: 0.0085 });
    // Upper rear titanium piston manifold bracket housing the top of the Achilles hydraulics!
    plateAt(0.28, 0.46, Math.PI - 0.48, Math.PI + 0.48, tiMat, { lift: 0.005, cols: 4, rows: 3, t: 0.009 });

    // 4. EXPOSED BRUSHED-STEEL REAR ACHILLES HYDRAULIC PISTONS (unmistakably mechanical from side, 3/4, and back!)
    // Outer cylinder sleeve (upper half) + bright steel piston rod (lower half) descending straight into the heel anchor!
    const zTop = -(grv(0.42, 3) + 0.006), zMid = -(grv(0.62, 3) + 0.010), zBot = -(grv(0.84, 3) + 0.014);
    Hard.add(K, Hard.strut([0, -0.40 * Ls, zTop], [0, -0.62 * Ls, zMid], 0.0115), tiMat, at);
    Hard.add(K, Hard.strut([0, -0.60 * Ls, zMid], [0, -0.86 * Ls, zBot], 0.0072), steelMat, at);
    // Twin secondary diagonal micro-actuators flanking the main Achilles cylinder!
    for (const dx of [-0.022, 0.022]) {
      Hard.add(K, Hard.strut([dx, -0.44 * Ls, zTop + 0.008], [dx * 0.72, -0.78 * Ls, zBot + 0.008], 0.0046), steelMat, at);
    }

    // 5. LARGE MACHINED KNEE SERVO-JOINT ROTORS (outer + inner) + LATERAL EXOSKELETON TIE-ROD STRUT!
    const yk = -0.072, xk = grv(0.12, 2) + 0.005, so = -sg;
    Hard.add(K, Hard.disc(0.036, 0.018, 18), tiMat, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.023, 0.021, 16), joint, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.011, 0.024, 14), steelMat, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.ring(0.025, 0.0295), null, { ...at, off: [xk + 0.0105, yk, -0.004], side: so }, true);
    Hard.add(K, Hard.disc(0.024, 0.015, 14), tiMat, { ...at, off: [-xk, yk, -0.004], side: so });
    // Exposed machined titanium outer tie-rod linking knee servo rotor straight down along outer shin to ankle servo!
    const xRodTop = so * (grv(0.16, 2) + 0.009), xRodBot = so * (grv(0.80, 2) + 0.009);
    Hard.add(K, Hard.strut([xRodTop, -0.14 * Ls, -0.004], [xRodBot, -0.82 * Ls, -0.006], 0.0068), tiMat, at);
    // Mechanical clamping collar ring halfway down the tie-rod
    Hard.add(K, Hard.disc(0.012, 0.012, 12), steelMat, { ...at, off: [lerp(xRodTop, xRodBot, 0.56) * so, -0.56 * Ls, -0.005], side: so });

    // 6. Clean cool-white mechanical telemetry seam lines along the shin keel & mid-shin collar
    Hard.add(K, Hard.seam(-0.14 * Ls, -0.50 * Ls, (v) => rOut(lerp(0.14, 0.50, v), 0) + 0.019, 0, 0.0024), null, at, true);
    Hard.add(K, Hard.seam(-0.62 * Ls, -0.80 * Ls, (v) => rOut(lerp(0.62, 0.80, v), 0) + 0.013, 0, 0.0022), null, at, true);
    Hard.add(K, Hard.band(-0.56 * Ls, rOut(0.56, 0) + 0.015, -0.82, 0.82, 0.0028), null, at, true);
  };

  // ── 5. Clyde C3 Outfit: Bare PCB Torso + Monolith Cyberdeck + COOL BAGGY STRUCTURED TECHWEAR PANTS + Wing-Panels + Mecha Legs ──
  HeroFigure.prototype.clydeTankClothes = function clydeTankClothes(T, loft, mesh, cloth) {
    const P = this.parts, LR = this.limbR, push = 0.014;
    const noFire = { value: new V3() };
    cloth.uniforms.uAlbedo.value.set('#1d2029');
    cloth.uniforms.uKeep.value = 0.38;
    cloth.uniforms.uSheen.value = 0.014;
    cloth.uniforms.uFireDir = noFire;
    cloth.uniforms.uBandLo.value = 0.80;
    cloth.uniforms.uBandHi.value = 0.96;

    const fold = this.mClothFold = T('#14171e', { rimK: 0.78, keep: 0.40, side: THREE.DoubleSide });
    fold.uniforms.uFireDir = noFire;
    const beltMat = T('#262c3a', { gloss: 0.34, rimK: 1.24, keep: 0.36 });
    beltMat.uniforms.uFireDir = noFire;
    const plate = this.mMechArmor || this.plateMat(T);
    plate.uniforms.uFireDir = noFire;
    const joint = this.mJoint = this.mMechCore || T('#0e1016', { gloss: 0.16, rimK: 1.04, keep: 0.10 });
    joint.uniforms.uFireDir = noFire;
    const trim = this.mTrim = T('#303748', { gloss: 0.42, rimK: 1.28, keep: 0.30 });
    trim.uniforms.uFireDir = noFire;
    const tiMat = this.mMechTi || T('#3a4254', { gloss: 0.58, rimK: 1.40, keep: 0.34 });
    tiMat.uniforms.uFireDir = noFire;
    const steelMat = this.mMechSteel || T('#6b7790', { gloss: 0.84, rimK: 1.52, keep: 0.52 });
    steelMat.uniforms.uFireDir = noFire;
    const wingMat = T('#202530', { gloss: 0.14, rimK: 1.08, keep: 0.38, side: THREE.DoubleSide });
    wingMat.uniforms.uSheen.value = 0.010;
    wingMat.uniforms.uFireDir = noFire;
    wingMat.uniforms.uBandLo.value = 0.80;
    wingMat.uniforms.uBandHi.value = 0.96;

    const steel = this.steel = Hard.kit(this.dress, SUIT_WHITE.clyde);
    if (this.mBootGlow) steel.glow.push(this.mBootGlow);
    for (const g of (this._cTankGlows || [])) steel.glow.push(g);
    const glowMat = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true, side: THREE.DoubleSide });
    steel.glow.push(glowMat);

    // 1. Pelvic Shell & Structured Wide Obsidian Tech-Waistband (NO hemp rope, NO torso straps!)
    const dip = (th) => 0.016 * lobe(th, Math.PI * 1.5, 0.65);
    const top = (th) => 0.192 - dip(th);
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

    P.push({
      k: 'torso',
      l: loft(9, 48, beltMat),
      vs: [0.088, 0.098, 0.114, 0.130, 0.152, 0.172, 0.188, 0.204, 0.216],
      offTh: (v, th) => {
        const edge = sstep(0.088, 0.104, v) * (1 - sstep(0.200, 0.216, v));
        const groove = (v > 0.122 && v < 0.135) || (v > 0.170 && v < 0.183) ? -0.0035 : 0;
        const facet = 0.0045 * (lobe(th, Math.PI / 2, 0.35) + lobe(th, Math.PI * 1.5, 0.45));
        return push + 0.005 + (0.015 + groove + facet) * edge;
      },
      dip,
      dipW: () => 1,
    });

    // Draft C3 Front Clasp Buckle
    {
      const bg = new THREE.Group();
      const base = new THREE.Mesh(
        clydeArmorSection([
          [-0.011, 0.062, -0.033, 0.033, 0, 0.011, 0.011],
          [0.018, 0.050, -0.025, 0.025, 0, 0.009, 0.009],
        ], 0),
        tiMat,
      );
      base.frustumCulled = false; bg.add(base);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.022, 0.011), joint);
      housing.position.set(0, 0, 0.0155); housing.frustumCulled = false; bg.add(housing);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.0088, 0.005), glowMat);
      bar.position.set(0, 0, 0.021); bar.frustumCulled = false; bg.add(bar);
      this.dress.add(bg);
      P.push({ k: 'tmount', m: bg, v: 0.152, th: Math.PI / 2, off: push + 0.020 });
    }

    // Rear Docked Year 7755 Firmware Hardware Module
    {
      const rg = new THREE.Group();
      const slab = new THREE.Mesh(
        clydeArmorSection([
          [-0.014, 0.076, -0.033, 0.033, 0, 0.010, 0.010],
          [0.022, 0.064, -0.026, 0.026, 0, 0.008, 0.008],
        ], 0),
        plate,
      );
      slab.frustumCulled = false; rg.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.009, 0.012), tiMat);
      rail.position.set(0, 0.015, 0.020); rail.frustumCulled = false; rg.add(rail);
      for (const lx of [-0.027, 0.027]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0038, 0.004), glowMat);
        led.position.set(lx, -0.010, 0.0235); led.frustumCulled = false; rg.add(led);
      }
      this.dress.add(rg);
      P.push({ k: 'tmount', m: rg, v: 0.142, th: Math.PI * 1.5, off: push + 0.020 });
    }

    // 2. COOL BAGGY STRUCTURED ARCHITECTURAL TECHWEAR PANTS (Draft C3's exact silhouette!)
    // Widens cleanly into stylish crisp baggy drop volume down to lower thigh (0.154-0.160 m with structured pleats),
    // then cinches dramatically inward right above the mechanical knee armor for that unmistakable silhouette contrast!
    // [u, outside, inside, front, back]
    const PANT = [
      [-0.04, 0.126, 0.112, 0.128, 0.112],
      [0.08, 0.140, 0.118, 0.142, 0.122],
      [0.24, 0.154, 0.124, 0.156, 0.142],
      [0.37, 0.162, 0.126, 0.164, 0.152], // cool baggy structured techwear volume popping cleanly below the wing-panels!
      [0.425, 0.152, 0.120, 0.154, 0.144], // crisp tapered blouse break right above the knee!
      [0.455, 0.104, 0.098, 0.108, 0.102], // dramatic sharp cinch into the mechanical knee collar!
      [0.485, 0.094, 0.092, 0.098, 0.094],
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
      const l = loft(28, 40, cloth);
      // Crisp vertical architectural dark-fold pleat channels (gives Draft C3's structured baggy street-techwear look!)
      const foldSector = (i, j) => {
        const th = (j + 0.5) / l.S * TAU;
        return Math.cos(th * 5) < -0.35;
      };
      P.push({
        k: 'limb',
        ch: 'leg' + side,
        l,
        u0: -0.04,
        u1: 0.485,
        wide: true,
        caps: 'clyde',
        outA,
        foldSector,
        cloth: { w: (u) => sstep(0.12, 0.28, u) * (1 - sstep(0.41, 0.46, u)), grav: 1, shape: 0.18, hold: 0.84, air: 2.6, flap: 0.45, max: 0.016, bend: 0.28, bendU: 0.28, damp: 0.07 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th);
          const a = pantAt(u, x > 0 ? 3 : 4), b2 = pantAt(u, z > 0 ? 1 : 2);
          const p = lerp(2.25, 2.95, sstep(0.08, 0.38, u)); // crisp architectural squared drape at lower thigh!
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b2, p), -1 / p);
          // Structured vertical street-techwear pleats (deeper near the baggy lower-thigh hem, zero at hip!)
          const pleat = 0.042 * Math.cos(th * 5) * sstep(0.10, 0.37, u) * (1 - sstep(0.42, 0.47, u));
          return box * (1 + pleat);
        },
      });

      // Draft C3 Layered Upper-Outer Architectural Chevron Wing-Panels!
      // Sit crisply over the upper ~62% of the baggy outer thigh so the cool baggy trouser drape pops cleanly below them!
      const wingAt = { a: 'hp' + side, b: 'kn' + side, ref: 'F' };
      const aFront = boneOut * 0.32;
      const aBack = boneOut * 1.54;
      const aLo = Math.min(aFront, aBack), aHi = Math.max(aFront, aBack);
      const yTopFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const rearK = clamp01(-Math.cos(a) * 1.15);
        return lerp(0.092, 0.026, rearK); // zero rear butt poke in side view!
      };
      const yBotFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const da = Math.abs(wrapAngle(a - boneOut)) / (0.61 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const edgeY = Math.cos(a) < 0 ? -Lth * 0.44 : -Lth * 0.40;
        return lerp(edgeY, -Lth * 0.64, Math.pow(outerK, 0.85)); // lets the cool baggy lower-thigh pant pop out below!
      };
      // Hugs cleanly just outside the baggy trouser profile!
      const wingR = (v, a2) => {
        const da = Math.abs(wrapAngle(a2 - boneOut)) / (0.61 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const rearTuck = Math.max(0, -Math.cos(a2)) * 0.018;
        const hipFlush = lerp(0.132, 0.142, outerK) - rearTuck;
        const flareOut = lerp(0.008, 0.040, Math.pow(outerK, 0.78)) * Math.pow(v, 0.88);
        return hipFlush + flareOut;
      };
      Hard.add(steel, buildWingPanel(yTopFn, yBotFn, wingR, aLo, aHi, 0.009, 8, 12), wingMat, wingAt);

      const ptOnWing = (v, u) => {
        const a = lerp(aLo, aHi, u);
        const y = lerp(yTopFn(u), yBotFn(u), v);
        const rr = wingR(v, a, u) + 0.0048;
        return [Math.sin(a) * rr, y, Math.cos(a) * rr];
      };
      const frontEdge = [], backEdge = [], botEdge = [], midAccent = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        frontEdge.push(ptOnWing(v, 0.015));
        backEdge.push(ptOnWing(v, 0.985));
      }
      for (let i = 0; i <= 16; i++) botEdge.push(ptOnWing(0.985, i / 16));
      for (let i = 0; i <= 8; i++) midAccent.push(ptOnWing(lerp(0.06, 0.46, i / 8), 0.50));
      Hard.add(steel, buildPipingStrip(frontEdge, 0.0040), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(backEdge, 0.0040), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(botEdge, 0.0042), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(midAccent, 0.0022), glowMat, wingAt);

      // MECHANICAL Exoskeleton Cyber-Leg (segmented plates, titanium knee servo rotor, exposed steel Achilles pistons & tie-rod!)
      this.clydeTankGreave(steel, side, lr, plate, joint, trim, tiMat, steelMat, glowMat);
    }

    // 3. Left Forearm — Sleek Monolith Obsidian Cyberdeck (scaled seamlessly onto his buff forearm!)
    this.clydeCyberdeck(steel, T, LR.armL, plate, joint, tiMat, glowMat);

    // 4. Right Forearm — Minimal Sleek Twin-Band Anodized Gunmetal Wireless Wrist Cuffs
    this.clydeRightCuffs(steel, LR.armR, plate, joint, tiMat, glowMat);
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

    for (let k = 0; k < 8; k++) {
      const f = k / 7, q = lerp(0.30, 0.76, f), y = -q * Lf, aKey = Math.PI - 0.54;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0020;
      const keyGeo = new THREE.BoxGeometry(0.0105, 0.012, 0.0044);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    for (let k = 0; k < 4; k++) {
      const f = (k + 0.5) / 4, q = lerp(0.32, 0.74, f), y = -q * Lf, aKey = Math.PI - 0.80;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0018;
      const keyGeo = new THREE.BoxGeometry(0.0085, 0.018, 0.0040);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    for (let k = 0; k < 6; k++) {
      const f = k / 5, q = lerp(0.34, 0.74, f), y = -q * Lf, aKey = Math.PI + 0.62;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0018;
      const keyGeo = new THREE.BoxGeometry(0.0088, 0.0115, 0.0040);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }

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

  const _cHa = new V3(), _cHb = new V3(), _cHc = new V3(), _cHm = new THREE.Matrix4();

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
    if (this.mSuit?.uniforms?.uTI) this.mSuit.uniforms.uTI.value = Settings.get('bodyMarks');
    if (this.con?.ui) {
      const wt = ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk);
      for (const mt of this.con.ui) mt.uniforms.uLit.value = FX.lit * (0.95 + 0.95 * wt);
    }

    for (const [i, el, ha, sd] of [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      const h = this.hands[i], t = this.thumbs[i];
      if (!h || !t || !el || !ha) continue;
      h.visible = t.visible = true;
      _cHa.subVectors(ha, el).normalize();
      _cHb.copy(J.cRt).multiplyScalar(-sd * 0.92).addScaledVector(J.cF, -0.38);
      _cHb.addScaledVector(_cHa, -_cHb.dot(_cHa));
      if (_cHb.lengthSq() < 1e-6) _cHb.copy(J.cF);
      _cHb.normalize();
      _cHc.crossVectors(_cHa, _cHb).normalize();
      _cHm.makeBasis(_cHc, _cHa, _cHb);
      h.quaternion.setFromRotationMatrix(_cHm);
      h.position.copy(ha);
      const G = this.guns;
      const grip = !!G && (i ? G.smgL?.visible : G.pistol?.visible || G.shotgun?.visible || G.sniper?.visible || G.smgR?.visible || G.cannon?.visible);
      const lenK = grip ? 0.78 : 1.04;
      h.scale.set(sd * s * 0.98, s * lenK, s * (grip ? 1.15 : 0.96));

      t.quaternion.copy(h.quaternion);
      t.position.copy(ha)
        .addScaledVector(_cHa, 0.038 * s)
        .addScaledVector(_cHc, sd * 0.042 * s)
        .addScaledVector(_cHb, 0.012 * s);
      t.scale.set(sd * s * 0.95, s * (grip ? 0.88 : 1.0), s * 0.95);
    }

    return res;
  };
})();
