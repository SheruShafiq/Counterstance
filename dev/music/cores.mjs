// ─── Counterstance · six core melodies, a quick demo ────────────────────────
// The user, 2026-10-15, after take 5: "I don't like the chorus" ("The main rythm, like the key melody, the repeating
// pattern, the core tone"); "Let's be a bit more creative ... none of them are typical, they are all full of surprises and
// breaking convention"; "Don't try to fix this one, make 4 to 6 different short core melodies, first, like a quick demo,
// then we'll build on it."
// Six cores, each a melody, a rhythm and a sound of its own, each 20–30 s with a bare arrangement so the core is what's judged:
//   1 the machine in seven · 2 the parry · 3 two halves · 4 the devil's interval · 5 home on Pluto · 6 the reactor anthem
//
//   node dev/music/cores.mjs [1-6 ...]     dev/music/out/core-N.mp3
'use strict';
import path from 'node:path';
import { Score, chord, voicing, rootIn } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const only = process.argv.slice(2).filter((a) => /^\d$/.test(a)).map(Number);
const HALL = { rt60: 2.6, wet: 0.26, predelay: 0.03, send_hp: 220 };
const sfz = (file, o = {}) => ({ ch: 3, sfz: file, vol: 120, pan: 64, rev: 70, stem: 'all', ...o });
const gm = (prog, ch, o = {}) => ({ ch, prog, vol: 116, pan: 64, rev: 80, stem: 'all', ...o });
const fx = (o = {}) => ({ fx: true, vol: 110, pan: 64, rev: 30, stem: 'all', ...o });

