// Does the kinetic-chain delay make the blade tip stutter mid-cut? Tip speed per 120 Hz frame through each strike segment,
// shipped (chain as authored) vs the same keys with chain 0; peaks counted, worst direction change between frames.
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const { loadRig } = await import(ROOT + '/dev/tools/rig-node.mjs'); import fs from 'node:fs'; import vm from 'node:vm';
const R = loadRig(); for (const m of fs.readFileSync(ROOT + '/js/dress.js', 'utf8').matchAll(/^BUILD\.(\w+) = (\{.*\});/gm)) R.BUILD[m[1]] = vm.runInNewContext('(' + m[2] + ')');
const b = R.BUILD.vee, start = R.copyPose(R.A.STANCE);
const run = (c) => { const tips = []; for (let t = 0; t <= c.dur + 1e-6; t += 1 / 120) { const p = R.basePose(); R.Animator.evalClip(c, t, start, p); const J = R.newJoints(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose: p } }, J); tips.push({ t, tip: J.tip.clone() }); } return tips; };
for (const name of process.argv.slice(2)) {
  const c = R.A[name], ct = R.strikeT(c), ki = c.keys.findIndex((k) => Math.abs(k.t - ct) < 1e-6), a = ki ? c.keys[ki - 1].t : 0;
  const flat = { ...c, keys: c.keys.map((k) => ({ ...k, chain: 0 })) };
  const res = {};
  for (const [lab, cc] of [['chain', c], ['noChain', flat]]) {
    const T = run(cc).filter((f) => f.t >= a - 1e-6 && f.t <= ct + 1e-6); const sp = [], turn = [];
    for (let i = 1; i < T.length; i++) sp.push(T[i].tip.distanceTo(T[i - 1].tip) * 120);
    for (let i = 2; i < T.length; i++) { const u = T[i - 1].tip.clone().sub(T[i - 2].tip), v = T[i].tip.clone().sub(T[i - 1].tip); if (u.length() > 0.01 && v.length() > 0.01) turn.push(u.angleTo(v) * 180 / Math.PI); }
    let peaks = 0; for (let i = 1; i < sp.length - 1; i++) if (sp[i] > sp[i - 1] && sp[i] >= sp[i + 1] && sp[i] > 10) peaks++;
    res[lab] = { speeds: sp.map((v) => Math.round(v)).join(' '), peaks, worstTurnDeg: Math.round(Math.max(0, ...turn)) };
  }
  console.log(name, `strike segment ${a}-${ct} s, key chain ${c.keys[ki].chain}`); for (const k in res) console.log(`  ${k.padEnd(8)} peaks ${res[k].peaks} · worst tip direction change ${res[k].worstTurnDeg}° · m/s per frame: ${res[k].speeds}`);
}
