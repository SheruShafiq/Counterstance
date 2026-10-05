// Overhead cuts authored as (bY 180, bP +40) → (bY 0, bP −40): channel interpolation in (yaw, pitch) swings the blade round the
// SIDE, not over the top. Measure the blade's sideways excursion at mid-swing, as authored vs re-expressed over the top
// (bY 0, bP 180−40 = 140: the same direction, so the pose is identical at the key; only the path differs).
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const { loadRig } = await import(ROOT + '/dev/tools/rig-node.mjs'); import fs from 'node:fs'; import vm from 'node:vm';
const R = loadRig(); for (const m of fs.readFileSync(ROOT + '/js/dress.js', 'utf8').matchAll(/^BUILD\.(\w+) = (\{.*\});/gm)) R.BUILD[m[1]] = vm.runInNewContext('(' + m[2] + ')');
const b = R.BUILD.vee, start = R.copyPose(R.A.STANCE), D = Math.PI / 180;
const path = (c, a, z) => { const out = []; for (let t = a; t <= z + 1e-6; t += 1 / 120) { const p = R.basePose(); R.Animator.evalClip(c, t, start, p); const J = R.newJoints(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose: p } }, J); out.push({ t, d: J.bDir.clone(), tip: J.tip.clone(), neck: J.neck.clone() }); } return out; };
const side = (P) => Math.max(...P.map((q) => Math.abs(-q.d.x))); // biggest |sideways| component of the blade direction (1 = pointing straight out to a side)
const upMax = (P) => Math.max(...P.map((q) => q.d.y));
for (const [name, from, to] of [['slash3', 0, 1], ['fallCut', 1, 2], ['airSplit', 0, 1], ['elimOver', 1, 2], ['starSwing', 0, 1]]) {
  const c = R.A[name], a = c.keys[from].t, z = c.keys[to].t;
  const fix = { ...c, keys: c.keys.map((k) => { if (Math.abs(k.p.bY) > 170 * D && Math.abs(k.p.bY) <= Math.PI + 1e-6) { const p = { ...k.p, bY: 0, bP: Math.PI - k.p.bP }; return { ...k, p }; } return k; }) };
  const A0 = path(c, a, z), A1 = path(fix, a, z);
  const mid = A0[Math.floor(A0.length / 2)].d, mid1 = A1[Math.floor(A1.length / 2)].d;
  console.log(`${name} K${from + 1}→K${to + 1} (bY ${Math.round(c.keys[from].p.bY / D)}→${Math.round(c.keys[to].p.bY / D)}, bP ${Math.round(c.keys[from].p.bP / D)}→${Math.round(c.keys[to].p.bP / D)}): as authored, the blade's biggest sideways component ${side(A0).toFixed(2)}, highest it points up ${upMax(A0).toFixed(2)}; mid-swing dir (right ${(-mid.x).toFixed(2)}, fwd ${mid.z.toFixed(2)}, up ${mid.y.toFixed(2)})`);
  console.log(`   over the top (same keys, bY 0, bP 180−bP): sideways ${side(A1).toFixed(2)}, up ${upMax(A1).toFixed(2)}; mid-swing dir (right ${(-mid1.x).toFixed(2)}, fwd ${mid1.z.toFixed(2)}, up ${mid1.y.toFixed(2)})`);
}
