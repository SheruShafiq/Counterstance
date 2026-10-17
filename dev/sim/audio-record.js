// (dev/sim/audio-serve.mjs: this records the calls only; the copy of dev/scenarios/wave-audio.js's fight it is)
// The sound's load in a real arcade wave (CS-050, FB-893, 2026-10-16: the user's wife on her iPhone, "when fighting a wave of 4 enemies,
// her audio was bugging and lagging so hard ... the fps was just fine, the sfx was just dying"). Plays the wave with its real AI: the hero
// closes on the nearest enemy and attacks (Vee cuts, Clyde shoots from range), every blow parried on contact (the harness's __auto). Every
// call into Sound is recorded at its game time; that exact stretch is then rendered offline with every source watched: per 100 ms, the
// voices sounding (oscillators and buffers between their start and their end), the nodes alive (a call's nodes, alive until its last
// source ends) and the nodes made; and the audio thread's cost, render time over real time, the whole run and its worst second alone.
// The held beds (the strain, the wind, the dive drone, the hum: made once on the live context, set every frame) are counted live.
//   node dev/tools/run.mjs dev/scenarios/wave-audio.js [--arg hero=vee|clyde] [--arg wave=1] [--arg sec=14] [--arg cut=0 (the leak back)] [--webkit]
const HERO = ARGS.hero || 'vee', WAVE = ARGS.wave || 1, SEC = ARGS.sec || 14;
Sound.init(); Sound.setVolume(0);
Settings.set('bakeSfx', ARGS.bake !== 0); if (ARGS.bake !== 0) await Sound.prebake([...Sound.GUN_SOUNDS, ...Sound.FIGHT_SOUNDS]);
// every source watched, live and offline: its start, its end (Infinity until stopped, for a loop or an oscillator), who made it
const SS = AudioScheduledSourceNode.prototype, st0 = SS.start, sp0 = SS.stop, proto = BaseAudioContext.prototype, wraps = [];
let cur = null; const liveSrc = [], offSrc = [], calls = [];
const who = () => { const l = (new Error().stack || '').split('\n').slice(3).find((s) => /js\/audio\.js/.test(s) && !/start|playTake/.test(s)) || ''; const m = l.match(/at (?:Object\.)?(\w+)/); return m ? m[1] : '?'; };
SS.start = function (when = 0, ...r) { const c = this.context, t = Math.max(c.currentTime, when || 0), v = { t, end: Infinity, live: !(c instanceof OfflineAudioContext) };
  if (this instanceof AudioBufferSourceNode && this.buffer && !this.loop) v.end = t + this.buffer.duration / Math.max(0.01, this.playbackRate.value);
  this.__v = v; if (v.live) { v.by = who(); liveSrc.push(v); } else if (cur) { offSrc.push(v); cur.srcs.push(v); } return st0.call(this, when, ...r); };
SS.stop = function (when = 0) { if (this.__v) this.__v.end = Math.min(this.__v.end, Math.max(this.context.currentTime, when || 0)); return sp0.call(this, when); };
for (const k of Object.getOwnPropertyNames(proto)) if (k.startsWith('create') && typeof proto[k] === 'function') { const f = proto[k]; wraps.push([k, f]); proto[k] = function (...a) { if (cur) cur.nodes++; return f.apply(this, a); }; }
const live0 = liveSrc.length;
Player.setHero(HERO, true); Game.start(WAVE); __run(0.2); Player.setHero(HERO, true);
// record every call made into Sound from outside, at its game time
const SKIP = new Set(['init', 'now', 'guard', 'tickAmbience', 'setMuted', 'setVolume', 'musicIn', 'uiOut', 'renderTake', 'deepPrepare', 'prebake', 'restoreMix', 'pulseClock']);
const orig = {}, rec = [], per = {}; let gameT = 0;
for (const k of Object.keys(Sound)) { const d = Object.getOwnPropertyDescriptor(Sound, k); if (!d || typeof d.value !== 'function' || k.startsWith('_') || SKIP.has(k)) continue; orig[k] = d.value; Sound[k] = function (...a) { const name = k === 'say' ? 'say:' + a[0] : k; rec.push([gameT, k, a]); per[name] = (per[name] || 0) + 1; return orig[k].apply(this, a); }; }
window.__auto = true; const s0 = { ...Combat.stats }; let most = 0, cd = 0;
const near = () => { let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - Player.x, e.z - Player.z); if (d < bd) { bd = d; b = e; } } return [b, bd]; };
__run(SEC, (i) => {
  gameT = i / 60; most = Math.max(most, Enemies.list.filter((e) => e.alive).length); cd -= 1 / 60;
  const [e, d] = near(); if (!e) { hold('KeyW', false); return; }
  Cam.yaw = Math.atan2(e.x - Player.x, e.z - Player.z) + Math.PI; // (the harness's own camera: the player's yaw is the scenario's to set)
  hold('KeyW', d > (HERO === 'vee' ? 2.2 : 7)); hold('KeyS', HERO !== 'vee' && d < 4);
  if (cd <= 0 && d < (HERO === 'vee' ? 3.5 : 16)) { Input.press('attack'); cd = HERO === 'vee' ? 0.28 : 0.2; }
});
hold('KeyW', false); hold('KeyS', false); window.__auto = false; for (const k in orig) Sound[k] = orig[k];

const safe = (v, d = 0) => v === null || typeof v !== 'object' ? (typeof v === 'function' ? null : v) : d > 3 ? null : Array.isArray(v) ? v.map((x) => safe(x, d + 1)) : Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x !== 'function' && !(x && x.isObject3D)).map(([k, x]) => [k, safe(x, d + 1)]));
return { sec: SEC, rec: rec.map(([t, k, a]) => [+t.toFixed(4), k, safe(a)]) };
