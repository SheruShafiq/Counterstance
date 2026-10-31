// ─── Counterstance · the scenes' own music: the flight and the works (Day 3 00:50 to 01:40; CS-020) ─────────────────────────────────
// HQ, 2026-10-30: "place the two cues where they play". The places that are walked or ridden, not fought, each with a bed of its own on
// the fight score's grid (124 in E), so the fight score (js/fightmusic.js) can take the room on a bar line when a fight starts there:
//    flight   js/cycle.js's story (Cycle.story, while it's set), from the cut to the works' card: its sections in the ride's order, each
//             an 8-bar loop (dev/music/flight-score.mjs): the light, the taken at the kerbs, the ride (the bass walking the cell), the
//             city, each a quarter of the whole ride's distance, whatever its route (the legs ridden so far and the bike's place along
//             this one, so a new route needs nothing here: HQ, 2026-10-31); a section changes on a bar line at the same place in its phrase
//    works    js/chapter4.js's works at 01:40 (Chapter4.scene): the lo-fi bed under the talk (dev/music/works-score.mjs, 16 bars); out with
//             the place (the strip's first group is the fight score's)
// Levels (measured 2026-10-30 against the fight score's stems as the game sums them, at gain 1: its bed alone -19.7 LUFS, bed and pulse
// -15.7, level 3 -11.9, full -7.9): the flight's sections -16 (the taken -19.7), a fight's opening, never louder, so the handover rises;
// the works -20, the fight's bed alone, a bed under talk. Under the talk (Dialogue's asides and talks) each dips: the flight 6 dB, the
// works 3. Both machines play their own from their own state (the flight's legs and the bike reach the guest through cycle.js; the
// works' scene through chapter4.js), each on its own clock. The files load the first time a bed is wanted, never at boot.
// SceneMusic.test(true): the decisions alone (no sound) on the harness clock, in SceneMusic.log.
'use strict';

