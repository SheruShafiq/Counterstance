// v5 kit pass (2026-11-06, the user: "our gameplay system is very extensive ... does best when combining both" traversal and combat):
// Vee on a wall of the Long Streets (the approach): the latched sprint, a jump onto the wall, along it, off it, and from the air the wheel down into the
// swordsmen waiting below (the storm of cuts, the last hit launching them); she springs up after one, the air string, the plummet.
// The game's camera at its tightest real settings, turned with her as a mouse would be.
const VW = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 0.8, dur: 7.0, hud: 'full', notes: false,
  setup() { town('approach', 0, 90, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Combat.debt = 12;
    const ws = TownStructure.nodes.filter((n) => n.alive && n.solid && !n.ground && n.h > 4 && n.w < 0.8 && n.d > 4).sort((a, b) => Math.hypot(a.x, a.z - 60) - Math.hypot(b.x, b.z - 60));
    const w = VW.w = ws[0]; VW.side = Math.sign(w.x) || 1; VW.x0 = w.x - VW.side * (w.w / 2 + 0.9); VW.zs = w.z + w.d / 2; VW.ze = w.z - w.d / 2;
    place(VW.x0, VW.zs + 3, 0); Cam.yaw = 0;
    VW.foes = ring('ronin', 5, 2.6, VW.x0 - VW.side * 1.5, VW.ze - 7, 0.4, { spawn: 'none' }); VW.foes.forEach((e) => { e.hp = e.maxHp = 260; e.cooldown = 3; }); },
  each(k, t) { const P = Player, S = VW;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    const mid = S.foes.find((e) => e.alive) || S.foes[0];
    if (S.st < 4) { Cam.yaw += wrapAngle(0 - Cam.yaw) * 0.3; Cam.pitch += (0.12 - Cam.pitch) * 0.1; } else look(mid, 0.18, 0.4);
    if (S.st === 0 && t > -0.6) { press('KeyW'); press('ShiftLeft'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 0.6) { press(S.side > 0 ? 'KeyD' : 'KeyA'); tap('Space'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && t > S.lt + 0.1) { S.st = 3; S.lt = t; }
    else if (S.st === 3 && P.state === 'wallrun' && P.z < S.ze + 2) { tap('Space'); S.st = 4; S.lt = t; }
    else if (S.st === 3 && P.onGround && t > S.lt + 1.5) { S.st = 4; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 0.18) { up('KeyW'); up('KeyA'); up('KeyD'); up('ShiftLeft'); tap('Mouse0'); S.st = 5; S.lt = t; }
    else if (S.st === 5 && P.onGround && t > S.lt + 0.5) { S.st = 6; S.lt = t; }
    else if (S.st === 6 && t > S.lt + 0.15) { press('Mouse0'); S.st = 7; S.lt = t; }
    else if (S.st === 7 && t > S.lt + 0.35) { up('Mouse0'); S.st = 8; S.lt = t; }
    else if (S.st === 8 && t > S.lt + 0.35) { tap('Space'); S.st = 9; S.lt = t; }
    else if (S.st >= 9 && S.st < 13 && t > S.lt + 0.28) { tap('Mouse0'); S.st++; S.lt = t; }
    else if (S.st === 13 && t > S.lt + 0.3) { tap('KeyC'); S.st = 14; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${VW.st} ${P.state} w=${VW.w ? VW.w.x.toFixed(1) + '/' + VW.zs.toFixed(0) + '..' + VW.ze.toFixed(0) : '-'}${P.attack ? ':' + P.attack.key : ''}${P.onGround ? '' : ':air'} x=${P.x.toFixed(1)} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} alive=${VW.foes.filter((e) => e.alive).length}` : null; },
};
