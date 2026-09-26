// ─── Counterstance 3D · boot ────────────────────────────────────────────────
'use strict';

(function boot() {
  window.addEventListener('pointerdown', () => Sound.init());
  window.addEventListener('keydown', () => Sound.init());
  try { Game.init(); Menu.init(); Net.init(); Abilities.init(); }
  catch (e) { const el = document.getElementById('boot-err'); el.hidden = false; el.textContent = 'WebGL failed to start: ' + e.message; console.error(e); return; }
  const fontsReady = document.fonts && document.fonts.load
    ? Promise.all(['40px "Anton"', '600 20px "Shippori Mincho B1"', '12px "Chivo Mono"'].map((f) => document.fonts.load(f)).concat(document.fonts.load('800 80px "Shippori Mincho B1"', '応'))).catch(() => {})
    : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => Menu.setReady());
})();
