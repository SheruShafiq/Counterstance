// v5 review (2026-11-06): the Wall at scale on today's main, in the spaceport's hall: dancers' hundred cuts from every side, swordsmen and
// a brute between, one read carrying the barrage (autoParry), the streak climbing; the game's camera a little closer, the HUD on.
window.SHOT = { pre: 1.2, dur: 14, hud: 'full',
  setup() { town('port', 0, 20, Math.PI, 'vee'); cam({ camDist: 0.85 }); autoParry(true); Tune.load(); Tune.v.attackers = 6; Tune.v.aggression = 3;
    window.D = ring('dancer', 4, 2.6, 0, 18, 0.4, { spawn: 'none' }); window.G = [...D, ...ring('ronin', 2, 3.2, 0, 18, 1.2, { spawn: 'none' }), Enemies.spawn('brute', 0, 14.5, { spawn: 'none' })];
    for (const e of G) { e.hp = e.maxHp = 99999; } place2(0, 18, Math.PI); },
  each(k, t) { for (const d of D) if (d.state === 'idle' && d.cooldown < 0.5 && t > -0.4) d.startHundred && d.startHundred(20);
    Cam.yaw += 0.0025; },
  log(k) { return k % 30 === 0 ? `${((k - 72) / 60).toFixed(2)} ${Player.state} hp=${Player.hp | 0} streak=${Combat.streak} flow=${Combat.flow ? Combat.flow.count : '-'} lit=${FX.lit.toFixed(2)}` : null; },
};
