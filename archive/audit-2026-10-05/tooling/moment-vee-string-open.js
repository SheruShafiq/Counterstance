// a moment: Vee's ground string on a swordsman (guards on, it doesn't attack), 2.2 s
__reseed(3); Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Player.setHero('vee', true); place(-95, 7, 0); Combat.debt = 0; __reseed(7); __run(0.2);
const e = Enemies.spawn('ronin', Player.x, Player.z - 2.5, { spawn: 'none' }); e.hp = e.maxHp = 400; e.cooldown = 99; e.guards = () => false;
run(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); __recFrame(); run(0.22); } run(0.6);
