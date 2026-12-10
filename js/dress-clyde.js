// ─── Counterstance · Clyde 7755 Alien-X Tank (DRAFT v4, cLook = 'C', 2026-12-10) ────────────────────────────────────────
// Built per the director's direction (Pass 8 — Draft v4):
//   - Scale: keeps approved ~2.16 m towering stature (+39 cm over Vee).
//   - Neck-to-Shoulder Integration (Alien-X flow): shorter, thicker heroic neck (0.135 m, ~16.5 cm wide = ~84% of head width)
//     and taller chest/torso (0.634 m) so shoulders sit ~1.45 heads below crown; ONE continuous sweeping ~30-deg Alien-X
//     trapezius pyramid flowing seamlessly from high up the neck directly onto the rounded buff deltoid caps (ZERO flat
//     coat-hanger shelf, ZERO giraffe stalk, ZERO disjointed armpit step!). Bare void-black S-curve torso with PCB traces & core.
//   - Balanced Masculine Anime Chin: approved front face preserved 100%, side-profile chin tuned to the clean chiseled
//     masculine sweet spot (neither bulbous nor razor-sharp!), flush temple neural debug bar, flowing S-curved topknot ribbons.
//   - Stylized Non-Fingered Hands + Monolith Forearm Cyberdeck + Minimal Right Wrist Cuffs.
//   - Cooler Architectural Baggy Techwear Pants: rich matte dark-graphite charcoal (#2c3240) & deeper fold channels (#1a1e28)
//     so every structured angular pleat pops cleanly against the void-black torso; sharp angular A-frame cargo-tech drape
//     (NOT round puff balloons), 3D machined gunmetal knee-cinch compression straps + titanium magnetic buckles clamping the
//     gather cleanly above the knee, belt anchor loops, & 2-tier sculpted wing-panels with layered upper-thigh utility pods.
//   - Sleek Non-Blocky Bionic Prosthetic Calves & Cyber-Feet: slim internal carbon tibia pylon exposing REAL open skeletal
//     negative space on the lower shin from front, 3/4, side, and back; razor-tapered diamond front shin blade with open
//     mid-shin chrome-steel hydraulic damper notch, winged upper-calf bionic actuator pods terminating cleanly at mid-shin,
//     gleaming twin chrome-steel rear Achilles pistons, exposed dual lateral/medial titanium exoskeleton tie-rods, prominent
//     machined knee & ankle servo rotors, and sleek articulated cyber-feet.
//   - Heroic Clyde 7755 Tank Poses & Locomotion (lazily installed ONLY for cLook === 'C'): relaxed straight-arm A-stance
//     turnaround, commanding wide-planted juggernaut idle (shotgun slung clear of shoulder, monolith cyberdeck presented!),
//     tall heavy predator walk with fluid arm counter-swing, and driving athletic heavy-tank run.
// Isolated here (loaded right after dress-figure.js) so Vee and Clyde A/B remain bit-identical while C is a DRAFT.
'use strict';

