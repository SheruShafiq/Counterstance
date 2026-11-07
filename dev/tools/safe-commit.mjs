// Dev-only: commit only your files, in a checkout other sessions share, without sweeping theirs in or reverting theirs.
//   node dev/tools/safe-commit.mjs --msg <file> [--check] [--push] <path> ... [<path>=<file> ...]
//   [--allow-drop <path>]: a shared doc may lose rows or sections on purpose (see KEYS below)
//   <path>=<file> commits <file>'s content as <path>: for a shared doc another session has uncommitted lines in, make <file> from HEAD's
//   version plus only your lines (and put your lines in the working copy too), so theirs stay theirs (2026-10-14)
// Every Claude session on this Mac works in the same checkout and so shares .git/index (memory: "commit through a private index").
// On 2026-10-13 the night's two accidents were: another session's commit took this session's half-written js/title.js with it (the
// live title then called a function that wasn't committed yet: hotfix 73c3469), and a commit built in a private index read before
// another session's commit landed carried their file's older version back (9fc8d5b reverted a635fa1; restored in 2ea58a3). So this:
//   0. --check: waits its turn for the machine's one check slot first, and only then reads HEAD (a copy whose path changed meanwhile is merged);
//   1. builds the commit in a private index: HEAD as it is now, plus exactly the paths named (a deleted path is staged as deleted);
//   2. --check: runs node dev/check.mjs --snapshot on that very tree;
//   3. builds dist/counterstance.html and js/news.js from that tree (in a copy) and puts them in the index;
//   4. right before committing, if HEAD moved: stops when the new commits touched any named path, else re-reads HEAD and goes again;
//   5. checks that the commit would carry only the named paths (a named folder names what is under it), then commits, resets only
//      those paths in the shared index, and with --push pushes to origin main.
// And (2026-10-15) it starts from origin, not from wherever this Mac's main was left: sessions that pushed on top of origin had left
// the local main behind or ahead with a duplicate, so commits landed on a stale HEAD and their pushes were refused. So it runs
// dev/tools/resync.mjs first (main to origin/main, nobody's work in progress touched), and after a refused push undoes its local
// commit, resyncs, stops if the commits that landed touched a named path, else commits again on the new tip. The check runs once:
// a round that only moves past other sessions' files keeps its result (the same reasoning as step 4).
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { execFileSync, spawn, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { mateState, beat, BEAT } from './landing-live.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), flag = (k) => argv.includes(k), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
const msg = opt('--msg'), skip = new Set([msg, '--msg', '--check', '--push', '--first', '--no-train']), allow = new Set(argv.flatMap((a, i) => a === '--allow-drop' ? [argv[i + 1]] : []));
const args = argv.filter((a, i) => a !== '--allow-drop' && argv[i - 1] !== '--allow-drop');
const blobs = args.filter((a) => !skip.has(a) && a.includes('=')).map((a) => a.split('=')), files = args.filter((a) => !skip.has(a) && !a.includes('=')).concat(blobs.map((b) => b[0]));
if (!msg || !files.length) { console.error('usage: node dev/tools/safe-commit.mjs --msg <file> [--check] [--push] <path> ...'); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-commit-')), idx = path.join(tmp, 'index');
// (gone on every way out, not only on success: each refused or failed run used to leave its copy of the tree behind, 3.1 GB apiece
// while the media were in the archive; four of them had the disk down to 6.9 GB free, 2026-10-15)
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* gone already */ } });
// a stop stops the check too, and nothing lands after it: the check ran under spawnSync, so a SIGTERM waited for it to finish and then the
// landing committed and pushed anyway; its browsers outlived a kill of the landing alone (HQ withdrew a landing mid-check, 2026-10-29, and
// it was still running; a co-op script from a killed check had been idle 19 hours). The check now runs in its own process group, killed whole.
let checking = null;
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { if (checking) try { process.kill(-checking.pid, 'SIGTERM'); } catch (e) { /* gone */ } process.exit(130); });
// (core.quotepath=off: names as they are; quoted, a non-ASCII path like "God of War\uFF1A ..." read as NOT YOURS and the push was skipped, 552ea45)
const git = (args, env = {}) => execFileSync('git', ['-c', 'core.quotepath=off', ...args], { cwd: ROOT, env: { ...process.env, ...env }, maxBuffer: 64 << 20 }).toString().trim(); // (64 MB: the ledger passes Node's 1 MB default within weeks)
const G = (args) => git(args, { GIT_INDEX_FILE: idx });
// A named path missing on disk is a deletion, whatever the disk holds by the time the commit is built (HQ, 2026-10-30: the music lane's
// 19 WAVs, named as deletions, were back on disk from another landing's resync when its tree was built, and went in unchanged): it is
// taken out of the private index every round, and a copy of HEAD's version put back on disk meanwhile is removed once the deletion lands.
const gone = files.filter((f) => !blobs.some((b) => b[0] === f) && !fs.existsSync(path.join(ROOT, f)) && (() => { try { git(['cat-file', '-e', `HEAD:${f}`]); return true; } catch (e) { return false; } })());
const mine = (f) => files.some((n) => f === n || f.startsWith(n.replace(/\/$/, '') + '/')); // (a named folder names what is under it: 2026-10-15, `... dev/refs/eye` committed the folder, called its files NOT YOURS and skipped the push)
const named = (f) => mine(f) || f === 'dist/counterstance.html' || f === 'js/news.js';
const resync = () => { const r = spawnSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'resync.mjs'), '--keep', ...files], { cwd: ROOT, stdio: 'inherit' }); if (r.status !== 0) { console.error('resync stopped (above): nothing committed'); process.exit(1); } };
// a stale lock (HQ, 2026-10-26: three that day, 18:58, 20:12, 22:10, each with no git process alive: a git command killed mid-write, by a
// halt's process sweep or two doors at the same second) stops every door: older than 60 s with no git running, it goes, said in one line;
// younger, or a git running, the door waits up to 30 s for it, then gives up as before
{ const LOCK = path.join(ROOT, '.git', 'index.lock'), nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  for (let waited = 0; fs.existsSync(LOCK); waited += 2) {
    let age = 0; try { age = (Date.now() - fs.statSync(LOCK).mtimeMs) / 1000; } catch (e) { break; }
    const running = spawnSync('pgrep', ['-x', 'git']).status === 0;
    if (age > 60 && !running) { try { fs.unlinkSync(LOCK); console.log(`a stale .git/index.lock (${Math.round(age)} s old, no git running) removed`); } catch (e) { /* gone already */ } break; }
    if (waited >= 30) { console.error(`.git/index.lock is still there after 30 s (${Math.round(age)} s old${running ? ', a git command running' : ''}): nothing committed`); process.exit(1); }
    nap(2000);
  } }
