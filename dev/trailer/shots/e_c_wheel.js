// Crew c, e_c_wheel: the wheel from the ground. Three flyers (casters) hang in front of Vee on the plaza; she wheels up at each in turn:
// a bladed storm on contact, the kick sends the caster off, and she drops back down to the next. Her facing is set once, to the flyers,
// so the camera never turns on its own.
const tl = timeline([[0.25, 'tap', 'Mouse0'], [1.35, 'tap', 'Mouse0'], [2.45, 'tap', 'Mouse0']]);
window.SHOT = {
  pre: 1.2, dur: 4.6,
  setup() {
    cam({ camDist: 0.9 }); loveTown(); startSet(0, -306, Math.PI); autoParry(true);
    window.G = [Enemies.spawn('caster', -1.6, -311.5, { spawn: 'fade' }), Enemies.spawn('caster', 1.8, -313.5, { spawn: 'fade' }), Enemies.spawn('caster', -0.4, -317.5, { spawn: 'fade' })];
    for (const e of G) { e.cooldown = 99; e.hp = e.maxHp = 300; }
  },
  // Vee alone, a steady height: the flyers rise out of the top of the frame
  each(k, t) { tl(t); operator([Player], { yaw: -0.85, dist: 4.2, up: 1.3, follow: 0, lookUp: 1.5, k: 3, floor: 0, fov: -2 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} alive=${G.map((g) => g.alive ? g.state + '@' + g.y.toFixed(1) : 'x').join(' ')}` : null; },
};
