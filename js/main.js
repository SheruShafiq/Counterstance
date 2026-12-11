// ─── Counterstance 3D · boot ────────────────────────────────────────────────
'use strict';

// (the club slice behind a first launch's flash notice: the game's whole start waits for its answer, a frame after it, so the notice is
// the page's only work and its buttons answer at once; wave 3, 2026-11-28: the start's 1.2 s of building ran under it and Continue hung)
const sliceAfterNotice = typeof ClubSlice !== 'undefined' && ClubSlice.on && typeof FlashNotice !== 'undefined' && FlashNotice.up;
(sliceAfterNotice ? (f) => FlashNotice.whenDone().then(() => requestAnimationFrame(() => setTimeout(f, 0))) : (f) => f())(function boot() {
  const bot = /[?&]bot=1/.test(location.search); // (the solo partner's hidden game, bot.js: no screen, so no shader burn and no wait for fonts)
  window.addEventListener('pointerdown', () => Sound.init());
  window.addEventListener('keydown', () => Sound.init());
  try { Jobs.init(); Game.init(); Menu.init(); Net.init(); Abilities.init(); if (!bot) Gfx.firstRun(); Gfx.apply(); if (!bot) setTimeout(() => Gfx.burnLabel(), 0); Touch.init(); Replay.init(); Theatre.init(); Stutter.init(); Report.init(); Desync.init(); }
  catch (e) { if (window.CS_FAIL) CS_FAIL("The game didn't start: " + e.message, e); else { Loading.hide(); const el = document.getElementById('boot-err'); el.hidden = false; el.textContent = "The game didn't start: " + e.message; console.error(e); } return; } // (over the veil, index.html: under it nobody saw it)
  // the installable app (manifest.webmanifest): on an iPhone, the only way to a truly full screen. Its worker is network first and keeps the
  // last copy for a start with no connection (sw.js, CS-055), versioned by the build; ?nosw takes it away (unregistered, its cache emptied)
  if ('serviceWorker' in navigator && /[?&]nosw\b/.test(location.search)) { navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {}); if (window.caches) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {}); }
  else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js?b=' + encodeURIComponent((typeof NEWS !== 'undefined' && NEWS.build && NEWS.build.hash) || '0')).catch(() => {});
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all(['40px "Anton"', '12px "Chivo Mono"', '400 12px "JetBrains Mono"', '600 12px "JetBrains Mono"', '600 20px "Saira Condensed"', '700 20px "Rajdhani"', '600 12px "Rajdhani"'].map((f) => document.fonts.load(f))).catch(() => {})
    : Promise.resolve();
  // The opening's one loading screen (the user, 2026-11-23: "There's two loaders when u open to game, there should be one, and it should
  // account for all shaders and loading segments"): the page's veil (index.html, menu.js Loading) stays up, one percentage on it, until every
  // part is done, one after another so no two compile on the same GPU at once: the fonts; the fall onto Tombaugh rehearsed (WebGPU, js/webgpu/
  // fall.js, so New Game starts at once); the title's maps and pipelines (js/title.js, its own part, made meanwhile on its own renderer); the
  // shader burn, every place, hero and enemy drawn once (js/gfx.js, unless Settings → Prepare shaders at launch is off); the GPUs' queues
  // drained. Then the title's opening, with nothing left to compile under it.
  if (bot) { Menu.setReady(); return; }
  // the club slice (?slice=club, js/clubslice.js): straight into the fight, nothing of the title's or the fall's prepared first
  if (typeof ClubSlice !== 'undefined' && ClubSlice.on) { sliceBoot(fontsReady); return; }
  // a Playground link (#playground/3, route.js): straight in behind this first veil, only what the Playground draws warmed (pgBoot, below)
  { const pg = typeof Route !== 'undefined' && Route.playground(); if (pg) { pgBoot(fontsReady, pg); return; } }
  // A plain load (2026-12-09, perf slice 2; the director's 4060 laptop: 57 s to the title, every load, 629 pipelines; it rehearsed the fall,
  // made the title's own and burned every place first). Now, behind the one veil, only what the title draws: the fonts, the title's maps
  // and pipelines (js/title.js, made side by side on its own device). The place the player picks is warmed when it is picked, behind
  // Loading.run's veil (PlaceWarm, below), and the fall rehearsed when the story is picked. Nothing here waits on a frame of the page's
  // own, so a load in a background tab finishes there
  const fontP = Loading.part('fonts', 0.3);
  const until = (ok, cap) => new Promise((res) => { const t0 = performance.now(), w = () => (ok() || performance.now() - t0 > cap ? res() : setTimeout(w, 30)); w(); });
  (async () => {
    try {
      await Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]); fontP(1); FallDiag.mark('fonts');
      await until(() => Title.warmed(), 60000); FallDiag.mark('title'); // (the title's maps and pipelines: they report their own part)
      await Promise.race([Title.settle().catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
    } catch (e) { console.error('loading', e); }
    FallDiag.mark('ready'); Menu.setReady();
  })();
});

