// ─── Counterstance · recorded sounds (the sample bank) ────────────────────────────────────────────────────────────────────────
// Every sound in the game was synthesised in code (audio.js, deepkit.js) and most of them the user dislikes ("beeps and boops"). This
// is the other kind: takes made by a sound model through fal (dev/tools/sfx_fal.py writes them to audio/sfx/ with sfx.json, their
// list), loaded once, decoded, and played through the game's own mix: Sound.say(name, o) plays one, so the mix ranks it, ducks under
// it and limits it like any other. Every name in sfx.json becomes a sound; a new one is a line in sfx_fal.py and a `make`, `cut`.
//   Sound.say('pull_crack', { pan, gain, rate, delay })   gain: 1 is the take's own level (each is cut to the same peak; LEVEL sets a
//                                                         name's place in the mix); rate: its speed and pitch together; delay: s
// Never the same take twice running. Before the bank has loaded (or where it can't: no file, no context), a call plays nothing.
'use strict';

const bankFile = (name) => { const path = 'audio/sfx/' + name; return window.CS_ASSETS?.[path] || path; };
const Samples = {
  // each name's level against the rest (dB), set by ear beside the sounds around it
  LEVEL: { pull_hook: -8, pull_bite: -5, pull_reel: -9, pull_swing: -10, pull_crack: -1, pull_flip: -9, pull_rack: -9, pull_slow: -7, pull_shot: -3, pull_shell: -16, pull_back: -10, pull_airhit: -5,
    // the club slice's (dev/sound/club-sfx.py, Track 4, 2026-11-28; played through js/audio.js's club cues: Sound.cutterParry and the rest)
    club_parry_1: -6, club_parry_2: -4, club_parry_3: -2, club_cutter_slash: -4, club_cutter_dive: -2, club_bulk_cleave: -3, club_bulk_ram: -3,
    club_breach_blast: -1, club_hook_fire: -6, club_hook_reel: -8, club_taken_surge: -6, club_taken_down: -5,
    // Vee's recorded set (Try options → Vee → Sound: recorded; audio.js Rec): set beside the sounds they stand in for (scratch/vee_sound)
    vrush_launch: -6, vrush_break: 0, vrush_strike: -15, vrush_gear: -5, vrush_turn: -16, vrush_skid: -17, vrush_end: -14,
    vrush_thud: -11, vrush_boom: 3, vrush_crack: -14, vrush_pass: -20, vrush_halt: -12, vrush_carve: -15, vrush_stomp: -26, vrush_thunder: -6, // (round 2: weight and speed, audio.js Rec)
    vee_step_run: -15, vee_step_walk: -14, vee_dash: -8, vee_jump: -12, vee_land_light: -14, vee_land_heavy: -8, vee_swing: -10, vee_swing_heavy: -8,
    vee_draw: -12, vee_sheathe: -12, vee_cloth: -14, vee_chiburi: -12 },
  book: null, buf: new Map(), last: new Map(), loading: null,
  // the list, then every take, decoded on the game's own audio context (after the first gesture: Sound.ctx)
  load() {
    if (this.loading) return this.loading;
    this.loading = fetch(bankFile('sfx.json')).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((book) => {
      this.book = book;
      for (const name of Object.keys(book)) if (typeof Sound !== 'undefined' && Sound.SFX && !Sound.SFX[name]) { const play = (o) => this.play(name, o || {}); Sound.SFX[name] = [play, play]; }
      return this.decode();
    });
    return this.loading;
  },
  // the takes decoded once there is a context to decode them on (it exists only after the first click: browsers' rule)
  decode() {
    const c = typeof Sound !== 'undefined' && Sound.ctx; if (!c || !this.book || this.decoding) return this.decoding || Promise.resolve();
    const jobs = [];
    for (const [name, takes] of Object.entries(this.book)) for (const t of takes) {
      if (this.buf.has(t.f)) continue;
      jobs.push(fetch(bankFile(t.f)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && c.decodeAudioData(b)).then((d) => { if (d) this.buf.set(t.f, d); }).catch(() => {}));
    }
    return (this.decoding = Promise.all(jobs));
  },
  ready(name) { const T = this.book && this.book[name]; return !!(T && T.some((t) => this.buf.has(t.f))); },
  // how far into a take its hit is (s): a sound placed on a frame (a blow, a catch) starts this much earlier
  onset(name) { const T = this.book && this.book[name]; return T && T.length ? T.reduce((a, t) => a + (t.on || 0), 0) / T.length : 0; },
  play(name, o = {}) {
    const c = Sound.ctx; if (!c) return; if (!this.decoding && !(c instanceof OfflineAudioContext)) this.decode();
    const T = (this.book && this.book[name] || []).filter((t) => this.buf.has(t.f)); if (!T.length) return;
    let i = Math.floor(Math.random() * T.length); if (T.length > 1 && i === this.last.get(name)) i = (i + 1) % T.length; this.last.set(name, i);
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = this.buf.get(T[i].f);
    if (o.rate) src.playbackRate.value = o.rate; else if (o.world !== false && typeof Time !== 'undefined' && Time.slow < 0.95 && !o.real) src.playbackRate.value = Math.max(0.55, Math.pow(Time.slow, 0.3)); // (in slow motion the world's sounds come slower and lower; real: a sound on his own clock)
    g.gain.value = Math.pow(10, ((this.LEVEL[name] ?? -6) + (o.db || 0)) / 20) * (o.gain ?? 1);
    const out = Sound.sfxOut ? Sound.sfxOut(o.world ? 'world' : 'sfx', o.pan || 0) : Sound.uiOut(); if (!out) return;
    src.connect(g); g.connect(out); src.start(c.currentTime + Math.max(0, o.delay || 0));
    src.onended = () => { try { g.disconnect(); out.disconnect(); } catch (e) { /* gone */ } };
    this.n = (this.n || 0) + 1; // (how many played: the checks)
  },
};
Samples.load();
// decoded as soon as there's a context (the first click makes it), so the first one asked for is ready; checked once a second until then
{ const t = setInterval(() => { if (typeof Sound !== 'undefined' && Sound.ctx && Samples.book) { clearInterval(t); Samples.decode(); } }, 1000); }
