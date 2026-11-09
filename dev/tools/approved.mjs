#!/usr/bin/env node
// Approved, locked (CS-232; AGENTS rule 12): every look the user approved, drawn again and compared with the frame kept when they
// approved it (dev/approved/<name>.png, listed with their words in dev/approved/manifest.json).
//   node dev/tools/approved.mjs                 draw and compare all; a shot that moved gets dev/shots/approved-diff-<name>.png
//                                               (approved | now | where it moved) and the exit code 1
//   node dev/tools/approved.mjs --only clyde-sheet,vee-sheet
//   node dev/tools/approved.mjs approve <name|all-new> [--at <commit>]   lock it, drawn from a clean archive of HEAD (or the commit): ONLY with the user's yes
//                                               (all-new: the shots never locked yet, the first time a look goes in the manifest)
//   node dev/tools/approved.mjs list            each locked look and the user's words
// SwiftShader and seed 1 every time, so the same build draws the same pixels; a look that changes on purpose is shown to the user
// before and after, and their yes is the only thing that moves the lock (CS-232: "No silent re-approving").
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import os from 'node:os';
import { ROOT, SHOTS } from '../headless.mjs';

const args = process.argv.slice(2), DIR = path.join(ROOT, 'dev', 'approved'), M = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
if (args[0] === 'list') { for (const s of M.shots) console.log(`${s.name.padEnd(14)} ${fs.existsSync(path.join(DIR, s.name + '.png')) ? 'locked ' : 'NOT YET'}  ${s.approved}`); process.exit(0); }
// approve: the lock is drawn from a clean archive of a commit (HEAD, or --at <commit>), never from the working copy, and the commit is kept
// beside it (<name>.lock.json: the commit, the PNG's sha256); the check's 'approved locks' fails on a lock without one. Why (HQ,
// 2026-11-05): 09ee73a6's clyde-parry lock was copied from a draw of a dirty working copy, so no committed tree drew it (9.7% off).
if (args[0] === 'approve') {
  const which = args[1]; if (!which) { console.error('approve <name|all-new> [--at <commit>]'); process.exit(2); }
  const want = M.shots.filter((s) => which === 'all-new' ? !fs.existsSync(path.join(DIR, s.name + '.png')) : s.name === which);
  if (!want.length) { console.log(`nothing to lock (${which}): node dev/tools/approved.mjs list`); process.exit(2); }
  const ai = args.indexOf('--at'), commit = execFileSync('git', ['rev-parse', '--verify', (ai >= 0 ? args[ai + 1] : 'HEAD') + '^{commit}'], { cwd: ROOT }).toString().trim();
  // the commit's tree, unpacked fresh (the refs and the bundle left out: never drawn), node_modules linked in; tar by a relative name
  // (Git Bash's GNU tar reads 'C:' in a path as a remote host)
  const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-lock-')), tar = path.join(tree, 'tree.tar');
  try {
    execFileSync('git', ['archive', '--format=tar', '-o', tar, commit, '--', '.', ':!dev/refs', ':!dist'], { cwd: ROOT, stdio: 'pipe' });
    execFileSync('tar', ['-xf', 'tree.tar'], { cwd: tree, stdio: 'pipe' }); fs.rmSync(tar);
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tree, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir'); fs.mkdirSync(path.join(tree, 'dev', 'shots'), { recursive: true });
    let out = ''; try { out = execFileSync(process.execPath, [path.join(tree, 'dev', 'tools', 'run.mjs'), path.join(tree, 'dev', 'scenarios', 'approved.js'), '--swiftshader', '--seed', '1', '--arg', 'only=' + want.map((s) => s.name).join(',')], { cwd: tree, stdio: 'pipe', timeout: 900000 }).toString(); }
    catch (e) { out = String(e.stdout || ''); }
    for (const s of want) {
      const src = path.join(tree, 'dev', 'shots', s.file), dest = path.join(DIR, s.name + '.png');
      if (!fs.existsSync(src)) { console.log(`${s.name}: ${commit.slice(0, 8)} drew no shot (${(out.match(/"threw": "[^"]*/) || [''])[0].slice(0, 200)})`); continue; }
      fs.copyFileSync(src, dest);
      const sha256 = crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex');
      fs.writeFileSync(path.join(DIR, s.name + '.lock.json'), JSON.stringify({ commit, sha256, drawn: new Date().toISOString(), how: 'node dev/tools/approved.mjs approve: SwiftShader, seed 1, a clean git archive of the commit' }, null, 1) + '\n');
      console.log(`${s.name}: locked from a clean archive of ${commit.slice(0, 8)}`);
    }
  } finally { try { fs.unlinkSync(path.join(tree, 'node_modules')); } catch (e) { /* (never linked) */ } fs.rmSync(tree, { recursive: true, force: true }); fs.rmSync(tar, { force: true }); }
  process.exit(0);
}
const i = args.indexOf('--only'), only = i >= 0 ? ['--arg', 'only=' + args[i + 1]] : [];
// the draw as a function: a shot that moved is drawn once more before it counts (the art lane, 2026-11-09: clyde-parry read 12.8% on a
// clean archive under ~20 Chrome processes and 0% on a quiet one, the same parry a frame or two apart plus the rain; a real change moves
// both draws, load noise rarely the same way twice)
const draw = (extra) => { let out;
try { out = execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'run.mjs'), path.join(ROOT, 'dev', 'scenarios', 'approved.js'), '--swiftshader', '--seed', '1', ...extra], { stdio: 'pipe', timeout: 600000 }).toString(); }
catch (e) { out = String(e.stdout || ''); if (!out.includes('"result"')) { console.log('the draw failed: ' + (String(e.stderr || e.message).split('\n').find(Boolean) || '')); process.exit(1); } }
const j = JSON.parse(out.slice(out.indexOf('{'))); if (j.threw) { console.log('threw: ' + j.threw.split('\n')[0]); process.exit(1); } return j.result || {}; };
const r = draw(only), moved = M.shots.filter((s) => r[s.name] && r[s.name].status === 'moved').map((s) => s.name);
if (moved.length) { const r2 = draw(['--arg', 'only=' + moved.join(',')]); for (const n of moved) { const a = r[n], b = r2[n]; if (b && b.status === 'same') r[n] = { ...b, status: 'same', note: `the second draw; the first moved ${a.pct}%, load noise` }; } }
let bad = 0;
for (const s of M.shots) { const x = r[s.name]; if (!x) continue;
  if (x.status === 'moved') bad++;
  console.log(`${x.status === 'same' ? 'same ' : x.status === 'moved' ? 'MOVED' : 'new  '} ${s.name.padEnd(14)} ${x.status === 'same' ? `(${x.pct}% of pixels${x.note ? '; ' + x.note : ''})` : x.status === 'moved' ? `${x.why || x.pct + '% of pixels, mean ' + x.mean}: dev/shots/approved-diff-${s.name}.png` : x.status}`); }
if (bad) console.log(`\n${bad} approved look(s) moved. Show the user before and after; only their yes runs: node dev/tools/approved.mjs approve <name>`);
process.exit(bad ? 1 : 0);
