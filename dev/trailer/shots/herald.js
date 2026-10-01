// The One Cut: every blow kills. Parry the quick one and it's worth a hundred parries.
window.SHOT = {
  pre: 2.5, dur: 9,
  setup() { cam({ camDist: 0.8 }); arena(Math.PI * 0.85); autoParry(true); window.E = Enemies.spawn('herald', 0, 2.5, {}); },
  each(k, t) { Cam.yaw += wrapAngle(Math.atan2(Player.x - E.x, Player.z - E.z) + 0.8 - Cam.yaw) * 0.05; Cam.pitch = 0.1; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state}:${E.move || ''} lit=${FX.lit.toFixed(2)} hp=${Player.hp}` : null; },
};
