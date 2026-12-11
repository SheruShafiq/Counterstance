// ─── Counterstance 3D · input (keyboard, mouse-look, gamepad) ───────────────
// One binding per action per device. A keyboard binding is a KeyboardEvent.code
// or 'Mouse0' / 'Mouse1' / 'Mouse2'; a gamepad binding is a standard-mapping
// button index. Bindings are remapped from the Controls menu and persisted.
// Escape (pause / back) and Enter (confirm) are fixed so a bad remap can't lock
// anyone out of the menus.
'use strict';

const ACTIONS = [
  // [id, label, group]
  ['fwd', 'Move forward', 'Move'], ['back', 'Move back', 'Move'], ['left', 'Move left', 'Move'], ['right', 'Move right', 'Move'],
  ['jump', 'Jump (hold: charge) · climb', 'Move'], ['dash', 'Dash · sprint (sprinting: hold to charge)', 'Move'], ['slide', 'Slide · stand (air: tap slide, hold dive)', 'Move'],
  ['grapple', 'Grapple (hold: aim)', 'Move'], ['walk', 'Walk / jog', 'Move'],
  ['attack', 'Attack (hold: draw-cut)', 'Fight'], ['parry', 'Parry (hold: guard)', 'Fight'], ['release', 'Counter (hold to charge)', 'Fight'], ['ability', 'Abilities: tap to use the ready one, hold to choose', 'Fight'], ['use', 'Use the ready ability (hold to pour more)', 'Fight'], ['reload', 'Reload (Clyde): press again in the gold to reload fast', 'Fight'], ['melee', 'Melee (Clyde, the heavy): the boot, a finisher, a prop (tap: kick it, hold: lift it), a throw', 'Fight'], ['blast', 'Breach blast (Clyde, the club slice): the Triple-Bore point blank; in the air or a slide, its recoil moves him', 'Fight'], ['lock', 'Hard lock (flick to move it)', 'Fight'], ['swap', 'Swap to the other hero (solo, with the partner)', 'Fight'],
  ['camL', 'Turn camera left', 'Camera'], ['camR', 'Turn camera right', 'Camera'],
  ['mute', 'Mute', 'Other'],
];
// what a hint calls each action on a phone (the touch buttons' names; lock is a tap on the enemy)
const TOUCH_WORDS = { blast: 'BLAST', attack: 'ATTACK', parry: 'PARRY', release: 'COUNTER', dash: 'DASH', jump: 'JUMP', ability: 'ABILITY', use: 'ABILITY', reload: 'RELOAD', grapple: 'HOOK', slide: 'SLIDE', lock: 'TAP AN ENEMY', melee: 'ATTACK' };
const DEFAULT_BINDS = {
  kb: { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', dash: 'ShiftLeft', slide: 'KeyC', grapple: 'KeyX', walk: 'AltLeft', attack: 'Mouse0', parry: 'Mouse2', release: 'KeyE', camL: 'ArrowLeft', camR: 'ArrowRight', mute: 'KeyM', ability: 'KeyQ', use: 'KeyF', lock: 'Mouse1', reload: 'KeyR', melee: 'KeyZ', swap: 'KeyV', blast: 'KeyF' }, // (blast on F, 2026-11-28, the club slice's five verbs: E stays the Counter, X the hook. F is use's too, on purpose: SHARE) // reload on R, grapple on X (the user, 2026-10-02: "Why's it X to reload? Make grapple X")
  // standard mapping: 0 A · 1 B · 2 X · 3 Y · 4 LB · 5 RB · 6 LT · 7 RT · 10 LS · 11 RS
  pad: { jump: 0, slide: 1, attack: 2, release: 3, parry: 5, dash: 7, grapple: 6, walk: null, mute: null, fwd: null, back: null, left: null, right: null, camL: null, camR: null, ability: 4, use: 10, lock: 11, reload: 13, melee: 12, swap: 8, blast: 15 }, // (blast on D-Right: R2, asked for, is the dash's) // use (hold to pour) is L3: it used to share X with attack, so every cut cast the ready ability
};
// the one binding two actions keep together: F is the story's use and the slice fight's blast (js/clubslice.js), never read in the same place
const SHARE = { use: 'blast', blast: 'use' };
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'D-Up', 'D-Down', 'D-Left', 'D-Right', 'Home'];
const PAD_PAUSE = 9, PAD_BACK = 1, PAD_CONFIRM = 0;

