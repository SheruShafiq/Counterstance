// Clyde (CS-005): shoot, gun-fu, reload (perfect and not), each Counter form; numbers and frames
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; Player.setHero('clyde', true); place(-95, 7, Math.PI); __run(0.3);
const spawn = (dx, dz, hp = 3000) => { const e = Enemies.spawn('ronin', P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; e.cooldown = 99; e.guards = () => false; return e; };
const out = {}; let k = 0; const cell = (l) => { if (k++ < 36) __cell(l, P.x, P.y + 1.1, P.z, 520); };
const e = spawn(0, -8); __run(0.2); P.hardLock = P.target = e; Cam.yaw = Math.atan2(P.x - e.x, P.z - e.z); P.yaw = Cam.yaw + Math.PI;
// 1. shots at 8 m
const h0 = e.hp; for (let i = 0; i < 5; i++) { tap('Mouse0'); __run(0.2, (j) => { if (i < 2 && j % 3 === 0) cell(`shot ${i + 1}`); }); }
out.shots = { dmg: Math.round(h0 - e.hp), ammo: P.gun.ammo };
// 2. empty it, reload with a perfect press
while (P.gun.ammo > 0) { tap('Mouse0'); __run(0.2); }
tap('KeyX'); __run(GUN.RELOAD * 0.5); tap('KeyX'); __run(0.1); out.perfect = { ammo: P.gun.ammo, breaker: P.gun.breaker };
const h1 = e.hp; tap('Mouse0'); __run(0.3); out.breakerDmg = Math.round(h1 - e.hp);
// 3. gun-fu up close
const f = spawn(0, -1.4); P.hardLock = P.target = f; Cam.yaw = Math.atan2(P.x - f.x, P.z - f.z); __run(0.1); const hf = f.hp;
for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.35, (j) => { if (j % 4 === 0) cell(`gun-fu ${i + 1}`); }); }
out.gunfu = { dmg: Math.round(hf - f.hp), states: P.state };
// 4. each form
for (const [debt, form] of [[9, 'shotgun'], [13, 'sniper'], [17, 'akimbo'], [24, 'cannon']]) {
  for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; place(-95, 7, Math.PI); __run(0.2);
  const t = spawn(0, -9, 1e5); P.hardLock = P.target = t; Cam.yaw = Math.atan2(P.x - t.x, P.z - t.z); P.yaw = Cam.yaw + Math.PI; __run(0.1);
  Combat.debt = debt; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false); __run(0.3);
  const got = P.gun.form, ht = t.hp;
  if (form === 'akimbo') { hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.2, (j) => { if (j % 10 === 0) cell(form); }); hold('Mouse0', false); Input.mouse.b[0] = false; }
  else if (form === 'cannon') { hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.2); hold('Mouse0', false); Input.mouse.b[0] = false; __run(0.4, (j) => { if (j % 4 === 0) cell(form); }); }
  else for (let i = 0; i < 2; i++) { tap('Mouse0'); __run(form === 'sniper' ? 0.9 : 0.5, (j) => { if (i === 0 && j % 5 === 0) cell(form); }); }
  out[form] = { became: got, dmg: Math.round(ht - t.hp) };
  P.gun.formT = 0; __run(0.2);
}
await __sheet('clyde', 6); Player.setHero('vee', true);
return out;