// A place warmed when it is picked (2026-12-09, perf slice 2: it was all of them at every load, behind the first veil). Loading.run
// (js/menu.js) starts the place with the game held, then this, behind its veil: every pipeline the place draws asked for side by side
// (the club slice's and the Playground link's way, below: an object whose pipeline isn't made yet is simply not drawn, three r187
// Renderer isReady, which behind the veil nobody sees; put back before play, so play keeps boot.js's way), the whole frame drawn once
// more, the GPU drained, the place's light probe taken twice, then its own frames drawn until they come smooth. The fall is rehearsed
// when the story is picked (fall, below), before the title's dive, which ends on it. Settings → Prepare shaders at launch off or
// ?off=burn: none of it (the harness gets it too), each thing compiles at its first draw
const PlaceWarm = {
  wanted() { return Gfx.burnOn() && !FallDiag.off('burn') && !(typeof AGENT !== 'undefined' && AGENT && !agentWants('burn')); }, // (under the harness too, 2026-12-09: a run from the title then compiled in play, 1-2 s frames, and a check measured what no player gets)
  breath() { return new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(); ch.port2.postMessage(0); }); },
  frame() { return new Promise((res) => { requestAnimationFrame(res); setTimeout(res, 120); }); }, // (a frame, or its time: a tab in the background draws none)
  until(ok, cap) { return new Promise((res) => { const t0 = performance.now(), w = () => (ok() || performance.now() - t0 > cap ? res() : setTimeout(w, 30)); w(); }); },
  // fn starts the place; the game held from its start until its frames come smooth (no step: the player arrives where it begins)
  async run(fn, progress = () => {}) {
    const G = Game, tick = G.tick, noDraw = G.noDraw; let held = true;
    G.tick = function (dt) { if (!held) return tick.call(this, dt); };
    try {
      fn();
      // (not the fall's: its own hold shows it a batch a frame, adopting the rehearsal, js/webgpu/fall.js)
      const fall = window.WGPU && WGPU.Fall && WGPU.Fall.warming && WGPU.Fall.warming();
      if (!fall && this.wanted()) await this.warm(progress);
    } finally { held = false; G.tick = tick; G.noDraw = noDraw; G.lastT = 0; progress(1); }
  },
  async warm(p = () => {}) {
    const G = Game, noDraw = G.noDraw, banner = G.banner; // (the place's title card counts on the real clock, drawn frames: kept, and started again at the reveal)
    await this.until(() => window.WGPU && WGPU.ready, 15000);
    if (window.WGPU && WGPU.ready && WGPU.warmChunks) {
      G.noDraw = true; WGPU.warmDue = 0;
      try { Player.render(); } catch (e) { /* posed at her first frame instead */ }
      R.scene.traverse((o) => { if (o.isMesh && !o.castShadow && o.material && o.material.isFigure) o.castShadow = true; }); // (her shadow's pipelines warmed with the rest)
      // (the comic eyes' material on the heroes' eyes while this draws, their own back after: js/manpu.js's own warm-up is a compile, nothing
      // on WebGPU, so the first one, the sleep after 30 s standing, made two pipelines in play, a 76-106 ms frame, 2026-12-09. One
      // material draws every shape)
      const eyes = typeof Manpu !== 'undefined' && Manpu.on && Manpu.on() && Manpu.set ? [Player, typeof Partner !== 'undefined' ? Partner : null].filter((e) => e && e.fig && e.fig.eyes) : [];
      for (const e of eyes) try { Manpu.set(e.fig, 'heart'); } catch (err) { /* its own first cut-in compiles it */ }
      const be = R.renderer.backend, make = be && be.isWebGPUBackend ? be.createRenderPipeline : null, pend = [];
      if (make) be.createRenderPipeline = function (ro, promises) { return make.call(this, ro, promises || pend); };
      try {
        // (two of the place's real frames first, their pipelines asked for side by side like the rest: the speed effects add their meshes to
        // the scene at their first frame, and a warming before it missed them, eight pipelines made at her first dash, a 400 ms frame, 2026-12-08)
        G.noDraw = noDraw; await this.frame(); await this.frame(); G.noDraw = true;
        await WGPU.warmChunks(R, () => true, () => this.breath(), 10, 0, (k) => p(k * 0.6));
        WGPU.warm(R);
        for (let n = 0, k = 0; n < pend.length; n = k) { k = pend.length; await Promise.all(pend.slice(n, k)); p(0.6 + 0.2 * Math.min(1, k / Math.max(1, pend.length))); }
      } finally { if (make) be.createRenderPipeline = make; G.noDraw = noDraw; for (const e of eyes) try { Manpu.set(e.fig, (e.manpu && e.manpu.name) || null); } catch (err) { /* as it was */ } }
      WGPU.warm(R); await Gfx.drain();
      // (the probe taken here twice, whole; if it can't be here (a district's start, 2026-12-09: three's CubeCamera found no coordinate
      // system on its first take), the place's own first frames take it as before)
      const Lg = WGPU.Light; if (Lg && Lg.probe && Lg.env) { try { Lg.probeDue = false; Lg.probe(R); await Gfx.drain(); await this.breath(); Lg.probe(R); Lg.probeAgain = 0; await Gfx.drain(); } catch (e) { Lg.probeDue = true; } }
    }
    this.warmed = this.key(); // (what this warming covered: isWarm, below)
    p(0.85);
    // the place's own frames drawn behind the veil until they come smooth: what only a real frame does (the shadow maps' pipelines, the speed
    // effects' mattes and echoes, warmed two frames after the warming draw, js/webgpu/speedfx.js, the HUD's first text)
    G.noDraw = noDraw;
    let calm = 0, n = 0, last = performance.now(); const t0 = last;
    while (!((calm >= 10 && n >= 30) || performance.now() - t0 > 4000)) { await this.frame(); const t = performance.now(), d = t - last; last = t; n++; calm = d < 20 ? calm + 1 : 0; p(0.85 + 0.15 * Math.min(1, n / 30)); }
    if (banner && (G.banner === banner || !G.banner)) { banner.t = 0; G.banner = banner; }
  },
  // a co-op guest taken to a place by the host (js/net.js): the same warming behind a veil, the game not held (the host's game goes on)
  // What the scene pass would draw now, and whether its pipelines have been made: the place, its look, and the renderer's context version (bumped
  // when every pipeline must be made again: an anti-aliasing change, js/gfx.js applyAA). The title loads the town's first place behind it
  // without warming it (the boot makes only what the title draws), so a live view of it (the settings' window, js/preview.js) warms it first:
  // drawn cold, every one of its looks compiled in one frame, "the game is just froze for a good minute" (the user, 2026-12-11)
  key() { return { layout: World.layout, variant: World.variant || '', ctx: R.renderer && R.renderer.contextNode ? R.renderer.contextNode.version : 0 }; },
  isWarm() { const w = this.warmed, k = this.key(); return !!w && w.layout === k.layout && w.variant === k.variant && w.ctx === k.ctx; },
  warmNow() { // the warming behind the loading veil, as a place's is (its first frames are slow by nature), the game not held (the title and
    // a pause hold it already); whatever Settings → Shader warm-up says, as a cold frame here is the whole place's; the same promise while it runs
    if (!this.warmP) {
      const veil = typeof Loading !== 'undefined' && !Loading.busy; if (veil) Loading.show(); const p = veil ? Loading.part('shaders', 1) : undefined;
      this.warmP = this.warm(p).catch((e) => console.error('place warm', e)).finally(() => { this.warmP = null; if (veil) Loading.hide(); });
    }
    return this.warmP;
  },
  cover() {
    if (!this.wanted() || this.covering || (typeof Loading !== 'undefined' && Loading.busy)) return; this.covering = true;
    Loading.show(); const p = Loading.part('shaders', 1);
    setTimeout(() => this.warm(p).catch((e) => console.error('place warm', e)).finally(() => { this.covering = false; Loading.hide(); }), 50);
  },
  // the fall onto Tombaugh rehearsed, for the story's start (js/webgpu/fall.js rehearse: the title's dive ends on its first frame, and New
  // Game's own build adopts it, so the fall's hold is a few frames). Once a page; WebGL: the dive's sounds made (js/descent.js prepare)
  async fall(p = () => {}) {
    if (!(typeof Descent !== 'undefined' && Descent.on && Descent.on())) return;
    if (!window.CS_GPU) { try { Descent.prepare(); } catch (e) { console.error('dive prepare', e); } return; }
    await this.until(() => window.WGPU && WGPU.ready, 30000);
    const F = window.WGPU && WGPU.ready && WGPU.Fall; if (!F || !F.rehearse || F.pre || FallDiag.off('rehearse')) return;
    if (this.falling) return this.falling;
    const r0 = performance.now();
    this.falling = F.rehearse(p).catch((e) => console.error('rehearsal', e)).then(() => { FallDiag.reh(performance.now() - r0, performance.now() - r0 > 89000 ? 'cap' : 'done'); FallDiag.mark('fall'); this.falling = null; });
    return this.falling;
  },
};

