// ─── Counterstance · the story's own scores: the beats a scene scores itself (CS-020, CS-030; the music lane, 2026-11-04) ─────────────
// The music lane's map of Chapters 1 to 7 (FB-1225): the big beats had the fight score's hype or nothing. Each beat here is a score of aligned
// loops on the fight score's grid (124 BPM, in E) and its one-shots, mixed from the scene's own state every frame: a part's layers change
// on the next bar line (or glide with a continuous measure), the player's moments land on their frame (rule 6: the music follows the player).
//    last     Chapter 6, the Last Dance (dev/music/lastdance-score.mjs, music/combat/ld-*.flac): the club's song come back. His wheel (the
//             slash) a hit; the beg, the club's gallop slowed to a heartbeat (under a hug, held down); "The song starts: the chorus from the
//             club" from its top on the chorus's beat; her parries cut it with the lights (the fight score's rule) and it comes back; the
//             glance, the doom on E with F (someone to blame); the last, the hook on the music box over the floor; the melt's one second
//             silent on its frame (missed, back on the next bar line); after the cut and its beat of black, the box on the romance's
//             resolved cell (E F E B) over one low E.
//    oath     Chapter 7 (dev/music/oath-score.mjs, music/combat/oath-*.flac), from the line once the Last Dance's last note is gone: the walk
//             (the chorus at half speed on the box, a heartbeat, and the fury under it growing as she nears the chapel's door); inside, the
//             box alone under the priest; her stance, the tremolo charge rising with the time she holds (falling back when she lets go,
//             kept where she left it); the turn, the club's own 00:17 drop on its frame and the town's band from its top; the oath, the
//             roof's oath cell (roof-oath.flac) over the band held down, from the next bar line; the push back, all of it up; then the
//             silence: every source stopped on the frame, no tail (HQ: "a real silence ... no new sound for it").
// While a score here plays, the fight score stays out (FightMusic's campaignOn asks StoryMusic.owns()) and the place's ambience is held under.
// Both machines play their own from their own scene state (the scenes' phases reach the guest through their own messages).
// StoryMusic.test(true): the decisions alone (no sound) on the harness clock, in StoryMusic.log (dev/scenarios/story-scores.js).
'use strict';

