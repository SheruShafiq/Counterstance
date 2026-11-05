// ─── Counterstance · the main theme, take 4: Tombaugh ────────────────────────
// The user, 2026-10-14, on take 3 (theme-strings.mjs): "waay too hopeful. Have you read the lore? It's not a pretty world,
// neither is it a pretty story"; "still not feeling the grandiosity of an interstellar story. No space feeling whatsoever.
// Neither can I really sense the future ... It reminds me of world of warcraft, early world of warcraft. Or some average HBO
// series about Vikings"; at 0:46 "not all harmonies compliment each other" (my bug: chords voiced as clusters, F#4 on G4).
// The canon already says what the music is (PROJECT0 §6): "Cyberpunk combat music, NieR / Expedition 33 vocal scores, doom
// metal for the big moments ... magic that sounds electronic, never chimes". Written from the world, not from a checklist:
// - **Pluto.** A sub drone that never stops: the black-hole plant under Tombaugh, the town's heart (LORE, agreed 18). Glassy
//   partials far above it: the cold, 40 AU from a sun that is only a bright star. Nothing in the middle at the start.
// - **Half synthetic.** Everyone is born with an implant (PROJECT0 §2). The orchestra and the voice are the human half; a precise
//   synth arpeggio is the machine half. It never stops once it starts, and in the fight it glitches (combat mode, fear suppressed,
//   feeling leaking back through).
// - **Dark harmony, no major lifts.** Minor chords a major third apart (E minor, C minor, G# minor: the hexatonic cycle, the
//   uncanny one), and the cadence down a semitone, F minor to E minor. Take 3's VI–III–VII and its A major were the hope.
// - **The drop that lands:** time slows into the black hole (the machine slows, everything falls), near silence, then doom.
// - **An ending that's set up:** the last cadence lands, and the whole score is pulled into the hole, then the dark piano.
// The motif is the same "stance": a fifth up, then down, here sequenced on each chord's root (E B, C G, G# D#) and closing on F.
//
//   node dev/music/theme-pluto.mjs        dev/music/out/pluto.mp3 and its stems
'use strict';
import path from 'node:path';
import { Score, chord, voicing, rootIn } from './score.mjs';

const S = Score({ bpm: 72, tracks: {
  piano:  { ch: 0,  prog: 0,  vol: 116, pan: 54, rev: 90,  stem: 'human' },
  voice:  { ch: 1,  prog: 53, vol: 104, pan: 66, rev: 120, stem: 'human' },   // the one wordless voice (NieR's way)
  choir:  { ch: 2,  prog: 52, vol: 104, pan: 64, rev: 110, stem: 'human' },
  oohs:   { ch: 4,  prog: 53, vol: 92,  pan: 64, rev: 120, stem: 'human' },
  vln:    { ch: 3, sfz: 'ViolinEnsSusVib.sfz',  vol: 120, gain: 4, pan: 40, rev: 90, stem: 'strings' },
  vla:    { ch: 3, sfz: 'ViolaEnsSusVib.sfz',   vol: 114, gain: 4, pan: 74, rev: 90, stem: 'strings' },
  vc:     { ch: 3, sfz: 'CelloEnsSusVib.sfz',   vol: 122, gain: 6, pan: 84, rev: 70, stem: 'strings' },
  cb:     { ch: 3, sfz: 'ContrabassSusVB.sfz',  vol: 122, gain: 6, pan: 70, rev: 60, stem: 'strings' },
  trem:   { ch: 3, sfz: 'ViolinEnsTrem.sfz',    vol: 100, gain: 0, pan: 30, rev: 110, stem: 'strings' },
  timp:   { ch: 3, sfz: 'Timpani.sfz',          vol: 118, gain: -2, pan: 60, rev: 80, stem: 'doom' },
  rolls:  { ch: 3, sfz: 'TimpaniRolls.sfz',     vol: 112, gain: -2, pan: 60, rev: 80, stem: 'doom' },
  perc:   { ch: 3, sfz: 'GM-StylePerc.sfz',     vol: 122, gain: -2, pan: 64, rev: 90, stem: 'doom' },  // 36 kick, 38 snare, 46 gong, 49 crash
  drone:  { fx: true, vol: 110, gain: -13,  pan: 64, rev: 20,  stem: 'void' },
  air:    { fx: true, vol: 100, gain: -4, pan: 64, rev: 110, stem: 'void' },
  arp:    { fx: true, vol: 100, gain: 6, pan: 72, rev: 40,  stem: 'machine' },
  doom:   { fx: true, vol: 110, gain: 1, pan: 64, rev: 30,  stem: 'doom' },
  fall:   { fx: true, vol: 110, gain: -2, pan: 64, rev: 60,  stem: 'void' },
} });
const { note, cc, ramp, play, voiced, bar } = S;

