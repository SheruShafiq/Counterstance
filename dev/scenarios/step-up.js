// The step-up (FB-1152, HQ 2026-10-29: "grounded bodies (heroes and enemies alike) step up anything at or under about 0.3 m they walk into,
// with headroom checked; above that height a box stays a wall"): three lips across a lane, 3 cm (2 cm already passed, a tolerance), 25 cm and 50 cm, walked into by the hero
// (real input) and by an enemy chasing the hero across them; and a 25 cm lip under a low beam (no headroom: a wall).
//   node dev/tools/run.mjs dev/scenarios/step-up.js --size 640x360
await import('/dev/drive.js');
const P = Player, info = {};
Game.startPlayground(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
const lip = (x, z, h, w = 5, d = 3, y0 = 0) => World.box({ x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h, z0: z - d / 2, z1: z + d / 2 });
const LANES = { a: [-12, .03], b: [-6, .25], c: [0, .5], d: [6, .25] };
for (const [x, h] of Object.values(LANES)) lip(x, -6, h);
lip(6, -6, .4, 5, 3, 0.25 + 1.2); // (lane d: a beam 1.2 m over its lip's top, no room to stand up there)
World.index();
const walk = (x) => { P.x = x; P.z = 0; P.y = World.groundAt(x, 0, 1); P.vx = P.vz = 0; P.onGround = true; P.yaw = 0; Cam.yaw = 0; __run(0.3);
  Input.keys.add('KeyW'); let top = 0; for (let i = 0; i < 90; i++) { __run(1 / 60); top = Math.max(top, P.y); } Input.keys.delete('KeyW'); __run(0.2); return { z: +P.z.toFixed(2), top: +top.toFixed(2), y: +P.y.toFixed(2) }; };
for (const [k, [x, h]] of Object.entries(LANES)) info['hero_' + k + '_' + h] = walk(x);
// an enemy chasing the hero across the 25 cm lip (lane b) and up to the 50 cm one (lane c)
for (const [k, [x, h]] of Object.entries({ b: LANES.b, c: LANES.c })) {
  P.x = x; P.z = -12; P.y = 0; P.vx = P.vz = 0; PG.invulnerable = true; const e = Enemies.spawn('ronin', x, 0, { spawn: 'none' }); e.cooldown = 99;
  let top = 0, minZ = 0; for (let i = 0; i < 240; i++) { P.x = x; P.z = -12; P.hp = P.maxHp; __run(1 / 60); top = Math.max(top, e.y); minZ = Math.min(minZ, e.z); }
  info['enemy_' + k + '_' + h] = { top: +top.toFixed(2), z: +minZ.toFixed(2), x: +e.x.toFixed(2) }; e.alive = false; e.dispose && e.dispose(); Enemies.list.length = 0; __run(0.2);
}
// the rule itself, World.moveBody with a bare body at walking speed (an enemy's shape, step: grounded), each lane; and the same with step off (a jump)
for (const [k, [x, h]] of Object.entries(LANES)) for (const st of [true, false]) {
  const b = { x, y: 0, z: 0, vx: 0, vy: 0, vz: -4, r: .45, h: 1.8, step: st }; let top = 0;
  for (let i = 0; i < 150; i++) { b.vz = -4; b.vy = (b.vy || 0) - 30 / 60; const res = World.moveBody(b, 1 / 60); b.step = st && res.ground; top = Math.max(top, b.y); }
  info['body_' + k + '_' + h + (st ? '' : '_nostep')] = { z: +b.z.toFixed(2), top: +top.toFixed(2) };
}
return { info, errs: __errs.slice(0, 5) };
