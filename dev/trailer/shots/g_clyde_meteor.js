// Clyde's meteor: up on a blast, then down on the gun into a crowd; the ground gives way under it.
window.SHOT = { pre: 1.2, dur: 5.5,
  setup() { town('strip', 0, 40, Math.PI, 'clyde'); autoParry(true); window.G = ring('ronin', 7, 4.5, 0, 31, 0.2, { spawn: 'none' }); for (const e of G) { blue(e); e.cooldown = 99; e.hp = e.maxHp = 200; } },
  each(k, t) { const P = Player;
    if (t > 0.2 && t < 0.25) { press('Space'); } if (t > 0.6 && t < 0.65) { up('Space'); press('ShiftLeft'); } if (t > 0.7 && t < 0.75) up('ShiftLeft');
    if (t > 0.3 && !P.onGround) steer(0, -1, 0.6); else steer(null);
    if (t > 1.0 && t < 1.05) press('KeyC'); if (t > 2.4 && t < 2.45) up('KeyC');
    Cam.cine = { pos: new THREE.Vector3(9, 2.2, 38), look: new THREE.Vector3(0, P.y * 0.6 + 1.5, (P.z + 31) / 2), k: 5, fovAdd: 2 }; },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} alive=${G.filter((e) => e.alive).length}` : null; },
};
