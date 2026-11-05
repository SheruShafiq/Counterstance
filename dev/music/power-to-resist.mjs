// ─── Counterstance · "The Power to Resist", take 1: a sketch on what its first 22 seconds teach ───────────
// The user, 2026-10-19: "another music track i found for the game to take inspiration from, only uptill the 0:22 mark though";
// "The power of resist is from Dragon ball super and I want a similar track in our game" (Norihito Sumitomo, the series' OST
// Vol. 2, the cue under Jiren's attack in episode 130); then "None of the fights for now, we are just testing what you would
// compose roughly based off of the inspiration" (FB-1015 to FB-1017). A standalone sketch, take 1 of many: nothing in the game.
// What the 22 s teach (dev/refs/music/transcribed/72-the-power-to-resist/README.md), taken as technique, never as notes:
// - a riff 6 beats long on a pedal, the snare on 2, 4 and 6, so it comes round half a bar early;
// - its colour the Phrygian semitone over the pedal (here devil 1's own, E with F), every move away landing off the beat;
// - the bass doubling the pedal and leaving for the turnaround, so every return to the pedal lands with it;
// - a high pedal on every beat above the riff, a major seventh against the semitone;
// - one guitar alone, in mono, stopping dead inside its phrases; then everything at once and wide (the drop is width, not level);
// - a tom roll down the kit in sextuplets for the break.
// What's ours: the turnaround goes C, then Bb (the devil's interval as a root), then F back to E; the riff loses a beat a pass
// (6, 5, 5, 4, 4) where the reference repeats unchanged; and where Sumitomo turns into an anthem (F minor arrives, held chords,
// a melody note on top) this goes down into doom: the riff at half time and ringing, low strings only on the turnaround, the
// end on the tritone, half a beat of nothing, one last E. The stops stay inside the riff's rhythm and land on a hit (the user on
// title take 3, FB-846: "complete cut off for half a second ... It's so bad").
//
//   node dev/music/power-to-resist.mjs        dev/music/out/power-to-resist-1.mp3 and its stems (mixer.html?take=power-to-resist-1)
'use strict';
import path from 'node:path';
import { Score } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const E1 = 28, E2 = 40, E6 = 88, R = 0.25;   // R: a sixteenth, in beats
const HALL = { rt60: 1.4, wet: 0.12, predelay: 0.015, send_hp: 300 };   // nearly dry: the reference's stops have no tail
const BBC = (patch, o = {}) => ({ synth: 'BBC Symphony Orchestra', patch, host: 'dd', vol: 120, pan: 64, rev: 40, stem: 'strings', ...o });

// the riff: the pedal on E (cut shorter as the riff loses beats), then the eight-sixteenth turnaround. [step, from E, sixteenths, open]
// the stabs (F, G) an octave over the pedal, as the reference's: an F2 chord over the bass's E1 was a semitone rubbing in the mud
const PEDAL = [[0, 0, 2], [2, 0, 1], [3, 0, 1], [5, 0, 1], [6, 0, 1], [8, 0, 2], [10, 13, 1], [11, 0, 1], [12, 0, 1], [13, 0, 1], [14, 15, 1], [15, 0, 1]];
const TURN = [[0, -4, 3, true], [3, -6, 3, true], [6, 1, 2]];   // C, Bb, F
const PEDAL_KICK = [0, 3, 6, 8, 13], TURN_KICK = [0, 3, 6], BASS = [[0, 6], [8, 4], [12, 3]];
// the riff at half time, ringing: [beat, from E, beats, open]; the last cycle holds the Bb to its end
const DOOM = [[0, 0, 2.5, true], [2.5, 0, 0.25], [2.75, 0, 0.25], [3, 13, 1, true], [4, 0, 2.5, true], [6.5, 0, 0.25], [6.75, 0, 0.25], [7, 15, 1, true], [8, -4, 1.5, true], [9.5, -6, 1.5, true], [11, 1, 1, true]];
const DOOM_KICK = [0, 2.5, 2.75, 4, 6.5, 6.75, 8, 9.5, 11];

