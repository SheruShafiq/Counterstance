// Clyde's drum (the shotgun's third rung): held, it fires; a crowd thrown across the market, the stalls coming apart.
window.SHOT = { pre: 1.2, dur: 6,
  setup() { town('ring', 0, 30, Math.PI, 'clyde'); autoParry(true); let i = 0; while (Player.gun.ladder !== 'drum' && i++ < 80) Gun.setLevel(Player, i, true); Player.gun.ammo = 30;
    window.G = []; for (let r = 0; r < 2; r++) for (let c = -2; c <= 2; c++) { const e = blue(Enemies.spawn(r ? 'ronin' : 'brute', c * 2.2, 22 - r * 3, { spawn: 'none' })); e.cooldown = 99; e.hp = e.maxHp = 90; G.push(e); } },
  each(k, t) { const P = Player; P.faceTo(0, 18); if (t > 0.3 && t < 3.6) { press('Mouse0'); } else up('Mouse0'); if (t > 3.8 && t < 3.85) press('ShiftLeft'); if (t > 3.9) up('ShiftLeft');
    Cam.cine = { pos: new THREE.Vector3(8.5, 1.7, 34.5), look: new THREE.Vector3(-0.5, 1.2, 25), k: 6, fovAdd: -2 }; },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} ammo=${Player.gun.ammo} ladder=${Player.gun.ladder} alive=${G.filter((e) => e.alive).length}` : null; },
};
