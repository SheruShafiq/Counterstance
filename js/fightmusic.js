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
//             every loop restarts from there (RESEARCH "Music that waits for the player": the grid follows the player). Since 2026-10-24
//             the bowstring (below): the withheld string climbs through the charge and lands on the hand's own frame (Settings → Sound)
//    hurt     a muffle · death: out
//    Hal      Day 2's 18:17 (HQ, 2026-10-29; dev/music/hal-score.mjs): the story's cues place it. cue('dread') at 18:16 (the street stops: a
//             low swell into a beat of nothing), cue('turn') at 18:17 (every eye blue: the hit, the band a bar later), Hal's phases from
//             Boss.shift each a floor and a layer up (sub, top, wall), cue('console') on the punch through Clyde's console (the story's
//             frame, after the third phase begins) cut dead for half a beat and slammed back on its hit, the top opening with it, cue('letgo') when his eyes are brown (the band out, the cello resolving the cell). Campaign too, for that fight only
//    story    the campaign's fights (HQ, 2026-10-29, after the playthrough: "after the montage the campaign's fights have no music"): every
//             fight its scene doesn't score (the club's dance to 00:17 is js/clubmusic.js's; Hal's dread is the story's cue) gets the score:
//             in by the pickup when an enemy comes within 30 m, out by the tail or the last kill's chord, and then gone, not the bed: the
//             place's ambience takes over again (ducked under the band while it plays: Sound.Ambience.under, audio.js). A chain of waves
//             (HQ, 2026-10-29, FB-1110: "the chord ends a fight; a step is only a pause in one"): while Campaign.more() says another wave is
//             coming, a wave's last kill drops the band to the bed on the next bar line and holds it (the next wave lifts it); the chord,
//             the band gone and the ambience back only on the chain's last kill. Campaign.more() (campaign.js): its queue, or a scene's
//             own Campaign.moreWaves (the club's tutorials feed it), the host's answer on the guest
//    roof     Day 3 00:17 (js/roof.js; HQ, 2026-10-29, FB-1146; dev/music/roof-score.mjs), the scene's own moments, hooked on Rooftop's
//             methods (both machines: the host's calls, the guest's from the host's messages): the floor gives way (the band under with it,
//             the bed alone and low-passed, a boom and a slowing heartbeat while he hangs), the haul (the band back from its top on that
//             frame, a level up, the Counter's hit), the clip (the band and the ambience gone: the romance's resolved cell alone, looped,
//             her body's parries ringing in the silence) until the oath's end (the band back at full on a hit), Noor down (a tape stop, no
//             chord, one low E). Its files load with the roof, not with the fight
// The Playground, the campaign's fights and Hal's, localhost only (music/ is never deployed), never in the harness (FightMusic.test: the decisions alone, on the game's
// clock, every one logged with its bar: dev/scenarios/fight-music.js). The old pulse bed (Sound.setPulse) is quiet while it plays.
'use strict';

