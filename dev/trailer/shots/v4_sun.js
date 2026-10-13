// v4 (72.90-79.76, 3 bars): Clyde's Sun Gun, his biggest Counter, from his own camera: the charge, the beam held across the plaza's crowd.
window.SHOT = { pre: 1.2, dur: 6.9, hud: 'full',
  setup() { nightAt(0, -300, Math.PI, 'clyde'); autoParry(true); Combat.debt = 26;
    window.G = [...ring('ronin', 9, 6, 0, -314, 0.3, { spawn: 'none' }), ...ring('brute', 3, 3, 0, -314, 0.9, { spawn: 'none' }), ...ring('dancer', 4, 9, 0, -316, 0.6, { spawn: 'none' })]; for (const e of G) e.cooldown = 99; },
  each(k, t) { const P = Player; P.faceTo(0, -314); if (t > 0.1 && t < 0.15) press('KeyE'); if (t > 0.1 + PL.GATHER_LEVELS[1] + 0.2 && t < 1.5) up('KeyE');
    if (t > 1.7 && t < 3.6) press('Mouse0'); else up('Mouse0'); },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} form=${Player.gun && Player.gun.form} debt=${Combat.debt} alive=${G.filter((e) => e.alive).length}` : null; },
};
