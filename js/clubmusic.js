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
// ClubMusic.songAt(t) is the song's own position for Club.songAt (the dancers' beat): the beat, its count and bar at scene time t, the
// scene's phase and the part sounding; null when it isn't playing (Club keeps its placeholder clock then).
// Localhost only (music/ is never deployed), never in the harness; Settings → Sound → The club's music, on. The user's ears decide it.
'use strict';

const ClubMusic = (() => {
  const BPM = 124, BEAT = 60 / BPM, BAR = 4 * BEAT, LOOP = 16 * BAR, LAT = 0.002; // every render starts 2 ms late (the limiter's look-ahead)
  const FILES = { dance: ['dance'], wrong: ['wrong-floor', 'wrong-hook', 'wrong-stabs', 'wrong-drone'], horror: ['horror'], shot: ['drop'] };
  const buf = {}; let loading = null, bus = null, playing = false, part = null, t0 = 0, scene = null, src = {}, gain = {}, cut = false, dark = false, lastPos = 0;
  const on = () => typeof Settings === 'undefined' || Settings.get('clubMusic') !== false;
  const want = () => typeof DEV_HOST !== 'undefined' && DEV_HOST && !navigator.webdriver && on() && typeof Club !== 'undefined' && Club.scene && Club.active() && (Game.state === 'play' || Game.state === 'paused');
  const ctx = () => Sound.ctx, clock = () => ctx().currentTime;
  function load() {
    if (loading) return loading; const c = ctx();
    loading = Promise.all(Object.values(FILES).flat().map((k) => fetch('music/club/' + k + '.flac').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {})));
    return loading;
  }
  // a part's stems from `at`, `off` seconds into the loop (the same place in the bar), each through its own gain
  function start(p, at, off = 0, g = 1) {
    const c = ctx(); for (const k of FILES[p]) { if (!buf[k]) continue;
      const s = c.createBufferSource(), v = c.createGain(); s.buffer = buf[k]; s.loop = true; v.gain.value = 0; v.gain.setTargetAtTime(g, at, 0.01); s.connect(v); v.connect(bus);
      s.start(at, LAT + (off % LOOP)); src[k] = s; gain[k] = v; }
  }
  function stop(p, at, tc = 0.01) { for (const k of FILES[p]) { if (!src[k]) continue; gain[k].gain.cancelScheduledValues(at); gain[k].gain.setTargetAtTime(0, at, tc); try { src[k].stop(at + tc * 8); } catch (e) { /* stopped */ } delete src[k]; } }
  function begin(S) {
    if (playing || !ctx() || !Sound.musicIn()) return;
    load().then(() => { if (playing || !want() || !buf.dance) return; const c = ctx(); if (!bus) { bus = c.createGain(); bus.connect(Sound.musicIn()); } bus.gain.value = 0;
      const t = clock() + 0.05; playing = true; scene = S; cut = dark = false; t0 = t; part = S.phase === 'wrong' ? 'wrong' : 'dance'; start(part, t); bus.gain.setTargetAtTime(1, t, 0.4); });
  }
  function end(fade = 1.2) {
    if (!playing) return; playing = false; const t = clock(); bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, fade / 3);
    for (const p of ['dance', 'wrong', 'horror']) stop(p, t + fade * 2); part = null; scene = null;
  }
  function tick() {
    if (!want() || (scene && Club.scene !== scene)) { if (playing) end(); return; }
    const S = Club.scene; if (!playing) { if (!S.mid) begin(S); return; } // (a scene joined after 00:17 starts nothing)
    if (S.mid && typeof FightMusic !== 'undefined' && FightMusic.playing) { end(2); return; } // the club's fights: the fight score takes over (HQ, 2026-10-29)
    const now = clock(); bus.gain.setTargetAtTime(Game.state === 'paused' ? 0.3 : 1, now, 0.3);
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
  return { BPM, songAt, playing: () => playing, part: () => part };
})();
