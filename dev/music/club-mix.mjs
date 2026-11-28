// ─── Counterstance · the club's song as a club track: devil 1, the club mix (2026-11-23) ─────────────────────────────────────────
// The user, 2026-11-23, of the club's music: "it just doesnt feel big hype and clubby". The dance part (club-score.mjs) was built on the
// sabbath's engine: 88% of its energy under 250 Hz, nothing over 2 kHz, one 16-bar loop the whole first beat. This is the same song made
// for the floor: devil 1's hook over a four-on-the-floor house groove, the top end open (closed and open hats, claps, white noise), the
// bass pumping round the kick (sidechained), bright detuned-saw chord stabs (E minor, C, D, B), and an arrangement that goes somewhere:
// a lead-in, a build that stops dead a beat before the drop, the drop, a break with the kick gone, a second build, a bigger second drop
// with the roaring lead, and a way out. 124 BPM and E, devil 1's grid, so the room's dancers keep their beat. No choir: it first sings
// at 00:17 (FB-794).
//
// Sketch 2 (the user, 2026-11-23: "I love the drums section and the drop is pretty awesome ... Could do with a bit more drums and that heavy
// club base"): the club kit's kick and clap over the synth ones, a rimshot groove and tom fills, and a pure sub pumping under it all.
//
//   node dev/music/club-mix.mjs          dev/music/out/club-mix.mp3 and its stems (a sketch, to be heard alone first)
//   node dev/music/club-mix.mjs --game   the game's dance: music/club/dance.flac and dance-{drums,bass,stabs,hook}.flac, a seamless loop
//                                        (the user, 2026-11-23, of sketch 2: "Yes, put it in")
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score } from './score.mjs';
import { HOOK, E1, T, fxLine, HALL } from './devil.mjs';
import { loop } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/club');
const game = process.argv.includes('--game');

// the harmony a bar at a time: its root for the bass, its chord for the stabs (voiced round E4, bright saws)
const PROG = [
  { root: E1 + 12, stab: [59, 64, 67, 71] },   // E minor
  { root: E1 + 8, stab: [60, 64, 67, 72] },    // C
  { root: E1 + 10, stab: [62, 66, 69, 74] },   // D
  { root: E1 + 7, stab: [59, 63, 66, 71] },    // B (the leading tone back to E)
];
const SECTIONS = [ // [name, first bar, bars]
  ['intro', 0, 8], ['build', 8, 8], ['drop', 16, 16], ['break', 32, 8], ['build2', 40, 8], ['drop2', 48, 16], ['outro', 64, 8],
];
const END = 72;
const sec = (b) => SECTIONS.find(([, a, n]) => b >= a && b < a + n);

const TRACKS = {
  dr: { ...T.dr(), gain: -1, stem: 'drums' },                                                   // the synth kick and claps (the pump keys off it)
  bass: { ...T.bass(), gain: -2, stem: 'bass', duck: { by: 'dr', db: 9 } },                      // the reese, pumping round the kick
  // the club's own bass (sketch 2, the user: "that heavy club base, you know that certain base that's produced inside a club"): a pure
  // sub on the root, 40-60 Hz, swelling between the kicks (ducked hard by them): the low end a club's system moves the room with
  sub: { fx: true, vol: 118, gain: 6, pan: 64, rev: 0, stem: 'bass', eq: [['lp', 110]], duck: { by: 'dr', db: 16 } },
  off: { fx: true, vol: 110, gain: -4, pan: 64, rev: 4, stem: 'bass', eq: [['lp', 2200]], duck: { by: 'dr', db: 6 } }, // the offbeat bass
  stab: { fx: true, vol: 106, gain: 4, pan: 64, rev: 45, stem: 'stabs', eq: [['hp', 220]], width: 0.9, duck: { by: 'dr', db: 6 } }, // the saw stabs
  pad: { ...T.sfz('CelloEnsSusVib.sfz', { gain: 1, rev: 90, ch: 7, eq: [['lp', 1400]] }), stem: 'stabs' },               // the break's swell
  hook: { ...T.hook({ gain: 2 }), stem: 'hook' }, lead: { ...T.hook({ gain: -3 }), stem: 'hook' },
  fx: { ...T.fx(), stem: 'stabs' }, // (with the stabs: the game plays four layers, js/clubmusic.js)
};

