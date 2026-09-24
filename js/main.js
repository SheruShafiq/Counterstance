// ─── Counterstance 3D · boot ────────────────────────────────────────────────
'use strict';

(function boot() {
  const click = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', (e) => { e.stopPropagation(); fn(); el.blur(); }); };
  click('btn-start', () => { Sound.init(); Sound.ui(); Game.start(1); });
  click('btn-resume', () => Game.resume());
  click('btn-restart', () => Game.start(1));
  click('btn-retry', () => { Sound.ui(); Game.start(Game.wave); });
  click('btn-top', () => { Sound.ui(); Game.start(1); });
  window.addEventListener('pointerdown', () => Sound.init());
  window.addEventListener('keydown', () => Sound.init());
  try { Game.init(); }
  catch (e) { const el = document.getElementById('boot-err'); el.hidden = false; el.textContent = 'WebGL failed to start: ' + e.message; console.error(e); return; }
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all(['40px "Anton"', '600 20px "Shippori Mincho B1"', '12px "Chivo Mono"'].map((f) => document.fonts.load(f)).concat(document.fonts.load('800 80px "Shippori Mincho B1"', '応'))).catch(() => {})
    : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => {
    const b = document.getElementById('btn-start'); b.disabled = false; b.textContent = 'Begin'; UI.ready = true;
  });
})();
