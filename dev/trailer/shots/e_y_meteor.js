// Clyde's meteor (C in the air, the shotgun's dive): a blast over him drives him down, held, another every 0.15 s; the roof cratered where he
// lands and the crowd round it thrown out. A re-record of g_clyde_meteor: the same staging, with the swordsmen on their own AI (no cooldown pins).
window.__ydT = timeline([[0.2, 'tap', 'Space'], [0.45, 'down', 'KeyC'], [1.2, 'up', 'KeyC']]);
window.SHOT = { pre: 0.6, dur: 4.2,
  setup() {
    town('strip', 0, 40, Math.PI, 'clyde'); autoParry(true);
    window.G = ring('ronin', 6, 5, 0, 40, 0.2, { spawn: 'none' }); for (const e of G) { blue(e); e.hp = e.maxHp = 200; }
  },
  each(k, t) {
    const P = Player; __ydT(t);
    if (t > 0.3 && !P.onGround) steer(0, -1, 0.6); else steer(null);
    Cam.cine = { pos: new THREE.Vector3(P.x + 8, Math.max(2.4, P.y + 2.2), P.z + 6), look: new THREE.Vector3(P.x, P.y * 0.6 + 1.5, P.z - 1), k: 5, fovAdd: 2 };
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} alive=${G.filter((e) => e.alive).length}` : null; },
};
