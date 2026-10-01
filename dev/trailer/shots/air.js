// Air combat, one take: two cuts, the quick launcher (held), the leap after him, the four-cut air string, C drags him down.
const tl = timeline([
  [0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.56, 'down', 'Mouse0'], [0.92, 'up', 'Mouse0'],
  [1.12, 'tap', 'Mouse0'], [1.50, 'tap', 'Mouse0'], [1.78, 'tap', 'Mouse0'], [2.08, 'tap', 'Mouse0'], [2.42, 'tap', 'Mouse0'],
]);
window.SHOT = {
  pre: 1.5, dur: 4.4,
  setup() { cam({ camDist: 0.8 }); loveTown(); startSet(0, -306, Math.PI); window.E = tough(Enemies.spawn('ronin', 0, -308.6, {}), 3000); autoParry(true); },
  each(k, t) { tl(t); operator([Player, E], { yaw: 0.55, dist: 5.6, up: 0.85, follow: 0.85, lookUp: 1.2, k: 3.2, floor: 0, fov: -6 }); },
  log(k) { return k % 6 === 0 ? `${k} ${Player.state}:${Player.attack ? Player.attack.key : ''} y=${Player.y.toFixed(1)} hp=${Player.hp} E ${E.state} ey=${E.y.toFixed(1)}` : null; },
};
