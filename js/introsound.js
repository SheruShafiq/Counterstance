// ─── Counterstance · the intro's sound: New Game to the pick (CS-030; the user, 2026-11-04) ──────────────────────────────────────────────
// The user, playing the campaign: "No music currently playing during the intro, no sfx either to speak of"; "First instance of sfx plays
// when I select a baby, followed by our music track for birth" (FB-1211, FB-1212). Why it was silent: New Game hid the title (its sound
// ducks to nothing), the prologue stopped the game's music for the montage, and the dive and the two windows had no sound of their own.
// Now one score runs from the menu's press to the white of the chosen window, all of it synthesized here (rule 9) except the title's own
// voice, which carries on: its jump (the reversed swell into the flight chord, approved with the title, FB-874) and its Shepard flight rise
// with the dive's speed, until the dive cuts to the street. Then the street: the dome's hum, the far town, two hearts beating behind two
// curtains (the pods' glows already beat: descent.js tickStreet, Clyde's at 1.08 Hz, Vee's at 1.15, so they drift in and out of step), a
// cold pad and a music box finding the lullaby's first notes (music.js LULL) one fragment at a time, a memory trying to form. The window
// you point at brings its heart forward through the curtain; the pick swells into the white and cuts to silence, a second before Juvenile
// Affection builds in at the birth (descent.js song). Driven by the dive's and the windows' own state every frame (dive, street), never by
// a clock of its own, so a skip or a slow frame can't put it out of step. Everything through the game's buses: volume and mute apply.
'use strict';

