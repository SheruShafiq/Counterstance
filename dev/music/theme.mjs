// ─── Counterstance · the main theme, as a score ─────────────────────────────
// The first test of writing music as notes for real (sampled) instruments instead of the
// synth orchestra in js/music.js (the user, 2026-10-14: "write music as musical notes sheet.
// You become quite litteraly an orchestrator"; "use whatever the hell you want").
// It writes a General MIDI file, one track per section of the orchestra, then renders it with
// FluidSynth and the MuseScore General bank: the full mix, and one stem per layer
// (bed, pulse, ostinato, melody, string), the layers an adaptive score would mix live.
//
//   node dev/music/theme.mjs            writes dev/music/out/theme.mid, .wav, .mp3 and the stems
//   node dev/music/theme.mjs --midi     only the MIDI
//
// The idea: one motif, "the stance": a fifth drawn up, then a sigh down through the Phrygian
// second (D A | G F Eb | D), a Japanese colour over a Western orchestra. The koto is the
// withheld voice (RESEARCH, "Music that waits for the player"): it never plays until the silence
// at bar 24, and lands on the downbeat after it, the bowstring.
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const SF2 = process.env.SF2 || path.join(process.env.HOME, 'Library/Audio/Sounds/Banks/musescore/MuseScore_General.sf2');
const BPM = 80, PPQ = 480;

