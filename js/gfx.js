'use strict';
// ─── Gfx: the graphics settings, the shader burn, the A/B ────────────────────────────────────────────────────────────────────────────────
// The shader burn (CS-139; was CS-148). The user, 2026-10-12: "Also shader burn? Maybe we should have a round of shader burn?"; then, 2026-10-13,
// of the first version (it compiled each fight's shaders behind a "Preparing shaders" line before the fight): "Why are shaders being pepped before
// a fight... do it once when the game is fist started and even then don't force it, let user know what the up and downsides are of doing it vs
// not and if they don't always have it as an option in the menu with a performance warning next to it." So the first launch asked (Gfx.ask),
// until a stranger's first screen turned out to be that wall of text (2026-10-14, after two strangers from the trailer couldn't play on a
// phone); the user then: "Move it". Now they are prepared at every launch, behind the page's one loading screen (main.js), never before a fight, unless switched off
// in Settings → Graphics, whose row carries the warning. Measured 2026-10-12 (dev/scenarios/shaders.js): 66 shader programs compiled in the middle of play, 33 on
// a fight's first frame (~4 s on a cold browser, ~0.2 s on a warm one), 13 entering the town, 2-5 at each first enemy type and first Counter.
// "Once" is once a launch: a browser keeps compiled shaders only while the page is open (Chrome and the desktop shell also keep a disk cache,
// which makes the next launch's compiling quicker; Safari keeps less).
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
  last: null, dyn: 1, dynAcc: { t: 0, n: 0, hold: 0 },
  // ── the first launch: a preset and a resolution from the device, once ──
  // the GPU's name: WebGPU's adapter, or the WebGL 2 backend's context (the old renderer's getContext() is gone: it threw here and in the
  // F4 report on WebGPU, 2026-11-27)
  gpuName() {
    try { const a = window.WGPU && WGPU.adapter && WGPU.adapter.info; if (a) return [a.vendor, a.architecture, a.device, a.description].filter(Boolean).join(' ') || 'WebGPU'; } catch (e) { /* unknown */ }
    try { const gl = this.gl(), d = gl && gl.getExtension('WEBGL_debug_renderer_info'); if (d) return String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)); } catch (e) { /* unknown */ }
    return (typeof FallDiag !== 'undefined' && FallDiag.glName && FallDiag.glName()) || ''; // (before the WebGL 2 renderer has its context: a throwaway one's name)
  },
  gl() { const r = R.renderer, b = r && r.backend; if (b && b.gl) return b.gl; const c = r && r.getContext && r.getContext(); return c && c.getExtension ? c : null; }, // (a WebGL context, if the frame has one)
  // the GPU's queue drained: WebGPU's submitted work done, or WebGL's finish
  async drain() { const b = R.renderer && R.renderer.backend; if (b && b.device) { await b.device.queue.onSubmittedWorkDone(); return; } const gl = this.gl(); if (gl) gl.finish(); },
  // (2026-12-08, the perf report: a Core Ultra's integrated Arc read as a discrete card, High at 1440p and 4x; the name and the WebGL
  // model together, so WebGPU's family alone ("intel xe-lpg") still says which. A discrete Arc is matched by name (A/B and three digits,
  // or its Xe-HPG architecture); every other Intel is integrated: Medium, 1080p, anti-aliasing off. Apple: High, 4x, 1080p. NVIDIA and
  // AMD's cards as they were)
  detect() {
    const gpu = this.gpuName(), all = gpu + ' ' + ((typeof FallDiag !== 'undefined' && FallDiag.glName && FallDiag.glName()) || '');
    const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
    const arc = /\barc\b.*\b[ab]\d{3}\b|\bxe2?-hpg\b/i.test(all), igpu = /intel/i.test(all) && !arc && !/nvidia|geforce|radeon/i.test(gpu), apple = /apple/i.test(all);
    const preset = phone || igpu ? 1 : /nvidia|geforce|rtx|radeon rx|radeon pro/i.test(all) ? 3 : 2; // (Apple M-series and the rest: High)
    // (2026-12-09, perf slice 2: a laptop's chip starts at 1080p: the director's 4060 laptop drew 2737x1440 at dpr 2.25. Its preset,
    // anti-aliasing and the rest as a desktop card's. Matched in WebGL's model string: NVIDIA's "Laptop GPU", "Max-Q", "Mobile", the
    // laptop-only MX and the old GTX ...M; AMD's RX ...M and ...S ("RX 6800M", "RX 7600S") and its integrated Radeons ("Radeon(TM)
    // Graphics", "Radeon 780M Graphics", "Radeon Vega 8 Graphics"). Not matched: desktop cards, Radeon Pro, Intel (its own class above))
    const laptop = !phone && !igpu && (/nvidia|geforce|rtx/i.test(all) && /\b(laptop|max-q|mobile|mx\s?\d{3}|gtx\s?\d{3,4}m)\b/i.test(all)
      || /radeon/i.test(all) && (/\b(laptop|mobile)\b|\brx\s?\d{4}\s?[ms]\b/i.test(all) || /radeon(\(tm\))?\s+(\d{3}m\s+|vega\s?\d*\s+)?graphics/i.test(all)));
    return { gpu: all.trim(), phone, igpu, apple, laptop, preset, resH: phone ? 1 : igpu || apple || laptop ? 3 : 4, aa: igpu ? 0 : null }; // phone 720p (it drew ~670 lines on auto); desktop 1440p, 1080p on integrated Intel, Apple and laptop chips
  },
  DETECT_V: 3, // (the detection's version: a device classed anew by a newer detection is set up again once, unless the player chose Custom. 2: integrated Intel, Apple; 3: laptop chips)
  firstRun() {
    const was = Settings.get('gfxPreset'), v = Settings.get('gfxDetect') || 0;
    if (was >= 0 && (was === 4 || v >= this.DETECT_V)) return; // chosen before (Custom is never overwritten)
    const d = this.detect(); this.detected = d;
    // (one who has played before is set up again only for what a newer detection classes anew since their version: integrated Intel and
    // Apple wholly (2), a laptop chip's resolution only (3); the others keep theirs)
    if (was < 0 || (v < 2 && (d.igpu || d.apple))) { this.quiet = true; Settings.set('resH', d.resH); this.quiet = false; this.applyPreset(d.preset); if (d.aa != null) { this.quiet = true; Settings.set('aa', d.aa); this.quiet = false; this.apply(); } }
    else if (d.laptop && v < 3 && Settings.get('resH') === 4 && !Settings.get('resHHand')) { this.quiet = true; Settings.set('resH', d.resH); this.quiet = false; } // (a resolution set by hand stays: js/menu.js marks it)
    Settings.set('gfxDetect', this.DETECT_V);
  },
  applyPreset(i) { const P = GFX_PRESETS[i]; if (!P) return; this.quiet = true; for (const k of GFX_KEYS) Settings.set(k, P[k]); this.quiet = false; Settings.set('gfxPreset', i); this.apply(); if (typeof Menu !== 'undefined' && Menu.syncSettings) Menu.syncSettings(); },
  // a knob moved by hand: the preset becomes Custom (unless it still matches one)
  touched() { if (this.quiet) return; const v = {}; for (const k of GFX_KEYS) v[k] = Settings.get(k); const i = GFX_PRESETS.findIndex((P) => GFX_KEYS.every((k) => P[k] === v[k])); Settings.set('gfxPreset', i >= 0 ? i : 4); },
  // ── applying ──
  apply() { this.applyRes(); this.applyAA(); this.applyBloom(); if (typeof Title !== 'undefined' && Title.resize) Title.resize(); }, // (the title's own size capped by the same resolution, js/title.js)
  pixelRatio() {
    // the screen's own pixels at any page zoom where the browser tells (util.js PixelBox): at Native, or capped at the screen, the canvas then
    // lands exactly on the screen's grid instead of being resampled (2026-10-14)
    if (!this.exactPR && R.renderer && typeof PixelBox !== 'undefined') this.exactPR = PixelBox.watch(R.renderer.domElement, () => this.applyRes());
    const dpr = (this.exactPR && this.exactPR()) || window.devicePixelRatio || 1, h = RES_H[Settings.get('resH')] ?? 1440, cssH = Math.max(1, window.innerHeight || 720);
    return Math.max(0.25, (h > 0 ? Math.min(dpr, h / cssH) : dpr) * (Settings.get('dynRes') ? this.dyn : 1));
  },
  applyRes() {
    if (!R.renderer) return; const pr = this.pixelRatio();
    if (Math.abs(R.renderer.getPixelRatio() - pr) > 0.005) { R.renderer.setPixelRatio(pr); if (R.composer && R.composer.setPixelRatio) R.composer.setPixelRatio(pr); R.resize(); }
  },
  // The scene pass's multisampling (js/webgpu/boot.js), live on either backend (2026-12-08: the row did nothing, 4x was fixed). WebGPU
  // draws 1 or 4 samples, nothing between (three r187 WebGPUUtils.getSampleCount): there Off or 4x, saved 1 and 2 both 4x, so a saved
  // Medium keeps the picture it had. WebGL 2: Off, 2x, 4x. ?aa=0 and ?ssr=1 still mean none.
  aaLive() { return !!(window.WGPU && WGPU.scenePass && WGPU.scenePass.renderTarget); },
  aaSteps() { return window.WGPU && (WGPU.backend === 'webgpu' || (!WGPU.backend && WGPU.adapter && !WGPU.forceGL)) ? 2 : 3; }, // (Off/4x, or Off/2x/4x)
  aaSamples() { if (window.WGPU && WGPU.aaForced0) return 0; const a = Settings.get('aa') | 0; return this.aaSteps() === 2 ? (a > 0 ? 4 : 0) : [0, 2, 4][a] ?? 4; },
  // A change of samples changes the scene pass's depth texture from multisampled to not (or back). Every shader that reads that depth (the air,
  // the reflections) was generated and laid out for the old kind, and three keys its node builds by the material and the scene, not the
  // texture's samples: they were reused, the device refused every frame after ("Sample count (1) of [Texture "depth"] doesn't match
  // expectation (multisampled: 1)"), and nothing drew (the user, 2026-12-11). The renderer's context version is part of every render object's
  // key, so bumping it makes each build again against the new target, made behind the veil (main.js PlaceWarm.warmNow)
  applyAA() {
    if (!this.aaLive()) return; const P = WGPU.scenePass, t = P.renderTarget, n = this.aaSamples(); if ((t.samples | 0) === n) return;
    P.options.samples = n; t.samples = n; t.dispose();
    if (R.renderer.contextNode) R.renderer.contextNode.needsUpdate = true;
    if (WGPU.frames > 0 && typeof PlaceWarm !== 'undefined') PlaceWarm.warmNow(); // (made again behind the veil, the place or the title's world: main.js)
  },
  // bloom at half resolution (Low) or full (High); off is R.render's (it re-enables bloom every frame outside impact frames)
  applyBloom() {
    // r187's bloom node sizes itself to the frame at its own scale: Full is its 0.5 (the look as it is), Half a quarter
    const node = window.WGPU && WGPU.glow; if (node && node.setResolutionScale) { const k = Settings.get('bloomQ') === 1 ? 0.25 : 0.5; if (node.getResolutionScale() !== k) node.setResolutionScale(k); return; }
    const b = R.bloom; if (!b) return;
    if (!b._setSize) { b._setSize = b.setSize.bind(b); b.setSize = (w, h) => { const k = Settings.get('bloomQ') === 1 ? 0.5 : 1; b._setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); }; }
    const q = Settings.get('bloomQ'); if (this.bloomQ !== q) { this.bloomQ = q; R.resize(); }
  },
  bloomOn() { return Settings.get('bloomQ') > 0; },
  // the frame-rate cap: Game.frame skips a display frame that comes sooner than the cap allows (a 1 ms margin for the display's jitter)
  skip(now) { this.vsync(now); const cap = FPS_CAPS[Settings.get('fpsCap')] || 0; if (!cap) return false; if (now - (this.drawnAt || 0) < 1000 / cap - 1) return true; this.drawnAt = now; return false; },
  // The display's refresh rate, measured from the display frames' own intervals (every frame from the first, the loading screen and the
  // title included): each 2 s window's shortest steady interval (its 10th percentile, if a fifth of the window sits within 8% of it),
  // snapped to the nearest common rate and the highest kept. A frame can't come sooner than the refresh, so a GPU-bound scene (35 fps
  // in play) never lowers it; never below 60. Measured anew when the screen changes (a window moved to another display)
  HZ: [60, 75, 90, 100, 120, 144, 165, 240],
  vsync(now) {
    const V = this.vs || (this.vs = { at: 0, d: [], t: 0, hz: 0, scr: '' }), dt = V.at ? now - V.at : 0; V.at = now; if (!(dt > 2 && dt < 250)) return;
    V.d.push(dt); V.t += dt; if (V.t < 2000) return;
    const scr = screen.width + 'x' + screen.height + '@' + devicePixelRatio; if (scr !== V.scr) { V.scr = scr; V.hz = 0; }
    const d = V.d.sort((a, b) => a - b), p = d[Math.floor(d.length * 0.1)], near = d.filter((x) => Math.abs(x - p) < p * 0.08).length; V.d = []; V.t = 0;
    if (near < d.length * 0.2) return; const hz = this.HZ.reduce((b, h) => (Math.abs(Math.log(h * p / 1000)) < Math.abs(Math.log(b * p / 1000)) ? h : b));
    V.hz = Math.max(V.hz, hz);
  },
  displayHz() { return (this.vs && this.vs.hz) || 0; },
  // dynamic resolution (opt-in, off by default everywhere): fewer pixels while frames run long, back up while they hold. The target is the
  // cap if one is set, else 60, never above the display's measured rate (2026-12-09: a 120 cap on a 60 Hz screen read every frame as late
  // and took it to half resolution in ~9 s); measured over 2 s, raw frame intervals
  dynTick(dtRaw) {
    if (!Settings.get('dynRes')) { if (this.dyn !== 1) { this.dyn = 1; this.applyRes(); } return; }
    const Q = this.dynAcc; Q.t += dtRaw; Q.n++; if (Q.t < 2) return;
    const hz = this.displayHz(), want = FPS_CAPS[Settings.get('fpsCap')] || 60, goal = 1 / (hz ? Math.min(want, hz) : want), avg = Q.t / Q.n; Q.t = 0; Q.n = 0; Q.hold = Math.max(0, Q.hold - 2);
    if (avg > goal * 1.25 && this.dyn > 0.5) { this.dyn = Math.max(0.5, this.dyn - 0.1); Q.hold = 10; this.applyRes(); }
    else if (avg < goal * 1.08 && !Q.hold && this.dyn < 1) { this.dyn = Math.min(1, this.dyn + 0.05); this.applyRes(); }
  },
  // ── A and B, and what each costs (the user, 2026-10-12: "I want state of the art configurations, match the last of us levels of
  // configurations with A|B preivews"; and the idea they liked: "every option shows its measured cost on your machine"). Better than a
  // picture taken once: the frame you paused on, drawn both ways, zoomed on your hero, a wipe between them (drag across it), each side's
  // frame time measured here (the scene and the hero's body, 8 frames each, waited for: gl.finish). Settings from the title have no fight
  // to draw, so the block says to pause in one. "Measure every option" times every value of every row and writes it under the row.
  COST_KEYS: ['resH', 'aa', 'bloomQ', 'clothSim'], costs: {}, // (the rows whose values are timed)
  canAB() { return R.renderer && (Game.state === 'paused' || Game.state === 'play') && !(typeof Title !== 'undefined' && Title.on && Game.state === 'title'); },
  knobs() { const o = {}; for (const k of [...GFX_KEYS, 'resH']) o[k] = Settings.get(k); return o; },
  setKnobs(o) { for (const k in o) Settings.v[k] = o[k]; this.apply(); }, // (straight into the values: no Custom, no new A/B)
  async frameMs(n = 6) { // one batch of n frames, waited for (the GPU drained), after 3 untimed ones (a switch reallocates the targets; their first use isn't the cost)
    const one = () => { Player.render(); R.render(); }; for (let i = 0; i < 3; i++) one(); await this.drain();
    const t0 = performance.now(); for (let i = 0; i < n; i++) one(); await this.drain(); return (performance.now() - t0) / n;
  },
  // Values timed in turns (A, B, A, B...), the median of each: a fanless Air's GPU speeds up and slows down with heat and with whatever else
  // runs (2026-10-13: the same 4K frame read 12 ms one hour and 6 the next), and turns put the drift on every value alike
  async timeIn(states, rounds = 5) { const t = states.map(() => []); for (let r = 0; r < rounds; r++) for (const [k, st] of states.entries()) { this.setKnobs(st); t[k].push(await this.frameMs()); } return t.map((a) => { a.sort((x, y) => x - y); return { ms: a[a.length >> 1], spread: a[a.length - 1] - a[0] }; }); },
  // (the A/B wipe went 2026-10-13, night: "it's not supposed to A|B, there's no A to compare to"; each setting shows itself live beside the list
  // now, js/preview.js. What stays of it is the cost: "Measure every option" times each value here and writes it under its row)
  html() { return `<div class="gx-ab" style="margin:6px 0 10px"><span class="st-btn" id="gx-meas" data-gx>Measure every option</span> <span id="gx-st" class="sh-dim" style="font-size:12px"></span></div>`; },
  mount(root) { const m = root.querySelector('#gx-meas'); if (m) m.onclick = (e) => { e.stopPropagation(); this.measureAll(); }; }, // (the shell drew the Graphics section)
  tick() { return new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); }); }, // a yield that lets the status line paint (a MessageChannel: the harness's setTimeout runs on the game's clock)
  async measureAll() {
    if (this.measuring) return; const st = document.getElementById('gx-st'); if (!this.canAB()) { if (st) st.textContent = 'pause in a fight first'; return; }
    this.measuring = true; const now = this.knobs(), vals = { resH: [0, 1, 2, 3, 4, 5, 6, 7], aa: [0, 1, 2], bloomQ: [0, 1, 2], clothSim: [false, true] }, names = { resH: RES_NAMES, aa: ['Off', '2×', '4×'], bloomQ: ['Off', 'Half', 'Full'], clothSim: ['Off', 'On'] };
    try {
      for (const k of this.COST_KEYS) { if (st) st.textContent = `measuring ${k}…`; await this.tick(); if (k === 'aa' && !this.aaLive()) continue; this.costs[k] = (await this.timeIn(vals[k].map((v) => ({ ...now, [k]: v })))).map((x) => x.ms); }
    } finally { this.setKnobs(now); R.render(); this.measuring = false; }
    if (st) st.textContent = 'done: each row says what its choices cost here';
    const rowOf = { resH: 's-resh', aa: 's-aa', bloomQ: 's-bloomq', clothSim: 's-clothsim' };
    for (const k in this.costs) { const el = document.getElementById(rowOf[k]), d = el && el.closest('.set') && el.closest('.set').querySelector('.d'); if (!d) continue; d.dataset.base = d.dataset.base || d.textContent;
      d.textContent = `${d.dataset.base} Measured here: ${this.costs[k].map((ms, i) => `${names[k][i]} ${ms.toFixed(1)}`).join(' · ')} ms a frame.`; }
    if (typeof UIShell !== 'undefined' && UIShell.cur === 'options') UIShell.render();
  },
  // ── the burn ──
  // At launch, behind the title, if the player said yes: the dojo with both heroes and every kind of enemy in it, then the town (the title's
  // own world, put back), each compiled as the scene pass draws it (into the composer's target), all started in one go so a Play press can't land
  // between a swap and its undoing; then the post passes (one composer frame). With KHR_parallel_shader_compile the compiling runs off the main
  // thread and the title keeps moving; without it (some Safaris) the title may stall while it compiles: the downside the question names.
  depth() {}, // (TownShade's depth pass went with r170's renderer, 2026-11-26: nothing to warm)
  // part: 'first', what New Game reaches first (the dojo's heroes and enemies, the fight's pipelines, and the opening chapter's districts),
  // behind the boot veil; 'rest', every other district and the rooftop, behind the title once the veil is up; 'all', both. (All of it
  // behind the veil was a wall of 12 to 25 s at every launch, eleven districts built and drawn before the title, 2026-11-27)
  _burnStop: false, _burnP: null, _burnWake: null,
  // Cancel any background shader burn (part:'rest' behind the title) and wait for its active GPU batch to unwind before loading a mode.
  stopBurn() {
    this._burnStop = true;
    if (this._burnWake) { const w = this._burnWake; this._burnWake = null; w(); }
    return this._burnP || Promise.resolve();
  },
  async burn({ fast = false, progress = null, part = 'all' } = {}) { // fast: behind a loading screen (nothing to keep drawing), bigger batches and no breath; progress(k), 0 to 1
    this._burnStop = false;
    const run = (async () => {
      const r = R.renderer, t0 = performance.now(), n0 = (r.info.programs || []).length, hero = Settings.get('hero') || 'vee', home = World.layout;
      const mats = new Set(), still = () => !this._burnStop && Game.state === 'title' && !(typeof Loading !== 'undefined' && Loading.busy) && !(typeof Preview !== 'undefined' && Preview.on); // (the settings' live window draws the scene, and Play/Loading stops the background burn at once)
      const first = part !== 'rest', rest = part !== 'first', opening = TOMBAUGH.filter((d) => d.chapter === TOMBAUGH[0].chapter), places = TOMBAUGH.filter((d) => (opening.includes(d) ? first : rest));
      let loaded = null; const back = () => { if (Game.state === 'title' && !(typeof Loading !== 'undefined' && Loading.busy) && World.layout !== home && World.layout === loaded) World.load(home); return null; }; // (stopped: restore the title's world only if we are still on the title, never over a mode that just began loading)
      // one stage: build it, compile what's in the scene, undo it, all in one task (a Play press can't land in between)
      const stages = (first ? 2 : 0) + places.length + (R.gpu && rest ? 1 : 0); let done = 0; const tell = (k) => { if (progress) progress(Math.min(1, (done + k) / stages)); };
      const nap = (ms) => new Promise((res) => { const id = setTimeout(() => { if (this._burnWake === wake) this._burnWake = null; res(); }, ms); const wake = () => { clearTimeout(id); res(); }; this._burnWake = wake; });
      const stage = (build) => { if (R.gpu) return (async () => { try { build(); loaded = World.layout; pose(); this.gpuMade = (this.gpuMade || 0) + await WGPU.warmChunks(R, still, frame, fast ? 8 : 2, fast ? 0 : 60, tell, nap); done++; tell(0); } finally { if (still()) { Enemies.reset(); Player.setHero(hero, true); } } })(); // (put back only while still on the title: a press of Play mid-stage has begun its own place and hero) (WebGPU: each stage drawn once for real, js/webgpu/boot.js warm)
        const rt = r.getRenderTarget(); r.setRenderTarget(R.composer.renderTarget1);
        try { build(); pose(); for (const m of r.compile(R.scene, R.camera)) mats.add(m); this.depth(); } finally { r.setRenderTarget(rt); Enemies.reset(); Player.setHero(hero, true); } };
      // (the stage's hero posed once: a figure's first update does its one-time setup, the cloth's arrays and the ropes', 22 ms of Clyde's
      // first frame at a switch in play, 2026-11-23; done here, behind the title, and drawn with its real shape)
      const pose = () => { try { if (Player.fig && Player.J) Player.render(); } catch (e) { /* (a stage without a posed hero) */ } };
      const frame = () => this.tick(); // (a yield between stages: the title draws in between; not requestAnimationFrame, which a hidden tab never fires)
      // the dojo with every kind of enemy, each hero; then every district of the town (each lights itself, so its shaders differ)
      for (const h of first ? ['vee', 'clyde'] : []) { if (!still()) return back(); await stage(() => { World.load(PLAYGROUND); let x = -6; for (const type of Object.keys(ETYPES)) { Enemies.spawn(type, x, -10, { spawn: 'none' }); x += 2; } Player.setHero(h, true); }); await frame(); }
      for (const d of places) { if (!still()) return back(); await stage(() => World.load(d)); await frame(); }
      if (R.gpu && rest && still()) { await stage(() => World.load('arena')); await frame(); } // (WebGPU: the arcade's rooftop too, 24 pipelines at its first load)
      if (!still()) return back();
      World.load(home); R.render(); // the title's own world back, and the post passes (bloom's 7, the grade, the output) compiled by one composer frame
      // wait until every program is linked (three.js's compileAsync threw on a material disposed while it waited: the stand-in enemies' ropes are)
      await new Promise((res) => { const t1 = performance.now(), tick = () => { for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); } if (!mats.size || !still() || performance.now() - t1 > 30000) res(); else setTimeout(tick, 10); }; tick(); });
      this.last = { part, ms: Math.round(performance.now() - t0), programs: R.gpu ? this.gpuMade || 0 : (r.info.programs || []).length - n0 }; this.gpuMade = 0;
      return this.last;
    })();
    this._burnP = run;
    try { return await run; } finally { if (this._burnP === run) this._burnP = null; }
  },
  burnOn() { return Settings.get('shaderBurn') !== false; }, // (on by default; 'ask', from before 2026-10-14, is on)
  // the row's warning while it's off (the user: "a performance warning next to it")
  burnLabel() { const l = document.querySelector('label[for="s-burn"]'); if (l) l.textContent = this.burnOn() ? 'Prepare shaders at launch' : 'Prepare shaders at launch ⚠ off: hitches the first time things appear'; },
};
