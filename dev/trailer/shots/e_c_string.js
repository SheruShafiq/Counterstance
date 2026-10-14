// Crew c, e_c_string: the full ground string, all five cuts (draw, return, thrust, wheel, the fall slam and its ink frame) into a
// group of swordsmen. v2: the camera stands off to Vee's left, a body-length back, and the swordsmen are spawned in front of her, on the far side
// from the lens (v1 put the lens inside a body at 2.2 s).
const tl = timeline([[0.00, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.55, 'tap', 'Mouse0'], [0.85, 'tap', 'Mouse0'], [1.16, 'tap', 'Mouse0']]);
window.SHOT = {
  pre: 1.6, dur: 3.4,
  setup() {
    cam({ camDist: 0.8 }); loveTown(); startSet(0, -305, Math.PI); autoParry(true);
    window.E = tough(Enemies.spawn('ronin', 0, -307.8, {}), 3000);
    window.G = [tough(Enemies.spawn('ronin', 1.2, -308.9, {}), 3000), tough(Enemies.spawn('ronin', 2.0, -310.6, {}), 3000), tough(Enemies.spawn('ronin', -1.0, -310.0, {}), 3000)];
  },
  each(k, t) {
    tl(t);
    for (const e of G) { if (!e.home && e.state === 'idle') e.home = [e.x, e.z]; if (e.home && e.hp === e.maxHp) { e.x = e.home[0]; e.z = e.home[1]; e.vx = e.vz = 0; } } // the others wait where they stand
    operator([Player, E, G[0]], { yaw: -0.95, dist: 4.0, up: 1.0, follow: 0.8, lookUp: 1.2, k: 3.2, floor: 0, fov: -2 });
  },
  log(k) { return k % 12 === 0 ? `${k} ${Player.state}:${Player.attack ? Player.attack.key : ''} E ${E.state} hp=${E.hp} G=${G.map((g) => g.state + ':' + g.x.toFixed(1) + ',' + g.z.toFixed(1)).join(' ')}` : null; },
};
