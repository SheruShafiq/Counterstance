// v5 take, bars 40-41 (co-op): Vee (this page, the host) and Clyde (the second page, linked through the game's own Net) in the spaceport's
// hall against a mixed crowd; co-op synergy on (the live site's default): her send-offs streak pink to him and his next hit is the catch
// (CAUGHT), parries together climb IN STEP. The game's camera on Vee, the HUD on. No slow motion (co-op).
const KIND = ['ronin', 'gunner', 'ronin', 'brute', 'ronin', 'dancer', 'ronin', 'brute', 'ronin', 'gunner', 'ronin'];
let vc = 1.0, vBusy = 0, gT = 0;
window.SHOT = { coop: true, pre: 3, dur: 8, hud: 'full', notes: false,
  setup() { town('port', 0, 26, Math.PI, 'vee'); cam({ camDist: 0.85 }); autoParry(true); Tune.load(); Tune.v.aggression = 1.6;
    const n = KIND.length;
    window.G = KIND.map((t, i) => { const x = -7 + 14 * i / (n - 1), z = 20 + (i % 3) * 1.3 + (t === 'gunner' ? -3 : 0);
      const e = Enemies.spawn(t, x, z, { spawn: 'none' }); e.hp = e.maxHp = t === 'brute' ? 220 : 110; return e; }); },
  guestSetup() { Player.setHero('clyde', true); place2(2.4, 25.5, Math.PI); autoParry(true); },
  guestEach(k, t) { const P = Player, e = nearest(); gT += 1 / 60;
    if (!e || P.state === 'dead') { up('Mouse0'); return; }
    const d = Math.hypot(e.x - P.x, e.z - P.z); P.faceTo(e.x, e.z);
    if (d < 11 && gT % 0.58 < 0.42) press('Mouse0'); else up('Mouse0');
    if (d > 6.5) steer(e.x - P.x, e.z - P.z, 0.85); else steer(null); },
  each(k, t) { const P = Player, e = nearest();
    vc -= 1 / 60; vBusy -= 1 / 60;
    if (e) { const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d > 2.4) { steer(e.x - P.x, e.z - P.z, 0.9); up('Mouse0'); }
      else { steer(null); P.faceTo(e.x, e.z);
        if (vc <= 0 && vBusy <= 0) { vBusy = 0.38; vc = 2.4; }
        if (vBusy > 0) press('Mouse0'); else if (k % 18 === 0) press('Mouse0'); else up('Mouse0'); }
      yawTo(e.x, e.z, 0.05); }
    else { steer(null); up('Mouse0'); }
    Cam.pitch += (0.1 - Cam.pitch) * 0.1; },
  log(k) { return k % 60 === 0 ? `${((k - 180) / 60).toFixed(2)} ${Player.state} partner=${typeof Partner !== 'undefined' && Partner.here} alive=${Enemies.list.filter((e) => e.alive).length} net=${Net.connected} streak=${Combat.streak}` : null; },
};
