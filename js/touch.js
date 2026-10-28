// ─── Counterstance 3D · touch: phone controls, two schemes from the games that set the standard ─────────────────────────────────
// The user, 2026-10-13, night, after playing the deployment on an iPhone: "Ditch both Classic and Modern. You are failing at both. Just
// recreate PUBG/Fortnite mobile and Genshin's/Hoyoverse action rpg game's control schemes for Vee and Clyde respectively" (FB-708); "why dont
// I have a seperate crouch/dive button? ... this smart button that switches around makes no sense" (FB-685); "There's no way for me to switch
// to Clyde" (FB-686). Researched first (RESEARCH "Phone controls: Genshin and PUBG"):
//   ACTION (Genshin Impact, Zenless Zone Zero): the thumb's arc round the bottom-right corner. Attack is one button with three meanings (tap a
//     combo, hold a charge, in the air the air string or the plunge); the dash is the sprint and the dodge; jump on the edge; the Counter is the
//     burst, its ring the Weight; climbing is walking into a wall. Vee's, by default (the sword).
//   SHOOTER (PUBG Mobile, Fortnite, Call of Duty Mobile): a big Fire on the right where the aiming thumb already is, a second Fire on the left
//     ("pretty much essential when aiming", PUBG), crouch in the corner (a tap at a sprint slides, held in the air the dive: CoD's kneel), jump on
//     the edge, reload by the fire. Clyde's, by default (the gun).
// Both: every action its own button, as on the keyboard (no context button); the stick floats where the thumb lands, full tilt sprints, and
// pushed on up into the lock it keeps running with the thumb off (PUBG's sprint lock); a drag anywhere else is the camera, a tap on an enemy
// locks onto it; the other hero is a tap away in the Playground (Genshin's party portrait). Settings → Touch picks either scheme for either hero.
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
  fire: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/><circle cx="12" cy="12" r="1.3"/>', // Clyde's attack: the crosshair
  blast: '<path d="M4 12h7"/><path d="M11 7l6 5-6 5"/><path d="M18 6v12"/><path d="M20.5 9v6"/>', // his Shift: a blast that throws him
  hook: '<path d="M8 3v8a4 4 0 0 0 8 0V9"/><path d="M14 11l2-2 2 2"/><path d="M8 3h3"/>', // the meathook
  swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
  lockrun: '<rect x="6" y="11" width="12" height="9" rx="1.5"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>',
  summon: '<circle cx="9" cy="7.5" r="3.2"/><path d="M3 20.5c0-3.4 2.7-6 6-6s6 2.6 6 6"/><path d="M19 7.5v7M15.5 11h7"/>',
};
// [action, label, right, bottom, size, colour, only] in px at scale 1 (all 0.8 of what they were, 2026-10-16, the user's wife on the phone: "the
// buttons are too big and take far too much space"; now near Genshin's on an iPhone: Attack ~67 px, the small ones ~50) from the bottom-right corner (from the bottom-left with left: true in
// only's place: { left: true }); only: the hero the button is for. The colour is a role in the hero's palette (the implant's: hudimplant.js
// IMP): ink the plain moves, alert the parry, weight what spends Weight, main the hero's own. Every pair of buttons is at least their two radii
// apart, nothing above ~110 px from the top on the right (the radar), nothing in the bottom-left (the stick's): the phoneLayout check.
// Parry, attack, jump and crouch sit in the same places in both schemes, Action's (2026-10-17, the user's wife: "The parry, attack, jump, and
// slide buttons should be consistently placed in both character UIs"; "Vee's UI feels better placed"): Clyde's Blast took Action's Dash spot,
// the rest of his PUBG scheme stays. The touchSchemes check holds them together
const TOUCH_SHARED = ['parry', 'attack', 'jump', 'slide'];
const TOUCH_LAYOUT = {
  action: [['parry', 'Parry', 62, 69, 83, 'alert'], ['attack', 'Attack', 157, 50, 74, 'ink'], ['dash', 'Dash', 56, 165, 56, 'ink'], ['jump', 'Jump', 141, 144, 59, 'ink'],
    ['slide', 'Crouch', 240, 40, 48, 'ink'], ['grapple', 'Hook', 234, 112, 51, 'main'], ['release', 'Counter', 218, 189, 54, 'weight'], ['ability', 'Ability', 133, 218, 46, 'weight'],
    ['reload', 'Reload', 314, 93, 43, 'weight', 'clyde'], ['melee', 'Kick', 317, 27, 43, 'main', 'clyde']],
  shooter: [['attack', 'Fire', 157, 50, 74, 'main'], ['attack2', 'Fire', 149, 189, 58, 'main', { left: true }], ['parry', 'Parry', 62, 69, 83, 'alert'], ['jump', 'Jump', 141, 144, 59, 'ink'],
    ['slide', 'Crouch', 240, 40, 48, 'ink'], ['dash', 'Blast', 56, 165, 56, 'ink'], ['reload', 'Reload', 214, 146, 45, 'weight', 'clyde'], ['melee', 'Kick', 296, 45, 45, 'main', 'clyde'],
    ['grapple', 'Hook', 288, 120, 46, 'main'], ['release', 'Counter', 210, 216, 51, 'weight'], ['ability', 'Ability', 293, 200, 43, 'weight']],
};
// Play upright (localhost while the user judges it, 2026-10-14: "Both": the way out live, "Play upright" to try): the same buttons for a phone
// held upright, the thumbs' arcs taller than they are wide (the stick's half of the screen is only ~190 px across), the rarer ones higher up.
// Each pair at least their radii apart, nothing wider than the right half: the phoneLayout check, at three upright sizes
const TOUCH_LAYOUT_UP = {
  action: [['parry', 'Parry', 56, 74, 77, 'alert'], ['attack', 'Attack', 133, 51, 64, 'ink'], ['jump', 'Jump', 120, 128, 54, 'ink'], ['dash', 'Dash', 48, 160, 53, 'ink'],
    ['slide', 'Crouch', 136, 197, 45, 'ink'], ['grapple', 'Hook', 53, 237, 48, 'main'], ['release', 'Counter', 125, 264, 51, 'weight'], ['ability', 'Ability', 51, 312, 43, 'weight'],
    ['reload', 'Reload', 128, 336, 42, 'weight', 'clyde'], ['melee', 'Kick', 51, 376, 42, 'main', 'clyde']],
  shooter: [['attack', 'Fire', 133, 51, 64, 'main'], ['attack2', 'Fire', 56, 240, 56, 'main', { left: true }], ['parry', 'Parry', 56, 74, 77, 'alert'], ['jump', 'Jump', 120, 128, 54, 'ink'],
    ['slide', 'Crouch', 136, 197, 45, 'ink'], ['dash', 'Blast', 48, 160, 53, 'ink'], ['reload', 'Reload', 48, 216, 45, 'weight', 'clyde'], ['grapple', 'Hook', 48, 272, 46, 'main'],
    ['melee', 'Kick', 125, 274, 45, 'main', 'clyde'], ['release', 'Counter', 50, 342, 50, 'weight'], ['ability', 'Ability', 125, 344, 43, 'weight']],
};
// each hero's look for a shared button (Clyde's attack is his gun, his Shift a blast, his X the meathook)
const TOUCH_HERO_ICON = { Clyde: { attack: 'fire', attack2: 'fire', dash: 'blast', grapple: 'hook' }, Vee: { attack2: 'attack' } };
const TOUCH_HERO_LABEL = { Clyde: { attack: 'Fire', attack2: 'Fire', dash: 'Blast', grapple: 'Meathook' }, Vee: { attack: 'Attack', attack2: 'Attack', dash: 'Dash' } };
// the buttons round, as every phone game's are (2026-10-16, the user's wife: "there's a reason why rounded buttons are mobile games standard"),
// with the implant's thin edge, dark glass and the tab as a short arc on top; the ability wheel keeps TFRAME
const TROUND = '<svg class="fr" viewBox="0 0 100 100" aria-hidden="true"><circle class="gl" cx="50" cy="50" r="49"/><path class="tab" d="M38 3.52A48 48 0 0 1 62 3.52"/></svg>';
// the implant's frame (hudimplant.js iFrame) as a button: skewed, the top right corner cut, a tab on the top edge
const TFRAME = '<svg class="fr" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon class="gl" points="10,0 80,0 100,20 90,100 0,100"/><rect class="tab" x="10" y="-2" width="24" height="4"/></svg>';

