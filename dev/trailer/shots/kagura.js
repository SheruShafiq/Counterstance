// The Flame Dance: twelve Weight, a short charge, then every cut is a press; the dragon after.
const clicks = []; for (let i = 0; i < 12; i++) clicks.push([0.55 + i * 0.22, 'tap', 'Mouse0']);
const tl = timeline([[-1.2, 'down', 'KeyE'], [0.0, 'up', 'KeyE'], ...clicks]);
window.SHOT = {
  pre: 2.6, dur: 7.5,
  setup() { cam({ camDist: 0.85 }); arena(Math.PI); window.G = ring('ronin', 6, 6.5, 0, 0, 0.3); for (const e of G) { e.cooldown = 99; } Combat.debt = 14; },
  each(k, t) { tl(t); Cam.pitch = 0.16; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
