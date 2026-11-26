// ─── Counterstance · the fall: New Game to the two windows, one minute, scored (sketch, round 1, 2026-11-26) ─────────────────────────
// The user, 2026-11-26, of this minute: "it has no musical que or decent sfx work". The picture is one continuous 60-second camera move
// from Pluto backlit in orbit down to two lit windows on one street (the session "Opening, minute one"), drawn to the same seconds as this.
// The idea the cue serves: one fall from the biggest, coldest, quietest thing to the smallest, warmest one.
// It follows the title (js/title.js): New Game's jump sounds the flight chord, G major (G1 D2 G2 B2 D3 G3), and the lullaby (js/music.js
// LULL, the life flash's song) is in G, so the whole cue lives in G. Its one tune is the lullaby's, at three distances:
//    the cold theme (10-32) is the lullaby's first two bars slowed eightfold (B A G D, C B A), wide and unrecognisable;
//    the town (34-50) plays its fragments at walking pace, passed between flute, solo violin and piano;
//    the music box (50-60) finds its first notes, B A G D, C B A, and stops on A: the G it wants is the life flash's.
// Seconds are beats here (60 BPM). The sections, in seconds from the press:
//    0-10   Pluto backlit: the title's flight chord (G) hangs on a quiet organ and thins to its bare fifth; one very low G under it
//   10-20   across the ice at dawn: the cold theme, flute without vibrato over quiet violins, open fifths in the low strings (Em, C, G),
//           no pulse; glockenspiel notes far apart, like far lights
//   20-25   the gate on the ice: the theme holds its D; the harmony slips to E flat major 7 (one new colour) and a harp rings once
//   25-32   the spark becomes a dome: the cello enters under it, warm, and rises C to D over C, G/B, D, swelling, a timpani roll under
//   32-34   through the glass: a hard silence (the dominant left hanging)
//   34-50   a living town: the downbeat on G; a pulse at 75 (harp eighths, pizzicato bass), warm strings, the lullaby's fragments on top
//           over G, C, Em, D, and C minor as it thins
//   50-60   one street, two windows: the music box over two hearts (1.08 Hz left, 1.15 Hz right, behind curtains), ending on A
//
//   node dev/music/fall-cue.mjs      dev/music/out/fall-cue.mp3 and its stems (a sketch, to be heard alone first; placed nowhere)
'use strict';
import path from 'node:path';
import { Score } from './score.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')), OUT = path.join(HERE, 'out');
// VSCO 2 (sfizz) for the orchestra, MuseScore General's music box (FluidSynth), fx.py's code voices for the low tone, the air and the hearts
const V = (file, o = {}) => ({ ch: 3, sfz: file, vol: 120, pan: 64, rev: 70, ...o });
const TRACKS = {
  organ: V('OrganQuiet.sfz', { ch: 1, stem: 'title', gain: 14, rev: 100 }),
  low: { fx: true, vol: 110, pan: 64, rev: 10, stem: 'low', gain: -22, eq: [['lp', 160]] },
  air: { fx: true, vol: 100, pan: 64, rev: 100, stem: 'lights', gain: -10 },
  fl: V('FluteSusNV.sfz', { ch: 2, stem: 'cold', pan: 58, rev: 110, gain: 2 }),
  vn: V('ViolinEnsSusVib-Quiet.sfz', { ch: 3, stem: 'cold', pan: 48, rev: 100, gain: 4 }),
  va: V('ViolaEnsSusVib-Quiet.sfz', { ch: 4, stem: 'cold', pan: 76, rev: 100, gain: 4 }),
  cb: V('ContrabassSusVB-Quiet.sfz', { ch: 5, stem: 'cold', pan: 70, rev: 80, gain: 4 }),
  glock: V('Glockenspiel.sfz', { ch: 6, stem: 'lights', pan: 84, rev: 127, gain: -4, eq: [['hp', 600]] }),
  harp: V('Harp.sfz', { ch: 7, stem: 'lights', pan: 40, rev: 110, gain: 2 }),
  vc: V('CelloEnsSusVib.sfz', { ch: 8, stem: 'warm', pan: 72, rev: 90, gain: 5 }),
  timp: V('TimpaniRolls.sfz', { ch: 10, stem: 'warm', pan: 64, rev: 90, gain: 2 }),
  timph: V('Timpani.sfz', { ch: 11, stem: 'warm', pan: 64, rev: 90, gain: 2 }),
  // the town
  tva: V('ViolaEnsSusVib.sfz', { ch: 12, stem: 'town', pan: 76, rev: 80, gain: 2 }),
  tvc: V('CelloEnsSusVib.sfz', { ch: 13, stem: 'town', pan: 72, rev: 80, gain: 2 }),
  pizz: V('ContrabassPizz.sfz', { ch: 14, stem: 'town', pan: 64, rev: 50, gain: 4 }),
  tharp: V('Harp.sfz', { ch: 15, stem: 'town', pan: 44, rev: 80, gain: 3 }),
  tfl: V('FluteSusVib.sfz', { ch: 2, stem: 'melody', pan: 56, rev: 90, gain: 10 }),
  solo: V('SViolinVib.sfz', { ch: 0, stem: 'melody', pan: 52, rev: 90, gain: 10 }),
  piano: { ch: 0, sfz: 'salamander/Salamander Grand Piano V3.sfz', vol: 118, pan: 60, rev: 90, stem: 'melody', gain: 6 },
  // the street
  box: { ch: 6, prog: 10, vol: 104, pan: 64, rev: 110, stem: 'box', eq: [['hp', 400]], gain: 16 },
  hc: { fx: true, vol: 110, pan: 34, rev: 30, stem: 'hearts', gain: -13, eq: [['lp', 260]] },   // Clyde's, left
  hv: { fx: true, vol: 110, pan: 94, rev: 30, stem: 'hearts', gain: -13, eq: [['lp', 260]] },   // Vee's, right
};