const IntroSound = {
  G: null, // the live graph, from the dive (or the windows, without it) to the white
  // the dive's level (HQ, 2026-11-09, the user: "Dont wait on any decisions from me, all go ahead!"): the dive at about -13 LUFS, not -9.4,
  // still the first hour's loudest moment (3 to 4 LU over the fights and the club) but off the master's limiter, which at -9 held it the
  // whole way and flattened the rise and the bursts; one gain on every voice of the dive, so the rise, the bursts and the glass keep their
  // places against each other (the music lane's trim, on loan from the prologue lane's file for the level only)
  DIVE: 0.57,
  ok() { const c = Sound.ctx; return !!(c && !(c instanceof OfflineAudioContext) && Sound.started && Sound.uiOut && Sound.musicIn); },
  title() { return typeof Title !== 'undefined' && Title.sound ? Title.sound : null; }, // (the title's own voice, title.js)
  state() { const G = this.G; return G ? { phase: G.phase, beats: G.beats, notes: G.notes, bursts: G.bursts } : null; }, // (the harness's eyes: dev/scenarios/prologue-look.js)
  noise(c, kind) { const k = '_' + kind; if (this[k] && this[k].sampleRate === c.sampleRate) return this[k]; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return (this[k] = b); },
  loop(c, kind, dest) { const s = c.createBufferSource(); s.buffer = this.noise(c, kind); s.loop = true; s.connect(dest); s.start(c.currentTime, Math.random()); return s; },
  gain(c, v, dest) { const g = c.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; },
  filt(c, type, f, q, dest) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (dest) b.connect(dest); return b; },
  to(p, v, t, k = 0.08) { p.setTargetAtTime(v, t, k); },
  // the hall: a dark 5 s room the bed and the hits ring in (highs dying faster than lows), made once
  hall(c) { if (this._hall && this._hall.context === c) return this._hall; for (const _ of this.hallSteps(c, true)); return this._hall; },
  // (the same impulse a second of it a step: Descent.warm makes it while the title holds, 46 ms in one go, 2026-11-07)
  // (made ahead only outside a fight, 2026-12-09: the title's prepare left its idle steps running into the Playground picked from the menu,
  // 110-180 ms of play's main thread, up to 64 ms unbroken, for a hall only the opening uses. A step that finds the game in play stops and
  // leaves nothing made; the fall's own hold, or the opening's start (must), makes it then)
  *hallSteps(c, must = false) { if (this._hall && this._hall.context === c) return; const len = c.sampleRate * 5, ir = c.createBuffer(2, len, c.sampleRate);
    const fight = () => !must && typeof Game !== 'undefined' && Game.mode !== 'prologue' && (Game.state === 'play' || Game.state === 'paused' || Game.state === 'dead' || Game.state === 'deadmenu');
    if (fight()) return;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const u = i / len; lp += (0.03 + 0.85 * (1 - u) * (1 - u)) * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - u, 2.4) * Math.min(1, i / (c.sampleRate * 0.03)); if (i % c.sampleRate === c.sampleRate - 1) { yield; if (fight()) return; } } }
    const cv = c.createConvolver(); cv.buffer = ir; this._hall = cv; },
  start() {
    if (this.G || !this.ok()) return; const c = Sound.ctx, t = c.currentTime, sfx = Sound.uiOut(), mus = Sound.musicIn(), hall = this.hall(c), wet = this.gain(c, 0.5);
    try { hall.disconnect(); } catch (e) { /* new */ } hall.connect(mus); wet.connect(hall);
    const G = this.G = { c, sfx, mus, wet, phase: 'dive', beats: 0, notes: 0, bursts: 0, srcs: [], nodes: [], t0: t };
    G.dv = this.gain(c, this.DIVE, sfx); G.dw = this.gain(c, this.DIVE, wet); G.nodes.push(G.dv, G.dw);
    // the air: a band of noise that opens and brightens with the speed, a tearing hiss at the fastest, a rumble under the heat
    const air = this.gain(c, 0, G.dv), airF = this.filt(c, 'bandpass', 300, 0.7, air), hiss = this.gain(c, 0, G.dv), hissF = this.filt(c, 'highpass', 4200, 0.7, hiss), rum = this.gain(c, 0, G.dv), rumF = this.filt(c, 'lowpass', 90, 0.8, rum);
    G.srcs.push(this.loop(c, 'white', airF), this.loop(c, 'white', hissF), this.loop(c, 'brown', rumF)); Object.assign(G, { air, airF, hiss, rum });
    // the street, silent until the landing: the dome's hum (the mains and its octave), the far town breathing, the bed
    const st = this.gain(c, 0, sfx), hum = this.gain(c, 0.3, st), humF = this.filt(c, 'lowpass', 260, 0.7, hum); for (const [f, a] of [[55, 0.06], [110, 0.03], [165, 0.012]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = this.gain(c, a, humF); o.connect(g); o.start(t); G.srcs.push(o); }
    const town = this.gain(c, 0.05, st), townF = this.filt(c, 'bandpass', 420, 0.5, town); G.srcs.push(this.loop(c, 'brown', townF)); const floor = this.gain(c, 0.25, st), floorF = this.filt(c, 'lowpass', 140, 0.7, floor); G.srcs.push(this.loop(c, 'brown', floorF));
    Object.assign(G, { st, town });
    // the bed: E minor without its third's warmth (E2, B2, F#3, G3), two detuned saws a voice under a closed filter, breathing in very slowly
    const bed = this.gain(c, 0, mus), bedF = this.filt(c, 'lowpass', 520, 0.6, bed); bedF.connect(wet);
    for (const m of [40, 47, 54, 55]) for (const dt of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = dt; const g = this.gain(c, m < 45 ? 0.05 : 0.03, bedF); o.connect(g); o.start(t); G.srcs.push(o); }
    const lfo = c.createOscillator(), lg = this.gain(c, 140); lfo.frequency.value = 0.07; lfo.connect(lg); lg.connect(bedF.frequency); lfo.start(t); G.srcs.push(lfo); Object.assign(G, { bed, bedF });
    // the two hearts, each behind its curtain (a closed lowpass: the wall), Clyde's on the left, Vee's on the right, as the windows stand
    G.hearts = [-1, 1].map((sx) => { const p = c.createStereoPanner(); p.pan.value = 0.55 * sx; p.connect(sfx); const g = this.gain(c, 0, p), f = this.filt(c, 'lowpass', 240, 0.9, g); return { sx, p, g, f, last: null }; });
    G.nodes.push(air, hiss, rum, st, bed, wet, ...G.hearts.map((h) => h.p));
  },
  // ── the dive (descent.js tick, every frame): alt in metres, rel the speed against the height (0 to 1), hk the heat in the haze ──
  dive(t, alt, rel, hk, swoop) { const G = this.G; if (!G || G.phase !== 'dive') return; const c = G.c, now = c.currentTime, r2 = rel * rel;
    if (swoop && !G.swooped) { G.swooped = true; this.swoop(c, G, now); }
    // (silent above the dome: Pluto's air is about 1 Pa, a hundred-thousandth of Earth's, nothing to roar; the wind, the hiss, the crackle of
    // the haze 'burning' and the title's whoosh that were here were the flying-in sound the user hated, 2026-11-23. Inside the dome there is
    // air, 70 kPa: the wind of the drop through it, low and soft, as fast as the fall)
    const inAir = G.glassed ? 1 : 0;
    this.to(G.air.gain, inAir * (0.05 + 0.2 * r2), now); this.to(G.airF.frequency, 180 + 700 * rel, now); this.to(G.hiss.gain, 0, now); this.to(G.rum.gain, inAir * 0.12 * rel, now); },
  // a haze layer crossed (descent.js): the air igniting round the lens: a whump under it, the fire's roar, a crackle, a flash's sizzle
  // (a breath in the score, no more: the haze is too thin to touch, and nothing burns, 2026-11-23)
  burst() { const G = this.G; if (!G || G.phase !== 'dive') return; const c = G.c, t = c.currentTime + 0.005; G.bursts++;
    this.tone(c, G.dw, t, 82.4, 82, 2.6, 0.05); this.swish(c, G.dw, t, 2.2, 0.018, 1400, 700, 'bandpass', 2.5); },
  // through Pod Row's dome (descent.js, the glass): the pane's crack, its shards ringing out across the frame, a boom under it, the hall
  // (through the glass into air: a hush as the sound comes back, the town's hum beginning; no crack, no shards: it isn't broken, 2026-11-23)
  glass() { const G = this.G; if (!G || G.phase !== 'dive') return; const c = G.c, t = c.currentTime + 0.005; G.glassed = true;
    this.swish(c, G.dv, t, 1.8, 0.16, 160, 900, 'lowpass', 0.7); this.tone(c, G.dw, t, 55, 50, 2.4, 0.18); this.to(G.st.gain, 0.12, t + 0.4, 1.2); if (G.glassOld) {
    this.swish(c, G.dv, t, 0.05, 0.6, 5200, 2600, 'bandpass', 0.9); this.swish(c, G.dw, t, 0.5, 0.25, 3600, 1200, 'bandpass', 1.2); this.tone(c, G.dv, t, 48, 24, 1.8, 0.9); this.tone(c, G.dw, t, 96, 40, 0.9, 0.25);
    for (let i = 0; i < 34; i++) { const p = c.createStereoPanner(); p.pan.value = Math.random() * 2 - 1; p.connect(G.dv); const at = t + 0.02 + Math.pow(Math.random(), 2) * 0.9, f = 2200 + Math.random() * 5200; this.tone(c, p, at, f, f * 0.985, 0.08 + Math.random() * 0.5, 0.05 + Math.random() * 0.06); if (i % 3 === 0) this.tone(c, G.dw, at, f * 1.5, f * 1.48, 0.3, 0.02); } } }, // (the old crack and shards: kept, off)
  // the catch: out of the plunge the camera pulls up into the street's corridor: a long whoosh rising and falling past, the air braking
  swoop(c, G, t) { this.swish(c, G.dv, t, 1.4, 0.35, 260, 1900, 'bandpass', 0.9); this.swish(c, G.dv, t + 1.2, 2.2, 0.22, 1900, 240, 'bandpass', 0.9); this.swish(c, G.dw, t + 0.6, 1.8, 0.08, 900, 300, 'bandpass', 0.7); },
  // the dive cuts to the street (descent.js endDive): the air sucked out, the title's voice cut with it, a deep arrival, a held breath, the street
  land() { const G = this.G; if (!G || G.phase !== 'dive') return; G.phase = 'street'; const c = G.c, t = c.currentTime;
    for (const g of [G.air, G.hiss, G.rum]) this.to(g.gain, 0, t, 0.04);
    const T = this.title(); if (T) { try { T.skip(); T.duck(true); } catch (e) { /* the title's own */ } }
    this.tone(c, G.dv, t + 0.02, 54, 30, 2.2, 0.55); this.tone(c, G.dw, t + 0.02, 54, 30, 1.4, 0.3); this.swish(c, G.dw, t, 0.6, 0.06, 2200, 400, 'bandpass', 0.6);
    this.to(G.st.gain, 0.5, t + 0.9, 0.9); this.to(G.bed.gain, 0.5, t + 1.6, 2.2); G.landT = t; }, // (trims measured 2026-11-04: the street 6 dB under the dive, the bed 6 dB under Juvenile Affection's opening)
  // ── the windows (prologue.js, every frame): t the windows' clock (tickStreet's, the glows' beat), sel the window pointed at (0 Clyde, 1
  // Vee) or null before the choice shows, picked once chosen, push the push into the window (0 to 1) ──
  street(t, sel, picked, push) { const G = this.G; if (!G) return; if (G.phase === 'dive') this.land(); if (G.phase === 'out') return; const c = G.c, now = c.currentTime;
    // the hearts: the glows' own beat (lub at the phase's top, dub 0.18 later), each fired on the frame it crosses
    [1.08, 1.15].forEach((f, i) => { const H = G.hearts[i], ph = t * f, n = Math.floor(ph), n2 = Math.floor(ph - 0.18), want = picked ? (picked === (i ? 'vee' : 'clyde') ? 1 : 0.15) : sel == null ? 0.55 : sel === i ? 1 : 0.35;
      this.to(H.g.gain, want, now, 0.25); this.to(H.f.frequency, picked && want === 1 ? 900 + 1800 * push : sel === i ? 700 : 240, now, 0.3); this.to(H.p.pan, picked && want === 1 ? 0.55 * H.sx * (1 - push) : 0.55 * H.sx, now, 0.2);
      if (H.last) { if (n > H.last[0]) { this.heart(c, H.f, now, 1); G.beats++; } if (n2 > H.last[1]) this.heart(c, H.f, now, 0.62); } H.last = [n, n2]; });
    // the music box: the lullaby's notes, a fragment at a time, in the hall, with long gaps; never once the choice is made
    if (!picked && G.landT != null && now - G.landT > 2.2 && now >= (G.nextFrag || 0)) this.fragment(c, G, now);
    if (sel != null && G.sel !== sel && G.sel !== undefined) this.hover(c, G, now, sel); G.sel = sel;
    if (picked && !G.picked) { G.picked = picked; this.pick(c, G, now); }
    if (picked && push >= 0.999) this.out(); },
  // the lullaby (music.js LULL: B4 A4 G4 D5 | C5 B4 A4 G4 | E4 G4 B4 A4 ...) on a music box, slow, each fragment a step further into the tune
  FRAGS: [[[71, 1], [69, 0.5], [67, 0.5], [74, 2]], [[72, 1], [71, 0.5], [69, 0.5], [67, 2]], [[71, 1], [69, 0.5], [67, 0.5], [74, 2], [72, 1], [71, 0.5], [69, 0.5], [67, 2.5]], [[64, 1], [67, 1], [71, 1], [69, 3]]],
  fragment(c, G, now) { const F = this.FRAGS[(G.frag = (G.frag ?? -1) + 1) % this.FRAGS.length], beat = 60 / 64; let at = now + 0.05;
    for (const [m, d] of F) { this.bell(c, G, at, 440 * Math.pow(2, (m - 69) / 12), 0.05); at += d * beat; G.notes++; } G.nextFrag = at + 3.5 + Math.random() * 2.5; },
  bell(c, G, t, f, k) { for (const [r, a, d] of [[1, 1, 2.4], [2.76, 0.32, 0.9], [5.4, 0.12, 0.35], [0.5, 0.2, 1.6]]) { const o = c.createOscillator(); o.frequency.value = f * r; const g = this.gain(c, 0); g.connect(G.mus); g.connect(G.wet);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.05); } },
  hover(c, G, now, sel) { this.tone(c, G.wet, now, sel ? 1760 : 1568, 1500, 0.5, 0.025); this.swish(c, G.sfx, now, 0.25, 0.02, 1400, 2400, 'bandpass', 1.2); }, // (a breath and a glint: the heart coming forward is the rest of it)
  // the pick: the bed opens and swells, a reversed breath grows into the white, everything cut on it (the white is silent, then the song)
  pick(c, G, now) { this.to(G.bedF.frequency, 2400, now, 0.5); this.to(G.bed.gain, 0.9, now, 0.4); this.to(G.st.gain, 0.2, now, 0.6);
    const g = this.gain(c, 0, G.sfx), f = this.filt(c, 'highpass', 300, 0.7, g), s = this.loop(c, 'white', f); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.16, now + 1.15); f.frequency.exponentialRampToValueAtTime(5000, now + 1.15); G.srcs.push(s); G.nodes.push(g);
    this.bell(c, G, now + 0.02, 440 * Math.pow(2, (74 - 69) / 12), 0.06); this.bell(c, G, now + 0.02, 440 * Math.pow(2, (67 - 69) / 12), 0.04); },
  // the white: all of it out in a few hundredths (the hall left to ring), and the graph let go
  out(fast = 0.03) { const G = this.G; if (!G) return; this.G = null; G.phase = 'out'; const c = G.c, t = c.currentTime;
    for (const n of G.nodes) if (n.gain) this.to(n.gain, 0, t, fast); for (const h of G.hearts) this.to(h.g.gain, 0, t, fast);
    setTimeout(() => { for (const s of G.srcs) { try { s.stop(); } catch (e) { /* done */ } } for (const n of G.nodes) { try { n.disconnect(); } catch (e) { /* gone */ } } }, 1500); },
  // a skip or a leave mid-way: the same, and the title's voice too if the dive still had it
  stop() { if (!this.G) return; if (this.G.phase === 'dive') { const T = this.title(); if (T) { try { T.skip(); T.duck(true); } catch (e) { /* the title's */ } } } this.out(0.08); },
  // ── the voices ──
  heart(c, dest, t, k) { this.tone(c, dest, t, 62, 34, 0.16, 0.75 * k); this.swish(c, dest, t, 0.06, 0.12 * k, 200, 120, 'lowpass', 0.7); },
  tone(c, dest, t, f, f2, d, peak) { const o = c.createOscillator(), g = this.gain(c, 0, dest); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.05); },
  swish(c, dest, t, d, peak, f, f2, type, q) { const s = c.createBufferSource(), fl = this.filt(c, type, f, q), g = this.gain(c, 0, dest); s.buffer = this.noise(c, 'white'); fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(fl); fl.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(0.02, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.start(t, Math.random()); s.stop(t + d + 0.05); },
  grain(c, dest, t, k) { this.swish(c, dest, t, 0.004 + Math.random() * 0.01, k * (0.3 + Math.random() * 0.7), 2500 + Math.random() * 5000, 2000, 'highpass', 0.7); },
};
