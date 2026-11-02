#!/usr/bin/env node
// After every Edit or Write of a .js/.mjs file: node --check it, so a syntax error comes back to the session at once, not 20 minutes
// into a landing's full check (HQ, 2026-11-02, from the tooling research the user asked for: "Feel free to do big and wide research on
// all tooling thatd help improve your output and processes"). A PostToolUse hook: exit 2 hands stderr back to the model; the edit stays.
import { spawnSync } from 'node:child_process';
let raw = '';
process.stdin.on('data', d => raw += d).on('end', () => {
  let ev; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  const f = (ev.tool_input || {}).file_path || '';
  if (!/\.(m?js)$/i.test(f)) process.exit(0);
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8', windowsHide: true });
  if (r.status === 0 || r.error) process.exit(0);
  process.stderr.write('node --check failed on ' + f + ' (the edit is on disk; fix it before anything else):\n' + (r.stderr || '').slice(0, 2000) + '\n');
  process.exit(2);
});
