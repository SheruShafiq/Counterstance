// ─── Counterstance · the fight's music (CS-020) ──────────────────────────────────────────────────────────────────
// The user, 2026-10-16: "now lets try the combat music work and have some fun with it in playground"; the vision (FB-759, FB-871):
// "the music for battle to incredibly dynamic and switch around on per moment basis, good enough to pass evrery battle for a music
// video". Devil 1's DNA (dev/music/combat-score.mjs) as six aligned 8-bar loops and four one-shots. The music decides on its own bar
// lines (how many layers: the fight's heat); the player is never put on a beat (rule 6): their moments land on their frame.
//    heat     enemies near, what just happened (hits, parries, kills, decaying over seconds) and the streak's tier, as a level 1-6:
//             bed · +pulse · +drive · +hook · +stabs · +lead, each layer in or out over a beat at the next bar line
//    parry    the music cuts with the lights (the blackout) and comes back on a choir stab: devil 1's cut
//    Counter  the charge strips it to the bed behind a closing filter (a held breath); the strike lands the drop on its frame and
//             every loop restarts from there (the bowstring, RESEARCH "Music that waits for the player": the grid follows the player)
//    hurt     a muffle · the wave's last kill: devil 1's last chord, then the bed · death: out
// Playground only, localhost only (music/ is never deployed), never in the harness. The old pulse bed (Sound.setPulse) is quiet while it plays.
'use strict';