const S = Score({ bpm: 60, tracks: TRACKS }); S.setup();
const N = (tr, at, dur, notes, vel) => { for (const m of [].concat(notes)) S.note(tr, at, dur, typeof m === 'string' ? NOTE(m) : m, vel, false); };
const NOTE = (s) => { const P = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, m = /^([A-G])(b|#)?(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + P[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0); };

// ── 0-10, Pluto backlit: the flight chord hangs and thins (the third goes first: what's left is cold), the low G under it
N('organ', 0, 10.5, ['G2', 'D3', 'G3'], 70); N('organ', 0, 4.5, 'B3', 62); N('organ', 0, 6.5, 'D4', 58); N('organ', 0, 3.2, 'G4', 54);
S.ramp('organ', 0, 10.5, 105, 18);
S.fx('low', 'drone', 0, { m: 31, dur: 13, v: 0.55, fade_in: 1.5, fade_out: 4 });   // G1, 49 Hz

// ── 10-20, across the ice: the cold theme (the lullaby's B A G D, eight times slower) on the flute, the quiet violins an octave under
S.play('fl', 10, 'B5:3 A5:2 G5:2 D6:3', { vel: 70 }); S.ramp('fl', 10, 20, 70, 100);
S.play('vn', 10, 'B4:3 A4:2 G4:2', { vel: 64 }); N('vn', 17, 15, 'D5', 66);           // and holds D through the gate (17-32)
S.ramp('vn', 10, 17, 60, 92);
// open fifths in the low strings: Em (E B F#), C (C G D), G (G D A); the gate's E flat major 7 (Eb Bb G); then the dome's C, G/B, D
const PAD = [[10, 3, ['E2', 'B2', 'F#3']], [13, 4, ['C2', 'G2', 'D3']], [17, 3, ['G1', 'D2', 'A2']], [20, 5, ['Eb2', 'Bb2', 'G3']],
  [25, 2.5, ['C2', 'G3']], [27.5, 2, ['B1', 'D3']], [29.5, 2.5, ['D2', 'F#3', 'A3']]];
for (const [at, d, ns] of PAD) { N('cb', at, d + 0.15, ns[0], 72); N('va', at, d + 0.15, ns.slice(1), 66); }
S.ramp('cb', 10, 25, 70, 80); S.ramp('va', 10, 25, 66, 84);
// far lights: the glockenspiel, few and far apart, and the air high up
for (const [t, n, v] of [[11.4, 'F#6', 44], [13.9, 'B6', 38], [16.6, 'D7', 42], [18.7, 'A6', 34]]) N('glock', t, 2, n, v);
S.fx('air', 'air', 9, { m: 86, dur: 17, v: 0.35 });

// ── 20-25, the gate: one new colour (E flat major 7 under the held D) and a harp's ring, once, up through it
['Eb4', 'G4', 'Bb4', 'D5', 'G5', 'Bb5', 'D6'].forEach((n, i) => N('harp', 20.1 + i * 0.16, 3.5, n, 58 - i * 2));
N('glock', 23.2, 2, 'D7', 36);

// ── 25-32, the spark becomes a dome: the cello enters and rises (C to D), the cold theme above it goes on (C B A, slowed), the timpani rolls
S.play('vc', 25, 'C3:1.5 E3:1 G3:1.5 A3:1 B3:1 D4:1', { vel: 84 }); S.ramp('vc', 25, 31.95, 38, 122);
S.play('fl', 25, 'C6:2.5 B5:2 A5:2.5', { vel: 76 }); S.ramp('fl', 25, 31.95, 80, 118);
S.ramp('vn', 25, 31.95, 92, 120); S.ramp('cb', 25, 31.95, 80, 118); S.ramp('va', 25, 31.95, 84, 120);
N('timp', 29.4, 2.6, 'D2', 90); S.ramp('timp', 29.4, 31.95, 20, 120);

// ── 32-34, through the glass: nothing at all (the hall too), the D left hanging
S.hush(32, 33.98);

// ── 34-50, the town: 75 a minute (a beat 0.8 s), five bars of four: G, C, Em, D, C minor (thinning)
const Q = 0.8, BAR = 4 * Q, T0 = 34;
const TOWN = [['G', 'G1', ['B2', 'D3', 'G3'], ['G3', 'B3', 'D4', 'G4']], ['C', 'C2', ['C3', 'E3', 'G3'], ['G3', 'C4', 'E4', 'G4']],
  ['Em', 'E2', ['B2', 'E3', 'G3'], ['G3', 'B3', 'E4', 'G4']], ['D', 'D2', ['A2', 'D3', 'F#3'], ['A3', 'D4', 'F#4', 'A4']],
  ['Cm', 'C2', ['C3', 'Eb3', 'G3'], ['G3', 'C4', 'Eb4', 'G4']]];
N('timph', T0, 3, 'G2', 104);                                                   // the downbeat
TOWN.forEach(([, root, mid, arp], b) => {
  const a = T0 + b * BAR, last = b === 4;
  N('tvc', a, BAR + 0.1, [root.replace(/\d/, (d) => +d + 1), mid[0]], 76); N('tva', a, BAR + 0.1, mid.slice(1), 72);  // the warmth
  for (const x of last ? [0] : [0, 2]) N('pizz', a + x * Q, Q, root, 96 - b * 4);                                     // the bass on one and three
  const up = [...arp, arp[2], arp[1]], step = last ? Q : Q / 2;                                                         // the harp's eighths, quarters as it thins
  for (let k = 0, x = 0; x < 4 * Q - 1e-6; k++, x += step) N('tharp', a + x, step * 1.6, up[k % up.length], (k % 2 ? 58 : 70) - (last ? 10 : 0));
});
S.ramp('tvc', T0, T0 + 4 * BAR, 96, 104); S.ramp('tva', T0, T0 + 4 * BAR, 92, 100); S.ramp('tvc', T0 + 4 * BAR, 50.2, 100, 30); S.ramp('tva', T0 + 4 * BAR, 50.2, 96, 26);
S.ramp('tharp', 46.8, 50.2, 110, 60);
// the lullaby's fragments, passed from voice to voice (its bars 1, 2, 3, 6 and 7, in beats of 0.8 s)
const frag = (tr, bar, text, vel) => { let b = T0 + bar * BAR; for (const w of text.split(' ')) { const [n, d] = w.split(':'); if (n !== 'r') N(tr, b, +d * Q * 0.98, n, vel); b += +d * Q; } };
frag('tfl', 0, 'B4:1 A4:.5 G4:.5 D5:2', 84);
frag('solo', 1, 'C5:1 B4:.5 A4:.5 G4:2', 82);
frag('piano', 2, 'E5:1 G5:1 B5:1 A5:1', 70); frag('tfl', 2, 'r:2 B4:1 A4:1', 66);
frag('tfl', 3, 'E5:1 D5:.5 C5:.5 B4:2', 82); frag('solo', 3, 'r:2 G4:2', 62);
frag('solo', 4, 'C5:1 Eb5:1 D5:2', 74); S.ramp('solo', 46.8, 50.2, 100, 50);
S.ramp('tfl', T0, 47, 100, 104); S.ramp('solo', T0, 46.7, 100, 100);

// ── 50-60, the street: the music box finding the lullaby's first notes (64 a minute), stopping on A; under it the D fading, and two hearts
const BQ = 60 / 64; let b = 50.3;
for (const [n, d] of [['B4', 1], ['A4', 0.5], ['G4', 0.5], ['D5', 2]]) { N('box', b, d * BQ + 0.6, n, 78); b += d * BQ; }
b += 1.1;
for (const [n, d, v] of [['C5', 1, 74], ['B4', 0.5, 70], ['A4', 3, 66]]) { N('box', b, d * BQ + 0.8, n, v); b += d * BQ; }
N('vn', 50, 6.5, ['D5', 'A5'], 60); S.ramp('vn', 50, 56.5, 70, 0);
// the hearts at their own rates, behind the curtains, drifting in and out of step; in from 47, under the box from 50 (lub, then dub 0.18 s on)
for (const [tr, f] of [['hc', 1.08], ['hv', 1.15]]) for (let t = 47 + (tr === 'hv' ? 0.31 : 0); t < 60; t += 1 / f) {
  const k = Math.min(1, (t - 47) / 3); S.fx(tr, 'heart', t, { v: 0.9 * k }); S.fx(tr, 'heart', t + 0.18, { v: 0.55 * k }); }

S.render(OUT, 'fall-cue', { rt60: 3.6, predelay: 0.03, wet: 0.3, send_hp: 200 }, { lufs: -20 });
