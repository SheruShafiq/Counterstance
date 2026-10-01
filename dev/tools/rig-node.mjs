// The game's own rig in Node (dev only): util.js, rig.js and anims.js evaluated in a context with three, exactly as the
// browser runs them (classic scripts sharing one global scope). Tools use it to solve poses with the real solver, so a
// number measured here is the number the game produces. Nothing that draws is touched (Figure, Ribbon... need the page).
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import * as THREE from 'three';

export const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
export function loadRig() {
  const ctx = { THREE, console, Math, Date, Set, Map, Float32Array, performance: { now: () => 0 } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext('const V3 = THREE.Vector3;', ctx);
  for (const f of ['util', 'rig', 'anims']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  return vm.runInContext('({ THREE, V3, CHANNELS, ANGLE_CH, BUILD, solveRig, newJoints, basePose, copyPose, P, PD, clip, K, A, Animator, d2r, ik3, RigDebug, strikeT })', ctx);
}
