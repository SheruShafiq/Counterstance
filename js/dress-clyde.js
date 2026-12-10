// ─── Counterstance · Clyde 7755 Tank (DRAFT v6 Clean Rebuild, cLook = 'C', 2026-12-10) ─────────────────────────────────
// Clean, zero-clipping, zero-clutter rebuild across all 6 perspectives (front, 3/4, left/right side, back, top):
//   - Proportions & Scale: ~2.15 m crown (+39 cm over Vee), proportional commanding ~8.5-head anime hero build (headR 0.114),
//     clean V-taper torso strictly inside shoulder joints (sw 0.242 > chest 0.232 -> ZERO armpit creases or shoulder striping!),
//     clean legRad driven 100% from BODY_SHEET.clydeC (ZERO rear butt shark-fin spike!), starless pure void-black suit with
//     crisp symmetric PCB chest/spine circuit bus & glowing lumbar core.
//   - Head, Chin & Neck: balanced proud masculine neck (centered, smooth ~28-deg trapezius, ~4 cm natural chin overhang —
//     NO pinched turtle-neck, NO hunchback ramp, NO sinking chin!), smooth faceless mask, flush temple neural bars.
//   - Hair: clean high-res swept-back combed scalp cap (NO bumpy sausage crown clumps!), ONE razor-sleek non-clipping anime
//     face-framing scythe bang computed directly outside skullFn (+12% clearance -> ZERO face clipping!), and a sleek, cohesive
//     layered flame-bladed anime ponytail plume (compact from Front & Back, sweeping waterfall from Side & 3/4, clean from Top!).
//   - Arms & Hands: heroic buff deltoids/biceps tapering smoothly into athletic forearms, sleek outer-face monolith cyberdeck
//     (matching right forearm silhouette balance), minimal twin right wrist cuffs, & sculpted graceful stylized anime hands.
//   - Lower Body: tailored matte charcoal architectural techwear trousers (ONE clean unified shade — ZERO jagged fold patches,
//     ZERO floating front shards, ZERO clownish balloons!), flush integrated A-line hip wing-panels starting directly from under
//     the belt (ZERO floating saddlebag gap!), sleek knee-cinch cuff straps, & clean non-clipping exposed-frame bionic legs
//     (sleek tucked lateral stabilizer linkages, twin chrome-steel Achilles pistons, front tibial damper notch, & sleek cyber-feet).
//   - Custom Heroic Poses: tall straight-legged A-stance turnaround, grounded commanding idle, tall heavy walk, & driving run.
// Isolated here (loaded right after dress-figure.js) so Vee and Clyde A/B remain bit-identical while C is a DRAFT.
'use strict';

