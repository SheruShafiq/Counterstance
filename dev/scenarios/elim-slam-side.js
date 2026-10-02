// Level 3's last hit, side-on: where is the target when the blade comes down? (CS-163)
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); __run(0.3);
const t = Enemies.spawn('ronin', Player.x, Player.z - 4, { spawn: 'none' }); t.hp = t.maxHp = 5000; t.cooldown = 99; __run(0.2);
const log = []; Player.hardLock = Player.target = t; Player.yaw = Math.atan2(t.x - Player.x, t.z - Player.z); Cam.yaw = Player.yaw + Math.PI;
hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.9); log.push('pre ' + Player.state + ' ' + (Player.elimTarget() === t) + ' ' + t.state + ' ' + (t.y - Player.y).toFixed(2) + ' ' + Math.hypot(t.x - Player.x, t.z - Player.z).toFixed(2)); hold('Mouse0', false); Input.mouse.b[0] = false;
let k = 0;
__run(3, (i) => {
  const m = Player.elm; if (i < 3 || i % 20 === 0) log.push(Player.state + ' ' + Player.iaiLevel); if (!m) return Player.state === 'free' && i > 40;
  if (m.step === 3) {
    const f = [Math.sin(Player.yaw), Math.cos(Player.yaw)], r = [f[1], -f[0]];
    if (i % 3 === 0 && k++ < 18) {
      __cam(new THREE.Vector3(Player.x + r[0] * 4.5 + f[0] * 0.8, Player.y + 1.2, Player.z + r[1] * 4.5 + f[1] * 0.8), new THREE.Vector3(Player.x + f[0] * 0.8, Player.y + 0.9, Player.z + f[1] * 0.8));
      __cell(`${m.done ? 'after' : 'hold'} ${(Player.stateT).toFixed(2)}`, Player.x + f[0] * 0.8, Player.y + 0.9, Player.z + f[1] * 0.8, 520);
      const d = Math.hypot(t.x - Player.x, t.z - Player.z); log.push(`${Player.stateT.toFixed(2)} d ${d.toFixed(2)} ey ${(t.y - Player.y).toFixed(2)} tip ${(Player.J.tip.y - Player.y).toFixed(2)} tipd ${Math.hypot(Player.J.tip.x - Player.x, Player.J.tip.z - Player.z).toFixed(2)}`);
    }
  }
});
__cam(null); await __sheet(ARGS.out || 'elim_slam_side', 6); return log;