const S = Score({ bpm: 104, tracks: {
  gc: { fx: true, vol: 112, pan: 64, rev: 6, stem: 'guitars', eq: [['hp', 60]] },               // the intro's lone guitar, centred
  gl: { fx: true, vol: 112, pan: 0, rev: 6, stem: 'guitars', eq: [['hp', 70]] },                // the wall: two takes, hard left
  gr: { fx: true, vol: 112, pan: 127, rev: 6, stem: 'guitars', eq: [['hp', 70]] },              // and hard right
  bass: { fx: true, vol: 108, gain: -8, pan: 64, rev: 0, stem: 'bass', eq: [['lp', 500]] },      // under the guitars, as the reference's (6 dB)
  dr: { fx: true, vol: 112, gain: -11.5, pan: 64, rev: 14, stem: 'drums' },                    // level with the guitars (render 1: 9.5 dB over them)
  perc: { ch: 3, sfz: 'GM-StylePerc.sfz', vol: 118, gain: -8, pan: 64, rev: 40, stem: 'drums' },           // 49: the crash
  ping: { fx: true, vol: 104, gain: 10, pan: 64, rev: 30, stem: 'ping', eq: [['hp', 400]] },     // render 1: 30 dB under the guitars, unheard
  vc: BBC('Celli/Long', { ch: 4, params: { Dynamics: 80 }, gain: 9 }),
  vcs: BBC('Celli/Short Spiccato', { ch: 5, params: { Dynamics: 70 }, gain: 2 }),               // under the long notes: an immediate start
  fx: { fx: true, vol: 106, gain: -4, pan: 64, rev: 30, stem: 'fx' },
} });
S.setup();
S.fx('gr', 'doom', 0, { m: E2, dur: 0.01, v: 0 });   // fx.py draws its random phases in order: this shifts the right take's off the left's
// two takes of every chord, the right 12 ms late and a touch softer (double-tracked guitars: identical takes panned apart sound mono)
const guitars = (b, m, d, open = false, v = 0.9) => { S.fx('gl', 'doom', b, { m, dur: d * 0.92, v, open }); S.fx('gr', 'doom', b + 0.012 / 0.577, { m, dur: d * 0.92, v: v * 0.95, open }); };
const crash = (b, vel = 112) => S.note('perc', b, 3, 49, vel, false);
const toms = (from, beats, hi, lo, v0 = 0.45, v1 = 1) => { const n = Math.round(beats * 6);   // sextuplet sixteenths, high to floor
  for (let k = 0; k < n; k++) S.fx('dr', 'tom', from + k / 6, { m: Math.round(hi + (lo - hi) * k / (n - 1)), v: v0 + (v1 - v0) * k / (n - 1) }); };

function riff(at, len, { glitch = 0, chugKick = false, hat8 = false } = {}) {
  const ped = (len - 2) * 4, end = len * 4;
  for (const [s, o, n] of PEDAL) if (s < ped) guitars(at + s * R, E2 + o, n * R, false, s % 4 ? 0.86 : 0.95);
  for (const [s, o, n, op] of TURN) guitars(at + (ped + s) * R, E2 + o, n * R, op, 0.95);
  for (const [s, n] of BASS) if (s < ped) S.fx('bass', 'reese', at + s * R, { m: E1, dur: Math.min(n, ped - s) * R * 0.95, v: 0.9 });   // gone for the turnaround
  const kicks = chugKick ? PEDAL.map(([s]) => s).filter((s) => s < ped) : PEDAL_KICK.filter((s) => s < ped);
  for (const s of [...kicks, ...TURN_KICK.map((s) => ped + s)]) S.fx('dr', 'kick', at + s * R, { v: 1 });
  for (const s of [4, 12, 20]) if (s < end) S.fx('dr', 'snare', at + s * R, { v: 1 });
  for (let s = 0; s < end; s++) { const v = s % 4 === 0 ? 0.42 : s % 4 === 3 ? 0.22 : hat8 && s % 2 === 0 ? 0.26 : 0; if (v) S.fx('dr', 'hat', at + s * R, { v }); }
  for (let k = 0; k < len; k++) S.fx('ping', 'arp', at + k, { m: E6, dur: 0.2, v: 0.5, bright: 2200, glitch });
  return at + len;
}
function doom(at, { last = false } = {}) {
  for (const [b, o, d, op] of DOOM) { if (last && b === 11) continue; guitars(at + b, E2 + o, last && b === 9.5 ? 2.5 : d, op, 1); }
  for (const [b0, d] of [[0, 2.95], [4, 2.95]]) S.fx('bass', 'reese', at + b0, { m: E1, dur: d, v: 0.95 });   // resting under the F and the G, gone for the turnaround
  for (const b of DOOM_KICK) if (!(last && b === 11)) S.fx('dr', 'kick', at + b, { v: 1.05 });
  for (const b of [2, 6, 10]) S.fx('dr', 'snare', at + b, { v: 1 });
  for (let b = 0; b < 12; b++) S.fx('dr', 'hat', at + b, { v: 0.3, decay: 0.08 });
  for (let b = 0; b < 12; b += 2) S.fx('ping', 'arp', at + b, { m: E6, dur: 0.3, v: 0.45, bright: 2000, glitch: 0.15 });
  // the low strings answer only the turnaround, the motion the bass leaves to them
  const vc = last ? [[8, 48, 1.5], [9.5, 46, 2.5]] : [[8, 48, 1.5], [9.5, 46, 1.5], [11, 53, 1]];
  for (const [b, m, d] of vc) { S.note('vc', at + b, d * 0.96, m, 112); S.note('vcs', at + b, 0.3, m, 100); }
  crash(at, last ? 104 : 112);
  return at + 12;
}

