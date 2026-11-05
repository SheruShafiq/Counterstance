// ─── Counterstance · the main theme, take 5: Tombaugh, Zimmer's way ─────────
// The user, 2026-10-14, on take 4 (theme-pluto.mjs): "much much better ... an excellent step in the right direction";
// "some of the instruments in the loudest sections were muffled behind the others, the mix isn't great"; "a bit too
// stereotypically space and alieny. I was hoping for more of a Interstellar Hans Zimmer feel" (after take 2's clock and
// organ were turned down: "Not a fan of the clocks concept"; "that's alot of organ").
// What Interstellar does, from the score the user sent (Cornfield Chase's MIDI, read with read-midi.mjs) and RESEARCH:
// - **Two voices moving as one:** on top a semitone rocking in triplets (B–C there), under it an arpeggio climbing the chord.
//   Here the rocking is E–F, the motif's own sigh. It is a pulse, not a clock: no wood block, no tick.
// - **One note that stays while the world changes:** every chord here holds E (E minor, F major 7, A minor, C), the way
//   Cornfield Chase holds its E through F, Am, C and Em. "It all resolves within three chords" (Zimmer).
// - **Long-note melodies, octaves wide**, over a left hand spread low (F2 C3 E3 A3 in Cornfield's bar 29).
// - **Swells, not beats:** the orchestra breathes in waves; the drums are few and huge.
// - **The organ as breath and weight only:** its pedal, low and quiet, under the strings (the user didn't want a lot of it).
// Kept from take 4 (approved as the right direction): the dark world, the human and machine halves (the synth doubles the
// rocking figure, warm, no glitch), the fall into near silence before the biggest entry, the set-up ending, the dark piano.
// Dropped as "stereotypically space and alieny": the glass partials, the chain of minor chords a third apart, the glitching.
// Mixed for clarity: EQ per track (mix.py), the low end kept out of the hall, a shorter hall.
//
//   node dev/music/theme-zimmer.mjs        dev/music/out/zimmer.mp3 and its stems
'use strict';
import path from 'node:path';
import { Score, chord, voicing, rootIn } from './score.mjs';

const MUD = ['peak', 400, -5, 0.9];  // where take 4 piled up: the doom, strings, choir and machine all at 160–640 Hz
const S = Score({ bpm: 72, tracks: {
  piano:  { ch: 0,  prog: 0,  vol: 118, pan: 54, rev: 80,  stem: 'piano', eq: [['high', 3000, 2]] },
  voice:  { ch: 1,  prog: 53, vol: 100, pan: 66, rev: 110, stem: 'voices', eq: [['hp', 200]] },
  choir:  { ch: 2,  prog: 52, vol: 100, pan: 64, rev: 110, stem: 'voices', eq: [['hp', 180], ['peak', 900, -3, 1.0]] },  // under the violins' melody band
  oohs:   { ch: 4,  prog: 53, vol: 90,  pan: 64, rev: 110, stem: 'voices', eq: [['hp', 200], MUD] },
  organ:  { ch: 5,  prog: 19, vol: 92,  pan: 64, rev: 70,  stem: 'organ', eq: [['lp', 900]] },   // the pedal only
  vln:    { ch: 3, sfz: 'ViolinEnsSusVib.sfz', vol: 122, gain: 5, pan: 40, rev: 80, stem: 'strings', eq: [['hp', 180], ['high', 2500, 3]] },
  vla:    { ch: 3, sfz: 'ViolaEnsSusVib.sfz',  vol: 114, gain: 3, pan: 74, rev: 80, stem: 'strings', eq: [['hp', 120], MUD] },
  vc:     { ch: 3, sfz: 'CelloEnsSusVib.sfz',  vol: 122, gain: 6, pan: 82, rev: 60, stem: 'strings', eq: [['peak', 300, -2, 1.0]] },
  cb:     { ch: 3, sfz: 'ContrabassSusVB.sfz', vol: 122, gain: 6, pan: 70, rev: 40, stem: 'strings', eq: [['lp', 2000]] },
  bones:  { ch: 3, sfz: 'TromboneSus.sfz',     vol: 104, gain: 4, pan: 74, rev: 60, stem: 'brass', eq: [['lp', 2500], MUD] },
  tuba:   { ch: 3, sfz: 'TubaSus.sfz',         vol: 108, gain: 4, pan: 64, rev: 40, stem: 'brass', eq: [['lp', 1200]] },
  timp:   { ch: 3, sfz: 'Timpani.sfz',         vol: 118, gain: -2, pan: 60, rev: 80, stem: 'drums' },
  rolls:  { ch: 3, sfz: 'TimpaniRolls.sfz',    vol: 112, gain: -3, pan: 60, rev: 80, stem: 'drums' },
  perc:   { ch: 3, sfz: 'GM-StylePerc.sfz',    vol: 120, gain: -3, pan: 64, rev: 80, stem: 'drums' },   // 36 kick, 46 gong, 49 crash, 50 swell
  drone:  { fx: true, vol: 100, gain: -16, pan: 64, rev: 10, stem: 'low', eq: [['lp', 200]] },     // the plant, felt more than heard now
  arp:    { fx: true, vol: 100, gain: 2,   pan: 76, rev: 50, stem: 'machine', eq: [['hp', 300], MUD] },
  doom:   { fx: true, vol: 100, gain: -7,  pan: 64, rev: 10, stem: 'low', eq: [['lp', 700], ['hp', 45]] },   // an undercurrent, not a guitar in front
  fall:   { fx: true, vol: 110, gain: -3,  pan: 64, rev: 50, stem: 'low' },
} });
const { note, cc, ramp, play, voiced, bar } = S;

