// ─── Counterstance · shared math & helpers ───────────────────────────────────
'use strict';

const TAU = Math.PI * 2;
// Everything is on, everywhere (the user, 2026-10-29: "Put all changes in production from now on, no more flagging between dev and production,
// it's the only way i have been able to view changes lately and it's really annoying not having full access to the game's devtools and what not").
// Until then DEV_HOST was the user's own machine alone (2026-10-13: What's new "should be only shown if the current domain is localhost"), with a
// password to unlock it on the public site (DevGate.ask, below); every DEV_HOST branch is now the only one, and new work gets no DEV_HOST gate.
// let, not const: the check 'public' (dev/checks.js) still plays the old public site by setting it false. Read it when it's needed, never cached.
const DEV_PASS = 'db4088416bd01083b030f26a6962382a15e00f54c58555837d9dfe5a0edb00db'; // the password's SHA-256 (dev/tools/devpass.mjs sets a new one)
const devUnlocked = () => { try { return localStorage.getItem('cs-dev') === DEV_PASS; } catch (e) { return false; } };
let DEV_HOST = true;
// The demo (the demo branch, counterstance-demo.vercel.app; the user, 2026-12-11: "for some reason I can see all the dev options"): DEV_HOST
// still true, as every feature lives behind it since 2026-10-29, but the developer's tools (everything marked data-dev, the performance overlay)
// shown only on a device unlocked with the developer password (DevGate.ask: 7 taps on the title's build id, or #dev).
const DEMO_BUILD = true;
const devTools = () => DEV_HOST && (!DEMO_BUILD || devUnlocked());
// The agents' profile (the user, 2026-10-13: "maybe we should have a profile just for you, while u r working in your headless browsers or
// claude browsers? ... no intro skipping the first time, or showing what was last played and muting audio etc etc are all in that profile"):
// Claude's own browser pane (its user agent says "Claude/") or ?agent. Silent (audio.js, title.js), never writes js/defaults.js (input.js),
// straight to the menu with no intro, the first time too (title.js, route.js), no What's New (whatsnew.js), no shader question (gfx.js).
// ?sound=1, ?intro=1, ?news=1, ?burn=1 bring one back to test it on purpose. (The harness, navigator.webdriver, has its own switches.)
const AGENT = typeof navigator !== 'undefined' && typeof location !== 'undefined' && (/\bClaude\//.test(navigator.userAgent || '') || /[?&]agent\b/.test(location.search));
// Page zoom (2026-10-14, the user: the title's lines went "poorly aliased" until Cmd+0; Chrome keeps a zoom per site): at 90% a Mac's
// 2 pixels per CSS pixel become 1.8, the canvases drew to a grid that wasn't the screen's and were resampled, and 1-pixel lines broke up.
// PixelBox.watch(canvas, fn): the canvas's exact screen pixels per CSS pixel where the browser tells (Chrome's device-pixel-content-box;
// Safari has none: null, the old way), so a canvas can draw to the screen's own grid at any zoom. (+0.01: three floors width × ratio)
const PixelBox = {
  watch(canvas, onChange) { let pr = null; if (typeof ResizeObserver === 'undefined' || !canvas) return () => pr;
    try { new ResizeObserver((es) => { const e = es[0], b = e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0], c = e.contentBoxSize && e.contentBoxSize[0]; if (!b || !c || !c.inlineSize) return;
      const v = (b.inlineSize + 0.01) / c.inlineSize; if (pr === null || Math.abs(v - pr) > 1e-3) { pr = v; if (onChange) onChange(pr); } }).observe(canvas, { box: 'device-pixel-content-box' }); } catch (e) { /* no device-pixel box: the old way */ }
    // trusted only near the page's own ratio (which already holds the zoom): it's a correction of the rounding, never a different scale (an
    // emulated screen in the harness reported 1 at a 2× page and the title dropped to 1×)
    return () => (pr && typeof devicePixelRatio === 'number' && Math.abs(pr / devicePixelRatio - 1) < 0.1 ? pr : null); },
};
// and the zoom itself kept off the page's own keys: Cmd/Ctrl + and -, and a trackpad pinch (a wheel with Ctrl), so play can't zoom it by
// accident; Cmd+0 still resets. The View menu and a zoom kept from before can't be blocked in a browser: the shells will lock it (CS-204)
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && /^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) e.preventDefault(); }, true);
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false, capture: true });
}
const agentWants = (k) => typeof location !== 'undefined' && new RegExp(`[?&]${k}=1\\b`).test(location.search);
// Everything marked data-dev (bare: the key bindings' data-dev="kb"/"pad" is their device) in index.html (pause rows, settings rows, Playground buttons, the title's viewer) hidden off the dev host, and put
// back when it returns (the check). Rows that hide themselves for their own reasons also ask DEV_HOST (shell.js p-try, playground.js pg-cs)
const DevGate = {
  apply() { if (typeof document === 'undefined') return; const on = devTools(); for (const e of document.querySelectorAll('[data-dev=""]')) { if (!on && !e.hidden) { e.hidden = true; e.dataset.devHid = '1'; } else if (on && e.dataset.devHid) { e.hidden = false; delete e.dataset.devHid; } } },
  taps: 0, tapT: 0,
  tap() { const t = performance.now(); this.taps = t - this.tapT < 1500 ? this.taps + 1 : 1; this.tapT = t; if (this.taps >= 7) { this.taps = 0; this.ask(); } }, // the title's build id: 7 quick taps
  async ask() {
    if (location.hash === '#dev') history.replaceState(null, '', location.pathname + location.search);
    if (devUnlocked()) { if (confirm('Developer mode is on for this device. Turn it off?')) { try { localStorage.removeItem('cs-dev'); } catch (e) {} location.reload(); } return; }
    if (devTools()) { alert('This is a dev host: everything is already on.'); return; }
    const p = prompt('Developer password'); if (!p) return;
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p)))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (h !== DEV_PASS) { alert('Not that.'); return; }
    try { localStorage.setItem('cs-dev', DEV_PASS); } catch (e) { alert('This browser keeps nothing (private mode?): developer mode can\'t stay on.'); return; }
    location.reload();
  },
  init() { this.apply(); if (typeof location === 'undefined') return; const h = () => { if (location.hash === '#dev') setTimeout(() => this.ask(), 300); }; addEventListener('hashchange', h); h(); },
};
if (typeof document !== 'undefined') DevGate.init();
// Every audio context in the page, woken by a finger lifting or a key. iOS starts audio only from those (a finger landing doesn't count:
// pointerdown on a touch isn't a user activation), so a context made on a press stays suspended until asked again. The title's score made
// its own on the press and never asked again: silent on an iPhone while the game's rain played (the user, 2026-10-13, FB-682, FB-683)
const AudioWake = {
  list: [],
  add(ac) { if (!ac || this.list.includes(ac)) return; this.list.push(ac); if (this.on || typeof addEventListener === 'undefined') return; this.on = true;
    const wake = () => { for (const c of this.list) if (c.state !== 'running' && c.state !== 'closed' && !c.asleep) c.resume().catch(() => {}); };
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, wake, { capture: true, passive: true }); },
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// A level for what's only seen or heard, once charges have no ceiling (2026-10-05): as it is up to k, then it grows by its logarithm,
// so level 30 is louder and bigger than level 10 without pitches running off the top or particles flooding the frame
const softLv = (x, k = 5) => (x <= k ? x : k + Math.log2(1 + x - k));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => (v - a) / (b - a);
const remap = (v, a, b, c, d) => c + (d - c) * clamp01((v - a) / (b - a));
const sign = (v) => (v < 0 ? -1 : 1);
// Two streams of random numbers (CS-170, 2026-10-05). rand / randi / pick / chance draw from the SIMULATION's own stream, seeded
// at every fight's start (Game.begin; Game.seed fixes it, the harness sets 1): what the enemies decide, where a blow lands, how
// a prop breaks. crand / crandi / cpick / cchance draw from Math.random, for what is only seen or heard (sparks, rain, the HUD,
// sound), which also shares Math.random with three.js (four draws for every new 3D object's id). One stream used to feed both,
// so one extra spark, a lower particle setting or an object made for the first time changed every later enemy decision: no two
// runs, replays or A/Bs could match. Rule: game logic uses rand; anything drawn per rendered frame or inside FX uses crand.
const Sim = {
  s: 0x2545f491,
  seed(n) { this.s = (n >>> 0) || 1; },
  next() { let t = this.s = (this.s + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
};
const rand = (a = 0, b = 1) => a + Sim.next() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Sim.next() * arr.length)];
const chance = (p) => Sim.next() < p;
const crand = (a = 0, b = 1) => a + Math.random() * (b - a);
const crandi = (a, b) => Math.floor(crand(a, b + 1));
const cpick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const cchance = (p) => Math.random() < p;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
const wrapAngle = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
// Frame-rate independent exponential smoothing
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

