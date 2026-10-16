// ─── Counterstance · ten devil tracks: one DNA, ten bodies ───────────────────
// The user, 2026-10-15: "Core 4 and devil man crybaby as a whole is an incredible vibe to chase after. Give me more versions
// like 4 except this time full tracks. 10 of them! All completely different from each other while sharing the same dna."
// On the six cores: core 4 "so cool, with the little bit of choir in there ... might be my favourite"; core 1 "extremely
// impressive"; core 2 "very unique with that sudden ting"; and "They all have this constant set of strings in the
// background, why?" (here nothing sustains unless it earns it).
// Kensuke Ushio's Devilman Crybaby (RESEARCH "Devilman Crybaby's score"): an EBM producer (agraph) writing "blockbuster
// techno", electro, synthwave and hip hop with "roaring synths" and "flashy beats", rap and beatbox as narration, the
// dance tracks first and an ambient piano "true voice" after.
// The DNA every track shares (from core 4):
// - the devil cell: E F E Bb, a semitone up and back, then the tritone; and its slither down (E Eb D ... Bb A Ab A);
// - core 4's hook (HOOK below), stated, bent, slowed, sped, inverted or chopped, never quite the same twice;
// - voices as percussion: choir stabs and chops; a beat under everything; darkness that doesn't let up.
// What changes: genre, tempo, metre, the hook's body, and one surprise per track.
//    1 techno (EBM)       2 big beat           3 acid               4 seven devils (7/8)   5 drum and bass
//    6 crybaby (piano)    7 electro hip hop    8 footwork           9 requiem (trap)      10 accelerando
//
//   node dev/music/devil.mjs [1-10 ...]     dev/music/out/devil-N.mp3 (and stems)
//   node dev/music/devil.mjs 1 --dd          dev/music/out/devil-1-dd.mp3: the same score, the hook, lead and bass on Surge XT and the
//                                           cello on BBC SO, through DawDreamer (host.py); the drums, choir and effects as they were
//                                           (2026-10-16: "rebuild devil 1 on it so I can compare with the original")
'use strict';
import path from 'node:path';
import { Score, chord, voicing, line } from './score.mjs';

const DD = process.argv.includes('--dd');
// --dd's voices, chosen by ear-proxy: each the Surge factory patch closest to the code voice it replaces (dev/music/patchmatch.py)
// --dd's levels (the gains above): each replaced layer matched to the code voice it replaces, measured on the stems (bass +15.2 dB,
// hook and lead +1.6, the BBC cello -2.6), so the comparison is the sound, not the volume
const DDV = { arp: process.env.DD_ARP || 'Plucks/Delay Pops 3', lead: process.env.DD_LEAD || 'Leads/Harsher', reese: process.env.DD_REESE || 'Basses/Metal Square' };  // 2026-10-16: closest of 97 plucks and sequences, 60 leads, 59 basses
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), 'out');
const only = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number);
const HALL = { rt60: 2.2, wet: 0.22, predelay: 0.02, send_hp: 250 };