const FightMusic = (() => {
  const LAYERS = ['bed', 'pulse', 'drive', 'hook', 'stabs', 'lead'], SHOTS = ['stab', 'hit', 'end', 'in', 'out', 'hal-dread', 'hal-turn', 'hal-console', 'hal-letgo'], HALL = ['hal-sub', 'hal-top', 'hal-wall'], BEAT = 60 / 124, BAR = 4 * BEAT;
  const IN_PRE = 4 * BEAT, HOLD = 1.5, LAT = 0.002; // the pickup's one sits a bar into its file; calm this long before the exit is set (back before its line still calls it off); every render starts 2 ms late (the limiter's look-ahead)
  const LEVEL_GAIN = (lv) => LAYERS.map((k, i) => (i === 0 ? (lv >= 4 ? 0.55 : lv >= 1 ? 1 : 0) : lv > i ? 1 : 0)); // the bed thins under the full band
  const buf = {}; let loading = null, src = {}, gain = {}, bus = null, lp = null, t0 = 0, playing = false, level = 0, heat = 0, hold = 0, gather = false, lastStab = 0, floor = 1;
  let story = null; const HAL_FLOOR = [3, 4, 5, 6], HAL_CONSOLE = 2; // (Hal's fight: { place, stage: 'dread'|'fight'|'done', ph, console }; each phase's floor; the phase the console breaks in, its floor)
  let solo = false; let phase = 'calm', leaveAt = 0, calmSince = 0, endAt = 0, lastRelease = -9, inSrc = null, outSrc = null, hooked = false, dry = false, rc = null, rcT0 = 0; const log = [];
  // ── the bowstring (CS-020's Done-when; RESEARCH "Music that waits for the player"; built 2026-10-24 on HQ's brief): the one voice the fight
  // never plays until a Counter's gather begins. A Shepard-Risset glide in the fight's key: six sawtooth partials an octave apart from E1, each
  // climbing a steady 4.8 semitones a second over the six octaves under a raised-cosine window (silent at E1 and at E7, full at E4), so the
  // pitch rises for as long as E is held and never arrives; the bow's tension with it (the vibrato quickens and deepens, the two reeds of each
  // partial drift apart, the tone opens, the level swells to its cap) and the band under it ducks a little. The hand lets go (Game.startCounter:
  // the input's own frame, never a bar line): every partial lands on the nearest E inside 12 ms with the string's own pluck, and on that same frame
  // the band drops from its top with every loop and door re-phased from it (today's strike, moved from the blow to the hand: a Counter's blow comes
  // 0.3 to 1.8 s after the hand and Clyde's, the Kagura's, the Thunder's and the Star's never called Sound.release, so only Vee's Release ever
  // dropped the band; the blow keeps its own sound, whose hush cuts the music for 0.16 s on its frame). A gather broken or abandoned (Sound.gatherStop
  // with no Counter) falls: an octave and more in 0.4 s under a closing tone. Co-op: the partner's gather (Partner.state; their 'ctr' word for the
  // Counter, since Clyde's never reads 'release') is a second voice a fifth up, two at once allowed, each landing or falling as its own hand did;
  // their landing takes the grid only outside my own Counter's two bars. Settings → Sound → The bowstring, on (localhost, where the fight's music
  // is); off: today's gather, the breath alone, the drop on Vee's blow.
  const BOW = { f0: 41.2034, N: 6, T: 2.5, peak: 0.33, swell: 0.5, duck: 0.66 }; // E1 · the octaves · seconds per octave · the voice's level (0.33, HQ 2026-10-25: at 0.5 a long hold was as loud as the full band; the breath stays a breath), its swell's time constant · the band under a drawn hand
  const bell = (p) => 0.5 - 0.5 * Math.cos(2 * Math.PI * p / BOW.N), tgt = (a, b, tc, dt) => b + (a - b) * Math.exp(-dt / tc); // the window; where a setTargetAtTime(b) from a has got to after dt
  const voices = {}; let partnerSt = null, theirCtr = null, duckG = null, bowBus = null; const noises = new WeakMap();
  const bowOn = () => typeof Settings === 'undefined' || Settings.get('bowstring') !== false;
  const bowPos = (v, k, t) => { const p = (k + (t - v.t0) / BOW.T) % BOW.N; return BOW.N - p < 1e-4 ? 0 : p; }; // partial k's place in the window at t, in octaves over E1 (its pitch f0 · 2^p · v.k)
  // (?slice=club, 2026-11-28: the club fight slice is scored by js/clubmusic.js's Beat 00:17 groove alone; this stands down there)
  const SLICE = typeof location !== 'undefined' && /[?&]slice=club/.test(location.search);
  const want = () => !SLICE && (dry || rc || (typeof DEV_HOST !== 'undefined' && DEV_HOST && !navigator.webdriver)) && (Game.mode === 'playground' || halOn() || campaignOn()) && (Game.state === 'play' || Game.state === 'paused' || (playing && Game.state === 'cutscene'));
  // a campaign fight its scene doesn't score (the flight's legs too, entered as explored: js/scenemusic.js's bed hands over to it, 2026-10-30): not the prologue, not the club before 00:17's fights (the club's own song), not Hal's street before its turn
  const campaignOn = () => typeof Campaign !== 'undefined' && Game.mode === 'campaign' && (!Campaign.explore || (typeof Cycle !== 'undefined' && !!Cycle.story)) && !(typeof Prologue !== 'undefined' && Prologue.live) && !(Campaign.place === 'club' && Campaign.stage === 0) && !(story && story.stage === 'dread') && !(typeof StoryMusic !== 'undefined' && StoryMusic.owns()) && !(roof && roof.ph === 'done' && !roof.endAt && Campaign.place === 'roof');
  const storyFight = () => Game.mode === 'campaign' && !halOn(); // (a campaign fight: in at a fight's start, gone at its end, the ambience between)
  const nearAny = () => Enemies.list.some((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30);
  // the chain: another wave coming (campaign.js's queue, past the club's placeholder that never spawns, or a scene's own flag, forgotten
  // when the place changes); defined on Campaign here, once, so every scene and every reader asks the same thing
  let morePlace = null;
  // co-op: Campaign.more() is campaign.js's (the host's answer rides its campaignState; the guest reads it), so every scene's chain reaches the guest
  const more = () => typeof Campaign !== 'undefined' && typeof Campaign.more === 'function' && Game.mode === 'campaign' && Campaign.more();
  const amb = (k, tc) => { try { if (!dry && Sound.Ambience && Sound.Ambience.under) Sound.Ambience.under(k, tc); } catch (e) { /* the ambience's own */ } };
  const halOn = () => !!story && story.stage === 'fight' && typeof Campaign !== 'undefined' && Campaign.place === story.place;
  // the score's level (HQ, 2026-11-08: the fights at -17 LUFS, not -10.3: at -10 the master's limiter held the music all the time and a
  // parry's ring was pressed to it, 8 dB over the music; the trim gives the signature its punch back), one gain on every way out
  const TRIM = 0.2, trims = new WeakMap();
  const trimmed = (d) => { if (!d) return null; let o = trims.get(d); if (!o) { o = d.context.createGain(); o.gain.value = TRIM; o.connect(d); trims.set(d, o); } return o; };
  const ctx = () => rc || Sound.ctx, clock = () => (rc ? Time.real - rcT0 : dry ? Time.real : ctx().currentTime), dest = () => trimmed(rc ? rc.destination : Sound.musicIn()); // rc: an offline render of a scripted fight
  const ev = (k, at, o) => { if (log.length > 400) log.shift(); log.push({ k, at, now: clock(), bar: (at - t0) / BAR, phase, level, ...o }); };
  function load() {
    if (loading) return loading; const c = ctx();
    loading = Promise.all([...LAYERS, ...HALL, ...SHOTS].map((k) => fetch('music/combat/' + k + '.flac').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {})));
    return loading;
  }
  function build() {
    const c = ctx(), d = dest(); if (!d) return false;
    bus = c.createGain(); bus.gain.value = 0; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.7; duckG = c.createGain(); duckG.gain.value = 1; bus.connect(duckG); duckG.connect(lp); lp.connect(d);
    bowBus = c.createGain(); bowBus.gain.value = 1; bowBus.connect(d); // the bowstring's voices: past the band's filter (the string must be heard through the breath), dipped with it when paused
    for (const k of [...LAYERS, ...HALL]) { gain[k] = c.createGain(); gain[k].gain.value = 0; gain[k].connect(bus); } return true;
  }
  // every layer from one instant, looping together: the grid. A Counter's strike restarts it from its own frame (the old loops can
  // stop a little later, `off`, under a fade that is already closing them)
  function grid(at, why, off = at) {
    ev('grid', at, { why }); t0 = at; if (dry) return;
    const c = ctx(); for (const k in src) { try { src[k].stop(off); } catch (e) { /* stopped */ } } src = {};
    for (const k of [...LAYERS, ...HALL]) { if (!buf[k]) continue; const s = c.createBufferSource(); s.buffer = buf[k]; s.loop = true; s.connect(gain[k]); s.start(at); src[k] = s; }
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
    if (dry) { playing = true; phase = 'calm'; grid(clock(), 'begin'); setLevel(1, clock(), 0.01, 'begin'); if (Game.mode === 'campaign') ev('amb', clock(), { to: 0.35 }); return; }
    load().then(() => { if (playing || !want() || !buf.bed) return; if (!bus && !build()) return;
      const t = clock() + 0.05; playing = true; phase = 'calm'; grid(t, 'begin'); setLevel(1, t, 0.01, 'begin'); bus.gain.setTargetAtTime(0.9, t, 0.6); if (Game.mode === 'campaign') amb(0.35, 0.8); });
  }
  function end(fade = 1.2) {
    if (!playing) return; playing = false; ev('end', clock(), { fade }); if (Game.mode === 'campaign') { amb(1, 1.5); if (dry) ev('amb', clock(), { to: 1 }); } phase = 'calm'; leaveAt = calmSince = 0; inSrc = stopShot(inSrc); outSrc = stopShot(outSrc); level = 0; bowStop(fade); if (dry) return;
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
    grid(t, 'kill', t + 0.1); endAt = t + 2 * BAR; if (storyFight()) { level = 0; return; } ev('level', endAt, { to: 1, why: 'bed' }); fade(0, 1, endAt, BEAT); level = 1; // (a campaign fight: the chord the last thing, no bed after it)
  }
  function rest() { // a wave down with another coming: no chord, the band to the bed on the next bar line, held (the next wave's pickup lifts it)
    const t = clock(), at = nextBar(t); phase = 'calm'; leaveAt = calmSince = 0; hold = 0; outSrc = stopShot(outSrc); setLevel(1, at, BEAT / 2, 'chain');
  }
  // every kill comes through Game.onEnemyKilled (enemies.js); the last one alive, in a fight, is the end. Game loads after this file
  function hookKills() {
    if (typeof Game === 'undefined' || typeof Game.onEnemyKilled !== 'function') return; hooked = true; const f = Game.onEnemyKilled;
    Game.onEnemyKilled = function (...a) { const r = f.apply(this, a); try { if (playing && phase === 'fight' && !halOn() && !(roof && roof.ph !== 'fight') && !Enemies.list.some((q) => q.alive)) { if (storyFight() && more()) rest(); else finale(); } } catch (e) { /* the music never breaks a kill */ } return r; };
    // and the Counter's start (counters.js), every form's and every hero's: the hand let go on this frame, so the bowstring lands before anything else runs
    const g = Game.startCounter; if (typeof g === 'function') Game.startCounter = function (...a) { try { bowLand('me', clock()); } catch (e) { /* the music never breaks a Counter */ } return g.apply(this, a); };
  }
  // ── the fight's heat, each frame; the level moves only on the music's bar lines ──
  function tick(dt) {
    if (story && typeof Campaign !== 'undefined' && Campaign.place !== story.place) story = null; // (Hal's fight left behind)
    if (typeof Campaign !== 'undefined' && Campaign.place === 'roof') { if (!roof) { roof = { ph: 'fight', lv0: 0, fall: null, oath: null, endAt: 0 }; loadRoof(); } hookRoof(); } else if (roof) roofOff(); // (the roof's state and files, with the roof)
    if (typeof Campaign !== 'undefined' && morePlace !== Campaign.place) { morePlace = Campaign.place; Campaign.moreWaves = Campaign.moreHost = false; } // (a scene's chain flag forgotten with its place)
    if (!want()) { if (playing) end(); return; } if (!playing) { if (storyFight() && !nearAny()) return; begin(); return; }
    const now = clock(); heat *= Math.exp(-dt / 5);
    roofTick(now); if (roofHeld()) return; // (the hang, the oath: the roof's moments hold the band where they put it)
    // the flight (Cycle.story, entered as explored): the fight score only while a fight is near; calm there, the scene's own bed has the room (js/scenemusic.js)
    if (phase === 'calm' && typeof Cycle !== 'undefined' && Cycle.story && !nearAny()) return end(BAR);
    if (!dry) { bus.gain.setTargetAtTime(solo ? 0 : Game.state === 'paused' ? 0.3 : 0.9, now, 0.3); bowBus.gain.setTargetAtTime(Game.state === 'paused' ? 0.3 : 1, now, 0.3); }
    if (bowOn()) bowTick(now);
    if (gather || now < hold) return;
    let near = 0; for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30) near++;
    const tier = Combat.tier || 0, lv = Math.max(halOn() ? HAL_FLOOR[Math.max(0, story.ph)] : 0, Math.min(6, near === 0 ? floor : Math.max(2, 2 + (heat > 1.5) + (heat > 4 || tier >= 2) + (tier >= 4 || heat > 7) + (tier >= 6 || heat > 10)))); // (Hal's fight: never under its phase's floor, never leaving)
    if (phase === 'fight' && leaveAt && now >= leaveAt) { phase = 'calm'; leaveAt = 0; outSrc = null; if (storyFight() && !more()) return end(BAR); } // (a campaign fight: the band peeled into the tail's line and gone there, not the bed: the ambience back)
    if (phase === 'ending' && now >= endAt) { phase = 'calm'; if (storyFight()) return end(BAR); } // (and after the last kill's chord, two bars)
    if (lv >= 2) { if (phase !== 'fight') return enter(now, lv); calmSince = 0; if (leaveAt) return stay(now, lv); if (lv !== level) setLevel(lv, nextBar(now)); return; }
    if (phase !== 'fight' || leaveAt || halOn()) return;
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
    if (bowOn()) bowStart('me', t);
  }
  function gatherStop() { if (!on() || !gather) return; gather = false; const t = clock(); bowFall('me', t); if (dry) return; lp.frequency.cancelScheduledValues(t); lp.frequency.setTargetAtTime(20000, t, 0.4); }
  function release(power) { // Sound.release: Vee's Release landing its blow (the due). With the bowstring on, the hand's frame landed this Counter already
    if (!on()) return; const t = clock(); if (bowOn() && t - lastRelease < 3) return; gather = false; land(t, power || 0, true);
  }
  function land(t, power, mine) { // the downbeat: the breath ends, the band drops from its top, every loop and every door re-phased from this frame
    if (!dry) { lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(20000, t); }
    if (!mine && (t < hold || gather)) return; // a partner's hand inside my own gather or my Counter's two bars: their string lands, the breath and the grid stay mine
    phase = 'fight'; leaveAt = calmSince = 0; inSrc = stopShot(inSrc); outSrc = stopShot(outSrc); lastRelease = t;
    grid(t, 'counter'); setLevel(6, t, 0.01, 'counter'); hold = t + 2 * BAR; heat = Math.max(heat, 8); shot('hit', t, 0.9 + Math.min(0.3, power * 0.3));
  }
  function hurt(big) { if (!on() || dry) return; const t = clock(), f = lp.frequency; if (gather) return; f.cancelScheduledValues(t); f.setTargetAtTime(big ? 500 : 900, t, 0.01); f.setTargetAtTime(20000, t + (big ? 0.5 : 0.25), 0.25); }
  // ── the bowstring's voice: one per drawn hand ('me', 'partner'), the partner's a fifth up ──
  // The sweep is fed a hair ahead, frame by frame, in 25 ms steps (not one long curve): a landing's cancelScheduledValues(t) must find only
  // the future to cancel (an offline render runs the whole timeline at once, and a curve in progress is cancelled whole, silencing the build).
  function bowFeed(v, now) { // each partial's pitch (exponential: a steady 4.8 semitones a second) and window gain, scheduled to 120 ms past now
    const to = now + 0.12; for (let k = 0; k < BOW.N; k++) {
      for (let ts = v.sched[k]; ts < to; ts += 0.025) {
        const p = bowPos(v, k, ts), f = BOW.f0 * v.k * 2 ** p, g = 0.5 * bell(p), wrap = ts > v.sched[k] && p < v.pos[k];
        for (const q of v.fq[k]) { if (wrap || ts === v.t0) q.setValueAtTime(f, ts); else q.exponentialRampToValueAtTime(f, ts); }
        const pg = v.pg[k].gain; if (wrap || ts === v.t0) pg.setValueAtTime(g, ts); else pg.linearRampToValueAtTime(g, ts); v.pos[k] = p; v.sched[k] = ts + 0.025;
      }
    }
  }
  function bowStart(who, t, fifth = false) {
    if (voices[who]) bowEnd(who, Math.max(t, voices[who].endAt || 0));
    const v = voices[who] = { who, t0: t, k: fifth ? 1.5 : 1, live: true, endAt: 0, osc: [], fq: [], pg: [], sched: [], pos: [] };
    ev('bow', t, { bow: 'draw', who }); if (dry) return v;
    const c = ctx();
    v.lp = c.createBiquadFilter(); v.lp.type = 'lowpass'; v.lp.Q.value = 0.8; v.lp.frequency.setValueAtTime(700, t); v.lp.frequency.setTargetAtTime(2600, t, 2.5); // the bow's pressure: the tone opens over the hold
    v.hp = c.createBiquadFilter(); v.hp.type = 'highpass'; v.hp.frequency.value = 70;
    v.g = c.createGain(); v.g.gain.setValueAtTime(0.0001, t); v.g.gain.setTargetAtTime(BOW.peak, t, BOW.swell); // the swell, to its cap and no further
    v.lp.connect(v.hp); v.hp.connect(v.g); v.g.connect(bowBus);
    v.vib = c.createOscillator(); v.vib.frequency.setValueAtTime(4.4, t); v.vib.frequency.setTargetAtTime(6.6, t, 3); v.vg = c.createGain(); v.vg.gain.setValueAtTime(0, t); v.vg.gain.setTargetAtTime(16, t, 2.5); v.vib.connect(v.vg); // the vibrato quickens and deepens (cents)
    for (let k = 0; k < BOW.N; k++) {
      const pg = c.createGain(); pg.gain.value = 0; pg.connect(v.lp); v.pg.push(pg); v.fq.push([]); v.sched.push(t); v.pos.push(0);
      for (const sgn of [-1, 1]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.setValueAtTime(sgn * 3, t); o.detune.setTargetAtTime(sgn * 9, t, 3); v.vg.connect(o.detune); o.connect(pg); o.start(t); v.osc.push(o); v.fq[k].push(o.frequency); } // two reeds a few cents apart, drifting wider: the strain
    }
    bowFeed(v, t); v.vib.start(t); v.osc.push(v.vib); duckG.gain.setTargetAtTime(BOW.duck, t, 0.5); return v;
  }
  function bowResolve(who, t) { // the hand let go: the string lands on E, on this frame
    const v = voices[who]; if (!v || !v.live) return; v.live = false; v.endAt = t + 1.8; const held = t - v.t0; ev('bow', t, { bow: 'land', who, held: +held.toFixed(3) });
    if (dry) { delete voices[who]; return; }
    const lv = tgt(0.0001, BOW.peak, BOW.swell, held);
    for (let k = 0; k < BOW.N; k++) { const p = bowPos(v, k, t), fE = BOW.f0 * v.k * 2 ** Math.round(p); for (const q of v.fq[k]) { q.cancelScheduledValues(t); q.setValueAtTime(BOW.f0 * v.k * 2 ** p, t); q.exponentialRampToValueAtTime(fE, t + 0.012); } const g = v.pg[k].gain; g.cancelScheduledValues(t); g.setValueAtTime(0.5 * bell(p), t); } // every partial onto the nearest E in half a film frame
    v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(lv, t); v.g.gain.linearRampToValueAtTime(Math.max(lv * 1.4, BOW.peak * 0.8), t + 0.015); v.g.gain.setTargetAtTime(0.0001, t + 0.1, 0.32); // the bite, then it rings out under the web
    v.lp.frequency.cancelScheduledValues(t); v.lp.frequency.setValueAtTime(tgt(700, 2600, 2.5, held), t); v.lp.frequency.setTargetAtTime(4500, t, 0.01); // bright as it lands
    v.vg.gain.cancelScheduledValues(t); v.vg.gain.setValueAtTime(tgt(0, 16, 2.5, held), t); v.vg.gain.linearRampToValueAtTime(0, t + 0.04); // landed: dead steady
    pluck(t, v.k); bowEnd(who, v.endAt);
  }
  function bowLand(who, t) { // a hand let go: its string lands, and the band's downbeat with it (the fight's grid cut to the action)
    const v = voices[who]; if (!v || !v.live) return; bowResolve(who, t); if (!on()) return;
    const w = who === 'me' ? Combat.debt : (typeof Partner !== 'undefined' && Partner.net && Partner.net.w) || 0; if (who === 'me') gather = false; land(t, w / 8, who === 'me');
  }
  function bowFall(who, t) { // the gather broken or abandoned: it falls, and is gone
    const v = voices[who]; if (!v || !v.live) return; v.live = false; v.endAt = t + 0.7; const held = t - v.t0; ev('bow', t, { bow: 'fall', who, held: +held.toFixed(3) });
    if (dry) { delete voices[who]; return; }
    for (let k = 0; k < BOW.N; k++) { const p = bowPos(v, k, t), f = BOW.f0 * v.k * 2 ** p; for (const q of v.fq[k]) { q.cancelScheduledValues(t); q.setValueAtTime(f, t); q.exponentialRampToValueAtTime(f / 2.5, t + 0.4); } const g = v.pg[k].gain; g.cancelScheduledValues(t); g.setValueAtTime(0.5 * bell(p), t); }
    v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(Math.max(0.0001, tgt(0.0001, BOW.peak, BOW.swell, held)), t); v.g.gain.setTargetAtTime(0.0001, t, 0.1);
    v.lp.frequency.cancelScheduledValues(t); v.lp.frequency.setValueAtTime(tgt(700, 2600, 2.5, held), t); v.lp.frequency.setTargetAtTime(220, t, 0.12);
    bowEnd(who, v.endAt);
  }
  function bowEnd(who, at) { // the voice's oscillators stop (nothing left running: the leak's lesson, CS-050); the band back up once no hand is drawn
    const v = voices[who]; if (!v) return; delete voices[who]; if (dry) return;
    for (const o of v.osc) try { o.stop(at); } catch (e) { /* stopped */ }
    if (duckG && !Object.values(voices).some((q) => q.live)) duckG.gain.setTargetAtTime(1, Math.min(at, clock()), 0.25);
  }
  function bowStop(fade = 0.3) { if (dry) { for (const w in voices) delete voices[w]; return; } const t = clock(); for (const w in voices) { const v = voices[w]; if (v.live) { v.live = false; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0.0001, t, fade / 3); } bowEnd(w, Math.max(v.endAt, t + fade * 2)); } } // the music's own end takes the voices with it
  function bowTick(now) { // the partner's hand (co-op: their state, their 'ctr' word), and the live voices' sweeps fed ahead
    if (typeof Partner !== 'undefined') {
      const ps = Partner.here ? Partner.state : null, ctr = typeof Net !== 'undefined' ? Net.theirCtrAt : null;
      if (ctr !== theirCtr) { if (theirCtr !== null) bowLand('partner', now); theirCtr = ctr; } // their Counter began (net.js 'ctr', sent on their startCounter): their string lands
      if (ps !== partnerSt) { if (ps === 'gather') { if (on()) bowStart('partner', now, true); } else if (partnerSt === 'gather') (ps === 'release' ? bowLand : bowFall)('partner', now); partnerSt = ps; }
    }
    if (!dry) for (const w in voices) { const v = voices[w]; if (v.live) bowFeed(v, now); }
  }
  function pluck(t, k) { // the string itself as it lands: the snap (a burst of bowed noise), the struck string (E2, its partials a shade sharp as steel's are), the body's sub
    const c = ctx(), g = c.createGain(); g.gain.value = 1; g.connect(bowBus);
    let nb = noises.get(c); if (!nb) { nb = c.createBuffer(1, Math.round(c.sampleRate * 0.25), c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = crand(-1, 1); noises.set(c, nb); }
    const n = c.createBufferSource(); n.buffer = nb; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200 * k; bp.Q.value = 1.1; const ng = c.createGain();
    ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.55, t + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); n.connect(bp); bp.connect(ng); ng.connect(g); n.start(t); n.stop(t + 0.12);
    for (const [r, a, dec] of [[1, 0.42, 1.1], [2.01, 0.24, 0.7], [3.02, 0.13, 0.5], [4.9, 0.05, 0.3]]) { const o = c.createOscillator(); o.frequency.value = 2 * BOW.f0 * k * r; const og = c.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(a, t + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(og); og.connect(g); o.start(t); o.stop(t + dec + 0.02); }
    const s = c.createOscillator(); s.frequency.setValueAtTime(1.4 * BOW.f0 * k, t); s.frequency.exponentialRampToValueAtTime(BOW.f0 * k, t + 0.25); const sg = c.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.4, t + 0.006); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); s.connect(sg); sg.connect(g); s.start(t); s.stop(t + 0.5);
  }
  // ── the roof (Day 3 00:17): its moments, on its own calls ──
  let roof = null, roofLoad = null; const ROOF = ['roof-fall', 'roof-oath', 'roof-down'], roofHooked = {};
  const roofHeld = () => !!roof && (roof.ph === 'hang' || roof.ph === 'oath' || (roof.ph === 'done' && !!roof.endAt)); // (and the tape stop: nothing decided while the band dies)
  function loadRoof() { if (dry || roofLoad || !ctx()) return; const c = ctx(); roofLoad = Promise.all(ROOF.map((k) => fetch('music/combat/' + k + '.flac').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[k] = d; }).catch(() => {}))); }
  function roofOff() { if (roof && roof.oath) roof.oath = stopShot(roof.oath); roof = null; }
  function roofLoop(k, at, g) { ev('cue', at, { shot: k }); const b = buf[k]; if (dry || !b) return null; const c = ctx(), s = c.createBufferSource(), v = c.createGain(); s.buffer = b; s.loop = true; v.gain.value = 0; v.gain.setTargetAtTime(g, at, 0.4); s.connect(v); v.connect(dest()); s.start(at, LAT); s.v = v; return s; }
  function roofCue(k) { try { roofCue1(k); } catch (e) { console.error(e); } } // (the roof's beats: the music never breaks one)
  function roofCue1(k) {
    if (!roof || !playing) return; const t = clock();
    if (k === 'fall' && roof.ph === 'fight') { roof.ph = 'hang'; roof.lv0 = level; for (let i = 1; i < LAYERS.length; i++) fade(i, 0, t, 0.01); fade(0, 1, t, 0.01); HALL.forEach((h) => { if (!dry && gain[h]) { gain[h].gain.cancelScheduledValues(t); gain[h].gain.setTargetAtTime(0, t, 0.01); } });
      if (!dry) { lp.frequency.cancelScheduledValues(t); lp.frequency.setTargetAtTime(400, t, 0.02); } ev('level', t, { to: 1, why: 'fall' }); roof.fall = play1('roof-fall', t, 1); return; }
    if (k === 'haul' && roof.ph === 'hang') { roof.ph = 'fight'; roof.fall = stopShot(roof.fall); if (!dry) { lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(20000, t); }
      ev('cue', t, { shot: 'roof-haul' }); grid(t, 'haul'); setLevel(Math.min(6, Math.max(2, roof.lv0) + 1), t, 0.01, 'haul'); shot('hit', t, 1); hold = t + 2 * BAR; return; }
    if (k === 'oath' && roof.ph !== 'oath' && roof.ph !== 'done') { roof.ph = 'oath'; roof.fall = stopShot(roof.fall); if (!dry) { const p = bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.0001, t, 0.006); lp.frequency.cancelScheduledValues(t); lp.frequency.setValueAtTime(20000, t); }
      ev('level', t, { to: 0, why: 'oath' }); amb(0, 0.05); if (dry) ev('amb', t, { to: 0 }); roof.oath = roofLoop('roof-oath', t, 1); return; } // (the band and the place gone: her body's parries in their own steel)
    if (k === 'oathEnd' && roof.ph === 'oath') { roof.ph = 'fight'; const o = roof.oath; roof.oath = null; if (o && o.v) { o.v.gain.cancelScheduledValues(t); o.v.gain.setTargetAtTime(0, t, 0.35); try { o.stop(t + 2.5); } catch (e) { /* stopped */ } }
      if (!dry) { const p = bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.9, t, 0.004); } ev('cue', t, { shot: 'roof-oath-end' }); amb(0.35, 0.6); if (dry) ev('amb', t, { to: 0.35 }); grid(t, 'oathEnd'); setLevel(6, t, 0.01, 'oathEnd'); shot('hit', t, 1.1); hold = t + 2 * BAR; return; }
    if (k === 'down' && roof.ph !== 'done') { roof.ph = 'done'; roof.fall = stopShot(roof.fall); const o = roof.oath; roof.oath = null; if (o) stopShot(o); ev('cue', t, { shot: 'roof-tapestop' }); ev('level', t + 1.2, { to: 0, why: 'tapestop' });
      if (!dry) { for (const kk in src) { const r = src[kk].playbackRate; r.cancelScheduledValues(t); r.setValueAtTime(1, t); r.exponentialRampToValueAtTime(0.04, t + 1.2); } const p = bus.gain; p.cancelScheduledValues(t); p.setValueAtTime(Math.max(0.0001, p.value), t); p.linearRampToValueAtTime(0.0001, t + 1.25); } // (the drones' power dying: every loop slowing to nothing)
      play1('roof-down', t + 1.2, 1); roof.endAt = t + 1.3; }
  }
  function roofTick(now) { if (roof && roof.endAt && now >= roof.endAt) { roof.endAt = 0; end(0.05); } }
  // the hooks, each wrapped once when it exists (roof.js loads after this file; Rooftop.oathEnd comes with the oath's end)
  function hookRoof() {
    if (typeof Rooftop === 'undefined') return; const R = Rooftop;
    // each fires only when its call changed the scene (a beat that already happened, called again, is no cue: the game's own clip can come first)
    const wrapR = (name, was, after) => { if (roofHooked[name] || typeof R[name] !== 'function') return; roofHooked[name] = true; const f0 = R[name];
      R[name] = function (...a) { let w; try { w = was(...a); } catch (e) { w = null; } const r = f0.apply(this, a); try { after(w, ...a); } catch (e) { /* never the scene's */ } return r; }; R[name].fm = true; };
    const F = () => (R.scene && R.scene.f) || {};
    wrapR('giveWay', () => !!F().hang, (w) => { if (!w && F().hang) roofCue('fall'); });
    wrapR('haul', () => !!F().hang, (w) => { if (w && !F().hang) roofCue('haul'); });
    wrapR('clip', () => !!F().clipped, (w) => { if (!w && F().clipped) roofCue('oath'); });
    wrapR('oathEnd', () => !!F().oathDone, (w) => { if (!w && F().oathDone) roofCue('oathEnd'); });
    wrapR('noorDown', () => F().ph, (w) => { if (w !== 'done' && F().ph === 'done') roofCue('down'); });
    wrapR('net', () => ({ hang: !!F().hang, ph: F().ph }), (w, m) => { if (!m || !w) return; if (m.a === 'hang' && !w.hang && F().hang) roofCue('fall'); else if (m.a === 'done' && w.ph !== 'done') roofCue('down'); }); // (the guest: the host's hang and Noor's end arrive as messages, not calls)
  }
  // ── Hal's fight (Day 2, 18:17): the story's cues and Boss.shift ──
  function play1(k, at, g = 1) { const b = buf[k]; ev('cue', at, { shot: k }); if (dry || !b) return null; const c = ctx(), s = c.createBufferSource(), v = c.createGain(); s.buffer = b; v.gain.value = g; s.connect(v); v.connect(dest()); s.start(Math.max(at, clock()), LAT); return s; } // (a one-shot past the band's bus: it plays with the band out)
  function halLayers(at, tc = BEAT / 3) { if (dry || !story) return; const n = story.ph; HALL.forEach((k, i) => { if (!gain[k]) return; const p = gain[k].gain; p.cancelScheduledValues(at); p.setTargetAtTime(n >= i + 1 && story.stage === 'fight' && (i !== 1 || story.console) ? 1 : 0, at, tc); }); }
  function cue(k) { try { cue1(k); } catch (e) { console.error(e); } } // (the story's calls: the music never breaks a beat)
  function cue1(k) {
    if (typeof Campaign === 'undefined') return; const ready = (fn) => (dry ? fn() : load().then(() => (bus || build())).then(fn)); // (the harness's decisions run on its own frame)
    if (k === 'dread') { story = { place: Campaign.place, stage: 'dread', ph: -1 }; if (playing) end(0.3); ready(() => play1('hal-dread', clock(), 0.9)); return; }
    if (k === 'turn') { if (!story) story = { place: Campaign.place, stage: 'dread', ph: -1 }; story.stage = 'fight'; if (!hooked) hookKills(); hookBoss();
      ready(() => { if (!story || story.stage !== 'fight') return; inSrc = stopShot(inSrc); // (if the campaign's own door got there first, the turn takes it over)
 const t = clock(); play1('hal-turn', t, 1.1); playing = true; phase = 'fight'; leaveAt = calmSince = 0; heat = Math.max(heat, 4);
        grid(t + BAR, 'turn'); setLevel(HAL_FLOOR[0], t + BAR, 0.02, 'turn'); hold = t + BAR; if (!dry) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0.0001, t, 0.01); bus.gain.setTargetAtTime(0.9, t + BAR - 0.05, 0.01); } else ev('amb', t, { to: 0.35 }); amb(0.35, 0.8); halLayers(t + BAR); });
      return; }
    if (k === 'console') { if (!story || story.stage !== 'fight' || !playing || story.console) return; story.console = true; // the fist through Clyde's console (the story's frame): the band crushed for a beat, cut for half, back on the hit with the top open
      const t = clock(), hit = t + 1.5 * BEAT; play1('hal-console', t, 1); if (!dry) { const p = bus.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.0001, t + BEAT, 0.004); p.setTargetAtTime(0.9, hit, 0.004); }
      grid(hit, 'console', hit); setLevel(Math.max(level, HAL_FLOOR[Math.max(HAL_CONSOLE, story.ph)]), hit, 0.01, 'console'); hold = hit + BAR; halLayers(hit, 0.004); return; }
    if (k === 'letgo') { if (!story || story.stage === 'done') return; story.stage = 'done'; const t = clock(); ev('level', t, { to: 0, why: 'letgo' }); play1('hal-letgo', t, 1); end(0.05); story = null; }
  }
  function halPhase(n) { // a phase of Hal's: its floor and its layer on the next bar line; the console's phase cut on its frame and slammed back on the shot's hit
    if (!story || story.stage !== 'fight' || !playing) return; story.ph = n; const t = clock(); ev('phase', t, { boss: 'hal', n });
    const at = nextBar(t); setLevel(Math.max(level, HAL_FLOOR[n]), at, BEAT, 'phase'); halLayers(at);
  }
  let bossHooked = false;
  function hookBoss() { if (bossHooked || typeof Boss === 'undefined') return; bossHooked = true; const f = Boss.shift;
    Boss.shift = function (e, n, host) { const r = f.apply(this, arguments); try { if ((e.boss ? e.boss.id : e.bossId) === 'hal') halPhase(n); } catch (err) { /* the music never breaks a phase */ } return r; }; }
  // ── listening: every fight moment already calls a sound (audio.js); the music hears the same calls ──
  const wrap = (name, fn) => { const f = Sound[name]; if (typeof f !== 'function') return; Sound[name] = function (...a) { try { fn(...a); } catch (e) { /* the music never breaks a sound */ } return f.apply(this, a); }; };
  wrap('parry', (o) => parry(o && o.weight)); wrap('parryMedium', () => parry('medium')); wrap('parryHeavy', () => parry('heavy'));
  wrap('gatherStart', gatherStart); wrap('gatherStop', gatherStop); wrap('release', (o) => release(o && o.power));
  wrap('hurt', (o) => hurt(o && o.big));
  // a death ends the music in solo; in co-op the partner fights on, and the run's own end (Game.state 'dead') ends it there (the roof's clip
  // knocks Vee out with Player.die: the band stopped on both machines and the oath's strings never came on the guest, 2026-10-30)
  wrap('death', () => { if (!(typeof Net !== 'undefined' && Net.connected)) end(1.5); });
  wrap('enemyDeath', () => { heat += 1.2; }); wrap('slashHit', () => { heat += 0.25; }); wrap('enemyHit', () => { heat += 0.25; });
  { const f = Sound.tickAmbience; Sound.tickAmbience = function (dt, i) { try { tick(dt); } catch (e) { /* never the game's */ } return f.call(this, dt, i); }; }
  { const f = Sound.setPulse; Sound.setPulse = function (t, m) { return f.call(this, playing ? 0 : t, m); }; } // the old pulse bed rests while this plays
  return {
    get playing() { return playing; }, get level() { return level; }, get heat() { return heat; }, get phase() { return phase; }, BEAT, BAR, HOLD, log,
    // the harness (dev/scenarios/fight-music.js): true, the decisions alone on Time.real, no sound; { ctx }, the same fight rendered into an
    // OfflineAudioContext from now (its time 0), to listen to; false, back to the game's own
    test(on = true) { end(0); dry = on === true; rc = (on && on.ctx) || null; rcT0 = Time.real; bus = null; duckG = bowBus = null; gain = {}; src = {}; for (const w in voices) delete voices[w]; partnerSt = theirCtr = null; story = null; roof = null; log.length = 0; },
    set solo(v) { solo = !!v; }, get voices() { return Object.keys(voices).filter((w) => voices[w].live); }, BOW, // the bowstring's drawn hands, for the checks
    loaded: () => load(), get now() { return clock(); }, cue, roofCue, get roof() { return roof; }, get story() { return story; },
  };
})();
