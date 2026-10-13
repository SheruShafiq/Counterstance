// Clyde's movement on the shipped kit (every Shift is a blast; no dash): a blast behind him throws him down the Long Streets, a slide
// takes off on a blast into a swordsman (whoever's in the way flies), a jump out of a fast slide launches him, a blast under him in the air.
// The chase camera sits behind and above him and eases round with his way; it never turns him.
window.__ytl = timeline([[0.25, 'tap', 'ShiftLeft'], [0.9, 'tap', 'KeyC'], [1.3, 'tap', 'ShiftLeft'], [2.2, 'tap', 'Space'], [3.1, 'tap', 'Space']]);
window.SHOT = { pre: 0.6, dur: 3.8,
  setup() { town('approach', 0, 84, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true); window.__y = { e: blue(Enemies.spawn('ronin', 0, 58, { spawn: 'none' })) }; },
  each(k, t) { steer(0, -1); __ytl(t); chase({ back: 3.4, up: 1.7, side: 0.9, ahead: 2, k: 7, fov: 0, lookUp: 1.2 }); },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(0)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)}` : null; },
};
