// ─── Counterstance 3D · music ────────────────────────────────────────────────
// A small synthesised orchestra and a sequencer, for the two ending songs (LORE 24).
// Both are ORIGINAL compositions. The user's reference tracks can't be used (no
// rights, 2026-09-25), so these keep only their shape: the key and mood, the tempo,
// and where the sections turn (RESEARCH.md, "The two songs for the ending").
// Melodies and arrangement are new.
//
//   VOW       A minor, 74 BPM, 4:42. Piano alone, strings enter (1:05), the big
//             section (2:06), a breath (3:05), heavy accents (3:21), the peak (4:26),
//             then it slams shut (4:42). Plays over the walk, the reveal and the barrage.
//   THE END   D minor, 136 BPM, 2:55. Full force from the first beat. A thinning
//             (1:26, the reactor), the build, the song's own silence (1:59.1), the hit
//             (2:00.0, the strike), and fifty seconds at full force (the planet).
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

  // THE END · D minor · 136 BPM
  mk.theEnd = () => {
    seed = 7; const S = Song(136, 176);
    const A = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A'], B = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'];
    const THEME = line('D5:1.5 A4:.5 D5:.5 E5:.5 F5:1 | E5:1 D5:1 A4:2 | Bb4:1.5 C5:.5 D5:1 F5:1 | E5:1.5 D5:.5 C5:1 G4:1 | A4:1 D5:1 F5:1 A5:1 | G5:1.5 F5:.5 E5:1 D5:1 | Bb4:1 D5:1 G5:1.5 F5:.5 | E5:2 C#5:1 A4:1');
    const COUNTER = line('F5:2 E5:1 D5:1 | D5:1.5 C5:.5 Bb4:2 | A4:1 C5:1 F5:1 A5:1 | G5:3 E5:1 | F5:1.5 E5:.5 D5:1 A4:1 | Bb4:1 D5:1 F5:1 Bb5:1 | A5:1.5 G5:.5 F5:1 E5:1 | E5:2 r:1 A4:1');
    const full = (bar, name, k = 1, o = {}) => { // one bar of the whole band on a chord
      const ch = chord(name), r2 = root(ch, 38), top = tones(ch, 62, 74);
      if (!o.noDrums) {
        for (const b of [0, 0.75, 2, 2.5]) S.add('kick', bar, b, 0, 0.2, k);
        for (const b of [1, 3]) S.add('snare', bar, b, 0, 0.2, 0.9 * k);
        for (let b = 0; b < 4; b += 0.5) S.add('hat', bar, b, 0, 0.1, (b % 1 ? 0.6 : 0.9) * k);
      }
      for (let b = 0; b < 4; b += 0.5) S.add('chug', bar, b, r2, 0.5, k, { mute: !(b === 0 || b === 2.5) });
      for (let b = 0; b < 4; b += 0.5) S.add('bass', bar, b, r2 - 12, 0.45, 0.9 * k);
      const cyc = [tones(ch, 62, 81)].flat(), pat = [0, 2, 1, 2]; // the 16th ostinato climbs the chord
      for (let i = 0; i < 16; i++) S.add('stacc', bar, i * 0.25, cyc[(pat[i % 4] + (i >> 2)) % cyc.length], 0.25, (i % 4 ? 0.7 : 1) * k);
      for (const n of top) S.add('choir', bar, 0, n, 4, 0.6 * k, { a: 0.3, r: 0.4 });
      if (!o.noStabs) for (const b of [0, 2.5]) for (const n of tones(ch, 55, 67)) S.add('brass', bar, b, n, 0.4, 0.8 * k, { r: 0.12 });
    };
    const bells = (bar, name, k = 1) => { const ch = chord(name), t = tones(ch, 74, 88); const p = [0, 2, 1, 3, 2, 1, 3, 2]; for (let i = 0; i < 8; i++) S.add('bell', bar, i * 0.5, t[p[i] % t.length], 0.5, 0.8 * k); };
    // 0:00, THE END: no intro. The first beat is the whole band and a braam.
    S.add('braam', 0, 0, 38, 3, 1); S.add('crash', 0, 0, 0, 1, 1); S.add('taiko', 0, 0, 0, 1, 1);
    for (let p = 0; p < 2; p++) for (let i = 0; i < 8; i++) { const bar = p * 8 + i; full(bar, A[i]); bells(bar, A[i]); if (i % 4 === 0) { S.add('taiko', bar, 0, 0, 1, 1); S.add('crash', bar, 0, 0, 1, 0.7); } }
    S.play('strings', 0, THEME, 1.1); S.play('brass', 8, THEME, 0.9, -12); S.play('strings', 8, THEME, 1.1, 12);
    full(16, 'Gm'); full(17, 'A'); S.add('braam', 17, 0, 45, 3, 0.9);
    // 0:32, development (bars 18–48): the counter-theme low in the horns, then high
    const dev = [...B, ...A, ...B, ...A];
    for (let i = 0; i < 31; i++) { const bar = 18 + i, n = dev[i % dev.length]; full(bar, n, 0.9, { noStabs: i % 8 > 5 }); if (i % 8 === 0) { S.add('crash', bar, 0, 0, 1, 0.8); S.add('taiko', bar, 0, 0, 1, 1); } }
    S.play('brass', 18, COUNTER, 1, -12); S.play('strings', 18, COUNTER, 0.9, -12);
    S.play('strings', 26, THEME, 1.1); S.play('choir', 26, THEME, 0.6);
    S.play('strings', 34, COUNTER, 1.1, 12); S.play('brass', 34, COUNTER, 0.9);
    S.play('strings', 42, THEME.slice(0, 16), 1.1, 12); S.play('brass', 42, THEME.slice(0, 16), 1);
    // 1:26, the thinning (bars 49–50): everything drops away; strings hold the A, a heart beats. (The reactor.)
    for (const n of [57, 64, 69, 73]) S.add('strings', 49, 0, n, 8, 0.9, { a: 0.1, r: 0.3 });
    S.add('drone', 49, 0, 33, 8, 1); for (let b = 0; b < 8; b += 1.5) S.add('heart', 49, b, 0, 1, 1);
    // 1:30, the build (bars 51–67): stepping up, the snare rolling faster, rising to the silence
    const BUILD = ['Dm', 'Dm', 'Eb', 'Eb', 'F', 'F', 'G', 'G', 'Bb', 'Bb', 'C', 'C', 'A', 'A', 'A', 'A', 'A'];
    for (let i = 0; i < 17; i++) {
      const bar = 51 + i, k = 0.55 + 0.45 * i / 16, ch = chord(BUILD[i]), r2 = root(ch, 38);
      for (const b of [0, 2]) S.add('taiko', bar, b, 0, 1, k);
      const cyc = tones(ch, 62, 81); for (let s = 0; s < 16; s++) S.add('stacc', bar, s * 0.25, cyc[(s + i) % cyc.length], 0.25, k);
      for (const n of tones(ch, 55, 76)) S.add('choir', bar, 0, n, 4, 0.5 + 0.5 * k, { a: 0.4, r: 0.3 });
      for (let b = 0; b < 4; b += 1) S.add('chug', bar, b, r2, 1, k * 0.9);
      S.add('bass', bar, 0, r2 - 12, 4, k);
      const div = i < 8 ? 1 : i < 12 ? 0.5 : i < 15 ? 0.25 : 0.125; // the roll tightens
      if (i < 16) for (let b = 0; b < 4; b += div) S.add('snare', bar, b, 0, 0.1, (0.35 + 0.5 * k) * (0.7 + 0.3 * (b / 4)));
    }
    S.play('strings', 51, line('A4:4 | A4:4 | Bb4:4 | Bb4:4 | C5:4 | C5:4 | D5:4 | D5:4 | F5:4 | F5:4 | G5:4 | G5:4 | A5:4 | A5:4 | A5:4 | A5:2'), 1.2);
    S.add('riser', 63, 0, 0, 17, 1);
    // the song's own silence: bar 67, beats 2–4 are empty (1:59.1). Then the hit.
    // 2:00, the hit (bar 68): everything, and fifty seconds at full force (the planet)
    S.add('braam', 68, 0, 38, 6, 1.2); S.add('crash', 68, 0, 0, 1, 1.2); S.add('taiko', 68, 0, 0, 1, 1.3); S.add('timp', 68, 0, 38, 1, 1);
    for (let i = 0; i < 8; i++) { const bar = 68 + i; full(bar, A[i], 1.1); bells(bar, A[i], 1.1); if (i % 2 === 0) S.add('crash', bar, 0, 0, 1, 0.8); if (i % 4 === 0) S.add('braam', bar, 0, 38, 3, 0.9); }
    S.play('strings', 68, THEME, 1.3, 12); S.play('brass', 68, THEME, 1.1); S.play('choir', 68, THEME, 0.8);
    const UP = ['Ebm', 'Ebm', 'Cb', 'Db', 'Ebm', 'Ebm', 'Abm', 'Bb']; // the lift: a semitone up
    for (let i = 0; i < 8; i++) { const bar = 76 + i; full(bar, UP[i], 1.15); bells(bar, UP[i], 1.1); if (i % 2 === 0) S.add('crash', bar, 0, 0, 1, 0.9); if (i % 4 === 0) S.add('braam', bar, 0, 39, 3, 1); }
    S.play('strings', 76, THEME, 1.3, 13); S.play('brass', 76, THEME, 1.15, 1); S.play('choir', 76, THEME, 0.85, 1);
    for (let i = 0; i < 8; i++) { const bar = 84 + i; full(bar, A[i], 1.15, { noStabs: true }); if (i % 2 === 0) { S.add('crash', bar, 0, 0, 1, 1); S.add('braam', bar, 0, 38, 4, 0.9); S.add('timp', bar, 0, 38, 1, 1); } }
    S.play('strings', 84, THEME.map((n) => ({ m: n.m, d: n.d })), 1.3, 12); S.play('choir', 84, THEME, 1, 0); S.play('brass', 84, COUNTER, 1.1, -12);
    // the end: Bb, C, then D minor held, and it falls away
    full(92, 'Bb', 1.1); full(93, 'C', 1.1); S.play('strings', 92, line('D5:2 F5:2 | E5:2 G5:2'), 1.3, 12);
    S.add('braam', 94, 0, 38, 8, 1.2); S.add('crash', 94, 0, 0, 1, 1.2); S.add('taiko', 94, 0, 0, 1, 1.3); S.add('timp', 94, 0, 38, 1, 1.2);
    // the shape: full from the start, quieter for the thinning, climbing through the build, a true
    // silence (everything, reverb included) for the last two beats of bar 67, then louder than before
    S.levels = [[0, 0], [S.at(49), 0], [S.at(49) + 0.3, -5], [S.at(51), -6], [S.at(67, 2), 0], [S.at(68), 1.5], [S.at(94), 1.5]];
    S.cuts = [[S.at(67, 2), S.at(68)]];
    for (const n of [62, 65, 69, 74, 77, 81]) { S.add('strings', 94, 0, n, 7, 1.2, { a: 0.05, r: 2 }); S.add('choir', 94, 0, n, 7, 0.8, { a: 0.1, r: 2 }); }
    S.add('bass', 94, 0, 26, 7, 1);
    return S;
  };

  // VOW · A minor · 74 BPM
  mk.vow = () => {
    seed = 3; const S = Song(74, 287);
    const V = ['Am', 'F', 'C', 'G', 'Am', 'Em', 'F', 'E'];
    const THEME = line('E5:2 D5:.5 C5:.5 B4:1 | C5:1.5 A4:.5 A4:2 | G4:1 C5:1 E5:1 D5:1 | D5:3 B4:1 | E5:1 A5:1.5 G5:.5 E5:1 | G5:1.5 E5:.5 B4:2 | C5:1 F5:1 E5:1 D5:1 | B4:2 G#4:1 E4:1');
    const CELLO = line('A3:4 | A3:2 C4:2 | E4:2 G4:2 | D4:2 B3:2 | C4:2 E4:2 | B3:2 G3:2 | A3:2 C4:2 | G#3:2 B3:2');
    const arps = (bar, name, k = 1) => { // the left hand: a broken chord, low to high and back
      const ch = chord(name), r = root(ch, 45), t = tones(ch, r + 7, r + 19);
      const seq = [r - 12, r - 5, r, t[0] ?? r + 7, t[1] ?? r + 12, t[2] ?? r + 16, t[1] ?? r + 12, t[0] ?? r + 7];
      for (let i = 0; i < 8; i++) S.add('piano', bar, i * 0.5, seq[i], i === 0 ? 4 : 1.5, (i === 0 ? 0.75 : 0.5) * k);
    };
    const pad = (bar, name, k = 1, bars = 1) => { const ch = chord(name); for (const n of tones(ch, 52, 69)) S.add('strings', bar, 0, n, 4 * bars, 0.55 * k, { a: 0.8, r: 1.2 }); S.add('strings', bar, 0, root(ch, 33), 4 * bars, 0.7 * k, { a: 0.6, r: 1.2, bright: 900 }); };
    const eight = (from, fn) => { for (let i = 0; i < 8; i++) fn(from + i, V[i], i); };
    // 0:00, the piano alone
    for (let i = 0; i < 4; i++) arps(i, V[i]);
    eight(4, (b, n) => arps(b, n)); S.play('piano', 4, THEME, 0.85);
    eight(12, (b, n) => arps(b, n)); S.play('piano', 12, THEME, 0.85); S.play('bell', 12, THEME, 0.6, 12); // the high layer joins (0:39)
    // 1:05, the strings enter
    eight(20, (b, n) => { arps(b, n, 0.9); pad(b, n, 0.8); }); S.play('strings', 20, CELLO, 0.9, 0, { bright: 1400 }); S.play('piano', 20, THEME, 0.8);
    eight(28, (b, n) => { arps(b, n, 0.9); pad(b, n, 1); }); S.play('strings', 28, THEME, 1, 0, { a: 0.15, r: 0.5 }); S.play('strings', 28, CELLO, 1, 0, { bright: 1400 });
    // 1:51, the rise (bars 36–38)
    for (const [b, n] of [[36, 'F'], [37, 'G'], [38, 'Esus']]) { arps(b, n, 1); pad(b, n, 1.2); S.add('timp', b, 0, 40, 1, 0.5 + (b - 36) * 0.25); }
    S.play('strings', 36, line('A4:2 C5:2 | B4:2 D5:2 | E5:3 G#5:1'), 1.2); S.add('crash', 38, 2, 0, 1, 0.4);
    // 2:06, the big section (bars 39–54)
    for (let p = 0; p < 2; p++) eight(39 + p * 8, (b, n, i) => {
      arps(b, n, 1); pad(b, n, 1.3); const ch = chord(n); for (const x of tones(ch, 57, 72)) S.add('choir', b, 0, x, 4, 0.55, { a: 0.5, r: 0.8 });
      for (const bt of [0, 2]) S.add('taiko', b, bt, 0, 1, bt ? 0.35 : 0.55); if (i % 4 === 0) { S.add('crash', b, 0, 0, 1, 0.5); S.add('timp', b, 0, root(ch, 38), 1, 0.7); }
    });
    S.play('strings', 39, THEME, 1.2, 12, { a: 0.12, r: 0.6 }); S.play('strings', 39, THEME, 1, 0, { a: 0.12, r: 0.6 }); S.play('piano', 39, THEME, 0.9, 12);
    S.play('strings', 47, THEME, 1.25, 12, { a: 0.12, r: 0.6 }); S.play('brass', 47, CELLO, 0.7, 12); S.play('piano', 47, THEME, 0.9, 12);
    for (const [b, n] of [[55, 'F'], [56, 'E']]) { arps(b, n, 0.8); pad(b, n, 0.8); }
    // 3:05, the breath (bars 57–61): the piano alone again, and the theme's first words
    for (let i = 0; i < 5; i++) arps(57 + i, ['Am', 'F', 'C', 'G', 'E'][i], 0.7);
    S.play('piano', 57, THEME.slice(0, 7), 0.7); S.add('strings', 59, 0, 64, 12, 0.35, { a: 2, r: 1.5 });
    // 3:21, the accents (bars 62–81): a heavy hit every two bars
    for (let p = 0; p < 2; p++) eight(62 + p * 8, (b, n, i) => {
      arps(b, n, 1.05); pad(b, n, 1.4); const ch = chord(n); for (const x of tones(ch, 57, 76)) S.add('choir', b, 0, x, 4, 0.65, { a: 0.4, r: 0.6 });
      S.add('taiko', b, 0, 0, 1, 0.6); S.add('taiko', b, 2, 0, 1, 0.4);
      if (i % 2 === 0) { S.add('timp', b, 0, root(ch, 38), 1, 1); S.add('crash', b, 0, 0, 1, 0.8); S.add('braam', b, 0, root(ch, 38), 2, 0.55); }
    });
    for (let i = 0; i < 4; i++) { const b = 78 + i, n = V[i]; arps(b, n, 1.05); pad(b, n, 1.4); S.add('taiko', b, 0, 0, 1, 0.6); if (i % 2 === 0) { S.add('timp', b, 0, root(chord(n), 38), 1, 1); S.add('crash', b, 0, 0, 1, 0.8); } }
    S.play('strings', 62, THEME, 1.3, 12, { a: 0.1, r: 0.5 }); S.play('brass', 62, THEME, 0.8); S.play('strings', 62, CELLO, 1.1, 0, { bright: 1400 });
    S.play('strings', 70, THEME, 1.35, 12, { a: 0.1, r: 0.5 }); S.play('choir', 70, THEME, 0.7, 12); S.play('brass', 70, CELLO, 0.9, 12);
    S.play('strings', 78, THEME.slice(0, 11), 1.3, 12, { a: 0.1, r: 0.5 });
    // 4:26, the peak (bars 82–86), then it slams shut on the downbeat of bar 87 (4:42.2)
    for (const [i, n] of [[0, 'F'], [1, 'G'], [2, 'Em'], [3, 'Am'], [4, 'E']].map(([i, n]) => [i, n])) {
      const b = 82 + i, ch = chord(n); arps(b, n, 1.15); pad(b, n, 1.6); for (const x of tones(ch, 57, 81)) S.add('choir', b, 0, x, 4, 0.8, { a: 0.3, r: 0.5 });
      S.add('taiko', b, 0, 0, 1, 0.8); S.add('taiko', b, 2, 0, 1, 0.6); S.add('timp', b, 0, root(ch, 38), 1, 1.1); S.add('crash', b, 0, 0, 1, 0.9); S.add('braam', b, 0, root(ch, 38), 3.5, 0.7);
    }
    S.play('strings', 82, line('C6:2 A5:2 | D6:2 B5:2 | E6:3 D6:1 | C6:1 B5:1 A5:2 | B5:2 G#5:2'), 1.45, 0, { a: 0.08, r: 0.4 });
    S.play('brass', 82, line('F5:4 | G5:4 | G5:4 | A5:4 | G#5:4'), 1);
    // the door: one last chord on the downbeat, cut almost at once
    S.add('timp', 87, 0, 45, 1, 1.2); S.add('taiko', 87, 0, 0, 1, 1.2);
    for (const n of [45, 57, 60, 64, 69, 72]) S.add('strings', 87, 0, n, 0.35, 1.3, { a: 0.01, r: 0.08 });
    // the shape: a quiet piano, the strings lifting it, the big section, the breath, the accents, the peak, the door
    S.levels = [[0, -12], [S.at(20), -12], [S.at(22), -7], [S.at(36), -6], [S.at(39), 0], [S.at(55), 0], [S.at(57), -12], [S.at(61), -11], [S.at(62), 0], [S.at(82), 1.5], [S.at(87) + 0.3, 1.5], [S.at(87) + 1.2, -40]];
    return S;
  };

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
    const c = Sound.ctx, dest = Sound.musicIn(); if (!c || !dest) return;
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