(() => {
  if (typeof Variant === 'undefined' || !Variant.defs?.cLook || typeof HeroFigure === 'undefined') return;

  if (!Variant.defs.cLook.opts.some((o) => o[0] === 'C')) {
    Variant.defs.cLook.opts.push([
      'C',
      '7755 Tank (DRAFT)',
      'towering Alien-X void-black tank, sweeping neck-to-shoulder flow, chiseled chin, monolith forearm cyberdeck, architectural baggy wing-panel techwear pants, sleek exposed-frame bionic legs, and custom heavy-tank poses',
    ]);
  }
  const isClydeC = () => Variant.is('cLook', 'C');

  // ── 1. Approved ~2.16 m Towering Tank Scale + Cohesive Alien-X Neck/Shoulder Proportions ──
  // Moving 4.9 cm from neck (0.184 -> 0.135) into torso (0.585 -> 0.634) keeps crown at ~2.164 m while placing
  // shoulders ~1.45 heads below crown (matching Alien-X & concept sheets) and eliminating the thin giraffe neck!
  const CLYDE_C_BUILD = {
    hipW: 0.124,
    hipH: 1.180,
    torso: 0.634,
    neck: 0.135,
    headR: 0.106,
    ua: 0.355,
    fa: 0.345,
    th: 0.560,
    sh: 0.620,
    sw: 0.256,
    r: { torsoW: 0.278, torsoD: 0.156, ua: 0.108, fa: 0.088, th: 0.120, sh: 0.084, neck: 0.084 },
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
    [0.28, 0.168, 0.104, 0.098, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.40, 0.204, 0.126, 0.118, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.52, 0.242, 0.150, 0.138, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.64, 0.268, 0.168, 0.154, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.74, 0.278, 0.172, 0.158, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.82, 0.274, 0.156, 0.154, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.88, 0.262, 0.136, 0.148, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // EXACT un-distorted sweeping ~26-deg Alien-X trapezius pyramid & thick heroic neck (dz in metres above J.neck = 1.814 m).
  // Front throat depth pulled cleanly BACK (0.042 -> 0.026 -> 0.018 -> 0.014 -> 0.010 m) so the chiseled chin stands ~5 cm
  // proudly forward of the recessed throat (ZERO chin-sinking into throat!) while side width (~16.4 cm) & back nape stay strong!
  const CLYDE_C_YOKE = [
    [-0.048, 0.272, 0.114, 0.144, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.020, 0.264, 0.090, 0.138, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.006, 0.228, 0.066, 0.130, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.032, 0.180, 0.044, 0.120, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.058, 0.132, 0.028, 0.110, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.082, 0.094, 0.020, 0.100, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.106, 0.083, 0.016, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.132, 0.078, 0.013, 0.087, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.158, 0.071, 0.010, 0.080, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.186, 0.062, 0.008, 0.072, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // BODY_SHEET.clydeC: buff rounded heroic upper arms tapering into SLEEK ATHLETIC FOREARMS (NO Popeye bulk!) +
  // sturdy heavy thighs + SLIM lower carbon-pylon shin skin (exposing true mechanical negative space!).
  BODY_SHEET.clydeC = {
    torsoPx: 365,
    upperArm: {
      span: 196,
      rows: [
        [0.00, 114, 58, 58, 2.16], // full smooth deltoid root merging cleanly into the sloping trapezius!
        [0.16, 122, 62, 62, 2.18], // broad sculpted heroic deltoid cap
        [0.38, 110, 56, 56, 2.18], // buff powerful bicep/tricep
        [0.62, 96, 50, 50, 2.16],
        [0.82, 82, 43, 43, 2.14],
        [1.00, 72, 38, 38, 2.16], // clean athletic elbow taper!
      ],
    },
    forearm: {
      span: 182,
      rows: [
        [0.00, 72, 38, 38, 2.16], // sleek tapered athletic forearm (22-30% slimmer than Popeye d11!)
        [0.20, 78, 40, 39, 2.24],
        [0.42, 68, 35, 34, 2.26],
        [0.65, 56, 29, 28, 2.24],
        [0.85, 44, 24, 23, 2.22],
        [1.00, 38, 21, 21, 2.20],
      ],
    },
    thigh: {
      span: 280,
      rows: [
        [0.00, 134, 68, 76, 2.14],
        [0.18, 134, 70, 76, 2.14],
        [0.38, 124, 66, 70, 2.16],
        [0.60, 108, 60, 61, 2.18],
        [0.82, 92, 52, 50, 2.20],
        [1.00, 74, 42, 40, 2.24],
      ],
    },
    // Slim internal robotic carbon tibia pylon below mid-calf -> lets daylight & mechanical linkage geometry shine through!
    shin: {
      span: 280,
      rows: [
        [0.00, 74, 42, 40, 2.24],
        [0.18, 74, 38, 42, 2.24],
        [0.36, 58, 30, 34, 2.24],
        [0.54, 40, 24, 22, 2.26],
        [0.74, 32, 20, 19, 2.26],
        [0.90, 30, 19, 19, 2.24],
        [1.00, 32, 20, 20, 2.22],
      ],
    },
    fit: { arm: 1.0, leg: 0.90 },
  };

  // ── 2. Approved Front Face + Balanced Chiseled Masculine Side Chin (neither bulbous nor razor-sharp!) ──
  // Column 1 (half-width) preserved from the approved front face; lower side profile tuned to a clean sculpted
  // masculine chin bevel (0.546 / 0.315 at y=-1.00 -> 0.231 depth; subtle bevel at -0.94 -> clean taut jaw underside).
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
      [-1.00, 0.165, 0.570, 0.305], // proud chiseled masculine chin tip cleanly overhanging the deeply recessed throat!
      [-0.94, 0.215, 0.596, 0.135], // crisp sculpted chin bevel & decisive clean high jaw-underside step!
      [-0.82, 0.305, 0.604, -0.145],
      [-0.58, 0.445, 0.610, -0.485],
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
    const front = 0.72 + 0.08 * lobe(a, 0.46, 0.28) - 0.13 * lobe(a, 0, 0.22) - 0.12 * sstep(0.68, 1.25, a);
    const k = sstep(1.20, 1.80, a);
    return front * (1 - k) + (0.08 - 0.44 * sstep(1.82, 3.0, a)) * k;
  };
  const CLYDE_C_COMB = (th, ph) => {
    const base = typeof CLYDE_B_COMB === 'function' ? CLYDE_B_COMB(th, ph) : 0.05;
    const crownLift = 0.036 * Math.pow(Math.max(0, Math.cos(th)), 0.75);
    const groove = 0.026 * Math.pow(Math.abs(Math.sin(ph * 7 + th * 1.6)), 0.65) * sstep(0.16, 0.95, th);
    return base + crownLift + groove;
  };

  // Sculpted Iconic Anime Warrior-Tech Ponytail (matching image.png & Draft C3 close-ups):
  //   - Layer 1: Swept-back 3D crown & temple hair hanks (real sculptural volume off forehead/temples into collar, NOT a flat cap!)
  //   - Layer 2: Bold sculpted S-curved anime face-framing scythe bangs (wide tapered blades hugging cheek & temple, NO limp worm!)
  //   - Layer 3: Asymmetric sweeping layered anime ponytail plume (14 broad dramatic scythe-blades arching over & cascading down —
  //              sweeping asymmetrically to viewer's left in Front view so ZERO symmetrical palm-tree tuft, ZERO thin broom needles!)
  const CLYDE_C_BUN = { at: [0, 0.96, -0.92], r: [0.42, 0.40, 0.40], axis: [0, 0.76, 0.65] };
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

    // 1. Sculpted Swept-Back Crown & Temple Hair Hanks (sleek aerodynamic volume off forehead/temples straight into collar ring!)
    for (const [x0, lift, w] of [
      [-0.42, 0.07, 0.21],
      [-0.24, 0.10, 0.23],
      [-0.07, 0.12, 0.25],
      [0.09, 0.11, 0.24],
      [0.26, 0.09, 0.22],
      [0.42, 0.06, 0.20],
    ]) {
      const pts = [
        HU(x0 * 0.90, 0.66, 0.56 - Math.abs(x0) * 0.26),
        HU(x0 * 0.94, 0.93 + lift * 0.40, 0.34 - Math.abs(x0) * 0.22),
        HU(x0 * 0.74, 1.04 + lift, -0.08 - Math.abs(x0) * 0.10),
        HU(x0 * 0.38, 1.02 + lift * 0.55, -0.54),
        HU(x0 * 0.10, 0.95, -0.88),
      ];
      out.push({
        sway: false,
        flow: false,
        leaf: 0.66,
        ridge: true,
        w: w / 0.78,
        flat: 0.42,
        seg: 16,
        sides: 10,
        feather: 0.16,
        worldPts: pts,
        up: [x0 * 0.45, 0.92, 0.12],
      });
    }
    // Swept-back side/temple hanks above the neural bars converging smoothly into the ponytail tie
    for (const sd of [-1, 1]) {
      for (const [y0, yMid, z0, w] of [[0.46, 0.68, 0.34, 0.20], [0.22, 0.46, 0.08, 0.18]]) {
        out.push({
          sway: false,
          flow: false,
          leaf: 0.72,
          ridge: true,
          w: w / 0.78,
          flat: 0.38,
          seg: 14,
          sides: 8,
          feather: 0.18,
          worldPts: [
            HU(sd * 0.56, y0, z0),
            HU(sd * 0.61, yMid, z0 - 0.34),
            HU(sd * 0.44, yMid + 0.18, -0.62),
            HU(sd * 0.12, 0.90, -0.88),
          ],
          up: [sd * 0.90, 0.36, 0.05],
        });
      }
    }

    // 2. Razor-Sleek Anime Face-Framing Scythe Bangs (close to image.png & Draft C3: graceful curved tapered blades, ZERO helmet flaps!)
    // Primary right sweeping scythe lock (viewer's left): roots near forehead part, curves cleanly past outer eye & tapers along jaw!
    out.push({
      flow: true,
      flowK: 0.22,
      flame: 2.6,
      blade: true,
      w: 0.145,
      flat: 0.44,
      seg: 24,
      sides: 10,
      rootFade: 0.07,
      worldPts: [
        HU(-0.18, 0.80, 0.56),
        HU(-0.37, 0.52, 0.66),
        HU(-0.44, 0.14, 0.66),
        HU(-0.41, -0.26, 0.61),
        HU(-0.34, -0.66, 0.56),
        HU(-0.27, -0.96, 0.51),
      ],
      up: [-0.46, 0.08, 0.88],
    });
    // Secondary fine right layering wisp tucked just beside the main scythe lock
    out.push({
      flow: true,
      flowK: 0.26,
      flame: 2.5,
      blade: true,
      w: 0.105,
      flat: 0.42,
      seg: 20,
      sides: 8,
      rootFade: 0.08,
      worldPts: [
        HU(-0.32, 0.70, 0.48),
        HU(-0.47, 0.38, 0.54),
        HU(-0.48, -0.02, 0.50),
        HU(-0.42, -0.44, 0.44),
      ],
      up: [-0.72, 0.08, 0.68],
    });
    // Sleek crisp left temple wisp (viewer's right — tucked closely along outer brow/temple, never sticking out sideways!)
    out.push({
      flow: true,
      flowK: 0.18,
      flame: 2.5,
      blade: true,
      w: 0.108,
      flat: 0.42,
      seg: 18,
      sides: 8,
      rootFade: 0.08,
      worldPts: [
        HU(0.24, 0.78, 0.54),
        HU(0.41, 0.46, 0.60),
        HU(0.45, 0.12, 0.55),
        HU(0.41, -0.20, 0.48),
      ],
      up: [0.56, 0.08, 0.82],
    });

    // 3. Cohesive, Sleek, Razor-Sharp Layered Anime Warrior Ponytail Plume (matching image.png & Draft C3 from ALL 360 deg!)
    // Compact & dynamic from Front & Back (NO wide floppy bunny-ears or split bow-tie!), lush dramatic sweeping cascade from Side & 3/4!
    // [aEmitDeg, sideEmit, aGoalDeg, sideGoal, length, halfW, faceMode, tipFlick]
    for (const [aE, sE, aG, sG, L, w, face, flick = 0.16] of [
      // Tier A: Iconic sharp asymmetric top crest (peeks stylishly UP & slightly viewer-left over the crown in Front view!)
      [-14, -0.14, 54, -0.52, 2.08, 0.36, 0, 0.22],
      [-10, -0.34, 68, -0.78, 2.26, 0.34, 1, 0.24],
      [-6, 0.06, 66, -0.22, 2.12, 0.36, 0, 0.20],
      [-2, 0.24, 72, 0.16, 1.84, 0.31, 1, 0.18],
      // Tier B: Lush, tightly layered main sweeping waterfall locks (full rich anime volume curving over & down the center-back!)
      [10, -0.20, 114, -0.46, 2.74, 0.40, 0, 0.20],
      [12, 0.00, 118, -0.06, 2.94, 0.43, 0, 0.18],
      [14, 0.22, 116, 0.30, 2.58, 0.38, 1, 0.18],
      [24, -0.38, 136, -0.62, 2.78, 0.38, 1, 0.20],
      [26, -0.08, 144, -0.16, 3.04, 0.42, 1, 0.17],
      [28, 0.18, 142, 0.24, 2.74, 0.38, 0, 0.16],
      [30, 0.40, 134, 0.48, 2.32, 0.33, 1, 0.18],
      // Tier C: Crisp lower nape-framing waterfall blades cascading smoothly down the rear center-line!
      [42, -0.24, 164, -0.28, 2.86, 0.36, 1, 0.17],
      [44, 0.00, 168, -0.04, 2.98, 0.38, 0, 0.16],
      [46, 0.24, 164, 0.22, 2.62, 0.34, 1, 0.15],
      [18, -0.54, 122, -0.82, 2.34, 0.31, 1, 0.22],
    ]) {
      const e = dir(aE, sE), g = dir(aG, sG);
      const cx = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const n = nrm(face ? cx : [e[0] - g[0], e[1] - g[1], e[2] - g[2]]);
      const bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
      const draw = Math.hypot(bn[0] * 0.70, bn[1], bn[2] * 0.99);
      const N = 12, d0 = 0.08, pts = [];
      let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0;
      pts.push(HU(X, Y, Z));
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        const curve = sstep(0.02, 0.84, t) - flick * 1.35 * sstep(0.72, 1.0, t);
        const d = slerp(e, g, clamp01(curve));
        const st = (L - d0) / N;
        X += d[0] * st; Y += d[1] * st; Z += d[2] * st;
        pts.push(HU(X, Y, Z));
      }
      out.push({
        flow: true,
        flowK: 0.50 * L / 3.18,
        flame: 2.25,
        blade: true,
        w: w * 0.95 / draw,
        flat: 0.46,
        seg: 28,
        sides: 12,
        rootFade: 0.07,
        worldPts: pts,
        up: [n[0] * 0.70, n[1], n[2] * 0.99],
      });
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
    const D = BODY_SHEET.clydeC;
    const vz = (dz) => 1 + dz / b.torso;
    // Build EXACT torso + sweeping Alien-X trapezius + thick heroic neck directly (bypassing suitShape's 0.88*0.75 neck shrink!)
    const torsoRows = [
      ...CLYDE_C_TORSO.map((r) => r.slice()),
      ...CLYDE_C_YOKE.map((r) => [vz(r[0]), ...r.slice(1)]),
    ];
    const vTop = torsoRows[torsoRows.length - 1][0];
    const vSkin = vz(0.098);
    torsoRows.monotone = true;
    torsoRows.sheetBase = torsoRows.map((r) => r.slice());
    torsoRows.sheetAnchor = [0.14, 0.28, 1.04, 1.12];
    torsoRows.sheetPower = torsoRows.map((r) => [
      r[0],
      r[0] < 0.88 ? lerp(2.10, 2.22, sstep(0.0, 0.65, r[0])) : lerp(2.16, 2.02, sstep(0.88, 1.16, r[0])),
    ]);
    torsoRows.sheetFeatures = [];

    // Rebuild neckXZ cleanly against our exact un-shrunk torsoRows (starts right at the top of the traps, dz=0.068)
    const neckXZ = (() => {
      const L = b.neck + b.headR - 0.064, o2 = [0, 0];
      return (f, th, o) => {
        const dz = Math.max(0.068, -0.04 + f * (L + 0.04));
        torsoXZ(torsoRows, vTop, look.round, 1 + dz / b.torso, th + Math.PI / 2, 0, 0, 1, 1, o2);
        o[0] = o2[1];
        o[1] = -o2[0];
        return o;
      };
    })();

    const limbRows = (a, c, L0, L1) => {
      const A = D[a], C = D[c], e = L0 / (L0 + L1), fit = D.fit[a === 'upperArm' ? 'arm' : 'leg'];
      const rows = A.rows.map(([t, w, f, bk, p]) => [t * e, w / 2 * L0 / A.span * fit, f * L0 / A.span * fit, bk * L0 / A.span * fit, p]);
      for (const [t, w, f, bk, p] of C.rows.slice(1)) rows.push([e + t * (1 - e), w / 2 * L1 / C.span * fit, f * L1 / C.span * fit, bk * L1 / C.span * fit, p]);
      return rows;
    };
    const arms = limbRows('upperArm', 'forearm', b.ua, b.fa), legs = limbRows('thigh', 'shin', b.th, b.sh);
    const Lc = b.ua + b.fa;
    // Smooth continuous Alien-X deltoid dome: rounds gently over the upper 11 cm of the arm so it glides DIRECTLY
    // under the sweeping trapezius line (ZERO raised ball-socket pad or concave valley between neck & shoulder!)
    const armRad = S.armRad.map(() => (u, th) => {
      const d = (0.065 - u * Lc) / 0.118;
      const dome = d > 0 ? Math.sqrt(Math.max(0.10, 1 - d * d)) : 1;
      return sheetLimb(arms, clamp01(u), th) * dome;
    });
    const legRad = (side) => {
      const old = S.legRad(side);
      return (u, th) => {
        const blend = sstep(0.04, 0.16, u) * (1 - sstep(0.92, 0.99, u));
        return lerp(old(u, th), sheetLimb(legs, u, th), blend);
      };
    };
    return { ...S, torsoRows, vTop, vSkin, neckXZ, armRad, legRad, approvedShape: S };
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

  function bootStrutGeo(a, b, r) {
    const va = new V3(a[0], a[1], a[2]), vb = new V3(b[0], b[1], b[2]), d = new V3().subVectors(vb, va);
    const L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, 10, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
    return g;
  }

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

  // ── 4. Extend HeroFigure cleanly for Clyde 7755 Alien-X Tank ──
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

    // Crisp silky obsidian anime hair shading (clearly separates sculpted locks & face bangs against pure void-black mask!)
    const hairMat = this.mHair = T('#1e2330', { rimK: 1.24, keep: 0.28 });
    hairMat.uniforms.uSheen.value = 0.058;
    hairMat.uniforms.uBandLo.value = 0.78;
    hairMat.uniforms.uBandHi.value = 0.98;
    hairMat.uniforms.uFireDir = { value: new V3() };
    const capMat = T('#1c202c', { rimK: 1.06, keep: 0.24, side: THREE.DoubleSide });
    capMat.uniforms.uSheen.value = 0.048;
    capMat.uniforms.uFireDir = { value: new V3() };

    this.hairM = mesh(hairGeometry(b.headR, CLYDE_C_CAP, CLYDE_C_COMB, this.skullFn, false, [216, 40, 0.64]), capMat);
    this.hairC = clumpHair(b.headR, HAIR.clydeTank, this.skullFn);
    this.clumpM = mesh(this.hairC.geo, hairMat);

    // Flush behind-ear/temple Year 7755 neural debug bar (no human ears)
    const barMat = T('#586378', { gloss: 0.62, rimK: 1.40, keep: 0.48 });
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

    // Sleek snug twin-beveled brushed-titanium topknot collar ring + gathered compact hair root
    this.hairStyle = { tie: [0.72, 0.68] };
    const knot = this.tieM = new THREE.Group();
    const claspMat = T('#75819a', { gloss: 0.80, rimK: 1.54, keep: 0.58 });
    claspMat.uniforms.uFireDir = { value: new V3() };
    const claspTrim = T('#252a36', { gloss: 0.42, rimK: 1.24, keep: 0.28 });
    claspTrim.uniforms.uFireDir = { value: new V3() };
    const ax = new V3(0, 0.65, -0.76).normalize();
    const qTie = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
    for (const [R0c, tr, off, mat] of [[0.036, 0.0065, -0.005, claspTrim], [0.036, 0.0095, 0.008, claspMat], [0.033, 0.0062, 0.020, claspTrim]]) {
      const tm = new THREE.Mesh(new THREE.TorusGeometry(R0c, tr, 14, 28), mat);
      tm.frustumCulled = false; tm.quaternion.copy(qTie); tm.position.copy(ax).multiplyScalar(off); knot.add(tm);
    }
    const neckH = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.034, 0.038, 16), hairMat);
    neckH.frustumCulled = false; neckH.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax); neckH.position.copy(ax).multiplyScalar(0.008); knot.add(neckH);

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
  };

  // ── Sleek Tapered Articulated MECHANICAL Cyber-Foot Chassis (matches slim bionic prosthetic ankle!) ──
  HeroFigure.prototype.clydeTankBoot = function clydeTankBoot(side, mesh, T) {
    const noFire = { value: new V3() };
    const chassis = this.mMechCore || (this.mMechCore = T('#0c0e14', { gloss: 0.12, rimK: 0.96, keep: 0.10 }));
    const armor = this.mMechArmor || (this.mMechArmor = T('#262d3d', { gloss: 0.36, rimK: 1.32, keep: 0.34 }));
    const titanium = this.mMechTi || (this.mMechTi = T('#546078', { gloss: 0.68, rimK: 1.44, keep: 0.46 }));
    const steel = this.mMechSteel || (this.mMechSteel = T('#8d9ab4', { gloss: 0.90, rimK: 1.56, keep: 0.62 }));
    const soleMat = this.mSoleC3 || (this.mSoleC3 = T('#131720', { gloss: 0.16, rimK: 1.14, keep: 0.20 }));
    for (const m of [chassis, armor, titanium, steel, soleMat]) m.uniforms.uFireDir = noFire;
    const glow = this.mBootGlow || (this.mBootGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(SUIT_WHITE.clyde), fog: true }));
    const medial = side === 'R' ? 1 : -1;

    // 1. Slim dark internal robotic foot endoskeleton (leaves visible articulated gaps between outer armor plates!)
    const core = clydeArmorSection([
      [-0.078, 0.035, 0.028, 0.118, 0.0, 0.010, 0.008],
      [-0.044, 0.041, 0.028, 0.132, 0.001, 0.010, 0.008],
      [0.004, 0.040, 0.028, 0.124, 0.002, 0.010, 0.008],
      [0.056, 0.044, 0.028, 0.088, 0.003, 0.010, 0.008],
      [0.118, 0.048, 0.028, 0.068, 0.004, 0.010, 0.008],
      [0.174, 0.049, 0.028, 0.054, 0.003, 0.010, 0.008],
      [0.228, 0.032, 0.028, 0.040, -0.002, 0.008, 0.006],
    ], medial);

    // 2. Segmented Mechanical Exo-Sole: armored heel pad + open recessed titanium arch truss + split forefoot pad
    const soleHeel = clydeArmorSection([
      [-0.098, 0.052, 0.006, 0.031, 0.0, 0.005, 0.004],
      [-0.080, 0.061, 0.000, 0.031, 0.001, 0.005, 0.004],
      [-0.012, 0.062, 0.000, 0.031, 0.002, 0.005, 0.004],
      [0.004, 0.054, 0.015, 0.031, 0.002, 0.005, 0.004],
    ], medial);
    const archBridge = clydeArmorSection([
      [-0.004, 0.038, 0.020, 0.032, 0.002, 0.004, 0.004],
      [0.084, 0.040, 0.020, 0.032, 0.004, 0.004, 0.004],
    ], medial);
    const soleFore = clydeArmorSection([
      [0.078, 0.062, 0.010, 0.029, 0.004, 0.005, 0.004],
      [0.098, 0.069, 0.000, 0.029, 0.004, 0.005, 0.004],
      [0.168, 0.071, 0.000, 0.029, 0.004, 0.005, 0.004],
      [0.218, 0.060, 0.000, 0.029, 0.001, 0.005, 0.004],
      [0.246, 0.044, 0.007, 0.033, -0.002, 0.006, 0.004],
      [0.256, 0.028, 0.016, 0.036, -0.003, 0.006, 0.004],
    ], medial);

    const lugs = [];
    for (const lz of [-0.066, -0.030, 0.114, 0.148, 0.182, 0.208]) {
      const hw = lz < 0 ? 0.062 : lz < 0.19 ? 0.071 : 0.060;
      lugs.push(mesh(new THREE.BoxGeometry(hw * 2, 0.009, 0.017).translate(0.003 * medial, 0.0045, lz), soleMat));
    }

    // 3. SEPARATED Articulated Armored Toe-Shield Plate + Gleaming Chrome-Steel Toe-Flex Hinge Axle
    const toePlate = clydeArmorSection([
      [0.158, 0.066, 0.031, 0.072, 0.004, 0.015, 0.004],
      [0.196, 0.062, 0.031, 0.062, 0.002, 0.015, 0.004],
      [0.228, 0.050, 0.031, 0.048, -0.001, 0.012, 0.004],
      [0.248, 0.032, 0.031, 0.038, -0.003, 0.009, 0.003],
    ], medial);
    const toeHinge = new THREE.CylinderGeometry(0.0075, 0.0075, 0.134, 12).rotateZ(Math.PI / 2).translate(0.004 * medial, 0.058, 0.147);

    // 4. SEPARATED Faceted Mechanical Mid-Foot Bridge Carapace + Satin Titanium Dorsal Exo-Spine
    const midBridge = clydeArmorSection([
      [0.054, 0.064, 0.034, 0.106, 0.003, 0.015, 0.004],
      [0.098, 0.066, 0.032, 0.090, 0.004, 0.015, 0.004],
      [0.134, 0.064, 0.032, 0.076, 0.004, 0.014, 0.004],
    ], medial);
    const dorsalSpine = clydeArmorSection([
      [0.030, 0.018, 0.096, 0.122, 0.002, 0.006, 0.003],
      [0.096, 0.018, 0.078, 0.100, 0.004, 0.006, 0.003],
      [0.146, 0.016, 0.062, 0.078, 0.004, 0.006, 0.003],
      [0.214, 0.013, 0.048, 0.060, 0.000, 0.005, 0.003],
    ], medial);

    // 5. Mechanical Heel Caliper Housing + Rear Titanium Achilles Piston Anchor Clevis
    const heelCage = clydeArmorSection([
      [-0.096, 0.052, 0.031, 0.088, 0.0, 0.013, 0.004],
      [-0.076, 0.060, 0.031, 0.108, 0.001, 0.014, 0.004],
      [-0.022, 0.060, 0.031, 0.106, 0.002, 0.014, 0.004],
    ], medial);
    const heelClevis = new THREE.BoxGeometry(0.052, 0.032, 0.028).translate(0, 0.078, -0.086);

    // 6. Sleek Mechanical Ankle Gimbal Yoke + Prominent Machined Titanium/Steel Dual-Side Ankle Servo Hubs + Open Struts
    const up = (secs) => clydeArmorSection(secs, 0).rotateX(-Math.PI / 2);
    const ankleYoke = up([
      [0.108, 0.046, -0.044, 0.048, 0, 0.010, 0.010],
      [0.132, 0.048, -0.046, 0.050, 0, 0.011, 0.011],
      [0.150, 0.043, -0.038, 0.044, 0, 0.010, 0.010],
    ]);
    const hubOut = new THREE.CylinderGeometry(0.029, 0.031, 0.018, 18).rotateZ(Math.PI / 2).translate(-medial * 0.056, 0.126, -0.006);
    const hubCore = new THREE.CylinderGeometry(0.019, 0.019, 0.021, 16).rotateZ(Math.PI / 2).translate(-medial * 0.058, 0.126, -0.006);
    const hubPin = new THREE.CylinderGeometry(0.0095, 0.0095, 0.026, 14).rotateZ(Math.PI / 2).translate(-medial * 0.060, 0.126, -0.006);
    const hubRing = new THREE.TorusGeometry(0.0225, 0.0022, 8, 22).rotateY(Math.PI / 2).translate(-medial * 0.068, 0.126, -0.006);
    const hubIn = new THREE.CylinderGeometry(0.024, 0.026, 0.016, 16).rotateZ(Math.PI / 2).translate(medial * 0.055, 0.126, -0.006);
    const hubInPin = new THREE.CylinderGeometry(0.0095, 0.0095, 0.022, 14).rotateZ(Math.PI / 2).translate(medial * 0.057, 0.126, -0.006);

    const struts = [];
    for (const sx of [-medial, medial]) {
      const xo = sx * 0.059;
      struts.push(mesh(bootStrutGeo([xo, 0.116, 0.006], [sx * 0.064, 0.056, 0.132], 0.0062), titanium));
      struts.push(mesh(bootStrutGeo([xo, 0.116, -0.016], [sx * 0.054, 0.050, -0.086], 0.0060), steel));
    }
    const heelTick = new THREE.BoxGeometry(0.036, 0.004, 0.005).translate(0.0, 0.082, -0.101);
    const toeTick = new THREE.BoxGeometry(0.0036, 0.0036, 0.064).translate(0.003 * medial, 0.069, 0.188);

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
        mesh(toeHinge, steel),
        mesh(midBridge, armor),
        mesh(dorsalSpine, titanium),
        mesh(heelCage, armor),
        mesh(heelClevis, titanium),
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

    for (const side of ['R', 'L']) P.push(this.clydeTankBoot(side, mesh, T));

    this.neck.mesh.material = suit;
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
    const cloth = this.mCloth = T('#2c3240', { rimK: 1.08, keep: 0.44, side: THREE.DoubleSide });
    this.clydeTankClothes(T, loft, mesh, cloth);
    if (this.torsoRows.sheetBase && this.shells[0]) {
      const legs = ['R', 'L'].map((side) => this.parts.find((p) => p.k === 'limb' && p.ch === 'leg' + side && p.cloth));
      this.trousers = new Trousers(this.shells[0], legs, [cloth, this.mClothFold], 0.24);
      this.dress.add(this.trousers.mesh);
    }
  };

  // ── Sleek Tapered Exposed-Frame MECHANICAL Bionic Prosthetic Lower Leg (ZERO blocky pipe!) ──
  // Dramatic hourglass/fighter-jet silhouette: winged sculpted upper calf pods terminating cleanly at mid-shin (q=0.52),
  // exposing a slim central carbon tibia shaft, open lower-leg skeletal negative space, gleaming chrome-steel front damper
  // notch & twin rear Achilles shock absorbers, dual exposed lateral+medial titanium tie-rods, & rotary knee servos!
  HeroFigure.prototype.clydeTankGreave = function clydeTankGreave(K, side, lr, plate, joint, trim, tiMat, steelMat, glowMat) {
    const Ls = this.build.sh, a = 'kn' + side, b = 'ft' + side, sg = side === 'R' ? 1 : -1, so = -sg;
    const at = { a, b, ref: 'knee' };

    // Sleek sculpted bionic leg envelope: broad athletic upper calf (0.098 m) tapering sharply into sleek mechanical ankle (0.040 m)!
    // [q, front, side, back]
    const GRV = [
      [0.00, 0.084, 0.082, 0.072],
      [0.12, 0.092, 0.094, 0.090],
      [0.24, 0.090, 0.100, 0.106], // sculpted athletic upper bionic calf flare!
      [0.38, 0.076, 0.084, 0.090],
      [0.52, 0.056, 0.054, 0.052], // sharp aerodynamic drop into open lower skeletal machinery!
      [0.68, 0.048, 0.042, 0.038], // slim robotic lower shin -> real visible daylight around struts & pistons!
      [0.84, 0.044, 0.040, 0.036], // sleek mechanical ankle gimbal!
      [0.92, 0.044, 0.040, 0.036],
    ];
    const grv = (q, k) => {
      let i = 0;
      while (i < GRV.length - 2 && q > GRV[i + 1][0]) i++;
      const A = GRV[i], B = GRV[i + 1];
      return lerp(A[k], B[k], clamp01((q - A[0]) / (B[0] - A[0])));
    };
    const rOut = (q, a2) => {
      const c = Math.cos(a2), s2 = Math.sin(a2) ** 2;
      return grv(q, c > 0 ? 1 : 3) * (1 - s2) + grv(q, 2) * s2;
    };
    const keel = (k, w = 0.56) => (a2) => k * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / w);
    const plateAt = (q0, q1, a0, a1, mat, { lift = 0, kl = 0, cols = 6, rows = 5, t = 0.0085, bev = 0.0036 } = {}) => {
      const kf = keel(kl), r = (v, a2 = 0) => rOut(lerp(q0, q1, v), a2) + lift + kf(a2);
      Hard.add(K, Hard.shell({ y0: -q0 * Ls, y1: -q1 * Ls, r, a0, a1, th: t, rows, cols, bev }), mat, at);
    };

    // 1. Slim Dark Carbon-Fiber Central Tibia Endoskeleton Pylon + Machined Titanium Structural Rings (lower half open!)
    Hard.add(K, Hard.shell({
      y0: -0.04 * Ls,
      y1: -0.88 * Ls,
      r: (v) => lerp(0.054, 0.031, sstep(0.10, 0.58, v)),
      a0: 0,
      a1: TAU,
      th: 0.005,
      rows: 6,
      cols: 12,
      bev: 0.0018,
    }), joint, at);
    for (const qRing of [0.56, 0.74]) {
      Hard.add(K, Hard.shell({
        y0: -(qRing - 0.022) * Ls,
        y1: -(qRing + 0.022) * Ls,
        r: () => 0.0365,
        a0: 0,
        a1: TAU,
        th: 0.006,
        rows: 2,
        cols: 12,
        bev: 0.0020,
      }), tiMat, at);
    }

    // 2. Floating Split-Plate Angular Mechanical Knee Shield + Satin Titanium Frame + V-Chevron Telemetry
    const knR = (v, a2) => grv(lerp(0, 0.14, v), 1) + 0.011 + 0.015 * Math.sin(Math.PI * clamp01(v * 0.85 + 0.10)) * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / 0.76);
    Hard.add(K, Hard.shell({ y0: 0.052, y1: -0.088, r: knR, a0: -1.04, a1: 1.04, th: 0.0095, rows: 4, cols: 6, bev: 0.0038 }), plate, at);
    // Bright machined titanium knee brow framing plate
    Hard.add(K, Hard.shell({ y0: 0.056, y1: 0.014, r: (v, a2) => knR(v * 0.3, a2) + 0.0045, a0: -0.94, a1: 0.94, th: 0.007, rows: 2, cols: 6, bev: 0.0025 }), tiMat, at);
    const knV = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, ang = lerp(-0.56, 0.56, u), vv = lerp(0.74, 0.24, Math.abs(2 * u - 1));
      const y = lerp(0.052, -0.088, vv), r = knR(vv, ang) + 0.0052;
      knV.push([Math.sin(ang) * r, y, Math.cos(ang) * r]);
    }
    Hard.add(K, buildPipingStrip(knV, 0.0034), glowMat, at);

    // 3. RAZOR-TAPERED FIGHTER-JET FRONT SHIN BLADE WITH OPEN MID-SHIN CHROME HYDRAULIC DAMPER NOTCH!
    // Narrow upper front shin carapace (leaves outer & inner robotic mechanisms visible from front & 3/4!)
    plateAt(0.13, 0.47, -0.86, 0.86, plate, { lift: 0.003, kl: 0.016, cols: 6, rows: 5, t: 0.0095, bev: 0.0040 });
    // Brushed titanium side bevel rails flanking the upper shin blade (crisp metallic contrast straight from front!)
    plateAt(0.15, 0.46, 0.88, 1.12, tiMat, { lift: 0.001, cols: 3, rows: 4, t: 0.0075, bev: 0.0025 });
    plateAt(0.15, 0.46, -1.12, -0.88, tiMat, { lift: 0.001, cols: 3, rows: 4, t: 0.0075, bev: 0.0025 });

    // OPEN MID-SHIN FRONT HYDRAULIC NOTCH (q=0.47..0.57): gleaming exposed chrome tibial shock rod + titanium clevis collars!
    const zFrontTop = grv(0.46, 1) + 0.004, zFrontBot = grv(0.58, 1) + 0.004;
    Hard.add(K, Hard.strut([0, -0.45 * Ls, zFrontTop], [0, -0.59 * Ls, zFrontBot], 0.0095), steelMat, at);
    for (const dx of [-0.018, 0.018]) {
      Hard.add(K, Hard.strut([dx, -0.46 * Ls, zFrontTop - 0.006], [dx * 0.85, -0.58 * Ls, zFrontBot - 0.006], 0.0045), tiMat, at);
    }

    // Sleek narrow lower front shin guard tapering cleanly down to the ankle gimbal (q=0.58..0.82, narrow -0.60..+0.60!)
    plateAt(0.58, 0.82, -0.62, 0.62, plate, { lift: 0.003, kl: 0.012, cols: 5, rows: 4, t: 0.0085, bev: 0.0034 });
    plateAt(0.58, 0.65, -0.74, 0.74, tiMat, { lift: 0.005, kl: 0.008, cols: 5, rows: 2, t: 0.0075, bev: 0.0024 });

    // 4. SCULPTED WINGED UPPER-CALF BIONIC ACTUATOR PODS (terminate cleanly at q=0.52 -> OPEN lower rear & side skeleton!)
    // Tapered sculptural outer & inner upper-calf cowlings matching the athletic silhouette of the concept sheets
    for (const sideDir of [1, -1]) {
      const aStart = sideDir > 0 ? 1.24 : -Math.PI + 0.34;
      const aEnd = sideDir > 0 ? Math.PI - 0.34 : -1.24;
      const matPod = sideDir === sg ? plate : trim;
      Hard.add(K, Hard.shell({
        y0: -0.10 * Ls,
        y1: -0.52 * Ls,
        r: (v, a2) => {
          const q = lerp(0.10, 0.52, v);
          const wingFlare = 0.012 * Math.sin(Math.PI * Math.pow(v, 0.75));
          const tailTuck = -0.010 * sstep(0.68, 1.0, v);
          return rOut(q, a2) + wingFlare + tailTuck;
        },
        a0: aStart,
        a1: aEnd,
        th: 0.009,
        rows: 6,
        cols: 5,
        bev: 0.0035,
      }), matPod, at);
    }
    // Satin titanium upper rear hydraulic manifold housing at q=0.28..0.46
    plateAt(0.28, 0.45, Math.PI - 0.46, Math.PI + 0.46, tiMat, { lift: 0.006, cols: 4, rows: 3, t: 0.009 });

    // 5. EXPOSED TWIN CHROME-STEEL REAR ACHILLES HYDRAULIC SHOCK ABSORBERS (standing proud through open lower-leg air!)
    // Twin parallel upper titanium piston barrels (q=0.40..0.64) + gleaming chrome-steel piston shafts down to heel clevis (q=0.62..0.88)!
    const zRearTop = -(grv(0.40, 3) + 0.008), zRearMid = -(grv(0.62, 3) + 0.022), zRearBot = -(grv(0.86, 3) + 0.026);
    for (const dx of [-0.018, 0.018]) {
      Hard.add(K, Hard.strut([dx, -0.39 * Ls, zRearTop], [dx * 0.92, -0.63 * Ls, zRearMid], 0.0092), tiMat, at);
      Hard.add(K, Hard.strut([dx * 0.92, -0.61 * Ls, zRearMid], [dx * 0.78, -0.88 * Ls, zRearBot], 0.0062), steelMat, at);
    }
    // Central cross-bridge damper clamp tying the twin Achilles pistons at mid-stroke (q=0.63)
    Hard.add(K, new THREE.BoxGeometry(0.048, 0.014, 0.018).translate(0, -0.625 * Ls, zRearMid), tiMat, at);

    // 6. PROMINENT MACHINED KNEE SERVO-JOINT ROTORS + EXPOSED DUAL LATERAL & MEDIAL EXOSKELETON TIE-ROD LINKAGES!
    const yk = -0.068, xk = grv(0.12, 2) + 0.006;
    Hard.add(K, Hard.disc(0.037, 0.019, 18), tiMat, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.024, 0.022, 16), joint, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.012, 0.026, 14), steelMat, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.ring(0.026, 0.0305), null, { ...at, off: [xk + 0.011, yk, -0.004], side: so }, true);
    Hard.add(K, Hard.disc(0.027, 0.016, 16), tiMat, { ...at, off: [-xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.011, 0.021, 14), steelMat, { ...at, off: [-xk, yk, -0.004], side: so });

    // Exposed outer AND inner angled titanium exoskeleton suspension linkages (clearly visible daylight gap from front & 3/4!)
    for (const sSide of [so, -so]) {
      const rK = grv(0.15, 2) + 0.012, rMid = grv(0.54, 2) + 0.012, rAnk = grv(0.84, 2) + 0.014;
      Hard.add(K, Hard.strut([sSide * rK, -0.14 * Ls, -0.004], [sSide * rMid, -0.54 * Ls, -0.006], 0.0065), tiMat, at);
      Hard.add(K, Hard.strut([sSide * rMid, -0.54 * Ls, -0.006], [sSide * rAnk, -0.84 * Ls, -0.006], 0.0052), steelMat, at);
      Hard.add(K, Hard.disc(0.013, 0.012, 12), tiMat, { ...at, off: [rMid, -0.54 * Ls, -0.006], side: sSide });
    }

    // 7. Crisp cool-white telemetry seams along shin keel
    Hard.add(K, Hard.seam(-0.15 * Ls, -0.45 * Ls, (v) => rOut(lerp(0.15, 0.45, v), 0) + 0.019, 0, 0.0024), null, at, true);
    Hard.add(K, Hard.seam(-0.60 * Ls, -0.80 * Ls, (v) => rOut(lerp(0.60, 0.80, v), 0) + 0.014, 0, 0.0022), null, at, true);
  };

  // ── 5. Clyde 7755 Outfit: Bare PCB Torso + Monolith Cyberdeck + COOL ARCHITECTURAL BAGGY TECHWEAR PANTS + Bionic Legs ──
  HeroFigure.prototype.clydeTankClothes = function clydeTankClothes(T, loft, mesh, cloth) {
    const P = this.parts, LR = this.limbR, push = 0.014;
    const noFire = { value: new V3() };
    // Rich matte dark-graphite charcoal (#2c3240) so every architectural fold, panel bevel, & hardware strap reads clearly vs void-black torso!
    cloth.uniforms.uAlbedo.value.set('#2c3240');
    cloth.uniforms.uKeep.value = 0.44;
    cloth.uniforms.uSheen.value = 0.016;
    cloth.uniforms.uFireDir = noFire;
    cloth.uniforms.uBandLo.value = 0.78;
    cloth.uniforms.uBandHi.value = 0.96;

    const fold = this.mClothFold = T('#191d27', { rimK: 0.82, keep: 0.42, side: THREE.DoubleSide });
    fold.uniforms.uFireDir = noFire;
    const beltMat = T('#2b3242', { gloss: 0.36, rimK: 1.26, keep: 0.40 });
    beltMat.uniforms.uFireDir = noFire;
    const plate = this.mMechArmor || this.plateMat(T);
    plate.uniforms.uFireDir = noFire;
    const joint = this.mJoint = this.mMechCore || T('#0c0e14', { gloss: 0.14, rimK: 1.00, keep: 0.10 });
    joint.uniforms.uFireDir = noFire;
    const trim = this.mTrim = T('#363f52', { gloss: 0.46, rimK: 1.32, keep: 0.36 });
    trim.uniforms.uFireDir = noFire;
    const tiMat = this.mMechTi || T('#546078', { gloss: 0.68, rimK: 1.44, keep: 0.46 });
    tiMat.uniforms.uFireDir = noFire;
    const steelMat = this.mMechSteel || T('#8d9ab4', { gloss: 0.90, rimK: 1.56, keep: 0.62 });
    steelMat.uniforms.uFireDir = noFire;
    const wingMat = T('#242a37', { gloss: 0.18, rimK: 1.14, keep: 0.44, side: THREE.DoubleSide });
    wingMat.uniforms.uSheen.value = 0.014;
    wingMat.uniforms.uFireDir = noFire;
    wingMat.uniforms.uBandLo.value = 0.78;
    wingMat.uniforms.uBandHi.value = 0.96;
    const strapMat = T('#1c212c', { gloss: 0.30, rimK: 1.20, keep: 0.34 });
    strapMat.uniforms.uFireDir = noFire;

    const steel = this.steel = Hard.kit(this.dress, SUIT_WHITE.clyde);
    if (this.mBootGlow) steel.glow.push(this.mBootGlow);
    for (const g of (this._cTankGlows || [])) steel.glow.push(g);
    const glowMat = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true, side: THREE.DoubleSide });
    steel.glow.push(glowMat);

    // 1. Pelvic Shell & Structured Wide Obsidian Tech-Waistband + 4 Machined Belt Anchor Loops
    const dip = (th) => 0.016 * lobe(th, Math.PI * 1.5, 0.65);
    const top = (th) => 0.184 - dip(th);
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
      vs: [0.084, 0.094, 0.110, 0.126, 0.146, 0.166, 0.180, 0.194, 0.206],
      offTh: (v, th) => {
        const edge = sstep(0.084, 0.100, v) * (1 - sstep(0.192, 0.206, v));
        const groove = (v > 0.116 && v < 0.128) || (v > 0.162 && v < 0.174) ? -0.0038 : 0;
        const facet = 0.0045 * (lobe(th, Math.PI / 2, 0.35) + lobe(th, Math.PI * 1.5, 0.45));
        return push + 0.005 + (0.016 + groove + facet) * edge;
      },
      dip,
      dipW: () => 1,
    });

    // 4 Machined Titanium Belt Anchor Loops linking the tech-waistband cleanly into the trousers & wing-panels
    for (const thLoop of [Math.PI * 0.5 - 0.56, Math.PI * 0.5 + 0.56, Math.PI * 1.5 - 0.54, Math.PI * 1.5 + 0.54]) {
      const lg = new THREE.Group();
      const loopMesh = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.084, 0.014), tiMat);
      loopMesh.frustumCulled = false; lg.add(loopMesh);
      const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.010, 0.017), steelMat);
      rivet.position.set(0, -0.026, 0.001); rivet.frustumCulled = false; lg.add(rivet);
      this.dress.add(lg);
      P.push({ k: 'tmount', m: lg, v: 0.145, th: thLoop, off: push + 0.020 });
    }

    // Front Clasp Buckle + Sleek Center-Front Techwear Fly Placket Seam
    {
      const bg = new THREE.Group();
      const base = new THREE.Mesh(
        clydeArmorSection([
          [-0.011, 0.062, -0.032, 0.032, 0, 0.011, 0.011],
          [0.018, 0.050, -0.024, 0.024, 0, 0.009, 0.009],
        ], 0),
        tiMat,
      );
      base.frustumCulled = false; bg.add(base);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.022, 0.011), joint);
      housing.position.set(0, 0, 0.0155); housing.frustumCulled = false; bg.add(housing);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.0088, 0.005), glowMat);
      bar.position.set(0, 0, 0.021); bar.frustumCulled = false; bg.add(bar);
      // Sleek structured tech-fly placket trim & top snap stud dropping cleanly down the front crotch seam
      const fly = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.135, 0.007), strapMat);
      fly.position.set(0, -0.105, -0.006); fly.frustumCulled = false; bg.add(fly);
      const flyZip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.112, 0.004), tiMat);
      flyZip.position.set(0.012, -0.108, -0.002); flyZip.frustumCulled = false; bg.add(flyZip);
      this.dress.add(bg);
      P.push({ k: 'tmount', m: bg, v: 0.145, th: Math.PI / 2, off: push + 0.020 });
    }

    // Rear Docked Year 7755 Firmware Hardware Module
    {
      const rg = new THREE.Group();
      const slab = new THREE.Mesh(
        clydeArmorSection([
          [-0.014, 0.076, -0.032, 0.032, 0, 0.010, 0.010],
          [0.022, 0.064, -0.025, 0.025, 0, 0.008, 0.008],
        ], 0),
        plate,
      );
      slab.frustumCulled = false; rg.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.009, 0.012), tiMat);
      rail.position.set(0, 0.014, 0.020); rail.frustumCulled = false; rg.add(rail);
      for (const lx of [-0.027, 0.027]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0038, 0.004), glowMat);
        led.position.set(lx, -0.010, 0.0235); led.frustumCulled = false; rg.add(led);
      }
      this.dress.add(rg);
      P.push({ k: 'tmount', m: rg, v: 0.136, th: Math.PI * 1.5, off: push + 0.020 });
    }

    // 2. COOL ARCHITECTURAL BAGGY TECHWEAR PANTS (sharp angled A-frame cargo-tech drape + machined knee-cinch straps!)
    // Asymmetric sleek-inner / dramatic-outer A-frame flare -> crisp low-drop corner at u=0.385 -> clamped tight by engineered knee-cinch hardware!
    // [u, outside, inside, front, back]
    const PANT = [
      [-0.04, 0.126, 0.108, 0.128, 0.112],
      [0.10, 0.146, 0.112, 0.142, 0.122],
      [0.24, 0.162, 0.116, 0.154, 0.134],
      [0.385, 0.172, 0.118, 0.162, 0.144], // sharp architectural low-drop techwear hem flare (zero round puff ball!)
      [0.425, 0.158, 0.112, 0.148, 0.132], // crisp structured overhang above the knee-cinch strap!
      [0.452, 0.094, 0.088, 0.096, 0.090], // clamped tightly by 3D machined knee-cinch cuff!
      [0.482, 0.086, 0.084, 0.088, 0.084],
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
      // 4 crisp architectural crease channels (darker fold valleys on concave pleats -> tailored Acronym-style techwear!)
      const foldSector = (i, j) => {
        const th = (j + 0.5) / l.S * TAU;
        return Math.cos(th * 4 + 0.35 * sg) < -0.32;
      };
      P.push({
        k: 'limb',
        ch: 'leg' + side,
        l,
        u0: -0.04,
        u1: 0.482,
        wide: true,
        caps: 'clyde',
        outA,
        foldSector,
        cloth: { w: (u) => sstep(0.12, 0.28, u) * (1 - sstep(0.40, 0.45, u)), grav: 1, shape: 0.22, hold: 0.86, air: 2.5, flap: 0.42, max: 0.015, bend: 0.28, bendU: 0.28, damp: 0.07 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th);
          const a = pantAt(u, x > 0 ? 3 : 4), b2 = pantAt(u, z > 0 ? 1 : 2);
          const p = lerp(2.40, 3.60, sstep(0.08, 0.385, u)); // crisp faceted architectural canvas corners, NOT round balloons!
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b2, p), -1 / p);
          const pleat = 0.050 * Math.cos(th * 4 + 0.35 * sg) * sstep(0.10, 0.385, u) * (1 - sstep(0.42, 0.46, u));
          return box * (1 + pleat);
        },
      });

      const wingAt = { a: 'hp' + side, b: 'kn' + side, ref: 'F' };

      // 3D ENGINEERED TECHWEAR KNEE-CINCH COMPRESSION STRAP + TITANIUM MAGNETIC BUCKLE (causes the crisp baggy-to-tight gather!)
      const cinchY0 = -Lth * 0.865, cinchY1 = -Lth * 0.945;
      Hard.add(steel, Hard.shell({
        y0: cinchY0,
        y1: cinchY1,
        r: (v) => lerp(0.104, 0.095, v),
        a0: 0,
        a1: TAU,
        th: 0.0085,
        rows: 2,
        cols: 14,
        bev: 0.0028,
      }), strapMat, wingAt);
      // Outer machined titanium quick-release magnetic cinch buckle clasp + cool-white lock tick
      const bA = boneOut;
      const bR = 0.105;
      const buckleGeo = new THREE.BoxGeometry(0.022, 0.044, 0.046);
      buckleGeo.rotateY(bA);
      buckleGeo.translate(Math.sin(bA) * bR, (cinchY0 + cinchY1) * 0.5, Math.cos(bA) * bR);
      Hard.add(steel, buckleGeo, tiMat, wingAt);
      const bTick = new THREE.BoxGeometry(0.005, 0.020, 0.018);
      bTick.rotateY(bA);
      bTick.translate(Math.sin(bA) * (bR + 0.011), (cinchY0 + cinchY1) * 0.5, Math.cos(bA) * (bR + 0.011));
      Hard.add(steel, bTick, glowMat, wingAt);

      // Front-thigh sculpted diagonal tech-seam gusset bar & titanium clip stud (breaks up front thigh into bespoke techwear panels!)
      const seamPts = [];
      for (let i = 0; i <= 8; i++) {
        const f = i / 8, a = lerp(boneOut * 0.26, -boneOut * 0.24, f);
        const y = lerp(-Lth * 0.44, -Lth * 0.62, f);
        const uS = clamp01(-y / Lth * 0.50);
        const rr = pantAt(uS, 3) + 0.008;
        seamPts.push([Math.sin(a) * rr, y, Math.cos(a) * rr]);
      }
      Hard.add(steel, buildPipingStrip(seamPts, 0.0060), tiMat, wingAt);
      const kneeTab = new THREE.BoxGeometry(0.036, 0.016, 0.012);
      kneeTab.translate(Math.sin(boneOut * 0.12) * 0.156, -Lth * 0.54, Math.cos(boneOut * 0.12) * 0.158);
      Hard.add(steel, kneeTab, tiMat, wingAt);

      // 2-TIER ARCHITECTURAL CHEVRON WING-PANELS + LAYERED UPPER-THIGH UTILITY HOLSTER POD!
      const aFront = boneOut * 0.28;
      const aBack = boneOut * 1.36;
      const aLo = Math.min(aFront, aBack), aHi = Math.max(aFront, aBack);
      const yTopFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const rearK = clamp01(-Math.cos(a) * 1.15);
        return lerp(0.088, 0.024, rearK);
      };
      const yBotFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const da = Math.abs(wrapAngle(a - boneOut)) / (0.56 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const edgeY = Math.cos(a) < 0 ? -Lth * 0.42 : -Lth * 0.38;
        return lerp(edgeY, -Lth * 0.62, Math.pow(outerK, 0.82));
      };
      const wingR = (v, a2) => {
        const da = Math.abs(wrapAngle(a2 - boneOut)) / (0.56 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const rearTuck = Math.max(0, -Math.cos(a2)) * 0.032;
        const hipFlush = lerp(0.128, 0.142, outerK) - rearTuck;
        const flareOut = lerp(0.006, 0.042, Math.pow(outerK, 0.78)) * Math.pow(v, 0.86);
        return hipFlush + flareOut;
      };
      Hard.add(steel, buildWingPanel(yTopFn, yBotFn, wingR, aLo, aHi, 0.0095, 8, 12), wingMat, wingAt);

      // Tier-2 Layered Sculpted Cargo-Tech Utility Pod mounted crisply on the outer thigh face of the wing panel!
      const pLo = lerp(aLo, aHi, 0.28), pHi = lerp(aLo, aHi, 0.72);
      const podTop = () => -Lth * 0.06;
      const podBot = (u) => lerp(-Lth * 0.36, -Lth * 0.44, 1 - Math.abs(2 * u - 1));
      const podR = (v, a2) => wingR(lerp(0.18, 0.68, v), a2) + 0.0115;
      Hard.add(steel, buildWingPanel(podTop, podBot, podR, pLo, pHi, 0.010, 4, 6), plate, wingAt);
      // Machined titanium top flap latch bar across the utility pod
      Hard.add(steel, buildWingPanel(() => -Lth * 0.055, () => -Lth * 0.125, (v, a2) => podR(v * 0.18, a2) + 0.004, pLo + 0.04, pHi - 0.04, 0.007, 2, 4), tiMat, wingAt);

      const ptOnWing = (v, u) => {
        const a = lerp(aLo, aHi, u);
        const y = lerp(yTopFn(u), yBotFn(u), v);
        const rr = wingR(v, a, u) + 0.0050;
        return [Math.sin(a) * rr, y, Math.cos(a) * rr];
      };
      const frontEdge = [], backEdge = [], botEdge = [], podAccent = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        frontEdge.push(ptOnWing(v, 0.015));
        backEdge.push(ptOnWing(v, 0.985));
      }
      for (let i = 0; i <= 16; i++) botEdge.push(ptOnWing(0.985, i / 16));
      for (let i = 0; i <= 6; i++) {
        const u = lerp(0.32, 0.68, i / 6), a = lerp(aLo, aHi, u);
        const rr = podR(0.22, a) + 0.0065;
        podAccent.push([Math.sin(a) * rr, -Lth * 0.135, Math.cos(a) * rr]);
      }
      Hard.add(steel, buildPipingStrip(frontEdge, 0.0040), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(backEdge, 0.0040), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(botEdge, 0.0042), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(podAccent, 0.0030), glowMat, wingAt);

      // Sleek Exposed-Frame MECHANICAL Bionic Prosthetic Leg
      this.clydeTankGreave(steel, side, lr, plate, joint, trim, tiMat, steelMat, glowMat);
    }

    // 3. Left Forearm — Sleek Monolith Obsidian Cyberdeck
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
      r: (v) => rAt(lerp(0.14, 0.94, v)) + 0.0032,
      a0: 0,
      a1: TAU,
      th: 0.0038,
      rows: 4,
      cols: 12,
      bev: 0.0018,
    }), joint, at);

    const deckR = (v, a2) => {
      const base = rAt(lerp(0.18, 0.88, v));
      const crest = 0.0075 * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 1.05);
      const arch = Math.sin(Math.PI * clamp01(v * 0.9 + 0.05));
      return base + 0.0052 + crest * (0.65 + 0.35 * arch);
    };
    Hard.add(K, Hard.shell({
      y0: -0.18 * Lf,
      y1: -0.88 * Lf,
      r: deckR,
      a0: Math.PI - 1.32,
      a1: Math.PI + 1.32,
      th: 0.0062,
      rows: 5,
      cols: 8,
      bev: 0.0028,
    }), plate, at);

    for (const [q0, q1, lift] of [[0.14, 0.22, 0.0068], [0.85, 0.95, 0.0062]]) {
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0050,
        rows: 2,
        cols: 12,
        bev: 0.0020,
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
    this.consoleOff = 0.0125;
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
      r: (v) => rAt(lerp(0.58, 0.93, v)) + 0.0022,
      a0: 0,
      a1: TAU,
      th: 0.0030,
      rows: 3,
      cols: 12,
      bev: 0.0015,
    }), joint, at);

    for (const [q0, q1, lift] of [[0.56, 0.67, 0.0055], [0.80, 0.93, 0.0052]]) {
      const qMid = (q0 + q1) * 0.5;
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0048,
        rows: 2,
        cols: 12,
        bev: 0.0020,
      }), trim, at);
      for (const aOut of [Math.PI, Math.PI + 0.58, Math.PI - 0.58]) {
        const rTick = rAt(qMid) + lift + 0.0015;
        const tickGeo = new THREE.BoxGeometry(aOut === Math.PI ? 0.020 : 0.014, 0.0062, 0.0032);
        tickGeo.rotateY(aOut); tickGeo.translate(Math.sin(aOut) * rTick, -qMid * Lf, Math.cos(aOut) * rTick);
        Hard.add(K, tickGeo, glowMat, at);
      }
    }
  };

  // ── 6. Heroic Clyde 7755 Tank Poses & Locomotion (installed lazily ONLY when cLook === 'C', ZERO impact on Vee / Clyde A/B!) ──
  let posesInstalled = false;
  function installClydeCPoses() {
    if (posesInstalled || typeof Moves === 'undefined' || typeof MOVES_TANK === 'undefined') return;
    posesInstalled = true;

    const isCEnt = (e) => !!(e && e.fig && e.fig.cC);

    // Tall, grounded, predatory heavy-tank gait (ZERO squatting walk, bold long stride, dynamic driving sprint!)
    const MOVES_C_TANK = {
      ...MOVES_TANK,
      walk: { A: 0.64, hy: -0.022, vault: 0.026, lift: 0.12, lean: 0.040, push: 0.40, off: -0.04 },
      run: { A: 0.68, rate: 7.4, hy: -0.048, dip: 0.068, fly: 0.018, lift: 0.34, lean: 0.20, push: 0.64, off: -0.11 },
      SWAY: 0.036,
      ROLL: 0.058,
      COUNTER: 0.52,
      FOOT_X: 0.205,
      HEAVY: 2.0,
    };
    const CLYDE_C_STANCE = [[0.24, -0.16, 0.28], [-0.21, 0.14, -0.14]];

    // Commanding arm carry for Clyde 7755 Tank:
    //   - Idle: right shotgun slung relaxed-outward clear of deltoid/ribcage (ZERO shoulder pinch!), left monolith cyberdeck
    //     forearm angled naturally forward-outward showcasing the Alien-X V-taper + glowing deck!
    //   - Walk: fluid natural heavy arm counter-swing (original Moves.carry froze arms at rn=0!)
    //   - Run: driving athletic sprint pump on left cyberdeck arm + heavy purposeful momentum on right shotgun arm!
    //   - Air: balanced heroic heavy-tank jump hold (left arm balancing forward-out, right gun poised!)
    const origCarry = Moves.carry.bind(Moves);
    Moves.carry = function carryWithC(e, o, c) {
      if (!isCEnt(e) || c.mode === 'slide') return origCarry(e, o, c);
      const sw = c.sw || 0, rn = c.rn || 0, v = c.v || 0, air = c.mode === 'air';
      const b = e.build || {}, La = (b.ua + b.fa) || 0.70, sw0 = b.sw || 0.256, kk = La / 0.70;
      o.eR = 0; o.eL = 0; o.lY = 0; o.lP = 0;

      if (air) {
        const fall = c.fall || 0;
        this.grip(o, sw0 + 0.12, -0.46 + 0.10 * fall, 0.22, 8, -16 + 10 * fall);
        this.free(o, -(sw0 + 0.16), -0.34 + 0.16 * fall, 0.28);
        o.eR = 0.36; o.eL = -0.42;
        return;
      }

      const walkK = clamp01(v / 1.6);
      const swAmp = walkK * lerp(0.58, 1.0, rn);
      const reach = (dx, dz, k) => -(0.05 + Math.sqrt(Math.max(0.015, (k * La) ** 2 - dx * dx - dz * dz)));

      // Right shotgun arm: generous clean outward clearance (dx = 0.100..0.114 m -> zero shoulder pinch!), controlled heavy swing
      const rx = lerp(0.100, 0.114, rn);
      const gz = (lerp(0.160, 0.140, rn) - 0.26 * swAmp * sw) * kk;
      const rk = lerp(0.92, 0.85, rn) + 0.03 * Math.max(0, -sw) * rn;
      this.grip(o, sw0 + rx, reach(rx, gz, rk), gz, lerp(11, 5, rn), lerp(-25, -22 - 9 * sw, rn));

      // Left cyberdeck arm: angled heroically forward-outward at idle, swinging fluidly at walk, driving powerfully at run!
      const lx = lerp(0.124, 0.112, rn) - 0.025 * Math.max(0, sw) * rn;
      const fz = (lerp(0.215, 0.120, rn) + 0.36 * swAmp * sw) * kk;
      const lk = lerp(0.86, 0.75, rn) - 0.06 * Math.max(0, sw) * rn;
      const lyBase = reach(lx, fz, lk);
      const lyLift = rn * Math.max(0, sw) * 0.11 * kk; // athletic upward chest-drive on forward sprint swing!
      this.free(o, -(sw0 + lx), lyBase + lyLift, fz);

      o.eR = lerp(0.32, 0.42, rn);
      o.eL = lerp(-0.36, -0.42, rn);
    };

    // Custom mvIdleC & mvRunC (only swapped in for cLook === 'C'; Vee and Clyde A/B keep exact original procs!)
    const origSwap = Moves.swap.bind(Moves);
    function mvIdleC(e, out) {
      const M = Moves, m = M.tick(e, 'idle'), dt = m.dt, F = m.feet;
      copyPose(A.STANCE, out); out.grip = 0;
      if (m.enter) {
        const v0 = m.fresh ? 0 : m.vPk || 0, pv = e.anim.pose; m.stop.t = 0; m.stop.k = clamp01((v0 - 2) / 4.5);
        for (let f = 0; f < 2; f++) { const j = f ? e.J.ftL : e.J.ftR, q = F[f]; q.x = j.x; q.z = j.z; q.h = e.yaw - ((f ? pv.fLa : pv.fRa) || 0); q.step = null; q.down = j.y - e.y < 0.05; }
        m.stepGap = 0.05;
      }
      M.plantFeet(e, out, m, CLYDE_C_STANCE, dt);
      const stepping = F[0].step ? 0 : F[1].step ? 1 : -1, onR = stepping === 0 ? 0 : stepping === 1 ? 1 : 0.68;
      m.wt = damp(m.wt ?? onR, onR, stepping >= 0 ? 14 : 3, dt);
      const wside = m.wt * 2 - 1, t = e.time, sway = Math.sin(t * 0.50) * 0.10;
      const avg = wrapAngle((out.fRa + out.fLa) / 2 - (CLYDE_C_STANCE[0][2] + CLYDE_C_STANCE[1][2]) / 2);

      // Commanding, proud, relaxed boss-juggernaut posture (open S-curve chest, wide athletic base, subtle bladed authority)
      out.hy = -0.022 - 0.008 * Math.abs(wside);
      out.hx = (wside + sway) * 0.024;
      out.pR = (wside + sway) * 0.044;
      out.lean = 0.016 + Math.sin(t * 0.72 + 1) * 0.006;
      out.cLean = -0.028;
      out.roll = -out.pR * 0.72 + Math.sin(t * 0.55) * 0.010;
      out.yaw = clamp(-avg * 0.75, -0.9, 0.9) - 0.20;
      out.cYaw = -out.yaw + 0.14 + Math.sin(t * 0.85) * 0.018;
      out.hdY = -0.05 + Math.sin(t * 0.42) * 0.028;

      const br = e.breathPh !== undefined ? Math.sin(e.breathPh) * (e.breathK || 1) : Math.sin(t * 1.15);
      out.hy += br * 0.007;
      out.cLean -= br * 0.020;
      out.hdP = 0.032 - br * 0.010;

      const P0 = m.stop; if (P0.t < 0.9 && P0.k > 0) { const u = P0.t, f = u < 0.07 ? u / 0.07 : Math.exp(-(u - 0.07) / 0.16) * Math.cos((u - 0.07) * 9); out.lean += P0.k * 0.26 * f; out.hdP -= P0.k * 0.16 * f; out.hy -= P0.k * 0.06 * Math.sin(Math.PI * clamp01(u / 0.4)); m.hit += u < 0.02 ? P0.k * 0.7 : 0; }
      const L = m.land; if (L.t < 0.6) { const env = L.t < 0.05 ? L.t / 0.05 : Math.exp(-(L.t - 0.05) / 0.14); out.hy -= (0.03 + 0.11 * L.k) * env; out.lean += (0.05 + 0.14 * L.k) * env; }

      M.carry(e, out, { mode: 'idle', rn: 0, sw: 0, v: Math.hypot(e.vx, e.vz) });
      M.arms(e, out, m, 0.075);
      m.lastV = Math.hypot(e.vx, e.vz);
      return out;
    }
    mvIdleC.mv = true;

    function mvRunC(e, out) {
      e.mvT = MOVES_C_TANK;
      mvRun(e, out);
      // Refine chest poise & head steadiness for the tall Alien-X proportions
      const v = Math.hypot(e.vx, e.vz), rn = clamp01((v - 1.8) / (7.2 - 1.8));
      out.cLean = lerp(-0.015, 0.045, rn);
      out.hdP = -out.lean * 0.76 - out.cLean * 0.55;
      return out;
    }
    mvRunC.mv = true;
    mvRunC.banks = true;

    Moves.swap = function swapWithC(e, proc) {
      if (!isCEnt(e)) return origSwap(e, proc);
      e.mvT = MOVES_C_TANK;
      if (!this.on(e)) return proc;
      if (proc === procIdle) return mvIdleC;
      if (proc === procRun || proc === procRush) return mvRunC;
      return origSwap(e, proc);
    };

    // Heroic relaxed straight-arm A-stance for Model Viewer Turnaround (ZERO chicken-wing elbows!)
    if (typeof Viewer !== 'undefined' && typeof Viewer.tick === 'function') {
      const origVTick = Viewer.tick.bind(Viewer);
      Viewer.tick = function viewerTickWithC(dtReal) {
        origVTick(dtReal);
        if (this.motion === 'turn' && Player.hero === 'clyde' && Player.fig?.cC) {
          const q = Player.anim.pose;
          copyPose(VIEW_POSE, q);
          q.hy = 0.020;
          q.lean = 0.012;
          q.cLean = -0.018;
          q.hdP = 0.014;
          q.fRx = 0.185; q.fLx = -0.185;
          q.fRz = 0.01; q.fLz = -0.01;
          q.fRa = 0.10; q.fLa = -0.10;
          // Straight-ish heroic A-stance arms (97.7% straight -> clean natural elbow hang, zero chicken-wing bulge!)
          q.rR = q.rL = 0.366;
          q.yR = q.yL = -0.725;
          q.aR = 1.502; q.aL = -1.502;
          q.eR = 0.18; q.eL = -0.18;
          Player.anim.plant = null;
          if (Player.embodied) Player.embodied.active = false; // prevent stale pre-viewer Embodied joints overriding Turnaround!
          solveRig(Player, Player.J);
        }
      };
    }
  }

  const _cHa = new V3(), _cHb = new V3(), _cHc = new V3(), _cHm = new THREE.Matrix4();

  HeroFigure.prototype.update = function updateWithC(J, ent) {
    if (!posesInstalled) installClydeCPoses();
    if (this.cC && !this._cTankTuned) {
      this._cTankTuned = true;
      // Disable Alien-X cosmic star specks cleanly on Clyde C (pure flat matte obsidian void-black + crisp PCB traces only!)
      if (this.mSuit?.look) {
        this.mSuit.look.stars = false;
        if (this.mSuit.made) this.mSuit.made = false;
        this.mSuit.needsUpdate = true;
      }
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
      const lenK = grip ? 0.78 : 1.00;
      h.scale.set(sd * s * 0.88, s * lenK, s * (grip ? 1.06 : 0.90));

      t.quaternion.copy(h.quaternion);
      t.position.copy(ha)
        .addScaledVector(_cHa, 0.036 * s)
        .addScaledVector(_cHc, sd * 0.038 * s)
        .addScaledVector(_cHb, 0.011 * s);
      t.scale.set(sd * s * 0.88, s * (grip ? 0.85 : 0.94), s * 0.88);
    }

    return res;
  };
})();
