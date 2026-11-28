// ─── Counterstance 3D · boot ────────────────────────────────────────────────
'use strict';

(function boot() {
  const bot = /[?&]bot=1/.test(location.search); // (the solo partner's hidden game, bot.js: no screen, so no shader burn and no wait for fonts)
  window.addEventListener('pointerdown', () => Sound.init());
  window.addEventListener('keydown', () => Sound.init());
  try { Jobs.init(); Game.init(); Menu.init(); Net.init(); Abilities.init(); if (!bot) Gfx.firstRun(); Gfx.apply(); if (!bot) setTimeout(() => Gfx.burnLabel(), 0); Touch.init(); Replay.init(); Theatre.init(); Stutter.init(); Report.init(); Desync.init(); }
  catch (e) { Loading.hide(); const el = document.getElementById('boot-err'); el.hidden = false; el.textContent = 'WebGL failed to start: ' + e.message; console.error(e); return; }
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
  if (typeof ClubSlice !== 'undefined' && ClubSlice.on) { Menu.setReady(); try { ClubSlice.boot(); } catch (e) { console.error('club slice boot', e); } return; }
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
})();
