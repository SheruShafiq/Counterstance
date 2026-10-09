// ─── Counterstance · the score's sounds (a prototype for dev/ui/score.html; the game never loads it) ───────────────────────────
// The user, 2026-10-09: "I loved the SFX you eventually made using the Hans Zimmer idea, I want a similar direction for SFX across the
// board, the interstellar, Hans Zimmer sound and feel ... put together a small revamp of some of our main sounds". The recipe is GDD §17
// (the title's Snd, dev/ui/title.html: "DAMN NEAR perfect ... this is what I want, always!"): slow, huge harmony (an organ or brass-like
// saws), a sub floor never below ~30 Hz, a 9 s dark hall, braams, a beat of near-silence before a big hit, Shepard tones, low registers.
// Scope: the rare big beats only (a wave, a heavy parry, a charge, a kill that ends something, a death, a partner). Steps, swings and
// hits stay physical and short: trailer weight on every action would be wall-to-wall braams, and contrast is the weight.
// Every moment is in the title's key (A minor; N(12) = A1, 55 Hz), so the game and its title sound like one score. Each one keeps what
// already carries it (the parry's ring, rule 3; the finisher's crack; the release, approved) and adds the score under or after it.
// Built on the game's Sound: its context, its master chain (musicIn: the compressor, the limiter, and hush's silence apply).
'use strict';

