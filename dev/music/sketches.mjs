// ─── Counterstance · eight melody sketches on the user's palette ────────────
// The user, 2026-10-15, after the sound auditions: "Maybe synths arent the way lmao. Iam personally a fan of Drums, Piano,
// Violin, and heavy strings"; the 808 kit "really nice", the club kit "mad fun"; Smoothie (a sub bass) liked. On the ten
// ushio melodies: "overall no great melodies". So: one palette for all eight, the tunes the only thing that changes, each
// about 40 s. The palette: the Salamander grand, a solo violin (VSCO, EQ'd off its piercing top: core 5's "very piercing ow
// my ears"), the string section with heavy low strings (cellos and basses, spiccato or marcato), the 808 or club kit, and
// Smoothie (Surge XT) as sub only.
// Each melody grows from something the user liked, and keeps Devilman's semitone:
//   1 oath (a wide violin line falling by semitones)        2 seven (devil 4's 7/8 string riff, a piano tune over it)
//   3 call and answer (ushio 6: piano asks, violin answers)  4 waltz (core 5's waltz, darkened, then the strings take it)
//   5 riff (ushio 9's fun riff, pizzicato and piano)         6 hymn (devil 9's reveal: piano, then everything)
//   7 pursuit (running spiccato violins, a long line above)  8 the parry (core 2's cut, now on strings and piano)
//
//   node dev/music/sketches.mjs [1-8 ...]     dev/music/out/sketch-N.mp3
'use strict';
import path from 'node:path';
import { Score, chord, voicing, line } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const only = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const HALL = { rt60: 2.6, wet: 0.26, predelay: 0.03, send_hp: 220 };
const V = (f, o = {}) => ({ ch: 3, sfz: f, vol: 120, gain: 5, pan: 64, rev: 75, stem: 'strings', eq: [['lp', 8000]], ...o });
// measured on the first render: the sub and the string bed sat 13–18 dB over the melody (sub -6 to -9, bed -10 to -14,
// piano and violin -26): so the melody instruments up, the bed and the sub down
const PAL = (kit = '808') => ({
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 124, gain: 19, pan: 54, rev: 70, stem: 'piano' },
  solo: V('SViolinVib.sfz', { gain: 11, pan: 44, rev: 85, stem: 'violin', eq: [['hp', 200], ['peak', 3200, -5, 0.9], ['lp', 6500]] }),
  vln: V('ViolinEnsSusVib.sfz', { pan: 38 }), vla: V('ViolaEnsSusVib.sfz', { gain: -4, pan: 74 }),
  vc: V('CelloEnsSusVib.sfz', { gain: -1, pan: 82 }), cb: V('ContrabassSusVB.sfz', { gain: -1, pan: 70 }),
  vcs: V('CelloEnsSpic.sfz', { gain: 9, pan: 80, stem: 'heavy' }), cbs: V('ContrabassSpic.sfz', { gain: 8, pan: 70, stem: 'heavy' }),
  vlns: V('ViolinEnsSpic.sfz', { gain: 8, pan: 36 }), pizz: V('ViolinEnsPizz.sfz', { gain: 8, pan: 40 }), vcpizz: V('CelloEnsPizz.sfz', { gain: 8, pan: 80 }),
  dr: { ch: 9, sfz: `dirt-samples/kits/${kit}.sfz`, vol: 120, gain: -2, pan: 64, rev: 30, stem: 'drums' },
  sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -15, pan: 64, rev: 0, stem: 'sub', eq: [['lp', 180]], duck: { by: 'dr', db: 5 } },
});
const K = { kick: 36, rim: 37, snare: 38, clap: 39, hat: 42, open: 46, crash: 49 };
function play(S, tr, at, text, o = {}) { return S.play(tr, at, text, o); }
function hits(S, at, pattern, { vel = 110 } = {}) { for (const [x, k, v = vel] of pattern) S.note('dr', at + x, 0.3, K[k], v, false); }
const HALF = [[0, 'kick'], [1.75, 'kick', 90], [2, 'snare'], [0.5, 'hat', 70], [1.5, 'hat', 60], [2.5, 'hat', 70], [3, 'hat', 60], [3.5, 'hat', 75]];
const FOUR = [[0, 'kick'], [1, 'kick'], [2, 'kick'], [3, 'kick'], [1, 'clap', 100], [3, 'clap', 100], [0.5, 'hat', 80], [1.5, 'hat', 80], [2.5, 'hat', 80], [3.5, 'open', 70]];
function chordsOn(S, at, names, { beats = 4, low = true, mid = true, vel = 90 } = {}) {
  names.forEach((c, i) => { const ch = chord(c), a = at + i * beats;
    if (low) { S.note('cb', a, beats, voicing(ch, 28, 40)[0], vel + 10); S.note('vc', a, beats, voicing(ch, 40, 52)[0], vel + 6); }
    if (mid) S.voiced('vla', a, [c], { lo: 50, hi: 64, vel, beats }); });
}
function subLine(S, at, names, beats = 4) { names.forEach((c, i) => S.note('sub', at + i * beats, beats * 0.95, voicing(chord(c), 24, 36)[0], 100)); }
function pianoChords(S, at, names, { beats = 4, vel = 70, lo = 48, hi = 64 } = {}) { names.forEach((c, i) => { for (const m of voicing(chord(c), lo, hi)) S.note('piano', at + i * beats, beats, m, vel); }); }

