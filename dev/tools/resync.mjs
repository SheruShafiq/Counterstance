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
//      it) is brought up to date. Anything else differing from HEAD is someone's work in progress and is left alone,
//   4. unless origin changed that file too: then origin's changes are merged into it (three ways, from the commit main was on), because
//      safe-commit commits a file whole and would carry the older lines back (2026-10-16: the Mac's 232ca36 reverted the Windows fix in
//      dev/check.mjs from 86cc33b, unseen). A conflict is written into the file with git's markers, and safe-commit refuses it until resolved.
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dry = process.argv.includes('--dry');
// the paths safe-commit is about to commit (--keep ...): never restored or "brought up to date", since a deletion or an undo is exactly a
// missing file or an older committed copy (2026-10-16: a Try option's removal was put back twice, the file and the hook, before each commit)
const keep = process.argv.includes('--keep') ? process.argv.slice(process.argv.indexOf('--keep') + 1) : [];
// and every queued landing's own paths, from its manifest beside its ticket (2026-10-29: the story lane trimmed dev/prologue-coop.mjs back to
// exactly an older committed version, and another landing's resync took that for a stale copy and brought it "up to date", undoing the
// trim while its landing waited in the queue). Only manifests whose owner is alive count.
{ const T = path.join((await import('os')).tmpdir(), 'counterstance-check-train'); try { for (const n of fs.readdirSync(T)) { const m = /^\d+-(\d+)\.json$/.exec(n); if (!m) continue;
  try { process.kill(+m[1], 0); } catch (e) { if (e.code !== 'EPERM') continue; } try { keep.push(...JSON.parse(fs.readFileSync(path.join(T, n), 'utf8')).files); } catch (e) { /* half written */ } } } catch (e) { /* no queue */ } }
const kept = (f) => keep.some((n) => f === n || f.startsWith(n.replace(/\/$/, '') + '/'));
// Another session's git holding .git/index.lock for a moment (a status, a diff) waits and tries again, up to ten times a half second
// apart (the arcade lane, 2026-10-30: two landings ended "resync stopped: nothing committed" on index.lock's "File exists", the lock
// gone a moment later, and each went back to the end of the queue)
const git = (...a) => { for (let n = 0; ; n++) { try { return execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); }
  catch (e) { if (!/index\.lock/.test(String(e.stderr || e.message))) throw e; if (n >= 10 && !(n === 10 && staleLock())) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500); } } };
// A lock still there after the tries, open in no process and older than 30 s, was left by a git that died (git's own words: "the lock
// file may be stale"): taken away once and tried again (HQ, 2026-10-30: one from 18:42, no git running, stopped every landing's resync)
function staleLock() {
  const L = path.join(ROOT, '.git', 'index.lock'); let age = 0; try { age = Date.now() - fs.statSync(L).mtimeMs; } catch (e) { return true; }
  if (age < 30e3) return false; let open = ''; try { open = execFileSync('lsof', ['-t', L], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { /* lsof exits 1 when no process has it */ }
  if (open) return false; try { fs.rmSync(L); console.log(`a stale .git/index.lock (${Math.round(age / 1000)} s old, open in no process) taken away`); return true; } catch (e) { return false; }
}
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
  if (kept(f)) continue;
  if (st === 'D') { missing.push(f); continue; }
  if (st !== 'M') continue;
  const h = git('hash-object', '--', f);
  const older = git('log', '-60', '--format=%H', ref, '--', f).split('\n').filter(Boolean).some((c) => [`${c}:${f}`, `${c}^:${f}`].some((r) => tryGit('rev-parse', r) === h));
  (older ? stale : work).push(f);
}
if (missing.length) console.log(`restored, committed but missing on disk: ${missing.length} (${missing.slice(0, 6).join(', ')}${missing.length > 6 ? ', ...' : ''})`);
if (stale.length) console.log(`brought up to date, an older committed copy with no edits: ${stale.join(', ')}`);
if (!dry && (missing.length || stale.length)) git('checkout', ref, '--', ...missing, ...stale);
const merged = [], conflicted = [], unmerged = [];
if (head !== origin) for (const f of work) {
  const was = tryGit('rev-parse', `${head}:${f}`), now = tryGit('rev-parse', `${origin}:${f}`);
  if (!was || !now || was === now) continue;
  if (tryGit('check-attr', 'filter', '--', f).endsWith(': lfs')) { unmerged.push(f); continue; } // (an LFS blob is a pointer, the file on disk the media)
  const tmp = fs.mkdtempSync(path.join(ROOT, '.git', 'resync-')), base = path.join(tmp, 'base'), theirs = path.join(tmp, 'theirs');
  fs.writeFileSync(base, execFileSync('git', ['cat-file', 'blob', was], { cwd: ROOT, maxBuffer: 1 << 28 })); fs.writeFileSync(theirs, execFileSync('git', ['cat-file', 'blob', now], { cwd: ROOT, maxBuffer: 1 << 28 }));
  const r = spawnSync('git', ['merge-file', ...(dry ? ['-p'] : []), '-L', 'uncommitted here', '-L', `main before (${head.slice(0, 7)})`, '-L', `origin (${origin.slice(0, 7)})`, path.join(ROOT, f), base, theirs], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
  fs.rmSync(tmp, { recursive: true, force: true });
  (r.status === 0 ? merged : r.status > 0 ? conflicted : unmerged).push(f);
}
const left = work.filter((f) => !merged.includes(f) && !conflicted.includes(f) && !unmerged.includes(f));
if (merged.length) console.log(`${dry ? 'would merge' : 'merged'} origin's changes into the uncommitted edits (both kept): ${merged.join(', ')}`);
if (conflicted.length) console.log(`CONFLICT${dry ? ' (would be)' : ''}: origin changed the same lines as the uncommitted edits; git's markers are in the file, resolve them (safe-commit refuses it until then): ${conflicted.join(', ')}`);
if (unmerged.length) console.log(`origin changed these too and they can't be merged as text: compare by hand before committing, or the commit carries the older version back: ${unmerged.join(', ')}`);
console.log(left.length ? `left alone, someone's uncommitted work: ${left.join(', ')}` : merged.length + conflicted.length + unmerged.length ? '' : 'no uncommitted work on disk');
if (dry) console.log('(dry run: nothing changed)');
