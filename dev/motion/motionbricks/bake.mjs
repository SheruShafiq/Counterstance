// The townsfolk's MotionBricks clips baked for the game (HQ, 2026-11-01): each generated take (gen2.py, from our own poses) retargeted onto
// the rig's channels on the gunner's body (the retarget of the spike's sheet.mjs: the root is the hips' path and facing over 0.5 s, feet locked
// on the model's predicted contacts, the hands from our shoulders at our arm length) plus the elbow poles solved from MotionBricks' elbows,
// then packed at 30 Hz as int16 thousandths (base64) into js/mbclips-data.js. From the repo root:
//   node <this> <dir with the clips' JSON> js/mbclips-data.js
import fs from 'node:fs';
import path from 'node:path';
import { loadGame } from './rigvm.mjs';

const G = loadGame(), { V3 } = G, B = G.BUILD.gunner, LEG = B.th + B.sh;
const [DIR, OUTF] = process.argv.slice(2);
export const CH = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'eR', 'rL', 'aL', 'yL', 'eL', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz'];
const LEN = new Set(['hx', 'hy', 'hz', 'rR', 'yR', 'rL', 'yL', 'fRx', 'fRy', 'fRz', 'fLx', 'fLy', 'fLz']); // scaled by a body's leg length in play
const clampA = (x) => Math.max(-1, Math.min(1, x)), yawOf = (d) => Math.atan2(d.x, d.z), facing = (l) => new V3(-l.z, 0, l.x).normalize();

