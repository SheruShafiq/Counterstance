// Crew c, e_c_finisher_slow: the same take as e_c_finisher, slowed to 0.35 only over the split (the cuts and the blood, recording 0.4 to 1.2 s); the Wall's flash and the rest run at speed.
// Crew c, e_c_finisher: the brutal finisher on an opened alien. A dancer's barrage in the plaza, answered; then it's open, and Vee walks in
// for the kill (finisher.js, lt_finish.js: the alien takes the flurry, not the one clean cut of a townsperson's mercy).
let opened = false;
window.SHOT = { pre: 2.0, dur: 2.8, timescale: (t) => (t > 0.4 && t < 1.2 ? 0.35 : 1), // (the barrage is set up before the recording: the open falls near its start, the kill in the first seconds)
  setup() { cam({ camDist: 0.7 }); plaza(0, -306, Math.PI); const d = Enemies.spawn('dancer', 0, -308.2, { alien: true }); __run(1.4); d.state = 'idle'; d.cooldown = 0; __readFirst(); d.startHundred(); window.D = d; },
  each(k, t) { if (!opened && Player.isOpen(D)) { opened = true; window.openAt = t; } if (opened && t > openAt + 0.25 && t < openAt + 0.3) { Player.faceTo(D.x, D.z); press('Mouse0'); } else up('Mouse0');
    operator([Player, D], { yaw: -0.9, dist: 4.4, up: 0.8, follow: 0.6, lookUp: 1.2, k: 3, fov: -8 }); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} D:${D.state} alive=${D.alive} open=${Player.isOpen(D)}` : null; },
};
