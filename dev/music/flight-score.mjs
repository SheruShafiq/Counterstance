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
//   node dev/music/flight-score.mjs     dev/music/out/flight.mp3 (and its stems)
'use strict';
import { HOOK, E1, T, fxLine } from './devil.mjs';
import { loop, BBC } from './title-variants.mjs';

const bar = (n) => n * 4;
loop('flight', 32, {
  dr: { ...T.dr(), gain: -9 },
  bass: { ...T.bass(), eq: [['lp', 700]], gain: -2 }, // (take 1: the pulse owned 1-2 kHz, Vee's range)
  arp: { ...T.hook({ gain: 1, rev: 90 }), stem: 'lead', eq: [['hp', 2200], ['lp', 7000]] },
  vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 40 }, pan: 70, rev: 90, gain: 6 }),
  vln: BBC('Violins 1/Long', { ch: 1, params: { Dynamics: 44 }, pan: 50, rev: 100, gain: 4 }),
}, (S, a) => {
  const A = a, B = a + bar(8), C = a + bar(16), D = a + bar(24);
  // the pulse: eighths on E, every other bar pushed up to F on its last two (the devil's semitone, leaning forward); filtered in C
  const WALK = [0, 0, 1, 0, 6, 6, 5, 4]; // (A's roots against E, a bar each: E E F E Bb Bb A Ab)
  for (let b = 0; b < 32; b++) for (let k = 0; k < 8; k++) { const at = a + bar(b) + k * 0.5, push = b >= 8 && b % 2 === 1 && k >= 6;
    const m = E1 + 12 + (b < 8 ? WALK[b] : push ? 1 : 0), open = b < 8 ? 0.35 + 0.65 * (b * 8 + k) / 63 : 1;
    S.fx('bass', 'pulse', at, { m, dur: 0.42, open, v: b >= 16 && b < 24 ? 0.45 : (k % 2 ? 0.6 : 0.8) }); }
  // the motor: the kick on every beat, the hats between, a soft clap on 2 and 4 from B; gone in C but for the hats, far
  for (let b = 0; b < 32; b++) { const at = a + bar(b), quiet = b >= 16 && b < 24;
    for (let x = 0; x < 4; x++) { if (!quiet) S.fx('dr', 'kick', at + x, { v: 0.7, click: 0.3 });
      S.fx('dr', 'hat', at + x + 0.5, { v: quiet ? 0.18 : 0.38, decay: 0.04 }); if (!quiet) S.fx('dr', 'hat', at + x + 0.25, { v: 0.16 }), S.fx('dr', 'hat', at + x + 0.75, { v: 0.16 }); }
    if (b >= 8 && !quiet) for (const x of [1, 3]) S.fx('dr', 'clap', at + x, { v: 0.45 }); }
  // the city: the hook two octaves up, thin, twice through B and twice through D
  for (const s of [B, B + bar(4), D, D + bar(4)]) fxLine(S, 'arp', 'arp', s, HOOK, { t: 24, v: 0.5, bright: 5200 });
  // the taken: the celli on E and F at once, low, swelling and gone
  S.note('vc', C, 30, 40, 70); S.note('vc', C + 2, 28, 41, 64); S.ramp('vc', C, C + bar(3), 10, 80); S.ramp('vc', C + bar(5), C + bar(8) - 0.5, 80, 0);
  // the chapel: E major, the violins, held through D
  for (const m of [64, 68, 71]) S.note('vln', D, 31, m, 66); S.ramp('vln', D, D + bar(2), 10, 90); S.ramp('vln', D + bar(6), D + bar(8) - 0.5, 90, 20);
}, { lufs: -16 });
