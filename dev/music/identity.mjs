// ─── Counterstance · the identity theme, skeleton ───────────────────────────
// The brief (docs/guide/music.md, "The title theme: the brief"): the main menu's theme and the game's identity, later in sad,
// battle and hype versions; no voices; "a marriage between budy ryo and interstellar's coward". Measured: both hold one bass
// note for the whole track with semitones rubbing against it; Buddy, Ryo runs a dyad at ~7 notes a second whose third note
// rotates every ~12 s; Coward swells in giant steps. So:
// - the pedal: E, never moving (Smoothie's sub, Spitfire's basses and celli holding it);
// - the ostinato: Buddy, Ryo's shape over our pedal: C and E rocking in sixteenths at 118 (C is the minor sixth over E, as F is
//   over Ryo's A), with a third note that rotates every four bars: F, F#, G, then Eb (the semitones around the pedal);
// - the motif: E–F–E, the rub itself, long and low on celli and violas, then B–C–B, then the violins with it at the top;
// - the build, Coward's way, in steps: the pedal alone, the ostinato, the strings, the drums (Ushio's off-beat 808), all of it,
//   the colour note reaching Bb (the tritone) at the top; then the tape stop the user loved.
//
//   node dev/music/identity.mjs        dev/music/out/identity.mp3
'use strict';
import path from 'node:path';
import { Score } from './score.mjs';

const END = 32 * 4, STOP = { at: END + 1, seconds: 1.6 };
const B = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, vol: 120, pan: 64, rev: 20, stem: 'strings', stop: STOP, ...o });
const S = Score({ bpm: 118, tracks: {
  cb: B('Basses/Long', { stem: 'pedal' }), vc: B('Celli/Long', { gain: 2, stem: 'motif' }), va: B('Violas/Long', { gain: 0, stem: 'motif' }),
  vl: B('Violins 1/Long', { gain: 0, stem: 'motif' }), vls: B('Violins 1/Short Spiccato', { gain: 2, stem: 'ostinato' }),
  vcs: B('Celli/Short Spiccato', { gain: 0, stem: 'pedal', duck: { by: 'dr', db: 3 } }), cbs: B('Basses/Short Spiccato', { gain: 0, stem: 'pedal', duck: { by: 'dr', db: 3 } }),
  keys: { synth: 'Surge XT', patch: 'Keys/Soft Suitcase', vol: 112, gain: -6, pan: 64, rev: 30, stem: 'ostinato', eq: [['hp', 120], ['lp', 5000]], stop: STOP },
  sub: { synth: 'Surge XT', patch: 'Basses/Smoothie', vol: 118, gain: -12, pan: 64, rev: 0, stem: 'pedal', eq: [['lp', 150]], duck: { by: 'dr', db: 5 }, stop: STOP },
  dr: { ch: 9, sfz: 'dirt-samples/kits/808.sfz', vol: 120, gain: -2, pan: 64, rev: 12, stem: 'drums', stop: STOP },
  fx: { fx: true, vol: 104, gain: -4, pan: 64, rev: 30, stem: 'fx' },
} });
S.setup();
const bar = (n) => n * 4;
// the colour note rotating every four bars against the pedal (F, F#, G, Eb), reaching Bb at the top
const COLOUR = (b) => (b >= 28 ? 70 : [65, 66, 67, 63][Math.floor(b / 4) % 4]);
function ostinato(b, tr, { t = 0, vel = 96 } = {}) {   // E C X C | E C X C in sixteenths (from E4)
  const X = COLOUR(b) + t; [64, 60, X - 12 + 12, 60, 64, 60, X, 60].forEach((m, k) => { for (const half of [0, 2]) S.note(tr, bar(b) + half + k * 0.25, 0.22, m + t, (k % 4 === 0 ? vel + 18 : vel)); });
}
function pedal(b, vel = 100) { if (b % 4 === 0) { if (b >= 8) S.note('cb', bar(b), 16 - 0.2, 28, vel); S.note('sub', bar(b), 16 - 0.2, 28, b < 8 ? 70 : 100); } }   // bars 0–7: the sub alone
function drums(b, full = false) {   // Ushio's off-beat 808: most hits between the beats
  for (const x of [0, 1.5, 2.75]) S.note('dr', bar(b) + x, 0.3, 36, x ? 108 : 122, false);
  S.note('dr', bar(b) + 3, 0.3, full ? 38 : 37, full ? 104 : 90, false);
  for (const x of full ? [0.5, 1.25, 1.75, 2.5, 3.25, 3.75] : [0.75, 2.25, 3.5]) S.note('dr', bar(b) + x, 0.2, 42, 64, false);
}
const MOTIF = (n, d = 4) => `${n[0]}:${d} | ${n[1]}:${d} | ${n[2]}:${2 * d}`;   // the rub: X, X+1, X

