// ─── Counterstance · the title track, take 1 (the full version of sketch 2's hybrid) ──
// The user, 2026-10-15, on sketch2-hybrid.mjs: "The ending is sick, love it"; "The constant tension built was also cool, some
// double piano keys also very cool. The tension keeps building up and doesn't resolve to anything. I wanna hear the full
// version. But yeah very promising"; "Opening felt like heathens, by 21 pilots" ... "Iam not exactly the fan of it sounding
// like HEathens btw" (so the opening is orchestral now: the synth bass and 808 no longer open it alone).
// The shape (7/8, eighths at 210, a bar is 2 s):
//   A  0–7    the Spitfire heavy strings alone with the riff (E E | F E | G F# E), then the piano tune
//   B  8–15   the drop: the electronic spine joins (808, Smoothie sub, Deep End on the riff), the violins' semitone crawl,
//             the long violins chopped by a gate, Butter shadowing the tune
//   C 16–19   the peak: the riff climbs a semitone every two bars, tremolo violins rise, a snare roll, then the parry cut
//   D 20–35   the payoff: the harmony finally moves (C D B Em), the tune opens upward and resolves home; violins in octaves
//             with celli under them, the piano doubled in octaves ("double piano keys"), the full spine
//   E 36–43   the breakdown: piano and pizzicato strings over the sub, the riff remembered, no drums
//   F 44–55   the last climb: the riff's tension under the payoff's tune, everything
//   end 56    everything on E, then the tape stop ("The ending is sick")
//
//   node dev/music/title.mjs        dev/music/out/title.mp3 (and stems)
'use strict';
import path from 'node:path';
import { Score, chord, voicing, line } from './score.mjs';

const BAR = 7, END = 56 * BAR, STOP = { at: END + 3, seconds: 1.6 };
const B = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, vol: 120, pan: 64, rev: 20, stem: 'strings', stop: STOP, ...o });
const S = Score({ bpm: 210, tracks: {
  vcs: B('Celli/Short Spiccato', { stem: 'heavy', duck: { by: 'dr', db: 3 } }), cbs: B('Basses/Short Spiccato', { stem: 'heavy', duck: { by: 'dr', db: 3 } }),
  vc: B('Celli/Long', { stem: 'heavy' }), cb: B('Basses/Long', { stem: 'heavy' }),
  vls: B('Violins 1/Short Spiccato', { gain: 4, stem: 'violins' }), vl: B('Violins 1/Long', { gain: 1, stem: 'violins', gate: [{ from: 10 * BAR, to: 14 * BAR, step: 0.5, pattern: 'xx.x.x.', len: 0.8 }] }),
  vlt: B('Violins 2/Tremolo', { gain: 0, stem: 'violins' }), va: B('Violas/Long', { gain: 0 }), vlp: B('Violins 1/Short Pizzicato', { gain: 4, stem: 'violins' }),
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 124, gain: 17, pan: 64, rev: 50, stem: 'piano', stop: STOP, eq: [['lp', 7000]] },
  dr: { ch: 9, sfz: 'dirt-samples/kits/808.sfz', vol: 122, gain: 0, pan: 64, rev: 12, stem: 'drums', stop: STOP },
  sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -13, pan: 64, rev: 0, stem: 'electric', eq: [['lp', 160]], duck: { by: 'dr', db: 6 }, stop: STOP },
  sbass: { synth: 'Surge XT', patch: 'Basses/Deep End', vol: 116, gain: -7, pan: 64, rev: 0, stem: 'electric', eq: [['hp', 50], ['lp', 900]], duck: { by: 'dr', db: 5 }, stop: STOP },
  butter: { synth: 'Surge XT', patch: 'Leads/Butter', vol: 110, gain: -8, pan: 64, rev: 35, stem: 'electric', eq: [['hp', 200], ['lp', 5000]], stop: STOP },
  ghost: { synth: 'Surge XT', patch: 'Pads/Ghost Pad', vol: 108, gain: -10, pan: 64, rev: 40, stem: 'electric', eq: [['hp', 150], ['lp', 4000]], width: 0.8, stop: STOP },
  fx: { fx: true, vol: 104, gain: -2, pan: 64, rev: 30, stem: 'fx' },
} });
S.setup();
const at = (b) => b * BAR;
const RIFF = [[0, 0, 1], [1, 0, 0], [2, 1, 1], [3, 0, 0], [4, 3, 1], [5, 2, 0], [6, 0, 0]];   // E E | F E | G F# E, from E
const CRAWL = [[55, 56, 55, 58, 57, 56, 55], [55, 56, 57, 58, 59, 58, 57], [59, 60, 59, 62, 61, 60, 59], [60, 61, 62, 63, 64, 63, 62]];
const TUNE = 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7 | B4:3 E5:4 | G5:3 A5:2 Bb5:2 | A5:4 G5:3 | E5:7';
const PAY = 'G5:3 E5:4 | G5:3 C6:4 | A5:3 F#5:4 | A5:3 D6:4 | B5:3 F#5:4 | D#5:7 | E5:7 | r:7';   // over C C D D B B Em Em
const PAYCH = ['C', 'C', 'D', 'D', 'B', 'B', 'Em', 'Em'];
function riff(b, { root = 40, strings = true, synth = false, vel = 0 } = {}) {
  for (const [x, d, acc] of RIFF) { const m = root + d;
    if (strings) { S.note('vcs', at(b) + x, 0.8, m, (acc ? 122 : 96) + vel); S.note('cbs', at(b) + x, 0.8, m - 12, (acc ? 118 : 90) + vel); }
    if (synth) S.note('sbass', at(b) + x, 0.7, m - 12, acc ? 118 : 90); }
}
function drums(b, { busy = false, snare = false } = {}) {
  for (const x of [0, 2.5, 4]) S.note('dr', at(b) + x, 0.3, 36, x ? 108 : 124, false); S.note('dr', at(b) + 3, 0.3, 39, 104, false);
  if (snare) S.note('dr', at(b) + 3, 0.3, 38, 96, false);
  for (let k = 0; k < (busy ? 14 : 7); k++) S.note('dr', at(b) + k * (busy ? 0.5 : 1) + (busy ? 0 : 0.5), 0.2, 42, k % 2 ? 54 : 70, false);
}
function payStrings(b, vel = 112) {   // the payoff's harmony on the strings: celli and basses holding roots, violas the chord, spiccato violins busy inside it
  PAYCH.forEach((c, i) => { const ch = chord(c), r = voicing(ch, 28, 40)[0], a = at(b + i);
    S.note('cb', a, BAR - 0.2, r, vel); S.note('vc', a, BAR - 0.2, r + 12, vel - 4); S.voiced('va', a, [c], { lo: 50, hi: 62, vel: vel - 10, beats: BAR - 0.2 });
    const ns = voicing(ch, 55, 72).slice(0, 4); for (let x = 0; x < 7; x++) S.note('vls', a + x, 0.5, ns[[0, 1, 2, 1, 3, 2, 1][x] % ns.length], x % 2 ? 90 : 112);
    for (let x = 0; x < 7; x++) { S.note('vcs', a + x, 0.5, r + 12, x === 0 || x === 4 ? 120 : 92); S.note('cbs', a + x, 0.5, r, x === 0 || x === 4 ? 116 : 88); }
    S.note('sub', a, BAR - 0.2, r - 4 < 24 ? r : r - 12, 100); });
}

