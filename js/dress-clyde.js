// ─── Counterstance · Clyde 7755 Tank (DRAFT v11, cLook = 'C', 2026-12-11) ─────────────────────────────────────────────
// Clean, zero-clipping, zero-clutter rebuild across all 6 perspectives (front, 3/4, left/right side, back, top):
//   - Proportions & Scale: ~2.15 m crown (+39 cm over Vee), proportional commanding ~8.5-head anime hero build (headR 0.114),
//     clean V-taper torso strictly inside shoulder joints (sw 0.242 > chest 0.232 -> ZERO armpit creases or shoulder striping!),
//     clean legRad driven 100% from BODY_SHEET.clydeC (ZERO rear butt shark-fin spike!), starless pure void-black suit with
//     crisp symmetric PCB chest/spine circuit bus & glowing lumbar core.
//   - Stature: (v9, v10) the director's Alien X picture, laid over his front at the same height and matched within ~4 cm from
//     the traps to the hands: shoulders low under sloping traps and a neck as wide as the head, a long V-tapered torso, lean long
//     arms, narrow hips, slim legs, slimmer bionic shins and boots.
//   - Head, Chin & Neck: (v8) the C3 sheet's long block head in profile, its face plane upright and 6 cm ahead of the neck, the
//     neck entering under the skull's back half (CLYDE_C_HEAD_FWD); (v9) upright round the eyes again for the front view.
//   - Hair: clean high-res swept-back combed scalp cap (NO bumpy sausage crown clumps!), ONE razor-sleek non-clipping anime
//     face-framing scythe bang computed directly outside skullFn (+12% clearance -> ZERO face clipping!), and a sleek, cohesive
//     layered flame-bladed anime ponytail plume (compact from Front & Back, sweeping waterfall from Side & 3/4, clean from Top!).
//   - Arms & Hands: heroic buff deltoids/biceps tapering smoothly into athletic forearms, sleek outer-face monolith cyberdeck
//     (matching right forearm silhouette balance), minimal twin right wrist cuffs, & sculpted graceful stylized anime hands.
//   - Lower Body: (v9) near-black matte pressure trousers tapered into the knee cinch, the seat padded front and back, no quilting;
//     hard black hip wing-panels (armour) hugging the hips, starting directly from under
//     the belt (ZERO floating saddlebag gap!), sleek knee-cinch cuff straps, & clean non-clipping exposed-frame bionic legs
//     (sleek tucked lateral stabilizer linkages, twin chrome-steel Achilles pistons, front tibial damper notch, & sleek cyber-feet).
//   - Custom Heroic Poses: (v9) a relaxed turnaround, weight on one leg, arms hanging; grounded commanding idle, heavy walk, run.
//   - (v11) v10's long neck (a periscope) cut back under traps that climb it, the waist in, a chest shelf, less upper-back hump, the
//     head back over the neck; the figure's real finger hands when free (the paddles only round a grip), half closed in the turnaround.
//   - Body study X uses the wide-stance turnaround, with its own mask, knot, limb sections and suit art.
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
  if (!Variant.defs.cLook.opts.some((o) => o[0] === 'X')) {
    Variant.defs.cLook.opts.push([
      'X',
      'Body study X (EXPERIMENT)',
      'Clyde in the wide-stance design sheet, with a swept topknot, angular mask, silver panels and a glowing spine circuit',
    ]);
  }
  const isClydeX = () => Variant.is('cLook', 'X');
  const isClydeC = () => Variant.is('cLook', 'C') || isClydeX();

  // ── 1. Massive ~2.18 m Wide-Shouldered Alien-X Tank Proportions (TRUE \ / Power Silhouette, Plumb Upright Posture!) ──
  // Golden rule for buildSkinSteps: broad chest half-width (0.258 m) stays cleanly 2.0 cm INSIDE wide shoulder joints (sw = 0.278 m)
  // -> commanding ~0.87 m deltoid-to-deltoid power width with ZERO armpit creases, sleek Alien-X shoulder sweep, & legSoft: 0.010!
  // (d31, the director: "he looks like a weird akward fat guy with swollen musceles ... Look at how awesome Alien X's body looks
  // compared to him". Laid over the picture at the same height his shoulders sat 10-14 cm high and 12% wide, the arms and legs half
  // as thick again, the neck thin. The shoulders 8 cm lower under the same head (neck +8 cm, the hips 5 cm lower, torso -3 cm),
  // 2 cm narrower, the arms 5% longer and leaner, the hips and legs slimmer)
  const CLYDE_C_BUILD = {
    hipW: 0.090,
    hipH: 1.120,
    torso: 0.640,
    neck: 0.184, // (d35: v10's +8 cm of neck was a periscope under his head; +4 cm, the traps climbing it)
    headR: 0.113,
    ua: 0.372,
    fa: 0.356,
    th: 0.526,
    sh: 0.594,
    sw: 0.258,
    legSoft: 0.010,
    r: { torsoW: 0.236, torsoD: 0.160, ua: 0.092, fa: 0.070, th: 0.090, sh: 0.074, neck: 0.088 },
  };
  const CLYDE_C_BULK = { chest: 1.0, arms: 1.0, neck: 1.0, neckTop: 0.0 };

  // Massive Alien-X V-taper torso: tight athletic waist (0.148 m) flaring sharply into broad commanding chest/lats (0.258 m),
  // proud upright chest (0.164 m) & flat athletic upper back (0.120 m — ZERO hunchback hump!), smooth glutes (ZERO butt spike!).
  // (d19, 2026-12-11, the director: "how big and wide he's supposed to be": from the side he was a fifth to a third thinner than the
  // C3 sheet. Depth added front and back (+3-4 cm each), real pecs again (a man's plate, the S body's reach/edge/mid), the back as deep
  // as the chest so he is a barrel, not a board; the chest still leads the back, so no hunch)
  const CLYDE_C_TORSO = [
    [-0.26, 0.036, 0.042, 0.054, 0, 0, 0.42, 0.4, 0.85, 0.14],
    // (d23, the director: "from the side he looks bizarrely thin". The C3 sheet's front runs straight down from the pecs to the belt,
    // a barrel; his tucked in 4-7 cm under the chest. Front +2-5 cm from the pecs to the belt, the upper back +0.6 cm)
    // (d31: the waist and belly in under the chest, 2-2.5 cm a side and in front: the chest leads, the belly no longer a barrel)
    // (d35, "a weird akward fat guy": his waist was still 0.60 of his chest across and 0.79 deep, Alien X's under half. The waist
    // 3-4 cm in a side and 1.5 cm in front, the pecs a shelf 1 cm further out, the upper back 1.5 cm less hump)
    [-0.20, 0.084, 0.096, 0.100, 0, 0.008, 0.42, 0.4, 0.85, 0.14],
    [-0.11, 0.130, 0.140, 0.126, 0, 0.016, 0.42, 0.4, 0.85, 0.14],
    [-0.03, 0.128, 0.140, 0.112, 0, 0.004, 0.42, 0.4, 0.85, 0.14],
    [0.06, 0.122, 0.134, 0.108, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.16, 0.124, 0.132, 0.108, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.28, 0.146, 0.140, 0.116, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.42, 0.184, 0.164, 0.132, 0, 0, 0.30, 0.14, 0.85, 0.1],
    [0.55, 0.214, 0.186, 0.144, 0.012, 0, 0.40, 0.16, 0.85, 0.1],
    [0.625, 0.226, 0.190, 0.148, 0.026, 0, 0.60, 0.18, 0.85, 0.1],
    [0.68, 0.233, 0.184, 0.150, 0.034, 0, 0.90, 0.18, 0.85, 0.1],
    [0.78, 0.236, 0.164, 0.148, 0.036, 0, 1.25, 0.18, 0.85, 0.1],
    [0.86, 0.230, 0.142, 0.140, 0.028, 0, 1.40, 0.18, 0.85, 0.1],
  ];

  // Proud, upright, commanding Alien-X trapezius & plumb vertical neck (dz above J.neck):
  //   - Sleek diagonal ~24-deg Alien-X trapezius sweeping continuously straight into athletic deltoids (ZERO football-pad hump!)
  //   - Plumb vertical nape & throat (front 0.042, back 0.066 -> crisp ~3.8 cm masculine chin overhang, ZERO hunch, ZERO lean-back!)
  // (d31: Alien X's yoke: traps sloping from a neck as wide as the head down to shoulders that sit low; the throat full up to
  // the jaw ("his throat suddenly squeezes very thin into his face"), the neck leaning forward into the skull, 6 cm ahead of it)
  const CLYDE_C_YOKE = [
    [-0.045, 0.232, 0.120, 0.140, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.010, 0.218, 0.108, 0.130, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.022, 0.192, 0.096, 0.118, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.052, 0.156, 0.088, 0.106, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.080, 0.120, 0.082, 0.094, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.105, 0.098, 0.078, 0.086, 0, 0, 0.42, 0.4, 0.85, 0.14], // (d35: the traps meet the neck 3-4 cm under the chin)
    [0.130, 0.086, 0.076, 0.078, 0, 0, 0.42, 0.4, 0.85, 0.14], // (narrowing into the jaw from the front, so its corners
    [0.160, 0.076, 0.076, 0.072, 0, 0, 0.42, 0.4, 0.85, 0.14], // still cut against the sky; deep from the side)
    [0.195, 0.068, 0.078, 0.068, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.230, 0.062, 0.080, 0.066, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];

  // Clyde X uses the four-view wide stance. The sheet's 813 px chin-to-ground span
  // covers 1.946 m. Keep the 418 px/m scale in sync with the shader's suit chart.
  const CLYDE_X_BUILD = {
    hipW: 0.110,
    hipH: 1.160,
    torso: 0.640,
    neck: 0.182,
    headR: 0.118,
    ua: 0.390,
    fa: 0.290,
    th: 0.420,
    sh: 0.694,
    sw: 0.300,
    legSoft: 0.010,
    r: { torsoW: 0.290, torsoD: 0.200, ua: 0.098, fa: 0.076, th: 0.110, sh: 0.080, neck: 0.100 },
  };
  // [v, half width, front, back, ...look C's pec, glute, reach, edge, mid, midW]: the back view's torso between the arms, the side
  // view's front and back off the line through his hip and neck joints
  const CLYDE_X_TORSO = [
    [-0.266, 0.050, 0.060, 0.055, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [-0.2, 0.150, 0.135, 0.105, 0, 0.004, 0.42, 0.4, 0.85, 0.14],
    [-0.125, 0.215, 0.135, 0.118, 0, 0.006, 0.42, 0.4, 0.85, 0.14],
    [-0.047, 0.205, 0.162, 0.138, 0, 0.004, 0.42, 0.4, 0.85, 0.14],
    [0.03, 0.201, 0.162, 0.132, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.14, 0.190, 0.163, 0.160, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.25, 0.183, 0.168, 0.180, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.375, 0.190, 0.169, 0.183, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.47, 0.218, 0.183, 0.186, 0, 0, 0.3, 0.14, 0.85, 0.1],
    [0.5625, 0.258, 0.184, 0.190, 0.010, 0, 0.43, 0.14, 0.5, 0.14],
    [0.614, 0.279, 0.178, 0.201, 0.014, 0, 0.54, 0.18, 0.4, 0.14],
    [0.665, 0.289, 0.171, 0.214, 0.036, 0, 0.80, 0.18, 0.64, 0.16],
    [0.75, 0.292, 0.172, 0.228, 0.044, 0, 0.99, 0.22, 0.67, 0.16],
    [0.844, 0.289, 0.167, 0.233, 0.037, 0, 1.15, 0.18, 0.85, 0.1],
    [0.922, 0.285, 0.150, 0.226, 0.03, 0, 1.4, 0.18, 0.85, 0.1],
  ];
  // [m above the neck joint (1.80), ...]: the traps one slope from under the jaw to the shoulder's point, the neck's back a thick column
  const CLYDE_X_YOKE = [
    [0, 0.285, 0.143, 0.213, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.03, 0.300, 0.115, 0.198, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.05, 0.312, 0.099, 0.187, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.075, 0.268, 0.093, 0.165, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.1, 0.215, 0.087, 0.146, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.12, 0.170, 0.085, 0.100, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.14, 0.118, 0.090, 0.088, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.165, 0.090, 0.090, 0.078, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.2, 0.088, 0.090, 0.068, 0, 0, 0.42, 0.4, 0.85, 0.14],
    [0.24, 0.086, 0.090, 0.064, 0, 0, 0.42, 0.4, 0.85, 0.14],
  ];
  const CLYDE_X_SHEET_W = 0.61;
  function sheetStance(q) {
    q.hy = -0.01; q.hx = 0; q.roll = 0; q.pR = 0; q.cLean = 0;
    q.fRx = 0.214; q.fLx = -0.214; q.fRz = -0.07; q.fLz = -0.07; q.fRa = 0.385; q.fLa = -0.385;
    q.rR = 0.366; q.rL = 0.366; q.aR = 1.445; q.aL = -1.445; q.yR = -0.725; q.yL = -0.725; q.eR = 0.045; q.eL = -0.045;
    q.lean = 0.002;
    return q;
  }

  // Unwrap the suit once in the sheet's stance. Bind-pose coordinates alone stop
  // at the shoulder bridge and pull the pectoral border apart as the arms lower.
  function clydeSheetChart(skin, build) {
    const pose = sheetStance(basePose());
    const J = solveRig({ x: 0, y: 0, z: 0, yaw: 0, build, anim: { pose }, scale: 1 }, newJoints());
    const right = new V3(), up = new V3(), c = new V3(), t = new V3(), x = new V3(), z = new V3();
    const length = pelvisFrame(J, right, up);
    const frame = torsoFramer(J, right, up, length, c, t, x, z);
    const chains = {};
    for (const side of ['R', 'L']) {
      chains['arm' + side] = new Chain().set([J['sh' + side], J['el' + side], J['ha' + side]], 0.05);
      chains['leg' + side] = new Chain().set([J['hp' + side], J['kn' + side], J['ft' + side]], 0.07);
    }
    skin.torso(frame, c, t, x, z);
    skin.limbs(chains, frame, c, t, x, z, right, up);
    const neck = new Chain().set([J.neck.clone().addScaledVector(J.torsoUp, -0.04), J.head.clone().addScaledVector(J.torsoUp, -0.064)]);
    skin.neck(neck, J.faceF, x, z);
    skin.apply(1, 0);
    // The sign of the depth normal selects the front or back half of the texture.
    const chart = new Float32Array(skin.b.n * 4);
    for (let i = 0; i < skin.b.n; i++) {
      chart[4 * i] = skin.pos[3 * i];
      chart[4 * i + 1] = skin.pos[3 * i + 1];
      chart[4 * i + 2] = skin.nor[3 * i + 2];
      chart[4 * i + 3] = skin.pos[3 * i + 2];
    }
    skin.geo.setAttribute('aRest', new THREE.BufferAttribute(chart, 4));
  }

  // Vector lines in the turnaround's pixel units, mirrored about the sternum and spine.
  // The suit samples the chart above so a flexing chest carries its marks with it.
  let clydeInk;
  function clydeSheetInk() {
    if (clydeInk) return clydeInk;
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 2048;
    const c = canvas.getContext('2d');
    c.scale(2, 2);
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 1024);
    const fill = (d, col) => { c.fillStyle = col; c.fill(new Path2D(d)); };
    const wire = (d, w = 1.4) => { c.lineWidth = w; c.strokeStyle = '#fff'; c.stroke(new Path2D(d)); };
    const ring = (x, y, r, w) => {
      c.beginPath(); c.arc(x, y, r, 0, TAU);
      c.lineWidth = w; c.strokeStyle = '#fff'; c.stroke();
    };
    const silver = '#a5a5a5', shadow = '#252525', steel = '#393939';
    // Front. Leave the centre of each pectoral black and taper both ends of its lower plane.
    fill('M7 278 Q15 265 32 265 L98 261 L35 269 Q18 271 7 278', steel);
    fill('M15 354 L76 357 Q102 345 116 308 L120 326 Q107 353 80 368 Z', silver);
    fill('M0 281 L1.6 334 L0 344 Z M8 386 Q37 386 58 410 Q77 411 91 376 Q83 411 57 414 Q32 390 8 386', shadow);
    fill('M0 394 L1.4 423 L0 443 Z M55 429 Q50 467 33 508 Q45 479 47 445 Z', shadow);
    fill('M109 352 Q99 394 72 413 L85 409 L64 423 L72 422 L67 490 L47 512 L71 499 L81 486 L84 432 L108 388 Z', silver);
    wire('M18 194 L18 224 L11 233 L11 250 L23 265 M72 230 L62 246 L68 251 L64 262 M51 266 L54 291');
    ring(54, 294, 2.55, 1.4);
    fill('M39 214 L104 230 L135 253 L92 260 L98 256 L43 228 Z', silver);
    // Mask, sampled separately above the neckline.
    wire('M9 102 L17 118 L23 120 L23 133 M39 157 L27 171 L21 187 M56 131 L46 131 L35 127 M56 136 L47 136 L37 132', 1.15);
    ring(23, 135, 1.65, 1); ring(20, 189, 1.6, 1);
    fill('M46 148 L34 165 L47 159 L45 164 L32 171 L31 175 L47 170 L19 206 L5 209 L19 209 L49 181 L53 146 Z', silver);
    fill('M178 340 L185 354 L188 447 L169 424 L156 445 L173 408 L175 388 L169 356 L174 367 Z', silver);
    fill('M108 347 Q113 422 137 455 L122 416 L119 380 Z M24 662 L33 625 L34 683 L27 707 Z', silver);
    fill('M95 706 L82 737 L90 764 L84 748 L79 770 L74 741 Z M59 832 L63 856 L53 883 Z', silver);
    fill('M58 743 L70 771 L61 766 Z M0 576 Q20 580 34 549 Q24 579 0 581 Z M132 343 L156 365 L142 358 Z', steel);
    // Back. The spine trace ends in a hollow lumbar contact.
    c.translate(256, 0);
    wire('M0 192 L0 478', 2.5);
    ring(0, 485, 6.4, 2.6);
    fill('M44 265 Q94 281 88 324 Q87 349 65 364 Q88 355 94 334 Q102 282 44 265 M16 506 Q22 490 36 488 Z', steel);
    fill('M99 324 Q95 376 54 441 L66 433 L69 486 L58 505 L77 497 L78 426 L108 355 Z', silver);
    fill('M62 352 L33 392 L55 368 Z M13 410 L41 439 L24 426 Z', shadow);
    fill('M37 216 Q75 226 109 250 L92 252 L83 245 L90 245 L51 226 Z', silver);
    fill('M0 567 Q37 586 63 573 Q44 588 0 575 Z M129 384 L148 406 L142 385 Z M40 720 L46 756 L38 750 Z', steel);
    fill('M170 333 L184 360 L181 409 Q179 383 159 381 L175 377 Z M118 386 L113 433 L120 415 L133 398 Z', silver);
    fill('M138 421 L145 457 L163 458 L157 470 L144 466 Z M161 351 Q146 366 138 384 Q139 366 161 351', shadow);
    fill('M18 589 L27 637 L13 615 Z M70 717 L76 742 L71 762 Z', shadow);
    clydeInk = new THREE.CanvasTexture(canvas);
    clydeInk.flipY = false;
    return clydeInk;
  }
  const CLYDE_X_HEAD_FWD = 0.044;

  // Bold, wide, 100% symmetric Year 7755 Cyber-Architect PCB chest & spine bus (cleanly framed on broad front pecs & back lats!)
  const CLYDE_C_TRACES = [
    // Front neck-to-pec 3-line parallel PCB bus (clean geometric branching right across the broad front chest plane!)
    { f: 1, w: 1.20, m: true, p: 'ab', s: 0.55, pts: [0.020, 1.620, 0.020, 1.525, 0.064, 1.472, 0.064, 1.355, 0.044, 1.330, 0.044, 1.285] },
    { f: 1, w: 1.18, m: true, p: 'ab', s: 0.55, pts: [0.029, 1.612, 0.029, 1.530, 0.078, 1.476, 0.098, 1.456, 0.098, 1.385] },
    { f: 1, w: 1.16, m: true, p: 'ab', s: 0.55, pts: [0.038, 1.604, 0.038, 1.536, 0.092, 1.480, 0.124, 1.448] },
    // Clean bold center sternum bus with upper & lower circuit nodes
    { f: 1, w: 1.24, p: 'ab', s: 0.60, pts: [0, 1.505, 0, 1.300] },
    // Rear twin spine bus rising out of glowing lumbar core + wide symmetric shoulder-blade PCB branches
    { f: -1, w: 1.22, p: 'b', s: 0, pts: [0.007, 1.148, 0.007, 1.615] },
    { f: -1, w: 1.22, p: 'b', s: 0, pts: [-0.007, 1.148, -0.007, 1.615] },
    { f: -1, w: 1.20, m: true, p: 'b', s: 0, pts: [0.019, 1.142, 0.070, 1.195, 0.070, 1.355, 0.118, 1.404] },
    { f: -1, w: 1.16, m: true, p: 'b', s: 0, pts: [0.026, 1.555, 0.088, 1.495, 0.132, 1.495] },
  ];

  // BODY_SHEET.clydeC: sleek powerful Alien-X upper arms & delts tapering smoothly into strong athletic forearms +
  // sturdy powerful thighs (matching torso pelvis -> ZERO butt spike!) + clean internal carbon tibia pylon!
  BODY_SHEET.clydeC = {
    torsoPx: 365,
    upperArm: {
      span: 196,
      rows: [
        // (d29, the Alien X picture: his shoulder is a cap over the arm, not one sausage down to the elbow; the deltoid's peak
        // higher, a waist at its insertion, then the bicep)
        // (d31: "swollen musceles": Alien X's upper arm, laid over his, was two thirds as thick. 19 cm at the deltoid, 16.5 at the
        // bicep, 12.5 at the elbow; the forearm stays big, his is bigger than the elbow, as Alien X's)
        // (d35: still one smooth tube from the front; the cap rounder and higher, a clear notch under it, the bicep its own swell)
        [0.00, 92, 51, 51, 2.14],
        [0.14, 104, 58, 58, 2.16], // the deltoid's peak
        [0.32, 84, 49, 50, 2.16], // the deltoid's insertion
        [0.48, 90, 56, 51, 2.16], // the bicep and tricep
        [0.68, 78, 46, 45, 2.16],
        [0.86, 68, 38, 38, 2.16],
        [1.00, 62, 34, 34, 2.18],
      ],
    },
    forearm: {
      span: 182,
      rows: [
        [0.00, 76, 40, 40, 2.18], // seamless athletic taper from huge upper arm into sleek wrist (ZERO Popeye lump!)
        [0.20, 76, 41, 40, 2.22],
        [0.45, 66, 35, 34, 2.24],
        [0.70, 56, 30, 29, 2.24],
        [0.88, 45, 24, 24, 2.22],
        [1.00, 40, 22, 22, 2.20],
      ],
    },
    thigh: {
      span: 280,
      rows: [
        // (d29, the director's Alien X picture: "I want a body stature like this". Long, slim legs under the wide chest, hips no wider
        // than the waist; 1.5-2 cm off each side of the thigh, the depth kept)
        // (d31: another 1.1 cm a side)
        [0.00, 102, 58, 62, 2.12],
        [0.18, 104, 60, 62, 2.14],
        [0.38, 96, 57, 58, 2.16],
        [0.60, 86, 51, 51, 2.18],
        [0.82, 78, 46, 44, 2.20],
        [1.00, 72, 40, 38, 2.24],
      ],
    },
    shin: {
      span: 280,
      rows: [
        [0.00, 74, 41, 39, 2.24],
        [0.18, 72, 37, 41, 2.24],
        [0.36, 56, 29, 33, 2.24],
        [0.54, 40, 24, 22, 2.26], // slim internal carbon tibia pylon exposing clean bionic negative space!
        [0.74, 33, 20, 19, 2.26],
        [0.90, 31, 19, 19, 2.24],
        [1.00, 32, 20, 20, 2.22],
      ],
    },
    fit: { arm: 1.0, leg: 0.90 },
  };
  // X's limbs in millimetres (span = the bone's length, fit 1): [t, width, front, back, power], the front and back views' widths, the
  // side's depths off the bone's line; the deltoid a cap over the arm, a real calf behind a shin, a small knee, a thin ankle
  BODY_SHEET.clydeX = {
    torsoPx: BODY_SHEET.clydeC.torsoPx,
    upperArm: {
      span: 390,
      rows: [
        [0.00, 232, 118, 117, 2.12],
        [0.05, 231, 122, 122, 2.14],
        [0.12, 233, 125, 121, 2.16],
        [0.25, 207, 108, 108, 2.16],
        [0.34, 175, 93, 89, 2.16],
        [0.48, 184, 106, 98, 2.16],
        [0.72, 169, 94, 90, 2.16],
        [0.88, 153, 85, 82, 2.16],
        [1.00, 155, 82, 82, 2.18],
      ],
    },
    forearm: {
      span: 290,
      rows: [
        [0.00, 173, 84, 84, 2.18],
        [0.12, 195, 92, 88, 2.22],
        [0.30, 183, 88, 84, 2.24],
        [0.50, 149, 74, 71, 2.24],
        [0.70, 113, 59, 57, 2.22],
        [0.90, 95, 44, 44, 2.22],
        [1.00, 78, 38, 38, 2.20],
      ],
    },
    thigh: {
      span: 420,
      rows: [
        [0.00, 212, 140, 128, 2.12],
        [0.20, 225, 150, 130, 2.14],
        [0.40, 218, 150, 124, 2.16],
        [0.52, 201, 140, 118, 2.16],
        [0.64, 190, 128, 112, 2.18],
        [0.76, 169, 100, 102, 2.18],
        [0.88, 148, 78, 96, 2.20],
        [1.00, 138, 70, 106, 2.22],
      ],
    },
    shin: {
      span: 694,
      rows: [
        [0.00, 138, 70, 106, 2.22],
        [0.07, 147, 66, 118, 2.20],
        [0.14, 166, 52, 136, 2.18],
        [0.21, 187, 51, 152, 2.18],
        [0.29, 188, 54, 160, 2.18],
        [0.36, 163, 52, 145, 2.20],
        [0.43, 135, 51, 131, 2.22],
        [0.50, 115, 54, 106, 2.24],
        [0.57, 100, 54, 91, 2.24],
        [0.64, 94, 51, 78, 2.24],
        [0.71, 88, 53, 72, 2.24],
        [0.80, 96, 54, 70, 2.22],
        [1.00, 96, 58, 66, 2.22],
      ],
    },
    fit: { arm: 1.0, leg: 1.0 },
  };

  // ── 2. Sharp, Stylized, Angular Alien-X / Anime Hero Head + Sleek Occiput Warrior Ponytail ──
  HEAD_SHEET.clydeC = {
    girth: 0.90,
    size: 1.02, // ~0.254 m skull (~8.6h heroic anime tank proportion against massive 0.87 m shoulders!)
    eye: [0.54, 1.38, 1.18, 0, -0.12, 0.108], // sleek piercing upward-slanted glowing anime warrior eyes!
    bridgeY: 0.16,
    socketY: -0.02,
    c0: [0, -0.50, 0.36], // (d31: with the face 0.12-0.14 further forward since d23, the rays to the jaw and chin start inside them again)
    c1: [0, 0.1, 0.1],
    square: 0.34, // crisp angular stylized masculine cheekbones & jaw corner (NO soft egg oval!)
    wide: 1.15,
    sections: [
      // (d23, the director: "his face also looks bizarre from the sides". The C3 sheet's head in profile is a long block, 22 cm from
      // face to occiput at the eyes (his was 17.6), its face plane upright from brow to jaw, the chin a little behind it, the jaw's
      // underside running back up to the neck, the lower back of the skull full down to the nape. Faces forward +0.14-0.20, the lower
      // back filled; the whole head also sits 6 cm ahead of the neck, CLYDE_C_HEAD_FWD)
      // (d29, "not as good from the front anymore": the brow had come to slope back over the eyes and rounded them; round the eyes
      // the face is upright again, d22's curve 0.17 forward, the jaw and chin as d23's)
      [-1.00, 0.155, 0.620, 0.400], // the chin's pad, a little behind the face plane
      [-0.93, 0.250, 0.700, 0.120], // the jaw's underside, rising back to the neck
      [-0.78, 0.395, 0.755, -0.220],
      [-0.56, 0.510, 0.790, -0.660],
      [-0.32, 0.580, 0.796, -0.900], // the face plane, upright; the skull full behind, down to the nape
      [-0.08, 0.612, 0.804, -0.970],
      [0.14, 0.626, 0.806, -1.000],
      [0.36, 0.630, 0.792, -1.000],
      [0.58, 0.592, 0.700, -0.935],
      [0.79, 0.478, 0.540, -0.775],
      [0.93, 0.278, 0.280, -0.445],
      [1.00, 0.020, -0.040, -0.160],
    ],
  };

  HEAD_SHEET.clydeX = {
    ...HEAD_SHEET.clydeC,
    eye: [0.66, 1.12, 1.18, 0, -0.07, 0.108],
    square: 0.46,
    sections: [
      [-1, 0.23, 0.68, 0.39], [-0.94, 0.30, 0.73, 0.12],
      [-0.78, 0.42, 0.76, -0.22], [-0.56, 0.53, 0.79, -0.66],
      ...HEAD_SHEET.clydeC.sections.slice(4),
    ],
  };

  // Clean high-res swept-back combed scalp cap with bold sculpted strands converging smoothly into the UPPER-OCCIPUT tie!
  // Zero overlapping forehead leaf clumps -> ZERO hairline speckles or Z-fighting from Front, 3/4, Side, or Top Down!
  const CLYDE_C_CAP = (ph) => {
    const a = Math.abs(wrapAngle(ph));
    const front = 0.72 + 0.09 * lobe(a, 0.46, 0.28) - 0.14 * lobe(a, 0, 0.25) - 0.13 * sstep(0.68, 1.25, a);
    const k = sstep(1.22, 1.82, a);
    return front * (1 - k) + (0.06 - 0.48 * sstep(1.84, 3.0, a)) * k;
  };
  const CLYDE_C_COMB = (th, ph) => {
    const st = Math.sin(th), x = st * Math.sin(ph), y = Math.cos(th), z = st * Math.cos(ph);
    // Bold sculpted anime comb ridges sweeping smoothly from forehead/temples directly into upper-occiput tie (0, 0.46, -0.89)!
    const be = Math.atan2(x, -0.46 * y - 0.89 * z);
    const comb = 0.068 + 0.032 * y + 0.028 * Math.pow(Math.abs(Math.cos(11 * be)), 0.65) + 0.022 * (0.5 + 0.5 * Math.cos(7 * be + 1.0)) + 0.012 * Math.cos(4 * be - 0.4);
    const crownLift = 0.038 * Math.pow(Math.max(0, Math.cos(th)), 0.82);
    return comb + crownLift;
  };

  // Stylish UPPER-OCCIPUT warrior ponytail (tied cleanly at ~45 deg back-of-head like the design sheets — ZERO pineapple roof tower!)
  const CLYDE_C_BUN = { at: [0, 0.56, -0.96], r: [0.27, 0.25, 0.27], axis: [0, 0.46, 0.89] };

  function clydeSheetLocks() {
    const lock = (w, worldPts, up, flowK) => ({
      w, worldPts, up, flowK, flow: true, flame: 2.4, flat: 0.39, blade: true, seg: 18, sides: 10,
    });
    return [
      lock(0.304, [[0.34, 0.65, 0.63], [0.83, 0.61, 0.83], [1.04, 0.04, 1.01],
        [1.14, -0.59, 1.12], [1.08, -1.22, 1.09], [0.66, -2.01, 0.79]], [0.45, 0, 1], 0.09),
      lock(0.255, [[0, 0.81, -0.81], [-0.19, 0.6, -1.24], [-0.32, 0.23, -1.56], [-0.42, -0.52, -1.65]], [1, 0.05, -0.46], 0.12),
      lock(0.22, [[0, 0.81, -0.81], [0.16, 0.51, -1.13], [0.29, 0.18, -1.32], [0.35, -0.22, -1.36]], [-1, 0.05, -0.46], 0.11),
      lock(0.17, [[0, 0.85, -0.83], [-0.05, 0.67, -1.31], [-0.24, 0.3, -1.87]], [1, 0, 0], 0.1),
      lock(0.175, [[0.28, 1.12, -1.13], [0.66, 1.52, -1.05], [0.38, 2.04, -0.89]], [0, 0, 1], 0.02),
    ];
  }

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
    const skPt = (th, ph, pad) => {
      const p = skullFn(th, ph, new V3());
      const l = p.length() || 1;
      return [(p.x + p.x / l * pad) / headR, (p.y + p.y / l * pad) / headR, (p.z + p.z / l * pad) / headR];
    };

    // 1. Iconic Asymmetric Sculpted Anime Face-Framing Bangs (ZERO eye crossing, ZERO clipping across ALL 6 perspectives!)
    // Primary graceful long scythe lock sweeping cleanly OUTSIDE Clyde's right eye -> cheekbone -> jaw!
    const bangR = [
      skPt(0.56, -0.38, 0.011),
      skPt(0.92, -0.64, 0.017), // cleanly outside right eye outer corner!
      skPt(1.30, -0.71, 0.018),
      skPt(1.68, -0.67, 0.018),
      skPt(2.04, -0.58, 0.017),
      skPt(2.36, -0.48, 0.016),
    ];
    out.push({
      flow: true,
      flowK: 0.15,
      flame: 2.35,
      blade: true,
      w: 0.114,
      flat: 0.34,
      seg: 24,
      sides: 10,
      rootFade: 0.08,
      worldPts: bangR,
      up: [-0.58, 0.08, 0.81],
    });
    // Companion secondary fine wisp right outside the primary scythe lock
    const wispR = [
      skPt(0.68, -0.60, 0.012),
      skPt(1.04, -0.78, 0.017),
      skPt(1.42, -0.82, 0.018),
      skPt(1.78, -0.77, 0.017),
    ];
    out.push({
      flow: true,
      flowK: 0.18,
      flame: 2.25,
      blade: true,
      w: 0.072,
      flat: 0.32,
      seg: 18,
      sides: 8,
      rootFade: 0.08,
      worldPts: wispR,
      up: [-0.76, 0.08, 0.65],
    });
    // Stylish shorter asymmetric left-temple accent bang (cleanly outside left eye & brow!)
    const bangL = [
      skPt(0.60, 0.46, 0.011),
      skPt(0.96, 0.70, 0.016),
      skPt(1.34, 0.76, 0.017),
      skPt(1.72, 0.72, 0.017),
    ];
    out.push({
      flow: true,
      flowK: 0.16,
      flame: 2.25,
      blade: true,
      w: 0.088,
      flat: 0.34,
      seg: 20,
      sides: 10,
      rootFade: 0.08,
      worldPts: bangL,
      up: [0.66, 0.08, 0.75],
    });

    // 2. Lush, Cohesive, Asymmetric Sweeping Occiput Ponytail (zero sky-slit comb gaps, organic asymmetric anime flow from ALL 6 angles!)
    // [aEmitDeg, sideEmit, aGoalDeg, sideGoal, length, halfW, flatK, tipFlick]
    for (const [aE, sE, aG, sG, L, w, fl, flick] of [
      // Charismatic asymmetric upper anime crest (sweeping cleanly viewer-left above crown in Front view!)
      [8, -0.14, 76, -0.46, 2.28, 0.38, 0.48, 0.16],
      [14, -0.02, 88, -0.26, 2.54, 0.44, 0.52, 0.14],
      [16, 0.12, 92, 0.12, 2.16, 0.36, 0.48, 0.14],
      // Core lush overlapping sculpted crescent waterfall (tight cohesive body, ZERO comb gaps in Side view!)
      [22, -0.14, 112, -0.36, 2.78, 0.48, 0.56, 0.12],
      [26, 0.00, 118, -0.12, 2.92, 0.50, 0.58, 0.10],
      [28, 0.14, 118, 0.18, 2.58, 0.44, 0.54, 0.12],
      // Lower cascading crescent blades framing the nape smoothly
      [36, -0.12, 136, -0.24, 2.50, 0.42, 0.54, 0.10],
      [38, 0.10, 138, 0.12, 2.40, 0.40, 0.54, 0.10],
      [46, -0.04, 148, -0.08, 2.28, 0.38, 0.54, 0.08],
    ]) {
      const e = dir(aE, sE), g = dir(aG, sG);
      const n = nrm([e[0] - g[0], e[1] - g[1], e[2] - g[2]]);
      const bn = nrm([e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]);
      const draw = Math.hypot(bn[0] * 0.70, bn[1], bn[2] * 0.99);
      const N = 16, d0 = 0.03, pts = [];
      let X = B[0] + e[0] * d0, Y = B[1] + e[1] * d0, Z = B[2] + e[2] * d0;
      pts.push(HU(X, Y, Z));
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        const curve = sstep(0.0, 0.93, t) - flick * 0.85 * sstep(0.76, 1.0, t);
        const d = slerp(e, g, clamp01(curve));
        const st = (L - d0) / N;
        X += d[0] * st; Y += d[1] * st; Z += d[2] * st;
        pts.push(HU(X, Y, Z));
      }
      out.push({
        flow: true,
        flowK: 0.45 * L / 2.92,
        flame: 1.56,
        blade: true,
        w: w * 0.92 / draw,
        flat: fl,
        seg: 30,
        sides: 14,
        rootFade: 0.04,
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
    const v = CLYDE_BODIES.S, X = isClydeX(), CB = X ? CLYDE_X_BUILD : CLYDE_C_BUILD;
    Object.assign(BUILD.clyde, v.build, CB, { r: { ...CLYDE_BASE_R, ...v.build.r, ...CB.r } });
    DRESS.clyde.torso = X ? CLYDE_X_TORSO : CLYDE_C_TORSO;
    DRESS.clyde.own = true;
    DRESS.clyde.jaw = v.jaw;
    DRESS.clyde.long = v.long;
    DRESS.clyde.chin = v.chin || 0;
    DRESS.clyde.face = v.face || null;
    DRESS.clyde.yoke = X ? CLYDE_X_YOKE : CLYDE_C_YOKE;
    DRESS.clyde.armK = 1;
    DRESS.clyde.legK = 1;
  };
  if (isClydeC()) window.applyClydeBody();

  const origSheetBodyShape = window.sheetBodyShape;
  window.sheetBodyShape = function sheetBodyShapeWithC(who, b, look, S) {
    if (!(who === 'clyde' && isClydeC())) return origSheetBodyShape(who, b, look, S);
    const X = isClydeX(), D = X ? BODY_SHEET.clydeX : BODY_SHEET.clydeC;
    const vz = (dz) => 1 + dz / b.torso;
    const torsoRows = [
      ...(X ? CLYDE_X_TORSO : CLYDE_C_TORSO).map((r) => r.slice()),
      ...(X ? CLYDE_X_YOKE : CLYDE_C_YOKE).map((r) => [vz(r[0]), ...r.slice(1)]),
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
    if (X) {
      // Keep the shoulder bridge close to the side seam when the arms come to rest.
      torsoRows.bindArms = [48, 82];
      torsoRows.sheetDensity = [36, 32];
    }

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
    // The X cap starts 12.5 cm above the joint. Keep its radius and the first arm ring on the same curve.
    const capCenter = X ? 0.005 : 0.068, capRadius = X ? 0.130 : 0.118;
    const armRad = S.armRad.map(() => (u, th) => {
      const d = (capCenter - u * Lc) / capRadius;
      const dome = d > 0 ? Math.sqrt(Math.max(0.10, 1 - d * d)) : 1;
      return sheetLimb(arms, clamp01(u), th) * dome;
    });
    // 100% pure BODY_SHEET.clydeC legs with smooth hip dome (NEVER blending into suitShape's old +0.55 glute spike -> ZERO rear butt spike!)
    const legRad = () => (u, th) => {
      const dome = u < 0.05 ? Math.sqrt(Math.max(0.14, 1 - ((0.05 - u) / 0.105) ** 2)) : 1;
      return sheetLimb(legs, clamp01(u), th) * dome;
    };
    return { ...S, torsoRows, vTop, vSkin, neckXZ, armRad, legRad, u0A: X ? (capCenter - capRadius) / Lc : S.u0A, approvedShape: S };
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
    this.headKey = this.cX ? 'clydeX' : 'clydeC';
    const sheet = HEAD_SHEET[this.headKey];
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

    const hairline = this.cX ? (ph) => {
      const a = Math.abs(wrapAngle(ph));
      return 0.41 + 0.19 * sstep(0, 0.8, a) - 0.38 * sstep(0.82, 1.52, a) - 0.85 * sstep(1.6, 3.14, a);
    } : CLYDE_C_CAP;
    this.hairM = mesh(hairGeometry(b.headR, hairline, CLYDE_C_COMB, this.skullFn, false, [216, 40, 0.64]), capMat);
    const hairDefs = this.cX ? clydeSheetLocks() : buildClydeTankHair(this.skullFn, b.headR);
    this.hairC = clumpHair(b.headR, hairDefs, this.skullFn);
    this.clumpM = mesh(this.hairC.geo, hairMat);

    // Flush behind-ear/temple Year 7755 neural debug bar (no human ears)
    const barMat = T('#566176', { gloss: 0.60, rimK: 1.38, keep: 0.46 });
    barMat.uniforms.uFireDir = { value: new V3() };
    const barGlow = new THREE.MeshBasicMaterial({ color: SUIT_WHITE.clyde, fog: true });
    this._cTankGlows = this._cTankGlows || [];
    this._cTankGlows.push(barGlow);
    for (const sd of isClydeX() ? [] : [1, -1]) {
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

    // Sleek metallic brushed-silver/gunmetal upper-occiput ponytail clasp ring + snug hair knot
    this.hairStyle = { tie: this.cX ? [0.82, 0.87] : [0.84, 0.44] };
    const knot = this.tieM = new THREE.Group();
    const claspMat = T('#6b7892', { gloss: 0.78, rimK: 1.48, keep: 0.54 });
    claspMat.uniforms.uFireDir = { value: new V3() };
    const claspTrim = T('#1e232e', { gloss: 0.38, rimK: 1.20, keep: 0.26 });
    claspTrim.uniforms.uFireDir = { value: new V3() };
    const ax = this.cX ? new V3(0, 0.79, -0.61).normalize() : new V3(0, 0.40, -0.92).normalize();
    if (this.cX) {
      claspMat.uniforms.uAlbedo.value.set('#c3c6cb');
      claspMat.uniforms.uKeep.value = 1;
    }
    const qTie = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), ax);
    for (const [R0c, tr, off, mat] of [[0.030, 0.0056, -0.004, claspTrim], [0.031, 0.0082, 0.007, claspMat], [0.028, 0.0054, 0.017, claspTrim]]) {
      const tm = new THREE.Mesh(new THREE.TorusGeometry(R0c, tr, 14, 28), mat);
      tm.frustumCulled = false; tm.quaternion.copy(qTie); tm.position.copy(ax).multiplyScalar(off);
      if (this.cX) tm.scale.set(1.25, 1.25, 1);
      knot.add(tm);
    }
    const neckH = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.028, 0.034, 16), hairMat);
    neckH.frustumCulled = false; neckH.quaternion.setFromUnitVectors(new V3(0, 1, 0), ax); neckH.position.copy(ax).multiplyScalar(0.006); knot.add(neckH);

    {
      const BN = this.cX ? { at: [0, 1.405, -1.19], r: [0.56, 0.415, 0.55], axis: [0, 0.78, 0.63] } : CLYDE_C_BUN;
      const hu = b.headR * this.headS[1], g = new THREE.SphereGeometry(1, 44, 28), p = g.attributes.position, ta = this.hairStyle.tie;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), lon = Math.atan2(z, x), eq = Math.sqrt(Math.max(0, 1 - y * y));
        const ridge = Math.pow(Math.abs(Math.sin(7.0 * lon + 1.2 * y)), 0.6), r = 1 - (this.cX ? 0.095 : 0.06) * (1 - ridge) * Math.pow(eq, 0.7);
        p.setXYZ(i, x * r * BN.r[2] * hu, y * BN.r[1] * hu, z * r * BN.r[0] * hu);
      }
      g.computeVertexNormals();
      const wrap = this.cX ? T('#292b38', { rimK: 0.28, keep: 0.85 }) : hairMat;
      if (this.cX) wrap.uniforms.uComb = { value: 8 };
      const bun = new THREE.Mesh(g, wrap);
      const ay = new V3(BN.axis[0], BN.axis[1], BN.axis[2]).normalize(), axx = new V3(0, ay.z, -ay.y), az = new V3().crossVectors(axx, ay);
      bun.frustumCulled = false; bun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(axx, ay, az));
      bun.position.set(0, (BN.at[1] - 0.02 - ta[1]) * hu, (BN.at[2] / 0.99 + ta[0]) * b.headR * this.headS[2]);
      knot.add(bun);
    }
    D.add(knot);
    if (this.cX) {
      capMat.uniforms.uComb = { value: 12 };
      for (const sign of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 10), claspTrim);
        ear.position.set(sign * 0.114, -0.022, -0.017);
        ear.scale.set(0.012, 0.032, 0.014);
        ear.rotation.x = -0.25;
        this.headM.add(ear);
      }
      this.mHead.uniforms.uClydeInk = { value: clydeSheetInk() };
      this.mHead.uniforms.uMaskScale = { value: new V3(...this.headS) };
      for (const m of [capMat, hairMat]) {
        m.uniforms.uAlbedo.value.set('#262937');
        m.uniforms.uKeep.value = 0.75;
        m.uniforms.uRimI.value = 0.32;
      }
    }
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

    const part = {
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
    // (d19: the C3 sheet's boots are a third wider than his were: the whole foot scaled out about the ankle, 26% wider, 12% longer)
    // (d31: Alien X's feet: 10% wider, 5% longer)
    for (const m of [part.m, part.sole, ...part.extra]) m.geometry.scale(1.10, 1.0, 1.05);
    return part;
  };

  HeroFigure.prototype.makeSuit = function makeSuitWithC(T, loft, mesh, who) {
    if (!(who === 'clyde' && isClydeC())) return origMakeSuit.call(this, T, loft, mesh, who);
    this.cC = true;
    this.cB = true;
    this.cX = isClydeX();
    this._cTankGlows = [];
    this.setupClydeTankHead(T, loft, mesh);

    const P = this.parts, b = this.build;
    const suit = this.mSuit = T('#0b0c10', { gloss: 0, rimK: 1.22, keep: 0.0, lines: true });
    {
      const U = suit.uniforms;
      U.uLN.value = 0; // ZERO stray vertical arm suit-lines (clean symmetric PCB traces only!)
      U.uLen.value.set(b.torso, b.ua + b.fa, b.th + b.sh, (b.neck + b.headR) * 0.8);
      U.uLineCol.value.set(SUIT_WHITE.clyde);
    }
    if (this.cX) {
      suit.uniforms.uTN.value = 0; suit.uniforms.uTPN.value = 0;
      suit.uniforms.uClydeInk = { value: clydeSheetInk() };
    } else {
      const U = suit.uniforms;
      const sx = b.sw / 0.194, sy = b.torso / 0.485;
      const TP = CLYDE_C_TRACES.map((q) => ({
        ...q,
        w: q.w * 1.18,
        pts: q.pts.map((val, idx) => idx % 2 === 0
          ? (Math.abs(val) > 0.045 ? val * sx : val * 1.08)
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
    if (this.cX) clydeSheetChart(this.skin, b);
    this.dress.add(this.skin.mesh);
    P.push({ k: 'skin' });
    this.neck.mesh.visible = false;
    this.ribbonBind = this.skin.b;

    // Use the rounded instep and lifted arch of the suit foot, scaled to the sheet's 33 cm profile.
    const foot = this.cX ? T('#0b0c10', { rimK: 0.55 }) : suit;
    if (this.cX) {
      sheetWhiteMaterial(foot);
      foot.uniforms.uFootBand = { value: 0.29 };
    }
    for (const side of ['R', 'L']) {
      if (this.cX) {
        const g = sockFootGeometry(side === 'R' ? 1 : -1, 1.38);
        g.scale(1.15, 1.42, 0.98);
        P.push({ k: 'boot', side, m: mesh(g, foot) });
      } else P.push(this.clydeTankBoot(side, mesh, T));
    }

    this.neck.mesh.material = suit;
    const handGeo = buildStylizedHandGeo();
    const thumbGeo = buildStylizedThumbGeo();
    for (let i = 0; i < 2; i++) {
      this.hands[i].geometry.dispose();
      this.hands[i].geometry = handGeo.clone();
      this.hands[i].material = this.cX ? this.mSkin : suit;
      this.thumbs[i].geometry.dispose();
      this.thumbs[i].geometry = thumbGeo.clone();
      this.thumbs[i].material = this.cX ? this.mSkin : suit;
    }
    // (d35: the paddles read as flippers; his free hands are the figure's real ones again (HAND_SHAPES, fingers, a fist when he
    // closes them), in the suit; the paddles stay as the mitt under a gun's grip)
    HAND_SHAPES.make();
    const glove = this.cX ? T('#11131a', { gloss: 0, rimK: 0.18, keep: 0.5 }) : suit;
    if (this.cX) glove.uniforms.uGloveEdge = { value: 0.095 };
    this.openHands = [mesh(HAND_SHAPES.base.clone(), glove), mesh(HAND_SHAPES.base.clone(), glove)];
    if (this.cX) {
      const relaxed = openHandGeometry(0, true);
      for (const hand of this.openHands) {
        const geometry = hand.geometry;
        geometry.userData.relaxedHand = relaxed.attributes.position.array;
        // The finger lofts run from wrist to fingertips. Turn their inward winding
        // out so the near side of each finger covers the far side of the ink shell.
        const index = geometry.index.array;
        for (let j = 0; j < index.length; j += 3) {
          const swap = index[j];
          index[j] = index[j + 1]; index[j + 1] = swap;
        }
      }
      relaxed.dispose();
      // Share the animated buffers. A thin reverse shell keeps the outside of the
      // silver panels inked against bright scenery without tracing every fold.
      const contour = T('#06060a', { side: THREE.BackSide, rimK: 0 });
      contour.uniforms.uInkHull = { value: 0.005 };
      const fingerInk = T('#06060a', { side: THREE.BackSide, rimK: 0 });
      fingerInk.uniforms.uInkHull = { value: 0.0016 };
      for (const part of [this.skin.mesh, this.headM, ...this.openHands, ...P.filter((p) => p.k === 'boot').map((p) => p.m)]) {
        const outline = new THREE.Mesh(part.geometry, this.openHands.includes(part) ? fingerInk : contour);
        outline.frustumCulled = false;
        part.add(outline);
      }
    }
    this.handC = [0.4, 0.4];
    this.handDrawn = [null, null];
  };

  HeroFigure.prototype.makeClothes = function makeClothesWithC(T, loft, mesh, who) {
    if (!(who === 'clyde' && this.cC)) return origMakeClothes.call(this, T, loft, mesh, who);
    this.shells = [];
    if (this.cX) return; // The sheet has no outer clothing.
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

    // Powerful athletic hourglass bionic profile anchoring the massive upper tank build (0.104 m calf -> 0.040 m ankle gimbal)
    // (d19: the sheet's lower legs are a third wider at the shin and ankle; the frame stays open, its guards and struts move out)
    // (d31: Alien X's calves, laid over these, were two thirds as wide; the whole lower leg 14% slimmer, GK)
    const GK = 0.86;
    const GRV = [
      [0.00, 0.090, 0.088, 0.080],
      [0.12, 0.098, 0.100, 0.096],
      [0.24, 0.096, 0.106, 0.110],
      [0.38, 0.082, 0.090, 0.094],
      [0.52, 0.066, 0.068, 0.064],
      [0.68, 0.062, 0.064, 0.058],
      [0.84, 0.064, 0.066, 0.058],
      [0.92, 0.064, 0.066, 0.058],
    ].map(([q, a, b2, c]) => [q, a * GK, b2 * GK, c * GK]);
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
      r: (v) => lerp(0.050, 0.029, sstep(0.10, 0.58, v)) * GK,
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
        r: () => 0.0345 * GK,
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
      r: (v) => lerp(0.068, 0.062, v) * GK,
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
    plateAt(0.58, 0.82, -1.15, 1.15, plate, { lift: 0.003, kl: 0.010, cols: 7, rows: 4, t: 0.008, bev: 0.0032 });
    plateAt(0.58, 0.64, -1.24, 1.24, tiMat, { lift: 0.0045, kl: 0.007, cols: 7, rows: 2, t: 0.007, bev: 0.0022 });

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
      const rMid = 0.057 * GK, rAnk = 0.055 * GK; // (d19: inside the wider lower guards' edges, so no crutch rods outside the shin)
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
    // (d23, the director: "the weird blueish gray looks a bit stupid"; his pick, near-black matte padded pressure trousers: almost the
    // suit's black, no blue in it, told apart by their quilting, the armour panels and the white piping)
    cloth.uniforms.uAlbedo.value.set('#1b1c20');
    cloth.uniforms.uKeep.value = 0.46;
    cloth.uniforms.uSheen.value = 0.050; // (the soft sheen that shows each padded band's plane on the black)
    cloth.uniforms.uFireDir = noFire;
    cloth.uniforms.uBandLo.value = 0.78;
    cloth.uniforms.uBandHi.value = 0.96;

    const beltMat = T('#222328', { gloss: 0.36, rimK: 1.26, keep: 0.40 });
    beltMat.uniforms.uFireDir = noFire;
    const plate = this.mMechArmor || this.plateMat(T);
    plate.uniforms.uFireDir = noFire;
    const joint = this.mJoint = this.mMechCore || T('#0c0e14', { gloss: 0.14, rimK: 1.00, keep: 0.10 });
    joint.uniforms.uFireDir = noFire;
    const trim = this.mTrim = T('#384258', { gloss: 0.48, rimK: 1.32, keep: 0.38 });
    trim.uniforms.uFireDir = noFire;
    const tiMat = this.mMechTi || T('#586680', { gloss: 0.68, rimK: 1.44, keep: 0.46 });
    tiMat.uniforms.uFireDir = noFire;
    const steelMat = this.mMechSteel || T('#909eb8', { gloss: 0.88, rimK: 1.54, keep: 0.62 });
    steelMat.uniforms.uFireDir = noFire;
    const wingMat = T('#101114', { gloss: 0.12, rimK: 1.22, keep: 0.44, side: THREE.DoubleSide }); // (d23: hard black armour over the matte cloth)
    wingMat.uniforms.uSheen.value = 0.020;
    wingMat.uniforms.uFireDir = noFire;
    wingMat.uniforms.uBandLo.value = 0.78;
    wingMat.uniforms.uBandHi.value = 0.96;
    const strapMat = T('#17181c', { gloss: 0.28, rimK: 1.18, keep: 0.34 });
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
      // (d23: padded. The seat and the thighs down to the leg cloth were the skin and 1.2 cm, skin-tight from the side; the C3 sheet's
      // trousers are full from the belt down. Padding front and back only, so the front view keeps its width; on the thighs th 0 is
      // forward, on the seat (the torso's rows) π/2; under the belt it fades out, so the belt still closes on the waist)
      // (the seat's fullness low, at the fold under the glutes, as the sheet's; the front fuller toward the leg cloth it is sewn to)
      const pad = (c, v, th) => {
        const leg = c === 4 || c === 5, fwd = leg ? Math.cos(th) : Math.sin(th);
        const F = Math.max(0, fwd) ** 1.3, B = Math.max(0, -fwd) ** 1.3;
        // (d29: a third less, the legs slim like the Alien X picture's; the seat still full from the side)
        if (leg) return push + 0.004 + F * (0.024 + 0.006 * sstep(0.10, 0.21, v)) + B * lerp(0.028, 0.018, sstep(0.06, 0.2, v));
        if (c === 6) return push + 0.004 + 0.024 * F + 0.028 * B * (1 - sstep(-0.20, -0.08, v));
        return push + (1 - sstep(-0.04, 0.09, v)) * (0.004 + 0.024 * F);
      };
      this.shells.push(new Shell(
        this.skin,
        cloth,
        (c, v, th) => c === 6 || (c === 0 && v <= top(th) - 0.010) || ((c === 4 || c === 5) && v <= 0.21),
        pad,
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
          [0.008, 0.060, -0.024, 0.024, 0, 0.008, 0.008],
        ], 0),
        plate,
      );
      slab.frustumCulled = false; rg.add(slab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.008, 0.011), tiMat);
      rail.position.set(0, 0.013, 0.006); rail.frustumCulled = false; rg.add(rail);
      for (const lx of [-0.026, 0.026]) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.0036, 0.004), glowMat);
        led.position.set(lx, -0.009, 0.0095); led.frustumCulled = false; rg.add(led);
      }
      this.dress.add(rg);
      P.push({ k: 'tmount', m: rg, v: 0.138, th: Math.PI * 1.5, off: push + 0.014 }); // (d23: 1.7 cm flatter, the sheet's back curves in at the belt)
    }

    // 2. STYLISH, CRISP ARCHITECTURAL TECHWEAR TROUSERS (sleek tailored drape cleanly framed INSIDE bold A-line wing-panels!)
    // [u, outside, inside, front, back]
    // (d19: the C3 sheet's pants are a balloon, fullest just over the knee and gathered hard into it; from the side his were a third
    // thinner than the sheet's. Front and back +3-5 cm, the fullness moved down to the knee, the gather 1 cm inside the cinch)
    // (d23: deeper again front and back, the bag fullest at the back just over the cinch, as the sheet's hangs over it; the seat above
    // u 0.21 is the padded shell, eased into these rows from u 0.16)
    // (d29, the director: "the weird folds on his pants look awful ... I want a body stature like this" (the Alien X picture): the
    // quilted rolls and the balloon gone; tapered pressure trousers, fullest at the upper thigh, narrowing straight into the knee cinch,
    // a little deeper than wide so the side keeps its weight)
    // (d31: 1-1.4 cm slimmer again, over the slimmer thighs, and the cinch with them)
    const PANT = [
      [-0.04, 0.096, 0.086, 0.112, 0.116],
      [0.08, 0.102, 0.088, 0.118, 0.122],
      [0.20, 0.100, 0.088, 0.114, 0.116],
      [0.32, 0.094, 0.084, 0.104, 0.106],
      [0.40, 0.088, 0.082, 0.094, 0.096],
      [0.445, 0.082, 0.080, 0.082, 0.080], // gathered 1 cm INSIDE the knee-cinch cuff (ZERO buckle poke)
      [0.478, 0.078, 0.076, 0.078, 0.076],
    ];
    const pantAt = (u, k) => {
      let i = 0;
      while (i < PANT.length - 2 && u > PANT[i + 1][0]) i++;
      const a = PANT[i], b = PANT[i + 1];
      return lerp(a[k], b[k], clamp01((u - a[0]) / (b[0] - a[0])));
    };
    const Lth = this.build.th, Lleg = this.build.th + this.build.sh;
    // the trousers' radius in a direction (fc forward, oc outward), as the leg loft's r draws it, pleats at their fullest
    const pantR = (u, fc, oc) => {
      const a = pantAt(u, fc > 0 ? 3 : 4), b2 = pantAt(u, oc > 0 ? 1 : 2), p = lerp(2.55, 3.15, sstep(0.08, 0.38, u));
      return Math.pow(Math.pow(Math.abs(fc) / a, p) + Math.pow(Math.abs(oc) / b2, p), -1 / p) * 1.026;
    };

    for (const side of ['R', 'L']) {
      const lr = LR['leg' + side], outA = side === 'R' ? Math.PI / 2 : -Math.PI / 2, sg = side === 'R' ? 1 : -1;
      const boneOut = side === 'R' ? -Math.PI / 2 : Math.PI / 2;
      const l = loft(40, 40, cloth);
      P.push({
        k: 'limb',
        ch: 'leg' + side,
        l,
        u0: -0.04,
        u1: 0.478,
        wide: true,
        caps: 'clyde',
        outA,
        cloth: { w: (u) => sstep(0.12, 0.28, u) * (1 - sstep(0.40, 0.45, u)), grav: 1, shape: 0.24, hold: 0.88, air: 2.4, flap: 0.36, max: 0.014, bend: 0.26, bendU: 0.26, damp: 0.07 },
        r: (u, th) => {
          const x = Math.cos(th), z = sg * Math.sin(th);
          const a = pantAt(u, x > 0 ? 3 : 4), b2 = pantAt(u, z > 0 ? 1 : 2);
          const p = lerp(2.55, 3.15, sstep(0.08, 0.38, u)); // crisp architectural fabric planes (NO round sausage balloons!)
          const box = Math.pow(Math.pow(Math.abs(x) / a, p) + Math.pow(Math.abs(z) / b2, p), -1 / p);
          const pleat = 0.008 * Math.cos(th * 4 + 0.35 * sg) * sstep(0.12, 0.38, u) * (1 - sstep(0.42, 0.47, u));
          return box * (1 + pleat);
        },
      });

      const wingAt = { a: 'hp' + side, b: 'kn' + side, ref: 'F' };

      // Sleek Machined Knee-Cinch Compression Cuff + Outer Titanium Magnetic Clasp Buckle (seated cleanly at hem opening — ZERO cloth poke!)
      const cinchY0 = -Lth * 0.940, cinchY1 = -Lth * 1.005;
      Hard.add(steel, Hard.shell({
        y0: cinchY0,
        y1: cinchY1,
        r: (v) => lerp(0.090, 0.087, v),
        a0: 0,
        a1: TAU,
        th: 0.0070,
        rows: 2,
        cols: 14,
        bev: 0.0022,
      }), strapMat, wingAt);
      const bA = boneOut, bR = 0.093;
      const buckleGeo = new THREE.BoxGeometry(0.011, 0.030, 0.030);
      buckleGeo.rotateY(bA);
      buckleGeo.translate(Math.sin(bA) * bR, (cinchY0 + cinchY1) * 0.5, Math.cos(bA) * bR);
      Hard.add(steel, buckleGeo, tiMat, wingAt);
      const bTick = new THREE.BoxGeometry(0.0032, 0.014, 0.011);
      bTick.rotateY(bA);
      bTick.translate(Math.sin(bA) * (bR + 0.0062), (cinchY0 + cinchY1) * 0.5, Math.cos(bA) * (bR + 0.0062));
      Hard.add(steel, bTick, glowMat, wingAt);

      // BOLD, STYLISH ARCHITECTURAL A-LINE HIP WING-PANELS (flush under belt -> crisp bold outer geometric flare past mid-thigh!)
      const aFront = boneOut * 0.30;
      const aBack = boneOut * 1.28;
      const aLo = Math.min(aFront, aBack), aHi = Math.max(aFront, aBack);
      const yTopFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const rearK = clamp01(-Math.cos(a) * 1.15);
        return lerp(0.080, 0.044, rearK); // tucked cleanly flush underneath the belt waistband!
      };
      const yBotFn = (u) => {
        const a = lerp(aLo, aHi, u);
        const da = Math.abs(wrapAngle(a - boneOut)) / (0.48 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        const edgeY = Math.cos(a) < 0 ? -Lth * 0.44 : -Lth * 0.40;
        return lerp(edgeY, -Lth * 0.68, Math.pow(outerK, 0.78)); // bold crisp angled A-line apex!
      };
      const wingR = (v, a2, u) => {
        const da = Math.abs(wrapAngle(a2 - boneOut)) / (0.48 * Math.PI * 0.5);
        const outerK = clamp01(1 - da);
        // Smooth flush tuck under belt (v=0) flaring decisively OUTWARD past the trouser silhouette (v=1) like draft_C3_wing_panels.jpg!
        // (d29: they hug the slimmer trousers, a plate over the hip, not a skirt; 1-2 cm proud at the hem)
        const rTop = lerp(0.084, 0.068, outerK) + Math.max(0, Math.cos(a2)) * 0.020;
        const rBot = lerp(0.112, 0.120, outerK) - Math.max(0, -Math.cos(a2)) * 0.008;
        const r0 = lerp(rTop, rBot, Math.pow(v, 0.72));
        if (u === undefined) return r0;
        // (the top stays flush under the belt; from a third of the way down it rides 1 cm over the balloon, never inside it)
        const y = lerp(yTopFn(u), yBotFn(u), v);
        return lerp(r0, Math.max(r0, pantR(-y / Lleg, Math.cos(a2), Math.sin(a2) * Math.sin(boneOut)) + 0.010), sstep(0.04, 0.34, v));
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
      FOOT_X: 0.163, // (d29, d31: 3.2 cm in with the narrower hips)
      HEAVY: 2.0,
    };
    const CLYDE_C_STANCE = [[0.228, -0.15, 0.28], [-0.198, 0.13, -0.16]]; // (d29, d31: 3.2 cm in with the narrower hips, the legs at the same angle)

    const origCarry = Moves.carry.bind(Moves);
    Moves.carry = function carryWithC(e, o, c) {
      if (!isCEnt(e) || c.mode === 'slide') return origCarry(e, o, c);
      const sw = c.sw || 0, rn = c.rn || 0, v = c.v || 0, air = c.mode === 'air';
      const b = e.build || {}, La = (b.ua + b.fa) || 0.695, sw0 = b.sw || 0.282, kk = La / 0.695;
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

      const rx = lerp(0.125, 0.118, rn);
      const gz = (lerp(0.155, 0.140, rn) - 0.26 * swAmp * sw) * kk;
      const rk = lerp(0.92, 0.85, rn) + 0.03 * Math.max(0, -sw) * rn;
      this.grip(o, sw0 + rx, reach(rx, gz, rk), gz, lerp(11, 5, rn), lerp(-25, -22 - 9 * sw, rn));

      const lx = lerp(0.140, 0.120, rn) - 0.024 * Math.max(0, sw) * rn;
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

    // Proud, tall, plumb-vertical heroic turnaround stance (TRUE \ / Alien-X silhouette — shoulders widest, ZERO hunch, ZERO lean-back!)
    if (typeof Viewer !== 'undefined' && typeof Viewer.tick === 'function') {
      const origVTick = Viewer.tick.bind(Viewer);
      Viewer.tick = function viewerTickWithC(dtReal) {
        origVTick(dtReal);
        if (this.motion === 'turn' && Player.hero === 'clyde' && Player.fig?.cC) {
          const q = Player.anim.pose;
          copyPose(VIEW_POSE, q);
          q.hy = 0.048; // tall straight legs with legSoft:0.010 (kn.z ~ 0.03 -> ZERO crouch!)
          q.lean = 0.002; // plumb vertical spine (hip.z == neck.z == head.z == 0!)
          q.cLean = -0.03; // (d35: the chest up, the shoulders back)
          q.hdP = 0.000; // chin dead level & commanding
          // (d29, the director's Alien X picture: "idk if it's his standing pose/ stature but he looks goofy, I want a body stature
          // like this". The feet under the hips, not planted wide; the weight on his left leg, the right foot a step ahead and turned
          // out, the hips shifted over the standing leg and the chest rolled back against them. The arms hang: the elbows out over
          // the lats, the forearms angled back in, the hands beside the thighs, not held out in an A)
          // (d31: the longer arms hang to mid-thigh as Alien X's, the wrists ~1 m up, the hands 26-27 cm out)
          q.fRx = 0.065; q.fLx = -0.095; // (Alien X's knees nearly touch)
          q.fRz = 0.07; q.fLz = -0.03;
          q.fRa = 0.42; q.fLa = -0.16;
          q.hx = -0.03; q.pR = 0.05; q.roll = -0.035;
          q.rR = 0.262; q.rL = 0.272;
          q.yR = -0.752; q.yL = -0.764;
          q.aR = 1.36; q.aL = -1.39;
          q.eR = -0.6; q.eL = 0.55;
          // Wide-stance sheet. The sheet-fit tool captures this pose directly.
          if (Player.fig.cX) sheetStance(q);
          const hp = Player.fig.cX ? 0 : 0.7;
          Player.handPose = [hp, hp];
          Player.anim.plant = null;
          if (Player.embodied) Player.embodied.active = false;
          solveRig(Player, Player.J);
        }
      };
    }
  }

  const _cHa = new V3(), _cHb = new V3(), _cHc = new V3(), _cHd = new V3(), _cHm = new THREE.Matrix4();
  const CLYDE_C_HEAD_FWD = 0.035; // (d35: 0.06 hung the face over the chest from the side)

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
      if (this.mSuit?.uniforms?.uRimI) this.mSuit.uniforms.uRimI.value = this.cX ? 0.92 : 1.22;
      // X uses different contour widths for the suit and mask.
      if (this.cX) for (const m of [this.mSuit, this.mHead]) {
        if (!m?.uniforms) continue;
        m.uniforms.uSheetW = { value: m === this.mHead ? 0.155 : CLYDE_X_SHEET_W };
        m._rimK = 0.70;
        m.uniforms.uRimI.value = m._rimK;
        if (m.made) m.made = false;
        m.needsUpdate = true;
      }
    }
    const res = origUpdate.call(this, J, ent);
    if (!this.cC) return res;

    const s = ent.scale || 1;
    // (d23) the head, its hair and its tie 6 cm ahead of the neck, along the head's own forward: the C3 sheet's head sits forward of the
    // neck, the neck entering under its back half. Moved after the figure has placed them (the hair's sway and collision stay in the
    // head's own frame); only when the update placed them this frame, so a frame it skipped never moves them twice
    if (this.headM && !(this._cHS && this.headM.position.equals(this._cHS))) {
      _cHd.set(0, 0, 1).applyQuaternion(this.headM.quaternion).multiplyScalar((this.cX ? CLYDE_X_HEAD_FWD : CLYDE_C_HEAD_FWD) * s);
      for (const m of [this.headM, this.hairM, this.clumpM, this.tieM]) if (m) m.position.add(_cHd);
      (this._cHS || (this._cHS = new V3())).copy(this.headM.position);
    }
    if (this.mSuit?.uniforms?.uTI) this.mSuit.uniforms.uTI.value = Settings.get('bodyMarks');
    // Only roll palms freshly placed by the rig. Skipped frames retain the last scale.
    if (this.cX && this.openHands) for (const oh of this.openHands) if (oh.visible && oh.scale.y === s) {
      oh.scale.set(oh.scale.x * 1.28, 1.16 * s, 1.33 * s);
      oh.rotateY(Math.sign(oh.scale.x) * 0.73);
    }
    if (this.con?.ui) {
      const wt = ent === Player ? 1 - Math.exp(-(Combat.debt || 0) / 12) : streakGlow(ent.net && ent.net.sk);
      for (const mt of this.con.ui) mt.uniforms.uLit.value = FX.lit * (0.95 + 0.95 * wt);
    }

    for (const [i, el, ha, sd] of [[0, J.elR, J.haR, 1], [1, J.elL, J.haL, -1]]) {
      const h = this.hands[i], t = this.thumbs[i];
      if (!h || !t || !el || !ha) continue;
      const G = this.guns;
      const grip = !!G && (i ? G.smgL?.visible : G.pistol?.visible || G.shotgun?.visible || G.sniper?.visible || G.smgR?.visible || G.cannon?.visible);
      // (d35: a free hand is the open hand the figure placed (openHands); the paddle is only the mitt round a grip. Forced on here, it
      // had been drawing inside the open hand)
      if (!grip && this.openHands?.[i]) { h.visible = t.visible = false; continue; }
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