// ── notation: "D5:2 A5:2 | G5:1.5 F5:.5 Eb5:2", durations in beats, r a rest, | a bar line ──
const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = (s) => { const m = /^([A-G][b#]?)(-?\d)$/.exec(s); return 12 * (+m[2] + 1) + PCS[m[1]]; };
const line = (s) => s.split(/\s+/).filter((w) => w && w !== '|').map((w) => { const [n, d] = w.split(':'); return { m: n === 'r' ? null : midi(n), d: +d }; });
const CH = { m: [0, 3, 7], M: [0, 4, 7] };
const chord = (s) => { const m = /^([A-G][b#]?)(m?)$/.exec(s); return { pc: PCS[m[1]], iv: m[2] ? CH.m : CH.M }; };
const tones = (c, lo, hi, t = 0) => { const o = []; for (let n = lo; n <= hi; n++) if (c.iv.includes(((n - c.pc - t) % 12 + 12) % 12)) o.push(n); return o; };
const rootIn = (c, lo, t = 0) => lo + (((c.pc + t - lo) % 12) + 12) % 12;

// the seeded random, so a render is the same every time
let seed = 7; const rnd = () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ── the material ──
const THEME = 'D5:2 A5:2 | G5:1.5 F5:.5 Eb5:2 | D5:4 | r:2 F5:1 G5:1 | A5:3 C6:1 | Bb5:1.5 A5:.5 G5:1 F5:1 | E5:2 C#5:1 E5:1 | D5:4';
const THEME_CH = ['Dm', 'Eb', 'Dm', 'Bb', 'F', 'Gm', 'A', 'Dm'];
const BUILD_CH = ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'Eb', 'A'];
const BUILD_LINE = 'F5:4 | G5:4 | A5:4 | A5:2 C6:2 | D6:4 | E6:4 | Eb6:4 | E6:3 r:1';

// ── the orchestra: General MIDI programs (0-based), channels, and which stem each feeds ──
const T = {
  pad:      { ch: 0,  prog: 94,  vol: 70,  pan: 64,  rev: 90,  stem: 'bed' },      // halo pad: the synthetic half
  choir:    { ch: 1,  prog: 52,  vol: 84,  pan: 64,  rev: 100, stem: 'bed' },
  strings:  { ch: 2,  prog: 48,  vol: 92,  pan: 50,  rev: 80,  stem: 'bed' },
  shaku:    { ch: 3,  prog: 77,  vol: 100, pan: 70,  rev: 100, stem: 'melody' },   // shakuhachi
  horns:    { ch: 4,  prog: 60,  vol: 96,  pan: 44,  rev: 80,  stem: 'melody' },
  trumpets: { ch: 5,  prog: 56,  vol: 88,  pan: 80,  rev: 70,  stem: 'melody' },
  trombones:{ ch: 6,  prog: 57,  vol: 92,  pan: 84,  rev: 70,  stem: 'melody' },
  tremolo:  { ch: 7,  prog: 44,  vol: 78,  pan: 40,  rev: 80,  stem: 'bed' },
  cellos:   { ch: 8,  prog: 42,  vol: 104, pan: 58,  rev: 50,  stem: 'ostinato' },
  drums:    { ch: 9,  prog: 0,   vol: 100, pan: 64,  rev: 70,  stem: 'pulse' },
  bells:    { ch: 10, prog: 14,  vol: 74,  pan: 60,  rev: 110, stem: 'pulse' },
  taiko:    { ch: 11, prog: 116, vol: 118, pan: 64,  rev: 60,  stem: 'pulse' },
  timpani:  { ch: 12, prog: 47,  vol: 104, pan: 64,  rev: 70,  stem: 'pulse' },
  koto:     { ch: 13, prog: 107, vol: 100, pan: 74,  rev: 80,  stem: 'string' },   // the withheld voice
  violins:  { ch: 14, prog: 40,  vol: 90,  pan: 36,  rev: 80,  stem: 'melody' },
  synbass:  { ch: 15, prog: 38,  vol: 76,  pan: 64,  rev: 20,  stem: 'ostinato' },
};
for (const k in T) T[k].ev = [];
const tick = (beat) => Math.round(beat * PPQ);
function note(tr, beat, dur, m, vel, human = true) {
  if (m == null) return;
  const j = human ? Math.round((rnd() - 0.5) * 16) : 0, v = Math.max(1, Math.min(127, Math.round(vel + (human ? (rnd() - 0.5) * 10 : 0))));
  const a = Math.max(0, tick(beat) + j), b = Math.max(a + 1, tick(beat + dur) + j - 4);
  T[tr].ev.push({ t: a, o: 1, d: [0x90 | T[tr].ch, m, v] }, { t: b, o: 0, d: [0x80 | T[tr].ch, m, 0] });
}
function cc(tr, beat, n, v) { T[tr].ev.push({ t: tick(beat), o: 0, d: [0xb0 | T[tr].ch, n, Math.round(v)] }); }
function ramp(tr, b0, b1, v0, v1, n = 11) { for (let b = b0; b <= b1 + 1e-6; b += 0.25) cc(tr, b, n, v0 + (v1 - v0) * (b - b0) / (b1 - b0)); }
function play(tr, at, text, { t = 0, vel = 90, legato = 1 } = {}) { let b = at; for (const n of line(text)) { if (n.m != null) note(tr, b, n.d * legato, n.m + t, vel); b += n.d; } return b; }
function chords(tr, at, names, { lo, hi, t = 0, vel = 70, beats = 4 } = {}) { names.forEach((s, i) => { for (const m of tones(chord(s), lo, hi, t)) note(tr, at + i * beats, beats, m, vel); }); }
const OST = [0, 0, 7, 0, 12, 0, 7, 0], OSTV = [104, 66, 84, 66, 96, 66, 84, 74];
function ostinato(tr, at, names, { t = 0, lo = 36, vel = 0 } = {}) { names.forEach((s, i) => { const r = rootIn(chord(s), lo, t); OST.forEach((o, k) => note(tr, at + i * 4 + k * 0.5, 0.45, r + o, OSTV[k] + vel)); }); }
const D2 = 38, A2 = 45;
const HEART = [[0, 112, D2], [0.75, 72, A2], [2, 100, D2], [3.5, 82, A2]];
const FULL = [[0, 127, D2], [0.5, 72, A2], [1, 92, D2], [1.5, 72, A2], [2, 118, D2], [2.5, 70, A2], [2.75, 84, A2], [3, 104, D2], [3.5, 94, A2], [3.75, 98, A2]];
function taiko(at, bars, pat, vel = 0) { for (let i = 0; i < bars; i++) for (const [b, v, m] of pat) note('taiko', at + i * 4 + b, 0.5, m, v + vel); }
function koto(at, names, t = 0) { // the bowstring's arpeggio: up and back over the chord, eighths
  names.forEach((s, i) => { const ns = tones(chord(s), 62, 81, t).slice(0, 5), seq = [...ns, ...ns.slice(1, -1).reverse()]; for (let k = 0; k < 8; k++) note('koto', at + i * 4 + k * 0.5, 0.5, seq[k % seq.length], k % 4 === 0 ? 100 : 78); });
}
function hit(beat, t = 0) { // the landing: everything at once on one frame
  note('drums', beat, 2, 49, 120, false); note('drums', beat, 1, 35, 127, false); note('timpani', beat, 2, D2 + t, 127, false);
  for (const m of [38, 50, 57, 62, 69, 74]) note('koto', beat + (m - 38) * 0.004, 2, m + t, 118, false); // a strum, low to high
}

// ── the form (bars of 4 beats, 80 BPM: about 2:15) ──
const bar = (n) => n * 4;
for (const k in T) { cc(k, 0, 7, T[k].vol); cc(k, 0, 10, T[k].pan); cc(k, 0, 91, T[k].rev); cc(k, 0, 93, 20); cc(k, 0, 11, 110); }

// bar 0: the lead-in. A bell, the pad breathing in
note('bells', bar(0), 4, 62, 90); ramp('pad', 0, 4, 30, 110); chords('pad', bar(0), ['Dm'], { lo: 50, hi: 69, vel: 60 });

// bars 1–8, A: the shakuhachi alone over the pad. The theme, first said quietly
chords('pad', bar(1), THEME_CH, { lo: 50, hi: 69, vel: 58 });
play('shaku', bar(1), THEME, { vel: 92 });
ramp('choir', bar(5), bar(9), 40, 100); chords('choir', bar(5), THEME_CH.slice(4), { lo: 55, hi: 70, vel: 55 });

// bars 9–16, B: the pulse arrives. Cellos' ostinato, taiko heartbeat, the horns take the theme an octave down
ostinato('cellos', bar(9), THEME_CH, { vel: -10 });
taiko(bar(9), 8, HEART);
chords('strings', bar(9), THEME_CH, { lo: 45, hi: 64, vel: 62 });
play('horns', bar(9), THEME, { t: -12, vel: 96 });
play('shaku', bar(13), 'r:2 F6:1 G6:1 | A6:3 C7:1 | Bb6:1.5 A6:.5 G6:1 F6:1 | E6:4', { vel: 70 }); // an echo, high

// bars 17–24, C: the build. Tremolo strings, the violins climbing, choir open, taiko eighths, a timpani roll, then silence
ostinato('cellos', bar(17), BUILD_CH);
ostinato('synbass', bar(21), BUILD_CH.slice(4), { vel: -20 });
chords('tremolo', bar(17), BUILD_CH, { lo: 52, hi: 72, vel: 70 }); ramp('tremolo', bar(17), bar(24) + 2.9, 50, 127);
play('violins', bar(17), BUILD_LINE, { vel: 88 }); ramp('violins', bar(17), bar(24) + 2.9, 70, 127);
chords('choir', bar(17), BUILD_CH, { lo: 55, hi: 74, vel: 72 }); ramp('choir', bar(17), bar(24) + 2.9, 70, 127);
chords('strings', bar(17), BUILD_CH, { lo: 40, hi: 55, vel: 74 });
for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) note('taiko', bar(17 + i) + k * 0.5, 0.5, k % 2 ? A2 : D2, (k % 4 === 0 ? 112 : 80) + i * 2);
for (let k = 0; k < 28; k++) note('timpani', bar(23) + k * 0.25, 0.25, A2, 50 + k * 2.6, false); // the roll, to beat 3 of bar 24
for (const k in T) cc(k, bar(24) + 3, 11, 0); // the silence: one beat, everything out (RESEARCH: "silence is a weapon")
for (const k in T) cc(k, bar(25) - 0.02, 11, 110);

// bars 25–32, D: the bowstring. The koto lands, the theme at full force
function full(at, t, lift) {
  hit(bar(at), t);
  ostinato('cellos', bar(at), THEME_CH, { t }); ostinato('synbass', bar(at), THEME_CH, { t, vel: -10 });
  taiko(bar(at), 8, FULL);
  chords('strings', bar(at), THEME_CH, { lo: 50, hi: 74, t, vel: 80 });
  chords('choir', bar(at), THEME_CH, { lo: 57 + lift, hi: 76 + lift, t, vel: 84 });
  chords('pad', bar(at), THEME_CH, { lo: 38, hi: 50, t, vel: 50 });
  play('trumpets', bar(at), THEME, { t, vel: 104 });
  play('violins', bar(at), THEME, { t: t + 12, vel: 92 });
  play('horns', bar(at), THEME, { t: t - 12, vel: 108 });
  play('trombones', bar(at), THEME, { t: t - 24, vel: 104 });
  koto(bar(at), THEME_CH, t);
  for (let i = 0; i < 8; i += 2) note('drums', bar(at + i), 2, 52, 70); // a china, every other bar
}
full(25, 0, 0);
// bars 33–40, E: lifted a semitone (the way "The End" lifts at its climax), the choir higher
full(33, 1, 5);

// bars 41–44: the outro. One low hit, the bell, and the shakuhachi alone with the opening, a semitone up
note('taiko', bar(41), 2, D2 + 1, 120); note('timpani', bar(41), 3, D2 + 1, 110); note('bells', bar(41), 4, 63, 90);
chords('pad', bar(41), ['Dm', 'Eb', 'Dm', 'Dm'], { lo: 50, hi: 69, t: 1, vel: 55 });
play('shaku', bar(41), 'D5:2 A5:2 | G5:1.5 F5:.5 Eb5:2 | D5:4', { t: 1, vel: 86 });
note('koto', bar(44), 6, 51, 110); note('koto', bar(44) + 0.02, 6, 63, 96); // the last pluck, alone

// ── the MIDI file ──
const vlq = (n) => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
function trackBytes(evs, head = []) {
  evs = [...evs].sort((a, b) => a.t - b.t || a.o - b.o);
  const out = [...head]; let last = 0;
  for (const e of evs) { out.push(...vlq(e.t - last), ...e.d); last = e.t; }
  out.push(0, 0xff, 0x2f, 0);
  return [...Buffer.from('MTrk'), ...u32(out.length), ...out];
}
const u32 = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
function midiFile(keep) {
  const us = Math.round(60e6 / BPM);
  const tempo = trackBytes([], [0, 0xff, 0x51, 3, us >> 16, (us >> 8) & 255, us & 255, 0, 0xff, 0x58, 4, 4, 2, 24, 8]);
  const tracks = Object.entries(T).map(([k, tr]) => trackBytes(tr.ev.filter((e) => keep(tr) || (e.d[0] & 0xf0) === 0xb0), [0, 0xc0 | tr.ch, tr.prog]));
  return Buffer.from([...Buffer.from('MThd'), 0, 0, 0, 6, 0, 1, 0, tracks.length + 1, PPQ >> 8, PPQ & 255, ...tempo, ...tracks.flat()]);
}

fs.mkdirSync(OUT, { recursive: true });
const STEMS = ['bed', 'pulse', 'ostinato', 'melody', 'string'];
const files = [['theme', () => true], ...STEMS.map((s) => [`stem-${s}`, (tr) => tr.stem === s])];
for (const [name, keep] of files) fs.writeFileSync(path.join(OUT, `${name}.mid`), midiFile(keep));
console.log(`wrote ${files.length} MIDI files to ${OUT} (${bar(45) * 60 / BPM} s)`);
if (process.argv.includes('--midi')) process.exit(0);

// ── the render: FluidSynth with the bank's own reverb and chorus, then loudness to -14 LUFS ──
for (const [name] of files) {
  const mid = path.join(OUT, `${name}.mid`), wav = path.join(OUT, `${name}.wav`);
  execFileSync('fluidsynth', ['-ni', '-q', '-g', '0.5', '-r', '48000', '-R', '1', '-C', '1', '-F', wav, SF2, mid], { stdio: 'inherit' });
}
// one gain for the mix and its stems, so the stems sum back to the mix
const err = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${path.join(OUT, 'theme.wav')}" -af loudnorm=print_format=json -f null - 2>&1`], { encoding: 'utf8' });
const j = JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1));
const gain = -14 - +j.input_i; // to -14 LUFS; a limiter holds the peaks under -1 dBTP
console.log(`mix: ${(+j.input_i).toFixed(1)} LUFS, peak ${(+j.input_tp).toFixed(1)} dBTP; gain ${gain.toFixed(1)} dB for all`);
for (const [name] of files) {
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', path.join(OUT, `${name}.wav`), '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:attack=2:release=60:level=disabled`, '-c:a', 'libmp3lame', '-q:a', '2', path.join(OUT, `${name}.mp3`)]);
}
console.log('rendered', files.map(([n]) => `${n}.mp3`).join(', '));
