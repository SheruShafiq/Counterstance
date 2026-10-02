// Character and blade blur (CS-164): frames through a combo string against a swordsman, and an enemy's swing. --arg off=1 to compare.
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
if (ARGS.off) Settings.v.objectBlur = 0;
place(-95, 7, Math.PI); __run(0.3);
const e = Enemies.spawn('ronin', Player.x, Player.z - 2.5, { spawn: 'none' }); e.hp = e.maxHp = 5000; e.cooldown = 99; e.guards = () => false; __run(0.3);
Player.hardLock = Player.target = e; Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z);
let k = 0;
for (let n = 0; n < 4; n++) { tap('Mouse0'); __run(0.24, (i) => { if (i % 2 === 0 && k++ < 24) __cell(`cut ${n + 1} +${(i / 60).toFixed(2)}`, Player.x, Player.y + 1, Player.z, 520); }); }
await __sheet(ARGS.out || 'blur', 6); return { cells: k };
