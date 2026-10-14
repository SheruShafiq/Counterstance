// v4 (63.76-72.90, 4 bars): the Wall in co-op, back to back in the plaza: dancers' hundred cuts from every side, swordsmen and a brute
// between; both carried by the Wall (one parry, rule 1), Vee's in the dark, Clyde's limbs lit; the streak climbing. Vee's game camera,
// the mouse swung slowly round the two of them. No slow motion here (rule 2: never on a parry or the Wall, not even in a trailer).
window.SHOT = { coop: true, pre: 4.5, dur: 9.5, hud: 'full',
  setup() { nightAt(0, -311, Math.PI, 'vee'); cam({ camDist: 0.85 }); autoParry(true); Tune.load(); Tune.v.attackers = 7; Tune.v.aggression = 3;
    window.D = ring('dancer', 5, 3.4, 0, -312, 0.4, { spawn: 'none' }); window.G = [...D, ...ring('ronin', 3, 4.2, 0, -312, 1.1, { spawn: 'none' }), Enemies.spawn('brute', 0, -316.8, { spawn: 'none' })];
    for (const e of G) e.hp = e.maxHp = 99999; Cam.yaw = 0.5; Cam.pitch = 0.32; },
  guestSetup() { Player.setHero('clyde', true); night(); startSet(0, -313, 0); autoParry(true); },
  guestEach(k, t) { Player.faceTo(0, -320); if (k % 60 === 0) console.log('guest', k, Player.hero, Player.state, Player.hp | 0, Player.x.toFixed(1), Player.z.toFixed(1), Combat.streak); },
  each(k, t) { for (const d of D) if (d.state === 'idle' && d.cooldown < 0.5 && t > -0.6) d.startHundred(20);
    if (t > -0.6) { Cam.yaw += 0.0055; Cam.pitch += (0.32 - Cam.pitch) * 0.05; } },
  log(k) { return k % 30 === 0 ? `${((k - 270) / 60).toFixed(2)} ${Player.state} hp=${Player.hp | 0} streak=${Combat.streak} partner=${typeof Partner !== 'undefined' && Partner.here ? Partner.hp | 0 : '-'} lit=${FX.lit.toFixed(2)}` : null; },
};
