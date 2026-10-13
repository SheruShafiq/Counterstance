// Clyde's normal reload (R left alone), from the same STATIC 3/4 front camera on his left: two shells empty the pump into a dummy (cleared
// after), then the reload runs its full 3.6 s, the left hand working the tube a shell at a time and racking it. No second press, no gold.
window.SHOT = { pre: 0.6, dur: 5.0,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    Player.gun.ammo = 2;
    window.__y = { dummy: Enemies.spawn('ronin', 0, 22, { spawn: 'none' }), yaw: Player.yaw - 0.8 };
    __y.dummy.hp = __y.dummy.maxHp = 400; blue(__y.dummy);
  },
  each(k, t) {
    const P = Player, Y = window.__y;
    if (!Y.s1 && t >= 0.2) { Y.s1 = t; press('Mouse0'); }
    if (Y.s1 && !Y.s1u && t >= Y.s1 + 2 / 60) { Y.s1u = 1; up('Mouse0'); }
    if (Y.s1u && !Y.s2 && t >= 0.8) { Y.s2 = t; press('Mouse0'); }
    if (Y.s2 && !Y.s2u && t >= Y.s2 + 2 / 60) { Y.s2u = 1; up('Mouse0'); }
    if (Y.s2u && !Y.cleared && t >= 1.0) { Y.cleared = 1; clearEnemies(); }
    const bodies = [P]; if (!Y.cleared && Y.dummy.alive) bodies.push(Y.dummy);
    operator([P], { dist: 2.8, up: 1.35, yaw: Y.yaw, k: 8, lookUp: 1.0 });
  },
  log(k) { const G = Player.gun, t = (k - 36) / 60, u = G.relDur ? 1 - G.rel / G.relDur : 0;
    return `t=${t.toFixed(2)} rel=${G.rel.toFixed(2)} dur=${G.relDur.toFixed(2)} u=${u.toFixed(3)} ammo=${G.ammo} brk=${G.breaker} st=${Player.state}`; },
};
