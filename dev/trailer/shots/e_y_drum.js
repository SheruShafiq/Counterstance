// Clyde's drum (the shotgun's third rung, parries 30-49): held, it fires a blast every 0.15 s from its magazine of 24; a crowd thrown across
// the market, the stalls coming apart. A re-record of g_clyde_drum: the same staging, but the crowd keeps its own AI (no cooldown pins).
window.SHOT = { pre: 1.0, dur: 4.4,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); autoParry(true);
    Gun.setLevel(Player, 30, true); Player.gun.ammo = Player.gun.ammo || 24;
    window.G = []; for (let r = 0; r < 2; r++) for (let c = -2; c <= 2; c++) { const e = blue(Enemies.spawn(r ? 'ronin' : 'brute', c * 2.2, 22 - r * 3, { spawn: 'none' })); e.hp = e.maxHp = 90; G.push(e); }
  },
  each(k, t) {
    const P = Player; __ydT(t);
    Cam.cine = { pos: new THREE.Vector3(P.x + 5, 2.6, P.z + 9), look: new THREE.Vector3(0, 1.4, 21), k: 6, fovAdd: -2 };
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} ammo=${Player.gun.ammo} ladder=${Player.gun.ladder} alive=${G.filter((e) => e.alive).length}` : null; },
};
window.__ydT = timeline([[0.4, 'down', 'Mouse0'], [3.8, 'up', 'Mouse0']]);