// ─── Easing ──────────────────────────────────────────────────────────────────
// a 1.1 Hz heartbeat envelope, 0..1: lub at 0, dub at 0.18 s (low health pulses with it instead of strobing)
const streakGlow = (n) => 1 - Math.exp(-(n || 0) / 9); // how far a hero's streak glow has come: a hint by 3 parries, most of it by 15 (Vee's blade, Clyde's rig)
function heartbeat(t = Time.real) { const u = (t * 1.1) % 1 / 1.1, b = (x) => (x < 0 ? 0 : x < 0.08 ? x / 0.08 : Math.exp(-(x - 0.08) / 0.1)); return Math.min(1, b(u) + 0.7 * b(u - 0.18)); }
const Ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  inQuint: (t) => t * t * t * t * t,
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: (t) => Math.sin((t * Math.PI) / 2),
  inSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
  outBack: (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outBackSoft: (t) => { const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  inBack: (t) => { const c1 = 1.7, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
  outElastic: (t) => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
  // Snap: very fast arrival that settles — the "strike" curve
  snap: (t) => 1 - Math.pow(1 - t, 6),
};

// ─── Tiny value noise for shake/wobble ───────────────────────────────────────
const Noise = (() => {
  const P = new Float32Array(512);
  for (let i = 0; i < 512; i++) P[i] = Math.random() * 2 - 1;
  const n1 = (x) => {
    const i = Math.floor(x), f = x - i;
    const a = P[i & 511], b = P[(i + 1) & 511];
    const u = f * f * (3 - 2 * f);
    return a + (b - a) * u;
  };
  return { n1 };
})();

// ─── Axis-aligned rectangles ─────────────────────────────────────────────────
const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
// Segment vs circle — used by beams and fast projectiles
function segCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  const t = clamp01(((cx - x1) * dx + (cy - y1) * dy) / l2);
  const px = x1 + dx * t, py = y1 + dy * t;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r ? t : -1;
}
function rectCircle(r, cx, cy, rad) {
  const nx = clamp(cx, r.x, r.x + r.w), ny = clamp(cy, r.y, r.y + r.h);
  return (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) <= rad * rad;
}

// ─── Colours ─────────────────────────────────────────────────────────────────
const COL = {
  ink: '#0c0b12',
  ink2: '#15131d',
  bone: '#efe8d8',
  paper: '#f4efe4',
  steel: '#d9ecff',
  cyan: '#8ff4ff',
  cyanDeep: '#2fd4ff',
  red: '#ff2d4a',
  redDeep: '#b3122b',
  gold: '#ffcf5a',
  ember: '#ff7a2e',
  emberDeep: '#c4401a',
  sky0: '#07070f',
  sky1: '#1a0f22',
  sky2: '#3a1522',
};

const _rgbCache = new Map();
let _colCtx = null;
// accepts any CSS colour (hex, rgb(a), hsl(a), names) — returns [r,g,b]
function hexToRgb(h) {
  let v = _rgbCache.get(h);
  if (v) return v;
  if (h[0] === '#' && (h.length === 7 || h.length === 4)) {
    const s = h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1);
    const n = parseInt(s, 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  } else {
    if (!_colCtx) _colCtx = document.createElement('canvas').getContext('2d');
    _colCtx.fillStyle = '#000'; _colCtx.fillStyle = h;
    const f = _colCtx.fillStyle;
    if (f[0] === '#') { const n = parseInt(f.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    else { const m = f.match(/[\d.]+/g) || [0, 0, 0]; v = [+m[0], +m[1], +m[2]]; }
  }
  _rgbCache.set(h, v);
  return v;
}
function rgba(h, a) {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const r = Math.round(lerp(A[0], B[0], t)), g = Math.round(lerp(A[1], B[1], t)), bl = Math.round(lerp(A[2], B[2], t));
  return `rgb(${r},${g},${bl})`;
}
function hsl(h, s, l, a = 1) { return `hsla(${h},${s}%,${l}%,${a})`; }
// Which code this is (2026-10-12; a reviewer found the title showing a hash typed weeks before): dev/tools/news.mjs writes git's HEAD into
// NEWS.build at build time, so the id is the parent of the commit it ships in ("r312 6628cd0": the commit after 6628cd0). The title's
// foot, the F3 overlay and every saved moment show it; '?' when the game runs from a tree without news.js rebuilt.
function buildId() { const b = typeof NEWS !== 'undefined' && NEWS.build; return b ? `r${b.n} ${b.hash}` : '?'; }
