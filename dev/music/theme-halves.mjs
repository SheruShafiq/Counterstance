// ─── Counterstance · the main theme, take 6: the two halves ─────────────────
// The user, 2026-10-15, on take 5 (theme-zimmer.mjs): "Opening is nice and sinister ... so are the strings that enter at
// 0:55"; "1:21 the execution is the best so far, of going silent and then loud again, just the drum to introduce the big
// wave isn't as loud as it should"; "The cut out at 2:22 is very abrupt, the strings feel like they got interrupted. The
// ending piano, the weight and heaviness of it is great"; "I don't like the chorus. Let's be a bit more creative ... this
// sounds good, but also very typical orchestra ... none of them are typical, they are all full of surprises and breaking
// convention".
// Kept note for note: bars 0–25 of take 5 (the opening, the strings at 0:55, the fall into silence) and the dark piano.
// New, from the canon (everyone is born half synthetic; combat mode hands the body to the machine, PROJECT0 §2) and from the
// references that break convention:
// - **The wave is combat mode.** It lands on a hit three layers deep, and the machine takes the orchestra: a distorted bass
//   sliding between roots, electronic drums in half time, the strings and voices chopped into rhythm by a gate, the rocking
//   figure moved to the synth in triplets against the sixteenths (Sawano's hybrids, Ushio's chopped voices, Devilman Crybaby).
//   Halfway, two beats of nothing, and back (the drops before hits the user's list is full of).
// - **The human half fights back, and time bends.** The gate lets go; the strings take the figure themselves and the whole
//   piece accelerates under them, 72 to 144 BPM in eight bars (Göransson's Can You Hear the Music runs 100 toward 212);
//   the cellos and basses carry the stance underneath, slow; the electronics drain out, the timpani take over. No big tune
//   in front: the take-5 "chorus" is gone.
// - **Time pulled into the hole.** The cadence lands and holds, then everything slows to a stop, pitch falling (a tape stop),
//   and the dark piano is what's left.
//
//   node dev/music/theme-halves.mjs        dev/music/out/halves.mp3 and its stems
'use strict';
import path from 'node:path';
import { Score, chord, voicing, rootIn } from './score.mjs';

const MUD = ['peak', 400, -5, 0.9];
const B = (n) => n * 4;
const STOP = { at: B(42) + 2.5, seconds: 2.6 };  // the tape stop: everything but the coda's tracks
const CHOP = 'xx.x.xx.x.x.xx.x', CHOP2 = 'x..x..x.x..x.x..';  // sixteenth gates for the strings and the voices
const S = Score({ bpm: 72, tempo: [[0, 72], [B(34), 72], [B(42), 144], [B(44), 72]], tracks: {
  piano:  { ch: 0,  prog: 0,  vol: 118, pan: 54, rev: 80,  stem: 'piano', eq: [['high', 3000, 2]], stop: STOP },
  voice:  { ch: 1,  prog: 53, vol: 100, pan: 66, rev: 110, stem: 'voices', eq: [['hp', 200]], stop: STOP },
  choir:  { ch: 2,  prog: 52, vol: 100, pan: 64, rev: 110, stem: 'voices', eq: [['hp', 180], ['peak', 900, -3, 1.0]], stop: STOP, gate: [{ from: B(26), to: B(34), step: 0.25, pattern: CHOP2, len: 0.8 }] },
  oohs:   { ch: 4,  prog: 53, vol: 90,  pan: 64, rev: 110, stem: 'voices', eq: [['hp', 200], MUD], stop: STOP },
  organ:  { ch: 5,  prog: 19, vol: 92,  pan: 64, rev: 70,  stem: 'organ', eq: [['lp', 900]], stop: STOP },
  vln:    { ch: 3, sfz: 'ViolinEnsSusVib.sfz', vol: 122, gain: 5, pan: 40, rev: 80, stem: 'strings', eq: [['hp', 180], ['high', 2500, 3]], stop: STOP, gate: [{ from: B(26), to: B(34), step: 0.25, pattern: CHOP, len: 0.75 }] },
  vla:    { ch: 3, sfz: 'ViolaEnsSusVib.sfz',  vol: 114, gain: 3, pan: 74, rev: 80, stem: 'strings', eq: [['hp', 120], MUD], stop: STOP, gate: [{ from: B(26), to: B(34), step: 0.25, pattern: CHOP, len: 0.75 }] },
  vc:     { ch: 3, sfz: 'CelloEnsSusVib.sfz',  vol: 122, gain: 6, pan: 82, rev: 60, stem: 'strings', eq: [['peak', 300, -2, 1.0]], stop: STOP },
  cb:     { ch: 3, sfz: 'ContrabassSusVB.sfz', vol: 122, gain: 6, pan: 70, rev: 40, stem: 'strings', eq: [['lp', 2000]], stop: STOP },
  vlnSpic:{ ch: 3, sfz: 'ViolinEnsSpic.sfz',   vol: 122, gain: 9, pan: 36, rev: 60, stem: 'strings', eq: [['hp', 200], ['high', 3000, 2]], stop: STOP },
  vlaSpic:{ ch: 3, sfz: 'ViolaEnsSpic.sfz',    vol: 116, gain: 8, pan: 78, rev: 60, stem: 'strings', eq: [['hp', 150]], stop: STOP },
  timp:   { ch: 3, sfz: 'Timpani.sfz',         vol: 120, gain: 0, pan: 60, rev: 80, stem: 'drums', stop: STOP },
  rolls:  { ch: 3, sfz: 'TimpaniRolls.sfz',    vol: 112, gain: -3, pan: 60, rev: 80, stem: 'drums', stop: STOP },
  perc:   { ch: 3, sfz: 'GM-StylePerc.sfz',    vol: 124, gain: 0, pan: 64, rev: 80, stem: 'drums', stop: STOP },   // 36 kick, 46 gong, 49 crash, 50 swell
  drone:  { fx: true, vol: 100, gain: -16, pan: 64, rev: 10, stem: 'low', eq: [['lp', 200]], stop: STOP },
  arp:    { fx: true, vol: 100, gain: 4,   pan: 76, rev: 50, stem: 'machine', eq: [['hp', 300], MUD], stop: STOP },
  reese:  { fx: true, vol: 104, gain: 0,   pan: 64, rev: 10, stem: 'machine', eq: [['lp', 3000]], stop: STOP },
  edrums: { fx: true, vol: 110, gain: 0,   pan: 64, rev: 25, stem: 'machine', stop: STOP },
  fall:   { fx: true, vol: 110, gain: -3,  pan: 64, rev: 50, stem: 'low' },   // the hits and falls ring past the stop
  // the coda plays after the tape stop, so its tracks are not stopped
  cpiano: { ch: 6,  prog: 0,  vol: 118, pan: 54, rev: 80,  stem: 'piano', eq: [['high', 3000, 2]] },
  cvoice: { ch: 7,  prog: 53, vol: 100, pan: 66, rev: 110, stem: 'voices', eq: [['hp', 200]] },
  cdrone: { fx: true, vol: 100, gain: -16, pan: 64, rev: 10, stem: 'low', eq: [['lp', 200]] },
} });
const { note, cc, ramp, play, voiced, bar } = S;

