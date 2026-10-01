// An alien dancer's barrage, answered; it's open: the brutal kill.
let opened = false;
window.SHOT = { pre: 0.5, dur: 5.5,
  setup() { cam({ camDist: 0.7 }); plaza(0, -306, Math.PI); const d = Enemies.spawn('dancer', 0, -308.2, { alien: true }); __run(1.4); d.state = 'idle'; d.cooldown = 0; __readFirst(); d.startHundred(); window.D = d; },
  each(k, t) { if (!opened && Player.isOpen(D)) { opened = true; window.openAt = t; } if (opened && t > openAt + 0.25 && t < openAt + 0.3) { Player.faceTo(D.x, D.z); press('Mouse0'); } else up('Mouse0');
    operator([Player, D], { yaw: -0.9, dist: 4.4, up: 0.8, follow: 0.6, lookUp: 1.2, k: 3, fov: -8 }); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} D:${D.state} alive=${D.alive}` : null; },
};
