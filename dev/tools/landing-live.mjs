// Dev-only: is a queued landing alive? (HQ, 2026-11-05: two duplicate landings killed with taskkill /F skipped their exit cleanup, so their
// train info files stayed, and a train took one as a mate and checked a tree with half its files: the club lane's land10 rode into b18's
// train without its clubmusic.js. A pid alone can't say it: Windows hands a dead pid to the next process within minutes.) So a waiting
// landing touches its info file every 5 s (safe-commit's queue loop), and a mate is alive only while that heartbeat is fresh and its
// queue ticket and pid are there; a stale one's files are deleted. Used by dev/tools/safe-commit.mjs; tested by dev/hook-tests/train.mjs.
import fs from 'fs';
import path from 'path';

export const BEAT = 5000, STALE = 60e3;
const pidLive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// 'live' | 'dead' (its files removed) | 'old' (written by a safe-commit from before the heartbeat: no train for it, its own turn as before)
export function mateState(Q, INFO, t, now = Date.now()) {
  const info = path.join(INFO, t + '.json'), ticket = path.join(Q, t), pid = +t.split('-')[1];
  let m = null, age = Infinity; try { m = JSON.parse(fs.readFileSync(info, 'utf8')); age = now - fs.statSync(info).mtimeMs; } catch (e) { /* none */ }
  const dead = !fs.existsSync(ticket) || !pidLive(pid) || (m && m.beat && age > STALE);
  if (dead) { for (const f of [info, ticket]) fs.rmSync(f, { force: true }); return 'dead'; }
  return m && m.beat ? 'live' : 'old';
}
// the waiting landing's heartbeat
export function beat(INFO, t) { try { const f = path.join(INFO, t + '.json'), n = new Date(); fs.utimesSync(f, n, n); } catch (e) { /* no info: no train */ } }