const SceneMusic = (() => {
  const BPM = 124, BEAT = 60 / BPM, BAR = 4 * BEAT, LAT = 0.002; // (every render starts 2 ms late: the limiter's look-ahead)
  const BEDS = {
    flight: { secs: { light: 'flight-light', taken: 'flight-taken', ride: 'flight-ride', city: 'flight-city' }, order: ['light', 'taken', 'ride', 'city'], bars: 8, duck: 0.5, amb: 0.6 },
    works: { secs: { works: 'works' }, bars: 16, duck: 0.7, amb: 0.8 },
  };
  const buf = {}, loading = {}; let dry = false, bus = null, cur = null, t0 = 0, srcs = [], out = 0, log = [];
  const ctx = () => Sound.ctx, clock = () => (dry ? Time.real : ctx().currentTime);
  const ev = (k, at, o = {}) => { if (log.length < 400) log.push({ k, at, now: clock(), ...o }); };
  // how far through the whole ride by distance: the legs ridden since the flight's first and the bike's place along this one, each leg
  // weighed by its length (by leg count the Long Streets, most of the new route's ride, held the light 17 s of 22 at 30 m/s, 2026-10-31)
  let leg0 = null, story0 = null;
  const ride = () => { if (Cycle.story !== story0) { story0 = Cycle.story; leg0 = null; } const T = Cycle.trip, R0 = T && Cycle.ROUTES[T.id]; if (!R0) return 0;
    if (leg0 == null || leg0 > T.leg) leg0 = T.leg;
    // (each leg's length from its place's own ends: a route object need not carry points)
    const len = R0.legs.map((id) => { const d = TOMBAUGH.find((q) => q.id === id); if (!d || !d.start || !d.exit) return 1; const [p, q] = Cycle.ends ? Cycle.ends(R0.place[id], d) : [d.start, d.exit]; return Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; });
    const total = len.slice(leg0).reduce((a, b) => a + b, 0) || 1;
    const a = Campaign.place === R0.legs[T.leg] ? along() : 0; // (between legs the place is still the last one: its start and exit are not this leg's)
    return Math.min(1, (len.slice(leg0, T.leg).reduce((x, y) => x + y, 0) + a * len[T.leg]) / total); };
  // (the leg's own ends: Cycle.ends where a route rides a place backward, the place's start and exit otherwise)
  const along = () => { const b = Cycle.bike, d = Campaign.def, T = Cycle.trip, R0 = T && Cycle.ROUTES[T.id]; if (!b || !d || !d.start || !d.exit) return 0;
    const [[sx, sz], [ex, ez]] = Cycle.ends && R0 ? Cycle.ends(R0.place[R0.legs[T.leg]], d) : [d.start, d.exit], L = Math.hypot(ex - sx, ez - sz) || 1;
    return Math.max(0, Math.min(1, ((b.x - sx) * (ex - sx) + (b.z - sz) * (ez - sz)) / (L * L))); };
  // what the scene wants now: [bed, section] or null
  function want() {
    if (!(dry || !navigator.webdriver) || typeof Game === 'undefined' || Game.mode !== 'campaign' || !(Game.state === 'play' || Game.state === 'paused')) return null;
    const S = typeof Cycle !== 'undefined' && Cycle.story;
    if (S && S.leg) return ['flight', BEDS.flight.order[Math.min(3, Math.floor(ride() * 4))]];
    if (typeof Chapter4 !== 'undefined' && Chapter4.scene && Campaign.place === 'works') return ['works', 'works'];
    return null;
  }
  function load(bed) {
    if (dry) return Promise.resolve(); if (loading[bed]) return loading[bed]; const c = ctx();
    return (loading[bed] = Promise.all(Object.values(BEDS[bed].secs).map((k) => fetch('music/combat/' + k + '.flac').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {}))));
  }
  // a section's loop from `at`, `off` seconds into it (the same place in its phrase)
  function play(bed, sec, at, off, tcIn = 0.01) {
    ev('section', at, { bed, sec }); if (dry) return; const k = BEDS[bed].secs[sec], b = buf[k]; if (!b) return; const c = ctx();
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, at, tcIn); s.connect(g); g.connect(bus);
    s.start(at, LAT + (off % (b.duration - LAT))); for (const o of srcs) fadeOut(o, at, BEAT / 12);
    srcs = srcs.filter((o) => o.until > clock()); srcs.push({ s, g, until: 1e9 });
  }
  function begin(bed, sec) {
    if (cur || (!dry && (!ctx() || !Sound.musicIn()))) return; const want0 = bed;
    const go = () => { const w = want(); if (cur || !w || w[0] !== want0) return; if (!dry && !buf[BEDS[bed].secs[w[1]]]) return;
      if (!dry && !bus) { bus = ctx().createGain(); bus.connect(Sound.musicIn()); } const t = clock() + 0.05; cur = { bed, sec: w[1], secAt: t }; t0 = t; out = 0;
      ev('begin', t, { bed }); if (!dry) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(1, t, 0.05); } play(bed, w[1], t, 0, 0.4); amb(BEDS[bed].amb); }; // (in on its own gain: the bus may still carry the last bed's tail)
    if (dry) go(); else load(bed).then(go); // (dry: at once, the harness's promises wait for its run to end)
  }
  // every source fades on its own gain, never the bus's: the next bed (the works after the flight) starts on the same bus at once
  function fadeOut(o, at, tc) { if (o.until <= at) return; o.g.gain.cancelScheduledValues(at); o.g.gain.setTargetAtTime(0, at, tc); try { o.s.stop(at + tc * 8); } catch (e) { /* stopped */ } o.until = at + tc * 8; }
  function end(fade = 1.2, why = 'out') {
    if (!cur) return; const t = clock(); ev('end', t, { bed: cur.bed, why }); if (cur.secAt > t) ev('cancel', cur.secAt, { bed: cur.bed, sec: cur.sec }); cur = null; out = 0; // (a change still pending never sounds)
    if (!dry) { for (const o of srcs) fadeOut(o, t, fade / 3); srcs = []; }
    if (!(typeof FightMusic !== 'undefined' && FightMusic.playing)) amb(1);
  }
  const amb = (k) => { try { if (!dry && Sound.Ambience && Sound.Ambience.under) Sound.Ambience.under(k, 1.5); } catch (e) { /* the ambience's own */ } };
  const nextBar = (now) => t0 + Math.ceil((now + 0.02 - t0) / BAR) * BAR;
  function tick() {
    const w = want(), now = clock();
    if (out && now >= out) { end(0.05, 'fight'); return; } // (faded out on its bar line for the fight)
    if (!w || (cur && cur.bed !== w[0])) { if (cur && !out) end(); if (!w) return; }
    const fight = typeof FightMusic !== 'undefined' && FightMusic.playing;
    if (!cur) { if (!fight) begin(w[0], w[1]); return; }
    if (out) return;
    // a fight starts here: out on the next bar line (the fight score's pickup comes on its own)
    if (fight) { const X = nextBar(now); out = X + 0.05; ev('yield', X, { bed: cur.bed }); if (!dry) { bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now); bus.gain.linearRampToValueAtTime(0.0001, X); } return; }
    // the flight's sections go on in the ride's order, one at a time, each at least two bars, on a bar line (a straight line at 30 m/s
    // rides the route in about 12 s, a player's ride about 34; the music follows at its own pace, never a skip; one change pending)
    const ord = BEDS[cur.bed].order, ci = ord ? ord.indexOf(cur.sec) : -1;
    if (ord && ord.indexOf(w[1]) > ci && now >= cur.secAt) { const X = Math.max(nextBar(now), cur.secAt + 2 * BAR - 0.01), at = t0 + Math.round((X - t0) / BAR) * BAR;
      cur.sec = ord[ci + 1]; cur.secAt = at; play(cur.bed, cur.sec, at, at - t0); }
    // under the talk, and paused
    const talk = typeof Dialogue !== 'undefined' && ((Dialogue.asides.length > 0 && Dialogue.asides[0].who !== 'DRONE') || !!Dialogue.cur), // (the heroes' lines, not the drone's REMAIN INDOORS every 12 s)
      g = Game.state === 'paused' ? 0.3 : talk ? BEDS[cur.bed].duck : 1;
    if (cur.g !== g) { cur.g = g; ev('duck', now, { to: g }); if (!dry) bus.gain.setTargetAtTime(g, now, 0.25); }
  }
  { const f = Sound.tickAmbience; Sound.tickAmbience = function (dt, i) { try { tick(dt); } catch (e) { /* never the game's */ } return f.call(this, dt, i); }; }
  return {
    BPM, get playing() { return !!cur; }, get bed() { return cur && cur.bed; }, get section() { return cur && cur.sec; }, get log() { return log; }, get now() { return clock(); }, get ride() { return typeof Cycle !== 'undefined' && Cycle.story ? ride() : null; },
    test(on = true) { end(0); dry = on === true; log = []; cur = null; out = 0; },
  };
})();
