// A shared file's own lines only: HEAD's version plus just the working tree's hunks that start inside the given line ranges (of the
// working tree's file), never another session's hunks in the same file.
//   node dev/tools/own-hunks.mjs <path> <from-to>[,<from-to>...] [--out <file>] [--stage]
// --out writes that file (a capture served from it, dev/tools/vee-brake.mjs MINEDIR); --stage puts it in the index as <path> (then a plain
// `git commit` carries your lines and leaves theirs in the working tree). Prints the hunks it took and the ones it left.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
const [file, spans] = argv; if (!file || !spans) { console.log('usage: own-hunks.mjs <path> <from-to>[,...] [--out f] [--stage]'); process.exit(1); }
const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel']).toString().trim(), rel = path.relative(ROOT, path.resolve(file)).split(path.sep).join('/');
const R = spans.split(',').map((s) => s.split('-').map(Number));
const head = execFileSync('git', ['show', `HEAD:${rel}`], { cwd: ROOT, maxBuffer: 5e7 }).toString().split('\n');
const diff = execFileSync('git', ['diff', '-U0', 'HEAD', '--', rel], { cwd: ROOT, maxBuffer: 5e7 }).toString().split('\n');
const hunks = []; let h = null;
for (const l of diff) { const m = l.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/); if (m) { h = { os: +m[1], ol: m[2] == null ? 1 : +m[2], ns: +m[3], nl: m[4] == null ? 1 : +m[4], add: [] }; hunks.push(h); continue; }
  if (h && l.startsWith('+') && !l.startsWith('+++')) h.add.push(l.slice(1)); }
const mine = (q) => R.some(([a, b]) => q.ns <= b && q.ns + Math.max(1, q.nl) - 1 >= a);
const out = []; let at = 0; // (at: HEAD lines copied so far)
for (const q of hunks) { const take = mine(q); console.log(take ? 'take ' : 'leave', `-${q.os},${q.ol} +${q.ns},${q.nl}`); if (!take) continue;
  const start = q.ol === 0 ? q.os : q.os - 1; while (at < start) out.push(head[at++]); at += q.ol; out.push(...q.add); }
while (at < head.length) out.push(head[at++]);
const text = out.join('\n');
if (opt('--out')) { fs.mkdirSync(path.dirname(path.resolve(opt('--out'))), { recursive: true }); fs.writeFileSync(opt('--out'), text); console.log('wrote', opt('--out')); }
if (argv.includes('--stage')) { const tmp = path.join(ROOT, '.git', 'own-hunks.tmp'); fs.writeFileSync(tmp, text); const sha = execFileSync('git', ['hash-object', '-w', tmp], { cwd: ROOT }).toString().trim(); fs.rmSync(tmp);
  execFileSync('git', ['update-index', '--cacheinfo', `100644,${sha},${rel}`], { cwd: ROOT }); console.log('staged', rel, sha.slice(0, 8)); }
