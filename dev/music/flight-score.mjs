// ─── Counterstance · the flight (Day 3 00:50 to 01:40, js/cycle.js; CS-020) ─────────────────────────────────────────────────────────
// HQ, 2026-10-30: "a rough standalone take first, dev/music only, placed nowhere ... A ride, a pulse that moves, the city going past, and
// room for Vee's asides." The scene (Storyboard.md 00:50): "The cycle, through the quarantined town: barricades, an AI drone repeating
// 'REMAIN INDOORS', taken people standing still in the streets between waves, waiting ... They pass the chapel. Its windows are lit.
// Nothing around it is broken." Vee at the bars, Clyde on the back; the chapel square, the quarantine line at 01:00, the works at 01:40.
// The canon (PROJECT0 §6): cyberpunk, electronic, no voices (the user, 2026-10-15). On the fight score's grid (124 in E), so the game can
// hand over to the fight on a bar line when the taken wake.
//    A  the ride       a motorik pulse: the kick on every beat, hats, the bass in eighths walking the cell and its slither down, a bar
//                      or two a step (E, F, E, Bb, A, Ab, back to E), its filter opening over the eight bars: the road moving under them
//                      (take 2 sat on E: a treadmill, HQ 2026-10-30)
//    B  the city       the devil's arp hook far up and thin (high-passed over the voice band: the lights going past, room to talk)
//    C  the taken      the kick gone, the bass alone and filtered, the celli on E and F together, low: still people at the kerbs
//    D  the chapel     the ride back, and one clean E major held on the violins (its windows lit, nothing broken), the arp over it
// A seamless 32-bar loop (62 s), rendered through score.mjs with the controllers on their own tracks (2026-10-30).
//
// In the game (js/scenemusic.js, 2026-10-30) each section is its own seamless 8-bar loop, played in the ride's order: the chapel's light, the
// taken at the kerbs, the ride, the city (D, C, A, B here); --game renders them at the levels they have in the whole take.
//
//   node dev/music/flight-score.mjs [--game]     dev/music/out/flight.mp3 (and its stems); --game: music/combat/flight-<section>.flac too
'use strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { HOOK, E1, T, fxLine } from './devil.mjs';
import { loop, BBC } from './title-variants.mjs';

const bar = (n) => n * 4;
const TRACKS = () => ({
  dr: { ...T.dr(), gain: -9 },
  bass: { ...T.bass(), eq: [['lp', 700]], gain: -2 }, // (take 1: the pulse owned 1-2 kHz, Vee's range)
  arp: { ...T.hook({ gain: 1, rev: 90 }), stem: 'lead', eq: [['hp', 2200], ['lp', 7000]] },
  vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 40 }, pan: 70, rev: 90, gain: 6 }),
  vln: BBC('Violins 1/Long', { ch: 1, params: { Dynamics: 44 }, pan: 50, rev: 100, gain: 4 }),
});
// one section's eight bars from `at` (i: 0 A the ride, 1 B the city, 2 C the taken, 3 D the chapel)
function part(S, at, i) {
  const quiet = i === 2;
  // the pulse: eighths on E, every other bar pushed up to F on its last two (the devil's semitone, leaning forward); filtered in C
  const WALK = [0, 0, 1, 0, 6, 6, 5, 4]; // (A's roots against E, a bar each: E E F E Bb Bb A Ab)
  for (let b = 0; b < 8; b++) for (let k = 0; k < 8; k++) { const t = at + bar(b) + k * 0.5, push = i > 0 && b % 2 === 1 && k >= 6;
    const m = E1 + 12 + (i === 0 ? WALK[b] : push ? 1 : 0), open = i === 0 ? 0.35 + 0.65 * (b * 8 + k) / 63 : 1;
    S.fx('bass', 'pulse', t, { m, dur: 0.42, open, v: quiet ? 0.45 : (k % 2 ? 0.6 : 0.8) }); }
  // the motor: the kick on every beat, the hats between, a soft clap on 2 and 4 from B; gone in C but for the hats, far
  for (let b = 0; b < 8; b++) { const t = at + bar(b);
    for (let x = 0; x < 4; x++) { if (!quiet) S.fx('dr', 'kick', t + x, { v: 0.7, click: 0.3 });
      S.fx('dr', 'hat', t + x + 0.5, { v: quiet ? 0.18 : 0.38, decay: 0.04 }); if (!quiet) S.fx('dr', 'hat', t + x + 0.25, { v: 0.16 }), S.fx('dr', 'hat', t + x + 0.75, { v: 0.16 }); }
    if (i > 0 && !quiet) for (const x of [1, 3]) S.fx('dr', 'clap', t + x, { v: 0.45 }); }
  // the city: the hook two octaves up, thin, twice through B and twice through D
  if (i === 1 || i === 3) for (const s of [at, at + bar(4)]) fxLine(S, 'arp', 'arp', s, HOOK, { t: 24, v: 0.5, bright: 5200 });
  // the taken: the celli on E and F at once, low, swelling and gone
  if (i === 2) { S.note('vc', at, 30, 40, 70); S.note('vc', at + 2, 28, 41, 64); S.ramp('vc', at, at + bar(3), 10, 80); S.ramp('vc', at + bar(5), at + bar(8) - 0.5, 80, 0); }
  // the chapel: E major, the violins, held through D
  if (i === 3) { for (const m of [64, 68, 71]) S.note('vln', at, 31, m, 66); S.ramp('vln', at, at + bar(2), 10, 90); S.ramp('vln', at + bar(6), at + bar(8) - 0.5, 90, 20); }
}
loop('flight', 32, TRACKS(), (S, a) => { for (let i = 0; i < 4; i++) part(S, a + bar(8 * i), i); }, { lufs: -16 });
// the game's loops, each at its level in the whole take (take 3, look.py: the ride -16.5, the city -16.2, the taken -20.0, the chapel -16.1 RMS)
if (process.argv.includes('--game')) {
  const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out'), GAME = path.join(OUT, '../../../music/combat');
  [['ride', -16.4], ['city', -16.1], ['taken', -19.9], ['light', -16.0]].forEach(([k, lufs], i) => {
    loop(`flight-${k}`, 8, TRACKS(), (S, a) => part(S, a, i), { lufs, wav: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, `flight-${k}.wav`), '-ar', '48000', '-sample_fmt', 's16', '-c:a', 'flac', path.join(GAME, `flight-${k}.flac`)]); });
}