// (2026-11-28, Track 4: the club kit was TidalCycles' Dirt-Samples, unlicensed, and nothing the game ships may use it (CLAUDE.md). Its notes
// are kept as a no-op so the arrangement reads as it was; the synth drums (dr) carry the groove. The game's club music, dance and Beat
// 00:17 alike, is dev/music/club-0017.py's now, every sound made in that file.)
const kitNote = () => {};
// the arrangement from beat o (a loop's render plays it twice)
function body(S, o) {
const bar = (n) => o + n * 4;
for (let b = 0; b < END; b++) {
  const A = bar(b), [name, first, n] = sec(b), k = b - first, ch = PROG[b % 4];
  const drop = name === 'drop' || name === 'drop2', build = name.startsWith('build'), big = name === 'drop2';
  // ── the kick: four on the floor, everywhere but the break (and the beat of silence before each drop)
  const kick = name !== 'break' && !(build && k === n - 1);
  if (kick) for (let x = 0; x < 4; x++) { S.fx('dr', 'kick', A + x, { v: drop ? 1 : 0.85 }); if (name !== 'intro' || k >= 4) kitNote(A + x, 0.3, 36, drop ? 118 : 96, false); } // (the club kit's kick over the sub kick: its punch)
  if (build && k === n - 1) { S.fx('dr', 'kick', A, { v: 1 }); S.fx('dr', 'kick', A + 1, { v: 1 }); }
  // ── the top: closed hats on the sixteenths, open hats on the offbeat, claps on two and four
  const hats = name !== 'break' && !(name === 'intro' && k < 2);
  if (hats) for (let s = 0; s < 16; s++) if (s % 2 || drop) kitNote(A + s * 0.25, 0.2, 42, drop ? (s % 4 === 2 ? 96 : 70) : 62, false);
  if ((drop || name === 'outro' || (name === 'intro' && k >= 4) || build) && !(build && k === n - 1)) for (let x = 0; x < 4; x++) kitNote(A + x + 0.5, 0.45, 46, drop ? 104 : 84, false);
  if (drop || build || name === 'outro') for (const x of [1, 3]) { S.fx('dr', 'clap', A + x, { v: drop ? 0.85 : 0.6 }); if (!(build && k === n - 1)) kitNote(A + x, 0.3, 39, drop ? 112 : 88, false); }
  // the groove's percussion: a rimshot pattern pushing against the kick, and in the drops a tom fill into each eight bars
  if ((drop || name === 'outro' || (build && k < n - 1) || (name === 'intro' && k >= 4))) for (const x of [0.75, 1.5, 2.25, 3.5]) kitNote(A + x, 0.15, 37, drop ? 100 : 76, false);
  if (drop && k % 8 === 7) [[3, 48], [3.25, 48], [3.5, 45], [3.75, 41]].forEach(([x, m]) => kitNote(A + x, 0.25, m, 112, false));
  // the crash on each drop's first beat and every eight bars inside it
  if (drop && k % 8 === 0) { kitNote(A, 3.5, 49, 120, false); }
  // ── the builds: a snare roll from quarters to sixteenths, louder as it goes, a riser into the drop, the hook opening
  if (build) {
    const step = k < 4 ? 1 : k < 6 ? 0.5 : k < 7 ? 0.25 : 0.125, roll = k === n - 1 ? 2 : 4;
    for (let x = 0; x < roll; x += step) kitNote(A + x, 0.1, 38, Math.round(60 + 60 * ((k * 4 + x) / (n * 4))), false);
    if (k === 0) S.fx('fx', 'riser', A, { dur: bar(n) - 2, v: 0.8 });
  }
  // ── the bass: the reese on the bar's root, under the kick's pump, and the offbeat bass a house track rides on
  if (name !== 'break' && !(build && k === n - 1)) {
    if (drop || name === 'outro') S.fx('bass', 'reese', A, { m: ch.root - 12, dur: 3.9, v: drop ? 0.95 : 0.6 }); // (the reese is the drops': before them only the offbeat bass)
    if (name !== 'intro' || k >= 4) for (let x = 0; x < 4; x++) S.fx('off', 'pulse', A + x + 0.5, { m: ch.root, dur: 0.28, v: drop ? 0.85 : 0.5 });
    if (drop || name === 'outro' || (build && k >= 4)) for (const x of [0, 2]) S.fx('sub', 'sub808', A + x, { m: ch.root - 12 + (ch.root - 12 < 30 ? 12 : 0), dur: 1.95, v: drop ? 1 : 0.7 }); // (the sub: on the root, 36-46 Hz)
  }
  // ── the stabs: the chord in a pushing rhythm, in the drops (quieter, filtered, in the second build)
  if (drop || (name === 'build2' && k >= 4) || (name === 'outro' && k < 4)) {
    for (const x of [0, 0.75, 1.5, 2.5, 3.25]) for (const m of ch.stab) S.fx('stab', 'lead', A + x, { m: m + (big ? 12 : 0) * 0, dur: 0.32, v: drop ? (big ? 0.5 : 0.42) : 0.28, vib: 0 });
  }
  // ── the break: the kick and bass gone, the cellos swelling through the progression, the hook slowed
  if (name === 'break') { for (const m of [ch.root, ch.root + 7, ch.stab[1] - 12]) S.note('pad', A, 3.9, m, 96, false); S.ramp('pad', A, A + 3.9, 50, 115); }
}
// ── devil 1's hook: dark and low in the intro (brightening), up an octave and bright in the drops, slowed in the break, the roaring lead
// taking it in the second drop's second half
for (const r of [0, 1]) fxLine(S, 'hook', 'arp', bar(r * 4), HOOK, { v: 0.6, bright: 1400 + r * 900 });
fxLine(S, 'hook', 'arp', bar(12), HOOK, { v: 0.62, bright: 3000 });
for (const r of [0, 1, 2, 3]) fxLine(S, 'hook', 'arp', bar(16 + r * 4), HOOK, { t: 12, v: 0.72, bright: 5200 });
fxLine(S, 'hook', 'arp', bar(32), HOOK, { scale: 2, v: 0.55, bright: 2200 });
fxLine(S, 'hook', 'arp', bar(44), HOOK, { t: 12, v: 0.6, bright: 4200 });
for (const r of [0, 1, 2, 3]) fxLine(S, 'hook', 'arp', bar(48 + r * 4), HOOK, { t: 12, v: 0.74, bright: 5600, glitch: r === 3 ? 0.2 : 0 });
for (const r of [0, 1]) fxLine(S, 'lead', 'lead', bar(56 + r * 4), HOOK, { v: 0.8, glide: true });
fxLine(S, 'hook', 'arp', bar(64), HOOK, { v: 0.5, bright: 2400 });
// ── the hits: each drop lands on a braam and a sub boom; the break opens on a boom
for (const b of [16, 48]) { S.fx('fx', 'braam', bar(b), { m: E1 + 12, dur: 3, v: 0.9 }); S.fx('fx', 'boom', bar(b), { v: 1 }); }
S.fx('fx', 'boom', bar(32), { v: 0.7 });
// the beat of silence before each drop: everything off for the last beat of the build
for (const b of [15, 47]) S.hush(bar(b) + 3, bar(b) + 4);
}

if (!game) { const S = Score({ bpm: 124, tracks: TRACKS }); S.setup(); body(S, 0); S.render(OUT, 'club-mix', HALL, { lufs: -10 }); console.log(`club-mix: ${END} bars, ${(END * 4 * 60 / 124).toFixed(1)} s`); }
else if (!process.argv.includes('--force-old-dance')) {
  console.log("the game's dance is dev/music/club-0017.py's since 2026-11-28 (no Dirt-Samples): python dev/music/club-0017.py");
} else {
  // the game's dance (js/clubmusic.js): the whole arrangement as a seamless loop (its outro into its intro), at the old dance's -12 LUFS
  // (the room's level is the game's), the mix and its four layers the heat brings in
  loop('club-mix', END, TRACKS, (S, a) => body(S, a), { lufs: -12, wav: 'stems' });
  fs.mkdirSync(GAME, { recursive: true });
  for (const [s, f] of [['', 'dance'], ['-drums', 'dance-drums'], ['-bass', 'dance-bass'], ['-stabs', 'dance-stabs'], ['-hook', 'dance-hook']])
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, `club-mix${s}.wav`), '-c:a', 'flac', path.join(GAME, `${f}.flac`)]);
  console.log('music/club/dance*.flac: the club mix');
}
