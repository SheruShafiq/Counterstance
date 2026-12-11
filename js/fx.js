// ─── Counterstance 3D · particles & screen effects ──────────────────────────
// One instanced quad engine draws every particle type. Each quad is either a
// camera-facing billboard, a streak stretched along a world direction (sparks,
// slash lines), or a flat ring lying on the ground. Types are shaped in the
// fragment shader, so there are no textures.
'use strict';

const T_GLOW = 0, T_STAR = 1, T_SOFT = 2, T_BLOB = 3, T_RING = 4, T_GROUND_RING = 5, T_STREAK = 6, T_EMBER = 7, T_CLOUD = 8;


function makeQuadSystem(cap, blending) {
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n).setUsage(THREE.DynamicDrawUsage);
  const at = { iPos: A(3), iDir: A(3), iSize: A(2), iCol: A(4), iMisc: A(3) };
  for (const k in at) g.setAttribute(k, at[k]);
  g.instanceCount = 0;
  // (these quads are drawn by js/webgpu/fx.js, redrawn new at the user's word, 2026-11-22: here they keep their buffers and draw nothing)
  const m = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, g, at, cap, n: 0 };
}

const _c = new THREE.Color();
// a colour string to its linear RGB, parsed once (CS-139, 2026-10-12: FX.sync parsed every particle's CSS colour every frame, ~1-3 ms of a
// fight's CPU; the same values, cached). Strings mixed on the fly (mixHex) are many, so the cache starts over past 4096.
const _lin = new Map();
// an instanced mesh's live part uploaded, not its whole capacity (CS-139: 1,400 ghost and 500 shard matrices went up every frame, alive or not)
function upAttr(a, n) { if (!a || (n === 0 && !a._n)) return; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; a._n = n; }
function upInst(M, n) { upAttr(M.instanceMatrix, n); upAttr(M.instanceColor, n); }
function linRGB(col) { if (typeof col !== 'string') { _c.set(col); return [_c.r, _c.g, _c.b]; } let v = _lin.get(col); if (!v) { _c.set(col); v = [_c.r, _c.g, _c.b]; if (_lin.size > 4096) _lin.clear(); _lin.set(col, v); } return v; }
const _sm4 = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _se = new THREE.Euler(), _ssc = new THREE.Vector3(), _sps = new THREE.Vector3(), _sup = new THREE.Vector3(0, 1, 0), _sdir = new THREE.Vector3(), _smid = new THREE.Vector3();
// Combat Gods presentation (2026-10-17, built in 2026-10-19, FB-1014; RESEARCH "Jhanzou's Combat Gods", part 7): the films' timings, in seconds
// of real time (their frames are 24 a second, 42 ms each), so they hold at 60 or 120 fps. dev/checks.js reads these
const CG = { SMEAR: 0.105, SMEAR_IN: 0.03, SMEAR_OUT: 0.035, BLOOM: 0.07, RING: 0.11, DOTS: [6 / 24, 10 / 24], BLINK: 1 / 24, BLINK_K: 0.24, JOLT: 0.15, JOLT_H: 0.011 };
const FX = {
  list: [],       // particles
  ghosts: [],
  texts: [],      // HUD world texts
  kanjis: [],
  add_: null, norm_: null, shardMesh: null, ghostMesh: null,
  flash: 0, flashColor: '#ffffff', redFlash: 0, chroma: 0, gForce: 0, flood: 0, floodCol: '#b0101e', whipA: 0, whipDir: [1, 0], impactQ: [], lastColorFrame: -9,
  impact: null, split: null, shock: null, skyTear: 0, line: null,
  speedLines: 0, speedCenter: [0, 0, 0], blur: 0, blurCenter: [0, 0, 0], streak: 0, streakC: [0, 0, 0], streakHole: [0, 0, 0], // (streak: the lights' trails toward streakC, none round streakHole: render.js)
  // lights out: FX.lit is how much of the world's light is on (1 = all of it)
  lit: 1, dark: 0, darkFloor: 0.035, darkFade: 0.3, darkLift: 0, // (darkLift: how much light a parry's dark leaves, by the Try option: deflect.js)
  // a held dark, 0..1, set each frame it is wanted (darkHold) and gone the frame it is not; the sag: bright pixels drawn toward a world point
  // and the picture pinched in round it (sagIn each frame, sagP a pulse that dies away); rips: refractive bands of their own (ripple),
  // forces: pulls and pushes on the moving particles (force). Vee's cue sheets, 2026-12-07 (veemove.js SHEETS); nothing else sets them
  darkIn: 0, sag: 0, sagIn: 0, sagP: 0, sagC: [0, 0, 0], rips: [], forces: [],
  sparkPos: new V3(), sparkI: 0,
  // ── the timeline blocks (2026-12-08, slice 5: scratch/vee_moves/fx/g1/plan.md): opt-in fields on a spawn call's options, carried onto the
  // particle (FX.tl). A call without them draws exactly as before. frame: the drawn-frame clock, bumped once a drawn frame by the game loop
  // (Game.frame), never here or in the draw (which can run twice a frame); each particle keeps its birth frame f0. On a particle:
  //  hold n    drawn frames at its peak, counting its first (its life does not run down till then; rise first if it has one)
  //  rise n    drawn frames from birth to its peak (a curve's start to its peak, outCubic), before the hold
  //  step 2|3  its drawn state (place, size, value) refreshed every 2nd / 3rd drawn frame, from its own birth (the sim runs every tick)
  //  sizeC, valC  a named ease (falling from 1 to 0 over the life after the hold) or [start, peak, end, ease?]; value is brightness
  //  exit 'cut' | 'shrink' | 'erode' | 'split', exitAt (drawn frames from birth; none: the life after the hold): cut, gone on that frame,
  //            no tail fade; shrink, thins and shortens to nothing, its value crisp; erode (dust), eaten away from exitAt, no alpha fade;
  //            split, replaced at exitAt by kids (2-4) smaller, shorter-lived children (kidLife s) that shrink or erode and never split
  //  drift [x, y, z]  m/s added once at exitAt (dust breaking up, drifting off)
  frame: 0,
  TLK: ['hold', 'rise', 'step', 'sizeC', 'valC', 'exit', 'exitAt', 'kids', 'kidLife', 'drift'],

  init() {
    this.add_ = makeQuadSystem(6000, THREE.AdditiveBlending);
    this.norm_ = makeQuadSystem(2500, THREE.NormalBlending);
    this.norm_.mesh.renderOrder = 1; this.add_.mesh.renderOrder = 2;
    R.fxGroup.add(this.norm_.mesh, this.add_.mesh);
    // shards: lit little wedges
    const sg = new THREE.TetrahedronGeometry(0.5);
    this.shardMesh = new THREE.InstancedMesh(sg, new THREE.MeshLambertMaterial({ color: '#ffffff' }), 500);
    this.shardMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(500 * 3), 3);
    this.shardMesh.count = 0; this.shardMesh.frustumCulled = false;
    R.fxGroup.add(this.shardMesh);
    // ghosts: additive capsules per limb
    const cg = new THREE.CylinderGeometry(1, 1, 1, 8);
    this.ghostMesh = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }), 1400);
    this.ghostMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1400 * 3), 3);
    this.ghostMesh.count = 0; this.ghostMesh.frustumCulled = false;
    R.fxGroup.add(this.ghostMesh);
  },
  reset() { if (typeof Shafts !== 'undefined') Shafts.reset(); Decals.clear(); if (typeof Impact !== 'undefined') Impact.clear(); this.list.length = 0; this.ghosts.length = 0; this.rips.length = 0; this.forces.length = 0; this.darkIn = 0; this.sagP = 0; this.texts.length = 0; this.kanjis.length = 0; this.flash = 0; this.redFlash = 0; this.impact = null; this.impactQ.length = 0; this.line = null; this.split = null; this.shock = null; this.skyTear = 0; this.speedLines = 0; this.arcs.length = 0; this.blur = 0; this.chroma = 0; this.dark = 0; this.blink = 0; this.flashLog.length = 0; this.lit = 1; this.sparkI = 0; LightRig.flashI = 0; },

  // ── emitters ────────────────────────────────────────────────────────────
  p(o) { o.f0 = this.frame; this.list.push(o); return o; },
  tl(p, o) { if (!o || !p) return p; for (const k of this.TLK) if (o[k] !== undefined) { p[k] = o[k]; p.tl = true; }
    if (p.tl) { p.L0 = Math.min(p.life, p.max); if (p.sizeC && p.pop) p.pop = false; } return p; }, // (L0: the life it shows; sizeC: the toon dust's pop stands down)
  tlAge(p) { const a = this.frame - p.f0; return p.step > 1 ? Math.floor(a / p.step) * p.step : a; },
  tlHeld(p) { return this.frame - p.f0 < (p.rise || 0) + (p.hold || 0); },
  tlCurve(c, p, u) { if (typeof c === 'string') return 1 - Ease[c](u); const r = p.rise || 0, age = this.tlAge(p); if (r > 0 && age < r) return lerp(c[0], c[1], Ease.outCubic(age / r)); return lerp(c[1], c[2], (Ease[c[3]] || Ease.linear)(u)); },
  // its value (brightness, 0..1, in place of the life left) or null (its own type's, as before); its size (a multiplier) and how far its exit is
  tlU(p) { return clamp01(1 - p.life / p.L0); },
  tlV(p) { if (p.valC) return this.tlCurve(p.valC, p, this.tlU(p)); return p.exit && p.exit !== 'split' ? 1 : null; },
  tlX(p) { if (p.exitAt != null && p.eu0 == null) return 0; const e0 = p.eu0 || 0; return clamp01((this.tlU(p) - e0) / Math.max(1e-4, 1 - e0)); },
  tlK(p) { return (p.sizeC ? this.tlCurve(p.sizeC, p, this.tlU(p)) : 1) * (p.exit === 'shrink' ? 1 - this.tlX(p) : 1); },
  // a split: the parent's children, queued (FX.update adds them after its loop, under the cap)
  tlKids(p, Q) {
    const n = p.kids || crandi(2, 4), v = this.tlV(p) ?? clamp01(p.life / p.max), kl = p.kidLife || Math.max(3 / 60, p.life * 0.5);
    for (let j = 0; j < n; j++) { const k = Object.assign({}, p); k.f0 = this.frame; k.hold = 0; k.rise = 0; k.kids = 0; k.exitAt = null; k.eu0 = null; k._d = null; k.drift = null; k.sizeC = null;
      k.exit = p.t === T_CLOUD ? 'erode' : 'shrink'; k.valC = [v, v, 0]; k.life = k.max = k.L0 = kl * crand(0.8, 1); k.delay = 0;
      if (p.slash) { const u0 = j / n, u1 = (j + 0.9) / n, ox = crand(-0.03, 0.03), oz = crand(-0.03, 0.03), x1 = p.x1, y1 = p.y1, z1 = p.z1; // (a line: in pieces along it, a little apart)
        k.x1 = lerp(x1, p.x2, u0) + ox; k.y1 = lerp(y1, p.y2, u0); k.z1 = lerp(z1, p.z2, u0) + oz; k.x2 = lerp(x1, p.x2, u1) + ox; k.y2 = lerp(y1, p.y2, u1); k.z2 = lerp(z1, p.z2, u1) + oz; k.width = p.width * 0.6; }
      else { if (k.vx !== undefined) { const an = ((j + 0.5) / n - 0.5) * 0.6 + crand(-0.08, 0.08), c = Math.cos(an), s = Math.sin(an), f = crand(0.85, 1.05); k.vx = (p.vx * c - p.vz * s) * f; k.vz = (p.vz * c + p.vx * s) * f; k.vy = p.vy * f; }
        if (k.width) k.width = p.width * 0.6; if (k.len) k.len = p.len * 0.8; if (k.r) { k.r = p.r * 0.55; if (k.r1) k.r1 = p.r1 * 0.55; } if (k.size) k.size = p.size * 0.55;
        if (p.t === T_CLOUD) { const a = crand(0, TAU); k.x += Math.cos(a) * p.r * 0.5; k.z += Math.sin(a) * p.r * 0.5; k.seed = p.seed + j * 7.3; } }
      Q.push(k); }
  },
  // a quad drawn for this frame only (projectiles, beams, telegraphs)
  now: [],
  quad(type, x, y, z, color, alpha, sx, { dir = null, sy = 0, rot = 0, thick = 0, add = true } = {}) {
    this.now.push({ type, x, y, z, color, alpha, sx, sy, dir, rot, thick, add });
  },
  beamQuad(x1, y1, z1, x2, y2, z2, width, color, alpha = 1) {
    let dx = x2 - x1, dy = y2 - y1, dz = z2 - z1; const L = Math.hypot(dx, dy, dz) || 1e-4; dx /= L; dy /= L; dz /= L;
    this.now.push({ type: T_STREAK, x: (x1 + x2) / 2, y: (y1 + y2) / 2, z: (z1 + z2) / 2, color, alpha, sx: L, sy: width, dir: [dx, dy, dz], rot: 0, thick: 0, add: true });
  },
  // The Flame Dance's dragon the way the clip draws it (the user's Kagura reference, RESEARCH "A second look", 2026-09-28: "I also
  // have the exact same complaints"): not a creature but a ribbon of flat fire led by a golden head. A dark body (the smoke
  // inside), a crimson band at each edge, a white-pink core in segments, ragged tongues off the edges. pts run head first;
  // w is the widest width, t the flicker's clock. One call a frame, so co-op sends a handful of points, not hundreds of quads.
  flameRibbon(pts, t, a = 1, w = 1.6) {
    const n = pts.length; if (n < 3 || a <= 0) return;
    const cam = Cam.pos, nrm = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
    const S = (p, q, wd, color, al, add = true) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.hypot(dx, dy, dz) || 1e-4; this.now.push({ type: T_STREAK, x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, z: (p[2] + q[2]) / 2, color, alpha: al, sx: L, sy: wd, dir: [dx / L, dy / L, dz / L], rot: 0, thick: 0, add }); };
    const W = (u) => w * (u < 0.1 ? 0.55 + 4.5 * u : Math.pow(1 - u, 0.6) * 0.92 + 0.08);
    const off = (p, N, k) => [p[0] + N[0] * k, p[1] + N[1] * k, p[2] + N[2] * k];
    let N = [0, 1, 0];
    for (let i = 0; i < n - 1; i++) {
      const A = pts[i], B = pts[i + 1], u = i / (n - 1), wa = W(u), wb = W((i + 1) / (n - 1));
      const T = nrm([A[0] - B[0], A[1] - B[1], A[2] - B[2]]), V = nrm([A[0] - cam.x, A[1] - cam.y, A[2] - cam.z]);
      const c = [T[1] * V[2] - T[2] * V[1], T[2] * V[0] - T[0] * V[2], T[0] * V[1] - T[1] * V[0]]; if (Math.hypot(c[0], c[1], c[2]) > 1e-3) N = nrm(c);
      S(A, B, wa * 1.05, '#0b0204', 0.75 * a, false); // the body: dark, the smoke inside (drawn under the fire)
      S(A, B, wa * 1.7, '#ff1e3c', 0.05 * a); // the heat around it
      for (const sg of [-1, 1]) {
        S(off(A, N, sg * 0.4 * wa), off(B, N, sg * 0.4 * wb), wa * 0.2, '#e0102e', 0.75 * a); // the crimson band
        S(off(A, N, sg * 0.27 * wa), off(B, N, sg * 0.27 * wb), wa * 0.06, '#ff7a2a', 0.5 * a); // orange inside it
        if (i % 2 === 0) { // ragged tongues licking off the edge, swept back
          const f = wa * (0.45 + 0.35 * Math.sin(t * 17 + i * 1.9 + sg)), base = off(A, N, sg * 0.45 * wa), tip = [base[0] + N[0] * sg * f * 0.5 - T[0] * f * 0.6, base[1] + N[1] * sg * f * 0.5 - T[1] * f * 0.6, base[2] + N[2] * sg * f * 0.5 - T[2] * f * 0.6];
          S(base, tip, wa * 0.12, '#e8202a', 0.8 * a); S(off(tip, T, f * 0.15), tip, wa * 0.05, '#ff9050', 0.8 * a);
        }
      }
      if ((i + Math.floor(t * 5)) % 3 !== 0) S(A, B, wa * 0.12, '#ffc8d8', 0.7 * a); // the white-pink core, in segments
    }
    // the golden head: a flat flame, its tongues swept back along the body
    const h = pts[0], T0 = nrm([h[0] - pts[1][0], h[1] - pts[1][1], h[2] - pts[1][2]]), fw = (k) => [h[0] + T0[0] * k, h[1] + T0[1] * k, h[2] + T0[2] * k];
    this.quad(T_GLOW, h[0], h[1], h[2], '#ffb040', 0.5 * a, 1.6 * w);
    S(fw(-0.3 * w), fw(1.1 * w), 1.1 * w, '#ffa030', 0.7 * a); S(fw(0), fw(0.8 * w), 0.45 * w, '#fff0b0', 0.8 * a);
    for (let i = 0; i < 5; i++) { const s = (i / 4 - 0.5) * 2, f = 1 + 0.25 * Math.sin(t * 15 + i * 2.3), b = off(fw(0.2 * w), N, s * 0.3 * w), e = off(fw(-(1.0 + 0.2 * Math.abs(s)) * w * f), N, s * 0.75 * w); S(b, e, 0.14 * w, '#ffc860', 0.9 * a); }
    if (Math.random() < 0.6 * a) { const q = pts[Math.floor(Math.random() * n)]; this.ember(q[0], q[1], q[2], { vy: crand(1, 3), life: crand(0.5, 1.1), color: cpick(['#ff8a2a', '#ffe28a', '#ff2a55']) }); }
  },
  spark(x, y, z, vx, vy, vz, { color = '#fff', life = 0.35, width = 0.03, drag = 3, grav = 12, len = 0.04, add = true, cold = false } = {}) { // (cold: no blackbody, a neutral pale light: Vee's, 2026-12-07)
    return this.tl(this.p({ t: T_STREAK, x, y, z, vx, vy, vz, life, max: life, color, width, drag, grav, len, add, spark: true, cold }), arguments[6]);
  },
  // n sparks in a cone around (dx,dy,dz) with half-angle `spread` (radians)
  burst(x, y, z, n, { dir = null, spread = Math.PI, speed = [4, 12], colors = ['#fff'], life = [0.15, 0.45], width = [0.02, 0.05], grav = 14, drag = 3.5, len = 0.035 } = {}) {
    for (let i = 0; i < n; i++) {
      const d = randomCone(dir, spread), s = crand(speed[0], speed[1]);
      this.spark(x, y, z, d[0] * s, d[1] * s, d[2] * s, { color: cpick(colors), life: crand(life[0], life[1]), width: crand(width[0], width[1]), grav, drag, len });
    }
  },
  // Welding spatter: white-hot beads that arc out of the contact, hit the
  // ground, bounce, break up and cool where they land — yellow, orange, red,
  // gone. In a blackout they are most of the light there is.
  weld(x, y, z, n, { dir = null, spread = 1.2, speed = [3, 10] } = {}) {
    for (let i = 0; i < n; i++) {
      const wild = cchance(0.22);
      const d = randomCone(wild ? null : dir, wild ? Math.PI : spread);
      const s = crand(speed[0], speed[1]) * (wild ? 0.55 : 1), life = crand(0.8, 1.6);
      // born already on their way out: the hit-stop holds them as a starburst, where
      // eighty beads stacked on the contact would bloom into one white ball
      const pre = crand(0.012, 0.055);
      this.p({ t: T_STREAK, weld: true, x: x + d[0] * s * pre, y: y + d[1] * s * pre, z: z + d[2] * s * pre, vx: d[0] * s, vy: d[1] * s + crand(0.5, 2.2), vz: d[2] * s, T: crand(0.62, 0.9), cool: crand(0.8, 1.5), life, max: life, width: crand(0.011, 0.022), drag: 0.9, grav: 15, gen: 0, add: true });
    }
    // a few burning globules: fatter, slower, flickering — the little flames
    for (let i = 0, m = Math.max(1, Math.round(n / 14)); i < m; i++) {
      const d = randomCone(dir, 1.6), s = crand(1.2, 4), life = crand(0.9, 1.5);
      this.p({ t: T_GLOW, weld: true, glob: true, x, y, z, vx: d[0] * s, vy: d[1] * s + crand(0.5, 1.5), vz: d[2] * s, T: 1, cool: crand(0.7, 1.05), life, max: life, r: crand(0.035, 0.06), drag: 1.8, grav: 9, gen: 1, seed: Math.random() * 100, add: true });
    }
  },
  // The glint where steel meets steel: a hot core, a four-point star and the
  // long horizontal flare of anime steel. HDR and additive, so it blooms.
  clash(x, y, z, k = 1, accent = '#ffffff') {
    this.p({ t: T_GLOW, x, y, z, r: 0.05 * k, color: [2.2, 2.1, 1.9], life: 0.08, max: 0.08, add: true });
    this.p({ t: T_STAR, x, y, z, r: 0.6 * k, color: [1.5, 1.45, 1.3], life: 0.1, max: 0.1, rot: crand(-0.25, 0.25), add: true });
    this.p({ t: T_STAR, x, y, z, r: 0.25 * k, color: accent, life: 0.16, max: 0.16, rot: Math.PI / 4, add: true });
    const r = Cam.right(_v3);
    this.p({ t: T_STREAK, flare: true, x, y, z, dx: r.x, dy: 0, dz: r.z, len: 2.4 * k, width: 0.012, color: [1.8, 1.6, 1.3], life: 0.1, max: 0.1, add: true });
    this.clashCG(x, y, z, k);
  },
  // A clash as Combat Gods draws it (RESEARCH "Jhanzou's Combat Gods", standard 6, Remake 4:13+00 every frame; built in
  // 2026-10-19, FB-1014): three layers in three of the film's frames (24 fps, 42 ms each): a bloom for 1 to 2, a thin ring for 2 to 3,
  // and a cloud of spark dots that drift and hang for 6 to 10 (no gravity: they float, where the weld's beads fall). Over today's clash,
  // not instead of it: the star, the flare and the welding sparks (rule 3) stay. Every clash gets the ring and the dots; the bloom is
  // clashWash, a heavy parry's only (deflect.js; HQ, 2026-10-19: on every light parry the whole frame went white, a strobe in a mob fight)
  clashCG(x, y, z, k = 1) {
    this.p({ t: T_RING, x, y, z, r0: 0.12 * k, r1: 0.95 * k, r: 0.12 * k, color: '#fff4e6', life: CG.RING, max: CG.RING, thick: 0.025 * k, ease: 'outCubic', add: true });
    for (let i = 0, n = Math.round(18 * k); i < n; i++) { const d = randomCone(null, Math.PI), s = crand(0.4, 2.2) * k, l = crand(CG.DOTS[0], CG.DOTS[1]);
      this.p({ t: T_GLOW, x: x + d[0] * 0.06, y: y + d[1] * 0.06, z: z + d[2] * 0.06, vx: d[0] * s, vy: d[1] * s, vz: d[2] * s, r: crand(0.012, 0.03), color: [1.6, 1.55, 1.4], life: l, max: l, drag: 2.5, grav: 0, add: true }); }
  },
  // the films' bloom (a soft white wash over the figures round the contact, and the whole frame lifted 50 to 100 of 255 for a frame or
  // two: a local glow alone read as nothing from the play camera, the user: "I kinda don't notice a thing...?"; FX.flash falls 4 a
  // second, so 0.24 is gone in 60 ms). A heavy parry's only, a 'catch' included (a heavy parry on a streak of 5+: beats.js)
  clashWash(x, y, z, k = 1) {
    if (Settings.get('flashes') <= 0 || !this.flashOK()) return;
    const fl = clamp01(Settings.get('flashes') + 0.25); this.screenFlash(0.24 * Math.min(1.3, k));
    this.p({ t: T_GLOW, x, y, z, r: 1.7 * k, color: [0.55 * fl, 0.52 * fl, 0.48 * fl], life: CG.BLOOM, max: CG.BLOOM, add: true });
  },
  // Flash safety (HQ, 2026-10-19: "no more than 3 full-frame washes or dark frames per second, whatever the fight does"): the fight's
  // full-frame flashes (an impact frame's colour, a heavy parry's wash, a serious kill's dark frame) ask here first. One within 0.1 s of
  // the last is the same flash (a heavy parry's colour frame and its wash land together); else at most 3 begin in any second
  flashLog: [],
  flashOK() { const t = Time.real, L = this.flashLog; while (L.length && t - L[0] >= 1) L.shift(); if (L.length && t - L[L.length - 1] < 0.1) return true; if (L.length >= 3) return false; L.push(t); return true; },
  // one dark frame per kill (standard 7: the horde, 2:56-3:59, 45 single frames at 12 to 36% of the frame's brightness): one of the
  // film's frames, 42 ms, the whole picture at a quarter; never on a parry (rule 3's dark is the parry's own). A serious kill's only
  // (enemies.js: a boss, an elite, a brute, Beat's kill; FB-1001: "Not casual little fight here and there")
  killBlink() { if (Settings.get('flashes') < 0.5 || !this.flashOK()) return; this.blink = CG.BLINK; },
  // Snap the world's light off; it comes back over the last `darkFade` seconds
  // of `sec`. Another parry while it is still dark keeps it dark, so a barrage
  // is fought in the dark, lit by nothing but its own sparks.
  blackout(sec = 0.4) { this.dark = Math.max(this.dark, sec); },
  darkHold(v) { this.darkIn = Math.max(this.darkIn, clamp01(v)); }, // (as deep as a blackout at 1, by the same Flashes floor; softDark eases it in)
  ripple(x, y, z, { r0 = 0.2, r1 = 2, life = 0.2, a = 0.5 } = {}) { if (!(Settings.get('motionFx') > 0)) return; this.rips.push({ x, y, z, r0, r1, life, a, t: 0 }); },
  force(x, y, z, k, r = 2, life = 0.1) { this.forces.push({ x, y, z, k, r, life }); }, // (k m/s² toward the point, past 0; away, under; fading out over r)
  // particles made under fn run on the real clock while a hit-stop holds the game (a cue that plays with the sound through the freeze)
  real(fn) { const n0 = this.list.length; const r = fn(); for (let i = n0; i < this.list.length; i++) this.list[i].real = true; return r; },
  glow(x, y, z, r, color, life = 0.2, { grow = 0 } = {}) { return this.tl(this.p({ t: T_GLOW, x, y, z, r, color, life, max: life, grow, add: true }), arguments[6]); },
  star(x, y, z, size, { color = '#fff', life = 0.2, rot = 0 } = {}) { return this.tl(this.p({ t: T_STAR, x, y, z, r: size, color, life, max: life, rot, add: true }), arguments[4]); },
  ring(x, y, z, r0, r1, { color = '#fff', life = 0.35, thick = 0.06, ground = false, ease = 'outCubic', add = true } = {}) {
    return this.p({ t: ground ? T_GROUND_RING : T_RING, x, y, z, r0, r1, r: r0, color, life, max: life, thick, ease, add });
  },
  dust(x, y, z, n, { dir = [0, 0], speed = 2, color = null, size = [0.25, 0.6], life = [0.4, 0.9], up = 0.8 } = {}) {
    if (!color) { const M = this.matter(x, y, z); color = M ? M.dust : '#a08c96'; } // (the ground's own, as a chip's)
    for (let i = 0; i < n; i++) {
      const a = crand(0, TAU);
      this.p({ t: T_SOFT, x: x + crand(-0.15, 0.15), y: y + crand(0, 0.1), z: z + crand(-0.15, 0.15), vx: dir[0] * speed * crand(0.3, 1) + Math.cos(a) * crand(0, 0.8), vy: crand(0, up), vz: dir[1] * speed * crand(0.3, 1) + Math.sin(a) * crand(0, 0.8), r: crand(size[0], size[1]), grow: 0.8, life: 0, max: 0, color, alpha: 0.35, drag: 3, add: false });
      const q = this.list[this.list.length - 1]; q.life = q.max = crand(life[0], life[1]); this.tl(q, arguments[4]);
    }
  },
  // the Palm Cloud (Combat Gods, R 4:46+06 to +18; Clyde's blasts, CS-222): a white cloud thrown out flat along a blast, drawn as hard torn
  // shapes (T_CLOUD, HQ's gate 2026-10-25: "never fog"): a billow where it left the gun, rags thrown long, a skirt of the ground's dust
  // under it; each collapses inward and shreds as it ages, gone by the films' 18th frame (0.75 s) for one shell, longer loaded (√k). White
  // of its own (the world's light never dims it; the skirt is the ground's and is). k: its size; gy: the ground under a blast fired down,
  // where it spreads flat round him; floor: the ground under a level one, for the skirt; reach: how far it may go (short of the camera)
  cloud(x, y, z, dx, dy, dz, k = 1, gy = null, { color = '#ece6df', life = 0.75, reach = 9, alpha = 1, floor = null, skirt = '#5a4a4c' } = {}) {
    const n = Math.round(4 + 6 * Math.min(k, 1) + 6 * k), sp = Math.min(14 + 6 * Math.min(k, 2.5), reach * 4), L = life * Math.sqrt(Math.max(1, k)), down = gy !== null, hl = Math.hypot(dx, dz) || 1, sx = -dz / hl, sz = dx / hl; // (across the blast, level: the plane it flattens in)
    const sz0 = Math.pow(Math.min(k, 1.8), 0.7);
    for (let i = 0; i < n; i++) {
      const bil = i < n * 0.3, s = (bil ? crand(0.05, 0.2) : crand(0.25, 1)) * sp, r = (bil ? crand(0.6, 0.85) : crand(0.32, 0.52)) * sz0; // the billow: big and slow, where it left the gun; the rags: thrown long
      let vx, vy, vz, px = x, py = y, pz = z;
      if (down) { const a = crand(0, TAU); vx = Math.cos(a) * s * 1.2; vz = Math.sin(a) * s * 1.2; vy = crand(0, 0.8); py = gy + 0.15 + crand(0, 0.2); } // the floor's: out flat all round him
      else { const w = crand(-0.5, 0.5) * s, h = crand(-0.2, 0.25) * s; vx = dx * s + sx * w; vy = dy * s + h; vz = dz * s + sz * w; if (bil) { const o = 0.25 + 0.3 * sz0; px += dx * o; py += crand(-0.15, 0.2); pz += dz * o; } } // (a bigger billow starts further out: it never swallows the gun)
      this.p({ t: T_CLOUD, x: px, y: py, z: pz, vx, vy, vz, r, grow: bil ? 0.6 : 0.35, life: 0, max: 0, color, alpha, drag: bil ? 5 : 4, add: false, self: true, seed: crand(0, 97), rot: crand(0, TAU) });
      const q = this.list[this.list.length - 1]; q.life = q.max = L * (bil ? crand(0.75, 1) : crand(0.5, 0.85));
    }
    if (floor !== null && !down) for (let i = 0, N = Math.round(3 + 3 * Math.min(k, 2)); i < N; i++) { // the dust skirt: low under the cloud's path, the ground's colour, gone first
      const u = crand(0.1, 1), s = u * sp * 0.6, w = crand(-0.4, 0.4) * s;
      this.p({ t: T_CLOUD, x: x + dx * 0.4, y: floor + 0.12, z: z + dz * 0.4, vx: (dx / hl) * s + sx * w, vy: 0.3, vz: (dz / hl) * s + sz * w, r: crand(0.35, 0.6) * sz0, grow: 0.9, life: 0, max: 0, color: skirt, alpha: 0.85 * alpha, drag: 4.5, add: false, seed: crand(0, 97), rot: crand(0, TAU) });
      const q = this.list[this.list.length - 1]; q.life = q.max = L * crand(0.4, 0.7);
    }
  },
  smoke(x, y, z, { r = 1, life = 2, color = '#1a1018', vy = 1.2, alpha = 0.3 } = {}) { return this.p({ t: T_SOFT, x, y, z, vx: World.wind * 0.1, vy, vz: 0, r, grow: 0.9, life, max: life, color, alpha, drag: 0.3, add: false }); },
  ink(x, y, z, n, { dir = null, spread = 0.8, speed = [2, 6], size = [0.03, 0.08], color = '#07060a', accent = COL.red } = {}) {
    for (let i = 0; i < n; i++) {
      const d = randomCone(dir, spread), s = crand(speed[0], speed[1]), l = crand(0.4, 0.9);
      this.p({ t: T_BLOB, x, y, z, vx: d[0] * s, vy: d[1] * s, vz: d[2] * s, r: crand(size[0], size[1]), life: l, max: l, color: cchance(0.3) ? accent : color, alpha: 1, grav: 14, drag: 1, add: false, floor: true });
    }
  },
  ember(x, y, z, { vx = crand(-0.3, 0.3), vy = crand(0.5, 1.5), vz = crand(-0.3, 0.3), life = crand(1, 3), size = crand(0.03, 0.07), color = COL.ember } = {}) {
    return this.p({ t: T_EMBER, x, y, z, vx, vy, vz, r: size, life, max: life, color, seed: Math.random() * 100, add: true, ember: true });
  },
  // Chips of the roof (CS-168, the user, 2026-10-02: "I really like the stones flying away on the failed wheel, we need more
  // environment FX like that"): pale lit wedges of stone thrown along dir, a streak off some so the eye follows them, a few hot.
  // Wherever a move meets the world: landings, wall kicks off the face, a dash pushing off, a slide, a skid, a body slammed down.
  // The matter a blow throws up is the surface's own (2026-11-23, World.surfaceAt): its chips that colour and a shade either side, its dust
  // the same paled and greyed, as ground stone is; where the place doesn't say, the club's stone as before
  matter(x, y, z) { const c = World.surfaceAt ? World.surfaceAt(x, y, z) : null; return c ? this.matterOfColour(c) : null; },
  matterOfColour(c) { // (a colour's matter: its chips, a shade either side, and its dust)
    const seen = this.matters || (this.matters = new Map()); if (seen.has(c)) return seen.get(c);
    const b = new THREE.Color(c), hex = (k, g = 0) => { const o = b.clone().multiplyScalar(k); const l = (o.r + o.g + o.b) / 3; o.lerp(new THREE.Color(l, l, l), g); return '#' + o.getHexString(); };
    const m = { c, chips: [hex(1), hex(1.2, 0.1), hex(0.8), hex(0.92)], dust: hex(1.15, 0.45), dark: hex(0.62, 0.3) }; seen.set(c, m); return m;
  },
  chips(x, y, z, { dir = [0, 1, 0], n = 6, speed = [3, 8], spread = 0.7, size = [0.03, 0.09], hot = 0.1, streak = 0.5, cold = false } = {}) {
    n = Math.round(n * Math.min(1.5, Settings.get('decals') + 0.25)); if (n <= 0) return;
    const L = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = [dir[0] / L, dir[1] / L, dir[2] / L], M = this.matter(x, y, z), cols = M ? M.chips : ['#9a90a4', '#b8aec0', '#7e7488', '#8a8094'];
    for (let i = 0; i < n; i++) {
      const sp = crand(speed[0], speed[1]), vx = (d[0] + crand(-spread, spread)) * sp, vy = (d[1] + crand(0, spread)) * sp + 1, vz = (d[2] + crand(-spread, spread)) * sp;
      this.shard(x + crand(-0.15, 0.15), y + 0.05, z + crand(-0.15, 0.15), vx, vy, vz, { size: crand(size[0], size[1]), color: cpick(cols), life: crand(0.9, 1.6), grav: 22 });
      if (cchance(streak)) this.spark(x, y + 0.05, z, vx, vy, vz, { color: cchance(hot) ? '#ffb070' : '#d8d0e0', life: crand(0.2, 0.45), grav: 22, drag: 0, len: 0.06, width: 0.02, cold });
    }
  },
  shard(x, y, z, vx, vy, vz, { size = 0.12, color = '#2a2230', life = 1.4, grav = 20 } = {}) {
    return this.tl(this.p({ shard: true, x, y, z, vx, vy, vz, size, color, life, max: life, grav, rx: crand(0, TAU), ry: crand(0, TAU), vr: crand(-12, 12) }), arguments[6]);
  },
  // a slash hanging in space: grows from p1 toward p2, then fades (instant: full length on frame 0; add=false: opaque ink stroke on WebGPU)
  // the Weight discharged into the floor (Vee, 2026-12-07): white light racing out from where it went in along jagged cracks, each piece
  // lit a beat after the one before it (rate s), white-hot, cooling to pale and gone (webgpu/fx.js: a slash with glow). dir/spread: the
  // way it runs (a dash's push: back from the foot); k its brightness
  discharge(x, y, z, n, R, { dir = null, spread = TAU, life = 0.4, width = 0.03, k = 1.6, rate = 0.012, segs = 3, r0 = 0, instant = false } = {}) {
    const a0 = dir ? Math.atan2(dir[0], dir[1]) : 0, o = arguments[5]; if (instant) rate = 0; // (instant: every piece drawn whole from its first frame, so it shows through a hitstop)
    for (let i = 0; i < n; i++) {
      let a = dir ? a0 + crand(-spread / 2, spread / 2) : crand(0, TAU), px = x + Math.sin(a) * r0, pz = z + Math.cos(a) * r0; const L = R * crand(0.55, 1.1); // (r0: the lines start a little out from the contact, so they never pile up into one white blot there)
      for (let s = 0; s < segs; s++) { a += crand(-0.55, 0.55); const st = L / segs, qx = px + Math.sin(a) * st, qz = pz + Math.cos(a) * st;
        const p = this.slashLine(px, y + 0.03, pz, qx, y + 0.03, qz, { color: '#ffffff', width: width * (1 - s * 0.22), life: life * (1 - s * 0.12), delay: s * rate, instant }); p.glow = k * (1 - s * 0.15); this.tl(p, o);
        if (s === 0 && cchance(0.45)) { const b = a + crand(0.5, 1.1) * (cchance(0.5) ? 1 : -1), bl = st * crand(0.5, 0.9), q2 = this.slashLine(qx, y + 0.03, qz, qx + Math.sin(b) * bl, y + 0.03, qz + Math.cos(b) * bl, { color: '#ffffff', width: width * 0.6, life: life * 0.8, delay: rate * 1.5, instant }); q2.glow = k * 0.7; this.tl(q2, o); }
        px = qx; pz = qz; }
    }
  },
  // toon dust (Vee, 2026-12-07): flat pale shapes with a hard edge, popping to size in a few frames, holding, then eaten away from the inside
  // (webgpu/fx.js: a cloud drawn toon); thrown along dir, low, settling fast
  toonDust(x, y, z, n, { dir = [0, 0], spread = 0.6, speed = 3, up = 0.4, size = [0.15, 0.3], life = [0.35, 0.6], color = '#9a958d', alpha = 0.92 } = {}) { // (grey matter, the light is the white thing: the hub, 2026-12-07)
    const dl = Math.hypot(dir[0], dir[1]), ux = dl > 1e-4 ? dir[0] / dl : 0, uz = dl > 1e-4 ? dir[1] / dl : 0;
    for (let i = 0; i < n; i++) {
      const j = crand(-spread, spread), s = speed * crand(0.5, 1.15), vx = (ux - uz * j) * s + (dl > 1e-4 ? 0 : Math.cos(i / n * TAU) * s), vz = (uz + ux * j) * s + (dl > 1e-4 ? 0 : Math.sin(i / n * TAU) * s), r1 = crand(size[0], size[1]);
      const p = this.p({ t: T_CLOUD, x: x + crand(-0.06, 0.06), y: y + r1 * 0.45, z: z + crand(-0.06, 0.06), vx, vy: crand(0.1, 1) * up, vz, r: r1 * 0.35, r1, pop: true, life: 0, max: 0, color, alpha, drag: 7, add: false, self: true, toon: true, seed: crand(0, 97), rot: crand(0, TAU) });
      p.life = p.max = crand(life[0], life[1]); this.tl(p, arguments[4]);
    }
  },
  slashLine(x1, y1, z1, x2, y2, z2, { color = '#fff', width = 0.06, life = 0.3, delay = 0, add = true, instant = false, cold = false } = {}) {
    return this.tl(this.p({ t: T_STREAK, slash: true, x1, y1, z1, x2, y2, z2, color, width, life: life + delay, max: instant ? life / 0.8 : life, delay, add, sprayed: instant, cold }), arguments[6]);
  },
  text(x, y, z, str, opts = {}) { return HUD.worldText(x, y, z, str, opts); },
  // A verb (GUARDED, OPEN, READ...): the story shows each only its first three times a session, and never with hints off;
  // after that the pose, the rim and the sound carry it (the user worried the game was getting too arcade for its story)
  word(key, x, y, z, str, opts = {}) {
    return this.text(x, y, z, str, opts);
  },
  kanji(x, y, z, ch, opts = {}) { HUD.worldKanji(x, y, z, ch, opts); },
  keyLight(x, y, z, i, color = '#8ff4ff') {
    if (i >= LightRig.flashI) { LightRig.flashPos.set(x, y, z); LightRig.flashColor.set(color); }
    LightRig.flashI = Math.max(LightRig.flashI, i);
  },
  edgeFlash(a, color = '#ffffff') { a *= Settings.get('flashes'); if (a <= 0) return; this.edge = Math.max(this.edge || 0, a); this.edgeColor = color; }, // (the frame's edges only, never its middle: the parry bench's heavy deflect; js/webgpu/screen.js)
  screenFlash(a, color = '#ffffff') { a *= Settings.get('flashes'); if (a <= 0) return; this.flash = Math.max(this.flash, a); this.flashColor = color; },
  impactFrame(x, y, z, { dur = 0.06, mode = 'parry', color = COL.cyan, ang = crand(-0.6, 0.6), chain = false, style = 'burst', cut = null, mine = true, fit = null } = {}) { // style: burst (radial, the parry's) · cut · drop · ring
    if (!Settings.get('inkFrames')) return;
    // cut: the moment it is (parry, kill, counter, finisher, giga): with Settings → Ink frames' look on Cut-in it plays as one (FX.cutIn);
    // on Classic it is the frame it always was, and the Gigaflare, which never had one, has none
    if (cut) { if (Settings.get('inkStyle') === 1) return this.cutIn(x, y, z, cut, color, mine, fit); if (cut === 'giga') return; }
    if (mode === 'black' && (Settings.get('flashes') < 0.5 || this.dark <= 0)) return; // a black card only drops an already dark world to black, so it's never a flash of its own
    if (mode === 'color') { if (Settings.get('flashes') < 0.5 || Time.real - this.lastColorFrame < 0.34 || !this.flashOK()) return; this.lastColorFrame = Time.real; } // a solid-colour frame: never more than ~3 a second, and none with flashes turned down
    else if (mode !== 'black' && !this.flashOK()) return; // (the ink frames too, under the same budget: at most 3 a second whatever the fight does; photosensitivity, CS-055, HQ 2026-10-29)
    const f = { x, y, z, t: 0, dur, mode, color, seed: Math.random() * 100, ang, style: { burst: 0, cut: 1, drop: 2, ring: 3 }[style] || 0 };
    if (chain && this.impact) { if (this.impactQ.length < 3) this.impactQ.push(f); return; } // a sequence: colour flash, then ink
    this.impact = f;
  },
  // The Cut-in (FB-1175): Zenless Zone Zero's order, frame by frame (RESEARCH "Zenless Zone Zero's impact frames", 2026-10-30): a black
  // card with only the hot thing lit, ink cards of 2 frames, then the last card. A parry's whole cut-in is 3 frames (50 ms), inside its 55 ms
  // freeze (rule 2), and its black card is the blackout's own first frame (rule 3: only in a world already dark, so Clyde's, lights on, is
  // one ink card). Light and dark flipping every 2 frames flashes at 30 Hz: only Counters, finishers and the Gigaflare flip, and with
  // Flashes below half nothing does: one card (HQ, 2026-10-30). The numbers are frames at 60 fps, played in real time.
  // The flash budget, one rule across every cut-in: at most three light↔dark flashes in any second (WCAG 2.3.1, the Harding threshold; HQ,
  // 2026-10-30). A cut-in's paper is one (the dark world to light and back); its flips turn the spikes and lines, not the paper, so they
  // spend none. Past the budget, and for a partner's moment (theirs: your screen never whites out mid-dodge for a blow 20 m away), only the
  // black card and its star
  CUT: { parry: [1, 2], kill: [1, 4], counter: [1, 2, 2, 3], finisher: [2, 2, 2, 2, 4], giga: [2, 2, 2, 2, 2, 2, 4] }, paperAt: [],
  cutIn(x, y, z, kind, color, mine = true, fit = null) { // fit: world points the ink cards frame together (ONE: both heroes and the target)
    const fl = Settings.get('flashes'), big = kind === 'counter' || kind === 'finisher' || kind === 'giga', seq = this.CUT[kind] || this.CUT.kill, cards = [], now = Time.real;
    while (this.paperAt.length && now - this.paperAt[0] > 1) this.paperAt.shift();
    const paper = mine && !Net.replaying && this.paperAt.length < 3;
    if (!paper) { if (fl < 0.5) return; cards.push({ black: 1, pol: 0, n: Math.max(2, seq[0]) }); }
    else { this.paperAt.push(now); let n = 0; for (let i = 1; i < seq.length; i++) n += seq[i];
      if (fl < 0.5) cards.push({ black: 0, pol: 0, n });
      else { if (this.dark > 0 || big) cards.push({ black: 1, pol: 0, n: seq[0] }); for (let i = 1; i < seq.length; i++) cards.push({ black: 0, pol: big ? (i + 1) % 2 : 0, n: seq[i] }); } }
    const seed = crand(0, 100), fs = cards.map((c) => ({ x, y, z, t: 0, dur: c.n / 60, n: c.n, mode: 'cut', cut: 1, black: c.black, pol: c.pol, color, seed, kind, fit, ang: 0, style: 0 }));
    fs[0].fresh = true; this.impact = fs[0]; this.impactQ = fs.slice(1); // (fresh: not aged in the frame it starts, or a 1-frame black card never drew)
  },
  // Light shafts from a point (heavy parries, a Counter's peak): cones of light in the world for ~0.7 s (shafts.js). Settings → Light shafts.
  // a line of light across the whole frame through a world point (the Kagura strike, RESEARCH "A second look"); screen-only, never sent
  horizon(x, y, z, dur = 0.9) { this.line = { x, y, z, t: 0, dur }; },
  shafts(x, y, z, a = 1, color = '#fff2dc') { a *= Settings.get('beamShafts'); if (a > 0 && typeof Shafts !== 'undefined') Shafts.fire(x, y, z, a, color); }, // (Beams, the one look since 2026-10-19, FB-1014)
  // A world flood: the whole frame one colour for a beat (hurt, kills, Counters; never a parry, whose signature is the dark)
  floodTo(color, a) { a *= Settings.get('flashes'); if (a <= this.flood) return; this.flood = Math.min(0.85, a); this.floodCol = color; },
  // A whip pan's smear along a screen direction (x right, y up)
  whip(sx, sy, a) { a *= Settings.get('motionFx'); if (a <= this.whipA) return; const L = Math.hypot(sx, sy) || 1; this.whipA = Math.min(1, a); this.whipDir = [sx / L / (R.camera ? R.camera.aspect : 1.7), sy / L]; },
  // A zoom blur toward a point in the world: a beat of it on the biggest moments.
  zoomBlur(x, y, z, a) { a *= Settings.get('motionFx'); if (a > this.blur) { this.blur = Math.min(1, a); this.blurCenter = [x, y, z]; } },
  // Anime impact lines: thin bright strokes flung out from a point (optionally in a cone).
  impactLines(x, y, z, { n = 10, len = [0.8, 2], color = '#ffffff', life = 0.12, width = 0.025, dir = null, spread = Math.PI, r0 = 0.3, flat = false } = {}) {
    for (let i = 0; i < n; i++) {
      let dx, dy, dz;
      if (flat) { const a = Math.random() * TAU; dx = Math.sin(a); dy = 0; dz = Math.cos(a); }
      else { dx = crand(-1, 1); dy = crand(-1, 1); dz = crand(-1, 1); }
      if (dir) { const k = Math.cos(spread); dx = dir[0] + dx * (1 - k); dy = dir[1] + dy * (1 - k); dz = dir[2] + dz * (1 - k); }
      const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      const l = crand(len[0], len[1]), r = r0 * crand(0.6, 1.4);
      this.slashLine(x + dx * r, y + dy * r, z + dz * r, x + dx * (r + l), y + dy * (r + l), z + dz * (r + l), { color, width, life: life * crand(0.7, 1.2) });
    }
  },
  // A crescent: the thick arc a heavy cut leaves hanging in the air (Victor's Heat Smash, the user's clip, 2026-10-01: a blood-red
  // crescent with a white-hot leading edge, held for a breath while it fades). c the centre; u the direction the arc starts at,
  // v the way it sweeps (both unit, perpendicular); r the radius; a the angle swept (radians); w the thickness at its middle.
  // It draws itself in over `sweep` seconds, then hangs and fades. Kept in FX.arcs and drawn as streaks each frame (sync).
  arcs: [],
  crescent(c, u, v, r, a, { w = 0.5, sweep = 0.06, tint = '#ffffff', alpha = 1, vel = null } = {}) { // (vel: it rides along with a body for its life, the parry bench's)
    alpha *= Settings.get('motionFx') > 0 ? 1 : 0.6; if (this.arcs.length > 12) this.arcs.shift();
    // (Combat Gods, standard 5, Remake 4:02+06: a smear is a solid white crescent from the hilt, 1 to 3 frames, then gone: the arc filled
    // in from the pivot to the tip, brightest at its edge, drawn in over one of the film's frames and held for the rest, no long fade.
    // Built in 2026-10-18 with the cut's trail, FB-975; before, a red-rimmed crescent that hung about 7 frames)
    this.arcs.push({ c: [...c], u: [...u], v: [...v], r, a, w, life: CG.SMEAR, max: CG.SMEAR, sweep: Math.min(sweep, CG.SMEAR_IN), tint, alpha, t: 0, vel });
  },
  drawArcs() {
    const n = 26, pt = (C, k, ang, rr) => [C.c[0] + (C.u[0] * Math.cos(ang) + C.v[0] * Math.sin(ang)) * rr, C.c[1] + (C.u[1] * Math.cos(ang) + C.v[1] * Math.sin(ang)) * rr, C.c[2] + (C.u[2] * Math.cos(ang) + C.v[2] * Math.sin(ang)) * rr];
    for (const C of this.arcs) this.drawFan(C, n, pt);
  },
  drawFan(C, n, pt) { // (the Combat Gods smear: rows of white from a fifth of the radius out to the tip, the outer edge solid, gone in its last frame)
    const end = C.a * clamp01(C.t / C.sweep), A = C.alpha * (C.life > CG.SMEAR_OUT ? 1 : C.life / CG.SMEAR_OUT), R0 = C.r * 0.2;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n; if (u1 * C.a > end + 1e-4) break;
      const o = 0.6 / n, a0 = (u0 - o) * C.a, a1 = (u1 + o) * C.a, tail = Math.sin(Math.PI * 0.5 * Math.min(1, (u0 + u1) * 1.5)); // (its first edge thin, full from a third on)
      for (let j = 0; j < 9; j++) { const rr = lerp(R0, C.r, (j + 0.5) / 9), p0 = pt(C, 0, a0, rr), p1 = pt(C, 0, a1, rr); this.beamQuad(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], (C.r - R0) / 9 * 2.2, C.tint, A * tail * (0.05 + 0.13 * (j / 8) ** 1.5)); } // (rows overlapping two to one: one sheet, faint at the hilt, solid toward the tip; four rows read as stripes)
      const p0 = pt(C, 0, a0, C.r), p1 = pt(C, 0, a1, C.r); this.beamQuad(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], C.w * 0.1, C.tint, A * tail * 0.85);
    }
  },
  shockwave(x, y, z, strength = 1, speed = 1.4) { this.shock = { x, y, z, r: 0, a: strength, speed }; },
  ghost(ent, color, alpha = 0.5, life = 0.25) {
    if (!ent.fig || !ent.fig.segs) return;
    this.ghosts.push({ segs: ent.fig.segs.map((s) => [s[0].clone(), s[1].clone(), s[2]]), color: new THREE.Color(color), a0: alpha, alpha, life, max: life });
    if (this.ghosts.length > 60) this.ghosts.shift();
  },
  // Partial-limb / blade-fan ghost segments: array of [V3 start, V3 end, radius] drawn on the native WebGPU ghost instancer
  segGhost(segs, color, alpha = 0.5, life = 0.08) {
    if (!segs || !segs.length) return;
    this.ghosts.push({ segs, color: new THREE.Color(color), a0: alpha, alpha, life, max: life });
    if (this.ghosts.length > 72) this.ghosts.shift();
  },
  // Pitch-black non-additive ink blade capsule (uses WebGPU NormalBlending T_STREAK) for sakuga leg-fans & trouser-cuff wedges
  inkBlade(x1, y1, z1, x2, y2, z2, { color = '#06070b', width = 0.066, life = 0.065 } = {}) {
    return this.slashLine(x1, y1, z1, x2, y2, z2, { color, width: Math.min(0.076, width), life, add: false, instant: true });
  },
  // Tapered razor-sharp horizontal/tilted crescent arc (or 360 ring when spread >= Math.PI) built from instant slashLine segments
  crescentArc(x, y, z, fx, fz, radius, spread = 1.15, { color = '#e8f6ff', width = 0.024, life = 0.14, lift = 0, segs = 6, ink = false } = {}) {
    const base = Math.atan2(fx, fz), full = spread >= Math.PI - 0.05;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs, um = (u0 + u1) * 0.5;
      const a0 = base + (u0 - 0.5) * spread * 2, a1 = base + (u1 - 0.5) * spread * 2;
      const taper = full ? 1 : Math.sin(Math.PI * um);
      const r0 = full ? radius : radius * (0.86 + 0.14 * Math.sin(Math.PI * u0));
      const r1 = full ? radius : radius * (0.86 + 0.14 * Math.sin(Math.PI * u1));
      const y0 = y + lift * (full ? 0 : Math.sin(Math.PI * u0)), y1 = y + lift * (full ? 0 : Math.sin(Math.PI * u1));
      const w = Math.max(0.004, width * taper);
      if (ink) this.inkBlade(x + Math.sin(a0) * r0, y0 - 0.004, z + Math.cos(a0) * r0, x + Math.sin(a1) * r1, y1 - 0.004, z + Math.cos(a1) * r1, { width: Math.min(0.072, w * 2.1), life: life * 0.92 });
      this.slashLine(x + Math.sin(a0) * r0, y0, z + Math.cos(a0) * r0, x + Math.sin(a1) * r1, y1, z + Math.cos(a1) * r1, { color, width: w, life, instant: true });
    }
  },
  // Vertical razor Mach crescent pair perpendicular to forward travel (ux, uz) — sleek opposing curved shock arcs (never polygonal rings)
  machRing(x, y, z, ux, uz, radius, { color = '#e8f6ff', width = 0.02, life = 0.14, segs = 10 } = {}) {
    const rx = -uz, rz = ux;
    for (const startA of [0.18, Math.PI + 0.18]) {
      const span = Math.PI * 0.78;
      for (let i = 0; i < segs; i++) {
        const u0 = i / segs, u1 = (i + 1) / segs, um = (u0 + u1) * 0.5;
        const a0 = startA + u0 * span, a1 = startA + u1 * span;
        const taper = Math.sin(Math.PI * um);
        const r0 = radius * (0.9 + 0.1 * Math.sin(Math.PI * u0)), r1 = radius * (0.9 + 0.1 * Math.sin(Math.PI * u1));
        const c0 = Math.cos(a0) * r0, s0 = Math.sin(a0) * r0, c1 = Math.cos(a1) * r1, s1 = Math.sin(a1) * r1;
        this.slashLine(x + rx * c0, y + s0, z + rz * c0, x + rx * c1, y + s1, z + rz * c1, { color, width: Math.max(0.004, width * taper), life, instant: true });
      }
    }
  },

  // ── simulation ──────────────────────────────────────────────────────────
  update(dt, dtReal = 0) {
    const L = this.list, KQ = this.kidQ || (this.kidQ = []);
    let heat = 0, hx = 0, hy = 0, hz = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      if (p.tl) { // (a timeline's: its exit on its frame, held at its peak till its hold is through)
        if (p.exitAt != null && this.frame - p.f0 >= p.exitAt) {
          if (p.exit === 'cut' || p.exit === 'split') { if (p.exit === 'split') this.tlKids(p, KQ); L[i] = L[L.length - 1]; L.pop(); continue; }
          if (p.eu0 == null) { p.eu0 = this.tlU(p); if (p.drift && p.vx !== undefined) { p.vx += p.drift[0]; p.vy += p.drift[1]; p.vz += p.drift[2]; } } }
        if (!this.tlHeld(p)) p.life -= dt;
        if (p.life <= 0 && p.exit === 'split' && p.exitAt == null) this.tlKids(p, KQ);
      } else p.life -= dt;
      if (p.weld) p.T -= p.cool * dt;
      if (p.life <= 0 || (p.weld && p.T <= 0)) { L[i] = L[L.length - 1]; L.pop(); continue; }
      if (p.weld) {
        if (!p.rest) this.weldStep(p, dt);
        const w = p.T * p.T; heat += w; hx += p.x * w; hy += p.y * w; hz += p.z * w;
        continue;
      }
      if (p.vx !== undefined) {
        if (this.forces.length && !p.slash) for (const F of this.forces) { const dx = F.x - p.x, dy = F.y - p.y, dz = F.z - p.z, d = Math.hypot(dx, dy, dz) || 1, w = F.k * Math.max(0, 1 - d / F.r) * dt / d; p.vx += dx * w; p.vy += dy * w; p.vz += dz * w; }
        if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
        if (p.grav) p.vy -= p.grav * dt;
        if (p.ember) { p.vx += Math.sin((Time.game + p.seed) * 3) * 0.6 * dt + World.wind * 0.02 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.floor || p.shard) { const gy = World.groundAt(p.x, p.z, p.y + 0.3); if (p.y < gy) { p.y = gy + 0.01; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; if (p.vr) p.vr *= 0.5; if (p.floor) { p.vx = p.vz = p.vy = 0; p.grav = 0; } } }
        if (p.shard) { p.rx += p.vr * dt; p.ry += p.vr * 0.7 * dt; }
      }
      if (p.grow) p.r += p.grow * dt;
      if (p.pop) p.r = p.r1 * Math.min(1, 0.35 + 0.65 * (p.max - p.life) / 0.05) * (1 + 0.25 * (1 - p.life / p.max)); // (toon dust: to its size in three frames, then a slow swell)
    }
    if (KQ.length) { for (const k of KQ) if (L.length < 2600) L.push(k); KQ.length = 0; } // (a split's children, after the loop (it swaps and pops); refused past the cap, the parent gone all the same)
    for (let i = this.forces.length - 1; i >= 0; i--) if ((this.forces[i].life -= dt) <= 0) this.forces.splice(i, 1);
    for (let i = this.arcs.length - 1; i >= 0; i--) { const C = this.arcs[i]; C.t += dt; if (C.vel) { C.c[0] += C.vel[0] * dt; C.c[1] += C.vel[1] * dt; C.c[2] += C.vel[2] * dt; } if (C.t > C.sweep) C.life -= dt; if (C.life <= 0) this.arcs.splice(i, 1); }
    for (let i = this.ghosts.length - 1; i >= 0; i--) { const g = this.ghosts[i]; g.life -= dt; g.alpha = g.a0 * Math.max(0, g.life / g.max); if (g.life <= 0) this.ghosts.splice(i, 1); }
    // the sparks are a light: it follows them down and dims as they cool
    if (dt > 0) { if (heat > 0.05) { this.sparkPos.set(hx / heat, hy / heat, hz / heat); this.sparkI = Math.min(1.3, heat * 0.018); } else this.sparkI = 0; }
    if (dtReal) this.realTick(dtReal);
  },
  weldStep(p, dt) {
    const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.vy -= p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const H = World.HALF + 0.4;
    if (World.edge && (Math.abs(p.x) > H || Math.abs(p.z) > H)) return; // off the edge of the roof: keep falling
    const gy = World.groundAt(p.x, p.z, p.y + 0.4);
    if (!World.edge && gy <= World.floorY) return;
    if (p.y > gy + 0.005) return;
    p.y = gy + 0.005;
    const v = -p.vy;
    if (v > 1.2 && !p.glob) {
      p.vy = v * crand(0.22, 0.42); p.vx *= 0.6; p.vz *= 0.6;
      if (p.gen === 0 && v > 3 && cchance(0.4)) { // a hot bead breaks up when it lands
        for (let j = 0, m = crandi(2, 3); j < m; j++) {
          const a = crand(0, TAU), s = crand(0.8, 2.6), life = p.life * 0.7;
          this.p({ t: T_STREAK, weld: true, x: p.x, y: p.y, z: p.z, vx: p.vx * 0.4 + Math.cos(a) * s, vy: crand(0.6, 2.2), vz: p.vz * 0.4 + Math.sin(a) * s, T: p.T * 0.9, cool: p.cool * 1.3, life, max: life, width: p.width * 0.7, drag: 1.2, grav: 15, gen: 1, add: true });
        }
        p.width *= 0.8;
      }
    } else { p.rest = true; p.vx = p.vy = p.vz = 0; p.t = T_GLOW; p.r = p.glob ? p.r * 0.8 : p.width * 1.3; }
  },
  // Real-time half: decays that must run every frame, frozen or not.
  realTick(dtReal) {
    Decals.update(dtReal); if (typeof Impact !== 'undefined') Impact.update(dtReal); if (typeof Shafts !== 'undefined') Shafts.update(dtReal);
    this.flash = Math.max(0, this.flash - dtReal * 4); if (this.edge) this.edge = Math.max(0, this.edge - dtReal * 10);
    this.redFlash = Math.max(0, this.redFlash - dtReal * 2.5);
    this.chroma = Math.max(0, this.chroma - dtReal * 3);
    LightRig.flashI = Math.max(0, LightRig.flashI - dtReal * 9);
    this.speedLines = Math.max(0, this.speedLines - dtReal * 3);
    this.blur = Math.max(0, this.blur - dtReal * 3.5); this.streak = Math.max(0, this.streak - dtReal * 4);
    this.skyTear = Math.max(0, this.skyTear - dtReal * 0.45);
    if (this.impact) { if (this.impact.fresh) this.impact.fresh = false; else this.impact.t += dtReal; if (this.impact.t >= this.impact.dur) this.impact = this.impactQ.length ? this.impactQ.shift() : null; }
    this.flood = Math.max(0, this.flood - dtReal * 4); this.whipA = Math.max(0, this.whipA - dtReal * 12);
    if (this.line) { this.line.t += dtReal; if (this.line.t >= this.line.dur) this.line = null; }
    if (this.split) { this.split.t += dtReal; if (this.split.t >= this.split.dur) this.split = null; }
    if (this.shock) { this.shock.r += dtReal * this.shock.speed; this.shock.a *= Math.exp(-dtReal * 3.5); if (this.shock.r > 1.6 || this.shock.a < 0.02) this.shock = null; }
    // lights out: snap into the dark, ease back out of it
    this.dark = Math.max(0, this.dark - dtReal); this.blink = Math.max(0, (this.blink || 0) - dtReal);
    if (this.dark <= 0) this.darkLift = 0; const fade = this.darkFade, lo = Math.max(this.darkLift, lerp(0.6, this.darkFloor, clamp01(Settings.get('flashes'))));
    let want = this.dark <= 0 ? 1 : this.dark > fade ? lo : lo + (1 - lo) * Ease.inOutSine(1 - this.dark / fade);
    if (this.darkIn > 0) { want = Math.min(want, 1 - this.darkIn * (1 - lo)); this.darkIn = 0; } // (a held dark: Vee's coil)
    this.sagP = Math.max(0, this.sagP - dtReal * 6); this.sag = Math.min(1, this.sagIn + this.sagP) * (Settings.get('motionFx') > 0 ? 1 : 0); this.sagIn = 0;
    for (let i = this.rips.length - 1; i >= 0; i--) if ((this.rips[i].t += dtReal) >= this.rips[i].life) this.rips.splice(i, 1);
    if (Time.hitstop > 1e-6) for (const p of this.list) if (p.real) { if (!p.tl || !this.tlHeld(p)) p.life -= dtReal; if (p.vx !== undefined && !p.slash) { if (p.drag) { const k = Math.exp(-p.drag * dtReal); p.vx *= k; p.vy *= k; p.vz *= k; } if (p.grav) p.vy -= p.grav * dtReal; p.x += p.vx * dtReal; p.y += p.vy * dtReal; p.z += p.vz * dtReal; } if (p.grow) p.r += p.grow * dtReal; } // (a real-clock particle through a hit-stop: FX.real)
    // Soften the blackout (Settings → Comfort; the accessibility lane, 2026-11-04): the same darkness for as long (rule 3), reached over
    // 90 ms instead of in one frame, for eyes a hard cut to black hurts; off (the default) it snaps as it always has
    this.lit = want < this.lit ? (Settings.get('softDark') ? Math.max(want, this.lit - dtReal / 0.09) : want) : Math.min(want, this.lit + dtReal / 0.06);
    // once the contact flash has faded, the falling sparks are the light
    if (this.sparkI > LightRig.flashI) { LightRig.flashI = this.sparkI; LightRig.flashPos.copy(this.sparkPos); LightRig.flashColor.setRGB(1, 0.5, 0.2); }
  },

  // ── upload to GPU ────────────────────────────────────────────────────────
  sync() {
    if (this.arcs.length) this.drawArcs(); // (into this frame's quads, below)
    const A = this.add_, N = this.norm_;
    A.n = 0; N.n = 0;
    const push = (S, x, y, z, dx, dy, dz, sx, sy, col, alpha, type, rot, thick) => {
      if (S.n >= S.cap) return;
      const i = S.n++, a = S.at;
      a.iPos.array[i * 3] = x; a.iPos.array[i * 3 + 1] = y; a.iPos.array[i * 3 + 2] = z;
      a.iDir.array[i * 3] = dx; a.iDir.array[i * 3 + 1] = dy; a.iDir.array[i * 3 + 2] = dz;
      a.iSize.array[i * 2] = sx; a.iSize.array[i * 2 + 1] = sy;
      if (typeof col === 'string') { const v = linRGB(col); a.iCol.array[i * 4] = v[0]; a.iCol.array[i * 4 + 1] = v[1]; a.iCol.array[i * 4 + 2] = v[2]; }
      else { a.iCol.array[i * 4] = col[0]; a.iCol.array[i * 4 + 1] = col[1]; a.iCol.array[i * 4 + 2] = col[2]; } // linear HDR
      a.iCol.array[i * 4 + 3] = alpha;
      a.iMisc.array[i * 3] = type; a.iMisc.array[i * 3 + 1] = rot; a.iMisc.array[i * 3 + 2] = thick;
    };
    let sh = 0;
    const SM = this.shardMesh, m4 = _sm4, q = _sq, e = _se, sc = _ssc, ps = _sps; // (module temps: no allocation a frame)
    for (const p of this.list) {
      const a = clamp01(p.life / p.max);
      if (p.shard) {
        if (sh >= 500) continue;
        e.set(p.rx, p.ry, 0); q.setFromEuler(e); sc.setScalar(p.size * Math.min(1, a * 3)); ps.set(p.x, p.y, p.z);
        m4.compose(ps, q, sc); SM.setMatrixAt(sh, m4); { const v = linRGB(p.color); _c.setRGB(v[0], v[1], v[2], THREE.LinearSRGBColorSpace); } SM.setColorAt(sh, _c); sh++;
        continue;
      }
      const S = p.add ? A : N;
      if (p.weld) {
        const c = weldColor(p.T), al = Math.min(1, p.T * 4);
        if (p.t === T_GLOW) push(S, p.x, p.y, p.z, 0, 0, 0, p.glob ? p.r * (0.5 + 0.5 * p.T) : p.r, 0, c, al * (p.glob ? 0.7 + 0.3 * Math.sin((Time.game + p.seed) * 40) : 1), T_GLOW, 0, 0);
        else {
          const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001, Lz = clamp(sp * 0.03, 0.03, 0.45);
          push(S, p.x - p.vx / sp * Lz / 2, p.y - p.vy / sp * Lz / 2, p.z - p.vz / sp * Lz / 2, p.vx / sp, p.vy / sp, p.vz / sp, Lz, p.width * (0.5 + 0.5 * p.T), c, al, T_STREAK, 0, 0);
        }
        continue;
      }
      if (p.flare) { push(S, p.x, p.y, p.z, p.dx, p.dy, p.dz, p.len * (0.6 + 0.4 * a), p.width * a, p.color, a, T_STREAK, 0, 0); continue; }
      switch (p.t) {
        case T_STREAK: {
          if (p.slash) {
            if (p.life > p.max) break; // delayed
            const u = 1 - p.life / p.max, grow = Ease.outExpo(Math.min(1, u * 5));
            const x2 = lerp(p.x1, p.x2, grow), y2 = lerp(p.y1, p.y2, grow), z2 = lerp(p.z1, p.z2, grow);
            let dx = x2 - p.x1, dy = y2 - p.y1, dz = z2 - p.z1; const L = Math.hypot(dx, dy, dz) || 0.001; dx /= L; dy /= L; dz /= L;
            push(S, (p.x1 + x2) / 2, (p.y1 + y2) / 2, (p.z1 + z2) / 2, dx, dy, dz, L, p.width * (0.3 + a * 0.7), p.color, a, T_STREAK, 0, 0);
            push(S, (p.x1 + x2) / 2, (p.y1 + y2) / 2, (p.z1 + z2) / 2, dx, dy, dz, L * 1.02, p.width * 4 * a, p.color, a * 0.25, T_STREAK, 0, 0);
          } else {
            const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001;
            const L = Math.max(0.04, sp * p.len);
            push(S, p.x - p.vx / sp * L / 2, p.y - p.vy / sp * L / 2, p.z - p.vz / sp * L / 2, p.vx / sp, p.vy / sp, p.vz / sp, L, p.width * (0.4 + 0.6 * a), p.color, a, T_STREAK, 0, 0);
          }
          break;
        }
        case T_RING: case T_GROUND_RING: {
          const u = Ease[p.ease](1 - a);
          push(S, p.x, p.y, p.z, 0, 0, 0, lerp(p.r0, p.r1, u), 0, p.color, a, p.t, 0, p.thick * (0.4 + a * 0.6));
          break;
        }
        case T_STAR: { const s = p.r * (0.4 + 0.6 * Ease.outCubic(a)); push(S, p.x, p.y, p.z, 0, 0, 0, s, 0, p.color, a, T_STAR, p.rot, 0); break; }
        case T_CLOUD: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, p.seed, p.color, p.alpha * Math.min(1, a / 0.08) * (p.self ? 1 : 0.25 + 0.75 * this.lit), T_CLOUD, p.rot, 1 - a); break; // (a: life left; the shader takes its age)
        case T_EMBER: { const fl = 0.6 + 0.4 * Math.sin((Time.game + p.seed) * 20); push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, a * fl, T_EMBER, 0, 0); break; }
        case T_SOFT: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, (p.alpha || 0.3) * Math.min(1, a * 1.5) * (p.add ? 1 : 0.2 + 0.8 * this.lit), T_SOFT, 0, 0); break; // dust is lit, not a light
        case T_BLOB: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, Math.min(1, a * 2), T_BLOB, 0, 0); break;
        default: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, a, p.t, p.rot || 0, 0);
      }
    }
    for (const q of this.now) push(q.add ? A : N, q.x, q.y, q.z, q.dir ? q.dir[0] : 0, q.dir ? q.dir[1] : 0, q.dir ? q.dir[2] : 0, q.sx, q.sy, q.color, q.alpha, q.type, q.rot, q.thick);
    this.now.length = 0;
    for (const S of [A, N]) { S.g.instanceCount = S.n; for (const k in S.at) { S.at[k].needsUpdate = true; S.at[k].addUpdateRange ? (S.at[k].clearUpdateRanges(), S.at[k].addUpdateRange(0, S.n * S.at[k].itemSize)) : null; } }
    SM.count = sh; upInst(SM, sh);
    // ghosts
    const G = this.ghostMesh; let gi = 0;
    const up = _sup, dir = _sdir, mid = _smid;
    for (const g of this.ghosts) {
      for (const s of g.segs) {
        if (gi >= 1400) break;
        dir.subVectors(s[1], s[0]); const L = dir.length() || 0.001; dir.divideScalar(L);
        mid.addVectors(s[0], s[1]).multiplyScalar(0.5);
        q.setFromUnitVectors(up, dir);
        sc.set(s[2] * 0.8, L * 0.92, s[2] * 0.8);
        m4.compose(mid, q, sc); G.setMatrixAt(gi, m4);
        _c.copy(g.color).multiplyScalar(g.alpha); G.setColorAt(gi, _c); gi++;
      }
    }
    G.count = gi; upInst(G, gi);
  },
};

