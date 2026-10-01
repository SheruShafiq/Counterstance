// A brute's heavy blows, parried: the deeper blackout, the bigger ring.
window.SHOT = {
  pre: 1.8, dur: 4.5,
  setup() { cam({ camDist: 0.8 }); arena(Math.PI * 0.8); autoParry(true); window.E = Enemies.spawn('brute', 0, 3.2, {}); E.hp = E.maxHp = 9999; },
  each(k, t) { Cam.yaw += wrapAngle(Math.atan2(Player.x - E.x, Player.z - E.z) + 0.9 - Cam.yaw) * 0.05; Cam.pitch = 0.12; if (E.cooldown > 0.6) E.cooldown = 0.6; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)}` : null; },
};