function keyLabel(code) {
  if (code == null) return '—';
  if (code === 'Mouse0') return 'L-Click';
  if (code === 'Mouse1') return 'M-Click';
  if (code === 'Mouse2') return 'R-Click';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[code];
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return { ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'L-Alt', AltRight: 'R-Alt', MetaLeft: 'L-Cmd', MetaRight: 'R-Cmd', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps', Backspace: 'Bksp' }[code] || code;
}

const Input = {
  keys: new Set(), touchHeld: new Set(), touchStick: [0, 0], touchLook: [0, 0], // (touch.js)
  pressed: new Map(),
  released: new Map(),
  mouse: { dx: 0, dy: 0, b: [false, false, false] },
  locked: false,
  pad: null, padPrev: {}, padUiPrev: [],
  lastDevice: 'kb',
  binds: null,
  capture: null, // (binding) => void while the Controls menu waits for a key
  ui: null,      // (uiAction) => bool — menus consume Escape / Enter / arrows / pad nav here

  loadBinds() {
    const saved = store.get('binds_v1', null);
    this.binds = { kb: { ...DEFAULT_BINDS.kb }, pad: { ...DEFAULT_BINDS.pad } };
    if (saved) for (const dev of ['kb', 'pad']) for (const [a] of ACTIONS) if (saved[dev] && a in saved[dev]) this.binds[dev][a] = saved[dev][a];
    if (this.binds.pad.use === this.binds.pad.attack) this.binds.pad.use = DEFAULT_BINDS.pad.use; // saved before the fix: X was attack and use at once
    for (const dev of ['kb', 'pad']) { const b = this.binds[dev]; if (b.blast != null && Object.keys(b).some((a) => a !== 'blast' && a !== SHARE.blast && b[a] === b.blast)) b.blast = (dev === 'kb' ? ['KeyF', 'KeyG', 'KeyT', 'KeyB', 'KeyH'] : [15, 14, 16]).find((k) => !Object.values(b).includes(k)) ?? null; } // (blast, new 2026-11-28: a saved layout that already uses its key keeps that key; blast takes the first free one)
    if (saved && !saved._r2) { const kb = this.binds.kb; if (kb.grapple === 'KeyR' && (kb.reload === 'KeyX' || !kb.reload)) { kb.grapple = 'KeyX'; kb.reload = 'KeyR'; } this.binds._r2 = 1; this.saveBinds(); } // 2026-10-02: grapple X, reload R, carried over once
  },
  saveBinds() { store.set('binds_v1', this.binds); },
  resetBinds() { this.binds = { kb: { ...DEFAULT_BINDS.kb }, pad: { ...DEFAULT_BINDS.pad } }; this.saveBinds(); },
  // Assigning a binding another action already owns swaps them, so no binding is
  // ever shared and no action is ever silently left without one.
  bind(dev, action, value) {
    const b = this.binds[dev];
    const owners = Object.keys(b).filter((a) => a !== action && a !== SHARE[action] && b[a] === value && value != null); // (SHARE: a pair that may keep one key)
    for (const o of owners) b[o] = b[action];
    b[action] = value;
    this.saveBinds();
    return owners[0] || null;
  },
  label(action, dev) { // (dev given: that device's binding, as the rebinding screen asks)
    if (dev === undefined) { dev = this.lastDevice; if (dev !== 'pad' && typeof Touch !== 'undefined' && Touch.on && TOUCH_WORDS[action]) return TOUCH_WORDS[action]; } // a phone shows its buttons, not keys (2026-10-08: "HOLD E" on an iPhone)
    if (dev === 'pad') { const i = this.binds.pad[action]; return i == null ? '—' : PAD_NAMES[i] || `B${i}`; }
    return keyLabel(this.binds.kb[action]);
  },
  actionsFor(code) { const b = this.binds.kb, out = []; for (const a in b) if (b[a] === code) out.push(a); return out; },

  init(target) {
    this.loadBinds();
    const down = (code, e) => {
      this.lastDevice = 'kb';
      if (this.capture) { const c = this.capture; this.capture = null; c(code); return true; }
      if (this.ui && this.ui(code)) return true;
      if (code === 'Escape') this.press('pause');
      if (this.keys.has(code)) return false;
      this.keys.add(code);
      for (const a of this.actionsFor(code)) this.down(a);
      return false;
    };
    const up = (code) => {
      this.keys.delete(code);
      for (const a of this.actionsFor(code)) this.up(a);
    };
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'AltLeft', 'AltRight', 'F3'].includes(e.code) && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
      if (e.repeat && !this.ui) return;
      if (e.repeat && this.ui) { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) this.ui(e.code); return; }
      if (down(e.code, e)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => up(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.b = [false, false, false]; this.unlatch(); });
    target.addEventListener('mousedown', (e) => {
      this.lastDevice = 'kb';
      if (!this.locked && Game.state === 'play') this.lock(target);
      if (e.button === 1) e.preventDefault();
      this.mouse.b[e.button] = true;
      down('Mouse' + e.button, e);
    });
    window.addEventListener('mousedown', (e) => { if (this.capture && e.target !== target) { e.preventDefault(); e.stopPropagation(); const c = this.capture; this.capture = null; c('Mouse' + e.button); } }, true);
    window.addEventListener('mouseup', (e) => { if (e.button < 3) this.mouse.b[e.button] = false; up('Mouse' + e.button); });
    window.addEventListener('mousemove', (e) => {
      if (this.locked) { this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0; }
    });
    window.addEventListener('contextmenu', (e) => { if (e.target === target || this.capture) e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === target; });
  },
  lock(target) {
    try { const p = target.requestPointerLock && target.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no pointer lock here: arrow keys still turn the camera */ }
  },
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* fine */ } },
  press(a) { this.pressed.set(a, Time.real); },
  release(a) { this.released.set(a, Time.real); },
  keyHeld(code) { if (code == null) return false; if (code.startsWith('Mouse')) return !!this.mouse.b[+code[5]]; return this.keys.has(code); },
  physHeld(a) { return this.keyHeld(this.binds.kb[a]) || this.padHeld(a) || this.touchHeld.has(a); },
  held(a) { return this.latched.has(a) || (!this.unheld.has(a) && this.physHeld(a)); },
  // Press instead of hold, in a fight (Settings → Comfort; HQ, 2026-11-05, Xbox's XAG 107): a hold kept past LATCH_T latches when let go,
  // held() stays true, and the next press of the same key lets it go (that press is the letting go, so it is taken). The parry's press
  // passes as always (rule 1: the guard's latch drops on the next R-Click, which parries); a press of another of these drops every latch;
  // a pause, the menu, death, a talk or a cutscene clears them. Clyde's held guns keep firing while latched (XAG 107's own example)
  LATCH: new Set(['parry', 'attack', 'release', 'jump', 'dash', 'grapple']), LATCH_T: 0.3, latched: new Set(), unheld: new Set(), downAt: new Map(),
  down(a) {
    if (this.latched.size && this.LATCH.has(a)) { const own = this.latched.has(a); for (const l of this.latched) if (l !== a) this.release(l); this.latched.clear();
      if (own) { this.release(a); if (a !== 'parry') { this.unheld.add(a); return; } } }
    this.downAt.set(a, Time.real); this.press(a);
  },
  up(a) {
    if (this.physHeld(a)) return;
    if (this.unheld.delete(a)) return;
    if (this.LATCH.has(a) && Settings.get('holdPress') && Game.state === 'play' && Time.real - (this.downAt.get(a) ?? Time.real) >= this.LATCH_T) { this.latched.add(a); return; }
    this.release(a);
  },
  unlatch() { for (const l of this.latched) this.release(l); this.latched.clear(); this.unheld.clear(); },
  take(a, buffer = 0.12) {
    const t = this.pressed.get(a);
    if (t !== undefined && Time.real - t <= buffer) { this.pressed.delete(a); return true; }
    return false;
  },
  peek(a, buffer = 0.12) { const t = this.pressed.get(a); return t !== undefined && Time.real - t <= buffer; },
  clear() { this.latched.clear(); this.unheld.clear(); this.pressed.clear(); this.released.clear(); },
  // movement stick in camera space: x = right, y = forward
  stick() {
    let x = 0, y = 0;
    if (this.held('right')) x += 1;
    if (this.held('left')) x -= 1;
    if (this.held('fwd')) y += 1;
    if (this.held('back')) y -= 1;
    if (this.pad) {
      const ax = this.pad.axes[0] || 0, ay = this.pad.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.2) { x = ax; y = -ay; }
    }
    const ts = this.touchStick; if (Math.hypot(ts[0], ts[1]) > 0.08) { x = ts[0]; y = ts[1]; } // the touch stick
    const L = Math.hypot(x, y);
    return L > 1 ? [x / L, y / L] : [x, y];
  },
  // camera look delta (radians) consumed per frame
  look(dt) {
    const sens = Settings.get('sens'), inv = Settings.get('invertY') ? -1 : 1;
    let yaw = -this.mouse.dx * 0.0024 * sens, pitch = -this.mouse.dy * 0.002 * sens * inv;
    this.mouse.dx = 0; this.mouse.dy = 0;
    if (this.held('camL')) yaw += 2.6 * dt;
    if (this.held('camR')) yaw -= 2.6 * dt;
    if (this.pad) {
      const rx = this.pad.axes[2] || 0, ry = this.pad.axes[3] || 0;
      if (Math.abs(rx) > 0.15) yaw -= rx * 3 * dt * sens;
      if (Math.abs(ry) > 0.15) pitch -= ry * 2 * dt * sens * inv;
    }
    const tl = this.touchLook; // a drag on the screen
    if (tl[0] || tl[1]) { const k = Settings.get('tLook') * sens; yaw -= tl[0] * 0.0065 * k; pitch -= tl[1] * 0.0055 * k * inv; tl[0] = 0; tl[1] = 0; }
    return [yaw, pitch];
  },
  padHeld(a) {
    if (!this.pad) return false;
    const i = this.binds.pad[a];
    return i != null && !!this.pad.buttons[i]?.pressed;
  },
  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    this.pad = null;
    for (const p of pads) if (p && p.connected) { this.pad = p; break; }
    if (this.latched.size && (Game.state !== 'play' || Player.state === 'dead' || (typeof Dialogue !== 'undefined' && Dialogue.cur))) this.unlatch(); // (each frame, game.js: a latch never outlives the fight's own moment)
    if (!this.pad) return;
    const btn = this.pad.buttons;
    // edges for the menus, the remap capture and the fixed pause button
    for (let i = 0; i < btn.length; i++) {
      const h = !!btn[i]?.pressed;
      if (h && !this.padUiPrev[i]) {
        this.lastDevice = 'pad';
        if (this.capture && i !== PAD_PAUSE) { const c = this.capture; this.capture = null; c(i); }
        else if (this.ui) this.ui('pad:' + i);
        else if (i === PAD_PAUSE) this.press('pause');
      }
      this.padUiPrev[i] = h;
    }
    // the stick drives menus too, with a repeat
    if (this.ui) {
      const ay = this.pad.axes[1] || 0, ax = this.pad.axes[0] || 0, dir = ay < -0.6 ? 'pad:12' : ay > 0.6 ? 'pad:13' : ax < -0.6 ? 'pad:14' : ax > 0.6 ? 'pad:15' : null;
      if (dir && (dir !== this.stickDir || Time.real > this.stickRepeat)) { this.ui(dir); this.stickRepeat = Time.real + (dir === this.stickDir ? 0.12 : 0.35); }
      this.stickDir = dir;
      return;
    }
    for (const [a] of ACTIONS) {
      const h = this.padHeld(a);
      if (h && !this.padPrev[a]) { this.down(a); this.lastDevice = 'pad'; }
      if (!h && this.padPrev[a]) this.up(a);
      this.padPrev[a] = h;
    }
  },
};

