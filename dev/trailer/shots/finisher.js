// An alien dancer's barrage read from the front (the Wall), then it's open: the brutal kill.
let opened = false;
window.SHOT = {
  pre: 0.4, dur: 5.5,
  setup() {
    cam({ camDist: 0.7 });
    Game.start(1); __run(0.3); clearEnemies(); Game.banner = null; Game.hz = {}; Arcade.onCleared = () => {};
    Player.x = 0; Player.z = 4; Player.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.12;
    const d = Enemies.spawn('dancer', 0, 1.6, { spawn: 'drop', alien: true }); __run(1.2); d.state = 'idle'; d.cooldown = 0; __readFirst(); d.startHundred(); window.D = d;
    Cam.yaw = Math.atan2(Player.x - d.x, Player.z - d.z) - 0.9;
  },
  each(k, t) { if (!opened && Player.isOpen(D)) { opened = true; window.openAt = t; } if (opened && t > openAt + 0.25 && t < openAt + 0.3) { Player.faceTo(D.x, D.z); press('Mouse0'); } else up('Mouse0'); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} D:${D.state} alive=${D.alive} open=${Player.isOpen(D)}` : null; },
};