// ── A: the heavy strings alone, then the piano tune ──
for (let b = 0; b < 8; b++) riff(b, { vel: b < 2 ? -14 : 0 });
S.play('piano', at(4), 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7', { vel: 92 });
S.fx('fx', 'riser', at(6), { dur: 2 * BAR, m: 40, v: 0.6 });
// ── B: the drop. The spine joins; the crawl; the tune again with Butter shadowing it ──
S.fx('fx', 'boom', at(8), { v: 1.0 });
for (let b = 8; b < 16; b++) { riff(b, { synth: true }); drums(b, { busy: b >= 12 }); if (b % 2 === 0) S.note('sub', at(b), 13, 28, 100);
  const c = CRAWL[Math.floor((b - 8) / 2) % 4]; c.forEach((m, x) => S.note('vls', at(b) + x, 0.6, m, [0, 2, 4].includes(x) ? 118 : 90)); }
for (const b of [8, 12]) for (const m of [52, 55, 59]) S.note('ghost', at(b), 4 * BAR - 1, m, 80);
S.play('piano', at(8), TUNE, { vel: 96 }); S.play('butter', at(10), TUNE.split('|').slice(0, 6).join('|'), { t: -12, vel: 90 });
for (const [b, m] of [[10, 59], [12, 64], [14, 63]]) { S.note('vl', at(b), 13, m, 110); S.note('vls', at(b), 0.6, m, 100); }
// ── C: the peak. The riff climbs a semitone every two bars, tremolo violins rise, a snare roll; the parry cut ──
for (let b = 16; b < 20; b++) { const up = b < 18 ? 1 : 2; riff(b, { root: 40 + up, synth: true, vel: 4 }); drums(b, { busy: true, snare: true });
  S.note('vlt', at(b), BAR, 64 + (b - 16) * 2, 100 + (b - 16) * 6); S.note('vlt', at(b), BAR, 52 + (b - 16) * 2, 96 + (b - 16) * 6); }
for (let k = 0; k < 12; k++) S.note('dr', at(19) + k * 0.5, 0.2, 38, 60 + k * 5, false);   // the roll stops before the cut
S.fx('fx', 'riser', at(18), { dur: 2 * BAR - 0.5, m: 40, v: 0.8 });
for (const k of ['vcs', 'cbs', 'sbass', 'vlt', 'vls', 'vl', 'va', 'sub', 'piano', 'butter', 'ghost']) { S.cc(k, at(20) - 0.6, 11, 0); S.cc(k, at(20) - 0.02, 11, 127); }   // the cut: every layer out
// the shape: the drop and the peak sit back (expression 96) so the payoff, at full, is the release (measured flat: payoff 1 dB over the drop)
for (const k of ['vcs', 'cbs', 'vls', 'vl', 'sbass', 'butter', 'ghost', 'sub']) { S.cc(k, at(8), 11, 96); S.cc(k, at(44), 11, 104); S.cc(k, at(48), 11, 127); }
// ── D: the payoff, twice. The harmony moves; the tune opens upward and comes home; octaves everywhere ──
S.fx('fx', 'boom', at(20), { v: 1.2 }); S.note('dr', at(20), 2, 49, 118, false);
for (const b of [20, 28]) {
  S.note('dr', at(b), 2, 49, 120, false); S.note('dr', at(b + 4), 2, 49, 112, false);
  payStrings(b, b === 28 ? 122 : 116);
  for (const [tr, t, vel] of [['vl', 0, 116], ['vl', -12, 110], ['piano', 0, 100], ['piano', -12, 92]]) S.play(tr, at(b), PAY, { t, vel });
  if (b === 28) S.play('butter', at(b), PAY, { t: -12, vel: 92 });
  for (let i = 0; i < 8; i++) drums(b + i, { busy: true, snare: true });
  for (const [i, c] of PAYCH.entries()) if (i % 2 === 0) for (const m of voicing(chord(c), 52, 64).slice(0, 3)) S.note('ghost', at(b + i), 2 * BAR - 0.5, m, 84);
}
// ── E: the breakdown. Piano and pizzicato over the sub, the riff remembered softly; no drums ──
for (let b = 36; b < 44; b++) { RIFF.forEach(([x, d, acc]) => S.note('vlp', at(b) + x, 0.5, 52 + d, acc ? 104 : 80)); if (b % 2 === 0) S.note('sub', at(b), 13, 28, 90); }
S.play('piano', at(38), 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7 | B3:3 E4:4 | G4:3 A4:2 Bb4:2 | A4:4 G4:3', { vel: 84 });
S.fx('fx', 'riser', at(42), { dur: 2 * BAR, m: 40, v: 0.7 });
// ── F: the last climb. Four bars of the riff's tension rebuilding under the tune, then the payoff takes over and resolves ──
S.fx('fx', 'boom', at(44), { v: 1.2 }); S.note('dr', at(44), 2, 49, 120, false);
for (let b = 44; b < 48; b++) { riff(b, { synth: true, vel: 6 }); drums(b, { busy: true, snare: true }); if (b % 2 === 0) S.note('sub', at(b), 13, 28, 100); }
S.play('piano', at(44), 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7 | r:7', { vel: 100 }); S.play('butter', at(44), 'B4:3 E5:4 | G5:3 F#5:2 F5:2 | E5:7', { t: -12, vel: 92 });
payStrings(48, 120);
for (const [tr, t, vel] of [['vl', 0, 120], ['vl', -12, 114], ['piano', 0, 102], ['piano', -12, 96], ['butter', -12, 94]]) S.play(tr, at(48), PAY, { t, vel });
for (let i = 0; i < 8; i++) drums(48 + i, { busy: true, snare: true });
// ── the end: everything on E, then the tape stop ──
for (const [tr, m] of [['vcs', 40], ['cbs', 28], ['vls', 52], ['sbass', 28]]) S.note(tr, END, 3, m, 127);
S.note('dr', END, 0.3, 36, 127, false); S.note('sub', END, 4, 28, 110); S.play('piano', END, 'E4:4', { vel: 92 }); S.note('piano', END, 4, 40, 86); S.note('vl', END, 4, 64, 116);
S.fx('fx', 'fall', END + 3, { m: 52, dur: 3, v: 0.5 });

S.silence(at(20) - 0.6, at(20));   // the parry cut: half a beat of nothing before the payoff
S.render(path.join(path.dirname(new URL(import.meta.url).pathname), 'out'), 'title', { rt60: 1.8, wet: 0.14, predelay: 0.02 });
