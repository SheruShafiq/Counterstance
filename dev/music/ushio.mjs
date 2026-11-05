// ─── Counterstance · ten title-melody candidates in Devilman Crybaby's style ─
// The user, 2026-10-15: "When I requested 10 tracks I was hoping for 10 different melodies, to compare for our title track
// ... I wanted you to use the Devil Man cry baby dna and make 10 unique tracks with it, not 10 versions of the same track."
// The DNA, measured from 31 of the OST's tracks (RESEARCH "Devilman Crybaby's score, measured"):
// - the semitone is the devil (not the tritone): leads crawl, trill and slide by semitones in a narrow range;
// - one note squeezed by its neighbours: a centre with the semitones on both sides, bar after bar, instead of chord changes;
// - two-note ostinatos that run the whole track;
// - dark: nearly everything under 250 Hz, almost nothing above 2 kHz, no bright hats or claps; the rhythm in pitched bass;
// - syncopated (about 61% of onsets off the beat); clean tones, not fuzz;
// - two worlds: the dance tracks, and the emotional ones (piano, strings, simple triads, no sub).
// Also from the user's notes on the ten devil tracks: voices rare and never the General MIDI solo voice; transitions written
// (a fill, a pickup, a riser) instead of hard switches; endings that land; nothing harsh up top.
// Ten melodies, about a minute each, each its own identity:
//    1 neighbours   2 two notes   3 the trill   4 the crawl   5 the descent
//    6 thirds       7 crybaby     8 requiem     9 school     10 sabbath
//
//   node dev/music/ushio.mjs [1-10 ...]     dev/music/out/ushio-N.mp3
'use strict';
import path from 'node:path';
import { Score, chord, voicing, line } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const only = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const HALL = { rt60: 2.4, wet: 0.24, predelay: 0.02, send_hp: 250 };
const DARK = ['lp', 5500];   // nothing bright on top: Ushio's tracks keep ~2% of their energy above 2 kHz
const T = {
  dr: () => ({ fx: true, vol: 110, gain: -4, pan: 64, rev: 15, stem: 'drums', eq: [['low', 60, -3], DARK] }),
  // the body, not the floor: measured, these ten had 56% of their energy under 60 Hz to Ushio's 32%, and 21% at 60–250 Hz to his 40%
  bass: () => ({ fx: true, vol: 112, pan: 64, rev: 4, stem: 'bass', eq: [['low', 70, -6], ['peak', 140, 5, 0.8], ['lp', 1800]] }),
  lead: (o = {}) => ({ fx: true, vol: 110, pan: 60, rev: 35, stem: 'lead', eq: [['hp', 160], DARK], ...o }),
  pad: (o = {}) => ({ fx: true, vol: 104, pan: 64, rev: 60, stem: 'pad', eq: [['hp', 120], ['lp', 3000]], ...o }),
  piano: (o = {}) => ({ ch: 0, prog: 0, vol: 118, pan: 56, rev: 80, stem: 'keys', eq: [['lp', 6000]], ...o }),
  epiano: (o = {}) => ({ ch: 1, prog: 4, vol: 116, pan: 56, rev: 50, stem: 'keys', eq: [DARK], ...o }),
  sfz: (file, o = {}) => ({ ch: 3, sfz: file, vol: 120, gain: 5, pan: 64, rev: 70, stem: 'strings', eq: [['lp', 7000]], ...o }),
  choir: (o = {}) => ({ ch: 2, prog: 52, vol: 112, gain: 2, pan: 64, rev: 100, stem: 'voices', eq: [['hp', 200], ['lp', 6000]], ...o }),
  fx: () => ({ fx: true, vol: 104, pan: 64, rev: 40, stem: 'fx', eq: [DARK] }),
};
function fxLine(S, tr, kind, at, text, { t = 0, scale = 1, legato = 0.9, glide = false, ...o } = {}) {
  const ns = line(text); let b = at;
  ns.forEach((n, i) => { const d = n.d * scale; if (n.m != null) { const nx = ns.slice(i + 1).find((x) => x.m != null);
    S.fx(tr, kind, b, { m: n.m + t, dur: d * legato, ...(glide && nx ? { to: nx.m + t, glide: 0.3 } : {}), ...o }); } b += d; });
  return b;
}
function notes(S, tr, at, text, { t = 0, vel = 100, scale = 1, legato = 0.92 } = {}) { let b = at; for (const n of line(text)) { if (n.m != null) S.note(tr, b, n.d * scale * legato, n.m + t, vel); b += n.d * scale; } return b; }
// the cluster: a centre and its semitone neighbours, held on a soft synth pad (the harmony of Smells Blood, Cheesy Drop, Night Ride)
function cluster(S, tr, at, beats, centre, { v = 0.35, spread = [-1, 0, 1] } = {}) { for (const d of spread) S.fx(tr, 'lead', at, { m: centre + d, dur: beats, v, bright: 900, drive: 1, vib: 0.05 }); }
// a syncopated bass line from steps: [[sixteenth, midi, length in sixteenths], ...] over one bar
function bassBar(S, at, steps, { kind = 'pulse', v = 0.9 } = {}) { for (const [s, m, len = 1] of steps) S.fx('bass', kind, at + s / 4, { m, dur: len / 4 * 0.9, v }); }
// the drums, dark: a kick, a soft low hat, a snare without its crack; `fill` adds a pickup into the next section
const DRUM = {
  four(S, a) { for (let x = 0; x < 4; x++) S.fx('dr', 'kick', a + x, { v: 1 }); for (const x of [0.5, 1.5, 2.5, 3.5]) S.fx('dr', 'hat', a + x, { v: 0.22, decay: 0.03 }); },
  broken(S, a) { for (const x of [0, 0.75, 2.5]) S.fx('dr', 'kick', a + x, { v: 1 }); S.fx('dr', 'snare', a + 2, { v: 0.6 }); for (const x of [0.5, 1.25, 1.75, 3, 3.5]) S.fx('dr', 'hat', a + x, { v: 0.2, decay: 0.025 }); },
  half(S, a) { S.fx('dr', 'kick', a, { v: 1 }); S.fx('dr', 'kick', a + 1.75, { v: 0.7 }); S.fx('dr', 'snare', a + 2, { v: 0.65 }); for (const x of [0.75, 2.75, 3.5]) S.fx('dr', 'hat', a + x, { v: 0.18, decay: 0.025 }); },
  fill(S, a) { for (let k = 0; k < 6; k++) S.fx('dr', k % 2 ? 'snare' : 'kick', a + 2.5 + k * 0.25, { v: 0.45 + k * 0.08 }); },
};
function riser(S, at, beats, v = 0.6) { S.fx('fx', 'riser', at, { dur: beats, m: 40, v }); }

