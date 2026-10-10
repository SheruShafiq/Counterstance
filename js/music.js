// ─── Counterstance 3D · music ────────────────────────────────────────────────
// A small synthesised orchestra and a sequencer. It holds no songs right now: the two
// generated ending songs were removed on 2026-09-29 (the user is making the soundtrack
// with Suno; RESEARCH.md "The two songs for the ending" keeps the references' shape).
// It stays as the base for the adaptive score (CS-020).
//
// Music.play(name) / Music.stop(fade) in the game; Music.render(name) renders it
// offline to an AudioBuffer (for tests and for the user to listen to).
'use strict';

const Music = (() => {
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11 };
  const midi = (s) => { const m = /^([A-G][b#]?)(-?\d)$/.exec(s); return 12 * (+m[2] + 1) + PCS[m[1]]; };
  const chord = (name) => { const m = /^([A-G][b#]?)(m?)(sus)?$/.exec(name); return { pc: PCS[m[1]], iv: m[3] ? [0, 5, 7] : m[2] ? [0, 3, 7] : [0, 4, 7] }; };
  const root = (ch, lo) => { let n = lo + ((ch.pc - lo) % 12 + 12) % 12; return n; };
  const tones = (ch, lo, hi) => { const o = []; for (let n = lo; n <= hi; n++) if (ch.iv.some((i) => (n - ch.pc - i) % 12 === 0 || (n - ch.pc - i) % 12 === -0 || ((n - ch.pc - i) % 12 + 12) % 12 === 0)) o.push(n); return o; };
  // a line in text: "D5:1.5 A4:.5 r:1 |", durations in beats, bars marked by |
  const line = (s) => s.split(/\s+/).filter((w) => w && w !== '|').map((w) => { const [n, d] = w.split(':'); return { m: n === 'r' ? null : midi(n), d: +d }; });
  // a seeded random, so a render is the same every time
  let seed = 1; const rnd = () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ── instruments: each makes its own nodes into o.dry / o.wet ──────────────
  let NZ = null; // a noise buffer per context
  function noiseBuf(c) { if (NZ && NZ.c === c) return NZ.b; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NZ = { c, b }; return b; }
  function curve(k) { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; a[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return a; }
  const HARD = curve(30), SOFT = curve(4);
  function amp(c, o, t, wet = 0.3) { const g = c.createGain(); g.gain.value = 0; g.connect(o.dry); if (wet > 0) { const s = c.createGain(); s.gain.value = wet; g.connect(s); s.connect(o.wet); } return g; }
  function osc(c, type, f, t, end, dest, det = 0) { const x = c.createOscillator(); x.type = type; x.frequency.value = f; x.detune.value = det; x.connect(dest); x.start(t); x.stop(end); return x; }
  function noise(c, t, end, dest) { const s = c.createBufferSource(); s.buffer = noiseBuf(c); s.loop = true; s.connect(dest); s.start(t, Math.random()); s.stop(end); return s; }
  function vib(c, t, end, xs, rate = 5.2, cents = 5, delay = 0.35) { const l = c.createOscillator(); l.frequency.value = rate; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cents, t + delay + 0.3); l.connect(g); for (const x of xs) g.connect(x.detune); l.start(t); l.stop(end); }

  const I = {
    piano(c, o, t, m, d, v) { // three partials, a hammer, a brightness that fades, a damper at note-off
      v *= 0.55 + 0.45 * clamp01((m - 40) / 30); // the low strings are felt, not heard over everything
      const f = hz(m), T = clamp(3.2 * Math.pow(261 / f, 0.35), 0.9, 4.5), off = t + d, end = Math.min(t + T, off + 0.35) + 0.05;
      const g = amp(c, o, t, 0.35), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3; lp.connect(g);
      lp.frequency.setValueAtTime(Math.min(16000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.min(12000, f * 3), t + T * 0.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.12 * v, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0008, t + T);
      if (off < t + T) { g.gain.cancelScheduledValues(off); g.gain.setTargetAtTime(0.0001, off, 0.09); }
      osc(c, 'triangle', f, t, end, lp, -2); osc(c, 'sine', f, t, end, lp, 3);
      const p2 = c.createGain(); p2.gain.value = 0.35; p2.connect(lp); osc(c, 'sine', f * 2.001, t, end, p2);
      const p3 = c.createGain(); p3.gain.value = 0.12; p3.connect(lp); osc(c, 'sine', f * 3.004, t, end, p3);
      const h = c.createGain(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(9000, f * 5); bp.Q.value = 1.2; bp.connect(h); h.connect(g);
      h.gain.setValueAtTime(0.5, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.03); noise(c, t, t + 0.04, bp);
    },
    strings(c, o, t, m, d, v, { a = 0.35, r = 0.7, bright = 2600, wet = 0.45 } = {}) { // an ensemble: three detuned saws, bowed in, vibrato after the attack
      const f = hz(m), end = t + d + r + 0.1, g = amp(c, o, t, wet), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(bright, f * 7); lp.Q.value = 0.4; lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 * v, t + a); g.gain.setValueAtTime(0.06 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + r);
      vib(c, t, end, [osc(c, 'sawtooth', f, t, end, lp, -9), osc(c, 'sawtooth', f, t, end, lp, 0), osc(c, 'sawtooth', f, t, end, lp, 8)]);
    },
    stacc(c, o, t, m, d, v) { // the ostinato: short, bitten 16ths
      const f = hz(m), end = t + 0.22, g = amp(c, o, t, 0.25), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc(c, 'sawtooth', f, t, end, lp, -6); osc(c, 'sawtooth', f, t, end, lp, 6);
    },
    choir(c, o, t, m, d, v, { a = 0.6, r = 1 } = {}) { // "ah": two saws through vowel formants
      const f = hz(m), end = t + d + r + 0.1, g = amp(c, o, t, 0.7), mix = c.createGain(); mix.gain.value = 1;
      for (const [ff, q, w] of [[750, 6, 1], [1150, 7, 0.55], [2700, 9, 0.22]]) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = q; const gw = c.createGain(); gw.gain.value = w; mix.connect(b); b.connect(gw); gw.connect(g); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * v, t + a); g.gain.setValueAtTime(0.5 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + r);
      vib(c, t, end, [osc(c, 'sawtooth', f, t, end, mix, -6), osc(c, 'sawtooth', f, t, end, mix, 7)], 4.8, 7, 0.5);
    },
    brass(c, o, t, m, d, v, { r = 0.25 } = {}) { // the filter opens with the breath
      const f = hz(m), end = t + d + r + 0.05, g = amp(c, o, t, 0.35), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5; lp.connect(g);
      lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(600 + 2600 * v, t + 0.07); lp.frequency.exponentialRampToValueAtTime(900 + 900 * v, t + 0.4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07 * v, t + 0.04); g.gain.setValueAtTime(0.06 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + r);
      vib(c, t, end, [osc(c, 'sawtooth', f, t, end, lp, -5), osc(c, 'sawtooth', f, t, end, lp, 5)], 5, 3, 0.25);
    },
    chug(c, o, t, m, d, v, { mute = true } = {}) { // a distorted power chord (root, fifth, octave)
      const L = mute ? 0.13 : d, end = t + L + 0.12, g = amp(c, o, t, 0.08), pre = c.createGain(); pre.gain.value = 0.5;
      const sh = c.createWaveShaper(); sh.curve = HARD; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = mute ? 1400 : 2600; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;
      pre.connect(sh); sh.connect(hp); hp.connect(lp); lp.connect(g);
      for (const [k, det] of [[0, -7], [0, 7], [7, 0], [12, -4]]) osc(c, 'sawtooth', hz(m + k), t, end, pre, det);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 * v, t + 0.004); g.gain.setValueAtTime(0.06 * v, t + L - 0.03); g.gain.linearRampToValueAtTime(0, t + L + 0.08);
    },
    bass(c, o, t, m, d, v) {
      const f = hz(m), end = t + d + 0.1, g = amp(c, o, t, 0), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1 * v, t + 0.006); g.gain.setValueAtTime(0.085 * v, t + d - 0.03); g.gain.linearRampToValueAtTime(0, t + d + 0.05);
      osc(c, 'sawtooth', f, t, end, lp); const sb = c.createGain(); sb.gain.value = 0.6; sb.connect(lp); osc(c, 'sine', f / 2, t, end, sb);
    },
    bell(c, o, t, m, d, v) { // the high figure: a sine with two bell partials, long decay
      const f = hz(m), T = 2.2, g = amp(c, o, t, 0.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0005, t + T);
      osc(c, 'sine', f, t, t + T, g); const p = c.createGain(); p.gain.value = 0.3; p.connect(g); osc(c, 'sine', f * 2.76, t, t + T * 0.5, p); const q = c.createGain(); q.gain.value = 0.12; q.connect(g); osc(c, 'sine', f * 5.4, t, t + T * 0.3, q);
    },
    kick(c, o, t, m, d, v) {
      const g = amp(c, o, t, 0.05); g.gain.setValueAtTime(0.7 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      const x = osc(c, 'sine', 130, t, t + 0.4, g); x.frequency.setValueAtTime(130, t); x.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      const k = c.createGain(); k.gain.setValueAtTime(0.4 * v, t); k.gain.exponentialRampToValueAtTime(0.001, t + 0.012); k.connect(o.dry); noise(c, t, t + 0.015, k);
    },
    snare(c, o, t, m, d, v) {
      const g = amp(c, o, t, 0.25), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200; hp.connect(g);
      g.gain.setValueAtTime(0.45 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); noise(c, t, t + 0.22, hp);
      const b = amp(c, o, t, 0.1); b.gain.setValueAtTime(0.35 * v, t); b.gain.exponentialRampToValueAtTime(0.001, t + 0.1); const x = osc(c, 'triangle', 200, t, t + 0.12, b); x.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    },
    hat(c, o, t, m, d, v) {
      const L = d > 0.2 ? 0.3 : 0.05, g = amp(c, o, t, 0.1), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500; hp.connect(g);
      g.gain.setValueAtTime(0.16 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + L); noise(c, t, t + L + 0.02, hp);
    },
    taiko(c, o, t, m, d, v) { // the big drum: a deep, falling body and a skin slap
      const g = amp(c, o, t, 0.4); g.gain.setValueAtTime(0.9 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      const x = osc(c, 'sine', 95, t, t + 1.2, g); x.frequency.exponentialRampToValueAtTime(52, t + 0.25);
      const s = amp(c, o, t, 0.3), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(s); s.gain.setValueAtTime(0.6 * v, t); s.gain.exponentialRampToValueAtTime(0.001, t + 0.18); noise(c, t, t + 0.2, lp);
    },
    timp(c, o, t, m, d, v) {
      const f = hz(m), g = amp(c, o, t, 0.5); g.gain.setValueAtTime(0.7 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      const x = osc(c, 'sine', f * 1.02, t, t + 1.9, g); x.frequency.exponentialRampToValueAtTime(f, t + 0.1);
      const p = c.createGain(); p.gain.value = 0.25; p.connect(g); osc(c, 'sine', f * 1.5, t, t + 0.6, p);
      const s = amp(c, o, t, 0.3), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(s); s.gain.setValueAtTime(0.3 * v, t); s.gain.exponentialRampToValueAtTime(0.001, t + 0.12); noise(c, t, t + 0.14, lp);
    },
    crash(c, o, t, m, d, v) {
      const T = 2.4, g = amp(c, o, t, 0.5), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3800; hp.connect(g);
      g.gain.setValueAtTime(0.22 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + T); noise(c, t, t + T, hp);
    },
    braam(c, o, t, m, d, v) { // the huge low brass hit: a cluster of saws, driven, the filter opening
      const end = t + d + 0.6, g = amp(c, o, t, 0.5), pre = c.createGain(); pre.gain.value = 0.4;
      const sh = c.createWaveShaper(); sh.curve = SOFT; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; pre.connect(sh); sh.connect(lp); lp.connect(g);
      lp.frequency.setValueAtTime(250, t); lp.frequency.exponentialRampToValueAtTime(1800, t + 0.25); lp.frequency.exponentialRampToValueAtTime(500, t + d);
      for (const [k, det, w] of [[-12, 0, 0.5], [0, -8, 1], [0, 8, 1], [7, 0, 1], [12, 4, 1]]) { const x = c.createGain(); x.gain.value = w; x.connect(pre); osc(c, 'sawtooth', hz(m + k), t, end, x, det); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * v, t + 0.05); g.gain.exponentialRampToValueAtTime(0.05 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.5);
    },
    riser(c, o, t, m, d, v) { // noise rising into the hit, cut dead at the end
      const g = amp(c, o, t, 0.3), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5; bp.connect(g);
      bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(7000, t + d);
      g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.35 * v, t + d); g.gain.setValueAtTime(0, t + d + 0.005); noise(c, t, t + d + 0.01, bp);
    },
    heart(c, o, t, m, d, v) { // lub-dub
      for (const [k, dt] of [[1, 0], [0.7, 0.22]]) { const g = amp(c, o, t, 0.2); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(0.7 * v * k, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.25); const x = osc(c, 'sine', 70, t + dt, t + dt + 0.3, g); x.frequency.exponentialRampToValueAtTime(38, t + dt + 0.2); }
    },
    drone(c, o, t, m, d, v) { // a dark bed
      const f = hz(m), end = t + d + 1.2, g = amp(c, o, t, 0.5), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14 * v, t + 1); g.gain.setValueAtTime(0.14 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 1);
      osc(c, 'sawtooth', f, t, end, lp, -10); osc(c, 'sawtooth', f, t, end, lp, 10); osc(c, 'sine', f / 2, t, end, lp);
    },
  };

  // ── composing ──────────────────────────────────────────────────────────────
  function Song(bpm, len) {
    const S = { bpm, len, spb: 60 / bpm, ev: [], levels: [[0, 0]], cuts: [] }; // levels: [seconds, dB] ramped between; cuts: [from, to] of true silence
    S.at = (bar, beat = 0) => (bar * 4 + beat) * S.spb;
    S.add = (fn, bar, beat, m, beats, v, opt) => { const j = fn === 'piano' || fn === 'stacc' ? (rnd() - 0.5) * 0.012 : 0; S.ev.push({ t: Math.max(0, S.at(bar, beat) + j), fn, m, d: beats * S.spb, v: v * (0.92 + rnd() * 0.16), opt }); };
    S.play = (fn, bar, notes, v, shift = 0, opt) => { let b = 0; for (const n of notes) { if (n.m != null) S.add(fn, bar, b, n.m + shift, n.d * 0.97, v, opt); b += n.d; } };
    return S;
  }
  const mk = {};

  // The two generated songs ("Vow" and "The End") were removed on 2026-09-29, at the user's word:
  // "remove the current generated renditions of the two tracks ... keep the inspo somewhere saved".
  // The inspiration (the reference tracks' shape, measured) is in RESEARCH.md, "The two songs for the ending";
  // the user is bringing produced tracks (Suno) for the menu and combat. The engine above stays for CS-020.
  // A song is mk.name = () => { const S = Song(bpm, seconds); S.add(...) / S.play(...); S.levels = [...]; return S; }.

  // The prologue's one melody (prologue.js, CS-030; Storyboard, "Opening Montage": "a lullaby at birth, the same tune at every age, and
  // later the chorus of the club's song, which comes back for the Last Dance"). A guide in the synth until the user's own tracks come:
  // eight bars in G, the fourth chord in the seventh bar borrowed minor (C minor) for the ache. Three ages: a music box, a piano with
  // strings under it, the strings carrying it with a choir. The club's chorus and the Last Dance should carry this tune.
  const LULL = { mel: 'B4:1 A4:.5 G4:.5 D5:2 | C5:1 B4:.5 A4:.5 G4:2 | E4:1 G4:1 B4:1 A4:1 | A4:3 r:1 | B4:1 A4:.5 G4:.5 D5:2 | E5:1 D5:.5 C5:.5 B4:2 | C5:1 Eb5:1 D5:1 F#4:1 | G4:3 r:1',
    ch: [['G', 'G'], ['C', 'C'], ['Em', 'Em'], ['D', 'D'], ['G', 'G'], ['Em', 'C'], ['Cm', 'D'], ['G', 'G']] };
  const CHORD = { G: [43, 55, 59, 62], C: [48, 55, 60, 64], Em: [40, 55, 59, 64], D: [50, 57, 62, 66], Cm: [48, 55, 60, 63] };
  function lullaby(age) {
    const S = Song(72, 8 * 3 * 4 * (60 / 72) + 4), mel = line(LULL.mel);
    for (let pass = 0; pass < 3; pass++) {
      const b0 = pass * 8, last = pass === 2;
      if (age === 0) S.play('bell', b0, mel, last ? 0.4 : 0.5, 12);
      else if (age === 1) S.play('piano', b0, mel, 0.6, 12);
      else { S.play('strings', b0, mel, 0.9, 0, { a: 0.25, r: 1.1, bright: 3000 }); if (pass > 0) S.play('piano', b0, mel, 0.3, 12); }
      LULL.ch.forEach(([a, b], i) => { for (const [h, name] of [[0, a], [2, b]]) { const [r, ...up] = CHORD[name];
        if (age === 0) up.forEach((m, j) => S.add('piano', b0 + i, h + j * 0.33, m + 12, 1.6, 0.22));
        else if (age === 1) { S.add('bass', b0 + i, h, r - 12, 1.9, 0.3); up.forEach((m) => S.add('strings', b0 + i, h, m, 1.95, 0.32, { a: 0.6, r: 0.8, bright: 1800 })); up.forEach((m, j) => S.add('piano', b0 + i, h + 0.5 + j * 0.5, m + 12, 0.5, 0.2)); }
        else { S.add('bass', b0 + i, h, r - 12, 1.9, 0.4); up.forEach((m) => S.add('choir', b0 + i, h, m, 1.95, 0.22, { a: 0.8, r: 1 })); [0, 1, 2, 3].forEach((j) => S.add('piano', b0 + i, h + j * 0.5, up[j % up.length] + 12, 0.5, 0.22)); } } });
    }
    S.levels = [[0, -30], [2, 0], [S.len - 6, 0], [S.len, -40]];
    return S;
  }
  mk.lullaby = () => lullaby(0); mk.lullaby_teen = () => lullaby(1); mk.lullaby_adult = () => lullaby(2);

  // ── playing ────────────────────────────────────────────────────────────────
  const db = (x) => Math.pow(10, x / 20);
  function shape(S, lvl, cut, t0, from = 0) { // the song's volume shape and its silences, on the context's clock (t0 = song time 0)
    const L = S.levels, at = (t) => { let i = 0; while (i < L.length - 1 && L[i + 1][0] <= t) i++; if (i >= L.length - 1) return L[L.length - 1][1]; const [ta, a] = L[i], [tb, b] = L[i + 1]; return a + (b - a) * clamp01((t - ta) / (tb - ta)); };
    lvl.gain.setValueAtTime(db(at(from)), t0 + from);
    for (const [t, v] of L) if (t > from) lvl.gain.linearRampToValueAtTime(db(v), t0 + t);
    cut.gain.setValueAtTime(1, t0 + from);
    for (const [a, b] of S.cuts) if (b > from) { cut.gain.setValueAtTime(1, t0 + Math.max(from, a)); cut.gain.linearRampToValueAtTime(0, t0 + Math.max(from, a) + 0.012); cut.gain.setValueAtTime(0, t0 + b); cut.gain.linearRampToValueAtTime(1, t0 + b + 0.004); }
  }
  function chain(c, dest) { // the music's own room and glue
    const dry = c.createGain(), wet = c.createGain(), comp = c.createDynamicsCompressor(), out = c.createGain(), lvl = c.createGain(), cut = c.createGain();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25; comp.knee.value = 10;
    const cv = c.createConvolver(), L = Math.floor(c.sampleRate * 3), b = c.createBuffer(2, L, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.5); }
    cv.buffer = b; wet.gain.value = 0.35; wet.connect(cv); cv.connect(comp); dry.connect(comp); comp.connect(lvl); lvl.connect(cut); cut.connect(out); out.connect(dest);
    return { dry, wet, out, lvl, cut };
  }
  const cache = {};
  const song = (name) => (cache[name] ||= (() => { const S = mk[name](); S.ev.sort((a, b) => a.t - b.t); return S; })());
  let live = null;
  function play(name, { at = 0 } = {}) {
    const c = Sound.ctx, dest = Sound.musicIn(); if (!c || !dest || !mk[name]) return;
    stop(0.05);
    const S = song(name), o = chain(c, dest); o.out.gain.value = 0.7;
    live = { name, S, o, t0: c.currentTime + 0.1 - at, i: 0 }; shape(S, o.lvl, o.cut, live.t0, at);
    while (live.i < S.ev.length && S.ev[live.i].t < at) live.i++;
  }
  function stop(fade = 1.5) {
    if (!live) return; const c = Sound.ctx, g = live.o.out.gain;
    g.cancelScheduledValues(c.currentTime); g.setValueAtTime(g.value, c.currentTime); g.linearRampToValueAtTime(0, c.currentTime + fade);
    const o = live.o; setTimeout(() => { try { o.out.disconnect(); } catch (e) {} }, fade * 1000 + 3000); live = null;
  }
  function update() { // schedule what falls in the next half second
    if (!live) return; const c = Sound.ctx, ahead = c.currentTime + 0.5, { S, o, t0 } = live;
    while (live.i < S.ev.length && t0 + S.ev[live.i].t < ahead) { const e = S.ev[live.i++]; I[e.fn](c, o, Math.max(c.currentTime, t0 + e.t), e.m, e.d, e.v, e.opt); }
    if (live.i >= S.ev.length && c.currentTime > t0 + S.len) live = null;
  }
  async function render(name, from = 0, secs = null, sr = 44100) { // the whole song (or a stretch of it), offline
    const S = song(name), len = secs ?? S.len - from, c = new OfflineAudioContext(2, Math.ceil(sr * len), sr);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1; lim.knee.value = 0; lim.connect(c.destination);
    const o = chain(c, lim); o.out.gain.value = 0.6; shape(S, o.lvl, o.cut, -from, Math.max(0, from));
    for (const e of S.ev) if (e.t >= from && e.t < from + len) I[e.fn](c, o, e.t - from, e.m, e.d, e.v, e.opt);
    return c.startRendering();
  }
  function wav(buf) { // 16-bit stereo WAV, as a data URL
    const n = buf.length, ch = buf.numberOfChannels, dv = new DataView(new ArrayBuffer(44 + n * ch * 2)), w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, buf.sampleRate, true); dv.setUint32(28, buf.sampleRate * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * ch * 2, true);
    const d = [...Array(ch)].map((_, k) => buf.getChannelData(k)); let p = 44;
    for (let i = 0; i < n; i++) for (let k = 0; k < ch; k++) { const s = clamp(d[k][i], -1, 1); dv.setInt16(p, s < 0 ? s * 0x8000 : s * 0x7fff, true); p += 2; }
    const u8 = new Uint8Array(dv.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return 'data:audio/wav;base64,' + btoa(bin);
  }
  return { play, stop, update, render, wav, song, get playing() { return live ? live.name : null; }, get time() { return live ? Sound.ctx.currentTime - live.t0 : 0; } };
})();
