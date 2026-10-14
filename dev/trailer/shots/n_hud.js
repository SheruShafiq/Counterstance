window.SHOT = { pre: 1.5, dur: 1.2, hud: 'full', stills: [10, 60],
  setup() { town('ring', 0, 30, Math.PI, 'clyde'); autoParry(true); Combat.debt = 14; for (let i = 0; i < 3; i++) blue(Enemies.spawn('ronin', -3 + i * 3, 24, { spawn: 'none' })); },
  each(k, t) { if (k % 30 === 5) press('Mouse0'); else up('Mouse0'); } };
