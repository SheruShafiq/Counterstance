// Clyde's double barrel (the second rung, parries 10-29): a Shift blast standing still fires both barrels at once, two shells, eighteen
// pellets, and the kick throws him back a step. Fired at the crosshair, the swordsmen walking in (real AI, no pins).
window.__ytl = timeline([[0.3, 'tap', 'ShiftLeft'], [1.5, 'tap', 'ShiftLeft']]);
window.SHOT = { pre: 0.8, dur: 3.6,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    Gun.setLevel(Player, 10, true);
    window.__y = { e: [-2.0, 0, 2.0].map((x) => blue(Enemies.spawn('ronin', x, 19 + (x === 0 ? -0.8 : 0), { spawn: 'none' }))) };
  },
  each(k, t) { __ytl(t); const P = Player; Cam.cine = { pos: new THREE.Vector3(P.x + 3.2, P.y + 2.4, P.z + 7.5), look: new THREE.Vector3(0, 1.3, 19), k: 6, fovAdd: 0 }; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} ladder=${Player.gun.ladder} ammo=${Player.gun.ammo} alive=${window.__y.e.filter((e) => e.alive).length}` : null; },
};