// ─── the defaults, shared through git ────────────────────────────────────────
// The user, 2026-10-13: "whatever settings I configure in localhost, things like light shafts intensity, parry darkness etc, they should all
// write directly to global defaults, so that next time we push to production it goes with whatever defaults I put down during development in
// game and they are hence also synced across devices when I git pull". So on the dev server every change to a shared setting or a Tuning
// number is written straight into js/defaults.js (auto, the user's pick over a button: a stray tweak ships with the next push, so read
// `git diff js/defaults.js` before one), and on localhost that file is the truth (a second Mac gets the defaults by git pull). Everywhere a
// browser keeps only what its player changed, so a new default reaches every device that hasn't set that key itself. What belongs to one
// machine never travels (SETTINGS_LOCAL: the graphics, the touch layout, the volumes, the dev overlay). Off: the harness (navigator.webdriver),
// ?public, ?nowrite, the agents' profile (util.js AGENT: an agent's tweaks never ship, 2026-10-13; it relied on the agent remembering
// ?nowrite), the public site and the shells (no dev server to write to).
const SETTINGS_LOCAL = ['sens', 'invertY', 'volume', 'partnerVol', 'hudScale', 'hero', 'perfHud', 'skipIntro', 'newsAtLaunch', 'silentMutes', 'muteAway', 'shaderBurn', 'workers', 'telemetry',
  'gfxPreset', 'resH', 'dynRes', 'fpsCap', 'aa', 'bloomQ', 'clothSim', 'bodies', 'rubble', 'decals', // (gfx.js: GFX_KEYS and the resolution)
  'touchMode', 'tVee', 'tClyde', 'tTraverse', 'tStick', 'tSize', 'tOpacity', 'tLook', 'tVibe', 'tUpright'];
