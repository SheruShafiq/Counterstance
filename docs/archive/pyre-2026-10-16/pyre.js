// ─── Counterstance 3D · the Pyre: a pillar of fire built in layers ────────────
// Clyde's top shotgun (CS-222; the user, 2026-10-16: "make him a new shotgun as one of this levels that is strong enough to need fx
// work of this level"). Its shell plants where it lands and a pillar erupts there, built the way geodraws' beam is (RESEARCH,
// "geodraws' beam breakdown", dev/refs/fx/geodraws/): one named layer on another, and half of them DARK, so the light reads
// because something eats it. In order: the beam (a white-hot core, streaks running up, dark cuts through it); the dark base (black
// flames licking up its foot); the speedlines and diamonds (streaks and stars riding up); the spiral base (hard petals round the
// foot); the ribbons (dark bands winding up, a hot edge on each); the spikes (a jagged scorch on the ground, shards thrown); the soft
// smoke (a low red haze); the sparkles. The clip's timing too: a needle of light first, then the eruption, a second of it, a
// collapse back to the needle, smoke. Visuals are FX.pyre (sent to a partner like any effect); the damage is Pyre.erupt's, the
// shooter's machine only. Settings → Pyre detail: 0 is the beam and its dark base alone (the phone's), 1 every layer.
'use strict';

const PYRE = { NEEDLE: 0.14, OPEN: 0.08, HOLD: 0.85, OUT: 0.3, H: 60, POOL: 4, TICK: 0.16 };
const PYRE_COL = { core: [1.25, 1.05, 0.85], mid: [0.75, 0.13, 0.03], edge: [0.32, 0.01, 0.03], dark: [0.035, 0.003, 0.008], rim: [1.0, 0.09, 0.04] }; // (linear; only the core's middle blooms: the first pass at 2.4 was a white column, every dark layer lost in the glow)

