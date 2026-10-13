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
  fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
// [action, label, right, bottom, size, accent]; positions in px at scale 1 from the bottom-right corner
const TOUCH_LAYOUT = {
  modern: [['parry', 'Parry', 72, 80, 100, '#8ff4ff'], ['attack', 'Attack', 192, 58, 90, '#f4efe4'], ['jump', 'Jump', 64, 204, 70, '#f4efe4'], ['dash', 'Dash', 172, 176, 64, '#f4efe4'],
    ['context', 'Hook', 282, 128, 66, '#bfe0ff'], ['release', 'Counter', 296, 40, 58, '#ffcf5a'], ['ability', 'Ability', 158, 276, 54, '#8fffc8']],
  classic: [['parry', 'Parry', 72, 80, 100, '#8ff4ff'], ['attack', 'Attack', 192, 58, 90, '#f4efe4'], ['jump', 'Jump', 64, 204, 70, '#f4efe4'], ['dash', 'Dash', 172, 176, 64, '#f4efe4'],
    ['slide', 'Slide', 296, 40, 58, '#f4efe4'], ['release', 'Counter', 282, 126, 58, '#ffcf5a'], ['ability', 'Ability', 158, 276, 54, '#8fffc8'], ['grapple', 'Hook', 64, 306, 54, '#bfe0ff'], ['lock', 'Lock', 260, 236, 50, '#ff5a6e']],
};
// a hero's own buttons, added to the scheme's (Clyde's active reload had no button on a phone: 2026-10-08, CS-119)
const TOUCH_EXTRA = { Clyde: { modern: [['reload', 'Reload', 270, 236, 56, '#ffb347']], classic: [['reload', 'Reload', 360, 190, 56, '#ffb347']] } };
const TOUCH_PRESETS = { // what each scheme switches on (each stays its own switch after)
  modern: { tParry: 1, tCamera: true, tLock: true, tSprint: true, tGrapple: true, tAutoCombo: true, tAutoCounter: true },
  classic: { tParry: 0, tCamera: false, tLock: false, tSprint: false, tGrapple: false, tAutoCombo: false, tAutoCounter: false },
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
    store.set('tSchemeChosen', 1); this.apply();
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
      body.touch #touch.live { display: block; }
      #touch .tb { position: absolute; width: max(44px, calc(var(--s) * var(--ts))); height: max(44px, calc(var(--s) * var(--ts))); border-radius: 50%; display: grid; place-items: center; transform: translate(50%, 50%); transition: transform 0.14s cubic-bezier(0.3, 1.6, 0.5, 1), background 0.14s ease, box-shadow 0.14s ease, opacity 0.2s ease;
        background: radial-gradient(circle at 50% 35%, rgba(46,38,56,calc(0.62 * var(--to))), rgba(9,7,13,calc(0.7 * var(--to))) 72%);
        box-shadow: inset 0 0 0 1.5px rgba(244,239,228,calc(0.34 * var(--to))), inset 0 -6px 12px rgba(0,0,0,0.25), 0 6px 18px rgba(0,0,0,0.35);
        color: rgba(244,239,228,calc(0.95 * var(--to))); }
      #touch .tb::before { content: ""; position: absolute; inset: calc(-10px * var(--ts)); border-radius: 50%; } /* a hit area bigger than it looks */
      #touch .tb svg.ic { width: 44%; height: 44%; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; } /* icons only, as every phone game does: 7 px words were unreadable (2026-10-08) */
      #touch .tb .lb { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); padding: 3px 7px; border-radius: 3px; background: color-mix(in srgb, var(--acc) 85%, black); color: #000; font: 700 11px/1 var(--mono, monospace); letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.25s ease; }
      #touch .tb .lb.show { opacity: 1; transition: none; }
      #touch .tb .mt { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); pointer-events: none; }
      #touch .tb .mt circle { fill: none; stroke-width: 3; }
      #touch .tb .mt .bg { stroke: rgba(244,239,228,0.1); }
      #touch .tb .mt .fg { stroke: var(--acc); stroke-linecap: round; transition: stroke-dashoffset 0.15s ease; }
      #touch .tb.acc { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--acc) 70%, transparent), inset 0 -6px 12px rgba(0,0,0,0.25), 0 6px 18px rgba(0,0,0,0.35); color: color-mix(in srgb, var(--acc) 90%, white); }
      #touch .tb.on { transform: translate(50%, 50%) scale(0.88); transition: none; background: radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--acc) 55%, transparent), color-mix(in srgb, var(--acc) 22%, rgba(9,7,13,0.8)) 75%); box-shadow: inset 0 0 0 2px var(--acc), 0 0 26px color-mix(in srgb, var(--acc) 60%, transparent); color: #fff; }
      #touch .tb.dim { opacity: 0.42; }
      #touch .tb.warn { animation: t-warn 0.28s ease-in-out infinite alternate; }
      #touch .tb.warn.w-heavy { animation-name: t-warn-h; } #touch .tb.warn.w-pierce { animation: t-warn-p 0.42s steps(1, end) infinite; }
      @keyframes t-warn-h { from { box-shadow: inset 0 0 0 2px #ffcf5a, 0 0 10px rgba(255,207,90,0.5); } to { box-shadow: inset 0 0 0 3px #ffcf5a, 0 0 34px rgba(255,207,90,0.95); } }
      @keyframes t-warn-p { 0%, 30% { box-shadow: inset 0 0 0 3px #ff1030, 0 0 30px rgba(255,16,48,0.95); } 15%, 45%, 100% { box-shadow: inset 0 0 0 2px #5a0018, 0 0 6px rgba(255,16,48,0.3); } }
      @keyframes t-warn { from { box-shadow: inset 0 0 0 2px #ff2d4a, 0 0 10px rgba(255,45,74,0.5); } to { box-shadow: inset 0 0 0 3px #ff2d4a, 0 0 34px rgba(255,45,74,0.95); } }
      #touch .tb.flip .ic { animation: t-flip 0.22s ease; }
      @keyframes t-flip { from { transform: scale(0.4) rotate(-40deg); opacity: 0; } to { transform: none; opacity: 1; } }
      #touch .tb .wt { position: absolute; top: 8%; right: 10%; font: 700 max(11px, calc(12px * var(--ts)))/1 var(--num, sans-serif); color: var(--acc); }
      #touch .sm { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 96px); width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center; background: rgba(12,10,16,0.55); box-shadow: inset 0 0 0 1px rgba(244,239,228,0.3); color: rgba(244,239,228,0.85); }
      #touch .sm svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
      #touch .sm.on { background: rgba(255,45,74,0.5); }
      #touch .stick-base { position: absolute; width: 132px; height: 132px; margin: -66px 0 0 -66px; border-radius: 50%; pointer-events: none; opacity: 0; transition: opacity 0.12s ease;
        background: radial-gradient(circle, rgba(9,7,13,0.05) 45%, rgba(9,7,13,0.35) 70%); box-shadow: inset 0 0 0 1.5px rgba(244,239,228,0.28); }
      #touch .stick-base.on { opacity: 1; }
      #touch .stick-base::after { content: ""; position: absolute; inset: 8%; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(244,239,228,0.1); }
      #touch .stick-knob { position: absolute; width: 58px; height: 58px; margin: -29px 0 0 -29px; border-radius: 50%; pointer-events: none; opacity: 0;
        background: radial-gradient(circle at 45% 35%, rgba(255,255,255,0.85), rgba(210,204,196,0.6) 60%); box-shadow: 0 4px 14px rgba(0,0,0,0.4); }
      #touch .stick-knob.on { opacity: 1; }
      #touch .stick-knob.run { background: radial-gradient(circle at 45% 35%, #fff3c8, #ffcf5a 65%); box-shadow: 0 0 22px rgba(255,207,90,0.7); }
      #touch .stick-hint { position: absolute; left: calc(env(safe-area-inset-left, 0px) + 96px); bottom: 96px; width: 104px; height: 104px; margin: 0 0 -52px -52px; border-radius: 50%; pointer-events: none; box-shadow: inset 0 0 0 1.5px rgba(244,239,228,0.14); transition: opacity 0.2s ease; }
      #touch .stick-hint::after { content: ""; position: absolute; inset: 34%; border-radius: 50%; background: rgba(244,239,228,0.12); }
      #touch .stick-hint.off { opacity: 0; }
      #t-abil { position: fixed; inset: 0; z-index: 21; display: none; pointer-events: none; }
      #t-abil.live { display: block; }
      #t-abil .ab { position: absolute; width: 76px; height: 76px; margin: -38px 0 0 -38px; border-radius: 50%; pointer-events: auto; display: grid; place-items: center; text-align: center; background: radial-gradient(circle at 50% 35%, rgba(40,32,48,0.92), rgba(9,7,13,0.92) 72%); box-shadow: inset 0 0 0 2px var(--c), 0 6px 18px rgba(0,0,0,0.4); color: var(--c); font: 400 26px/1 var(--num, sans-serif); touch-action: none; transition: transform 0.12s ease; }
      #t-abil .ab small { display: block; font: 600 11px/1.2 var(--mono, monospace); letter-spacing: 0.1em; color: #f4efe4; margin-top: 3px; }
      #t-abil .ab.off { opacity: 0.35; }
      #t-abil .ab.sel { transform: scale(1.14); box-shadow: inset 0 0 0 3px var(--c), 0 0 24px var(--c); }
      #t-abil .arr { position: absolute; top: 50%; width: 56px; height: 56px; margin-top: -28px; border-radius: 50%; pointer-events: auto; display: grid; place-items: center; background: rgba(12,10,16,0.85); box-shadow: inset 0 0 0 1px rgba(244,239,228,0.4); color: #f4efe4; font: 600 22px/1 var(--mono, monospace); touch-action: none; }
      #t-scheme { position: fixed; inset: 0; z-index: 55; display: none; place-items: center; background: rgba(7,6,10,0.82); padding: 16px; }
      #t-scheme.on { display: grid; }
      #t-scheme .wrap { display: grid; gap: 14px; width: min(760px, 100%); }
      #t-scheme h3 { margin: 0; font: 600 12px/1 var(--mono, monospace); letter-spacing: 0.34em; text-transform: uppercase; color: #ff2d4a; text-align: center; }
      #t-scheme .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      #t-scheme .card { all: unset; box-sizing: border-box; cursor: pointer; padding: 18px; border-radius: 6px; background: rgba(18,15,24,0.95); box-shadow: inset 0 0 0 1.5px rgba(244,239,228,0.25); display: grid; gap: 8px; align-content: start; }
      #t-scheme .card.rec { box-shadow: inset 0 0 0 2px #ff2d4a; }
      #t-scheme .card b { font: 400 30px/1 var(--num, sans-serif); letter-spacing: 0.06em; color: #f4efe4; }
      #t-scheme .card i { font: normal 600 11px/1 var(--mono, monospace); letter-spacing: 0.2em; color: #ff2d4a; text-transform: uppercase; }
      #t-scheme .card span { font: 12px/1.5 var(--mono, monospace); color: rgba(244,239,228,0.72); }
      #t-scheme p { margin: 0; text-align: center; font: 11px/1.4 var(--mono, monospace); color: rgba(244,239,228,0.5); }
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
    sc.innerHTML = `<div class="wrap"><h3>How do you want to play?</h3><div class="cards">
      <button class="card rec" data-s="modern" type="button"><i>Recommended on a phone</i><b>MODERN</b><span>Seven buttons. Hold Attack for auto combos. One button that becomes what you need: finish, revive, dive, hook. Parry help, a camera that follows, auto lock and sprint.</span></button>
      <button class="card" data-s="classic" type="button"><i>Full control</i><b>CLASSIC</b><span>Every button, like the keyboard. No help unless you switch it on. Slide, hook and lock are yours.</span></button>
      </div><p>Change it any time: Settings → Touch → Control scheme.</p></div>`;
    document.body.appendChild(sc); this.schemeEl = sc;
    for (const c of sc.querySelectorAll('.card')) c.addEventListener('click', (e) => { e.stopPropagation(); this.setScheme(c.dataset.s); sc.classList.remove('on'); Sound.ui(); });
    // the stick (the left half) and looking (anywhere else); a quick tap on an enemy locks onto it
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tb, .sm')) return;
      e.preventDefault(); Sound.init();
      if (e.clientX < window.innerWidth * 0.48 && !this.stick) {
        this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 };
        this.place(this.base, e.clientX, e.clientY); this.place(this.knob, e.clientX, e.clientY);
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
        this.knob.classList.toggle('run', mm > 0.92 && !!this.a('tSprint'));
        Input.touchStick = [s.x, s.y];
      } else if (l && e.pointerId === l.id) {
        const dx = e.clientX - l.lx, dy = e.clientY - l.ly;
        Input.touchLook[0] += dx; Input.touchLook[1] += dy; l.moved += Math.abs(dx) + Math.abs(dy); l.lx = e.clientX; l.ly = e.clientY;
      }
    });
    const end = (e) => {
      if (this.stick && e.pointerId === this.stick.id) { this.stick = null; Input.touchStick = [0, 0]; this.base.classList.remove('on'); this.knob.classList.remove('on', 'run'); this.hint.classList.remove('off'); }
      if (this.look && e.pointerId === this.look.id) { const l = this.look; this.look = null; if (l.moved < 12 && performance.now() - l.t < 260) this.tapLock(l.sx, l.sy); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    this.layout();
  },
  place(n, x, y) { n.style.left = x + 'px'; n.style.top = y + 'px'; },
  buttons(scheme = this.scheme, hero = Player.def && Player.def.name) { const x = TOUCH_EXTRA[hero]; return x ? TOUCH_LAYOUT[scheme].concat(x[scheme]) : TOUCH_LAYOUT[scheme]; },
  // where each button sits on a screen of vw × vh CSS px (no safe area): [action, cx, cy, radius]. The layout check reads it
  rects(vw, vh, scheme = this.scheme, hero) { const ts = Settings.get('tSize') * clamp(Math.min(vh, vw) / 430, 0.72, 1.15); return this.buttons(scheme, hero).map(([a, , r, b, sz]) => [a, vw - r * ts, vh - b * ts, Math.max(44, sz * ts) / 2]); },
  // (re)build the buttons for the scheme
  layout() {
    const el = this.el; el.textContent = ''; this.btn = {};
    el.insertAdjacentHTML('beforeend', '<div class="stick-hint"></div><div class="stick-base"></div><div class="stick-knob"></div>');
    this.hint = el.querySelector('.stick-hint'); this.base = el.querySelector('.stick-base'); this.knob = el.querySelector('.stick-knob');
    this.hero = Player.def && Player.def.name;
    for (const [a, label, r, b, s, acc] of this.buttons()) {
      const d = document.createElement('div'); d.className = 'tb' + (acc !== '#f4efe4' ? ' acc' : ''); d.dataset.a = a;
      d.style.cssText = `right:calc(env(safe-area-inset-right, 0px) + ${r}px * var(--ts));bottom:calc(env(safe-area-inset-bottom, 0px) + ${b}px * var(--ts));--s:${s}px;--acc:${acc}`;
      const meter = a === 'release' || a === 'dash' || a === 'ability' || a === 'reload' ? `<svg class="mt" viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="18.5"/><circle class="fg" cx="20" cy="20" r="18.5" stroke-dasharray="116.2" stroke-dashoffset="116.2"/></svg>` : '';
      d.setAttribute('aria-label', label); 
      d.innerHTML = `${meter}<svg class="ic" viewBox="0 0 24 24">${TOUCH_ICONS[a === 'context' ? 'grapple' : a]}</svg>${a === 'context' ? '<span class="lb"></span>' : ''}${a === 'ability' ? '<span class="wt"></span>' : ''}`;
      el.appendChild(d); this.btn[a] = d; this.wireButton(d, a);
    }
    for (const [k, left] of [['pause', 14], ['fs', 62]]) {
      const s = document.createElement('div'); s.className = 'sm'; s.dataset.k = k; s.style.left = `calc(env(safe-area-inset-left, 0px) + ${left}px)`; s.innerHTML = `<svg viewBox="0 0 24 24">${TOUCH_ICONS[k]}</svg>`;
      s.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); s.classList.add('on'); if (k === 'pause' && Game.state === 'play') Game.pause(); if (k === 'fs') this.fullscreen(); });
      s.addEventListener('pointerup', () => s.classList.remove('on'));
      el.appendChild(s);
    }
    this.ctxKind = null;
  },
  wireButton(d, a) {
    const down = (e) => {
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
      if (!d.classList.contains('on')) return;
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
        b.innerHTML = `<div>${HUD.glyph(ab)}<small>${ab.name} ${ab.cost}${ab.charge ? '+' : ''}</small></div>`;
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
        const b = document.createElement('div'); b.className = 'arr'; b.style[side] = `calc(50% - ${R0 + 120}px)`; b.textContent = d < 0 ? '◂' : '▸';
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Abilities.cycleTarget(d); });
        el.appendChild(b);
      }
      const close = document.createElement('div'); close.className = 'arr'; close.style.left = 'calc(50% - 28px)'; close.style.top = `calc(50% + ${R0 + 70}px)`; close.textContent = '✕';
      close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Input.touchHeld.delete('ability'); });
      el.appendChild(close);
    }
    ABILITIES.forEach((ab, i) => { const b = el.children[i]; if (b) { b.classList.toggle('off', !Abilities.usable(ab)); b.classList.toggle('sel', i === Abilities.sel); } });
  },

  // every frame: show the controls only while playing (menus take taps themselves), and keep them honest
  meter(a, k) { const b = this.btn[a]; if (!b) return; const fg = b.querySelector('.mt .fg'); if (fg) { const v = (116.2 * (1 - clamp01(k))).toFixed(1); if (fg.getAttribute('stroke-dashoffset') !== v) fg.setAttribute('stroke-dashoffset', v); } },
  tick(dt) {
    const live = this.on && (Game.state === 'play' || Game.state === 'dead' || (Game.state === 'cutscene' && typeof Prologue !== 'undefined' && Prologue.live && !!Prologue.M)) && !Menu.cur && !(typeof CoopUI !== 'undefined' && CoopUI.el && !CoopUI.el.hidden);
    if (live !== this.shown) {
      this.shown = live; this.el.classList.toggle('live', live);
      if (!live) { Input.touchHeld.clear(); Input.touchStick = [0, 0]; this.stick = null; this.look = null; this.combo = null; this.autoCounter = 0; for (const b of this.el.querySelectorAll('.on')) b.classList.remove('on'); this.base.classList.remove('on'); this.knob.classList.remove('on'); }
    }
    if (this.on && Menu.cur === 'title' && !store.get('tSchemeChosen') && !document.getElementById('title').classList.contains('splash')) this.schemeEl.classList.add('on'); // once
    if (!this.on) return;
    this.drawAbilities();
    if (!live) return;
    const P = Player;
    // Modern's auto combo: keep cutting while it's open, and wait while it's guarding
    if (this.combo) {
      this.combo.t -= dt;
      const t = P.target && P.target.alive ? P.target : null, guarded = !!(t && t.guards && t.guards(P));
      if (this.btn.attack) this.btn.attack.classList.toggle('dim', guarded);
      if (guarded && !this.combo.told) { this.combo.told = true; Prompt.show('Guarded: the auto combo waits.', { sub: 'PARRY WHEN THE PARRY BUTTON FLASHES · THEN IT CUTS', dur: 3.5, key: 'modernGuard' }); }
      if (!guarded && this.combo.t <= 0 && ['free', 'attack'].includes(P.state)) { Input.press('attack'); this.combo.t = 0.14; }
    } else if (this.btn.attack) this.btn.attack.classList.remove('dim');
    // Modern's tap on Counter: gathering for you, then letting go
    // a failsafe: a held move with no thumb on any button (a lost pointer-up) is let go after a moment
    if (!this.el.querySelector('.tb.on')) { this.idleHeldT = (this.idleHeldT || 0) + dt; if (this.idleHeldT > 0.25) for (const k of ['slide', 'attack', 'parry', 'dash', 'jump', 'grapple', 'lock', 'reload']) if (Input.touchHeld.has(k)) { Input.touchHeld.delete(k); Input.release(k); } } else this.idleHeldT = 0;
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
        b.style.setProperty('--acc', { revive: '#ff8fb0', finish: '#ffcf5a', dive: '#ffd9a0', slide: '#f4efe4', stand: '#f4efe4', grapple: '#bfe0ff' }[k]);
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
