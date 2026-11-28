// ─── Counterstance · the club's music (CS-035, CS-020) ───────────────────────────────────────────────────────────
// The storyboard (Chapter 1): "The party is already wild ... the music unbelievably loud"; at 00:17 "The music turns into a horror track,
// keeping the same chorus." Devil 1 as the song the club dances to (dev/music/club-score.mjs: three 16-bar loops on its grid, 124 BPM in
// E, after Devilman Crybaby's own club cue, the sabbath, transcribed first). This plays them on the club scene's own events:
//    dance    from the scene's start: one loop, the mix
//    wrong    the scene's turn (Club.turn): on the next bar line, at the same place in the bar, so the groove carries on and only goes
//             wrong; four stems, thinned as it goes on (the hook and the stabs fall away, the drone comes up, over S.wt)
//    00:17    the body landing on the counter stops the music dead on its frame (the picture's first cut); the lights going out (S.dark,
//             the second) start the horror loop from its top with the drop on that frame (the player's moments are never put on a beat,
//             rule 6: the grid follows the picture), and it plays on in the dark until the club's fights begin: there the fight score
//             (js/fightmusic.js, devil 1's DNA too: the same song going on) comes in by its pickup and this one gives way over two seconds
// The street (the brief's row 0, agreed with the music lane 2026-11-06): ClubMusic.street(k, { mix, duck, lp }) plays the dance on the
// Long Streets before the doors, the music lane's to call by distance (k 0..1, 1 at the doors): drums and bass only by default, a gain and a
// low-pass ahead of the room's chain (0.02 + 0.5 k², 90 + 400 k³ Hz unless opts.lp), opts.duck under the walk's lines; street(null) stops
// it on the next bar line. The same sources and t0 go on into the club: the frame the club's doors part (its scene starts) the wall's
// muffle is gone, mine, and the room takes the stems (street() ignored inside). No bar sync between machines on the street (each player
// hears only their own). ClubMusic.load() fetches early; clock() and buffers() for the street's own use
// ClubMusic.songAt(t) is the song's own position for Club.songAt (the dancers' beat): the beat, its count and bar at scene time t, the
// scene's phase and the part sounding; null when it isn't playing (Club keeps its placeholder clock then).
// Beat 00:17 under ?slice=club (Track 4, 2026-11-28; dev/music/club-0017.py, every sound made there, no samples): the slice is the club
// fight alone, so this plays fight-0017.flac from the slice's first frame of play: 6 bars of dread once, the drop's hit
// (fight-0017-drop.flac) on the groove's first downbeat, then the 16-bar groove looped (loopStart/loopEnd on the one source, seamless:
// the file's loop region carries its own tails). FightMusic stands down under the slice (js/fightmusic.js). Parries and Counters dip it
// through the mix's own duck (Sound's duckMix on the music's bed); paused, it sits at 0.3. ?clubmusic=1 plays it under a webdriver too
// (the headless check: dev/sound/club-check.mjs); ClubMusic.state() reports what is loaded and playing.
// The dance (2026-11-28): the old dance.flac (club-mix.mjs) was built on TidalCycles' unlicensed Dirt-Samples kit and is replaced by
// club-0017.py's clean dance, one file; the dance-{drums,bass,stabs,hook} stems were dropped on 2026-11-23 and never came back, so the
// heat now lifts the one file's low end and the street plays it whole behind its wall's low-pass (the stem wiring is gone).
// On the live site too (music/club is served, .vercelignore; rule 15, no gates: it was localhost only until 2026-11-04 and the live club
// danced to no song), never in the harness; Settings → Sound → The club's music, on.
'use strict';

