// ─── Counterstance · sketch 2 as a hybrid: strings riding an electronic spine ─
// The user, 2026-10-15, on the Spitfire sketches: "I like the melodies, but we are back to classical typical music. Doesn't
// really fit the story"; the stereo "All the strings in my left ear, and piano in right. Why...?" (fixed in mix.py); "we hung
// on that last key for a longass time". The canon's music is cyberpunk, NieR vocals, doom, electronic magic (PROJECT0 §6),
// and the user's own violin references are hybrids ("Modern orchestra done right with hints of devil man", "Violin + drums
// combo", Apple Seed, Rondo). So sketch 2's tune and its Spitfire heavy strings, on a Devilman spine (RESEARCH "Devilman
// Crybaby's score, measured": a sub-heavy, dark, syncopated electronic floor, the rhythm in pitched bass): the 808, Smoothie
// as sub and a synth bass doubling the string riff, Butter (a lead the user liked) shadowing the piano, Ghost Pad (liked)
// as the bed; Ushio's sound design: the violins chopped by a gate, a riser into the drop, and a tape stop for the end
// (time pulled into the black hole) instead of a hanging chord.
//
//   node dev/music/sketch2-hybrid.mjs        dev/music/out/sketch-2-hybrid.mp3
'use strict';
import path from 'node:path';
import { Score } from './score.mjs';

const BAR = 7, END = 18 * BAR;          // 7/8 in eighths at 210; the tape stop at bar 18
const STOP = { at: END + 3, seconds: 1.6 };
const B = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, vol: 120, pan: 64, rev: 20, stem: 'strings', stop: STOP, ...o });
const S = Score({ bpm: 210, tracks: {
  vcs: B('Celli/Short Spiccato', { gain: 0, pan: 60, stem: 'heavy', duck: { by: 'dr', db: 3 } }), cbs: B('Basses/Short Spiccato', { gain: 0, pan: 66, stem: 'heavy', duck: { by: 'dr', db: 3 } }),
  vls: B('Violins 1/Short Spiccato', { gain: 4, pan: 58, stem: 'violins' }), vll: B('Violins 1/Long', { gain: 0, pan: 58, stem: 'violins', gate: [{ from: 10 * BAR, to: 14 * BAR, step: 0.5, pattern: 'xx.x.x.', len: 0.8 }] }),
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 124, gain: 17, pan: 66, rev: 50, stem: 'piano', stop: STOP, eq: [['lp', 7000]] },
  dr: { ch: 9, sfz: 'dirt-samples/kits/808.sfz', vol: 122, gain: 0, pan: 64, rev: 12, stem: 'drums', stop: STOP },
  sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -13, pan: 64, rev: 0, stem: 'electric', eq: [['lp', 160]], duck: { by: 'dr', db: 6 }, stop: STOP },
  sbass: { synth: 'Surge XT', patch: 'Basses/Deep End', vol: 116, gain: -6, pan: 64, rev: 0, stem: 'electric', eq: [['hp', 50], ['lp', 900]], duck: { by: 'dr', db: 5 }, stop: STOP },
  butter: { synth: 'Surge XT', patch: 'Leads/Butter', vol: 110, gain: -8, pan: 70, rev: 35, stem: 'electric', eq: [['hp', 200], ['lp', 5000]], stop: STOP },
  ghost: { synth: 'Surge XT', patch: 'Pads/Ghost Pad', vol: 108, gain: -10, pan: 64, rev: 40, stem: 'electric', eq: [['hp', 150], ['lp', 4000]], width: 0.8, stop: STOP },
  fx: { fx: true, vol: 104, gain: -2, pan: 64, rev: 30, stem: 'fx' },
} });
S.setup();
const RIFF = [[0, 40, 1], [1, 40, 0], [2, 41, 1], [3, 40, 0], [4, 43, 1], [5, 42, 0], [6, 40, 0]];
const CRAWL = [[55, 56, 55, 58, 57, 56, 55], [55, 56, 57, 58, 59, 58, 57], [59, 60, 59, 62, 61, 60, 59], [60, 61, 62, 63, 64, 63, 62]];
for (let b = 0; b < 18; b++) {
  const a = b * BAR, drop = b >= 8;
  // the spine: the synth bass doubles the riff an octave down from bar 2; the strings join it at bar 4
  for (const [x, m, acc] of RIFF) { if (b >= 2) S.note('sbass', a + x, 0.7, m - 12, acc ? 118 : 90); if (b >= 4) { S.note('vcs', a + x, 0.8, m, acc ? 122 : 96); S.note('cbs', a + x, 0.8, m - 12, acc ? 118 : 90); } }
  // the drums: the 808, syncopated (Ushio's ~60% off the beat), sparse hats; double-time hats after the drop
  if (b >= 2) { for (const x of [0, 2.5, 4]) S.note('dr', a + x, 0.3, 36, x ? 108 : 124, false); if (b >= 4) S.note('dr', a + 3, 0.3, 39, 104, false);
    for (let k = 0; k < (drop ? 14 : 7); k++) S.note('dr', a + k * (drop ? 0.5 : 1) + (drop ? 0 : 0.5), 0.2, 42, k % 2 ? 54 : 70, false); }
  if (b >= 2 && b % 2 === 0) S.note('sub', a, 13, 28, 100);
  if (b % 4 === 0) for (const m of [52, 55, 59]) S.note('ghost', a, 4 * BAR - 1, m, 80);
  if (drop) { const c = CRAWL[Math.floor((b - 8) / 2) % 4]; c.forEach((m, x) => S.note('vls', a + x, 0.6, m, [0, 2, 4].includes(x) ? 118 : 90)); }
}
// the tune: piano, with Butter shadowing it an octave down after the drop; the long violins on its arrival notes, chopped by the gate
const TUNE = 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7 | B4:3 E5:4 | G5:3 A5:2 Bb5:2 | A5:4 G5:3 | E5:7';
S.play('piano', 4 * BAR, TUNE, { vel: 94 }); S.play('piano', 10 * BAR, TUNE, { vel: 98 });
S.play('butter', 10 * BAR, TUNE, { t: -12, vel: 90 });
for (const [b, m] of [[10, 59], [12, 64], [14, 63], [16, 64]]) { S.note('vll', b * BAR, 13, m, 110); S.note('vls', b * BAR, 0.6, m, 100); }
S.fx('fx', 'riser', 6 * BAR, { dur: 2 * BAR, m: 40, v: 0.6 }); S.fx('fx', 'boom', 8 * BAR, { v: 1.0 });
// the end: everything lands on E, then the tape stop takes it (mix.py: slows to a halt, pitch falling, 1.6 s)
for (const [tr, m] of [['vcs', 40], ['cbs', 28], ['vls', 52], ['sbass', 28]]) S.note(tr, END, 3, m, 127);
S.note('dr', END, 0.3, 36, 127, false); S.note('sub', END, 4, 28, 110); S.play('piano', END, 'E4:4', { vel: 92 }); S.note('piano', END, 4, 40, 86);
S.fx('fx', 'fall', END + 3, { m: 52, dur: 3, v: 0.5 });

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'sketch-2-hybrid', { rt60: 1.8, wet: 0.14, predelay: 0.02 });
