// ─── Counterstance · Chapter 7, the Oath, to the silence (CS-020, CS-030) ───────────────────────────────────────────────────────────
// The storyboard: "She begins walking, into nothingness, her weapon trailing behind her, as their memories overflow, tears running down
// endlessly, smiling and furious ... Silent, she takes her stance. A burst of energy releases from her, and she stays in stance, charging,
// endlessly ... He calls the town ... Then dark ... It's Clyde. His lifeless body, keeping their oath ... And then silence."
// One 16-bar loop on the fight score's grid (124 BPM, in E), split into what each beat needs (js/storymusic.js mixes them from Chapter7's
// phases); the oath itself is the roof's (music/combat/roof-oath.flac, the romance's cell E F E B on BBC SO celli and violins: the motif the
// oath had when it worked the first time, back now), and the turn is the club's own drop (music/club/drop.flac: 00:17 again).
//    box      the walk's memory: the club's chorus (devil 1's hook) at half speed on a music box, alone, in tune: "smiling"
//    pulse    the walk's legs: the club's gallop slowed to a heartbeat, the pedal on E
//    fury     "and furious": the doom on E with F under it and the hook doubled out of tune below the box, low; it grows as she nears the door
//    charge   her stance: tremolo celli and violas on E, F and B held, the sub under them; the game raises it with the time she holds
//    band     the town come for her: the club's song at full speed gone wrong, the gallop and the doom every bar, the snare's backbeat
//   node dev/music/oath-score.mjs [--game]   → dev/music/out/oath*.mp3; --game: music/combat/oath-*.flac
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { HOOK, E1, T, fxLine } from './devil.mjs';
import { loop } from './title-variants.mjs';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, '')), OUT = path.join(HERE, 'out'), GAME = path.join(HERE, '../../music/combat');
const SLOW = HOOK.replace(/:([\d.]+)/g, (_, d) => ':' + d * 2); // (the hook at half speed: S.play has no scale)
const bar = (n) => n * 4, L = 16, game = process.argv.includes('--game');
const flac = (src, name) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-ar', '48000', '-sample_fmt', 's16', '-c:a', 'flac', path.join(GAME, `${name}.flac`)]);
if (game) fs.mkdirSync(GAME, { recursive: true });

function gallop(S, a, { v = 1, half = false, tr = 'dr', bass = 'gal', m = E1 + 12 } = {}) {
  for (let x = 0; x < 4; x += half ? 2 : 1) { S.fx(tr, 'kick', a + x, { v }); for (const o of half ? [1, 1.5] : [0.5, 0.75]) S.fx(bass, 'pulse', a + x + o, { m, dur: 0.18, v: 0.75 * v }); }
}

loop('oath', L, {
  box: { ch: 6, prog: 10, vol: 104, pan: 60, rev: 110, stem: 'box', eq: [['hp', 400]], gain: 22 },
  pdr: { ...T.dr(), stem: 'pulse', eq: [['lp', 700]], gain: -9 }, pgal: { fx: true, vol: 112, pan: 64, rev: 30, stem: 'pulse', eq: [['lp', 420]] }, pbass: { ...T.bass(), stem: 'pulse', eq: [['lp', 500]] },
  doom: { fx: true, vol: 110, pan: 64, rev: 60, stem: 'fury', gain: -8, eq: [['lp', 1100]] },
  sour: { ...T.hook({ gain: -2, rev: 110, pan: 40 }), stem: 'fury', inserts: [{ type: 'filter', mode: 'low', freq: 1300, q: 0.8 }] },
  vc: { ...T.sfz('CelloEnsTrem.sfz', { gain: 3, rev: 90, ch: 7 }), stem: 'charge' }, va: { ...T.sfz('ViolaEnsTrem.sfz', { gain: 0, rev: 100, ch: 8, pan: 44 }), stem: 'charge' },
  cfx: { ...T.fx(), stem: 'charge' },
  dr: { ...T.dr(), stem: 'band' }, gal: { fx: true, vol: 112, pan: 64, rev: 6, stem: 'band', eq: [['lp', 1600]] }, bass: { ...T.bass(), stem: 'band' },
  bdoom: { fx: true, vol: 110, pan: 64, rev: 40, stem: 'band', gain: -6, eq: [['lp', 1800]] },
  hook: { ...T.hook({ gain: 0 }), stem: 'band' }, hsour: { ...T.hook({ gain: -4, pan: 36 }), stem: 'band' },
}, (S, a) => {
  // the box: the chorus at half speed, twice (32 beats a pass)
  for (const r of [0, 1]) S.play('box', a + bar(r * 8), SLOW, { t: 12, vel: r ? 74 : 80 });
  for (let b = 0; b < L; b++) { const A = a + bar(b);
    // pulse: the heartbeat and the pedal
    gallop(S, A, { half: true, v: 0.7, tr: 'pdr', bass: 'pgal' }); S.fx('pbass', 'reese', A, { m: E1, dur: 3.9, v: 0.65, wobble: 0.3 });
    // band: the club's song at full speed gone wrong
    gallop(S, A); S.fx('bass', 'reese', A, { m: E1, dur: 2.95, v: 0.95 }); S.fx('bass', 'reese', A + 3, { m: E1 + 1, dur: 0.95, v: 0.95 });
    S.fx('bdoom', 'doom', A, { m: b % 4 === 3 ? E1 + 1 : E1, dur: 0.9, v: 0.9 }); for (const x of [1, 3]) S.fx('dr', 'snare', A + x, { v: 0.85 });
    for (let k = 0; k < 8; k++) S.fx('dr', 'hat', A + k * 0.5, { v: k % 2 ? 0.2 : 0.32, decay: 0.03 });
  }
  for (let r = 0; r < 4; r++) { fxLine(S, 'hook', 'arp', a + bar(r * 4), HOOK, { v: 0.7, bright: 3000, glitch: r % 2 ? 0.3 : 0.1 }); fxLine(S, 'hsour', 'arp', a + bar(r * 4), HOOK, { t: 0.3, v: 0.55, bright: 2400 }); }
  // fury: the doom on E grinding against F every other bar, the hook doubled out of tune at half speed, an octave under the box
  for (let b = 0; b < L; b += 2) { S.fx('doom', 'doom', a + bar(b), { m: E1, dur: 3.5, v: 0.85, open: true }); S.fx('doom', 'doom', a + bar(b) + 0.03, { m: E1 + 1, dur: 3.5, v: 0.6, open: true }); }
  for (const r of [0, 1]) fxLine(S, 'sour', 'arp', a + bar(r * 8), HOOK, { scale: 2, t: -0.35, v: 0.55, bright: 1500 });
  // charge: E, F and B held in tremolo across the loop, the sub under them (a loop that never arrives: its level is the game's)
  for (let b = 0; b < L; b += 4) { for (const m of [40, 41]) S.note('vc', a + bar(b), 15.9, m, 104, false); for (const m of [52, 53, 59]) S.note('va', a + bar(b), 15.9, m, 96, false); }
  S.fx('cfx', 'drone', a, { m: E1, dur: 63.5, v: 0.8, fade_in: 0.5, fade_out: 0.5 });
}, { lufs: -12, wav: game ? 'stems' : false });
if (game) { for (const s of ['box', 'pulse', 'fury', 'charge', 'band']) flac(path.join(OUT, `oath-${s}.wav`), `oath-${s}`);
  for (const f of fs.readdirSync(GAME).filter((f) => f.startsWith('oath-'))) console.log('music/combat/' + f, (fs.statSync(path.join(GAME, f)).size / 1e6).toFixed(2), 'MB'); }