// ── the DNA ──
const HOOK = 'E4:0.5 F4:0.5 E4:0.5 Bb4:1.5 A4:1 | r:0.5 E5:0.5 Eb5:0.5 D5:1.5 Bb4:1 | A4:0.5 Ab4:0.5 A4:0.5 E4:1.5 F4:1 | E4:2 r:1 Bb3:1'; // 16 beats
const CELL = [0, 1, 0, 6];  // E F E Bb, from E
const E1 = 28, E2 = 40;
// the instruments every track draws from; the base gains came from measuring all ten (2026-10-15): the drums sat 16–24 dB
// over the hook in half of them, the choir 20+ dB under, so the DNA was buried. A track's own gain adds to its preset's.
const G = (base, o) => ({ ...o, gain: base + (o.gain ?? 0) });
const T = {
  dr: () => ({ fx: true, vol: 112, gain: -6, pan: 64, rev: 18, stem: 'drums' }),
  bass: () => ({ ...(DD ? { ch: 6, synth: 'Surge XT', patch: DDV.reese, host: 'dd', kind: 'reese', gain: 15.2 } : { fx: true }), vol: 108, pan: 64, rev: 4, stem: 'bass', eq: [['lp', 3000]] }),
  hook: (o = {}) => ({ ...(DD ? { ch: o.gain ? 8 : 7, synth: 'Surge XT', patch: o.gain ? DDV.lead : DDV.arp, host: 'dd', kind: o.gain ? 'lead' : 'arp' } : { fx: true }), vol: 110, pan: 60, rev: 30, stem: 'lead', eq: [['hp', 180]], ...G(DD ? 9.6 : 8, o) }),
  choir: (o = {}) => ({ ch: 2, prog: 52, vol: 112, pan: 64, rev: 90, stem: 'voices', eq: [['hp', 180]], ...G(7, o) }),
  oohs: (o = {}) => ({ ch: 4, prog: 53, vol: 108, pan: 64, rev: 90, stem: 'voices', eq: [['hp', 200]], ...G(7, o) }),
  perc: () => ({ ch: 3, sfz: 'GM-StylePerc.sfz', vol: 122, pan: 64, rev: 70, stem: 'drums' }),   // 46 gong, 49 crash, 67 anvil, 68 brake drum
  sfz: (file, o = {}) => ({ ch: 3, ...(DD && file === 'CelloEnsSusVib.sfz' ? { synth: 'BBC Symphony Orchestra', patch: 'Celli/Long', host: 'dd', params: { Dynamics: 90 } } : { sfz: file }), vol: 120, pan: 64, rev: 60, stem: 'strings', ...G(DD && file === 'CelloEnsSusVib.sfz' ? 2.4 : 5, o) }),
  piano: (o = {}) => ({ ch: 0, prog: 0, vol: 118, pan: 56, rev: 80, stem: 'keys', ...o }),
  pad: () => ({ ch: 5, prog: 89, vol: 96, pan: 64, rev: 90, stem: 'keys', eq: [['lp', 2500]] }),
  fx: () => ({ fx: true, vol: 106, pan: 64, rev: 40, stem: 'fx' }),
};
// play a line of notes as synthesized events: kind 'arp' (core 4's lead), 'lead' (roaring, sustained), 'acid', 'reese', 'sub808'
function fxLine(S, tr, kind, at, text, { t = 0, scale = 1, v = 0.75, glide = false, legato = 0.9, ...o } = {}) {
  const ns = line(text); let b = at;
  if (S.T[tr].synth) { for (const n of ns) { const d = n.d * scale; if (n.m != null) S.note(tr, b, d * (glide ? 1.02 : legato), n.m + t, Math.round(60 + 67 * Math.min(1, v)), false); b += d; } return b; }  // --dd: notes on the track's synth, no humanizing (it would shift every other track's)
  ns.forEach((n, i) => { const d = n.d * scale; if (n.m != null) { const nx = ns.slice(i + 1).find((x) => x.m != null);
    S.fx(tr, kind, b, { m: n.m + t, dur: d * legato, v, ...(glide && nx ? { to: nx.m + t, glide: 0.35 } : {}), ...o }); } b += d; });
  return b;
}
const hookBeats = (scale = 1) => 16 * scale;
function stabs(S, tr, at, beats, c = 'Em', { lo = 55, hi = 72, vel = 112, len = 0.5 } = {}) { for (const x of beats) S.voiced(tr, at + x, [c], { lo, hi, vel, beats: len }); }
function parryCut(S, at, tracks, { strike = true } = {}) {   // core 2's cut: half a beat of nothing, then steel
  for (const k of tracks) { S.cc(k, at, 11, 0); S.cc(k, at + 0.48, 11, 120); }
  if (strike) { S.note('perc', at + 0.5, 2, 67, 124, false); S.note('perc', at + 0.5, 2, 68, 112, false); }
}
// drum kits, a bar at a time; `a` is the bar's first beat
const KIT = {
  four(S, a, { clap = true, open = true } = {}) { for (let x = 0; x < 4; x++) { S.fx('dr', 'kick', a + x, { v: 1 }); if (open) S.fx('dr', 'hat', a + x + 0.5, { v: 0.5, decay: 0.05 }); }
    if (clap) for (const x of [1, 3]) S.fx('dr', 'clap', a + x, { v: 0.8 }); for (let k = 0; k < 8; k++) S.fx('dr', 'hat', a + k * 0.5 + 0.25, { v: 0.22 }); },
  breaks(S, a) { for (const x of [0, 1.75, 2.5]) S.fx('dr', 'kick', a + x, { v: x ? 0.9 : 1 }); for (const x of [1, 3]) S.fx('dr', 'snare', a + x, { v: 0.95 });
    for (const x of [1.75, 3.25, 3.75]) S.fx('dr', 'snare', a + x, { v: 0.3 }); for (let k = 0; k < 8; k++) S.fx('dr', 'hat', a + k * 0.5, { v: k % 2 ? 0.3 : 0.45 }); },
  dnb(S, a) { for (const x of [0, 2.5]) S.fx('dr', 'kick', a + x, { v: 1 }); for (const x of [1, 3]) S.fx('dr', 'snare', a + x, { v: 1 });
    S.fx('dr', 'snare', a + 3.75, { v: 0.35 }); for (let k = 0; k < 16; k++) S.fx('dr', 'hat', a + k * 0.25, { v: k % 2 ? 0.25 : 0.4 }); },
  half(S, a) { S.fx('dr', 'kick', a, { v: 1.05 }); S.fx('dr', 'kick', a + 2.75, { v: 0.8 }); S.fx('dr', 'snare', a + 2, { v: 1 }); for (let k = 0; k < 8; k++) S.fx('dr', 'hat', a + k * 0.5, { v: 0.35 }); },
  trap(S, a, roll = false) { S.fx('dr', 'kick', a, { v: 1.05 }); S.fx('dr', 'kick', a + 1.75, { v: 0.85 }); S.fx('dr', 'clap', a + 2, { v: 0.95 }); S.fx('dr', 'snare', a + 2, { v: 0.7 });
    for (let k = 0; k < 8; k++) S.fx('dr', 'hat', a + k * 0.5, { v: 0.4 }); if (roll) for (let k = 0; k < 8; k++) S.fx('dr', 'hat', a + 3 + k / 8, { v: 0.2 + k * 0.04 }); else for (const x of [3.25, 3.375]) S.fx('dr', 'hat', a + x, { v: 0.3 }); },
  footwork(S, a) { for (const s of [0, 3, 6, 10, 12, 14]) S.fx('dr', 'kick', a + s / 4, { v: s % 6 === 0 ? 1 : 0.8 }); for (const x of [1, 3]) S.fx('dr', 'clap', a + x, { v: 0.9 });
    for (let k = 0; k < 12; k++) S.fx('dr', 'hat', a + k / 3, { v: k % 3 ? 0.25 : 0.45 }); },
};
function bassCell(S, a, { kind = 'reese', bars = 1, oct = 0, v = 0.95, wobble = 0 } = {}) {  // the cell as a bass line: a beat each, sliding
  if (S.T.bass.synth) { for (let i = 0; i < 4; i++) S.note('bass', a + i * bars, bars * 0.95, E1 + 12 * oct + CELL[i], Math.round(60 + 67 * Math.min(1, v)), false); return; }  // --dd
  for (let i = 0; i < 4; i++) S.fx('bass', kind, a + i * bars, { m: E1 + 12 * oct + CELL[i], to: E1 + 12 * oct + CELL[(i + 1) % 4], dur: bars * 0.95, glide: 0.8, v, wobble });
}

