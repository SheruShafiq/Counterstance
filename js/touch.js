// ─── Counterstance 3D · touch: phone controls, two schemes, and the assists ─────
// The user, 2026-09-26: phone controls "don't look visually great and aren't very responsive", and "there's
// no simplification on phones ... yk how fighting games have a classic mode and modern mode, or even cod
// mobile has certain things simplified ... obviously with a fully available option to play it with full raw
// control like our kbm setup, but it needs to be more intuitive." (RESEARCH.md: SF6 Modern, CoD Mobile.)
//
// MODERN (the default on a phone):
//  - Seven buttons: PARRY, ATTACK, JUMP, DASH, COUNTER, ABILITY, and a CONTEXT button that becomes whatever
//    you need: REVIVE a partner, FINISH an opened enemy, DIVE from high up, SLIDE out of a sprint, or HOOK.
//  - Hold ATTACK beside an enemy: an auto combo (SF6's assist combo). It waits while they guard, and the
//    PARRY button flashes when a blow is coming: that's how you open them. Held with no one near: the charge.
//  - Tap COUNTER: it gathers for you and lets go. Hold it: yours to charge, as ever.
//  - The camera follows you, attacking locks on, full tilt sprints, the hook finds its own anchor, and
//    the parry timing is wider. (Each of these is also its own switch in Settings → Touch.)
// CLASSIC: all nine buttons (SLIDE, HOOK and LOCK too), and no help unless you switch it on: the keyboard,
// by thumb.
// Either way: tap an enemy to lock onto it (tap empty ground to let go), and the resolution drops by itself
// when the frame rate does.
'use strict';

