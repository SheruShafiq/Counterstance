// v5 kit pass (2026-11-06, the user: "Clyde has so many shotgun types that can do so many different things"): one fight, the ladder
// climbed in it: the pump's loaded blast through a guard, the double barrel's point-blank throw (a standing blast, the kick back), the
// drum held as a hose and then a jetpack, the howitzer's blasts bursting round him (a rocket jump). Gun.setLevel moves the rung as the
// parries would. Swordsmen and a brute who attack. The game's camera, tight.
const CR = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 1.0, dur: 8.0, hud: 'full', notes: false,
  setup() { town('ring', 0, 16, Math.PI, 'clyde'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Gun.setLevel(Player, 0, true); Player.gun.ammo = 12;
    CR.foes = [...ring('ronin', 6, 4.0, 0, 9, 0.2, { spawn: 'none' }), Enemies.spawn('brute', 0, 6.5, { spawn: 'none' })];
    CR.foes.forEach((e, i) => { e.hp = e.maxHp = 160; e.cooldown = 1 + i * 0.4; }); },
  each(k, t) { const P = Player, S = CR;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    for (const e of S.foes) if (e.alive && e.cooldown > 2.5) e.cooldown = 1.5;
    const f = nearest(); if (f) { look(f, t < 0 ? 1 : 0.14, 1.0); if (Math.hypot(f.x - P.x, f.z - P.z) > 4.5 && S.st < 9 && P.onGround) steer(f.x - P.x, f.z - P.z, 0.6); else steer(null); }
    if (S.st === 0 && t > 0.2) { press('Mouse0'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 0.5) { up('Mouse0'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && t > S.lt + 0.7) { Gun.setLevel(P, 10, true); P.gun.ammo = 12; S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.15) { tap('ShiftLeft'); S.st = 4; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 0.75) { tap('ShiftLeft'); S.st = 5; S.lt = t; }
    else if (S.st === 5 && t > S.lt + 0.6) { Gun.setLevel(P, 50, true); P.gun.ammo = 12; S.st = 6; S.lt = t; }
    else if (S.st === 6 && t > S.lt + 0.15) { tap('Mouse0'); S.st = 7; S.lt = t; }
    else if (S.st === 7 && t > S.lt + 0.7) { Gun.setLevel(P, 30, true); P.gun.ammo = 30; press('Mouse0'); S.st = 8; S.lt = t; }
    else if (S.st === 8 && t > S.lt + 1.1) { up('Mouse0'); tap('Space'); S.st = 9; S.lt = t; }
    else if (S.st === 9 && t > S.lt + 0.25) { press('Space'); S.st = 10; S.lt = t; }
    else if (S.st === 10 && t > S.lt + 0.9) { up('Space'); S.st = 11; S.lt = t; }
    else if (S.st === 11 && !P.onGround && P.vy < 0) { press('KeyC'); S.st = 12; S.lt = t; }
    else if (S.st === 12 && (P.onGround || t > S.lt + 2)) { up('KeyC'); S.st = 13; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} st=${CR.st} ${P.state}${P.onGround ? '' : ':air'} y=${P.y.toFixed(1)} rung=${P.gun.level} ammo=${P.gun.ammo} alive=${CR.foes.filter((e) => e.alive).length}` : null; },
};
