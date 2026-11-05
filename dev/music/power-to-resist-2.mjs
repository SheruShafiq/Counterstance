// ─── Counterstance · "The Power to Resist", take 2: take 1's riff as a wall, built in layers, the drums many ───────────
// The user on take 1, 2026-10-21 (FB-1022): "I like take 1 quite a bit, let's get some more drums involved, it lacks diversity
// though, I can only hear 3 instruments and even those aren't layered as well. It lacks the epicness of the original track I
// gave u." Kept from take 1 (dev/music/power-to-resist.mjs): the riff, its shrinking passes, the doom turnaround, the end on E.
// What the whole original does past its first 22 s (measured, RESEARCH "The Power to Resist"): more notes at once (11 a second
// in the riff, 16 in the anthem, 18.5 at the top), more of them high (11% over C5, then 29%, then 39%), almost none held
// (1-4% over half a second), the width kept near 0.6, and a thin, dark breakdown before the build. Taken: the scale and the
// layering. Left: the anthem (the turn to F minor, the held chords); this stays dark, in devil 1's E.
// The arc: the lone guitar; the riff, a layer a pass; the riff shrinking, the drums escalating; a gap and the toms; doom, the
// whole wall; a dark stop-start breakdown; the shrinking riff with everything; the last doom cycle, the Bb, nothing, the last E.
// Instruments: the guitars on fx.py's gtr (plucked strings into two drive stages and a 4x12, matched to the reference's guitars
// within 1.3 dB per octave band), the code bass, kit and synths; BBC SO's low strings and violins (spiccato, never a held bed:
// "They all have this constant set of strings in the background, why?"), its trombones, horns and tuba; VSCO's orchestral bass
// drum, gong, suspended cymbal swells and timpani; a choir on the doom turnaround alone, on its own stem (the title brief said
// "Skip voices period" on 2026-10-15; devil 1, approved after it, has its choir stabs: the user decides with the stem).
//
//   node dev/music/power-to-resist-2.mjs [--clashes]    dev/music/out/power-to-resist-2.mp3 and its stems (mixer.html?take=power-to-resist-2)
'use strict';
import path from 'node:path';
import { Score } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const BPM = 104, SEC = 60 / BPM, E1 = 28, E2 = 40, E6 = 88, R = 0.25;
const HALL = { rt60: 1.8, wet: 0.16, predelay: 0.02, send_hp: 300 };
const BBC = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, host: 'dd', vol: 120, pan: 64, rev: 40, ...o });
const GT = (pan, o = {}) => ({ fx: true, vol: 112, gain: 5, pan, rev: 8, stem: 'guitars', eq: [['hp', 80], ['peak', 300, -2, 1], ['peak', 600, -2, 1]], ...o });   // render 1: 7-10 dB under the drums; 600 Hz left to the brass

// the riff (take 1's): [step, from E, sixteenths, open]; the stabs F and G an octave up; the turnaround C, Bb, F
const PEDAL = [[0, 0, 2], [2, 0, 1], [3, 0, 1], [5, 0, 1], [6, 0, 1], [8, 0, 2], [10, 13, 1], [11, 0, 1], [12, 0, 1], [13, 0, 1], [14, 15, 1], [15, 0, 1]];
const TURN = [[0, -4, 3, true], [3, -6, 3, true], [6, 1, 2]];
const BASS = [[0, 6], [8, 4], [12, 3]];
const DOOM = [[0, 0, 2.5, true], [2.5, 0, 0.25], [2.75, 0, 0.25], [3, 13, 1, true], [4, 0, 2.5, true], [6.5, 0, 0.25], [6.75, 0, 0.25], [7, 15, 1, true], [8, -4, 1.5, true], [9.5, -6, 1.5, true], [11, 1, 1, true]];
const DOOM_KICK = [0, 2.5, 2.75, 4, 6.5, 6.75, 8, 9.5, 11];
const STAB = { 13: [53, 60, 41, 65], 15: [55, 62, 43, 67] };                    // F, G: trombones (two), bass trombones, horns
const TURN_BRASS = [[48, 55, 36, 60], [46, 53, 34, 58], [53, 60, 41, 65]];      // C, Bb, F

