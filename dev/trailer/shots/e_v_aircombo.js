// Crew v, e_v_aircombo: one uninterrupted air combo. The ground cut, the held launcher on the second cut, the leap after him, the four-cut air
// string (rise, turn, split, send-off), then C plunges her down into the plaza. The camera holds Vee the whole way, rising with her; no cut away.
const tl = timeline([
  [0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.56, 'down', 'Mouse0'], [0.92, 'up', 'Mouse0'],
  [1.12, 'tap', 'Mouse0'], [1.50, 'tap', 'Mouse0'], [1.78, 'tap', 'Mouse0'], [2.08, 'tap', 'Mouse0'], [2.42, 'tap', 'Mouse0'],
  [2.75, 'tap', 'KeyC'],
]);
window.SHOT = {
  pre: 1.4, dur: 5.0,
  setup() { cam({ camDist: 0.8 }); loveTown(); startSet(0, -302, Math.PI); autoParry(true); window.E = Enemies.spawn('ronin', 0.5, -304.6, { spawn: 'walk' }); E.hp = E.maxHp = 400; },
  each(k, t) { tl(t); operator([Player], { yaw: 0.55, dist: 7.2, up: 1.0, follow: 0.9, lookUp: 1.3, k: 3, floor: 0, fov: -4 }); },
  log(k) { return k % 6 === 0 ? `${k} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} y=${Player.y.toFixed(1)} hp=${Player.hp} E ${E.state} ey=${E.y.toFixed(1)}${E.alive ? '' : 'x'}` : null; },
};
