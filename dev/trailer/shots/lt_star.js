// The Star: twenty-two Weight, a few levels of charge, the giant beam.
const tl = timeline([[-1.2, 'down', 'KeyE'], [2.6, 'up', 'KeyE']]);
window.SHOT = {
  pre: 1.4, dur: 7.5,
  setup() { cam({ camDist: 0.9 }); plaza(0, -298, Math.PI); window.G = [...ring('ronin', 6, 5, 0, -314, 0.2), ...ring('brute', 2, 2, 0, -314, 0.9), ...ring('gunner', 3, 8, 0, -314, 0.5)]; for (const e of G) { e.cooldown = 99; } Combat.debt = 30; },
  each(k, t) { tl(t); if (t < 0) { yawTo(0, -314, 1); } Cam.pitch = 0.1; },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
