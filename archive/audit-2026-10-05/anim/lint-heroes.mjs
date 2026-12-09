// The clip lint as shipped measures BUILD.player and only anims.js. Re-run its IK test on the bodies actually played (BUILD.vee,
// BUILD.clyde from dress.js) and include Clyde's own clips (clyde.js lines 588-628, evaluated in the same context).
import vm from 'node:vm'; import fs from 'node:fs'; import * as THREE from '/Users/sheru/Documents/DEV_Personal/Counterstance/node_modules/three/build/three.module.js';
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const ctx = { THREE, console, Math, Date, Set, Map, Float32Array, performance: { now: () => 0 } }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext('const V3 = THREE.Vector3;', ctx);
for (const f of ['util', 'rig', 'anims']) vm.runInContext(fs.readFileSync(`${ROOT}/js/${f}.js`, 'utf8'), ctx);
const dress = fs.readFileSync(`${ROOT}/js/dress.js`, 'utf8'); for (const m of dress.matchAll(/^BUILD\.\w+ = \{.*\};/gm)) vm.runInContext(m[0], ctx);
const animsKeys = new Set(vm.runInContext('Object.keys(A)', ctx));
const cl = fs.readFileSync(`${ROOT}/js/clyde.js`, 'utf8').split('\n'); vm.runInContext('var ATTACKS = {};\n' + cl.slice(587, 628).filter((l) => /^(A\.|ATTACKS\.|  K\(|\]\);)/.test(l)).join('\n'), ctx);
const R = vm.runInContext('({ A, BUILD, solveRig, newJoints, basePose, copyPose, Animator, RigDebug, strikeT })', ctx);
const lint = (name, c, bk) => { const b = R.BUILD[bk], J = R.newJoints(), pose = R.basePose(), start = R.copyPose(R.A.STANCE); R.RigDebug.on = true; R.RigDebug.reset(); let fr = 0, cl = 0;
  for (let t = 0; t <= c.dur + 1e-6; t += 1 / 120) { R.Animator.evalClip(c, t, start, pose); const n0 = R.RigDebug.clamps; R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose } }, J); fr++; if (R.RigDebug.clamps > n0) cl++; }
  R.RigDebug.on = false; return { cl, fr, worst: +(R.RigDebug.worst * 100).toFixed(1) }; };
const rows = []; let tot = { player: 0, vee: 0 }, worse = 0;
for (const [name, c] of Object.entries(R.A)) { if (!c || !c.keys) continue; const own = !animsKeys.has(name);
  const p = lint(name, c, 'player'), v = lint(name, c, 'vee'), k = lint(name, c, 'clyde');
  if (!own) { tot.player += p.cl; tot.vee += v.cl; if (v.worst > p.worst + 0.5) worse++; }
  if (own || v.worst > p.worst + 2) rows.push(`${own ? '[clyde.js] ' : ''}${name}: player ${p.cl}/${p.fr} (${p.worst} cm) · vee ${v.cl}/${v.fr} (${v.worst} cm) · clyde ${k.cl}/${k.fr} (${k.worst} cm)`); }
console.log(`anims.js clips: clamped frames on BUILD.player ${tot.player}, on BUILD.vee ${tot.vee}; ${worse} clips clamp worse on Vee's real body`); console.log(rows.join('\n'));
