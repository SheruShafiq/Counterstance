// The train's mates are alive (dev/tools/landing-live.mjs, HQ 2026-11-05: a landing killed with taskkill /F left its info file, its pid went
// to another process, and a train checked a tree from it). Cases in a temp folder; exits 1 with the first case that fails. Run by check.mjs.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { mateState, STALE } from '../tools/landing-live.mjs';

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-train-test-')), Q = path.join(T, 'queue'), INFO = path.join(T, 'train');
fs.mkdirSync(Q); fs.mkdirSync(INFO);
const deadPid = spawnSync(process.execPath, ['-e', '0']).pid; // (exited before we look)
let n = 0; const fails = [];
const make = ({ pid = process.pid, ticket = true, info = true, beat = true, age = 0 } = {}) => {
  const t = `${Date.now() + n++}-${pid}`; if (ticket) fs.writeFileSync(path.join(Q, t), '');
  if (info) { const f = path.join(INFO, t + '.json'); fs.writeFileSync(f, JSON.stringify({ files: ['js/x.js'], blobs: [], base0: 'HEAD', ...(beat ? { beat: 5000 } : {}) })); const at = new Date(Date.now() - age); fs.utimesSync(f, at, at); }
  return t; };
const is = (what, t, want, gone) => { const got = mateState(Q, INFO, t); if (got !== want) fails.push(`${what}: ${got}, not ${want}`);
  if (gone && (fs.existsSync(path.join(Q, t)) || fs.existsSync(path.join(INFO, t + '.json')))) fails.push(`${what}: its files were left`); };
is('a waiting landing with a fresh heartbeat', make(), 'live');
is('its heartbeat a minute old (killed, its pid reused)', make({ age: STALE + 5000 }), 'dead', true);
is('its pid gone', make({ pid: deadPid }), 'dead', true);
is('its ticket gone (the exit cleanup half done)', make({ ticket: false }), 'dead', true);
is('an older safe-commit, no heartbeat: its own turn, no train', make({ beat: false, age: STALE * 3 }), 'old');
is("a slot.mjs job's ticket, no info file", make({ info: false }), 'old');
// and safe-commit uses it: the queue's line, the waiting loop's heartbeat and the train's mates
const sc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'safe-commit.mjs'), 'utf8');
for (const [what, re] of [['the queue asks mateState', /const live = \(n\) => n === me \|\| mateState\(/], ['the waiting loop beats', /beat\(INFO, me\); await new Promise/], ['the train asks mateState', /\.filter\(\(n\) => mateState\(Q, INFO, n\) !== 'dead'\)/], ['the train stops at a mate with no heartbeat', /if \(!m\.beat\) break;/]])
  if (!re.test(sc)) fails.push(`safe-commit: ${what} no longer`);
fs.rmSync(T, { recursive: true, force: true });
if (fails.length) { console.log(`train: ${fails.length} case(s) failed: ${fails.join(' · ')}`); process.exit(1); }
console.log('train: 6 cases and safe-commit\'s three uses hold');
