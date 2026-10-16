// ─── Counterstance · the combat score: devil 1's DNA as layers the fight plays (CS-020) ─────────────────────────
// The user, 2026-10-16: "now lets try the combat music work and have some fun with it in playground"; the vision (FB-759, FB-871): "the
// music for battle to incredibly dynamic and switch around on per moment basis, good enough to pass evrery battle for a music video".
// One score, rendered as aligned 8-bar loops at 124 in E (each layer a stem, one gain for all so their balance holds) and a few
// one-shots; js/fightmusic.js plays them, the layers by the fight's heat on the music's bar lines, the one-shots on the player's frame.
//    bed     the idle feel (the user: devil-idle "much more appropriate"): the hook at half speed, dark; the cell held low
//    pulse   the kick on four, open hats
//    drive   the cell as a driving bass a bar each, claps on 2 and 4, sixteenth hats
//    hook    devil 1's arp hook an octave up, bright
//    stabs   devil 1's drop stabs (choir), an anvil and a brake drum every other bar's off-beat (the parry's steel)
//    lead    the roaring lead, gliding, the hook's second half
//    one-shots: stab (a parry's return), hit (a Counter's release: the drop), end (a wave cleared: devil 1's last chord), rise (unused yet)
//
//   node dev/music/combat-score.mjs        music/combat/<layer>.wav, music/combat/<one-shot>.wav (localhost; never deployed)
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score } from './score.mjs';
import { HOOK, E1, T, fxLine, stabs, KIT, bassCell, HALL } from './devil.mjs';
import { loop } from './title-variants.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/combat');
const bar = (n) => n * 4, L = 8;
fs.mkdirSync(GAME, { recursive: true });

loop('combat', L, {
  dr: { ...T.dr(), stem: 'pulse' },
  dr2: { ...T.dr(), stem: 'drive', gain: -8 },
  bass: { ...T.bass(), stem: 'drive' },
  low: { ...T.bass(), stem: 'bed', eq: [['lp', 900]], gain: -3 },
  bedarp: { ...T.hook({ gain: -1, rev: 100 }), stem: 'bed', inserts: [{ type: 'filter', mode: 'low', freq: 1400, q: 0.7 }] },
  hook: { ...T.hook(), stem: 'hook' },
  lead: { ...T.hook({ gain: -7 }), stem: 'lead' },
  choir: { ...T.choir({ gain: 4 }), stem: 'stabs' },
  perc: { ...T.perc(), stem: 'stabs' },
}, (S, a) => {
  S.fx('low', 'reese', a, { m: E1, dur: 15.5, v: 0.55 }); S.fx('low', 'reese', a + bar(4), { m: E1 + 1, dur: 7.5, v: 0.55 }); S.fx('low', 'reese', a + bar(6), { m: E1 + 6, dur: 7.5, v: 0.5 });
  fxLine(S, 'bedarp', 'arp', a, HOOK, { scale: 2, v: 0.5, bright: 1800 });
  for (let b = 0; b < L; b++) {
    KIT.four(S, a + bar(b), { clap: false });
    for (const x of [1, 3]) S.fx('dr2', 'clap', a + bar(b) + x, { v: 0.85 });
    for (let k = 0; k < 16; k++) S.fx('dr2', 'hat', a + bar(b) + k / 4 + 0.125, { v: 0.14, decay: 0.03 });
    bassCell(S, a + bar(b), { wobble: b >= 4 ? 3 : 0 });
    if (b % 2) { S.note('perc', a + bar(b) + 3.5, 2, 67, 118, false); S.note('perc', a + bar(b) + 3.5, 2, 68, 100, false); }
  }
  for (const r of [0, 1]) { fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { t: 12, v: 0.72, bright: 4600 }); stabs(S, 'choir', a + bar(r * 4), [0, 0.75, 2, 3.5, 6, 6.75, 10, 14]);
    fxLine(S, 'lead', 'lead', a + bar(r * 4), HOOK, { v: 0.8, glide: true }); }
}, { lufs: -14, wav: 'stems' });
for (const st of ['bed', 'pulse', 'drive', 'hook', 'stabs', 'lead']) fs.copyFileSync(path.join(OUT, `combat-${st}.wav`), path.join(GAME, `${st}.wav`));

// the one-shots, at the layers' level (rendered alone, each normalized: js/fightmusic.js sets their gains)
function shot(name, tracks, body, lufs) {
  const S = Score({ bpm: 124, tracks }); S.setup(); body(S); S.render(OUT, `combat-${name}`, HALL, { lufs });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, `combat-${name}.mp3`), '-c:a', 'pcm_s16le', '-ar', '48000', path.join(GAME, `${name}.wav`)]);
}
shot('stab', { choir: T.choir({ gain: 4 }), perc: T.perc() }, (S) => { S.voiced('choir', 0, ['Em'], { lo: 55, hi: 72, vel: 118, beats: 0.6 }); S.note('perc', 0, 2, 67, 120, false); }, -16);
shot('hit', { fx: T.fx(), perc: T.perc(), choir: T.choir({ gain: 4 }), bass: T.bass() }, (S) => {
  S.fx('fx', 'boom', 0, { v: 1.3 }); S.note('perc', 0, 3, 49, 127, false); S.voiced('choir', 0, ['Em'], { lo: 52, hi: 76, vel: 124, beats: 1.5 }); S.fx('bass', 'reese', 0, { m: E1, dur: 2, v: 1 });
}, -12);
shot('end', { choir: T.choir({ gain: 2 }), bass: T.bass(), dr: T.dr() }, (S) => {  // devil 1's outro: the kick, then the choir on Bb, and nothing
  S.fx('dr', 'kick', 0, { v: 1 }); S.voiced('choir', 0, ['Bb'], { lo: 46, hi: 70, vel: 118, beats: 6 }); S.fx('bass', 'reese', 0, { m: E1 + 6, dur: 6, v: 0.9 });
}, -16);
shot('rise', { fx: T.fx() }, (S) => S.fx('fx', 'riser', 0, { dur: 8, m: 40, v: 0.8 }), -18);
for (const f of fs.readdirSync(GAME)) console.log(f, (fs.statSync(path.join(GAME, f)).size / 1e6).toFixed(1), 'MB');