const StoryMusic = (() => {
  const BPM = 124, BEAT = 60 / BPM, BAR = 4 * BEAT, LAT = 0.002; // (every render starts 2 ms late: the limiter's look-ahead)
  // each score's loops and one-shots, as files under music/ (.flac); amb: the place's ambience held to this under it
  const SCORES = {
    last: { stems: { heart: 'combat/ld-heart', floor: 'combat/ld-floor', hook: 'combat/ld-hook', box: 'combat/ld-box', rage: 'combat/ld-rage' }, shots: { slash: 'combat/ld-slash', glance: 'combat/ld-glance', after: 'combat/ld-after' }, amb: 0.25 },
    oath: { stems: { box: 'combat/oath-box', pulse: 'combat/oath-pulse', fury: 'combat/oath-fury', charge: 'combat/oath-charge', band: 'combat/oath-band', cell: 'combat/roof-oath' }, shots: { drop: 'club/drop' }, amb: 0.35 },
  };
  // the mix per part: each stem's gain, 0 to 2 (a function: measured each frame from the scene), set from the stems as the game sums them
  // (dev/music/parts.py dev/music/parts-story.json, 2026-11-04): the beg -17 LUFS, the chorus -12 (the fight score's level 3), the glance
  // -13 under its hit, the last -13 on the box, the walk -18 far to -15 at the door (the fury leading there), inside -22, the stance -14
  // held full, the turn -10 (the fight score's full is -8), the oath -16 (the roof's cell leading the band), the push back -9
  const MIX = {
    last: { beg: { heart: 0.5 }, chorus: { floor: 0.55, hook: 0.6, box: 0.5 }, glance: { floor: 0.55, rage: 1, box: 0.5 }, last: { floor: 0.4, rage: 0.45, box: 0.8 } },
    oath: {
      walk: { box: 0.6, pulse: 0.45, fury: (o) => o.near * 2 }, inside: { box: 0.5 }, stance: { box: 0.3, charge: (o) => o.charge },
      turn: { band: 1, fury: 0.5 }, oath: { band: 0.15, cell: 2 }, back: { band: 1, cell: 2 },
    },
  };
  const buf = {}, loading = {}; let dry = false, bus = null, cur = null, log = [];
  const ctx = () => Sound.ctx, clock = () => (dry ? Time.real : ctx().currentTime);
  const ev = (k, at, o = {}) => { if (log.length < 400) log.push({ k, at: +at.toFixed(3), now: +clock().toFixed(3), ...o }); };
  const live = () => (dry || !navigator.webdriver) && typeof Game !== 'undefined' && Game.mode === 'campaign' && (Game.state === 'play' || Game.state === 'paused' || Game.state === 'cutscene');
  // the scene's state, read: [score, part, its fields, its scene] or null
  function want() {
    if (!live()) return null;
    const S7 = typeof Chapter7 !== 'undefined' && Chapter7.scene; if (S7) return ['oath', S7.f.ph, S7.f, S7];
    const S6 = typeof Chapter6 !== 'undefined' && Chapter6.scene, f = S6 && S6.f; if (!f) return null;
    if (f.ph === 'after' && S6.T - (f.afterT || 0) > (typeof CH6 !== 'undefined' ? CH6.BLACK : 1.1) + 8) return ['oath', 'walk', null, null]; // (the walk begins on the line, once the box's last note has gone)
    return ['last', f.ph, f, S6];
  }
  // the files: wanted ahead (the Last Dance's from the road's end, the oath's from the Last Dance), loaded once
  function ahead() {
    const R = typeof Road !== 'undefined' && Road.scene, p = R && R.f && R.f.ph; if (p === 'done' || p === 'sit' || p === 'quiet' || p === 'slept' || p === 'card') return 'last';
    return cur && cur.id === 'last' ? 'oath' : null;
  }
  function load(id) {
    if (dry) return Promise.resolve(); if (loading[id]) return loading[id]; const c = ctx(), sc = SCORES[id]; if (!c) return Promise.resolve();
    return (loading[id] = Promise.all([...Object.values(sc.stems), ...Object.values(sc.shots)].map((p) => buf[p] ? null : fetch('music/' + p + '.flac').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) buf[p] = d; }).catch(() => {}))));
  }
  const ready = (id) => dry || Object.values(SCORES[id].stems).every((p) => buf[p]);
  const nextBeat = (now) => cur.t0 + Math.ceil((now + 0.02 - cur.t0) / BEAT) * BEAT, nextBar = (now) => cur.t0 + Math.ceil((now + 0.02 - cur.t0) / BAR) * BAR;
  // the gain a stem wants in the current part
  const gainOf = (k) => { const v = (MIX[cur.id][cur.part] || {})[k]; return typeof v === 'function' ? Math.max(0, Math.min(2, v(cur.m))) : v || 0; };
  function stop(o, at, tc) { try { o.g.gain.cancelScheduledValues(at); o.g.gain.setTargetAtTime(0, at, tc); o.s.stop(at + tc * 10); } catch (e) { /* gone */ } }
  // every stem's loop from `at`, from its top (the grid restarted there), at the current part's mix
  function grid(at, why) {
    ev('grid', at, { why }); cur.t0 = at; if (dry) return; const c = ctx(), sc = SCORES[cur.id];
    for (const k in sc.stems) { const old = cur.src[k]; if (old) stop(old, at, 0.01);
      const b = buf[sc.stems[k]]; if (!b) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = LAT; s.loopEnd = b.duration;
      g.gain.value = 0; const v = gainOf(k); g.gain.setTargetAtTime(v, at, 0.005); s.connect(g); g.connect(bus); s.start(Math.max(at, c.currentTime), LAT); cur.src[k] = { s, g, v }; }
  }
  // the part's mix on its stems from `at` (tc: how fast)
  function mix(part, at, tc = BEAT / 3) { cur.part = part; ev('mix', at, { part }); if (dry) return; for (const k in cur.src) { const o = cur.src[k], v = gainOf(k); o.v = v; const p = o.g.gain; p.cancelScheduledValues(at); p.setTargetAtTime(v, at, tc); } }
  // the continuous measures (the walk's nearness, the stance's charge) glide each stem to where they say
  function glide(now) { if (dry) return; for (const k in cur.src) { const o = cur.src[k], v = gainOf(k); if (Math.abs(v - o.v) > 0.02) { o.v = v; o.g.gain.setTargetAtTime(v, now, 0.35); } } }
  function shot(k, at, gain = 1) {
    ev('shot', at, { name: k }); if (dry) return; const b = buf[SCORES[cur.id].shots[k]]; if (!b) return; const c = ctx(), s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; g.gain.value = gain; s.connect(g); g.connect(bus); s.start(Math.max(at, c.currentTime), LAT); cur.shots.push({ s, g });
  }
  // the whole score's level (the bus): lv the part's, times the pause's
  function apply(at, tc) { if (dry || !bus) return; const k = cur.lv * (Game.state === 'paused' ? 0.3 : 1), p = bus.gain; p.cancelScheduledValues(at); p.setTargetAtTime(k, at, tc); }
  function level(k, at, tc) { cur.lv = k; ev('level', at, { to: k }); apply(at, tc); }
  const amb = (k) => { try { if (!dry && Sound.Ambience && Sound.Ambience.under) Sound.Ambience.under(k, 1.5); } catch (e) { /* the ambience's own */ } };
  function begin(id, part) {
    if (cur || (!dry && (!ctx() || !Sound.musicIn()))) return;
    if (!ready(id)) { load(id); return; } // (the next frame begins it once its files are in)
    if (!dry && !bus) { bus = ctx().createGain(); bus.gain.value = 0; bus.connect(Sound.musicIn()); }
    const t = clock() + 0.03; cur = { id, part: null, src: {}, shots: [], t0: t, seen: {}, m: { near: 0, charge: 0 }, lv: 1, paused: false }; ev('begin', t, { id, part }); level(1, t, 0.02); amb(SCORES[id].amb);
  }
  function end(fade = 1.5, why = 'out') {
    if (!cur) return; const t = clock(); ev('end', t, { id: cur.id, why });
    if (!dry) for (const k in cur.src) stop(cur.src[k], t, fade / 3);
    cur = null; amb(1);
  }
  // her parries (and the oath's): the lights out and the music with them, back when they come back (FightMusic's cut: 0.36, 0.48, 0.62 s)
  const CUTS = { last: ['chorus', 'glance', 'last'], oath: ['turn', 'oath', 'back'] };
  function parry(weight) {
    if (!cur || !CUTS[cur.id].includes(cur.part) || cur.hush) return; const t = clock(), out = weight === 'heavy' ? 0.62 : weight === 'medium' ? 0.48 : 0.36;
    ev('parry', t, { weight }); if (dry || !bus) return; const p = bus.gain, k = cur.lv; p.cancelScheduledValues(t); p.setTargetAtTime(0.12 * k, t, 0.008); p.setTargetAtTime(k, t + out, 0.03);
  }
  // ── Chapter 6, the Last Dance ──
  function last(f, now) {
    const s = cur.seen;
    if (s.first === undefined) s.first = !!f.hit; // (a load past the wheel's frame: its hit is not replayed late)
    if (f.hit && !s.hit) { s.hit = true; if (!s.first) shot('slash', now); }
    const part = f.ph === 'slash' ? null : f.ph;
    if (part && part !== cur.part) { const was = cur.part;
      if (part === 'beg') { cur.part = 'beg'; grid(now + 0.02, 'beg'); mix('beg', now + 0.02, 0.4); }
      else if (part === 'chorus') { const X = nextBeat(now); cur.part = 'chorus'; grid(X, 'chorus'); mix('chorus', X, 0.005); } // ("The song starts": from its top, on the beat)
      else if (part === 'glance') { shot('glance', now); mix('glance', now, 0.15); }
      else if (part === 'last') mix('last', nextBar(now));
      else if (part === 'after') { cur.part = 'after'; ev('mix', now, { part }); level(0, now, 0.02); s.afterAt = now + (typeof CH6 !== 'undefined' ? CH6.BLACK : 1.1); for (const k in cur.src) stop(cur.src[k], now, 0.02); cur.src = {}; }
      else cur.part = part;
      ev('part', now, { from: was, to: part });
    }
    // the hug: the beg's held under it; the last's melt, its one second, silent on its frame; a missed one back on the next bar line
    const h = f.hug, melt = !!(h && h.melt && h.t > 0.15);
    if (melt && !cur.hush) { cur.hush = true; level(0, now, 0.03); }
    else if (!melt && cur.hush && part !== 'after') { cur.hush = false; level(1, nextBar(now), 0.05); }
    const held = !!(h && !h.melt && part === 'beg'); if (held !== !!cur.held) { cur.held = held; if (!cur.hush) level(held ? 0.45 : 1, now, 0.2); }
    if (part === 'after' && s.afterAt && now >= s.afterAt && !s.after) { s.after = true; level(1, now, 0.01); shot('after', now); }
  }
  // ── Chapter 7, the Oath ──
  function oath(f, S, part, now) {
    const V = (typeof Chapter7 !== 'undefined' && Chapter7.vee && Chapter7.vee()) || Player, C = typeof TownArt !== 'undefined' && TownArt.CHAPEL;
    // the measures: how near the door (the line 0.2, the square rising to 1 at the door), how long she has held her stance
    cur.m.near = S && C && C.door && Campaign.place === 'chapel' ? 0.2 + 0.8 * Math.max(0, Math.min(1, 1 - Math.hypot(V.x - C.door[0], V.z - C.door[1]) / 70)) : 0.2;
    cur.m.charge = f ? Math.min(1, (f.holdT || 0) / ((typeof CH7 !== 'undefined' ? CH7.HOLD1 + CH7.HOLD2 : 7) + 2.5)) * (V && V.state === 'gather' ? 1 : 0.35) : 0;
    if (part !== cur.part) { const was = cur.part;
      if (!was) { cur.part = part === 'done' ? 'done' : part; grid(now + 0.02, 'walk'); if (part === 'done') level(0, now, 0.003); else mix(part, now + 0.02, 0.8); }
      else if (part === 'inside' || part === 'stance') mix(part, part === 'inside' ? nextBar(now) : now, part === 'inside' ? BEAT : 0.4);
      else if (part === 'turn') { shot('drop', now); const X = nextBeat(now); cur.part = 'turn'; grid(X, 'turn'); mix('turn', X, 0.005); } // (00:17 again: the club's drop on the frame, the town's band from its top on the beat)
      else if (part === 'oath') { const X = nextBar(now); cur.part = 'oath'; grid(X, 'oath'); mix('oath', X, 0.005); } // (his body: the oath's cell from its top)
      else if (part === 'back') mix('back', now, 0.05);
      else if (part === 'silence' || part === 'done') { cur.part = part; ev('mix', now, { part }); level(0, now, 0.003); for (const k in cur.src) stop(cur.src[k], now, 0.003); for (const o of cur.shots) stop(o, now, 0.003); cur.src = {}; cur.shots = []; try { if (!dry && Sound.Ambience) Sound.Ambience.under(0, 0.01); } catch (e) { /* the ambience's own */ } } // (the silence: every source stopped on the frame, no tail, and the place's bed cut with it, not faded: HQ, 2026-11-04, "a cut, not a 0.4 s fade")
      else cur.part = part;
      ev('part', now, { from: was, to: part });
    }
    if (cur.part !== 'silence' && cur.part !== 'done') glide(now);
  }
  function tick() {
    const w = want(), now = clock();
    if (!w) { if (cur) end(); const a = !dry && ahead(); if (a && ctx()) load(a); return; }
    if (cur && cur.id !== w[0]) end(w[0] === 'oath' ? 2 : 0.3);
    if (!cur) { begin(w[0], w[1]); if (!cur) return; }
    { const a = !dry && ahead(); if (a && ctx()) load(a); }
    const p = Game.state === 'paused'; if (p !== cur.paused) { cur.paused = p; apply(now, 0.25); }
    if (cur.id === 'last') last(w[2], now); else oath(w[2], w[3], w[1], now);
  }
  // ── the club's bass down the Long Streets (the Storyboard: "From a distance, the bass of a club"; HQ, 2026-11-06: from the start of the street,
  // by distance to the club, barely there at the start and growing the whole walk, ducked under the walk's lines) ──
  // The wedding night only (Day 1, before Day 2's morning; the club is dark after). k from your own place along the street, 0 at its start and
  // 1 at the doors (co-op: each machine its own player). ClubMusic.street (coop-a's) plays the dance's drums and bass through a wall on the
  // club's own clock, so at the doors the same song goes on into the room. Leaving any other way hands it back (street(null) stops it on a bar);
  // into the club nothing is said, the room takes it
  const ST = { on: false, k: 0 };
  function streetTick() {
    if (typeof ClubMusic === 'undefined' || !ClubMusic.street) return;
    const L = typeof World !== 'undefined' && World.layout, night = Game.mode === 'campaign' && !Campaign.explore && Campaign.clock < (typeof DAY2 !== 'undefined' ? DAY2.MORNING : 108120);
    if (night && Campaign.place === 'approach' && L && L.id === 'approach' && L.start && L.exit) {
      const z0 = L.start[1], z1 = L.exit[1], k = Math.max(0.001, Math.min(1, (Player.z - z0) / (z1 - z0)));
      const talk = typeof Dialogue !== 'undefined' && (Dialogue.cur || Dialogue.asides.length), fight = typeof FightMusic !== 'undefined' && FightMusic.playing;
      ST.on = true; ST.k = k; ClubMusic.street(k, { duck: fight ? 1 : talk ? 0.5 : 0 }); return;
    }
    if (!ST.on) return; ST.on = false;
    if (Campaign.place !== 'club') ClubMusic.street(null); // (through the doors: the room's)
  }
  { const f = Sound.tickAmbience; Sound.tickAmbience = function (dt, i) { try { tick(dt); } catch (e) { /* never the game's */ } try { streetTick(); } catch (e) { /* nor the street's */ } return f.call(this, dt, i); }; }
  { const wrap = (name, fn) => { const f = Sound[name]; if (typeof f !== 'function') return; Sound[name] = function (...a) { try { fn(...a); } catch (e) { /* the music never breaks a sound */ } return f.apply(this, a); }; };
    wrap('parry', (o) => parry(o && o.weight)); wrap('parryMedium', () => parry('medium')); wrap('parryHeavy', () => parry('heavy')); }
  return {
    BPM, SCORES, MIX, get playing() { return !!cur; }, get score() { return cur && cur.id; }, get t0() { return cur ? cur.t0 : null; }, /* the grid's top: the line's last-dance light breathes on its bars (the art lane, 2026-11-09) */ get part() { return cur && cur.part; }, get log() { return log; }, get now() { return clock(); }, get measures() { return cur && { ...cur.m }; }, get debug() { return cur && { src: Object.keys(cur.src).map((k) => k + ' ' + (+cur.src[k].g.gain.value.toFixed(2))), lv: cur.lv, bus: bus && +bus.gain.value.toFixed(2), loaded: Object.keys(buf).length }; },
    get street() { return { ...ST } },
    owns: () => !!cur || !!want(), // (the fight score stays out of a beat scored here)
    test(on = true) { if (cur) end(0); dry = on === true; log = []; cur = null; },
  };
})();
