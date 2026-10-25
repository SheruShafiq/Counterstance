// ─── Counterstance · the impact system: every blow leaves its mark (CS-239) ─────────────────────────────────────────────────────
// The user (2026-10-13, FB-720): "I asked for impact on ground you made one decal design and have been hammering it everywhere rather
// than a proper procedural impact system. You build a system out once, and let the rest of the pieces fall in place." The pitch
// (docs/PITCH_impact_2026-10-24.md) and the pick (2026-10-25, FB-1036): "A with C's dust inside, but the scars as dark gouges with a
// thin hot amber edge that cools, lasting the fight."
// One event, Impact.hit(E, shape, at, dir, o), fired where a blow already resolves (a cut, a thrust, a shot, a slam, a dive, a beam, a
// Counter). E is the blow's energy (kJ, about m·v²/2: a light cut 1.6, a slam 8, a 40 m/s dive 56, the god landing 1600) and sizes
// everything by one law: width ∝ E^1/3, depth and heat ∝ E^1/2, the dust's life ∝ E^1/2. The shape is the blow's: a point (a thrust, a
// round, a foot), a line (a cut's path, a trench), an arc (a turning cut), a cone (a blast), a disc (a slam, a landing).
// The scar (A): a dark gouge stamped on the ground, darker than the stone, its walls and lip lit as relief by the fight's fire, never cream;
// a thin hot amber edge that cools to dark in a couple of seconds; it stays the fight (FX.reset clears it), at most CAP, the oldest fading
// out. One instanced draw, no textures: a mark is 16 floats, and its data is what option B (carved relief) would splat, so B is a renderer
// swap. The dust (C, the films' air): a Puff, a wake, a fan, a flat cloud, a base ring with a Slam Column, gone in about 3 s.
// Settings → Effects → Scars, Impact dust. Co-op: the event is the message ('imp': a dozen numbers and the seed), both screens draw the same
// mark. Localhost until the user approves (DEV_HOST): production keeps its scorches and craters.
'use strict';