const Touch = {
  on: false, el: null, stick: null, look: null, abilityEl: null, shown: false, btn: {}, scheme: 'action', held: {},
  // the scheme a hero plays: Settings → Touch, per hero (tVee 0 action · 1 shooter; tClyde 0 shooter · 1 action)
  schemeFor(hero = Player.def && Player.def.name) { return hero === 'Clyde' ? (Settings.get('tClyde') === 1 ? 'action' : 'shooter') : (Settings.get('tVee') === 1 ? 'shooter' : 'action'); },

  detect() {
    const m = Settings.get('touchMode'); // 0 auto · 1 on · 2 off
    if (m === 1) return true; if (m === 2) return false;
    if (this.sawTouch) return true; // a finger on the glass is touch, whatever the browser's pointer query says (an iPad with a keyboard, a tablet's desktop mode: no stick at all, 2026-10-13)
    return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  },
  uprightOn() { return DEV_HOST && Settings.get('tUpright') === true; }, // (Play upright: the developer's to judge first)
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
    document.body.classList.toggle('touch', this.on); document.body.classList.toggle('upright', this.on && this.uprightOn());
    const up = this.on && this.uprightOn() && window.innerHeight > window.innerWidth, turned = up !== this.isUp; this.isUp = up;
    if (this.schemeFor() !== this.scheme || turned || !this.el.querySelector('.tb')) this.layout();
    this.applyScale();
    const size = Settings.get('tSize') * clamp(Math.min(window.innerHeight, window.innerWidth) / 430, 0.72, 1.15); // a small phone gets smaller buttons
    this.el.style.setProperty('--ts', size); this.el.style.setProperty('--to', Settings.get('tOpacity'));
    this.refreshHint(); this.fitSwap(); this.fitT = true;
  },
  // every button clear of the others and on the screen. Positions scale with the screen but a button never draws under 44 px, so on the
  // smallest phones (320 px tall) Clyde's Kick sat on Crouch or ran off the bottom, and upright his Blast, Reload and Meathook touched (the
  // matrix, 2026-10-25). Parry, attack, jump and crouch never move (the wife's one place, FB-943); any other button that touches something (a
  // button, pause, Summon, the stick's place) or leaves the screen takes the nearest clear spot around its own. Nothing moves where nothing touches
  fitButtons() {
    const W = window.innerWidth, H = window.innerHeight, bs = [...this.el.querySelectorAll('.tb')]; if (!bs.length) return;
    for (const b of bs) { b.style.removeProperty('--nx'); b.style.removeProperty('--ny'); }
    const o = bs.map((b) => { const r = b.getBoundingClientRect(); return { b, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 + 2, x0: r.left + r.width / 2, y0: r.top + r.height / 2, fixed: TOUCH_SHARED.includes(b.dataset.a), lf: b.classList.contains('lf') }; });
    if (!o[0].r || o[0].r < 3) return; // (not drawn yet)
    for (const n of this.el.querySelectorAll('.sm:not(.swap)')) { if (n.style.display === 'none' || !n.offsetParent) continue; const r = n.getBoundingClientRect(); o.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.hypot(r.width, r.height) / 2, fixed: true }); } // (pause, full screen, Summon: in the way, never moved; at 852x284 Clyde's left Fire sat on Summon)
    if (this.hint) { const r = this.hint.getBoundingClientRect(); if (r.width) o.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2, fixed: true }); } // (and the stick's own place: pushed off Summon, that Fire landed on it)
    const clear = (A, x, y) => x >= A.r && x <= W - A.r && y >= Math.min(H - A.r, 96 + A.r) && y <= H - A.r && o.every((B) => B === A || Math.hypot(B.x - x, B.y - y) >= A.r + B.r); // (on the screen, never up into the HUD above the pause row's line, touching nothing)
    for (const A of o) { if (A.fixed || clear(A, A.x, A.y)) continue;
      let best = null; for (let rr = 6; rr <= 240 && !best; rr += 6) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = A.x + Math.cos(a) * rr, y = A.y + Math.sin(a) * rr; if (clear(A, x, y)) { best = [x, y]; break; } } // the nearest clear spot, ring by ring
      if (best) { A.x = best[0]; A.y = best[1]; } }
    for (const A of o) { if (!A.b) continue; const nx = A.x - A.x0, ny = A.y - A.y0; if (Math.abs(nx) + Math.abs(ny) < 0.5) continue; A.b.style.setProperty('--nx', `${(A.lf ? nx : -nx).toFixed(1)}px`); A.b.style.setProperty('--ny', `${(-ny).toFixed(1)}px`); }
  },
  // the swap under the radar, unless that lands on a button: iOS 27 Safari with its tab bar showing leaves an iPhone 15 Pro 852x284 sideways,
  // and it sat on Dash (the simulator, 2026-10-25); then it goes to the top-left row beside Summon, the Playground's other button
  fitSwap() {
    const w = this.swapEl; if (!w || w.style.display === 'none') return; w.classList.remove('aside'); w.style.left = '';
    const r = w.getBoundingClientRect(), hit = [...this.el.querySelectorAll('.tb')].some((b) => { const q = b.getBoundingClientRect(); return r.left < q.right + 6 && q.left < r.right + 6 && r.top < q.bottom + 6 && q.top < r.bottom + 6; });
    if (!hit) return; const s = this.sumEl && this.sumEl.style.display !== 'none' ? this.sumEl.getBoundingClientRect() : null; w.classList.add('aside'); w.style.left = `${s ? s.right + 10 : 14}px`;
  },
  applyScale() { Gfx.applyRes(); }, // the resolution is the graphics settings' now, the same on every device (gfx.js, 2026-10-13: the phone's auto scaling off, "Switch auto resolution on phone to off as well")
  refreshHint() {
    const h = document.getElementById('t-fs'); if (!h) return;
    h.hidden = !(this.on && !this.standalone() && !(document.fullscreenElement || document.webkitFullscreenElement));
    h.textContent = this.isIOS() && !this.canFullscreen() ? 'For full screen: Share → Add to Home Screen' : 'Tap for full screen';
  },

  build() {
    const st = document.createElement('style');
    st.textContent = `
      #touch { position: fixed; inset: 0; z-index: 20; display: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; --ts: 1; --to: 0.65; }
      #touch, #t-abil { --main: #ff4f5e; --alert: #5fe3ff; --weight: #ffcf5a; --ink: #f6ece8; --rj: "Rajdhani", "Saira Condensed", "Arial Narrow", sans-serif; } /* the hero's palette (hudimplant.js IMP), set in layout() */
      body.touch #touch.live { display: block; }
      #touch .tb { position: absolute; width: max(44px, calc(var(--s) * var(--ts))); height: max(44px, calc(var(--s) * var(--ts))); display: grid; place-items: center; transform: translate(50%, 50%); transition: transform 0.14s cubic-bezier(0.3, 1.6, 0.5, 1), opacity 0.2s ease, filter 0.14s ease;
        color: var(--acc); opacity: var(--to); } /* Button opacity is the opacity itself, 65% by default (2026-10-17, the user's wife: "a little too bright ... 60-70% opacity instead"); a press is full */
      #touch .tb::before { content: ""; position: absolute; inset: calc(-10px * var(--ts)); } /* a hit area bigger than it looks */
      /* the implant's frame (hudimplant.js iFrame): skewed, the top right corner cut, a thin edge, dark glass, a tab on the top edge (CS-119, 2026-10-13: "Make sure the HUD and inputs match ... the game's new style") */
      #touch .fr, #t-abil .fr { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
      #touch .fr .gl, #t-abil .fr .gl { fill: rgba(2,2,5,0.4); stroke: var(--acc); stroke-opacity: 0.5; /* the HUD's own glass (hudimplant.js iFrame: 0.4 dark, its edge at half) */ stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: fill 0.14s ease, stroke-opacity 0.14s ease; }
      #touch .fr .tab, #t-abil .fr .tab { fill: var(--acc); } #touch .fr path.tab { fill: none; stroke: var(--acc); stroke-width: 3; stroke-linecap: round; vector-effect: non-scaling-stroke; }
      #touch .tb svg.ic { position: relative; width: 44%; height: 44%; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; } /* icons only, as every phone game does: 7 px words were unreadable (2026-10-08) */
      #touch .tb .lb { position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); padding: 3px 9px 2px; background: var(--acc); color: #000; font: 700 13px/1 var(--rj); letter-spacing: 0.1em; text-transform: uppercase; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.25s ease; clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%); }
      #touch .tb .lb.show { opacity: 1; transition: none; }
      #touch .tb .bar { position: absolute; left: 14%; right: 14%; bottom: -8px; height: 4px; background: rgba(242,241,236,0.12); -webkit-mask: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px); mask: repeating-linear-gradient(90deg, #000 0 7px, transparent 7px 9px); pointer-events: none; }
      #touch .tb .bar b { display: block; height: 100%; background: var(--acc); transform-origin: left; transform: scaleX(0); transition: transform 0.15s ease; }
      #touch .tb.on { transform: translate(50%, 50%) scale(0.9); transition: none; opacity: 1; color: #fff; filter: drop-shadow(0 0 12px color-mix(in srgb, var(--acc) 60%, transparent)); }
      #touch .tb.lf { transform: translate(-50%, 50%); } #touch .tb.lf.on { transform: translate(-50%, 50%) scale(0.9); } /* (a button measured from the left: Clyde's second Fire) */
      #touch .tb.on .fr .gl { fill: color-mix(in srgb, var(--acc) 40%, rgba(2,2,5,0.6)); stroke-opacity: 1; }
      #touch .tb.on svg.ic { filter: drop-shadow(-1.5px 0 rgba(255,40,72,0.85)) drop-shadow(1.5px 0 rgba(40,216,255,0.85)); } /* the lens's red and cyan split, on a press */
      #touch .tb.dim { opacity: calc(0.45 * var(--to)); }
      #touch .tb.warn { opacity: 1; filter: drop-shadow(0 0 12px rgba(255,45,74,0.75)); } #touch .tb.warn .fr .gl { animation: t-warn 0.28s ease-in-out infinite alternate; }
      #touch .tb.warn.w-heavy { filter: drop-shadow(0 0 12px rgba(255,207,90,0.75)); } #touch .tb.warn.w-heavy .fr .gl { animation-name: t-warn-h; } #touch .tb.warn.w-pierce .fr .gl { animation: t-warn-p 0.42s steps(1, end) infinite; }
      @keyframes t-warn { from { stroke: #ff2d4a; stroke-opacity: 1; stroke-width: 2; } to { stroke: #ff2d4a; stroke-opacity: 1; stroke-width: 4; fill: rgba(255,45,74,0.28); } }
      @keyframes t-warn-h { from { stroke: #ffcf5a; stroke-opacity: 1; stroke-width: 2; } to { stroke: #ffcf5a; stroke-opacity: 1; stroke-width: 4; fill: rgba(255,207,90,0.28); } }
      @keyframes t-warn-p { 0%, 30% { stroke: #ff1030; stroke-opacity: 1; stroke-width: 4; fill: rgba(255,16,48,0.35); } 15%, 45%, 100% { stroke: #5a0018; stroke-opacity: 1; stroke-width: 2; } }
      #touch .tb.flip .ic { animation: t-flip 0.22s ease; }
      @keyframes t-flip { from { transform: scale(0.4) rotate(-40deg); opacity: 0; } to { transform: none; opacity: 1; } }
      #touch .tb .wt { position: absolute; top: 6%; right: 16%; font: 700 max(12px, calc(14px * var(--ts)))/1 var(--rj); color: var(--acc); }
      #touch .tb.ready { opacity: 1; filter: drop-shadow(0 0 12px color-mix(in srgb, var(--acc) 65%, transparent)); } #touch .tb.ready .fr .gl { stroke-opacity: 1; animation: t-ready 1.1s ease-in-out infinite alternate; } /* a Counter to be had: the burst's glow (Genshin) */
      @keyframes t-ready { from { fill: rgba(2,2,5,0.42); } to { fill: color-mix(in srgb, var(--acc) 28%, rgba(2,2,5,0.5)); } }
      #touch .sm { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 96px); width: 42px; height: 42px; display: grid; place-items: center; color: var(--ink); --acc: var(--ink); opacity: var(--to); }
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
      #touch .stick-hint::after { content: ""; position: absolute; inset: 38%; background: rgba(242,241,236,0.14); border-radius: 50%; }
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
      #t-abil .tcur { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; box-shadow: inset 0 0 0 2px #f2f1ec; opacity: 0; pointer-events: none; transition: opacity 0.1s ease; } /* where a dragged thumb points (CS-120) */
      #t-abil .tcur.on { opacity: 0.9; } #t-abil .tcur.pour { box-shadow: inset 0 0 0 2px var(--weight); background: color-mix(in srgb, var(--weight) 35%, transparent); }
      /* PUBG's sprint lock: pushed on past the ring, a lock above the stick; let go there and the run keeps going */
      #touch .run-lock { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; display: grid; place-items: center; pointer-events: none; opacity: 0; color: var(--weight); --acc: var(--weight); transition: opacity 0.1s ease, transform 0.1s ease; }
      #touch .run-lock.on { opacity: 0.85; } #touch .run-lock.hot { opacity: 1; transform: scale(1.25); filter: drop-shadow(0 0 10px color-mix(in srgb, var(--weight) 70%, transparent)); }
      #touch .run-lock svg.si { position: relative; width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
      #touch .locked { position: absolute; left: calc(env(safe-area-inset-left, 0px) + 22px); bottom: 22px; font: 700 12px/1 var(--rj); letter-spacing: 0.14em; color: var(--weight); text-transform: uppercase; pointer-events: none; display: none; }
      #touch .locked.on { display: block; }
      /* the other hero, a tap away (Genshin's party portrait): their initial in their own colour */
      #touch .swap { position: absolute; right: calc(env(safe-area-inset-right, 0px) + 14px); top: calc(env(safe-area-inset-top, 0px) + 118px); width: 46px; height: 46px; display: none; place-items: center; --acc: var(--other, #fff); color: var(--other, #fff); }
      #touch .swap b { position: relative; font: 700 19px/1 var(--rj); } #touch .swap svg.si { position: absolute; right: -6px; bottom: -6px; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
      #touch .swap.aside { right: auto; top: calc(env(safe-area-inset-top, 0px) + 94px); } /* (a short screen: beside Summon, fitSwap) */
      #touch .swap.on { transform: scale(0.9); } body.upright #touch .swap { top: calc(env(safe-area-inset-top, 0px) + 160px); } /* (upright: under the blade and the notes, which sit under the radar there) */
      /* Summon, in words (2026-10-17: the user's wife "couldn't figure out how to summon enemies"): the Playground's menu at its summon list */
      #touch .sm.sum { width: auto; padding: 0 14px 0 10px; display: none; grid-auto-flow: column; gap: 6px; } #touch .sm.sum b { position: relative; font: 700 13px/1 var(--rj); letter-spacing: 0.12em; text-transform: uppercase; }
      #touch .sm.sum.on { transform: scale(0.94); }
      body.touch .sh-list { max-height: calc(100dvh - 120px); } @media (max-height: 460px) { body.touch .sh-row { padding-block: 3px; } } /* the whole pause list on a phone held sideways: quit and co-op were under the fold, with nothing saying so */
      body.touch .sh-in { display: none; } /* a menu's "type a command": a phone has no keys to type with, so a stranger tapped a box that never opened a keyboard */
      /* the layout editor (Settings → Touch → Edit layout): every button named, the picked one outlined, a terminal's bar of tools on top */
      #touch.edit .tb { opacity: 1; } #touch.edit .tb::after { content: attr(aria-label); position: absolute; top: calc(100% + 10px); left: 50%; transform: translateX(-50%); font: 400 11px/1 var(--mono, monospace); color: rgba(242,241,236,0.7); white-space: nowrap; text-transform: lowercase; pointer-events: none; }
      #touch.edit .tb.pick { outline: 1.5px dashed #fff; outline-offset: 6px; } #touch.edit .stick-hint { opacity: 1; box-shadow: inset 0 0 0 1.5px rgba(242,241,236,0.5); } #touch.edit .stick-hint.pick { outline: 1.5px dashed #fff; outline-offset: 6px; }
      #t-edit { position: fixed; left: 50%; top: max(8px, env(safe-area-inset-top, 0px)); transform: translateX(-50%); z-index: 56; display: none; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; max-width: calc(100vw - 24px); padding: 8px 10px; background: rgba(0,0,0,0.88); box-shadow: inset 0 0 0 1px rgba(242,241,236,0.2); font: 400 12px/1 var(--mono, monospace); color: #f2f1ec; }
      body.t-editing #t-edit { display: flex; }
      #t-edit .ps { color: rgba(242,241,236,0.45); width: 100%; text-align: center; margin-bottom: 2px; } #t-edit .ps b { color: #f2f1ec; font-weight: 500; }
      #t-edit button { all: unset; box-sizing: border-box; min-height: 40px; min-width: 44px; padding: 0 12px; display: grid; place-items: center; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(242,241,236,0.3); color: #f2f1ec; font: inherit; }
      #t-edit button:active { background: rgba(242,241,236,0.18); } #t-edit button.go { background: #f2f1ec; color: #000; font-weight: 700; } #t-edit button[disabled] { opacity: 0.3; }
      /* upright on a touch screen: the way out (2026-10-14: a black "Turn your phone sideways" was a dead end for a phone with rotation lock on
         and for the browsers inside Instagram, TikTok and the rest, which stay upright; two strangers from the trailer couldn't play) */
      #rotate { position: fixed; inset: 0; z-index: 10000; display: none; place-items: center; overflow: auto; background: #000; color: #f4efe4; font: 400 13px/1.6 var(--mono, monospace); text-align: center; padding: max(24px, env(safe-area-inset-top)) 24px max(24px, env(safe-area-inset-bottom)); }
      #rotate .rw { max-width: 340px; display: grid; gap: 14px; justify-items: center; }
      #rotate b { display: block; font: 400 64px/1 var(--num, sans-serif); color: #ff2d4a; }
      #rotate .h { font: 600 13px/1.4 var(--mono, monospace); letter-spacing: 0.2em; text-transform: uppercase; }
      #rotate p { margin: 0; color: rgba(244,239,228,0.72); } #rotate p em { font-style: normal; color: #ffc779; }
      #rotate button { all: unset; box-sizing: border-box; min-height: 44px; padding: 0 18px; display: grid; place-items: center; box-shadow: inset 0 0 0 1px rgba(244,239,228,0.4); font: 600 12px/1 var(--mono, monospace); letter-spacing: 0.16em; text-transform: uppercase; color: #f4efe4; cursor: pointer; }
      #rotate button.go { box-shadow: inset 0 0 0 1px #ffc779; color: #ffc779; } #rotate button:active { background: rgba(244,239,228,0.16); }
      #rotate .url { font-size: 11px; color: rgba(244,239,228,0.45); user-select: all; -webkit-user-select: all; word-break: break-all; }
      @media (orientation: portrait) { body.touch:not(.upright) #rotate { display: grid; } }
      #t-fs { margin-top: 14px; font: 600 11px/1.4 var(--mono, monospace); letter-spacing: 0.2em; text-transform: uppercase; color: var(--gold, #ffcf5a); }
      body.touch .t-foot, body.touch #title .hint { display: none; }`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'touch'; document.body.appendChild(el); this.el = el;
    const rot = document.createElement('div'); rot.id = 'rotate'; document.body.appendChild(rot); this.rotEl = rot; this.wayOut();
    const ab = document.createElement('div'); ab.id = 't-abil'; document.body.appendChild(ab); this.abilityEl = ab;
    const press = document.getElementById('t-press'); if (press) { const h = document.createElement('div'); h.id = 't-fs'; h.hidden = true; h.addEventListener('click', (e) => { e.stopPropagation(); this.fullscreen(); }); press.after(h); }
    // Settings → Touch: the layout editor and the stick (rows of their own, after the scheme)
    const row0 = document.getElementById('s-tmode') && document.getElementById('s-tmode').closest('.set');
    if (row0) {
      row0.insertAdjacentHTML('afterend', '<div class="set"><label for="s-tvee">Vee on a phone</label><div class="ctl"><input type="range" id="s-tvee" min="0" max="1" step="1"><output id="o-tvee"></output></div><p class="d">Action is Genshin Impact\'s: the thumb\'s arc round the corner, Attack tap or hold. Shooter is PUBG\'s: a big Fire where your aiming thumb is, a second one on the left.</p></div>'
        + '<div class="set"><label for="s-tclyde">Clyde on a phone</label><div class="ctl"><input type="range" id="s-tclyde" min="0" max="1" step="1"><output id="o-tclyde"></output></div><p class="d">Shooter (PUBG, Fortnite) or Action (Genshin Impact), as for Vee.</p></div>'
        + '<div class="set"><label for="s-tedit">Button layout</label><div class="ctl"><button type="button" class="mi" id="s-tedit"><span class="mi-k">Edit layout</span></button></div><p class="d">Drag every button where your thumbs want it, size each one, and put the stick where you like. Kept for each scheme.</p></div>'
        + '<div class="set"><label for="s-tstick">Stick</label><div class="ctl"><input type="range" id="s-tstick" min="0" max="1" step="1"><output id="o-tstick"></output></div><p class="d">Floating: it starts wherever your thumb lands on the left half. Fixed: always where you put it.</p></div>'
        + '<div class="set"><label for="s-ttrav">Climb by walking into walls</label><div class="ctl"><input type="checkbox" id="s-ttrav"></div><p class="d">As in Genshin Impact: push into a wall and you are over it, a low ledge vaulted, a tall wall climbed while you keep pushing. Jump still works as on the keyboard.</p></div>');
      document.getElementById('s-tedit').addEventListener('click', (e) => { e.stopPropagation(); this.editLayout(); });
      const rs = document.getElementById('s-tstick'), os = document.getElementById('o-tstick'), show = () => { rs.value = Settings.get('tStick') === 1 ? 1 : 0; os.textContent = rs.value === '1' ? 'FIXED' : 'FLOATING'; };
      const tv = document.getElementById('s-ttrav'), sv = document.getElementById('s-tvee'), ov = document.getElementById('o-tvee'), sc = document.getElementById('s-tclyde'), oc = document.getElementById('o-tclyde');
      this.syncRows = () => { show(); tv.checked = Settings.get('tTraverse') !== false; sv.value = Settings.get('tVee') === 1 ? 1 : 0; ov.textContent = sv.value === '1' ? 'SHOOTER' : 'ACTION'; sc.value = Settings.get('tClyde') === 1 ? 1 : 0; oc.textContent = sc.value === '1' ? 'ACTION' : 'SHOOTER'; };
      rs.addEventListener('input', () => { Settings.set('tStick', +rs.value); show(); }); tv.addEventListener('change', () => Settings.set('tTraverse', tv.checked));
      sv.addEventListener('input', () => { Settings.set('tVee', +sv.value); this.syncRows(); this.apply(); }); sc.addEventListener('input', () => { Settings.set('tClyde', +sc.value); this.syncRows(); this.apply(); });
      this.syncStick = show; this.syncRows();
    }
    // the stick (the left half) and looking (anywhere else); a quick tap on an enemy locks onto it
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tb, .sm')) return;
      e.preventDefault();
      if (this.editing) { const h = this.hint.getBoundingClientRect(); if (Math.hypot(e.clientX - h.left - h.width / 2, e.clientY - h.top - h.height / 2) < h.width * 0.8) this.editDrag(e, this.hint, 'stick'); else { this.mark(null); this.drawEditBar(); } return; }
      // a new thumb on the left is the stick, and on the right the camera once the last one is still, even when it never said it let go. iOS can lose a
      // pointerup (a swipe from an edge, Control Center, a notification: WebKit bug 239014), and until 2026-10-14 a lost one kept the stick
      // and every thumb after it turned the camera instead (two strangers from the trailer: "couldn't move")
      if (this.stickZone(e.clientX, e.clientY)) {
        if (this.runLock) this.unlockRun(); // a thumb back on the stick takes the run back
        const fix = Settings.get('tStick') === 1, h = fix && this.hint.getBoundingClientRect(), ox = fix ? h.left + h.width / 2 : e.clientX, oy = fix ? h.top + h.height / 2 : e.clientY; // Fixed: the stick is where you put it; Floating: where your thumb lands
        this.stick = { id: e.pointerId, ox, oy, ox0: ox, oy0: oy, x: 0, y: 0 }; Input.touchStick = [0, 0];
        this.place(this.base, ox, oy); this.place(this.knob, ox, oy); if (fix) el.dispatchEvent(new PointerEvent('pointermove', { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY }));
        this.base.classList.add('on'); this.knob.classList.add('on'); this.hint.classList.add('off');
      } else if (!this.look || Time.real - this.look.at > 0.8) this.look = { id: e.pointerId, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), at: Time.real, moved: 0 }; // (a second finger on the right while the camera's thumb moves is a missed button, not the camera)
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      this.wake(); // (the sound after the stick: nothing the audio does can cost a thumb its move)
    });
    // Safari's swipe back (and forward) starts at a screen edge, right where a thumb reaches for the stick: blocked within 24 px of either
    // side while the controls are up, and only there (preventDefault on touchstart, not passive: iOS 13.4+, pqina.nl, RESEARCH "Mobile")
    el.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) if (t.clientX < 24 || t.clientX > window.innerWidth - 24) { e.preventDefault(); return; } }, { passive: false });
    // no finger left on the glass, or the page put away: everything held lets go, whatever pointer events went missing
    addEventListener('touchend', (e) => { if (!e.touches.length && (this.stick || this.look || this.el.querySelector('.tb.on'))) this.letGo(); }, { capture: true, passive: true });
    addEventListener('touchcancel', (e) => { if (!e.touches.length) this.letGo(); }, { capture: true, passive: true });
    const away = () => { this.letGo(); if (this.runLock) this.unlockRun(); };
    addEventListener('blur', away); addEventListener('pagehide', away); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
    el.addEventListener('pointermove', (e) => {
      const s = this.stick, l = this.look;
      if (s && e.pointerId === s.id) {
        const R0 = 62, dx = e.clientX - s.ox, dy = e.clientY - s.oy, L = Math.hypot(dx, dy);
        if (L > R0 * 1.35) { s.ox = e.clientX - dx / L * R0 * 1.35; s.oy = e.clientY - dy / L * R0 * 1.35; this.place(this.base, s.ox, s.oy); } // the base follows a thumb that drifts too far
        const ddx = e.clientX - s.ox, ddy = e.clientY - s.oy, LL = Math.hypot(ddx, ddy), k = LL > R0 ? R0 / LL : 1;
        const m = Math.min(1, LL / R0), dead = 0.12, mm = m < dead ? 0 : (m - dead) / (1 - dead); // a small dead zone, then the full range
        s.x = LL ? ddx / LL * mm : 0; s.y = LL ? -ddy / LL * mm : 0;
        this.place(this.knob, s.ox + ddx * k, s.oy + ddy * k);
        const run = mm > 0.92; this.knob.classList.toggle('run', run); this.base.classList.toggle('run', run);
        // the sprint lock (PUBG): full tilt forward shows it above the stick; the thumb on it, let go, and the run keeps going
        const lx = s.ox0, ly = s.oy0 - R0 * 2.4, near = Math.hypot(e.clientX - lx, e.clientY - ly) < 38, fwd = run && s.y > 0.75;
        if (fwd || near) this.place(this.lockEl, lx, ly); this.lockEl.classList.toggle('on', fwd || near); this.lockEl.classList.toggle('hot', near); if (near && !s.lockHot) this.buzz(8); s.lockHot = near;
        Input.touchStick = [s.x, s.y];
      } else if (l && e.pointerId === l.id) {
        const dx = e.clientX - l.lx, dy = e.clientY - l.ly;
        Input.touchLook[0] += dx; Input.touchLook[1] += dy; l.moved += Math.abs(dx) + Math.abs(dy); l.lx = e.clientX; l.ly = e.clientY; l.at = Time.real;
      }
    });
    const end = (e) => this.lift(e.pointerId);
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    this.layout();
  },
  // where a thumb is the stick: the lower left only, and near where it was put. Until 2026-10-16 it was the whole left half on its side, top
  // to bottom, and a thumb up by the top of the screen took the stick (the user's wife: "she can trigger the movement stick on the top right
  // of the screen and it's really annoying"); everywhere else is the camera, as in Genshin and PUBG. The stickZone check holds it
  stickZone(x, y, W = window.innerWidth, H = window.innerHeight) {
    const h = this.hint && this.hint.getBoundingClientRect(), near = h && h.width && Math.hypot(x - h.left - h.width / 2, y - h.top - h.height / 2) < 120; // (a stick dragged higher in the layout editor still answers where it is)
    return near || (this.isUp ? x < W * 0.5 && y > H * 0.55 : x < W * 0.42 && y > H * 0.38);
  },
  wake() { try { Sound.init(); } catch (e) { /* the sound must never cost a press */ } },
  // a thumb off the glass (no id: every thumb, lost or not). The stick lets go (let go on the sprint lock, the run keeps going); a quick tap
  // on the right locks onto an enemy
  lift(id) {
    if (this.stick && (id === undefined || id === this.stick.id)) { const hot = id !== undefined && this.stick.lockHot; this.stick = null; Input.touchStick = [0, 0]; this.base.classList.remove('on'); this.knob.classList.remove('on', 'run'); this.base.classList.remove('run'); this.hint.classList.remove('off'); this.lockEl.classList.remove('on', 'hot');
      if (hot) { this.runLock = true; Input.touchStick = [0, 1]; this.lockedEl.classList.add('on'); this.buzz(12); } } // locked: straight ahead, wherever you look
    if (this.look && (id === undefined || id === this.look.id)) { const l = this.look; this.look = null; if (id !== undefined && l.moved < 12 && performance.now() - l.t < 260) this.tapLock(l.sx, l.sy); }
  },
  letGo() { this.lift(); for (const b of this.el.querySelectorAll('.tb.on')) if (b.letGo) b.letGo(); }, // (the sprint lock stays: it's meant to hold with no thumb)
  // ── upright: the way out. Which app's browser this is, from its user agent (RESEARCH "Mobile: in-app browsers", 2026-10-14; inapp-spy's
  // list); what to tap to get out of it (the menu's place and words differ by app and version, so both common words), or past rotation lock
  // (Apple's and Samsung's own names); and the link to copy, which works from any of them. A page can't turn the phone itself: iOS Safari has
  // no screen.orientation.lock, and an iOS Home Screen app ignores the manifest's orientation ──
  inApp(ua = navigator.userAgent || '') {
    for (const [re, name] of [[/\bInstagram\b/, 'Instagram'], [/\bBarcelona\b/, 'Threads'], [/FBAN\/Messenger|FB_IAB\/MESSENGER/i, 'Messenger'], [/FBAN\/|FBAV\/|FB_IAB|MetaIAB|\bFBIOS\b/, 'Facebook'],
      [/musical_ly|\btrill_|BytedanceWebview|\bBytedance\b/i, 'TikTok'], [/Snapchat\//, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/Pinterest/, 'Pinterest'], [/\bReddit\//i, 'Reddit'], [/Twitter for iPhone|TwitterAndroid/, 'X'],
      [/\bLine\//, 'LINE'], [/\bGSA\//, 'the Google app']]) if (re.test(ua)) return name;
    if (/iPhone|iPod|iPad/.test(ua) && !/Safari\//.test(ua)) return 'this app'; // (an app's own web view says no Safari/ on iOS)
    if (/Android/.test(ua) && /; wv\)/.test(ua)) return 'this app'; // (and "; wv)" on Android)
    return null;
  },
  wayOut() {
    const app = this.standalone() ? null : this.inApp(), ios = this.isIOS(), up = DEV_HOST; // (a Home Screen web app has no Safari/ either; Play upright: the developer's to judge first, 2026-10-14)
    let how;
    if (app) how = `<p>You're in ${app === 'this app' ? 'an app\'s own browser' : `${app}'s browser`}, which may not turn sideways. Open the game in ${ios ? 'Safari' : 'your browser'}: tap <em>⋯</em> (top or bottom right) and choose <em>Open in ${ios ? 'Safari' : 'Chrome'}</em> or <em>Open in browser</em>, or copy the link and paste it there.</p><button type="button" class="go" data-k="copy">Copy link</button><div class="url">${location.origin + location.pathname}</div>`;
    else if (ios) how = '<p>Still upright? <em>Portrait Orientation Lock</em> is probably on: swipe down from the top-right corner and tap the lock to turn it off. (With a Home button: swipe up from the bottom.)</p>';
    else how = '<p>Still upright? Swipe down from the top and turn on <em>Auto-rotate</em> (on a Samsung, tap <em>Portrait</em>).</p>';
    this.rotEl.innerHTML = `<div class="rw"><b>⟳</b><div class="h">Turn your phone sideways</div>${how}${up ? '<button type="button" data-k="upright">Play upright</button>' : ''}</div>`;
    this.rotEl.onclick = (e) => {
      const k = e.target.closest('button') && e.target.closest('button').dataset.k; if (!k) return; e.stopPropagation();
      if (k === 'copy') this.copyLink(e.target.closest('button'));
      if (k === 'upright') { Settings.set('tUpright', true); this.apply(); if (typeof HUD !== 'undefined' && HUD.resize) HUD.resize(); }
    };
  },
  copyLink(btn) {
    const url = location.origin + location.pathname, done = (ok) => { btn.textContent = ok ? `Copied: now open ${this.isIOS() ? 'Safari' : 'your browser'} and paste` : 'Press and hold the link below to copy it'; };
    try { navigator.clipboard.writeText(url).then(() => done(true), () => done(this.copyOld(url))); } catch (e) { done(this.copyOld(url)); }
  },
  copyOld(url) { try { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, url.length); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (e) { return false; } }, // (an app's web view without the clipboard API)
  place(n, x, y) { n.style.left = x + 'px'; n.style.top = y + 'px'; },
  unlockRun() { this.runLock = false; Input.touchStick = [0, 0]; if (this.lockedEl) this.lockedEl.classList.remove('on'); },
  buttons(scheme = this.scheme, hero = Player.def && Player.def.name, up = this.isUp) {
    const c = this.custom(scheme + (up ? '_up' : '')), h = String(hero || 'Vee').toLowerCase(), names = TOUCH_HERO_LABEL[hero] || {};
    return (up ? TOUCH_LAYOUT_UP : TOUCH_LAYOUT)[scheme].filter((q) => typeof q[6] !== 'string' || q[6] === h).map((q) => { const n = names[q[0]] || q[1]; return c[q[0]] ? [q[0], n, c[q[0]][0], c[q[0]][1], q[4] * (c[q[0]][2] || 1), q[5], q[6]] : [q[0], n, q[2], q[3], q[4], q[5], q[6]]; });
  },
  // ── the layout, yours (the user, 2026-10-13: "the layout should be configurable, the whole experience should be configurable (see cod
  // mobile)"): every button dragged where your thumbs want it and sized one by one, the stick fixed where you put it or floating where you
  // touch. Kept per scheme: store tLayout_v1 = { action: { parry: [right, bottom, size ×], stick: [left, bottom] }, shooter: { ... } } ──
  key() { return this.scheme + (this.isUp ? '_up' : ''); }, // (upright keeps its own: action_up, shooter_up)
  custom(scheme = this.key()) { const L = store.get('tLayout_v1', null); return (L && L[scheme]) || {}; },
  saveCustom(c, scheme = this.key()) { const L = store.get('tLayout_v1', null) || {}; L[scheme] = c; store.set('tLayout_v1', L); },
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
        if ((k === 'minus' || k === 'plus') && E.pick && E.pick !== 'stick') { const q = this.buttons().find((b) => b[0] === E.pick), base = (this.isUp ? TOUCH_LAYOUT_UP : TOUCH_LAYOUT)[this.scheme].find((b) => b[0] === E.pick);
          const cur = E.c[E.pick] || [q[2], q[3], 1]; cur[2] = clamp(+((cur[2] || 1) * (k === 'plus' ? 1.1 : 1 / 1.1)).toFixed(3), 0.6, 1.8); E.c[E.pick] = cur; if (!base) delete E.c[E.pick]; }
        this.saveCustomLive(); this.drawEditBar();
      });
    }
    const E = this.editing, nm = !E || !E.pick ? 'tap or drag a button' : E.pick === 'stick' ? 'the stick' : (this.buttons().find((b) => b[0] === E.pick) || [0, E.pick])[1].toLowerCase();
    const sz = E && E.pick && E.pick !== 'stick' && E.c[E.pick] ? Math.round((E.c[E.pick][2] || 1) * 100) + '%' : '100%';
    bar.innerHTML = `<div class="ps">~/.config/counterstance $ <b>layout --edit --${this.key()}</b> · ${nm}${E && E.pick && E.pick !== 'stick' ? ' · ' + sz : ''}</div>`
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
  rects(vw, vh, scheme = this.scheme, hero) { const ts = Settings.get('tSize') * clamp(Math.min(vh, vw) / 430, 0.72, 1.15); return this.buttons(scheme, hero, this.uprightOn() && vh > vw).map(([a, , r, b, sz, , o]) => [a, o && o.left ? r * ts : vw - r * ts, vh - b * ts, Math.max(44, sz * ts) / 2]); },
  // (re)build the buttons for the scheme
  layout() {
    const el = this.el; el.textContent = ''; this.btn = {}; this.fitT = true;
    const ticks = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); return `<line class="tk" x1="${(70 + c * 58).toFixed(1)}" y1="${(70 + s * 58).toFixed(1)}" x2="${(70 + c * 64).toFixed(1)}" y2="${(70 + s * 64).toFixed(1)}"/>`; }).join('');
    el.insertAdjacentHTML('beforeend', `<div class="stick-hint"><span>drag to move</span></div><div class="stick-base"><svg viewBox="0 0 140 140"><circle class="r0" cx="70" cy="70" r="62"/>${ticks}<circle class="run" cx="70" cy="70" r="68"/></svg></div><div class="stick-knob">${TROUND}</div>`);
    this.hint = el.querySelector('.stick-hint'); this.base = el.querySelector('.stick-base'); this.knob = el.querySelector('.stick-knob');
    const sp = this.custom().stick; if (sp) { this.hint.style.left = `calc(env(safe-area-inset-left, 0px) + ${sp[0]}px)`; this.hint.style.bottom = `${sp[1]}px`; } // (where you put the stick)
    this.hero = Player.def && Player.def.name; this.scheme = this.schemeFor(this.hero);
    const pal = typeof HUD !== 'undefined' && HUD.pal ? HUD.pal() : null; // the hero's colours, the implant HUD's own
    if (pal) for (const n of [el, this.abilityEl]) { n.style.setProperty('--main', pal.main); n.style.setProperty('--alert', pal.alert); n.style.setProperty('--weight', pal.weight); n.style.setProperty('--ink', pal.text); }
    const icons = TOUCH_HERO_ICON[this.hero] || {};
    for (const [a, label, r, b, s, acc, o] of this.buttons()) {
      const left = !!(o && o.left), d = document.createElement('div'); d.className = left ? 'tb lf' : 'tb'; d.dataset.a = a;
      d.style.cssText = `${left ? 'left:calc(env(safe-area-inset-left, 0px) + ' : 'right:calc(env(safe-area-inset-right, 0px) + '}${r}px * var(--ts) + var(--nx, 0px));bottom:calc(env(safe-area-inset-bottom, 0px) + ${b}px * var(--ts) + var(--ny, 0px));--s:${s}px;--acc:var(--${acc})`;
      const meter = a === 'release' || a === 'dash' || a === 'ability' || a === 'reload' ? '<i class="bar"><b></b></i>' : ''; // a meter in the implant's cells
      d.setAttribute('aria-label', label);
      d.innerHTML = `${TROUND}${meter}<svg class="ic" viewBox="0 0 24 24">${TOUCH_ICONS[icons[a] || a]}</svg>${a === 'ability' || a === 'release' ? '<span class="wt"></span>' : ''}`; // (the Counter shows the Weight it has, Genshin's burst ring)
      el.appendChild(d); this.btn[a] = d; this.wireButton(d, a);
    }
    // the sprint lock above the stick, and what it says while it holds
    el.insertAdjacentHTML('beforeend', `<div class="run-lock">${TROUND}<svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS.lockrun}</svg></div><div class="locked">run locked · touch the stick to take it back</div>`);
    this.lockEl = el.querySelector('.run-lock'); this.lockedEl = el.querySelector('.locked'); if (this.runLock) this.lockedEl.classList.add('on');
    { // the other hero, a tap away where the keyboard's V works (the Playground)
      const w = document.createElement('div'); w.className = 'sm swap'; w.setAttribute('aria-label', 'Swap hero'); const other = this.hero === 'Clyde' ? 'vee' : 'clyde', op = typeof IMP !== 'undefined' && IMP[other];
      w.innerHTML = `${TROUND}<b>${other === 'vee' ? 'V' : 'C'}</b><svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS.swap}</svg>`; if (op) w.style.setProperty('--other', op.main);
      w.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); w.classList.add('on'); this.buzz(10); if (Game.state === 'play' && typeof PG !== 'undefined' && PG.active) Player.setHero(Player.hero === 'clyde' ? 'vee' : 'clyde'); });
      w.addEventListener('pointerup', () => w.classList.remove('on')); el.appendChild(w); this.swapEl = w; }
    { const s = document.createElement('div'); s.className = 'sm'; s.style.cssText = 'left:auto;right:calc(env(safe-area-inset-right, 0px) + 14px);top:calc(env(safe-area-inset-top, 0px) + 14px);display:none'; s.innerHTML = `${TROUND}<svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS.skip}</svg>`; s.setAttribute('aria-label', 'Skip');
      s.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (typeof Prologue !== 'undefined' && Prologue.live && Game.state === 'cutscene') Prologue.skip(); }); el.appendChild(s); this.skipEl = s; } // the prologue's memories skip on Escape: a phone has none (2026-10-13)
    { const m = document.createElement('div'); m.className = 'sm sum'; m.setAttribute('aria-label', 'Summon enemies'); m.style.left = 'calc(env(safe-area-inset-left, 0px) + 112px)'; m.innerHTML = `${TFRAME}<svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS.summon}</svg><b>Summon</b>`;
      m.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); m.classList.add('on'); this.buzz(8); }); m.addEventListener('pointerup', () => m.classList.remove('on'));
      m.addEventListener('click', (e) => { e.stopPropagation(); if (Game.state === 'play' && typeof PG !== 'undefined' && PG.active) PG.open('summon'); }); el.appendChild(m); this.sumEl = m; } // (on the click, not the press: the menu opens after the finger is up, so the lift can't land on a line of it)
    for (const [k, left] of [['pause', 14], ['fs', 62]]) {
      const s = document.createElement('div'); s.className = 'sm'; s.dataset.k = k; s.style.left = `calc(env(safe-area-inset-left, 0px) + ${left}px)`; s.innerHTML = `${TROUND}<svg class="si" viewBox="0 0 24 24">${TOUCH_ICONS[k]}</svg>`;
      s.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); s.classList.add('on'); if (k === 'pause' && Game.state === 'play') Game.pause(); if (k === 'fs') this.fullscreen(); });
      s.addEventListener('pointerup', () => s.classList.remove('on'));
      el.appendChild(s);
    }
  },
  wireButton(d, a) {
    const act = a === 'attack2' ? 'attack' : a; // (Clyde's second Fire is the same trigger: both down is one press, the last up lets go)
    const down = (e) => {
      if (this.editing) { this.editDrag(e, d, a); return; } // the editor moves it instead
      e.preventDefault(); e.stopPropagation(); try { d.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
      d.classList.add('on'); this.wake(); this.buzz(7); Input.lastDevice = 'touch';
      d.downAt = performance.now();
      if (a === 'ability') { this.abDrag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, was: Abilities.open, moved: false, at: 0, pour: false }; if (!Abilities.open) Input.touchHeld.add('ability'); return; } // (CS-120: the wheel opens under the thumb, which can drag to one)
      if (a === 'grapple') { Player.swingStart(); return; } // held: the swing, rooftop to rooftop (movement.js); Clyde: his meathook
      if ((this.held[act] = (this.held[act] || 0) + 1) > 1) return;
      Input.touchHeld.add(act); Input.press(act);
    };
    const up = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (this.editing || !d.classList.contains('on')) return;
      d.classList.remove('on');
      if (a === 'ability') { this.abilityUp(); return; }
      if (a === 'grapple') { Player.swingEnd(); return; }
      if ((this.held[act] = Math.max(0, (this.held[act] || 0) - 1)) > 0) return;
      Input.touchHeld.delete(act); Input.release(act);
    };
    if (a === 'ability') d.addEventListener('pointermove', (e) => this.abilityDrag(e));
    d.addEventListener('pointerdown', down); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); d.addEventListener('lostpointercapture', up); d.letGo = up;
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

  // ── abilities, by touch: tap the button to open the radial, then tap an ability (hold it to pour); or drag from the button (CS-120): the thumb
  // points at one (the wheel's own order, Abilities.look's rule: up is the first), let go and it's used; held still on a chargeable one it
  // pours, let go and it fires; dragged back to the middle, nothing. One thumb, never off the right side (Genshin's skill and Fortnite's
  // wheel: press, drag, let go). A tap without a drag keeps the wheel open as before, a tap on an open wheel closes it ──
  toggleAbilities() { if (Abilities.open) Input.touchHeld.delete('ability'); else Input.touchHeld.add('ability'); },
  AB_DEAD: 26, // px of drag before the thumb points at one
  abilityDrag(e) {
    const g = this.abDrag; if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX - g.x0; g.y = e.clientY - g.y0; const L = Math.hypot(g.x, g.y); if (L <= this.AB_DEAD || !Abilities.open || Abilities.cast) return;
    g.moved = true; const n = Abilities.list.length || 1, i = ((Math.round((Math.atan2(g.y, g.x) + Math.PI / 2) / TAU * n) % n) + n) % n;
    if (i !== Abilities.sel) { Abilities.pick(i); this.buzz(6); }
    if (!g.at || Math.hypot(g.x - g.sx, g.y - g.sy) > 10) { g.sx = g.x; g.sy = g.y; g.at = performance.now(); } // (the stillness clock: a thumb on its way out and back never pours)
  },
  abilityHold() { // every frame while the thumb is out on one: held still for 0.3 s on a chargeable one, it starts to pour (the 'use' held, as a tap on it does)
    const g = this.abDrag; if (!g || g.pour || !g.moved || Math.hypot(g.x, g.y) <= this.AB_DEAD || !Abilities.open) return;
    const ab = Abilities.ab; if (!ab || !ab.charge || !Abilities.usable(ab) || performance.now() - g.at < 300) return;
    g.pour = true; Input.touchHeld.add('use'); Input.press('use'); this.buzz(8);
  },
  abilityUp() {
    const g = this.abDrag; this.abDrag = null; if (!g) return;
    const close = () => setTimeout(() => Input.touchHeld.delete('ability'), 60); // (after the frame that fires it)
    if (g.pour) { Input.touchHeld.delete('use'); close(); } // let go: the poured one fires
    else if (g.moved && Math.hypot(g.x, g.y) > this.AB_DEAD) { Input.press('use'); close(); } // a flick: the one it points at, at its base cost
    else if (g.moved || g.was) Input.touchHeld.delete('ability'); // back to the middle (nothing), or a tap on an open wheel (closes it)
  },
  drawAbilities() {
    const el = this.abilityEl, want = this.on && Abilities.open && Game.state === 'play';
    el.classList.toggle('live', want);
    if (!want) { if (el.childElementCount) el.textContent = ''; return; }
    if (el.childElementCount && +el.dataset.n !== Abilities.list.length) el.textContent = ''; // (the story gave one while it was open)
    if (!el.childElementCount) {
      const cx = window.innerWidth / 2, cy = window.innerHeight * 0.5, R0 = Math.min(130, window.innerHeight * 0.32, window.innerWidth * 0.32), tall = window.innerHeight > window.innerWidth; // (upright: the arrows under the ring, beside esc)
      const AL = Abilities.list; el.dataset.n = AL.length; // (only what the story has given: CS-032)
      AL.forEach((ab, i) => {
        const a = -Math.PI / 2 + i / AL.length * TAU, b = document.createElement('div');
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
        const b = document.createElement('div'); b.className = 'arr'; b.style[side] = tall ? 'calc(50% - 116px)' : `calc(50% - ${R0 + 120}px)`; if (tall) b.style.top = `calc(50% + ${R0 + 98}px)`; b.innerHTML = `${TFRAME}<span>${d < 0 ? '<' : '>'}</span>`;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Abilities.cycleTarget(d); });
        el.appendChild(b);
      }
      const close = document.createElement('div'); close.className = 'arr'; if (tall) { close.style.left = 'calc(50% - 28px)'; close.style.top = `calc(50% + ${R0 + 70}px)`; } else { close.style.left = `${cx + R0 + 64}px`; close.style.top = `${cy + R0 * 0.72}px`; } // (sideways under the ring it fell off a 393 px screen: beside it, low on the right, 2026-10-25) close.innerHTML = `${TFRAME}<span>esc</span>`;
      close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Input.touchHeld.delete('ability'); });
      el.appendChild(close);
      el.insertAdjacentHTML('beforeend', `<div class="tcur" data-r="${R0.toFixed(0)}" style="left:${cx}px;top:${cy}px"></div>`);
      const own = this.btn.ability && this.btn.ability.getBoundingClientRect(); // (the wheel's arrows and esc never over the Ability button, which closes it and is where a drag starts: on a 568x320 phone the right arrow sat on it, 2026-10-25)
      if (own && own.width) for (const n of el.querySelectorAll('.arr')) { const q = n.getBoundingClientRect(); if (q.left < own.right + 6 && own.left < q.right + 6 && q.top < own.bottom + 6 && own.top < q.bottom + 6) { n.style.marginTop = '0px'; n.style.top = `${Math.max(4, own.top - q.height - 10)}px`; } }
    }
    Abilities.list.forEach((ab, i) => { const b = el.children[i]; if (b) { b.classList.toggle('off', !Abilities.usable(ab)); b.classList.toggle('sel', i === Abilities.sel); } });
    this.abilityHold();
    const cur = el.querySelector('.tcur'), g = this.abDrag; if (cur) { const L = g ? Math.hypot(g.x, g.y) : 0, on = !!(g && g.moved && L > this.AB_DEAD), R0 = +cur.dataset.r, k = on ? Math.min(1, L / 70) * R0 * 0.55 / L : 0; // (the thumb's way, drawn from the middle)
      cur.classList.toggle('on', on); cur.classList.toggle('pour', !!(g && g.pour)); if (on) cur.style.transform = `translate(${(g.x * k).toFixed(1)}px, ${(g.y * k).toFixed(1)}px)`; }
  },

  // every frame: show the controls only while playing (menus take taps themselves), and keep them honest
  meter(a, k) { const b = this.btn[a]; if (!b) return; const fg = b.querySelector('.bar b'); if (fg) { const v = `scaleX(${clamp01(k).toFixed(3)})`; if (fg.style.transform !== v) fg.style.transform = v; } },
  tick(dt) {
    const live = this.on && !!this.editing || this.on && (Game.state === 'play' || Game.state === 'dead' || (Game.state === 'cutscene' && typeof Prologue !== 'undefined' && Prologue.live && !!Prologue.M)) && !Menu.cur && !(typeof CoopUI !== 'undefined' && CoopUI.el && !CoopUI.el.hidden);
    if (live !== this.shown) {
      this.shown = live; this.el.classList.toggle('live', live); if (live) this.fitT = true;
      if (!live) { Input.touchHeld.clear(); Input.touchStick = [0, 0]; this.stick = null; this.look = null; this.held = {}; if (this.runLock) this.unlockRun(); for (const b of this.el.querySelectorAll('.on')) b.classList.remove('on'); this.base.classList.remove('on'); this.knob.classList.remove('on'); }
    }
    if (!this.on) return;
    this.drawAbilities();
    if (!live || this.editing) return;
    const P = Player;
    if (this.skipEl) { const sk = Game.state === 'cutscene' && typeof Prologue !== 'undefined' && Prologue.live ? 'grid' : 'none'; if (this.skipEl.style.display !== sk) this.skipEl.style.display = sk; }
    if (Game.state === 'play') this.assistTraversal(P, dt);
    if (this.swapEl) { const sw = typeof PG !== 'undefined' && PG.active && !Net.connected ? 'grid' : 'none'; if (this.swapEl.style.display !== sw) { this.swapEl.style.display = sw; this.swapShownT = 0; this.swapFit = true; } // (V's rule: the Playground, solo)
      if (sw === 'grid' && (this.swapShownT += dt) > 1 && this.swapShownT - dt <= 1) PG.prepSwap(); }
    if (this.sumEl) { const sm = typeof PG !== 'undefined' && PG.active ? 'grid' : 'none'; if (this.sumEl.style.display !== sm) this.sumEl.style.display = sm; } // the other hero ready a second in, so the swap is near instant (playground.js)
    if (this.fitT && live && !this.editing) { this.fitT = false; this.fitButtons(); this.fitSwap(); } // (measured, so only while drawn)
    if (this.swapFit) { this.swapFit = false; this.fitSwap(); } // (after Summon is placed: it may go beside it)
    if (this.runLock && (P.state === 'dead' || Abilities.open)) this.unlockRun();
    // a failsafe: a held move with no thumb on any button (a lost pointer-up) is let go after a moment
    if (!this.el.querySelector('.tb.on')) { this.idleHeldT = (this.idleHeldT || 0) + dt; if (this.idleHeldT > 0.25) { for (const k of ['slide', 'attack', 'parry', 'dash', 'jump', 'release', 'reload', 'melee']) if (Input.touchHeld.has(k) && !(k === 'jump' && this.trav)) { Input.touchHeld.delete(k); Input.release(k); } this.held = {}; if (P.swingHeld) Player.swingEnd(); } } else this.idleHeldT = 0; // (the climb's own held jump is Modern's, not a lost thumb)
    // the parry button flashes when a blow is on its way to you
    if (this.btn.parry) { const k = this.threat(), b = this.btn.parry; b.classList.toggle('warn', !!k); b.classList.toggle('w-heavy', k === 'heavy'); b.classList.toggle('w-pierce', k === 'pierce'); if (k === 'pierce' && this.lastThreat !== 'pierce') this.buzz(12); this.lastThreat = k; }
    // meters: Weight toward a Counter, the dash coming back, Weight for abilities
    this.meter('release', Combat.debt / Tune.get('costRelease')); if (this.btn.release) { const b = this.btn.release, ready = Combat.debt >= Tune.get('costRelease'); b.classList.toggle('dim', !ready); b.classList.toggle('ready', ready); const w = b.querySelector('.wt'), t = String(Combat.debt); if (w && w.textContent !== t) w.textContent = t; } // the Counter's ring is the Weight (Genshin's burst)
    this.meter('dash', 1 - (P.dashCD || 0) / MV.DASH_CD);
    this.meter('ability', Math.min(1, Combat.debt / 12)); const wt = this.btn.ability && this.btn.ability.querySelector('.wt'); if (wt) { const s = String(Combat.debt); if (wt.textContent !== s) wt.textContent = s; }
    if ((P.def && P.def.name) !== this.hero) this.layout();
    if (this.btn.reload) { // Clyde's reload: the ring is the reload's progress, and the button glows gold in its window (press it then)
      const G = P.gun, S = G && typeof GUN_LADDER !== 'undefined' && GUN_LADDER[G.ladder], b = this.btn.reload, rel = G && G.rel > 0, u = rel ? 1 - G.rel / G.relDur : 0;
      const gold = rel && !G.tried && u >= GUN.SWEET[0] && u <= GUN.SWEET[1]; b.classList.toggle('warn', gold); b.classList.toggle('w-heavy', gold);
      if (gold && !this.goldWas) this.buzz(10); this.goldWas = gold;
      this.meter('reload', rel ? u : 0); b.classList.toggle('dim', !rel && !!(G && S && G.ammo >= (S.mag || 1)));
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
  traverseOn() { return this.on && Settings.get('tTraverse') !== false; }, // (on unless switched off: Genshin's climbing)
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
  // ── full tilt sprints (PUBG, CoD: the stick pushed to its edge), from player.js ──
  sprintT: 0,
  assistSprint(P, st, dt) { // full tilt for a moment: sprinting, no dash needed
    if (!this.on) return;
    const full = Math.hypot(st[0], st[1]) > 0.92 && P.onGround && P.state === 'free' && !P.guarding;
    this.sprintT = full ? this.sprintT + dt : 0;
    if (this.sprintT > 0.3 && !P.sprint) { P.sprint = true; P.walkToggle = false; P.lostT = 0; }
  },
};
