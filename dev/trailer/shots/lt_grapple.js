// Grapple a swordsman across the plaza: he's yanked in, and the catch cut meets him in the air.
const fire = (e) => { Player.aim = { x: e.center[0], y: e.center[1], z: e.center[2], dist: Math.hypot(e.x - Player.x, e.z - Player.z), actor: e, ok: true }; Player.fireHook(); };
const tl = timeline([[0.3, () => fire(window.RA)], [0.77, 'tap', 'Mouse0']]);
window.SHOT = { pre: 1.6, dur: 2.6,
  setup() { cam({ camDist: 0.7 }); plaza(2, -300, Math.PI); autoParry(true); window.RA = tough(Enemies.spawn('ronin', -1, -311, {}), 400); },
  each(k, t) { tl(t); operator([Player, RA], { yaw: 1.2, dist: 7.5, up: 0.9, follow: 0.6, lookUp: 1.3, k: 3.5, fov: -8 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} A:${RA.state}` : null; },
};