const TRACKS = {
  // 1 ── D.V.L.: techno / EBM, 124. The hook as core 4 had it, four on the floor, choir stabs; a breakdown where one cello says
  //      the cell at half speed; core 2's cut; the drop an octave up, then the hook on the roaring lead. Ends on Bb, unresolved.
  1: () => {
    const S = Score({ bpm: 124, tracks: { dr: T.dr(), bass: T.bass(), hook: T.hook(), lead: T.hook({ gain: -7 }), choir: T.choir({ gain: 4 }), perc: T.perc(),
      vc: T.sfz('CelloEnsSusVib.sfz', { gain: 6, rev: 90 }), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 24; b++) { KIT.four(S, bar(b), { clap: b >= 8 }); if (b >= 4 && b % 4 === 0) bassCell(S, bar(b)); }
    for (let r = 0; r < 4; r++) { fxLine(S, 'hook', 'arp', bar(8 + r * 4), HOOK, { v: 0.75, bright: 4200 }); stabs(S, 'choir', bar(10 + r * 4), [0, 1.5, 3]); }
    // breakdown, bars 24–31: no kick; the cello alone, the cell at half speed; a riser; the cut on the last half beat
    S.play('vc', bar(24), 'E3:4 | F3:4 | E3:4 | Bb3:4 | A3:4 | Ab3:4 | A3:4 | E3:4', { vel: 110 }); S.ramp('vc', bar(24), bar(26), 40, 120);
    S.fx('fx', 'riser', bar(28), { dur: 15.5, m: 40, v: 0.8 });
    parryCut(S, bar(31) + 3.5, ['vc', 'choir']);
    // the drop, bars 32–55: the hook an octave up, then on the roaring lead with its notes gliding; the choir chopped into the gaps
    S.fx('fx', 'boom', bar(32), { v: 1.2 }); S.note('perc', bar(32), 3, 49, 124, false);
    for (let b = 32; b < 56; b++) { KIT.four(S, bar(b)); if (b % 4 === 0) bassCell(S, bar(b), { wobble: b >= 48 ? 3 : 0 }); }
    for (let r = 0; r < 4; r++) { fxLine(S, 'hook', 'arp', bar(32 + r * 4), HOOK, { t: 12, v: 0.7, bright: 4600, glitch: r === 3 ? 0.3 : 0 }); stabs(S, 'choir', bar(32 + r * 4), [0, 0.75, 2, 3.5, 6, 6.75, 10, 14]); }
    for (let r = 0; r < 2; r++) fxLine(S, 'lead', 'lead', bar(48 + r * 4), HOOK, { v: 0.8, glide: true });
    // outro: the kick alone, then the choir on Bb, and nothing
    for (let b = 56; b < 60; b++) { S.fx('dr', 'kick', bar(b), { v: 1 }); S.fx('dr', 'kick', bar(b) + 2, { v: 0.9 }); }
    S.voiced('choir', bar(60), ['Bb5'], { lo: 46, hi: 70, vel: 120, beats: 6 }); S.fx('bass', 'reese', bar(60), { m: E1 + 6, dur: 6, v: 1 });
    return S;
  },
  // 2 ── big beat, 100. Breakbeats, the cell as a bass that's chopped by a gate, the hook on the roaring lead with glides.
  //      Surprise: the beat stops dead and the choir sings the cell alone, slow; then a slam and double-time hats to the end.
  2: () => {
    const CH = 'x.x..xx.x.x.xx..';
    const S = Score({ bpm: 100, tracks: { dr: T.dr(), bass: { ...T.bass(), gate: [{ from: 0, to: 96, step: 0.25, pattern: CH, len: 0.9 }, { from: 112, to: 196, step: 0.25, pattern: CH, len: 0.9 }] },
      lead: T.hook({ gain: -8 }), choir: T.choir({ gain: 5 }), perc: T.perc(), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 24; b++) { if (b >= 2) KIT.breaks(S, bar(b)); if (b % 4 === 0) bassCell(S, bar(b), { v: 1, wobble: 2 }); }
    for (let r = 0; r < 4; r++) fxLine(S, 'lead', 'lead', bar(8 + r * 4), HOOK, { v: 0.75, glide: true, drive: 3 });
    // bars 24–27: everything stops; the choir alone, the cell four beats a note
    S.note('perc', bar(24), 6, 46, 110, false);
    S.play('choir', bar(24), 'E4:4 | F4:4 | E4:4 | Bb4:4', { vel: 116 }); S.play('choir', bar(24), 'E3:4 | F3:4 | E3:4 | Bb3:4', { vel: 108 });
    S.fx('fx', 'riser', bar(26), { dur: 8, m: 40, v: 0.7 });
    // the slam, bars 28–47
    S.fx('fx', 'boom', bar(28), { v: 1.3 }); S.fx('fx', 'braam', bar(28), { m: E1, dur: 4, v: 0.9 }); S.note('perc', bar(28), 3, 49, 127, false);
    for (let b = 28; b < 48; b++) { KIT.breaks(S, bar(b)); for (let k = 0; k < 16; k++) S.fx('dr', 'hat', bar(b) + k * 0.25, { v: 0.25 }); if (b % 4 === 0) bassCell(S, bar(b), { v: 1, wobble: 4 }); }
    for (let r = 0; r < 5; r++) { fxLine(S, 'lead', 'lead', bar(28 + r * 4), HOOK, { t: r % 2 ? 12 : 0, v: 0.75, glide: true, drive: 3 }); stabs(S, 'choir', bar(28 + r * 4), [0, 2.5, 8, 10.5]); }
    S.fx('fx', 'boom', bar(48), { v: 1 }); S.note('perc', bar(48), 3, 46, 120, false);
    return S;
  },
  // 3 ── acid, 130. The cell as a 303 line in sixteenths, sliding and accented, its filter opening over two minutes; claps,
  //      then choir stabs. Surprise: the whole track lifts by a tritone (the cell's own interval) for the last third.
  3: () => {
    const S = Score({ bpm: 130, tracks: { dr: T.dr(), acid: { fx: true, vol: 110, pan: 64, rev: 20, stem: 'bass', eq: [['hp', 35]] }, choir: T.choir(), perc: T.perc(),
      hook: T.hook({ gain: -2 }), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4;
    const PAT = [[40, 1, 0], [40, 0, 0], [41, 0, 1], [40, 1, 0], [52, 0, 0], [40, 0, 0], [46, 1, 1], [45, 0, 0], [40, 1, 0], [41, 0, 0], [40, 0, 0], [45, 0, 1], [46, 1, 0], [40, 0, 0], [52, 1, 1], [51, 0, 0]];
    for (let b = 0; b < 64; b++) { const up = b >= 40 && b < 62 ? 6 : 0, cut = 260 + 2200 * Math.min(1, b / 56) ** 1.6;
      PAT.forEach(([m, acc, sl], k) => { const nx = PAT[(k + 1) % 16][0]; S.fx('acid', 'acid', bar(b) + k * 0.25, { m: m + up, dur: sl ? 0.3 : 0.18, acc, cut, res: 0.8, ...(sl ? { to: nx + up, glide: 0.6 } : {}), v: 0.8 }); });
      if (b >= 4 && b < 62) KIT.four(S, bar(b), { clap: b >= 12, open: b >= 8 });
      if (b >= 24 && b % 2 === 0 && b < 62) stabs(S, 'choir', bar(b), [0, 1.5], b >= 40 ? 'Bbm' : 'Em', { t: 0 }); }
    for (const b of [16, 40]) { S.fx('fx', 'boom', bar(b), { v: 1 }); S.note('perc', bar(b), 3, 49, 120, false); }
    fxLine(S, 'hook', 'arp', bar(48), HOOK, { t: 6, v: 0.6, bright: 3800 }); fxLine(S, 'hook', 'arp', bar(52), HOOK, { t: 18, v: 0.55, bright: 4200 });
    S.fx('fx', 'boom', bar(62), { v: 1.2 }); S.fx('acid', 'acid', bar(62), { m: 40, dur: 3, cut: 3000, res: 0.9, acc: 1, v: 0.9 });
    return S;
  },
  // 4 ── seven devils, 7/8 (eighths at 220): core 1's machine and core 4's cell as one riff, E E | F E | Bb A E, on hammering
  //      cellos and basses and the reese; a breakbeat in seven; the hook bent to fit. Surprise: one bar of 4/4 trips it halfway.
  4: () => {
    const S = Score({ bpm: 220, tracks: { dr: T.dr(), bass: { ...T.bass(), gain: -4 }, vc: T.sfz('CelloEnsSpic.sfz', { gain: 8, pan: 80 }), cb: T.sfz('ContrabassSpic.sfz', { gain: 6, pan: 70 }),
      hook: T.hook(), choir: T.choir(), perc: T.perc(), fx: T.fx() } });
    S.setup();
    const RIFF = [[0, 40, 1], [1, 40, 0], [2, 41, 1], [3, 40, 0], [4, 46, 1], [5, 45, 0], [6, 40, 0]];
    let a = 0; const starts = [];
    for (let b = 0; b < 56; b++) { const seven = b !== 28, L = seven ? 7 : 8; starts.push(a);
      if (seven) for (const [x, m, acc] of RIFF) { S.note('vc', a + x, 0.8, m, acc ? 124 : 96); if (b >= 4) S.note('cb', a + x, 0.8, m - 12, acc ? 120 : 90); if (b >= 8) S.fx('bass', 'reese', a + x, { m: m - 12, dur: 0.9, v: acc ? 1 : 0.75 }); }
      else { for (let x = 0; x < 8; x++) S.fx('dr', 'snare', a + x, { v: 0.4 + x * 0.08 }); S.note('perc', a, 4, 46, 116, false); }   // the 4/4 bar: a snare climb, a gong
      if (seven && b >= 8) { for (const x of [0, 3]) S.fx('dr', 'kick', a + x, { v: 1 }); S.fx('dr', 'snare', a + 4, { v: 0.95 }); for (let k = 0; k < 7; k++) S.fx('dr', 'hat', a + k, { v: k % 2 ? 0.28 : 0.45 }); }
      if (seven && b >= 16 && b % 4 === 0) stabs(S, 'choir', a, [0, 2, 4]);
      a += L; }
    const PH = 'E5:2 F5:2 E5:1 Bb5:2 | A5:3 Ab5:2 E5:2';   // the hook bent into two bars of seven
    for (const b of [16, 20, 24, 32, 36, 40, 44, 48]) fxLine(S, 'hook', 'arp', starts[b], PH, { t: b >= 40 ? 12 : 0, v: 0.75, bright: 4400, legato: 0.8 });
    S.fx('fx', 'boom', starts[29], { v: 1.2 }); S.note('perc', starts[29], 3, 49, 124, false);
    S.voiced('choir', a, ['Bb5'], { lo: 46, hi: 70, vel: 118, beats: 10 }); S.note('vc', a, 10, 46, 120); S.fx('fx', 'boom', a, { v: 1.1 });
    return S;
  },
  // 5 ── drum and bass, 172. A reese holding the cell for bars at a time, the hook on spiccato violins (the orchestra played
  //      like a synth), choir stabs. Surprise: a half-time drop where the hook comes back two octaves down on the bass.
  5: () => {
    const S = Score({ bpm: 172, tracks: { dr: T.dr(), bass: { ...T.bass(), gain: -4 }, vln: T.sfz('ViolinEnsSpic.sfz', { gain: 9, pan: 40, eq: [['hp', 200], ['high', 3000, 2]] }),
      vla: T.sfz('ViolaEnsSpic.sfz', { gain: 7, pan: 78 }), choir: T.choir(), perc: T.perc(), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4;
    const LONG = [[0, 2], [1, 1], [0, 1], [6, 2], [5, 2]];   // E (2 bars), F, E, Bb (2), A (2): eight bars
    const longBass = (b0, wob = 1.5) => { let b = b0; for (const [d, n] of LONG) { S.fx('bass', 'reese', bar(b), { m: E1 + d, dur: bar(n) * 0.97, v: 1, wobble: wob }); b += n; } };
    for (let b = 0; b < 48; b++) { if (b >= 8) KIT.dnb(S, bar(b)); if (b % 8 === 0) longBass(b); }
    for (let r = 0; r < 8; r++) fxLineNotes(S, 'vln', bar(16 + r * 4), HOOK, { t: 12, vel: 112 });
    for (let r = 2; r < 8; r++) fxLineNotes(S, 'vla', bar(16 + r * 4), HOOK, { vel: 104 });
    for (let b = 16; b < 48; b += 4) stabs(S, 'choir', bar(b), [0, 1.5, 2.5]);
    // bars 48–55: half time; the hook two octaves down, on the bass, four times slower in feel
    S.fx('fx', 'boom', bar(48), { v: 1.2 }); S.note('perc', bar(48), 4, 46, 120, false);
    for (let b = 48; b < 56; b++) KIT.half(S, bar(b));
    fxLine(S, 'bass', 'reese', bar(48), HOOK, { t: -24, scale: 2, v: 1, glide: true, wobble: 2 });
    // back to full speed, bars 56–71
    S.fx('fx', 'riser', bar(55), { dur: 4, m: 40, v: 0.8 });
    for (let b = 56; b < 72; b++) { KIT.dnb(S, bar(b)); if ((b - 56) % 8 === 0) longBass(b, 3); }
    for (let r = 0; r < 4; r++) { fxLineNotes(S, 'vln', bar(56 + r * 4), HOOK, { t: 24, vel: 116 }); fxLineNotes(S, 'vla', bar(56 + r * 4), HOOK, { t: 12, vel: 110 }); stabs(S, 'choir', bar(56 + r * 4), [0, 2.5, 8, 10.5]); }
    S.note('perc', bar(72), 3, 49, 124, false); S.fx('fx', 'boom', bar(72), { v: 1.2 });
    return S;
  },
  // 6 ── crybaby, 70: Ushio's "true voice". The cell as a slow piano lament over a low E and a warm pad; a voice. Surprise:
  //      the floor gives way into eight bars of full techno at 140 (the hook, the choir, the reese), then it's gone, and the
  //      piano is alone again, ending on the tritone.
  6: () => {
    const S = Score({ bpm: 70, tempo: [[0, 70], [96, 70], [96.001, 140], [128, 140], [128.001, 70]], tracks: { piano: T.piano(), pad: T.pad(), voice: T.oohs({ gain: 2, rev: 110 }),
      dr: T.dr(), bass: T.bass(), hook: T.hook(), choir: T.choir(), perc: T.perc(), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4;
    const LAMENT = 'E5:2 F5:1 E5:1 | Bb4:4 | A4:2 Ab4:1 A4:1 | E4:4';
    const LH = [['Em', 28], ['Bb', 34], ['Am', 33], ['Em', 28]];
    const verse = (a, octave = 0, vel = 80) => { S.play('piano', bar(a), LAMENT, { t: octave, vel });
      LH.forEach(([c, r], i) => { S.note('piano', bar(a + i), 4, r + 12, vel - 18); for (const m of voicing(chord(c), 52, 64).slice(0, 3)) S.note('piano', bar(a + i) + 1, 3, m, vel - 28); S.voiced('pad', bar(a + i), [c], { lo: 45, hi: 60, vel: 60 }); }); };
    for (const a of [0, 4, 8, 12, 16, 20]) verse(a, a >= 8 && a < 16 ? -12 : 0, 72 + a);
    S.play('voice', bar(8), 'E5:8 | Bb4:8', { vel: 80 }); S.play('voice', bar(16), 'B5:4 Bb5:4 | A5:8', { vel: 86 });
    // bars 24–31 (beats 96–128) at 140: the floor gives way
    S.fx('fx', 'boom', bar(24), { v: 1.3 }); S.note('perc', bar(24), 3, 49, 127, false);
    for (let b = 24; b < 32; b++) { KIT.four(S, bar(b)); if (b % 4 === 0) bassCell(S, bar(b), { wobble: 3 }); }
    for (const r of [0, 1]) { fxLine(S, 'hook', 'arp', bar(24 + r * 4), HOOK, { t: 12, v: 0.75, bright: 4600, glitch: r ? 0.35 : 0 }); stabs(S, 'choir', bar(24 + r * 4), [0, 0.75, 2, 3.5, 6, 8, 10, 14]); }
    // bars 32–39 at 70: the piano alone; the last note is the tritone, held
    verse(32, 0, 74); S.play('piano', bar(36), 'E5:2 F5:1 E5:1 | Bb4:8', { vel: 70 }); S.note('piano', bar(36), 12, 34, 60); S.note('piano', bar(37), 8, 40, 50);
    return S;
  },
  // 7 ── electro hip hop, 92, swung. Boom bap with voices as the beatbox (short low choir hits on the offbeats, Devilman's
  //      rap and beatbox narration), the cell on a sliding 808, the hook gritty and swung. Surprise: the beat doubles for 8 bars.
  7: () => {
    const S = Score({ bpm: 92, tracks: { dr: T.dr(), bass: T.bass(), hook: T.hook({ gain: 1 }), box: T.oohs({ gain: 4, rev: 20, eq: [['hp', 120], ['lp', 3000]] }), choir: T.choir(), perc: T.perc(), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4, sw = (x) => x + (Math.round(x * 2) % 2 ? 0.08 : 0);
    const bap = (a, dbl) => { const p = dbl ? [[0, 'k'], [0.75, 'k'], [1, 's'], [1.5, 'k'], [2, 'k'], [2.75, 'k'], [3, 's'], [3.5, 's']] : [[0, 'k'], [1.75, 'k'], [2.5, 'k'], [1, 's'], [3, 's']];
      for (const [x, k] of p) S.fx('dr', k === 'k' ? 'kick' : 'snare', a + sw(x), { v: k === 'k' ? 1 : 0.9 });
      for (let k = 0; k < (dbl ? 16 : 8); k++) S.fx('dr', 'hat', a + sw(k * (dbl ? 0.25 : 0.5)), { v: k % 2 ? 0.25 : 0.4 });
      for (const x of [0.5, 1.5, 2.25, 3.5]) S.note('box', a + sw(x), 0.12, x === 2.25 ? 45 : 40, 118, false); };   // the voice as a beatbox
    for (let b = 0; b < 48; b++) { if (b >= 2) bap(bar(b), b >= 32 && b < 40); if (b % 4 === 0) bassCell(S, bar(b), { kind: 'sub808', v: 1 }); }
    for (const r of [0, 1, 2, 3, 6, 7, 8, 9]) { const a = bar(8 + r * 4); let x = 0;
      for (const n of line(HOOK)) { if (n.m != null) S.fx('hook', 'arp', a + sw(x), { m: n.m + (r >= 6 ? 12 : 0), dur: n.d * 0.8, v: 0.75, bright: 2600 }); x += n.d; } }
    for (let b = 16; b < 48; b += 4) stabs(S, 'choir', bar(b), [0, 3.5]);
    S.fx('fx', 'boom', bar(32), { v: 1.1 }); S.fx('fx', 'boom', bar(40), { v: 1.1 }); S.note('perc', bar(48), 3, 49, 120, false);
    return S;
  },
  // 8 ── footwork, 160. Syncopated kicks, triplet hats, the choir stuttered on one E by a fast gate, the cell on a sliding 808,
  //      the hook at half speed over the rush. Surprise: a bar of nothing, then one huge choir chord on Bb with no beat.
  8: () => {
    const STUT = 'x.xx.x..xx.x.xxx';
    const S = Score({ bpm: 160, tracks: { dr: T.dr(), bass: T.bass(), hook: T.hook({ gain: 1 }), stut: T.choir({ gain: 3, gate: [{ from: 32, to: 192, step: 0.125, pattern: STUT, len: 0.85 }, { from: 212, to: 316, step: 0.125, pattern: STUT, len: 0.85 }] }),
      choir: T.choir(), perc: T.perc(), fx: T.fx() } });
    S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 80; b++) { if (b === 48) continue; if (b >= 49 && b < 53) continue;
      if (b >= 4) KIT.footwork(S, bar(b)); if (b % 4 === 0) bassCell(S, bar(b), { kind: 'sub808', v: 1 }); }
    for (const a of [8, 24, 53, 69]) S.voiced('stut', bar(a), ['E5'], { lo: 52, hi: 76, vel: 116, beats: bar(a === 8 || a === 53 ? 16 : 11) });
    for (const r of [0, 1, 4, 5]) fxLine(S, 'hook', 'arp', bar(16 + r * 8), HOOK, { scale: 2, t: r >= 4 ? 12 : 0, v: 0.75, bright: 4400 });
    S.voiced('choir', bar(49), ['Bb'], { lo: 46, hi: 74, vel: 124, beats: 15 }); S.fx('fx', 'boom', bar(49), { v: 1.2 }); S.note('perc', bar(49), 4, 46, 124, false);
    S.fx('fx', 'riser', bar(51), { dur: 8, m: 40, v: 0.8 }); S.fx('fx', 'boom', bar(53), { v: 1.3 }); S.note('perc', bar(53), 3, 49, 127, false);
    return S;
  },
  // 9 ── requiem, trap at 140 (half time). The 808 slides through the cell, hats roll, the choir sings the cell as a slow
  //      chorale. Surprise: the orchestra arrives only for the last sixteen bars, heavy strings playing the hook over the trap.
  9: () => {
    const S = Score({ bpm: 140, tracks: { dr: T.dr(), bass: T.bass(), choir: T.choir({ gain: 2 }), perc: T.perc(), fx: T.fx(),
      vln: T.sfz('ViolinEnsSusVib.sfz', { gain: 6, pan: 40, eq: [['hp', 180], ['high', 2500, 2]] }), vla: T.sfz('ViolaEnsSusVib.sfz', { gain: 4, pan: 76 }),
      vc: T.sfz('CelloEnsSusVib.sfz', { gain: 7, pan: 84 }), cb: T.sfz('ContrabassSusVB.sfz', { gain: 6 }) } });
    S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 72; b++) { if (b >= 4) KIT.trap(S, bar(b), b % 4 === 3); if (b % 8 === 0) bassCell(S, bar(b), { kind: 'sub808', bars: 8, v: 1 }); }
    const CHORALE = [['Em', 'E5'], ['F', 'F5'], ['Em', 'E5'], ['Bb', 'Bb4']];
    for (const a of [16, 32, 48]) CHORALE.forEach(([c], i) => S.voiced('choir', bar(a + i * 2), [c], { lo: 52, hi: 76, vel: a === 48 ? 118 : 104, beats: 8 }));
    S.fx('fx', 'boom', bar(56), { v: 1.3 }); S.note('perc', bar(56), 4, 46, 127, false); S.note('perc', bar(56), 3, 49, 124, false);
    for (const r of [0, 1, 2, 3]) { const a = bar(56 + r * 4);
      fxLineNotes(S, 'vln', a, HOOK, { t: 12, vel: 120 }); fxLineNotes(S, 'vla', a, HOOK, { vel: 116 }); fxLineNotes(S, 'vc', a, HOOK, { t: -12, vel: 122 }); }
    for (let b = 56; b < 72; b += 2) S.note('cb', bar(b), 8, E1 + CELL[(b / 2) % 4], 120);
    return S;
  },
  // 10 ── accelerando: 90 to 180 across the whole track (Göransson's Can You Hear the Music, 100 toward 212). The hook loops
  //       on the lead, spiccato strings and the bass; the drums go four on the floor, breaks, drum and bass; choir stabs pile
  //       in. Surprise: the whole track is one acceleration, and at the top it tape-stops into one low piano note on Bb.
  10: () => {
    const STOP = { at: 288, seconds: 2.2 };
    const S = Score({ bpm: 90, tempo: [[0, 90], [288, 180], [288.001, 70]], tracks: { dr: { ...T.dr(), stop: STOP }, bass: { ...T.bass(), stop: STOP }, hook: T.hook({ stop: STOP }),
      vln: T.sfz('ViolinEnsSpic.sfz', { gain: 8, pan: 40, stop: STOP }), vc: T.sfz('CelloEnsSpic.sfz', { gain: 8, pan: 80, stop: STOP }), choir: T.choir({ stop: STOP }),
      perc: { ...T.perc(), stop: STOP }, fx: T.fx(), piano: T.piano() } });
    S.setup(); const bar = (n) => n * 4;
    for (let b = 0; b < 72; b++) {
      if (b >= 4) (b < 24 ? KIT.four : b < 48 ? KIT.breaks : KIT.dnb)(S, bar(b), {});
      if (b % 4 === 0) { fxLine(S, 'hook', 'arp', bar(b), HOOK, { t: b >= 48 ? 12 : 0, v: 0.7, bright: 3800 + b * 15 }); bassCell(S, bar(b), { wobble: b / 24 });
        if (b >= 16) fxLineNotes(S, 'vln', bar(b), HOOK, { t: 12, vel: 100 + b / 3 }); if (b >= 32) fxLineNotes(S, 'vc', bar(b), HOOK, { t: -12, vel: 110 }); }
      if (b >= 24 && b % 2 === 0) stabs(S, 'choir', bar(b), b >= 48 ? [0, 0.75, 2, 3] : [0, 2]);
      if (b % 24 === 0 && b) { S.fx('fx', 'boom', bar(b), { v: 1.1 }); S.note('perc', bar(b), 3, 49, 124, false); } }
    S.note('piano', bar(72) + 1, 12, 34, 96); S.note('piano', bar(72) + 1, 12, 22, 90);
    return S;
  },
};
// a line of notes for a sampled track (strings), the same notation as the hook
function fxLineNotes(S, tr, at, text, { t = 0, vel = 100, scale = 1 } = {}) { let b = at; for (const n of line(text)) { if (n.m != null) S.note(tr, b, n.d * scale * 0.9, n.m + t, vel); b += n.d * scale; } }

for (const [n, make] of Object.entries(TRACKS)) if (!only.length || only.includes(+n)) { const S = make(); S.render(OUT, `devil-${n}${DD ? '-dd' : ''}`, HALL); }