const CORES = {
  // 1 ── the machine in seven: a riff in 7/8 (2+2+3), the beats here are eighths. Low strings hammer it, the bass doubles it
  //      an octave down; the second half turns the last group up a tritone (Bb). A held violin line rocks above it.
  1: () => {
    const S = Score({ bpm: 220, tracks: { vc: sfz('CelloEnsSpic.sfz', { gain: 8 }), cb: sfz('ContrabassSpic.sfz', { gain: 6 }),
      vln: sfz('ViolinEnsSusVib.sfz', { gain: 2, pan: 40, rev: 90 }), bass: fx({ gain: -3, rev: 5 }), dr: fx({ gain: 0, rev: 15 }) } });
    S.setup(); const BAR = 7;
    const A = [[0, 40, 1], [1, 40, 0], [2, 43, 1], [3, 40, 0], [4, 41, 1], [5, 40, 0], [6, 35, 0]];   // E E | G E | F E B
    const Bv = [[0, 40, 1], [1, 40, 0], [2, 43, 1], [3, 40, 0], [4, 46, 1], [5, 45, 0], [6, 43, 0]];  // E E | G E | Bb A G
    for (let b = 0; b < 12; b++) { const riff = b % 4 === 3 || b >= 8 && b % 2 ? Bv : A;
      for (const [x, m, acc] of riff) { const t = b * BAR + x; S.note('vc', t, 0.8, m, acc ? 124 : 96); if (b >= 2) S.note('cb', t, 0.8, m - 12, acc ? 120 : 92);
        if (b >= 4) S.fx('bass', 'reese', t, { m: m - 12, dur: 0.9, v: acc ? 1 : 0.8 }); }
      if (b >= 4) { for (const x of [0, 2, 4]) S.fx('dr', 'kick', b * BAR + x, { v: 1 }); S.fx('dr', 'snare', b * BAR + 4, { v: 0.9 }); for (let k = 0; k < 7; k++) S.fx('dr', 'hat', b * BAR + k, { v: k % 2 ? 0.3 : 0.5 }); } }
    S.play('vln', 2 * BAR, `E5:${BAR * 2} | F5:${BAR * 2} | E5:${BAR} G5:${BAR} | F5:${BAR * 2} | Bb5:${BAR * 2}`, { vel: 104 });
    S.ramp('vln', 2 * BAR, 4 * BAR, 50, 120);
    return S;
  },
  // 2 ── the parry: a rising phrase cut dead on the "and" of three (every parry cuts the world's light, rule 3), half a beat of
  //      nothing, then one struck note with steel on it (an anvil and a brake drum, the strike). It happens every bar.
  2: () => {
    const S = Score({ bpm: 92, tracks: { piano: gm(0, 0, { gain: 2 }), vln: sfz('ViolinEnsSusVib.sfz', { gain: 4, pan: 40 }), vla: sfz('ViolaEnsSusVib.sfz', { gain: 2, pan: 76 }),
      vc: sfz('CelloEnsSusVib.sfz', { gain: 5 }), cb: sfz('ContrabassSusVB.sfz', { gain: 4 }), perc: sfz('GM-StylePerc.sfz', { gain: 2, rev: 90 }), low: fx({ gain: -2 }) } });
    S.setup();
    const PH = [['E5:1 G5:1 B5:1 r:0.5 C6:0.5', 'Em'], ['B5:3 r:0.5 A5:0.5', 'Cmaj7'], ['A5:1 G5:1 E5:1 r:0.5 F5:0.5', 'Am'], ['E5:3 r:0.5 B4:0.5', 'B'],
                ['E5:1 G5:1 B5:1 r:0.5 D6:0.5', 'Em'], ['C6:3 r:0.5 B5:0.5', 'Cmaj7'], ['A5:1 C6:1 E6:1 r:0.5 F6:0.5', 'Am'], ['E6:4', 'Em']];
    PH.forEach(([mel, c], i) => { const a = i * 4;
      S.play('piano', a, mel, { vel: 92 }); if (i >= 2) S.play('vln', a, mel, { vel: 110 });
      for (const [tr, lo, hi] of [['vla', 52, 69], ['vc', 40, 55]]) S.voiced(tr, a, [c], { lo, hi, vel: 96, beats: 3 });
      S.note('cb', a, 3, rootIn(chord(c), 28), 104);
      if (i < 7) { for (const k of ['vln', 'vla', 'vc', 'cb']) { S.cc(k, a + 3, 11, 0); S.cc(k, a + 3.48, 11, 120); }   // the light goes out
        S.note('perc', a + 3.5, 2, 67, 124, false); S.note('perc', a + 3.5, 2, 68, 110, false); S.fx('low', 'boom', a + 3.5, { v: 0.7 }); } });
    S.note('perc', 28, 6, 46, 110, false);
    return S;
  },
  // 3 ── two halves: a voice sings a phrase, the machine answers with the same notes in rigid sixteenths, wrong; the second
  //      time the voice reaches higher and the answer glitches. The human and the synthetic half of every person in 7777.
  3: () => {
    const S = Score({ bpm: 80, tracks: { voice: gm(53, 1, { gain: 4, rev: 110 }), vc: sfz('CelloEnsSusVib.sfz', { gain: 4 }), cb: sfz('ContrabassSusVB.sfz', { gain: 3 }),
      vla: sfz('ViolaEnsSusVib-Quiet.sfz', { gain: 0 }), arp: fx({ gain: 4, pan: 80, rev: 25 }), low: fx({ gain: -14, rev: 5, eq: [['lp', 200]] }) } });
    S.setup();
    const CALL1 = [[71, 1.5], [76, 0.5], [79, 2], [78, 1], [76, 1], [71, 2]], CALL2 = [[71, 1.5], [76, 0.5], [83, 2], [81, 1], [79, 0.5], [78, 0.5], [76, 2]];
    const sing = (a, call) => { let b = a; for (const [m, d] of call) { S.note('voice', b, d, m, 96); b += d; } };
    const answer = (a, call, glitch) => call.forEach(([m], k) => { for (let r = 0; r < 4; r++) S.fx('arp', 'arp', a + k * 1 + r * 0.25, { m: m + (r === 3 && k % 2 ? 12 : 0), dur: 0.18, v: 0.6, bright: 3000, glitch }); });
    sing(0, CALL1); answer(8, CALL1, 0); sing(16, CALL2); answer(24, CALL2, 0.5);
    [['Em', 0], ['Cmaj7', 8], ['Em', 16], ['Bm', 24]].forEach(([c, a]) => { S.voiced('vc', a, [c], { lo: 40, hi: 55, vel: 90, beats: 8 }); S.note('cb', a, 8, rootIn(chord(c), 28), 96); S.voiced('vla', a, [c], { lo: 55, hi: 67, vel: 70, beats: 8 }); });
    S.fx('low', 'drone', 0, { m: 28, dur: 32, v: 0.8, fade_in: 2, fade_out: 3 });
    return S;
  },
  // 4 ── the devil's interval: a chromatic lead that slithers around E and keeps landing on Bb (the tritone), on a driven
  //      synth with the cellos doubling it; four on the floor, a sliding bass, the choir in stabs. Ushio, Devilman, Avalon.
  4: () => {
    const S = Score({ bpm: 120, tracks: { lead: fx({ gain: 6, pan: 60, rev: 30 }), vc: sfz('CelloEnsSusVib.sfz', { gain: 2, pan: 84 }), choir: gm(52, 2, { gain: 0, rev: 90 }),
      bass: fx({ gain: -3, rev: 5 }), dr: fx({ gain: 0, rev: 15 }) } });
    S.setup();
    const LEAD = 'E4:0.5 F4:0.5 E4:0.5 Bb4:1.5 A4:1 | r:0.5 E5:0.5 Eb5:0.5 D5:1.5 Bb4:1 | A4:0.5 Ab4:0.5 A4:0.5 E4:1.5 F4:1 | E4:2 r:1 Bb3:1';
    for (const a of [0, 16, 32]) { let b = a; for (const w of LEAD.split(/\s+/).filter((x) => x && x !== '|')) { const [n, d] = w.split(':'); if (n !== 'r') { S.fx('lead', 'arp', b, { m: noteNum(n), dur: +d * 0.9, v: 0.75, bright: 4200, glitch: a === 32 ? 0.3 : 0 }); if (a >= 16) S.note('vc', b, +d, noteNum(n) - 12, 108); } b += +d; } }
    for (let b = 0; b < 48; b++) { S.fx('dr', 'kick', b, { v: 1 }); S.fx('dr', 'hat', b + 0.5, { v: 0.45 }); if (b % 2) S.fx('dr', 'snare', b, { v: b % 8 === 7 ? 0.9 : 0.6 }); }
    for (let i = 0; i < 12; i++) S.fx('bass', 'reese', i * 4, { m: [28, 28, 34, 33][i % 4], to: [28, 34, 33, 28][i % 4], dur: 3.8, v: 0.9, glide: 0.8, wobble: 2 });
    for (const a of [8, 24, 40]) for (const x of [0, 1.5, 3]) S.voiced('choir', a + x, ['Em'], { lo: 55, hi: 70, vel: 110, beats: 0.6 });
    return S;
  },
  // 5 ── home on Pluto: a waltz for a small kitchen, piano then a solo violin; the raised sixth (C#) makes it warm, and the
  //      second time it turns to C, and the warmth goes (Yu Peng Chen's "sadness yet homely"; Violet Evergarden; the couple's home).
  5: () => {
    const S = Score({ bpm: 84, tracks: { piano: gm(0, 0, { gain: 4, rev: 70 }), vln: sfz('SViolinVib.sfz', { gain: 6, pan: 44, rev: 90 }), vc: sfz('CelloEnsSusVib-Quiet.sfz', { gain: 2, pan: 80 }) } });
    S.setup(); const W = 3;
    const MEL = 'E5:1 F#5:1 G5:1 | B5:2 A5:1 | G5:1 F#5:1 E5:1 | D5:3 | E5:1 F#5:1 G5:1 | C#6:2 B5:1 | A5:1 G5:1 F#5:1 | E5:3';
    const MEL2 = MEL.replace('C#6:2', 'C6:2');
    const CH = ['Em', 'G', 'Em', 'D', 'Em', 'A', 'D', 'Em'], CH2 = ['Em', 'G', 'Em', 'D', 'Em', 'C', 'B', 'Em'];
    const waltz = (a, names) => names.forEach((c, i) => { const r = rootIn(chord(c), 40), up = voicing(chord(c), 52, 67).slice(1, 4); S.note('piano', a + i * W, 1, r, 70); for (const x of [1, 2]) for (const m of up) S.note('piano', a + i * W + x, 0.9, m, 54); });
    S.play('piano', 0, MEL, { vel: 84 }); waltz(0, CH);
    S.play('vln', 24, MEL2, { vel: 100 }); S.play('piano', 24, MEL2, { t: -12, vel: 66 }); waltz(24, CH2);
    CH2.forEach((c, i) => S.note('vc', 24 + i * W, W, rootIn(chord(c), 40), 84));
    return S;
  },
  // 6 ── the reactor anthem: a march for the town's black-hole heart (LORE: "celebrated and looked up upon"), brass and choir
  //      in unison over a snare; then the same anthem broken: half speed, on a detuned synth over the drone, the snare gone.
  6: () => {
    const S = Score({ bpm: 100, tempo: [[0, 100], [32, 100], [32.01, 50]], tracks: { horn: sfz('FHornSus.sfz', { gain: 4, pan: 44 }), tpt: sfz('TrumpetSus.sfz', { gain: 0, pan: 70 }),
      bone: sfz('TromboneSus.sfz', { gain: 2, pan: 80 }), tuba: sfz('TubaSus.sfz', { gain: 2 }), choir: gm(52, 2, { gain: 0, rev: 90 }), perc: sfz('GM-StylePerc.sfz', { gain: 0 }),
      timp: sfz('Timpani.sfz', { gain: 0 }), lead: fx({ gain: 4, rev: 60 }), low: fx({ gain: -12, eq: [['lp', 200]] }) } });
    S.setup();
    const ANTHEM = 'E4:1.5 E4:0.5 B4:2 | A4:1 G4:0.5 A4:0.5 B4:2 | C5:1.5 B4:0.5 A4:1 G4:1 | F#4:1 G4:1 E4:2 | G4:1.5 A4:0.5 B4:2 | E5:1 D5:0.5 C5:0.5 B4:2 | A4:1.5 C5:0.5 B4:1 F#4:1 | E4:4';
    const CH = ['Em', 'Am', 'C', 'B', 'G', 'C', 'Am', 'Em'];
    S.play('horn', 0, ANTHEM, { vel: 112 }); S.play('tpt', 16, ANTHEM, { vel: 108 }); S.play('choir', 0, ANTHEM, { t: 12, vel: 100 });
    CH.forEach((c, i) => { S.voiced('bone', i * 4, [c], { lo: 45, hi: 60, vel: 104 }); S.note('tuba', i * 4, 4, rootIn(chord(c), 28) + 12, 110); S.note('timp', i * 4, 1, rootIn(chord(c), 28) + 12, 112); });
    for (let b = 0; b < 32; b++) { S.note('perc', b, 0.4, 38, b % 4 === 0 ? 118 : 90, false); if (b % 4 === 3) { S.note('perc', b + 0.5, 0.2, 38, 80, false); S.note('perc', b + 0.75, 0.2, 38, 90, false); } }
    // broken: half speed (the tempo halves at beat 32), a detuned synth alone, a few notes missing, over the plant's hum
    let b = 32; for (const w of ANTHEM.split(/\s+/).filter((x) => x && x !== '|').slice(0, 14)) { const [n, d] = w.split(':'); if (S.rnd() > 0.15) S.fx('lead', 'arp', b, { m: noteNum(n) + (S.rnd() < 0.2 ? -1 : 0), dur: +d * 0.95, v: 0.6, bright: 900 }); b += +d; }
    S.fx('low', 'drone', 32, { m: 28, dur: 20, v: 0.9, fade_in: 1, fade_out: 4 });
    return S;
  },
};
const PCS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function noteNum(s) { const m = /^([A-G][b#]?)(-?\d)$/.exec(s); return 12 * (+m[2] + 1) + PCS[m[1]]; }

for (const [n, make] of Object.entries(CORES)) if (!only.length || only.includes(+n)) make().render(OUT, `core-${n}`, HALL);