const ClubMusic = (() => {
  const BPM = 124, BEAT = 60 / BPM, BAR = 4 * BEAT, LOOP = 16 * BAR, LAT = 0.002; // every render starts 2 ms late (the limiter's look-ahead)
  // (dance-rise: one bar of roll and riser whose hit is the next bar's one)
  const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search), FORCE = typeof location !== 'undefined' && /[?&]clubmusic=1\b/.test(location.search);
  // Beat 00:17's groove (dev/music/club-0017.py writes fight-0017.json with these): the intro's 6 bars (the drop at 0:11.6), then the
  // loop's 16; the drop's one-shot at DROP (club-0017.py's DROP_GAIN)
  const F_IN = 6 * BAR, F_LOOP = 16 * BAR, FIGHT = 0.5, DROP = 0.75; // (the file at -14.1 LUFS, x0.5: a dB over the old dance's room level, -12 LUFS x ROOM)
  // the room's level (HQ, 2026-11-08: the club before 00:17 at -16 LUFS, not -10: "a packed nightclub ... the room should feel louder than a
  // fight without pinning the limiter"; at -10 a parry's ring was pressed to the limiter, 8 dB over the song), on the room's gain from the
  // doors on; the street's own curve (street()) is untouched. The music lane's trim, on loan from coop-a's file (HQ)
  // (the wrong song, from the turn to 00:17, a little under the dance: HQ's -17 for the cut against the room's -16)
  const ROOM = 0.35, WRONG = 0.7;
  // (the dance since 2026-11-23 the club mix, dev/music/club-mix.mjs: a 72-bar arrangement that builds and drops on its own, one file; its
  // layers held in memory would be some 210 MB, so the stems are no longer shipped and the heat's layering waits on them, the rise kept)
  const FILES = SLICE ? { fight: ['fight-0017'], fightDrop: ['fight-0017-drop'] } : { dance: ['dance'], rise: ['dance-rise'], wrong: ['wrong-floor', 'wrong-hook', 'wrong-stabs', 'wrong-drone'], horror: ['horror'], shot: ['drop'] };
  const buf = {}; let loading = null, bus = null, lp = null, shelf = null, rose = false, dropAt = 0, playing = false, part = null, t0 = 0, scene = null, src = {}, gain = {}, cut = false, dark = false, lastPos = 0, mode = null, stLp = null, stG = null, stK = 0, stO = null, stEnd = 0;
  const on = () => typeof Settings === 'undefined' || Settings.get('clubMusic') !== false;
  const live = () => (!navigator.webdriver || FORCE) && on() && typeof Game !== 'undefined' && (Game.state === 'play' || Game.state === 'paused');
  const want = () => !navigator.webdriver && on() && typeof Club !== 'undefined' && Club.scene && Club.active() && (Game.state === 'play' || Game.state === 'paused');
  const ctx = () => Sound.ctx, clock = () => ctx().currentTime;
  // the files' bytes, fetched once; under the slice from the script's first moment (no context is needed to fetch), so the first click or key
  // that makes the context (Sound.init) decodes what is already here and the groove starts at once, not a download later
  const bytes = {}, fetchBytes = (k) => bytes[k] || (bytes[k] = fetch('music/club/' + k + '.flac').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  if (SLICE && typeof fetch === 'function') for (const k of Object.values(FILES).flat()) fetchBytes(k);
  function load() {
    if (loading) return loading; const c = ctx(); if (!c) return Promise.resolve(); // (no context yet: nothing to decode on, and nothing cached as failed)
    loading = Promise.all(Object.values(FILES).flat().map((k) => fetchBytes(k).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {})));
    return loading;
  }
  function keys(p) { return FILES[p] || []; }
  // a part's stems from `at`, `off` seconds into the loop (the same place in the bar), each through its own gain
  function start(p, at, off = 0, g = 1) {
    const c = ctx(); for (const k of keys(p)) { if (!buf[k]) continue;
      const s = c.createBufferSource(), v = c.createGain(); s.buffer = buf[k]; s.loop = true; v.gain.value = 0; v.gain.setTargetAtTime(p === 'wrong' ? g * WRONG : g, at, 0.01); s.connect(v); v.connect(bus);
      if (p === 'fight') { s.loopStart = LAT + F_IN; s.loopEnd = LAT + F_IN + F_LOOP; } // (the intro once, the groove round and round)
      s.start(at, LAT + (off % (s.buffer.duration || LOOP))); src[k] = s; gain[k] = v; } // (each part loops at its own length: the dance's 32 bars, the others' 16)
  }
  function stop(p, at, tc = 0.01) { for (const k of keys(p)) { if (!src[k]) continue; gain[k].gain.cancelScheduledValues(at); gain[k].gain.setTargetAtTime(0, at, tc); try { src[k].stop(at + tc * 8); } catch (e) { /* stopped */ } delete src[k]; } }
  // the chain, once: the stems into bus, then the street's low-pass and gain (open in the club), the room's low-pass and shelf
  function chain() { const c = ctx(); if (bus) return; bus = c.createGain(); stLp = c.createBiquadFilter(); stLp.type = 'lowpass'; stLp.Q.value = 0.5; stLp.frequency.value = 20000; stG = c.createGain();
    lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; shelf = c.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 110; bus.connect(stLp); stLp.connect(stG); stG.connect(lp); lp.connect(shelf); shelf.connect(Sound.musicIn()); }
  function begin(S) {
    if (playing || !ctx() || !Sound.musicIn()) return;
    load().then(() => { if (playing || !want() || !buf.dance) return; chain(); mode = 'club'; stG.gain.value = ROOM; stLp.frequency.value = 20000; bus.gain.value = 0;
      const t = clock() + 0.05; playing = true; scene = S; cut = dark = false; t0 = t; part = S.phase === 'wrong' ? 'wrong' : 'dance'; start(part, t); bus.gain.setTargetAtTime(1, t, 0.4); });
  }
  function end(fade = 1.2) {
    if (!playing) return; playing = false; mode = null; stEnd = 0; const t = clock(); bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, fade / 3);
    for (const p of ['dance', 'wrong', 'horror', 'fight']) stop(p, t + fade * 2); part = null; scene = null;
  }
  // the slice: Beat 00:17 from its intro, the drop's hit on the groove's one (dropAt: the rig strobes on it, as on the dance's drop)
  function beginFight() {
    if (playing || !ctx() || !Sound.musicIn()) return;
    load().then(() => { if (playing || !live() || !buf['fight-0017']) return; chain(); mode = 'club'; stG.gain.value = FIGHT; stLp.frequency.value = 20000; bus.gain.value = 0;
      const t = clock() + 0.05; playing = true; scene = null; cut = dark = false; t0 = t; part = 'fight'; start('fight', t); bus.gain.setTargetAtTime(1, t, 0.02);
      if (buf['fight-0017-drop']) { const q = ctx().createBufferSource(), v = ctx().createGain(); q.buffer = buf['fight-0017-drop']; v.gain.value = DROP; q.connect(v); v.connect(bus); q.start(t + F_IN, LAT); }
      dropAt = t + F_IN; });
  }
  function tickSlice() {
    if (!live()) { if (playing) end(0.6); return; }
    if (!playing) { beginFight(); return; }
    bus.gain.setTargetAtTime(Game.state === 'paused' ? 0.3 : 1, clock(), 0.3);
  }
  function tick() {
    if (SLICE) return tickSlice();
    if (mode === 'street') { if (stEnd && clock() > stEnd + 0.1) { playing = false; mode = null; stEnd = 0; part = null; } if (!want()) return; } // (the street's own: playing on until street(null)'s bar line, or into the club)
    if (!want() || (scene && Club.scene !== scene)) { if (playing) end(); return; }
    const S = Club.scene; if (!playing) { if (!S.mid) begin(S); return; } // (a scene joined after 00:17 starts nothing)
    // the doors part (the club's scene starts) on a song already playing from the street: the same sources and t0 on, the wall's muffle off
    // in a frame, the room's chain from here (a stop already scheduled by street(null) lets it end and the room starts its own)
    if (mode === 'street') { if (stEnd || S.mid) { end(0.3); return; } const n = clock(); mode = 'club'; scene = S; stLp.frequency.cancelScheduledValues(n); stLp.frequency.setTargetAtTime(20000, n, 0.03); stG.gain.cancelScheduledValues(n); stG.gain.setTargetAtTime(ROOM, n, 0.03); }
    if (S.mid && typeof FightMusic !== 'undefined' && FightMusic.playing) { end(2); return; } // the club's fights: the fight score takes over (HQ, 2026-10-29)
    const now = clock(); bus.gain.setTargetAtTime(Game.state === 'paused' ? 0.3 : 1, now, 0.3);
    // the song open and loud from the door (the Storyboard: "the music unbelievably loud"; HQ, 2026-11-05: no muffle on the arrival), the low
    // end lifted as your dance nears the top (ClubDance.heat, FB-1224). The muffle is the turn's: from the first scream the song closes round
    // you as the screams climb, 20 kHz to 1.1 kHz over 14 s, whatever you do (the room taken off you); open again from 00:17 (the horror's
    // own). The mix only, never the tempo, nothing moved to a beat (rule 6)
    { const h = typeof ClubDance !== 'undefined' && !S.mid ? ClubDance.heat : null, w = S.phase === 'wrong' && !S.mid ? Math.min(1, (S.wt || 0) / 14) : 0; lp.frequency.setTargetAtTime(20000 * Math.pow(1100 / 20000, w), now, 0.6); shelf.gain.setTargetAtTime(S.phase === 'dance' && h > 0.7 ? (h - 0.7) / 0.3 * 4 : 0, now, 0.8);
      // at the top of the heat the rise a bar early and the drop on the bar line (dropAt: the rig strobes on it). (The heat's layers were
      // the dance's stems, gone with the 72-bar mix: the one file plays whole, its low end lifted by the shelf above.)
      if (part === 'dance' && src.dance) { const hh = h === null ? 1 : h;
        if (hh >= 0.85 && !rose && buf['dance-rise']) { rose = true; const X = t0 + (Math.ceil((now + 0.05 - t0) / BAR) + 1) * BAR, q = ctx().createBufferSource(), v = ctx().createGain(); q.buffer = buf['dance-rise']; v.gain.value = 0.54; q.connect(v); v.connect(bus); q.start(X - BAR, LAT); dropAt = X; }
        else if (hh < 0.7) rose = false; } }
    if (part === 'dance' && S.phase !== 'dance') { const X = t0 + Math.ceil((now + 0.05 - t0) / BAR) * BAR; stop('dance', X, BEAT / 12); start('wrong', X, X - t0); part = 'wrong'; } // the turn, on the next bar line
    if (part === 'wrong' && !cut) { const w = S.wt || 0, g = { 'wrong-hook': Math.max(0.15, 1 - w / 14), 'wrong-stabs': Math.max(0.3, 1 - w / 20), 'wrong-drone': Math.min(1, 0.35 + w / 10) };
      for (const k in g) if (gain[k]) gain[k].gain.setTargetAtTime(g[k], now, 0.5); }
    if (S.landed && !cut) { cut = true; lastPos = now - t0; for (const p of ['dance', 'wrong']) stop(p, now, 0.006); } // the body lands: dead air
    if (S.dark && !dark) { dark = true; t0 = now; part = 'horror'; start('horror', now); const s = ctx().createBufferSource(); if (buf.drop) { s.buffer = buf.drop; s.connect(bus); s.start(now, LAT); } } // the lights go: the horror from its top
  }
  // the song's position at scene time t (the dancers' beat): the music's clock now, moved by how far t is from the scene's now
  function songAt(t) {
    if (!playing || !scene) return null; const sec = (cut && !dark ? lastPos : clock() - t0) + (t - scene.t), b = Math.max(0, sec) / BEAT;
    return { beat: b % 1, n: Math.floor(b), bar: Math.floor(b / 4), phase: scene.phase, part };
  }
  { const f = Sound.tickAmbience; Sound.tickAmbience = function (dt, i) { try { tick(dt); } catch (e) { /* never the game's */ } return f.call(this, dt, i); }; }
  // the street (above): k by distance, the music lane's; the mix, the duck and the cutoff applied now and glided
  function street(k, o) {
    if (SLICE || !on() || navigator.webdriver || !ctx() || !Sound.musicIn() || mode === 'club') return;
    stK = k > 0 ? Math.min(1, k) : 0; stO = o || null; const now = clock();
    if (!stK) { if (playing && mode === 'street' && !stEnd) { stEnd = t0 + Math.ceil((now + 0.05 - t0) / BAR) * BAR; bus.gain.setTargetAtTime(0, stEnd, 0.01); stop('dance', stEnd + 0.02); } return; }
    if (playing && mode === 'street' && !stEnd) { apply(now); return; }
    if (playing) return;
    load().then(() => { if (playing || !stK || !buf.dance || mode === 'club') return; chain(); const t = clock() + 0.05; playing = true; mode = 'street'; scene = null; cut = dark = false; t0 = t; part = 'dance'; start('dance', t); bus.gain.setTargetAtTime(1, t, 0.4); apply(t); });
  }
  function apply(now) {
    const k = stK, o = stO || {}, mix = o.mix || { drums: 1, bass: 1, stabs: 0, hook: 0 };
    // (opts.mix asked for stems that no longer exist: the one file through the wall's low-pass is its drums and bass already; a mix with
    // the stabs or the hook up opens the wall a little further)
    const open = (mix.stabs || 0) + (mix.hook || 0) > 0 ? 1.6 : 1;
    stG.gain.setTargetAtTime((0.02 + 0.5 * k * k) * (1 - Math.min(1, o.duck || 0)), now, 0.1); stLp.frequency.setTargetAtTime(o.lp || (90 + 400 * k * k * k) * open, now, 0.1);
  }
  function clockOf() { return { playing, t0, BPM, BEAT, BAR, LOOP, part }; }
  // the drop's moment on the scene's clock (the rig's strobe): true once the audio clock has passed it, once
  function dropped() { if (!dropAt || !playing || clock() < dropAt) return false; dropAt = 0; return true; }
  function state() { const f = src['fight-0017']; return { slice: SLICE, playing, part, mode, loaded: Object.keys(buf), t: playing ? +(clock() - t0).toFixed(2) : 0, loop: part === 'fight' && f ? [+f.loopStart.toFixed(3), +f.loopEnd.toFixed(3)] : null, ctx: ctx() ? ctx().state : null }; }
  return { BPM, songAt, playing: () => playing, part: () => part, dropped, load, street, clock: clockOf, buffers: () => buf, state };
})();
