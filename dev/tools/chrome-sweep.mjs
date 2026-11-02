#!/usr/bin/env node
'use strict';
// Chrome's leftover copies of itself, swept. On a Mac every Chrome makes a clone of its app bundle (1-1.5 GB) in the user's temp
// folder, X/com.google.Chrome.code_sign_clone (Chromium's code_sign_clone_manager), and is meant to remove it on a clean quit;
// killed runs and a long-running Chrome leave them behind. Thirty piled up in 15 hours, 44 GB, and filled the Mac (the user,
// 2026-10-14: "Iam running out of storage here"; "don't wanna deal with this again"). So: a clone no process holds open, older than
// a few minutes (one being made right now isn't open yet), goes. Runs at every session start and at a run's first browser launch.
// node dev/tools/chrome-sweep.mjs [--dry]   (also: import { sweepChromeClones } from './chrome-sweep.mjs')
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const MIN_AGE_MS = 10 * 60 * 1000;

// Every Chromium app on the Mac uses its own folder (com.google.Chrome, .beta, .canary, Chromium...): all of them, by the suffix.
function cloneRoots() {
  let tmp; try { tmp = execFileSync('getconf', ['DARWIN_USER_TEMP_DIR'], { encoding: 'utf8' }).trim(); } catch (e) { return []; }
  const x = path.join(path.dirname(tmp.replace(/\/$/, '')), 'X');
  try { return fs.readdirSync(x).filter((n) => n.endsWith('.code_sign_clone')).map((n) => path.join(x, n)); } catch (e) { return []; }
}

// The clones some process has a file open in (the running Chrome executes from its own); lsof +D on just this folder is ~0.3 s.
// lsof exits 1 when nothing is open; anything else (missing, killed) is null: not knowing what's in use, nothing is removed.
function heldOpen(root) {
  let out = ''; try { out = execFileSync('lsof', ['-Fn', '+D', root], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 }); } catch (e) { if (e.status !== 1) return null; out = e.stdout || ''; }
  const held = new Set();
  for (const line of out.split('\n')) if (line[0] === 'n') { const rel = path.relative(root, line.slice(1)); const top = rel.split(path.sep)[0]; if (top && !top.startsWith('..')) held.add(top); }
  return held;
}

function dirBytes(p) {
  let n = 0;
  try { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) n += dirBytes(q); else if (e.isFile()) { try { n += fs.lstatSync(q).size; } catch (er) {} } } } catch (e) {}
  return n;
}

export function sweepChromeClones({ dry = false, now = Date.now() } = {}) {
  const gone = [];
  if (process.platform !== 'darwin') return { gone, bytes: 0 };
  let bytes = 0;
  for (const root of cloneRoots()) {
    let names; try { names = fs.readdirSync(root); } catch (e) { continue; }
    if (!names.length) continue;
    // /var is /private/var on a Mac and lsof reports the real path, so it's asked about the real one
    let held; try { held = heldOpen(fs.realpathSync(root)); } catch (e) { continue; }
    if (!held) continue;
    for (const n of names) {
      const p = path.join(root, n);
      let st; try { st = fs.statSync(p); } catch (e) { continue; }
      if (held.has(n) || now - st.mtimeMs < MIN_AGE_MS) continue;
      const b = dirBytes(p);
      if (!dry) { try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) { continue; } }
      gone.push(p); bytes += b;
    }
  }
  return { gone, bytes };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dry = process.argv.includes('--dry');
  const { gone, bytes } = sweepChromeClones({ dry });
  if (gone.length) console.log(`(chrome-sweep: ${dry ? 'would remove' : 'removed'} ${gone.length} leftover Chrome cop${gone.length === 1 ? 'y' : 'ies'}, ${(bytes / 1e9).toFixed(1)} GB)`);
}