const DefaultsSync = {
  on: null, // (a check forces it: true or false)
  writer() {
    if (this.on != null) return this.on;
    if (typeof location === 'undefined' || typeof fetch === 'undefined' || !/^https?:$/.test(location.protocol) || /[?&](public|nowrite)\b/.test(location.search) || (typeof navigator !== 'undefined' && navigator.webdriver) || AGENT) return false;
    return /^(localhost|127\.0\.0\.1|\[::1\]|.+\.local|.+\.localhost)$/.test(location.hostname);
  },
  // o: Settings or Tune. code: the numbers in input.js; file: code + js/defaults.js as loaded; def: file + what this page has written since
  // (the harness plays the code's own numbers: the user's taste in js/defaults.js, a hit-stop of 1.5, stretched level 3's charge past the checks'
  // scripted presses, 2026-10-13; ?shared asks for the file's under the harness too)
  init(o) { const sh = typeof SHARED_DEFAULTS !== 'undefined' && !(typeof navigator !== 'undefined' && navigator.webdriver && !/[?&]shared\b/.test(location.search)) ? SHARED_DEFAULTS[o.ns] : null; o.file = { ...o.DEFAULTS, ...(sh || {}) }; o.def = { ...o.file }; },
  shared(o, k) { return k in o.DEFAULTS && !(o.local || []).includes(k); },
  save(o) { const mine = {}; for (const k in o.v) if (!(k in o.def) || o.v[k] !== o.def[k]) mine[k] = o.v[k]; store.set(o.key, mine); }, // only what differs (and the migration marks)
  pending: [], timer: 0,
  // the new default, at once in this page; fill: only where js/defaults.js has nothing yet (the first launch after this shipped)
  write(o, k, val, fill) { o.def[k] = val; this.pending.push({ o, k, val, fill }); clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 250); }, // (a slider sends a burst)
  flush() {
    clearTimeout(this.timer); const batch = this.pending; this.pending = []; if (!batch.length) return Promise.resolve(); // (a promise: the check awaits it)
    const body = { set: { settings: {}, tune: {} }, fill: { settings: {}, tune: {} } };
    for (const { o, k, val, fill } of batch) body[fill ? 'fill' : 'set'][o.ns][k] = val === o.DEFAULTS[k] ? null : val; // (back to the code's number: out of the file)
    const lost = () => { for (const { o, k } of batch) o.def[k] = o.file[k]; for (const o of new Set(batch.map((b) => b.o))) this.save(o); this.on = false; console.warn('Counterstance: js/defaults.js could not be written (dev/serve.mjs not running?); your settings stay in this browser'); };
    return fetch('/defaults', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((f) => { for (const { o, k } of batch) o.file[k] = k in (f[o.ns] || {}) ? f[o.ns][k] : o.DEFAULTS[k]; }).catch(lost);
  },
  // load: the defaults, then this browser's own values; on the writer the shared keys are the file's (what it kept before is offered to the
  // file once, migrate); elsewhere, once (2026-10-13, the user: yes), the shared keys saved before go so the defaults reach this device
  load(o, saved, mark) {
    this.init(o);
    if (!saved[mark]) { saved[mark] = 1; for (const k of Object.keys(saved)) if (this.shared(o, k)) { if (this.writer() && saved[k] !== o.DEFAULTS[k] && !(k in ((typeof SHARED_DEFAULTS !== 'undefined' && SHARED_DEFAULTS[o.ns]) || {}))) this.write(o, k, saved[k], true); delete saved[k]; } }
    if (this.writer()) for (const k of Object.keys(saved)) if (this.shared(o, k)) delete saved[k];
    o.v = { ...o.def, ...saved }; this.save(o);
  },
  set(o, k, val) { o.v[k] = val; if (this.writer() && this.shared(o, k)) this.write(o, k, val); this.save(o); },
};

