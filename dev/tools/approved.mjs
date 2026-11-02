#!/usr/bin/env node
// Approved, locked (CS-232; AGENTS rule 12): every look the user approved, drawn again and compared with the frame kept when they
// approved it (dev/approved/<name>.png, listed with their words in dev/approved/manifest.json).
//   node dev/tools/approved.mjs                 draw and compare all; a shot that moved gets dev/shots/approved-diff-<name>.png
//                                               (approved | now | where it moved) and the exit code 1
//   node dev/tools/approved.mjs --only clyde-sheet,vee-sheet
//   node dev/tools/approved.mjs approve <name|all-new>   keep the shot just drawn as the approved one: ONLY with the user's yes
//                                               (all-new: the shots never locked yet, the first time a look goes in the manifest)
//   node dev/tools/approved.mjs list            each locked look and the user's words
// SwiftShader and seed 1 every time, so the same build draws the same pixels; a look that changes on purpose is shown to the user
// before and after, and their yes is the only thing that moves the lock (CS-232: "No silent re-approving").
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), DIR = path.join(ROOT, 'dev', 'approved'), M = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
if (args[0] === 'list') { for (const s of M.shots) console.log(`${s.name.padEnd(14)} ${fs.existsSync(path.join(DIR, s.name + '.png')) ? 'locked ' : 'NOT YET'}  ${s.approved}`); process.exit(0); }
if (args[0] === 'approve') {
  const which = args[1]; if (!which) { console.error('approve <name|all-new>'); process.exit(2); }
  for (const s of M.shots) {
    const dest = path.join(DIR, s.name + '.png'), src = path.join(SHOTS, s.file);
    if (which === 'all-new' ? fs.existsSync(dest) : s.name !== which) continue;
    if (!fs.existsSync(src)) { console.log(`${s.name}: no shot drawn yet (run the check first)`); continue; }
    fs.copyFileSync(src, dest); console.log(`${s.name}: locked from dev/shots/${s.file}`);
  }
  process.exit(0);
}
const i = args.indexOf('--only'), only = i >= 0 ? ['--arg', 'only=' + args[i + 1]] : [];
let out;
try { out = execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'run.mjs'), path.join(ROOT, 'dev', 'scenarios', 'approved.js'), '--swiftshader', '--seed', '1', ...only], { stdio: 'pipe', timeout: 600000 }).toString(); }
catch (e) { out = String(e.stdout || ''); if (!out.includes('"result"')) { console.log('the draw failed: ' + (String(e.stderr || e.message).split('\n').find(Boolean) || '')); process.exit(1); } }
const j = JSON.parse(out.slice(out.indexOf('{'))), r = j.result || {};
if (j.threw) { console.log('threw: ' + j.threw.split('\n')[0]); process.exit(1); }
let bad = 0;
for (const s of M.shots) { const x = r[s.name]; if (!x) continue;
  if (x.status === 'moved') bad++;
  console.log(`${x.status === 'same' ? 'same ' : x.status === 'moved' ? 'MOVED' : 'new  '} ${s.name.padEnd(14)} ${x.status === 'same' ? `(${x.pct}% of pixels)` : x.status === 'moved' ? `${x.why || x.pct + '% of pixels, mean ' + x.mean}: dev/shots/approved-diff-${s.name}.png` : x.status}`); }
if (bad) console.log(`\n${bad} approved look(s) moved. Show the user before and after; only their yes runs: node dev/tools/approved.mjs approve <name>`);
process.exit(bad ? 1 : 0);
