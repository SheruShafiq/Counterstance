// ─── Counterstance · the fight's music (CS-020) ──────────────────────────────────────────────────────────────────
// The user, 2026-10-16: "now lets try the combat music work and have some fun with it in playground"; the vision (FB-759, FB-871):
// "the music for battle to incredibly dynamic and switch around on per moment basis, good enough to pass evrery battle for a music
// video". Devil 1's DNA (dev/music/combat-score.mjs) as six aligned 8-bar loops and one-shots. The music decides on its own bar
// lines (how many layers: the fight's heat); the player is never put on a beat (rule 6): their moments land on their frame.
// Approved the same night (FB-933: "the phased battle music is a DELIGHT ... I got goosebumps"): the heat's layers, the parry's cut,
// the Counter's bowstring are never dulled (rule 12). "It ends a bit awkwardly, the transitions in and out are not great": the doors.
//    heat     enemies near, what just happened (hits, parries, kills, decaying over seconds) and the streak's tier, as a level 1-6:
//             bed · +pulse · +drive · +hook · +stabs · +lead, each layer in or out over a beat at the next bar line
//    in       a fight begins (an enemy within 30 m): on the first bar line at least a beat away, a pickup (a riser, a snare climb)
//             lands its crash on the one, and every loop starts from the top there: devil 1's hook from its first note
//    out      no one near for HOLD seconds: on the first even bar line at least a bar away the band peels off into it (the lead and
//             the stabs on the last bar's one, the hook on its three, the drums and the bass on the line), the hook's last E rings
//             over the low E on the line, and the bed carries on. Anyone back before the line: the exit is called off, no seam
//    end      the last enemy down: the band stops on the kill's frame under E minor on a gong (the one place besides the Counter
//             where the music lands on the player's moment); the grid restarts from that frame; the bed returns two bars later
//    parry    the music cuts with the lights (the blackout) and comes back on a choir stab: devil 1's cut
//    Counter  the charge strips it to the bed behind a closing filter (a held breath); the strike lands the drop on its frame and
//             every loop restarts from there (the bowstring, RESEARCH "Music that waits for the player": the grid follows the player)
//    hurt     a muffle · death: out
// Playground only, localhost only (music/ is never deployed), never in the harness (FightMusic.test: the decisions alone, on the game's
// clock, every one logged with its bar: dev/scenarios/fight-music.js). The old pulse bed (Sound.setPulse) is quiet while it plays.
'use strict';

