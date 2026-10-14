// Crew c, e_c_air: the air. A quick launcher (the hold on the string's second cut), the leap after him, the four-cut air string, and C
// drags him down into the plaza. The lens stands off to the side and above; the swordsman is spawned in front of Vee, away from it.
const tl = timeline([
  [0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.56, 'down', 'Mouse0'], [0.92, 'up', 'Mouse0'],
  [1.12, 'tap', 'Mouse0'], [1.50, 'tap', 'Mouse0'], [1.78, 'tap', 'Mouse0'], [2.08, 'tap', 'Mouse0'], [2.42, 'tap', 'Mouse0'],
  [2.75, 'tap', 'KeyC'],
]);
window.SHOT = {
  pre: 1.5, dur: 4.8,
  // (-302: the air string carries her ~15 m forward, and the plaza's edge is at -332)
  setup() { cam({ camDist: 0.8 }); loveTown(); startSet(0, -302, Math.PI); autoParry(true); window.E = tough(Enemies.spawn('ronin', 0.5, -304.6, {}), 3000); },
  // the lens holds its height: the swordsman falls, the camera doesn't drop the sky with him
  each(k, t) { tl(t);
  operator([Player, E], { yaw: -0.7, dist: 7.0, up: 1.1, follow: 0.25, lookUp: 1.6, k: 2.6, floor: 0, fov: -6 }); },
  log(k) { return k % 6 === 0 ? `${k} ${Player.state}:${Player.attack ? Player.attack.key : ''} y=${Player.y.toFixed(1)} hp=${Player.hp} E ${E.state} ey=${E.y.toFixed(1)}` : null; },
};
