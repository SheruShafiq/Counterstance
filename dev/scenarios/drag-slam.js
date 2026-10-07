// The drag slam (C in a juggle: grab whoever is up there and take them into the ground), CS-146 (found 2026-10-01: the hero took fall
// damage on landing, −33; on a level roof the dragged enemy was placed inside the roof and fell through it forever). Measures both:
// the hero's health through the landing, and where the enemy is a second after it.
//   node dev/tools/run.mjs dev/scenarios/drag-slam.js [--arg station=9] [--arg h=6]   (h: metres up when the slam starts)
const P = Player, out = {};
Game.startPlayground(ARGS.station ?? 9); __run(0.5); for (const q of Enemies.list.slice()) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; __run(0.1);
place(-95, 0, 0); P.maxHp = P.hp = 100; Combat.debt = 0;
const e = Enemies.spawn('ronin', P.x, P.z + 2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; e.think = (dt) => e.brake(dt, 30);
Cam.yaw = Math.atan2(P.x - e.x, P.z - e.z); P.yaw = Cam.yaw + Math.PI; __run(0.2);
const gy = World.groundAt(P.x, P.z);
// both up: a launcher's worth
P.y = gy + (ARGS.h ?? 6); P.vy = 0; P.onGround = false; P.state = 'free'; e.y = P.y + 1; e.vy = 0; e.onGround = false; __run(0.05);
out.before = { heroY: +(P.y - gy).toFixed(2), enemyY: +(e.y - gy).toFixed(2), hp: P.hp };
P.startDragSlam(); out.grabbed = !!P.dragged;
let minHp = P.hp, landedAt = null, hurt = false; const trace = [];
__run(2.5, (i) => { minHp = Math.min(minHp, P.hp); if (landedAt === null && P.onGround) landedAt = i / 120; if (P.state === 'stumble' || P.kneeT > 0) hurt = true; if (i % 30 === 0) trace.push(`${(i / 120).toFixed(2)}s ${P.state} hero ${(P.y - gy).toFixed(2)} enemy ${(e.y - gy).toFixed(2)} ${e.state}${e.onGround ? ' ground' : ''}`); });
out.after = { hp: P.hp, minHp, landedAt, heroState: P.state, heroY: +(P.y - gy).toFixed(2), enemyY: +(e.y - gy).toFixed(2), enemyState: e.state, enemyOnGround: e.onGround, enemyAlive: e.alive, enemyVy: +e.vy.toFixed(1) };
out.trace = trace;
return out;
