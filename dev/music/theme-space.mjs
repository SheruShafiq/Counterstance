// ─── Counterstance · the main theme, take 2: the space version ───────────────
// The user, 2026-10-14, on take 1 (dev/music/theme.mjs): "sounds a bit early 80s with the synth waves ... a better fit for a
// typical grasslands, magical rpg. Not our interstellar year 7000"; "the theme I want you to hunt here is something Hans
// Zimmer esk, Interstellar". RESEARCH.md, "Interstellar's score".
//
// The same motif as take 1 (D A G F, then down to D), so we learn whether the RPG feel was the notes or the writing.
// Here it is written the way Zimmer wrote Interstellar: a pipe organ as the heart, a small pulsing figure on piano that
// never stops, harmony in a few chords (Dm Bb F C), the motif slowed to two bars a note, layers added one at a time,
// a clock that ticks through everything (in "Mountains" each tick is a day on Earth), and a pause where only the clock is left.
//
//   node dev/music/theme-space.mjs        dev/music/out/space.mp3 and its stems (bed, pulse, ostinato, melody)
'use strict';
import path from 'node:path';
import { Score, chord, tones, rootIn } from './score.mjs';

const S = Score({ bpm: 100, tracks: {
  organ:   { ch: 0,  prog: 19, vol: 100, pan: 64, rev: 110, stem: 'melody' },  // church organ: the heart
  pedal:   { ch: 1,  prog: 19, vol: 108, pan: 64, rev: 110, stem: 'bed' },     // the organ's low notes
  piano:   { ch: 2,  prog: 0,  vol: 96,  pan: 54, rev: 90,  stem: 'ostinato' },
  harp:    { ch: 4,  prog: 46, vol: 74,  pan: 84, rev: 90,  stem: 'ostinato' },
  strings: { ch: 5,  prog: 48, vol: 88,  pan: 44, rev: 80,  stem: 'ostinato' },  // the sixteenths
  slow:    { ch: 6,  prog: 49, vol: 86,  pan: 64, rev: 90,  stem: 'bed' },
  basses:  { ch: 7,  prog: 43, vol: 96,  pan: 70, rev: 70,  stem: 'bed' },
  choir:   { ch: 8,  prog: 52, vol: 92,  pan: 64, rev: 110, stem: 'bed' },
  drums:   { ch: 9,  prog: 0,  vol: 100, pan: 64, rev: 60,  stem: 'pulse' },   // the clock, and the bass drum
  timpani: { ch: 10, prog: 47, vol: 106, pan: 64, rev: 80,  stem: 'pulse' },
  horns:   { ch: 11, prog: 60, vol: 100, pan: 40, rev: 90,  stem: 'melody' },
  bones:   { ch: 12, prog: 57, vol: 100, pan: 84, rev: 80,  stem: 'melody' },
  tuba:    { ch: 13, prog: 58, vol: 100, pan: 70, rev: 70,  stem: 'melody' },
  oohs:    { ch: 14, prog: 53, vol: 80,  pan: 64, rev: 110, stem: 'bed' },
  pad:     { ch: 15, prog: 89, vol: 60,  pan: 64, rev: 100, stem: 'bed' },     // warm pad, under everything: the synth programming
} });
const { note, cc, ramp, play, chords, bar } = S;

const P = ['Dm', 'Bb', 'F', 'F', 'C', 'Bb', 'C', 'Dm'];
const P2 = ['Dm', 'Bb', 'F', 'F', 'C', 'Bb', 'Eb', 'Dm']; // the last time: the Phrygian Eb of take 1, as one dark chord
const SLOW = 'D4:8 | A4:8 | G4:4 | F4:4 | E4:4 | D4:4';  // the motif, two bars a note at first
const SLOW2 = 'D4:8 | A4:8 | G4:4 | F4:4 | Eb4:4 | D4:4';
const D1 = 26, D2 = 38;

S.setup();
// the clock: a wood block every beat (from bar `a` to `b`), every `step` beats
function clock(a, b, step = 1, vel = 66) { for (let x = bar(a); x < bar(b); x += step) note('drums', x, 0.2, x % 4 === 0 ? 76 : 77, vel + (x % 4 === 0 ? 8 : 0), false); }
// the figure that never stops: eighths rocking through the chord, Cornfield Chase's way
const ROCK = [0, 2, 1, 3, 0, 2, 1, 4];
function figure(tr, a, names, { lo = 57, hi = 76, vel = 70, t = 0 } = {}) {
  names.forEach((c, i) => { const ns = tones(chord(c), lo, hi, t); ROCK.forEach((k, j) => note(tr, bar(a + i) + j * 0.5, 0.55, ns[k % ns.length], vel + (j % 4 === 0 ? 10 : 0))); });
}
function sixteenths(tr, a, names, vel = 64) { names.forEach((c, i) => { const ns = tones(chord(c), 50, 64); for (let j = 0; j < 16; j++) note(tr, bar(a + i) + j * 0.25, 0.25, ns[[0, 1, 2, 1][j % 4] % ns.length], vel + (j % 4 === 0 ? 14 : 0)); }); }
function roots(tr, a, names, lo, vel, octave = true) { names.forEach((c, i) => { const r = rootIn(chord(c), lo); note(tr, bar(a + i), 4, r, vel); if (octave) note(tr, bar(a + i), 4, r + 12, vel - 10); }); }
function braam(beat, big = 0) { // the low brass and the organ at once, a bass drum and timpani under it
  for (const m of [26, 33, 38, 45]) note('bones', beat, 3, m + 12, 112 + big, false);
  note('tuba', beat, 3, D1 + 12, 116 + big, false); note('timpani', beat, 2, D2, 120 + big, false); note('drums', beat, 1, 35, 120 + big, false);
}