const P = ['Em', 'Em', 'Fmaj7', 'Fmaj7', 'Am', 'Am', 'C', 'C'];
const M1 = 'E5:4 B5:4 | A5:4 G5:2 F5:2 | E5:8 | G5:4 E5:4';
const M2 = 'E5:4 B5:4 | C6:4 A5:4 | B5:4 A5:2 G5:2 | G5:8';
const STANCE_LOW = 'E3:8 | B3:8 | A3:4 G3:2 F3:2 | E3:8';  // the stance two bars a note, for the cellos and basses under the run

S.setup();
function figure(a, names, { vel = 64, top = 76, lo = 52, hi = 71, synth = 0, piano = true } = {}) {
  names.forEach((c, i) => { const ns = voicing(chord(c), lo, hi).filter((m) => m >= lo && m % 12 !== 4).slice(0, 4);
    for (let k = 0; k < 12; k++) { const b = bar(a + i) + k / 3, acc = k % 3 === 0 ? 10 : 0;
      if (piano) { note('piano', b, 0.4, top + (k % 2), vel + acc - 6); note('piano', b, 0.4, ns[k % ns.length], vel + acc - 12); }
      if (synth) S.fx('arp', 'arp', b, { m: top + 12 + (k % 2), dur: 0.25, v: synth * (acc ? 1 : 0.7), bright: 1100 }); } });
}
function low(a, names, vel, { piano = true, strings = true } = {}) {
  names.forEach((c, i) => { const r = rootIn(chord(c), 28);
    if (piano && i % 2 === 0) for (const m of [r + 12, r + 19]) note('piano', bar(a + i), 8, m, vel - 20);
    if (strings) { note('cb', bar(a + i), 4, r, vel); for (const m of voicing(chord(c), 40, 55)) note('vc', bar(a + i), 4, m, vel - 8); } });
}
function swell(tracks, a, n, lo = 70, hi = 122) { for (const k of tracks) for (let i = a; i < a + n; i += 2) ramp(k, bar(i), bar(i + 2) - 0.25, lo, hi); }
function pedal(a, names, vel) { names.forEach((c, i) => { if (i % 2 === 0) { const r = rootIn(chord(c), 24); note('organ', bar(a + i), 8, r, vel); note('organ', bar(a + i), 8, r + 12, vel - 10); } }); }

