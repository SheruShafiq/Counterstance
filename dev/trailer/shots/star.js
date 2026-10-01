// The Star: twenty-two Weight, a few levels of charge, the giant beam.
const tl = timeline([[-3.2, 'down', 'KeyE'], [0.6, 'up', 'KeyE']]);
window.SHOT = {
  pre: 3.4, dur: 7,
  setup() { cam({ camDist: 0.9 }); arena(Math.PI, 0, 14); window.G = [...ring('ronin', 6, 5, 0, 0, 0.2), ...ring('brute', 2, 2, 0, 0, 0.9), ...ring('gunner', 3, 9, 0, 0, 0.5)]; for (const e of G) { e.cooldown = 99; } Combat.debt = 30; },
  each(k, t) { tl(t); if (t < 0) { yawTo(0, 0, 1); } Cam.pitch = 0.1; },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