// ── 1, bars 0–7: the pedal alone, then the ostinato on the keys, quiet ──
for (let b = 0; b < 32; b++) pedal(b, b < 8 ? 90 : 108);
for (let b = 2; b < 8; b++) ostinato(b, 'keys', { vel: 46 + b * 3 });
// ── 2, bars 8–15: the violins take the ostinato too; the motif E–F–E on the celli, twice ──
for (let b = 8; b < 32; b++) { ostinato(b, 'keys', { vel: 92 }); ostinato(b, 'vls', { t: -12, vel: b < 16 ? 88 : 100 }); }
S.play('vc', bar(8), MOTIF(['E3', 'F3', 'E3']), { vel: 108 }); S.play('vc', bar(12), MOTIF(['E3', 'F3', 'E3']), { vel: 112 });
// ── 3, bars 16–23: the violas join a fifth up (B–C–B), the drums arrive, the low strings hammer the pedal ──
for (let b = 16; b < 32; b++) { drums(b, b >= 24); for (let k = 0; k < 8; k++) { S.note('vcs', bar(b) + k / 2, 0.4, 40, k % 4 === 0 ? 120 : 92); S.note('cbs', bar(b) + k / 2, 0.4, 28, k % 4 === 0 ? 116 : 88); } }
S.play('vc', bar(16), MOTIF(['E3', 'F3', 'E3']), { vel: 116 }); S.play('va', bar(16), MOTIF(['B3', 'C4', 'B3']), { vel: 110 });
S.play('vc', bar(20), MOTIF(['E3', 'F3', 'E3']), { vel: 118 }); S.play('va', bar(20), MOTIF(['B3', 'C4', 'B3']), { vel: 114 });
S.fx('fx', 'boom', bar(16), { v: 0.9 });
// ── 4, bars 24–31: everything; the violins take the motif on top (E4–F4–E4, then B4–C5–B4), the colour note reaches Bb ──
S.fx('fx', 'boom', bar(24), { v: 1.1 }); S.note('dr', bar(24), 2, 49, 110, false);
for (const [b, n] of [[24, ['E4', 'F4', 'E4']], [28, ['B4', 'C5', 'B4']]]) { S.play('vl', bar(b), MOTIF(n), { vel: 118 }); S.play('vc', bar(b), MOTIF(['E3', 'F3', 'E3']), { vel: 120 }); S.play('va', bar(b), MOTIF(['B3', 'C4', 'B3']), { vel: 116 }); }
// ── the end: everything on E, then the tape stop ──
for (const [tr, m] of [['vcs', 40], ['cbs', 28], ['vls', 52], ['vl', 64], ['vc', 40], ['va', 59]]) S.note(tr, bar(32), 2, m, 127);
S.note('dr', bar(32), 0.3, 36, 127, false); S.note('sub', bar(32), 3, 28, 110); S.fx('fx', 'fall', END + 1, { m: 52, dur: 3, v: 0.5 });

// the build in steps, Coward's way (measured flat at first: 3 dB from the first step to the last; Coward swells ~15): every layer's
// expression climbs section by section, 50 → 75 → 100 → 127
for (const k of ['cb', 'vc', 'va', 'vl', 'vls', 'vcs', 'cbs', 'keys', 'sub']) for (const [b, v] of [[0, 50], [8, 75], [16, 100], [24, 127]]) S.cc(k, bar(b), 11, v);
S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'identity', { rt60: 2.2, wet: 0.16, predelay: 0.02 });
