Game.startPlayground(9); __run(0.6);
for (const q of Enemies.list.slice()) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; __run(0.1);
place(-95, 0, 0); Player.maxHp = Player.hp = 1e6;
const e = Enemies.spawn('ronin', Player.x, Player.z + 2.0, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false;
const face = () => { Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); Player.yaw = Cam.yaw + Math.PI; };
__run(0.5); face();
const out = [];
for (let k = 0; k < 4; k++) {
  face(); const rec = []; let hp = e.hp, prevS = null, prevTip = null, g0 = Time.game, tr0 = Cam.trauma;
  tap('Mouse0');
  __run(0.3, (i) => {
    const t = Player.J.tip, s = R.toScreen(t.x, t.y, t.z);
    rec.push({ f: i + 1, g: +((Time.game - g0) * 1000).toFixed(1), hs: +(Time.hitstop * 1000).toFixed(0), dHp: hp - e.hp, tr: +Cam.trauma.toFixed(3), px: prevS ? +Math.hypot(s[0] - prevS[0], s[1] - prevS[1]).toFixed(0) : 0, fov: +R.camera.fov.toFixed(1) });
    hp = e.hp; prevS = s; g0 = Time.game;
  });
  const hit = rec.find((r) => r.dHp > 0);
  out.push({ k, hitAtFrame: hit && hit.f, frozenFrames: rec.filter((r) => r.g === 0).length, traumaPeak: Math.max(...rec.map((r) => r.tr)), fovRange: [Math.min(...rec.map(r=>r.fov)), Math.max(...rec.map(r=>r.fov))], trace: rec.map((r) => `${r.f}${r.dHp ? '*' : ''}${r.g === 0 ? 'F' : ''}:${r.px}`).join(' ') });
}
// enemy telegraph: let it attack, time from attack start to blade contact moment
for (const q of Enemies.list) q.alive = false;
const e2 = Enemies.spawn('ronin', Player.x, Player.z + 2.0, { spawn: 'none' }); e2.hp = e2.maxHp = 1e5; e2.guards = () => false;
let states = [], last = null, hpP = Player.hp, firstHitT = null, t0 = Time.game;
__run(5, (i) => { const s = e2.state + (e2.attack ? ':' + (e2.attack.name || '') : ''); if (s !== last) { states.push(`${((Time.game - t0)).toFixed(2)}:${s}`); last = s; } if (Player.hp < hpP && firstHitT === null) firstHitT = (Time.game - t0).toFixed(2); hpP = Player.hp; });
return { out, enemyStates: states.slice(0, 20), playerHitAt: firstHitT, errs: __errs.slice(0, 2) };
