// ─── Counterstance 3D · particles & screen effects ──────────────────────────
// One instanced quad engine draws every particle type. Each quad is either a
// camera-facing billboard, a streak stretched along a world direction (sparks,
// slash lines), or a flat ring lying on the ground. Types are shaped in the
// fragment shader, so there are no textures.
'use strict';

const T_GLOW = 0, T_STAR = 1, T_SOFT = 2, T_BLOB = 3, T_RING = 4, T_GROUND_RING = 5, T_STREAK = 6, T_EMBER = 7;

const QuadShader = {
  vertexShader: /* glsl */`
    attribute vec3 iPos; attribute vec3 iDir; attribute vec2 iSize; attribute vec4 iCol; attribute vec3 iMisc;
    varying vec2 vUv; varying vec4 vCol; varying float vType; varying float vThick;
    #include <fog_pars_vertex>
    void main(){
      vUv = uv; vCol = iCol; vType = iMisc.x; vThick = iMisc.z;
      vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 wp;
      vec2 p = position.xy; // -0.5..0.5
      if (iMisc.x > 4.5 && iMisc.x < 5.5) { // ground ring: flat on XZ
        wp = iPos + vec3(p.x, 0.0, p.y) * iSize.x * 2.0;
      } else if (dot(iDir, iDir) > 0.0001) { // streak along a direction
        vec3 toCam = normalize(cameraPosition - iPos);
        vec3 side = normalize(cross(iDir, toCam));
        wp = iPos + iDir * (p.x * iSize.x) + side * (p.y * iSize.y);
      } else { // billboard, rotated
        float c = cos(iMisc.y), s = sin(iMisc.y);
        vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y) * iSize.x * 2.0;
        wp = iPos + camR * q.x + camU * q.y;
      }
      vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vUv; varying vec4 vCol; varying float vType; varying float vThick;
    #include <fog_pars_fragment>
    void main(){
      vec2 c = vUv - 0.5; float r = length(c) * 2.0; float a = 0.0;
      int t = int(vType + 0.5);
      if (t == 0) a = exp(-r * r * 5.0) + 0.6 * exp(-r * r * 40.0);
      else if (t == 1) { float x = abs(c.x) * 2.0, y = abs(c.y) * 2.0; a = max(exp(-y * 90.0) * (1.0 - x), exp(-x * 90.0) * (1.0 - y)) + exp(-r * r * 60.0); }
      else if (t == 2) a = smoothstep(1.0, 0.0, r) * 0.8;
      else if (t == 3) a = smoothstep(1.0, 0.7, r);
      else if (t == 4 || t == 5) { float th = max(vThick, 0.02); a = smoothstep(th, 0.0, abs(r - (1.0 - th))) * step(r, 1.0); }
      else if (t == 6) { float along = 1.0 - abs(c.x) * 2.0; float across = abs(c.y) * 2.0; a = smoothstep(1.0, 0.0, across) * pow(max(along, 0.0), 0.6) ; a += smoothstep(0.35, 0.0, across) * along; }
      else a = exp(-r * r * 8.0);
      if (a < 0.003) discard;
      gl_FragColor = vec4(vCol.rgb * (t == 6 ? 1.6 : 1.0), vCol.a * a);
      #include <fog_fragment>
    }`,
};

function makeQuadSystem(cap, blending) {
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n).setUsage(THREE.DynamicDrawUsage);
  const at = { iPos: A(3), iDir: A(3), iSize: A(2), iCol: A(4), iMisc: A(3) };
  for (const k in at) g.setAttribute(k, at[k]);
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), vertexShader: QuadShader.vertexShader, fragmentShader: QuadShader.fragmentShader,
    transparent: true, depthWrite: false, blending, fog: true, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, g, at, cap, n: 0 };
}