// A, beats 0–12: one guitar, mono, ringing, stopping dead inside its phrases: E's neighbours, then Bb (the tritone) to B and back
for (const [b, o, d] of [[0, 0, 1.5], [2, 1, 0.5], [2.5, 0, 0.5], [3, -6, 0.75], [3.75, -5, 1.25], [6, 0, 1.5], [8, -1, 0.5], [8.5, 0, 0.5], [9, -4, 0.75], [9.75, -6, 0.75]])
  S.fx('gc', 'doom', b, { m: E2 + o, dur: d * 0.94, v: 0.85, open: true });
toms(11, 1, 57, 45, 0.35, 0.8);
S.fx('bass', 'reese', 11.25, { m: E1 + 1, to: E1, glide: 0.8, dur: 0.7, v: 0.8 });   // the bass's pickup: F sliding into the downbeat's E
// B, 12–36: everything at once, the guitars wide; the riff four times
crash(12, 120); let b = 12;
for (let k = 0; k < 4; k++) b = riff(b, 6);
// C, 36–60: the riff loses a beat a pass, the high E glitching, the kick taking every chug
b = riff(b, 6, { glitch: 0.1 }); b = riff(b, 5, { glitch: 0.2, hat8: true }); b = riff(b, 5, { glitch: 0.25, hat8: true });
b = riff(b, 4, { glitch: 0.3, hat8: true, chugKick: true }); b = riff(b, 4, { glitch: 0.4, hat8: true, chugKick: true });
// D, 60–64: one beat of riff, then the toms down the kit; guitars and bass silent
guitars(60, E2, 2 * R, false, 1); S.fx('dr', 'kick', 60, { v: 1 }); S.fx('bass', 'reese', 60, { m: E1, dur: 0.45, v: 0.9 }); crash(60, 100);
toms(61, 3, 62, 41);
// E, 64–100: doom, three cycles at half time; the braam and the boom on its first beat
S.fx('fx', 'braam', 64, { m: E1, dur: 6, v: 0.9 }); S.fx('fx', 'boom', 64, { v: 1.1 });
b = doom(64); b = doom(b); b = doom(b, { last: true });
// F, 100: half a beat of nothing after the Bb, then one last E with everything, ringing out
const END = 100.5;
guitars(END, E2, 4, true, 1); S.fx('bass', 'reese', END, { m: E1, dur: 3.5, v: 1 }); S.fx('dr', 'kick', END, { v: 1.1 }); crash(END, 124);
S.fx('fx', 'boom', END, { v: 1.2 }); S.fx('ping', 'arp', END, { m: E6, dur: 0.6, v: 0.5, bright: 2000 }); S.note('vc', END, 4, 40, 118); S.note('vcs', END, 0.3, 40, 108);
S.silence(100, END);

// --clashes: every pair of pitches sounding together a semitone or a major seventh apart, octaves added up to three (music.md,
// "Look before you send": take 3's choir put F#4 on G4 in every bar), so the rubs left in are the ones meant
if (process.argv.includes('--clashes')) {
  const SEC = 60 / 104, ns = [];
  for (const [k, x] of Object.entries(S.T)) {
    for (const e of x.fx_ev || []) if (e.m != null && e.v !== 0 && x.stem !== 'drums') for (const o of e.kind === 'doom' ? [0, 7, 12] : [0]) ns.push({ k, m: e.m + o, a: e.t, z: e.t + (e.dur ?? 0.2) });
    const on = new Map(); for (const e of [...x.ev].sort((p, q) => p.t - q.t)) { const st = e.d[0] & 0xf0;
      if (st === 0x90 && e.d[2] > 0) on.set(e.d[1], e.t); else if (st === 0x80 && on.has(e.d[1]) && k !== 'perc') { ns.push({ k, m: e.d[1], a: on.get(e.d[1]) / 480 * SEC, z: e.t / 480 * SEC }); on.delete(e.d[1]); } }
  }
  const NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = (m) => NAME[m % 12] + (Math.floor(m / 12) - 1), seen = new Map();
  for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) { const p = ns[i], q = ns[j], d = Math.abs(p.m - q.m);
    if (![1, 11].includes(d % 12) || d > 37 || Math.min(p.z, q.z) - Math.max(p.a, q.a) < 0.05) continue;
    const [lo, hi] = p.m < q.m ? [p, q] : [q, p], key = `${nm(lo.m)} (${lo.k}) + ${nm(hi.m)} (${hi.k})`, s = seen.get(key) || { n: 0, at: Math.max(p.a, q.a) }; s.n++; seen.set(key, s); }
  for (const [key, s] of [...seen].sort((a, b) => b[1].n - a[1].n)) console.log(`${String(s.n).padStart(4)}x  ${key}, first at ${s.at.toFixed(1)} s`);
  process.exit(0);
}
S.render(OUT, 'power-to-resist-1', HALL);
