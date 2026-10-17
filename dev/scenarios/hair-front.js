// Vee's hair from the play camera and from in front, at a stand, a run and a sprint: for the locks beside her face, which read from the front
// and from behind her shoulder (2026-10-17, the user: "her side hairs, the one next to her ears are too thick").
//   node dev/tools/run.mjs dev/scenarios/hair-front.js --arg name=after   [--arg v=<row>:<key>: any Try option]   (dev/shots/hairfront_<name>.png)
const P = Player;
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(ARGS.hero || 'vee', true); place(-95, 7, 0); __run(1.0); window.__cells = []; Cam.yaw = P.yaw + Math.PI;
const play = (label) => { Game.draw(0); const H = P.J.head; __cell(label + ' · play', H.x, H.y - 0.1, H.z, 160); };
const look = (label, a0, d = 0.9) => { const H = P.J.head, a = P.yaw + a0, c = R.camera; c.position.set(H.x + Math.sin(a) * d, H.y + 0.02, H.z + Math.cos(a) * d); c.lookAt(H.x, H.y - 0.06, H.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, H.x, H.y - 0.06, H.z, 300); };
play('standing'); look('standing · front', 0); look('standing · 3/4', 0.7);
hold('KeyW', true); __run(0.9); play('run'); look('run · front', 0); look('run · 3/4', 0.7);
tap('ShiftLeft'); __run(1.0); play('sprint'); look('sprint · front', 0); look('sprint · 3/4', 0.7);
await __sheet(`hairfront_${ARGS.name || 'x'}`, 9);
return { errs: __errs.slice(0, 3) };