const CHAIN = ['Em', 'Em', 'Cm', 'Cm', 'G#m', 'G#m', 'Em', 'Em'];   // a bar each: minor chords a major third apart
const DOOM = ['Em', 'Em', 'Cm', 'Cm', 'G#m', 'G#m', 'Fm', 'Fm'];    // ...and the fall to F minor, a semitone above home
const MOTIF = 'E4:4 | B4:4 | C5:4 | G4:4 | G#4:4 | D#5:4 | E5:2 B4:2 | A4:2 G4:1 F4:1';
const MOTIF_DOOM = 'E4:4 | B4:4 | C5:4 | G4:4 | G#4:4 | D#5:4 | C5:2 Ab4:2 | G4:2 F4:2';

S.setup();
// the machine: sixteenths up and down the top of each chord, precise; bright opens its filter, glitch makes it stutter
function machine(a, names, { v = 0.5, bright = 2500, glitch = 0, step = 0.25 } = {}) {
  names.forEach((c, i) => { const ns = voicing(chord(c), 52, 88).filter((m) => m >= 64).slice(0, 5), seq = [0, 1, 2, 3, 4, 3, 2, 1];
    for (let j = 0; j < 4 / step; j++) S.fx('arp', 'arp', bar(a + i) + j * step, { m: ns[seq[j % 8] % ns.length], dur: step * 0.7, v: v * (j % 4 === 0 ? 1 : 0.75), bright, glitch }); });
}
function low(a, names, vel, { vc = true } = {}) { names.forEach((c, i) => { const r = rootIn(chord(c), 28); note('cb', bar(a + i), 4, r, vel); if (vc) for (const m of voicing(chord(c), 40, 55)) note('vc', bar(a + i), 4, m, vel - 6); }); }
function chorale(tr, a, names, lo, hi, vel) { voiced(tr, bar(a), names, { lo, hi, vel }); }
// doom: a power chord held for two beats, then chugs; the drums in half time (the snare on beat 3 at 72 BPM)
function doomBar(a, c, { v = 1 } = {}) {
  const r = rootIn(chord(c), 28);
  S.fx('doom', 'doom', bar(a), { m: r, dur: 2, v }); for (const x of [2.5, 3, 3.5]) S.fx('doom', 'doom', bar(a) + x, { m: r, dur: 0.3, v: v * 0.85 });
  note('perc', bar(a), 1, 36, 124, false); note('perc', bar(a) + 2.5, 1, 36, 104, false); note('perc', bar(a) + 2, 1, 38, 120, false);
  note('timp', bar(a), 2, r + 12, 120, false);
}

// ── bars 0–7: the void. The plant's hum, the cold far above, a low piano, then one voice ──
S.fx('drone', 'drone', 0, { m: 28, dur: bar(42), v: 0.8, fade_in: 8, fade_out: 2 });
S.fx('air', 'air', bar(2), { m: 88, dur: bar(22), v: 0.5 });
for (const [b, ms] of [[0, [28, 40]], [2, [35, 47]], [4, [28, 40]], [6, [31, 43]]]) for (const m of ms) note('piano', bar(b), 8, m, 72);
note('trem', bar(3), 20, 88, 34); note('trem', bar(3), 20, 95, 30); ramp('trem', bar(3), bar(6), 0, 70);
play('voice', bar(4), 'E5:4 | B5:4 | A5:2 G5:1 F5:1 | E5:4', { vel: 80 }); ramp('voice', bar(4), bar(5), 40, 105);
note('cb', bar(4), 16, 28, 70); note('vc', bar(4), 16, 40, 66); ramp('cb', bar(4), bar(8), 30, 100); ramp('vc', bar(4), bar(8), 30, 100);

// ── bars 8–15: the machine wakes, filtered, opening; the low strings move through the cycle; the cellos say the motif ──
machine(8, CHAIN, { v: 0.4, bright: 700 });
low(8, CHAIN, 84, { vc: false });
play('vc', bar(8), MOTIF, { t: -12, vel: 96 });
chorale('oohs', 8, CHAIN, 52, 67, 60); ramp('oohs', bar(8), bar(12), 30, 100);
for (let i = 8; i < 16; i += 2) S.fx('fall', 'boom', bar(i), { v: 0.45 });
for (const [b, c] of [[8, 'Em'], [10, 'Cm'], [12, 'G#m'], [14, 'Em']]) for (const m of voicing(chord(c), 28, 47).slice(0, 3)) note('piano', bar(b), 8, m, 62);

