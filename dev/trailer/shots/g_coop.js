// Co-op: Vee (recorded, the host) and Clyde (the second page, the guest) in the Lower Ring against a turned crowd; both parry, both cut.
let cd = 0, gcd = 0;
window.SHOT = { coop: true, pre: 4, dur: 10,
  setup() { town('port', 0, 26, Math.PI, 'vee'); autoParry(true); Tune.load(); Tune.v.aggression = 1.6;
    window.G = [...ring('ronin', 5, 5, 0, 18, 0.2, { spawn: 'none' }), ...ring('dancer', 2, 6, 0, 18, 1.0, { spawn: 'none' }), Enemies.spawn('brute', 0, 14, { spawn: 'none' })]; for (const e of G) { blue(e); e.hp = e.maxHp = 260; } },
  guestSetup() { Player.setHero('clyde', true); autoParry(true); },
  guestEach(k, t) { const P = Player, e = nearest(); gcd -= 1 / 60; if (e && P.state !== 'dead') { P.faceTo(e.x, e.z); Cam.yaw = P.yaw + Math.PI; const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (gcd <= 0 && d < 9) { press('Mouse0'); gcd = 0.55; } else up('Mouse0'); if (d > 6) steer(e.x - P.x, e.z - P.z, 0.8); else steer(null); } },
  each(k, t) { const P = Player, e = nearest(); cd -= 1 / 60; if (e) { if (Math.hypot(e.x - P.x, e.z - P.z) > 2.6) steer(e.x - P.x, e.z - P.z, 0.7); else { steer(null); P.faceTo(e.x, e.z); if (cd <= 0) { press('Mouse0'); cd = 0.3; } else up('Mouse0'); } }
    const pt = typeof Partner !== 'undefined' && Partner.here ? Partner : P; operator([P, pt], { yaw: 0.9 + t * 0.05, dist: 6.2, up: 1.1, follow: 0.8, lookUp: 1.2, k: 2.5, fov: -2 }); },
  log(k) { return k % 60 === 0 ? `${k} ${Player.state} partner=${typeof Partner !== 'undefined' && Partner.here} hero=${typeof Partner !== 'undefined' && Partner.hero} alive=${Enemies.list.filter((e) => e.alive).length} net=${Net.connected}` : null; },
};