// ═════ bars 0–25: take 5, unchanged ═════
S.fx('drone', 'drone', 0, { m: 28, dur: bar(43), v: 0.8, fade_in: 10, fade_out: 3 });
figure(0, P, { vel: 54 }); ramp('piano', 0, bar(2), 70, 115);
play('voice', bar(4), 'E5:8 | E5:4 F5:4', { vel: 72 }); ramp('voice', bar(4), bar(6), 40, 100);
figure(8, P, { vel: 60, synth: 0.3 });
low(8, P, 84);
play('vc', bar(8), M1, { t: -12, vel: 100 });
voiced('oohs', bar(8), P, { lo: 52, hi: 67, vel: 58 }); swell(['oohs'], 8, 8, 40, 100);
figure(16, P, { vel: 66, synth: 0.38 });
low(16, P, 104);
play('vln', bar(16), M1, { vel: 104 }); play('vln', bar(16), M1, { t: 12, vel: 96 });
voiced('vla', bar(16), P, { lo: 52, hi: 69, vel: 88 }); voiced('choir', bar(16), P, { lo: 55, hi: 74, vel: 88 });
pedal(16, P, 70);
swell(['vln', 'vla', 'choir', 'vc', 'cb'], 16, 8);
for (const b of [16, 20]) { note('perc', bar(b), 6, 46, 100, false); note('timp', bar(b), 2, 40, 104, false); }
note('perc', bar(22), 8, 50, 100, false); note('rolls', bar(23), 4, 40, 110, false); ramp('rolls', bar(23), bar(24) - 0.5, 50, 127);
for (let k = 0; k < 9; k++) note('piano', bar(24) + k * (0.33 + k * 0.08), 0.5, [76, 77, 76, 77, 76, 72, 69, 64, 52][k], 70 - k * 5);
S.fx('fall', 'fall', bar(24), { m: 52, dur: 5.5, v: 0.5 });
for (const k of ['vln', 'vla', 'choir', 'vc', 'cb', 'voice', 'oohs', 'organ']) { ramp(k, bar(24), bar(25) + 2, 110, 0); cc(k, bar(26) - 0.02, 11, 120); }
for (const [tr, lo, hi] of [['vln', 64, 84], ['vla', 52, 69], ['choir', 55, 74]]) voiced(tr, bar(24), ['Em'], { lo, hi, vel: 96, beats: 8 });
low(24, ['Em', 'Em'], 96, { piano: false });

// ═════ bar 26: the hit that brings the wave, three layers deep ("the drum ... isn't as loud as it should") ═════
S.fx('edrums', 'kick', bar(26), { v: 1.3 }); S.fx('fall', 'boom', bar(26), { v: 1.4 }); S.fx('fall', 'braam', bar(26), { m: 28, dur: 4, v: 0.9 });
note('perc', bar(26), 2, 36, 127, false); note('perc', bar(26), 6, 46, 127, false); note('perc', bar(26), 3, 49, 127, false); note('timp', bar(26), 2, 40, 127, false);

// ═════ bars 26–33: combat mode. The machine plays the orchestra ═════
const BASS = [[0, 1.5], [1.5, 1], [2.5, 0.5], [3, 1]];  // the bass's rhythm in a bar; the last note slides into the next root
P.forEach((c, i) => { const a = bar(26 + i), r = rootIn(chord(c), 28), nx = rootIn(chord(P[(i + 1) % 8]), 28);
  if (26 + i === 29) return;  // bar 29 is the two beats of nothing, below
  BASS.forEach(([x, d], j) => S.fx('reese', 'reese', a + x, { m: j === 2 ? r + 12 : r, to: j === 3 && nx !== r ? nx : undefined, dur: d * 0.95, v: j === 0 ? 1 : 0.85, glide: 0.6, wobble: j === 3 ? 3 : 0 }));
  for (const x of [0, 0.75, 2.5]) S.fx('edrums', 'kick', a + x, { v: x ? 0.85 : 1.05 });
  S.fx('edrums', 'snare', a + 2, { v: 1 });
  for (let k = 0; k < 16; k++) S.fx('edrums', 'hat', a + k * 0.25, { v: k % 4 === 2 ? 0.7 : 0.4 });
  if (i % 2 === 1) for (let k = 0; k < 8; k++) S.fx('edrums', 'hat', a + 3 + k * 0.125, { v: 0.3 + k * 0.05 });  // a roll into the change
});
// bar 29: the first two beats as normal, then nothing for two beats (the drops before hits), then bar 30 slams back
{ const a = bar(29), r = rootIn(chord('Fmaj7'), 28); S.fx('reese', 'reese', a, { m: r, dur: 1.4, v: 1 }); S.fx('edrums', 'kick', a, { v: 1.05 }); S.fx('edrums', 'kick', a + 0.75, { v: 0.85 });
  for (const k of ['vln', 'vla', 'choir', 'vc', 'cb', 'organ']) { cc(k, a + 2, 11, 0); cc(k, bar(30) - 0.02, 11, 124); }
  S.fx('edrums', 'kick', bar(30), { v: 1.3 }); note('perc', bar(30), 3, 49, 127, false); }
