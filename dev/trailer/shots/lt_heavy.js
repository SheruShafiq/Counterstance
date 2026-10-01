// Heavy blows in the plaza: a brute's slam parried (the deeper dark), then the One Cut's cleave.
window.SHOT = { pre: 1.6, dur: 6,
  setup() { cam({ camDist: 0.75 }); plaza(0, -306, Math.PI); autoParry(true); window.E = Enemies.spawn('brute', 0, -309, {}); E.hp = E.maxHp = 9999; },
  each(k, t) { operator([Player, E], { yaw: -0.7, dist: 5.4, up: 0.8, follow: 0.6, lookUp: 1.4, k: 3, fov: -6 }); if (E.cooldown > 0.6) E.cooldown = 0.6; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)}` : null; },
};
