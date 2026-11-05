// ─── Counterstance · sketch 2 rebuilt on Spitfire, with what the user's violins taught ──
// Sketch 2 was the favourite of the eight (2026-10-15: "love this one alot, the drums synced with the piano ... the heavy
// strings are nice too"; at 0:04 "THAT's the heavy strings I was talking about!"), and its solo violin the problem ("the
// violin ruins it"). Rebuilt with Spitfire's BBC SO Discover (VSCO "feel[s] like ... Early 90s anime. Like ancient") and
// the violin written the way the user's seven reference tracks play theirs (docs/guide/music.md, "The violins the user
// loves"): low and middle register (G3–E5), busy and mostly short notes, steps with semitone neighbours and chromatic climbs,
// harmony moving almost every bar; long notes get a quiet spiccato under them so they speak at once.
//
//   node dev/music/sketch2-bbc.mjs        dev/music/out/sketch-2-bbc.mp3
'use strict';
import path from 'node:path';
import { Score } from './score.mjs';

const B = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, vol: 120, pan: 64, rev: 25, stem: 'strings', ...o });
const S = Score({ bpm: 210, tracks: {
  vcs: B('Celli/Short Spiccato', { gain: 2, pan: 80, stem: 'heavy' }), cbs: B('Basses/Short Spiccato', { gain: 2, pan: 70, stem: 'heavy' }),
  vls: B('Violins 1/Short Spiccato', { gain: 6, pan: 40, stem: 'violins' }), vll: B('Violins 1/Long', { gain: 2, pan: 40, stem: 'violins' }),
  vas: B('Violas/Short Spiccato', { gain: 4, pan: 72, stem: 'violins' }),
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 124, gain: 21, pan: 54, rev: 60, stem: 'piano' },  // the tune: measured 8–12 dB under the heavy strings, raised 8, then "a little too loud": 3 back
  dr: { ch: 9, sfz: 'dirt-samples/kits/club.sfz', vol: 120, gain: -3, pan: 64, rev: 20, stem: 'drums' },
  sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -15, pan: 64, rev: 0, stem: 'sub', eq: [['lp', 180]], duck: { by: 'dr', db: 5 } },
} });
S.setup();
const BAR = 7;   // 7/8, beats are eighths
// the heavy strings: sketch 2's riff, E E | F E | G F# E
const RIFF = [[0, 40, 1], [1, 40, 0], [2, 41, 1], [3, 40, 0], [4, 43, 1], [5, 42, 0], [6, 40, 0]];
// the violin line: low and busy, a semitone crawl that climbs a little each pair of bars (Rondo's C C# D Eb E, "Modern
// orchestra"'s G–Ab rocking), one note per eighth with the accents on the 2+2+3 groups
const CRAWL = [[55, 56, 55, 58, 57, 56, 55], [55, 56, 57, 58, 59, 58, 57], [59, 60, 59, 62, 61, 60, 59], [60, 61, 62, 63, 64, 63, 62]];
for (let b = 0; b < 20; b++) {
  const a = b * BAR, end = b >= 18;
  for (const [x, m, acc] of RIFF) { S.note('vcs', a + x, 0.8, m, acc ? 124 : 98); if (b >= 2) S.note('cbs', a + x, 0.8, m - 12, acc ? 122 : 94); }
  if (b >= 4 && !end) { for (const x of [0, 4]) S.note('dr', a + x, 0.3, 36, 118, false); S.note('dr', a + 2, 0.3, 39, 100, false); for (let k = 0; k < 7; k++) S.note('dr', a + k, 0.2, 42, k % 2 ? 60 : 82, false); }
  if (b >= 2 && b % 2 === 0) S.note('sub', a, 13, 28, 100);
  if (b >= 8 && !end) { const c = CRAWL[Math.floor((b - 8) / 2) % 4]; c.forEach((m, x) => S.note('vls', a + x, 0.6, m, [0, 2, 4].includes(x) ? 120 : 92)); if (b >= 12) c.forEach((m, x) => S.note('vas', a + x, 0.6, m - 12, [0, 2, 4].includes(x) ? 112 : 86)); }
}
// the piano's tune, as before; the long violins hold its arrival notes low (B3, E4), with the spiccato layered under each start
S.play('piano', 4 * BAR, 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7 | B4:3 E5:4 | G5:3 A5:2 Bb5:2 | A5:4 G5:3 | E5:7', { vel: 96 });
for (const [b, m] of [[12, 59], [14, 64], [16, 63]]) { S.note('vll', b * BAR, 13, m, 110); S.note('vls', b * BAR, 0.6, m, 100); }
// the end: everything lands on E together, once
for (const [tr, m] of [['vcs', 40], ['cbs', 28], ['vls', 52], ['vas', 47]]) S.note(tr, 18 * BAR, 2, m, 127);
S.note('dr', 18 * BAR, 0.3, 36, 124, false); S.note('dr', 18 * BAR, 2, 49, 110, false); S.play('piano', 18 * BAR, 'E4:28', { vel: 90 }); S.note('piano', 18 * BAR, 28, 28, 84); S.note('piano', 18 * BAR, 28, 35, 76);  // held and left to ring: at 7 eighths it "abruptly stopped"

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'sketch-2-bbc', { rt60: 2.0, wet: 0.16, predelay: 0.02 });
