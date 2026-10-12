// Clyde's Sun Gun (his biggest Counter, 24 Weight): the charge, the shot held, the square lit.
window.SHOT = { pre: 1.2, dur: 6.5,
  setup() { town('port', 0, 26, Math.PI, 'clyde'); autoParry(true); Combat.debt = 26; window.G = [...ring('ronin', 6, 5, 0, 15, 0.3, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 15, 0.9, { spawn: 'none' })]; for (const e of G) { blue(e); e.cooldown = 99; } },
  each(k, t) { const P = Player; P.faceTo(0, 15); if (t > 0.1 && t < 0.15) press('KeyE'); if (t > 0.1 + PL.GATHER_LEVELS[1] + 0.2 && t < 1.5) up('KeyE');
    if (t > 1.7 && t < 3.3) press('Mouse0'); else up('Mouse0'); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} form=${Player.gun && Player.gun.form} debt=${Combat.debt} alive=${G.filter((e) => e.alive).length}` : null; },
};