(() => {
  if (typeof Variant === 'undefined' || !Variant.defs?.cLook || typeof HeroFigure === 'undefined') return;

  if (!Variant.defs.cLook.opts.some((o) => o[0] === 'C')) {
    Variant.defs.cLook.opts.push([
      'C',
      '7755 Tank (DRAFT)',
      'towering ~2.15 m starless void-black heavy hero, balanced anime proportions, swept sculpted hair, sleek forearm cyberdeck, tailored flush-wing techwear pants, exposed bionic legs, and custom tank poses',
    ]);
  }
  const isClydeC = () => Variant.is('cLook', 'C');

  // ── 1. Commanding ~2.15 m, ~8.5-Head Heroic Proportions (NO pinhead, NO stretched torso, ZERO armpit clipping!) ──
  // Golden rule for buildSkinSteps: chest max half-width (0.232 m) stays cleanly INSIDE shoulder joints (sw = 0.242 m)
  // so arms emerge cleanly out of the shoulder sockets with smooth deltoid flow and zero armpit/shoulder-top mesh folds!
  const CLYDE_C_BUILD = {
    hipW: 0.118,
    hipH: 1.190,
    torso: 0.585,
    neck: 0.145,
    headR: 0.114,
    ua: 0.350,
    fa: 0.335,
    th: 0.560,
    sh: 0.630,
    sw: 0.242,
    r: { torsoW: 0.232, torsoD: 0.146, ua: 0.098, fa: 0.072, th: 0.110, sh: 0.076, neck: 0.082 },
  };
  const CLYDE_C_BULK = { chest: 1.0, arms: 1.0, neck: 1.0, neckTop: 0.0 };

  // Clean athletic Alien-X S-curve torso: crisp V-taper (0.146 waist -> 0.226 chest, cleanly inside sw=0.242 -> ZERO armpit creases!),
  // smooth natural athletic pelvis/glutes (matching thigh back 0.112 -> ZERO rear butt spike!), ZERO internal muscle lumps.
  const CLYDE_C_TORSO = [
    [-0.26, 0.030, 0.036, 0.048, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.20, 0.082, 0.078, 0.088, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.11, 0.138, 0.104, 0.110, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.03, 0.148, 0.104, 0.112, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.06, 0.147, 0.098, 0.102, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.16, 0.146, 0.094, 0.092, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.28, 0.160, 0.102, 0.096, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.42, 0.184, 0.122, 0.114, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.55, 0.206, 0.144, 0.128, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.68, 0.222, 0.156, 0.134, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.78, 0.226, 0.150, 0.134, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.86, 0.224, 0.134, 0.128, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // Clean, balanced masculine trapezius & upright neck (dz above J.neck = 1.775 m):
  //   - Continuous monotonic Alien-X trapezius slope directly into deltoid top (ZERO dip/saddle valley between trap & shoulder!)
  //   - Balanced, natural vertical neck column (front throat 0.036-0.044 m, back nape 0.072-0.088 m -> crisp ~3.5 cm chin overhang!)
  const CLYDE_C_YOKE = [
    [-0.045, 0.224, 0.122, 0.126, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.010, 0.214, 0.104, 0.124, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.022, 0.190, 0.084, 0.114, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.052, 0.148, 0.064, 0.100, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.082, 0.102, 0.048, 0.088, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.110, 0.084, 0.042, 0.080, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.142, 0.077, 0.039, 0.074, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.176, 0.070, 0.036, 0.068, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.208, 0.062, 0.033, 0.062, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // Clean, 100% symmetric Year 7755 PCB chest & spine circuit bus (no lopsided shoulder branch, no stray floating stub!)
  const CLYDE_C_TRACES = [
    // Front neck-to-chest 3-line parallel PCB bus (mirrored cleanly left & right!)
    { f: 1, w: 1.05, m: true, p: 'ab', s: 0.55, pts: [0.022, 1.635, 0.022, 1.540, 0.078, 1.484, 0.078, 1.368, 0.052, 1.342, 0.052, 1.300] },
    { f: 1, w: 1.05, m: true, p: 'ab', s: 0.55, pts: [0.031, 1.628, 0.031, 1.544, 0.088, 1.487, 0.088, 1.402] },
    { f: 1, w: 1.05, m: true, p: 'ab', s: 0.55, pts: [0.040, 1.621, 0.040, 1.548, 0.098, 1.490, 0.098, 1.442, 0.126, 1.414] },
    // Clean center sternum line
    { f: 1, w: 1.05, p: 'ab', s: 0.60, pts: [0, 1.515, 0, 1.330] },
    // Rear twin spine bus rising out of glowing lumbar core + symmetric lat branches
    { f: -1, w: 1.05, p: 'b', s: 0, pts: [0.0065, 1.148, 0.0065, 1.610] },
    { f: -1, w: 1.05, p: 'b', s: 0, pts: [-0.0065, 1.148, -0.0065, 1.610] },
    { f: -1, w: 1.05, m: true, p: 'b', s: 0, pts: [0.0175, 1.140, 0.062, 1.184, 0.062, 1.325] },
  ];

  // BODY_SHEET.clydeC: buff sculpted heroic upper arms tapering into sleek athletic forearms + sturdy smooth thighs
  // (back 64 px -> 0.115 m, matching torso pelvis -> ZERO rear butt spike!) + slim lower carbon tibia pylon!
  BODY_SHEET.clydeC = {
    torsoPx: 365,
    upperArm: {
      span: 196,
      rows: [
        [0.00, 96, 50, 50, 2.14], // smooth rounded deltoid cap sitting flush with the trapezius sweep (ZERO trap-to-shoulder dip!)
        [0.20, 114, 58, 58, 2.16], // broad sculpted heroic deltoid/bicep peak
        [0.44, 106, 55, 55, 2.16], // full athletic bicep/tricep
        [0.68, 92, 48, 48, 2.16],
        [0.86, 82, 43, 43, 2.16],
        [1.00, 74, 39, 39, 2.18],
      ],
    },
    forearm: {
      span: 182,
      rows: [
        [0.00, 74, 39, 39, 2.18], // seamless elbow-to-forearm athletic taper (ZERO elbow pinch, ZERO Popeye bulk!)
        [0.20, 75, 40, 39, 2.22],
        [0.45, 66, 35, 34, 2.24],
        [0.70, 54, 28, 28, 2.24],
        [0.88, 44, 24, 23, 2.22],
        [1.00, 39, 21, 21, 2.20],
      ],
    },
    thigh: {
      span: 280,
      rows: [
        [0.00, 122, 60, 64, 2.12], // smooth athletic upper thigh matching torso pelvis (ZERO glute spike!)
        [0.18, 124, 62, 64, 2.14],
        [0.38, 116, 60, 60, 2.16],
        [0.60, 102, 55, 54, 2.18],
        [0.82, 86, 48, 46, 2.20],
        [1.00, 70, 40, 38, 2.24],
      ],
    },
    shin: {
      span: 280,
      rows: [
        [0.00, 70, 40, 38, 2.24],
        [0.18, 70, 36, 40, 2.24],
        [0.36, 54, 28, 32, 2.24],
        [0.54, 38, 23, 21, 2.26], // slim internal carbon tibia pylon exposing clean bionic negative space!
        [0.74, 31, 19, 18, 2.26],
        [0.90, 29, 18, 18, 2.24],
        [1.00, 30, 19, 19, 2.22],
      ],
    },
    fit: { arm: 1.0, leg: 0.90 },
  };

  // ── 2. Proportional Commanding Head + Smooth Chiseled Masculine Chin + Sleek Swept Anime Hair ──
  HEAD_SHEET.clydeC = {
    girth: 0.88,
    size: 1.03, // proportional ~8.5-head anime hero skull (~0.252 m tall x 0.178 m wide -> ZERO pinhead!)
    eye: [0.54, 1.32, 1.24, 0, -0.09, 0.088],
    bridgeY: 0.18,
    socketY: -0.02,
    c0: [0, -0.45, 0.24],
    c1: [0, 0.1, 0.1],
    square: 0.22,
    wide: 1.14,
    sections: [
      [-1.00, 0.145, 0.495, 0.285], // crisp sculpted anime masculine chin point (NO vertical peg/tab in Side view!)
      [-0.94, 0.225, 0.545, 0.045], // shallow ~20-deg rising jawline straight into throat (NO narrow U-slot, NO rounded pouch!)
      [-0.82, 0.345, 0.588, -0.245],
      [-0.60, 0.468, 0.610, -0.530],
      [-0.36, 0.555, 0.620, -0.745],
      [-0.12, 0.595, 0.628, -0.890],
      [0.12, 0.615, 0.632, -0.980],
      [0.34, 0.625, 0.622, -1.000],
      [0.58, 0.590, 0.578, -0.940],
      [0.79, 0.480, 0.452, -0.780],
      [0.93, 0.280, 0.220, -0.450],
      [1.00, 0.020, -0.040, -0.160],
    ],
  };

  // Clean high-res swept-back combed scalp cap (NO bumpy sausage crown clumps, NO jagged hairline teeth!)
  const CLYDE_C_CAP = (ph) => {
    const a = Math.abs(wrapAngle(ph));
    const front = 0.74 + 0.07 * lobe(a, 0.46, 0.28) - 0.10 * lobe(a, 0, 0.22) - 0.12 * sstep(0.68, 1.25, a);
    const k = sstep(1.22, 1.82, a);
    return front * (1 - k) + (0.08 - 0.44 * sstep(1.84, 3.0, a)) * k;
  };
  const CLYDE_C_COMB = (th, ph) => {
    const base = typeof CLYDE_B_COMB === 'function' ? CLYDE_B_COMB(th, ph) : 0.055;
    const crownLift = 0.028 * Math.pow(Math.max(0, Math.cos(th)), 0.85);
    return base + crownLift;
  };

  // Sleek, cohesive, flame-bladed anime warrior ponytail (compact & cool from Front/Back/Top, sweeping waterfall from Side/3/4!)
  const CLYDE_C_BUN = { at: [0, 0.90, -0.88], r: [0.32, 0.30, 0.32], axis: [0, 0.76, 0.65] };

  function buildClydeTankHair(skullFn, headR) {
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

    // 1. GUARANTEED ZERO-CLIPPING Sculpted Anime Face-Framing Lock (computed directly OUTSIDE exact skullFn surface!)
    // Frames cleanly OUTSIDE the outer corner of Clyde's right eye -> cheekbone -> jaw (ZERO eye crossing, ZERO clipping!)
    const skPt = (th, ph, pad) => {
      const p = skullFn(th, ph, new V3());
      const l = p.length() || 1;
      return [(p.x + p.x / l * pad) / headR, (p.y + p.y / l * pad) / headR, (p.z + p.z / l * pad) / headR];
    };
    const bangPts = [
      skPt(0.55, -0.34, 0.008), // roots smoothly right at upper-right temple hairline
      skPt(0.90, -0.56, 0.014), // sweeps cleanly OUTSIDE outer corner of right eye (ZERO eye overlap!)
      skPt(1.30, -0.63, 0.015), // hugs gracefully past outer cheekbone
      skPt(1.70, -0.60, 0.015), // glides smoothly down jaw curve
      skPt(2.06, -0.52, 0.014), // curves sleekly inward toward chin level
      skPt(2.36, -0.44, 0.014), // razor-sharp tapered tip floating cleanly just beside jaw!
    ];
    out.push({
      flow: true,
      flowK: 0.14,
      flame: 2.35,
      blade: true,
      w: 0.104,
      flat: 0.36,
      seg: 24,
      sides: 10,
      rootFade: 0.08,
      worldPts: bangPts,
      up: [-0.52, 0.08, 0.85],
    });
    // Fine sleek layered companion wisp right outside the main bang (adds depth without sticking out!)
    const wispPts = [
      skPt(0.66, -0.54, 0.009),
      skPt(1.04, -0.72, 0.014),
      skPt(1.44, -0.76, 0.015),
      skPt(1.82, -0.72, 0.015),
    ];
    out.push({
      flow: true,
      flowK: 0.18,
      flame: 2.25,
      blade: true,
      w: 0.068,
      flat: 0.34,
      seg: 18,
      sides: 8,
      rootFade: 0.08,
      worldPts: wispPts,
      up: [-0.72, 0.08, 0.69],
    });

    // 2. Lush, Cohesive, Sculpted Anime Ponytail Plume (9 bold overlapping crescent masses -> ZERO comb gaps, ZERO paper-knife fan!)
    // Inspired directly by the reference sheet: thick overlapping sculpted hair body exiting the tie cleanly and breaking ONLY
    // at the outer tips into sharp dynamic flame-blade points — lush & stylish from Front, 3/4, Left/Right Side, Back, AND Top Down!
    // [aEmitDeg, sideEmit, aGoalDeg, sideGoal, length, halfW, flatK, tipFlick]
    for (const [aE, sE, aG, sG, L, w, fl, flick] of [
      // Core sculptural body — 3 bold overlapping curved crescent locks forming ONE lush cohesive waterfall!
      [6, 0.00, 108, -0.02, 2.58, 0.44, 0.56, 0.08],
      [14, -0.14, 122, -0.22, 2.48, 0.40, 0.54, 0.10],
      [14, 0.14, 122, 0.20, 2.44, 0.39, 0.54, 0.10],
      // Upper crown flame-blades — charismatic anime crest rising cleanly & dynamically over the tie!
      [-6, -0.08, 72, -0.26, 2.08, 0.36, 0.48, 0.14],
      [-2, 0.10, 78, 0.24, 1.98, 0.34, 0.48, 0.14],
      [2, -0.22, 88, -0.34, 2.12, 0.33, 0.46, 0.15],
      // Lower cascading crescent tails — stacked overlapping V-taper framing the nape cleanly!
      [28, -0.10, 144, -0.14, 2.38, 0.36, 0.52, 0.08],
      [28, 0.10, 144, 0.14, 2.34, 0.35, 0.52, 0.08],
      [38, 0.00, 156, 0.00, 2.22, 0.34, 0.52, 0.06],
    ]) {
      const e = dir(aE, sE), g = dir(aG, sG);
      const n = nrm([e[0] - g[0], e[1] - g[1], e[2] - g[2]]);
      const bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
      const draw = Math.hypot(bn[0] * 0.70, bn[1], bn[2] * 0.99);
      const N = 16, d0 = 0.04, pts = [];
      let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0;
      pts.push(HU(X, Y, Z));
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        const curve = sstep(0.0, 0.94, t) - flick * 0.85 * sstep(0.78, 1.0, t);
        const d = slerp(e, g, clamp01(curve));
        const st = (L - d0) / N;
        X += d[0] * st; Y += d[1] * st; Z += d[2] * st;
        pts.push(HU(X, Y, Z));
      }
      out.push({
        flow: true,
        flowK: 0.44 * L / 2.58,
        flame: 1.65,
        blade: true,
        w: w * 0.90 / draw,
        flat: fl,
        seg: 30,
        sides: 14,
        rootFade: 0.06,
        worldPts: pts,
        up: [n[0] * 0.70, n[1], n[2] * 0.99],
      });
    }
    return out;
  }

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
    const torsoRows = [
      ...CLYDE_C_TORSO.map((r) => r.slice()),
      ...CLYDE_C_YOKE.map((r) => [vz(r[0]), ...r.slice(1)]),
    ];
    const vTop = torsoRows[torsoRows.length - 1][0];
    const vSkin = vz(0.095);
    torsoRows.monotone = true;
    torsoRows.sheetBase = torsoRows.map((r) => r.slice());
    torsoRows.sheetAnchor = [0.14, 0.28, 1.04, 1.12];
    torsoRows.sheetPower = torsoRows.map((r) => [
      r[0],
      r[0] < 0.86 ? lerp(2.08, 2.20, sstep(0.0, 0.65, r[0])) : lerp(2.14, 2.02, sstep(0.86, 1.15, r[0])),
    ]);
    torsoRows.sheetFeatures = [];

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
    // Smooth rounded deltoid dome emerging cleanly from sw=0.242 flush with trapezius -> ZERO dip or armpit crease!
    const armRad = S.armRad.map(() => (u, th) => {
      const d = (0.068 - u * Lc) / 0.118;
      const dome = d > 0 ? Math.sqrt(Math.max(0.10, 1 - d * d)) : 1;
      return sheetLimb(arms, clamp01(u), th) * dome;
    });
    // 100% pure BODY_SHEET.clydeC legs with smooth hip dome (NEVER blending into suitShape's old +0.55 glute spike -> ZERO rear butt spike!)
    const legRad = () => (u, th) => {
      const dome = u < 0.05 ? Math.sqrt(Math.max(0.14, 1 - ((0.05 - u) / 0.105) ** 2)) : 1;
      return sheetLimb(legs, clamp01(u), th) * dome;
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

  function buildPipingStrip(pts, width = 0.0036) {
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
      const px = p[0] + nx * 0.0018, py = p[1], pz = p[2] + nz * 0.0018;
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

  // Sleek, graceful sculpted anime cyber-hand (NOT a stubby mitten paddle!)
  function buildStylizedHandGeo() {
    const raw = clydeArmorSection([
      [-0.008, 0.036, -0.020, 0.022, 0.000, 0.009, 0.008],
      [0.036, 0.046, -0.018, 0.024, 0.002, 0.010, 0.008],
      [0.084, 0.047, -0.017, 0.023, 0.003, 0.010, 0.008], // crisp knuckle line
      [0.122, 0.041, -0.024, 0.014, 0.002, 0.009, 0.007], // tapered graceful fingers curve
      [0.156, 0.030, -0.034, -0.002, 0.000, 0.007, 0.006],
      [0.180, 0.016, -0.042, -0.018, -0.002, 0.005, 0.005], // sleek pointed anime fingertip edge
    ], 0);
    raw.rotateX(-Math.PI / 2);
    raw.computeVertexNormals();
    return raw;
  }

  function buildStylizedThumbGeo() {
    const raw = clydeArmorSection([
      [0.000, 0.016, -0.013, 0.014, 0, 0.005, 0.005],
      [0.036, 0.015, -0.012, 0.013, 0, 0.005, 0.005],
      [0.070, 0.012, -0.010, 0.010, 0, 0.004, 0.004],
      [0.092, 0.007, -0.007, 0.007, 0, 0.003, 0.003],
    ], 0);
    raw.rotateX(-Math.PI / 2);
    raw.computeVertexNormals();
    return raw;
  }

  // ── 4. Extend HeroFigure cleanly for Clyde 7755 Tank ──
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
    this.mHead.uniforms.uSheen.value = 0.010;
    this.headS = [0.95, 1.06, 0.98];
    const tmpGeo = headGeometry(b.headR, this.look.jaw, this.look.long || 0, this.look.chin || 0, this.look.face || null);
    const bb = new THREE.Box3().setFromBufferAttribute(tmpGeo.attributes.position);
    const L0 = (bb.max.y - bb.min.y) / 2 * this.headS[1], cy = (bb.max.y + bb.min.y) / 2 * this.headS[1];
    tmpGeo.dispose();
    const R0 = b.headR, ext = headExtent(sheet), k = sheet.size || 1, L1 = L0 * k, cy1 = cy + (k - 1) * L0;
    this.headS = [ext[0] * L1 / R0, L1 / R0, ext[1] * L1 / R0];
    this.headM = mesh(keptHead(R0, sheet, [cy1, L1], this.headS), this.mHead);
    this.skullFn = skullAt(this.headM.geometry);

    const hairMat = this.mHair = T('#181c26', { rimK: 1.08, keep: 0.22 });
    hairMat.uniforms.uSheen.value = 0.044;
    hairMat.uniforms.uBandLo.value = 0.80;
    hairMat.uniforms.uBandHi.value = 0.98;
    hairMat.uniforms.uFireDir = { value: new V3() };
    const capMat = T('#181c26', { rimK: 1.02, keep: 0.22, side: THREE.DoubleSide });
    capMat.uniforms.uSheen.value = 0.042;
    capMat.uniforms.uFireDir = { value: new V3() };

    this.hairM = mesh(hairGeometry(b.headR, CLYDE_C_CAP, CLYDE_C_COMB, this.skullFn, false, [216, 40, 0.64]), capMat);
    const hairDefs = buildClydeTankHair(this.skullFn, b.headR);
    this.hairC = clumpHair(b.headR, hairDefs, this.skullFn);
    this.clumpM = mesh(this.hairC.geo, hairMat);

    // Flush behind-ear/temple Year 7755 neural debug bar (no human ears)
    const barMat = T('#566176', { gloss: 0.60, rimK: 1.38, keep: 0.46 });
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

    // Compact sleek anodized-gunmetal ponytail cuff + snug hair base
    this.hairStyle = { tie: [0.68, 0.64] };
    const knot = this.tieM = new THREE.Group();
    const claspMat = T('#3c4558', { gloss: 0.62, rimK: 1.38, keep: 0.42 });
    claspMat.uniforms.uFireDir = { value: new V3() };
    const claspTrim = T('#1e232e', { gloss: 0.38, rimK: 1.20, keep: 0.26 });
    claspTrim.uniforms.uFireDir = { value: new V3() };
    const ax = new V3(0, 0.65, -0.76).normalize();
    const qTie = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
    for (const [R0c, tr, off, mat] of [[0.032, 0.0058, -0.004, claspTrim], [0.032, 0.0086, 0.007, claspMat], [0.029, 0.0055, 0.018, claspTrim]]) {
      const tm = new THREE.Mesh(new THREE.TorusGeometry(R0c, tr, 14, 28), mat);
      tm.frustumCulled = false; tm.quaternion.copy(qTie); tm.position.copy(ax).multiplyScalar(off); knot.add(tm);
    }
    const neckH = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.030, 0.034, 16), hairMat);
    neckH.frustumCulled = false; neckH.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax); neckH.position.copy(ax).multiplyScalar(0.007); knot.add(neckH);

    {
      const BN = CLYDE_C_BUN, hu = b.headR * this.headS[1], g = new THREE.SphereGeometry(1, 44, 28), p = g.attributes.position, ta = this.hairStyle.tie;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lon = Math.atan2(z, x), eq = Math.sqrt(Math.max(0, 1 - y * y));
        const ridge = Math.pow(Math.abs(Math.sin(7.0 * lon + 1.2 * y)), 0.6), r = 1 - 0.06 * (1 - ridge) * Math.pow(eq, 0.7);
        p.setXYZ(i, x * r * BN.r[2] * hu, y * BN.r[1] * hu, z * r * BN.r[0] * hu);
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

  // ── Sleek Articulated Mechanical Cyber-Foot (proportional athletic length, clean from front, side & back!) ──
  HeroFigure.prototype.clydeTankBoot = function clydeTankBoot(side, mesh, T) {
    const noFire = { value: new V3() };
    const chassis = this.mMechCore || (this.mMechCore = T('#0c0e14', { gloss: 0.12, rimK: 0.96, keep: 0.10 }));
    const armor = this.mMechArmor || (this.mMechArmor = T('#252c3b', { gloss: 0.36, rimK: 1.32, keep: 0.34 }));
    const titanium = this.mMechTi || (this.mMechTi = T('#525e76', { gloss: 0.66, rimK: 1.42, keep: 0.44 }));
    const steel = this.mMechSteel || (this.mMechSteel = T('#8996b0', { gloss: 0.88, rimK: 1.54, keep: 0.60 }));
    const soleMat = this.mSoleC3 || (this.mSoleC3 = T('#131720', { gloss: 0.16, rimK: 1.14, keep: 0.20 }));
    for (const m of [chassis, armor, titanium, steel, soleMat]) m.uniforms.uFireDir = noFire;
    const glow = this.mBootGlow || (this.mBootGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(SUIT_WHITE.clyde), fog: true }));
    const medial = side === 'R' ? 1 : -1;

    // 1. Slim internal mechanical foot chassis
    const core = clydeArmorSection([
      [-0.080, 0.032, 0.026, 0.114, 0.0, 0.009, 0.007],
      [-0.044, 0.038, 0.026, 0.128, 0.001, 0.009, 0.007],
      [0.006, 0.038, 0.026, 0.120, 0.002, 0.009, 0.007],
      [0.060, 0.042, 0.026, 0.086, 0.003, 0.009, 0.007],
      [0.126, 0.046, 0.026, 0.066, 0.003, 0.009, 0.007],
      [0.188, 0.046, 0.026, 0.052, 0.002, 0.008, 0.006],
      [0.244, 0.030, 0.026, 0.038, -0.002, 0.007, 0.005],
    ], medial);

    // 2. Segmented Mechanical Exo-Sole + Recessed Titanium Arch Bridge
    const soleHeel = clydeArmorSection([
      [-0.100, 0.048, 0.005, 0.029, 0.0, 0.005, 0.004],
      [-0.080, 0.056, 0.000, 0.029, 0.001, 0.005, 0.004],
      [-0.012, 0.058, 0.000, 0.029, 0.002, 0.005, 0.004],
      [0.004, 0.050, 0.014, 0.029, 0.002, 0.005, 0.004],
    ], medial);
    const archBridge = clydeArmorSection([
      [-0.004, 0.035, 0.019, 0.030, 0.002, 0.004, 0.004],
      [0.088, 0.037, 0.019, 0.030, 0.003, 0.004, 0.004],
    ], medial);
    const soleFore = clydeArmorSection([
      [0.082, 0.058, 0.009, 0.028, 0.003, 0.005, 0.004],
      [0.104, 0.064, 0.000, 0.028, 0.003, 0.005, 0.004],
      [0.178, 0.066, 0.000, 0.028, 0.003, 0.005, 0.004],
      [0.232, 0.054, 0.000, 0.028, 0.001, 0.005, 0.004],
      [0.262, 0.040, 0.007, 0.032, -0.002, 0.005, 0.004],
      [0.272, 0.024, 0.015, 0.035, -0.003, 0.005, 0.004],
    ], medial);

    // 3. Separated Articulated Armored Toe Shield + Chrome Hinge Axle
    const toePlate = clydeArmorSection([
      [0.168, 0.060, 0.029, 0.069, 0.003, 0.014, 0.004],
      [0.208, 0.056, 0.029, 0.059, 0.002, 0.014, 0.004],
      [0.242, 0.044, 0.029, 0.046, -0.001, 0.011, 0.004],
      [0.264, 0.028, 0.029, 0.037, -0.002, 0.008, 0.003],
    ], medial);
    const toeHinge = new THREE.CylinderGeometry(0.0068, 0.0068, 0.122, 12).rotateZ(Math.PI / 2).translate(0.003 * medial, 0.056, 0.156);

    // 4. Faceted Mid-Foot Carapace + Titanium Dorsal Spine
    const midBridge = clydeArmorSection([
      [0.056, 0.058, 0.032, 0.104, 0.003, 0.014, 0.004],
      [0.104, 0.060, 0.030, 0.088, 0.003, 0.014, 0.004],
      [0.144, 0.058, 0.030, 0.074, 0.003, 0.013, 0.004],
    ], medial);
    const dorsalSpine = clydeArmorSection([
      [0.032, 0.016, 0.094, 0.118, 0.002, 0.006, 0.003],
      [0.102, 0.016, 0.076, 0.097, 0.003, 0.006, 0.003],
      [0.156, 0.015, 0.060, 0.076, 0.003, 0.005, 0.003],
      [0.228, 0.012, 0.046, 0.058, 0.000, 0.004, 0.003],
    ], medial);

    // 5. Mechanical Heel Caliper + Achilles Anchor Clevis
    const heelCage = clydeArmorSection([
      [-0.098, 0.048, 0.029, 0.086, 0.0, 0.012, 0.004],
      [-0.078, 0.055, 0.029, 0.104, 0.001, 0.013, 0.004],
      [-0.022, 0.055, 0.029, 0.102, 0.002, 0.013, 0.004],
    ], medial);
    const heelClevis = new THREE.BoxGeometry(0.046, 0.030, 0.026).translate(0, 0.076, -0.086);

    // 6. Sleek Mechanical Ankle Gimbal + Dual-Side Servo Hubs + Tight Structural Link Struts
    const up = (secs) => clydeArmorSection(secs, 0).rotateX(-Math.PI / 2);
    const ankleYoke = up([
      [0.104, 0.042, -0.042, 0.046, 0, 0.009, 0.009],
      [0.128, 0.044, -0.044, 0.048, 0, 0.010, 0.010],
      [0.146, 0.040, -0.036, 0.042, 0, 0.009, 0.009],
    ]);
    const hubOut = new THREE.CylinderGeometry(0.026, 0.028, 0.016, 18).rotateZ(Math.PI / 2).translate(-medial * 0.050, 0.124, -0.006);
    const hubCore = new THREE.CylinderGeometry(0.017, 0.017, 0.019, 16).rotateZ(Math.PI / 2).translate(-medial * 0.052, 0.124, -0.006);
    const hubPin = new THREE.CylinderGeometry(0.0085, 0.0085, 0.023, 14).rotateZ(Math.PI / 2).translate(-medial * 0.054, 0.124, -0.006);
    const hubRing = new THREE.TorusGeometry(0.020, 0.0020, 8, 22).rotateY(Math.PI / 2).translate(-medial * 0.061, 0.124, -0.006);
    const hubIn = new THREE.CylinderGeometry(0.022, 0.024, 0.014, 16).rotateZ(Math.PI / 2).translate(medial * 0.049, 0.124, -0.006);
    const hubInPin = new THREE.CylinderGeometry(0.0085, 0.0085, 0.020, 14).rotateZ(Math.PI / 2).translate(medial * 0.051, 0.124, -0.006);

    const struts = [];
    for (const sx of [-medial, medial]) {
      const xo = sx * 0.052;
      struts.push(mesh(bootStrutGeo([xo, 0.114, 0.006], [sx * 0.056, 0.054, 0.142], 0.0056), titanium));
      struts.push(mesh(bootStrutGeo([sx * 0.046, 0.118, -0.008], [sx * 0.046, 0.054, -0.072], 0.0052), steel));
    }
    const heelTick = new THREE.BoxGeometry(0.032, 0.0038, 0.004).translate(0.0, 0.080, -0.100);
    const toeTick = new THREE.BoxGeometry(0.0034, 0.0034, 0.068).translate(0.003 * medial, 0.066, 0.198);

    return {
      k: 'boot',
      side,
      m: mesh(core, chassis),
      sole: mesh(soleFore, soleMat),
      extra: [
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
      const U = suit.uniforms;
      U.uLN.value = 0; // ZERO stray vertical arm suit-lines (clean symmetric PCB traces only!)
      U.uLen.value.set(b.torso, b.ua + b.fa, b.th + b.sh, (b.neck + b.headR) * 0.8);
      U.uLineCol.value.set(SUIT_WHITE.clyde);
      const sx = b.sw / 0.194, sy = b.torso / 0.485;
      const TP = CLYDE_C_TRACES.map((q) => ({
        ...q,
        w: q.w * 1.12,
        pts: q.pts.map((val, idx) => idx % 2 === 0
          ? (Math.abs(val) > 0.045 ? val * sx : val * 1.06)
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
    const cloth = this.mCloth = T('#252a36', { rimK: 1.06, keep: 0.42, side: THREE.DoubleSide });
    this.clydeTankClothes(T, loft, mesh, cloth);
    if (this.torsoRows.sheetBase && this.shells[0]) {
      const legs = ['R', 'L'].map((side) => this.parts.find((p) => p.k === 'limb' && p.ch === 'leg' + side && p.cloth));
      // Use ONE clean unified cloth material (eliminates jagged PS1 foldSector polygon stair-steps on the thighs!)
      this.trousers = new Trousers(this.shells[0], legs, cloth, 0.24);
      this.dress.add(this.trousers.mesh);
    }
  };

  // ── Clean, Zero-Clipping, Exposed-Frame Bionic Prosthetic Lower Leg ──
  // Non-overlapping angular zones (ZERO plate Z-fighting!), sleek tucked lateral stabilizer linkages (NO protruding chopsticks!),
  // open front tibial hydraulic damper notch, gleaming twin chrome-steel rear Achilles pistons, and rotary knee servos!
  HeroFigure.prototype.clydeTankGreave = function clydeTankGreave(K, side, lr, plate, joint, trim, tiMat, steelMat, glowMat) {
    const Ls = this.build.sh, a = 'kn' + side, b = 'ft' + side, sg = side === 'R' ? 1 : -1, so = -sg;
    const at = { a, b, ref: 'knee' };

    // Sleek athletic hourglass bionic profile: strong upper calf (0.094 m) tapering sharply to sleek ankle gimbal (0.038 m)
    const GRV = [
      [0.00, 0.080, 0.078, 0.070],
      [0.12, 0.088, 0.088, 0.086],
      [0.24, 0.086, 0.094, 0.100],
      [0.38, 0.072, 0.078, 0.084],
      [0.52, 0.052, 0.050, 0.048],
      [0.68, 0.044, 0.040, 0.036],
      [0.84, 0.042, 0.038, 0.035],
      [0.92, 0.042, 0.038, 0.035],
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
    const plateAt = (q0, q1, a0, a1, mat, { lift = 0, kl = 0, cols = 6, rows = 5, t = 0.0085, bev = 0.0034 } = {}) => {
      const kf = keel(kl), r = (v, a2 = 0) => rOut(lerp(q0, q1, v), a2) + lift + kf(a2);
      Hard.add(K, Hard.shell({ y0: -q0 * Ls, y1: -q1 * Ls, r, a0, a1, th: t, rows, cols, bev }), mat, at);
    };

    // 1. Slim Dark Carbon Central Tibia Endoskeleton Shaft + Machined Titanium Structural Rings
    Hard.add(K, Hard.shell({
      y0: -0.04 * Ls,
      y1: -0.88 * Ls,
      r: (v) => lerp(0.050, 0.029, sstep(0.10, 0.58, v)),
      a0: 0,
      a1: TAU,
      th: 0.005,
      rows: 6,
      cols: 12,
      bev: 0.0018,
    }), joint, at);
    for (const qRing of [0.56, 0.74]) {
      Hard.add(K, Hard.shell({
        y0: -(qRing - 0.020) * Ls,
        y1: -(qRing + 0.020) * Ls,
        r: () => 0.0345,
        a0: 0,
        a1: TAU,
        th: 0.0055,
        rows: 2,
        cols: 12,
        bev: 0.0018,
      }), tiMat, at);
    }

    // 2. Sculpted Floating Mechanical Knee Armor Shield + Sleek Dark-Anodized Upper Trim + Precision Titanium Bezel + V-Chevron
    const knR = (v, a2) => grv(lerp(0, 0.14, v), 1) + 0.010 + 0.013 * Math.sin(Math.PI * clamp01(v * 0.85 + 0.10)) * Math.max(0, 1 - Math.abs(wrapAngle(a2)) / 0.76);
    Hard.add(K, Hard.shell({ y0: 0.048, y1: -0.086, r: knR, a0: -0.98, a1: 0.98, th: 0.009, rows: 4, cols: 6, bev: 0.0036 }), plate, at);
    Hard.add(K, Hard.shell({ y0: 0.052, y1: 0.016, r: (v, a2) => knR(v * 0.3, a2) + 0.0036, a0: -0.88, a1: 0.88, th: 0.0060, rows: 2, cols: 6, bev: 0.0022 }), trim, at);
    Hard.add(K, Hard.shell({ y0: 0.048, y1: 0.036, r: (v, a2) => knR(v * 0.15, a2) + 0.0046, a0: -0.80, a1: 0.80, th: 0.0045, rows: 2, cols: 6, bev: 0.0018 }), tiMat, at);
    // Mechanical Rear Knee Joint Housing Cylinder (eliminates exposed bare black skin behind the knee in Back view!)
    Hard.add(K, Hard.shell({
      y0: 0.032,
      y1: -0.125 * Ls,
      r: (v) => lerp(0.068, 0.062, v),
      a0: Math.PI * 0.56,
      a1: Math.PI * 1.44,
      th: 0.007,
      rows: 3,
      cols: 8,
      bev: 0.0022,
    }), joint, at);
    const knV = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10, ang = lerp(-0.54, 0.54, u), vv = lerp(0.74, 0.24, Math.abs(2 * u - 1));
      const y = lerp(0.048, -0.086, vv), r = knR(vv, ang) + 0.0050;
      knV.push([Math.sin(ang) * r, y, Math.cos(ang) * r]);
    }
    Hard.add(K, buildPipingStrip(knV, 0.0032), glowMat, at);

    // 3. Tapered Front Shin Blade + Open Mid-Shin Chrome Tibial Shock Damper (strictly non-overlapping angular zones!)
    plateAt(0.13, 0.47, -0.76, 0.76, plate, { lift: 0.003, kl: 0.014, cols: 6, rows: 5, t: 0.009, bev: 0.0038 });
    // Open mid-shin front hydraulic notch (q=0.47..0.57)
    const zFrontTop = grv(0.46, 1) + 0.004, zFrontBot = grv(0.58, 1) + 0.004;
    Hard.add(K, Hard.strut([0, -0.45 * Ls, zFrontTop], [0, -0.59 * Ls, zFrontBot], 0.0085), steelMat, at);
    // Sleek lower front shin guard tapering cleanly into ankle gimbal
    plateAt(0.58, 0.82, -0.56, 0.56, plate, { lift: 0.003, kl: 0.010, cols: 5, rows: 4, t: 0.008, bev: 0.0032 });
    plateAt(0.58, 0.64, -0.68, 0.68, tiMat, { lift: 0.0045, kl: 0.007, cols: 5, rows: 2, t: 0.007, bev: 0.0022 });

    // 4. Sculpted Winged Upper-Calf Bionic Pods (strictly separated from front blade at 1.08..PI-0.34 -> ZERO Z-fighting!)
    for (const sideDir of [1, -1]) {
      const aStart = sideDir > 0 ? 1.08 : -Math.PI + 0.34;
      const aEnd = sideDir > 0 ? Math.PI - 0.34 : -1.08;
      const matPod = sideDir === sg ? plate : trim;
      Hard.add(K, Hard.shell({
        y0: -0.11 * Ls,
        y1: -0.52 * Ls,
        r: (v, a2) => {
          const q = lerp(0.11, 0.52, v);
          const wingFlare = 0.009 * Math.sin(Math.PI * Math.pow(v, 0.75));
          const tailTuck = -0.009 * sstep(0.68, 1.0, v);
          return rOut(q, a2) + wingFlare + tailTuck;
        },
        a0: aStart,
        a1: aEnd,
        th: 0.0085,
        rows: 6,
        cols: 5,
        bev: 0.0032,
      }), matPod, at);
    }
    plateAt(0.28, 0.45, Math.PI - 0.44, Math.PI + 0.44, tiMat, { lift: 0.005, cols: 4, rows: 3, t: 0.0085 });

    // 5. Exposed Twin Chrome-Steel Rear Achilles Hydraulic Shock Absorbers (snug & crisp behind central carbon pylon!)
    const zRearTop = -(grv(0.40, 3) + 0.004), zRearMid = -(grv(0.62, 3) + 0.016), zRearBot = -(grv(0.86, 3) + 0.020);
    for (const dx of [-0.016, 0.016]) {
      Hard.add(K, Hard.strut([dx, -0.39 * Ls, zRearTop], [dx * 0.90, -0.63 * Ls, zRearMid], 0.0084), tiMat, at);
      Hard.add(K, Hard.strut([dx * 0.90, -0.61 * Ls, zRearMid], [dx * 0.78, -0.88 * Ls, zRearBot], 0.0056), steelMat, at);
    }
    Hard.add(K, new THREE.BoxGeometry(0.044, 0.013, 0.016).translate(0, -0.625 * Ls, zRearMid), tiMat, at);

    // 6. Machined Knee Servo Drums (cleanly embedded into leg chassis!) + Snug Lower-Shin Lateral Stabilizer Linkages
    const yk = -0.064, xk = grv(0.12, 2) - 0.005;
    Hard.add(K, Hard.disc(0.029, 0.016, 18), tiMat, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.019, 0.019, 16), joint, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.009, 0.022, 14), steelMat, { ...at, off: [xk, yk, -0.004], side: so });
    Hard.add(K, Hard.ring(0.020, 0.024), null, { ...at, off: [xk + 0.0085, yk, -0.004], side: so }, true);
    Hard.add(K, Hard.disc(0.022, 0.014, 16), tiMat, { ...at, off: [-xk, yk, -0.004], side: so });
    Hard.add(K, Hard.disc(0.009, 0.017, 14), steelMat, { ...at, off: [-xk, yk, -0.004], side: so });

    // Lower-shin lateral stabilizer pistons tucked cleanly from mid-calf (q=0.50) down to ankle gimbal (q=0.84)
    for (const sSide of [so, -so]) {
      const rMid = 0.047, rAnk = 0.045;
      Hard.add(K, Hard.strut([sSide * rMid, -0.49 * Ls, -0.006], [sSide * rAnk, -0.84 * Ls, -0.006], 0.0048), steelMat, at);
      Hard.add(K, Hard.disc(0.011, 0.010, 12), tiMat, { ...at, off: [rMid, -0.49 * Ls, -0.006], side: sSide });
    }

    // 7. Crisp cool-white telemetry seams along shin keel
    Hard.add(K, Hard.seam(-0.15 * Ls, -0.45 * Ls, (v) => rOut(lerp(0.15, 0.45, v), 0) + 0.017, 0, 0.0022), null, at, true);
    Hard.add(K, Hard.seam(-0.60 * Ls, -0.80 * Ls, (v) => rOut(lerp(0.60, 0.80, v), 0) + 0.013, 0, 0.0020), null, at, true);
  };

  // ── 5. Clyde 7755 Outfit: Clean Starless PCB Torso + Tailored Flush-Wing Techwear Pants + Sleek Cyberdeck + Bionic Legs ──
  HeroFigure.prototype.clydeTankClothes = function clydeTankClothes(T, loft, mesh, cloth) {
    const P = this.parts, LR = this.limbR, push = 0.012;
    const noFire = { value: new V3() };
    // Rich unified matte dark-graphite charcoal (#252a36) — clean tailored cloth, ZERO jagged polygon fold patches!
    cloth.uniforms.uAlbedo.value.set('#252a36');
    cloth.uniforms.uKeep.value = 0.42;
    cloth.uniforms.uSheen.value = 0.014;
    cloth.uniforms.uFireDir = noFire;
    cloth.uniforms.uBandLo.value = 0.80;
    cloth.uniforms.uBandHi.value = 0.96;

    const beltMat = T('#293040', { gloss: 0.34, rimK: 1.24, keep: 0.38 });
    beltMat.uniforms.uFireDir = noFire;
    const plate = this.mMechArmor || this.plateMat(T);
    plate.uniforms.uFireDir = noFire;
    const joint = this.mJoint = this.mMechCore || T('#0c0e14', { gloss: 0.14, rimK: 1.00, keep: 0.10 });
    joint.uniforms.uFireDir = noFire;
    const trim = this.mTrim = T('#343d50', { gloss: 0.46, rimK: 1.30, keep: 0.36 });
    trim.uniforms.uFireDir = noFire;
    const tiMat = this.mMechTi || T('#525e76', { gloss: 0.66, rimK: 1.42, keep: 0.44 });
    tiMat.uniforms.uFireDir = noFire;
    const steelMat = this.mMechSteel || T('#8996b0', { gloss: 0.88, rimK: 1.54, keep: 0.60 });
    steelMat.uniforms.uFireDir = noFire;
    const wingMat = T('#202531', { gloss: 0.16, rimK: 1.12, keep: 0.42, side: THREE.DoubleSide });
    wingMat.uniforms.uSheen.value = 0.012;
    wingMat.uniforms.uFireDir = noFire;
    wingMat.uniforms.uBandLo.value = 0.80;
    wingMat.uniforms.uBandHi.value = 0.96;
    const strapMat = T('#1b202b', { gloss: 0.28, rimK: 1.18, keep: 0.34 });
    strapMat.uniforms.uFireDir = noFire;

    const steel = this.steel = Hard.kit(this.dress, SUIT_WHITE.clyde);
    if (this.mBootGlow) steel.glow.push(this.mBootGlow);
    for (const g of (this._cTankGlows || [])) steel.glow.push(g);
    const glowMat = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true, side: THREE.DoubleSide });
    steel.glow.push(glowMat);

    // 1. Pelvic Shell & Structured Wide Obsidian Tech-Waistband + 4 Belt Loops + Front Clasp + Rear Firmware Dock
    const dip = (th) => 0.015 * lobe(th, Math.PI * 1.5, 0.65);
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
        const groove = (v > 0.116 && v < 0.128) || (v > 0.162 && v < 0.174) ? -0.0036 : 0;
        const facet = 0.0040 * (lobe(th, Math.PI / 2, 0.35) + lobe(th, Math.PI * 1.5, 0.45));
        return push + 0.005 + (0.015 + groove + facet) * edge;
      },
      dip,
      dipW: () => 1,
    });

    for (const thLoop of [Math.PI * 0.5 - 0.54, Math.PI * 0.5 + 0.54, Math.PI * 1.5 - 0.52, Math.PI * 1.5 + 0.52]) {
      const lg = new THREE.Group();
      const loopMesh = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.078, 0.013), tiMat);
      loopMesh.frustumCulled = false; lg.add(loopMesh);
      const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.016), steelMat);
      rivet.position.set(0, -0.024, 0.001); rivet.frustumCulled = false; lg.add(rivet);
      this.dress.add(lg);
      P.push({ k: 'tmount', m: lg, v: 0.145, th: thLoop, off: push + 0.019 });
    }

    // Front Clasp Buckle
    {
      const bg = new THREE.Group();
      const base = new THREE.Mesh(
        clydeArmorSection([
          [-0.011, 0.060, -0.030, 0.030, 0, 0.010, 0.010],
          [0.017, 0.048, -0.023, 0.023, 0, 0.008, 0.008],
        ], 0),
        tiMat,
      );
      base.frustumCulled = false; bg.add(base);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.021, 0.010), joint);
      housing.position.set(0, 0, 0.015); housing.frustumCulled = false; bg.add(housing);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.0084, 0.005), glowMat);
      bar.position.set(0, 0, 0.020); bar.frustumCulled = false; bg.add(bar);
      this.dress.add(bg);
      P.push({ k: 'tmount', m: bg, v: 0.145, th: Math.PI / 2, off: push + 0.019 });
    }

    // Rear Docked Year 7755 Firmware Module
    {
      const rg = new THREE.Group();
      const slab = new THREE.Mesh(
        clydeArmorSection([
          [-0.013, 0.072, -0.030, 0.030, 0, 0.010, 0.010],
          [0.020, 0.060, -0.024, 0.024, 0, 0.008, 0.008],
        ], 0),
        plate,
      );
      slab.frustumCulled = false; rg.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.008, 0.011), tiMat);
      rail.position.set(0, 0.013, 0.018); rail.frustumCulled = false; rg.add(rail);
      for (const lx of [-0.026, 0.026]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.0036, 0.004), glowMat);
        led.position.set(lx, -0.009, 0.0215); led.frustumCulled = false; rg.add(led);
      }
      this.dress.add(rg);
      P.push({ k: 'tmount', m: rg, v: 0.138, th: Math.PI * 1.5, off: push + 0.019 });
    }

    // 2. TAILORED, STRUCTURED RELAXED-TAPER TECHWEAR TROUSERS (full upper/mid-thigh architecture, crisp long drop to knee cuff!)
    // [u, outside, inside, front, back]
    const PANT = [
      [-0.04, 0.118, 0.104, 0.118, 0.110],
      [0.08, 0.140, 0.110, 0.132, 0.120],
      [0.20, 0.152, 0.114, 0.138, 0.126], // structured upper-mid thigh fullness (cool techwear drape, NO bulbous knee-bag!)
      [0.32, 0.146, 0.110, 0.132, 0.122],
      [0.40, 0.120, 0.098, 0.112, 0.106], // clean architectural drop toward the machined knee-cinch cuff!
      [0.450, 0.082, 0.078, 0.082, 0.078], // pinches cleanly INSIDE the knee-cinch compression cuff (ZERO half-buried buckle shard!)
      [0.485, 0.076, 0.074, 0.076, 0.074],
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
      P.push({
        k: 'limb',
        ch: 'leg' + side,
        l,
        u0: -0.04,
        u1: 0.485,
        wide: true,
        caps: 'clyde',
        outA,
        cloth: { w: (u) => sstep(0.12, 0.28, u) * (1 - sstep(0.40, 0.45, u)), grav: 1, shape: 0.24, hold: 0.88, air: 2.4, flap: 0.36, max: 0.014, bend: 0.26, bendU: 0.26, damp: 0.07 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th);
          const a = pantAt(u, x > 0 ? 3 : 4), b2 = pantAt(u, z > 0 ? 1 : 2);
          const p = lerp(2.20, 2.55, sstep(0.08, 0.38, u)); // clean structured fabric drape, zero boxy artifacts!
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b2, p), -1 / p);
          const pleat = 0.022 * Math.cos(th * 4 + 0.35 * sg) * sstep(0.12, 0.38, u) * (1 - sstep(0.42, 0.47, u));
          return box * (1 + pleat);
        },
      });

      const wingAt = { a: 'hp' + side, b: 'kn' + side, ref: 'F' };

      // Sleek Machined Knee-Cinch Compression Cuff + Outer Titanium Magnetic Clasp Buckle (clean positive clearance outside pinched hem!)
      const cinchY0 = -Lth * 0.925, cinchY1 = -Lth * 0.990;
      Hard.add(steel, Hard.shell({
        y0: cinchY0,
        y1: cinchY1,
        r: (v) => lerp(0.089, 0.085, v),
        a0: 0,
        a1: TAU,
        th: 0.0068,
        rows: 2,
        cols: 14,
        bev: 0.0022,
      }), strapMat, wingAt);
      const bA = boneOut, bR = 0.091;
      const buckleGeo = new THREE.BoxGeometry(0.012, 0.030, 0.030);
      buckleGeo.rotateY(bA);
      buckleGeo.translate(Math.sin(bA) * bR, (cinchY0 + cinchY1) * 0.5, Math.cos(bA) * bR);
      Hard.add(steel, buckleGeo, tiMat, wingAt);
      const bTick = new THREE.BoxGeometry(0.0032, 0.014, 0.011);
      bTick.rotateY(bA);
      bTick.translate(Math.sin(bA) * (bR + 0.0064), (cinchY0 + cinchY1) * 0.5, Math.cos(bA) * (bR + 0.0064));
      Hard.add(steel, bTick, glowMat, wingAt);

      // FLUSH, INTEGRATED ARCHITECTURAL A-LINE HIP WING-PANELS (zero saddlebag gap, top corner tucked cleanly UNDER the belt!)
      const aFront = boneOut * 0.34;
      const aBack = boneOut * 1.24;
      const aLo = Math.min(aFront, aBack), aHi = Math.max(aFront, aBack);
      const yTopFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const rearK = clamp01(-Math.cos(a) * 1.15);
        return lerp(0.080, 0.044, rearK); // tucked cleanly inside the belt waistband!
      };
      const yBotFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const da = Math.abs(wrapAngle(a - boneOut)) / (0.45 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const edgeY = Math.cos(a) < 0 ? -Lth * 0.42 : -Lth * 0.38;
        return lerp(edgeY, -Lth * 0.62, Math.pow(outerK, 0.85));
      };
      const wingR = (v, a2) => {
        const da = Math.abs(wrapAngle(a2 - boneOut)) / (0.45 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        // Smooth flush radius tucked completely under belt (v=0) flowing seamlessly over the trouser thigh (v=1) -> ZERO back notch!
        const rTop = lerp(0.082, 0.056, outerK) + Math.max(0, Math.cos(a2)) * 0.022;
        const rBot = lerp(0.136, 0.160, outerK) - Math.max(0, -Math.cos(a2)) * 0.014;
        return lerp(rTop, rBot, Math.pow(v, 0.68));
      };
      Hard.add(steel, buildWingPanel(yTopFn, yBotFn, wingR, aLo, aHi, 0.0075, 8, 12), wingMat, wingAt);

      const ptOnWing = (v, u) => {
        const a = lerp(aLo, aHi, u);
        const y = lerp(yTopFn(u), yBotFn(u), v);
        const rr = wingR(v, a, u) + 0.0040;
        return [Math.sin(a) * rr, y, Math.cos(a) * rr];
      };
      const frontEdge = [], backEdge = [], botEdge = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        frontEdge.push(ptOnWing(v, 0.015));
        backEdge.push(ptOnWing(v, 0.985));
      }
      for (let i = 0; i <= 16; i++) botEdge.push(ptOnWing(0.985, i / 16));
      Hard.add(steel, buildPipingStrip(frontEdge, 0.0034), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(backEdge, 0.0034), glowMat, wingAt);
      Hard.add(steel, buildPipingStrip(botEdge, 0.0036), glowMat, wingAt);

      // Clean Exposed-Frame Bionic Prosthetic Leg
      this.clydeTankGreave(steel, side, lr, plate, joint, trim, tiMat, steelMat, glowMat);
    }

    // 3. Left Forearm — Ultra-Sleek Dorsal-Face Monolith Obsidian Cyberdeck (balanced with right forearm silhouette!)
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

    // Sleek low-profile dorsal sleeve & form-fitted obsidian monolith deck (never wider than upper arm!)
    Hard.add(K, Hard.shell({
      y0: -0.22 * Lf,
      y1: -0.92 * Lf,
      r: (v) => rAt(lerp(0.22, 0.92, v)) + 0.0024,
      a0: 0,
      a1: TAU,
      th: 0.0030,
      rows: 4,
      cols: 12,
      bev: 0.0014,
    }), joint, at);

    const deckR = (v, a2) => {
      const base = rAt(lerp(0.24, 0.88, v));
      const crest = 0.0062 * Math.max(0, 1 - Math.abs(wrapAngle(a2 - Math.PI)) / 0.95);
      const arch = Math.sin(Math.PI * clamp01(v * 0.9 + 0.05));
      return base + 0.0042 + crest * (0.65 + 0.35 * arch);
    };
    Hard.add(K, Hard.shell({
      y0: -0.24 * Lf,
      y1: -0.88 * Lf,
      r: deckR,
      a0: Math.PI - 1.12,
      a1: Math.PI + 1.12,
      th: 0.0052,
      rows: 5,
      cols: 8,
      bev: 0.0024,
    }), plate, at);

    for (const [q0, q1, lift] of [[0.20, 0.27, 0.0052], [0.85, 0.93, 0.0048]]) {
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0042,
        rows: 2,
        cols: 12,
        bev: 0.0016,
      }), trim, at);
    }

    Hard.add(K, Hard.seam(-0.27 * Lf, -0.85 * Lf, (v) => deckR(v, Math.PI - 0.96) + 0.001, Math.PI - 0.96, 0.0020), null, at, true);
    Hard.add(K, Hard.seam(-0.27 * Lf, -0.85 * Lf, (v) => deckR(v, Math.PI + 0.96) + 0.001, Math.PI + 0.96, 0.0020), null, at, true);

    for (let k = 0; k < 7; k++) {
      const f = k / 6, q = lerp(0.32, 0.76, f), y = -q * Lf, aKey = Math.PI - 0.48;
      const rk = deckR((q - 0.24) / 0.64, aKey) + 0.0016;
      const keyGeo = new THREE.BoxGeometry(0.0095, 0.011, 0.0038);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }
    for (let k = 0; k < 5; k++) {
      const f = k / 4, q = lerp(0.35, 0.74, f), y = -q * Lf, aKey = Math.PI + 0.52;
      const rk = deckR((q - 0.24) / 0.64, aKey) + 0.0016;
      const keyGeo = new THREE.BoxGeometry(0.0080, 0.0105, 0.0036);
      keyGeo.rotateY(aKey); keyGeo.translate(Math.sin(aKey) * rk, y, Math.cos(aKey) * rk);
      Hard.add(K, keyGeo, glowMat, at);
    }

    this.makeConsole(T, trim, this.limbR, true);
    this.consoleOff = 0.0105;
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
      y1: -0.92 * Lf,
      r: (v) => rAt(lerp(0.58, 0.92, v)) + 0.0020,
      a0: 0,
      a1: TAU,
      th: 0.0028,
      rows: 3,
      cols: 12,
      bev: 0.0014,
    }), joint, at);

    for (const [q0, q1, lift] of [[0.56, 0.66, 0.0048], [0.80, 0.92, 0.0046]]) {
      const qMid = (q0 + q1) * 0.5;
      Hard.add(K, Hard.shell({
        y0: -q0 * Lf,
        y1: -q1 * Lf,
        r: (v) => rAt(lerp(q0, q1, v)) + lift,
        a0: 0,
        a1: TAU,
        th: 0.0042,
        rows: 2,
        cols: 12,
        bev: 0.0018,
      }), trim, at);
      for (const aOut of [Math.PI, Math.PI + 0.56, Math.PI - 0.56]) {
        const rTick = rAt(qMid) + lift + 0.0014;
        const tickGeo = new THREE.BoxGeometry(aOut === Math.PI ? 0.018 : 0.013, 0.0056, 0.0030);
        tickGeo.rotateY(aOut); tickGeo.translate(Math.sin(aOut) * rTick, -qMid * Lf, Math.cos(aOut) * rTick);
        Hard.add(K, tickGeo, glowMat, at);
      }
    }
  };

  // ── 6. Heroic Clyde 7755 Tank Poses & Locomotion (installed lazily ONLY for cLook === 'C') ──
  let posesInstalled = false;
  function installClydeCPoses() {
    if (posesInstalled || typeof Moves === 'undefined' || typeof MOVES_TANK === 'undefined') return;
    posesInstalled = true;

    const isCEnt = (e) => !!(e && e.fig && e.fig.cC);

    const MOVES_C_TANK = {
      ...MOVES_TANK,
      walk: { A: 0.64, hy: -0.020, vault: 0.026, lift: 0.12, lean: 0.040, push: 0.40, off: -0.04 },
      run: { A: 0.68, rate: 7.4, hy: -0.046, dip: 0.068, fly: 0.018, lift: 0.34, lean: 0.20, push: 0.64, off: -0.11 },
      SWAY: 0.036,
      ROLL: 0.056,
      COUNTER: 0.52,
      FOOT_X: 0.195,
      HEAVY: 2.0,
    };
    const CLYDE_C_STANCE = [[0.23, -0.15, 0.26], [-0.20, 0.13, -0.14]];

    const origCarry = Moves.carry.bind(Moves);
    Moves.carry = function carryWithC(e, o, c) {
      if (!isCEnt(e) || c.mode === 'slide') return origCarry(e, o, c);
      const sw = c.sw || 0, rn = c.rn || 0, v = c.v || 0, air = c.mode === 'air';
      const b = e.build || {}, La = (b.ua + b.fa) || 0.685, sw0 = b.sw || 0.242, kk = La / 0.685;
      o.eR = 0; o.eL = 0; o.lY = 0; o.lP = 0;

      if (air) {
        const fall = c.fall || 0;
        this.grip(o, sw0 + 0.11, -0.45 + 0.10 * fall, 0.22, 8, -16 + 10 * fall);
        this.free(o, -(sw0 + 0.15), -0.34 + 0.15 * fall, 0.28);
        o.eR = 0.34; o.eL = -0.40;
        return;
      }

      const walkK = clamp01(v / 1.6);
      const swAmp = walkK * lerp(0.58, 1.0, rn);
      const reach = (dx, dz, k) => -(0.05 + Math.sqrt(Math.max(0.015, (k * La) ** 2 - dx * dx - dz * dz)));

      const rx = lerp(0.095, 0.108, rn);
      const gz = (lerp(0.155, 0.140, rn) - 0.26 * swAmp * sw) * kk;
      const rk = lerp(0.92, 0.85, rn) + 0.03 * Math.max(0, -sw) * rn;
      this.grip(o, sw0 + rx, reach(rx, gz, rk), gz, lerp(11, 5, rn), lerp(-25, -22 - 9 * sw, rn));

      const lx = lerp(0.116, 0.108, rn) - 0.024 * Math.max(0, sw) * rn;
      const fz = (lerp(0.205, 0.120, rn) + 0.36 * swAmp * sw) * kk;
      const lk = lerp(0.87, 0.75, rn) - 0.06 * Math.max(0, sw) * rn;
      const lyBase = reach(lx, fz, lk);
      const lyLift = rn * Math.max(0, sw) * 0.11 * kk;
      this.free(o, -(sw0 + lx), lyBase + lyLift, fz);

      o.eR = lerp(0.30, 0.40, rn);
      o.eL = lerp(-0.34, -0.40, rn);
    };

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

      out.hy = -0.020 - 0.008 * Math.abs(wside);
      out.hx = (wside + sway) * 0.022;
      out.pR = (wside + sway) * 0.042;
      out.lean = 0.015 + Math.sin(t * 0.72 + 1) * 0.006;
      out.cLean = -0.026;
      out.roll = -out.pR * 0.72 + Math.sin(t * 0.55) * 0.010;
      out.yaw = clamp(-avg * 0.75, -0.9, 0.9) - 0.20;
      out.cYaw = -out.yaw + 0.14 + Math.sin(t * 0.85) * 0.018;
      out.hdY = -0.05 + Math.sin(t * 0.42) * 0.028;

      const br = e.breathPh !== undefined ? Math.sin(e.breathPh) * (e.breathK || 1) : Math.sin(t * 1.15);
      out.hy += br * 0.007;
      out.cLean -= br * 0.018;
      out.hdP = 0.030 - br * 0.010;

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

    // Tall, straight-legged, crisp athletic A-stance for Model Viewer Turnaround (clean natural arm & leg alignment!)
    if (typeof Viewer !== 'undefined' && typeof Viewer.tick === 'function') {
      const origVTick = Viewer.tick.bind(Viewer);
      Viewer.tick = function viewerTickWithC(dtReal) {
        origVTick(dtReal);
        if (this.motion === 'turn' && Player.hero === 'clyde' && Player.fig?.cC) {
          const q = Player.anim.pose;
          copyPose(VIEW_POSE, q);
          q.hy = 0.045; // tall straight athletic turnaround legs (NO kinked knees in side profile!)
          q.lean = 0.008;
          q.cLean = -0.012;
          q.hdP = 0.010;
          q.fRx = 0.165; q.fLx = -0.165;
          q.fRz = 0.00; q.fLz = 0.00;
          q.fRa = 0.09; q.fLa = -0.09;
          // Crisp heroic power-A stance arms: clean negative space between arms & tapered Alien-X waist (ZERO front or back armpit fold!)
          q.rR = q.rL = 0.395;
          q.yR = q.yL = -0.694;
          q.aR = 1.540; q.aL = -1.540;
          q.eR = 0.06; q.eL = -0.06;
          Player.anim.plant = null;
          if (Player.embodied) Player.embodied.active = false;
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
      if (this.mSuit?.look) {
        this.mSuit.look.stars = false;
        if (this.mSuit.made) this.mSuit.made = false;
        this.mSuit.needsUpdate = true;
      }
      if (this.mSuit?.uniforms?.uSheen) this.mSuit.uniforms.uSheen.value = 0.004;
      if (this.mHead?.uniforms?.uSheen) this.mHead.uniforms.uSheen.value = 0.010;
      if (this.mSuit?.uniforms?.uRimI) this.mSuit.uniforms.uRimI.value = 1.22;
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
      h.scale.set(sd * s * 0.94, s * lenK, s * (grip ? 1.06 : 0.92));

      t.quaternion.copy(h.quaternion);
      t.position.copy(ha)
        .addScaledVector(_cHa, 0.036 * s)
        .addScaledVector(_cHc, sd * 0.035 * s)
        .addScaledVector(_cHb, 0.011 * s);
      t.scale.set(sd * s * 0.92, s * (grip ? 0.85 : 0.96), s * 0.92);
    }

    return res;
  };
})();
