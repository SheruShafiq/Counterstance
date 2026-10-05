const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// The smoke test: the game loads, the dojo starts, a fight runs, level 3 lands, nothing errors. Run before every push.
Game.startPlayground(9); __run(0.8);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); const e = Enemies.spawn('ronin', -95, 1.5, {}); e.cooldown = 99; e.hp = e.maxHp = 500; e.guards = () => false; __run(1.2);
hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.5); Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z); hold('Mouse0', false); Input.mouse.b[0] = false;
const hp0 = e.hp; __run(2.4);
for (let i = 0; i < 4; i++) Dojo.call('brute'); __run(2);
await __shot('smoke');
return { level3: Math.round(hp0 - e.hp), state: Game.state, mode: Game.mode, enemies: Enemies.list.filter((q) => q.alive).length };
