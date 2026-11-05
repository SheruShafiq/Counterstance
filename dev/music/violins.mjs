// ─── Counterstance · which violin? one melody, seven ways ───────────────────
// The user, 2026-10-15, on the eight sketches: "the violin ruins it" (sketches 5–8), "that specific violin sound. It's so
// bad", "Stereotypical violin again"; "I feel like we heavily misunderstand the kinda violin I like". Every string moment
// they loved was a section, often played hard: devil 9's violins in octaves ("1:35 strings introduction is SO GOOD"),
// devil 5's running violins, sketch 2's hammered cellos and basses ("THAT's the heavy strings"). The hated one is VSCO's
// solo violin. So: sketch 6's hymn, the same notes, seven ways, about 7 s each, at the same loudness, for the user to pick.
//
//   node dev/music/violins.mjs        dev/music/out/violins.mp3 (+ .txt: where each starts)
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import { Score } from './score.mjs';

const OUT = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/, "")), 'out');
const HYMN = 'E5:2 F#5:1 G5:1 | B5:2 A5:2 | G5:1 F#5:1 E5:1 D#5:1 | E5:4';   // 16 beats; 6.9 s at 140
const V = (f, o = {}) => ({ ch: 3, sfz: f, vol: 120, gain: 0, pan: 64, rev: 70, stem: 'all', eq: [['lp', 9000]], ...o });
const WAYS = [
  ['A', 'solo violin (the one in the sketches)', { a: V('SViolinVib.sfz') }, (S, a) => S.play('a', a, HYMN, { vel: 100 })],
  ['B', 'violin section, held (devil 9)', { b: V('ViolinEnsSusVib.sfz') }, (S, a) => S.play('b', a, HYMN, { vel: 110 })],
  ['C', 'violin section, short and hammered (spiccato: devil 5, sketch 7)', { c: V('ViolinEnsSpic.sfz') },
    (S, a) => { let b = a; for (const n of HYMN.split(/\s+/).filter((x) => x && x !== '|')) { const [p, d] = n.split(':'); for (let k = 0; k < +d * 2; k++) S.play('c', b + k * 0.5, `${p}:0.5`, { vel: k ? 96 : 120 }); b += +d; } }],
  ['D', 'violins and violas an octave apart, every note struck hard (marcato)', { d1: V('ViolinEnsSusVib.sfz'), d2: V('ViolaEnsSusVib.sfz') },
    (S, a) => { S.play('d1', a, HYMN, { vel: 127, legato: 0.8 }); S.play('d2', a, HYMN, { t: -12, vel: 127, legato: 0.8 }); }],
  ['E', 'violins with cellos two octaves below: the heavy octave (devil 9\'s climax)', { e1: V('ViolinEnsSusVib.sfz'), e2: V('CelloEnsSusVib.sfz', { gain: 4 }) },
    (S, a) => { S.play('e1', a, HYMN, { vel: 120 }); S.play('e2', a, HYMN, { t: -24, vel: 124 }); }],
  ['F', 'violin section, trembling (tremolo: tense, horror)', { f: V('ViolinEnsTrem.sfz') }, (S, a) => S.play('f', a, HYMN, { vel: 110 })],
  ['G', 'violas and cellos only, an octave apart: darker, lower', { g1: V('ViolaEnsSusVib.sfz'), g2: V('CelloEnsSusVib.sfz', { gain: 4 }) },
    (S, a) => { S.play('g1', a, HYMN, { t: -12, vel: 120 }); S.play('g2', a, HYMN, { t: -24, vel: 120 }); }],
];
// render each way alone, level it, and join them: equal loudness so the sound is what's judged
const parts = [];
for (const [id, label, tracks, write] of WAYS) {
  const S = Score({ bpm: 140, tracks }); S.setup(); write(S, 0); S.render(path.join(OUT, '.violins'), `way-${id}`, { rt60: 2.2, wet: 0.24 });
  parts.push([id, label, path.join(OUT, '.violins', `way-${id}.mp3`)]);
}
let t = 0; const list = [], files = [];
for (const [id, label, f] of parts) { list.push(`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}  ${id}  ${label}`); files.push(f); t += 8.5; }
const { execFileSync } = await import('node:child_process');
const filter = files.map((_, i) => `[${i}:a]apad=whole_dur=8.5,atrim=0:8.5[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `concat=n=${files.length}:v=0:a=1[o]`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', filter, '-map', '[o]', '-c:a', 'libmp3lame', '-q:a', '2', path.join(OUT, 'violins.mp3')]);
fs.writeFileSync(path.join(OUT, 'violins.txt'), list.join('\n') + '\n'); console.log(list.join('\n'));
