// The sound load of a busy stretch of play (CS-183, the user 2026-10-02: "akimbo machine gun is the perfect example, as soon as
// too many audios play, the game lags and then the audio goes mute"). Plays a fight with the live audio context running (volume 0),
// records every call into Sound with its game time and what it cost the main thread, then renders that exact stretch offline:
// the audio thread's cost (its share of real time), the nodes made, and any sample that isn't a number.
//   node dev/tools/run.mjs dev/scenarios/akimbo-audio.js [--arg n=8] [--arg sec=5] [--arg form=thunder|release|kagura|star|none]
//   (Clyde's Counters since 2026-10-03: thunder is the Dome, release and kagura the Spree, star the Sun Gun)
//                                                       [--arg hero=clyde|vee] [--arg hp=600] [--arg fight=1 (they attack)]
const N = ARGS.n || 8, SEC = ARGS.sec || 5, HERO = ARGS.hero || 'clyde', FORM = ARGS.form || (HERO === 'clyde' ? 'thunder' : 'none');
Sound.init(); Sound.setVolume(0); // a running context, but nothing out of the speakers
if (ARGS.bake === 0) Settings.set('bakeSfx', false); else { Settings.set('bakeSfx', true); await Sound.prebake([...Sound.GUN_SOUNDS, ...Sound.FIGHT_SOUNDS]); }
const bake0 = Sound.bakeStats();
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; Player.setHero(HERO, true); place(-95, 7, 0); __run(0.4); // the camera looks down -z, at them
for (let i = 0; i < N; i++) { const e = Enemies.spawn(i % 3 ? 'ronin' : 'brute', P.x + (i - N / 2) * 1.4, P.z - (HERO === 'vee' ? 2.5 : 8) - (i % 3) * 2.5, { spawn: 'none' }); e.hp = e.maxHp = ARGS.hp || 600; if (!ARGS.fight) e.cooldown = 99; }
__run(0.3);
// count every node made, live and offline
const proto = BaseAudioContext.prototype, made = {}; let nodes = 0;
for (const k of Object.getOwnPropertyNames(proto)) if (k.startsWith('create') && typeof proto[k] === 'function') { const f = proto[k]; proto[k] = function (...a) { nodes++; made[k] = (made[k] || 0) + 1; return f.apply(this, a); }; }
// record every call made into Sound from outside
const SKIP = new Set(['init', 'now', 'guard', 'tickAmbience', 'setMuted', 'setVolume', 'setPulse', 'musicIn']);
const orig = {}, rec = [], per = {}; let gameT = 0, mainMs = 0;
for (const k of Object.keys(Sound)) { const d = Object.getOwnPropertyDescriptor(Sound, k); if (!d || typeof d.value !== 'function' || k.startsWith('_') || SKIP.has(k)) continue; orig[k] = d.value; Sound[k] = function (...a) { const name = k === 'say' ? 'say:' + a[0] : k; rec.push([gameT, k, a]); per[name] = (per[name] || 0) + 1; const t0 = performance.now(); try { return orig[k].apply(this, a); } finally { mainMs += performance.now() - t0; } }; }
const state = Sound._kit.ctx && Sound._kit.ctx.state;
let hits = 0; for (const e of Enemies.list) { const th = e.takeHit.bind(e); e.takeHit = (h) => { hits++; return th(h); }; }
if (HERO === 'clyde' && FORM !== 'none') Gun.startForm(FORM, 3);
const t0 = performance.now();
const autoFire = HERO === 'clyde' && (FORM === 'thunder' || FORM === 'star');
if (autoFire) { hold('Mouse0', true); Input.mouse.b[0] = true; }
__run(SEC, (i) => {
  gameT = i / 60;
  if (HERO === 'vee') { if (i % 9 === 0) tap('Mouse0'); if (ARGS.fight && i % 13 === 5) tap('Mouse2'); }
  else if (!autoFire && i % 10 === 0) tap('Mouse0');
  if (FORM === 'star' && i % 70 === 69) { Input.mouse.b[0] = false; hold('Mouse0', false); } else if (FORM === 'star' && i % 70 === 0) { hold('Mouse0', true); Input.mouse.b[0] = true; }
});
Input.mouse.b[0] = false; hold('Mouse0', false); const wall = performance.now() - t0;
const liveNodes = nodes; nodes = 0;
for (const k in orig) Sound[k] = orig[k];
// the same stretch, offline: what the audio thread has to do in real time
Sound.setVolume(0.8); // offline at a real level (the live run stayed silent)
const events = rec.map(([t, k, a]) => [t, () => orig[k].apply(Sound, a)]);
const r = await Sound._renderTimeline(events, SEC + 1.5);
const offNodes = nodes; nodes = 0;
const empty = await Sound._renderTimeline(rec.map(([t]) => [t, () => {}]), SEC + 1.5); // the pauses alone
const top = Object.entries(per).filter(([k]) => !/^(rushHum|slideScrape|diveDrone|lift|wind|grappleReel)$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${v}`);
return {
  ctxState: state, hits, bakeAhead: bake0, bakeAfter: Sound.bakeStats(), hero: HERO, form: FORM, enemies: N, alive: Enemies.list.filter((e) => e.alive).length, seconds: SEC,
  calls: rec.length, top: top.join(' · '),
  mainThread: { msInSound: +mainMs.toFixed(1), msPerSec: +(mainMs / SEC).toFixed(1), liveNodes, liveNodesPerSec: Math.round(liveNodes / SEC) },
  audioThread: { renderMs: +r.ms.toFixed(0), pausesMs: +empty.ms.toFixed(0), loadPct: +(100 * (r.ms - empty.ms) / 1000 / r.seconds).toFixed(1), nodesOffline: offNodes, threw: r.threw, notANumber: r.bad, peakDb: r.peak },
  nodeKinds: Object.entries(made).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k.replace('create', '')} ${v}`).join(' · '),
};
