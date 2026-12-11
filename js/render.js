// ─── Counterstance 3D · renderer, lighting, character shader, camera, post ─
'use strict';

const V3 = THREE.Vector3;
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3();

// Shared lighting state every ink figure reads from
const LightRig = {
  moonDir: new V3(-0.45, 0.75, -0.5).normalize(),
  fireDir: new V3(0.2, -0.6, 0.75).normalize(),
  flashPos: new V3(), flashColor: new THREE.Color('#8ff4ff'), flashI: 0,
};

// ─── Lights out ──────────────────────────────────────────────────────────────
// A parry cuts the world's light for a beat (FX.blackout drives FX.lit). Shader
// materials read the shared uLit uniform; plain materials and lights register
// their resting values here and are scaled from them. The parry's own light,
// the sparks, every threat and every tell are left alone: they are what is
// still lit in the dark.
const Lit = {
  k: 1, u: { value: 1 }, items: [],
  shader(m) { m.uniforms.uLit = this.u; return m; },
  track(o, prop) { const v = o[prop]; this.items.push({ o, prop, base: typeof v === 'number' ? v : v.clone() }); return o; },
  // a scene going away lets go of what it tracked: its objects and their materials (a third-party review, 2026-10-30: each Day 2 load left
  // its disposed materials here, 30 to 165 items over 21 loads, every parry's lights-out walking them all)
  forget(...roots) { const gone = new Set(); for (const r of roots) if (r) r.traverse((o) => { gone.add(o); if (o.material) for (const m of [].concat(o.material)) gone.add(m); }); if (gone.size) this.items = this.items.filter((it) => !gone.has(it.o)); },
  apply(k) {
    if (k === this.k) return;
    this.k = k; this.u.value = k;
    for (const it of this.items) {
      if (typeof it.base === 'number') it.o[it.prop] = it.base * k;
      else it.o[it.prop].copy(it.base).multiplyScalar(k);
    }
  },
};

// ─── Ink figure material: near-black body, lit only at its edges ─────────────
// Rim = fresnel × (how much the edge faces a light). A parry flash becomes a
// moving point light that swings every rim in the scene toward the contact.
// The ink figure (the enemies): its uniforms, which the game writes; drawn by js/webgpu/figure.js (Figures.ink), the same sums as the
// WebGL shader it was: near-black, a crisp rim from the moon and the fires, the flash swinging every rim toward the contact
const InkShader = {
  uniforms: ({
    uBase: { value: new THREE.Color('#0a0910') },
    uRim: { value: new THREE.Color('#efe8d8') },
    uRimI: { value: 1.0 },
    uFlat: { value: 0 }, uFlatColor: { value: new THREE.Color('#000') },
    uHit: { value: 0 }, uVein: { value: 0 }, uVeinT: { value: 0 },
    uAlpha: { value: 1 }, uLit: { value: 1 },
    uMoonDir: { value: LightRig.moonDir }, uFireDir: { value: LightRig.fireDir },
    uFlashPos: { value: LightRig.flashPos }, uFlashColor: { value: LightRig.flashColor }, uFlashI: { value: 0 },
  }),
};
const inkMats = [];
function makeInk(rim = '#efe8d8', base = '#0a0910', rimI = 1) {
  const m = WGPU.Figures.ink(THREE.UniformsUtils.clone(InkShader.uniforms), { fog: true });
  m.uniforms.uBase.value.set(base); m.uniforms.uRim.value.set(rim); m.uniforms.uRimI.value = rimI;
  m.uniforms.uMoonDir.value = LightRig.moonDir; m.uniforms.uFireDir.value = LightRig.fireDir;
  m.uniforms.uFlashPos.value = LightRig.flashPos; m.uniforms.uFlashColor.value = LightRig.flashColor;
  Lit.shader(m);
  inkMats.push(m);
  return m;
}

// ─── City: dark masses with procedural lit windows (world-space, never stretched)
function makeCityMat(color, windows = 1, glow = '#ff8a40') { return Lit.shader(WGPU.Looks.city(color, windows, glow)); } // (js/webgpu/looks.js)

// ─── Post: impact frames, speed lines, shockwave, split, grade ───────────────
const _lineC = new THREE.Color();
// the Cut-in's temporaries, and three's ACES matrices (its glsl, rows here) inverted once
const _cutC = new THREE.Color();
const ACES_IN_INV = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777).invert();
const ACES_OUT_INV = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
const PostShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1.7 },
    uImpact: { value: 0 }, uImpactC: { value: new THREE.Vector2(0.5, 0.5) }, uImpactCol: { value: new THREE.Color('#8ff4ff') }, uSeed: { value: 0 }, uAccentAng: { value: 0.3 }, uImpStyle: { value: 0 },
    uSpeed: { value: 0 }, uSpeedC: { value: new THREE.Vector2(0.5, 0.5) }, uSpeedInner: { value: 0.35 },
    uGather: { value: 0 }, uRed: { value: 0 }, uGrey: { value: 0 }, uDim: { value: 0 },
    uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color('#fff') },
    uShock: { value: 0 }, uShockR: { value: 0 }, uShockC: { value: new THREE.Vector2(0.5, 0.5) },
    uChroma: { value: 0 },
    uSplit: { value: 0 }, uSplitAng: { value: 0 }, uSplitC: { value: new THREE.Vector2(0.5, 0.5) }, uSplitN: { value: 1 },
    uVig: { value: 0.55 }, uBlur: { value: 0 }, uBlurC: { value: new THREE.Vector2(0.5, 0.5) }, uStreak: { value: 0 }, uStreakC: { value: new THREE.Vector2(0.5, 0.5) }, uHole: { value: new THREE.Vector2(0.5, 0.5) }, uHoleR: { value: 0.12 },
    uMurk: { value: 0 }, uFlood: { value: 0 }, uFloodCol: { value: new THREE.Color('#b0101e') },
    uWhip: { value: new THREE.Vector2(1, 0) }, uWhipA: { value: 0 }, uRes: { value: new THREE.Vector2(1280, 720) }, uGrain: { value: 0 },
    uSpeckle: { value: 1 },
    uLine: { value: 0 }, uLineY: { value: 0.5 }, uLineCol: { value: new THREE.Color('#ffe6b0') },
    tGeo: { value: null }, tGeoDepth: { value: null }, uCut: { value: 0 }, uCutBlack: { value: 0 }, uPol: { value: 0 }, uNear: { value: 0.1 }, uFar: { value: 1200 }, uCutZ: { value: 5 },
    uTone0: { value: new V3() }, uTone1: { value: new V3(1, 1, 1) }, uTone2: { value: new V3(1, 0.5, 0) },
  },
  // (its uniforms only: the screen's effects are drawn by js/webgpu/screen.js, which reads them each frame)
};