function bake(D) {
  const N = D.j.Hips.length, v3 = (p) => new V3(p[0], p[1], p[2]), J = (k, i) => v3(D.j[k][i]);
  const dist = (a, b) => { let s = 0; for (let i = 0; i < N; i++) s += J(a, i).distanceTo(J(b, i)); return s / N; };
  const kL = LEG / (dist('RightLeg', 'RightShin') + dist('RightShin', 'RightFoot')), kA = (B.ua + B.fa) / (dist('RightArm', 'RightForeArm') + dist('RightForeArm', 'RightHand'));
  const lo = (k) => Math.min(...D.j['Right' + k].map((p) => p[1]), ...D.j['Left' + k].map((p) => p[1])) + 0.005, ANK = lo('Foot'), TOE = lo('ToeBase');
  const HIPS_REST = J('Hips', D.legs[0]).y; // (the take's own first kept frame: our stand or our walk, so hy is relative to where kidPose stood)
  const W = 7, root = [];
  for (let i = 0; i < N; i++) { const p = new V3(), f = new V3(); let n = 0; for (let k = Math.max(0, i - W); k <= Math.min(N - 1, i + W); k++) { p.add(J('Hips', k)); f.add(facing(J('LeftLeg', k).sub(J('RightLeg', k)))); n++; } p.divideScalar(n); root.push({ x: p.x * kL, z: p.z * kL, yaw: yawOf(f) }); }
  const feet = {};
  for (const [s, ank, toe, ch, ct] of [['R', 'RightFoot', 'RightToeBase', 2, 3], ['L', 'LeftFoot', 'LeftToeBase', 0, 1]]) {
    const out = []; let lock = null, rel = 99;
    for (let i = 0; i < N; i++) {
      const a = J(ank, i), down = Math.max(D.contacts[i][ch], D.contacts[i][ct]) > 0.5, y = Math.max(0, Math.min(a.y - ANK, J(toe, i).y - TOE));
      if (down) { if (!lock) lock = new V3(a.x, 0, a.z); out.push(lock.clone()); rel = 0; continue; }
      if (lock) { rel = 0; lock = null; }
      const k = Math.min(1, ++rel / 4), prev = out[i - 1] || a; out.push(new V3(a.x, y, a.z).lerp(new V3(prev.x, y, prev.z), rel <= 4 ? 1 - k : 0));
    }
    feet[s] = out;
  }
  const F = new V3(), Rt = new V3(), cF = new V3(), cRt = new V3(), frames = [];
  for (let i = D.legs[0]; i < D.legs[1]; i++) {
    const r = root[i], p = G.basePose(); G.frame(r.yaw, F, Rt);
    const rel = (v) => new V3(v.x * kL - r.x, 0, v.z * kL - r.z), hips = J('Hips', i), hr = rel(hips);
    p.hx = hr.dot(Rt); p.hz = hr.dot(F); p.hy = (hips.y - HIPS_REST) * kL;
    const pelvis = yawOf(facing(J('LeftLeg', i).sub(J('RightLeg', i)))), chest = yawOf(facing(J('LeftArm', i).sub(J('RightArm', i))));
    p.yaw = G.wrapAngle(pelvis - r.yaw); p.cYaw = G.wrapAngle(chest - pelvis); G.frame(chest, cF, cRt);
    const t = J('Neck1', i).sub(hips).normalize(); p.lean = Math.asin(clampA(t.dot(cF))); p.roll = Math.asin(clampA(t.dot(cRt) / Math.cos(p.lean)));
    const hf = v3(D.headF[i]); p.hdY = Math.atan2(hf.dot(cRt), hf.dot(cF)); p.hdP = Math.max(-0.7, Math.min(0.7, Math.asin(clampA(-hf.y))));
    for (const s of ['R', 'L']) { const f = feet[s][i], a = rel(f); p['f' + s + 'x'] = a.dot(Rt); p['f' + s + 'z'] = a.dot(F); p['f' + s + 'y'] = f.y * kL; }
    const e = { x: r.x, y: 0, z: r.z, yaw: r.yaw, build: B, scale: 1 }, Jg = G.newJoints(); G.solveRig(e, Jg, p);
    for (const [s, sh, el, ha, gs] of [['R', 'RightArm', 'RightForeArm', 'RightHand', Jg.shR], ['L', 'LeftArm', 'LeftForeArm', 'LeftHand', Jg.shL]]) {
      const v = gs.clone().addScaledVector(J(ha, i).sub(J(sh, i)), kA).sub(Jg.neck);
      p['a' + s] = Math.atan2(v.dot(Jg.cRt), v.dot(Jg.cF)); p['r' + s] = Math.hypot(v.dot(Jg.cRt), v.dot(Jg.cF)); p['y' + s] = v.y;
      p['e' + s] = 0;
    }
    // the elbow poles (HQ: "Fix the elbow poles where an arm hangs forward with the elbow pointing forward"): the rig bends each elbow toward
    // its default pole turned by e about the shoulder-to-hand line; e is the turn that puts our elbow on MotionBricks' side of that line
    G.solveRig(e, Jg, p);
    for (const [s, sh, el, gsh, gel, gha] of [['R', 'RightArm', 'RightForeArm', Jg.shR, Jg.elR, Jg.haR], ['L', 'LeftArm', 'LeftForeArm', Jg.shL, Jg.elL, Jg.haL]]) {
      const ax = gha.clone().sub(gsh).normalize(), want = J(el, i).sub(J(sh, i)), have = gel.clone().sub(gsh);
      want.addScaledVector(ax, -want.dot(ax)); have.addScaledVector(ax, -have.dot(ax));
      if (want.length() > 0.02 && have.length() > 0.02) { want.normalize(); have.normalize(); p['e' + s] = Math.atan2(ax.dot(have.clone().cross(want)), have.dot(want)); }
    }
    frames.push({ r, p });
  }
  // the root relative to the first kept frame, in its frame; the yaw unwrapped
  const r0 = frames[0].r; G.frame(r0.yaw, F, Rt); let prevYaw = 0;
  const rows = frames.map(({ r, p }) => { const d = new V3(r.x - r0.x, 0, r.z - r0.z); let dy = G.wrapAngle(r.yaw - r0.yaw); while (dy - prevYaw > Math.PI) dy -= 2 * Math.PI; while (dy - prevYaw < -Math.PI) dy += 2 * Math.PI; prevYaw = dy; return [d.dot(Rt), d.dot(F), dy, ...CH.map((c) => p[c])]; });
  return { rows, kL, kA };
}
const out = { fps: 30, leg: LEG, ch: CH, len: CH.filter((c) => LEN.has(c)), clips: {} }, stats = [];
for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()) {
  const D = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), { rows } = bake(D), n = rows.length, w = rows[0].length;
  const a = new Int16Array(n * w); rows.forEach((row, i) => row.forEach((v, j) => { a[i * w + j] = Math.max(-32767, Math.min(32767, Math.round(v * 1000))); }));
  out.clips[f.replace('.json', '')] = { n, d: Buffer.from(a.buffer).toString('base64') };
  const last = rows[n - 1]; stats.push(`${f.replace('.json', '')}: ${n} frames (${(n / 30).toFixed(2)} s), travels ${Math.hypot(last[0], last[1]).toFixed(2)} m, turns ${Math.round(last[2] * 180 / Math.PI)}°, eR ${Math.round(Math.min(...rows.map((r) => r[3 + CH.indexOf('eR')])) * 57)}..${Math.round(Math.max(...rows.map((r) => r[3 + CH.indexOf('eR')])) * 57)}°`);
}
const head = `// ─── Counterstance 3D · the townsfolk's MotionBricks clips: generated by dev/motion/motionbricks (gen2.py, bake.mjs), never by hand ───
// Motion generated offline by NVIDIA MotionBricks (MotionBricks-SOMA-RP-v1) from Counterstance's own poses only (kidPose's stand and walk and
// poses authored on it; none of NVIDIA's sample clips), retargeted onto the rig's channels on the gunner's body, 30 Hz, int16 thousandths.
// The model: Licensed by NVIDIA Corporation under the NVIDIA Open Model Agreement
// (https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-agreement/); NVIDIA claims no ownership of its outputs.
// Per frame: the root's right and forward (m) and turn (rad) from the first frame, then the channels in MB_CLIPS.ch. Played by js/mbclips.js.
'use strict';
`;
fs.writeFileSync(OUTF, head + 'const MB_CLIPS = ' + JSON.stringify(out) + ';\n');
console.log(stats.join('\n'), `\n${OUTF}: ${(fs.statSync(OUTF).size / 1024).toFixed(1)} KB`);
