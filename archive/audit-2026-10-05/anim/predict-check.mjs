const ROOT = '/Users/sheru/Documents/DEV_Personal/Counterstance';
const { loadRig } = await import(ROOT + '/dev/tools/rig-node.mjs'); import fs from 'node:fs'; import vm from 'node:vm';
const R = loadRig(); for (const m of fs.readFileSync(ROOT + '/js/dress.js', 'utf8').matchAll(/^BUILD\.(\w+) = (\{.*\});/gm)) R.BUILD[m[1]] = vm.runInNewContext('(' + m[2] + ')');
const deg = (r) => Math.round(r * 180 / Math.PI), loc = (v) => ({ r: -v.x, f: v.z, u: v.y });
const show = (name, p) => { const J = R.newJoints(); R.RigDebug.on = true; R.RigDebug.reset(); R.solveRig({ x: 0, y: 0, z: 0, yaw: 0, build: R.BUILD.vee, anim: { pose: p } }, J); const by = R.RigDebug.by; R.RigDebug.on = false;
  const b = loc(J.bDir), hR = loc(J.haR), hL = loc(J.haL), n = loc(J.neck);
  const yw = deg(Math.atan2(b.r, b.f));
  console.log(`${name}: blade ${Math.abs(yw)}° ${yw >= 0 ? 'R' : 'L'} of facing, ${deg(Math.asin(b.u))}° ${b.u >= 0 ? 'up' : 'down'} · R hand ${deg(Math.atan2(hR.r, hR.f - 0))}° off facing (from root), h ${hR.u.toFixed(2)} (neck ${n.u.toFixed(2)}) · L hand h ${hL.u.toFixed(2)} r ${hL.r.toFixed(2)} f ${hL.f.toFixed(2)} · armR short ${((by.get(J.haR) || 0) * 100).toFixed(0)} cm · chest yaw ${-deg(p.yaw + p.cYaw)}° (+ = R)`); };
show('P1 GUARD', R.A.GUARD); show('P2 ZANSHIN', R.A.ZANSHIN); show('P3 thrust K2', R.A.thrust.keys[1].p); show('P4 airSplit K1', R.A.airSplit.keys[0].p); show('P5 wheel K2', R.A.wheel.keys[1].p); show('P6 parryHigh K1', R.A.parryHigh.keys[0].p);
