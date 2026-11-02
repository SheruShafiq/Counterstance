#!/usr/bin/env node
// The feedback ledger's check (dev only): every line the user writes in TEST_FEEDBACK.md must be in docs/FEEDBACK.md.
//   node dev/tools/feedback.mjs             lines of TEST_FEEDBACK.md not in the ledger (exit 1 if any)
//   node dev/tools/feedback.mjs --history   the same for every version of TEST_FEEDBACK.md in git (an audit of old batches)
//   node dev/tools/feedback.mjs --json
// Why (2026-10-01, the user: "understanding my input and comparing it against your output"): feedback comes in long informal
// batches, and the file is overwritten with each new batch, so an item that was never acted on simply vanished. A line counts
// as in the ledger when its first 50 letters and digits appear there (quote the user exactly and it matches).
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ledger = norm(fs.readFileSync(path.join(ROOT, 'docs', 'FEEDBACK.md'), 'utf8'));
const lines = (txt) => txt.split('\n').map((l) => l.replace(/^\s*[-*•]\s*/, '').trim()).filter((l) => norm(l).length >= 12);
const missing = (txt) => lines(txt).filter((l) => !ledger.includes(norm(l).slice(0, 50)));
const out = [];
for (const f of ['TEST_FEEDBACK.md', 'THINGS_THE_ USER_WAS_WONDERING.md']) { const p = path.join(ROOT, f); if (fs.existsSync(p)) for (const l of missing(fs.readFileSync(p, 'utf8'))) out.push({ from: f, line: l }); }
if (process.argv.includes('--history')) {
  const commits = execFileSync('git', ['log', '--format=%h %cs', '--', 'TEST_FEEDBACK.md'], { cwd: ROOT }).toString().trim().split('\n').filter(Boolean);
  const seen = new Set(out.map((o) => norm(o.line)));
  for (const c of commits) { const [h, d] = c.split(' '); let t = ''; try { t = execFileSync('git', ['show', `${h}:TEST_FEEDBACK.md`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { continue; }
    for (const l of missing(t)) if (!seen.has(norm(l))) { seen.add(norm(l)); out.push({ from: `${h} (${d})`, line: l }); } }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else { console.log(out.length ? `${out.length} feedback lines not in docs/FEEDBACK.md:` : 'every feedback line is in docs/FEEDBACK.md'); for (const o of out) console.log(`  [${o.from}] ${o.line.slice(0, 160)}`); }
process.exit(out.length ? 1 : 0);
