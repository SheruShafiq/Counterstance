// The game's rig in a vm for the MotionBricks tools (dev only): util.js, rig.js, anims.js and prologue.js's kidPose, as the browser runs
// them (classic scripts in one scope). Run from the repo root (the tools resolve js/ and three from the working directory).
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { createRequire } from 'node:module';

export const ROOT = process.cwd();
const THREE = await import(url.pathToFileURL(createRequire(path.join(ROOT, 'package.json')).resolve('three')).href);
export function loadGame() {
  const ctx = { THREE, console, Math, Date, Set, Map, Float32Array, performance: { now: () => 0 } }; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext('const V3 = THREE.Vector3;', ctx);
  for (const f of ['util', 'rig', 'anims']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  const pro = fs.readFileSync(path.join(ROOT, 'js', 'prologue.js'), 'utf8'), a = pro.indexOf('const _kp = basePose();'), b = pro.indexOf('\nclass Kid');
  if (a < 0 || b < a) throw new Error('kidPose moved in prologue.js');
  vm.runInContext(pro.slice(a, b), ctx, { filename: 'prologue.js (kidPose)' });
  return vm.runInContext('({ THREE, V3, BUILD, CHANNELS, solveRig, newJoints, basePose, copyPose, kidPose, gaitRate, damp, wrapAngle, RigDebug, frame, dirIn })', ctx);
}
// the walker's own step (prologue.js Kid.step without the world), for a body driven like a townsperson
export function walkerStep(G, e, dt, wx, wz, acc) {
  e.vx = G.damp(e.vx, wx, acc, dt); e.vz = G.damp(e.vz, wz, acc, dt); e.x += e.vx * dt; e.z += e.vz * dt; e.time += dt;
  const v = Math.hypot(e.vx, e.vz); if (v > 0.08) e.yaw += G.wrapAngle(Math.atan2(e.vx, e.vz) - e.yaw) * (1 - Math.exp(-10 * dt));
  if (v > 0.03) e.runPhase += G.gaitRate(v / (e.scale * (e.build.th + e.build.sh) / 0.96)) * dt;
}
export const walker = (G, build) => ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, runPhase: 0, time: 0, sway: 0, age: 'adult', act: null, post: null, lookAt: null, build, scale: 1 });
