#!/usr/bin/env node
// Capture on paste: at the end of every turn, whatever the user pasted into this session's chat (images, the files they named, every link)
// is kept in the repo by node dev/tools/preserve.mjs --session <this transcript>, under dev/refs/chat/, committed and pushed through
// safe-commit when there is something new. The user, 2026-10-15, after references given in chat were lost with a machine: "we are
// putting as much as possible on git for future too, idc how much storage it costs"; "I really dont wanna deal with this again".
// A Stop hook: it never blocks the turn (always exit 0); nothing new costs about two seconds, something new costs one small commit.
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let raw = '';
process.stdin.on('data', (d) => raw += d).on('end', () => {
  let ev; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  const t = ev.transcript_path;
  if (!t || !fs.existsSync(t) || ev.stop_hook_active) process.exit(0);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'preserve.mjs'), '--session', t, '--links'], { cwd: ROOT, encoding: 'utf8', timeout: 280000 });
  const kept = (r.stdout || '').split('\n').filter((l) => /^(committed|pushed|chats:)/.test(l)).join(' · ');
  if (/committed/.test(r.stdout || '')) process.stdout.write(`capture on paste: ${kept}\n`);
  if (r.status !== 0 && r.stderr) process.stderr.write(`capture on paste did not finish: ${r.stderr.trim().split('\n').pop()}\n`);
  process.exit(0);
});
