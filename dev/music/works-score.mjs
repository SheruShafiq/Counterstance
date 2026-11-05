// ─── Counterstance · the outer works (Day 3 01:40, Chapter 4 "Inside the Heart"; CS-020) ─────────────────────────────────────────
// HQ, 2026-10-30: the next score, "from the world and the canon, the way you wrote the roof's", a rough standalone take first, placed
// nowhere. The place (Storyboard.md): "Service tunnels in the reactor's outer shielding: warm, humming, the Heart's light through the
// gaps. They grew up down here." The first quiet after the roof's climax; two stops on the walk, the scorch mark ("Your first cut") and
// the seam ("It used to be a joke"). The canon (PROJECT0 §6): lo-fi for downtime; electronic, never chimes; no voices (the user,
// 2026-10-15). So: downtime, warmth, childhood, and the one line that turns it.
//    the hum      the reactor under everything: the drone on E1, warm partials beating slowly (the Heart, alive and close)
//    the keys     a Rhodes (jRhodes3c), lo-fi's own voice, for the chords: warm major sevenths (E, C#m7, A, B), the only warm harmony in
//                 the score so far; the Salamander, dusty (low-passed), picks out the romance's resolved cell E F E B as two kids would,
//                 one note at a time, in half time
//    the beat     lo-fi half time, soft: a muffled kick, a brushed snare, swung hats; the 124 grid kept (62 felt), so the game can
//                 move between it and the fight score on a bar line
//    the turn     the loop's last two bars: the cell's B falls to Bb (the devil's tritone back, E F E Bb), the chord under it Bb,
//                 the beat dropping out; "It used to be a joke." Then the loop comes round warm again, as memory does
// A seamless 16-bar loop (31 s) at -20 LUFS, a bed under the talk, not over it.
//
//   node dev/music/works-score.mjs [--game]     dev/music/out/works.mp3 (and its stems); --game: music/combat/works.flac (js/scenemusic.js)
'use strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { E1, T, HALL } from './devil.mjs';
import { loop, BBC, PIANO } from './title-variants.mjs';

const bar = (n) => n * 4;
// the voicings by hand, the E on top held through all four (the Heart's pedal), G# under it in three (take 3: the voicer drifted up
// in the second half and the Rhodes swelled 12 dB there)
const CH = [[[56, 59, 63, 64], 40], [[56, 59, 61, 64], 37], [[56, 57, 61, 64], 33], [[54, 59, 63, 66], 35]], TURN = [[53, 58, 62, 65], 34];
loop('works', 16, {
  hum: { ...T.fx(), stem: 'fx', eq: [['lp', 900]], gain: -20 },
  // (the hum and the beat a bed, the keys the voice: takes 1-5 boosted the keys against the cello's CC11 reaching them, score.mjs's fix 2026-10-30)
  piano: PIANO({ eq: [['lp', 3200], ['hp', 90]], rev: 60, gain: 14 }),
  rh: { ch: 1, sfz: 'jrhodes3c/jRhodes3c-looped-flac-sfz/_jRhodes-stereo-looped.sfz', vol: 118, pan: 64, rev: 50, stem: 'keys', eq: [['lp', 4000]], gain: -2 },
  vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 38 }, pan: 76, rev: 90, gain: 2 }),
  dr: { ...T.dr(), eq: [['lp', 5200]], gain: -18, rev: 30 },
}, (S, a) => {
  S.fx('hum', 'drone', a, { m: E1, dur: bar(16) + 6, v: 0.7, fade_in: 0.01, fade_out: 6 });
  // the chords: one per two bars, twice; the last two bars the turn (Bb)
  const keys = (at, [ns, root], v) => { S.note('rh', at, 7.5, root, v + 6); // (the root at E2-A1: the Rhodes starts at A1, and an octave lower played nothing, take 4)
    ns.forEach((m, j) => S.note('rh', at + 0.5 + j * 0.06, 7, m, v - j * 3)); }; // (rolled, a hand's spread)
  for (let r = 0; r < 2; r++) CH.forEach((c, i) => { if (!(r === 1 && i === 3)) keys(a + bar(r * 8 + i * 2), c, 64); });
  keys(a + bar(14), TURN, 58);
  // the cell, picked out: the first time plainly, the second an octave up, the last time turned (Bb)
  S.play('piano', a + bar(1), 'E5:2 F5:2 E5:2 B5:6', { vel: 82 });
  S.play('piano', a + bar(5), 'E6:2 F6:2 E6:2 B5:4 A5:2', { vel: 72 });
  S.play('piano', a + bar(9), 'E5:2 F5:2 E5:2 B5:6', { vel: 80 });
  S.play('piano', a + bar(13), 'E5:2 F5:2 E5:3 Bb4:7', { vel: 76 });
  // the cello: under the second half only, the root held, the last note the tritone
  S.play('vc', a + bar(8), 'E3:8 C#3:8 A2:8 Bb2:8', { vel: 70 }); S.ramp('vc', a + bar(8), a + bar(10), 20, 70); S.ramp('vc', a + bar(14), a + bar(16) - 0.5, 70, 30);
  // the beat: half time (kick on 1, snare on 3), swung hats, gone for the turn
  for (let b = 0; b < 14; b++) { const at = a + bar(b);
    S.fx('dr', 'kick', at, { v: 0.5, click: 0.15 }); if (b % 2) S.fx('dr', 'kick', at + 2.5, { v: 0.32, click: 0.1 });
    S.fx('dr', 'snare', at + 2, { v: 0.28 });
    for (let k = 0; k < 8; k++) S.fx('dr', 'hat', at + k * 0.5 + (k % 2 ? 0.16 : 0), { v: k % 2 ? 0.22 : 0.32, decay: 0.03 }); }
}, { lufs: -20, hall: { ...HALL, rt60: 2.6, wet: 0.3 }, wav: process.argv.includes('--game') });
if (process.argv.includes('--game')) { const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'works.wav'), '-ar', '48000', '-sample_fmt', 's16', '-c:a', 'flac', path.join(OUT, '../../../music/combat/works.flac')]); }