const PyreShader = {
  vert: /* glsl */`
    varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  // value noise that wraps round the cylinder (period: the cells across u = 1, so there's no seam)
  noise: /* glsl */`
    float ph(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnp(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per);
      return mix(mix(ph(vec2(x0, i.y)), ph(vec2(x1, i.y)), f.x), mix(ph(vec2(x0, i.y + 1.0)), ph(vec2(x1, i.y + 1.0)), f.x), f.y); }`,
  uni: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uT, uA, uH, uSeed, uI, uGrow, uBase, uIn; uniform vec3 uCore, uMid, uEdge, uDark, uRim;',
};
// 1 · the beam: brightest where it faces you, pink-red at its edges, streaks running up, a few dark cuts through it
PyreShader.beam = PyreShader.uni + PyreShader.noise + /* glsl */`
  void main(){
    float hb = vUv.y * uH, f = max(0.0, dot(normalize(vN.xz), normalize(vV.xz)));
    float s1 = vnp(vec2(vUv.x * 36.0, hb * 0.16 - uT * 7.0 + uSeed), 36.0), s2 = vnp(vec2(vUv.x * 90.0, hb * 0.06 - uT * 11.0), 90.0);
    float streak = smoothstep(0.45, 0.85, s1) * 0.7 + smoothstep(0.6, 0.95, s2) * 0.5;
    vec3 col = mix(uEdge, uMid, smoothstep(0.05, 0.55, f)); col = mix(col, uCore, smoothstep(0.88, 0.99, f) * 0.9 + streak * 0.2 * f); // (a thin hot line down its middle: the bloom's threshold is 0.86, a wide core haloed the whole pillar)
    float cut = smoothstep(0.74, 0.9, vnp(vec2(vUv.x * 20.0, hb * 0.05 - uT * 5.0 + 3.0), 20.0)); col *= 1.0 - cut * 0.8;
    gl_FragColor = vec4(col * uI * uA * (1.0 - smoothstep(0.5, 1.0, vUv.y)), 1.0);
  }`;
// 2 · the dark base: black flames up its foot, a thin hot rim on each tongue (hard edges: shapes, not haze)
PyreShader.base = PyreShader.uni + PyreShader.noise + /* glsl */`
  void main(){
    float hb = vUv.y * uH, n = vnp(vec2(vUv.x * 14.0, hb * 0.7 - uT * 2.6 + uSeed), 14.0) * 0.65 + vnp(vec2(vUv.x * 31.0, hb * 1.3 - uT * 4.0), 31.0) * 0.35;
    float m = n - hb / uBase; if (m < 0.0) discard;
    gl_FragColor = vec4(mix(uDark, uRim * 1.8, 1.0 - smoothstep(0.0, 0.05, m)), uA * 0.96);
  }`;
// 3 · the ribbons: two dark bands winding up, broken, a hot edge on each; wide at the foot, thin above, gone by mid-height
PyreShader.ribbon = PyreShader.uni + PyreShader.noise + /* glsl */`
  void main(){
    float hb = vUv.y * uH, w = mix(0.3, 0.1, smoothstep(0.0, 16.0, hb)), a = fract(vUv.x * 2.0 + hb * 0.075 - uT * 0.7 + uSeed);
    float top = 1.0 - smoothstep(0.3, 0.6, vUv.y); if (a > w || top < 0.02) discard;
    if (vnp(vec2(hb * 0.35 - uT * 4.0, vUv.x * 6.0), 6.0) < 0.22) discard;
    gl_FragColor = vec4(mix(uDark, uRim * 2.2, smoothstep(w * 0.65, w, a)), uA * top);
  }`;
// 4 · the spiral base: a crown of hard petals leaning round the foot, each a different height, hot along its edges
PyreShader.petal = PyreShader.uni + PyreShader.noise + /* glsl */`
  void main(){
    float N = 9.0, x = vUv.x * N + vUv.y * 0.9 - uT * 0.6, id = mod(floor(x), N), a = fract(x);
    float y = vUv.y / ((0.45 + 0.55 * ph(vec2(id + uSeed, 3.0))) * max(uGrow, 0.001)), hw = 0.42 * (1.0 - y), c = abs(a - 0.5 - 0.15 * y * y);
    if (y > 1.0 || c > hw) discard;
    gl_FragColor = vec4(mix(uDark, uRim * 2.0, 1.0 - smoothstep(0.0, 0.07, hw - c)), uA);
  }`;
// 5 · the spikes: a jagged scorch on the ground (sixteen spikes, each its own reach), hot where it meets the beam
PyreShader.scorch = PyreShader.uni + PyreShader.noise + /* glsl */`
  void main(){
    vec2 p = (vUv - 0.5) * 2.0; float r = length(p), x = (atan(p.y, p.x) / 6.28318 + 0.5) * 16.0, id = mod(floor(x), 16.0), tri = 1.0 - abs(fract(x) - 0.5) * 2.0;
    float L = uIn + (0.35 + 0.65 * ph(vec2(id + uSeed, 7.0))) * (1.0 - uIn) * uGrow, rad = uIn * 1.05 + (L - uIn) * pow(tri, 2.5);
    float body = 1.0 - smoothstep(rad - 0.01, rad, r); if (body < 0.01) discard;
    gl_FragColor = vec4(mix(uDark, uRim * 1.3, (1.0 - smoothstep(uIn, uIn + 0.12, r)) * 0.8 * uI), body * uA * 0.92);
  }`;

const pyreQuiet = (f) => { const N = typeof Net !== 'undefined' ? Net : null; if (N) N.depth++; try { f(); } finally { if (N) N.depth--; } }; // (each machine draws its own pillar: its per-frame light and sounds aren't sent)
const Pyre = {
  pool: [], live: [], hits: [],
  geo: null,
  mat(frag, add, side = THREE.FrontSide) {
    const v3 = (c) => new THREE.Vector3(c[0], c[1], c[2]);
    return new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uH: { value: PYRE.H }, uSeed: { value: 0 }, uI: { value: 1 }, uGrow: { value: 0 }, uBase: { value: 3.5 }, uIn: { value: 0.25 },
        uCore: { value: v3(PYRE_COL.core) }, uMid: { value: v3(PYRE_COL.mid) }, uEdge: { value: v3(PYRE_COL.edge) }, uDark: { value: v3(PYRE_COL.dark) }, uRim: { value: v3(PYRE_COL.rim) } },
      vertexShader: PyreShader.vert, fragmentShader: frag, transparent: true, depthWrite: false, side, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
    });
  },
  make() {
    if (!this.geo) {
      const cyl = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); cyl.translate(0, 0.5, 0);
      const cone = new THREE.CylinderGeometry(2.1, 0.95, 1, 40, 1, true); cone.translate(0, 0.5, 0);
      const disc = new THREE.PlaneGeometry(1, 1); disc.rotateX(-Math.PI / 2);
      this.geo = { cyl, cone, disc };
    }
    const G = this.geo, g = new THREE.Group(), M = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; g.add(m); return m; };
    const o = { g, scorch: M(G.disc, this.mat(PyreShader.scorch, false), 1), beam: M(G.cyl, this.mat(PyreShader.beam, true), 3), base: M(G.cyl, this.mat(PyreShader.base, false), 4),
      ribbon: M(G.cyl, this.mat(PyreShader.ribbon, false), 5), petal: M(G.cone, this.mat(PyreShader.petal, false, THREE.DoubleSide), 6) };
    o.scorch.material.polygonOffset = true; o.scorch.material.polygonOffsetFactor = -2; g.visible = false; R.fxGroup.add(g); return o;
  },
  // the look: a pillar at (x, y, z) (y the ground), k its size (1 a shell, up to 3 for a loaded blast)
  show(x, y, z, k = 1) {
    let o = this.pool.find((q) => !q.on); if (!o) { if (this.pool.length < PYRE.POOL) this.pool.push(o = this.make()); else o = this.live.shift(); }
    o.on = true; o.t = 0; o.x = x; o.y = y; o.z = z; o.k = Math.max(1, Math.min(3, k)); o.R = 0.9 + 0.45 * o.k; o.erupted = false; o.seed = crand(0, 50); o.hold = PYRE.HOLD * (0.85 + 0.15 * o.k);
    o.g.position.set(x, y, z); o.g.visible = true; for (const m of o.g.children) m.material.uniforms.uSeed.value = o.seed;
    this.live = this.live.filter((q) => q !== o); this.live.push(o);
    Sound.say('pyreNeedle', { pan: panOf(x, z) });
  },
  // the damage (the shooter's machine): the eruption throws everyone in it up into it; it keeps them there while it burns
  erupt(P, x, y, z, k = 1, brk = false) { FX.pyre(x, y, z, k); this.hits.push({ P, x, y, z, k: Math.max(1, Math.min(3, k)), brk, t: 0, tick: 0, done: false }); },
  update(dt, dtReal) {
    const det = Settings.get('pyreFx');
    for (const h of this.hits) {
      h.t += dt; const R = 0.9 + 0.45 * h.k, end = PYRE.NEEDLE + PYRE.HOLD * (0.85 + 0.15 * h.k);
      if (!h.done && h.t >= PYRE.NEEDLE) { h.done = true; this.burstHit(h, R); }
      if (h.done && h.t < end && (h.tick -= dt) <= 0) { h.tick = PYRE.TICK; this.burnHit(h, R); }
    }
    this.hits = this.hits.filter((h) => h.t < PYRE.NEEDLE + PYRE.HOLD * 1.3);
    for (const o of this.live) this.step(o, dt, det);
    this.live = this.live.filter((o) => o.on);
  },
  burstHit(h, R) {
    const { P, x, y, z, k, brk } = h;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || e.remote) continue; const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d > R * 1.6 + e.r || e.y > y + 30 || e.y < y - 2) continue;
      const L = d || 1; e.heavyAt = P.time;
      e.takeHit({ dmg: (30 + 15 * k) * (brk ? 1.4 : 1), dir: [dx / L, dz / L], power: 2.6, kind: 'blast', gun: true, breakGuard: true, throw: [dx / L * 2, 13 + 2 * k, dz / L * 2] });
    }
    Breakables.blast(x, y + 1, z, R * 1.8, 4); Destruct.hit(x, y, z, R, 5);
    const dd = Math.hypot(x - P.x, z - P.z); Cam.addTrauma(Math.max(0.15, 0.65 - dd * 0.02)); Time.freeze(0.04);
  },
  burnHit(h, R) { // inside it, held up in it: a little each tick, pulled toward its middle
    const { P, x, y, z, k } = h;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn' || e.remote) continue; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > R * 1.15 + e.r || e.y > y + 30 || e.y < y - 2) continue;
      const L = d || 1; e.heavyAt = P.time; e.takeHit({ dmg: 4 + 2 * k, dir: [-dx / L, -dz / L], power: 0.5, kind: 'shot', gun: true, throw: [dx / L * 1.2, 6.5, dz / L * 1.2] });
    }
  },
  // one pillar's frame: the needle, the eruption, the hold, the collapse back to the needle, the smoke
  step(o, dt, det) {
    o.t += dt; const t = o.t, a = t - PYRE.NEEDLE, R = o.R, x = o.x, y = o.y, z = o.z, end = o.hold + PYRE.OUT, U = (m) => m.material.uniforms;
    for (const m of o.g.children) U(m).uT.value = t;
    if (a < 0) { // the needle: a thread of white light to the sky, the ground under it lit
      o.beam.visible = true; o.beam.scale.set(0.05, PYRE.H, 0.05); U(o.beam).uA.value = 1; U(o.beam).uI.value = 1.6;
      o.base.visible = o.ribbon.visible = o.petal.visible = o.scorch.visible = false; pyreQuiet(() => FX.keyLight(x, y + 0.5, z, 0.9, '#ff7a3a')); return;
    }
    if (!o.erupted) { o.erupted = true; this.burst(o, det); }
    if (a > end + 1.4) { o.on = false; o.g.visible = false; return; }
    const open = Ease.outBack(clamp01(a / PYRE.OPEN)), out = clamp01((a - o.hold) / PYRE.OUT), shut = Ease.inCubic(out);
    const r = Math.max(0.05, R * open * (1 - shut) + 0.05 * shut), alive = a < end, grow = clamp01(a / 0.18) * (1 - Ease.inCubic(out));
    o.beam.visible = alive; o.beam.scale.set(r, PYRE.H, r); U(o.beam).uA.value = 1; U(o.beam).uI.value = 0.85 + 0.5 * shut;
    const full = det > 0.5;
    o.base.visible = alive; o.base.scale.set(r * 1.03, PYRE.H, r * 1.03); U(o.base).uA.value = 1 - out; U(o.base).uBase.value = 4.5 + 1.2 * o.k;
    o.ribbon.visible = alive && full; o.ribbon.scale.set(r * 1.14, PYRE.H, r * 1.14); U(o.ribbon).uA.value = 1 - out;
    o.petal.visible = alive && full; o.petal.scale.set(R, 2.2 + 0.4 * o.k, R); U(o.petal).uGrow.value = grow; U(o.petal).uA.value = 1 - out;
    const sf = clamp01((a - end) / 1.4); o.scorch.visible = full; o.scorch.scale.set(R * 8, 1, R * 8); o.scorch.position.y = 0.03;
    U(o.scorch).uGrow.value = clamp01(a / 0.12); U(o.scorch).uA.value = 1 - sf; U(o.scorch).uI.value = 1 - out;
    if (alive) {
      pyreQuiet(() => FX.keyLight(x, y + 1.5, z, (0.8 + 0.2 * o.k) * (1 - out), '#ff5a2a'));
      if (full) {
        const n = dt * 60; // the speedlines and diamonds: running up its face; sparkles off it; the haze at its foot
        if (cchance(0.7 * n)) { const ang = crand(0, TAU); FX.p({ t: T_STREAK, spark: true, x: x + Math.cos(ang) * r * 1.02, y: y + crand(0.5, 6), z: z + Math.sin(ang) * r * 1.02, vx: 0, vy: crand(22, 36), vz: 0, life: 0.25, max: 0.25, color: [2.2, 1.6, 1.2], width: 0.025, drag: 0, grav: 0, len: 0.07, add: true }); }
        if (cchance(0.18 * n)) { const ang = crand(0, TAU); FX.p({ t: T_STAR, x: x + Math.cos(ang) * r * 1.05, y: y + crand(1, 7), z: z + Math.sin(ang) * r * 1.05, vx: 0, vy: crand(4, 8), vz: 0, grav: 0, drag: 0, r: crand(0.12, 0.22), color: [2.4, 2.0, 1.6], life: 0.35, max: 0.35, rot: 0, add: true }); }
        if (cchance(0.35 * n)) { const ang = crand(0, TAU), s = crand(3, 9); FX.p({ t: T_STREAK, spark: true, x: x + Math.cos(ang) * r, y: y + crand(0.2, 2.5), z: z + Math.sin(ang) * r, vx: Math.cos(ang) * s, vy: crand(2, 7), vz: Math.sin(ang) * s, life: crand(0.3, 0.6), max: 0.6, color: cpick(['#ff3a2a', '#ffb070', '#ffffff']), width: 0.02, drag: 2, grav: 9, len: 0.03, add: true }); }
        if (cchance(0.12 * n)) { const ang = crand(0, TAU), rr = r * crand(1, 1.8); FX.p({ t: T_SOFT, x: x + Math.cos(ang) * rr, y: y + 0.2, z: z + Math.sin(ang) * rr, vx: Math.cos(ang) * 0.6, vy: crand(0.3, 1), vz: Math.sin(ang) * 0.6, r: crand(0.8, 1.5) * R, grow: 0.6, life: 1.2, max: 1.2, color: '#c0102a', alpha: 0.1, drag: 0.5, add: true }); }
      }
    }
  },
  // the eruption's moment: the scorch's shards, sparkles, smoke, the flash; the black-on-white frame for a big one
  burst(o, det) {
    const { x, y, z, R, k } = o; pyreQuiet(() => Sound.say('pyreErupt', { pan: panOf(x, z), k }));
    FX.p({ t: T_GLOW, x, y: y + 1, z, r: R * 2, color: [1.4, 0.5, 0.2], life: 0.1, max: 0.12, add: true });
    FX.p({ t: T_GROUND_RING, x, y: y + 0.05, z, r0: R, r1: R * 5, r: R, color: '#ff3a2a', life: 0.35, max: 0.35, thick: 0.08, ease: 'outCubic', add: true });
    if (k >= 2) FX.impactFrame(x, y + 1, z, { dur: 0.05, mode: 'release', color: '#ff7a3a' });
    FX.screenFlash(0.25, '#ffb070');
    if (det <= 0.5) return;
    for (let i = 0; i < 22; i++) { const ang = crand(0, TAU), s = crand(5, 13); FX.p({ shard: true, x: x + Math.cos(ang) * R, y: y + 0.2, z: z + Math.sin(ang) * R, vx: Math.cos(ang) * s, vy: crand(4, 11), vz: Math.sin(ang) * s, size: crand(0.08, 0.2), color: cpick(['#1a0206', '#3a0610', '#5a0a14']), life: 1.4, max: 1.4, grav: 22, rx: crand(0, TAU), ry: crand(0, TAU), vr: crand(-12, 12) }); }
    for (let i = 0; i < 40; i++) { const ang = crand(0, TAU), s = crand(6, 18); FX.p({ t: T_STREAK, spark: true, x, y: y + crand(0.3, 2), z, vx: Math.cos(ang) * s, vy: crand(2, 10), vz: Math.sin(ang) * s, life: crand(0.2, 0.6), max: 0.6, color: cpick(['#ffffff', '#ffb070', '#ff3a2a']), width: crand(0.02, 0.04), drag: 3, grav: 12, len: 0.035, add: true }); }
    for (let i = 0; i < 10; i++) { const ang = crand(0, TAU), rr = R * crand(1, 2.2); FX.p({ t: T_SOFT, x: x + Math.cos(ang) * rr, y: y + 0.3, z: z + Math.sin(ang) * rr, vx: Math.cos(ang) * 2, vy: crand(0.4, 1.4), vz: Math.sin(ang) * 2, r: R * crand(1, 1.8), grow: 0.9, life: 2.2, max: 2.2, color: '#14040a', alpha: 0.5, drag: 0.6, add: false }); }
  },
  reset() { for (const o of this.pool) { o.on = false; o.g.visible = false; } this.live.length = 0; this.hits.length = 0; },
};
FX.pyre = function (x, y, z, k = 1) { Pyre.show(x, y, z, k); };