const FightMusic = (() => {
  const LAYERS = ['bed', 'pulse', 'drive', 'hook', 'stabs', 'lead'], SHOTS = ['stab', 'hit', 'end'], BEAT = 60 / 124, BAR = 4 * BEAT;
  const LEVEL_GAIN = (lv) => LAYERS.map((k, i) => (i === 0 ? (lv >= 4 ? 0.55 : lv >= 1 ? 1 : 0) : lv > i ? 1 : 0)); // the bed thins under the full band
  const buf = {}; let loading = null, src = {}, gain = {}, bus = null, lp = null, t0 = 0, playing = false, level = 0, heat = 0, hold = 0, gather = false, lastStab = 0, floor = 1;
  const want = () => typeof DEV_HOST !== 'undefined' && DEV_HOST && !navigator.webdriver && Game.mode === 'playground' && (Game.state === 'play' || Game.state === 'paused');
  const ctx = () => Sound.ctx;
  function load() {
    if (loading) return loading; const c = ctx();
    loading = Promise.all([...LAYERS, ...SHOTS].map((k) => fetch('music/combat/' + k + '.wav').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {})));
    return loading;
  }
  function build() {
    const c = ctx(), dest = Sound.musicIn(); if (!dest) return false;
    bus = c.createGain(); bus.gain.value = 0; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.7; bus.connect(lp); lp.connect(dest);
    for (const k of LAYERS) { gain[k] = c.createGain(); gain[k].gain.value = 0; gain[k].connect(bus); } return true;
  }
  // every layer from one instant, looping together: the grid. A Counter's strike restarts it from its own frame
  function grid(at) {
    const c = ctx(); for (const k in src) { try { src[k].stop(at); } catch (e) { /* stopped */ } } src = {}; t0 = at;
    for (const k of LAYERS) { if (!buf[k]) continue; const s = c.createBufferSource(); s.buffer = buf[k]; s.loop = true; s.connect(gain[k]); s.start(at); src[k] = s; }
  }
  const nextBar = (t) => t0 + Math.ceil((t - t0) / BAR + 1e-6) * BAR;
  function setLevel(lv, at, ramp = BEAT) { level = lv; LEVEL_GAIN(lv).forEach((g, i) => { const p = gain[LAYERS[i]].gain; p.cancelScheduledValues(at); p.setTargetAtTime(g, at, ramp / 3); }); }
  function shot(k, at, g = 1) { const b = buf[k]; if (!b || !playing) return; const c = ctx(), s = c.createBufferSource(), v = c.createGain(); s.buffer = b; v.gain.value = g; s.connect(v); v.connect(Sound.musicIn()); s.start(at); }
  function begin() {
    if (playing || !ctx() || !Sound.musicIn()) return; load().then(() => { if (playing || !want() || !buf.bed) return; if (!bus && !build()) return;
      const c = ctx(), t = c.currentTime + 0.05; playing = true; grid(t); setLevel(1, t, 0.01); bus.gain.setTargetAtTime(0.9, t, 0.6); });
  }
  function end(fade = 1.2) { if (!playing) return; playing = false; const t = ctx().currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, fade / 3); for (const k in src) { try { src[k].stop(t + fade * 2); } catch (e) { /* stopped */ } } src = {}; level = 0; }
  // ── the fight's heat, each frame; the level moves only on the music's bar lines ──
  function tick(dt) {
    if (!want()) { if (playing) end(); return; } if (!playing) { begin(); return; }
    const c = ctx(), now = c.currentTime; heat *= Math.exp(-dt / 5);
    bus.gain.setTargetAtTime(Game.state === 'paused' ? 0.3 : 0.9, now, 0.3);
    if (gather || now < hold) return;
    let near = 0; for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30) near++;
    const tier = Combat.tier || 0, lv = Math.min(6, near === 0 ? floor : Math.max(2, 2 + (heat > 1.5) + (heat > 4 || tier >= 2) + (tier >= 4 || heat > 7) + (tier >= 6 || heat > 10)));
    if (lv !== level) setLevel(lv, nextBar(now));
  }
  // ── the player's moments, on their frame ──
  const on = () => playing && bus;
  function parry(weight) {
    if (!on()) return; const c = ctx(), t = c.currentTime, out = weight === 'heavy' ? 0.62 : weight === 'medium' ? 0.48 : 0.36; heat += weight === 'heavy' ? 3 : 1.5;
    const p = bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.04, t, 0.008); p.setTargetAtTime(0.9, t + out, 0.02);  // out with the lights, back on the stab
    if (t - lastStab > 0.4) { shot('stab', t + out, weight === 'heavy' ? 1 : 0.75); lastStab = t; }
  }
  function gatherStart() { if (!on()) return; const t = ctx().currentTime; gather = true; setLevel(1, t, 0.6); lp.frequency.cancelScheduledValues(t); lp.frequency.setTargetAtTime(420, t, 0.7); }
  function gatherStop() { if (!on() || !gather) return; gather = false; const t = ctx().currentTime; lp.frequency.cancelScheduledValues(t); lp.frequency.setTargetAtTime(20000, t, 0.4); }
  function release(power) {
    if (!on()) return; const t = ctx().currentTime; gather = false; lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(20000, t);
    grid(t); setLevel(6, t, 0.01); hold = t + 2 * BAR; heat = Math.max(heat, 8); shot('hit', t, 0.9 + Math.min(0.3, (power || 0) * 0.3));
  }
  function hurt(big) { if (!on()) return; const t = ctx().currentTime, f = lp.frequency; if (gather) return; f.cancelScheduledValues(t); f.setTargetAtTime(big ? 500 : 900, t, 0.01); f.setTargetAtTime(20000, t + (big ? 0.5 : 0.25), 0.25); }
  function lastKill() { if (!on()) return; const t = ctx().currentTime; setLevel(0, t, 0.08); shot('end', t + 0.05, 0.9); hold = t + 2.6; heat = 0; setTimeout(() => { if (on()) setLevel(1, ctx().currentTime, 1.5); }, 2600); }
  // ── listening: every fight moment already calls a sound (audio.js); the music hears the same calls ──
  const wrap = (name, fn) => { const f = Sound[name]; if (typeof f !== 'function') return; Sound[name] = function (...a) { try { fn(...a); } catch (e) { /* the music never breaks a sound */ } return f.apply(this, a); }; };
  wrap('parry', (o) => parry(o && o.weight)); wrap('parryMedium', () => parry('medium')); wrap('parryHeavy', () => parry('heavy'));
  wrap('gatherStart', gatherStart); wrap('gatherStop', gatherStop); wrap('release', (o) => release(o && o.power));
  wrap('hurt', (o) => hurt(o && o.big)); wrap('lastKill', lastKill); wrap('death', () => end(1.5));
  wrap('enemyDeath', () => { heat += 1.2; }); wrap('slashHit', () => { heat += 0.25; }); wrap('enemyHit', () => { heat += 0.25; });
  { const f = Sound.tickAmbience; Sound.tickAmbience = function (dt, i) { try { tick(dt); } catch (e) { /* never the game's */ } return f.call(this, dt, i); }; }
  { const f = Sound.setPulse; Sound.setPulse = function (t, m) { return f.call(this, playing ? 0 : t, m); }; } // the old pulse bed rests while this plays
  return { get playing() { return playing; }, get level() { return level; }, get heat() { return heat; } };
})();
