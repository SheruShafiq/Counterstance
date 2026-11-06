// Dev-only: dry runs of several takes, one after another (never in parallel: the recorder holds a lock), a contact sheet each.
// dry.sh's twin for any machine: DRY=1 (no video), a still every N frames, the log in out/logs/<shot>.dry.log, the sheet out/dry/<shot>.jpg.
//   node dev/trailer/drybatch.mjs [--every 30] [--py python] shot1 shot2 ...     (names of files in shots/, without .js)
// One line per take: its errors (the page's and the shot's), its frames and time. Serve the snapshot first: node dev/trailer/snap.mjs
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const every = +opt('--every', 30), PY = opt('--py', process.env.PY || (process.platform === 'win32' ? 'python' : 'python3'));
// the stills and the dry run's sound go to a cache outside the repo, only the sheet into out/dry (2026-11-06: a dry run of a take whose
// stills were committed overwrote and deleted them, and a thousand stills sat uncommitted in the shared checkout)
const STILLS = process.env.CS_DRY_STILLS || path.join(os.homedir(), '.cs-trailer', 'dry');
fs.mkdirSync(path.join(HERE, 'out', 'logs'), { recursive: true }); fs.mkdirSync(path.join(HERE, 'out', 'dry'), { recursive: true }); fs.mkdirSync(STILLS, { recursive: true });
for (const s of args) {
  for (const f of fs.readdirSync(STILLS)) if (new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_\\d+\\.jpg$').test(f)) fs.unlinkSync(path.join(STILLS, f));
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(HERE, 'capture.mjs'), path.join(HERE, 'shots', s + '.js'), STILLS], { cwd: HERE, env: { ...process.env, DRY: '1', STILLS: String(every) }, encoding: 'utf8', maxBuffer: 64e6 });
  const log = (r.stdout || '') + (r.stderr || ''); fs.writeFileSync(path.join(HERE, 'out', 'logs', s + '.dry.log'), log);
  const res = log.split('\n').find((l) => l.startsWith(s + ' {'));
  const bad = log.split('\n').filter((l) => /pageerror|fatal|another recording/.test(l)).slice(0, 3).map((l) => l.slice(0, 220));
  let errs = ''; if (res) { try { const j = JSON.parse(res.slice(s.length + 1, res.lastIndexOf('}') + 1)); errs = j.errs.length ? ' errs: ' + j.errs.map((e) => String(e).split('\n')[0].slice(0, 160)).join(' | ') : ''; } catch (e) { errs = ' (result unreadable)'; } }
  const sh = spawnSync(PY, [path.join(HERE, 'drysheet.py'), s, '5', '384', STILLS], { encoding: 'utf8' });
  console.log(`${s}: ${res ? 'ran' : 'FAILED'} in ${((Date.now() - t0) / 1000).toFixed(0)} s${errs}${bad.length ? ' | ' + bad.join(' | ') : ''}${sh.status ? ' | no sheet' : ''}`);
}
