// ─── Counterstance · the main theme, take 3: strings, braams, choir, drums ──
// The user, 2026-10-14, on take 2 (theme-space.mjs): "Not a fan of the clocks concept"; "that's alot of organ"; "Iam a fan
// of heavy strings, braams I think the term is, choir, drum. I ws fully prepared for big strings at 1:10 but I think you are
// using massive horns???". Then 72 tracks they love (RESEARCH "The user's music, measured"). What this take draws from them:
// - strings carry every big moment, sampled for real now (VSCO 2: spiccato, sustains, tremolo; the brass only growls under the braams);
// - no plain chords: add9, maj7, sus2 everywhere (all four MIDIs they sent do this; takes 1 and 2 played triads);
// - a piano alone at the start and the end (Greenpath, AoTs3-pf2, Lumière s'éteint), a wordless voice over it (Underneath the Spires);
// - Göransson's engine: low strings hammering the root in sixteenths under running violins (Can You Hear the Music);
// - Sawano's shape: from almost nothing to full in under a minute (Two Lives +33 dB, Before Lights Out +27), and a cut before
//   the biggest hit (in How I'd Kill, Heart of Steel, Dreamweaver, Inside, Lumière s'éteint);
// - an electric pulse under the orchestra (Devilman Crybaby, "roughly wht I want for this game");
// - Frieren the Slayer's 2:10, where the held notes move to a new, brighter chord: here the last climb turns to A major;
// - an ending that shuts like a door (Apple Seed, Another Name, Can You Hear the Music all fall 20 dB in seconds).
// The motif is takes 1 and 2's, in E minor and without the Phrygian note: E B | A G F# | E.
//
//   node dev/music/theme-strings.mjs        dev/music/out/strings.mp3 and its stems
'use strict';
import path from 'node:path';
import { Score, chord, tones, rootIn } from './score.mjs';

const S = Score({ bpm: 86, tracks: {
  piano:   { ch: 0,  prog: 0,   vol: 112, pan: 54, rev: 70,  gain: 4, stem: 'piano' },
  voice:   { ch: 1,  prog: 53,  vol: 96,  pan: 70, rev: 110, stem: 'voice' },   // one wordless voice
  choir:   { ch: 2,  prog: 52,  vol: 104, pan: 64, rev: 110, gain: -4, stem: 'voice' },
  vlnSpic: { ch: 3, sfz: 'ViolinEnsSpic.sfz',      vol: 110, pan: 38, rev: 60,  gain: 8, stem: 'engine' },
  vlaSpic: { ch: 3, sfz: 'ViolaEnsSpic.sfz',       vol: 100, pan: 76, rev: 60,  gain: 8, stem: 'engine' },
  vcSpic:  { ch: 3, sfz: 'CelloEnsSpic.sfz',       vol: 120, pan: 84, rev: 50,  gain: 9, stem: 'engine' },
  cbSpic:  { ch: 3, sfz: 'ContrabassSpic.sfz',     vol: 118, pan: 72, rev: 40,  gain: 8, stem: 'engine' },
  vln:     { ch: 3, sfz: 'ViolinEnsSusVib.sfz',    vol: 120, pan: 40, rev: 80,  gain: 4, stem: 'strings' },
  vla:     { ch: 3, sfz: 'ViolaEnsSusVib.sfz',     vol: 112, pan: 72, rev: 80,  gain: 4, stem: 'strings' },
  vc:      { ch: 3, sfz: 'CelloEnsSusVib.sfz',     vol: 120, pan: 86, rev: 70,  gain: 5, stem: 'strings' },
  cb:      { ch: 3, sfz: 'ContrabassSusVB.sfz',    vol: 118, pan: 70, rev: 60,  gain: 4, stem: 'strings' },
  vlnQ:    { ch: 3, sfz: 'ViolinEnsSusVib-Quiet.sfz', vol: 104, pan: 50, rev: 100, stem: 'strings' },
  trem:    { ch: 3, sfz: 'ViolinEnsTrem.sfz',      vol: 110, pan: 46, rev: 80,  gain: 3, stem: 'strings' },
  bones:   { ch: 3, sfz: 'TromboneSus.sfz',        vol: 104, pan: 70, rev: 60,  gain: -4, stem: 'braam' },
  tuba:    { ch: 3, sfz: 'TubaSus.sfz',            vol: 110, pan: 64, rev: 50,  gain: -4, stem: 'braam' },
  timp:    { ch: 3, sfz: 'Timpani.sfz',            vol: 120, pan: 60, rev: 70,  gain: -2, stem: 'drums' },
  rolls:   { ch: 3, sfz: 'TimpaniRolls.sfz',       vol: 116, pan: 60, rev: 70,  stem: 'drums' },
  perc:    { ch: 3, sfz: 'GM-StylePerc.sfz',       vol: 120, pan: 64, rev: 60,  gain: -3, stem: 'drums' },   // 36 bass drum, 38 snare, 46 gong, 49 crash
  taiko:   { ch: 11, prog: 116, vol: 120, pan: 64, rev: 50,  gain: -3, stem: 'drums' },
  braam:   { fx: true, vol: 110, pan: 64, rev: 50, gain: -9, stem: 'braam' },
  pulse:   { fx: true, vol: 96,  pan: 64, rev: 15, gain: -7, stem: 'electric' },
} });
// gain (dB) on top of vol: the mix measured per stem, bar by bar, so the strings lead (2026-10-14: braams were 11 dB over them)
const { note, cc, ramp, play, chords, bar } = S;

