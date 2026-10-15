#!/usr/bin/env node
// Dev-only: a pose or a clip in words and numbers (CS-194). The first thing to run before and after touching any animation:
// what the body does in body terms, the timing in 60 fps frames, the blade's speed and path, and the craft checks. No browser,
// about 0.1 s. (dev/tools/pose-lib.mjs says why; docs/RESEARCH.md "Principles, and how to measure them" says what the checks mean.)
//   node dev/tools/pose-read.mjs slash1              every key in body terms, the motion, the checks (~1k tokens)
//   node dev/tools/pose-read.mjs slash1 --brief      the keys' timing and the checks only (~150 tokens)
//   node dev/tools/pose-read.mjs slash1 --build clyde   on another body (default: the one that plays it)
//   node dev/tools/pose-read.mjs --attacks           every attack, one line each: the checks that fail
//   node dev/tools/pose-read.mjs --list              every clip and pose, and the body it plays on
//   ... --limits                                     any of these with the rig's limits on (soft reach, fold floor: Try options → the limbs' limits)
//   node dev/tools/pose-read.mjs --lint              the body's checks over every clip (folds, a blade doubling back, balance, sliding feet:
//                                                    CS-238 step 2), one line per rule with the clips that fail it
// The picture of the same clip: node dev/tools/pose-sheet.mjs slash1
import { R, clipInfo, readout, analyse } from './pose-lib.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
if (args.includes('--limits') && R.RIG) R.RIG.limits = true; // (the rig's limits on, rig.js RIG: the soft reach and the fold floor, CS-238 step 5)
const name = args.find((a, i) => !a.startsWith('--') && (i === 0 || !['--build'].includes(args[i - 1])));
if (args.includes('--list')) {
  const rows = Object.entries(R.A).filter(([, c]) => c && c.keys).map(([k, c]) => `${k} (${c.dur.toFixed(2)} s, ${R.buildFor(k)})`);
  const poses = Object.entries(R.A).filter(([, c]) => c && !c.keys && typeof c.rR === 'number').map(([k]) => k);
  console.log(`clips (${rows.length}): ${rows.join(', ')}\nposes (${poses.length}): ${poses.join(', ')}`);
} else if (args.includes('--lint')) {
  const by = {};
  for (const [k, c] of Object.entries(R.A)) { if (!c || !c.dur) continue; for (const x of analyse(clipInfo(k)).checks) if (!x.ok && ['fold', 'retrace', 'balance', 'feet'].includes(x.rule)) (by[x.rule] ||= []).push(k + (x.rule === 'feet' ? ' ' + x.text.match(/slides (\d+)/)[1] + ' cm' : x.rule === 'fold' ? ' (' + x.text.match(/^[^(]*/)[0].trim() + ')' : '')); }
  const say = { fold: 'a joint closed past what a body can', retrace: 'the tip doubles back on its path between keys', balance: 'the weight outside the feet at a key', feet: 'a foot moves on the ground without lifting' };
  for (const r of ['fold', 'retrace', 'balance', 'feet']) console.log(`${r} (${say[r]}): ${by[r] ? by[r].length + ': ' + by[r].join(', ') : 'none'}`);
} else if (args.includes('--attacks')) {
  const seen = new Set();
  for (const [k, a] of Object.entries(R.ATTACKS)) {
    if (!a || !a.clip || seen.has(a.clip) || !R.A[a.clip]) continue; seen.add(a.clip);
    const info = clipInfo(a.clip), bad = analyse(info).checks.filter((c) => !c.ok);
    console.log(`${k} (${a.clip}): ${bad.length ? bad.map((c) => `${c.rule}: ${c.text}`).join(' | ') : 'clean'}`);
  }
} else if (name) console.log(readout(clipInfo(name, opt('--build')), { brief: args.includes('--brief') }));
else { console.error('usage: node dev/tools/pose-read.mjs <clip> [--brief] [--build vee|clyde|player] · --attacks · --list'); process.exit(2); }
