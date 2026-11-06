// v5 review (2026-11-06): Clyde's loaded shots on today's main in the spaceport's hall, the game's camera, the HUD on: three shells
// (the slug through a line), five (the breach), eight (the cannon's cone), each a held attack let go; Weight and shells topped up between.
// HOLD: attack held from a to b. Shells: TAP 0.16 s, then one every 0.14 s (heavy.js HV.LOAD_T): 3 ~0.45 s, 5 ~0.75 s, 8 ~1.2 s.
const tl = timeline([[0.3, 'down', 'Mouse0'], [0.8, 'up', 'Mouse0'], [3.0, 'down', 'Mouse0'], [3.85, 'up', 'Mouse0'], [6.4, 'down', 'Mouse0'], [7.75, 'up', 'Mouse0']]);
let tgt = null;
window.SHOT = { pre: 1.4, dur: 10.5, hud: 'full',
  setup() { town('port', 0, 26, Math.PI, 'clyde'); autoParry(true); Combat.debt = 40;
    window.L1 = [0, 1, 2].map((i) => Enemies.spawn('ronin', 0.3 * i, 20 - i * 2.2, { spawn: 'none' }));
    window.L2 = ring('ronin', 4, 1.6, -5, 13, 0.2, { spawn: 'none' });
    window.L3 = [...ring('ronin', 6, 3, 4, 12, 0.7, { spawn: 'none' }), Enemies.spawn('brute', 4, 9, { spawn: 'none' })];
    for (const e of [...L1, ...L2, ...L3]) { e.hp = e.maxHp = 260; e.cooldown = 99; } },
  each(k, t) { const P = Player; tl(t); if (P.gun) P.gun.ammo = Math.max(P.gun.ammo, 8); Combat.debt = Math.max(Combat.debt, 30);
    const want = t < 2.6 ? L1[2] : t < 6.0 ? L2[0] : L3[6]; if (want) tgt = want; if (tgt) look(tgt, t < 0 ? 1 : 0.2, 0.9); },
  log(k) { const P = Player, G = P.gun || {}; return k % 10 === 0 ? `${((k - 84) / 60).toFixed(2)} ${P.state} form=${G.form} ammo=${G.ammo} load=${P.load ? P.load.n : '-'} debt=${Combat.debt} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