const P = ['Em', 'Em', 'Fmaj7', 'Fmaj7', 'Am', 'Am', 'C', 'C'];        // every chord holds E
const P2 = ['Am', 'Am', 'C', 'C', 'Fmaj7', 'Fmaj7', 'Em', 'Em'];       // the last climb, down to F and home: the sigh, as harmony
const M1 = 'E5:4 B5:4 | A5:4 G5:2 F5:2 | E5:8 | G5:4 E5:4';            // the stance, slow: a fifth up, then down through F
const M2 = 'E5:4 B5:4 | C6:4 A5:4 | B5:4 A5:2 G5:2 | G5:8';
const M3 = 'C6:4 B5:4 | E6:4 D6:2 C6:2 | A5:4 G5:2 F5:2 | E5:8';

S.setup();
// the figure: triplet eighths, each one a pair, the top rocking E–F and the arpeggio climbing under it (Cornfield Chase's engine)
function figure(a, names, { vel = 64, top = 76, lo = 52, hi = 71, synth = 0 } = {}) {
  names.forEach((c, i) => { const ns = voicing(chord(c), lo, hi).filter((m) => m >= lo && m % 12 !== 4).slice(0, 4);
    for (let k = 0; k < 12; k++) { const b = bar(a + i) + k / 3, acc = k % 3 === 0 ? 10 : 0;
      note('piano', b, 0.4, top + (k % 2), vel + acc - 6); note('piano', b, 0.4, ns[k % ns.length], vel + acc - 12);
      if (synth) S.fx('arp', 'arp', b, { m: top + 12 + (k % 2), dur: 0.25, v: synth * (acc ? 1 : 0.7), bright: 1100 }); } });
}
// the left hand and the low strings: the root and its fifth, spread low and held
function low(a, names, vel, { piano = true, strings = true } = {}) {
  names.forEach((c, i) => { const r = rootIn(chord(c), 28);
    if (piano && i % 2 === 0) for (const m of [r + 12, r + 19]) note('piano', bar(a + i), 8, m, vel - 20);
    if (strings) { note('cb', bar(a + i), 4, r, vel); for (const m of voicing(chord(c), 40, 55)) note('vc', bar(a + i), 4, m, vel - 8); } });
}
function swell(tracks, a, n, lo = 70, hi = 122) { for (const k of tracks) for (let i = a; i < a + n; i += 2) ramp(k, bar(i), bar(i + 2) - 0.25, lo, hi); }
function pedal(a, names, vel) { names.forEach((c, i) => { if (i % 2 === 0) { const r = rootIn(chord(c), 24); note('organ', bar(a + i), 8, r, vel); note('organ', bar(a + i), 8, r + 12, vel - 10); } }); }

// ── bars 0–7: the figure alone, its E held from the first note; the plant felt underneath; then one voice ──
S.fx('drone', 'drone', 0, { m: 28, dur: bar(43), v: 0.8, fade_in: 10, fade_out: 3 });
figure(0, P, { vel: 54 }); ramp('piano', 0, bar(2), 70, 115);
play('voice', bar(4), 'E5:8 | E5:4 F5:4', { vel: 72 }); ramp('voice', bar(4), bar(6), 40, 100);

// ── bars 8–15: the cellos say the stance; the low strings and the left hand arrive; the machine doubles the figure, warm ──
figure(8, P, { vel: 60, synth: 0.3 });
low(8, P, 84);
play('vc', bar(8), M1, { t: -12, vel: 100 });
voiced('oohs', bar(8), P, { lo: 52, hi: 67, vel: 58 }); swell(['oohs'], 8, 8, 40, 100);

// ── bars 16–23: the first wave. Violins in octaves with the stance, choir, the organ's pedal under it all ──
figure(16, P, { vel: 66, synth: 0.38 });
low(16, P, 104);
play('vln', bar(16), M1, { vel: 104 }); play('vln', bar(16), M1, { t: 12, vel: 96 });
voiced('vla', bar(16), P, { lo: 52, hi: 69, vel: 88 }); voiced('choir', bar(16), P, { lo: 55, hi: 74, vel: 88 });
pedal(16, P, 70);
swell(['vln', 'vla', 'choir', 'vc', 'cb'], 16, 8);
for (const b of [16, 20]) { note('perc', bar(b), 6, 46, 100, false); note('timp', bar(b), 2, 40, 104, false); }
note('perc', bar(22), 8, 50, 100, false); note('rolls', bar(23), 4, 40, 110, false); ramp('rolls', bar(23), bar(24) - 0.5, 50, 127);

