// AUDIT PROTOTYPE (scratch): author a pose by INTENT, let a fitter find the channels, through the game's own solver.
// An intent is a list of constraints in body terms (where the blade tip is, which way the blade points, how bent an elbow is,
// how far the spine leans, no IK clamp...). Coordinate descent with step halving over the chosen channels; prints the PD({...})
// line to paste, the residual per constraint, and the time. Starting point: an existing pose (so it's also a "repair" tool).
const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const { loadRig } = await import(ROOT + '/dev/tools/rig-node.mjs'); import fs from 'node:fs'; import vm from 'node:vm';
const R = loadRig(); for (const m of fs.readFileSync(ROOT + '/js/dress.js', 'utf8').matchAll(/^BUILD\.(\w+) = (\{.*\});/gm)) R.BUILD[m[1]] = vm.runInNewContext('(' + m[2] + ')');
const b = R.BUILD.vee, D = Math.PI / 180, V = R.V3;
const loc = (v) => new V(-v.x, v.z, v.y); // body frame: r, f, u
const solve = (p) => { const J = R.newJoints(); R.RigDebug.on = true; R.RigDebug.reset(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: b, anim: { pose: p } }, J); const w = R.RigDebug.worst; R.RigDebug.on = false; return { J, clamp: w }; };
const ang3 = (a, m, z) => a.clone().sub(m).angleTo(z.clone().sub(m)) / D;
// ── the constraint vocabulary (each returns an error in "units": cm for positions, degrees for angles) ──
const C = {
  tipAt: (J, [r, f, u]) => loc(J.tip).distanceTo(new V(r, f, u)) * 100,
  handRAt: (J, [r, f, u]) => loc(J.haR).distanceTo(new V(r, f, u)) * 100,
  handLAt: (J, [r, f, u]) => loc(J.haL).distanceTo(new V(r, f, u)) * 100,
  bladeDir: (J, [yawDeg, pitchDeg]) => { const want = new V(Math.sin(yawDeg * D) * Math.cos(pitchDeg * D), Math.cos(yawDeg * D) * Math.cos(pitchDeg * D), Math.sin(pitchDeg * D)); return loc(J.bDir).angleTo(want) / D; }, // yaw: + = their right
  elbowR: (J, deg) => Math.abs(ang3(J.shR, J.elR, J.haR) - deg),
  spineLean: (J, deg) => Math.abs(J.neck.clone().sub(J.hip).angleTo(new V(0, 1, 0)) / D - deg),
  noClamp: (J, _, s) => s.clamp * 100 * 3,
};
function fit(spec, startPose, chans, iters = 400) {
  const p = R.copyPose(startPose), cost = (q) => { const s = solve(q); let e = 0; for (const [k, arg, w = 1] of spec) e += w * C[k](s.J, arg, s) ** 2; return e; };
  const step = Object.fromEntries(chans.map((c) => [c, R.ANGLE_CH.has(c) ? 20 * D : 0.15])); let best = cost(p), evals = 1;
  for (let it = 0; it < iters; it++) {
    let improved = false;
    for (const c of chans) for (const sgn of [1, -1]) { const old = p[c]; p[c] = old + sgn * step[c]; const e = cost(p); evals++; if (e < best) { best = e; improved = true; } else p[c] = old; }
    if (!improved) { let small = true; for (const c of chans) { step[c] *= 0.5; if (step[c] > (R.ANGLE_CH.has(c) ? 0.1 * D : 0.001)) small = false; } if (small) break; }
  }
  return { p, best, evals };
}
const report = (label, spec, p) => { const s = solve(p); return `${label}: ` + spec.map(([k, arg, w = 1]) => `${k} ${C[k](s.J, arg, s).toFixed(1)}`).join(' · ') + ` · clamp ${(s.clamp * 100).toFixed(1)} cm`; };
const pd = (p, chans) => 'PD({ ' + chans.map((c) => `${c}: ${R.ANGLE_CH.has(c) ? +(p[c] / D).toFixed(0) : +p[c].toFixed(2)}`).join(', ') + ' })';

// 1) REPAIR: slash1's contact key asks the right arm for 16 cm it doesn't have. Keep what is DRAWN (tip and blade direction as
// rendered, clamp and all) and find hand channels that reach it honestly.
{
  const k = R.A.slash1.keys[1].p, s0 = solve(k), tip = loc(s0.J.tip), bd = loc(s0.J.bDir);
  const spec = [['tipAt', [tip.x, tip.y, tip.z]], ['bladeDir', [Math.atan2(bd.x, bd.y) / D, Math.asin(bd.z) / D]], ['noClamp']];
  const chans = ['rR', 'aR', 'yR', 'bY', 'bP'], t0 = performance.now(), r = fit(spec, k, chans), ms = performance.now() - t0;
  console.log(`REPAIR slash1 K2 (${r.evals} solves, ${ms.toFixed(0)} ms)\n  ${report('before', spec, k)}\n  ${report('after ', spec, r.p)}\n  was ${pd(k, chans)}\n  now ${pd(r.p, chans)}`);
}
// 2) AUTHOR FROM INTENT: a new contact pose for a rising cut, written as what it should look like, not as channels:
//    "tip high to the right and forward (r .7, f 1.0, u 1.9), blade pointing up and 40° right, right arm nearly straight but not
//     locked (160°), spine leaning back 8°, left hand thrown back low-left (r −.35, f −.2, u .95), nothing clamped"
{
  const spec = [['tipAt', [0.7, 1.0, 1.9]], ['bladeDir', [40, 55]], ['elbowR', 160, 0.5], ['spineLean', 8, 0.5], ['handLAt', [-0.35, -0.2, 0.95], 0.5], ['noClamp']];
  const chans = ['hy', 'lean', 'yaw', 'cYaw', 'rR', 'aR', 'yR', 'bY', 'bP', 'rL', 'aL', 'yL'];
  const start = { ...R.A.STANCE, grip: 0 }, t0 = performance.now(), r = fit(spec, start, chans), ms = performance.now() - t0;
  console.log(`AUTHOR rising-cut contact from intent (${r.evals} solves, ${ms.toFixed(0)} ms)\n  ${report('result', spec, r.p)}\n  ${pd(r.p, chans)}`);
}
