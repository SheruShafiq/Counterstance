// ─── Counterstance · sketches 5–8 rebuilt on Spitfire ───────────────────────
// After sketch 2 on Spitfire (2026-10-15: "impressive in terms of audio quality ... the depth of instruments in the
// background is very impressive, the most coherent so far ... the quality jump is noticeable for sure"), the four sketches
// the user liked except for their violin ("the violin ruins it") get the same treatment: BBC SO Discover strings, no solo
// violin, the violins written the way the user's references play theirs (docs/guide/music.md: low and middle, busy, steps
// with semitone neighbours), long notes with a spiccato under each start, and endings that ring instead of stopping
// (sketch 3's "suddenly nothing", sketch 6's "The ending is also bad", sketch 2's piano that "abruptly stopped").
//   5 riff (comedy: "VERY FUN FUN OPENER! OH MY GOD THE DRUMS!")   6 hymn ("impactful opening! Very ff7 like")
//   7 pursuit ("nice and intense")                                 8 the parry ("very unique I liked this alot")
//
//   node dev/music/sketches-bbc.mjs [5-8 ...]     dev/music/out/sketch-N-bbc.mp3
'use strict';
import path from 'node:path';
import { Score, chord, voicing, line } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const only = process.argv.slice(2).filter((a) => /^\d$/.test(a)).map(Number);
const HALL = { rt60: 2.0, wet: 0.16, predelay: 0.02, send_hp: 220 };   // Discover's mix already has its hall (Maida Vale)
const B = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, vol: 120, pan: 64, rev: 20, stem: 'strings', ...o });
const PAL = (kit, use) => {
  const all = {
    vl: B('Violins 1/Long', { pan: 40, stem: 'violins' }), vls: B('Violins 1/Short Spiccato', { gain: 3, pan: 40, stem: 'violins' }), vlp: B('Violins 1/Short Pizzicato', { gain: 4, pan: 40, stem: 'violins' }),
    v2: B('Violins 2/Long', { pan: 52, stem: 'violins' }), v2s: B('Violins 2/Short Spiccato', { gain: 3, pan: 52, stem: 'violins' }),
    va: B('Violas/Long', { pan: 74 }), vas: B('Violas/Short Spiccato', { gain: 3, pan: 74 }),
    vc: B('Celli/Long', { pan: 82, stem: 'heavy' }), vcs: B('Celli/Short Spiccato', { gain: 2, pan: 82, stem: 'heavy' }), vcp: B('Celli/Short Pizzicato', { gain: 4, pan: 82, stem: 'heavy' }),
    cb: B('Basses/Long', { pan: 70, stem: 'heavy' }), cbs: B('Basses/Short Spiccato', { gain: 2, pan: 70, stem: 'heavy' }),
    piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 124, gain: 18, pan: 54, rev: 60, stem: 'piano' },
    dr: { ch: 9, sfz: `dirt-samples/kits/${kit}.sfz`, vol: 120, gain: -3, pan: 64, rev: 20, stem: 'drums' },
    sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -15, pan: 64, rev: 0, stem: 'sub', eq: [['lp', 180]], duck: { by: 'dr', db: 5 } },
  };
  return Object.fromEntries(use.map((k) => [k, all[k]]));   // only the instruments a sketch uses: each Discover instance costs a load
};
const K = { kick: 36, rim: 37, snare: 38, clap: 39, hat: 42, open: 46, crash: 49 };
function hits(S, at, pattern) { for (const [x, k, v = 110] of pattern) S.note('dr', at + x, 0.3, K[k], v, false); }
// a line on the long violins with a spiccato under each note's start (Discover's longs take ~0.55 s to speak)
function sung(S, long, spic, at, text, { t = 0, vel = 110 } = {}) { let b = at; for (const n of line(text)) { if (n.m != null) { S.note(long, b, n.d * 0.97, n.m + t, vel); if (spic) S.note(spic, b, 0.3, n.m + t, vel - 14); } b += n.d; } return b; }
function low(S, at, names, { beats = 4, vel = 104, spic = false } = {}) {
  names.forEach((c, i) => { const ch = chord(c), a = at + i * beats, r = voicing(ch, 28, 40)[0];
    if (spic) for (let x = 0; x < beats; x += 0.5) { S.note('vcs', a + x, 0.4, r + 12, x % 1 ? 92 : 116); S.note('cbs', a + x, 0.4, r, x % 1 ? 88 : 112); }
    else { S.note('cb', a, beats, r, vel); S.note('vc', a, beats, r + 12, vel - 4); } });
}
const ring = (S, at, notes, beats = 12, vel = 84) => notes.forEach((m) => S.note('piano', at, beats, m, vel));   // an ending that rings