// ─── player settings (persisted) ─────────────────────────────────────────────
const Settings = {
  ns: 'settings', key: 'settings_v1', local: SETTINGS_LOCAL, file: null, def: null, // (DefaultsSync; DEFAULTS are the code's own)
  DEFAULTS: {
    sens: 1, invertY: false, volume: 0.85, audioLag: 0, oneHit: false, shake: 1, rain: 0.3, friendlyFire: false, partnerVol: 0.6, bossFx: 1, dmgNumbers: true, softLock: true, cinematic: true, fov: 58, camDist: 1, duelView: true,
    dmgSize: 1, hudScale: 1, hudDamage: true, hudBeat: true, hudClear: true, uiSounds: true, hints: true, flashes: 1, softDark: false, hudBack: 0.4, lensGhosts: true, capSize: 1, capBack: 0, capTime: 1, tellSize: 1, tellShape: 1, holdPress: false, clubLights: 1, inkFrames: true, inkStyle: 1, groundShadow: false, killFinale: true, strainFx: true, beatFist: 1, beatFlare: 1, beatCatch: 1, scars: 1, scarSeam: 1, impactDust: 1, oath: true, arcade6: true, coopSynergy: true, partner: typeof matchMedia === 'undefined' || !matchMedia('(pointer: coarse)').matches, blood: true, ambience: 1, blastCloud: 1, comicEyes: true, motionFx: 1, trailStreak: 1, grade: 0.5, parryGlow: 0, parryDarkVee: 0.5, parryDarkClyde: 0, grain: 0, beamShafts: 1, breakables: true, townLight: 1.2, townGlow: 1, townMotion: true, townLife: true, townNight: 1, townWet: 1, townFloor: 1, townEdges: 1, townHaze: 1, townShade: 1, heart: 1, townDestructionFx: 1, rubble: 900, bakeSfx: true, bowstring: true, clubMusic: true, soundMix: true, silentMutes: false, muteAway: true, sfxSpace: 0.3, hero: 'vee', clothSim: true, shaderBurn: true, workers: true, bodies: 12, speckle: true, bodyMarks: 1, decals: 1, perfHud: false, skipIntro: false, newsAtLaunch: true, hitstop: 1, hazards: 1, arcadeStart: 1, arcadeCount: 1, playerNumbers: true,
    touchMode: 0, tVee: 0, tClyde: 0, tSize: 1, tOpacity: 0.65, tLook: 1.15, tVibe: true, gfxPreset: -1, resH: 4, dynRes: false, fpsCap: 0, aa: 2, bloomQ: 2, telemetry: false, // (telemetry.js: Send performance reports, off until the player turns it on) the graphics settings (gfx.js; gfxPreset -1: not chosen yet, the first launch detects it; touch.js: tScheme 0 modern · 1 classic)
  },
  v: null,
  load() {
    const saved = store.get('settings_v1', {});
    if (!saved._m2) { saved.friendlyFire = false; saved._m2 = 1; } // 2026-09-26: friendly fire is off unless you turn it on ("far too much chaos")
    if (!saved._m3) saved._m3 = 1; // (the old classicSfx migration: Classic is the only set since 2026-10-13)
    delete saved.hudStyle; delete saved._m4; // (the HUD styles went 2026-10-12: the implant is the HUD)
    DefaultsSync.load(this, saved, '_m5'); // (2026-10-13: the defaults shared through git)
  },
  get(k) { if (!this.v) this.load(); return k === 'perfHud' && !DEV_HOST ? false : this.v[k]; }, // (the performance overlay and F3 are the developer's: util.js DevGate)
  set(k, val) { if (!this.v) this.load(); DefaultsSync.set(this, k, val); if (typeof Gfx !== 'undefined') { if (GFX_KEYS.includes(k)) Gfx.touched(); if (GFX_KEYS.includes(k) || k === 'resH' || k === 'dynRes') Gfx.apply(); } }, // (the graphics: Custom when a knob moves, applied at once: gfx.js)
};

