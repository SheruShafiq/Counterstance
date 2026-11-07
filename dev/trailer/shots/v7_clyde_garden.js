// v5 slow pass (2026-11-06, the user: "best showcases ... the meat hook"): the Playground's garden, three swordsmen far apart among the
// pillars; Clyde hooks the first and is reeled across to him, POINT BLANK as he arrives, hooks the next, and the next, the garden
// crossed on enemies alone; off the last with a blast. The game's camera, its aim turned onto each target as a mouse would be.
const CGD = { st: 0, lt: 0, q: [], i: 0 };
window.SHOT = { pre: 0.8, dur: 8.0, hud: 'full', notes: false,
  setup() { playset(50, -40, Math.PI / 2, 'clyde'); cam({ camDist: 0.85, fov: 55 }); autoParry(true); Player.gun.ammo = 24;
    CGD.foes = [[68, -40], [88, -28], [104, -56]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'none' }); e.hp = e.maxHp = 60; e.cooldown = 9; return e; }); },
  each(k, t) { const P = Player, S = CGD;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    for (const e of S.foes) if (e.alive) { e.vx = e.vz = 0; e.cooldown = 9; }
    const tgt = S.foes[S.i] && S.foes[S.i].alive ? S.foes[S.i] : S.foes.find((e) => e.alive);
    if (tgt) { const o = R.camera.position, c = Heavy.hookPt(tgt), h = Math.hypot(c[0] - o.x, c[2] - o.z);
      Cam.yaw += wrapAngle(Math.atan2(o.x - c[0], o.z - c[2]) - Cam.yaw) * (t < 0 ? 1 : 0.3); R.camera.getWorldDirection(_v1); const L = Math.hypot(c[0] - o.x, c[1] - o.y, c[2] - o.z) || 1; Cam.pitch = clamp(Cam.pitch + (_v1.y - (c[1] - o.y) / L) * 0.6, -0.6, 0.9); }
    if (S.st === 0 && t > 0.3) { tap('KeyX'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && P.state === 'meathook' && P.meat && P.meat.armed) { tap('Mouse0'); S.st = 2; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 1.6) { S.st = 2; S.lt = t; }
    else if (S.st === 2 && t < S.lt + 0.1) { tap('Space'); }
    else if (S.st === 2 && t > S.lt + 0.45) { S.i++; S.st = 2.5; S.lt = t; }
    else if (S.st === 2.5 && t > S.lt + 0.25 && (S.i >= 3 || (P.heavy.hookCD <= 0 && P.heavy.aimE))) { tap('KeyX'); S.st = S.i < 3 ? 1 : 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.6) { tap('Space'); S.st = 4; S.lt = t; } },
  log(k) { const P = Player;
 return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${CGD.st} i=${CGD.i} ${P.state}${P.onGround ? '' : ':air'} x=${P.x.toFixed(1)} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} foes=${CGD.foes.map((e) => e.alive ? e.state : 'x').join(',')} meat=${Player.meat ? 1 : 0} cd=${Player.heavy ? (Player.heavy.hookCD || 0).toFixed(1) : '-'}` : null; },
};
