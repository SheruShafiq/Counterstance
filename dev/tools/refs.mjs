#!/usr/bin/env node
// What references we already hold, before anyone asks the user for one (2026-10-15; the user, after being asked for a 2B clip whose whole
// breakdown sat in docs/refs/2b: "If you look carefully inside docs/ref you can see the entire 2B sequence already broken down... Has our
// codebase really gotten so big that you can't tell whats in it already..."). Searches, for every word given (case-insensitive, any word):
// the file and folder names under docs/refs and dev/refs (media included), the text of their notes (.md, .txt), RESEARCH.md's headings, and
// the user's own words in FEEDBACK.md. Prints each hit with where it is.
//   node dev/tools/refs.mjs 2b run sprint          node dev/tools/refs.mjs --list   (every folder and how many files)
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..'), args = process.argv.slice(2);
const DIRS = ['docs/refs', 'dev/refs'], files = [];
const walk = (d) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } };
for (const d of DIRS) if (fs.existsSync(path.join(ROOT, d))) walk(d);
if (args.includes('--list') || !args.length) {
  const by = {}; for (const f of files) { const d = path.dirname(f); by[d] = (by[d] || 0) + 1; }
  for (const [d, n] of Object.entries(by).sort()) console.log(`${String(n).padStart(4)}  ${d}/`);
  if (!args.length) console.log('\nusage: node dev/tools/refs.mjs <word> [word ...]   (a hit on any word)');
  process.exit(0);
}
const words = args.map((w) => w.toLowerCase()), hit = (s) => words.some((w) => s.toLowerCase().includes(w));
const out = { names: [], notes: [], research: [], feedback: [] };
for (const f of files) {
  if (hit(f)) out.names.push(f);
  if (/\.(md|txt)$/i.test(f) && fs.statSync(path.join(ROOT, f)).size < 2e6) {
    const L = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n'); let n = 0;
    L.forEach((l, i) => { if (n < 6 && hit(l)) { out.notes.push(`${f}:${i + 1}  ${l.trim().slice(0, 150)}`); n++; } });
  }
}
const read = (f) => fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n') : [];
read('docs/RESEARCH.md').forEach((l, i) => { if (/^#+ /.test(l) && hit(l)) out.research.push(`docs/RESEARCH.md:${i + 1}  ${l.trim().slice(0, 150)}`); });
read('docs/FEEDBACK.md').forEach((l, i) => { if (l.startsWith('| FB-') && hit(l)) out.feedback.push(`docs/FEEDBACK.md:${i + 1}  ${l.slice(0, 170)}`); });
const show = (title, a, max = 60) => { if (!a.length) return; console.log(`\n${title} (${a.length})`); for (const x of a.slice(0, max)) console.log('  ' + x); if (a.length > max) console.log(`  ... ${a.length - max} more`); };
show('files and folders named so', out.names); show('in the references\' notes', out.notes); show('RESEARCH.md headings', out.research); show('the user\'s words (FEEDBACK.md)', out.feedback, 25);
if (!Object.values(out).some((a) => a.length)) console.log('nothing held for: ' + args.join(' ') + ' (then ask, or research it: AGENTS §1.4)');
