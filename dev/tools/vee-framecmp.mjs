// node dev/tools/vee-framecmp.mjs dirA dirB [dirC]: two vee-capture runs' frames (FRAMES=1), per take and camera: how many frames are
// byte-identical and, for the rest, the largest per-frame MSE (ffmpeg's psnr filter over the sequences). With dirC (a run under test):
// A and B are the same build captured twice (their difference is the run-to-run noise of cloth and hair), and C is held to it: every
// frame identical in A and B must be identical in C, and every other frame's MSE against A no larger than the largest A-B MSE of that
// take and camera. (2026-12-09, the figure's CPU pass.)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process';
const [A, B, C] = process.argv.slice(2);
const md5 = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const frames = (d, t) => fs.readdirSync(path.join(d, 'frames', t)).filter((f) => /\.jpg$/.test(f)).sort();
function mse(d1, d2, t) { // per-frame MSE (all channels) by ffmpeg
  const st = path.join(process.env.TEMP || '/tmp', 'vfc-' + process.pid + '.txt');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(d1, 'frames', t, '%04d.jpg'), '-i', path.join(d2, 'frames', t, '%04d.jpg'), '-lavfi', `psnr=stats_file=${st.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1\\\\:')}`, '-f', 'null', '-']);
  const out = fs.existsSync(st) ? fs.readFileSync(st, 'utf8').trim().split('\n').map((l) => +(/mse_avg:([\d.]+)/.exec(l) || [0, NaN])[1]) : []; fs.rmSync(st, { force: true }); return out;
}
let bad = 0;
for (const t of fs.readdirSync(path.join(A, 'frames')).sort()) {
  if (!fs.existsSync(path.join(B, 'frames', t))) continue;
  const fa = frames(A, t), ha = fa.map((f) => md5(path.join(A, 'frames', t, f))), hb = frames(B, t).map((f) => md5(path.join(B, 'frames', t, f)));
  const same = ha.map((h, i) => h === hb[i]), mAB = mse(A, B, t), maxAB = Math.max(0, ...mAB.filter((x, i) => !same[i] && x === x));
  let line = `${t.padEnd(26)} n ${fa.length}  A=B ${same.filter(Boolean).length}  maxMSE(A,B) ${maxAB.toFixed(3)}`;
  if (C) { const hc = frames(C, t).map((f) => md5(path.join(C, 'frames', t, f))), mAC = mse(A, C, t);
    const lost = same.filter((s, i) => s && hc[i] !== ha[i]).length, over = mAC.filter((x, i) => !same[i] && x > maxAB + 1e-9).length, maxAC = Math.max(0, ...mAC.filter((x) => x === x));
    line += `  |  A=C ${ha.filter((h, i) => h === hc[i]).length}  identical-in-noise lost ${lost}  over noise ${over}  maxMSE(A,C) ${maxAC.toFixed(3)}`; if (lost || over || hc.length !== ha.length) { bad++; line += '  <-- FAIL'; } }
  console.log(line);
}
if (C) { console.log(bad ? bad + ' take cameras outside the noise' : 'all inside the noise'); process.exitCode = bad ? 1 : 0; }
