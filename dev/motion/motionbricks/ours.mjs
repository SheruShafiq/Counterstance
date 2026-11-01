// Our own poses as MotionBricks targets (HQ, 2026-11-01: "Targets from our own poses only"): kidPose standing and walking, and standing
// poses authored as channels on kidPose's stand (a look round, the weight on one leg), solved by the game's rig and written out as the
// bone directions and frames the SOMA writer (soma_pose.py) aims SOMA's bones along. Nothing here reads NVIDIA's sample clips.
//   node <this> <out.json>   (from the repo root)
import fs from 'node:fs';
import { loadGame, walkerStep, walker } from './rigvm.mjs';
const G = loadGame(), { V3 } = G, B = G.BUILD.gunner, out = {};
const vec = (v) => [+v.x.toFixed(5), +v.y.toFixed(5), +v.z.toFixed(5)], sub = (a, b) => a.clone().sub(b).normalize();
function frameOf(e, p) {
  const J = G.newJoints(); G.solveRig(e, J, p);
  const pf = new V3(), pr = new V3(); G.frame(e.yaw + p.yaw, pf, pr);
  return { root: [e.x, e.z], hip: vec(J.hip), pelvisF: vec(pf), chestF: vec(J.cF), spine: vec(J.torsoUp), neck: vec(sub(J.head, J.neck)), face: vec(J.faceF),
    armL: vec(sub(J.elL, J.shL)), foreL: vec(sub(J.haL, J.elL)), armR: vec(sub(J.elR, J.shR)), foreR: vec(sub(J.haR, J.elR)),
    thighL: vec(sub(J.knL, J.hpL)), shinL: vec(sub(J.ftL, J.knL)), thighR: vec(sub(J.knR, J.hpR)), shinR: vec(sub(J.ftR, J.knR)), ftL: vec(J.ftL), ftR: vec(J.ftR) };
}
// four frames at 30 Hz of a walker driven at speed v (0 standing), after a run-up so the gait is steady; edit: channels added on the pose
function take(v, edit, secs = 3) {
  const e = walker(G, B), dt = 1 / 120, frames = [];
  for (let s = 0; s < secs * 120 + 16; s++) { walkerStep(G, e, dt, 0, v, 6); if (s >= secs * 120 && (s - secs * 120) % 4 === 0) { const p = G.kidPose(e, {}); if (edit) for (const k in edit) p[k] += edit[k]; frames.push(frameOf(e, p)); } }
  return frames;
}
out.stand = take(0);
out.walk = take(1.2);
// a look round: the head well round and the chest a little with it (positive hdY turns the face to the right: dirIn)
out.lookL = take(0, { hdY: -1.05, cYaw: 0.28, yaw: 0.06 });
out.lookR = take(0, { hdY: 1.05, cYaw: -0.28, yaw: -0.06 });
// the weight on one leg: the hips over that foot and dropped on the other side, the free knee eased forward, the chest rolled back over
out.weightL = take(0, { hx: -0.07, hy: -0.025, pR: -0.07, roll: 0.05, fRz: 0.07, fRx: 0.03 });
out.weightR = take(0, { hx: 0.07, hy: -0.025, pR: 0.07, roll: -0.05, fLz: 0.07, fLx: -0.03 });
fs.writeFileSync(process.argv[2], JSON.stringify({ build: 'gunner', hipH: B.hipH, leg: B.th + B.sh, poses: out }));
console.log(Object.keys(out).map((k) => `${k} ${out[k].length}`).join(', '));
