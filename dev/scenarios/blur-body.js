// Body blur (CS-166): a dash past the camera, the spin into a crowd, an enemy sent flying
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
if (ARGS.off) { Settings.v.objectBlur = 0; } place(-95, 7, Math.PI); __run(0.3); let k = 0; const Z = ARGS.zoom ? 300 : 640; const cell = (l) => { if (k++ < 30) __cell(l, Player.x, Player.y + 1, Player.z, Z); };
const e = Enemies.spawn('ronin', Player.x, Player.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 5000; e.cooldown = 99; e.guards = () => false; __run(0.2);
Player.hardLock = Player.target = e; Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z);
hold('KeyD', true); tap('ShiftLeft'); __run(0.25, (i) => { if (i % 2 === 0) cell('dash +' + (i / 60).toFixed(2)); }); hold('KeyD', false); __run(0.3);
for (let n = 0; n < 3; n++) { tap('Mouse0'); __run(0.22, (i) => { if (i % 3 === 0) cell(`cut ${n + 1} +${(i / 60).toFixed(2)}`); }); }
await __sheet(ARGS.off ? 'blur_body_off' : 'blur_body', 6); return { cells: k };
