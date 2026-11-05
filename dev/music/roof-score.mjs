// ─── Counterstance · the roof's moments (Day 3 00:17, js/roof.js; CS-020) ─────────────────────────────────────────────────────────
// HQ, 2026-10-29 (FB-1146): the roof's four beats, scored the way Hal's fight is, over the fight score that already plays there:
//    fall     the floor gives way and Clyde hangs: the band goes under with the floor; this is what's under it: one sub boom after the
//             floor's own crash (0.36 s in, when the crash's lows have gone), low-passed at 60 Hz, then a heartbeat (lub-dub, slowing) in the dark, ten seconds, for as long as he hangs
//    oath     Vee out cold, her body parrying for him: the band and the ambience gone, only this: the romance variant's resolved cell (E F E
//             B, the devil's tritone made a fifth: the two of them) on the BBC SO celli, the violins joining an octave up in the second half,
//             soft, in a long hall; a seamless 8-bar loop, held until the oath ends (Clyde turns to the three, or they're down)
//    down     Noor down, her drones falling: after the band's tape stop, one low E for two bars, fading as Vee comes round
// (The haul is the fight score's own 'hit', the Counter's drop, on the band's restart.) No voices (the user, 2026-10-15). Each is rendered
// at the loudness it is played at (js/fightmusic.js plays them at gain 1): measured against the band there with dev/music/roof-score.mjs
// --levels (the fight loops' level at the roof's floor, drive).
//
//   node dev/music/roof-score.mjs [fall oath down] [--game]     dev/music/out/roof-*.mp3; --game: music/combat/roof-*.flac
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Score } from './score.mjs';
import { E1, T, HALL } from './devil.mjs';
import { loop, BBC } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/combat');
const want = process.argv.slice(2).filter((a) => !a.startsWith('-')), game = process.argv.includes('--game'), on = (k) => !want.length || want.includes(k);
const wav = (name, src = path.join(OUT, `${name}.mp3`)) => { if (game) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-ar', '48000', '-sample_fmt', 's16', '-c:a', 'flac', path.join(GAME, `${name}.flac`)]); }; // (FLAC: lossless, a third of the WAV, FB-1166)
const LUFS = { fall: -19, oath: -22, down: -24 }; // (the band at the roof's drive sits near -15: the fall under it, the oath a breath, the down a last light)
if (game) fs.mkdirSync(GAME, { recursive: true });

if (on('fall')) {
  const S = Score({ bpm: 124, tracks: { fx: { ...T.fx(), stem: 'fx', eq: [['lp', 60], ['lp', 60]] }, dr: { ...T.dr(), stem: 'drums', eq: [['lp', 220]], gain: -4 } } }); S.setup();
  S.fx('fx', 'boom', 0.75, { v: 1.2 }); // (the drop, after the floor's crash, never over it: break_metal's lows last 0.32 s (dev/lab/report.mjs), so the boom lands at 0.36 s, low-passed twice at 60 Hz, the crash heard alone first and the music falling under its tail)
  let x = 2.25; for (const g of [2.2, 2.3, 2.5, 2.7, 3.0, 3.3, 3.7]) { if (x > 19) break; S.fx('dr', 'kick', x, { v: 0.55 }); S.fx('dr', 'kick', x + 0.55, { v: 0.38 }); x += g; } // (lub-dub, slowing)
  S.render(OUT, 'roof-fall', HALL, { lufs: LUFS.fall }); wav('roof-fall');
}
if (on('oath')) {
  loop('roof-oath', 8, {
    vc: BBC('Celli/Long', { ch: 3, params: { Dynamics: 42 }, rev: 110, gain: 0, stem: 'strings' }),
    vln: BBC('Violins 1/Long', { ch: 1, params: { Dynamics: 36 }, pan: 44, rev: 120, gain: -3, stem: 'strings' }),
  }, (S, a) => {
    S.play('vc', a, 'E3:4 F3:4 E3:4 B3:4 | E3:4 F3:4 E3:4 B2:4', { vel: 80 }); S.ramp('vc', a, a + 16, 60, 96); S.ramp('vc', a + 16, a + 31.5, 96, 62);
    S.play('vln', a + 16, 'E4:4 F4:4 E4:4 B4:4', { vel: 70 }); S.ramp('vln', a + 16, a + 24, 30, 84); S.ramp('vln', a + 24, a + 31.5, 84, 40);
  }, { lufs: LUFS.oath, hall: { ...HALL, rt60: 3.2, wet: 0.34 }, wav: game });
  wav('roof-oath', path.join(OUT, 'roof-oath.wav'));
}
if (on('down')) {
  const S = Score({ bpm: 124, tracks: { low: { ...T.bass(), stem: 'bass', eq: [['lp', 300]] } } }); S.setup();
  S.fx('low', 'reese', 0, { m: E1, dur: 8, v: 0.7 }); S.ramp('low', 0, 8, 110, 0);
  S.render(OUT, 'roof-down', HALL, { lufs: LUFS.down }); wav('roof-down');
}
if (game) for (const f of fs.readdirSync(GAME).filter((f) => f.startsWith('roof-'))) console.log(f, (fs.statSync(path.join(GAME, f)).size / 1e6).toFixed(2), 'MB');
