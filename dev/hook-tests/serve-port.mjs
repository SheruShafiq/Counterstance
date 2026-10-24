#!/usr/bin/env node
// Dev-only: dev/serve.mjs's port pick (2026-10-24: `npm run dev -- 8771` had npm append 8771 AFTER the script's own 8770, and the
// first number won, so the busy-port hint it printed could never work). One number is the port; with two (npm's append) the last
// wins; the busy message's `npm run dev -- N+1` is true. dev/check.mjs runs it.
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SERVE = path.join(ROOT, 'dev', 'serve.mjs');
const kids = new Set();
process.on('exit', () => { for (const k of kids) { try { k.kill(); } catch (e) { /* already gone */ } } });
// resolves on the listen line ('Counterstance on http://localhost:N') or on the exit, whichever comes first
const run = (args) => new Promise((resolve) => {
  const k = spawn(process.execPath, [SERVE, ...args.map(String)], { stdio: ['ignore', 'pipe', 'pipe'] });
  kids.add(k);
  let out = '', settled = false;
  const done = () => { if (!settled) { settled = true; clearTimeout(t); k.kill(); resolve({ out, port: out.match(/localhost:(\d+)/)?.[1] || '' }); } };
  const t = setTimeout(done, 10000);
  k.stdout.on('data', (d) => { out += d; if (/localhost:\d+/.test(out)) done(); });
  k.stderr.on('data', (d) => { out += d; });
  k.on('exit', done);
});

const bad = [];
let b = 0; // the port npm's append picked (another session's servers can hold a pair: three tries)
for (const base of [8920, 8940, 8960]) { const r = await run([base + 1, base + 2]); if (r.port === String(base + 2)) { b = base + 2; break; } }
if (!b) bad.push('`serve.mjs 8x1 8x2` (npm run dev -- 8x2): the last number did not win (or no free pair in 8921-8962)');
else {
  let single = false;
  for (const p of [b + 2, b + 4, b + 6]) if ((await run([p])).port === String(p)) { single = true; break; }
  if (!single) bad.push('a single number not taken as the port');
  const hold = spawn(process.execPath, [SERVE, String(b)], { stdio: ['ignore', 'pipe', 'pipe'] }); kids.add(hold);
  await new Promise((r) => hold.stdout.once('data', r)); // up before the clash
  const clash = await run([b]); // serve.mjs exits on EADDRINUSE
  if (!new RegExp(`Port ${b} is busy[\\s\\S]*npm run dev -- ${b + 1}`).test(clash.out)) bad.push(`the busy message wrong: ${clash.out.trim().split('\n')[0]}`);
  hold.kill();
}
if (bad.length) { console.log('serve port: ' + bad.join(' · ')); process.exit(1); }
console.log("serve port: npm's appended number wins, one number is the port, the busy hint is true");
