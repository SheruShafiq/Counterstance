'use strict';
// ─── Counterstance · the title (CS-202, 2026-10-07) ─────────────────────────────────────────────────────────────────────────────────────
// GENERATED from dev/ui/title.html by dev/ui/port-title.py: change the mockup, then port (this file's own shell is dev/ui/title-shell.js).
// The solar system to scale in 7755: it opens on Earth (its ring city, its beam to the Sun), pulls back until Pluto is barely in frame
// while the galaxy carries the system toward Cygnus, then flies to Pluto, backlit with the Sun in frame, and the menu is a terminal.
// The user, 2026-10-07: "I love the solar system representation SO MUCH"; the score: "DAMN NEAR perfect, I actually got chills".
// Its own canvas, renderer and sound, in a shadow root over the game (the game's CSS can't reach it). The game's menu stays the backend:
// each command presses the old title's button, so every action, save, co-op and disabled state works as it did. Menu.open/close show
// and hide it, Menu.onUi gives it the keys and the pad, and the game skips drawing its own title scene behind it.
const Title = (() => {
  let host = null, root = null, api = null;
  // the terminal's commands: the plain word anyone reads, the flag a developer smiles at (2026-10-07: "I love the flags in the ui options")
  const MENU = [['m-continue', 'continue', '--from checkpoint'], ['m-story', 'new', '--campaign'], ['m-town', 'explore', 'cd ~/tombaugh'], ['m-arcade', 'arcade', '--waves'],
    ['m-playground', 'playground', '--every-move'], ['m-coop', 'coop', '--room <name>'], ['m-howto', 'man', 'counterstance(6)'], ['m-settings', 'settings', '~/.config/counterstance'],
    ['m-controls', 'controls', '--bind'], ['m-viewer', 'viewer', '--models']];
  function setup() {
    const { THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = window;
    let shown = false, running = false, sel = 0, rows = [];
/*CODE*/
    // ── the game's side ───────────────────────────────────────────────────────────────────────────────────────────────────────────
    function buildRows() { // from the old title's buttons: their words, whether they show, whether they work yet
      const box = root.getElementById('rows'); if (!box) return;
      const keep = rows[sel] && rows[sel].id;
      rows = MENU.map(([id, cmd, flag]) => ({ id, cmd, flag, b: document.getElementById(id) })).filter((r) => r.b && !r.b.hidden);
      box.innerHTML = rows.map((r, i) => { const d = r.b.querySelector('.mi-s'), k = r.b.querySelector('.mi-k'); return `<div class="row${r.b.disabled ? ' off' : ''}" data-i="${i}"><span> </span><b>${r.cmd}</b><span class="d">${(d && d.textContent || k && k.textContent || '').replace(/</g, '&lt;')}</span><span class="f">${r.flag.replace(/</g, '&lt;')}</span></div>`; }).join('');
      box.querySelectorAll('.row').forEach((el) => { const i = +el.dataset.i;
        el.addEventListener('pointerenter', () => { if (i !== sel) { select(i); Snd.tick(1400, 0.4); } });
        el.addEventListener('pointerdown', (e) => { e.stopPropagation(); select(i); activate(i); }); });
      const k = rows.findIndex((r) => r.id === keep); select(k >= 0 ? k : Math.max(0, rows.findIndex((r) => !r.b.disabled)));
    }
    function select(i) { if (!rows.length) return; sel = (i + rows.length) % rows.length; root.querySelectorAll('#rows .row').forEach((el, j) => { el.classList.toggle('on', j === sel); el.firstChild.textContent = j === sel ? '›' : ' '; }); }
    function activate(i) { const r = rows[i]; if (!r || r.b.disabled) { Snd.tick(320, 0.6); return; } Snd.select(); r.b.click(); }
    function fromGame() { if (state !== 'boot') return; boot(); Menu.unsplash(); if (typeof Touch !== 'undefined' && Touch.on && Touch.fullscreen) Touch.fullscreen(); }
    function key(code) {
      if (!Menu.ready) return true;
      const arrow = code.startsWith('Arrow') || /^pad:1[2-5]$/.test(code);
      if (state === 'boot') { if (!arrow) fromGame(); return true; }
      if (state === 'pull' || state === 'wide') { if (!arrow) { Snd.key(1); go(); } return true; }
      if (state === 'fly') return true;
      if (code === 'KeyM') { Snd.mute(); return true; }
      if (code === 'ArrowUp' || code === 'pad:12') { select(sel - 1); Snd.tick(1400, 0.4); return true; }
      if (code === 'ArrowDown' || code === 'pad:13') { select(sel + 1); Snd.tick(1400, 0.4); return true; }
      if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'pad:0') { activate(sel); return true; }
      return false;
    }
    root.host.addEventListener('pointerdown', () => key('pointer'));
    return {
      show() { root.host.hidden = false; shown = true; Snd.duck(false); if (state === 'menu') buildRows(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } },
      hide() { root.host.hidden = true; shown = false; Snd.duck(true); },
      key, boot: fromGame, refresh() { if (state === 'menu') buildRows(); }, covers: () => shown,
    };
  }
  return {
    on: false,
    init() {
      if (api) return;
      const fonts = document.createElement('link'); fonts.rel = 'stylesheet'; fonts.href = 'https://fonts.googleapis.com/css2?family=Michroma&family=Saira+Condensed:wght@400;500;600&family=JetBrains+Mono:wght@300;400;500;700&display=swap'; document.head.appendChild(fonts);
      // the loading veil loses its seal (a prototype's, "a samurai story" it isn't): a prompt instead
      const st = document.createElement('style'); st.textContent = '#loadveil .lv-seal { background: none; box-shadow: none; transform: none; width: auto; height: auto; font: 300 30px/1 "JetBrains Mono", monospace; color: #f2f1ec; } #loadveil .lv-t { font-family: "JetBrains Mono", monospace; letter-spacing: 0.2em; }'; document.head.appendChild(st);
      const seal = document.querySelector('#loadveil .lv-seal'); if (seal) seal.textContent = '>_';
      host = document.createElement('div'); host.id = 'title3'; host.hidden = true; document.body.appendChild(host);
      root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${/*CSS*/}</style>${/*BODY*/}`;
      try { api = setup(); this.on = true; } catch (e) { console.error('title', e); host.remove(); api = null; this.on = false; }
    },
    visible(v) { if (api) (v ? api.show() : api.hide()); },
    ui(code) { return api ? api.key(code) : false; },
    boot() { if (api) api.boot(); },
    refresh() { if (api) api.refresh(); },
    covers() { return !!api && api.covers(); },
  };
})();
