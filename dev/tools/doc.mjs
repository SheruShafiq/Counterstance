#!/usr/bin/env node
// Dev-only: read one section of a big doc, not all of it (the docs diet, 2026-10-05). The GDD is ~127 KB, RESEARCH ~150 KB, STORY
// ~75 KB: reading one whole costs 30-40k tokens, and the section a task needs is usually 1-3k.
//   node dev/tools/doc.mjs GDD --toc           every heading, with its line and size (the table of contents, ~1-2k tokens)
//   node dev/tools/doc.mjs GDD 3.7b            the section whose heading starts with (or contains) "3.7b", down to the next heading
//                                              of the same level or higher
//   node dev/tools/doc.mjs RESEARCH "Sakurai"  the first heading that mentions it
// Names: GDD, RESEARCH, STORY, LORE, QUESTIONS, BOARD, CHARACTERS, FEEDBACK, TO_TEST, PROJECT0, TIMELINE, STORYBOARD, AGENTS,
// the archive's (AUDIT, TOOLING, TESTED, OVERVIEW, VISION: docs/archive/, history only), or any path to a .md file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const NAMES = { BOARD: 'BOARD.md', AGENTS: 'AGENTS.md', STORYBOARD: 'Storyboard.md', AUDIT: 'docs/archive/AUDIT_2026-10-05.md' };
const [which, ...rest] = process.argv.slice(2);
if (!which) { console.error('usage: node dev/tools/doc.mjs <GDD|RESEARCH|...|path.md> <--toc | section words>'); process.exit(2); }
const file = NAMES[which.toUpperCase()] || ['docs', 'docs/archive'].map((d) => `${d}/${which.toUpperCase()}.md`).find((f) => fs.existsSync(path.join(ROOT, f))) || which;
const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
const heads = []; let fence = false;
lines.forEach((l, i) => { if (/^```/.test(l)) fence = !fence; const m = !fence && l.match(/^(#{1,6}) (.*)$/); if (m) heads.push({ i, level: m[1].length, text: m[2] }); });
const end = (h) => { const n = heads.find((x) => x.i > h.i && x.level <= h.level); return n ? n.i : lines.length; };
const q = rest.join(' ');
if (!q || q === '--toc') {
  console.log(`${file}: ${lines.length} lines, ${heads.length} headings (node dev/tools/doc.mjs ${which} "<heading words>" prints one)`);
  for (const h of heads) { const kb = lines.slice(h.i, end(h)).join('\n').length / 1024; console.log(`${'  '.repeat(h.level - 1)}${h.text.slice(0, 110)}  (l.${h.i + 1}, ${kb.toFixed(1)} KB)`); }
} else {
  const ql = q.toLowerCase(), clean = (t) => t.replace(/[*`]/g, '').toLowerCase();
  const h = heads.find((x) => clean(x.text).startsWith(ql)) || heads.find((x) => clean(x.text).includes(ql));
  if (!h) { console.log(`no heading in ${file} matches "${q}" (node dev/tools/doc.mjs ${which} --toc lists them)`); process.exit(1); }
  console.log(`${file}, lines ${h.i + 1}-${end(h)}:\n` + lines.slice(h.i, end(h)).join('\n').trimEnd());
}
