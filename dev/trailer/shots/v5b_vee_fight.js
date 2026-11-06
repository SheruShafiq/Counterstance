// v5 rebuild (2026-11-06): v5's take on the game's camera at its tightest real settings (fov 45, Camera distance 0.7), the user's verdict FB-1233.
// v5 take, bars 22-25 (Vee from the scabbard): the Lower Ring's market, the game's camera (the mouse on her target), the HUD on. Sheathed
// (FB-1222), her first cut is the draw from the hip; the string, the held launcher, the leap after him, the air string stepping round him,
// the plunge; then the next one's blows read and answered (autoParry) with a cut back. One take, about 8 s.
const tl = timeline([[0.0, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.55, 'tap', 'Mouse0'], [0.86, 'down', 'Mouse0'], [1.2, 'up', 'Mouse0'], [1.42, 'tap', 'Mouse0'], [3.0, 'tap', 'KeyC']]);
let air = 0, ap = 0, cut = 0; const V5 = {}; // (no one-letter globals: v5_hook.js)
window.SHOT = { pre: 1.6, dur: 8.2, hud: 'full', notes: false,
  setup() { town('ring', 0, 10, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true);
    V5.foe = tough(Enemies.spawn('ronin', 0, 7.4, { spawn: 'none' }), 900);
    V5.foe2 = Enemies.spawn('ronin', -3.2, 4.8, { spawn: 'none' }); V5.foe2.hp = V5.foe2.maxHp = 500; V5.foe2.cooldown = 4.2;
    V5.crowd = ring('ronin', 3, 7, 0, 4, 0.5, { spawn: 'none' }); for (const e of V5.crowd) { e.hp = e.maxHp = 400; e.cooldown = 99; } },
  each(k, t) { const P = Player, F = V5.foe2; tl(t);
    if (ap) { up('Mouse0'); ap = 0; }
    else if (t > 1.5 && t < 3.0 && air < 5 && !P.onGround && (P.state === 'follow' && P.stateT > 0.05 || P.state === 'free' || P.state === 'attack' && P.attack && P.attack.t >= P.attack.def.cancel)) { press('Mouse0'); ap = 1; air++; }
    else if (t > 5.2 && F.alive && Math.hypot(F.x - P.x, F.z - P.z) < 3 && F.state !== 'attack' && P.state === 'free' && cut++ % 10 === 0) { press('Mouse0'); ap = 1; }
    look(t < 3.6 ? V5.foe : F, t < 0 ? 1 : 0.15, 1.0); if (t > 3.6 && F.alive && Math.hypot(F.x - P.x, F.z - P.z) > 2.6) steer(F.x - P.x, F.z - P.z, 0.8); else steer(null); },
  log(k) { const P = Player, F = V5.foe2; return k % 12 === 0 ? `${((k - 96) / 60).toFixed(2)} ${P.state}${P.attack ? ':' + P.attack.key : ''} y=${P.y.toFixed(1)} F=${F.state} streak=${Combat.streak} lit=${FX.lit.toFixed(2)}` : null; },
};
