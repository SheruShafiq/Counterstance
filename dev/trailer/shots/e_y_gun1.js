// Clyde's shotgun, the first rung (the pump, parries 0-9): a tap is one shell, nine pellets; held, he loads three and lets go, and three
// shells go through a guard. Every shot at the crosshair, the three swordsmen walking in, the real AI (no pins).
window.__ytl = timeline([[0.3, 'tap', 'Mouse0'], [1.3, 'down', 'Mouse0'], [1.85, 'up', 'Mouse0']]);
window.SHOT = { pre: 0.8, dur: 3.8,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    window.__y = { e: [-2.0, 0, 2.0].map((x) => blue(Enemies.spawn('ronin', x, 19 + (x === 0 ? -0.8 : 0), { spawn: 'none' }))) };
  },
  each(k, t) { __ytl(t); const P = Player; Cam.cine = { pos: new THREE.Vector3(P.x + 3.2, P.y + 2.4, P.z + 7.5), look: new THREE.Vector3(0, 1.3, 19), k: 6, fovAdd: 0 }; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} ladder=${Player.gun.ladder} ammo=${Player.gun.ammo} alive=${window.__y.e.filter((e) => e.alive).length}` : null; },
};
