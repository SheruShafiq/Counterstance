#!/usr/bin/env node
// Dev-only: bring the shared checkout up to origin/main without touching anyone's uncommitted work (2026-10-15).
//   node dev/tools/resync.mjs            do it    ·    --dry   say what it would do
// Why: every session on this Mac shares one checkout, and sessions that push on top of origin (commit-tree, a refused push redone)
// leave the local main behind, or ahead with a duplicate of what origin already has; then safe-commit commits on a stale HEAD and its
// push is refused, and files other sessions committed are missing or old on disk (twice on 2026-10-15: 57 files of the CS-234 merge
// missing, 14 stale copies). So:
//   1. fetch; local commits not on origin are dropped only if origin already holds every file they changed, byte for byte (the
//      build's dist/counterstance.html and js/news.js excepted: rebuilt every commit); otherwise it stops and names them;
//   2. the main ref moves to origin/main and the shared index is reset to it (no one stages in the shared index: private indexes);
//   3. on disk: a file missing but committed comes back; a file whose content is exactly an older committed version (no edits in
//      it) is brought up to date. Anything else differing from HEAD is someone's work in progress and is left alone.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dry = process.argv.includes('--dry');
const git = (...a) => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const tryGit = (...a) => { try { return git(...a); } catch (e) { return ''; } };
const BUILT = new Set(['dist/counterstance.html', 'js/news.js']);

git('fetch', '-q', 'origin');
const head = git('rev-parse', 'HEAD'); let origin = git('rev-parse', 'origin/main');
const ahead = git('rev-list', 'origin/main..HEAD').split('\n').filter(Boolean);
const lost = [];
for (const c of ahead) for (const f of git('diff-tree', '--no-commit-id', '--name-only', '-r', c).split('\n').filter(Boolean)) {
  if (BUILT.has(f)) continue;
  if (tryGit('rev-parse', `${c}:${f}`) !== tryGit('rev-parse', `origin/main:${f}`)) lost.push(`${c.slice(0, 7)} ${f}`);
}
let pushedDry = false;
if (lost.length) {
  // A local commit origin lacks can only be safe-commit's (the git door, .claude/hooks/git-door.mjs, lets nothing else commit here): one
  // whose push was skipped or refused. When origin hasn't moved it is pushed as it is; otherwise the session re-runs safe-commit.
  let ff = true; try { git('merge-base', '--is-ancestor', 'origin/main', 'HEAD'); } catch (e) { ff = false; }
  if (ff && !dry) { try { git('push', '-q', 'origin', 'HEAD:main'); console.log(`pushed ${ahead.length} local commit(s) origin lacked (${ahead.map((c) => c.slice(0, 7)).join(', ')}: a safe-commit whose push was skipped)`); } catch (e) { ff = false; } }
  else if (ff) { console.log(`would push ${ahead.length} local commit(s) origin lacks (${ahead.map((c) => c.slice(0, 7)).join(', ')})`); pushedDry = true; }
  if (!ff) { console.error(`stopped: local commits hold changes origin doesn't have, and origin has moved (run safe-commit again for them):\n  ${lost.join('\n  ')}`); process.exit(1); }
}
origin = pushedDry ? head : git('rev-parse', 'origin/main'); // (after a push above, origin is HEAD)
if (head !== origin) {
  console.log(`main ${head.slice(0, 7)} -> ${origin.slice(0, 7)}${ahead.length ? ` (dropping ${ahead.length} local commit(s) origin already holds: ${ahead.map((c) => c.slice(0, 7)).join(', ')})` : ''}`);
  if (!dry) { git('update-ref', '-m', 'resync.mjs: to origin/main', 'refs/heads/main', origin, head); git('reset', '-q'); }
} else console.log(`main is origin/main (${origin.slice(0, 7)})`);

// On disk, against the commit we're now on: what's missing comes back, what's an exact older version is brought up to date.
const ref = dry ? origin : 'HEAD';
const missing = [], stale = [], work = [];
const ns = git('diff', '--name-status', '-z', ref).split('\0').filter(Boolean); // (-z: names exactly as they are, accents and CJK unquoted)
for (let i = 0; i + 1 < ns.length; i += 2) {
  const st = ns[i], f = ns[i + 1];
  if (st === 'D') { missing.push(f); continue; }
  if (st !== 'M') continue;
  const h = git('hash-object', '--', f);
  const older = git('log', '-60', '--format=%H', ref, '--', f).split('\n').filter(Boolean).some((c) => [`${c}:${f}`, `${c}^:${f}`].some((r) => tryGit('rev-parse', r) === h));
  (older ? stale : work).push(f);
}
if (missing.length) console.log(`restored, committed but missing on disk: ${missing.length} (${missing.slice(0, 6).join(', ')}${missing.length > 6 ? ', ...' : ''})`);
if (stale.length) console.log(`brought up to date, an older committed copy with no edits: ${stale.join(', ')}`);
if (!dry && (missing.length || stale.length)) git('checkout', ref, '--', ...missing, ...stale);
console.log(work.length ? `left alone, someone's uncommitted work: ${work.join(', ')}` : 'no uncommitted work on disk');
if (dry) console.log('(dry run: nothing changed)');