resync();
// a conflict resync wrote into a file (its three-way merge of origin's changes, 2026-10-16) is never committed with the markers in it
const marked = files.filter((f) => { const p = path.join(ROOT, f); try { return fs.statSync(p).isFile() && /^(<{7}|>{7}) /m.test(fs.readFileSync(p, 'utf8')); } catch (e) { return false; } });
if (marked.length) { console.error(`conflict markers (<<<<<<< / >>>>>>>) still in: ${marked.join(', ')}: resolve them, nothing committed`); process.exit(1); }
// A shared doc that goes backwards is a stale copy, never a cleanup (2026-10-26, 17:47: BOARD.md, docs/TO_TEST.md and docs/FEEDBACK.md on
// disk went back a day in one write with fresh mtimes; HQ caught it by comparing the ledger's ids against origin/main, docs/guide/lessons.md).
// What never shrinks: the ledger's FB rows, the board's DONE and REJECTED rows (history; PARKED rows leave when a card is taken up, so they
// are not keyed: 01fbabfd); TO TEST sheds a section or two when something is tested, never eight. A cleanup on purpose: --allow-drop <path>.
const KEYS = { 'docs/FEEDBACK.md': (t) => t.match(/^\| FB-\d+ \|/gm) || [],
  'BOARD.md': (t) => { const i = t.search(/^## \d+\. DONE/m), j = t.search(/^## \d+\. PARKED/m); return i < 0 ? [] : t.slice(i, j > i ? j : undefined).split('\n').filter((l) => /^\| [^-| ]/.test(l) && !/^\| (Area|What|#) /.test(l)); },
  'docs/TO_TEST.md': (t) => t.match(/^## .+$/gm) || [] }, LIMIT = { 'docs/TO_TEST.md': 2 };
// One full check at a time on this machine (2026-10-28, HQ's first review: seven lanes' landings ran their checks at once on a Mac with
// four performance cores and 16 GB, the load passed 30, the co-op scripts timed out and nothing landed for an hour). The slot is a
// directory made atomically with its owner's pid in it; a dead owner's slot is taken over; the waiters queue first come, first served.
const SLOT = path.join(os.tmpdir(), 'counterstance-check-slot'), SLOT_PID = path.join(SLOT, 'pid');
async function takeSlot() {
  // first come, first served (2026-10-29: the slot alone was a race, and its hour's give-up threw away landings that waited behind five
  // others): each waiter leaves a ticket named by its start time and pid; only the oldest live ticket may take the slot
  const Q = path.join(os.tmpdir(), 'counterstance-check-queue'); fs.mkdirSync(Q, { recursive: true });
  // --first (HQ's call only: a fix for a main whose check fails for everyone, 2026-10-29: the partner scripts failing every landing until
  // the partner's lean boot landed, fifth in line): the ticket's name sorts before every other, so it is next, older code's waiters included
  const me = `${flag('--first') ? '0' : ''}${Date.now()}-${process.pid}`; fs.writeFileSync(path.join(Q, me), ''); process.on('exit', () => fs.rmSync(path.join(Q, me), { force: true }));
  myTicket = me; try { fs.mkdirSync(INFO, { recursive: true }); fs.writeFileSync(path.join(INFO, me + '.json'), JSON.stringify({ files, blobs: blobs.map(([f, s]) => [f, path.resolve(s)]), base0, frozen: frozen ? [...frozen] : [], beat: BEAT })); process.on('exit', () => fs.rmSync(path.join(INFO, me + '.json'), { force: true })); } catch (e) { /* no train for this one */ }
  // (alive: its ticket, its pid and, from a safe-commit with the heartbeat, an info file touched in the last minute: dev/tools/landing-live.mjs)
  const live = (n) => n === me || mateState(Q, INFO, n) !== 'dead';
  const t0 = Date.now(); let told = -1;
  for (;;) {
    const line = fs.readdirSync(Q).filter(live).sort(), ahead = line.indexOf(me);
    if (ahead === 0) {
      try { fs.mkdirSync(SLOT); fs.writeFileSync(SLOT_PID, String(process.pid)); fs.rmSync(path.join(Q, me), { force: true }); process.on('exit', freeSlot); return; } catch (e) { /* held */ }
      let pid = 0, age = 0; try { pid = +fs.readFileSync(SLOT_PID, 'utf8'); } catch (e) { /* not written yet */ } try { age = Date.now() - fs.statSync(SLOT).mtimeMs; } catch (e) { continue; }
      let alive = false; if (pid) { try { process.kill(pid, 0); alive = true; } catch (e) { alive = e.code === 'EPERM'; } }
      if (!alive && age > 10e3) { fs.rmSync(SLOT, { recursive: true, force: true }); continue; }
    }
    if (ahead !== told) { told = ahead; console.log(`waiting for the check slot: ${ahead > 0 ? ahead + ' landing(s) ahead in the queue' : "the running check's to finish"}`); }
    // 16 hours, not six (HQ, 2026-11-04: on the PC with sixteen lanes the queue moved about one landing an hour, and landings queued
    // 12th gave up at six hours having committed nothing, so their lanes re-queued at the back and waited again)
    if (Date.now() - t0 > 16 * 3600e3) { console.error('waited sixteen hours for the check slot: nothing committed'); process.exit(1); }
    beat(INFO, me); await new Promise((r) => setTimeout(r, BEAT)); // (a timer, not a blocking sleep: a waiting landing must hear its stop; the blocking sleep never let the event loop run, so the stop's handler never ran and a landing its lane had stopped stayed queued for its turn, 2026-10-29)
  }
}
function freeSlot() { try { if (+fs.readFileSync(SLOT_PID, 'utf8') === process.pid) fs.rmSync(SLOT, { recursive: true, force: true }); } catch (e) { /* not ours */ } }
// Trains (HQ, 2026-10-29: nine landings queued behind ~9-minute checks, about as many arriving each hour as the door let through): the
// landing that takes the slot checks one tree with up to two landings right behind it whose files touch neither its own nor each other's
// (each names them in a manifest beside its ticket); green, it records that tree, and each of them at its own turn commits without a second
// check when its tree differs from the checked one only by the train's landings still behind it, the build's two files, or docs it doesn't
// carry. Red, the owner checks again alone and the others check at their turns as before. Each landing still commits itself. --no-train.
// Wider (HQ, 2026-10-30: ten landings waited one to two hours, nearly all sharing dev/checks.js, so no train formed, and the user swept
// the lot live by hand, "q commit"): up to four behind it; a copy of a file the train already carries, or one main changed since it queued,
// joins with its lines merged in three ways onto the train's version (the same merge it gets at its own turn: theirs first, then yours), so
// its own commit later is the checked tree's; a plain path someone else changes, or a clash, still stops the train; a ticket with no
// manifest (a heavy job's) is passed over.
const INFO = path.join(os.tmpdir(), 'counterstance-check-train'); let myTicket = null;
const touches = (a, b) => a === b || a.startsWith(b.replace(/\/$/, '') + '/') || b.startsWith(a.replace(/\/$/, '') + '/');
function boardTrain() {
  if (flag('--no-train')) return null; const Q = path.join(os.tmpdir(), 'counterstance-check-queue'), mates = [], taken = [...files];
  const line = fs.readdirSync(Q).filter((n) => /^\d+-\d+$/.test(n) && n !== myTicket).filter((n) => mateState(Q, INFO, n) !== 'dead').sort();
  fs.copyFileSync(idx, idx + '.own');
  const inTrain = (f) => { try { return execFileSync('git', ['show', ':' + f], { cwd: ROOT, env: { ...process.env, GIT_INDEX_FILE: idx }, maxBuffer: 64 << 20 }); } catch (e) { return Buffer.alloc(0); } };
  // (a mate only while alive: a landing killed without its exit's cleanup left its info file, and a train checked a tree from it, 2026-11-05;
  // one from a safe-commit before the heartbeat stops the train here, as a clash does, and checks at its own turn)
  for (const t of line) { if (mates.length >= 4) break; let m; try { m = JSON.parse(fs.readFileSync(path.join(INFO, t + '.json'), 'utf8')); } catch (e) { continue; }
    if (!m.beat) break;
    const copies = new Map(m.blobs), moved = git(['diff', '--name-only', m.base0, 'HEAD']).split('\n').filter(Boolean);
    const meet = m.files.filter((f) => taken.some((g) => touches(f, g)) || moved.some((g) => touches(f, g)));
    if (meet.some((f) => !copies.has(f))) break; // (a plain path the train or main also changes: it merges at its own turn)
    const merged = new Map(); for (const f of meet) { const d = fs.mkdtempSync(path.join(tmp, 'train-')), b = path.join(d, 'base'), n = path.join(d, 'theirs');
      fs.writeFileSync(b, blobAt(m.base0, f)); fs.writeFileSync(n, inTrain(f)); const r = merge3(path.resolve(copies.get(f)), b, n); if (r.status !== 0) break; merged.set(f, r.stdout); }
    if (merged.size < meet.length) break; // (a clash: the train stops here, this one merges or is refused at its own turn)
    // (a mate's plain paths as it froze them when it queued, never the disk now; an old ticket with no frozen list is read from disk as before)
    const plain = m.files.filter((f) => !copies.has(f)), fz = m.frozen ? new Map(m.frozen) : null;
    if (plain.length && !fz) G(['add', '--all', '--', ...plain]);
    else if (plain.length) { for (const f of G(['ls-files', '--', ...plain]).split('\n').filter(Boolean)) if (!fz.has(f) && dropped(f, m.base0)) G(['update-index', '--force-remove', '--', f]); for (const [f, e] of fz) G(['update-index', '--add', '--cacheinfo', `${e.mode},${e.sha},${f}`]); }
    for (const [f, src] of m.blobs) { const sha = merged.has(f) ? execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: ROOT, input: merged.get(f) }).toString().trim() : execFileSync('git', ['hash-object', '-w', `--path=${f}`, src], { cwd: ROOT }).toString().trim();
      G(['update-index', '--add', '--cacheinfo', `100644,${sha},${f}`]); }
    mates.push({ t, files: m.files }); taken.push(...m.files); }
  if (!mates.length) { fs.rmSync(idx + '.own', { force: true }); return null; }
  console.log(`a train: this landing checked with the ${mates.length} behind it (${mates.map((x) => x.files.slice(0, 2).join(' ')).join(' · ')})`);
  return { mates, tree: G(['write-tree']) };
}
function rodeTrain() {
  if (!myTicket || flag('--no-train')) return false; let rec; try { rec = JSON.parse(fs.readFileSync(path.join(INFO, 'train.json'), 'utf8')); } catch (e) { return false; }
  const i = rec.mates.findIndex((x) => x.t === myTicket); if (i < 0) return false;
  const later = rec.mates.slice(i + 1).flatMap((x) => x.files), diff = git(['diff', '--name-only', rec.tree, G(['write-tree'])]).split('\n').filter(Boolean);
  const off = diff.filter((f) => !(f === 'dist/counterstance.html' || f === 'js/news.js' || (/\.md$/.test(f) && !files.some((g) => touches(f, g))) || later.some((g) => touches(f, g))));
  if (off.length) { console.log(`in a train, but ${off.slice(0, 3).join(', ')}${off.length > 3 ? ' ...' : ''} differ from what it checked: checking again`); return false; }
  console.log(`checked in the train of ${rec.owner} (tree ${rec.tree.slice(0, 7)}): this tree is what it checked, no second check`); return true;
}
let checked = false;
// A landing that checks waits its turn BEFORE it reads main (2026-10-29, HQ: seven landings queued behind ~9-minute checks, and each had
// read HEAD when it joined the queue, so after its hour in line the landings ahead had changed its paths and it was refused: the hook eleven
// times, rebuilding its index.html copy for each). So a copy is tested for staleness now, before the wait; then the slot; then main is read
// fresh, and a copy whose path a landing ahead changed meanwhile gets their lines merged in three ways from the HEAD it was built on (the
// check that follows sees the merge; lines that collide still stop here). Plain paths are frozen as they are now, below.
const base0 = git(['rev-parse', 'HEAD']), blobAt = (c, f) => { try { return execFileSync('git', ['show', `${c}:${f}`], { cwd: ROOT, maxBuffer: 64 << 20 }); } catch (e) { return Buffer.alloc(0); } };
// What the check saw is what is committed, and what it sees is what the landing named when it started (HQ, 2026-11-05: landings waited hours
// in the queue, then read their plain paths, and their train mates', from the shared disk, so another lane's half-done lines in the same
// file rode in: the art and body-cost landings' trains failed 'the last dance at 00:17' on a mate's js/chapter6.js, 2026-11-04, and passed
// alone after a second check). The plain paths are hashed now, before the wait; every round and the train use those blobs, a landing ahead's
// lines are merged into them, and the disk is never read again. (2026-10-29: the same fix after the check, js/town.js; now from the start.)
const freeze = () => { const q = idx + '.q', E = { GIT_INDEX_FILE: q }; git(['read-tree', 'HEAD'], E); git(['add', '--all', '--', ...plainNamed], E);
  const m = new Map(git(['ls-files', '-s', '--', ...plainNamed], E).split('\n').filter(Boolean).map((l) => { const x = /^(\d+) ([0-9a-f]+) \d\t(.*)$/.exec(l); return [x[3], { mode: x[1], sha: x[2] }]; })); fs.rmSync(q, { force: true }); return m; };
const plainNamed = files.filter((f) => !blobs.some((b) => b[0] === f));
let frozen = plainNamed.length ? freeze() : null, frozenAt = base0;
// (a path under a named folder that main added after the freeze is theirs, kept; one the freeze's HEAD had and the freeze hasn't is a deletion)
const dropped = (f, at) => { try { git(['cat-file', '-e', `${at}:${f}`]); return true; } catch (e) { return false; } };
// Two lanes adding a name to one line's list (index.html's files, ~90 names on one line; the check's co-op scripts) always collided however
// far apart the names were, because git merges by lines (2026-10-29: the hook and synergy, and the Heart and the drones behind them). When
// git can't, a line holding a list of quoted names in all three versions is merged as a list: theirs, less the names yours took out, plus
// the names yours added, each after the name it follows in yours; the rest as git merges it. The check that follows sees the order.
// The same for a line of `key: value` entries (js/input.js's settings defaults, ~120 on one line: synergy's coopSynergy, then the Heart's
// heart, 2026-10-29): merged by key, theirs with your removals, your changed values and your new keys; a key both sides changed differently
// still stops it.
const LIST = /^(.*?\[)((?:\s*'[^']*'\s*,){3,}\s*'[^']*'\s*)(\].*)$/, MARK = '@@safe-commit list@@';
// A ledger's row (BOARD's | CS-030 |, FEEDBACK's | FB-1175 |) both sides wrote into at one place, each adding its own words (HQ, 2026-10-30:
// the hook lane's and the impact lane's records were refused because 6cf727db had added to the end of the same card's row): both kept,
// theirs first; a row where either side changed or took out words of the base stays a clash.
const ROW = /^\| ([A-Z]+-\d+(?:, [A-Z]+-\d+)*) \|/;
function insertedBoth(was, mine, now) {
  const n = Math.min(was.length, mine.length, now.length); let p = 0; while (p < n && was[p] === mine[p] && was[p] === now[p]) p++;
  let q = 0; while (q < n - p && was[was.length - 1 - q] === mine[mine.length - 1 - q] && was[was.length - 1 - q] === now[now.length - 1 - q]) q++;
  if (p + q !== was.length) return null; const a = mine.slice(p, mine.length - q), b = now.slice(p, now.length - q);
  return was.slice(0, p) + (a === b ? b : b + a) + was.slice(was.length - q);
}
const splitTop = (t) => { const out = []; let d = 0, q = null, cur = ''; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { cur += c; if (c === '\\') { cur += t[++i] || ''; continue; } if (c === q) q = null; continue; } if (c === "'" || c === '"' || c === '`') { q = c; cur += c; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; continue; } cur += c; } return q || d ? null : (out.push(cur), out); };
const ENTRY = /^\s*([A-Za-z_$][\w$]*)\s*:\s*([\s\S]+?)\s*$/;
function entries(l) { // '    a: 1, b: f(1, 2),' -> { key: 'a', indent, list: [[k, v]...], tail: ',' } for four or more entries, else null
  const m = /^(\s*)(.*?)(,?)\s*$/.exec(l), parts = m && splitTop(m[2]); if (!parts || parts.length < 4) return null;
  const list = parts.map((x) => ENTRY.exec(x)); if (list.some((x) => !x)) return null;
  return { key: list[0][1], indent: m[1], list: list.map((x) => [x[1], x[2]]), tail: m[3] };
}
function mergeEntries(mine, was, now) {
  const M = new Map(mine.list), W = new Map(was.list), out = now.list.map(([k, v]) => [k, v]), at = (k) => out.findIndex((e) => e[0] === k);
  for (const [k, v] of W) if (!M.has(k)) { const i = at(k); if (i >= 0 && out[i][1] !== v) return null; if (i >= 0) out.splice(i, 1); } // (yours took it out; theirs changed it: a clash)
  for (const [k, v] of M) { const i = at(k), w = W.get(k);
    if (W.has(k)) { if (v === w) continue; if (i >= 0 && out[i][1] !== w && out[i][1] !== v) return null; if (i >= 0) out[i][1] = v; else return null; continue; } // (your change; theirs too, differently: a clash)
    if (i >= 0) { if (out[i][1] !== v) return null; continue; } // (both added it: the same value or a clash)
    let p = 0; for (let q = mine.list.findIndex((e) => e[0] === k) - 1; q >= 0; q--) { const w2 = at(mine.list[q][0]); if (w2 >= 0) { p = w2 + 1; break; } } out.splice(p, 0, [k, v]); }
  return now.indent + out.map(([k, v]) => `${k}: ${v}`).join(', ') + now.tail;
}
// Both sides only added lines at the same place (HQ, 2026-10-30: the world-look and roof landings waited an hour and a half, reached their
// turn and went to the back of the queue, because 311fa010 had appended a check to dev/checks.js where theirs went too): both kept,
// theirs first (they landed first), then yours. A clash where either side changed or took out a line of the base stays a clash; the
// landing's check then runs on the merged tree as on any other.
// One side's lines already among the other's are kept once (the seamless lane, 2026-11-07: a copy's lines written back to a disk file that
// already held them went in twice, dev/checks.js on two days running)
const has = (a, b) => { if (!b.length || b.length > a.length) return !b.length; for (let i = 0; i + b.length <= a.length; i++) { let k = 0; while (k < b.length && a[i + k] === b[k]) k++; if (k === b.length) return true; } return false; };
function bothAdded(o, b, t) {
  const r = spawnSync('git', ['merge-file', '-p', '--diff3', '--marker-size=13', o, b, t], { cwd: ROOT, maxBuffer: 64 << 20 }); if (!(r.status > 0 && r.status < 128)) return null;
  const L = r.stdout.toString().split('\n'), out = [], M = (c) => c.repeat(13);
  for (let i = 0; i < L.length; i++) {
    if (!L[i].startsWith(M('<') + ' ')) { out.push(L[i]); continue; }
    const mine = [], base = [], theirs = []; let part = mine;
    for (i++; i < L.length && !L[i].startsWith(M('>') + ' '); i++) { if (L[i].startsWith(M('|'))) part = base; else if (L[i] === M('=')) part = theirs; else part.push(L[i]); }
    if (base.length || i >= L.length) return null; out.push(...(has(mine, theirs) ? mine : has(theirs, mine) ? theirs : [...theirs, ...mine]));
  }
  console.log(`${path.basename(o)}: both sides added lines at the same place: theirs kept, then yours`); return { status: 0, stdout: Buffer.from(out.join('\n')) };
}
function merge3(o, b, t) {
  const git3 = (x, y, z) => spawnSync('git', ['merge-file', '-p', x, y, z], { cwd: ROOT, maxBuffer: 64 << 20 }), r = git3(o, b, t); if (r.status === 0) return r;
  { const both = bothAdded(o, b, t); if (both) return both; }
  const v = [o, b, t].map((p) => fs.readFileSync(p, 'utf8').split('\n')), keyOf = (l) => { const m = LIST.exec(l); if (m) return 'L' + m[1]; const e = entries(l); if (e) return 'E' + e.key; const w = ROW.exec(l); return w ? 'R' + w[1] : null; };
  const seen = new Map(); v.forEach((ls, i) => ls.forEach((l) => { const k = keyOf(l); if (!k) return; const e = seen.get(k) || [[], [], []]; e[i].push(l); seen.set(k, e); }));
  const lines = new Map([...seen].filter(([, e]) => e.every((x) => x.length === 1)).map(([k, e]) => [k, e.map((x) => x[0])])); if (!lines.size) return r;
  const d = fs.mkdtempSync(path.join(tmp, 'list-')), ps = ['o', 'b', 't'].map((k) => path.join(d, k));
  v.forEach((ls, i) => fs.writeFileSync(ps[i], ls.map((l) => { const k = keyOf(l); if (!k || !lines.has(k)) return l; const m = LIST.exec(l); return m ? MARK + k + MARK + m[3] : MARK + k; }).join('\n'))); // (a list's tail stays in its placeholder: a change after the bracket merges as a line, never lost)
  const r2 = git3(...ps); if (r2.status !== 0) return r;
  let bad = false;
  const out = r2.stdout.toString().split('\n').map((l) => { if (!l.startsWith(MARK)) return l; const rest = l.slice(MARK.length), j = rest.indexOf(MARK), k = j < 0 ? rest : rest.slice(0, j), tail = j < 0 ? '' : rest.slice(j + MARK.length), [mine, was, now] = lines.get(k);
    if (mine === was) return now; if (now === was) return mine; // (one side's line as it wrote it, byte for byte; only a line both changed is rebuilt)
    if (k[0] === 'E') { const x = mergeEntries(entries(mine), entries(was), entries(now)); if (x === null) bad = true; return x; }
    if (k[0] === 'R') { const x = insertedBoth(was, mine, now); if (x === null) bad = true; return x; }
    const [mm, ww, nn] = [mine, was, now].map((q) => LIST.exec(q)), [lm, lw, ln] = [mm, ww, nn].map((q) => q[2].split(',').map((n) => n.trim()));
    const drop = lw.filter((n) => !lm.includes(n)), m = ln.filter((n) => !drop.includes(n));
    for (const n of lm.filter((x) => !lw.includes(x) && !m.includes(x))) { let at = 0; for (let q = lm.indexOf(n) - 1; q >= 0; q--) { const w = m.indexOf(lm[q]); if (w >= 0) { at = w + 1; break; } } m.splice(at, 0, n); }
    return nn[1] + m.join(', ') + tail; });
  if (bad) return r;
  console.log(`${path.basename(o)}: merged as lists or entries on ${lines.size} line(s) both sides changed`); return { status: 0, stdout: Buffer.from(out.join('\n')) };
}
for (const [f, src] of blobs) {
  const at = +git(['log', '-1', '--format=%ct', '--', f]) || 0, mt = Math.floor(fs.statSync(path.resolve(src)).mtimeMs / 1000);
  if (at && mt < at) { console.error(`${f}=${src} is older than ${git(['log', '-1', '--format=%h', '--', f])}, which changed ${f} after your copy was written: build it again from HEAD's version plus your lines; nothing committed`); process.exit(1); }
}
if (flag('--check')) {
  await takeSlot(); resync(); const head1 = git(['rev-parse', 'HEAD']);
  if (head1 !== base0) { const moved = new Set(git(['diff', '--name-only', base0, head1]).split('\n').filter(Boolean));
    for (const [f, src] of blobs) { if (!moved.has(f)) continue;
      const t = fs.mkdtempSync(path.join(tmp, 'wait-')), b = path.join(t, 'base'), n = path.join(t, 'theirs'); fs.writeFileSync(b, blobAt(base0, f)); fs.writeFileSync(n, blobAt(head1, f));
      const r = merge3(path.resolve(src), b, n);
      if (r.status !== 0) { console.error(`while this waited its turn, ${git(['log', '-1', '--format=%h', `${base0}..${head1}`, '--', f])} changed lines of ${f} that your copy changes too: build it again from HEAD's version plus your lines; nothing committed`); process.exit(1); }
      fs.writeFileSync(path.resolve(src), r.stdout); console.log(`while this waited its turn, ${f} changed on main: their lines merged into your copy`); }
    // a plain path: their lines merged into the file on disk the same way (resync does it for everyone's work in progress but leaves the
    // paths you name alone), so lines a landing ahead committed from a copy never go back out with yours; media can't merge, so they stop
    for (const f of moved) { if (!mine(f) || blobs.some((b) => b[0] === f) || !frozen || !frozen.has(f)) continue;
      const t = fs.mkdtempSync(path.join(tmp, 'wait-')), o = path.join(t, 'ours'), b = path.join(t, 'base'), n = path.join(t, 'theirs'), lfs = git(['check-attr', 'filter', '--', f]).endsWith(': lfs');
      if (!lfs) { fs.writeFileSync(o, execFileSync('git', ['cat-file', 'blob', frozen.get(f).sha], { cwd: ROOT, maxBuffer: 64 << 20 })); fs.writeFileSync(b, blobAt(base0, f)); fs.writeFileSync(n, blobAt(head1, f)); }
      const r = lfs ? { status: 1 } : merge3(o, b, n);
      if (r.status !== 0) { console.error(`while this waited its turn, ${git(['log', '-1', '--format=%h', `${base0}..${head1}`, '--', f])} changed ${lfs ? '' : 'lines of '}${f} that you change too: merge theirs into yours first; nothing committed`); process.exit(1); }
      frozen.set(f, { ...frozen.get(f), sha: execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: ROOT, input: r.stdout }).toString().trim() }); }
    for (const f of moved) { if (!mine(f) || blobs.some((b) => b[0] === f)) continue; const p = path.join(ROOT, f); if (!fs.existsSync(p)) continue;
      const lfs = git(['check-attr', 'filter', '--', f]).endsWith(': lfs'), t = fs.mkdtempSync(path.join(tmp, 'wait-')), b = path.join(t, 'base'), n = path.join(t, 'theirs');
      if (!lfs) { fs.writeFileSync(b, blobAt(base0, f)); fs.writeFileSync(n, blobAt(head1, f)); }
      const r = lfs ? { status: 1 } : merge3(p, b, n);
      if (r.status !== 0) { console.error(`while this waited its turn, ${git(['log', '-1', '--format=%h', `${base0}..${head1}`, '--', f])} changed ${lfs ? '' : 'lines of '}${f} that you change too: merge theirs into yours first; nothing committed`); process.exit(1); }
      if (!r.stdout.equals(fs.readFileSync(p))) { fs.writeFileSync(p, r.stdout); console.log(`while this waited its turn, ${f} changed on main: their lines merged into the file on disk`); } } }
}