// ─── Render singleton ────────────────────────────────────────────────────────
const R = {
  renderer: null, scene: null, camera: null, composer: null, post: null, bloom: null,
  world: null,     // static world group (hidden during impact frames)
  bg: new THREE.Color('#1a0f1e'),
  actors: null,    // characters & projectiles
  fxGroup: null,   // particles
  flashLight: null,
  w: 1, h: 1,

  init(canvas) {
    this.gpu = true; // (three r187's renderer, WebGPU or its WebGL 2 backend, and its post chain: js/webgpu/boot.js; r170's WebGL path retired 2026-11-26)
    const r = WGPU.renderer(canvas);
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.localClippingEnabled = true;
    this.renderer = r;
    const s = new THREE.Scene();
    s.background = new THREE.Color('#1a0f1e');
    s.fog = new THREE.FogExp2('#2a1422', 0.011);
    this.scene = s;
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1200);
    this.world = new THREE.Group(); this.actors = new THREE.Group(); this.fxGroup = new THREE.Group();
    s.add(this.world, this.actors, this.fxGroup);
    // lights for the environment (figures use their own ink shader)
    s.add(Lit.track(new THREE.HemisphereLight('#7a5c96', '#3a1418', 2.4), 'intensity'));
    const moon = Lit.track(new THREE.DirectionalLight('#c4ccff', 2.6), 'intensity'); moon.position.copy(LightRig.moonDir).multiplyScalar(100); this.world.add(moon);
    const fire = Lit.track(new THREE.DirectionalLight('#ff7a3a', 1.3), 'intensity'); fire.position.set(20, 5, 30); this.world.add(fire);
    this.flashLight = new THREE.PointLight('#8ff4ff', 0, 12, 2); s.add(this.flashLight);
    // post
    WGPU.post(this, PostShader); this.resize();
  },
  resize() {
    const w = Math.max(1, window.innerWidth || 1280), h = Math.max(1, window.innerHeight || 720);
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.post.uniforms.uAspect.value = w / h;
    this.sizeKey = window.innerWidth + 'x' + window.innerHeight;
  },
  // The Cut-in's card (FX.cutIn): an ink card draws the scene's normals and depth into a target of its own, only on these frames (so it
  // costs nothing the rest of the time), and the post pass turns them into lines and hatching; the black card is the post pass alone
  cutFrame(im) {
    const P = this.post.uniforms, r = this.renderer;
    this.world.visible = true; this.fxGroup.visible = false; this.bloom.enabled = false; for (const m of inkMats) m.uniforms.uFlat.value = 0;
    P.uImpact.value = 0; P.uCut.value = 1; P.uCutBlack.value = im.black; P.uPol.value = im.pol; P.uSeed.value = im.seed;
    // the punch-in (HQ, 2026-10-30): an ink card renders toward the contact at 2.25×, so the figures fill it as ZZZ's close-ups do: a crop of
    // the same view (zoom and offset, never a turn: rule 5), undone once this frame is drawn
    // a contact off the screen or behind the camera (a body flung past the top, the partner's blow behind you): no punch-in, and the burst
    // pinned inside the frame at the nearest point, so the card is never lines converging on nothing (the guest's ONE, 2026-10-30)
    const p = this.toScreen(im.x, im.y, im.z), seen = p[2] < 1 && p[0] > 0 && p[0] < this.w && p[1] > 0 && p[1] < this.h;
    // a framing asked for (ONE, HQ 2026-10-30: "the card should show the two of you and what you broke"): the crop centred on every point
    // in front of the camera, zoomed to fit them with a margin (1× to 2.25×)
    if (!im.black && im.fit) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; for (const q of im.fit) { const s = this.toScreen(q[0], q[1], q[2]); if (s[2] >= 1) continue; n++; x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); }
      if (n >= 2) { const W = this.w, H = this.h, k = clamp(Math.min(W / ((x1 - x0) * 1.5 + 1), H / ((y1 - y0) * 1.5 + 1)), 1, 2.25), w = W / k, h = H / k;
        this.camera.setViewOffset(W, H, clamp((x0 + x1) / 2 - w / 2, 0, W - w), clamp((y0 + y1) / 2 - h / 2, 0, H - h), w, h); this.cutCrop = true; } }
    if (!im.black && seen && !this.cutCrop) { const k = 2.25, W = this.w, H = this.h, w = W / k, h = H / k;
      this.camera.setViewOffset(W, H, clamp(lerp(W / 2, p[0], 0.85) - w / 2, 0, W - w), clamp(lerp(H / 2, p[1], 0.85) - h / 2, 0, H - h), w, h); this.cutCrop = true; }
    const uv = this.toUV(im.x, im.y, im.z); if (!seen) { if (p[2] >= 1) { uv[0] = 1 - uv[0]; uv[1] = 1 - uv[1]; } uv[0] = clamp(uv[0], 0.12, 0.88); uv[1] = clamp(uv[1], 0.12, 0.88); } P.uImpactC.value.set(uv[0], uv[1]); const T = this.cutTones(im.color); P.uTone0.value.copy(T[0]); P.uTone1.value.copy(T[1]); P.uTone2.value.copy(T[2]);
    // (the ink card itself is drawn from the frame's own depth: js/webgpu/screen.js)
  },
  // the two tones of a cut-in from the moment's own hue (ZZZ: cyan on near-black, cream on burnt orange, white on black for a plain one),
  // meant as the colours seen: so each is run back through what the OutputPass does after (sRGB, ACES at the exposure), solved per channel
  cutTones(hex) {
    const C = this._tones || (this._tones = new Map()); if (C.has(hex)) return C.get(hex);
    const hsl = _cutC.set(hex).getHSL({}, THREE.SRGBColorSpace), dark = new THREE.Color().setHSL(hsl.h, hsl.s, 0.07, THREE.SRGBColorSpace), light = new THREE.Color().setHSL(hsl.h, hsl.s * 0.85, 0.88, THREE.SRGBColorSpace), hue = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.1), hsl.s > 0.1 ? 0.36 : 0.4, THREE.SRGBColorSpace);
    const out = [this.untone(dark), this.untone(light), this.untone(hue)]; C.set(hex, out); return out;
  },
  untone(c) { // the inverse of three's ACESFilmicToneMapping: out = OUT * fit(IN * x * k), fit(v) = (v² + 0.0245786v − 0.000090537) / (0.983729v² + 0.432951v + 0.238081)
    const y = _v2.set(c.r, c.g, c.b).applyMatrix3(ACES_OUT_INV), k = this.renderer.toneMappingExposure / 0.6;
    for (const a of ['x', 'y', 'z']) { const v = Math.min(0.97, Math.max(0, y[a])), A = 1 - 0.983729 * v, B = 0.0245786 - 0.432951 * v, Cc = -(0.000090537 + 0.238081 * v); y[a] = (-B + Math.sqrt(B * B - 4 * A * Cc)) / (2 * A); }
    y.applyMatrix3(ACES_IN_INV).multiplyScalar(1 / k); return new V3(Math.max(0, y.x), Math.max(0, y.y), Math.max(0, y.z));
  },
  // project a world point to CSS pixels
  toScreen(x, y, z, out = [0, 0, 0]) {
    _v1.set(x, y, z).project(this.camera);
    out[0] = (_v1.x * 0.5 + 0.5) * this.w; out[1] = (-_v1.y * 0.5 + 0.5) * this.h; out[2] = _v1.z;
    return out;
  },
  toUV(x, y, z) { _v1.set(x, y, z).project(this.camera); return [_v1.x * 0.5 + 0.5, _v1.y * 0.5 + 0.5, _v1.z < 1]; },

  render() {
    if (typeof HeroFigure !== 'undefined') HeroFigure.finishAll(); // (the heroes' bodies a worker was finishing: dress.js bodyStart)
    const P = this.post.uniforms;
    P.uTime.value = Time.real;
    // impact frames: strip the world away, figures go flat ink, then invert
    const im = FX.impact; P.uCut.value = 0;
    if (im && im.cut) this.cutFrame(im);
    else if (im && im.mode !== 'negative') {
      const phase = im.t / im.dur;
      const mode = im.mode === 'black' ? 4 : im.mode === 'color' ? 3 : im.mode === 'release' ? 2 : im.mode === 'due' ? (phase < 0.5 ? 2 : 1) : (phase < 0.5 ? 1 : 2);
      this.world.visible = false; this.fxGroup.visible = false;
      this.scene.background.set('#f4efe4'); this.scene.fog.density = 0;
      for (const m of inkMats) { m.uniforms.uFlat.value = 1; m.uniforms.uFlatColor.value.set('#050407'); }
      P.uImpact.value = mode; P.uImpactCol.value.set(im.color); P.uSeed.value = im.seed; P.uAccentAng.value = im.ang; P.uImpStyle.value = im.style || 0;
      const uv = this.toUV(im.x, im.y, im.z); P.uImpactC.value.set(uv[0], uv[1]);
      this.bloom.enabled = false;
    } else {
      this.world.visible = true; this.fxGroup.visible = true;
      this.scene.background.copy(this.bg).multiplyScalar(FX.lit); this.scene.fog.density = World.fogDensity;
      this.scene.fog.color.copy(World.fogColor).multiplyScalar(FX.lit);
      for (const m of inkMats) m.uniforms.uFlat.value = 0;
      P.uImpact.value = im && im.mode === 'negative' ? 5 : 0; // (the negative card keeps the world: only the post inverts it)
      this.bloom.enabled = Gfx.bloomOn(); // (Settings → Graphics → Bloom)
    }
    Lit.apply(FX.lit);
    // transient flash light
    const fi = LightRig.flashI;
    this.flashLight.intensity = fi * 10; this.flashLight.position.copy(LightRig.flashPos); this.flashLight.color.copy(LightRig.flashColor);
    for (const m of inkMats) m.uniforms.uFlashI.value = fi * 1.4;
    // speed lines / shock / chroma / split
    // Directional alignment mask for Vee's radial speed-tunnel & perimeter speed-lines: full throttle when looking down her travel corridor
    // (play chase cam), gracefully stepped back on side/front orbits so her silhouette stays razor-sharp instead of washing out broadside!
    const mfx = Settings.get('motionFx'), flz = Settings.get('flashes');
    let dirAlign = 1;
    if (Player.hero === 'vee' && (FX.streak > 0 || FX.speedLines > 0)) {
      const hsp = Math.hypot(Player.vx, Player.vz);
      if (hsp > 8) {
        this.camera.getWorldDirection(_v1);
        const dot = (_v1.x * Player.vx + _v1.z * Player.vz) / hsp;
        dirAlign = sstep(0.18, 0.78, dot);
      }
    }
    P.uSpeed.value = FX.speedLines * mfx * dirAlign;
    if (FX.speedLines > 0) { const uv = this.toUV(FX.speedCenter[0], FX.speedCenter[1], FX.speedCenter[2]); P.uSpeedC.value.set(uv[0], uv[1]); }
    P.uShock.value = FX.shock ? FX.shock.a * mfx : 0;
    if (FX.shock) { const uv = this.toUV(FX.shock.x, FX.shock.y, FX.shock.z); P.uShockC.value.set(uv[0], uv[1]); P.uShockR.value = FX.shock.r; }
    P.uChroma.value = FX.chroma * Settings.get('motionFx');
    P.uBlur.value = FX.blur * mfx; // (a zoom blur is a motion effect too: with motionFx 0 the rush's launch still blurred the frame)
    if (FX.blur > 0) { const uv = this.toUV(FX.blurCenter[0], FX.blurCenter[1], FX.blurCenter[2]); P.uBlurC.value.set(uv[0], uv[1]); }
    P.uStreak.value = FX.streak * mfx * dirAlign; if (FX.streak > 0) { const a = this.toUV(FX.streakC[0], FX.streakC[1], FX.streakC[2]), h = this.toUV(FX.streakHole[0], FX.streakHole[1], FX.streakHole[2]); P.uStreakC.value.set(a[0], a[1]); P.uHole.value.set(h[0], h[1]); } // (the lights' trails: fx.js streak)
    if (FX.split) {
      const s = FX.split, u = s.t / s.dur;
      P.uSplit.value = (u < 0.12 ? Ease.outExpo(u / 0.12) : 1 - Ease.inOutCubic((u - 0.12) / 0.88)) * mfx;
      P.uSplitAng.value = s.ang; P.uSplitN.value = s.count;
      const uv = this.toUV(s.x, s.y, s.z); P.uSplitC.value.set(uv[0], uv[1]);
    } else P.uSplit.value = 0;
    P.uGather.value = Game.gatherK || 0;
    P.uMurk.value = Settings.get('grade'); P.uGrain.value = 0.035 * Settings.get('grain'); // off by default (the user: the noise over the whole image isn't great)
    P.uFlood.value = FX.flood; if (FX.flood > 0) P.uFloodCol.value.set(FX.floodCol);
    P.uSpeckle.value = Settings.get('speckle') ? 1 : 0;
    P.uLine.value = 0;
    if (FX.line) { // the line: red on the black card, then white-gold, fading; it follows its world point up and down the screen
      const L = FX.line, u = L.t / L.dur; _v1.set(L.x, L.y, L.z).project(this.camera);
      if (_v1.z < 1) { P.uLine.value = (u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4) * Math.max(0.4, Settings.get('flashes')); P.uLineY.value = clamp01(_v1.y * 0.5 + 0.5); P.uLineCol.value.set('#ff2a3a').lerp(_lineC.set('#ffe6b0'), clamp01((L.t - 0.06) / 0.15)); }
    }
    P.uWhipA.value = FX.whipA; if (FX.whipA > 0) P.uWhip.value.set(FX.whipDir[0], FX.whipDir[1]);
    P.uRes.value.set(this.renderer.domElement.width || 1280, this.renderer.domElement.height || 720);
    const deathK = (Game.state === 'dead' || Game.state === 'deadmenu') && Game.deathAt ? clamp01((Time.real - Game.deathAt - 0.12) / 1.6) : 0; // dying: the colour drains, the view closes
    P.uGrey.value = Math.max(Player.dodgeRewardT > 0 ? 0.85 * clamp01(Player.dodgeRewardT / 0.3) : 0, FX.gForce * 0.3 * Settings.get('motionFx'), deathK * 0.9); // the G greys the edges
    P.uVig.value = 0.55 + FX.gForce * 0.9 * Settings.get('motionFx') + deathK * 0.6; // and closes the view in: tunnel vision on a hard climb
    P.uRed.value = Math.max(FX.redFlash * Math.max(0.35 * Math.min(1, flz * 2), flz), Player.hp < 30 && Game.state === 'play' ? (0.2 + 0.15 * heartbeat()) * flz : 0);
    P.uFlash.value = Math.min(1, FX.flash); P.uFlashCol.value.set(FX.flashColor); P.uDim.value = FX.blink > 0 ? 1 - CG.BLINK_K : 0;
    if (this.bloom) { // the blackout makes the light that's left bloom (Swell, approved). Settings → "The parry's darkness" (the user liked
      // all three options, 2026-10-05: "why dont we give player the option to choose"): Steady keeps the glow as it was through the
      // blackout; Tight a small, dim glow everywhere (the closest to pitch black)
      const dk = 1 - FX.lit, v = ['A', 'B', 'C'][Settings.get('parryGlow')] || 'A', base = this.bloomBase ?? (this.bloomBase = this.bloom.strength), thr = this.bloomThr ?? (this.bloomThr = this.bloom.threshold), rad = this.bloomRad ?? (this.bloomRad = this.bloom.radius);
      if (v === 'C') { this.bloom.strength = 0.35; this.bloom.threshold = 0.95; this.bloom.radius = 0.15; }
      else { this.bloom.radius = rad; this.bloom.strength = v === 'B' ? base : Math.min(1.25, base + dk * 0.55); this.bloom.threshold = v === 'B' ? thr : thr - dk * 0.2; }
    }
    WGPU.frame(this);
  },
};

