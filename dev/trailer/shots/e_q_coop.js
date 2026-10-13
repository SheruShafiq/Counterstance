// Crew q, e_q_coop: CO-OP. Vee (the host) and Clyde (the guest, linked through the game's own Net) take on a LARGE mixed wave in the
// port: six swordsmen, three gunners, two brutes, two dancers. Vee launches a swordsman with the rising cut while Clyde's shotgun takes the
// gunners; both are on autoParry, so the blows are read. The camera is a wide steady operator on BOTH heroes. No enemy is pinned: they
// fight on their own AI, and no slow motion (co-op forbids it).
const KIND = ['ronin', 'gunner', 'ronin', 'brute', 'ronin', 'dancer', 'gunner', 'ronin', 'brute', 'ronin', 'gunner', 'dancer', 'ronin'];
let vc = 1.2, vBusy = 0, gT = 0;
window.SHOT = { coop: true, pre: 3, dur: 7,
  setup() { town('port', 0, 26, Math.PI, 'vee'); autoParry(true); Tune.load(); Tune.v.aggression = 1.6;
    const n = KIND.length;
    window.G = KIND.map((t, i) => { const x = -8.5 + 17 * i / (n - 1), z = 19.5 + (i % 3) * 1.4 + (t === "gunner" ? -3 : 0);
      const e = blue(Enemies.spawn(t, x, z, { spawn: 'none' })); e.hp = e.maxHp = t === 'brute' ? 220 : 90; return e; });
  },
  guestSetup() { Player.setHero('clyde', true); place2(2.2, 26, Math.PI); autoParry(true); },
  // Clyde: the shotgun held in bursts (0.42 s down, 0.16 s up) on the nearest enemy within 11 m; steers in beyond 6.5 m
  guestEach(k, t) { const P = Player, e = nearest(); gT += 1 / 60;
    if (!e || P.state === 'dead') { up('Mouse0'); return; }
    const d = Math.hypot(e.x - P.x, e.z - P.z); P.faceTo(e.x, e.z);
    if (d < 11 && gT % 0.58 < 0.42) press('Mouse0'); else up('Mouse0');
    if (d > 6.5) steer(e.x - P.x, e.z - P.z, 0.85); else steer(null); },
  // Vee: steer in, tap the string; every 2.6 s the rising cut is held on the nearest (the launcher)
  each(k, t) { const P = Player, e = nearest();
    vc -= 1 / 60; vBusy -= 1 / 60;
    if (e) { const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d > 2.4) { steer(e.x - P.x, e.z - P.z, 0.9); up('Mouse0'); }
      else { steer(null); P.faceTo(e.x, e.z);
        if (vc <= 0 && vBusy <= 0) { vBusy = 0.38; vc = 2.6; }
        if (vBusy > 0) press('Mouse0'); else if (k % 18 === 0) press('Mouse0'); else up('Mouse0'); } }
    else { steer(null); up('Mouse0'); }
    const pt = typeof Partner !== 'undefined' && Partner.here ? Partner : P;
    operator([P, pt], { yaw: 0.55, dist: 8.5, up: 2.2, follow: 0.3, lookUp: 1.0, k: 2.5, fov: 2 });
  },
  log(k) { return k % 60 === 0 ? `${k} ${Player.state} partner=${typeof Partner !== 'undefined' && Partner.here} hero=${typeof Partner !== 'undefined' && Partner.hero} alive=${Enemies.list.filter((e) => e.alive).length} net=${Net.connected}` : null; },
};
