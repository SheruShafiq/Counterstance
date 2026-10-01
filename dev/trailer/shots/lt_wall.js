// The Wall in the plaza: a dancer's hundred cuts; the first blow read, every blow after answered.
window.SHOT = { pre: 0.6, dur: 5,
  setup() { cam({ camDist: 0.7 }); plaza(0, -306, Math.PI); const d = Enemies.spawn('dancer', 0, -308.4, {}); __run(1.4); d.state = 'idle'; d.cooldown = 0; __readFirst(); d.startHundred(); window.D = d; },
  each(k, t) { operator([Player, D], { yaw: 0.75, dist: 4.6, up: 0.75, follow: 0.6, lookUp: 1.25, k: 3, fov: -8 }); },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} D:${D.state} lit=${FX.lit.toFixed(2)} flow=${Combat.flow.count}` : null; },
};