const S = Score({ bpm: BPM, seed: 23, tracks: {
  gc: GT(64), gl: GT(0), gr: GT(127), g3: GT(64, { gain: -2, eq: [['hp', 160], ['peak', 600, -2, 1]] }),   // the lone centre take; the wall, hard left and right; an octave up
  bass: { fx: true, vol: 108, gain: -8, pan: 64, rev: 0, stem: 'bass', eq: [['lp', 450]], duck: { by: 'dr', db: 5, release: 0.08 } },
  dr: { fx: true, vol: 112, gain: -15, pan: 64, rev: 14, stem: 'drums' },
  perc: { ch: 3, sfz: 'GM-StylePerc.sfz', vol: 120, gain: -3, pan: 64, rev: 50, stem: 'perc' },   // 33 bass drum roll, 36 bass drum, 46 gong, 47/48/50 cymbal swells
  timp: { ch: 11, sfz: 'Timpani.sfz', vol: 118, gain: -2, pan: 64, rev: 50, stem: 'perc' },
  vc: BBC('Celli/Short Spiccato', { ch: 4, params: { Dynamics: 95 }, stem: 'low strings', pan: 44, gain: 3, eq: [['hp', 120], ['peak', 320, -3, 1]] }),
  cb: BBC('Basses/Short Spiccato', { ch: 5, params: { Dynamics: 95 }, stem: 'low strings', pan: 88, gain: 3, eq: [['hp', 90], ['peak', 250, -3, 1]] }),
  vcl: BBC('Celli/Long', { ch: 6, params: { Dynamics: 85 }, stem: 'low strings', gain: 6 }),
  v1: BBC('Violins 1/Short Spiccato', { ch: 7, params: { Dynamics: 90 }, stem: 'violins', pan: 30, gain: 5, eq: [['hp', 220]] }),
  v2: BBC('Violins 2/Short Spiccato', { ch: 8, params: { Dynamics: 90 }, stem: 'violins', pan: 98, gain: 2, eq: [['hp', 200]] }),
  tb: BBC('Tenor Trombones a3/Short Staccatissimo', { ch: 10, params: { Dynamics: 110 }, stem: 'brass', pan: 84, rev: 50, gain: -1, eq: [['hp', 140], ['peak', 350, -4, 1]] }),
  btb: BBC('Bass Trombones a2/Short Staccatissimo', { ch: 12, params: { Dynamics: 110 }, stem: 'brass', pan: 72, rev: 50, gain: -1, eq: [['peak', 300, -4, 1]] }),
  hn: BBC('Horns a4/Short Staccatissimo', { ch: 13, params: { Dynamics: 110 }, stem: 'brass', pan: 40, rev: 60, gain: -1, eq: [['hp', 150], ['peak', 350, -3, 1]] }),
  tbl: BBC('Tenor Trombones a3/Long', { ch: 14, params: { Dynamics: 100 }, stem: 'brass', pan: 84, rev: 60, gain: -1, eq: [['hp', 140], ['peak', 350, -4, 1]] }),
  hnl: BBC('Horns a4/Long', { ch: 15, params: { Dynamics: 100 }, stem: 'brass', pan: 40, rev: 70, gain: -1, eq: [['hp', 150], ['peak', 350, -3, 1]] }),
  tu: BBC('Tuba/Long', { ch: 1, params: { Dynamics: 100 }, stem: 'brass', rev: 40, gain: -2 }),
  choir: { ch: 2, prog: 52, vol: 110, gain: 4, pan: 64, rev: 85, stem: 'voices', eq: [['hp', 220]] },
  ping: { fx: true, vol: 104, gain: 10, pan: 64, rev: 30, stem: 'synth', eq: [['hp', 400]] },
  pulse: { fx: true, vol: 104, gain: -4, pan: 64, rev: 10, stem: 'synth', eq: [['hp', 70], ['lp', 1800]] },
  air: { fx: true, vol: 104, gain: 4, pan: 64, rev: 60, stem: 'synth' },
  fx: { fx: true, vol: 106, gain: -4, pan: 64, rev: 30, stem: 'synth' },
} });
S.setup();
for (const k of ['gr', 'g3']) S.fx(k, 'gtr', 0, { m: E2, dur: 0.01, v: 0 });   // fx.py draws its random phases in order: each take its own
const late = 0.012 / SEC;   // the right take 12 ms late (two takes, not one panned)
const G = (b, m, d, { open = false, v = 0.9, oct = false, centre = false } = {}) => {
  if (centre) return S.fx('gc', 'gtr', b, { m, dur: d * 0.92, v, open });
  S.fx('gl', 'gtr', b, { m, dur: d * 0.92, v, open }); S.fx('gr', 'gtr', b + late, { m, dur: d * 0.92, v: v * 0.95, open });
  if (oct) S.fx('g3', 'gtr', b + late / 2, { m: m + 12, dur: d * 0.92, v: v * 0.8, open });
};
const hit = (k, b, v = 1, o = {}) => S.fx('dr', k, b, { v, ...o });
const crash = (b, v = 0.8, choke) => hit('crash', b, v, choke ? { choke: choke * SEC } : {});
const toms = (from, beats, per = 6, hi = 60, lo = 41, v0 = 0.45, v1 = 1) => { const n = Math.round(beats * per);
  for (let k = 0; k < n; k++) hit('tom', from + k / per, v0 + (v1 - v0) * k / Math.max(1, n - 1), { m: Math.round(hi + (lo - hi) * k / Math.max(1, n - 1)) }); };