// A Playground link's boot (2026-12-08, the perf report's cause 1: every load rehearsed the fall, made the title's pipelines on its own GPU
// device and burned every place, 629 pipelines and 30 s on the RTX 4090, 57 s on the director's 4060 laptop, then raised a second veil for
// the Playground itself). Now, behind the one veil: Tombaugh, built for the title by Game.init, never drawn; the station started; what it
// draws compiled side by side as the club slice's boot does (sliceBoot, below: the same pending pipelines, the same real frames after);
// no title (menu.js starts it when it is first opened), no fall, no other place. A place visited later compiles what it draws there.
async function pgBoot(fontsReady, r) {
  const G = Game, noDraw = G.noDraw, tick = G.tick; let held = false;
  G.noDraw = true; if (window.WGPU) WGPU.warmDue = 0; Route.started = true; // (nothing of the title's town drawn, so nothing of it compiled)
  const until = (ok, cap) => new Promise((res) => { const t0 = performance.now(), w = () => (ok() || performance.now() - t0 > cap ? res() : setTimeout(w, 30)); w(); });
  const breath = () => new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(); ch.port2.postMessage(0); });
  const fontP = Loading.part('fonts', 0.2), buildP = Loading.part('playground', 0.4), warmP = Loading.part('shaders', 3);
  try {
    await Promise.race([fontsReady, new Promise((res) => setTimeout(res, 1500))]); fontP(1); FallDiag.mark('fonts');
    await until(() => window.WGPU && WGPU.ready, 15000);
    if (r.hero && HEROES[r.hero]) Player.setHero(r.hero, true);
    // (the game held from the station's start to the reveal: frames drawn, nothing stepped, so the player arrives where a Playground has
    // always started, its camera coming in, not a few seconds into it)
    G.tick = function (dt) { if (!held) return tick.call(this, dt); }; held = true;
    Menu.unsplash('route'); G.startPlayground(clamp((r.n || 1) - 1, 0, PLAYGROUND.stations.length - 1)); buildP(1); FallDiag.mark('playground'); await breath();
    G.noDraw = noDraw; await PlaceWarm.warm(warmP); FallDiag.mark('shaders');
    warmP(1);
  } catch (e) { console.error('playground boot', e); if (G.mode !== 'playground') try { G.startPlayground(0); } catch (e2) { console.error('playground boot', e2); } }
  finally { held = false; G.tick = tick; G.noDraw = noDraw; G.lastT = 0; FallDiag.mark('ready'); Menu.setReady(); }
}

