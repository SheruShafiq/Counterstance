Game.startPlayground(9); __run(0.8);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); const e = Enemies.spawn('ronin', -95, 5.2, {}); e.cooldown = 99; e.hp = e.maxHp = 5000; e.guards = () => false; __run(1.0);
const pre = { px: Player.x, pz: Player.z, ex: e.x, ez: e.z, alive: e.alive, hp: e.hp, yaw: Player.yaw };
Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z);
const rec = []; let g0 = Time.game, hp = e.hp;
tap('Mouse0');
__run(0.6, (i) => { rec.push(`${i+1}:${Player.state}/${Player.atk && Player.atk.id || Player.attackId || ''} dg=${((Time.game - g0)*1000).toFixed(1)} hs=${(Time.hitstop*1000).toFixed(0)} d=${Math.hypot(e.x-Player.x,e.z-Player.z).toFixed(2)} dHp=${hp-e.hp}`); g0 = Time.game; hp = e.hp; });
return { pre, keys: Object.keys(Player).filter(k=>/atk|attack|cur/i.test(k)), rec: rec.slice(0, 30) };