// ─── Camera rig: third-person orbit with trauma shake, punch and kicks ───────
const BENCH_CAM_LAT = 0.9; // (the parry bench: metres the frame slides off her shoulder while a foe is within 16 m, render.js Cam.update)
const Cam = {
  yaw: Math.PI, pitch: 0.2, dist: 4.2, distTarget: 4.2, fovSpeed: 0, shoulder: 0.55,
  pos: new V3(0, 3, 8), look: new V3(), lookTarget: new V3(),
  trauma: 0, punch: 0, punchV: 0, kick: new V3(), kickV: new V3(), roll: 0, rollV: 0,
  fovBase: 58, idleT: 0, cine: null, focus: null, rushDrop: 0, rollBias: 0, slideDrop: 0, fovX: 0, lift: 0,
  addTrauma(t) { if (t >= 0.15) { this.joltAt(t); return; } this.trauma = Math.min(1, this.trauma + t); },
  // (Combat Gods, standard 11, Remake 4:36: a heavy hit gets a 1% jolt of the frame for 3 to 4 of the film's frames, then the camera is
  // still: the whole view shifted 1.1% of its height (8 to 20 px), no rotation and no ringing. A blow that would have added 0.15
  // trauma or more jolts instead (built in 2026-10-19, FB-1014); a lighter one keeps its faint shake; the parry's own snap and kick
  // stay. A new jolt waits for the last to end, so a held source shudders at the film's rate instead of buzzing)
  jolt: { t: 0, x: 0, y: 0 },
  joltAt(t) { const J = this.jolt; if (J.t > 0) return; const a = crand(0, TAU), k = CG.JOLT_H * lerp(0.75, 1.8, clamp01((t - 0.15) / 0.45)) * Settings.get('shake'); J.t = CG.JOLT; J.x = Math.cos(a) * k; J.y = Math.sin(a) * k; },
  // an angular kick: the view snaps along a blow and springs back (~150 ms). It moves only the look point and
  // never touches yaw, so it's a shake, not a turn.
  aimKick: { x: 0, y: 0, vx: 0, vy: 0 },
  snapKick(sx, sy, a) { const k = a * Settings.get('shake') * 30, L = Math.hypot(sx, sy) || 1; this.aimKick.vx += sx / L * k; this.aimKick.vy += sy / L * k; },
  punchZoom(a) { this.punchV += a * 30; },
  kickDir(dx, dy, dz, s) { this.kickV.x += dx * s; this.kickV.y += dy * s; this.kickV.z += dz * s; },
  tilt(r) { this.rollV += r * Settings.get('shake'); },
  forward(out = new V3()) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); },
  right(out = new V3()) { return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); },
  snapBehind(yaw) { this.yaw = yaw; },
  update(dt, look) {
    this.lastLook = look; // (a Counter's planning map reads the mouse while the camera is composed)
    const P = Player;
    // input look (mouse / arrows / right stick)
    const cine = Settings.get('cinematic') || (this.cine && this.cine.menu) ? this.cine : null; // cinematic cameras can be switched off (GDD 2); the title's shot stays
    const HL = P.hardLock && P.hardLock.alive && !cine && P.state !== 'gather' && !Game.release ? P.hardLock : null;
    const HP = P.def && P.def.cam && P.def.cam.pitch; // (a hero's own pitch range, [up, down] in radians: the club slice's third-person camera)
    if (look && !cine) {
      if (Abilities.open) Abilities.look(look[0], look[1]); // the ability wheel: the mouse points at an ability, and the camera holds still
      else if (HL) P.flickLock(look[0], dt); else this.yaw += look[0]; // locked: the camera frames you both, a flick moves the lock
      if (P.state === 'gather' && P.gatherForm === 'star') P.yaw += look[0]; // cinematic cameras off: the Star's aim turns with the view
      // the grapple's aiming camera (the user: "sometimes I wanna grapple onto something much higher but can't
      // look as high"): while you hold to aim, the view can tip almost straight up (and further down)
      const lo = HP ? HP[0] : lerp(-0.85, -1.4, this.aimK || 0), hi = HP ? HP[1] : lerp(0.95, 1.15, this.aimK || 0);
      if (!Abilities.open) this.pitch = clamp(this.pitch - look[1] * (P.aiming ? 0.8 : 1), lo, hi);
      if (Math.abs(look[0]) + Math.abs(look[1]) > 0.0005) this.idleT = 0;
    } else if (look && P.state === 'gather' && P.gatherForm === 'star') P.yaw += look[0]; // the Star's aim: the mouse turns it
    this.idleT += dt;
    // The camera never turns on its own: it's always the player's (GDD 2).
    // Speed widens the view instead: running, rushing, falling.
    const sp = Math.hypot(P.vx, P.vz), fall = Math.max(0, -P.vy);
    const rushF = (P.rush && P.coilT < 0 ? 6 + Math.min(10, P.rushBonus * 0.6) : 0) + (P.state === 'slide' ? 5 : 0) + (P.state === 'wallrun' ? 4 : 0) + (P.state === 'grapple' ? 5 + Math.min(10, Math.hypot(P.vx, P.vy, P.vz) * 0.3) : 0) + (P.state === 'ride' && Cycle.bike ? clamp((Math.abs(Cycle.bike.v) - 6) * 0.3, 0, 7) + (Cycle.bike.boostT > 0 ? 6 : 0) : 0) + (P.waveCamT > 0 ? 8 + (P.waveCamK || 1) * 2 : 0), coilF = -(P.rushCharge || 0) * 5;
    const spF = rushF ? Math.max(9, clamp((sp - 8) * 0.8, 0, 16)) : clamp((sp - 8) * 0.8, 0, 16); // the rush keeps its wide view as the burst bleeds
    // (Beat 3, Vee: her sprint opens the view a little more (~+4° at 10.5 m/s) and the camera drops 0.2 m; her rush drops it 0.72 m, the
    // low chase of the 009 Re:Cyborg run, its view opened +11° at 14 m/s to +15.5° at 28 (the camera close, game.js: she fills ~a quarter of the frame) (its own ramp: Clyde's two terms summed to +32°).
    // Walking and jogging, neither)
    const vee = P.hero === 'vee', ovCh = vee && VeeMove.overCharging(P);
    const veeFast = vee && P.onGround && (P.rush || sp > 12.2);
    const sprF = vee && P.sprint && !P.rush && P.coilT < 0 ? 2 * sstep(MV.RUN, MV.SPRINT, sp) : 0;
    // Supersonic FOV tear: +15° at Mach entry (15 m/s) -> +24° at 24 m/s -> +30° at deep overdrive (36+ m/s);
    // Iansan Running Overdrive charge pulls FOV taut (-6.5°) for spring-loaded tension without killing speed feel
    const veeSpeedF = 14 * sstep(11.6, 17.5, sp) + 10 * sstep(17.5, 26, sp) + 6 * sstep(26, 37, sp) + Math.min(3.5, (P.rushBonus || 0) * 0.12);
    const runF = veeFast ? Math.max(4, veeSpeedF - (ovCh ? 6.5 * clamp01(0.25 + 0.75 * (P.rushCharge || 0)) : 0)) : spF + rushF + coilF + sprF;
    this.fovSpeed = damp(this.fovSpeed, runF + clamp((fall - 15) * 0.25, 0, 12), veeFast ? 7.5 : 4, dt);
    const veeRush = vee && (P.rush || sp > 13.0) && P.onGround, high = vee && !P.rush && P.coilT < 0 ? sstep(12, 20, sp) : 0;
    const veeDrop = lerp(0.22, 0.76, sstep(11.6, 19.5, sp)) + 0.10 * sstep(21, 34, sp) + (ovCh ? 0.08 * (P.rushCharge || 0) : 0);
    const drop = P.onGround && (P.coilT < 0 || ovCh) ? (veeRush ? veeDrop : P.rush ? 0.75 : vee ? lerp(P.sprint ? 0.2 : 0, 0.42, high) : 0) : 0;
    this.rushDrop = damp(this.rushDrop, drop, veeRush ? 7.5 : 3, dt); // low to the tarmac while supersonic
    this.surgeLag = damp(this.surgeLag || 0, 0, 4.2, dt);
    const HC = (P.def && P.def.cam) || null, fpp = !!(P.fpp && !cine); // the hero's camera (Clyde: over his shoulder; first person)
    // a hero swap glides to the new hero's distance in ~0.4 s, not the ~1 s a distance change usually takes (2026-10-17, the user's wife: "It takes
    // longer than it needs to, to adjust switch"); the distance and the shoulder only, never the yaw (rule 5)
    if (this.heroWas && P.def !== this.heroWas) this.swapT = 0.5; this.heroWas = P.def; this.swapT = Math.max(0, (this.swapT || 0) - dt);
    this.aimK = damp(this.aimK || 0, P.aiming || (HC && HC.aim) ? 1 : 0, 9, dt);
    if (HP) this.pitch = clamp(this.pitch, HP[0], HP[1]);
    else if (!P.aiming && this.aimK < 0.98) this.pitch = clamp(this.pitch, lerp(-0.85, -1.4, this.aimK), lerp(0.95, 1.15, this.aimK)); // the range closes back smoothly
    // (the parry bench: with a foe within 16 m and no lock, the camera itself stands a little to her right, still looking where it looked, so
    // the one beyond her is seen past her body, not stacked behind her spine (the shoulder slides the whole frame: no parallax, no help);
    // game.js camDist's pull-back's own condition. No foe near: as it was)
    let benchLat = 0; if (typeof benchParry === 'function' && benchParry() && !HL && Game.state === 'play') { for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 16) { benchLat = BENCH_CAM_LAT; break; } }
    this.shoulder = damp(this.shoulder, (P.aiming ? 0.8 : HC ? HC.shoulder : 0.55) * (1 - (this.duelK || 0)), this.swapT > 0 ? 12 : 10, dt);
    this.benchLat = damp(this.benchLat || 0, benchLat, 4, dt);
    // springs
    this.punchV += (-300 * this.punch - 22 * this.punchV) * dt; this.punch += this.punchV * dt;
    this.kickV.addScaledVector(this.kick, -240 * dt).multiplyScalar(Math.exp(-16 * dt)); this.kick.addScaledVector(this.kickV, dt);
    { const k = this.aimKick; k.vx += (-420 * k.x - 26 * k.vx) * dt; k.vy += (-420 * k.y - 26 * k.vy) * dt; k.x += k.vx * dt; k.y += k.vy * dt; }
    // a roll the camera leans into and holds: away from a wall you run on (Titanfall), into a slide's steer, with a swing
    let rb = 0;
    if (P.state === 'wallrun' && P.wallN) { const r = this.right(_v2); rb = (P.stateT > MV.WALLRUN_T * 0.6 ? 0.08 : 0.22) * Math.sign(P.wallN[0] * r.x + P.wallN[1] * r.z); } // a real dutch on the wall, giving up before gravity does
    else if (P.state === 'slide') rb = clamp(-(P.vx * this.right(_v2).x + P.vz * this.right(_v2).z) * 0.006, -0.06, 0.06);
    else if (P.state === 'grapple') rb = clamp(-(P.vx * this.right(_v2).x + P.vz * this.right(_v2).z) * 0.008, -0.12, 0.12);
    else if (P.state === 'ride' && Cycle.bike) rb = clamp(-Cycle.bike.lean * 0.22, -0.12, 0.12); // on the cycle: the frame leans a little with the bike (a roll, never a turn: rule 5)
    else if (vee && P.onGround && sp > 12.5) { const r = this.right(_v2), lat = P.vx * r.x + P.vz * r.z, turn = P.vm?.run?.active ? (P.vm.run.turn || 0) : 0; rb = clamp((turn * sp * 0.0036 - lat * 0.0052) * sstep(12.5, 21, sp), -0.145, 0.145) * Settings.get('motionFx'); }
    if (cine && cine.roll) rb = cine.roll * Settings.get('motionFx'); // a composed shot can be dutched
    this.rollBias = damp(this.rollBias, rb, 6, dt);
    this.slideDrop = damp(this.slideDrop, P.state === 'slide' ? 0.55 : 0, 6, dt);
    this.rollV += (-200 * (this.roll - this.rollBias) - 16 * this.rollV) * dt; this.roll += this.rollV * dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.5);
    const shakeK = Settings.get('shake');
    const duelD = HL && this.duelK > 0.01 ? clamp((Math.hypot(HL.x - P.x, HL.z - P.z) / 2 + 1.5) / (Math.tan(R.camera.fov * Math.PI / 360) * R.camera.aspect), 3.2, 9) : 0; // (a duel: the two of you and 1.5 m each side, across the frame)
    { const spd = Math.hypot(P.vx, P.vy, P.vz); this.dist = damp(this.dist, this.focus ? this.focus.dist : duelD ? lerp(this.distTarget * Settings.get('camDist') * (HC ? HC.distK : 1), duelD, this.duelK) : this.distTarget * Settings.get('camDist') * (HC ? HC.distK : 1) * (P.state === 'ride' ? 0.8 : 1) * (typeof Touch !== 'undefined' && Touch.isUp ? 1.15 : 1) + (P.hero === 'vee' && P.onGround && P.rush ? 0 : clamp((spd - 14) * 0.05, 0, 1.4) * (P.onGround ? 0.4 : 1)), this.focus ? 2 : this.swapT > 0 ? 8 : P.hero === 'vee' && P.rush && P.coilT < 0 ? 6 : 3, dt); } // a fast body gets the space round it
    // the Star's blade of light: the view widens and rises with it (the whole camera moves up; it never tilts)
    const sc = P.starCam && ((P.state === 'gather' && P.gatherForm === 'star') || (Game.release && (Game.release.form === 'star' || Game.release.form === 'kagura' || Game.release.form === 'thunder')) || P.state === 'pull') ? P.starCam : null; // (Clyde's PULL: the view up with the one he put up, pull.js)
    this.fovX = damp(this.fovX, sc ? sc.fov : 0, sc && sc.fast ? 14 : 3, dt); this.lift = damp(this.lift, sc ? sc.lift : 0, 3, dt);
    const cam = R.camera;
    this.fovBase = Settings.get('fov');
    if (typeof Touch !== 'undefined' && Touch.isUp && R.w < R.h) this.fovBase = Math.min(100, Math.max(this.fovBase, 2 * Math.atan(Math.tan(Math.PI / 6) * R.h / R.w) * 180 / Math.PI)); // Play upright (touch.js): the view about 60° across, as on its side, not a 28° slit
    // The duel view (2026-11-09, the user: "ignore all existing notions"; dev/refs/lanes/2026-11-09-fable-review.md, finding 2). A lock put the
    // camera behind you, facing it: the two of you stacked along the view, and every pose, posed like the films' in the plane you fight
    // along, seen end-on (the play camera saw about 60% of a cut's change, a side camera 90%). Now a lock frames you both from the side, as
    // the films draw a duel ("exchanges play in a locked wide side shot"), and less so the more of them there are: alone with it, 77° round
    // from behind; one more within 11 m, about 42°; a crowd, 15° (a horde is read from behind and wide, as theirs is). It turns only on
    // your lock (your press), keeps to the side it was already on, and Settings → Camera → Duel view puts it back behind you.
    if (HL) {
      const axis = Math.atan2(P.x - HL.x, P.z - HL.z); let n = 0;
      if (Settings.get('duelView') !== false) { for (const e of Enemies.list) if (e.alive && e !== HL && e.state !== 'spawn' && Math.hypot(e.x - P.x, e.z - P.z) < 11) n++; }
      this.duelK = damp(this.duelK || 0, Settings.get('duelView') === false ? 0 : n === 0 ? 1 : n === 1 ? 0.55 : 0.2, 2.5, dt);
      if (!this.duelSide) this.duelSide = wrapAngle(this.yaw - axis) >= 0 ? 1 : -1;
      const want = axis + this.duelSide * this.duelK * 1.35; this.swing = Math.abs(wrapAngle(want - this.yaw));
      this.yaw += wrapAngle(want - this.yaw) * (1 - Math.exp(-5 * dt));
    } else { this.duelSide = 0; this.swing = 0; this.duelK = damp(this.duelK || 0, 0, 4, dt); }
    if (cine) {
      if (cine.cut && cine.cut !== this.lastCut) { this.lastCut = cine.cut; const ox = this.pos.x; this.pos.copy(cine.pos); this.look.copy(cine.look); FX.whip(Math.sign(cine.pos.x - ox) || 1, 0, 0.6); } // a hard cut, sold with a whip smear
      this.pos.lerp(cine.pos, 1 - Math.exp(-cine.k * dt));
      this.look.lerp(cine.look, 1 - Math.exp(-cine.k * dt));
      this.fromCine = true;
    } else {
      if (this.fromCine) { this.fromCine = false; this.blendT = 0.7; this.blendPos = (this.blendPos || new V3()).copy(this.pos); } // glide home from a composed shot, never cut
      if (this.focus) this.lookTarget.set(this.focus.x, this.focus.y, this.focus.z); // a point framed instead of the hero (Clyde's Dome: the fight he circles); still the player's yaw and pitch
      else this.lookTarget.set(P.x, P.y + (HC && HC.pivot != null ? HC.pivot : 1.35) + this.lift + (this.aimK || 0) * 0.3, P.z); // aiming: pivot about the head (a hero's profile may set its pivot: the slice's, the upper torso)
      if (HL) { const k = lerp(Math.min(0.3, 4 / (Math.hypot(HL.x - P.x, HL.z - P.z) || 1)), 0.5, this.duelK || 0); this.lookTarget.x += (HL.x - P.x) * k; this.lookTarget.z += (HL.z - P.z) * k; } // a little toward it, so you're both in frame (a duel: the point between you)
      this.dashLag = damp(this.dashLag || 0, P.state === 'dash' ? 1 : 0, P.state === 'dash' ? 30 : 5, dt);
      const airK = P.airK || 0, lagK = Math.max(this.dashLag, clamp01(this.surgeLag || 0) * 0.85), kf = lerp(10 + sp * 0.8, 6.2, lagK), ky = lerp(6 + fall * 0.5, 2.5, airK); // at speed the camera keeps up; on Mach launch it slingshots behind so she tears forward in frame
      this.look.x = damp(this.look.x, this.lookTarget.x, kf, dt);
      this.look.y = damp(this.look.y, this.lookTarget.y, ky, dt);
      this.look.z = damp(this.look.z, this.lookTarget.z, kf, dt);
      if (airK > 0) { const lim = 0.4 + 1.2 * airK; this.look.y = clamp(this.look.y, this.lookTarget.y - lim, this.lookTarget.y + lim); } // but never loses you
      const cp = Math.cos(this.pitch), d = this.dist * (1 - (this.aimK || 0) * clamp((-this.pitch - 0.45) / 0.95, 0, 0.6)); // looking steeply up while aiming: in close, so the view clears the roof
      const r = this.right(_v2);
      const dv = HC && HC.flat ? Math.min(d, HC.flat) : d; // (a profile's flat: past that distance the camera backs off level, never rising: the slice's combat pull-back)
      this.pos.set(this.look.x + Math.sin(this.yaw) * cp * d, this.look.y + Math.sin(this.pitch) * dv + (HC && HC.rise != null ? HC.rise : 0.4) - this.rushDrop - this.slideDrop, this.look.z + Math.cos(this.yaw) * cp * d).addScaledVector(r, this.shoulder + (this.benchLat || 0));
      if (this.surgeLag > 0.01 && sp > 8) { const mfx = Settings.get('motionFx'), ld = this.surgeLag * 1.15 * mfx; this.pos.x -= (P.vx / sp) * ld; this.pos.z -= (P.vz / sp) * ld; }
      // the swing camera (Imai's ODM cuts: the world turns round a flying body): on the rope, or flying fast, the camera
      // trails behind the sideways and vertical motion, so the city visibly swings past. Position lag, never a turn.
      { const flying = P.state === 'grapple' || (P.attack && P.attack.def && P.attack.def.momentum) || (P.airK || 0) > 0.2, lat = P.vx * r.x + P.vz * r.z, mfx = Settings.get('motionFx');
        this.swingX = damp(this.swingX || 0, flying ? clamp(-lat * 0.06, -1.3, 1.3) * mfx : 0, 3.5, dt); this.swingY = damp(this.swingY || 0, P.state === 'grapple' ? clamp(-P.vy * 0.04, -0.8, 0.8) * mfx : 0, 3.5, dt);
        this.pos.addScaledVector(r, this.swingX); this.pos.y += this.swingY; }
      // never through a wall or under the roof: pull in along the line from the player
      const k = World.rayFrac(this.look.x, this.look.y, this.look.z, this.pos.x, this.pos.y, this.pos.z);
      if (k < 1) this.pos.lerpVectors(this.look, this.pos, Math.max(0.12, k - 0.06));
      const gy = World.groundAt(this.pos.x, this.pos.z, this.look.y + 0.5);
      // (a profile's floorPull: looking up, the camera comes in along its line to the hero as it meets the floor, so the angle up is kept (the
      // dome over a hanging partner) instead of flattening against the floor)
      if (HC && HC.floorPull && this.pos.y < gy + 0.5 && this.look.y > gy + 0.6) this.pos.lerpVectors(this.look, this.pos, Math.max(0.35, (this.look.y - gy - 0.5) / (this.look.y - this.pos.y)));
      if (this.pos.y < gy + 0.5) this.pos.y = gy + 0.5;
      if (this.blendT > 0) { this.blendT = Math.max(0, this.blendT - dt); this.pos.lerpVectors(this.blendPos, this.pos, Ease.inOutSine(1 - this.blendT / 0.7)); }
      if (fpp) { const J = P.J; this.pos.set(J.head.x + J.faceF.x * 0.12, J.head.y + 0.04, J.head.z + J.faceF.z * 0.12); } // in his eyes (the view is the same yaw and pitch)
    }
    // the shake is rotational (a struck lens, not a wobbling rig): little position noise, most of it in the look
    // point and the roll; light cuts stay crisp and big blows rattle (trauma^2 * (0.6 + 0.4 trauma))
    const s = this.trauma * this.trauma * (0.6 + 0.4 * this.trauma) * shakeK, t = Time.real * 34;
    cam.position.copy(this.pos).addScaledVector(this.kick, shakeK);
    const bc = vee && !cine && !fpp && typeof VeeMove !== 'undefined' ? VeeMove.brakeCam(P, dt) : null; // (Vee's stop and pivot: the camera carried on, punched, jolted; veemove.js brakeCam)
    if (bc) { cam.position.x += bc.x; cam.position.z += bc.z; cam.position.addScaledVector(this.right(_v2), bc.sx); cam.position.y += bc.sy; }
    const J = this.jolt; if (J.t > 0) J.t = Math.max(0, J.t - dt); const jk = J.t > 0 ? 2 * Math.tan(cam.fov * Math.PI / 360) * this.dist : 0, jr = this.right(_v2); // (the jolt: a frame-height share, as world metres at the hero)
    if (jk) { cam.position.addScaledVector(jr, J.x * jk); cam.position.y += J.y * jk; }
    // Supersonic airflow micro-buffet above 21 m/s: tactile high-frequency Mach lens vibration
    const buf = vee && P.onGround && sp > 21 ? sstep(21, 36, sp) * shakeK * Settings.get('motionFx') : 0, bt = Time.real * 62;
    cam.position.x += Noise.n1(t) * 0.07 * s + Noise.n1(bt) * 0.014 * buf;
    cam.position.y += Noise.n1(t + 50) * 0.06 * s + Noise.n1(bt + 41) * 0.011 * buf;
    cam.position.z += Noise.n1(t + 90) * 0.07 * s + Noise.n1(bt + 83) * 0.014 * buf;
    const rr = this.right(_v2);
    if (fpp) { const cq = Math.cos(this.pitch); _v3.set(this.pos.x - Math.sin(this.yaw) * cq * 10, this.pos.y - Math.sin(this.pitch) * 10, this.pos.z - Math.cos(this.yaw) * cq * 10).addScaledVector(this.kick, shakeK); }
    else { _v3.copy(this.look).addScaledVector(this.kick, shakeK); if (!cine) _v3.addScaledVector(rr, this.shoulder * (this.blendT > 0 ? 1 - this.blendT / 0.7 : 1)); }
    _v3.addScaledVector(rr, (Noise.n1(t + 300) * 0.028 * s + this.aimKick.x) * this.dist); _v3.y += (Noise.n1(t + 400) * 0.022 * s + this.aimKick.y) * this.dist;
    if (jk) { _v3.addScaledVector(rr, J.x * jk); _v3.y += J.y * jk; } // (both ends moved together: the frame shifts, it doesn't turn: rule 5)
    if (bc) { _v3.x += bc.x; _v3.z += bc.z; _v3.addScaledVector(rr, bc.sx); _v3.y += bc.sy; }
    if (cine && cine.up) cam.up.copy(cine.up); else if (cam.up.y !== 1) cam.up.set(0, 1, 0); // (a composed shot may say which way is up: one looking straight down, ?fall=2's eclipse)
    cam.lookAt(_v3);
    cam.rotateZ(this.roll + Noise.n1(t + 200) * 0.055 * s + Noise.n1(bt + 130) * 0.005 * buf + (bc ? bc.rl : 0));
    this.airFov = damp(this.airFov || 0, (P.airK || 0) * 16, 4, dt); // big air: wide
    const rawFov = (this.fovBase + (fpp ? 14 : 0) + this.fovSpeed + this.fovX + this.airFov - (this.aimK || 0) * 7) * (1 - this.punch * Math.max(0.25, Settings.get('motionFx'))) + (cine ? cine.fovAdd || 0 : 0) + (bc ? bc.fo : 0);
    const fov = clamp(rawFov, 24, 96); // clamped cleanly so extreme overdrive widens dramatically without fisheye collapse
    World.fadeOccluders(cam.position, this.look, dt);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  },
};