const A = ['Emadd9', 'Cmaj7', 'Gadd9', 'Dsus2', 'Emadd9', 'Cmaj7', 'Gadd9', 'D'];
const B = ['Emadd9', 'Cmaj7', 'Gadd9', 'G', 'Cmaj7', 'Am7', 'D', 'Emadd9'];
const B2 = ['Emadd9', 'Cmaj7', 'Gadd9', 'G', 'A', 'A', 'D', 'Emadd9'];  // the lift: two bars of A major where C was
const THEME_A = 'E5:3 B4:1 | B5:4 | A5:2 G5:1 F#5:1 | G5:2 D5:2 | E5:3 B4:1 | B5:3 C6:1 | B5:2 A5:1 G5:1 | F#5:4';
const THEME_B = 'E5:3 B4:1 | B5:4 | A5:2 G5:1 F#5:1 | G5:2 B5:2 | C6:3 B5:1 | A5:2 G5:2 | F#5:3 G5:1 | E5:4';
const THEME_B2 = 'E5:3 B4:1 | B5:4 | A5:2 G5:1 F#5:1 | G5:2 B5:2 | C#6:3 B5:1 | A5:2 E5:2 | F#5:3 G5:1 | E5:4';

S.setup();
// the piano's left hand: an arpeggio that climbs root, fifth, ninth, third (Dirtmouth's colour, its own shape)
function arp(tr, a, names, { lo = 40, vel = 60 } = {}) {
  names.forEach((c, i) => { const ch = chord(c), r = rootIn(ch, lo), th = ch.third; [0, 7, 14, 12 + th, 19, 14, 12 + th, 7].forEach((o, j) => note(tr, bar(a + i) + j * 0.5, 0.9, r + o, vel + (j === 0 ? 12 : 0))); });
}
// the engine: low strings on the root in sixteenths, accented 3+3+2 (Sawano's lean), the basses in eighths
const ACC = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
function engine(a, names, { vel = 0, basses = true } = {}) {
  names.forEach((c, i) => { const r = rootIn(chord(c), 40); for (let j = 0; j < 16; j++) note('vcSpic', bar(a + i) + j * 0.25, 0.22, r, (ACC[j] ? 104 : 70) + vel); if (basses) for (let j = 0; j < 8; j++) note('cbSpic', bar(a + i) + j * 0.5, 0.4, r - 12, (j % 4 === 0 ? 108 : 80) + vel); });
}
// the violins' running figure over it, eighths through the chord (Can You Hear the Music's way)
function run(tr, a, names, { lo = 64, hi = 83, vel = 84 } = {}) {
  names.forEach((c, i) => { const ns = tones(chord(c), lo, hi); [0, 1, 2, 3, 2, 1, 2, 4].forEach((k, j) => note(tr, bar(a + i) + j * 0.5, 0.45, ns[k % ns.length], vel + (j % 4 === 0 ? 14 : 0))); });
}
function pulse(a, names, step = 0.5, v = 0.7) { names.forEach((c, i) => { const r = rootIn(chord(c), 28); for (let x = 0; x < 4; x += step) S.fx('pulse', 'pulse', bar(a + i) + x, { m: r + (x % 2 === 1 ? 12 : 0), dur: step * 0.8, v: x % 1 === 0 ? v : v * 0.7 }); }); }
function sus(tr, a, names, lo, hi, vel, beats = 4) { chords(tr, bar(a), names, { lo, hi, vel, beats }); }
function roots(tr, a, names, lo, vel) { names.forEach((c, i) => note(tr, bar(a + i), 4, rootIn(chord(c), lo), vel)); }
function braam(beat, m = 28, v = 1) { S.fx('braam', 'braam', beat, { m, dur: 6, v }); S.fx('braam', 'boom', beat, { v: v * 0.9 }); for (const x of [m + 12, m + 19, m + 24]) note('bones', beat, 2.5, x, 120, false); note('tuba', beat, 3, m + 12, 124, false); note('timp', beat, 2, m + 12, 127, false); }
const TAIKO = [[0, 120], [0.75, 84], [1.5, 96], [2, 116], [2.5, 80], [3, 100], [3.5, 92], [3.75, 100]];
function drums(a, bars, { vel = 0, snare = false } = {}) {
  for (let i = 0; i < bars; i++) {
    for (const [x, v] of TAIKO) note('taiko', bar(a + i) + x, 0.5, x % 1 ? 45 : 38, v + vel);
    note('perc', bar(a + i), 1, 36, 120 + vel, false); note('perc', bar(a + i) + 2, 1, 36, 104 + vel, false);
    if (snare) { note('perc', bar(a + i) + 1, 0.5, 38, 96, false); note('perc', bar(a + i) + 3, 0.5, 38, 104, false); }
  }
}

