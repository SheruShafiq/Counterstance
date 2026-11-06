// v5 review (2026-11-06): Hal, the phase boss (TO_TEST, FB-1076), on today's main, spawned in the Lower Ring as the sandbox's console
// line does it; Vee answers his blows (autoParry) and cuts at him; the game's camera on him, the HUD on. His phases come by his health.
let ap = 0;
window.SHOT = { pre: 1.6, dur: 14, hud: 'full',
  setup() { town('ring', 0, 12, Math.PI, 'vee'); autoParry(true); window.H = Enemies.spawn('brute', 0, 6, { spawn: 'none', boss: true, bossId: 'hal' }); },
  each(k, t) { const P = Player; look(H, t < 0 ? 1 : 0.15, 1.4);
    if (ap) { up('Mouse0'); ap = 0; } else if (t > 0.5 && Math.hypot(H.x - P.x, H.z - P.z) < 3.4 && k % 14 === 0) { press('Mouse0'); ap = 1; }
    steer(Math.hypot(H.x - P.x, H.z - P.z) > 3.0 ? H.x - P.x : null, H.z - P.z); if (t > 6 && H.hp > H.maxHp * 0.45) H.hp -= H.maxHp * 0.004; },
  log(k) { const P = Player; return k % 20 === 0 ? `${((k - 96) / 60).toFixed(2)} ${P.state} hp=${P.hp | 0} H=${H.state} ${(H.hp / H.maxHp * 100) | 0}% phase=${H.boss ? H.boss.phase : '-'} streak=${Combat.streak}` : null; },
};