const ScoreSfx = (() => {
  const N = (n) => 27.5 * Math.pow(2, n / 12); // semitones above A0, as the title
  // the characters: the title's 'organ' (Interstellar) and 'abyss' (detuned brass, Inception), and 'bass' (the user, 2026-10-09: "some of my
  // favourite composers are hans zimmer, Hiroyuki Sawano, love me a good double bass ... Bowed contrabass"): a section of bowed double
  // basses for the chords and under the braams, Sawano's spiccato ostinato into a wave, a bowed tremolo for the charge
  let char = 'organ';
  // the layer's level: measured offline against today's sounds (score.html's levels), the moment no more than ~3 dB louder than it was
  const TRIM = 0.5;
  const per = new WeakMap(); // the graph per context (the live one, and each offline render)
  const held = []; // the charge's chords, cut by the release

  function G() {
    const c = Sound.ctx; if (!c) return null; let g = per.get(c); if (g) return g;
    g = { c, lastBraam: -9 }; const off = c instanceof OfflineAudioContext;
    // live: into the game's master (its compressor and limiter; hush silences it too). Offline: the same chain rebuilt, for measuring
    let dest = off ? null : Sound.musicIn();
    if (!dest) { const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.18;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
      const m = c.createGain(); m.gain.value = 0.85; m.connect(comp); comp.connect(lim); lim.connect(c.destination); dest = m; }
    g.out = c.createGain(); g.out.gain.value = TRIM; g.out.connect(dest);
    // the hall: 9 s, highs dying first, 40 ms pre-delay (the title's)
    const len = Math.floor(c.sampleRate * 9), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len, k = 0.02 + 0.9 * t; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 2.2) * Math.min(1, i / (c.sampleRate * 0.05)); } }
    const conv = c.createConvolver(); conv.buffer = ir; const pre = c.createDelay(); pre.delayTime.value = 0.04; pre.connect(conv); conv.connect(g.out);
    g.wet = c.createGain(); g.wet.gain.value = 0.8; g.wet.connect(pre); g.dry = c.createGain(); g.dry.gain.value = 0.6; g.dry.connect(g.out);
    g.white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); { const w = g.white.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1; }
    g.brown = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); { const b = g.brown.getChannelData(0); let l = 0; for (let i = 0; i < b.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = l * 3.5; } }
    const h = [0, 1, 0.62, 0.32, 0.46, 0.1, 0.26, 0.04, 0.09, 0, 0.03, 0, 0.04, 0, 0, 0, 0.05]; g.organ = c.createPeriodicWave(new Float32Array(h.length), Float32Array.from(h));
    g.shaper = (amt) => { const ws = c.createWaveShaper(), cv = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1024 - 1; cv[i] = Math.tanh(x * amt) / Math.tanh(amt); } ws.curve = cv; return ws; };
    per.set(c, g); return g;
  }
  const env = (gn, t0, a, peak, d) => { gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(peak, t0 + a); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); };
  const osc = (c, type, f) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const send = (g, node, wet = 1) => { node.connect(g.dry); if (wet) { const s = g.c.createGain(); s.gain.value = wet; node.connect(s); s.connect(g.wet); } };

  // one bowed double bass (a section of `n` players): a sawtooth is a bowed string's shape; the rosin's scratch on the attack (noise,
  // bandpassed, louder for an accent); the body's resonances (~100, 230, 600 Hz); a vibrato that arrives late, as a player's does; the
  // bow's pressure in `a` (0.02 spiccato, 0.3 a long bow). `trem` > 0 bows it back and forth that many times a second
  function bow(t, f, { len = 1.5, level = 0.1, a = 0.12, accent = 0.5, n = 3, trem = 0, bend = 1, dest = null, wet = 0.7 } = {}) {
    const g = G(), c = g.c, out = c.createGain(); out.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(1400 + accent * 1800, t + Math.max(0.02, a)); lp.frequency.exponentialRampToValueAtTime(700, t + a + len);
    let node = lp; for (const [ff, q, gd] of [[105, 2.5, 5], [230, 3, 4], [600, 2, 2]]) { const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = ff; pk.Q.value = q; pk.gain.value = gd; node.connect(pk); node = pk; }
    node.connect(out); if (dest) out.connect(dest); else send(g, out, wet);
    for (let i = 0; i < n; i++) { const o = osc(c, 'sawtooth', f), dt = n === 1 ? 0 : (i / (n - 1) - 0.5) * 16; o.detune.value = dt; o.frequency.setValueAtTime(f, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, t + a + len * 0.7);
      const vib = osc(c, 'sine', 4.6 + i * 0.37), vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(len > 0.6 ? 7 : 0, t + Math.min(0.9, len * 0.5)); vib.connect(vg); vg.connect(o.detune);
      const og = c.createGain(); og.gain.value = 0.32 / Math.sqrt(n); o.connect(og); og.connect(lp); o.start(t); o.stop(t + a + len + 0.6); vib.start(t); vib.stop(t + a + len + 0.6); }
    const sc = c.createBufferSource(); sc.buffer = g.white; sc.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 1.2; const sg = c.createGain(); sc.connect(bp); bp.connect(sg); sg.connect(out);
    env(sg, t, 0.006, 0.05 + 0.25 * accent, 0.05 + a * 0.6); sc.start(t, Math.random()); sc.stop(t + a + 0.4);
    if (trem > 0) { const tr = osc(c, 'sine', trem), tg = c.createGain(); tg.gain.value = 0.5; const base = c.createGain(); base.gain.value = 0.5; tr.connect(tg); tg.connect(base.gain); out.disconnect(); out.connect(base); if (dest) base.connect(dest); else send(g, base, wet); tr.start(t); tr.stop(t + a + len + 0.6); }
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(level, t + Math.max(0.006, a)); out.gain.setTargetAtTime(0.0001, t + a + len * 0.5, len / 4);
    return out;
  }
  // Sawano's ostinato: basses and celli spiccato in sixteenths, an octave figure driving at ~150 bpm, accents on the off-beats
  function ostinato(t, root, beats = 4, bpm = 150, level = 0.14) {
    const s16 = 60 / bpm / 4, pat = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1], oct = [0, 0, 12, 0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 7, 12];
    for (let i = 0; i < beats * 4; i++) { if (!pat[i % 16]) continue; const acc = (i % 4 === 2 || i % 16 === 15) ? 1 : 0.35, cresc = 0.55 + 0.45 * i / (beats * 4);
      bow(t + i * s16, root * Math.pow(2, oct[i % 16] / 12), { len: s16 * 0.7, a: 0.008, accent: acc, level: level * cresc * (0.7 + 0.3 * acc), n: 2, wet: 0.35 }); }
    return beats * 4 * s16;
  }
  // the braam: detuned saws on a root, its octave and fifth, through a soft shaper; a filter that opens in ~0.4 s and closes slowly;
  // a sub that drops; a blast of brown noise (the title's, shorter: play goes on under it)
  function braam(t, root, level = 0.3, len = 4, bend = 1) {
    const g = G(), c = g.c, out = c.createGain(); out.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; const sh = g.shaper(char === 'abyss' ? 5 : 2.5);
    for (const [mul, dt] of [[1, -9], [1, 8], [2, -6], [2, 7], [3, 0], [4, 5]]) { const o = osc(c, 'sawtooth', root * mul); o.detune.value = dt; if (bend !== 1) o.frequency.exponentialRampToValueAtTime(root * mul * bend, t + len * 0.6); o.connect(sh); o.start(t); o.stop(t + len + 1); }
    sh.connect(lp); lp.connect(out); send(g, out, 1);
    if (char === 'bass') { bow(t, root, { len: len * 0.6, level: level * 0.9, a: 0.05, accent: 1, n: 4, bend }); bow(t, root * 2, { len: len * 0.5, level: level * 0.5, a: 0.05, accent: 0.8, n: 3, bend }); }
    lp.frequency.setValueAtTime(110, t); lp.frequency.exponentialRampToValueAtTime(char === 'abyss' ? 1100 : 1500, t + 0.4); lp.frequency.exponentialRampToValueAtTime(220, t + len * 0.7);
    env(out, t, 0.16, (char === 'abyss' ? 1.2 : char === 'bass' ? 0.6 : 1) * level, len);
    sub(t, Math.max(31, root), Math.max(31, root * 0.62), len * 0.6, Math.min(1, level * 2.6));
    const nz = c.createBufferSource(); nz.buffer = g.brown; nz.loop = true; const nl = c.createBiquadFilter(); nl.type = 'lowpass'; nl.frequency.value = 220; const ng = c.createGain(); nz.connect(nl); nl.connect(ng); send(g, ng, 1); env(ng, t, 0.18, Math.min(0.8, level * 1.8), len * 0.45); nz.start(t); nz.stop(t + len);
  }
  function sub(t, f, f2, d, level) { const g = G(), c = g.c, o = osc(c, 'sine', f), sg = c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d * 0.9); o.connect(sg); sg.connect(g.dry); env(sg, t, 0.04, level, d); o.start(t); o.stop(t + d + 0.1); }
  // a chord, in the chosen character: notes are semitones above A0; the filter opens to `bright` and closes; `bend` glides every note
  function chord(t, notes, { level = 0.1, a = 0.6, len = 4, bright = 1400, dark = 260, bend = 1, wet = 1, trem = 0 } = {}) {
    const g = G(), c = g.c, out = c.createGain();
    if (char === 'bass') { send(g, out, wet); out.gain.value = 1; notes.forEach((n, k) => bow(t + k * 0.012, N(n), { len: len * 0.9, level: level * 1.6 / (1 + k * 0.25), a: Math.max(0.1, a * 0.7), accent: 0.4, n: 3, bend, trem, dest: out })); return out; }
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = char === 'abyss' ? 3 : 0.5; lp.connect(out); send(g, out, wet);
    lp.frequency.setValueAtTime(dark, t); lp.frequency.exponentialRampToValueAtTime(bright, t + a); lp.frequency.exponentialRampToValueAtTime(dark, t + a + len * 0.8);
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(level, t + a); out.gain.setTargetAtTime(0.0001, t + a + len * 0.35, len / 3.5);
    return out;
    notes.forEach((n, k) => { const f = N(n), vg = c.createGain(); vg.gain.value = 1 / (1 + k * 0.2); vg.connect(lp);
      for (const dt of char === 'organ' ? [-4, 4] : [-11, 0, 9]) { const o = osc(c, 'sawtooth', f); if (char === 'organ') o.setPeriodicWave(g.organ); o.detune.value = dt; if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, t + a + len * 0.7); const og = c.createGain(); og.gain.value = char === 'organ' ? 0.5 : 0.28; o.connect(og); og.connect(vg); o.start(t); o.stop(t + a + len * 2); } });
  }
  // a Shepard tone: octaves gliding under a bell-shaped window, so it rises (dir 1) or falls (dir -1) and never arrives
  function shepard(t, d, dir = 1, level = 0.06, base = 30) {
    const g = G(), c = g.c, out = c.createGain(); send(g, out, 0.8); env(out, t, d * 0.4, level, d * 0.6);
    for (let i = 0; i < 7; i++) { const o = osc(c, 'triangle', base), og = c.createGain(); og.gain.value = 0; o.connect(og); og.connect(out);
      for (let s = 0; s <= 24; s++) { const u = s / 24, oct = ((i + dir * u * 1.5) % 7 + 7) % 7, x = (oct - 3.5) / 1.4, ts = t + u * d; o.frequency.linearRampToValueAtTime(base * Math.pow(2, oct), ts); og.gain.linearRampToValueAtTime(oct < 0.1 || oct > 6.9 ? 0 : Math.exp(-x * x), ts); }
      o.start(t); o.stop(t + d + 0.1); }
  }
  // a reversed swell: noise and the hall rising into the hit
  function swell(t, d, level = 0.12) { const g = G(), c = g.c, n = c.createBufferSource(); n.buffer = g.brown; n.loop = true; const bp = c.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.setValueAtTime(120, t); bp.frequency.exponentialRampToValueAtTime(1800, t + d); const gn = c.createGain(); n.connect(bp); bp.connect(gn); send(g, gn, 1); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(level, t + d); gn.gain.linearRampToValueAtTime(0.0001, t + d + 0.03); n.start(t); n.stop(t + d + 0.1); }
  // a clock (Interstellar's "Mountains" ticks): a dry wooden tick, close, nothing in the hall
  function tick(t, level = 0.12) { const g = G(), c = g.c, o = osc(c, 'sine', 1900), gn = c.createGain(); o.frequency.exponentialRampToValueAtTime(900, t + 0.02); o.connect(gn); gn.connect(g.dry); env(gn, t, 0.001, level, 0.035); o.start(t); o.stop(t + 0.08); }
  // two players' big beats inside 1.5 s fold into one (co-op: two braams at once is mud)
  const fold = (t) => { const g = G(); if (t - g.lastBraam < 1.5) return true; g.lastBraam = t; return false; };
  const now = () => Sound.ctx.currentTime + 0.01;

  // ── the moments: each calls the game's own sound where that sound carries the moment, and adds the score ──
  return {
    get char() { return char; }, set char(v) { char = v; }, N, braam, bow, ostinato, chord, shepard, swell, sub, tick,
    // a wave begins: the hall breathing in, then the braam with the taiko on it (the taikos were the whole of it)
    // (contrabass: Sawano's ostinato drives into it instead, a bar and a half)
    waveStart() { const t = now(); let h = t + 0.95;
      if (char === 'bass') h = t + ostinato(t, N(12), 6, 160) + 0.02; else { swell(t, 0.9, 0.14); chord(t, [12, 19, 24], { level: 0.035, a: 0.9, len: 0.3, bright: 700 }); }
      braam(h, N(12), 0.3, 4.5); Sound.taiko(h, 1.1); },
    // a heavy parry: Sound.parryHeavy untouched (its 45 ms cut, the ring and the bell under it; rule 3); under it, the room answering. A
    // sub punched into the dark, then a low chord blooming as the lights come back (no swell before it: a parry can't be foreseen; and no
    // slow motion, rule 2)
    parryHeavy(o = {}) { Sound.parryHeavy(o); const t = now() + 0.05; sub(t, 62, 34, 0.5, 0.55);
      chord(t + 0.06, [12, 19, 24, 31], { level: 0.07, a: 0.22, len: 1.6, bright: 1100, dark: 200 }); },
    // the charge (Vee's iai): each level stacks a note of the chord (root and octave, the fifth, the tenth) over a held floor, a Shepard
    // rising under it; the release (level 3's, approved) is kept, and cuts the stack dead, with a braam under the third
    chargeLevel(L) { Sound.say('iaiLevel', { L }); const t = now(), k = Math.min(L, 3);
      held.push(chord(t, [[12, 24], [31], [36, 40]][k - 1], { level: 0.05 + 0.015 * k, a: 0.08, len: 3, bright: 900 + 500 * k, dark: 400, trem: 9 + 3 * k }));
      sub(t, N(12), N(12), 1.4, 0.25 + 0.08 * k); shepard(t, 0.9, 1, 0.025 + 0.012 * k, 40); },
    release(L = 3) { const t = now(); for (const o of held.splice(0)) { o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0.0001, t + 0.03); }
      Sound.say('release', { L }); if (L >= 3 && !fold(t)) braam(t, N(8), 0.22, 3); },
    // the finisher: its crack, shing and the ring through the freeze, as now; on the release a braam falling a step, not the chirp alone
    finisherKill(hold = 0.14) { Sound.hush(0.3); Sound.finisherKill(hold); const t = now() + Math.max(0.06, hold); if (!fold(t)) braam(t, N(8), 0.2, 3.5, 0.89); },
    // the room's last body: a beat of near-silence, the braam, and the chord lifting to C major (the room is yours)
    lastKill() { Sound.hush(0.3); const t = now() + 0.32; // (the game hushes 0.3 s before it: game.js)
      if (!fold(t)) braam(t, N(12), 0.34, 5.5); chord(t + 0.25, [15, 22, 27, 31, 34], { level: 0.09, a: 1.2, len: 5, bright: 2200, dark: 300 }); sub(t + 0.3, N(15), N(15), 4, 0.18); },
    // a boss goes down: the two-note Inception braam (root, then a fourth below) and a long organ chord opening slowly; the gong kept
    bossFelled() { Sound.bossFelled(); const t = now() + 0.45; // the gong first, then the braams under its ring
      braam(t, N(12), 0.34, 3); braam(t + 1.35, N(7), 0.4, 6, 0.94); G().lastBraam = t + 1.35;
      chord(t + 1.6, [7, 14, 19, 23, 26, 31], { level: 0.11, a: 2.2, len: 7, bright: 2600, dark: 300 }); },
    // you die: the hush, then the A minor chord sinking a whole tone as its filter shuts, a sub falling, a Shepard falling forever
    death() { Sound.death(); const t = now() + 0.13; chord(t, [12, 19, 24, 27], { level: 0.11, a: 0.15, len: 4, bright: 900, dark: 120, bend: 0.89 }); sub(t, N(12), 31, 3, 0.5); shepard(t + 0.2, 3.5, -1, 0.05, 36); },
    // your partner falls: two low notes falling and a clock starting (Mountains): every second you don't reach them, heard
    partnerDown() { const t = now(); chord(t, [19, 24], { level: 0.08, a: 0.04, len: 0.9, bright: 900, dark: 300 }); chord(t + 0.35, [15, 22], { level: 0.08, a: 0.04, len: 2.2, bright: 700, dark: 200 }); sub(t, N(15), N(15), 2.5, 0.25);
      for (let i = 0; i < 6; i++) tick(t + 1 + i * 0.625, 0.08 + i * 0.012); },
    // back on their feet: a fifth rising in the organ, a soft braam, the clock gone
    reviveUp() { const t = now(); chord(t, [12, 19], { level: 0.07, a: 0.3, len: 1.4, bright: 1200 }); chord(t + 0.3, [19, 24, 28, 31], { level: 0.08, a: 0.5, len: 2.5, bright: 1800 }); braam(t + 0.3, N(12), 0.14, 2.5); },
  };
})();