// ─── tuning (the user, 2026-09-29: "I need some tweaking pannel, like a place where I can assign how much weight G alots,
// how many parries should a counter cost, how much weight is granted per attack, enemies health, agression etc") ──────
// The designer's numbers, separate from the player's settings: Playground menu → Tuning. Saved in this browser.
// In co-op the host's numbers run the enemies (their health, damage, aggression); Weight and costs are each player's own.
const Tune = {
  DEFAULTS: {
    gWeight: 10,        // what G (and +WEIGHT in the Playground menu) gives
    weightMult: 1,      // × the Weight a parried blow is worth ((damage/12)^1.25, combat.js)
    weightPerHit: 0,    // Weight for each of your cuts that lands (fractions carry)
    costRelease: 6, costKagura: 12, costThunder: 16, costStar: 22, // the Weight each Counter needs (GDD 6.2)
    enemyHp: 1,         // × every enemy's health
    enemyDmg: 1,        // × the damage their blows do to you (not what they're worth as Weight)
    aggression: 1,      // × how often they attack (the breath between blows is divided by it)
    attackers: 2,       // how many can come at you at once (melee)
    playerDmg: 1,       // × the damage you do
    // more (the user, 2026-10-01: "not enough sliders, give me even more tuning options")
    parryWindow: 1,     // × the parry's window (150 ms) and its grace for a late press (70 ms)
    benchEarly: 130, benchLate: 70, benchLockout: 220, benchPace: 1, // the parry bench's numbers (Variant 'parry' B: combat.js BENCH_PARRY, enemies.js BENCH)
    enemySpeed: 1,      // × how fast they move (not how fast they swing)
    chargeSpeed: 1,     // × how fast the charged attack climbs its levels
    tagMax: 4,          // level 2's spray marks at most this many, the nearest first (the user, 2026-10-05: "there should be a limit")
    abilityCost: 1,     // × what each ability costs in Weight
    healMult: 1,        // × the health that Heal gives per Weight
    // Clyde's gun (the user, 2026-10-03: "10 parries gives u a shotgun ... at 30 it auto upgrades to next level"): the rung each form
    // starts at (a rung per parry; a hit takes off the Weight it cost), and the rung where the last one stops getting better
    gunShotgun: 10, gunSniper: 30, gunCannon: 50, gunTop: 80,
    // Clyde, the shotgun (heavy.js; the user, 2026-10-07): an empty gun's held blast keeps loading shells for Weight ("4 or 5 weight per
    // shell"); the reload, long on purpose ("Make the reload a punishment"), the pump's in seconds (the others a little longer)
    shellWeight: 4, shellReload: 3.6,
  },
  v: null, ns: 'tune', key: 'tune_v1', file: null, def: null, // (DefaultsSync: every number is shared)
  load() { DefaultsSync.load(this, store.get('tune_v1', {}), '_m1'); },
  get(k) { if (!this.v) this.load(); return this.v[k]; },
  set(k, val) { if (!this.v) this.load(); DefaultsSync.set(this, k, val); },
  reset() { if (!this.v) this.load(); for (const k in this.DEFAULTS) if (DefaultsSync.writer()) DefaultsSync.set(this, k, this.DEFAULTS[k]); else this.v[k] = this.def[k]; DefaultsSync.save(this); }, // (on the dev server: the code's numbers, written; elsewhere: the shared defaults)
};
