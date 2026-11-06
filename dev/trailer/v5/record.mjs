// Dev-only: record v5's takes for real, one after another (the recorder holds a lock: never in parallel), at 4K by default (SCALE=2:
// capture.mjs, the game's own Ultra at 2160p). Each take → out/v5/raw/<take>.mp4 + .wav, its log → out/logs/<take>.log.
//   node dev/trailer/v5/record.mjs [take ...]        (no names: every take in the cut, in its order)
// Serve the snapshot of main first: node dev/trailer/snap.mjs
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), TR = path.join(HERE, '..');
const cut = JSON.parse(fs.readFileSync(path.join(HERE, 'cut.json'), 'utf8'));
const takes = process.argv.slice(2).length ? process.argv.slice(2) : [...new Set(cut.shots.filter((s) => s.take).map((s) => s.take))];
const RAW = path.join(TR, cut.raw || 'out/v5/raw'); fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(path.join(TR, 'out', 'logs'), { recursive: true });
for (const s of takes) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(TR, 'capture.mjs'), path.join(TR, 'shots', s + '.js'), RAW], { cwd: TR, env: { ...process.env, SCALE: process.env.SCALE || '2' }, encoding: 'utf8', maxBuffer: 64e6 });
  const log = (r.stdout || '') + (r.stderr || ''); fs.writeFileSync(path.join(TR, 'out', 'logs', s + '.log'), log);
  const res = log.split('\n').find((l) => l.startsWith(s + ' {')), frame = log.split('\n').find((l) => l.startsWith('frame '));
  let errs = ''; if (res) { try { const j = JSON.parse(res.slice(s.length + 1, res.lastIndexOf('}') + 1)); errs = j.errs.length ? ' errs: ' + j.errs.map((e) => String(e).split('\n')[0].slice(0, 160)).join(' | ') : ''; } catch (e) { errs = ' (result unreadable)'; } }
  const mp4 = path.join(RAW, s + '.mp4'), mb = fs.existsSync(mp4) ? (fs.statSync(mp4).size / 1e6).toFixed(0) + ' MB' : 'no video';
  console.log(`${s}: ${res ? 'recorded' : 'FAILED'} in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${mb}${frame ? ' ' + frame.slice(6) : ''}${errs}`);
}