// The club slice's boot (wave 3, 2026-11-28; the user: "I had the flashes and epilepsy warning, and I couldn't click continue ... the website
// was very busy loading ... A little laggy and freezy at start"; measured on the RTX 4090, dev/look-2026-11-28/wave3_env/boot_before.json:
// three blocks of 0.5 to 1 s while the notice was the screen, Continue answered 818 ms after the click, the fight's first frames 861, 140,
// 133 ms, each compiling what it drew). Now, in order: nothing heavy while the flash notice is up (its buttons answer at once; the heroes'
// models go on downloading under it); then, behind the page's one loading veil and its percentage, the room built (ClubSlice.boot) with
// the game held (no step, no draw), every pipeline it draws compiled a few materials at a time (WGPU.warmChunks: no block longer than a
// batch, the veil's bar moving between them), the whole frame drawn once off screen (its post passes, the mirrored figures), the GPU
// drained; and only then the fight, its first frame already compiled
async function sliceBoot(fontsReady) {
  const until = (ok, cap) => new Promise((res) => { const t0 = performance.now(), w = () => (ok() || performance.now() - t0 > cap ? res() : setTimeout(w, 30)); w(); });
  const breath = () => new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
  const fontP = Loading.part('fonts', 0.2), modelP = Loading.part('heroes', 1), buildP = Loading.part('club', 0.6), warmP = Loading.part('shaders', 3);
  const G = Game, tick = G.tick, noDraw = G.noDraw; let held = true;
  try {
    if (typeof FlashNotice !== 'undefined' && FlashNotice.whenDone) await FlashNotice.whenDone();
    await Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]); fontP(1);
    await until(() => ClubSlice.ready(), 8000); modelP(1); await breath();
    // the game held: a frame neither steps the fight nor draws it until the room is compiled (the Taken would otherwise start at it
    // behind the veil)
    G.tick = function (dt) { if (!held) return tick.call(this, dt); }; G.noDraw = true;
    ClubSlice.boot(); await until(() => ClubSlice.started, 10000); buildP(1); await breath();
    await until(() => window.WGPU && WGPU.ready, 15000);
    if (window.WGPU && WGPU.ready && WGPU.warmChunks) {
      try { Player.render(); if (ClubSlice.Mate && ClubSlice.Mate.render) ClubSlice.Mate.render(); } catch (e) { /* posed at their first frame instead */ } // (each figure's one-time setup done, and its parts in the scene to compile)
      R.scene.traverse((o) => { if (o.isMesh && !o.castShadow && o.material && o.material.isFigure) o.castShadow = true; }); // (the bodies' shadows now, not at the frame that looks for them, js/webgpu/boot.js: their shadow pass warmed with the rest)
      // (each pipeline asked for asynchronously while the veil is up, so the GPU compiles them side by side rather than one after another:
      // 8 s of the warming was the GPU process compiling serially, the page idle, measured on the RTX 4090. An object whose pipeline isn't
      // made yet is simply not drawn (three r187 Renderer: isReady), which behind the veil nobody sees; put back before the fight's first
      // frame, so play keeps boot.js's way)
      const be = R.renderer.backend, make = be && be.isWebGPUBackend ? be.createRenderPipeline : null, pend = [];
      if (make) be.createRenderPipeline = function (ro, promises) { return make.call(this, ro, promises || pend); };
      try {
        await WGPU.warmChunks(R, () => true, breath, 10, 0, (k) => warmP(k * 0.6));
        WGPU.warm(R); // (and the whole frame once, its post passes and anything a batch missed)
        for (let n = 0, k = 0; n < pend.length; n = k) { k = pend.length; await Promise.all(pend.slice(n, k)); warmP(0.6 + 0.2 * Math.min(1, k / Math.max(1, pend.length))); }
      } finally { if (make) be.createRenderPipeline = make; }
      WGPU.warm(R); await Gfx.drain(); // (once more, every pipeline made: drawn whole, as play will)
      // (the room's reflection probe, taken here twice, whole, rather than at the first frame and again a second and a half on, js/webgpu/
      // light.js: its second take drew what the first had missed and compiled it in play, two 120 ms frames just after the reveal)
      const Lg = WGPU.Light; if (Lg && Lg.probe && Lg.env) { Lg.probeDue = false; Lg.probe(R); await Gfx.drain(); await breath(); Lg.probe(R); Lg.probeAgain = 0; await Gfx.drain(); }
    }
    warmP(0.85);
    // the fight's own frames drawn behind the veil, the fight still held, until they come smooth (what a real frame does once that no
    // warming draw did: the shadow maps' pipelines, a figure's first pose, the HUD's first text; 300 ms of the first frame without this)
    G.noDraw = noDraw;
    const settle = (min, k0, k1) => { let calm = 0, n = 0, last = performance.now(); const t0 = last;
      return new Promise((res) => { const step = (t) => { const d = t - last; last = t; n++; calm = d < 20 ? calm + 1 : 0; warmP(k0 + (k1 - k0) * Math.min(1, n / min)); if ((calm >= 10 && n >= min) || t - t0 > 3000) res(); else requestAnimationFrame(step); }; requestAnimationFrame(step); }); };
    await settle(6, 0.85, 0.9);
    // then the fight itself let run, still behind the veil, until its frames come smooth: its first steps' one-time work (the Taken's and the
    // partner's first thinking, the bodies' first shadows, the camera's first move) was a 167 ms frame just after the reveal. The Taken are
    // still walking in from the edge then; nobody is reached in it
    held = false; G.tick = tick; G.lastT = 0; await settle(45, 0.9, 1);
    warmP(1);
    // the sound woken here, behind the veil (the click on the notice or the page is the browser's gesture; the slice's own wake also runs at
    // the first press, clubslice.js): its synth built now rather than under the first press in the fight
    try { Sound.init(); const c = Sound.ctx; if (c && c.state === 'suspended') c.resume().catch(() => {}); if (typeof Samples !== 'undefined') Samples.decode(); if (typeof ClubMusic !== 'undefined' && !(typeof ClubSlice !== 'undefined' && ClubSlice.pg)) ClubMusic.load(); } catch (e) { /* the sound waits for a press */ } // (the Playground Lab stays quiet: no club music over the steps, swings and parries)
    await breath();
  } catch (e) { console.error('club slice boot', e); if (!ClubSlice.started) try { ClubSlice.boot(); } catch (e2) { console.error('club slice boot', e2); } }
  finally { held = false; G.tick = tick; G.noDraw = noDraw; G.lastT = 0; ClubSlice.revealMs = performance.now(); Menu.setReady(); }
}