const _c = new THREE.Color();
const FX = {
  list: [],       // particles
  ghosts: [],
  texts: [],      // HUD world texts
  kanjis: [],
  add_: null, norm_: null, shardMesh: null, ghostMesh: null,
  shaftA: 0, shaft: null,
  flash: 0, flashColor: '#ffffff', redFlash: 0, chroma: 0, gForce: 0, flood: 0, floodCol: '#b0101e', whipA: 0, whipDir: [1, 0], impactQ: [], lastColorFrame: -9,
  impact: null, split: null, shock: null, skyTear: 0, line: null,
  speedLines: 0, speedCenter: [0, 0, 0], blur: 0, blurCenter: [0, 0, 0],
  // lights out: FX.lit is how much of the world's light is on (1 = all of it)
  lit: 1, dark: 0, darkFloor: 0.035, darkFade: 0.3,
  sparkPos: new V3(), sparkI: 0,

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
  reset() { Decals.clear(); this.list.length = 0; this.ghosts.length = 0; this.texts.length = 0; this.kanjis.length = 0; this.flash = 0; this.redFlash = 0; this.impact = null; this.line = null; this.split = null; this.shock = null; this.skyTear = 0; this.speedLines = 0; this.arcs.length = 0; this.blur = 0; this.chroma = 0; this.dark = 0; this.lit = 1; this.sparkI = 0; LightRig.flashI = 0; },

  // ── emitters ────────────────────────────────────────────────────────────
  p(o) { this.list.push(o); return o; },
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
  spark(x, y, z, vx, vy, vz, { color = '#fff', life = 0.35, width = 0.03, drag = 3, grav = 12, len = 0.04, add = true } = {}) {
    return this.p({ t: T_STREAK, x, y, z, vx, vy, vz, life, max: life, color, width, drag, grav, len, add, spark: true });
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
  },
  // Snap the world's light off; it comes back over the last `darkFade` seconds
  // of `sec`. Another parry while it is still dark keeps it dark, so a barrage
  // is fought in the dark, lit by nothing but its own sparks.
  blackout(sec = 0.4) { this.dark = Math.max(this.dark, sec); },
  glow(x, y, z, r, color, life = 0.2, { grow = 0 } = {}) { return this.p({ t: T_GLOW, x, y, z, r, color, life, max: life, grow, add: true }); },
  star(x, y, z, size, { color = '#fff', life = 0.2, rot = 0 } = {}) { return this.p({ t: T_STAR, x, y, z, r: size, color, life, max: life, rot, add: true }); },
  ring(x, y, z, r0, r1, { color = '#fff', life = 0.35, thick = 0.06, ground = false, ease = 'outCubic', add = true } = {}) {
    return this.p({ t: ground ? T_GROUND_RING : T_RING, x, y, z, r0, r1, r: r0, color, life, max: life, thick, ease, add });
  },
  dust(x, y, z, n, { dir = [0, 0], speed = 2, color = '#a08c96', size = [0.25, 0.6], life = [0.4, 0.9], up = 0.8 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = crand(0, TAU);
      this.p({ t: T_SOFT, x: x + crand(-0.15, 0.15), y: y + crand(0, 0.1), z: z + crand(-0.15, 0.15), vx: dir[0] * speed * crand(0.3, 1) + Math.cos(a) * crand(0, 0.8), vy: crand(0, up), vz: dir[1] * speed * crand(0.3, 1) + Math.sin(a) * crand(0, 0.8), r: crand(size[0], size[1]), grow: 0.8, life: 0, max: 0, color, alpha: 0.35, drag: 3, add: false });
      const q = this.list[this.list.length - 1]; q.life = q.max = crand(life[0], life[1]);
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
  chips(x, y, z, { dir = [0, 1, 0], n = 6, speed = [3, 8], spread = 0.7, size = [0.03, 0.09], hot = 0.1, streak = 0.5 } = {}) {
    n = Math.round(n * Math.min(1.5, Settings.get('decals') + 0.25)); if (n <= 0) return;
    const L = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = [dir[0] / L, dir[1] / L, dir[2] / L];
    for (let i = 0; i < n; i++) {
      const sp = crand(speed[0], speed[1]), vx = (d[0] + crand(-spread, spread)) * sp, vy = (d[1] + crand(0, spread)) * sp + 1, vz = (d[2] + crand(-spread, spread)) * sp;
      this.shard(x + crand(-0.15, 0.15), y + 0.05, z + crand(-0.15, 0.15), vx, vy, vz, { size: crand(size[0], size[1]), color: cpick(['#9a90a4', '#b8aec0', '#7e7488', '#8a8094']), life: crand(0.9, 1.6), grav: 22 });
      if (cchance(streak)) this.spark(x, y + 0.05, z, vx, vy, vz, { color: cchance(hot) ? '#ffb070' : '#d8d0e0', life: crand(0.2, 0.45), grav: 22, drag: 0, len: 0.06, width: 0.02 });
    }
  },
  shard(x, y, z, vx, vy, vz, { size = 0.12, color = '#2a2230', life = 1.4, grav = 20 } = {}) {
    return this.p({ shard: true, x, y, z, vx, vy, vz, size, color, life, max: life, grav, rx: crand(0, TAU), ry: crand(0, TAU), vr: crand(-12, 12) });
  },
  // a slash hanging in space: grows from p1 toward p2, then fades
  slashLine(x1, y1, z1, x2, y2, z2, { color = '#fff', width = 0.06, life = 0.3, delay = 0 } = {}) {
    return this.p({ t: T_STREAK, slash: true, x1, y1, z1, x2, y2, z2, color, width, life: life + delay, max: life, delay, add: true });
  },
  text(x, y, z, str, opts = {}) { return HUD.worldText(x, y, z, str, opts); },
  // A verb (GUARDED, OPEN, READ...): the story shows each only its first three times a session, and never with hints off;
  // after that the pose, the rim and the sound carry it (the user worried the game was getting too arcade for its story)
  word(key, x, y, z, str, opts = {}) {
    if (Game.mode === 'story') { this.wordN = this.wordN || {}; if (!Settings.get('hints') || (this.wordN[key] = (this.wordN[key] || 0) + 1) > 3) return null; }
    return this.text(x, y, z, str, opts);
  },
  kanji(x, y, z, ch, opts = {}) { HUD.worldKanji(x, y, z, ch, opts); },
  keyLight(x, y, z, i, color = '#8ff4ff') {
    if (i >= LightRig.flashI) { LightRig.flashPos.set(x, y, z); LightRig.flashColor.set(color); }
    LightRig.flashI = Math.max(LightRig.flashI, i);
  },
  screenFlash(a, color = '#ffffff') { a *= Settings.get('flashes'); if (a <= 0) return; this.flash = Math.max(this.flash, a); this.flashColor = color; },
  impactFrame(x, y, z, { dur = 0.06, mode = 'parry', color = COL.cyan, ang = crand(-0.6, 0.6), chain = false, style = 'burst' } = {}) { // style: burst (radial, the parry's) · cut · drop · ring
    if (!Settings.get('inkFrames')) return;
    if (mode === 'black' && (Settings.get('flashes') < 0.5 || this.dark <= 0)) return; // a black card only drops an already dark world to black, so it's never a flash of its own
    if (mode === 'color') { if (Settings.get('flashes') < 0.5 || Time.real - this.lastColorFrame < 0.34) return; this.lastColorFrame = Time.real; } // a solid-colour frame: never more than ~3 a second, and none with flashes turned down
    const f = { x, y, z, t: 0, dur, mode, color, seed: Math.random() * 100, ang, style: { burst: 0, cut: 1, drop: 2, ring: 3 }[style] || 0 };
    if (chain && this.impact) { if (this.impactQ.length < 3) this.impactQ.push(f); return; } // a sequence: colour flash, then ink
    this.impact = f;
  },
  // Light shafts from a point (heavy parries, a Counter's peak): beams through the rain for ~0.7 s. Settings → Light shafts.
  // a line of light across the whole frame through a world point (the Kagura strike, RESEARCH "A second look"); screen-only, never sent
  horizon(x, y, z, dur = 0.9) { this.line = { x, y, z, t: 0, dur }; },
  shafts(x, y, z, a = 1, color = '#fff2dc') { a *= Settings.get('shafts'); if (a <= this.shaftA) return; this.shaftA = Math.min(1.4, a); this.shaft = { x, y, z, color }; },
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
  crescent(c, u, v, r, a, { w = 0.5, life = 0.32, sweep = 0.06, rim = '#ff1e14', edge = '#ffb070', core = '#fff4e0', alpha = 1 } = {}) {
    alpha *= Settings.get('motionFx') > 0 ? 1 : 0.6; if (this.arcs.length > 12) this.arcs.shift();
    this.arcs.push({ c: [...c], u: [...u], v: [...v], r, a, w, life, max: life, sweep, rim, edge, core, alpha, t: 0 });
  },
  drawArcs() {
    const n = 26, pt = (C, k, ang, rr) => [C.c[0] + (C.u[0] * Math.cos(ang) + C.v[0] * Math.sin(ang)) * rr, C.c[1] + (C.u[1] * Math.cos(ang) + C.v[1] * Math.sin(ang)) * rr, C.c[2] + (C.u[2] * Math.cos(ang) + C.v[2] * Math.sin(ang)) * rr];
    for (const C of this.arcs) {
      const grow = clamp01(C.t / C.sweep), fade = clamp01((C.life) / (C.max - C.sweep || 1)), A = C.alpha * Math.min(1, fade * 1.4), end = C.a * grow;
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n; if (u1 * C.a > end + 1e-4) break;
        const w = C.w * Math.sin(Math.PI * (u0 + u1) / 2) * (0.35 + 0.65 * fade); // a crescent: fat in the middle, to points at its ends; it thins as it goes
        const lead = (u1 * C.a) > end - C.a * 0.2; // the newest fifth burns white
        const o = 0.6 / n, a0 = (u0 - o) * C.a, a1 = (u1 + o) * C.a; // each piece overlaps its neighbours (a streak tapers at its ends: without this the arc reads as beads)
        const p0 = pt(C, 0, a0, C.r), p1 = pt(C, 0, a1, C.r), q0 = pt(C, 0, a0, C.r - w * 0.3), q1 = pt(C, 0, a1, C.r - w * 0.3);
        this.beamQuad(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], w, C.rim, 0.55 * A);
        this.beamQuad(q0[0], q0[1], q0[2], q1[0], q1[1], q1[2], w * 0.35, C.edge, 0.55 * A);
        if (lead || grow < 1) this.beamQuad(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], w * 0.14, C.core, A);
      }
    }
  },
  shockwave(x, y, z, strength = 1, speed = 1.4) { this.shock = { x, y, z, r: 0, a: strength, speed }; },
  ghost(ent, color, alpha = 0.5, life = 0.25) {
    if (!ent.fig || !ent.fig.segs) return;
    this.ghosts.push({ segs: ent.fig.segs.map((s) => [s[0].clone(), s[1].clone(), s[2]]), color: new THREE.Color(color), a0: alpha, alpha, life, max: life });
    if (this.ghosts.length > 60) this.ghosts.shift();
  },

  // ── simulation ──────────────────────────────────────────────────────────
  update(dt, dtReal = 0) {
    const L = this.list;
    let heat = 0, hx = 0, hy = 0, hz = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life -= dt;
      if (p.weld) p.T -= p.cool * dt;
      if (p.life <= 0 || (p.weld && p.T <= 0)) { L[i] = L[L.length - 1]; L.pop(); continue; }
      if (p.weld) {
        if (!p.rest) this.weldStep(p, dt);
        const w = p.T * p.T; heat += w; hx += p.x * w; hy += p.y * w; hz += p.z * w;
        continue;
      }
      if (p.vx !== undefined) {
        if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
        if (p.grav) p.vy -= p.grav * dt;
        if (p.ember) { p.vx += Math.sin((Time.game + p.seed) * 3) * 0.6 * dt + World.wind * 0.02 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.floor || p.shard) { const gy = World.groundAt(p.x, p.z, p.y + 0.3); if (p.y < gy) { p.y = gy + 0.01; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; if (p.vr) p.vr *= 0.5; if (p.floor) { p.vx = p.vz = p.vy = 0; p.grav = 0; } } }
        if (p.shard) { p.rx += p.vr * dt; p.ry += p.vr * 0.7 * dt; }
      }
      if (p.grow) p.r += p.grow * dt;
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) { const C = this.arcs[i]; C.t += dt; if (C.t > C.sweep) C.life -= dt; if (C.life <= 0) this.arcs.splice(i, 1); }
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
    Decals.update(dtReal);
    this.flash = Math.max(0, this.flash - dtReal * 4);
    this.redFlash = Math.max(0, this.redFlash - dtReal * 2.5);
    this.chroma = Math.max(0, this.chroma - dtReal * 3);
    LightRig.flashI = Math.max(0, LightRig.flashI - dtReal * 9);
    this.speedLines = Math.max(0, this.speedLines - dtReal * 3);
    this.blur = Math.max(0, this.blur - dtReal * 3.5);
    this.skyTear = Math.max(0, this.skyTear - dtReal * 0.45);
    if (this.impact) { this.impact.t += dtReal; if (this.impact.t >= this.impact.dur) this.impact = this.impactQ.length ? this.impactQ.shift() : null; }
    this.flood = Math.max(0, this.flood - dtReal * 4); this.shaftA = Math.max(0, this.shaftA - dtReal * 1.6); this.whipA = Math.max(0, this.whipA - dtReal * 12);
    if (this.line) { this.line.t += dtReal; if (this.line.t >= this.line.dur) this.line = null; }
    if (this.split) { this.split.t += dtReal; if (this.split.t >= this.split.dur) this.split = null; }
    if (this.shock) { this.shock.r += dtReal * this.shock.speed; this.shock.a *= Math.exp(-dtReal * 3.5); if (this.shock.r > 1.6 || this.shock.a < 0.02) this.shock = null; }
    // lights out: snap into the dark, ease back out of it
    this.dark = Math.max(0, this.dark - dtReal);
    const fade = this.darkFade, lo = lerp(0.6, this.darkFloor, clamp01(Settings.get('flashes')));
    const want = this.dark <= 0 ? 1 : this.dark > fade ? lo : lo + (1 - lo) * Ease.inOutSine(1 - this.dark / fade);
    this.lit = want < this.lit ? want : Math.min(want, this.lit + dtReal / 0.06);
    // once the contact flash has faded, the falling sparks are the light
    if (this.sparkI > LightRig.flashI) { LightRig.flashI = this.sparkI; LightRig.flashPos.copy(this.sparkPos); LightRig.flashColor.setRGB(1, 0.5, 0.2); }
  },

  // ── upload to GPU ────────────────────────────────────────────────────────
  sync() {
    MotionBlur.sync(); // character and blade blur, never the world (below)
    if (this.arcs.length) this.drawArcs(); // (into this frame's quads, below)
    const A = this.add_, N = this.norm_;
    A.n = 0; N.n = 0;
    const push = (S, x, y, z, dx, dy, dz, sx, sy, col, alpha, type, rot, thick) => {
      if (S.n >= S.cap) return;
      const i = S.n++, a = S.at;
      a.iPos.array[i * 3] = x; a.iPos.array[i * 3 + 1] = y; a.iPos.array[i * 3 + 2] = z;
      a.iDir.array[i * 3] = dx; a.iDir.array[i * 3 + 1] = dy; a.iDir.array[i * 3 + 2] = dz;
      a.iSize.array[i * 2] = sx; a.iSize.array[i * 2 + 1] = sy;
      if (typeof col === 'string') { _c.set(col); a.iCol.array[i * 4] = _c.r; a.iCol.array[i * 4 + 1] = _c.g; a.iCol.array[i * 4 + 2] = _c.b; }
      else { a.iCol.array[i * 4] = col[0]; a.iCol.array[i * 4 + 1] = col[1]; a.iCol.array[i * 4 + 2] = col[2]; } // linear HDR
      a.iCol.array[i * 4 + 3] = alpha;
      a.iMisc.array[i * 3] = type; a.iMisc.array[i * 3 + 1] = rot; a.iMisc.array[i * 3 + 2] = thick;
    };
    let sh = 0;
    const SM = this.shardMesh, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new V3(), ps = new V3();
    for (const p of this.list) {
      const a = clamp01(p.life / p.max);
      if (p.shard) {
        if (sh >= 500) continue;
        e.set(p.rx, p.ry, 0); q.setFromEuler(e); sc.setScalar(p.size * Math.min(1, a * 3)); ps.set(p.x, p.y, p.z);
        m4.compose(ps, q, sc); SM.setMatrixAt(sh, m4); _c.set(p.color); SM.setColorAt(sh, _c); sh++;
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
        case T_EMBER: { const fl = 0.6 + 0.4 * Math.sin((Time.game + p.seed) * 20); push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, a * fl, T_EMBER, 0, 0); break; }
        case T_SOFT: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, (p.alpha || 0.3) * Math.min(1, a * 1.5) * (p.add ? 1 : 0.2 + 0.8 * this.lit), T_SOFT, 0, 0); break; // dust is lit, not a light
        case T_BLOB: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, Math.min(1, a * 2), T_BLOB, 0, 0); break;
        default: push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, a, p.t, p.rot || 0, 0);
      }
    }
    for (const q of this.now) push(q.add ? A : N, q.x, q.y, q.z, q.dir ? q.dir[0] : 0, q.dir ? q.dir[1] : 0, q.dir ? q.dir[2] : 0, q.sx, q.sy, q.color, q.alpha, q.type, q.rot, q.thick);
    this.now.length = 0;
    for (const S of [A, N]) { S.g.instanceCount = S.n; for (const k in S.at) { S.at[k].needsUpdate = true; S.at[k].addUpdateRange ? (S.at[k].clearUpdateRanges(), S.at[k].addUpdateRange(0, S.n * S.at[k].itemSize)) : null; } }
    SM.count = sh; SM.instanceMatrix.needsUpdate = true; if (SM.instanceColor) SM.instanceColor.needsUpdate = true;
    // ghosts
    const G = this.ghostMesh; let gi = 0;
    const up = new V3(0, 1, 0), dir = new V3(), mid = new V3();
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
    G.count = gi; G.instanceMatrix.needsUpdate = true; if (G.instanceColor) G.instanceColor.needsUpdate = true;
  },
};