const SK = {
  // 1 ── oath: the violin opens wide (a sixth up) and falls back by semitones; piano rocking E–F under it; marcato low strings
  1: () => { const S = Score({ bpm: 76, tracks: PAL('808') }); S.setup(); const bar = (n) => n * 4;
    const CH = ['Em', 'C', 'Am', 'B', 'Em', 'C', 'Am', 'Em'];
    for (let b = 0; b < 12; b++) for (let k = 0; k < 8; k++) S.note('piano', bar(b) + k / 2, 0.5, k % 2 ? 65 : 64, 58 + (k % 4 ? 0 : 10));
    play(S, 'solo', bar(2), 'B4:2 G5:2 | F#5:1 F5:1 E5:2 | C5:2 A5:2 | G#5:3 r:1 | B4:2 G5:2 | B5:1.5 Bb5:0.5 A5:2 | F5:2 E5:1 D#5:1 | E5:4', { vel: 100 });
    chordsOn(S, bar(2), CH, { vel: 96 }); subLine(S, bar(2), CH);
    for (let b = 6; b < 10; b++) hits(S, bar(b), HALF);
    S.note('dr', bar(10), 2, K.crash, 90, false); pianoChords(S, bar(10), ['Em'], { beats: 8, vel: 66 });
    return S; },
  // 2 ── seven: devil 4's heavy strings in 7/8 (eighths at 210), and a piano tune that breathes across the bar lines
  2: () => { const S = Score({ bpm: 210, tracks: PAL('club') }); S.setup();
    const RIFF = [[0, 40, 1], [1, 40, 0], [2, 41, 1], [3, 40, 0], [4, 43, 1], [5, 42, 0], [6, 40, 0]];
    for (let b = 0; b < 16; b++) { const a = b * 7; for (const [x, m, acc] of RIFF) { S.note('vcs', a + x, 0.8, m, acc ? 124 : 96); if (b >= 2) S.note('cbs', a + x, 0.8, m - 12, acc ? 120 : 90); }
      if (b >= 4) { for (const x of [0, 4]) S.note('dr', a + x, 0.3, K.kick, 118, false); S.note('dr', a + 2, 0.3, K.clap, 100, false); for (let k = 0; k < 7; k++) S.note('dr', a + k, 0.2, K.hat, k % 2 ? 60 : 80, false); }
      if (b >= 2 && b % 2 === 0) S.note('sub', a, 13, 28, 100); }
    play(S, 'piano', 4 * 7, 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7 | B4:3 E5:4 | G5:3 A5:2 Bb5:2 | A5:4 G5:3 | E5:7', { vel: 96 });
    play(S, 'solo', 8 * 7, 'B5:7 | Bb5:7 | A5:4 G5:3 | E5:7', { vel: 96 }); S.ramp('solo', 8 * 7, 10 * 7, 40, 115);
    return S; },
  // 3 ── call and answer: the piano asks with a semitone lean, the solo violin answers higher; the low strings walk beneath
  3: () => { const S = Score({ bpm: 92, tracks: PAL('808') }); S.setup(); const bar = (n) => n * 4;
    const CALL = 'E5:0.5 F5:0.5 E5:1 B4:2 | C5:1 B4:1 A4:2', ANS = 'A5:1 G#5:1 E5:2 | F5:1.5 E5:0.5 D#5:2', CALL2 = 'E5:0.5 F5:0.5 E5:1 C6:2 | B5:1 A5:1 G#5:2', ANS2 = 'A5:1 C6:1 B5:2 | E5:4';
    const CH = ['Am', 'E', 'Am', 'B', 'Am', 'E', 'F', 'E'];
    play(S, 'piano', bar(1), CALL, { vel: 92 }); play(S, 'solo', bar(3), ANS, { vel: 100 }); play(S, 'piano', bar(5), CALL2, { vel: 96 }); play(S, 'solo', bar(7), ANS2, { vel: 104 });
    chordsOn(S, bar(1), CH, { vel: 88 }); pianoChords(S, bar(3), CH.slice(2), { vel: 56, lo: 45, hi: 57 });
    for (let b = 5; b < 9; b++) hits(S, bar(b), [[0, 'kick'], [2.5, 'kick', 90], [1, 'rim', 80], [3, 'snare', 100], [0.5, 'hat', 60], [1.5, 'hat', 60], [2.5, 'hat', 60], [3.5, 'hat', 70]]);
    subLine(S, bar(5), CH.slice(4)); pianoChords(S, bar(9), ['Am'], { beats: 8, vel: 64 });
    return S; },
  // 4 ── waltz: core 5's waltz, darkened (F natural where it had F#), piano first; then the strings take it and the drums
  //      arrive in a slow half time
  4: () => { const S = Score({ bpm: 84, tracks: PAL('808') }); S.setup(); const W = 3;
    const MEL = 'E5:1 F5:1 G5:1 | B5:2 A5:1 | G5:1 F5:1 E5:1 | D5:3 | E5:1 F5:1 G5:1 | C6:2 B5:1 | A5:1 G5:1 F5:1 | E5:3';
    const CH = ['Em', 'G', 'Em', 'Dm', 'Em', 'C', 'Am', 'Em'];
    const waltz = (a, vel) => CH.forEach((c, i) => { const r = voicing(chord(c), 40, 52)[0], up = voicing(chord(c), 52, 66).slice(1, 4); S.note('piano', a + i * W, 1, r, vel + 10); for (const x of [1, 2]) for (const m of up) S.note('piano', a + i * W + x, 0.9, m, vel - 6); });
    play(S, 'piano', 0, MEL, { vel: 86 }); waltz(0, 60);
    play(S, 'solo', 24, MEL, { vel: 102 }); play(S, 'vln', 24, MEL, { t: -12, vel: 92 }); waltz(24, 54); chordsOn(S, 24, CH, { beats: W, vel: 94 });
    for (let k = 0; k < 8; k++) { S.note('dr', 24 + k * W, 0.3, K.kick, 112, false); S.note('dr', 24 + k * W + 2, 0.3, K.snare, 92, false); }
    subLine(S, 24, CH, W); play(S, 'piano', 48, 'E5:6', { vel: 70 }); S.note('piano', 48, 6, 40, 64);
    return S; },
  // 5 ── riff: a fun riff that slides up through Bb to B and tumbles down, on pizzicato strings doubled by the piano; club drums
  5: () => { const S = Score({ bpm: 112, tracks: PAL('club') }); S.setup(); const bar = (n) => n * 4;
    const RIFF = 'E4:0.5 G4:0.5 A4:0.5 Bb4:0.5 B4:1 D5:1 | E5:0.5 D5:0.5 B4:0.5 Bb4:0.5 A4:0.5 G4:0.5 E4:1';
    for (let r = 0; r < 6; r++) { const a = bar(1 + r * 2); play(S, 'pizz', a, RIFF, { t: r >= 4 ? 12 : 0, vel: 112 }); if (r >= 1) play(S, 'piano', a, RIFF, { vel: 82 }); if (r >= 2) play(S, 'vcpizz', a, 'E3:1 E3:1 G3:1 E3:1 | A2:1 A2:1 B2:1 B2:1', { vel: 110 }); }
    for (let b = 5; b < 13; b++) hits(S, bar(b), FOUR); subLine(S, bar(5), ['Em', 'Am', 'Em', 'Am', 'Em', 'Am', 'Em', 'B']);
    play(S, 'solo', bar(9), 'B5:2 Bb5:2 | A5:4 | G5:2 F#5:2 | E5:4', { vel: 100 });
    S.note('dr', bar(13), 2, K.crash, 100, false); play(S, 'pizz', bar(13), 'E4:1 E5:1', { vel: 118 });
    return S; },
  // 6 ── hymn: devil 9's reveal. The piano says the hymn alone; then violins, the whole section and the 808 under it, marcato
  6: () => { const S = Score({ bpm: 70, tracks: PAL('808') }); S.setup(); const bar = (n) => n * 4;
    const HYMN = 'E5:2 F#5:1 G5:1 | B5:2 A5:2 | G5:1 F#5:1 E5:1 D#5:1 | E5:4', HYMN2 = 'E5:2 F#5:1 G5:1 | C6:2 B5:2 | A5:1 G5:1 F5:1 E5:1 | D#5:2 E5:2';
    const CH = ['Em', 'G', 'C', 'B', 'Em', 'Am', 'F', 'B'];
    play(S, 'piano', 0, HYMN + ' | ' + HYMN2, { vel: 84 }); pianoChords(S, 0, CH, { vel: 58, lo: 43, hi: 57 });
    play(S, 'vln', bar(8), HYMN + ' | ' + HYMN2, { vel: 116 }); play(S, 'solo', bar(8), HYMN + ' | ' + HYMN2, { vel: 98 });  // in the violins' octave: an octave up it pierced (48% above 2 kHz)
    chordsOn(S, bar(8), CH, { vel: 116 }); subLine(S, bar(8), CH);
    for (let b = 8; b < 16; b++) hits(S, bar(b), [[0, 'kick', 124], [2, 'snare', 110], [2.75, 'kick', 90], [3.5, 'hat', 60]]);
    S.note('dr', bar(8), 3, K.crash, 110, false); S.voiced('vln', bar(16), ['Em'], { lo: 64, hi: 83, vel: 110, beats: 6 }); S.note('cb', bar(16), 6, 28, 118);
    return S; },
  // 7 ── pursuit: spiccato violins running a semitone figure in sixteenths, heavy low strings on the accents, club drums;
  //      above all of it the solo violin holds a long, slow line
  7: () => { const S = Score({ bpm: 140, tracks: PAL('club') }); S.setup(); const bar = (n) => n * 4;
    const RUN = [64, 65, 64, 71, 64, 65, 64, 70];
    for (let b = 0; b < 18; b++) { for (let k = 0; k < 16; k++) S.note('vlns', bar(b) + k / 4, 0.22, RUN[k % 8] + (b % 4 === 3 ? -2 : 0), k % 4 ? 90 : 116);
      if (b >= 2) for (const x of [0, 1.5, 2.5]) { S.note('vcs', bar(b) + x, 0.4, 40 + (b % 4 === 3 ? -2 : 0), 124); S.note('cbs', bar(b) + x, 0.4, 28 + (b % 4 === 3 ? -2 : 0), 120); }
      if (b >= 4) hits(S, bar(b), [[0, 'kick'], [1.5, 'kick', 100], [2.5, 'kick', 100], [1, 'clap', 100], [3, 'clap', 100], ...[0.5, 1.25, 1.75, 2.25, 3.5].map((x) => [x, 'hat', 70])]); }
    play(S, 'solo', bar(6), 'E6:8 | F6:4 E6:4 | B5:8 | Bb5:4 A5:4 | E6:8 | G6:4 F#6:4 | F6:8', { vel: 104 });
    subLine(S, bar(4), Array(14).fill('Em')); S.note('dr', bar(18), 2, K.crash, 110, false); S.note('cbs', bar(18), 1, 28, 127); S.note('vcs', bar(18), 1, 40, 127);
    return S; },
  // 8 ── the parry: a rising phrase cut dead every bar, half a beat of nothing, then a struck accent (rim and crash) and the
  //      heavy strings on the landing note; the cuts come closer together as it climbs
  8: () => { const S = Score({ bpm: 96, tracks: PAL('808') }); S.setup(); const bar = (n) => n * 4;
    const PH = [['E5:1 G5:1 B5:1 r:0.5 C6:0.5', 'Em'], ['B5:3 r:0.5 A5:0.5', 'C'], ['A5:1 G5:1 E5:1 r:0.5 F5:0.5', 'Am'], ['E5:3 r:0.5 B4:0.5', 'B'],
                ['E5:1 G5:1 B5:1 r:0.5 D6:0.5', 'Em'], ['C6:2 r:0.5 B5:0.5 r:0.5 Bb5:0.5', 'C'], ['A5:1 C6:1 r:0.5 E6:0.5 r:0.5 F6:0.5', 'Am'], ['E6:4', 'Em']];
    PH.forEach(([mel, c], i) => { const a = bar(i + 1);
      play(S, 'piano', a, mel, { vel: 94 }); if (i >= 2) play(S, 'solo', a, mel, { vel: 102 });
      for (const [tr, lo, hi] of [['vla', 52, 66], ['vc', 40, 55]]) S.voiced(tr, a, [c], { lo, hi, vel: 96, beats: 3 });
      S.note('cb', a, 3, voicing(chord(c), 28, 40)[0], 110);
      if (i < 7) { for (const k of ['vla', 'vc', 'cb', 'solo', 'sub']) { S.cc(k, a + 3, 11, 0); S.cc(k, a + 3.48, 11, 120); }
        S.note('dr', a + 3.5, 0.3, K.rim, 120, false); S.note('dr', a + 3.5, 1, K.crash, 80, false); S.note('cbs', a + 3.5, 0.4, voicing(chord(c), 28, 40)[0], 127); }
      if (i >= 4) hits(S, a, [[0, 'kick', 118], [2, 'snare', 100], [1.5, 'hat', 60], [2.5, 'hat', 60]]); S.note('sub', a, 3, voicing(chord(c), 24, 36)[0], 100); });
    return S; },
};
for (const [n, make] of Object.entries(SK)) if (!only.length || only.includes(+n)) make().render(OUT, `sketch-${n}`, HALL);