// the strings play M2 under the gate; the choir chopped on a different grid; the figure on the synth, triplets against sixteenths
play('vln', bar(26), M2, { vel: 122 }); play('vln', bar(26), M2, { t: 12, vel: 116 }); play('vla', bar(26), M2, { t: -12, vel: 116 });
voiced('choir', bar(26), P, { lo: 57, hi: 79, vel: 108 });
low(26, P, 118, { piano: false });
figure(26, P, { synth: 0.55, piano: false });

// ═════ bars 34–41: the human half fights back; 72 → 144 BPM ═════
// the gate is off (it ends at bar 34); the violins and violas run the figure themselves, spiccato, getting faster with the tempo
P.forEach((c, i) => { const ns = voicing(chord(c), 57, 79).filter((m) => m % 12 !== 4).slice(0, 4);
  for (let k = 0; k < 12; k++) { const b = bar(34 + i) + k / 3, acc = k % 3 === 0 ? 14 : 0;
    note('vlnSpic', b, 0.3, 76 + 12 * (i >= 4) + (k % 2), 96 + acc + i * 2); note('vlaSpic', b, 0.3, ns[k % ns.length], 90 + acc + i * 2); } });
play('vc', bar(34), STANCE_LOW, { vel: 124 }); play('cb', bar(34), STANCE_LOW, { t: -12, vel: 124 });
voiced('choir', bar(34), ['Em'], { lo: 64, hi: 76, vel: 90, beats: 32 }); ramp('choir', bar(34), bar(42), 60, 127);  // one held E and its fifth, growing
voiced('vln', bar(38), ['Em', 'Fmaj7', 'Am', 'C'].flatMap((c) => [c]), { lo: 64, hi: 84, vel: 110, beats: 8 }); ramp('vln', bar(38), bar(42), 70, 127);
pedal(34, P, 100);
for (let i = 34; i < 42; i++) { for (let x = 0; x < 4; x++) note('timp', bar(i) + x, 0.5, x % 2 ? 47 : 40, 100 + (i - 34) * 3); note('perc', bar(i), 1, 36, 120, false); }
// the electronics drain out over the first four bars: the machine losing its grip
for (let i = 34; i < 38; i++) { const v = 1 - (i - 34) / 4, r = rootIn(chord(P[i - 34]), 28);
  S.fx('reese', 'reese', bar(i), { m: r, dur: 3.5, v: v * 0.8, wobble: 2 }); S.fx('edrums', 'snare', bar(i) + 2, { v: v * 0.9 }); }
note('perc', bar(38), 8, 50, 110, false); note('perc', bar(34), 6, 46, 120, false);

// ═════ bars 42–43: home. The sigh resolves (F to E), held; then the tape stop takes everything ═════
for (const [tr, lo, hi] of [['vln', 64, 88], ['vla', 52, 69], ['vc', 40, 55], ['choir', 52, 79]]) voiced(tr, bar(42), ['Em'], { lo, hi, vel: 124, beats: 6 });
note('cb', bar(42), 6, 28, 124); note('organ', bar(42), 6, 28, 104); note('perc', bar(42), 6, 46, 127, false); note('timp', bar(42), 2, 40, 127, false);
S.fx('fall', 'boom', bar(42), { v: 1.1 }); S.fx('edrums', 'kick', bar(42), { v: 1.2 });
S.fx('fall', 'fall', STOP.at, { m: 52, dur: 4, v: 0.7 });

// ═════ bars 44–49: the dark piano, at 72 again ═════
S.fx('cdrone', 'drone', bar(44) - 2, { m: 28, dur: bar(6), v: 0.6, fade_in: 3, fade_out: 6 });
play('cpiano', bar(44), 'E3:4 B3:4 | A3:2 G3:1 F3:1 E3:4 | r:4 | E2:8', { vel: 76 });
for (const [b, ms] of [[44, [28, 35]], [45, [29, 36]], [46, [28, 35]]]) for (const m of ms) note('cpiano', bar(b), 8, m, 64);
for (let k = 0; k < 8; k++) note('cpiano', bar(46) + k * (0.6 + k * 0.15), 0.6, [64, 65, 64, 65, 64, 65, 64, 64][k], 52 - k * 4);
play('cvoice', bar(45), 'B4:8 | E4:8', { vel: 52 }); ramp('cvoice', bar(45), bar(49), 80, 0);

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'halves', { rt60: 3.2, wet: 0.3, predelay: 0.04, send_hp: 220 });
