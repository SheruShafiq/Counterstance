// The sound's load in a real arcade wave (CS-050, FB-893, 2026-10-16: the user's wife on her iPhone, "when fighting a wave of 4 enemies,
// her audio was bugging and lagging so hard ... the fps was just fine, the sfx was just dying"). Plays the wave with its real AI: the hero
// closes on the nearest enemy and attacks (Vee cuts, Clyde shoots from range), every blow parried on contact (the harness's __auto). Every
// call into Sound is recorded at its game time; that exact stretch is then rendered offline with every source watched: per 100 ms, the
// voices sounding (oscillators and buffers between their start and their end), the nodes alive (a call's nodes, alive until its last
// source ends) and the nodes made; and the audio thread's cost, render time over real time, the whole run and its worst second alone.
// The held beds (the strain, the wind, the dive drone, the hum: made once on the live context, set every frame) are counted live.
//   node dev/tools/run.mjs dev/scenarios/wave-audio.js [--arg hero=vee|clyde] [--arg wave=1] [--arg sec=14] [--arg cut=0 (the leak back)] [--webkit]
const HERO = ARGS.hero || 'vee', WAVE = ARGS.wave || 1, SEC = ARGS.sec || 14;
Sound.init(); Sound.setVolume(0); if (ARGS.mix === 0) Settings.set('soundMix', false); // (--arg mix=0: the whole run without the mix, CS-050)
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
const st = Combat.stats, fight = { enemiesAtOnce: most, kills: st.kills - s0.kills, parries: st.parries - s0.parries, alive: Enemies.list.filter((e) => e.alive).length };
// the held beds and anything else left running on the live context: sounding forever once made, at gain 0 or not
const held = {}; for (const v of liveSrc.slice(live0)) if (!isFinite(v.end)) held[v.by] = (held[v.by] || 0) + 1;
const heldN = Object.values(held).reduce((a, b) => a + b, 0), amb = live0;
// the same stretch offline, once the cached sounds the fight queued are made (they render in the background, and a render timed while
// they run measures them too: 90 s for 15 s of fight, 2026-10-16)
const bakeFight = Sound.bakeStats(), tb = performance.now(); await Sound.prebake([]); const bakeWaitMs = Math.round(performance.now() - tb);
// (and after a warm-up: the first render after the fight waits on the headless page for up to 90 s, whatever it holds, live audio
// suspended or not; the next takes ~1 s. A harness thing: a live context never waits on the page)
const tw = performance.now(); await Sound._renderTimeline([[0.1, () => {}]], 0.5); const warmMs = Math.round(performance.now() - tw);
Sound.setVolume(0.8);
const wrap = (t, k, a) => [t, () => { cur = { t, k, nodes: 0, srcs: [] }; calls.push(cur); try { orig[k].apply(Sound, a); } finally { cur = null; } }];
const HOLD = new Set(Object.keys(per).filter((k) => per[k] > SEC * 20)); // the calls made every frame: the held beds' settings
const sub = ARGS.only === 'held' ? rec.filter(([, k]) => HOLD.has(k)) : ARGS.only === 'discrete' ? rec.filter(([, k]) => !HOLD.has(k)) : ARGS.only ? rec.filter(([, k]) => k === ARGS.only || HOLD.has(k) === false) : rec; // (--arg only=held|discrete|<name>: which calls the render replays)
// (--arg cut=0: the finished chains left running, as before 2026-10-16; js/audio.js retire)
if (ARGS.cut === 0) Sound._cutting(false);
const sweeps = (sec) => Array.from({ length: Math.floor(sec * 4) }, (_, i) => [0.25 * (i + 1), 'sweep']); // (guard's sweep, live every frame: here four a second)
const tl = (sec, mode) => [...sub, ...sweeps(sec)].map(([t, k, a]) => [t, !mode ? () => {} : k === 'sweep' ? () => Sound._sweep() : mode === 'watch' ? wrap(t, k, a)[1] : () => orig[k].apply(Sound, a)]); // (watch: every source counted)
Sound._mixReset(); const R = await Sound._renderTimeline(tl(SEC + 1.5, 'watch'), SEC + 1.5); const wholeMix = (({ peak, peakRank, stolen, refused, ducks }) => ({ voicesAtOnce: peak, byRank: peakRank.join('/'), gaveWay: stolen, refused, ducks }))(Sound.mixStats); // (the mix on, at the machine's own total)
const E = await Sound._renderTimeline(tl(SEC + 1.5), SEC + 1.5);
// what the wave leaves running: the same stretch with 10 s of silence after it, the silence's cost (the leak grows with every fight)
const R2 = await Sound._renderTimeline(tl(SEC + 11.5, 'play'), SEC + 11.5), E2 = await Sound._renderTimeline(tl(SEC + 11.5), SEC + 11.5);
const leftPct = +(100 * ((R2.ms - E2.ms) - (R.ms - E.ms)) / 1000 / 10).toFixed(1);
SS.start = st0; SS.stop = sp0; for (const [k, f] of wraps) proto[k] = f;
// per 100 ms: voices sounding in it, nodes alive, nodes made
const B = Math.ceil((SEC + 1.5) * 10), voices = new Array(B).fill(0), alive = new Array(B).fill(0), made = new Array(B).fill(0); let endless = 0;
for (const v of offSrc) { if (!isFinite(v.end)) { endless++; v.end = SEC + 1.5; } for (let b = Math.floor(v.t * 10); b < Math.min(B, Math.ceil(v.end * 10)); b++) voices[b]++; }
for (const c of calls) { const end = c.srcs.length ? Math.max(...c.srcs.map((v) => v.end)) : c.t; made[Math.min(B - 1, Math.floor(c.t * 10))] += c.nodes; for (let b = Math.floor(c.t * 10); b < Math.min(B, Math.ceil(end * 10)); b++) alive[b] += c.nodes; }
const peak = (a) => { let m = 0, at = 0; a.forEach((x, i) => { if (x > m) { m = x; at = i; } }); return { n: m, at: +(at / 10).toFixed(1) }; };
const pv = peak(voices), pa = peak(alive), pm = peak(made);
// the worst second alone (the discrete sounds in it; three runs): its share of real time on this machine's audio thread
const w0 = Math.max(0, pv.at - 0.5), worst = rec.filter(([t, k]) => t >= w0 && t < w0 + 1 && !HOLD.has(k)).map(([t, k, a]) => [t - w0 + 0.05, () => orig[k].apply(Sound, a)]);
let wr = 0, we = 0; for (let i = 0; i < 3; i++) { wr += (await Sound._renderTimeline(worst, 1.6)).ms; we += (await Sound._renderTimeline(worst.map(([t]) => [t, () => {}]), 1.6)).ms; }
// the mix (CS-050, 2026-10-25, Settings → Sound → The mix): the worst second again with the priorities on (at the phone's total, 24 voices,
// or --arg total=N) and off: the voices sounding at once by rank (Counter, yours, the enemies', the rest), how many gave way, the thread's share
const mix0 = Settings.get('soundMix'), tot0 = Sound._mixTotal(ARGS.total || 24);
const mixRun = async (on) => { Settings.set('soundMix', on); Sound._mixReset(); let ms = 0; for (let i = 0; i < 3; i++) ms += (await Sound._renderTimeline(worst, 1.6)).ms; const m = Sound.mixStats; return { voicesAtOnce: m.peak, byRank: m.peakRank.join('/'), gaveWay: Math.round(m.stolen / 3), refused: Math.round(m.refused / 3), ducks: Math.round((m.ducks.parry + m.ducks.counter + m.ducks.hit) / 3), worstSecondPct: +(100 * (ms - we) / 3 / 1000 / 1.6).toFixed(1) }; };
const mixOn = await mixRun(true), mixOff = await mixRun(false); Settings.set('soundMix', mix0); Sound._mixTotal(tot0);
Sound._cutting(true);
const hist = (a) => { const h = {}; for (const x of a.slice(0, SEC * 10)) { const k = x < 10 ? '<10' : x < 20 ? '10-19' : x < 30 ? '20-29' : x < 50 ? '30-49' : x < 80 ? '50-79' : '80+'; h[k] = (h[k] || 0) + 1; } return h; };
const top = Object.entries(per).filter(([k]) => !HOLD.has(k)).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${v}`).join(' · ');
return {
  hero: HERO, wave: WAVE, seconds: SEC, cut: ARGS.cut !== 0, fight, calls: rec.length, heldCalls: [...HOLD].map((k) => `${k} ${per[k]}`).join(' · '), top,
  voices: { peak: pv.n, at: pv.at, mean: +(voices.slice(0, SEC * 10).reduce((a, b) => a + b, 0) / (SEC * 10)).toFixed(1), per100ms: hist(voices), endlessOffline: endless },
  heldLive: { ambience: amb, sources: heldN, by: held }, bakes: { afterFight: bakeFight, drainMs: bakeWaitMs, end: Sound.bakeStats() }, warmMs,
  nodesAlive: { peak: pa.n, at: pa.at }, nodesMade: { total: calls.reduce((a, c) => a + c.nodes, 0), worst100ms: pm.n, at: pm.at },
  audioThread: { loadPct: +(100 * (R.ms - E.ms) / 1000 / R.seconds).toFixed(1), renderMs: Math.round(R.ms), emptyMs: Math.round(E.ms), worstSecondPct: +(100 * (wr - we) / 3 / 1000 / 1.6).toFixed(1), leftRunningPct: leftPct, notANumber: R.bad, peakDb: R.peak },
  mix: { limits: { rank: Sound.mixStats.limits.rank.join('/'), total: ARGS.total || 24 }, on: mixOn, off: mixOff, wholeRun: wholeMix },
  trace: voices.slice(0, SEC * 10).join(','),
};
