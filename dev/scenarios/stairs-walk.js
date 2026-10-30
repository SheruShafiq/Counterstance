// Every stair in every place walked bottom to top by real input (FB-1152, HQ 2026-10-29: "every place's stairs walked bottom to top with no
// overshoot needed"): from a metre before its foot, holding forward until a metre and a half past its top. climbed: reached its top; after: the
// height it ended at (its top: it led onto something; lower: you walk off its end). --arg only=<place>, --arg step=0 (the walls before FB-1152)
//   node dev/tools/run.mjs dev/scenarios/stairs-walk.js --size 640x360
await import('/dev/drive.js');
if (ARGS.step !== undefined) World.STEP = +ARGS.step;
const P = Player, out = {};
for (const d of TOMBAUGH) {
  if (ARGS.only && ARGS.only !== d.id) continue;
  Campaign.start({ v: 1, explore: true, serial: 0, place: d.id, stage: 0, clock: d.clock || 86400 }); __run(0.3);
  const groups = new Map(); for (const R of World.ramps) { const k = `${((R.x0 + R.x1) / 2).toFixed(1)}|${R.up}|${R.base}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(R); }
  const rows = [];
  for (const rs of groups.values()) {
    const up = rs[0].up, dz = up === '-z' ? -1 : 1, x = (rs[0].x0 + rs[0].x1) / 2, hi = Math.max(...rs.map((r) => r.hi)), base = rs[0].base;
    const zs = rs.flatMap((r) => [r.z0, r.z1]), foot = dz < 0 ? Math.max(...zs) : Math.min(...zs), top = dz < 0 ? Math.min(...zs) : Math.max(...zs);
    P.x = x; P.z = foot - dz * 1; P.y = World.groundAt(x, P.z, base + 0.5); P.vx = P.vz = P.vy = 0; P.onGround = true; P.state = 'free'; Cam.yaw = dz < 0 ? 0 : Math.PI; __run(0.2);
    Input.keys.add('KeyW'); let max = P.y, after = null, stuck = null, last = P.z, still = 0;
    for (let i = 0; i < 600 && (dz < 0 ? P.z > top - 1.5 : P.z < top + 1.5); i++) { Cam.yaw = dz < 0 ? 0 : Math.PI; __run(1 / 60); max = Math.max(max, P.y); P.x = x; if (after === null && (dz < 0 ? P.z < top - .8 : P.z > top + .8)) after = P.y; if (Math.abs(P.z - last) < .002) { if (++still > 20 && !stuck) stuck = [+P.z.toFixed(2), +P.y.toFixed(2)]; } else still = 0; last = P.z; }
    Input.keys.delete('KeyW'); __run(0.3);
    rows.push({ at: [+x.toFixed(1), +foot.toFixed(1)], base: +base.toFixed(1), hi: +hi.toFixed(2), climbed: max >= hi - 0.1, after: after === null ? null : +after.toFixed(2), stuck });
  }
  out[d.id] = rows;
}
return out;
