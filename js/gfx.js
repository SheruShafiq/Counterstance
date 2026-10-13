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
const Gfx = {
  pending: false, warming: null, last: null,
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