const brass = (b, notes, d, vel = 108) => { const [t1, t2, bt, h] = notes; for (const [k, m] of [['tb', t1], ['tb', t2], ['btb', bt], ['hn', h]]) S.note(k, b, d, m, vel); };
const perc = (b, key, vel = 112, d = 2) => S.note('perc', b, d, key, vel, false);
const swell = (land, key = 50) => perc(land - { 47: 2.5, 48: 6.2, 50: 12.4 }[key], key, 120, 14);   // a cymbal swell peaking on the landing

// one pass of the riff, `len` beats; every layer by name, so a section says which are in
function pass(at, len, o = {}) {
  const ped = (len - 2) * 4, end = len * 4, steps = [];
  for (const [s, off, n] of PEDAL) if (s < ped) steps.push([s, off, n, false]);
  for (const [s, off, n, op] of TURN) steps.push([ped + s, off, n, !!op]);
  for (const [s, off, n, op] of steps) G(at + s * R, E2 + off, n * R, { open: op, v: s % 4 ? 0.86 : 0.95, oct: o.oct, centre: o.centre });
  if (o.bass !== false) for (const [s, n] of BASS) if (s < ped) S.fx('bass', 'reese', at + s * R, { m: E1, dur: Math.min(n, ped - s) * R * 0.95, v: 0.9 });
  // the kit: the kick by style, the backbeat on 2, 4 and 6 with ghosts, hats by density, a fill into the next pass
  const chugs = steps.filter(([s, off]) => s < ped && off === 0).map(([s]) => s), turn = TURN.map(([s]) => ped + s);
  const kick = { a: [0, 3, 6, 8, 13].filter((s) => s < ped), chug: chugs, double: [...Array(ped).keys()], blast: [...Array(ped).keys()] }[o.kick || 'a'];
  for (const s of [...kick, ...turn]) hit('kick', at + s * R, s % 4 ? 0.9 : 1, { click: o.kick === 'a' ? 0.5 : 0.9 });
  const fill = o.fill ? end - 4 : end;
  for (const s of [4, 12, 20]) if (s < fill) hit('snare', at + s * R, 1);
  if (o.kick === 'blast') for (let s = 2; s < fill; s += 4) hit('snare', at + s * R, 0.75);
  if (o.ghosts) for (let s = 1; s < fill; s++) if (s % 4 && S.rnd() < 0.16) hit('snare', at + s * R, 0.2 + 0.1 * S.rnd());
  for (let s = 0; s < fill; s++) { const h = o.hats || 'q', v = s % 4 === 0 ? 0.42 : h === '16' || (h === '8' && s % 2 === 0) ? 0.24 : h === 'q' && s % 4 === 3 ? 0.2 : 0; if (v) hit('hat', at + s * R, v); }
  if (o.fill) toms(at + fill * R, 1, 4, 57, 45, 0.6, 0.9);
  if (o.crash) crash(at, 0.8, o.choke);
  // the orchestra: low strings on the pedal's chugs, brass on the semitone stabs (and the turnaround), violins high and busy
  if (o.strings) for (const s of chugs) { S.note('vc', at + s * R, 0.22, E2 + 12, 104); S.note('cb', at + s * R, 0.22, E2, 100); }   // the celli an octave over the basses: both on E2 sat on the guitars' root
  if (o.brass) { for (const [s, off] of steps) if (STAB[off]) brass(at + s * R, STAB[off], 0.3);
    if (o.brass === 'all') TURN.forEach(([s, , n], i) => brass(at + (ped + s) * R, TURN_BRASS[i], n * R * 0.9)); }
  if (o.violins) { const cell = [64, 65, 64, 63], tcell = [[60, 62, 60], [58, 60, 58], [65, 64]];
    for (let s = 0; s < ped; s++) { S.note('v1', at + s * R, 0.2, cell[s % 4] + 12, 96 + (s % 4 ? 0 : 10)); S.note('v2', at + s * R, 0.2, cell[s % 4], 92); }
    TURN.forEach(([s], i) => tcell[i].forEach((m, k) => { S.note('v1', at + (ped + s + k) * R, 0.2, m + 12, 100); S.note('v2', at + (ped + s + k) * R, 0.2, m, 94); })); }
  if (o.choir) [[48, 60], [46, 58], [53, 65]].forEach(([lo, hi], i) => { const [s, , n] = TURN[i]; S.note('choir', at + (ped + s) * R, n * R, lo, 92); S.note('choir', at + (ped + s) * R, n * R, hi, 96); });
  if (o.ping != null) for (let k = 0; k < len; k++) S.fx('ping', 'arp', at + k, { m: E6, dur: 0.2, v: 0.5, bright: 2200, glitch: o.ping });
  if (o.pulse) for (let s = 0; s < ped; s += 2) S.fx('pulse', 'pulse', at + s * R, { m: E2, dur: 0.22, v: 0.7 });
  return at + len;
}
// one doom cycle, 12 beats at half time: the whole wall
function doom(at, o = {}) {
  const last = !!o.last;
  for (const [b, off, d, op] of DOOM) { if (last && b === 11) continue; G(at + b, E2 + off, last && b === 9.5 ? 2.5 : d, { open: op, v: 1, oct: true }); }
  for (const [b0, d] of [[0, 2.95], [4, 2.95]]) S.fx('bass', 'reese', at + b0, { m: E1, dur: d, v: 0.95 });   // resting under the F and G, gone for the turnaround
  for (const b of DOOM_KICK) if (!(last && b === 11)) hit('kick', at + b, 1.05, { click: 0.8 });
  if (o.run) for (let k = 0; k < 8; k++) hit('kick', at + 10 + k * R, 0.85, { click: 0.9 });   // a double-kick run into the next cycle
  for (const b of [2, 6, 10]) hit('snare', at + b, 1);
  for (const b of [3.75, 5.5, 7.75, 9.25]) hit('snare', at + b, 0.22);
  for (let b = 0; b < 12; b++) hit('hat', at + b, b % 2 ? 0.26 : 0.36, { decay: 0.12 });
  crash(at, 0.9); if (!last) toms(at + 11, 1, 4, 55, 43, 0.6, 0.95);
  for (const b of [0, 4, 8]) perc(at + b, 36, b ? 104 : 124, 3);
  for (const [b, m] of [[0, 40], [4, 40], [8, 36]]) S.note('timp', at + b, 2, m, b ? 100 : 118);
  // the low strings drive the pedal in eighths; the celli, brass and choir answer the turnaround
  for (let b = 0; b < 8; b += 0.5) if (!(b >= 3 && b < 4) && !(b >= 7)) { S.note('vc', at + b, 0.22, E2 + 12, 100); S.note('cb', at + b, 0.22, E2, 98); }
  const turn = last ? [[8, 0, 1.5], [9.5, 1, 2.5]] : [[8, 0, 1.5], [9.5, 1, 1.5], [11, 2, 1]];
  for (const [b, i, d] of turn) { const [t1, t2, bt, h] = TURN_BRASS[i];
    S.note('vcl', at + b, d * 0.96, [48, 46, 53][i], 112);
    S.note('tbl', at + b, d * 0.96, t1, 104); S.note('tbl', at + b, d * 0.96, t2, 100); S.note('hnl', at + b, d * 0.96, h, 104); S.note('tu', at + b, d * 0.96, bt, 100);
    if (o.choir) { S.note('choir', at + b, d * 0.98, t1, 94); S.note('choir', at + b, d * 0.98, h, 98); } }
  if (o.violins) { const cell = [64, 65, 64, 63];
    for (let b = 0; b < 8; b++) cell.forEach((m, k) => { S.note('v1', at + b + k * R, 0.2, m + 12, 96 + (k ? 0 : 10)); S.note('v2', at + b + k * R, 0.2, m, 90); });
    [[60, 62, 60, 59, 60, 62], [58, 60, 58, 57, 58, 60], [65, 67, 65, 64]].forEach((ln, i) => ln.forEach((m, k) => { const b = at + [8, 9.5, 11][i] + k * R;
      if (!(last && i === 2)) { S.note('v1', b, 0.2, m + 12, 100); S.note('v2', b, 0.2, m, 94); } })); }
  for (let b = 0; b < 12; b += 2) S.fx('ping', 'arp', at + b, { m: E6, dur: 0.3, v: 0.45, bright: 2000, glitch: 0.15 });
  S.fx('air', 'air', at, { m: 88, dur: 12, v: 0.5 });
  return at + 12;
}