// ── bars 16–23: the size of it. The whole orchestra and choir in the cycle, wide; the motif high in the violins and the choir ──
machine(16, CHAIN, { v: 0.5, bright: 2600 });
low(16, CHAIN, 108);
chorale('vla', 16, CHAIN, 52, 69, 96); chorale('choir', 16, CHAIN, 52, 76, 96);
play('vln', bar(16), MOTIF, { t: 12, vel: 108 }); play('vln', bar(16), MOTIF, { vel: 100 }); play('voice', bar(16), MOTIF, { t: 12, vel: 90 });
for (const k of ['vln', 'vla', 'choir', 'vc', 'cb']) for (let i = 16; i < 24; i += 2) ramp(k, bar(i), bar(i + 2) - 0.25, 80, 122);  // each chord swells
for (const b of [16, 20]) { note('perc', bar(b), 6, 46, 120, false); S.fx('fall', 'boom', bar(b), { v: 0.9 }); }
for (const b of [17, 19, 21]) note('rolls', bar(b) + 2, 2, 40, 100, false);

// ── bars 24–25: gravity. The machine slows, everything falls into the hole, near silence ──
for (let j = 0; j < 8; j++) S.fx('arp', 'arp', bar(24) + j * 0.5, { m: [76, 71, 67, 64][j % 4], dur: 0.4, v: 0.45 - j * 0.04, bright: 1800 - j * 150 });
for (let j = 0; j < 3; j++) S.fx('arp', 'arp', bar(25) + j * 1.25, { m: [64, 59, 52][j], dur: 0.9, v: 0.25 - j * 0.06, bright: 600 });
S.fx('fall', 'fall', bar(24), { m: 64, dur: 5.5, v: 0.6 });  // gone two beats before the doom, so it lands out of near silence
for (const k of ['vln', 'vla', 'choir', 'vc', 'cb', 'voice', 'oohs']) { ramp(k, bar(24), bar(25) + 3, 110, 0); cc(k, bar(26) - 0.02, 11, 120); }
for (const [tr, lo, hi] of [['vln', 64, 84], ['vla', 52, 69], ['choir', 52, 76]]) voiced(tr, bar(24), ['Em'], { lo, hi, vel: 100, beats: 8 });
low(24, ['Em', 'Em'], 100);

// ── bars 26–41: doom, twice. Strings and choir over it fff, the voice wailing above; the machine glitches ──
for (const [a, glitch, lift] of [[26, 0.12, 0], [34, 0.35, 12]]) {
  DOOM.forEach((c, i) => doomBar(a + i, c, { v: i === 0 ? 1.1 : 1 }));
  for (const b of [a, a + 4]) { note('perc', bar(b), 6, 46, 127, false); note('perc', bar(b), 3, 49, 120, false); S.fx('fall', 'boom', bar(b), { v: 1 }); }
  machine(a, DOOM, { v: 0.55, bright: 3200, glitch });
  low(a, DOOM, 122);
  chorale('vla', a, DOOM, 52, 69, 110); chorale('choir', a, DOOM, 55, 79, 112); chorale('oohs', a, DOOM, 48, 64, 90);
  play('vln', bar(a), MOTIF_DOOM, { t: 12, vel: 120 }); play('vln', bar(a), MOTIF_DOOM, { vel: 116 });
  play('vc', bar(a), MOTIF_DOOM, { t: -12, vel: 120 });
  if (lift) play('voice', bar(a), MOTIF_DOOM, { t: 12, vel: 112 });
}

// ── bar 42: home, once, with everything; then the hole takes it all ──
for (const [tr, lo, hi] of [['vln', 64, 88], ['vla', 52, 69], ['vc', 40, 55], ['choir', 52, 79]]) voiced(tr, bar(42), ['Em'], { lo, hi, vel: 124, beats: 2 });
note('cb', bar(42), 2, 28, 124); doomBar(42, 'Em', { v: 1.2 }); note('perc', bar(42), 6, 46, 127, false);
S.fx('fall', 'fall', bar(42), { m: 52, dur: 6, v: 1 }); S.fx('fall', 'boom', bar(42), { v: 1.1 });
for (const k of ['vln', 'vla', 'vc', 'cb', 'choir']) ramp(k, bar(42), bar(42) + 2, 124, 0);

// ── bars 44–49: the dark piano, the plant still humming, the machine still running, slower, until it stops ──
S.fx('drone', 'drone', bar(43), { m: 28, dur: bar(7), v: 0.6, fade_in: 3, fade_out: 6 });
play('piano', bar(44), 'E3:4 | B3:4 | A3:2 G3:1 F3:1 | E3:8', { vel: 74 });
for (const [b, ms] of [[44, [28, 35]], [46, [29, 36]], [47, [28, 35]]]) for (const m of ms) note('piano', bar(b), 8, m, 66);
play('voice', bar(45), 'B4:8 | E4:8', { vel: 54 }); ramp('voice', bar(45), bar(49), 80, 0);
for (let j = 0; j < 10; j++) S.fx('arp', 'arp', bar(44) + j * (0.5 + j * 0.12) * 2, { m: [64, 67, 71, 67][j % 4], dur: 0.3, v: 0.22 - j * 0.018, bright: 500 });

S.render(path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), 'pluto', { rt60: 4.5, wet: 0.36 });
