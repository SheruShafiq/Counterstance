// The ground string into the launcher, the leap after them, the air string, and C dragging them down.
const tl = timeline([
  [0.00, 'tap', 'Mouse0'], [0.26, 'tap', 'Mouse0'], [0.52, 'tap', 'Mouse0'], [0.84, 'down', 'Mouse0'], [1.2, 'up', 'Mouse0'],
  [1.45, 'tap', 'Mouse0'], [1.85, 'tap', 'Mouse0'], [2.1, 'tap', 'Mouse0'], [2.4, 'tap', 'Mouse0'], [2.75, 'tap', 'KeyC'],
]);
window.SHOT = {
  pre: 1.6, dur: 4.6, stills: [],
  setup() {
    cam({ camDist: 0.75 });
    arena(Math.PI * 0.75); autoParry(true);
    window.E = tough(Enemies.spawn('ronin', 0, 3.6, {}));
  },
  each(k, t) { if (t < 0) Cam.yaw = Math.atan2(Player.x - E.x, Player.z - E.z) + 0.7; Cam.pitch = 0.1; tl(t); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state}:${Player.attack ? Player.attack.key : ''} y=${Player.y.toFixed(1)} E ${E.state} ey=${E.y.toFixed(1)} hp=${E.hp}` : null; },
};