const IMPACT_SHAPES = ['point', 'line', 'arc', 'cone', 'disc'];
const ImpactShader = {
  vertexShader: /* glsl */`
    attribute vec3 iPos; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; // A: dir x, dir z, shape, seed · B: W, L, ang (a pock's or a bowl's fissure count), depth · C: heat, alpha, ext, hot0
    varying vec2 vQ; varying vec2 vW; varying vec4 vA; varying vec4 vB; varying vec4 vC;
    #include <fog_pars_vertex>
    void main(){
      vA = iA; vB = iB; vC = iC; vec2 D = iA.xy;
      float shift = iA.z > 2.5 && iA.z < 3.5 ? iB.y * 0.5 : 0.0; // a cone's quad sits over its length, not round its apex
      vec2 off = position.xy * iC.z + D * shift;
      vQ = vec2(dot(off, D), dot(off, vec2(-D.y, D.x))); vW = iPos.xz + off;
      vec4 mvPosition = viewMatrix * vec4(iPos + vec3(off.x, 0.0, off.y), 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform float uSeam;
    varying vec2 vQ; varying vec2 vW; varying vec4 vA; varying vec4 vB; varying vec4 vC;
    #include <fog_pars_fragment>
    float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
    float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * t); }
    // the shape, in metres (negative inside): a cut's gash and a crescent taper to nothing at their ends; a cone is a fan of five gashes
    // thrown out from its apex (never one flat fill: HQ's gate, 2026-10-25, "a flat black fan under her reads as a shadow bug")
    float sdf(vec2 q, float S, float W, float L, float ang, float sd){
      if (S < 0.5) return length(q) - W;
      if (S < 1.5) { float u = clamp(q.x / L, -1.0, 1.0), tl = u < 0.0 ? 1.0 - mod(ang, 2.0) : 1.0 - step(2.0, ang); return length(q - vec2(u * L, 0.0)) - W * (1.0 - 0.85 * u * u * tl); } // (a line's ang: which ends run on into the next piece of a long trench, untapered)
      if (S < 2.5) { float r = length(q), a = atan(q.y, q.x), u = clamp(a / max(ang, 1e-3), -1.0, 1.0); return max(abs(r - L), max(abs(a) - ang, 0.0) * r) - W * (1.0 - 0.85 * u * u); }
      if (S < 3.5) { float m = 9.0;
        for (int i = 0; i < 5; i++) { float fi = float(i), a = ang * (-1.0 + 2.0 * (fi + 0.5) / 5.0 + (h1(vec2(sd, fi * 1.7)) - 0.5) * 0.3), len = L * (0.55 + 0.45 * h1(vec2(fi, sd * 1.3)));
          vec2 n = vec2(cos(a), sin(a)), o = n * L * 0.1 * h1(vec2(sd * 2.1, fi)); float t = clamp(dot(q - o, n) / len, 0.0, 1.0);
          m = min(m, length(q - o - n * t * len) - W * (0.3 + 0.7 * t) * (1.0 - 0.85 * smoothstep(0.7, 1.0, t))); }
        return m; }
      return length(q) - L;
    }
    // fissures: only out of a heavy pock or bowl, three to five short ones, each kinked twice (HQ's gate: "never the eight even legs")
    float cracks(vec2 q, float S, float W, float L, float nf, float sd){
      if ((S > 0.5 && S < 3.5) || nf < 0.5) return 9.0;
      float m = 9.0, R = S < 0.5 ? W : L;
      for (int i = 0; i < 5; i++) { float fi = float(i); if (fi >= nf) break;
        float a = fi * 6.2832 / nf + (h1(vec2(sd, fi)) - 0.5) * 1.6, len = R * (S < 0.5 ? 1.3 : 0.55) * (0.5 + 0.8 * h1(vec2(fi, sd)));
        vec2 n = vec2(cos(a), sin(a)), p = vec2(-n.y, n.x), o = n * R * 0.85;
        vec2 b = o + n * len * 0.4 + p * len * (h1(vec2(fi * 3.1, sd)) - 0.5) * 0.5, c = b + n * len * 0.35 + p * len * (h1(vec2(fi * 5.7, sd)) - 0.5) * 0.6, e = c + n * len * 0.25 + p * len * (h1(vec2(fi * 7.3, sd)) - 0.5) * 0.4;
        m = min(m, min(sdSeg(q, o, b), min(sdSeg(q, b, c), sdSeg(q, c, e)))); }
      return m;
    }
    void main(){
      float S = vA.z, sd = vA.w, W = vB.x, L = vB.y, ang = vB.z, depth = vB.w, heat = vC.x;
      float Wn = S < 3.5 ? W : L * 0.45; // how wide the gouge is: what "deep in it" is measured by
      vec2 q = vQ;
      float tw = min(Wn, 0.25), tear = tw * 0.45 * (vn(q * (2.2 / tw) + sd) - 0.5) + tw * 0.15 * (vn(q * (7.0 / tw) + sd * 3.0) - 0.5); // a torn edge, never a clean outline
      float d = sdf(q, S, W, L, ang, sd) + tear;
      float e = max(0.004, Wn * 0.04);
      vec2 g = vec2(sdf(q + vec2(e, 0.0), S, W, L, ang, sd) - sdf(q - vec2(e, 0.0), S, W, L, ang, sd), sdf(q + vec2(0.0, e), S, W, L, ang, sd) - sdf(q - vec2(0.0, e), S, W, L, ang, sd));
      g = length(g) > 1e-6 ? normalize(g) : vec2(0.0); // outward, in the mark's own frame
      vec2 vw = cameraPosition.xz - vW, vq = normalize(vec2(dot(vw, vA.xy), dot(vw, vec2(-vA.y, vA.x))) + 1e-5); // toward the eye, in that frame
      float far = max(-dot(g, vq), 0.0); // the far edge: its torn lip and the inner wall below it face the eye and catch the moon
      float soft = max(0.003, Wn * 0.12), inside = clamp(-d / Wn, 0.0, 1.0);
      // the gouge: a bowl, black at its centre and less so up its walls; the wall under the far rim lit a step, so the hollow reads as one
      float ag = smoothstep(0.0, -soft, d) * (0.62 + 0.38 * depth) * (S > 3.5 ? 0.45 + 0.53 * smoothstep(0.0, 0.85, inside) : 0.78 + 0.22 * sqrt(inside));
      float wall = smoothstep(0.0, -soft, d) * (1.0 - smoothstep(0.0, S > 3.5 ? 0.7 : 0.5, inside)) * far * (0.5 + 0.5 * depth);
      // the rim: a thin torn edge a step lighter than the floor, on the far side (HQ's gate: "so a cooled mark reads as relief at 3 s and 20 s")
      float rw = clamp(Wn * 0.22, 0.012, 0.07), rim = exp(-pow((d - rw * 0.5) / rw, 2.0)) * (0.3 + 0.7 * far) * (0.55 + 0.45 * vn(q * (9.0 / tw) + sd * 2.0)) * (0.6 + 0.4 * depth);
      float nf = S < 0.5 || S > 3.5 ? ang : 0.0, crk = cracks(q, S, W, L, nf, sd), fw = max(0.004, Wn * (S < 0.5 ? 0.09 : 0.03)) * (0.6 + 0.4 * depth);
      float fis = (1.0 - smoothstep(fw * 0.5, fw, crk)) * smoothstep(-Wn * 0.2, Wn * 0.1, d) * (0.5 + 0.5 * depth);
      // composed premultiplied: the rim's light, the gouge over the floor, its lit wall, the fissures, then the heat added on top
      vec3 P = vec3(0.0); float A = 0.0;
      P = P * (1.0 - ag); A = ag + A * (1.0 - ag);
      P += vec3(0.03, 0.03, 0.038) * wall + vec3(0.034, 0.035, 0.044) * rim;
      P *= 1.0 - fis * 0.9; A = fis * 0.9 + A * (1.0 - fis * 0.9);
      // the heat: a thin line just inside the torn edge and along the fissures, broken like embers, amber cooling to a dark red; and a faint
      // dark-red seam that stays the fight, so a mark still says heat was here (Settings → Scar seam: the user judges the amount)
      float ew = clamp(Wn * 0.12, 0.005, 0.03), edge = exp(-pow((d + ew * 0.7) / ew, 2.0)) * (0.45 + 0.55 * vn(q * (14.0 / tw) + sd * 5.0));
      float lines = edge + (1.0 - smoothstep(fw * 0.3, fw * 1.1, crk)) * 0.7;
      P += mix(vec3(0.4, 0.035, 0.0), vec3(1.45, 0.52, 0.1), heat) * lines * heat * heat * vC.w;
      P += vec3(0.09, 0.008, 0.0) * edge * uSeam * (0.4 + 0.6 * depth) * (1.0 - heat);
      float f = 0.0;
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #else
          f = smoothstep(fogNear, fogFar, vFogDepth);
        #endif
      #endif
      float k = vC.y * (1.0 - f); P *= k; A *= k;
      if (A < 0.003 && max(P.r, max(P.g, P.b)) < 0.0015) discard;
      gl_FragColor = vec4(P, A);
    }`,
};