for (let round = 0; round < 5; round++) {
  const head = git(['rev-parse', 'HEAD']);
  G(['read-tree', 'HEAD']); const plain = files.filter((f) => !blobs.some((b) => b[0] === f));
  if (plain.length && !frozen) G(['add', '--all', '--', ...plain]);
  else if (plain.length) { for (const f of G(['ls-files', '--', ...plain]).split('\n').filter(Boolean)) if (!frozen.has(f) && dropped(f, frozenAt)) G(['update-index', '--force-remove', '--', f]); for (const [f, e] of frozen) G(['update-index', '--add', '--cacheinfo', `${e.mode},${e.sha},${f}`]); }
  for (const f of gone) G(['rm', '-r', '--cached', '--quiet', '--ignore-unmatch', '--', f]); // (a named deletion stays one: above)
  // A <path>=<file> copy must be newer than the last commit that touched <path> (2026-10-18): two copies built from an older HEAD carried
  // older checks.js and TO_TEST.md over 5e02c79 (187e887, put back in 6811e9e). The copy's mtime against the path's last commit time.
  for (const [f, src] of blobs) {
    const at = +git(['log', '-1', '--format=%ct', '--', f]) || 0, mt = Math.floor(fs.statSync(path.resolve(src)).mtimeMs / 1000);
    if (at && mt < at) { console.error(`${f}=${src} is older than ${git(['log', '-1', '--format=%h', '--', f])}, which changed ${f} after your copy was written: build it again from HEAD's version plus your lines; nothing committed`); process.exit(1); }
    // a copy is hashed as its path, so the path's filters apply as `git add` would: a reference under dev/refs goes in as an LFS pointer
    // (the teach sheets' copies, 954da498, went in raw and read as modified in every session's status; HQ, 2026-10-31)
    const h = execFileSync('git', ['hash-object', '-w', `--path=${f}`, path.resolve(src)], { cwd: ROOT }).toString().trim(); G(['update-index', '--add', '--cacheinfo', `100644,${h},${f}`]);
  }
  for (const f of files) { if (!KEYS[f] || allow.has(f)) continue;
    let cur = ''; try { cur = G(['show', `:${f}`]); } catch (e) { cur = ''; }
    const was = KEYS[f](git(['show', `HEAD:${f}`])), now = new Set(KEYS[f](cur)), lost = was.filter((k) => !now.has(k));
    if (lost.length > (LIMIT[f] || 0)) { console.error(`${f} loses ${lost.length} ${f === 'docs/TO_TEST.md' ? 'sections' : 'rows'} that HEAD has (${lost.slice(0, 3).map((k) => k.slice(0, 70)).join(' · ')}${lost.length > 3 ? ' ...' : ''}): a stale copy, not a cleanup; build it from git show origin/main:${f} plus your lines (a cleanup on purpose: --allow-drop ${f}); nothing committed`); process.exit(1); }
  }
  console.log(`round ${round + 1}: HEAD ${head.slice(0, 7)} + ${G(['diff', '--cached', '--stat', 'HEAD']).split('\n').pop()}`);
  if (flag('--check') && !checked) {
    checked = true; // (the slot is already this landing's: taken before main was read, above)
    // (and a limit, HQ 2026-10-30: a page check that awaited a timer the harness never fires held the slot 42 minutes, eight landings
    // behind it; a check runs 10 to 15 minutes, so past 35 its group is stopped and the landing fails, nothing committed)
    const runCheck = () => new Promise((res) => { const c = checking = spawn(process.execPath, [path.join(ROOT, 'dev', 'check.mjs'), '--snapshot'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, GIT_INDEX_FILE: idx }, detached: true });
      const lim = setTimeout(() => { console.error('the check ran past 35 minutes (a check waiting forever?): stopped, nothing committed'); try { process.kill(-c.pid, 'SIGTERM'); } catch (e) { /* gone */ } setTimeout(() => { try { process.kill(-c.pid, 'SIGKILL'); } catch (e) { /* gone */ } }, 10e3); }, 35 * 60e3);
      c.on('exit', (code) => { clearTimeout(lim); checking = null; res({ status: code ?? 1 }); }); c.on('error', () => { clearTimeout(lim); checking = null; res({ status: 1 }); }); });
    let r = rodeTrain() ? { status: 0 } : null;
    if (!r) { const tr = boardTrain(); r = await runCheck(); if (tr) { fs.copyFileSync(idx + '.own', idx);
      if (r.status === 0) { fs.mkdirSync(INFO, { recursive: true }); fs.writeFileSync(path.join(INFO, 'train.json'), JSON.stringify({ at: Date.now(), owner: process.pid, tree: tr.tree, mates: tr.mates })); }
      else { console.log("the train's check failed: this landing checked again alone, the others at their own turns"); r = await runCheck(); } } }
    // the slot is held until this landing has pushed or given up (freed on exit), so the next check starts on a main that already has
    // this commit: a green check is no longer refused because the landing before it committed while it ran (2026-10-29, arcade's steps 2-6)
    if (r.status === 0 && plain.length) frozenAt = head, frozen = new Map(G(['ls-files', '-s', '--', ...plain]).split('\n').filter(Boolean).map((l) => { const m = /^(\d+) ([0-9a-f]+) \d\t(.*)$/.exec(l); return [m[3], { mode: m[1], sha: m[2] }]; }));
    if (r.status !== 0) { console.error('the check failed: nothing committed'); process.exit(1); }
  }
  // the build, from exactly this tree
  const tree = G(['write-tree']), dir = path.join(tmp, 'build' + round);
  fs.mkdirSync(dir); execFileSync('sh', ['-c', `git archive ${tree} | (cd "$D" && tar -x)`], { cwd: ROOT, env: { ...process.env, D: dir } }); // (cd, not tar -C: GNU tar on Windows reads C:\ as a remote host, 2026-10-15)
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction'); fs.writeFileSync(path.join(dir, '.git'), 'gitdir: ' + path.join(ROOT, '.git') + '\n');
  execFileSync(process.execPath, ['tools/build.mjs'], { cwd: dir, stdio: 'ignore' });
  for (const f of ['dist/counterstance.html', 'js/news.js']) { const h = execFileSync('git', ['hash-object', '-w', path.join(dir, f)], { cwd: ROOT }).toString().trim(); G(['update-index', '--add', '--cacheinfo', `100644,${h},${f}`]); }
  // has anyone committed since we read HEAD?
  const now = git(['rev-parse', 'HEAD']);
  if (now !== head) {
    const theirs = git(['diff', '--name-only', head, now]).split('\n').filter(Boolean), clash = theirs.filter(mine);
    // a clash only in docs is merged line by line (2026-10-29: with the check queued, a landing waited minutes for its turn and was then
    // thrown away because another session had added a TO TEST section meanwhile); the merged doc goes back into your copy (or the disk
    // file you named), and the next round builds from it. Code clashes, or a doc whose lines collide, still stop here.
    const docs = clash.filter((f) => /\.md$/.test(f)), merged = [];
    if (docs.length === clash.length) for (const f of docs) {
      const blob = blobs.find((b) => b[0] === f), src = blob ? path.resolve(blob[1]) : path.join(ROOT, f), t = fs.mkdtempSync(path.join(tmp, 'merge-'));
      const [b, o2, n2] = ['base', 'ours', 'theirs'].map((k) => path.join(t, k));
      const fz = !blob && frozen && frozen.has(f); // (a frozen path merges from what the check saw, never from the disk file other sessions write to)
      fs.writeFileSync(b, git(['show', `${head}:${f}`]) + '\n'); if (fz) fs.writeFileSync(o2, execFileSync('git', ['cat-file', 'blob', frozen.get(f).sha], { cwd: ROOT, maxBuffer: 64 << 20 })); else fs.copyFileSync(src, o2); fs.writeFileSync(n2, git(['show', `${now}:${f}`]) + '\n');
      const r = spawnSync('git', ['merge-file', '-p', o2, b, n2], { cwd: ROOT, maxBuffer: 64 << 20 });
      if (r.status !== 0) { merged.length = 0; break; }
      merged.push(f); if (fz) frozen.set(f, { ...frozen.get(f), sha: execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: ROOT, input: r.stdout }).toString().trim() }); else fs.writeFileSync(src, r.stdout); // (a frozen doc's merge is its new frozen blob; the disk file is left to whoever else has lines in it)
    }
    if (merged.length && merged.length === clash.length) { console.log(`another session committed ${merged.join(', ')} meanwhile: their lines merged into yours, again from the new HEAD`); continue; }
    if (clash.length) { console.error(`another session committed ${clash.join(', ')} since this started (${head.slice(0, 7)} → ${now.slice(0, 7)}): merge their change into yours first; nothing committed`); process.exit(1); }
    console.log(`HEAD moved (${head.slice(0, 7)} → ${now.slice(0, 7)}: ${theirs.join(', ')}), none of them yours: again from the new HEAD`); continue;
  }
  // what this commit would carry, checked BEFORE it exists: a stray path means nothing is committed (a commit made first and refused
  // after sat unpushed on the local main, resync refused to move past it, and the door closed the manual way out: 2026-10-15)
  const changed = G(['diff', '--cached', '--name-only', 'HEAD']).split('\n').filter(Boolean), stray = changed.filter((f) => !named(f));
  if (stray.length) { console.error(`NOT YOURS, nothing committed: ${stray.join(', ')} (paths the private index holds that you didn't name)`); process.exit(1); }
  // The commit, atomically (2026-10-17): `git commit` writes the message to the repository's one COMMIT_EDITMSG and reads it back, so two
  // sessions committing in the same minute swapped messages (9e12307 carried 687c18a's); and between the HEAD test above and the commit
  // another session could still land. commit-tree reads the message straight from the file, and update-ref lands it only if HEAD is still
  // `head` (a compare-and-swap); if not, the next round reads the new HEAD and checks the clash again.
  const commitTree = G(['write-tree']), sha = execFileSync('git', ['commit-tree', commitTree, '-p', head, '-F', path.resolve(msg)], { cwd: ROOT }).toString().trim();
  try { git(['update-ref', '-m', 'safe-commit: ' + path.basename(msg), 'refs/heads/main', sha, head]); }
  catch (e) { console.log(`HEAD moved during the commit (${head.slice(0, 7)} → ${git(['rev-parse', 'HEAD']).slice(0, 7)}): again from the new HEAD`); continue; }
  git(['reset', '-q', '--', ...files, 'dist/counterstance.html', 'js/news.js']); // (the shared index back to HEAD for what this commit carried, the build's two included)
  const made = git(['rev-parse', '--short', 'HEAD']);
  console.log(`committed ${made}: ${changed.length} files`);
  if (flag('--push')) {
    const r = spawnSync('git', ['push', '-q', 'origin', 'HEAD:main'], { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0) {
      // refused: another session pushed first. Take this commit back off the local main (the shared index is already reset), resync
      // to the new origin, and go again unless what landed touched a named path.
      git(['update-ref', '-m', 'safe-commit: push refused, commit taken back', 'refs/heads/main', head, git(['rev-parse', 'HEAD'])]); resync();
      const clash = git(['diff', '--name-only', head, 'HEAD']).split('\n').filter(mine);
      if (clash.length) { console.error(`push refused, and the commits that landed touched ${clash.join(', ')}: merge their change into yours first; nothing pushed`); process.exit(1); }
      console.log(`push refused (origin moved past ${head.slice(0, 7)}, none of it yours): again from the new tip`); continue;
    }
    console.log('pushed');
  }
  // what a copy committed reaches the file on disk too (2026-10-29: four of the lore lane's landings from copies never did, so the disk
  // kept the CDN, the old names and the dead mend code for hours, one plain landing away from undoing them on main): its lines merged in
  // three ways, nobody's work in progress touched; lines that collide with someone's there are left for you to add by hand
  for (const [f] of blobs) { const p = path.join(ROOT, f); if (!fs.existsSync(p) || git(['check-attr', 'filter', '--', f]).endsWith(': lfs')) continue;
    const t = fs.mkdtempSync(path.join(tmp, 'disk-')), b = path.join(t, 'base'), n = path.join(t, 'theirs'); fs.writeFileSync(b, blobAt(head, f)); fs.writeFileSync(n, blobAt(sha, f));
    const r = merge3(p, b, n);
    if (r.status !== 0) { console.log(`${f}: your lines are on main, but they collide with the file on disk: add them there by hand`); continue; }
    if (!r.stdout.equals(fs.readFileSync(p))) { fs.writeFileSync(p, r.stdout); console.log(`${f}: your lines written into the file on disk too`); } }
  for (const f of gone) { const p = path.join(ROOT, f); try { if (fs.statSync(p).isFile() && git(['hash-object', '--', f]) === git(['rev-parse', `${head}:${f}`])) { fs.rmSync(p); console.log(`${f}: deleted on main, and the copy a resync had put back on disk removed`); } } catch (e) { /* not on disk, or not HEAD's copy: left alone */ } }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}
console.error('HEAD kept moving: nothing committed'); process.exit(1);
