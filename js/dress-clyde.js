// ─── Counterstance · Clyde 7755 Alien-X Tank (DRAFT, cLook = 'C', 2026-12-10) ───────────────────────────────────────────
// Built per the director's direction:
//   - Upper body: monstrously huge, wide Alien-X inverted-triangle tank (~2.20 m, ~3.4-3.7 heads outer shoulder span,
//     sweeping unbroken trapezius shelf, proud heroic chest & strong heroic arms), 100% smooth uninterrupted flat void-black
//     with ZERO internal muscle lines/pec mounds/specular highlights, crisp Alien-X white edge contour, and Clyde's earlier
//     45-deg PCB circuit bus + circular lumbar core.
//   - Completely bare above the waist (zero torso straps, zero harness, zero chest cloth).
//   - Head & hair: pure smooth faceless Alien-X wedge mask + slanted glowing cool-white eyes + sleek flush behind-ear/temple
//     Year 7755 neural debug bar (no realistic human ears) + high bun clasped in a machined silver-gunmetal ring with a full,
//     sweeping layered flame-mane plume and sharp cheek-framing lock.
//   - Year 7755 keyboard-warrior tech gear (strictly monochrome Counterstance palette):
//     * Left forearm: sculpted monolith obsidian cyberdeck housing a live curved dark-glass terminal + glowing cool-white
//       backlit chord-keyboard key row on the front-outer bevel + armored cyber-glove backplate.
//     * Right forearm: minimal twin-band anodized gunmetal wireless wrist cuffs with cool-white status ticks.
//     * Waist & thighs (Draft C3): wide chamfered obsidian tech-waistband with flush illuminated white front status-bar clasp
//       and docked rear firmware module; sleek tailored matte jet-black architectural tapered trousers framed by razor-sharp
//       angular chevron outer-thigh wing panels tucked flush at the belt with continuous cool-white edge piping, locked at the
//       knee by machined angular knee-guard collars with white V-trim.
//     * Lower legs & feet: sleek curved obsidian cyber-greaves with glowing white vertical seams into angular lugged boots.
// Isolated here (loaded right after dress-figure.js) so Vee and Clyde A/B remain bit-identical while C is a DRAFT.
'use strict';