// Object motion blur (CS-164, the user, 2026-10-02: "I hate world motion blur, but character blur or object blur like on the gun or
// sword is great!"). No velocity buffer and no screen pass: for every limb and blade that moved fast RELATIVE TO THE CAMERA since the
// last frame, a few in-between copies are drawn between where it was and where it is, fading toward the old end. What the camera
// follows (the world, your body running) moves with the camera and doesn't blur; a blink (more than 2.5 m in a frame) doesn't
// either: the ghosts own those. Body copies are dark with a faint rim-light streak (a rim-lit silhouette, smeared); blades are
// steel streaks. Settings → Effects → "Character and blade blur" scales it (and motionFx).
const MotionBlur = {
  cap: 2400, prev: new WeakMap(), cam0: null, frame: 0,
  init() {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false), mk = (blending, rim) => {
      const g = new THREE.InstancedBufferGeometry().copy(geo); g.instanceCount = 0;
      const col = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); col.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iCol', col);
      const base = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3); base.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iBase', base); // the copy's inside: ink black, or a dressed hero's cloth (CS-006)
      // rim: the body's copies are shaded like the body (ink black, a bright rim where the surface turns away), so a smear of a
      // rim-lit silhouette is its edges streaking while the inside stays black (a flat copy washed the body grey: CS-166)
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, defines: { PUSH: rim ? '0.24' : '0.0' },
        vertexShader: 'attribute vec4 iCol; attribute vec3 iBase; varying vec4 vC; varying vec3 vB; varying vec3 vN; varying vec3 vV; void main() { vC = iCol; vB = iBase; vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); wp.xyz -= vV * PUSH; gl_Position = projectionMatrix * viewMatrix * wp; }', // pushed back from the camera: where a copy overlaps the body itself, the body hides it, so the smear shows only outside its outline (as real blur would)
        fragmentShader: rim ? 'varying vec4 vC; varying vec3 vB; varying vec3 vN; varying vec3 vV; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.5); gl_FragColor = vec4(mix(vB, vC.rgb, f), vC.a * (0.55 + 0.45 * f)); }'
          : 'varying vec4 vC; varying vec3 vN; varying vec3 vV; void main() { gl_FragColor = vC; }' });
      const m = new THREE.InstancedMesh(g, mat, this.cap); m.frustumCulled = false; m.count = 0; m.renderOrder = 3; R.fxGroup.add(m);
      return { m, col, base, n: 0 };
    };
    this.dark = mk(THREE.NormalBlending, true); this.glow = mk(THREE.AdditiveBlending, false);
  },
  sync() {
    if (!this.dark) this.init();
    const D = this.dark, G = this.glow; D.n = 0; G.n = 0; this.litK = 0.25 + 0.75 * (FX.lit ?? 1); this.base = _bInk;
    const amt = Settings.get('objectBlur') * Settings.get('motionFx'), BB = Settings.get('bodyBlur'), cam = Cam.pos;
    const held = Time.hitstop > 0; // a hit-stop holds the contact frame's smear (the anime way): last frame's motion, frozen
    if (!held) { this.dc = this.cam0 ? [cam.x - this.cam0[0], cam.y - this.cam0[1], cam.z - this.cam0[2]] : [0, 0, 0]; this.cam0 = [cam.x, cam.y, cam.z]; }
    const [cx, cy, cz] = this.dc || [0, 0, 0];
    const ents = [Player]; if (typeof Partner !== 'undefined' && Partner.fig && Partner.visible !== false) ents.push(Partner); for (const e of Enemies.list) if (e.alive || e.dying) ents.push(e);
    for (const ent of ents) {
      const fig = ent.fig, S = fig && fig.segs; if (!S || (fig.group && !fig.group.visible)) continue;
      const RIM = ent === Player ? [0.94, 0.91, 0.85] : ent.cfg && ent.cfg.rim ? (_c.set(ent.cfg.rim), [_c.r, _c.g, _c.b]) : [0.9, 0.85, 0.8];
      const SB = fig.segBase && fig.dressed ? fig.segBase : null; // a dressed hero smears in their own colours (lit by the night: dimmed by lights out)
      let P = this.prev.get(ent); const fresh = !P; if (fresh) { P = new Float32Array(S.length * 12); this.prev.set(ent, P); }
      const Q = held ? P.subarray(S.length * 6) : P; // held: draw from the frame before the freeze
      if (!fresh && amt > 0) for (let i = 0; i < S.length; i++) {
        const a = S[i][0], b = S[i][1], o = i * 6, r = S[i][2], blade = i === S.length - 1;
        const dax = a.x - Q[o] - cx, day = a.y - Q[o + 1] - cy, daz = a.z - Q[o + 2] - cz, dbx = b.x - Q[o + 3] - cx, dby = b.y - Q[o + 4] - cy, dbz = b.z - Q[o + 5] - cz;
        const m = Math.max(Math.hypot(dax, day, daz), Math.hypot(dbx, dby, dbz)), raw = Math.hypot(a.x - Q[o], a.y - Q[o + 1], a.z - Q[o + 2]), rawB = Math.hypot(b.x - Q[o + 3], b.y - Q[o + 4], b.z - Q[o + 5]);
        // (and only a part that moved in the world: the copies run from where it was to where it is, so a part the camera swung past
        // while it stayed put got them all stacked on itself, a translucent block; 2026-10-06, the user: "What's that weird
        // translucent, white block I keep seeing on both characters everytime I move the camera even the slightest bit")
        if (m < (blade ? 0.09 : 0.07) || raw > 2.5 || Math.max(raw, rawB) < (blade ? 0.06 : 0.05) || (blade && a.distanceToSquared(b) < 1e-4)) continue;
        const K = Math.min(blade ? 18 : 10, Math.ceil(m / (blade ? 0.028 : 0.045))); // dense enough to overlap: a smear, not a fan of strands
        for (let k = 1; k <= K; k++) {
          const t = k / (K + 1), w = Math.pow(t, 1.3) * amt; // nearer now: more of it
          _bA.set(lerp(Q[o], a.x, t), lerp(Q[o + 1], a.y, t), lerp(Q[o + 2], a.z, t)); _bB.set(lerp(Q[o + 3], b.x, t), lerp(Q[o + 4], b.y, t), lerp(Q[o + 5], b.z, t));
          if (blade) { _bA.lerp(_bB, 0.3); this.put(G, _bA, _bB, 0.016, 0.62, 0.68, 0.78, 0.11 * w); if (k % 3 === 0) this.put(G, _bA, _bB, 0.004, 1, 1, 1, 0.1 * w); } // from a third of the way up: the hilt barely moves, and its smear only greyed the body behind it
          else { const sb = SB && SB[i]; this.base = sb ? (_bBase[0] = sb[0] * this.litK, _bBase[1] = sb[1] * this.litK, _bBase[2] = sb[2] * this.litK, _bBase) : _bInk; this.put(D, _bA, _bB, r, RIM[0], RIM[1], RIM[2], Math.min(0.85, 0.5 * w * BB)); } // the copy carries the body's own rim (its colour, below) // the body smeared, its rim light streaked along (FF7 Rebirth: the body and the blade blur, never the camera)
        }
      }
      if (!held) { P.copyWithin(S.length * 6, 0, S.length * 6); for (let i = 0; i < S.length; i++) { const o = i * 6; P[o] = S[i][0].x; P[o + 1] = S[i][0].y; P[o + 2] = S[i][0].z; P[o + 3] = S[i][1].x; P[o + 4] = S[i][1].y; P[o + 5] = S[i][1].z; } }
    }
    for (const B of [D, G]) { B.m.count = B.n; B.m.instanceMatrix.needsUpdate = true; B.col.needsUpdate = true; B.base.needsUpdate = true; }
  },
  put(B, a, b, r, cr, cg, cb, al) {
    if (B.n >= this.cap || al < 0.004) return;
    _bD.subVectors(b, a); const L = _bD.length() || 0.001; _bD.divideScalar(L); _bM.addVectors(a, b).multiplyScalar(0.5);
    _bQ.setFromUnitVectors(_bU, _bD); _bS.set(r, L, r); _bX.compose(_bM, _bQ, _bS); B.m.setMatrixAt(B.n, _bX);
    const c = B.col.array, i = B.n * 4; c[i] = cr; c[i + 1] = cg; c[i + 2] = cb; c[i + 3] = al; const bs = B.base.array, j = B.n * 3, bb = B === this.dark ? this.base : _bInk; bs[j] = bb[0]; bs[j + 1] = bb[1]; bs[j + 2] = bb[2]; B.n++;
  },
};
const _bInk = [0.012, 0.011, 0.016], _bBase = [0, 0, 0];
const _bA = new THREE.Vector3(), _bB = new THREE.Vector3(), _bD = new THREE.Vector3(), _bM = new THREE.Vector3(), _bU = new THREE.Vector3(0, 1, 0), _bS = new THREE.Vector3(), _bQ = new THREE.Quaternion(), _bX = new THREE.Matrix4();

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
// envoirnment"): flat marks that lie on the roof and stay a while. A splat (an alien's ichor, glowing, with
// droplets) or a scorch (a dive's crater: dark, its rim hot, cooling). One instanced draw, a ring buffer of 160.
// Settings → Effects → Marks on the world scales how long they stay (0 is off).
const DecalShader = {
  vertexShader: /* glsl */`
    attribute vec3 iPos; attribute vec4 iCol; attribute vec4 iMisc; // misc: size, rotation, kind, seed
    attribute float iHeat;
    varying vec2 vUv; varying vec4 vCol; varying float vKind; varying float vSeed; varying float vHeat;
    #include <fog_pars_vertex>
    void main(){
      vUv = uv; vCol = iCol; vKind = iMisc.z; vSeed = iMisc.w; vHeat = iHeat;
      vec2 p = position.xy * iMisc.x * 2.0; float c = cos(iMisc.y), s = sin(iMisc.y);
      vec3 wp = iPos + vec3(c * p.x - s * p.y, 0.0, s * p.x + c * p.y);
      vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vUv; varying vec4 vCol; varying float vKind; varying float vSeed; varying float vHeat;
    #include <fog_pars_fragment>
    float h1(float n){ return fract(sin(n) * 43758.5453); }
    void main(){
      vec2 c = (vUv - 0.5) * 2.0; float r = length(c), ang = atan(c.y, c.x), a = 0.0; vec3 col = vCol.rgb;
      if (vKind < 0.5) { // splat: a lobed pool and droplets flung round it
        float edge = 0.5 + 0.09 * sin(ang * 5.0 + vSeed * 6.0) + 0.06 * sin(ang * 11.0 + vSeed * 17.0);
        a = smoothstep(edge + 0.04, edge - 0.04, r);
        for (int i = 0; i < 7; i++) { float fi = float(i); float da = h1(vSeed * 13.1 + fi) * 6.2832, dr = 0.6 + 0.35 * h1(vSeed * 7.7 + fi * 3.1), rs = 0.03 + 0.06 * h1(vSeed + fi * 5.3);
          a = max(a, smoothstep(rs, rs * 0.6, length(c - vec2(cos(da), sin(da)) * dr))); }
        col *= 0.55 + 0.45 * smoothstep(0.0, edge, r) * (1.0 + vHeat); // a brighter lip where it thins
      } else { // scorch: a dark crater, its rim glowing while it's hot
        a = smoothstep(1.0, 0.55, r) * (0.75 + 0.25 * sin(ang * 7.0 + vSeed * 9.0) * smoothstep(0.4, 0.9, r));
        float rim = exp(-pow((r - 0.62) * 7.0, 2.0)) * vHeat * vHeat * (0.55 + 0.45 * sin(ang * 13.0 + vSeed * 5.0)); // broken embers, cooling to nothing
        col = mix(vCol.rgb, vec3(1.8, 0.6, 0.18), clamp(rim, 0.0, 1.0));
        a = max(a * 0.85, rim);
      }
      a *= vCol.a; if (a < 0.004) discard;
      gl_FragColor = vec4(col, a);
      #include <fog_fragment>
    }`,
};
const Decals = {
  cap: 160, i: 0, list: [], sys: null,
  init() {
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
    const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(this.cap * n), n).setUsage(THREE.DynamicDrawUsage);
    const at = { iPos: A(3), iCol: A(4), iMisc: A(4), iHeat: A(1) }; for (const k in at) g.setAttribute(k, at[k]);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), vertexShader: DecalShader.vertexShader, fragmentShader: DecalShader.fragmentShader,
      transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 0;
    R.fxGroup.add(mesh); this.sys = { mesh, g, at };
  },
  // kind: 'splat' or 'scorch'; life in seconds (scaled by the setting)
  add(x, z, y, { size = 1, color = '#0a1a12', alpha = 0.9, kind = 'splat', life = 30, heat = 0, cool = 0.4 } = {}) {
    const k = Settings.get('decals'); if (!(k > 0)) return;
    if(kind==='splat'&&y!==undefined&&size<=.4&&World.groundAt(x,z,y+.05)<y-.08&&Destruct.marks.wallShot(x,y,z,size))return;
    if (!this.sys) this.init();
    const gy = y ?? World.groundAt(x, z, 50); if (!Number.isFinite(gy)) return;
    const d = { x, y: gy + 0.015, z, size, rot: crand(0, TAU), kind: kind === 'scorch' ? 1 : 0, seed: Math.random() * 10, col: new THREE.Color(color), alpha, life: life * k, t: 0, heat, cool, grow: 0.12 };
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
    this.list = this.list.filter((d) => d.t <= d.life); if (this.i >= this.list.length) this.i = 0;
    g.instanceCount = n; for (const k in at) at[k].needsUpdate = true;
  },
  clear() { this.list.length = 0; this.i = 0; if (this.sys) this.sys.g.instanceCount = 0; },
};
