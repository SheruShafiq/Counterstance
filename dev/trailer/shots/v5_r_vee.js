// v5 review (2026-11-06): Vee's kit on today's main in the Lower Ring, the game's camera (the mouse on her target), the HUD on. From the
// scabbard (FB-1222: her first cut a draw), the string, the held launcher, the leap, the air string, the plunge; then she stands in a ring
// of ronin, a dancer and a brute and reads their blows (the tells by shape, the parries' lights out); at 9 s the Release with 10 Weight.
const tl = timeline([[0.0, 'tap', 'Mouse0'], [0.27, 'tap', 'Mouse0'], [0.55, 'tap', 'Mouse0'], [0.86, 'down', 'Mouse0'], [1.2, 'up', 'Mouse0'], [1.42, 'tap', 'Mouse0'],
  [3.0, 'tap', 'KeyC'], [9.0, 'down', 'KeyE'], [10.2, 'up', 'KeyE']]);
let air = 0, ap = 0;
window.SHOT = { pre: 1.6, dur: 12.5, hud: 'full',
  setup() { town('ring', 0, 10, Math.PI, 'vee'); autoParry(true);
    window.E = tough(Enemies.spawn('ronin', 0, 7.4, { spawn: 'none' }), 900);
    window.G = ring('ronin', 3, 5.5, 0, 6, 0.5, { spawn: 'none' }); for (const e of G) { e.hp = e.maxHp = 400; e.cooldown = 4 + Math.random(); }
    window.D = Enemies.spawn('dancer', -3, 4, { spawn: 'none' }); D.hp = D.maxHp = 400; D.cooldown = 5;
    window.B = Enemies.spawn('brute', 3.5, 3, { spawn: 'none' }); B.hp = B.maxHp = 900; B.cooldown = 6; },
  each(k, t) { const P = Player; tl(t); if (t > 8.6) Combat.debt = Math.max(Combat.debt, 10);
    if (ap) { up('Mouse0'); ap = 0; }
    else if (t > 1.5 && t < 3.0 && air < 5 && !P.onGround && (P.state === 'follow' && P.stateT > 0.05 || P.state === 'free' || P.state === 'attack' && P.attack && P.attack.t >= P.attack.def.cancel)) { press('Mouse0'); ap = 1; air++; }
    const tg = t < 3.4 ? E : nearest((e) => e !== E || E.hp > 0); if (tg) look(tg, t < 0 ? 1 : 0.14, 1.0); },
  log(k) { const P = Player; return k % 12 === 0 ? `${((k - 96) / 60).toFixed(2)} ${P.state}${P.attack ? ':' + P.attack.key : ''} y=${P.y.toFixed(1)} sheathed=${P.sheathed ?? P.sheath ?? '-'} streak=${Combat.streak} debt=${Combat.debt} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} lit=${FX.lit.toFixed(2)} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