(() => {
  if (typeof Variant === 'undefined' || !Variant.defs?.cLook || typeof HeroFigure === 'undefined') return;

  // Register DRAFT option C on His look (Try options -> Clyde -> His look -> 7755 Tank)
  if (!Variant.defs.cLook.opts.some((o) => o[0] === 'C')) {
    Variant.defs.cLook.opts.push([
      'C',
      '7755 Tank (DRAFT)',
      'monstrous wide Alien-X void-black tank, bare PCB-traced torso, sweeping topknot, monolith forearm cyberdeck, angular wing-panel tech trousers, obsidian greaves and lugged boots',
    ]);
  }
  const isClydeC = () => Variant.is('cLook', 'C');

  // ── 1. Monstrously wide Alien-X Tank proportions & smooth zero-muscle-detail anatomy ──
  // Height ~2.20 m (~9.5 heads tall, towering ~35 cm over Vee).
  // Broad angular Alien-X inverted-triangle shoulders: sw = 0.278 (55.6 cm joint span) + smooth sculptural deltoids
  // -> ~0.78-0.84 m outer span (~3.4-3.6 heads tall / ~4.9 head widths) tapering cleanly to a tight 0.34 m waist!
  const CLYDE_C_BUILD = {
    hipW: 0.118,
    hipH: 1.15,
    torso: 0.635,
    neck: 0.165,
    headR: 0.106,
    ua: 0.370,
    fa: 0.358,
    th: 0.555,
    sh: 0.595,
    sw: 0.278,
    r: { torsoW: 0.296, torsoD: 0.166, ua: 0.102, fa: 0.080, th: 0.108, sh: 0.084, neck: 0.092 },
  };
  const CLYDE_C_BULK = { chest: 1.0, arms: 1.0, neck: 1.0, neckTop: 0.0 };

  // Smooth monolithic Alien-X tank torso rows (bust & glute lobes = 0: ZERO pec mounds, ZERO abdominal grooves).
  // Dramatic inverted-triangle V-taper: tight athletic ~33.5 cm waist -> massive ~59 cm upper chest & lats.
  const CLYDE_C_TORSO = [
    [-0.26, 0.030, 0.040, 0.052, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.22, 0.068, 0.082, 0.092, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.14, 0.136, 0.116, 0.122, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.06, 0.158, 0.122, 0.126, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.04, 0.164, 0.118, 0.122, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.16, 0.166, 0.114, 0.118, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.28, 0.178, 0.118, 0.122, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.40, 0.212, 0.132, 0.134, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.52, 0.248, 0.148, 0.146, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.64, 0.276, 0.164, 0.156, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.74, 0.292, 0.172, 0.162, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.82, 0.298, 0.166, 0.158, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.88, 0.296, 0.156, 0.152, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // Sweeping unbroken Alien-X trapezius roof: flows cleanly from strong column neck at ~20-deg slope right over the deltoid
  // crest with ZERO concave pinch or bowling-ball shoulder step!
  // (Pre-compensated above dz=0.03 because suitShape applies HEAD_SHEET.clyde.girth & 0.75 neck taper to look.yoke.)
  const CLYDE_C_YOKE = [
    [-0.06, 0.300, 0.162, 0.158, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.02, 0.312, 0.154, 0.154, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.015, 0.316, 0.142, 0.148, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.044, 0.288, 0.126, 0.140, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.074, 0.228, 0.106, 0.128, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.104, 0.164, 0.088, 0.118, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.134, 0.126, 0.078, 0.110, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.164, 0.118, 0.074, 0.104, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.194, 0.114, 0.072, 0.100, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.224, 0.106, 0.068, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // BODY_SHEET.clydeC: iconic Alien-X inverted-triangle monolith (torsoPx = 365 -> * 0.635 / 365 = 0.0017397 m/px).
  // Chest/lats ~344 px (59.8 cm wide), athletic waist 190 px (33.1 cm), proud chest depth 100/92 px (~33.4 cm),
  // strong sculpted heroic arms (no Popeye spheres!) and sleek athletic legs supporting tailored Draft C3 wing trousers.
  BODY_SHEET.clydeC = {
    torso: [
      [-0.228, 34, 26, 32, 2.05],
      [-0.158, 156, 62, 68, 2.15],
      [-0.070, 188, 68, 74, 2.20],
      [0.000, 192, 68, 72, 2.25],
      [0.132, 190, 66, 68, 2.30],
      [0.263, 202, 68, 70, 2.35],
      [0.395, 240, 76, 76, 2.38],
      [0.508, 286, 86, 84, 2.40],
      [0.614, 320, 96, 90, 2.42],
      [0.719, 340, 100, 93, 2.42],
      [0.789, 346, 98, 92, 2.38],
      [0.877, 344, 88, 88, 2.28],
      [0.929, 314, 78, 84, 2.18],
      [0.982, 250, 66, 78, 2.10],
      [1.035, 174, 52, 70, 2.05],
      [1.087, 122, 42, 64, 2.02],
    ],
    torsoPx: 365,
    // Sculpted, heroic Alien-X tank arms: smooth deltoid flowing seamlessly out of the sweeping yoke -> strong tapered forearm & wrist
    upperArm: {
      span: 195,
      rows: [
        [0.00, 96, 52, 52, 2.20],
        [0.20, 110, 58, 58, 2.22],
        [0.40, 104, 55, 55, 2.20],
        [0.60, 95, 50, 50, 2.18],
        [0.80, 85, 45, 45, 2.16],
        [1.00, 74, 40, 40, 2.18],
      ],
    },
    forearm: {
      span: 180,
      rows: [
        [0.00, 74, 40, 40, 2.18],
        [0.20, 88, 46, 45, 2.28],
        [0.38, 86, 45, 44, 2.32],
        [0.58, 74, 39, 38, 2.30],
        [0.78, 58, 31, 30, 2.26],
        [1.00, 44, 25, 25, 2.22],
      ],
    },
    thigh: {
      span: 278,
      rows: [
        [0.00, 118, 60, 68, 2.12],
        [0.18, 116, 62, 68, 2.12],
        [0.38, 106, 59, 62, 2.15],
        [0.60, 92, 52, 53, 2.16],
        [0.82, 78, 45, 44, 2.20],
        [1.00, 66, 39, 36, 2.28],
      ],
    },
    shin: {
      span: 280,
      rows: [
        [0.00, 66, 39, 36, 2.28],
        [0.16, 80, 38, 46, 2.25],
        [0.32, 78, 33, 45, 2.25],
        [0.50, 62, 26, 34, 2.30],
        [0.70, 50, 22, 27, 2.32],
        [0.86, 44, 21, 23, 2.30],
        [1.00, 46, 23, 23, 2.25],
      ],
    },
    fit: { arm: 1.0, leg: 0.86 },
  };

  // ── 2. Smooth Faceless Alien-X Wedge Head & Sweeping Layered Flame-Mane Topknot ──
  HEAD_SHEET.clydeC = {
    girth: 0.92,
    size: 0.985,
    eye: [0.54, 1.32, 1.22, 0, -0.10, 0.088],
    bridgeY: 0.16,
    socketY: -0.02,
    c0: [0, -0.4, 0.2],
    c1: [0, 0.1, 0.1],
    square: 0.16,
    wide: 1.15,
    sections: [
      [-1.00, 0.17, 0.49, 0.25],
      [-0.94, 0.225, 0.55, 0.08],
      [-0.82, 0.315, 0.60, -0.19],
      [-0.60, 0.450, 0.635, -0.54],
      [-0.36, 0.545, 0.640, -0.71],
      [-0.12, 0.590, 0.630, -0.88],
      [0.12, 0.615, 0.632, -0.97],
      [0.34, 0.625, 0.618, -1.00],
      [0.58, 0.590, 0.575, -0.94],
      [0.79, 0.480, 0.450, -0.78],
      [0.93, 0.280, 0.220, -0.45],
      [1.00, 0.020, -0.040, -0.16],
    ],
  };

  // Full sweeping topknot bun & rich layered anime flame-mane plume (~2.0-2.1h profile depth matching concept_8 / Draft C3!)
  const CLYDE_C_BUN = { at: [0, 1.02, -1.04], r: [0.54, 0.50, 0.50], axis: [0, 0.72, 0.69] };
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
    for (const [aE, sE, aG, sG, L, w, face, flick = 0] of [
      // Upper sweeping crest over the bun
      [-8, 0.08, 42, 0.18, 1.48, 0.22, 1, 0.15],
      [2, -0.22, 66, -0.72, 2.25, 0.25, 0, 0.17],
      [8, 0.18, 60, 0.62, 1.95, 0.24, 1, 0.15],
      [16, -0.42, 82, -1.18, 2.52, 0.26, 0, 0.18],
      // Main back-swept arching flame blades (bold ~2.0-2.1h profile sweep matching Draft C3 / concept_8!)
      [24, -0.16, 102, -0.40, 2.86, 0.27, 1, 0.18],
      [26, 0.24, 100, 0.42, 2.40, 0.25, 0, 0.15],
      [36, -0.56, 118, -0.88, 2.94, 0.27, 1, 0.17],
      [38, 0.42, 118, 0.68, 2.48, 0.25, 1, 0.15],
      // Long lower-rear arching tails curving smoothly down behind the nape
      [50, -0.12, 148, -0.18, 2.76, 0.27, 1, 0.15],
      [54, -0.54, 154, -0.50, 2.62, 0.25, 1, 0.16],
      [54, 0.38, 154, 0.38, 2.26, 0.24, 0, 0.13],
      [68, -0.90, 178, -0.20, 2.54, 0.24, 1, 0.14],
      [70, 0.86, 178, 0.20, 2.22, 0.23, 1, 0.12],
      // Iconic swept-out side sickles visible from front & 3/4
      [14, -1.02, 108, -1.95, 2.55, 0.26, 1, 0.18],
      [36, -1.78, 156, -1.02, 2.58, 0.26, 1, 0.15],
      [54, -2.25, 174, -0.52, 2.15, 0.23, 0, 0.14],
      [24, -0.92, 114, -1.68, 2.28, 0.24, 0, 0.16],
      // Balancing flare to his left
      [24, 1.02, 86, 1.42, 1.44, 0.21, 1, 0.12],
      [48, 1.42, 138, 1.02, 1.48, 0.21, 0, 0.10],
      // Core volume blades eliminating any spoke gaps at the knot base
      [4, -0.58, 48, -1.02, 1.32, 0.22, 0],
      [18, 0.62, 68, 0.82, 1.22, 0.21, 1],
      [38, -0.82, 104, -1.05, 1.44, 0.23, 1],
      [42, 0.22, 120, 0.22, 1.52, 0.23, 0],
      [44, -0.28, 118, -0.36, 1.58, 0.23, 0],
    ]) {
      const e = dir(aE, sE), g = dir(aG, sG);
      const cx = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const n = nrm(face ? cx : [e[0] - g[0], e[1] - g[1], e[2] - g[2]]);
      const bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
      const draw = Math.hypot(bn[0] * 0.70, bn[1], bn[2] * 0.99);
      const subs = L > 1.3 ? [[0, 1, 1, 0, 0], [0.76, 0.78, 0.74, 0.28, 0.16], [-0.72, 0.62, 0.64, -0.34, 0.28]] : [[0, 1, 1, 0, 0], [0.72, 0.72, 0.70, 0.32, 0.18]];
      for (const [off, kl, kw, part, lift] of subs) {
        const N = 8, d0 = 0.14, gg = nrm([g[0] + bn[0] * part, g[1] + bn[1] * part, g[2] + bn[2] * part]), pts = [];
        let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0;
        pts.push(HU(X, Y, Z));
        for (let i = 1; i <= N; i++) {
          const t = i / N, d = slerp(e, gg, sstep(0.04, 0.84, t) - flick * 2.1 * sstep(0.7, 1, t));
          const st = (L * kl - d0) / N, o = off * w * sstep(0, 0.35, t), l = lift * w * sstep(0, 0.35, t);
          X += d[0] * st; Y += d[1] * st; Z += d[2] * st;
          pts.push(HU(X + bn[0] * o + n[0] * l, Y + bn[1] * o + n[1] * l, Z + bn[2] * o + n[2] * l));
        }
        out.push({ flow: true, flowK: 0.60 * L * kl / 2.82, flame: 2.7, blade: true, w: w * kw * 0.90 / draw, flat: 0.48, seg: 24, sides: 10, rootFade: 0.10, worldPts: pts, up: [n[0] * 0.70, n[1], n[2] * 0.99] });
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
      const v = r[0], blend = sstep(0.14, 0.34, v) * (1 - sstep(0.90, 1.02, v));
      const w = headSection(measured, v, 1), f = headSection(measured, v, 2), bk = headSection(measured, v, 3);
      const a = r.slice();
      a[1] = lerp(r[1], w, blend);
      a[2] = lerp(r[2], f, blend);
      a[3] = lerp(r[3], bk, blend);
      a[4] = 0; // ZERO pectoral mounds
      a[5] = 0; // ZERO glute bumps
      return a;
    });
    torsoRows.monotone = true;
    torsoRows.sheetBase = S.torsoRows;
    torsoRows.sheetAnchor = [0.14, 0.28, 1.04, 1.12];
    torsoRows.sheetPower = torsoRows.map((r) => [
      r[0],
      lerp(2.2, headSection(measured, r[0], 4), sstep(0.14, 0.34, r[0]) * (1 - sstep(0.90, 1.02, r[0]))),
    ]);
    // ZERO internal muscle dimples/creases — pure smooth Alien-X void-black monolith
    torsoRows.sheetFeatures = [];
    const limbRows = (a, c, L0, L1) => {
      const A = D[a], C = D[c], e = L0 / (L0 + L1), fit = D.fit[a === 'upperArm' ? 'arm' : 'leg'];
      const rows = A.rows.map(([t, w, f, bk, p]) => [t * e, w / 2 * L0 / A.span * fit, f * L0 / A.span * fit, bk * L0 / A.span * fit, p]);
      for (const [t, w, f, bk, p] of C.rows.slice(1)) rows.push([e + t * (1 - e), w / 2 * L1 / C.span * fit, f * L1 / C.span * fit, bk * L1 / C.span * fit, p]);
      return rows;
    };
    const arms = limbRows('upperArm', 'forearm', b.ua, b.fa), legs = limbRows('thigh', 'shin', b.th, b.sh);
    // Smooth monolithic Alien-X arms: tuck the deltoid cap gently under the sweeping trapezius roof (zero bowling-ball bulge or idle step!)
    const armRad = S.armRad.map((old) => (u, th) => {
      const blend = sstep(0.08, 0.24, u) * (1 - sstep(0.90, 0.99, u));
      const cap = u < 0.16 ? lerp(0.70, 1.0, sstep(-0.04, 0.16, u)) : 1.0;
      return lerp(old(u, th) * cap, sheetLimb(arms, u, th), blend);
    });
    const legRad = (side) => {
      const old = S.legRad(side);
      return (u, th) => {
        const blend = sstep(0.06, 0.22, u) * (1 - sstep(0.86, 0.97, u));
        return lerp(old(u, th), sheetLimb(legs, u, th), blend);
      };
    };
    return { ...S, torsoRows, armRad, legRad, approvedShape: S };
  };

  // ── Helper: custom beveled architectural wing-panel fairing (Draft C3 signature!) ──
  // Builds a crisp curved/faceted geometric wing shield around the outer thigh whose top edge tucks flush under the belt
  // and whose bottom edge angles diagonally down to a sharp outer-thigh point (exact Draft C3 kite/chevron silhouette!),
  // plus continuous glowing cool-white edge piping strips hugging its front, back, and angled bottom borders!
  function buildWingPanel(yTop, yBotFn, rFn, a0, a1, th, rows = 8, cols = 10) {
    const pos = [], idx = [];
    const ring = (row, col, out) => {
      const u = col / cols, v = row / rows;
      const a = lerp(a0, a1, u);
      const y = lerp(yTop, yBotFn(u), v);
      const rr = rFn(v, a, u) + (out ? th * 0.5 : -th * 0.5);
      return [Math.sin(a) * rr, y, Math.cos(a) * rr];
    };
    const R = rows + 1, C = cols + 1;
    // Outer face: 0 .. R*C-1, Inner face: R*C .. 2*R*C-1
    for (const out of [true, false]) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) pos.push(...ring(r, c, out));
    }
    const pushQuad = (a, b, c, d) => { idx.push(a, b, c, b, d, c); };
    const O = (r, c) => r * C + c, I = (r, c) => R * C + r * C + c;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      pushQuad(O(r, c), O(r + 1, c), O(r, c + 1), O(r + 1, c + 1));
      pushQuad(I(r, c), I(r, c + 1), I(r + 1, c), I(r + 1, c + 1));
    }
    // Stitch perimeter walls (top, bottom, front a0, rear a1) so it reads as solid beveled obsidian plate from all angles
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

  // Thin crisp cool-white piping ribbon along a 3D polyline on the wing-panel outer surface
  function buildPipingStrip(pts, width = 0.0044) {
    const pos = [], idx = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(n - 1, i + 1)];
      // Tangent along curve
      const tx = next[0] - prev[0], ty = next[1] - prev[1], tz = next[2] - prev[2];
      // Outward radial normal from thigh axis (x, 0, z)
      const rl = Math.hypot(p[0], p[2]) || 1;
      const nx = p[0] / rl, ny = 0, nz = p[2] / rl;
      // Sideways binormal = cross(n, t)
      let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx = bx / bl * width * 0.5; by = by / bl * width * 0.5; bz = bz / bl * width * 0.5;
      // Offset slightly proud of plate outer face
      const px = p[0] + nx * 0.0022, py = p[1], pz = p[2] + nz * 0.0022;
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
    // Pure void-black faceless Alien-X head (minimal sheen -> zero nose/brow highlights)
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

    // Hair materials: crisp obsidian anime hair, zero orange fire bleed
    const hairMat = this.mHair = T('#15161e', { rimK: 0.95, keep: 0.14 });
    hairMat.uniforms.uSheen.value = 0.032;
    hairMat.uniforms.uBandLo.value = 0.90;
    hairMat.uniforms.uBandHi.value = 0.99;
    hairMat.uniforms.uFireDir = { value: new V3() };
    const capMat = T('#15161e', { rimK: 0.92, keep: 0.14, side: THREE.DoubleSide });
    capMat.uniforms.uSheen.value = 0.036;
    capMat.uniforms.uFireDir = { value: new V3() };

    this.hairM = mesh(hairGeometry(b.headR, CLYDE_B_CAP, CLYDE_B_COMB, this.skullFn, false, [216, 40, 0.64]), capMat);
    this.hairC = clumpHair(b.headR, HAIR.clydeTank, this.skullFn);
    this.clumpM = mesh(this.hairC.geo, hairMat);

    // ZERO realistic human ears! Draft C3 sleek flush behind-ear/temple Year 7755 neural debug bar
    // (machined silver-gunmetal rail + crisp hairline cool-white status indicator hugging the skull)
    const barMat = T('#4a5264', { gloss: 0.55, rimK: 1.38, keep: 0.42 });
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
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0032, 0.028), barGlow);
      tick.position.set(sd * 0.0034, 0, -0.002);
      tick.frustumCulled = false;
      gBar.add(tick);
      gBar.position.set(p0.x * 1.025, p0.y + 0.006, p0.z - 0.003);
      gBar.rotation.set(0.18, sd * -0.16, 0);
      gBar.scale.set(1 / this.headS[0], 1 / this.headS[1], 1 / this.headS[2]);
      this.headM.add(gBar);
    }

    // Machined brushed silver-gunmetal topknot ring clasp (Draft C3 — crisp metallic read against jet-black hair!) + fuller bun
    this.hairStyle = { tie: [0.82, 0.68] };
    const knot = this.tieM = new THREE.Group();
    const claspMat = T('#586074', { gloss: 0.72, rimK: 1.45, keep: 0.48 });
    claspMat.uniforms.uFireDir = { value: new V3() };
    const claspTrim = T('#242834', { gloss: 0.40, rimK: 1.22, keep: 0.24 });
    claspTrim.uniforms.uFireDir = { value: new V3() };
    const ax = new V3(0, 0.60, -0.80).normalize();
    const qTie = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
    for (const [R0c, tr, off, mat] of [[0.040, 0.0075, -0.004, claspTrim], [0.039, 0.0098, 0.009, claspMat], [0.035, 0.0070, 0.022, claspTrim]]) {
      const tm = new THREE.Mesh(new THREE.TorusGeometry(R0c, tr, 12, 26), mat);
      tm.frustumCulled = false; tm.quaternion.copy(qTie); tm.position.copy(ax).multiplyScalar(off); knot.add(tm);
    }
    const neckH = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.040, 14), hairMat);
    neckH.frustumCulled = false; neckH.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax); neckH.position.copy(ax).multiplyScalar(0.008); knot.add(neckH);

    // Fuller ridged gathered bun
    {
      const BN = CLYDE_C_BUN, hu = b.headR * this.headS[1], g = new THREE.SphereGeometry(1, 52, 34), p = g.attributes.position, ta = this.hairStyle.tie;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lon = Math.atan2(z, x), eq = Math.sqrt(Math.max(0, 1 - y * y));
        const ridge = Math.pow(Math.abs(Math.sin(6.5 * lon + 1.3 * y)), 0.6), r = 1 - 0.08 * (1 - ridge) * Math.pow(eq, 0.7);
        const tuck = y < 0 ? 1 + 0.28 * y * y * y * y : 1 - 0.10 * y * y;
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

    // Sharp front cheek-framing hair lock (slightly fuller & sweeping past jawline like Draft C3 / concept_8)
    const sp = { ...CLYDE_CHEEK_LOCK, r0: 0.0128, seg: 0.0232 };
    const root = this.skullFn(0.73, -0.67, new V3()).multiplyScalar(1.09 / b.headR);
    const at = [-root.z, root.y, root.x];
    const tube = loft(sp.n, 8, T('#15161e', { rimK: 0.95, keep: 0.14 }));
    tube.mesh.material.uniforms.uFireDir = { value: new V3() };
    this.ropes.push({ hair: 'strand', sp, at, cheek: true, a: new Rope3(sp.n, sp.seg, 0, 1.6, 0), tube, ra: { mesh: tube.mesh, dispose() {} } });
  };

  HeroFigure.prototype.makeSuit = function makeSuitWithC(T, loft, mesh, who) {
    if (!(who === 'clyde' && isClydeC())) return origMakeSuit.call(this, T, loft, mesh, who);
    this.cC = true;
    this.cB = true;
    this._cTankGlows = [];
    this.setupClydeTankHead(T, loft, mesh);

    const P = this.parts, b = this.build;
    // Pure flat Alien-X void-black pressure-skinsuit: zero specular gloss/sheen, bold crisp cool-white contour rim
    const suit = this.mSuit = T('#0b0c10', { gloss: 0, rimK: 1.22, keep: 0.0, lines: true });
    {
      const SL = SUIT_LINES.clyde, U = suit.uniforms;
      U.uLN.value = SL.length;
      SL.forEach((l, i) => { U.uL0.value[i].set(l[1], l[2], l[3], l[4]); U.uL1.value[i].set(l[0], l[5] / 1000, l[7], l[6]); });
      U.uLen.value.set(b.torso, b.ua + b.fa, b.th + b.sh, (b.neck + b.headR) * 0.8);
      U.uLineCol.value.set(SUIT_WHITE.clyde);
      // Remap Clyde's beloved earlier 45-deg PCB circuit bus cleanly across the wide Alien-X tank chest, neck & spine!
      const sx = b.sw / 0.192, sy = b.torso / 0.485;
      const TP = CLYDE_TRACES.circuit.map((q) => ({
        ...q,
        w: q.w * 1.18,
        pts: q.pts.map((val, idx) => idx % 2 === 0
          ? (Math.abs(val) > 0.045 ? val * sx : val * 1.14)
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
        v: 0.295,
        col: new THREE.Color(SUIT_WHITE.clyde),
        disc: mk(new THREE.CircleGeometry(0.023, 32), 0),
        ring: mk(new THREE.RingGeometry(0.023, 0.0285, 40), 0.0004),
        dot: mk(new THREE.CircleGeometry(0.0072, 20), 0.0008),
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

    // Draft C3 angular lugged combat boots scaled cleanly to the 2.20 m tank stature
    for (const side of ['R', 'L']) {
      const boot = this.steelFoot(side, mesh, T);
      for (const m of [boot.m, boot.sole, ...boot.extra]) m.geometry.scale(1.05, 1.04, 1.04);
      P.push(boot);
    }

    this.neck.mesh.material = suit;
    for (const h of [...this.hands, ...this.thumbs]) h.material = suit;
    HAND_SHAPES.make();
    this.openHands = [mesh(HAND_SHAPES.base.clone(), suit), mesh(HAND_SHAPES.base.clone(), suit)];
    this.handC = [0.4, 0.4];
    this.handDrawn = [null, null];
  };

  HeroFigure.prototype.makeClothes = function makeClothesWithC(T, loft, mesh, who) {
    if (!(who === 'clyde' && this.cC)) return origMakeClothes.call(this, T, loft, mesh, who);
    this.shells = [];
    this.chainsW = { legR: new Chain(), legL: new Chain() };
    const cloth = this.mCloth = T('#181a21', { rimK: 1.02, keep: 0.28, side: THREE.DoubleSide });
    this.clydeTankClothes(T, loft, mesh, cloth);
    if (this.torsoRows.sheetBase && this.shells[0]) {
      const legs = ['R', 'L'].map((side) => this.parts.find((p) => p.k === 'limb' && p.ch === 'leg' + side && p.cloth));
      this.trousers = new Trousers(this.shells[0], legs, [cloth, this.mClothFold], 0.24);
      this.dress.add(this.trousers.mesh);
    }
  };

  // ── 5. Clyde C3 Year 7755 Outfit: ZERO Torso Clothing + Monolith Cyberdeck + Architectural Wing-Panel Trousers + Greaves ──
  HeroFigure.prototype.clydeTankClothes = function clydeTankClothes(T, loft, mesh, cloth) {
    const P = this.parts, LR = this.limbR, push = 0.013;
    const noFire = { value: new V3() };
    cloth.uniforms.uAlbedo.value.set('#1c1f27');
    cloth.uniforms.uKeep.value = 0.36;
    cloth.uniforms.uSheen.value = 0.014;
    cloth.uniforms.uFireDir = noFire;
    cloth.uniforms.uBandLo.value = 0.82;
    cloth.uniforms.uBandHi.value = 0.97;

    const fold = this.mClothFold = T('#14171d', { rimK: 0.80, keep: 0.38, side: THREE.DoubleSide });
    fold.uniforms.uFireDir = noFire;
    const beltMat = T('#252a36', { gloss: 0.32, rimK: 1.22, keep: 0.34 });
    beltMat.uniforms.uFireDir = noFire;
    const plate = this.plateMat(T);
    plate.uniforms.uFireDir = noFire;
    const joint = this.mJoint = T('#11131b', { gloss: 0.24, rimK: 1.12, keep: 0.16 });
    joint.uniforms.uFireDir = noFire;
    const trim = this.mTrim = T('#303646', { gloss: 0.42, rimK: 1.28, keep: 0.30 });
    trim.uniforms.uFireDir = noFire;
    // Matte obsidian architectural wing-panel material (clean dark tone with subtle edge rim, zero flat-triangle glare!)
    const wingMat = T('#1f232d', { gloss: 0.10, rimK: 1.05, keep: 0.36, side: THREE.DoubleSide });
    wingMat.uniforms.uSheen.value = 0.008;
    wingMat.uniforms.uFireDir = noFire;
    wingMat.uniforms.uBandLo.value = 0.82;
    wingMat.uniforms.uBandHi.value = 0.96;

    const steel = this.steel = Hard.kit(this.dress, SUIT_WHITE.clyde);
    if (this.mBootGlow) steel.glow.push(this.mBootGlow);
    for (const g of (this._cTankGlows || [])) steel.glow.push(g);
    const glowMat = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true, side: THREE.DoubleSide });
    steel.glow.push(glowMat);

    // 1. Pelvic shell & Draft C3 Wide Sculpted Obsidian Tech-Waistband (NO hemp rope, NO torso straps!)
    const dip = (th) => 0.018 * lobe(th, Math.PI * 1.5, 0.65);
    const top = (th) => 0.198 - dip(th);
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

    // Wide chamfered obsidian tech-waistband belt (v = 0.085..0.228) with crisp beveled structural rails
    P.push({
      k: 'torso',
      l: loft(9, 48, beltMat),
      vs: [0.085, 0.096, 0.114, 0.132, 0.156, 0.180, 0.198, 0.216, 0.228],
      offTh: (v, th) => {
        const edge = sstep(0.085, 0.102, v) * (1 - sstep(0.212, 0.228, v));
        const groove = (v > 0.124 && v < 0.138) || (v > 0.176 && v < 0.190) ? -0.0038 : 0;
        const facet = 0.0045 * (lobe(th, Math.PI / 2, 0.35) + lobe(th, Math.PI * 1.5, 0.45) + 0.5 * lobe(th, 0, 0.35) + 0.5 * lobe(th, Math.PI, 0.35));
        return push + 0.005 + (0.016 + groove + facet) * edge;
      },
      dip,
      dipW: () => 1,
    });

    // Draft C3 Front Clasp Buckle with beveled gunmetal frame & crisp glowing cool-white horizontal pill bar
    {
      const bg = new THREE.Group();
      const buckleMat = T('#3b4254', { gloss: 0.55, rimK: 1.36, keep: 0.38 });
      buckleMat.uniforms.uFireDir = noFire;
      const base = new THREE.Mesh(
        clydeArmorSection([
          [-0.012, 0.064, -0.036, 0.036, 0, 0.012, 0.012],
          [0.019, 0.052, -0.027, 0.027, 0, 0.010, 0.010],
        ], 0),
        buckleMat,
      );
      base.frustumCulled = false;
      bg.add(base);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.024, 0.012), joint);
      housing.position.set(0, 0, 0.016); housing.frustumCulled = false; bg.add(housing);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.009, 0.0055), glowMat);
      bar.position.set(0, 0, 0.022); bar.frustumCulled = false; bg.add(bar);
      this.dress.add(bg);
      P.push({ k: 'tmount', m: bg, v: 0.156, th: Math.PI / 2, off: push + 0.021 });
    }

    // Rear Docked Year 7755 Firmware / Implant-Tech Hardware Module below the circular lumbar core (v=0.145, th=1.5*PI)
    {
      const rg = new THREE.Group();
      const slab = new THREE.Mesh(
        clydeArmorSection([
          [-0.016, 0.080, -0.036, 0.036, 0, 0.011, 0.011],
          [0.024, 0.068, -0.028, 0.028, 0, 0.009, 0.009],
        ], 0),
        plate,
      );
      slab.frustumCulled = false; rg.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.010, 0.014), trim);
      rail.position.set(0, 0.017, 0.021); rail.frustumCulled = false; rg.add(rail);
      for (const lx of [-0.030, 0.030]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.004), glowMat);
        led.position.set(lx, -0.011, 0.025); led.frustumCulled = false; rg.add(led);
      }
      this.dress.add(rg);
      P.push({ k: 'tmount', m: rg, v: 0.145, th: Math.PI * 1.5, off: push + 0.021 });
    }

    // 2. Draft C3 Sleek Tailored Architectural Tapered Trousers + Razor-Sharp Chevron Outer-Thigh Wing-Panels!
    // Tailored athletic volume (NO inflated balloon thighs!) tapering crisply into the angular knee-guard collar.
    const PANT = [
      [-0.04, 0.118, 0.106, 0.120, 0.120],
      [0.08, 0.126, 0.108, 0.130, 0.128],
      [0.24, 0.130, 0.108, 0.136, 0.132],
      [0.36, 0.124, 0.102, 0.128, 0.124],
      [0.435, 0.106, 0.092, 0.110, 0.104],
      [0.475, 0.088, 0.084, 0.092, 0.088],
      [0.515, 0.082, 0.080, 0.086, 0.082],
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
      const l = loft(26, 36, cloth);
      const foldSector = (i, j) => {
        const th = (j + 0.5) / l.S * TAU;
        return Math.abs(Math.sin(th - outA)) < 0.18;
      };
      P.push({
        k: 'limb',
        ch: 'leg' + side,
        l,
        u0: -0.04,
        u1: 0.515,
        wide: true,
        caps: 'clyde',
        outA,
        foldSector,
        cloth: { w: (u) => sstep(0.14, 0.30, u) * (1 - sstep(0.42, 0.47, u)), grav: 1, shape: 0.20, hold: 0.82, air: 2.2, flap: 0.38, max: 0.015, bend: 0.28, bendU: 0.28, damp: 0.07 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th);
          const a = pantAt(u, x > 0 ? 3 : 4), b2 = pantAt(u, z > 0 ? 1 : 2);
          const p = lerp(2.25, 2.75, sstep(0.08, 0.36, u));
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b2, p), -1 / p);
          const crease = 0.018 * Math.cos(th * 4) * sstep(0.10, 0.36, u) * (1 - sstep(0.42, 0.48, u));
          return box * (1 + crease);
        },
      });

      // Draft C3 Signature Angular Outer-Thigh Chevron Wing-Panels (tucked FLUSH under waistband, crisp angled flare, zero rear poke!)
      const wingAt = { a: 'hp' + side, b: 'kn' + side, ref: 'F' };
      const yTop = 0.106; // tucks cleanly right up into the obsidian belt!
      // Symmetric front/back orientation: a near 0 is FRONT, a near +-PI is BACK.
      const aFront = boneOut * 0.14; // ~ +-0.22 rad (clean front-outer seam)
      const aBack = boneOut * 1.84;  // ~ +-2.89 rad (clean rear-outer seam, stays clear of glutes in side profile!)
      const aLo = Math.min(aFront, aBack), aHi = Math.max(aFront, aBack);
      // Diagonal chevron bottom hem: highest at front & back edges, sweeping cleanly down to a razor-sharp outer point!
      const yBotFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const da = Math.abs(wrapAngle(a - boneOut)) / (0.85 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const isRear = Math.cos(a) < 0 ? 1 : 0;
        const edgeY = isRear ? -Lth * 0.56 : -Lth * 0.50;
        return lerp(edgeY, -Lth * 0.78, Math.pow(outerK, 0.85));
      };
      // Sleek architectural flare: flush with hip/belt at top, bold crisp flare ONLY along the outer-thigh crest, tucked sleekly at rear edge!
      const wingR = (v, a2) => {
        const da = Math.abs(wrapAngle(a2 - boneOut)) / (0.85 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const rearTuck = Math.max(0, -Math.cos(a2)) * 0.010; // keeps side profile flush behind the glutes!
        const hipFlush = lerp(0.118, 0.128, outerK) - rearTuck;
        const flareOut = lerp(0.004, 0.044, Math.pow(outerK, 0.75)) * Math.pow(v, 0.90);
        return hipFlush + flareOut;
      };
      const wingGeo = buildWingPanel(yTop, yBotFn, wingR, aLo, aHi, 0.0095, 8, 12);
      Hard.add(steel, wingGeo, wingMat, wingAt);

      // Continuous razor-crisp cool-white border piping hugging the front edge, rear edge, and diagonal bottom chevron hem!
      const ptOnWing = (v, u) => {
        const a = lerp(aLo, aHi, u);
        const y = lerp(yTop, yBotFn(u), v);
        const rr = wingR(v, a, u) + 0.0050;
        return [Math.sin(a) * rr, y, Math.cos(a) * rr];
      };
      const frontEdge = [], backEdge = [], botEdge = [], midAccent = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        frontEdge.push(ptOnWing(v, 0.015));
        backEdge.push(ptOnWing(v, 0.985));
      }
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        botEdge.push(ptOnWing(0.985, u));
      }
      for (let i = 0; i <= 8; i++) {
        const v = lerp(0.06, 0.48, i / 8);
        midAccent.push(ptOnWing(v, 0.50));
      }
      Hard.add(steel, buildPipingStrip(frontEdge, 0.0044), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(backEdge, 0.0044), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(botEdge, 0.0046), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(midAccent, 0.0024), glowMat, wingAt);

      // Machined dark magnetic knee-guard compression collar + sculpted angular shield crest + white V-chevron trim (Draft C3 callout #5!)
      const knAt = { a: 'kn' + side, b: 'ft' + side, ref: 'knee' };
      const rCollar = 0.094;
      Hard.add(steel, Hard.shell({
        y0: 0.070,
        y1: -0.012,
        r: (v, a2) => rCollar + 0.005 * (1 - v) + 0.015 * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / 0.68),
        a0: -Math.PI + 0.25,
        a1: Math.PI - 0.25,
        th: 0.010,
        rows: 3,
        cols: 12,
        bev: 0.0034,
      }), trim, knAt);
      // Glowing cool-white angular V-chevron seam across the front knee cap
      const knV = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10, a = lerp(-0.60, 0.60, u);
        const y = lerp(0.008, 0.046, Math.abs(2 * u - 1));
        const r = rCollar + 0.007 + 0.015 * Math.max(0, 1 - Math.abs(a) / 0.68) + 0.0055;
        knV.push([Math.sin(a) * r, y, Math.cos(a) * r]);
      }
      Hard.add(steel, buildPipingStrip(knV, 0.0038), glowMat, knAt);

      // Draft C3 Curved Obsidian Cyber-Greaves
      this.steelLeg(steel, side, lr, plate, joint, trim);
    }

    // 3. Left Forearm — Draft C3 Sleek Monolith Obsidian Cyberdeck (curved glass display + front-outer backlit chord-keyboard!)
    this.clydeCyberdeck(steel, T, LR.armL, plate, joint, trim, glowMat);

    // 4. Right Forearm — Minimal Sleek Twin-Band Anodized Gunmetal Wireless Wrist Cuffs with cool-white outer status ticks
    this.clydeRightCuffs(steel, LR.armR, plate, joint, trim, glowMat);
  };

  // Sculpted Year 7755 Monolith Forearm Cyberdeck (Draft C3 panel #3): compact sleek obsidian carbon housing hugging the
  // tapered forearm, live curved glass terminal display (Figures.console) on outer face, 8+4 crisp illuminated cool-white
  // backlit chord-keyboard keys right beside the screen on the front-outer bevel (visible in front, 3/4, and left side!),
  // and armored cyber-glove backplate.
  HeroFigure.prototype.clydeCyberdeck = function clydeCyberdeck(K, T, ar, plate, joint, trim, glowMat) {
    const Lf = this.build.fa, N = 8, samp = [];
    for (let i = 0; i <= N; i++) {
      let m = 0;
      for (let k = 0; k < 16; k++) m = Math.max(m, ar(0.5 + 0.48 * i / N, k / 16 * TAU));
      samp.push(m);
    }
    const rAt = (q) => { const x = clamp01(q) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(samp[i], samp[i + 1], x - i); };
    const at = { a: 'elL', b: 'haL', ref: 'elbow' };

    // Sleek dark carbon under-sleeve
    Hard.add(K, Hard.shell({
      y0: -0.14 * Lf,
      y1: -0.94 * Lf,
      r: (v) => rAt(lerp(0.14, 0.94, v)) + 0.006,
      a0: 0,
      a1: TAU,
      th: 0.005,
      rows: 4,
      cols: 12,
      bev: 0.0022,
    }), joint, at);

    // Compact chamfered monolith cyberdeck carapace wrapping outer/back forearm
    const deckR = (v, a2) => {
      const base = rAt(lerp(0.18, 0.88, v));
      const crest = 0.013 * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 1.05);
      const arch = Math.sin(Math.PI * clamp01(v * 0.9 + 0.05));
      return base + 0.009 + crest * (0.65 + 0.35 * arch);
    };
    Hard.add(K, Hard.shell({
      y0: -0.18 * Lf,
      y1: -0.88 * Lf,
      r: deckR,
      a0: Math.PI - 1.38,
      a1: Math.PI + 1.38,
      th: 0.009,
      rows: 5,
      cols: 8,
      bev: 0.0038,
    }), plate, at);

    // Sleek dark-gunmetal upper & lower bezel collars clamping the cyberdeck monolith cleanly
    for (const [q0, q1, lift] of [[0.14, 0.22, 0.011], [0.85, 0.95, 0.010]]) {
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.007,
        rows: 2,
        cols: 12,
        bev: 0.0024,
      }), trim, at);
    }

    // Crisp cool-white monolith framing seam lines along the deck shoulders
    Hard.add(K, Hard.seam(-0.22 * Lf, -0.84 * Lf, (v) => deckR(v, Math.PI - 1.12) + 0.001, Math.PI - 1.12, 0.0022), null, at, true);
    Hard.add(K, Hard.seam(-0.22 * Lf, -0.84 * Lf, (v) => deckR(v, Math.PI + 1.12) + 0.001, Math.PI + 1.12, 0.0022), null, at, true);

    // 8 Illuminated Cool-White Tactile Chord-Keyboard Keys on the FRONT-OUTER bevel (visible in FRONT, 3/4, & LEFT SIDE!)
    for (let k = 0; k < 8; k++) {
      const f = k / 7, q = lerp(0.30, 0.76, f), y = -q * Lf;
      const aKey = Math.PI - 0.54;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0022;
      const keyGeo = new THREE.BoxGeometry(0.0105, 0.0125, 0.0046);
      keyGeo.rotateY(aKey);
      keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    // 4 Staggered Command/Modifier Keys right beside the main row on the front-outer edge
    for (let k = 0; k < 4; k++) {
      const f = (k + 0.5) / 4, q = lerp(0.32, 0.74, f), y = -q * Lf;
      const aKey = Math.PI - 0.80;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0018;
      const keyGeo = new THREE.BoxGeometry(0.0085, 0.019, 0.0042);
      keyGeo.rotateY(aKey);
      keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    // Secondary crisp 6-key macro/debug strip on the rear-outer bevel so BACK & REAR 3/4 also read as a cyberdeck!
    for (let k = 0; k < 6; k++) {
      const f = k / 5, q = lerp(0.34, 0.74, f), y = -q * Lf;
      const aKey = Math.PI + 0.62;
      const rk = deckR((q - 0.18) / 0.70, aKey) + 0.0020;
      const keyGeo = new THREE.BoxGeometry(0.009, 0.012, 0.0042);
      keyGeo.rotateY(aKey);
      keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }

    // Armored cyber-glove backplate + glowing knuckle trace
    const rw = rAt(1) + 0.006;
    Hard.add(K, Hard.shell({
      y0: -0.95 * Lf,
      y1: -1.14 * Lf,
      r: (v, a2) => rw + 0.006 * (1 - 0.3 * v) + 0.005 * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 0.9),
      a0: Math.PI - 1.05,
      a1: Math.PI + 1.05,
      th: 0.0065,
      rows: 3,
      cols: 5,
      bev: 0.0024,
    }), plate, at);
    Hard.add(K, Hard.band(-1.11 * Lf, rw + 0.0068, Math.PI - 0.65, Math.PI + 0.65, 0.0022), null, at, true);

    // Integrated live curved glass terminal display mounted flush onto the monolith cyberdeck
    this.makeConsole(T, trim, this.limbR, true);
    this.consoleOff = 0.019;
  };

  // Minimal Draft C3 Sleek Twin-Band Anodized Gunmetal Right Wrist Cuffs (clean bare Alien-X upper arm!)
  HeroFigure.prototype.clydeRightCuffs = function clydeRightCuffs(K, ar, plate, joint, trim, glowMat) {
    const Lf = this.build.fa, N = 8, samp = [];
    for (let i = 0; i <= N; i++) {
      let m = 0;
      for (let k = 0; k < 16; k++) m = Math.max(m, ar(0.5 + 0.48 * i / N, k / 16 * TAU));
      samp.push(m);
    }
    const rAt = (q) => { const x = clamp01(q) * N, i = Math.min(N - 1, Math.floor(x)); return lerp(samp[i], samp[i + 1], x - i); };
    const at = { a: 'elR', b: 'haR', ref: 'elbow' };

    // Sleek dark base band between the two anodized gunmetal cuffs
    Hard.add(K, Hard.shell({
      y0: -0.58 * Lf,
      y1: -0.93 * Lf,
      r: (v) => rAt(lerp(0.58, 0.93, v)) + 0.0035,
      a0: 0,
      a1: TAU,
      th: 0.004,
      rows: 3,
      cols: 12,
      bev: 0.0018,
    }), joint, at);

    // Two crisp beveled gunmetal bands with glowing cool-white status ticks visible on right side, front 3/4, and back!
    for (const [q0, q1, lift] of [[0.56, 0.68, 0.009], [0.80, 0.94, 0.0085]]) {
      const qMid = (q0 + q1) * 0.5;
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0068,
        rows: 2,
        cols: 12,
        bev: 0.0025,
      }), trim, at);
      for (const aOut of [Math.PI, Math.PI + 0.58, Math.PI - 0.58]) {
        const rTick = rAt(qMid) + lift + 0.0020;
        const tickGeo = new THREE.BoxGeometry(aOut === Math.PI ? 0.026 : 0.018, 0.0075, 0.0038);
        tickGeo.rotateY(aOut);
        tickGeo.translate(Math.sin(aOut) * rTick, -qMid * Lf, Math.cos(aOut) * rTick);
        Hard.add(K, tickGeo, glowMat, at);
      }
    }
  };

  HeroFigure.prototype.update = function updateWithC(J, ent) {
    if (this.cC && !this._cTankTuned) {
      this._cTankTuned = true;
      // Guarantee pure uninterrupted Alien-X flat void-black interior (zero specular muscle highlights!)
      if (this.mSuit?.uniforms?.uSheen) this.mSuit.uniforms.uSheen.value = 0.004;
      if (this.mHead?.uniforms?.uSheen) this.mHead.uniforms.uSheen.value = 0.012;
      if (this.mSuit?.uniforms?.uRimI) this.mSuit.uniforms.uRimI.value = 1.24;
    }
    const res = origUpdate.call(this, J, ent);
    // Keep PCB circuit traces active (bodyMarks) & cyberdeck terminal cleanly readable
    if (this.cC && this.mSuit?.uniforms?.uTI) {
      this.mSuit.uniforms.uTI.value = Settings.get('bodyMarks');
    }
    if (this.cC && this.con?.ui) {
      const wt = ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk);
      for (const mt of this.con.ui) mt.uniforms.uLit.value = FX.lit * (0.95 + 0.95 * wt);
    }
    return res;
  };
})();
