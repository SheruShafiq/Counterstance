// Clyde's howitzer (the top shotgun rung, parries 50+): every blast is an explosive shell that bursts where it leaves the gun, and it
// throws the group. Two shells, at the crosshair, into three swordsmen bunched together (real AI, no pins).
window.__ytl = timeline([[0.3, 'tap', 'Mouse0']]);
window.SHOT = { pre: 0.8, dur: 2.6,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    Gun.setLevel(Player, 50, true);
    window.__y = { e: [[-1.1, 0], [1.1, 0.2], [0, -1.2]].map(([x, z]) => blue(Enemies.spawn('ronin', x, 17.5 + z, { spawn: 'none' }))) };
  },
  each(k, t) { __ytl(t); const P = Player; Cam.cine = { pos: new THREE.Vector3(P.x + 3.2, P.y + 2.4, P.z + 7.5), look: new THREE.Vector3(0, 1.3, 18), k: 6, fovAdd: 0 }; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} ladder=${Player.gun.ladder} ammo=${Player.gun.ammo} alive=${window.__y.e.filter((e) => e.alive).length}` : null; },
};