// (The object and body motion blur (CS-164) went on 2026-10-06, the user: "Whatever that blur implementation is, it's terrible remove
// it". It drew in-between copies of fast limbs and the blade; on the slim suits they read as translucent blocks and a second sword)


// blackbody-ish cooling ramp for weld sparks, in linear HDR (bloom does the rest)
const WELD_RAMP = [[0, 0, 0, 0], [0.12, 0.5, 0.07, 0.02], [0.3, 1.4, 0.35, 0.06], [0.55, 2.6, 1.1, 0.25], [0.8, 3, 2.2, 0.9], [1, 3.2, 3, 2.6]];
const _wc = [0, 0, 0];
function weldColor(T) {
  let i = 1; while (i < WELD_RAMP.length - 1 && T > WELD_RAMP[i][0]) i++;
  const a = WELD_RAMP[i - 1], b = WELD_RAMP[i], u = clamp01((T - a[0]) / (b[0] - a[0]));
  _wc[0] = a[1] + (b[1] - a[1]) * u; _wc[1] = a[2] + (b[2] - a[2]) * u; _wc[2] = a[3] + (b[3] - a[3]) * u;
  return _wc;
}

// random unit vector in a cone around dir (null = sphere)
function randomCone(dir, spread) {
  let x, y, z;
  do { x = crand(-1, 1); y = crand(-1, 1); z = crand(-1, 1); } while (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 0.01);
  const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
  if (!dir || spread >= Math.PI) return [x, y, z];
  // blend toward dir by spread
  const k = spread / Math.PI;
  let rx = dir[0] + x * k * 1.6, ry = dir[1] + y * k * 1.6, rz = dir[2] + z * k * 1.6;
  const L = Math.hypot(rx, ry, rz) || 1;
  return [rx / L, ry / L, rz / L];
}

