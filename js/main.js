// ─── Counterstance 3D · boot ────────────────────────────────────────────────
'use strict';

(function boot() {
  const bot = /[?&]bot=1/.test(location.search); // (the solo partner's hidden game, bot.js: no screen, so no shader burn and no wait for fonts)
  window.addEventListener('pointerdown', () => Sound.init());
  window.addEventListener('keydown', () => Sound.init());
  try { Jobs.init(); Game.init(); Menu.init(); Net.init(); Abilities.init(); if (!bot) Gfx.firstRun(); Gfx.apply(); if (!bot) setTimeout(() => { Gfx.burnLabel(); Gfx.launch(); }, 0); Touch.init(); Replay.init(); Theatre.init(); Stutter.init(); Report.init(); Desync.init(); }
  catch (e) { Loading.hide(); const el = document.getElementById('boot-err'); el.hidden = false; el.textContent = 'WebGL failed to start: ' + e.message; console.error(e); return; }
  // the installable app (manifest.webmanifest): on an iPhone, the only way to a truly full screen. Its worker is network first and keeps the
  // last copy for a start with no connection (sw.js, CS-055), versioned by the build; ?nosw takes it away (unregistered, its cache emptied)
  if ('serviceWorker' in navigator && /[?&]nosw\b/.test(location.search)) { navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {}); if (window.caches) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {}); }
  else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js?b=' + encodeURIComponent((typeof NEWS !== 'undefined' && NEWS.build && NEWS.build.hash) || '0')).catch(() => {});
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all(['40px "Anton"', '12px "Chivo Mono"', '400 12px "JetBrains Mono"', '600 12px "JetBrains Mono"', '600 20px "Saira Condensed"', '700 20px "Rajdhani"', '600 12px "Rajdhani"'].map((f) => document.fonts.load(f))).catch(() => {})
    : Promise.resolve();
  // the fall onto Tombaugh compiled behind this loading screen, its percentage on it, so New Game starts at once (js/webgpu/fall.js rehearse;
  // the user, 2026-11-23: one loading screen, at the start, with a percentage)
  const rehearse = () => new Promise((res) => { const t0 = performance.now(), wait = () => {
    if (window.WGPU && WGPU.ready && WGPU.Fall && WGPU.Fall.rehearse && typeof Descent !== 'undefined' && Descent.on && Descent.on()) {
      const t = document.getElementById('lv-t'); WGPU.Fall.rehearse((k) => { if (t) t.textContent = 'preparing the fall ' + Math.floor(k * 100) + '%'; }).catch(() => {}).finally(res); }
    else if (performance.now() - t0 > 30000 || (window.WGPU && WGPU.ready && !(typeof Descent !== 'undefined' && Descent.on && Descent.on()))) res(); else setTimeout(wait, 100); }; wait(); });
  if (bot) Menu.setReady(); else Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => (/[?&]gpu=1/.test(location.search) ? rehearse() : null)).then(() => Menu.setReady());
})();
