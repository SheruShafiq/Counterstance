// her lowering him: his keys authored, hers solved against his joints (her frame: she at the origin facing +z; he at his root/yaw)
import { R, loc } from 'file:///D:/code/MeProjects/Counterstance/dev/tools/pose-lib.mjs';
import { solvePose, asPD } from 'file:///D:/code/MeProjects/Counterstance/dev/tools/pose-solve.mjs';
const BV = R.BUILD.vee, BC = R.BUILD.clyde, V3 = R.V3, PD = (o) => R.PD(o, R.basePose()), hipC = BC.hipH;
const J = (pose, b, x = 0, z = 0, yaw = 0) => { const j = R.newJoints(); R.solveRig({ x, y: 0, z, yaw, build: b, anim: { pose } }, j); return j; };
const T = (v) => [-v.x, v.z, v.y]; // world → her body terms
// his keys
export const H1 = PD({ hy: -0.22, lean: 22, kR: -15, kL: 15, hdP: 45, hdY: 30, rR: 0.2, aR: 80, yR: -0.58, rL: 0.2, aL: -80, yL: -0.58, fRx: 0.11, fLx: -0.11, fRz: 0.04, fLz: -0.04 });
export const H2 = PD({ hy: -hipC + 0.2, lean: -45, hdP: -12, hdY: 40, rR: 0.3, aR: 60, yR: -0.42, rL: 0.28, aL: -100, yL: -0.4, fRx: 0.13, fLx: -0.12, fRz: 0.55, fLz: 0.45, fRy: 0, fLy: 0, kR: 10, kL: -10 });
export const H3 = PD({ hy: -hipC + 0.12, lean: -84, hdP: -6, hdY: 62, rR: 0.32, aR: 110, yR: -0.08, rL: 0.3, aL: -60, yL: -0.06, fRx: 0.14, fLx: -0.12, fRz: hipC * 0.9, fLz: hipC * 0.88, fRy: 0.04, fLy: 0.04 });
// his final root in her frame and the path to it
export const C0 = { x: 0, z: 0.42, yaw: Math.PI }, CF = { x: -0.55, z: 0.32, yaw: Math.PI * 1.5 };
const lerp = (a, b, t) => a + (b - a) * t;
const at = (u) => ({ x: lerp(C0.x, CF.x, u), z: lerp(C0.z, CF.z, u), yaw: lerp(C0.yaw, CF.yaw, u) });
const KN = { hy: -BV.hipH * 0.45, fRx: 0.14, fRz: 0.42, fRy: 0, fLx: -0.12, fLz: -0.5, fLy: 0.02, tL: 40, grip: 0 };
function her(name, hisPose, hisAt, goals, ch, prior) {
  const j = J(hisPose, BC, hisAt.x, hisAt.z, hisAt.yaw); const g = goals(j);
  const s = solvePose({ build: 'vee', goals: g, ch: { ...ch }, prior: prior || R.basePose(), iters: 140 });
  const h = J(s.pose, BV); const d = (a, b) => (a.distanceTo(b) * 100).toFixed(1);
  console.log(name, s.misses.join('; ')); console.log(`  ${name} =`, asPD(s.pose)); return { s, j, h, d };
}
// W2: kneeling, the left hand under his neck, the right with the blade resting on the ground, looking at him
const a2 = at(0.85);
const EL = (j, k) => ({ elbow: 'L', at: [-0.3, 0.15, 0.45 - 0.1 * k], w: 0.15 });
const w2 = her('W2', H2, a2, (j) => [EL(j, 0), { hand: 'L', at: T(j.neck.clone().add(new V3(0, -0.07, 0))) }, { hand: 'R', at: [0.36, 0.22, 0.55] }, { blade: [0.45, 0.65, -0.42], w: 0.8 }, { look: T(j.head), w: 0.15 }], { ...KN, sR: 0, sL: 0, lean: 16, cLean: 4, hz: 0.02, hx: 0, roll: -4, yaw: -8, cYaw: -6, hdP: 30, hdY: -18 });
const w3 = her('W3', H3, CF, (j) => [EL(j, 1), { hand: 'L', at: T(j.head.clone().add(new V3(0, 0.02, 0)).add(j.cRt.clone().multiplyScalar(0))) }, { hand: 'R', at: [0.38, 0.22, 0.52] }, { blade: [0.45, 0.65, -0.42], w: 0.8 }, { look: T(j.head), w: 0.15 }], { ...KN, sR: 0, sL: 0, lean: 62, cLean: 6, hz: 0.02, hx: 0, roll: -6, yaw: -12, cYaw: -10, hdP: 20, hdY: -22 }, w2.s.pose);
const w4 = her('W4', H3, CF, (j) => [EL(j, 1), { hand: 'L', at: T(j.head.clone().addScaledVector(j.faceF, 0.09).add(new V3(0, 0.05, 0))) }, { hand: 'R', at: [0.38, 0.22, 0.52] }, { blade: [0.45, 0.65, -0.42], w: 0.8 }, { look: T(j.head), w: 0.15 }], { ...KN, sR: 0, sL: 0, lean: 62, cLean: 6, hz: 0.02, hx: 0, roll: -6, yaw: -12, cYaw: -10, hdP: 20, hdY: -22 }, w3.s.pose);
const w5 = her('W5', H3, CF, (j) => [EL(j, 1), { hand: 'L', at: T(j.neck.clone().lerp(j.hip, 0.3).add(new V3(0, 0.15, 0))) }, { hand: 'R', at: [0.38, 0.22, 0.52] }, { blade: [0.45, 0.65, -0.42], w: 0.8 }], { ...KN, sR: 0, sL: 0, hdP: 30, hdY: -14, lean: 55, cLean: 10, hz: 0.02, hx: 0, roll: -4, yaw: -6, cYaw: -4 }, w4.s.pose);
// measures: her hand L to his neck/head/eyes/chest; her body vs his (head, hips); his head height
for (const [n, w] of [['W2', w2], ['W3', w3], ['W4', w4], ['W5', w5]]) { const j = w.j, h = w.h; console.log(`  ${n}: L hand→his neck ${w.d(h.haL, j.neck)} head ${w.d(h.haL, j.head)} · her head→his head ${w.d(h.head, j.head)} · his head up ${(j.head.y * 100).toFixed(0)} cm, hip up ${(j.hip.y * 100).toFixed(0)} · her knee ${(h.knL.y * 100).toFixed(0)} cm, tip ${(h.tip.y * 100).toFixed(0)} cm · his head ${T(j.head).map((x) => x.toFixed(2))}`); }
