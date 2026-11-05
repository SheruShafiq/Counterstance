// Dev-only: run a heavy job in the machine's one check slot, between checks, never beside one.
//   node dev/tools/slot.mjs [--first] -- <command> [args...]
// The check slot (safe-commit.mjs, 2026-10-28) keeps two full checks off this Mac at once; a heavy job of a lane's own (the iPhone
// simulator, a playthrough, a measurement) beside a check overloaded it the same way: 2026-10-29, 13:01, the simulator booted for a
// phone measurement while a landing's check ran, the load went past 35, the check's co-op scripts timed out, and the measurement
// itself was worth nothing at that load (memory: measure perf on a quiet Mac). So a heavy job takes a ticket in the same first come,
// first served queue, runs when the slot is its own, and frees it when it ends; --first is HQ's call only, as safe-commit's.
// Light runs (one scenario, a pose sheet) don't need it; anything that boots the simulator, several browsers or a whole playthrough does.
// Landings go first (HQ's Review 2, 2026-10-29: thirteen in the queue, waits of 3.3 hours, measurements a third of it and between every
// two landings, so no train could form): a job's ticket sorts after every landing's ('9' before its time, a landing's starts with its time,
// --first's with '0'); after an hour's wait it takes its own time's place again, so a busy evening can't starve it.
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const argv = process.argv.slice(2), dash = argv.indexOf('--'), cmd = dash < 0 ? [] : argv.slice(dash + 1), pre = argv.slice(0, dash < 0 ? argv.length : dash), first = pre.includes('--first');
// A limit on the job (HQ, 2026-10-30: roof-music-coop.mjs hung at 0% CPU and held the slot from 01:24 to 09:53, eight landings behind it, two
// of them refused after six hours): 45 minutes by default, --minutes N for a longer job (two hours at most); past it the job's whole process
// group is stopped (its browsers too: it runs detached, in a group of its own) and the slot is freed.
const mi = pre.indexOf('--minutes'), LIMIT = Math.min(120, +(mi >= 0 ? pre[mi + 1] : 0) || 45) * 60e3;
if (!cmd.length) { console.error('usage: node dev/tools/slot.mjs [--first] [--minutes N] -- <command> [args...]'); process.exit(2); }
const SLOT = path.join(os.tmpdir(), 'counterstance-check-slot'), SLOT_PID = path.join(SLOT, 'pid'), Q = path.join(os.tmpdir(), 'counterstance-check-queue');
fs.mkdirSync(Q, { recursive: true });
const t0 = Date.now(); let me = `${first ? '0' : '9'}${t0}-${process.pid}`; fs.writeFileSync(path.join(Q, me), '');
let child = null;
const freeSlot = () => { try { if (+fs.readFileSync(SLOT_PID, 'utf8') === process.pid) fs.rmSync(SLOT, { recursive: true, force: true }); } catch (e) { /* not ours */ } };
process.on('exit', () => { fs.rmSync(path.join(Q, me), { force: true }); freeSlot(); });
const stop = (sig) => { if (child) try { process.kill(-child.pid, sig); } catch (e) { try { child.kill(sig); } catch (e2) { /* gone */ } } };
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { stop(sig); process.exit(130); });
const live = (n) => { try { process.kill(+n.split('-')[1], 0); return true; } catch (e) { if (e.code === 'EPERM') return true; fs.rmSync(path.join(Q, n), { force: true }); return false; } };
let told = -1;
for (;;) {
  const line = fs.readdirSync(Q).filter(live).sort(), ahead = line.indexOf(me);
  if (ahead === 0) {
    try { fs.mkdirSync(SLOT); fs.writeFileSync(SLOT_PID, String(process.pid)); fs.rmSync(path.join(Q, me), { force: true }); break; } catch (e) { /* held */ }
    let pid = 0, age = 0; try { pid = +fs.readFileSync(SLOT_PID, 'utf8'); } catch (e) { /* not written yet */ } try { age = Date.now() - fs.statSync(SLOT).mtimeMs; } catch (e) { continue; }
    let alive = false; if (pid) { try { process.kill(pid, 0); alive = true; } catch (e) { alive = e.code === 'EPERM'; } }
    if (!alive && age > 10e3) { fs.rmSync(SLOT, { recursive: true, force: true }); continue; }
  }
  if (me[0] === '9' && Date.now() - t0 > 3600e3) { const back = `${t0}-${process.pid}`; try { fs.renameSync(path.join(Q, me), path.join(Q, back)); me = back; console.error('slot.mjs: waited an hour behind landings: back in its own place in the queue'); } catch (e) { /* tried again next turn */ } }
  if (ahead !== told) { told = ahead; console.error(`slot.mjs: waiting for the check slot: ${ahead > 0 ? ahead + ' ahead in the queue' : "the running check's to finish"}`); }
  // sixteen hours, as safe-commit's since 1c6706c8 (HQ, 2026-11-05: the QA lane's solo run gave up at six with 17 landings queued)
  if (Date.now() - t0 > 16 * 3600e3) { console.error('slot.mjs: waited sixteen hours for the check slot: not run'); process.exit(1); }
  await new Promise((r) => setTimeout(r, 5000));
}
console.error(`slot.mjs: the slot is this job's (waited ${Math.round((Date.now() - t0) / 1000)} s): ${cmd.join(' ')}`);
child = spawn(cmd[0], cmd.slice(1), { stdio: 'inherit', env: { ...process.env, CS_SLOT: '1' }, detached: true }); // (its browsers are the slot's own: headless.mjs's memory wait passes them)
const limit = setTimeout(() => { console.error(`slot.mjs: the job ran past ${LIMIT / 60e3} minutes: stopped, the slot freed (--minutes N for a longer one)`); stop('SIGTERM'); setTimeout(() => { stop('SIGKILL'); process.exit(124); }, 10e3); }, LIMIT);
child.on('exit', (code, sig) => { clearTimeout(limit); process.exit(code ?? (sig ? 130 : 1)); });