const Impact = {
  CAP: 96, list: [], sys: null, n: 0, got: 0, dirty: false, // (got: the partner's marks received, for the co-op checks)
  get on() { return DEV_HOST; }, // (the old scorches and crater bowls stay on production until the user approves: their call sites ask this)
  init() {
    const base = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry();
    base.rotateX(0); g.index = base.index; g.setAttribute('position', base.getAttribute('position'));
    const hard = this.CAP + 8, A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(hard * n), n).setUsage(THREE.DynamicDrawUsage);
    const at = { iPos: A(3), iA: A(4), iB: A(4), iC: A(4) }; for (const k in at) g.setAttribute(k, at[k]);
    g.instanceCount = 0;
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uSeam: { value: 1 } }]);
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: ImpactShader.vertexShader, fragmentShader: ImpactShader.fragmentShader, fog: true, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 0;
    R.fxGroup.add(mesh); this.sys = { mesh, g, at, hard };
  },
  // E: the blow's energy (kJ); shape: point|line|arc|cone|disc; at: [x, y, z] where it met (the mark goes on the ground under it, if the ground
  // is within reach); dir: [dx, dz] (or [dx, dy, dz]) the blow's way. o: W (half-width, or a point's radius), L (a line's half-length, an
  // arc's or a cone's reach, a disc's radius), ang (an arc's or a cone's half-angle), pivot (an arc's centre), reach (how far above the ground
  // a blow still marks it, 2.6 m), scar / dust false (one layer only), remote (it came from the partner), seed
  hit(E, shape, at, dir, o = {}) {
    if (!this.on || !(E > 0) || !at || !at.every(Number.isFinite)) return;
    const S = IMPACT_SHAPES.indexOf(shape); if (S < 0) return;
    let dx = dir ? dir[0] : 0, dz = dir ? dir[dir.length - 1] : 1; const dl = Math.hypot(dx, dz); if (dl < 1e-4) { dx = 0; dz = 1; } else { dx /= dl; dz /= dl; }
    const c = Math.cbrt(E), s = Math.sqrt(E);
    const W = o.W ?? [0.07 * c, 0.05 * c, 0.05 * c, 0.05 * c, 0.1 * c][S], ang = o.ang ?? [0, 0, 0.9, 0.42, 0][S];
    let L = o.L ?? [0, 0.45 + 0.25 * c, 1.5, 0.8 * c, 0.45 * c][S]; if (S === 3) L = Math.min(L, 3.2); else if (S === 4) L = Math.min(L, 3.5); // (a cone's fan and a bowl kept under the E rule's own size, whatever the caller asks: HQ's gate, 2026-10-25)
    let [x, y, z] = at; if (S === 2 && !o.pivot) { x -= dx * L; z -= dz * L; } else if (o.pivot) { x = o.pivot[0]; z = o.pivot[o.pivot.length - 1]; }
    const gy = World.groundAt(at[0], at[2], at[1] + 0.5), long = S === 1 && L > 1.6, near = Number.isFinite(gy) && at[1] - gy <= (o.reach ?? 2.6);
    if (!near && !long) return; // a blow in the air marks nothing (a long line looks under each of its pieces)
    const seed = o.seed ?? ((this.n++ * 0.61803 + Math.abs(x * 0.37 + z * 0.73)) % 1) * 97;
    if (!o.remote && Net.connected) Net.send('ev', { t: 'imp', p: [r3(E), S, r3(at[0]), r3(at[1]), r3(at[2]), r3(dx), r3(dz), r3(W), r3(L), r3(ang), r3(seed), o.pivot ? r3(x) : 0, o.pivot ? r3(z) : 0, o.pivot ? 1 : 0], place: Game.mode === 'campaign' ? Campaign.place : Game.mode });
    if (o.dust !== false && near) this.dust(E, S, x, gy, z, dx, dz, W, L, ang, at);
    if (o.scar === false || !(Settings.get('scars') > 0)) return;
    const depth = clamp(0.12 * s, 0.15, 1), nf = E >= 20 ? 3 + Math.floor((seed * 0.377) % 1 * 3) : 0; // (fissures: a heavy pock's or bowl's, three to five)
    if (S !== 1 || L <= 1.6) { this.scar(S, x, gy, z, dx, dz, W, L, S === 1 ? 0 : S === 0 || S === 4 ? nf : ang, depth, seed, E); return; }
    // a long line (a trench, a beam's path) goes down in pieces of about 3 m, each on its own ground: none hangs over a gap or a drop
    const N = Math.min(40, Math.ceil(L / 1.5)), h = L / N, top = at[1];
    for (let i = 0; i < N; i++) { const u = -L + h * (2 * i + 1), px = x + dx * u, pz = z + dz * u, g = World.groundAt(px, pz, top + 0.5);
      if (!Number.isFinite(g) || top - g > (o.reach ?? 2.6)) continue;
      this.scar(1, px, g, pz, dx, dz, W, h * 1.08, (i > 0 ? 1 : 0) + (i < N - 1 ? 2 : 0), depth, seed + i * 7.31, E); }
  },
  onNet(m) {
    this.got++; const p = m.p; if (!Array.isArray(p) || p.length !== 14 || !p.every(Number.isFinite) || m.place !== (Game.mode === 'campaign' ? Campaign.place : Game.mode)) return;
    this.hit(p[0], IMPACT_SHAPES[p[1]], [p[2], p[3], p[4]], [p[5], p[6]], { W: p[7], L: p[8], ang: p[9], seed: p[10], pivot: p[13] ? [p[11], p[12]] : undefined, remote: true });
  },
  scar(S, x, gy, z, dx, dz, W, L, ang, depth, seed, E) {
    if (!this.sys) this.init();
    // one blow, one mark: a disc or a pock landing in a fresh one of its kind (a slam and its own crater, a burst of rounds) deepens it
    for (const q of this.list) if (q.S === S && (S === 0 || S === 4) && q.t < 0.3 && Math.hypot(q.x - x, q.z - z) < Math.max(q.L, q.W)) { if (L > q.L || (S === 0 && W > q.W)) { q.x = x; q.z = z; q.y = gy + 0.02; } q.W = Math.max(q.W, W); q.L = Math.max(q.L, L); q.ext = Math.max(q.ext, [W * 2.6, 0, 0, 0, L * 1.7 + W][S] + 0.05); q.depth = Math.max(q.depth, depth); q.hot0 = Math.max(q.hot0, clamp01(0.35 + 0.12 * Math.sqrt(E))); q.t = Math.min(q.t, 0.05); this.dirty = true; return; }
    const ext = [W * 2.6, L + W * 1.6, L + W * 1.6, Math.max(L * 0.5 + W, L * Math.sin(ang * 1.2) + W), L * 1.7 + W][S] + 0.05;
    const q = { S, x, y: gy + 0.02, z, dx, dz, W, L, ang, depth, seed, ext, t: 0, hot0: clamp01(0.35 + 0.12 * Math.sqrt(E)), cool: Math.min(3.5, 1.6 + 0.2 * Math.sqrt(E)), fade: -1 };
    // the fight keeps its scars; past the cap the oldest fade out over a second and a half (a hard cap behind it drops one at once)
    if (this.list.length >= this.CAP) { const old = this.list.find((m) => m.fade < 0); if (old) old.fade = 0; }
    if (this.list.length >= this.sys.hard) this.list.shift();
    this.list.push(q); this.dirty = true;
  },
  // C: the films' air, in the blow's shape and sized by E (a Puff at a point, a wake along a cut, a fan off a crescent, a flat cloud off a
  // cone, a base ring and a Dust Ring off a disc with an orange Ground Ring and, past a slam, a Slam Column that hangs); gone in about 3 s
  dust(E, S, x, gy, z, dx, dz, W, L, ang, at) {
    const k = Settings.get('impactDust'); if (!(k > 0)) return;
    const s = Math.sqrt(E), life = Math.min(3, 0.35 + 0.3 * s), col = '#6e5f68', n = (v) => Math.max(1, Math.round(v * k)), px = -dz, pz = dx;
    if (S === 0) { // the Puff: a low dome at the contact, a thin ring
      FX.dust(x, gy, z, n(3 + 1.5 * s), { speed: 0.8 + 0.4 * s, size: [0.12, 0.2 + 0.05 * s], life: [life * 0.35, life * 0.7], up: 0.35, color: col });
      FX.ring(x, gy + 0.03, z, 0.04, W * 3 + 0.15, { color: col, life: 0.14, thick: 0.025, ground: true, add: false });
    } else if (S === 1 || S === 2) { // the wake: thrown off both sides of the cut, or outward along the crescent
      const N = n(4 + 2.5 * s);
      for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * 2 - 1; let qx, qz, ox, oz;
        if (S === 1) { qx = x + dx * u * L; qz = z + dz * u * L; const sg = i % 2 ? 1 : -1; ox = px * sg; oz = pz * sg; }
        else { const a = u * ang, ca = Math.cos(a), sa = Math.sin(a); ox = dx * ca + px * sa; oz = dz * ca + pz * sa; qx = x + ox * L; qz = z + oz * L; }
        FX.dust(qx, gy, qz, 1, { dir: [ox, oz], speed: 1 + 0.5 * s, size: [0.12, 0.22 + 0.05 * s], life: [life * 0.4, life * 0.8], up: 0.3, color: col }); }
    } else if (S === 3) { // the flat cloud: forward and low, widening
      const N = n(6 + 3 * s);
      for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = crand(-ang, ang), ox = dx * Math.cos(a) + px * Math.sin(a), oz = dz * Math.cos(a) + pz * Math.sin(a);
        FX.dust(x + ox * L * t, gy, z + oz * L * t, 1, { dir: [ox, oz], speed: 1.5 + 0.6 * s, size: [0.2, 0.35 + 0.08 * s], life: [life * 0.5, life], up: 0.25, color: col }); }
    } else { // the disc: the base ring rolling out flat, the Dust Ring hanging at the rim, the Ground Ring (8 frames of orange light), the Slam Column
      FX.ring(x, gy + 0.04, z, L * 0.3, L * 2.3, { color: '#4a3e46', life: Math.min(1.2, 0.4 + 0.08 * s), thick: 0.06 + 0.02 * Math.min(4, s), ground: true, add: false });
      const N = n(8 + 2 * Math.min(12, s));
      for (let i = 0; i < N; i++) { const a = i / N * TAU, ox = Math.cos(a), oz = Math.sin(a); FX.dust(x + ox * L * 0.9, gy, z + oz * L * 0.9, 1, { dir: [ox, oz], speed: 0.8 + 0.25 * Math.min(10, s), size: [0.25, 0.45 + 0.04 * Math.min(10, s)], life: [life * 0.6, life], up: 0.4, color: col }); }
      if (E >= 8) FX.ring(x, gy + 0.05, z, L * 0.5, L * 1.6, { color: '#ff8a3a', life: 0.13, thick: 0.05, ground: true });
      if (E >= 30) for (let i = 0; i < 5; i++) FX.dust(x + crand(-0.3, 0.3) * L * 0.4, gy + 0.2 + i * 0.4, z + crand(-0.3, 0.3) * L * 0.4, n(2), { speed: 0.3, size: [0.5, 0.9 + 0.1 * Math.min(6, Math.cbrt(E))], up: 1.4 + i * 0.5, life: [Math.min(3, 1.6 + 0.1 * s), 3], color: '#4e424a' });
    }
  },
  update(dt) {
    if (!this.sys || (!this.dirty && !this.list.length)) return;
    this.sys.mesh.material.uniforms.uSeam.value = Settings.get('scarSeam');
    const { at, g } = this.sys, k = Settings.get('scars'), life = k >= 1 ? Infinity : k * 120; let n = 0, live = false; // (Scars at 100%: the fight; less, that share of two minutes)
    for (let j = 0; j < this.list.length; j++) {
      const q = this.list[j]; q.t += dt; if (q.fade < 0 && q.t > life) q.fade = 0; if (q.fade >= 0) q.fade += dt;
      if (q.fade > 1.5) { this.list.splice(j--, 1); continue; }
      const grow = q.t < 0.08 ? Ease.outCubic(q.t / 0.08) : 1, h = Math.max(0, 1 - q.t / q.cool), heat = h * Math.sqrt(h);
      if (heat > 0 || grow < 1 || q.fade >= 0) live = true;
      at.iPos.setXYZ(n, q.x, q.y, q.z); at.iA.setXYZW(n, q.dx, q.dz, q.S, q.seed); at.iB.setXYZW(n, q.W * grow, q.L * (q.S === 4 || q.S === 0 ? grow : Math.min(1, grow * 1.5)), q.ang, q.depth);
      at.iC.setXYZW(n, heat, q.fade >= 0 ? 1 - q.fade / 1.5 : 1, q.ext, q.hot0);
      n++;
    }
    if (!live && !this.dirty) return; // (the cold marks wrote nothing new: no upload)
    this.dirty = live; g.instanceCount = n; for (const k in at) upAttr(at[k], n);
  },
  clear() { this.list.length = 0; this.dirty = false; if (this.sys) this.sys.g.instanceCount = 0; },
};