// ── bars 24–25: the fall. The figure thins and slows, the low strings sink, near silence ──
for (let k = 0; k < 9; k++) note('piano', bar(24) + k * (0.33 + k * 0.08), 0.5, [76, 77, 76, 77, 76, 72, 69, 64, 52][k], 70 - k * 5);
S.fx('fall', 'fall', bar(24), { m: 52, dur: 5.5, v: 0.5 });
for (const k of ['vln', 'vla', 'choir', 'vc', 'cb', 'voice', 'oohs', 'organ']) { ramp(k, bar(24), bar(25) + 2, 110, 0); cc(k, bar(26) - 0.02, 11, 120); }
for (const [tr, lo, hi] of [['vln', 64, 84], ['vla', 52, 69], ['choir', 55, 74]]) voiced(tr, bar(24), ['Em'], { lo, hi, vel: 96, beats: 8 });
low(24, ['Em', 'Em'], 96, { piano: false });

// ── bars 26–41: the wall. Sixteenth-triplet figure, the stance in three octaves of strings and the choir, organ and low brass
//    under it, the doom as an undercurrent, a few huge drums ──
for (const [a, names, mel] of [[26, P, M2], [34, P2, M3]]) {
  figure(a, names, { vel: 70, top: 76, synth: 0.5 });  // under the strings' melody band (measured: 88 against their 90 at 640–1280 Hz)
  low(a, names, 124);
  play('vln', bar(a), mel, { vel: 122 }); play('vln', bar(a), mel, { t: 12, vel: 116 }); play('vla', bar(a), mel, { t: -12, vel: 116 });
  play('vc', bar(a), mel, { t: -24, vel: 120 });
  voiced('choir', bar(a), names, { lo: 57, hi: 79, vel: 104 }); voiced('oohs', bar(a), names, { lo: 52, hi: 67, vel: 84 });
  pedal(a, names, 92);
  names.forEach((c, i) => { if (i % 2 === 0) { const r = rootIn(chord(c), 28); for (const m of [r + 12, r + 19]) note('bones', bar(a + i), 8, m, 104); note('tuba', bar(a + i), 8, r + 12, 112); } });
  names.forEach((c, i) => { const r = rootIn(chord(c), 28); for (const x of [0, 0.75, 1.5, 2, 3, 3.5]) S.fx('doom', 'doom', bar(a + i) + x, { m: r, dur: x ? 0.3 : 1.5, v: x ? 0.7 : 1 }); });
  for (let i = 0; i < 8; i += 2) { note('perc', bar(a + i), 1, 36, 124, false); note('timp', bar(a + i), 2, rootIn(chord(names[i]), 28) + 12, 124, false); note('perc', bar(a + i), 6, 46, 116, false); }
  swell(['vln', 'vla', 'choir'], a, 8, 96, 127);
}
S.fx('fall', 'boom', bar(26), { v: 1 }); note('perc', bar(26), 3, 49, 124, false); note('perc', bar(34), 3, 49, 124, false);

// ── bar 42: home, everything once; then it is all pulled under ──
for (const [tr, lo, hi] of [['vln', 64, 88], ['vla', 52, 69], ['vc', 40, 55], ['choir', 52, 79]]) voiced(tr, bar(42), ['Em'], { lo, hi, vel: 124, beats: 2 });
note('cb', bar(42), 2, 28, 124); note('organ', bar(42), 3, 28, 100); note('perc', bar(42), 6, 46, 127, false); note('timp', bar(42), 2, 40, 127, false);
S.fx('fall', 'fall', bar(42), { m: 52, dur: 6, v: 0.9 }); S.fx('fall', 'boom', bar(42), { v: 1 });
for (const k of ['vln', 'vla', 'vc', 'cb', 'choir', 'organ']) ramp(k, bar(42), bar(42) + 2, 124, 0);

// ── bars 44–49: the dark piano: the figure once more, slowing, in the bass; the stance; the hum fading ──
S.fx('drone', 'drone', bar(43), { m: 28, dur: bar(7), v: 0.6, fade_in: 3, fade_out: 6 });
play('piano', bar(44), 'E3:4 B3:4 | A3:2 G3:1 F3:1 E3:4 | r:4 | E2:8', { vel: 76 });
for (const [b, ms] of [[44, [28, 35]], [45, [29, 36]], [46, [28, 35]]]) for (const m of ms) note('piano', bar(b), 8, m, 64);
for (let k = 0; k < 8; k++) note('piano', bar(46) + k * (0.6 + k * 0.15), 0.6, [64, 65, 64, 65, 64, 65, 64, 64][k], 52 - k * 4);
play('voice', bar(45), 'B4:8 | E4:8', { vel: 52 }); ramp('voice', bar(45), bar(49), 80, 0);

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'zimmer', { rt60: 3.2, wet: 0.3, predelay: 0.04, send_hp: 220 });