// ── bars 0–7: the piano alone, then a voice over it, and the quietest strings ──
arp('piano', 0, A, { vel: 50 });
play('piano', bar(0), 'r:4 | E5:3 B4:1 | B5:4 | A5:2 G5:1 F#5:1 | E5:4 | r:4 | B5:2 A5:1 G5:1 | F#5:4', { vel: 70 });
play('voice', bar(4), 'E5:8 | D5:4 | F#5:4', { vel: 70 }); ramp('voice', bar(4), bar(6), 30, 110);
sus('vlnQ', 4, A.slice(4), 52, 64, 60); ramp('vlnQ', bar(4), bar(8), 20, 100);

// ── bars 8–15: the engine starts under the piano, quiet, and climbs; a pulse under it; the timpani on the ones ──
arp('piano', 8, A, { vel: 56 });
engine(8, A, { vel: -30 }); ramp('vcSpic', bar(8), bar(16), 50, 127); ramp('cbSpic', bar(8), bar(16), 40, 127);
run('vlnSpic', 12, A.slice(4), { vel: 70 }); ramp('vlnSpic', bar(12), bar(16), 60, 120);
pulse(12, A.slice(4), 0.5, 0.5);
for (let i = 8; i < 16; i++) note('timp', bar(i), 1.5, 40, 70 + (i - 8) * 7);
sus('vlnQ', 8, A, 55, 67, 64); sus('vla', 12, A.slice(4), 48, 60, 70); ramp('vla', bar(12), bar(16), 40, 110);
chords('choir', bar(12), A.slice(4), { lo: 52, hi: 64, vel: 60 }); ramp('choir', bar(12), bar(16), 30, 100);

// ── bars 16–31: the theme on the strings, twice; braams on the phrases, the drums in ──
for (const [a, names, theme] of [[16, A, THEME_A], [24, B, THEME_B]]) {
  braam(bar(a)); braam(bar(a + 4), 28, 0.85);
  note('perc', bar(a), 3, 49, 120, false);
  engine(a, names); run('vlnSpic', a, names, { lo: 69, hi: 88, vel: 80 }); run('vlaSpic', a, names, { lo: 57, hi: 72, vel: 76 });
  play('vln', bar(a), theme, { vel: 104 }); play('vla', bar(a), theme, { t: -12, vel: 100 });
  if (a === 24) play('vln', bar(a), theme, { t: 12, vel: 90 });
  sus('vc', a, names, 40, 52, 92); roots('cb', a, names, 28, 100);
  chords('choir', bar(a), names, { lo: 55, hi: 69 + (a === 24 ? 4 : 0), vel: 84 });
  drums(a, 8, { vel: a === 16 ? -16 : -6 }); pulse(a, names, 0.5, 0.7);
  arp('piano', a, names, { vel: 64 });
}
for (const k of ['choir', 'vla', 'vcSpic', 'cbSpic', 'vlnSpic']) cc(k, bar(16), 11, 120);

