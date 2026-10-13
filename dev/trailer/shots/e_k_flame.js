// Crew k, COUNTERS: the Flame Dance (kagura, Weight 14). Release, twelve attack presses 0.22 s apart, then the ribbon dragon. Staged as kagura.js.
const clicks = []; for (let i = 0; i < 12; i++) clicks.push([0.55 + i * 0.22, 'tap', 'Mouse0']);
const tl = timeline([[-1.2, 'down', 'KeyE'], [0.0, 'up', 'KeyE'], ...clicks]);
window.SHOT = { masks: [[0, 0, 560, 270], [1460, 40, 1920, 225], [0, 820, 560, 1070], [1450, 860, 1920, 1050], [860, 470, 1060, 670]], 
  pre: 2.6, dur: 7.5,
  setup() { cam({ camDist: 0.85 }); arena(Math.PI); window.G = ring('ronin', 6, 6.5, 0, 0, 0.3); for (const e of G) { e.cooldown = 99; } Combat.debt = 14; },
  each(k, t) { tl(t); Cam.pitch = 0.16; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