// bars 0–3: the clock alone, then the organ's low D breathing in under it
clock(0, 44);
note('pedal', bar(1), 12, D1, 80); note('pedal', bar(1), 12, D2, 70); ramp('pedal', bar(1), bar(4), 20, 100);
note('pad', bar(0), 16, 50, 50); note('pad', bar(0), 16, 57, 45); ramp('pad', 0, bar(4), 10, 90);

// bars 4–11: the piano's figure starts; the pedal follows the roots
figure('piano', 4, P, { vel: 80 }); roots('pedal', 4, P, D1, 76);
chords('pad', bar(4), P, { lo: 50, hi: 62, vel: 44 });

// bars 12–19: the organ says the motif, slowly; voices and harp join
figure('piano', 12, P, { vel: 84 }); roots('pedal', 12, P, D1, 80);
play('organ', bar(12), SLOW, { vel: 84 }); play('organ', bar(12), SLOW, { t: 12, vel: 60 }); // with a 4' rank an octave up
chords('oohs', bar(12), P, { lo: 55, hi: 69, vel: 60 }); ramp('oohs', bar(12), bar(16), 40, 105);
figure('harp', 16, P.slice(4), { lo: 69, hi: 88, vel: 60 });
chords('pad', bar(12), P, { lo: 50, hi: 62, vel: 44 });

// bars 20–27: strings in sixteenths, basses, the choir open; the organ up an octave, its chords under it; a timpani roll
figure('piano', 20, P, { vel: 76 }); figure('harp', 20, P, { lo: 69, hi: 88, vel: 64 });
sixteenths('strings', 20, P); ramp('strings', bar(20), bar(28), 70, 120);
roots('basses', 20, P, D1 + 12, 84, false); roots('pedal', 20, P, D1, 88);
play('organ', bar(20), SLOW, { t: 12, vel: 90 }); play('organ', bar(20), SLOW, { vel: 76 }); chords('organ', bar(20), P, { lo: 50, hi: 60, vel: 62 });
chords('choir', bar(20), P, { lo: 55, hi: 72, vel: 72 }); ramp('choir', bar(20), bar(28), 50, 120);
chords('slow', bar(20), P, { lo: 43, hi: 62, vel: 70 }); ramp('slow', bar(20), bar(28), 60, 120);
for (let k = 0; k < 16; k++) note('timpani', bar(27) + k * 0.25, 0.25, D2 + 7, 50 + k * 4.5, false);

// bars 28–43: everything, twice; all the organ's stops out (three octaves), the brass under it, a braam every other bar
function full(a, names, motif, lift) {
  figure('piano', a, names, { vel: 86 }); figure('piano', a, names, { lo: 45, hi: 60, vel: 74 }); figure('harp', a, names, { lo: 69, hi: 88, vel: 70 });
  sixteenths('strings', a, names, 80); roots('basses', a, names, D1 + 12, 100, false); roots('pedal', a, names, D1, 104);
  for (const t of [0, 12, -12]) play('organ', bar(a), motif, { t: t + lift, vel: 100 });
  chords('organ', bar(a), names, { lo: 50, hi: 62, vel: 84 });
  play('horns', bar(a), motif, { vel: 104 }); play('bones', bar(a), motif, { t: -12, vel: 100 }); play('tuba', bar(a), motif, { t: -24, vel: 96 });
  chords('choir', bar(a), names, { lo: 57, hi: 76, vel: 100 }); chords('slow', bar(a), names, { lo: 43, hi: 74, vel: 96 });
  chords('pad', bar(a), names, { lo: 38, hi: 50, vel: 56 });
  for (let i = 0; i < 8; i += 2) braam(bar(a + i));
}
for (const k of ['strings', 'choir', 'slow']) cc(k, bar(28), 11, 120);
full(28, P, SLOW, 0);
full(36, P2, SLOW2, 0);
braam(bar(42), 10); // the Eb: the biggest
// bar 44: the pause. Everything out but the clock
for (const k in S.T) if (k !== 'drums') { cc(k, bar(44), 11, 0); cc(k, bar(45) - 0.05, 11, 110); }
note('drums', bar(43) + 3.5, 0.2, 77, 30, false); clock(44, 45, 1, 54);

// bars 45–52: the piano alone with the motif at its own speed; the clock at half its rate (time, stretched); the pedal returns
clock(45, 53, 2, 60);
play('piano', bar(45), 'D5:4 | A5:4 | G5:2 F5:2 | E5:2 D5:2 | D4:4 | A4:4 | G4:2 F4:2 | E4:2 D4:6', { vel: 92 });
for (const [i, c] of ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'C', 'D5'].entries()) for (const m of tones(chord(c), 38, 50)) note('piano', bar(45 + i), 4, m, 70);
note('pedal', bar(49), 16, D1, 60); note('pedal', bar(49), 16, D1 + 7, 50); ramp('pedal', bar(49), bar(53), 80, 0);

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'space');