// ─── marks on the world (decals) ─────────────────────────────────────────────
// The first step toward the user's idea (2026-09-29: "the attacks, dives all the mechanics, should effect the
// envoirnment"): flat marks that lie on the roof and stay a while: a splat (an alien's ichor, glowing, with droplets).
// One instanced draw, a ring buffer of 160. (The scorch went 2026-10-26: a blow's mark is the impact system's scar, js/impact.js.)
// Settings → Effects → Marks on the world scales how long they stay (0 is off).
const _decC = new THREE.Color();
const Decals = {
  cap: 160, i: 0, list: [], sys: null,
  init() {
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
    const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(this.cap * n), n).setUsage(THREE.DynamicDrawUsage);
    const at = { iPos: A(3), iCol: A(4), iMisc: A(4), iHeat: A(1) }; for (const k in at) g.setAttribute(k, at[k]);
    g.instanceCount = 0;
    const m = new THREE.MeshBasicMaterial({ visible: false }); // (a splat is the impact system's mark now, js/webgpu/scars.js: this ring keeps its buffers only)
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 0;
    R.fxGroup.add(mesh); this.sys = { mesh, g, at };
  },
  // kind: 'splat' (a 'scorch' asks for nothing now: the impact system's scar is the mark, CS-239); life in seconds (scaled by the setting)
  add(x, z, y, { size = 1, color = '#0a1a12', alpha = 0.9, kind = 'splat', life = 30, heat = 0, cool = 0.4 } = {}) {
    const k = Settings.get('decals'); if (!(k > 0)) return;
    if (kind === 'scorch') return;
    if(kind==='splat'&&y!==undefined&&size<=.4&&World.groundAt(x,z,y+.05)<y-.08&&Destruct.marks.wallShot(x,y,z,size))return;
    // on WebGPU a splat is the surface changed, not paint over it (2026-11-23): blood, red, is the impact system's stain (it spreads and dries);
    // anything else (what a broken prop leaves, a round in the ground) a scuff of that ground, its own matter broken (js/webgpu/scars.js)
    if (R.gpu && typeof Impact !== 'undefined') { const gy = y ?? World.groundAt(x, z, 50); if (!Number.isFinite(gy)) return; const c = _decC.set(color);
      if (c.r > 0.1 && c.r > c.g * 2.5) Impact.hit(Math.max(1, size * size * 8), 'disc', [x, gy, z], [0, 1], { blood: true, L: size * 0.5, dust: false, remote: true });
      else Impact.hit(Math.max(1.5, size * size * 5), 'point', [x, gy, z], [0, 1], { W: size * 0.3, dust: false, remote: true, cold: true });
      return; }
    if (!this.sys) this.init();
    const gy = y ?? World.groundAt(x, z, 50); if (!Number.isFinite(gy)) return;
    const d = { x, y: gy + 0.015, z, size, rot: crand(0, TAU), kind: 0, seed: Math.random() * 10, col: new THREE.Color(color), alpha, life: life * k, t: 0, heat, cool, grow: 0.12 };
    if (this.list.length < this.cap) this.list.push(d); else { this.list[this.i] = d; this.i = (this.i + 1) % this.cap; }
  },
  update(dt) {
    if (!this.sys) return;
    const { at, g } = this.sys; let n = 0;
    for (let j = 0; j < this.list.length; j++) {
      const d = this.list[j]; d.t += dt; if (d.t > d.life) continue;
      d.heat = Math.max(0, d.heat - d.cool * dt);
      const s = d.size * (d.t < d.grow ? Ease.outCubic(d.t / d.grow) : 1), fade = Math.min(1, (d.life - d.t) / 3);
      at.iPos.setXYZ(n, d.x, d.y, d.z); at.iCol.setXYZW(n, d.col.r, d.col.g, d.col.b, d.alpha * fade); at.iMisc.setXYZW(n, s, d.rot, d.kind, d.seed); at.iHeat.setX(n, d.heat);
      n++;
    }
    if (n < this.list.length) { this.list = this.list.filter((d) => d.t <= d.life); if (this.i >= this.list.length) this.i = 0; } // (only when one ran out: no new list a frame)
    g.instanceCount = n; for (const k in at) upAttr(at[k], n); // the live part only (CS-139)
  },
  clear() { this.list.length = 0; this.i = 0; if (this.sys) this.sys.g.instanceCount = 0; },
};
