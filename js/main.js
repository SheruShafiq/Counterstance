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
  const gpu = !!window.CS_GPU, burn = !FallDiag.off('burn') && Gfx.burnOn() && !navigator.webdriver && !(typeof AGENT !== 'undefined' && AGENT && !agentWants('burn'));
  const fontP = Loading.part('fonts', 0.3), fallP = gpu ? Loading.part('fall', 4) : null, burnP = burn ? Loading.part('burn', 4) : null;
  const until = (ok, cap) => new Promise((res) => { const t0 = performance.now(), w = () => (ok() || performance.now() - t0 > cap ? res() : setTimeout(w, 50)); w(); });
  const rehearse = async () => {
    await until(() => window.WGPU && WGPU.ready, 30000);
    const r0 = performance.now(), off = FallDiag.off('rehearse'); // (?off=rehearse: the fall not rehearsed at load, js/falldiag.js)
    if (!off && window.WGPU && WGPU.ready && WGPU.Fall && WGPU.Fall.rehearse && typeof Descent !== 'undefined' && Descent.on && Descent.on()) await WGPU.Fall.rehearse(fallP).catch((e) => console.error('rehearsal', e));
    FallDiag.reh(performance.now() - r0, off ? 'off' : performance.now() - r0 > 89000 ? 'cap' : 'done');
    fallP(1);
  };
  // (WebGL: New Game's dive built and compiled here too, js/descent.js prepare, rather than while the menu sits)
  const dive = typeof Descent !== 'undefined' && Descent.on && Descent.on() && burn && !gpu ? Loading.part('fall', 1) : null;
  const prepareDive = async () => { try { Descent.prepare(); } catch (e) { console.error('dive prepare', e); } await until(() => !Descent.warming, 20000); dive(1); };
  (async () => {
    try {
      await Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]); fontP(1); FallDiag.mark('fonts');
      if (fallP) await rehearse();
      FallDiag.mark('fall'); await until(() => Title.warmed(), 20000); FallDiag.mark('title'); // (the title's maps and pipelines: they report their own part)
      if (burnP) { await Gfx.burn({ fast: true, progress: burnP, part: 'first' }).catch((e) => console.error('shader burn', e)); burnP(1); } FallDiag.mark('burn'); // (the opening's places and the fight; the rest behind the title, below)
      if (dive) await prepareDive();
      await Promise.race([Title.settle().catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
    } catch (e) { console.error('loading', e); }
    FallDiag.mark('ready'); Menu.setReady();
    // the districts New Game doesn't reach first, behind the title (not drawn there: Game.draw), a few materials a frame; a press of Play
    // or the settings' live window stops it, and their first visit compiles what it draws
    if (burnP) Gfx.burn({ part: 'rest' }).then((b) => { if (b) FallDiag.mark('burnRest'); }).catch((e) => console.error('shader burn', e));
  })();
});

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
    if (window.WGPU && WGPU.ready && WGPU.warmChunks) {
      WGPU.warmDue = 0;
      try { Player.render(); } catch (e) { /* posed at her first frame instead */ }
      R.scene.traverse((o) => { if (o.isMesh && !o.castShadow && o.material && o.material.isFigure) o.castShadow = true; }); // (her shadow's pipelines warmed with the rest)
      const be = R.renderer.backend, make = be && be.isWebGPUBackend ? be.createRenderPipeline : null, pend = [];
      if (make) be.createRenderPipeline = function (ro, promises) { return make.call(this, ro, promises || pend); };
      try {
        // (two of her real frames first, their pipelines asked for side by side like the rest: the speed effects add their meshes to the
        // scene at their first frame, and a warming before it missed them, eight pipelines made at her first dash, a 400 ms frame, 2026-12-08)
        G.noDraw = noDraw; await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))); G.noDraw = true;
        await WGPU.warmChunks(R, () => true, breath, 10, 0, (k) => warmP(k * 0.6));
        WGPU.warm(R);
        for (let n = 0, k = 0; n < pend.length; n = k) { k = pend.length; await Promise.all(pend.slice(n, k)); warmP(0.6 + 0.2 * Math.min(1, k / Math.max(1, pend.length))); }
      } finally { if (make) be.createRenderPipeline = make; }
      WGPU.warm(R); await Gfx.drain();
      const Lg = WGPU.Light; if (Lg && Lg.probe && Lg.env) { Lg.probeDue = false; Lg.probe(R); await Gfx.drain(); await breath(); Lg.probe(R); Lg.probeAgain = 0; await Gfx.drain(); }
    }
    warmP(0.85); FallDiag.mark('shaders');
    // her own frames drawn behind the veil until they come smooth: what only a real frame does (the shadow maps' pipelines, the speed
    // effects' mattes and echoes, warmed two frames after the warming draw, js/webgpu/speedfx.js, the HUD's first text)
    G.noDraw = noDraw;
    let calm = 0, n = 0, last = performance.now(); const t0 = last;
    await new Promise((res) => { const step = (t) => { const d = t - last; last = t; n++; calm = d < 20 ? calm + 1 : 0; warmP(0.85 + 0.15 * Math.min(1, n / 30)); if ((calm >= 10 && n >= 30) || t - t0 > 4000) res(); else requestAnimationFrame(step); }; requestAnimationFrame(step); });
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