const TOUCH_ICONS = { // 24×24, stroked
  parry: '<path d="M12 3 20 12 12 21 4 12Z"/><path d="M12 8v8M8.5 12h7"/>',
  attack: '<path d="M4.5 19.5 17 7"/><path d="M15 4.5l4.5 4.5"/><path d="M3 21l2.2-2.2"/>',
  jump: '<path d="M6 13l6-6 6 6"/><path d="M6 19l6-6 6 6"/>',
  dash: '<path d="M4 6l6 6-6 6"/><path d="M12 6l6 6-6 6"/>',
  slide: '<path d="M5 5v7a6 6 0 0 0 6 6h8"/><path d="M15 14l4 4-4 4"/>',
  release: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M18.7 5.3l-2.8 2.8M8.1 15.9l-2.8 2.8"/>',
  ability: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M7.5 12h9"/>',
  grapple: '<path d="M12 3v9"/><path d="M6 10a6 6 0 0 0 12 0"/><path d="M6 10l-2 2M18 10l2 2"/>',
  lock: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  revive: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  finish: '<path d="M5 5l14 14M19 5L5 19"/><circle cx="12" cy="12" r="9.5"/>',
  dive: '<path d="M12 3v14"/><path d="M6 12l6 7 6-7"/><path d="M5 22h14"/>',
  stand: '<path d="M12 21V7"/><path d="M6 12l6-6 6 6"/>',
  reload: '<path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5V8h-3.5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  melee: '<path d="M7 3v9l-3 5v3h11l5-3v-2l-6-1-2-3V3z"/>',
  skip: '<path d="M5 6l6 6-6 6"/><path d="M12 6l6 6-6 6"/><path d="M20 5v14"/>',
  fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
// [action, label, right, bottom, size, colour]; positions in px at scale 1 from the bottom-right corner. The colour is a role in the hero's
// palette (the implant's: hudimplant.js IMP): ink the plain moves, alert the parry, weight what spends Weight, main the hero's own
const TOUCH_LAYOUT = {
  modern: [['parry', 'Parry', 72, 80, 100, 'alert'], ['attack', 'Attack', 192, 58, 90, 'ink'], ['jump', 'Jump', 64, 204, 70, 'ink'], ['dash', 'Dash', 172, 176, 64, 'ink'],
    ['context', 'Hook', 282, 128, 66, 'main'], ['release', 'Counter', 296, 40, 58, 'weight'], ['ability', 'Ability', 158, 276, 54, 'weight']],
  classic: [['parry', 'Parry', 72, 80, 100, 'alert'], ['attack', 'Attack', 192, 58, 90, 'ink'], ['jump', 'Jump', 64, 204, 70, 'ink'], ['dash', 'Dash', 172, 176, 64, 'ink'],
    ['slide', 'Slide', 296, 40, 58, 'ink'], ['release', 'Counter', 282, 126, 58, 'weight'], ['ability', 'Ability', 158, 276, 54, 'weight'], ['grapple', 'Hook', 64, 306, 54, 'main'], ['lock', 'Lock', 260, 236, 50, 'main']],
};
// a hero's own buttons, added to the scheme's (Clyde's active reload had no button on a phone: 2026-10-08, CS-119)
const TOUCH_EXTRA = { Clyde: { // (his boot had no button either: kick, or by a prop a tap kicks it and a hold lifts it, heavy.js melee; 2026-10-13)
  modern: [['reload', 'Reload', 270, 236, 56, 'weight'], ['melee', 'Kick', 376, 120, 56, 'main']], classic: [['reload', 'Reload', 360, 190, 56, 'weight'], ['melee', 'Kick', 370, 96, 54, 'main']] } };
// the implant's frame (hudimplant.js iFrame) as a button: skewed, the top right corner cut, a tab on the top edge
const TFRAME = '<svg class="fr" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon class="gl" points="10,0 80,0 100,20 90,100 0,100"/><rect class="tab" x="10" y="-2" width="24" height="4"/></svg>';
const TOUCH_PRESETS = { // what each scheme switches on (each stays its own switch after)
  modern: { tParry: 1, tCamera: true, tLock: true, tSprint: true, tGrapple: true, tAutoCombo: true, tAutoCounter: true, tTraverse: true },
  classic: { tParry: 0, tCamera: false, tLock: false, tSprint: false, tGrapple: false, tAutoCombo: false, tAutoCounter: false, tTraverse: false },
};

const Touch = {
  on: false, el: null, stick: null, look: null, abilityEl: null, shown: false, btn: {}, scheme: 'modern',
  a(k) { return this.on && Settings.get(k); }, // an assist, only while playing by touch
  get modern() { return this.scheme === 'modern'; },

  detect() {
    const m = Settings.get('touchMode'); // 0 auto · 1 on · 2 off
    if (m === 1) return true; if (m === 2) return false;
    if (this.sawTouch) return true; // a finger on the glass is touch, whatever the browser's pointer query says (an iPad with a keyboard, a tablet's desktop mode: no stick at all, 2026-10-13)
    return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  },
  isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  standalone() { return matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true; },
  canFullscreen() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); },
  fullscreen() { // needs a tap to call it
    const d = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not here */ }
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* not here */ }
  },
  // a vocabulary of touch: presses tick, parries tap, heavy blows thud, kills roll (phones that can vibrate; pads rumble)
  haptic(kind) {
    const PH = { parry: 16, heavy: [16, 30, 22], hit: 45, finisher: [10, 30, 10, 30, 40], lock: 10, boss: [20, 60, 80], pierce: 12 };
    const PAD = { parry: [60, 1, 1], heavy: [250, 0, 0.7], hit: [180, 0.4, 0.9], finisher: [300, 0.3, 1], boss: [600, 0.5, 1], land: [500, 0, 1] };
    if (PH[kind] !== undefined) this.buzz(PH[kind]);
    const pad = Input.pad, pr = PAD[kind];
    if (pr && pad && pad.vibrationActuator && Settings.get('tVibe') !== false) try { pad.vibrationActuator.playEffect('dual-rumble', { duration: pr[0], weakMagnitude: pr[1], strongMagnitude: pr[2] }); } catch (e) { /* no rumble */ }
  },
  buzz(ms = 8) {
    if (!this.on || !Settings.get('tVibe')) return;
    if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* not here */ } return; } // Android
    // an iPhone's Safari has no vibration, but clicking a switch's label ticks the Taptic Engine (Safari 17.4+; RESEARCH "Mobile").
    // One strength only, so a pattern becomes a tick at the start of each of its pulses: a heavy parry knocks twice (2026-10-08)
    if (!this.isIOS()) return;
    if (!this.tick) { const l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'; l.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(l); this.tick = l; }
    const tick = () => { const now = performance.now(); if (now - (this.tickAt || 0) < 35) return; this.tickAt = now; try { this.tick.click(); } catch (e) { /* not here */ } };
    if (Array.isArray(ms)) { let t = 0; ms.forEach((d, i) => { if (!(i % 2)) { if (t) setTimeout(tick, t); else tick(); } t += d; }); } else tick();
  },

  init() {
    this.build();
    this.apply();
    matchMedia('(pointer: coarse)').addEventListener?.('change', () => this.apply());
    addEventListener('touchstart', () => { if (this.sawTouch) return; this.sawTouch = true; if (!this.on && Settings.get('touchMode') === 0) this.apply(); }, { capture: true, passive: true });
    window.addEventListener('resize', () => this.apply());
    document.addEventListener('fullscreenchange', () => this.refreshHint()); document.addEventListener('webkitfullscreenchange', () => this.refreshHint());
  },
  apply() { // (again whenever a setting changes)
    this.on = this.detect();
    document.body.classList.toggle('touch', this.on);
    const scheme = Settings.get('tScheme') === 1 ? 'classic' : 'modern';
    if (scheme !== this.scheme || !this.el.querySelector('.tb')) { this.scheme = scheme; this.layout(); }
    this.applyScale();
    const size = Settings.get('tSize') * clamp(Math.min(window.innerHeight, window.innerWidth) / 430, 0.72, 1.15); // a small phone gets smaller buttons
    this.el.style.setProperty('--ts', size); this.el.style.setProperty('--to', Settings.get('tOpacity'));
    this.refreshHint();
  },
  // Pick a control scheme: its assists switch on (or off) together.
  setScheme(s) {
    Settings.set('tScheme', s === 'classic' ? 1 : 0);
    for (const [k, v] of Object.entries(TOUCH_PRESETS[s])) Settings.set(k, v);
    store.set('tSchemeChosen', 1); this.apply(); if (this.syncRows) this.syncRows();
    if (typeof Menu !== 'undefined' && Menu.syncSettings) Menu.syncSettings();
  },
  dynScale: null, perf: { t: 0, n: 0 },
  applyScale() {
    if (!R.renderer) return;
    const set = Settings.get('renderScale'), q = set > 0 ? set : this.on ? (this.dynScale ?? 0.85) : 1; // phones: as sharp as the frames allow
    const pr = Math.min(window.devicePixelRatio || 1, this.on ? 2 : 1.5) * q;
    if (Math.abs(R.renderer.getPixelRatio() - pr) > 0.01) { R.renderer.setPixelRatio(pr); if (R.composer && R.composer.setPixelRatio) R.composer.setPixelRatio(pr); R.resize(); }
  },
  refreshHint() {
    const h = document.getElementById('t-fs'); if (!h) return;
    h.hidden = !(this.on && !this.standalone() && !(document.fullscreenElement || document.webkitFullscreenElement));
    h.textContent = this.isIOS() && !this.canFullscreen() ? 'For full screen: Share → Add to Home Screen' : 'Tap for full screen';
  },

  build() {
    const st = document.createElement('style');
    st.textContent = `
      #touch { position: fixed; inset: 0; z-index: 20; display: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; --ts: 1; --to: 0.8; }
      #touch, #t-abil { --main: #ff4f5e; --alert: #5fe3ff; --weight: #ffcf5a; --ink: #f6ece8; --rj: "Rajdhani", "Saira Condensed", "Arial Narrow", sans-serif; } /* the hero's palette (hudimplant.js IMP), set in layout() */
      body.touch #touch.live { display: block; }
      #touch .tb { position: absolute; width: max(44px, calc(var(--s) * var(--ts))); height: max(44px, calc(var(--s) * var(--ts))); display: grid; place-items: center; transform: translate(50%, 50%); transition: transform 0.14s cubic-bezier(0.3, 1.6, 0.5, 1), opacity 0.2s ease, filter 0.14s ease;
        color: var(--acc); opacity: calc(0.4 + 0.6 * var(--to)); }
      #touch .tb::before { content: ""; position: absolute; inset: calc(-10px * var(--ts)); } /* a hit area bigger than it looks */
      /* the implant's frame (hudimplant.js iFrame): skewed, the top right corner cut, a thin edge, dark glass, a tab on the top edge (CS-119, 2026-10-13: "Make sure the HUD and inputs match ... the game's new style") */
      #touch .fr, #t-abil .fr { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
      #touch .fr .gl, #t-abil .fr .gl { fill: rgba(2,2,5,0.42); stroke: var(--acc); stroke-opacity: 0.55; stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: fill 0.14s ease, stroke-opacity 0.14s ease; }
      #touch .fr .tab, #t-abil .fr .tab { fill: var(--acc); }
      #touch .tb svg.ic { position: relative; width: 44%; height: 44%; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; } /* icons only, as every phone game does: 7 px words were unreadable (2026-10-08) */
      #touch .tb .lb { position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); padding: 3px 9px 2px; background: var(--acc); color: #000; font: 700 13px/1 var(--rj); letter-spacing: 0.1em; text-transform: uppercase; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.25s ease; clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%); }
      #touch .tb .lb.show { opacity: 1; transition: none; }
      #touch .tb .bar { position: absolute; left: 14%; right: 14%; bottom: -8px; height: 4px; background: rgba(242,241,236,0.12); -webkit-mask: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px); mask: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px); pointer-events: none; }
      #touch .tb .bar b { display: block; height: 100%; background: var(--acc); transform-origin: left; transform: scaleX(0); transition: transform 0.15s ease; }
      #touch .tb.on { transform: translate(50%, 50%) scale(0.9); transition: none; opacity: 1; color: #fff; filter: drop-shadow(0 0 12px color-mix(in srgb, var(--acc) 60%, transparent)); }
      #touch .tb.on .fr .gl { fill: color-mix(in srgb, var(--acc) 40%, rgba(2,2,5,0.6)); stroke-opacity: 1; }
      #touch .tb.on svg.ic { filter: drop-shadow(-1.5px 0 rgba(255,40,72,0.85)) drop-shadow(1.5px 0 rgba(40,216,255,0.85)); } /* the lens's red and cyan split, on a press */
      #touch .tb.dim { opacity: calc(0.18 + 0.3 * var(--to)); }
      #touch .tb.warn { opacity: 1; filter: drop-shadow(0 0 12px rgba(255,45,74,0.75)); } #touch .tb.warn .fr .gl { animation: t-warn 0.28s ease-in-out infinite alternate; }
      #touch .tb.warn.w-heavy { filter: drop-shadow(0 0 12px rgba(255,207,90,0.75)); } #touch .tb.warn.w-heavy .fr .gl { animation-name: t-warn-h; } #touch .tb.warn.w-pierce .fr .gl { animation: t-warn-p 0.42s steps(1, end) infinite; }
      @keyframes t-warn { from { stroke: #ff2d4a; stroke-opacity: 1; stroke-width: 2; } to { stroke: #ff2d4a; stroke-opacity: 1; stroke-width: 4; fill: rgba(255,45,74,0.28); } }
      @keyframes t-warn-h { from { stroke: #ffcf5a; stroke-opacity: 1; stroke-width: 2; } to { stroke: #ffcf5a; stroke-opacity: 1; stroke-width: 4; fill: rgba(255,207,90,0.28); } }
      @keyframes t-warn-p { 0%, 30% { stroke: #ff1030; stroke-opacity: 1; stroke-width: 4; fill: rgba(255,16,48,0.35); } 15%, 45%, 100% { stroke: #5a0018; stroke-opacity: 1; stroke-width: 2; } }
      #touch .tb.flip .ic { animation: t-flip 0.22s ease; }
      @keyframes t-flip { from { transform: scale(0.4) rotate(-40deg); opacity: 0; } to { transform: none; opacity: 1; } }
      #touch .tb .wt { position: absolute; top: 6%; right: 16%; font: 700 max(12px, calc(14px * var(--ts)))/1 var(--rj); color: var(--acc); }
      #touch .sm { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 96px); width: 42px; height: 42px; display: grid; place-items: center; color: var(--ink); --acc: var(--ink); opacity: calc(0.4 + 0.6 * var(--to)); }
      #touch .sm svg.si { position: relative; width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
      #touch .sm.on { --acc: var(--main); color: #fff; } #touch .sm.on .fr .gl { fill: color-mix(in srgb, var(--main) 45%, rgba(2,2,5,0.6)); }
      /* the stick: a ring with the code look's ticks; past 92% the outer ring lights in Weight's gold, and that's the sprint */
      #touch .stick-base { position: absolute; width: 140px; height: 140px; margin: -70px 0 0 -70px; pointer-events: none; opacity: 0; transition: opacity 0.12s ease; }
      #touch .stick-base.on { opacity: 1; }
      #touch .stick-base svg { width: 100%; height: 100%; overflow: visible; }
      #touch .stick-base .r0 { fill: rgba(2,2,5,0.35); stroke: rgba(242,241,236,0.3); stroke-width: 1.5; }
      #touch .stick-base .tk { stroke: rgba(242,241,236,0.4); stroke-width: 2; }
      #touch .stick-base .run { fill: none; stroke: var(--weight); stroke-width: 3; opacity: 0; transition: opacity 0.1s ease; }
      #touch .stick-base.run .run { opacity: 1; }
      #touch .stick-knob { position: absolute; width: 50px; height: 50px; margin: -25px 0 0 -25px; pointer-events: none; opacity: 0; --acc: var(--ink); }
      #touch .stick-knob.on { opacity: 1; }
      #touch .stick-knob .fr .gl { fill: color-mix(in srgb, var(--ink) 30%, rgba(2,2,5,0.5)); stroke-opacity: 0.9; }
      #touch .stick-knob.run { --acc: var(--weight); filter: drop-shadow(0 0 12px color-mix(in srgb, var(--weight) 70%, transparent)); }
      #touch .stick-hint { position: absolute; left: calc(env(safe-area-inset-left, 0px) + 96px); bottom: 96px; width: 104px; height: 104px; margin: 0 0 -52px -52px; border-radius: 50%; pointer-events: none; box-shadow: inset 0 0 0 1.5px rgba(242,241,236,0.14); transition: opacity 0.2s ease; }
      #touch .stick-hint::after { content: ""; position: absolute; inset: 38%; background: rgba(242,241,236,0.14); clip-path: polygon(20% 0, 80% 0, 100% 20%, 80% 100%, 0 100%, 0 20%); }
      #touch .stick-hint span { position: absolute; top: calc(100% + 6px); left: 50%; transform: translateX(-50%); font: 400 11px/1 var(--mono, monospace); color: rgba(242,241,236,0.42); white-space: nowrap; }
      #touch .stick-hint.off { opacity: 0; }
      #t-abil { position: fixed; inset: 0; z-index: 21; display: none; pointer-events: none; }
      #t-abil.live { display: block; }
      #t-abil .ab { position: absolute; width: 84px; height: 76px; margin: -38px 0 0 -42px; pointer-events: auto; display: grid; place-items: center; text-align: center; --acc: var(--c); color: var(--c); font: 500 22px/1 var(--mono, monospace); touch-action: none; transition: transform 0.12s ease; }
      #t-abil .ab > div { position: relative; }
      #t-abil .ab small { display: block; font: 700 12px/1.2 var(--rj); letter-spacing: 0.1em; text-transform: uppercase; color: #f4efe4; margin-top: 4px; }
      #t-abil .ab.off { opacity: 0.35; }
      #t-abil .ab.sel { transform: scale(1.12); filter: drop-shadow(0 0 14px var(--c)); } #t-abil .ab.sel .fr .gl { stroke-opacity: 1; fill: color-mix(in srgb, var(--c) 25%, rgba(2,2,5,0.7)); }
      #t-abil .arr { position: absolute; top: 50%; width: 56px; height: 56px; margin-top: -28px; pointer-events: auto; display: grid; place-items: center; --acc: #f2f1ec; color: #f2f1ec; font: 500 20px/1 var(--mono, monospace); touch-action: none; }
      #t-abil .arr span { position: relative; }
      /* the first time on a phone: the choice as a command in the title's terminal (title.js: JetBrains Mono, white, a flag a developer smiles at) */
      #t-scheme { position: fixed; inset: 0; z-index: 55; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,0.86); padding: max(12px, env(safe-area-inset-top, 0px)) max(16px, env(safe-area-inset-right, 0px)) 12px max(16px, env(safe-area-inset-left, 0px)); font: 400 13px/1.5 var(--mono, monospace); color: #f2f1ec; }
      #t-scheme.on { display: flex; }
      #t-scheme .wrap { width: min(720px, 100%); }
      #t-scheme .ps { color: rgba(242,241,236,0.45); } #t-scheme .ps b { color: #f2f1ec; font-weight: 500; }
      #t-scheme .out { color: rgba(242,241,236,0.55); margin: 4px 0 10px; }
      #t-scheme .card { all: unset; box-sizing: border-box; display: grid; grid-template-columns: 1.2em 7.5em 1fr; gap: 0 10px; align-items: baseline; width: 100%; padding: 12px 10px; min-height: 52px; cursor: pointer; border-left: 2px solid transparent; }
      #t-scheme .card + .card { margin-top: 4px; }
      #t-scheme .card b { font-weight: 700; font-size: 15px; } #t-scheme .card .f { color: rgba(242,241,236,0.45); } #t-scheme .card span { grid-column: 3; color: rgba(242,241,236,0.74); }
      #t-scheme .card i { font-style: normal; color: rgba(242,241,236,0.45); } #t-scheme .card.rec i { color: #fff; }
      #t-scheme .card.rec { background: rgba(242,241,236,0.06); border-left-color: #fff; }
      #t-scheme .card:active { background: rgba(242,241,236,0.14); }
      #t-scheme p { margin: 10px 0 0; color: rgba(242,241,236,0.45); } #t-scheme p::after { content: "_"; animation: t-blink 1s steps(1) infinite; } @keyframes t-blink { 50% { opacity: 0; } }
      /* the layout editor (Settings → Touch → Edit layout): every button named, the picked one outlined, a terminal's bar of tools on top */
      #touch.edit .tb { opacity: 1; } #touch.edit .tb::after { content: attr(aria-label); position: absolute; top: calc(100% + 10px); left: 50%; transform: translateX(-50%); font: 400 11px/1 var(--mono, monospace); color: rgba(242,241,236,0.7); white-space: nowrap; text-transform: lowercase; pointer-events: none; }
      #touch.edit .tb.pick { outline: 1.5px dashed #fff; outline-offset: 6px; } #touch.edit .stick-hint { opacity: 1; box-shadow: inset 0 0 0 1.5px rgba(242,241,236,0.5); } #touch.edit .stick-hint.pick { outline: 1.5px dashed #fff; outline-offset: 6px; }
      #t-edit { position: fixed; left: 50%; top: max(8px, env(safe-area-inset-top, 0px)); transform: translateX(-50%); z-index: 56; display: none; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; max-width: calc(100vw - 24px); padding: 8px 10px; background: rgba(0,0,0,0.88); box-shadow: inset 0 0 0 1px rgba(242,241,236,0.2); font: 400 12px/1 var(--mono, monospace); color: #f2f1ec; }
      body.t-editing #t-edit { display: flex; }
      #t-edit .ps { color: rgba(242,241,236,0.45); width: 100%; text-align: center; margin-bottom: 2px; } #t-edit .ps b { color: #f2f1ec; font-weight: 500; }
      #t-edit button { all: unset; box-sizing: border-box; min-height: 40px; min-width: 44px; padding: 0 12px; display: grid; place-items: center; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(242,241,236,0.3); color: #f2f1ec; font: inherit; }
      #t-edit button:active { background: rgba(242,241,236,0.18); } #t-edit button.go { background: #f2f1ec; color: #000; font-weight: 700; } #t-edit button[disabled] { opacity: 0.3; }
      #rotate { position: fixed; inset: 0; z-index: 60; display: none; place-items: center; background: #07060a; color: #f4efe4; font: 600 13px/1.6 var(--mono, monospace); letter-spacing: 0.2em; text-transform: uppercase; text-align: center; padding: 24px; }
      #rotate b { display: block; font: 400 64px/1 var(--num, sans-serif); color: #ff2d4a; margin-bottom: 16px; }
      @media (orientation: portrait) { body.touch #rotate { display: grid; } }
      #t-fs { margin-top: 14px; font: 600 11px/1.4 var(--mono, monospace); letter-spacing: 0.2em; text-transform: uppercase; color: var(--gold, #ffcf5a); }
      body.touch .t-foot, body.touch #title .hint { display: none; }`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'touch'; document.body.appendChild(el); this.el = el;
    const rot = document.createElement('div'); rot.id = 'rotate'; rot.innerHTML = '<div><b>⟳</b>Turn your phone sideways</div>'; document.body.appendChild(rot);
    const ab = document.createElement('div'); ab.id = 't-abil'; document.body.appendChild(ab); this.abilityEl = ab;
    const press = document.getElementById('t-press'); if (press) { const h = document.createElement('div'); h.id = 't-fs'; h.hidden = true; h.addEventListener('click', (e) => { e.stopPropagation(); this.fullscreen(); }); press.after(h); }
    // the first time on a phone: which scheme?
    const sc = document.createElement('div'); sc.id = 't-scheme';
    sc.innerHTML = `<div class="wrap"><div class="ps">tombaugh@pluto:~$ <b>counterstance --controls</b></div><div class="out">how do you want to play? tap one.</div>
      <button class="card rec" data-s="modern" type="button"><i>›</i><b>modern</b><span><span class="f">--assist</span> the game does the hard parts: moving, climbing, locking on, combos. the parry is yours, with a wider window. <i>[recommended]</i></span></button>
      <button class="card" data-s="classic" type="button"><i> </i><b>classic</b><span><span class="f">--raw</span> every button, like the keyboard. no help unless you switch it on.</span></button>
      <p>change it any time: settings → touch</p></div>`;
    document.body.appendChild(sc); this.schemeEl = sc;
    for (const c of sc.querySelectorAll('.card')) c.addEventListener('click', (e) => { e.stopPropagation(); this.setScheme(c.dataset.s); sc.classList.remove('on'); Sound.ui(); });
    // Settings → Touch: the layout editor and the stick (rows of their own, after the scheme)
    const row0 = document.getElementById('s-tscheme') && document.getElementById('s-tscheme').closest('.set');
    if (row0) {
      row0.insertAdjacentHTML('afterend', '<div class="set"><label for="s-tedit">Button layout</label><div class="ctl"><button type="button" class="mi" id="s-tedit"><span class="mi-k">Edit layout</span></button></div><p class="d">Drag every button where your thumbs want it, size each one, and put the stick where you like. Kept for each scheme.</p></div>'
        + '<div class="set"><label for="s-tstick">Stick</label><div class="ctl"><input type="range" id="s-tstick" min="0" max="1" step="1"><output id="o-tstick"></output></div><p class="d">Floating: it starts wherever your thumb lands on the left half. Fixed: always where you put it.</p></div>'
        + '<div class="set"><label for="s-ttrav">Climb and vault for you</label><div class="ctl"><input type="checkbox" id="s-ttrav"></div><p class="d">Push into a wall and you are over it: a low ledge vaults, a tall wall climbs while you keep pushing. No jump to time.</p></div>'
        + '<div class="set"><label for="s-tadmg">Assisted damage</label><div class="ctl"><input type="range" id="s-tadmg" min="0.5" max="1" step="0.05"><output id="o-tadmg"></output></div><p class="d">The auto combo\'s own cuts hit this hard (your own presses are always full), so the easy way is never the strong one.</p></div>');
      document.getElementById('s-tedit').addEventListener('click', (e) => { e.stopPropagation(); this.editLayout(); });
      const rs = document.getElementById('s-tstick'), os = document.getElementById('o-tstick'), show = () => { rs.value = Settings.get('tStick') === 1 ? 1 : 0; os.textContent = rs.value === '1' ? 'FIXED' : 'FLOATING'; };
      const tv = document.getElementById('s-ttrav'), ad = document.getElementById('s-tadmg'), oa = document.getElementById('o-tadmg');
      this.syncRows = () => { show(); tv.checked = this.traverseOn() || (!this.on && (Settings.get('tTraverse') ?? this.modern)); ad.value = Settings.get('tAssistDmg') ?? 0.85; oa.textContent = Math.round(ad.value * 100) + '%'; };
      rs.addEventListener('input', () => { Settings.set('tStick', +rs.value); show(); }); tv.addEventListener('change', () => Settings.set('tTraverse', tv.checked)); ad.addEventListener('input', () => { Settings.set('tAssistDmg', +ad.value); this.syncRows(); });
      this.syncStick = show; this.syncRows();
    }
    // the stick (the left half) and looking (anywhere else); a quick tap on an enemy locks onto it
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tb, .sm')) return;
      e.preventDefault(); Sound.init();
      if (this.editing) { const h = this.hint.getBoundingClientRect(); if (Math.hypot(e.clientX - h.left - h.width / 2, e.clientY - h.top - h.height / 2) < h.width * 0.8) this.editDrag(e, this.hint, 'stick'); else { this.mark(null); this.drawEditBar(); } return; }
      if (e.clientX < window.innerWidth * 0.48 && !this.stick) {
        const fix = Settings.get('tStick') === 1, h = fix && this.hint.getBoundingClientRect(), ox = fix ? h.left + h.width / 2 : e.clientX, oy = fix ? h.top + h.height / 2 : e.clientY; // Fixed: the stick is where you put it; Floating: where your thumb lands
        this.stick = { id: e.pointerId, ox, oy, x: 0, y: 0 };
        this.place(this.base, ox, oy); this.place(this.knob, ox, oy); if (fix) el.dispatchEvent(new PointerEvent('pointermove', { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY }));
        this.base.classList.add('on'); this.knob.classList.add('on'); this.hint.classList.add('off');
      } else if (!this.look) this.look = { id: e.pointerId, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0 };
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
    });
    el.addEventListener('pointermove', (e) => {
      const s = this.stick, l = this.look;
      if (s && e.pointerId === s.id) {
        const R0 = 62, dx = e.clientX - s.ox, dy = e.clientY - s.oy, L = Math.hypot(dx, dy);
        if (L > R0 * 1.35) { s.ox = e.clientX - dx / L * R0 * 1.35; s.oy = e.clientY - dy / L * R0 * 1.35; this.place(this.base, s.ox, s.oy); } // the base follows a thumb that drifts too far
        const ddx = e.clientX - s.ox, ddy = e.clientY - s.oy, LL = Math.hypot(ddx, ddy), k = LL > R0 ? R0 / LL : 1;
        const m = Math.min(1, LL / R0), dead = 0.12, mm = m < dead ? 0 : (m - dead) / (1 - dead); // a small dead zone, then the full range
        s.x = LL ? ddx / LL * mm : 0; s.y = LL ? -ddy / LL * mm : 0;
        this.place(this.knob, s.ox + ddx * k, s.oy + ddy * k);
        const run = mm > 0.92 && !!this.a('tSprint'); this.knob.classList.toggle('run', run); this.base.classList.toggle('run', run);
        Input.touchStick = [s.x, s.y];
      } else if (l && e.pointerId === l.id) {
        const dx = e.clientX - l.lx, dy = e.clientY - l.ly;
        Input.touchLook[0] += dx; Input.touchLook[1] += dy; l.moved += Math.abs(dx) + Math.abs(dy); l.lx = e.clientX; l.ly = e.clientY;
      }
    });
    const end = (e) => {
      if (this.stick && e.pointerId === this.stick.id) { this.stick = null; Input.touchStick = [0, 0]; this.base.classList.remove('on'); this.knob.classList.remove('on', 'run'); this.base.classList.remove('run'); this.hint.classList.remove('off'); }
      if (this.look && e.pointerId === this.look.id) { const l = this.look; this.look = null; if (l.moved < 12 && performance.now() - l.t < 260) this.tapLock(l.sx, l.sy); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    this.layout();
  },
  place(n, x, y) { n.style.left = x + 'px'; n.style.top = y + 'px'; },
  buttons(scheme = this.scheme, hero = Player.def && Player.def.name) {
    const x = TOUCH_EXTRA[hero], base = x ? TOUCH_LAYOUT[scheme].concat(x[scheme]) : TOUCH_LAYOUT[scheme], c = this.custom(scheme); // (where you put them: the layout editor)
    return base.map((q) => (c[q[0]] ? [q[0], q[1], c[q[0]][0], c[q[0]][1], q[4] * (c[q[0]][2] || 1), q[5]] : q));
  },
  // ── the layout, yours (the user, 2026-10-13: "the layout should be configurable, the whole experience should be configurable (see cod
  // mobile)"): every button dragged where your thumbs want it and sized one by one, the stick fixed where you put it or floating where you
  // touch. Kept per scheme: store tLayout_v1 = { modern: { parry: [right, bottom, size ×], stick: [left, bottom] }, classic: { ... } } ──
  custom(scheme = this.scheme) { const L = store.get('tLayout_v1', null); return (L && L[scheme]) || {}; },
  saveCustom(c, scheme = this.scheme) { const L = store.get('tLayout_v1', null) || {}; L[scheme] = c; store.set('tLayout_v1', L); },
  editLayout() {
    if (!this.on) return;
    this.editing = { back: Menu.cur, pick: null, c: JSON.parse(JSON.stringify(this.custom())) }; Menu.close(); Input.unlock();
    document.body.classList.add('t-editing'); this.layout(); this.el.classList.add('live', 'edit'); this.shown = true; this.drawEditBar(); Sound.ui();
  },
  endEdit(save = true) {
    const E = this.editing; if (!E) return; if (save) this.saveCustom(E.c);
    this.editing = null; document.body.classList.remove('t-editing'); this.el.classList.remove('edit'); this.shown = false; this.el.classList.remove('live'); this.layout();
    if (E.back) Menu.open(E.back); Sound.ui();
  },
  drawEditBar() {
    let bar = document.getElementById('t-edit');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 't-edit'; document.body.appendChild(bar);
      bar.addEventListener('pointerdown', (e) => e.stopPropagation());
      bar.addEventListener('click', (e) => {
        const k = e.target.closest('button') && e.target.closest('button').dataset.k, E = this.editing; if (!k || !E) return; e.stopPropagation(); Sound.ui();
        if (k === 'done') return this.endEdit(true);
        if (k === 'cancel') return this.endEdit(false);
        if (k === 'reset') { E.c = {}; E.pick = null; }
        if (k === 'stick') { Settings.set('tStick', Settings.get('tStick') === 1 ? 0 : 1); if (this.syncStick) this.syncStick(); }
        if ((k === 'minus' || k === 'plus') && E.pick && E.pick !== 'stick') { const q = this.buttons().find((b) => b[0] === E.pick), base = (TOUCH_LAYOUT[this.scheme].concat((TOUCH_EXTRA[this.hero] || {})[this.scheme] || [])).find((b) => b[0] === E.pick);
          const cur = E.c[E.pick] || [q[2], q[3], 1]; cur[2] = clamp(+((cur[2] || 1) * (k === 'plus' ? 1.1 : 1 / 1.1)).toFixed(3), 0.6, 1.8); E.c[E.pick] = cur; if (!base) delete E.c[E.pick]; }
        this.saveCustomLive(); this.drawEditBar();
      });
    }
    const E = this.editing, nm = !E || !E.pick ? 'tap or drag a button' : E.pick === 'stick' ? 'the stick' : (this.buttons().find((b) => b[0] === E.pick) || [0, E.pick])[1].toLowerCase();
    const sz = E && E.pick && E.pick !== 'stick' && E.c[E.pick] ? Math.round((E.c[E.pick][2] || 1) * 100) + '%' : '100%';
    bar.innerHTML = `<div class="ps">~/.config/counterstance $ <b>layout --edit --${this.scheme}</b> · ${nm}${E && E.pick && E.pick !== 'stick' ? ' · ' + sz : ''}</div>`
      + `<button data-k="minus" type="button"${E && E.pick && E.pick !== 'stick' ? '' : ' disabled'}>size −</button><button data-k="plus" type="button"${E && E.pick && E.pick !== 'stick' ? '' : ' disabled'}>size +</button>`
      + `<button data-k="stick" type="button">stick: ${Settings.get('tStick') === 1 ? 'fixed' : 'floating'}</button><button data-k="reset" type="button">reset</button><button data-k="cancel" type="button">cancel</button><button data-k="done" class="go" type="button">done</button>`;
  },
  saveCustomLive() { const E = this.editing; if (!E) return; const keep = E.pick; this.saveCustom(E.c); this.layout(); this.el.classList.add('live', 'edit'); this.mark(keep); },
  mark(k) { if (this.editing) this.editing.pick = k; for (const b of this.el.querySelectorAll('.tb')) b.classList.toggle('pick', b.dataset.a === k); this.hint.classList.toggle('pick', k === 'stick'); },
  // a drag in the editor: the button's centre follows the finger, as distances from the corner it's measured from (so it stays put on any screen)
  editDrag(e, node, k) {
    e.preventDefault(); e.stopPropagation(); try { node.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
    const E = this.editing, ts = parseFloat(this.el.style.getPropertyValue('--ts')) || 1, r0 = node.getBoundingClientRect(), cx0 = r0.left + r0.width / 2, cy0 = r0.top + r0.height / 2, W = innerWidth, H = innerHeight;
    this.mark(k); this.drawEditBar();
    const q = k === 'stick' ? null : this.buttons().find((b) => b[0] === k), st = k === 'stick' ? (E.c.stick || [96, 96]) : (E.c[k] || [q[2], q[3], 1]);
    const padR = k === 'stick' ? cx0 - st[0] : W - cx0 - st[0] * ts, padB = H - cy0 - st[1] * (k === 'stick' ? 1 : ts), ox = e.clientX - cx0, oy = e.clientY - cy0; // the safe area's share, measured
    const move = (ev) => { if (ev.pointerId !== e.pointerId) return; const cx = clamp(ev.clientX - ox, 24, W - 24), cy = clamp(ev.clientY - oy, 24, H - 24);
      if (k === 'stick') { E.c.stick = [Math.round(cx - padR), Math.round(H - cy - padB)]; node.style.left = cx + 'px'; node.style.bottom = (H - cy) + 'px'; node.style.margin = '0 0 -52px -52px'; }
      else { const c = E.c[k] || [q[2], q[3], 1]; c[0] = Math.round((W - cx - padR) / ts); c[1] = Math.round((H - cy - padB) / ts); E.c[k] = c; node.style.right = `calc(${padR}px + ${c[0]}px * var(--ts))`; node.style.bottom = `calc(${padB}px + ${c[1]}px * var(--ts))`; } };
    const up = (ev) => { if (ev.pointerId !== e.pointerId) return; node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); this.saveCustomLive(); };
    node.addEventListener('pointermove', move); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  },
  // where each button sits on a screen of vw × vh CSS px (no safe area): [action, cx, cy, radius]. The layout check reads it
  rects(vw, vh, scheme = this.scheme, hero) { const ts = Settings.get('tSize') * clamp(Math.min(vh, vw) / 430, 0.72, 1.15); return this.buttons(scheme, hero).map(([a, , r, b, sz]) => [a, vw - r * ts, vh - b * ts, Math.max(44, sz * ts) / 2]); },
  // (re)build the buttons for the scheme
  layout() {
    const el = this.el; el.textContent = ''; this.btn = {};
    const ticks = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); return `<line class="tk" x1="${(70 + c * 58).toFixed(1)}" y1="${(70 + s * 58).toFixed(1)}" x2="${(70 + c * 64).toFixed(1)}" y2="${(70 + s * 64).toFixed(1)}"/>`; }).join('');
    el.insertAdjacentHTML('beforeend', `<div class="stick-hint"><span>drag to move</span></div><div class="stick-base"><svg viewBox="0 0 140 140"><circle class="r0" cx="70" cy="70" r="62"/>${ticks}<circle class="run" cx="70" cy="70" r="68"/></svg></div><div class="stick-knob">${TFRAME}</div>`);
    this.hint = el.querySelector('.stick-hint'); this.base = el.querySelector('.stick-base'); this.knob = el.querySelector('.stick-knob');
    const sp = this.custom().stick; if (sp) { this.hint.style.left = `calc(env(safe-area-inset-left, 0px) + ${sp[0]}px)`; this.hint.style.bottom = `${sp[1]}px`; } // (where you put the stick)
    this.hero = Player.def && Player.def.name;
    const pal = typeof HUD !== 'undefined' && HUD.pal ? HUD.pal() : null; // the hero's colours, the implant HUD's own
    if (pal) for (const n of [el, this.abilityEl]) { n.style.setProperty('--main', pal.main); n.style.setProperty('--alert', pal.alert); n.style.setProperty('--weight', pal.weight); n.style.setProperty('--ink', pal.text); }
    for (const [a, label, r, b, s, acc] of this.buttons()) {
      const d = document.createElement('div'); d.className = 'tb'; d.dataset.a = a;
      d.style.cssText = `right:calc(env(safe-area-inset-right, 0px) + ${r}px * var(--ts));bottom:calc(env(safe-area-inset-bottom, 0px) + ${b}px * var(--ts));--s:${s}px;--acc:var(--${acc})`;
      const meter = a === 'release' || a === 'dash' || a === 'ability' || a === 'reload' ? '<i class="bar"><b></b></i>' : ''; // a meter in the implant's cells
      d.setAttribute('aria-label', label);
      d.innerHTML = `${TFRAME}${meter}<svg class="ic" viewBox="0 0 24 24">${TOUCH_ICONS[a === 'context' ? 'grapple' : a]}</svg>${a === 'context' ? '<span class="lb"></span>' : ''}${a === 'ability' ? '<span class="wt"></span>' : ''}`;
      el.appendChild(d); this.btn[a] = d; this.wireButton(d, a);
    }
    { const s = document.createElement('div'); s.className = 'sm'; s.style.cssText = 'left:auto;right:calc(env(safe-area-inset-right, 0px) + 14px);top:calc(env(safe-area-inset-top, 0px) + 14px);display:none'; s.innerHTML = `${TFRAME}<svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS.skip}</svg>`; s.setAttribute('aria-label', 'Skip');
      s.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (typeof Prologue !== 'undefined' && Prologue.live && Game.state === 'cutscene') Prologue.skip(); }); el.appendChild(s); this.skipEl = s; } // the prologue's memories skip on Escape: a phone has none (2026-10-13)
    for (const [k, left] of [['pause', 14], ['fs', 62]]) {
      const s = document.createElement('div'); s.className = 'sm'; s.dataset.k = k; s.style.left = `calc(env(safe-area-inset-left, 0px) + ${left}px)`; s.innerHTML = `${TFRAME}<svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS[k]}</svg>`;
      s.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); s.classList.add('on'); if (k === 'pause' && Game.state === 'play') Game.pause(); if (k === 'fs') this.fullscreen(); });
      s.addEventListener('pointerup', () => s.classList.remove('on'));
      el.appendChild(s);
    }
    this.ctxKind = null;
  },
  wireButton(d, a) {
    const down = (e) => {
      if (this.editing) { this.editDrag(e, d, a); return; } // the editor moves it instead
      e.preventDefault(); e.stopPropagation(); try { d.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      d.classList.add('on'); Sound.init(); this.buzz(7); Input.lastDevice = 'touch';
      d.downAt = performance.now();
      if (a === 'ability') { this.toggleAbilities(); return; }
      if (a === 'context') { this.useContext(true); return; }
      if (a === 'grapple' && this.a('tGrapple')) { Player.autoGrapple(); return; } // one tap: it finds something
      if (a === 'attack' && this.a('tAutoCombo')) { // Modern: beside an enemy, holding is the auto combo; on your own, the charge
        const near = Enemies.list.some((q) => q.alive && q.state !== 'spawn' && Math.hypot(q.x - Player.x, q.z - Player.z) < 4.5);
        this.combo = near ? { t: 0.14 } : null;
        Input.press('attack'); if (!near) Input.touchHeld.add('attack');
        return;
      }
      Input.touchHeld.add(a); Input.press(a);
    };
    const up = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (this.editing || !d.classList.contains('on')) return;
      d.classList.remove('on');
      const held = performance.now() - (d.downAt || 0);
      if (a === 'ability' || (a === 'grapple' && this.a('tGrapple'))) return;
      if (a === 'context') { this.useContext(false); return; }
      if (a === 'attack') this.combo = null;
      if (a === 'release' && this.a('tAutoCounter') && held < 260 && Combat.debt >= Tune.get('costRelease')) { this.autoCounter = 0.95; return; } // Modern: a tap gathers for you, then lets go
      Input.touchHeld.delete(a); Input.release(a);
    };
    d.addEventListener('pointerdown', down); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); d.addEventListener('lostpointercapture', up);
  },
  tapLock(x, y) { // a tap on an enemy locks onto it; a tap on nothing lets go
    if (Game.state !== 'play' || Abilities.open) return;
    let best = null, bd = 70;
    for (const e of Enemies.list) {
      if (!e.alive || e.state === 'spawn') continue;
      const c = e.center, p = R.toScreen(c[0], c[1], c[2]); if (p[2] >= 1) continue;
      const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = e; }
    }
    if (best) { Player.hardLock = best; Player.target = best; Sound.lockOn(true); this.buzz(10); }
    else if (Player.hardLock) { Player.hardLock = null; Sound.lockOn(false); }
  },

  // ── Modern's context button: whatever you need right now ──
  context() {
    const P = Player;
    if (Partner.here && Partner.state === 'dead' && Math.hypot(Partner.x - P.x, Partner.z - P.z) < 40 && Combat.debt >= 12) return ['revive', 'Revive'];
    if (P.onGround && P.finishTarget && P.finishTarget()) return ['finish', 'Finish'];
    if (!P.onGround && P.canDive() && P.y - World.groundAt(P.x, P.z, P.y) > 3) return ['dive', 'Dive'];
    if (P.state === 'slide') return ['stand', 'Stand'];
    if (P.onGround && P.sprint && Math.hypot(P.vx, P.vz) > MV.RUN) return ['slide', 'Slide'];
    return ['grapple', 'Hook'];
  },
  useContext(down) {
    // the release answers the press it belongs to, not whatever the button shows by then (the user, 2026-09-27:
    // pressed as DIVE, the button turned back into HOOK mid-dive, so letting go never let go of C, and the wave
    // after the landing charged forever)
    const P = Player, k = down ? (this.ctxKind || 'grapple') : this.ctxDown;
    if (down) this.ctxDown = k;
    if (!down) { this.ctxDown = null; if (k === 'dive') { Input.touchHeld.delete('slide'); Input.release('slide'); } return; }
    if (k === 'revive') { Abilities.quick('revive', Partner); return; }
    if (k === 'finish') { const t = P.finishTarget(); if (t) P.startFinisher(t); return; }
    if (k === 'dive') { Input.touchHeld.add('slide'); Input.press('slide'); return; } // held: the dive
    if (k === 'slide' || k === 'stand') { Input.press('slide'); return; }
    P.autoGrapple();
  },

  // ── abilities, by touch: tap the button to open the radial, then tap an ability (hold it to pour) ──
  toggleAbilities() { if (Abilities.open) Input.touchHeld.delete('ability'); else Input.touchHeld.add('ability'); },
  drawAbilities() {
    const el = this.abilityEl, want = this.on && Abilities.open && Game.state === 'play';
    el.classList.toggle('live', want);
    if (!want) { if (el.childElementCount) el.textContent = ''; return; }
    if (!el.childElementCount) {
      const cx = window.innerWidth / 2, cy = window.innerHeight * 0.5, R0 = Math.min(130, window.innerHeight * 0.32);
      ABILITIES.forEach((ab, i) => {
        const a = -Math.PI / 2 + i / ABILITIES.length * TAU, b = document.createElement('div');
        b.className = 'ab'; b.style.setProperty('--c', ab.color); b.style.left = cx + Math.cos(a) * R0 + 'px'; b.style.top = cy + Math.sin(a) * R0 + 'px';
        b.innerHTML = `${TFRAME}<div>${HUD.glyph(ab)}<small>${ab.name} ${ab.cost}${ab.charge ? '+' : ''}</small></div>`;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
          if (Abilities.sel !== i) { Abilities.sel = i; Abilities.tgtI = Abilities.defaultTarget(ab, Abilities.targetsFor(ab)); }
          Input.touchHeld.add('use'); Input.press('use'); this.buzz(8); // hold to pour
        });
        const up = (e) => { e.preventDefault(); if (!Input.touchHeld.has('use')) return; Input.touchHeld.delete('use'); setTimeout(() => Input.touchHeld.delete('ability'), 60); }; // it fires on letting go, then the radial closes
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        el.appendChild(b);
      });
      for (const [d, side] of [[-1, 'left'], [1, 'right']]) {
        const b = document.createElement('div'); b.className = 'arr'; b.style[side] = `calc(50% - ${R0 + 120}px)`; b.innerHTML = `${TFRAME}<span>${d < 0 ? '<' : '>'}</span>`;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Abilities.cycleTarget(d); });
        el.appendChild(b);
      }
      const close = document.createElement('div'); close.className = 'arr'; close.style.left = 'calc(50% - 28px)'; close.style.top = `calc(50% + ${R0 + 70}px)`; close.innerHTML = `${TFRAME}<span>esc</span>`;
      close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Input.touchHeld.delete('ability'); });
      el.appendChild(close);
    }
    ABILITIES.forEach((ab, i) => { const b = el.children[i]; if (b) { b.classList.toggle('off', !Abilities.usable(ab)); b.classList.toggle('sel', i === Abilities.sel); } });
  },

  // every frame: show the controls only while playing (menus take taps themselves), and keep them honest
  meter(a, k) { const b = this.btn[a]; if (!b) return; const fg = b.querySelector('.bar b'); if (fg) { const v = `scaleX(${clamp01(k).toFixed(3)})`; if (fg.style.transform !== v) fg.style.transform = v; } },
  tick(dt) {
    const live = this.on && !!this.editing || this.on && (Game.state === 'play' || Game.state === 'dead' || (Game.state === 'cutscene' && typeof Prologue !== 'undefined' && Prologue.live && !!Prologue.M)) && !Menu.cur && !(typeof CoopUI !== 'undefined' && CoopUI.el && !CoopUI.el.hidden);
    if (live !== this.shown) {
      this.shown = live; this.el.classList.toggle('live', live);
      if (!live) { Input.touchHeld.clear(); Input.touchStick = [0, 0]; this.stick = null; this.look = null; this.combo = null; this.autoCounter = 0; for (const b of this.el.querySelectorAll('.on')) b.classList.remove('on'); this.base.classList.remove('on'); this.knob.classList.remove('on'); }
    }
    if (this.on && Menu.cur === 'title' && !store.get('tSchemeChosen') && !document.getElementById('title').classList.contains('splash')) this.schemeEl.classList.add('on'); // once
    if (!this.on) return;
    this.drawAbilities();
    if (!live || this.editing) return;
    const P = Player;
    if (this.skipEl) { const sk = Game.state === 'cutscene' && typeof Prologue !== 'undefined' && Prologue.live ? 'grid' : 'none'; if (this.skipEl.style.display !== sk) this.skipEl.style.display = sk; }
    if (Game.state === 'play') this.assistTraversal(P, dt);
    // Modern's auto combo: keep cutting while it's open, and wait while it's guarding
    if (this.combo) {
      this.combo.t -= dt;
      const t = P.target && P.target.alive ? P.target : null, guarded = !!(t && t.guards && t.guards(P));
      if (this.btn.attack) this.btn.attack.classList.toggle('dim', guarded);
      if (guarded && !this.combo.told) { this.combo.told = true; Prompt.show('Guarded: the auto combo waits.', { sub: 'PARRY WHEN THE PARRY BUTTON FLASHES · THEN IT CUTS', dur: 3.5, key: 'modernGuard' }); }
      if (!guarded && this.combo.t <= 0 && ['free', 'attack'].includes(P.state)) { Input.press('attack'); this.combo.t = 0.14; this.combo.auto = true; } // (auto: its cuts cost a little, dmgK)
    } else if (this.btn.attack) this.btn.attack.classList.remove('dim');
    // Modern's tap on Counter: gathering for you, then letting go
    // a failsafe: a held move with no thumb on any button (a lost pointer-up) is let go after a moment
    if (!this.el.querySelector('.tb.on')) { this.idleHeldT = (this.idleHeldT || 0) + dt; if (this.idleHeldT > 0.25) for (const k of ['slide', 'attack', 'parry', 'dash', 'jump', 'grapple', 'lock', 'reload', 'melee']) if (Input.touchHeld.has(k) && !(k === 'jump' && this.trav)) { Input.touchHeld.delete(k); Input.release(k); } } else this.idleHeldT = 0; // (the climb's own held jump is Modern's, not a lost thumb)
    if (this.autoCounter > 0) { this.autoCounter -= dt; if (this.autoCounter <= 0 || (P.state !== 'gather' && this.autoCounter < 0.8)) { this.autoCounter = 0; Input.touchHeld.delete('release'); Input.release('release'); } }
    // the parry button flashes when a blow is on its way to you
    if (this.btn.parry) { const k = this.threat(), b = this.btn.parry; b.classList.toggle('warn', !!k); b.classList.toggle('w-heavy', k === 'heavy'); b.classList.toggle('w-pierce', k === 'pierce'); if (k === 'pierce' && this.lastThreat !== 'pierce') this.buzz(12); this.lastThreat = k; }
    // meters: Weight toward a Counter, the dash coming back, Weight for abilities
    this.meter('release', Combat.debt / Tune.get('costRelease')); if (this.btn.release) this.btn.release.classList.toggle('dim', Combat.debt < Tune.get('costRelease'));
    this.meter('dash', 1 - (P.dashCD || 0) / MV.DASH_CD);
    this.meter('ability', Math.min(1, Combat.debt / 12)); const wt = this.btn.ability && this.btn.ability.querySelector('.wt'); if (wt) { const s = String(Combat.debt); if (wt.textContent !== s) wt.textContent = s; }
    if (this.btn.lock) this.btn.lock.classList.toggle('on', !!P.hardLock);
    if ((P.def && P.def.name) !== this.hero) this.layout();
    if (this.btn.reload) { // Clyde's reload: the ring is the reload's progress, and the button glows gold in its window (press it then)
      const G = P.gun, S = G && typeof GUN_LADDER !== 'undefined' && GUN_LADDER[G.ladder], b = this.btn.reload, rel = G && G.rel > 0, u = rel ? 1 - G.rel / G.relDur : 0;
      const gold = rel && !G.tried && u >= GUN.SWEET[0] && u <= GUN.SWEET[1]; b.classList.toggle('warn', gold); b.classList.toggle('w-heavy', gold);
      if (gold && !this.goldWas) this.buzz(10); this.goldWas = gold;
      this.meter('reload', rel ? u : 0); b.classList.toggle('dim', !rel && !!(G && S && G.ammo >= (S.mag || 1)));
    }
    // the context button
    if (this.btn.context && (this.ctxT = (this.ctxT || 0) - dt) <= 0) {
      this.ctxT = 0.12;
      const [k, label] = this.context();
      if (k !== this.ctxKind) {
        this.ctxKind = k; const b = this.btn.context;
        b.querySelector('.ic').innerHTML = TOUCH_ICONS[k]; const lb = b.querySelector('.lb'); lb.textContent = label;
        b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip');
        if (k !== 'grapple') { lb.classList.add('show'); clearTimeout(this.lbT); this.lbT = setTimeout(() => lb.classList.remove('show'), 1600); } else lb.classList.remove('show'); // the word, only while it's new
        b.style.setProperty('--acc', `var(--${{ revive: 'alert', finish: 'weight', dive: 'main', slide: 'ink', stand: 'ink', grapple: 'main' }[k]})`);
      }
      this.btn.context.classList.toggle('dim', k === 'grapple' && (P.grappleCharge <= 0 || P.state === 'grapple'));
    }
    // performance: when frames run long on a phone, fewer pixels, until they don't (auto only)
    if (Settings.get('renderScale') <= 0) {
      const pf = this.perf; pf.t += dt; pf.n++;
      if (pf.t >= 2) {
        const avg = pf.t / pf.n; pf.t = 0; pf.n = 0;
        const cur = this.dynScale ?? 0.85; pf.hold = Math.max(0, (pf.hold || 0) - 2);
        if (avg > 0.024 && cur > 0.46) { this.dynScale = Math.max(0.45, cur - 0.08); pf.hold = 12; this.applyScale(); } // slow: fewer pixels, and no climbing back for a while
        else if (avg < 0.019 && !pf.hold && cur < 1) { this.dynScale = Math.min(1, cur + 0.05); this.applyScale(); } // holding the frame: sharper. These are 60 Hz numbers (24 and 19 ms); the phone runs at 120 (QUESTIONS 141), so this only reacts once a frame averages 24 ms, about 42 fps: retune from the F3 overlay's raw numbers on the phone (CS-139), not from a desk
      }
    }
  },
  threat() { // a blow on its way to you (the same read as the glint, made louder)
    const P = Player;
    for (const e of Enemies.list) {
      if (!e.alive || !(e.glintT > 0)) continue;
      if (Math.hypot(e.x - P.x, e.z - P.z) > 7) continue;
      if (!e.remote && Net.connected && e.tgt && e.tgt !== P) continue;
      return e.atk && e.atk.pierce ? 'pierce' : e.glintHeavy ? 'heavy' : 'light';
    }
    for (const p of Threats.projs) {
      if (p.dead || p.reflected || p.ghost) continue;
      const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz), sp = Math.hypot(p.vx, p.vz) || 1;
      if (d < 9 && (dx * p.vx + dz * p.vz) / (d * sp || 1) > 0.7 && d / sp < 0.55) return p.weight === 'heavy' ? 'heavy' : 'light';
    }
    for (const h of Threats.hazards) if (h.k === 'lightning' && !h.struck && !h.ghost && h.T - h.t < 0.5 && Math.hypot(h.x - P.x, h.z - P.z) < 1.6) return 'heavy';
    return null;
  },

  // ── Modern's traversal (the user, 2026-10-13: "make movement easier by taking care of alot of things for user"): push into a wall and
  // you're over it. A low ledge vaults, a tall wall is climbed for as long as you keep pushing (movement.js: the climb is a held jump into
  // the wall), a ledge in the air is the mantle it always was. Nothing to time, no second button ──
  trav: null, pushT: 0,
  traverseOn() { const v = Settings.get('tTraverse'); return this.on && (v === undefined ? this.modern : !!v); },
  assistTraversal(P, dt) {
    if (!this.traverseOn()) { if (this.trav) this.travEnd(); return; }
    const st = Input.stick(), m = Math.hypot(st[0], st[1]), mv = m > 0.3 ? P.worldMove(st) : null, into = mv && P.wall ? P.intoWall(mv) : 0, T = this.trav;
    if (T) { // under way: the held jump is your push
      T.t += dt;
      if (P.state === 'climb') { T.climbed = true; if (into < 0.3 && m < 0.3) this.travEnd(); }
      else if (T.climbed || T.t > 0.7 || P.onGround && T.t > 0.25) this.travEnd();
      else if (!P.onGround && into > 0.6 && P.vy < 7) Input.touchHeld.add('jump'); // in the air against it: held, and movement.js climbs
      return;
    }
    if (P.state !== 'free' || !P.onGround || into < 0.7 || Input.touchHeld.has('jump') || !P.wallBox || P.wallBox.y1 < P.y + 0.35) { this.pushT = 0; return; }
    this.pushT += dt; if (this.pushT < 0.16) return; // a moment of pushing, so brushing a wall does nothing
    this.pushT = 0; this.trav = { t: 0 }; Input.press('jump'); Input.release('jump'); // a tap: the vault at a ledge, or the hop the climb leaves from
  },
  travEnd() { this.trav = null; if (Input.touchHeld.has('jump') && !(this.btn.jump && this.btn.jump.classList.contains('on'))) { Input.touchHeld.delete('jump'); Input.release('jump'); } },
  // the help costs something, as SF6's Modern does (its assisted specials hit softer): the auto combo's own cuts land at 85%, so Modern is the
  // easy way to play and never the strong one (in co-op, a phone beside a keyboard). Settings → Touch → Assisted damage; your own presses are full
  dmgK() { return this.on && this.combo && this.combo.auto ? clamp(Settings.get('tAssistDmg') ?? 0.85, 0.5, 1) : 1; },

  // ── the assists that live in the sim (called from player.js / render.js) ──
  sprintT: 0,
  assistSprint(P, st, dt) { // full tilt for a moment: sprinting, no dash needed
    if (!this.a('tSprint')) return;
    const full = Math.hypot(st[0], st[1]) > 0.92 && P.onGround && P.state === 'free' && !P.guarding;
    this.sprintT = full ? this.sprintT + dt : 0;
    if (this.sprintT > 0.3 && !P.sprint) { P.sprint = true; P.walkToggle = false; P.lostT = 0; }
  },
  camFollow(Cam, P, dt) { // the camera eases in behind you while you move and aren't looking yourself
    if (!this.a('tCamera') || Cam.idleT < 0.6 || P.hardLock) return;
    const sp = Math.hypot(P.vx, P.vz); if (sp < 1.5) return;
    const want = Math.atan2(-P.vx, -P.vz);
    Cam.yaw += wrapAngle(want - Cam.yaw) * Math.min(1, dt * 1.4 * Math.min(1, sp / 7));
    Cam.pitch += (0.2 - Cam.pitch) * Math.min(1, dt * 0.8);
  },
};
