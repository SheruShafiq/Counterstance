#!/usr/bin/env node
// PROTOTYPE (audit, 2026-10-05; not in the repo): "posing an LLM can see", with no browser and no GPU.
// The game's own rig in Node (dev/tools/rig-node.mjs) solves a clip at chosen moments; this draws each moment as three
// orthographic stick views (side, front, top) with the blade, IK clamps in red, the blade tip's path, the ground, and
// prints a compact numeric table. With --patch, a JS file run in the rig's context changes clips first (an edit the
// session is trying), and the unpatched pose is drawn underneath in grey with per-joint deltas in cm: a pose diff.
//   node pose-sheet.mjs slash1 [slash2 ...] [--frames keys|N] [--build player] [--patch edit.js] [--out sheet.png]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadRig, ROOT } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/tools/rig-node.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const clips = args.filter((a, i) => !a.startsWith('--') && (i === 0 || !args[i - 1].startsWith('--')));
const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = opt('--out', path.join(HERE, 'pose-sheet.png')), buildKey = opt('--build', 'player'), framesOpt = opt('--frames', 'keys');
const patch = opt('--patch', null);
const t0 = performance.now();

const base = loadRig();                       // the code as it is
const edit = patch ? loadRig() : null;        // the code with the session's edit applied
if (edit) { const vm = await import('node:vm'); /* run the patch where the rig's globals live */
  const src = fs.readFileSync(patch, 'utf8'); const fn = new Function('R', 'with (R) {\n' + src + '\n}'); fn(edit); }
const K = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
const LIMB = { haR: 'armR', haL: 'armL', ftR: 'legR', ftL: 'legL' };

function solveAt(R, c, t) {
  const b = R.BUILD[buildKey], J = R.newJoints(), pose = R.basePose(), start = R.copyPose(R.A.STANCE || R.basePose());
  R.RigDebug.on = true; R.RigDebug.reset();
  R.Animator.evalClip(c, t, start, pose);
  R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, J);
  const clamps = {}; for (const [j, cm] of R.RigDebug.by) for (const k of ['haR', 'haL', 'ftR', 'ftL']) if (J[k] === j) clamps[LIMB[k]] = +(cm * 100).toFixed(1);
  R.RigDebug.on = false;
  // hero-local: forward = +z, right = -x, up = +y (rig.js frame(): yaw 0)
  const P = {}; for (const k of K) P[k] = [+(-J[k].x).toFixed(4), +J[k].y.toFixed(4), +J[k].z.toFixed(4)]; // [right, up, fwd]
  return { P, clamps, pose };
}
const deg = (r) => Math.round(r * 180 / Math.PI);
const sheet = [], lines = [];
for (const name of clips) {
  const asClip = (R, x) => x && !x.keys && x.hy !== undefined ? R.clip(0.1, [R.K(0.001, x, 'snap'), R.K(0.1, x)]) : x; // a static pose: held
  const c = asClip(edit || base, (edit || base).A[name]), c0 = asClip(base, base.A[name]);
  if (!c || !c.keys) { lines.push(`${name}: no such clip in anims.js (clips defined in other files, e.g. clyde.js, aren't loaded by rig-node)`); continue; }
  const strike = (edit || base).strikeT(c);
  let times;
  if (framesOpt === 'keys') { times = [0, ...c.keys.map((k) => k.t)]; if (strike !== null) times.push(strike - 0.02, strike + 0.03); }
  else { const n = +framesOpt; times = n === 1 ? [strike ?? c.dur / 2] : Array.from({ length: n }, (_, i) => (c.dur * i) / (n - 1)); }
  times = [...new Set(times.map((t) => +Math.max(0, Math.min(c.dur, t)).toFixed(3)))].sort((a, b) => a - b);
  // the tip's path through the whole clip at 120 Hz (for the trail and the speed)
  const path3 = []; for (let t = 0; t <= c.dur + 1e-6; t += 1 / 120) path3.push(solveAt(edit || base, c, t).P.tip);
  const speedAt = (t) => { const i = Math.min(path3.length - 2, Math.round(t * 120)); const a = path3[Math.max(0, Math.min(path3.length - 1, i - 1))], b = path3[Math.max(0, Math.min(path3.length - 1, i + 1))]; return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 60; };
  const frames = times.map((t) => {
    const s = solveAt(edit || base, c, t), g = edit && c0 ? solveAt(base, c0, t) : null;
    const key = c.keys.find((k) => Math.abs(k.t - t) < 1e-3);
    const label = (strike !== null && Math.abs(t - strike) < 1e-3 ? 'STRIKE ' : key ? 'key ' : '') + 't=' + t.toFixed(3);
    let delta = null; if (g) { let worst = 0, wk = ''; for (const k of K) { const d = Math.hypot(...s.P[k].map((v, i) => v - g.P[k][i])); if (d > worst) { worst = d; wk = k; } } delta = { worstCm: +(worst * 100).toFixed(1), joint: wk }; }
    return { t, label, P: s.P, ghost: g && g.P, clamps: s.clamps, delta, lean: deg(s.pose.lean || 0), hy: +(s.pose.hy || 0).toFixed(2), speed: +speedAt(t).toFixed(1) };
  });
  sheet.push({ name, dur: c.dur, strike, frames, trail: path3 });
  lines.push(`${name} (${c.dur.toFixed(2)} s, strike ${strike === null ? 'none' : strike.toFixed(3)})`);
  lines.push('  t      label   hipY  lean  tip[right,up,fwd] m     tip m/s  hands[R]            IK clamps' + (edit ? '   moved by the edit' : ''));
  for (const f of frames) lines.push(`  ${f.t.toFixed(3)}  ${(f.label.split(' ')[0].startsWith('t=') ? '' : f.label.split(' ')[0]).padEnd(6)}  ${String(f.hy).padStart(5)}  ${String(f.lean).padStart(4)}°  [${f.P.tip.map((v) => v.toFixed(2)).join(',')}]`.padEnd(64) + `${String(f.speed).padStart(6)}   [${f.P.haR.map((v) => v.toFixed(2)).join(',')}]  ${Object.entries(f.clamps).map(([k, v]) => k + ' ' + v + 'cm').join(' ') || '-'}` + (f.delta ? `   ${f.delta.worstCm} cm (${f.delta.joint})` : ''));
}
const json = path.join(HERE, 'pose-sheet.json'); fs.writeFileSync(json, JSON.stringify({ sheet }));
const py = path.join(ROOT, 'dev', '.venv', 'bin', 'python');
execFileSync(py, [path.join(HERE, 'pose-draw.py'), json, OUT]);
const { size } = fs.statSync(OUT); const dim = execFileSync(py, ['-c', `from PIL import Image; im=Image.open('${OUT}'); print(im.size[0], im.size[1])`]).toString().trim().split(' ').map(Number);
const scale = Math.min(1, 1568 / Math.max(...dim)), tok = Math.round((dim[0] * scale) * (dim[1] * scale) / 750);
console.log(lines.join('\n'));
console.log(`\n→ ${OUT}  ${dim[0]}×${dim[1]} px, ${Math.round(size / 1024)} KB, ~${tok} image tokens · ${((performance.now() - t0) / 1000).toFixed(2)} s, no browser`);