const FightMusic = (() => {
  const LAYERS = ['bed', 'pulse', 'drive', 'hook', 'stabs', 'lead'], SHOTS = ['stab', 'hit', 'end', 'in', 'out'], BEAT = 60 / 124, BAR = 4 * BEAT;
  const IN_PRE = 4 * BEAT, HOLD = 1.5, LAT = 0.002; // the pickup's one sits a bar into its file; calm this long before the exit is set (back before its line still calls it off); every render starts 2 ms late (the limiter's look-ahead)
  const LEVEL_GAIN = (lv) => LAYERS.map((k, i) => (i === 0 ? (lv >= 4 ? 0.55 : lv >= 1 ? 1 : 0) : lv > i ? 1 : 0)); // the bed thins under the full band
  const buf = {}; let loading = null, src = {}, gain = {}, bus = null, lp = null, t0 = 0, playing = false, level = 0, heat = 0, hold = 0, gather = false, lastStab = 0, floor = 1;
  let phase = 'calm', leaveAt = 0, calmSince = 0, endAt = 0, lastRelease = -9, inSrc = null, outSrc = null, hooked = false, dry = false, rc = null, rcT0 = 0; const log = [];
  const want = () => (dry || rc || (typeof DEV_HOST !== 'undefined' && DEV_HOST && !navigator.webdriver)) && Game.mode === 'playground' && (Game.state === 'play' || Game.state === 'paused');
  const ctx = () => rc || Sound.ctx, clock = () => (rc ? Time.real - rcT0 : dry ? Time.real : ctx().currentTime), dest = () => (rc ? rc.destination : Sound.musicIn()); // rc: an offline render of a scripted fight
  const ev = (k, at, o) => { if (log.length > 400) log.shift(); log.push({ k, at, now: clock(), bar: (at - t0) / BAR, phase, level, ...o }); };
  function load() {
    if (loading) return loading; const c = ctx();
    loading = Promise.all([...LAYERS, ...SHOTS].map((k) => fetch('music/combat/' + k + '.wav').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {})));
    return loading;
  }
  function build() {
    const c = ctx(), d = dest(); if (!d) return false;
    bus = c.createGain(); bus.gain.value = 0; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.7; bus.connect(lp); lp.connect(d);
    for (const k of LAYERS) { gain[k] = c.createGain(); gain[k].gain.value = 0; gain[k].connect(bus); } return true;
  }
  // every layer from one instant, looping together: the grid. A Counter's strike restarts it from its own frame (the old loops can
  // stop a little later, `off`, under a fade that is already closing them)
  function grid(at, why, off = at) {
    ev('grid', at, { why }); t0 = at; if (dry) return;
    const c = ctx(); for (const k in src) { try { src[k].stop(off); } catch (e) { /* stopped */ } } src = {};
    for (const k of LAYERS) { if (!buf[k]) continue; const s = c.createBufferSource(); s.buffer = buf[k]; s.loop = true; s.connect(gain[k]); s.start(at); src[k] = s; }
  }
  const nextBar = (t) => t0 + Math.ceil((t - t0) / BAR + 1e-6) * BAR;
  function fade(i, g, at, tc) { if (dry) return; const p = gain[LAYERS[i]].gain; p.cancelScheduledValues(at); p.setTargetAtTime(g, at, tc); }
  function setLevel(lv, at, ramp = BEAT, why = 'bar') { ev('level', at, { to: lv, why }); level = lv; LEVEL_GAIN(lv).forEach((g, i) => fade(i, g, at, ramp / 3)); }
  // a one-shot; `pre` seconds into its file is its own beat, put on `at` (started late if the beat is nearer than that: its tail still lands)
  function shot(k, at, g = 1, pre = 0) {
    if (!playing) return null; ev('shot', at, { shot: k }); const b = buf[k]; if (dry || !b) return null;
    const c = ctx(), s = c.createBufferSource(), v = c.createGain(), go = at - pre, late = Math.max(0, clock() - go);
    s.buffer = b; v.gain.value = g; s.connect(v); v.connect(dest()); s.start(go + late, LAT + late); return s;
  }
  const stopShot = (s) => { if (s) try { s.stop(clock()); } catch (e) { /* not started */ } return null; };
  function begin() {
    if (playing || (!dry && (!ctx() || !dest()))) return; if (!hooked) hookKills();
    if (dry) { playing = true; phase = 'calm'; grid(clock(), 'begin'); setLevel(1, clock(), 0.01, 'begin'); return; }
    load().then(() => { if (playing || !want() || !buf.bed) return; if (!bus && !build()) return;
      const t = clock() + 0.05; playing = true; phase = 'calm'; grid(t, 'begin'); setLevel(1, t, 0.01, 'begin'); bus.gain.setTargetAtTime(0.9, t, 0.6); });
  }
  function end(fade = 1.2) {
    if (!playing) return; playing = false; phase = 'calm'; leaveAt = calmSince = 0; inSrc = stopShot(inSrc); outSrc = stopShot(outSrc); level = 0; if (dry) return;
    if (!bus) return; const t = clock(); bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, fade / 3); for (const k in src) { try { src[k].stop(t + fade * 2); } catch (e) { /* stopped */ } } src = {};
  }
  // ── the doors (FB-933): in and out on the music's bar lines, the end on the kill's frame ──
  function enter(now, lv) {   // the first bar line at least a beat away: the pickup's crash on its one, every loop from the top there
    const at = nextBar(now + BEAT); outSrc = stopShot(outSrc); phase = 'fight'; leaveAt = calmSince = 0; hold = at;
    inSrc = shot('in', at, 0.8, IN_PRE); grid(at, 'in'); setLevel(lv, at, 0.02, 'in');
  }
  function leave(now) {   // the first even bar line far enough for the layers up to peel on their beats (the hook's phrases are two and four bars)
    let X = nextBar(now + (level > 4 ? BAR : 2 * BEAT)); if (Math.round((X - t0) / BAR) % 2) X += BAR; leaveAt = X; ev('leave', X, { from: level });
    for (let i = 1; i < LAYERS.length; i++) if (i < level) { const line = i >= 4 ? X - BAR : i === 3 ? X - 2 * BEAT : X; ev('peel', line, { layer: LAYERS[i] }); fade(i, 0, line - BEAT / 4, BEAT / 12); }
    fade(0, 1, X, BEAT / 3); outSrc = shot('out', X, 0.55); level = 1; // the tail under the band it closes (at 0.85 it rang 6 dB over a pulse alone)
  }
  function stay(now, lv) {   // someone came back before the line: the exit is called off, the layers back on the next bar line
    ev('stay', now, { line: leaveAt }); leaveAt = calmSince = 0; outSrc = stopShot(outSrc);
    if (!dry) for (const k of LAYERS) gain[k].gain.cancelScheduledValues(now); setLevel(lv, nextBar(now), BEAT, 'stay');
  }
  function finale() {   // the last kill: the band stops on its frame under the final chord; the kill is the new grid's one; the bed back on bar 2
    const t = clock(); phase = 'ending'; leaveAt = calmSince = 0; hold = 0; inSrc = stopShot(inSrc); outSrc = stopShot(outSrc);
    shot('end', t, t - lastRelease < 0.5 ? 1 : 1.6); ev('level', t, { to: 0, why: 'kill' }); for (let i = 0; i < LAYERS.length; i++) fade(i, 0, t, 0.012); // the chord over the band it stops (at 1.1 it came in under it); softer on a Counter's own hit
    grid(t, 'kill', t + 0.1); endAt = t + 2 * BAR; ev('level', endAt, { to: 1, why: 'bed' }); fade(0, 1, endAt, BEAT); level = 1;
  }
  // every kill comes through Game.onEnemyKilled (enemies.js); the last one alive, in a fight, is the end. Game loads after this file
  function hookKills() {
    if (typeof Game === 'undefined' || typeof Game.onEnemyKilled !== 'function') return; hooked = true; const f = Game.onEnemyKilled;
    Game.onEnemyKilled = function (...a) { const r = f.apply(this, a); try { if (playing && phase === 'fight' && !Enemies.list.some((q) => q.alive)) finale(); } catch (e) { /* the music never breaks a kill */ } return r; };
  }
  // ── the fight's heat, each frame; the level moves only on the music's bar lines ──
  function tick(dt) {
    if (!want()) { if (playing) end(); return; } if (!playing) { begin(); return; }
    const now = clock(); heat *= Math.exp(-dt / 5);
    if (!dry) bus.gain.setTargetAtTime(Game.state === 'paused' ? 0.3 : 0.9, now, 0.3);
    if (gather || now < hold) return;
    let near = 0; for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30) near++;
    const tier = Combat.tier || 0, lv = Math.min(6, near === 0 ? floor : Math.max(2, 2 + (heat > 1.5) + (heat > 4 || tier >= 2) + (tier >= 4 || heat > 7) + (tier >= 6 || heat > 10)));
    if (phase === 'fight' && leaveAt && now >= leaveAt) { phase = 'calm'; leaveAt = 0; outSrc = null; }
    if (phase === 'ending' && now >= endAt) phase = 'calm';
    if (lv >= 2) { if (phase !== 'fight') return enter(now, lv); calmSince = 0; if (leaveAt) return stay(now, lv); if (lv !== level) setLevel(lv, nextBar(now)); return; }
    if (phase !== 'fight' || leaveAt) return;
    if (!calmSince) calmSince = now; if (now - calmSince >= HOLD) leave(now);
  }
  // ── the player's moments, on their frame ──
  const on = () => playing && (bus || dry);
  function parry(weight) {
    if (!on()) return; const t = clock(), out = weight === 'heavy' ? 0.62 : weight === 'medium' ? 0.48 : 0.36; heat += weight === 'heavy' ? 3 : 1.5;
    if (!dry) { const p = bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.04, t, 0.008); p.setTargetAtTime(0.9, t + out, 0.02); }  // out with the lights, back on the stab
    if (t - lastStab > 0.4) { shot('stab', t + out, weight === 'heavy' ? 1 : 0.75); lastStab = t; }
  }
  function gatherStart() {
    if (!on()) return; const t = clock(); gather = true; if (leaveAt) { leaveAt = calmSince = 0; outSrc = stopShot(outSrc); }
    setLevel(1, t, 0.6, 'gather'); if (!dry) { lp.frequency.cancelScheduledValues(t); lp.frequency.setTargetAtTime(420, t, 0.7); }
  }
  function gatherStop() { if (!on() || !gather) return; gather = false; if (dry) return; const t = clock(); lp.frequency.cancelScheduledValues(t); lp.frequency.setTargetAtTime(20000, t, 0.4); }
  function release(power) {
    if (!on()) return; const t = clock(); gather = false; if (!dry) { lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(20000, t); }
    phase = 'fight'; leaveAt = calmSince = 0; inSrc = stopShot(inSrc); outSrc = stopShot(outSrc); lastRelease = t;
    grid(t, 'counter'); setLevel(6, t, 0.01, 'counter'); hold = t + 2 * BAR; heat = Math.max(heat, 8); shot('hit', t, 0.9 + Math.min(0.3, (power || 0) * 0.3));
  }
  function hurt(big) { if (!on() || dry) return; const t = clock(), f = lp.frequency; if (gather) return; f.cancelScheduledValues(t); f.setTargetAtTime(big ? 500 : 900, t, 0.01); f.setTargetAtTime(20000, t + (big ? 0.5 : 0.25), 0.25); }
  // ── listening: every fight moment already calls a sound (audio.js); the music hears the same calls ──
  const wrap = (name, fn) => { const f = Sound[name]; if (typeof f !== 'function') return; Sound[name] = function (...a) { try { fn(...a); } catch (e) { /* the music never breaks a sound */ } return f.apply(this, a); }; };
  wrap('parry', (o) => parry(o && o.weight)); wrap('parryMedium', () => parry('medium')); wrap('parryHeavy', () => parry('heavy'));
  wrap('gatherStart', gatherStart); wrap('gatherStop', gatherStop); wrap('release', (o) => release(o && o.power));
  wrap('hurt', (o) => hurt(o && o.big)); wrap('death', () => end(1.5));
  wrap('enemyDeath', () => { heat += 1.2; }); wrap('slashHit', () => { heat += 0.25; }); wrap('enemyHit', () => { heat += 0.25; });
  { const f = Sound.tickAmbience; Sound.tickAmbience = function (dt, i) { try { tick(dt); } catch (e) { /* never the game's */ } return f.call(this, dt, i); }; }
  { const f = Sound.setPulse; Sound.setPulse = function (t, m) { return f.call(this, playing ? 0 : t, m); }; } // the old pulse bed rests while this plays
  return {
    get playing() { return playing; }, get level() { return level; }, get heat() { return heat; }, get phase() { return phase; }, BEAT, BAR, HOLD, log,
    // the harness (dev/scenarios/fight-music.js): true, the decisions alone on Time.real, no sound; { ctx }, the same fight rendered into an
    // OfflineAudioContext from now (its time 0), to listen to; false, back to the game's own
    test(on = true) { end(0); dry = on === true; rc = (on && on.ctx) || null; rcT0 = Time.real; bus = null; gain = {}; src = {}; log.length = 0; },
    loaded: () => load(), get now() { return clock(); },
  };
})();