// A, 0-12: the lone guitar, mono, ringing, stopping dead inside its phrases (take 1's); the toms and the bass's slide into the wall
for (const [b, off, d] of [[0, 0, 1.5], [2, 1, 0.5], [2.5, 0, 0.5], [3, -6, 0.75], [3.75, -5, 1.25], [6, 0, 1.5], [8, -1, 0.5], [8.5, 0, 0.5], [9, -4, 0.75], [9.75, -6, 0.75]])
  S.fx('gc', 'gtr', b, { m: E2 + off, dur: d * 0.94, v: 0.85, open: true });
toms(11, 1, 6, 57, 45, 0.35, 0.8); perc(11, 33, 100, 1.2); swell(12, 47);
S.fx('bass', 'reese', 11.25, { m: E1 + 1, to: E1, glide: 0.8, dur: 0.7, v: 0.8 });
// B, 12-36: the riff four times, a layer a pass: the wall; the low strings; the high E and the ghosts; the brass on the semitone
perc(12, 36, 124, 3); S.fx('fx', 'boom', 12, { v: 1 });
let b = pass(12, 6, { crash: true, fill: true });
b = pass(b, 6, { strings: true, hats: '8', fill: true });
b = pass(b, 6, { strings: true, hats: '8', ghosts: true, ping: 0, kick: 'chug', fill: true, crash: true });
b = pass(b, 6, { strings: true, hats: '8', ghosts: true, ping: 0, kick: 'chug', brass: 'stabs', fill: true });
// C, 36-60: the riff loses a beat a pass, the drums climbing (every chug, then double kick, then a blast), a synth pulse under it
b = pass(b, 6, { strings: true, hats: '16', ghosts: true, ping: 0.1, kick: 'chug', brass: 'stabs', pulse: true, crash: true, fill: true });
b = pass(b, 5, { strings: true, hats: '16', ghosts: true, ping: 0.2, kick: 'double', brass: 'all', pulse: true, crash: true, fill: true });
b = pass(b, 5, { strings: true, hats: '16', ghosts: true, ping: 0.25, kick: 'double', brass: 'all', pulse: true, crash: true, fill: true });
b = pass(b, 4, { strings: true, hats: '16', ping: 0.3, kick: 'double', brass: 'all', pulse: true, crash: true, oct: true });
b = pass(b, 4, { strings: true, hats: '16', ping: 0.4, kick: 'blast', brass: 'all', pulse: true, crash: true, oct: true });
// D, 60-64: one hit and a grabbed cymbal; a beat and a half of almost nothing (the bass drum's roll alone); the toms into the doom
G(60, E2, 2 * R, { v: 1, oct: true }); hit('kick', 60, 1); S.fx('bass', 'reese', 60, { m: E1, dur: 0.45, v: 0.9 }); crash(60, 0.9, 0.4); brass(60, [52, 59, 40, 64], 0.3, 112);
perc(61, 33, 84, 1.6); toms(62.5, 1.5, 6, 62, 41, 0.35, 1);
// E, 64-100: doom, three cycles, the whole wall: the gong, the bass drum and timpani, the low strings, the brass and choir on the turnaround
S.fx('fx', 'braam', 64, { m: E1, dur: 6, v: 0.9 }); S.fx('fx', 'boom', 64, { v: 1.1 }); perc(64, 46, 116, 8);
b = doom(64, { run: true }); b = doom(b, { violins: true, choir: true, run: true }); b = doom(b, { violins: true, choir: true });
// F, 100-124: the breakdown, thin and dark: one guitar again, the pedal chugged with dead stops, the kick on the chugs, a drone; then the build
const STOPS = [[0, 2], [2, 1], [3, 1], [5, 1], [6, 1], [12, 1], [13, 1], [15, 1], [16, 2]];   // sixteenths sounding in each 6 beats; the rest is silence
for (const a of [100, 106, 112, 118]) { const wide = a >= 112;
  for (const [s, n] of STOPS) { G(a + s * R, E2, n * R, { centre: !wide, v: wide ? 0.92 : 0.7 }); hit('kick', a + s * R, wide ? 0.9 : 0.6, { click: 0.8 }); }   // thin first (render 2: 1 dB under the doom)
  if (a < 118) { G(a + 20 * R, E2 + 1, 2 * R, { centre: !wide, v: 0.95 }); hit('tom', a + 20 * R, 0.8, { m: 43 }); hit('tom', a + 22 * R, 0.8, { m: 41 }); }   // the last leaves its end to the gap
  S.fx('bass', 'reese', a, { m: E1, dur: 1.4, v: wide ? 1 : 0.8, wobble: 2 }); S.fx('bass', 'reese', a + 3, { m: E1, dur: 1.4, v: wide ? 1 : 0.8, wobble: 3 });
  S.fx('ping', 'arp', a, { m: E6, dur: 0.3, v: 0.4, bright: 1800, glitch: 0.3 });
  if (wide) { for (let k = 0; k < (a === 118 ? 3 : 6); k++) hit('snare', a + k + (a === 118 ? 0 : 0.5), a === 118 ? 0.6 + k * 0.1 : 0.35);
    for (const [s] of STOPS) { S.note('vc', a + s * R, 0.22, E2 + 12, 96); S.note('cb', a + s * R, 0.22, E2, 92); } } }
