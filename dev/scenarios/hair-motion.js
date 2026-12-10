// A hero's hair in motion, close on the head from the side: standing, a run, a sprint, a stop and a turn, a frame every 60 ms
// (2026-10-06, Clyde's flowing points: "a bit more physics I think, like if his hair could be just a bit more flowy").
//   node dev/tools/run.mjs dev/scenarios/hair-motion.js --arg hero=clyde   (--arg v=veeSword:voidEdge --arg name=B: an option, its own sheet)
const P = Player, HERO = ARGS.hero || 'clyde';
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); } // (--arg v=veeSword:voidEdge: any Try options, 2026-10-16)
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(1.0); window.__cells = []; Cam.yaw = P.yaw + Math.PI;
const shot = (label, side = -Math.PI / 2) => { const H = P.J.head, a = P.yaw + side, c = R.camera; c.position.set(H.x + Math.sin(a) * 1.1, H.y + 0.1, H.z + Math.cos(a) * 1.1); c.lookAt(H.x, H.y - 0.02, H.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, H.x, H.y - 0.02, H.z, 240); };
shot('standing');
hold('KeyW', true); __run(0.8); for (let i = 0; i < 4; i++) { __run(0.06); shot(`run ${i + 1}`); }
tap('ShiftLeft'); __run(0.9); for (let i = 0; i < 4; i++) { __run(0.06); shot(`sprint ${i + 1}`); }
hold('KeyW', false); for (let i = 0; i < 4; i++) { __run(0.08); shot(`stopping ${i + 1}`); }
__run(0.8); hold('KeyA', true); for (let i = 0; i < 3; i++) { __run(0.07); shot(`turning ${i + 1}`, Math.PI); } hold('KeyA', false);
await __sheet(`hair_${HERO}${ARGS.name ? '_' + ARGS.name : ''}`, 8);
return { errs: __errs.slice(0, 3) };
