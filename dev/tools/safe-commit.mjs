// Dev-only: commit only your files, in a checkout other sessions share, without sweeping theirs in or reverting theirs.
//   node dev/tools/safe-commit.mjs --msg <file> [--check] [--push] <path> ... [<path>=<file> ...]
//   <path>=<file> commits <file>'s content as <path>: for a shared doc another session has uncommitted lines in, make <file> from HEAD's
//   version plus only your lines (and put your lines in the working copy too), so theirs stay theirs (2026-10-14)
// Every Claude session on this Mac works in the same checkout and so shares .git/index (memory: "commit through a private index").
// On 2026-10-13 the night's two accidents were: another session's commit took this session's half-written js/title.js with it (the
// live title then called a function that wasn't committed yet: hotfix 73c3469), and a commit built in a private index read before
// another session's commit landed carried their file's older version back (9fc8d5b reverted a635fa1; restored in 2ea58a3). So this:
//   1. builds the commit in a private index: HEAD as it is now, plus exactly the paths named (a deleted path is staged as deleted);
//   2. --check: runs node dev/check.mjs --snapshot on that very tree;
//   3. builds dist/counterstance.html and js/news.js from that tree (in a copy) and puts them in the index;
//   4. right before committing, if HEAD moved: stops when the new commits touched any named path, else re-reads HEAD and goes again;
//   5. commits, resets only the named paths in the shared index, and with --push pushes to origin main.
import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), flag = (k) => argv.includes(k), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
const msg = opt('--msg'), skip = new Set([msg, '--msg', '--check', '--push']);
const blobs = argv.filter((a) => !skip.has(a) && a.includes('=')).map((a) => a.split('=')), files = argv.filter((a) => !skip.has(a) && !a.includes('=')).concat(blobs.map((b) => b[0]));
if (!msg || !files.length) { console.error('usage: node dev/tools/safe-commit.mjs --msg <file> [--check] [--push] <path> ...'); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-commit-')), idx = path.join(tmp, 'index');
const git = (args, env = {}) => execFileSync('git', args, { cwd: ROOT, env: { ...process.env, ...env } }).toString().trim();
const G = (args) => git(args, { GIT_INDEX_FILE: idx });

for (let round = 0; round < 5; round++) {
  const head = git(['rev-parse', 'HEAD']);
  G(['read-tree', 'HEAD']); const plain = files.filter((f) => !blobs.some((b) => b[0] === f)); if (plain.length) G(['add', '--all', '--', ...plain]);
  for (const [f, src] of blobs) { const h = execFileSync('git', ['hash-object', '-w', path.resolve(src)], { cwd: ROOT }).toString().trim(); G(['update-index', '--add', '--cacheinfo', `100644,${h},${f}`]); }
  console.log(`round ${round + 1}: HEAD ${head.slice(0, 7)} + ${G(['diff', '--cached', '--stat', 'HEAD']).split('\n').pop()}`);
  if (flag('--check')) {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'dev', 'check.mjs'), '--snapshot'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, GIT_INDEX_FILE: idx } });
    if (r.status !== 0) { console.error('the check failed: nothing committed'); process.exit(1); }
  }
  // the build, from exactly this tree
  const tree = G(['write-tree']), dir = path.join(tmp, 'build' + round);
  fs.mkdirSync(dir); execFileSync('sh', ['-c', `git archive ${tree} | tar -x -C "${dir}"`], { cwd: ROOT });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules')); fs.writeFileSync(path.join(dir, '.git'), 'gitdir: ' + path.join(ROOT, '.git') + '\n');
  execFileSync(process.execPath, ['tools/build.mjs'], { cwd: dir, stdio: 'ignore' });
  for (const f of ['dist/counterstance.html', 'js/news.js']) { const h = execFileSync('git', ['hash-object', '-w', path.join(dir, f)], { cwd: ROOT }).toString().trim(); G(['update-index', '--add', '--cacheinfo', `100644,${h},${f}`]); }
  // has anyone committed since we read HEAD?
  const now = git(['rev-parse', 'HEAD']);
  if (now !== head) {
    const theirs = git(['diff', '--name-only', head, now]).split('\n').filter(Boolean), clash = theirs.filter((f) => files.includes(f));
    if (clash.length) { console.error(`another session committed ${clash.join(', ')} since this started (${head.slice(0, 7)} → ${now.slice(0, 7)}): merge their change into yours first; nothing committed`); process.exit(1); }
    console.log(`HEAD moved (${head.slice(0, 7)} → ${now.slice(0, 7)}: ${theirs.join(', ')}), none of them yours: again from the new HEAD`); continue;
  }
  G(['commit', '-q', '-F', path.resolve(msg)]);
  git(['reset', '-q', '--', ...files, 'dist/counterstance.html', 'js/news.js']); // (the shared index back to HEAD for what this commit carried, the build's two included)
  const made = git(['rev-parse', '--short', 'HEAD']), changed = git(['diff', '--name-only', 'HEAD~1', 'HEAD']).split('\n');
  const stray = changed.filter((f) => !files.includes(f) && f !== 'dist/counterstance.html' && f !== 'js/news.js');
  console.log(`committed ${made}: ${changed.length} files${stray.length ? ' · NOT YOURS: ' + stray.join(', ') : ''}`);
  if (stray.length) process.exit(1);
  if (flag('--push')) { const r = spawnSync('git', ['push', '-q', 'origin', 'HEAD:main'], { cwd: ROOT, stdio: 'inherit' }); if (r.status !== 0) { console.error('push refused: fetch and look before trying again'); process.exit(1); } console.log('pushed'); }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}
console.error('HEAD kept moving: nothing committed'); process.exit(1);
