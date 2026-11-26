'use strict';
// ─── Counterstance · the implant's sounds, played (CS-202, 2026-10-10) ──────────────────────────────────────────────────────────────────────
// The recipes are js/deep-ui.js (the deep kit); this renders each into two takes once, the first time the sound is on, and plays them
// through Sound.uiOut() (the sound session's hook: the sfx bus, so the master, volume, mute and hush all apply). Each event fires once:
// a sound can't repeat inside its own `gap` (the sound session's rule, 2026-10-10: one sound a frame for an evening was "a screech").
// Settings → UI sounds. Sound.ui() (the old clean 1320 Hz blip on every menu click: exactly the "beeps and boops" the user hates) plays
// the implant's confirm instead.
const UISound = {
  // name: [recipe, gain, gap (s)]; a hero's own takes its hero's recipe
  SET: {
    move: ['ui_move', 0.35, 0.03], ok: ['ui_ok', 0.45, 0.05], ready: ['ui_ready_*', 0.5, 0.4], lost: ['ui_lost_*', 0.5, 0.4],
    flat: ['ui_flat', 0.4, 2], static: ['ui_static', 0.22, 0.8], reboot: ['ui_reboot', 0.45, 1], repair: ['ui_repair', 0.25, 0.6],
  },
  takes: new Map(), last: {},
  hero() { return Player.def && Player.def.name === 'Clyde' ? 'clyde' : 'vee'; },
  // the takes render in the sound session's Web Worker (Sound.renderTake, 2026-10-10: the flatline cost 84 ms on the main thread); the
  // menus' two are small and must exist the moment a menu opens, so they render here at once if the worker hasn't delivered yet
  NOW: ['ui_move', 'ui_ok'],
  buf(recipe) {
    const ctx = Sound.ctx; if (!ctx || typeof Deep === 'undefined' || !Deep.DEFS[recipe]) return null; let T = this.takes.get(recipe);
    if (!T) { T = []; this.takes.set(recipe, T);
      if (Sound.renderTake) for (let k = 0; k < 2; k++) Sound.renderTake(recipe, k).then((r) => { if (r && r.b) T.push(r.b); }).catch(() => { /* a recipe that fails stays silent */ });
      if (!Sound.renderTake || this.NOW.includes(recipe)) { try { T.push(Deep.toBuffer(ctx, Deep.render(recipe, 0, {}, ctx.sampleRate))); } catch (e) { /* silent */ } } }
    return T.length ? T[Math.floor(Math.random() * T.length)] : null;
  },
  play(name, { gain = 1, pan = 0 } = {}) {
    if (!Settings.get('uiSounds') || !Sound.started || !Sound.uiOut) return; const d = this.SET[name]; if (!d) return;
    const now = performance.now() / 1000; if (now - (this.last[name] || -9) < d[2]) return; this.last[name] = now;
    const b = this.buf(d[0].replace('*', this.hero())), out = b && Sound.uiOut(); if (!out) return;
    const ctx = Sound.ctx, src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; g.gain.value = d[1] * gain; if (out.pan) out.pan.value = pan;
    src.connect(g); g.connect(out); src.start(); src.onended = () => { try { g.disconnect(); out.disconnect(); } catch (e) { /* gone */ } };
  },
  // asked for ahead, once the sound is on, so each is there before its first event
  warm() { if (this.warmed || !Sound.ctx) return; this.warmed = true; for (const r of ['ui_move', 'ui_ok', 'ui_ready_vee', 'ui_ready_clyde', 'ui_lost_vee', 'ui_lost_clyde', 'ui_reboot', 'ui_repair', 'ui_static', 'ui_flat']) this.buf(r); },
  // the fight's events, once a frame (HUD.update calls it): read the HUD's own edges, so each sounds once
  watch() {
    if (!Sound.started) return; this.warm(); const L = HUD.life, a = HUD.anim, now = Time.real, w = this.w || (this.w = { ready: a.readyAt, broken: null, repair: L.repairAt, dead: false, boot: false, stat: 0 });
    if (a.readyAt !== w.ready) { w.ready = a.readyAt; if (Game.state === 'play') this.play('ready'); }
    if (HUD.broken && HUD.broken !== w.broken) { w.broken = HUD.broken; this.play('lost'); } else if (!HUD.broken) w.broken = null;
    if (L.repairAt !== w.repair) { w.repair = L.repairAt; this.play('repair'); }
    const dead = Game.state === 'dead'; if (dead && !w.dead) setTimeout(() => this.play('flat'), 250); w.dead = dead || (Game.state === 'deadmenu' && w.dead);
    if (Game.state === 'play' && HUD.cv.lwasDead && !w.boot) { w.boot = true; this.play('reboot'); } else if (!HUD.cv.lwasDead) w.boot = false;
    if (L.downK > 0.5 && now - w.stat > 1.3) { w.stat = now; this.play('static', { pan: -0.3 }); }
  },
};
if (typeof Sound !== 'undefined') Sound.ui = () => UISound.play('ok');
// every click in a menu sounds, by one rule instead of a call in each handler (the user, 2026-10-13: "some UI clicks still dont have sounds"):
// anything a menu offers to press. A handler that also calls Sound.ui() costs nothing (one sound inside the gap). Not the touch controls (the
// fight's own feel), not the title (its score has its own ticks, title.js), nor the old title's buttons it presses
if (typeof document !== 'undefined') document.addEventListener('click', (e) => {
  const t = e.target && e.target.closest && e.target.closest('button, [role="button"], a[href], label, select, input, .mi, .st-row, .st-tg, .st-seg span, .st-key, .st-btn, .st-st, .sh-row, .sh-ln, .sh-tabs span, .st-nav span, .sh-x, .try-opt, [data-act], [data-k], [data-close]');
  if (t && !t.closest('#touch, #t-abil, #title3, #title') && typeof Sound !== 'undefined' && Sound.ui) Sound.ui(); // (#title: the old title's hidden buttons the new title presses for you, New Game among them: each sounded a hero's 'ok', the user, 2026-11-26: "everytime I click to begin the game" a little sfx)
}, true);