S.fx('air', 'drone', 100, { m: E1, dur: 22, v: 0.15, fade_in: 3, fade_out: 1 });   // render 1: it owned 30-120 Hz
for (let k = 0; k < 6; k++) hit('snare', 121 + k * R, 0.5 + k * 0.08);   // the snare tightening into the gap (122.5-123: nothing but the swell)
swell(124, 50); perc(122.4, 33, 96, 1.6); toms(123, 1, 6, 60, 41, 0.4, 1);
S.hush(122.5, 123);   // render 1: the kick's sub and the snare rang through it (1 dB of contrast)
// G, 124-148: the riff shrinking again with everything: the guitars an octave up too, the violins high and busy, the choir
perc(124, 36, 127, 3); S.fx('fx', 'boom', 124, { v: 1.2 }); timpHit(124);
b = pass(124, 6, { strings: true, hats: '16', ghosts: true, ping: 0.1, kick: 'chug', brass: 'all', violins: true, choir: true, oct: true, crash: true, fill: true, pulse: true });
b = pass(b, 5, { strings: true, hats: '16', ghosts: true, ping: 0.2, kick: 'double', brass: 'all', violins: true, oct: true, crash: true, fill: true, pulse: true });
b = pass(b, 5, { strings: true, hats: '16', ghosts: true, ping: 0.25, kick: 'double', brass: 'all', violins: true, choir: true, oct: true, crash: true, fill: true, pulse: true });
b = pass(b, 4, { strings: true, hats: '16', ping: 0.3, kick: 'double', brass: 'all', violins: true, oct: true, crash: true, pulse: true });
b = pass(b, 4, { strings: true, hats: '16', ping: 0.4, kick: 'blast', brass: 'all', violins: true, oct: true, crash: true, pulse: true });
// H, 148-160: the last doom cycle, hanging on the Bb; half a beat of nothing; one last E with everything, ringing out
b = doom(148, { violins: true, choir: true, last: true });
const END = 160.5;
G(END, E2, 4, { open: true, v: 1, oct: true }); S.fx('bass', 'reese', END, { m: E1, dur: 3.5, v: 1 }); hit('kick', END, 1.1, { click: 0.9 }); crash(END, 1);
perc(END, 36, 127, 4); perc(END, 46, 120, 8); S.note('timp', END, 3, 40, 124); S.fx('fx', 'boom', END, { v: 1.2 }); S.fx('fx', 'braam', END, { m: E1, dur: 4, v: 0.8 });
S.note('vcl', END, 4, 40, 118); S.note('tbl', END, 4, 52, 110); S.note('tbl', END, 4, 59, 104); S.note('hnl', END, 4, 64, 110); S.note('tu', END, 4, 40, 106);
S.note('choir', END, 4, 52, 100); S.note('choir', END, 4, 64, 104); S.fx('ping', 'arp', END, { m: E6, dur: 0.6, v: 0.5, bright: 2000 });
S.hush(160, END);   // render 1: the brass's and choir's releases and the hall rang through it (10 dB)
function timpHit(at) { S.note('timp', at, 2, 40, 124); }

