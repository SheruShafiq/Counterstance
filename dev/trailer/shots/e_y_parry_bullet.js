// Clyde parries a bullet with his open hand: a gunner 9 m off, the camera a SIDE view (perpendicular to the line from Clyde to the gunner, on
// his right), both in frame, from a static operator camera. autoParry reads the rounds; the flick is his own (not a blade's). Lights stay on.
window.SHOT = { pre: 0.5, dur: 4.6,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    window.__y = { e: blue(Enemies.spawn('gunner', 0, 21, { spawn: 'none' })), ln: -1 };
  },
  each(k, t) {
    operator([Player, __y.e], { dist: 7.5, up: 1.6, yaw: Math.PI / 2, k: 6, lookUp: 1.2 });
  },
  log(k) { const P = Player, Y = window.__y; if (P.limbN !== Y.ln) { Y.ln = P.limbN; return `${k} parry#${P.limbN} ${P.limb} ${P.state}`; } return null; },
};