const SK = {
  // 5 ── riff: the fun riff on pizzicato violins with the piano, cello pizzicato under it, the club kit four on the floor;
  //      the solo violin's long line is now the violins' spiccato answering the riff, low
  5: () => { const S = Score({ bpm: 112, tracks: PAL('club', ['vlp', 'vls', 'vcp', 'piano', 'dr', 'sub']) }); S.setup(); const bar = (n) => n * 4;
    const RIFF = 'E4:0.5 G4:0.5 A4:0.5 Bb4:0.5 B4:1 D5:1 | E5:0.5 D5:0.5 B4:0.5 Bb4:0.5 A4:0.5 G4:0.5 E4:1';
    for (let r = 0; r < 6; r++) { const a = bar(1 + r * 2); S.play('vlp', a, RIFF, { t: r >= 4 ? 12 : 0, vel: 116 }); if (r >= 1) S.play('piano', a, RIFF, { vel: 80 }); if (r >= 2) S.play('vcp', a, 'E3:1 E3:1 G3:1 E3:1 | A2:1 A2:1 B2:1 B2:1', { vel: 114 }); }
    for (let b = 5; b < 13; b++) hits(S, bar(b), [[0, 'kick'], [1, 'kick'], [2, 'kick'], [3, 'kick'], [1, 'clap', 100], [3, 'clap', 100], [0.5, 'hat', 80], [1.5, 'hat', 80], [2.5, 'hat', 80], [3.5, 'open', 70]]);
    for (let b = 5; b < 13; b++) S.note('sub', bar(b), 3.8, b % 2 ? 33 : 28, 100);
    S.play('vls', bar(9), 'B4:0.5 Bb4:0.5 B4:0.5 r:0.5 A4:0.5 Ab4:0.5 A4:1 | G4:0.5 F#4:0.5 G4:0.5 r:0.5 F4:0.5 E4:0.5 E4:1 | B4:0.5 Bb4:0.5 B4:0.5 r:0.5 C5:0.5 B4:0.5 Bb4:1 | A4:0.5 G#4:0.5 A4:0.5 r:0.5 G4:0.5 F#4:0.5 E4:1', { vel: 112 });
    S.note('dr', bar(13), 2, K.crash, 100, false); S.note('dr', bar(13), 0.3, K.kick, 118, false); S.play('vlp', bar(13), 'E4:1 E5:1', { vel: 120 }); S.note('vcp', bar(13), 1, 28, 120); ring(S, bar(13) + 1, [40, 52], 8, 70);
    return S; },
  // 6 ── hymn: the piano alone first (the "impactful ... ff7 like" opening), then the hymn on the violins an octave lower than
  //      the solo had it, violas a third under, celli and basses holding, the 808; a closing that holds E minor and rings
  6: () => { const T6 = PAL('808', ['vl', 'vls', 'va', 'vc', 'cb', 'piano', 'dr', 'sub']); T6.vc.gain = -5; T6.cb.gain = -5; T6.sub.gain = -20;   // measured: the low strings 5 dB over the hymn
    const S = Score({ bpm: 70, tracks: T6 }); S.setup(); const bar = (n) => n * 4;
    const HYMN = 'E5:2 F#5:1 G5:1 | B5:2 A5:2 | G5:1 F#5:1 E5:1 D#5:1 | E5:4', HYMN2 = 'E5:2 F#5:1 G5:1 | C6:2 B5:2 | A5:1 G5:1 F5:1 E5:1 | D#5:2 E5:2';
    const CH = ['Em', 'G', 'C', 'B', 'Em', 'Am', 'F', 'B'];
    S.play('piano', 0, HYMN + ' | ' + HYMN2, { vel: 84 }); CH.forEach((c, i) => voicing(chord(c), 43, 57).forEach((m) => S.note('piano', bar(i), 4, m, 58)));
    sung(S, 'vl', 'vls', bar(8), HYMN + ' | ' + HYMN2, { t: -12, vel: 116 });
    CH.forEach((c, i) => S.voiced('va', bar(8 + i), [c], { lo: 50, hi: 62, vel: 100 })); low(S, bar(8), CH, { vel: 112 });
    CH.forEach((c, i) => S.note('sub', bar(8 + i), 3.8, voicing(chord(c), 24, 36)[0], 100));
    for (let b = 8; b < 16; b++) hits(S, bar(b), [[0, 'kick', 124], [2, 'snare', 108], [2.75, 'kick', 88], [3.5, 'hat', 60]]);
    S.note('dr', bar(8), 3, K.crash, 108, false);
    // the close: E minor held two bars on everything, then the piano left ringing
    S.voiced('va', bar(16), ['Em'], { lo: 52, hi: 64, vel: 104, beats: 8 }); S.note('vl', bar(16), 8, 64, 104); S.note('vc', bar(16), 8, 40, 108); S.note('cb', bar(16), 8, 28, 110);
    S.note('dr', bar(16), 0.3, K.kick, 118, false); ring(S, bar(16), [40, 47, 52, 55, 59], 14, 70);
    return S; },
  // 7 ── pursuit: the violins' spiccato run, celli and basses hammering the accents, the club kit; the long line above is now
  //      the second violins and violas an octave apart, low (E4 and E3), each note bitten in by a spiccato
  7: () => { const T7 = PAL('club', ['vls', 'v2', 'v2s', 'va', 'vcs', 'cbs', 'dr', 'sub', 'piano']); T7.vcs.gain = -3; T7.cbs.gain = -3; T7.v2.gain = 4;   // measured: the heavy strings 5 dB over the long line
    const S = Score({ bpm: 140, tracks: T7 }); S.setup(); const bar = (n) => n * 4;
    const RUN = [64, 65, 64, 71, 64, 65, 64, 70];
    for (let b = 0; b < 18; b++) { for (let k = 0; k < 16; k++) S.note('vls', bar(b) + k / 4, 0.22, RUN[k % 8] + (b % 4 === 3 ? -2 : 0) - 12, k % 4 ? 92 : 118);
      if (b >= 2) for (const x of [0, 1.5, 2.5]) { S.note('vcs', bar(b) + x, 0.4, 40 + (b % 4 === 3 ? -2 : 0), 124); S.note('cbs', bar(b) + x, 0.4, 28 + (b % 4 === 3 ? -2 : 0), 120); }
      if (b >= 4) hits(S, bar(b), [[0, 'kick'], [1.5, 'kick', 100], [2.5, 'kick', 100], [1, 'clap', 100], [3, 'clap', 100], ...[0.5, 1.25, 1.75, 2.25, 3.5].map((x) => [x, 'hat', 70])]);
      if (b >= 4) S.note('sub', bar(b), 3.8, 28, 100); }
    const LONG = 'E5:8 | F5:4 E5:4 | B4:8 | Bb4:4 A4:4 | E5:8 | G5:4 F#5:4 | F5:8';
    sung(S, 'v2', 'v2s', bar(6), LONG, { t: -12, vel: 116 }); S.play('va', bar(6), LONG, { t: -24, vel: 110 });
    S.note('dr', bar(18), 2, K.crash, 110, false); S.note('cbs', bar(18), 1, 28, 127); S.note('vcs', bar(18), 1, 40, 127); ring(S, bar(18), [28, 40], 10, 90);
    return S; },
  // 8 ── the parry: the piano's rising phrase cut dead every bar, half a beat of nothing, then a struck accent (rim, crash) and
  //      the heavy strings on the landing note; the violins double the phrase an octave lower, bitten in, instead of the solo
  8: () => { const S = Score({ bpm: 96, tracks: PAL('808', ['vl', 'vls', 'va', 'vc', 'cb', 'vcs', 'cbs', 'piano', 'dr', 'sub']) }); S.setup(); const bar = (n) => n * 4;
    const PH = [['E5:1 G5:1 B5:1 r:0.5 C6:0.5', 'Em'], ['B5:3 r:0.5 A5:0.5', 'C'], ['A5:1 G5:1 E5:1 r:0.5 F5:0.5', 'Am'], ['E5:3 r:0.5 B4:0.5', 'B'],
                ['E5:1 G5:1 B5:1 r:0.5 D6:0.5', 'Em'], ['C6:2 r:0.5 B5:0.5 r:0.5 Bb5:0.5', 'C'], ['A5:1 C6:1 r:0.5 E6:0.5 r:0.5 F6:0.5', 'Am'], ['E6:4', 'Em']];
    PH.forEach(([mel, c], i) => { const a = bar(i + 1);
      S.play('piano', a, mel, { vel: 92 }); if (i >= 2) sung(S, 'vl', 'vls', a, mel, { t: -12, vel: 112 });
      S.voiced('va', a, [c], { lo: 50, hi: 62, vel: 96, beats: 3 }); S.note('vc', a, 3, voicing(chord(c), 40, 52)[0], 104); S.note('cb', a, 3, voicing(chord(c), 28, 40)[0], 108);
      if (i < 7) { for (const k of ['va', 'vc', 'cb', 'vl', 'sub']) { S.cc(k, a + 3, 11, 0); S.cc(k, a + 3.48, 11, 120); }
        S.note('dr', a + 3.5, 0.3, K.rim, 120, false); S.note('dr', a + 3.5, 1, K.crash, 80, false); S.note('cbs', a + 3.5, 0.4, voicing(chord(c), 28, 40)[0], 127); S.note('vcs', a + 3.5, 0.4, voicing(chord(c), 40, 52)[0], 124); }
      if (i >= 4) hits(S, a, [[0, 'kick', 118], [2, 'snare', 100], [1.5, 'hat', 60], [2.5, 'hat', 60]]); S.note('sub', a, 3, voicing(chord(c), 24, 36)[0], 100); });
    S.note('dr', bar(8) + 4, 0.3, K.kick, 118, false); ring(S, bar(8) + 4, [28, 40, 52, 64], 12, 80); S.note('cb', bar(8) + 4, 8, 28, 112); S.note('vc', bar(8) + 4, 8, 40, 108);
    return S; },
};
for (const [n, make] of Object.entries(SK)) if (!only.length || only.includes(+n)) make().render(OUT, `sketch-${n}-bbc`, HALL);