const TRACKS = {
  // 1 ── neighbours, 120. E squeezed by F and Eb in the bass (E F E Eb, syncopated); the melody climbs one semitone a phrase,
  //      E, F, F#, G, and falls back to E: the cluster made into a tune.
  1: () => {
    const S = Score({ bpm: 120, tracks: { dr: T.dr(), bass: T.bass(), lead: T.lead(), pad: T.pad(), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    const B = [[0, 28, 2], [3, 29, 1], [6, 28, 2], [10, 27, 1], [12, 28, 2], [14, 40, 1]];
    for (let b = 0; b < 30; b++) { bassBar(S, bar(b), B); if (b >= 4 && b < 28) (b % 8 === 7 ? DRUM.fill : () => 0)(S, bar(b)), DRUM.broken(S, bar(b)); if (b % 4 === 0 && b < 28) cluster(S, 'pad', bar(b), 16, 52, { v: 0.25 }); }
    const PH = (c) => `${c}:3 ${c}:1 | r:1 ${c}:1 r:0.5 ${c}:1.5 | `;
    let a = bar(8); for (const n of ['E4', 'F4', 'F#4', 'G4']) a = fxLine(S, 'lead', 'lead', a, PH(n) + `${n}:4 | r:4`, { v: 0.6, bright: 2200, drive: 1.2 });
    fxLine(S, 'lead', 'lead', bar(24), 'G4:2 F#4:2 | F4:2 E4:6 | r:8', { v: 0.6, bright: 2200, drive: 1.2, glide: true });
    riser(S, bar(22), 8, 0.5); S.fx('fx', 'boom', bar(24), { v: 0.9 });
    S.fx('bass', 'sub808', bar(28), { m: 28, dur: 8, v: 1 });
    return S;
  },
  // 2 ── two notes, 103. A and B rocking in sixteenths for the whole track (Strategist); above it a four-note phrase that
  //      repeats, one note changing each time (A C B E, A C B F, A C Bb F, A C# Bb F), so it darkens by semitones.
  2: () => {
    const S = Score({ bpm: 103, tracks: { dr: T.dr(), bass: T.bass(), lead: T.lead({ gain: 2 }), keys: T.epiano(), pad: T.pad(), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 26; b++) { for (let k = 0; k < 16; k++) S.fx('pad', 'arp', bar(b) + k / 4, { m: k % 2 ? 59 : 57, dur: 0.2, v: k % 4 === 0 ? 0.5 : 0.32, bright: 1400 });
      if (b >= 2 && b < 24) bassBar(S, bar(b), [[0, 33, 3], [6, 33, 1], [10, 35, 2], [13, 33, 2]]); if (b >= 4 && b < 24) DRUM.half(S, bar(b)); }
    const P = ['A4 C5 B4 E5', 'A4 C5 B4 F5', 'A4 C5 Bb4 F5', 'A4 C#5 Bb4 F5'];
    P.forEach((p, i) => { const [a1, a2, a3, a4] = p.split(' '); fxLine(S, 'lead', 'lead', bar(6 + i * 4), `${a1}:1.5 ${a2}:1.5 ${a3}:1 | ${a4}:4 | ${a1}:1.5 ${a2}:1.5 ${a3}:1 | ${a4}:2 r:2`, { v: 0.55, bright: 2000, drive: 1.1 });
      notes(S, 'keys', bar(6 + i * 4), `${a1}:1.5 ${a2}:1.5 ${a3}:1 | ${a4}:4`, { t: -12, vel: 80 }); });
    DRUM.fill(S, bar(21)); riser(S, bar(20), 8, 0.4);
    fxLine(S, 'lead', 'lead', bar(22), 'A4:1.5 C#5:1.5 Bb4:1 | A4:8', { v: 0.55, bright: 1800, drive: 1.1 });
    return S;
  },
  // 3 ── the trill, 144. A high trill, Eb6 and E6, held like an alarm (Wired), while the melody is down in the bass: a
  //      low riff that crawls E F Gb F E Eb E. The two never meet; the drop pulls the trill down two octaves into the riff.
  3: () => {
    const S = Score({ bpm: 144, tracks: { dr: T.dr(), bass: T.bass(), trill: T.lead({ gain: 2, pan: 80 }), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    const RIFF = [[0, 28, 2], [2, 29, 1], [4, 30, 2], [7, 29, 1], [8, 28, 2], [11, 27, 2], [14, 28, 2]];
    for (let b = 0; b < 40; b++) { if (b >= 2) bassBar(S, bar(b), RIFF, { kind: b >= 24 ? 'reese' : 'pulse' }); if (b >= 8 && b !== 23) DRUM.four(S, bar(b)); if (b === 22) DRUM.fill(S, bar(b));
      if (b < 22 || b >= 32) for (let k = 0; k < 16; k++) S.fx('trill', 'arp', bar(b) + k / 4, { m: (b >= 32 ? 63 : 87) + (k % 2), dur: 0.2, v: 0.4, bright: 2500 }); }
    for (let b = 24; b < 32; b++) for (let k = 0; k < 8; k++) S.fx('trill', 'arp', bar(b) + k / 2, { m: 75 + (k % 2), dur: 0.4, v: 0.45, bright: 1800 });
    riser(S, bar(20), 12, 0.5); S.fx('fx', 'boom', bar(24), { v: 1 });
    S.fx('bass', 'sub808', bar(40), { m: 28, to: 27, dur: 6, glide: 0.8, v: 1 });
    return S;
  },
  // 4 ── the crawl, 81. A snake of a melody, F F# F F# G F# F E, never leaving four semitones, over a C cluster (B C Db)
  //      and a slow sub; then the cellos take the snake an octave down and the line gets one note longer each time.
  4: () => {
    const S = Score({ bpm: 81, tracks: { dr: T.dr(), bass: T.bass(), lead: T.lead(), pad: T.pad(), vc: T.sfz('CelloEnsSusVib.sfz', { pan: 80 }), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 20; b++) { if (b % 4 === 0) cluster(S, 'pad', bar(b), 16, 48, { v: 0.28 }); if (b % 2 === 0) S.fx('bass', 'sub808', bar(b), { m: 24, dur: 7, v: 0.9 }); if (b >= 4 && b < 18) DRUM.half(S, bar(b)); }
    const SNAKE = 'F5:0.5 F#5:0.5 F5:0.5 F#5:0.5 G5:1 F#5:0.5 F5:0.5 | E5:2 r:2';
    for (const b of [2, 6]) fxLine(S, 'lead', 'lead', bar(b), SNAKE, { v: 0.5, bright: 1600, drive: 1, glide: true });
    notes(S, 'vc', bar(10), 'F3:0.5 F#3:0.5 F3:0.5 F#3:0.5 G3:1 F#3:0.5 F3:0.5 | E3:1 Eb3:1 E3:2', { vel: 110 });
    notes(S, 'vc', bar(12), 'F3:0.5 F#3:0.5 F3:0.5 F#3:0.5 G3:1 Ab3:0.5 G3:0.5 | F#3:1 F3:1 E3:2', { vel: 114 });
    fxLine(S, 'lead', 'lead', bar(14), SNAKE + ' | F5:0.5 F#5:0.5 G5:0.5 Ab5:0.5 A5:2 | Ab5:4', { v: 0.55, bright: 1800, drive: 1.1, glide: true });
    notes(S, 'vc', bar(18), 'E3:8', { vel: 100 }); S.fx('fx', 'boom', bar(18), { v: 0.8 });
    return S;
  },
  // 5 ── the descent, 123. The melody falls a semitone at a time from D6 to Bb5 and starts again a beat later each round,
  //      so it slides against the bar (Akira the Wild); a pounding, syncopated bass on A with its neighbours.
  5: () => {
    const S = Score({ bpm: 123, tracks: { dr: T.dr(), bass: T.bass(), lead: T.lead({ gain: 4 }), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 32; b++) { bassBar(S, bar(b), [[0, 33, 1], [2, 33, 1], [3, 34, 1], [6, 33, 2], [9, 32, 1], [10, 33, 2], [14, 45, 1]], { kind: b >= 16 ? 'reese' : 'pulse' });
      if (b >= 4 && b < 30) (b % 2 ? DRUM.broken : DRUM.four)(S, bar(b)); if (b === 15) DRUM.fill(S, bar(b)); }
    const DESC = 'D6:1 C#6:0.5 C6:0.5 B5:1 Bb5:1';
    for (let r = 0; r < 10; r++) fxLine(S, 'lead', 'lead', bar(6) + r * 5 + (r >= 5 ? 4 : 0), DESC, { v: 0.5, bright: 2400, drive: 1.3, t: r >= 5 ? -12 : 0, glide: true });
    riser(S, bar(14), 8, 0.5); S.fx('fx', 'boom', bar(16), { v: 1 });
    fxLine(S, 'lead', 'lead', bar(28), 'D6:1 C#6:1 C6:1 B5:1 | Bb5:2 A5:6', { v: 0.55, bright: 2000, drive: 1.2, glide: true });
    return S;
  },
  // 6 ── thirds, 118. A synth bass rocking C# and A, a major third (Buddy, Ryo), F major and A minor at once; the melody is
  //      a call with a semitone lean on every strong beat (Bb to A, Db to C), answered by the electric piano.
  6: () => {
    const S = Score({ bpm: 118, tracks: { dr: T.dr(), bass: T.bass(), lead: T.lead({ gain: 5 }), keys: T.epiano({ gain: 6 }), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 30; b++) { bassBar(S, bar(b), [[0, 37, 2], [2, 33, 1], [4, 37, 1], [5, 33, 2], [8, 37, 2], [11, 33, 1], [12, 37, 1], [14, 33, 2]]); if (b >= 4 && b < 28) DRUM.broken(S, bar(b)); if (b % 8 === 7) DRUM.fill(S, bar(b)); }
    const CALL = 'Bb4:0.5 A4:1 r:0.5 C5:1 F5:1 | E5:2 Db5:0.5 C5:1.5', ANS = 'r:1 A4:0.5 C5:0.5 E5:1 F5:1 | Eb5:1 E5:3';
    for (const b of [6, 10, 14, 18]) { fxLine(S, 'lead', 'lead', bar(b), CALL, { v: 0.55, bright: 2200, drive: 1.2 }); notes(S, 'keys', bar(b + 2), ANS, { vel: 88 }); }
    for (const b of [22, 24]) fxLine(S, 'lead', 'lead', bar(b), CALL, { t: 12, v: 0.5, bright: 2400, drive: 1.2 });
    notes(S, 'keys', bar(26), 'A4:1 C5:1 E5:1 F5:1 | E5:8', { vel: 84 }); S.fx('bass', 'sub808', bar(28), { m: 33, dur: 8, v: 1 });
    return S;
  },
  // 7 ── crybaby, 72: the emotional world. A piano arpeggio of B D F# (Crybaby's own shape), no sub; a plain melody whose
  //      one sigh is a semitone (D to C#); the strings arrive for the second time through, then the piano is alone.
  7: () => {
    const S = Score({ bpm: 72, tracks: { piano: T.piano(), vln: T.sfz('ViolinEnsSusVib-Quiet.sfz', { pan: 40 }), vla: T.sfz('ViolaEnsSusVib-Quiet.sfz', { pan: 74 }), vc: T.sfz('CelloEnsSusVib-Quiet.sfz', { pan: 84 }) } }); S.setup(); const bar = (n) => n * 4;
    const CH = ['Bm', 'G', 'D', 'F#m'];
    const arpBar = (b, c, vel) => { const ns = voicing(chord(c), 47, 66).slice(0, 4); [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, j) => S.note('piano', bar(b) + j * 0.5, 0.9, ns[k % ns.length], vel + (j === 0 ? 8 : 0))); };
    for (let b = 0; b < 18; b++) arpBar(b, CH[b % 4], b >= 8 && b < 16 ? 62 : 54);
    const MEL = 'F#5:2 E5:1 D5:1 | C#5:4 | D5:1.5 E5:0.5 F#5:2 | A5:2 F#5:2 | B5:2 A5:1 F#5:1 | D5:2 C#5:2 | B4:4 | r:4';
    notes(S, 'piano', bar(2), MEL, { vel: 76 });
    notes(S, 'vln', bar(10), MEL, { vel: 96 }); notes(S, 'piano', bar(10), MEL, { t: -12, vel: 64 });
    CH.concat(CH).forEach((c, i) => { S.voiced('vla', bar(10 + i), [c], { lo: 50, hi: 64, vel: 80 }); S.note('vc', bar(10 + i), 4, voicing(chord(c), 36, 48)[0], 84); });
    S.ramp('vln', bar(10), bar(12), 50, 110); S.ramp('vln', bar(16), bar(18), 110, 0);
    notes(S, 'piano', bar(18), 'B4:8', { vel: 60 }); S.note('piano', bar(18), 8, 35, 54); S.note('piano', bar(18), 8, 42, 50);
    return S;
  },
  // 8 ── requiem, 66: strings only, a chorale where one voice moves by a semitone at every chord while the others hold
  //      (the cluster as voice leading); the top line is the melody, rising by semitones to a long fall.
  8: () => {
    const S = Score({ bpm: 66, tracks: { vln: T.sfz('ViolinEnsSusVib.sfz', { pan: 40 }), vla: T.sfz('ViolaEnsSusVib.sfz', { pan: 74 }), vc: T.sfz('CelloEnsSusVib.sfz', { pan: 84 }),
      cb: T.sfz('ContrabassSusVB.sfz', {}), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    const TOP = 'E5:4 | F5:4 | F#5:4 | G5:2 F#5:2 | F5:4 | E5:4 | Eb5:4 | E5:8';
    const MID = 'B4:4 | B4:4 | B4:4 | B4:4 | C5:4 | B4:4 | B4:4 | B4:8', TEN = 'G4:4 | G4:4 | A4:4 | A4:4 | A4:4 | G4:4 | F#4:4 | G4:8', BAS = 'E3:4 | D3:4 | D#3:4 | C3:4 | F3:4 | E3:4 | B2:4 | E3:8';
    for (const a of [0, 9]) { notes(S, 'vln', bar(a), TOP, { vel: a ? 116 : 96, legato: 0.98 }); notes(S, 'vla', bar(a), MID, { vel: 92, legato: 0.98 }); notes(S, 'vla', bar(a), TEN, { vel: 90, legato: 0.98 });
      notes(S, 'vc', bar(a), BAS, { vel: 100, legato: 0.98 }); if (a) notes(S, 'cb', bar(a), BAS, { t: -12, vel: 110, legato: 0.98 }); }
    S.ramp('vln', bar(9), bar(12), 70, 124); S.fx('fx', 'boom', bar(9), { v: 0.6 });
    return S;
  },
  // 9 ── school, 99, swung: the groove world (School Life). A clean electric piano riff with a chromatic passing note in every
  //      bar (D E F F# A, A G# G F#), a dark boom bap, a bass that walks by semitones into each new root.
  9: () => {
    const S = Score({ bpm: 99, tracks: { dr: T.dr(), bass: T.bass(), keys: T.epiano({ gain: 3 }), lead: T.lead({ gain: -2 }), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4, sw = (x) => x + (Math.round(x * 2) % 2 ? 0.07 : 0);
    const RIFF = [['D4', 0], ['E4', 0.5], ['F4', 1], ['F#4', 1.5], ['A4', 2.5], ['G#4', 3], ['G4', 3.25], ['F#4', 3.5]];
    const ROOTS = [38, 38, 43, 42];
    for (let b = 0; b < 28; b++) { if (b >= 2 && b < 26) { for (const x of [0, 1.75, 2.5]) S.fx('dr', 'kick', bar(b) + sw(x), { v: 1 }); for (const x of [1, 3]) S.fx('dr', 'snare', bar(b) + x, { v: 0.6 }); for (let k = 0; k < 8; k++) S.fx('dr', 'hat', bar(b) + sw(k / 2), { v: 0.18, decay: 0.03 }); }
      const r = ROOTS[b % 4], nx = ROOTS[(b + 1) % 4]; bassBar(S, bar(b), [[0, r - 12, 3], [6, r - 12, 2], [10, r - 12, 1], [14, nx - 13, 1], [15, nx - 12, 1]].map(([s, m, l]) => [Math.round(sw(s / 4) * 4), m, l]));
      if (b >= 4) for (const [n, x] of RIFF) S.note('keys', bar(b) + sw(x), 0.45, line(`${n}:1`)[0].m + (b >= 16 && b < 24 ? 12 : 0), 92); }
    fxLine(S, 'lead', 'lead', bar(12), 'A5:1.5 G#5:0.5 G5:1 F#5:1 | F5:2 E5:2 | D5:4 | r:4', { v: 0.45, bright: 2000, drive: 1 });
    DRUM.fill(S, bar(15)); S.note('keys', bar(28), 6, 50, 80); S.note('keys', bar(28), 6, 57, 76); S.note('keys', bar(28), 6, 62, 74);
    return S;
  },
  // 10 ── sabbath, 136: dark techno (Sabbath I). A three-note stab, E F G# (a semitone and an augmented second), clean and
  //       short, moving around the bar; the one voice in all ten: sopranos on a cluster (E F F#) when the floor drops.
  10: () => {
    const S = Score({ bpm: 136, tracks: { dr: T.dr(), bass: T.bass(), stab: T.lead({ gain: 11 }), choir: T.choir(), fx: T.fx() } }); S.setup(); const bar = (n) => n * 4;
    const STAB = [[0, 'E4'], [0.75, 'F4'], [1.5, 'G#4'], [2.5, 'F4'], [3.25, 'E4']];
    for (let b = 0; b < 44; b++) { const drop = b >= 24 && b < 32;
      if (!drop) { if (b >= 4) DRUM.four(S, bar(b)); bassBar(S, bar(b), [[2, 28, 1], [6, 28, 1], [10, 28, 1], [13, 29, 1], [14, 28, 2]]); }
      if (b >= 8 && !drop) for (const [x, n] of STAB) S.fx('stab', 'arp', bar(b) + x + (b >= 16 ? 0.25 : 0), { m: line(`${n}:1`)[0].m + (b >= 32 ? 12 : 0), dur: 0.22, v: 0.65, bright: 2600 });
      if (b === 23) DRUM.fill(S, bar(b)); }
    S.voiced('choir', bar(24), ['E5'], { lo: 64, hi: 77, vel: 100, beats: 32 }); S.note('choir', bar(24), 32, 77, 96); S.note('choir', bar(24), 32, 78, 92);  // E F F# high: the cluster sung
    S.fx('bass', 'sub808', bar(24), { m: 28, dur: 30, v: 0.9 }); riser(S, bar(28), 16, 0.6); S.fx('fx', 'boom', bar(32), { v: 1.1 });
    S.fx('bass', 'sub808', bar(44), { m: 28, to: 27, dur: 6, glide: 0.8, v: 1 });
    return S;
  },
};
for (const [n, make] of Object.entries(TRACKS)) if (!only.length || only.includes(+n)) make().render(OUT, `ushio-${n}`, HALL);
