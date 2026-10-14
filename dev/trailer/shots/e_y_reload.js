// Clyde's gold reload (the user: "his cool reload animations"), from a STATIC composed camera (operator on Clyde alone, no chase): a 3/4 front
// view from his left so the left hand works the tube. Two shells empty the pump; the reload runs. At 50% of the reload (1.8 s of 3.6, inside the
// gold) R again: it finishes at once with a breaker chambered and the flip-cock; the breaker is fired on. The reload state is logged every frame.
window.SHOT = { pre: 0.6, dur: 4.2,
  setup() {
    town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.8 }); autoParry(true);
    Player.gun.ammo = 2;
    window.__y = { dummy: Enemies.spawn('ronin', 0, 22, { spawn: 'none' }), yaw: Player.yaw - 0.8 };
    __y.dummy.hp = __y.dummy.maxHp = 400; blue(__y.dummy);
  },
  each(k, t) {
    const P = Player, Y = window.__y, G = P.gun;
    if (!Y.s1 && t >= 0.2) { Y.s1 = t; press('Mouse0'); }
    if (Y.s1 && !Y.s1u && t >= Y.s1 + 2 / 60) { Y.s1u = 1; up('Mouse0'); }
    if (Y.s1u && !Y.s2 && t >= 0.8) { Y.s2 = t; press('Mouse0'); }
    if (Y.s2 && !Y.s2u && t >= Y.s2 + 2 / 60) { Y.s2u = 1; up('Mouse0'); }
    if (Y.s2u && !Y.cleared && t >= 1.0) { Y.cleared = 1; clearEnemies(); }
    if (G.rel > 0 && Y.rs === undefined) Y.rs = t;
    if (Y.rs !== undefined && !Y.r2 && G.rel > 0 && (G.relDur - G.rel) >= G.relDur * 0.5) { Y.r2 = t; press('KeyR'); }
    if (Y.r2 !== undefined && Y.r2u === undefined && t >= Y.r2 + 2 / 60) { Y.r2u = 1; up('KeyR'); }
    if (Y.r2 !== undefined && !Y.shot && t >= Y.r2 + 0.5) { Y.shot = t; press('Mouse0'); }
    if (Y.shot !== undefined && Y.shotu === undefined && t >= Y.shot + 2 / 60) { Y.shotu = 1; up('Mouse0'); }
    operator([P], { dist: 2.8, up: 1.35, yaw: Y.yaw, k: 8, lookUp: 1.0 });
  },
  log(k) { const G = Player.gun, t = (k - 36) / 60, u = G.relDur ? 1 - G.rel / G.relDur : 0;
    return `t=${t.toFixed(2)} rel=${G.rel.toFixed(2)} dur=${G.relDur.toFixed(2)} u=${u.toFixed(3)} ammo=${G.ammo} brk=${G.breaker} gold=${(u >= 0.42 && u <= 0.6) ? 1 : 0} st=${Player.state}`; },
};
