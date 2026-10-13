'use strict';
// ─── Gfx: the shader burn (CS-139, the performance pass) ────────────────────────────────────────────────────────────────────────────
// The user, 2026-10-12: "Also shader burn? Maybe we should have a round of shader burn?" (FB-632; was CS-148: "the first Counter of a session
// compiles 2-7 shaders mid-play"). Measured the same day (dev/scenarios/shaders.js): 66 shader programs compiled in the middle of play, 33 on a
// fight's first frame (a ~4 s freeze on a cold browser), 13 on entering the town, 2-5 at each first enemy type, first Counter, Clyde's
// first shots. three.js compiles a program the first time a material is drawn, and the draw waits for it.
// So: whenever a mode starts (Game.begin), before its first frame, every material in the scene is compiled at once, in parallel where the
// browser can (KHR_parallel_shader_compile: compileAsync doesn't block), the game held still behind a line of text until they're ready.
// Settings → Performance → "Prepare shaders" (rule 10). Automated runs (navigator.webdriver: the checks and the harness, which drive frames
// by hand) skip it unless they ask for it (dev/scenarios/shaders.js calls Gfx.warm itself).
// ─── Graphics settings (CS-139, 2026-10-12/13) ──────────────────────────────────────────────────────────────────────────────────────────
// The user: "Not automated, I hate it when games auto scale me, have an auto option but make all these options like resolution and all
// the typical graphics configurations that AAA titles allow to be configurable"; "You can auto apply a preset setting based off of detected
// hardware, that's fine, but like I said everything should be fully manually tweakable"; "Switch auto resolution on phone to off as well".
// The resolution is a height (540p ... 2160p, or the screen's own), not a share of the screen: 75% was 1434 lines on the M4 Air's screen
// and 2160 on the 5K monitor (27-30 ms of GPU a frame there, 2026-10-12). Presets set the quality, never the resolution (as AAA menus do);
// the first launch picks both once from the device, then nothing changes by itself. Dynamic resolution is an option, off everywhere.
const RES_H = [540, 720, 900, 1080, 1440, 1800, 2160, 0]; // (0: the screen's own pixels)
const RES_NAMES = ['540p', '720p', '900p', '1080p', '1440p', '1800p', '2160p', 'NATIVE'];
const FPS_CAPS = [0, 30, 60, 90, 120];
const GFX_PRESETS = [ // Low, Medium, High (the game as it was), Ultra
  { aa: 0, bloomQ: 1, clothSim: false, bodies: 4, rubble: 300, decals: 0.5 },
  { aa: 1, bloomQ: 1, clothSim: true, bodies: 8, rubble: 600, decals: 0.75 },
  { aa: 2, bloomQ: 2, clothSim: true, bodies: 12, rubble: 900, decals: 1 },
  { aa: 2, bloomQ: 2, clothSim: true, bodies: 20, rubble: 1200, decals: 1.25 },
];
const GFX_KEYS = Object.keys(GFX_PRESETS[0]);
const Gfx = {
  pending: false, warming: null, last: null, dyn: 1, dynAcc: { t: 0, n: 0, hold: 0 },
  // ── the first launch: a preset and a resolution from the device, once ──
  detect() {
    let gpu = ''; try { const gl = R.renderer.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'); gpu = d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { /* unknown */ }
    const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
    const preset = phone ? 1 : /nvidia|geforce|rtx|radeon rx|radeon pro/i.test(gpu) ? 3 : /intel/i.test(gpu) && !/arc/i.test(gpu) ? 1 : 2; // (Apple M-series and the rest: High)
    return { gpu, phone, preset, resH: phone ? 1 : 4 }; // phone 720p (it drew ~670 lines on auto); desktop 1440p (the M4 Air's screen as it was)
  },
  firstRun() {
    if (Settings.get('gfxPreset') >= 0) return; // chosen before
    const d = this.detect(); this.detected = d;
    Settings.set('resH', d.resH); this.applyPreset(d.preset);
  },
  applyPreset(i) { const P = GFX_PRESETS[i]; if (!P) return; this.quiet = true; for (const k of GFX_KEYS) Settings.set(k, P[k]); this.quiet = false; Settings.set('gfxPreset', i); this.apply(); if (typeof Menu !== 'undefined' && Menu.syncSettings) Menu.syncSettings(); },
  // a knob moved by hand: the preset becomes Custom (unless it still matches one)
  touched() { if (this.quiet) return; const v = {}; for (const k of GFX_KEYS) v[k] = Settings.get(k); const i = GFX_PRESETS.findIndex((P) => GFX_KEYS.every((k) => P[k] === v[k])); Settings.set('gfxPreset', i >= 0 ? i : 4); },
  // ── applying ──
  apply() { this.applyRes(); this.applyAA(); this.applyBloom(); },
  pixelRatio() {
    const dpr = window.devicePixelRatio || 1, h = RES_H[Settings.get('resH')] ?? 1440, cssH = Math.max(1, window.innerHeight || 720);
    return Math.max(0.25, (h > 0 ? Math.min(dpr, h / cssH) : dpr) * (Settings.get('dynRes') ? this.dyn : 1));
  },
  applyRes() {
    if (!R.renderer) return; const pr = this.pixelRatio();
    if (Math.abs(R.renderer.getPixelRatio() - pr) > 0.005) { R.renderer.setPixelRatio(pr); if (R.composer && R.composer.setPixelRatio) R.composer.setPixelRatio(pr); R.resize(); }
  },
  applyAA() { const t = R.composer && R.composer.renderTarget1; if (!t || !R.renderer.capabilities.isWebGL2) return; const n = [0, 2, 4][Settings.get('aa')] ?? 4; if (t.samples !== n) { t.samples = n; t.dispose(); } },
  // bloom at half resolution (Low) or full (High); off is R.render's (it re-enables bloom every frame outside impact frames)
  applyBloom() {
    const b = R.bloom; if (!b) return;
    if (!b._setSize) { b._setSize = b.setSize.bind(b); b.setSize = (w, h) => { const k = Settings.get('bloomQ') === 1 ? 0.5 : 1; b._setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); }; }
    const q = Settings.get('bloomQ'); if (this.bloomQ !== q) { this.bloomQ = q; R.resize(); }
  },
  bloomOn() { return Settings.get('bloomQ') > 0; },
  // the frame-rate cap: Game.frame skips a display frame that comes sooner than the cap allows (a 1 ms margin for the display's jitter)
  skip(now) { const cap = FPS_CAPS[Settings.get('fpsCap')] || 0; if (!cap) return false; if (now - (this.drawnAt || 0) < 1000 / cap - 1) return true; this.drawnAt = now; return false; },
  // dynamic resolution (opt-in, off by default everywhere): fewer pixels while frames run long, back up while they hold. The target is the
  // cap if one is set, else 60; measured over 2 s, raw frame intervals
  dynTick(dtRaw) {
    if (!Settings.get('dynRes')) { if (this.dyn !== 1) { this.dyn = 1; this.applyRes(); } return; }
    const Q = this.dynAcc; Q.t += dtRaw; Q.n++; if (Q.t < 2) return;
    const avg = Q.t / Q.n, goal = 1 / (FPS_CAPS[Settings.get('fpsCap')] || 60); Q.t = 0; Q.n = 0; Q.hold = Math.max(0, Q.hold - 2);
    if (avg > goal * 1.25 && this.dyn > 0.5) { this.dyn = Math.max(0.5, this.dyn - 0.1); Q.hold = 10; this.applyRes(); }
    else if (avg < goal * 1.08 && !Q.hold && this.dyn < 1) { this.dyn = Math.min(1, this.dyn + 0.05); this.applyRes(); }
  },
  // Game.begin calls this: warm before the next frame
  warmSoon() { if (Settings.get('shaderBurn') === false || navigator.webdriver) return; this.pending = true; },
  // Every material in the scene compiled as the scene pass will draw it (into the composer's target: no tone mapping, linear output; the
  // program keys differ from the screen's), then the post passes (one frame of the composer, drawn and thrown away).
  async warm() {
    const r = R.renderer, t0 = performance.now(), n0 = (r.info.programs || []).length, rt = r.getRenderTarget();
    try {
      r.setRenderTarget(R.composer.renderTarget1);
      await r.compileAsync(R.scene, R.camera);
    } finally { r.setRenderTarget(rt); }
    R.render(); // the post passes (bloom's 7, the grade, the output: 10 programs) compile on the composer's first frame; this one is drawn over
    this.last = { ms: Math.round(performance.now() - t0), programs: (r.info.programs || []).length - n0 };
    return this.last;
  },
  // Game.frame asks this first: while shaders compile, nothing moves (the simulation would run blind); a line says why
  hold() {
    if (this.pending && !this.warming) {
      this.pending = false; this.note(true);
      this.warming = this.warm().catch((e) => console.error('shader burn', e)).finally(() => { this.warming = null; this.note(false); Game.lastT = performance.now(); });
    }
    return !!this.warming;
  },
  note(on) {
    let el = this.el; if (!el && on) { el = this.el = document.createElement('div'); el.id = 'gfx-note'; el.textContent = 'Preparing shaders';
      el.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);font:600 12px/1 system-ui,sans-serif;letter-spacing:.32em;text-transform:uppercase;color:#ffc779;opacity:.8;pointer-events:none;z-index:50'; document.body.appendChild(el); }
    if (el) el.hidden = !on;
  },
};
