// Dev-only: a kill filmed in the native core (cs-core.exe, invisible: a scripted run has no window on the screen), with each ragdoll:
// ragdoll.js's verlet one, the engine's at the game's 30 m/s² and at 9.8. One clip per kill, the columns side by side, as
// dev/tools/ragdoll-compare.mjs makes them in Chrome. At idle priority.
//   node dev/tools/ragdoll-native.mjs [--kills heavy,light,air,wall] [--place yard] [--out dev/look-2026-11-26/rag-native]
import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn, execFileSync } from 'child_process';
import { ROOT } from '../headless.mjs';

const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const kills = opt('--kills', 'heavy,light,air,wall').split(','), place = opt('--place', 'yard'), outBase = opt('--out', 'dev/look-2026-11-26/rag-native');
const exe = path.join(process.env.CARGO_TARGET_DIR || path.join(os.homedir(), '.cargo', 'target-cs-core'), 'release', 'cs-core.exe');
const RUNS = [{ name: 'verlet (ragdoll.js)', q: '' }, { name: 'core, 30 m/s²', q: 'rag=core' }, { name: 'core, 9.8 m/s²', q: 'rag=core&ragg=9.8' }];
const T0 = 6, FPS = 15, SECS = 2.6, tmp = path.join(ROOT, 'dev', 'shots', 'ragnative');

for (const kill of kills) {
  const cols = [];
  for (const [ri, run] of RUNS.entries()) {
    const dir = path.join(tmp, `${kill}-${ri}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const shots = []; for (let i = 0; i < SECS * FPS; i++) shots.push(`--shot=${path.join(dir, String(i).padStart(4, '0') + '.png')}@${(T0 + 0.3 + i / FPS).toFixed(3)}`);
    const a = ['engine/game/main.js', `--start=${place}`, '--hero=clyde', `--pre=dev/tools/ragdoll-native.js`, ...(run.q ? [`--q=${run.q}`] : []), '--width=960', '--height=720',
      `--eval=__ragKill('${kill}')@${T0}`, `--eval=__ragReport()@${T0 + SECS + 0.4}`, `--eval=core.quit()@${T0 + SECS + 1}`, ...shots, '--seconds=200', '--every=600'];
    // (at idle priority; the run quits itself once the report is out, --seconds is its cap)
    const log = await new Promise((ok) => { let out = ''; const c = spawn(exe, a, { cwd: ROOT, windowsHide: true }); try { os.setPriority(c.pid, os.constants.priority.PRIORITY_LOW); } catch (e) { /* (gone already) */ }
      c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); const kill = setTimeout(() => c.kill(), 240000); c.on('close', () => { clearTimeout(kill); ok(out); }); });
    for (const l of log.split('\n')) if (/\[rag\]|\[phys\]|rror/.test(l)) console.log(' ', l.trim().slice(0, 240));
    // (a frame the core didn't save, two due in one frame: the one before it stands in)
    for (let i = 0; i < SECS * FPS; i++) { const f = path.join(dir, String(i).padStart(4, '0') + '.png'); if (!fs.existsSync(f) && i > 0) { const prev = path.join(dir, String(i - 1).padStart(4, '0') + '.png'); if (fs.existsSync(prev)) fs.copyFileSync(prev, f); } }
    cols.push({ dir, name: run.name + ', native' });
  }
  const font = 'C\\:/Windows/Fonts/arial.ttf', ins = cols.flatMap((c) => ['-framerate', String(FPS), '-i', path.join(c.dir, '%04d.png')]);
  const lab = cols.map((c, i) => `[${i}:v]scale=480:-2,drawtext=fontfile='${font}':text='${c.name.replace(/[:']/g, '')}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.5[v${i}]`).join(';');
  const out = path.join(ROOT, `${outBase}-${kill}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', `${lab};${cols.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${cols.length}[o]`, '-map', '[o]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', out]);
  console.log(out);
}
