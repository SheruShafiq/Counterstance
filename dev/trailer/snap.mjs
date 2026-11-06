// Dev-only: the recording snapshot, on any machine (snap.sh was the Mac's and made a git worktree, which the git door refuses since
// 2026-10-15). A clean `git archive` of origin/main in a cache folder outside the repo, served on :8767 by that copy's own dev/serve.mjs,
// so another session's half-done work on disk never lands in a recording (the brief, 2026-11-05: "Record each shot from main once its
// feature is live, never from uncommitted disk"). The recorder's page-side tools (lib.js, sets.js) are copied in from here; the shot
// files never need to be (capture.mjs reads them itself). Run it again after every landing you want to record: it replaces the copy.
//   node dev/trailer/snap.mjs [ref]      (ref: origin/main by default; the copy's commit is in <cache>/snap.json)
//   node dev/trailer/snap.mjs --tools    (only re-copy lib.js and sets.js into the running snapshot)
import { execFileSync, spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..', '..'), PORT = 8767;
const CACHE = process.env.CS_TRAILER_CACHE || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Caches', 'counterstance-trailer') : path.join(os.homedir(), '.cs-trailer'));
const SNAP = path.join(CACHE, 'snap'), PID = path.join(CACHE, 'serve.pid'), INFO = path.join(CACHE, 'snap.json');
const TOOLS = ['lib.js', 'sets.js'];
const git = (...a) => execFileSync('git', a, { cwd: REPO }).toString().trim();
const copyTools = () => { fs.mkdirSync(path.join(SNAP, 'dev', 'trailer'), { recursive: true }); for (const f of TOOLS) fs.copyFileSync(path.join(HERE, f), path.join(SNAP, 'dev', 'trailer', f)); };
const portBusy = () => new Promise((r) => { const s = net.connect(PORT, '127.0.0.1'); s.on('connect', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); });
fs.mkdirSync(CACHE, { recursive: true });

if (process.argv.includes('--tools')) { copyTools(); console.log('lib.js and sets.js copied into', SNAP); process.exit(0); }

const ref = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'origin/main';
git('fetch', '-q', 'origin');
const sha = git('rev-parse', ref), subject = git('log', '-1', '--format=%s', sha);
// the old server first (only ours, by its pid file), then the old copy (a plain folder: no links in it to follow)
try { const old = +fs.readFileSync(PID, 'utf8'); if (old) { try { process.kill(old); } catch (e) { /* gone already */ } } } catch (e) { /* none */ }
for (let i = 0; i < 30 && await portBusy(); i++) await new Promise((r) => setTimeout(r, 100));
if (await portBusy()) { console.log(`port ${PORT} is held by another program (not this snapshot's server): free it, then run this again`); process.exit(1); }
if (!path.resolve(SNAP).startsWith(path.resolve(CACHE)) || path.resolve(SNAP).startsWith(REPO)) throw new Error('the snapshot must live outside the repo');
fs.rmSync(SNAP, { recursive: true, force: true }); fs.mkdirSync(SNAP, { recursive: true });
// (cd, not tar -C: GNU tar on Windows reads C:\ as a remote host; dev/check.mjs, 2026-10-15)
execFileSync('sh', ['-c', `git archive ${sha} | (cd "$D" && tar -x)`], { cwd: REPO, env: { ...process.env, D: SNAP } });
copyTools();
const srv = spawn(process.execPath, [path.join(SNAP, 'dev', 'serve.mjs'), String(PORT)], { cwd: SNAP, detached: true, stdio: 'ignore', windowsHide: true });
srv.unref(); fs.writeFileSync(PID, String(srv.pid));
for (let i = 0; i < 50 && !(await portBusy()); i++) await new Promise((r) => setTimeout(r, 100));
fs.writeFileSync(INFO, JSON.stringify({ sha, subject, at: new Date().toISOString(), dir: SNAP, port: PORT }, null, 1) + '\n');
console.log(`snapshot at ${sha.slice(0, 8)} ${subject.slice(0, 90)}\nserving ${SNAP} on :${PORT} (pid ${srv.pid})${(await portBusy()) ? '' : ' (NOT answering yet)'}`);
