'use strict';
// ─── Gfx: the graphics settings, the shader burn, the A/B ────────────────────────────────────────────────────────────────────────────────
// The shader burn (CS-139; was CS-148). The user, 2026-10-12: "Also shader burn? Maybe we should have a round of shader burn?"; then, 2026-10-13,
// of the first version (it compiled each fight's shaders behind a "Preparing shaders" line before the fight): "Why are shaders being pepped before
// a fight... do it once when the game is fist started and even then don't force it, let user know what the up and downsides are of doing it vs
// not and if they don't always have it as an option in the menu with a performance warning next to it." So: the first launch asks (Gfx.ask),
// with what it costs and what it saves; a yes prepares them at every launch, behind the title, never before a fight; a no leaves the row in
// Settings → Graphics with its warning. Measured 2026-10-12 (dev/scenarios/shaders.js): 66 shader programs compiled in the middle of play, 33 on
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
  applyPreset(i) { const P = GFX_PRESETS[i]; if (!P) return; const before = this.knobs(); this.quiet = true; for (const k of GFX_KEYS) Settings.set(k, P[k]); this.quiet = false; Settings.set('gfxPreset', i); this.apply(); this.queueAB(before, this.knobs()); if (typeof Menu !== 'undefined' && Menu.syncSettings) Menu.syncSettings(); },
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
  // ── A and B, and what each costs (the user, 2026-10-12: "I want state of the art configurations, match the last of us levels of
  // configurations with A|B preivews"; and the idea they liked: "every option shows its measured cost on your machine"). Better than a
  // picture taken once: the frame you paused on, drawn both ways, zoomed on your hero, a wipe between them (drag across it), each side's
  // frame time measured here (the scene and the hero's body, 8 frames each, waited for: gl.finish). Settings from the title have no fight
  // to draw, so the block says to pause in one. "Measure every option" times every value of every row and writes it under the row.
  AB_KEYS: ['resH', 'aa', 'bloomQ', 'clothSim'],
  ab: null, split: 0.5, costs: {},
  canAB() { return R.renderer && (Game.state === 'paused' || Game.state === 'play') && !(typeof Title !== 'undefined' && Title.on && Game.state === 'title'); },
  knobs() { const o = {}; for (const k of [...GFX_KEYS, 'resH']) o[k] = Settings.get(k); return o; },
  setKnobs(o) { for (const k in o) Settings.v[k] = o[k]; this.apply(); }, // (straight into the values: no Custom, no new A/B)
  frameMs(n = 6) { // one batch of n frames, waited for (gl.finish), after 3 untimed ones (a switch reallocates the targets; their first use isn't the cost)
    const gl = R.renderer.getContext(), one = () => { Player.render(); R.render(); }; for (let i = 0; i < 3; i++) one(); gl.finish();
    const t0 = performance.now(); for (let i = 0; i < n; i++) one(); gl.finish(); return (performance.now() - t0) / n;
  },
  // Values timed in turns (A, B, A, B...), the median of each: a fanless Air's GPU speeds up and slows down with heat and with whatever else
  // runs (2026-10-13: the same 4K frame read 12 ms one hour and 6 the next), and turns put the drift on every value alike
  timeIn(states, rounds = 5) { const t = states.map(() => []); for (let r = 0; r < rounds; r++) states.forEach((st, k) => { this.setKnobs(st); t[k].push(this.frameMs()); }); return t.map((a) => { a.sort((x, y) => x - y); return { ms: a[a.length >> 1], spread: a[a.length - 1] - a[0] }; }); },
  grab(cv) { // the hero's part of the frame just drawn, into cv (640x360)
    const gl = R.renderer.domElement, pr = R.renderer.getPixelRatio(), p = R.toScreen(Player.x, Player.y + 1.0, Player.z), w = Math.min(innerWidth, innerHeight * 16 / 9) * 0.42, h = w * 9 / 16;
    const x = clamp(p[0] - w / 2, 0, innerWidth - w), y = clamp(p[1] - h / 2, 0, innerHeight - h), g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(gl, x * pr, y * pr, w * pr, h * pr, 0, 0, cv.width, cv.height);
  },
  label(o) { return `${RES_NAMES[o.resH]} · ${['no AA', 'MSAA 2×', 'MSAA 4×'][o.aa]} · bloom ${['off', 'half', 'full'][o.bloomQ]}${o.clothSim ? '' : ' · cloth off'}`; },
  queueAB(a, b) { if (this.quiet || this.measuring || !this.canAB()) return; clearTimeout(this.abT); this.abFrom = this.abFrom || a; this.abT = setTimeout(() => { const A = this.abFrom; this.abFrom = null; this.runAB(A, b); }, 220); },
  runAB(A, B) {
    if (!this.canAB()) return; const mk = () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; return c; };
    const ca = (this.ab && this.ab.ca) || mk(), cb = (this.ab && this.ab.cb) || mk(), now = this.knobs();
    const [ta, tb] = this.timeIn([A, B]);
    this.setKnobs(A); R.render(); this.grab(ca); this.setKnobs(B); R.render(); this.grab(cb);
    this.setKnobs(now); R.render();
    this.ab = { ca, cb, ma: ta.ms, mb: tb.ms, noise: Math.max(ta.spread, tb.spread) / 2, la: this.label(A), lb: this.label(B) }; this.paintAB();
  },
  html() { return `<div class="gx-ab" style="margin:6px 0 10px;border:1px solid var(--sk-faint);padding:8px"><canvas id="gx-cv" width="640" height="360" style="width:100%;aspect-ratio:16/9;display:block;background:#000;cursor:ew-resize"></canvas><div id="gx-cap" class="sh-dim" style="font-size:12px;padding-top:6px"></div><div style="padding-top:6px"><span class="st-btn" id="gx-meas" data-gx>Measure every option</span> <span id="gx-st" class="sh-dim" style="font-size:12px"></span></div></div>`; },
  mount(root) { // the shell drew the Graphics section: put the A/B back into its fresh canvas
    const cv = root.querySelector('#gx-cv'); if (!cv) return;
    cv.onpointermove = (e) => { const b = cv.getBoundingClientRect(); this.split = clamp01((e.clientX - b.left) / b.width); this.paintAB(); };
    const m = root.querySelector('#gx-meas'); if (m) m.onclick = (e) => { e.stopPropagation(); this.measureAll(); };
    this.paintAB();
  },
  paintAB() {
    const cv = document.getElementById('gx-cv'), cap = document.getElementById('gx-cap'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (!this.ab) { g.fillStyle = 'rgba(242,241,236,0.5)'; g.font = '14px monospace'; g.textAlign = 'center'; g.fillText(this.canAB() ? 'Change a setting below: A (before) and B (after) appear here' : 'Pause in a fight to compare A and B here', W / 2, H / 2); if (cap) cap.textContent = ''; return; }
    const A = this.ab, x = Math.round(W * this.split);
    g.drawImage(A.ca, 0, 0, x, H, 0, 0, x, H); g.drawImage(A.cb, x, 0, W - x, H, x, 0, W - x, H);
    g.fillStyle = '#f2f1ec'; g.fillRect(x - 1, 0, 2, H); g.font = '600 13px monospace'; g.textAlign = 'left'; g.fillText('A', 10, 20); g.textAlign = 'right'; g.fillText('B', W - 10, 20);
    const d = A.mb - A.ma; if (cap) cap.textContent = `A: ${A.la}, ${A.ma.toFixed(1)} ms · B: ${A.lb}, ${A.mb.toFixed(1)} ms · ${Math.abs(d) <= A.noise ? `about the same (±${A.noise.toFixed(1)} ms of noise)` : `B ${d > 0 ? 'costs' : 'saves'} ${Math.abs(d).toFixed(1)} ms`} · this frame, this machine, now`;
  },
  tick() { return new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); }); }, // a yield that lets the status line paint (a MessageChannel: the harness's setTimeout runs on the game's clock)
  async measureAll() {
    if (this.measuring) return; const st = document.getElementById('gx-st'); if (!this.canAB()) { if (st) st.textContent = 'pause in a fight first'; return; }
    this.measuring = true; const now = this.knobs(), vals = { resH: [0, 1, 2, 3, 4, 5, 6, 7], aa: [0, 1, 2], bloomQ: [0, 1, 2], clothSim: [false, true] }, names = { resH: RES_NAMES, aa: ['Off', '2×', '4×'], bloomQ: ['Off', 'Half', 'Full'], clothSim: ['Off', 'On'] };
    try {
      for (const k of this.AB_KEYS) { if (st) st.textContent = `measuring ${k}…`; await this.tick(); this.costs[k] = this.timeIn(vals[k].map((v) => ({ ...now, [k]: v }))).map((x) => x.ms); }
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
  async burn() {
    const r = R.renderer, t0 = performance.now(), n0 = (r.info.programs || []).length, hero = Settings.get('hero') || 'vee', home = World.layout;
    const mats = new Set(), still = () => Game.state === 'title';
    // one stage: build it, compile what's in the scene, undo it, all in one task (a Play press can't land in between)
    const stage = (build) => { const rt = r.getRenderTarget(); r.setRenderTarget(R.composer.renderTarget1);
      try { build(); for (const m of r.compile(R.scene, R.camera)) mats.add(m); } finally { r.setRenderTarget(rt); Enemies.reset(); Player.setHero(hero, true); } };
    const frame = () => this.tick(); // (a yield between stages: the title draws in between; not requestAnimationFrame, which a hidden tab never fires)
    // the dojo with every kind of enemy, each hero; then every district of the town (each lights itself, so its shaders differ)
    for (const h of ['vee', 'clyde']) { if (!still()) return null; stage(() => { World.load(PLAYGROUND); let x = -6; for (const type of Object.keys(ETYPES)) { Enemies.spawn(type, x, -10, { spawn: 'none' }); x += 2; } Player.setHero(h, true); }); await frame(); }
    for (const d of TOMBAUGH) { if (!still()) return null; stage(() => World.load(d)); await frame(); }
    if (!still()) return null;
    World.load(home); R.render(); // the title's own world back, and the post passes (bloom's 7, the grade, the output) compiled by one composer frame
    // wait until every program is linked (three.js's compileAsync threw on a material disposed while it waited: the stand-in enemies' ropes are)
    await new Promise((res) => { const t1 = performance.now(), tick = () => { for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); } if (!mats.size || performance.now() - t1 > 30000) res(); else setTimeout(tick, 10); }; tick(); });
    this.last = { ms: Math.round(performance.now() - t0), programs: (r.info.programs || []).length - n0 };
    return this.last;
  },
  launch() { // main.js, once the title is up: ask the first time; burn when the answer is yes (never under automation: the harness drives frames itself)
    if (navigator.webdriver || (AGENT && !agentWants('burn'))) return; // (the agents' profile: util.js)
    const v = Settings.get('shaderBurn');
    if (v === 'ask') { setTimeout(() => this.ask(), 2500); return; }
    if (v === true) setTimeout(() => { if (Game.state === 'title') this.burn().catch((e) => console.error('shader burn', e)); }, 1500);
  },
  // the question, once: what it costs, what it saves, and where the switch lives
  ask() {
    if (document.getElementById('gfx-ask')) return; const el = document.createElement('div'); el.id = 'gfx-ask';
    // it fits any screen (2026-10-13, FB-683: on a phone on its side it was taller than the screen, its buttons out of reach): the words scroll,
    // the two answers always show (beside the words when the screen is short), real buttons a thumb can hit
    el.innerHTML = `<style>
      #gfx-ask { position: fixed; inset: 0; z-index: 61; display: grid; place-items: center; background: rgba(0,0,0,0.6); padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); }
      #gfx-ask .ga { width: min(560px, 100%); max-height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; background: #050505; border: 1px solid rgba(242,241,236,0.18); font: 400 13px/1.6 var(--mono, monospace); color: #f2f1ec; }
      #gfx-ask .gt { overflow: auto; padding: 18px 20px 6px; } #gfx-ask .gt p { margin: 8px 0 0; } #gfx-ask .h { font: 600 12px/1 var(--mono, monospace); letter-spacing: .22em; text-transform: uppercase; color: #ffc779; padding-bottom: 8px; } #gfx-ask .dim { color: rgba(242,241,236,0.55); }
      #gfx-ask .gb { display: flex; gap: 10px; justify-content: flex-end; padding: 12px 20px 16px; }
      #gfx-ask button { all: unset; box-sizing: border-box; min-height: 44px; padding: 0 16px; display: grid; place-items: center; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(242,241,236,0.35); font: 500 13px/1 var(--mono, monospace); color: #f2f1ec; text-align: center; }
      #gfx-ask button.go { box-shadow: inset 0 0 0 1px #ffc779; color: #ffc779; } #gfx-ask button:active { background: rgba(242,241,236,0.16); }
      @media (max-height: 520px) { #gfx-ask .ga { width: min(820px, 100%); grid-template-rows: none; grid-template-columns: minmax(0, 1fr) auto; } #gfx-ask .gt { padding: 14px 16px 12px; font-size: 12px; } #gfx-ask .gb { flex-direction: column; justify-content: center; padding: 14px 16px; border-left: 1px solid rgba(242,241,236,0.12); } }
    </style><div class="ga"><div class="gt">
      <div class="h">Prepare shaders at launch?</div>
      <div>Every look in the game (each place, enemy, hero and effect) is a small program the graphics card compiles the first time it's drawn. Compiling takes a moment, and the frame waits for it.</div>
      <p><b>Yes:</b> they're compiled now and at each launch, behind the title, while you're in the menus. Fights and new places start without a hitch. It costs a few seconds of the title (on some browsers the title may stutter while it works) and a little memory.</p>
      <p><b>No:</b> nothing at launch. The first time each thing appears in play, the game can freeze for a moment (a fraction of a second on a Mac, up to a few seconds on a phone or a fresh browser), once per launch.</p>
      <p class="dim">You can change this any time: Settings → Graphics → Prepare shaders at launch.</p>
      </div><div class="gb"><button type="button" data-a="1" class="go">Prepare at launch</button><button type="button" data-a="0">Not now</button></div></div>`;
    el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const yes = b.dataset.a === '1'; Settings.set('shaderBurn', yes); el.remove(); if (typeof Menu !== 'undefined' && Menu.syncSettings) Menu.syncSettings(); this.burnLabel(); if (typeof Sound !== 'undefined' && Sound.ui) Sound.ui(); if (yes && Game.state === 'title') this.burn().catch((x) => console.error('shader burn', x)); }; });
    document.body.appendChild(el);
  },
  // the row's warning while it's off (the user: "a performance warning next to it")
  burnLabel() { const l = document.querySelector('label[for="s-burn"]'); if (l) l.textContent = Settings.get('shaderBurn') === true ? 'Prepare shaders at launch' : 'Prepare shaders at launch ⚠ off: hitches the first time things appear'; },
};
