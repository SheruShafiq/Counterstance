// Vee down the Long Streets at night: the sprint, the coil charged with Weight, the break, a slide, a jump and its double, the dash.
let st = 0;
const tl = timeline([[-0.5, 'tap', 'ShiftLeft'], [0.2, 'down', 'ShiftLeft'], [1.9, 'up', 'ShiftLeft'], [4.3, 'down', 'KeyC'], [4.5, 'up', 'KeyC'], [5.2, 'down', 'Space'], [5.55, 'up', 'Space'], [5.75, 'down', 'Space'], [6.0, 'up', 'Space'], [6.3, 'tap', 'ShiftLeft']]);
window.SHOT = { pre: 0.7, dur: 8,
  setup() { town('approach', 0, 95, Math.PI, 'vee'); Combat.debt = 8; cam({ camDist: 0.85 }); },
  each(k, t) { const P = Player; if (t > -0.6) steer(-P.x * 0.1, -1); tl(t);
    chase({ yaw: Math.PI, back: 4.6, up: 1.0, lookUp: 1.5, side: 1.5 * Math.sin(t * 0.35 + 0.6), ahead: 3, k: 14, turn: 0.1, fov: -6 }); },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(0)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)}` : null; },
};