// ── bars 32–33: the gather. Tremolo strings swell on D, then B (the dominant), a timpani roll, a riser; then one beat of nothing ──
sus('trem', 32, ['Dsus2', 'B'], 54, 78, 100); ramp('trem', bar(32), bar(33) + 3, 30, 127);
sus('vc', 32, ['Dsus2', 'B'], 38, 50, 100); ramp('vc', bar(32), bar(33) + 3, 60, 127);
note('rolls', bar(32), 7, 47, 120, false); ramp('rolls', bar(32), bar(33) + 3, 40, 127);
engine(32, ['D', 'B'], { vel: 10 });
chords('choir', bar(32), ['Dsus2', 'B'], { lo: 54, hi: 71, vel: 96 });
S.fx('braam', 'riser', bar(32), { dur: 7, m: 40, v: 0.9 });
note('perc', bar(32), 7, 50, 110, false); // a cymbal swell
for (const k in S.T) { cc(k, bar(33) + 3, 11, 0); cc(k, bar(34) - 0.03, 11, 120); }

// ── bars 34–49: everything. The theme an octave up on the violins and in the violas, the low strings fff, braams every two bars ──
for (const [a, names, theme] of [[34, A, THEME_A], [42, B2, THEME_B2]]) {
  for (let i = 0; i < 8; i += 2) braam(bar(a + i), 28, i ? 0.9 : 1.1);
  note('perc', bar(a), 4, 46, 127, false); note('perc', bar(a), 3, 49, 127, false);
  engine(a, names, { vel: 14 }); run('vlnSpic', a, names, { lo: 72, hi: 91, vel: 96 }); run('vlaSpic', a, names, { lo: 60, hi: 76, vel: 92 });
  play('vln', bar(a), theme, { vel: 120 }); play('vln', bar(a), theme, { t: 12, vel: 110 }); play('vla', bar(a), theme, { vel: 112 });
  play('vc', bar(a), theme, { t: -24, vel: 116 }); roots('cb', a, names, 28, 120);  // the cellos sing it two octaves down: the heavy strings
  sus('vc', a, names, 40, 55, 112); sus('trem', a, names, 64, 81, 100);  // and the chords under it, bowed hard, with a tremolo on top
  chords('choir', bar(a), names, { lo: 57, hi: 76, vel: 110 });
  drums(a, 8, { vel: 6, snare: true }); pulse(a, names, 0.25, 0.8);
  arp('piano', a, names, { lo: 52, vel: 58 });
}
note('perc', bar(46), 3, 49, 127, false); // the crash on the A major

// ── bar 50: the door. One last hit, then nothing ──
braam(bar(50), 28, 1.2); note('perc', bar(50), 2, 49, 127, false); note('perc', bar(50), 4, 46, 127, false);
for (const [tr, lo, hi] of [['vln', 64, 88], ['vla', 52, 69], ['vc', 40, 55], ['cb', 28, 40], ['choir', 55, 76]]) chords(tr, bar(50), ['Emadd9'], { lo, hi, vel: 124, beats: 1.5 });
note('taiko', bar(50), 1, 38, 127, false); note('timp', bar(50), 2, 40, 127, false);

// ── bars 52–56: the piano alone again, with the voice, and the last low E ──
play('piano', bar(52), 'E5:2 B5:2 | A5:2 G5:1 F#5:1 | E5:6 | r:2', { vel: 64 });
for (const [i, c] of ['Emadd9', 'Cmaj7', 'Emadd9'].entries()) for (const m of tones(chord(c), 40, 52)) note('piano', bar(52 + i), 4, m, 46);
note('piano', bar(55), 6, 28, 70); note('piano', bar(55), 6, 35, 56);
play('voice', bar(53), 'B4:4 | E5:8', { vel: 60 }); ramp('voice', bar(53), bar(56), 90, 0);

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'strings', { rt60: 3.0, wet: 0.3 });