if (process.argv.includes('--clashes')) {   // every pitch pair a semitone or major seventh apart (octaves added, up to three) that sounds together
  const ns = [];
  for (const [k, x] of Object.entries(S.T)) {
    for (const e of x.fx_ev || []) if (e.m != null && e.v !== 0 && x.stem !== 'drums' && e.kind !== 'drone' && e.kind !== 'air') for (const off of e.kind === 'gtr' ? [0, 7, 12] : [0]) ns.push({ k, m: e.m + off, a: e.t, z: e.t + (e.dur ?? 0.2) });
    const on = new Map(); for (const e of [...x.ev].sort((p, q) => p.t - q.t)) { const st = e.d[0] & 0xf0, key = e.d[1];
      if (st === 0x90 && e.d[2] > 0) on.set(key, e.t); else if (st === 0x80 && on.has(key) && !['perc'].includes(k)) { ns.push({ k, m: key, a: on.get(key) / 480 * SEC, z: e.t / 480 * SEC }); on.delete(key); } }
  }
  const NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = (m) => NAME[m % 12] + (Math.floor(m / 12) - 1), seen = new Map();
  ns.sort((p, q) => p.a - q.a);
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length && ns[j].a < ns[i].z; j++) { const p = ns[i], q = ns[j], d = Math.abs(p.m - q.m);
    if (![1, 11].includes(d % 12) || d > 37 || Math.min(p.z, q.z) - Math.max(p.a, q.a) < 0.05) continue;
    const held = Math.min(p.z - p.a, q.z - q.a) >= 0.35;   // a passing sixteenth against a chord is a neighbour; two held notes are a cluster (take 3's choir)
    const [lo, hi] = p.m < q.m ? [p, q] : [q, p], key = `${held ? 'HELD' : 'passing'}  ${nm(lo.m)} (${lo.k}) + ${nm(hi.m)} (${hi.k})`, s = seen.get(key) || { n: 0, at: Math.max(p.a, q.a) }; s.n++; seen.set(key, s); }
  const all = [...seen].sort((a, b) => b[1].n - a[1].n), pass = all.filter(([k]) => k.startsWith('passing'));
  for (const [key, s] of all.filter(([k]) => k.startsWith('HELD'))) console.log(`${String(s.n).padStart(4)}x  ${key}, first at ${s.at.toFixed(1)} s`);
  console.log(`passing (a short note against a longer one): ${pass.reduce((a, [, s]) => a + s.n, 0)} in ${pass.length} pairs`);
  process.exit(0);
}
S.render(OUT, 'power-to-resist-2', HALL);
