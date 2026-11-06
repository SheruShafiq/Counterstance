// v5 kit pass (2026-11-06, the user: Clyde "has a hook ... can slide, high jump, extreme dive"; "does best when combining both"): one run
// down the approach on his gun: a blast behind him, the slide, the gun kicks it off, a jump out of the fast slide launches him, the
// meathook bites a swordsman ahead and reels him in, the click at the closing ring is POINT BLANK, then a blast under him, and the
// meteor (C held in the air) craters the swordsmen round him. The game's camera at its tightest real settings, turned as a mouse.
const CF = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 0.6, dur: 5.6, hud: 'full', notes: false,
  setup() { town('approach', 0, 92, Math.PI, 'clyde'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Player.gun.ammo = 24;
    CF.hookee = Enemies.spawn('ronin', 0.5, 56, { spawn: 'none' }); CF.hookee.hp = CF.hookee.maxHp = 400; CF.hookee.cooldown = 9;
    CF.foes = ring('ronin', 6, 3.6, 0, 55, 0.2, { spawn: 'none' }); CF.foes.forEach((e) => { e.hp = e.maxHp = 120; e.cooldown = 4; }); },
  each(k, t) { const P = Player, S = CF;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    if (S.st < 9) steer(-P.x * 0.3, -1); else steer(null);
    const tgt = S.st >= 5 && S.st < 8 && S.hookee.alive ? S.hookee : S.foes.find((e) => e.alive);
    if (tgt && S.st >= 4) look(tgt, 0.2, 0.6); else { Cam.yaw += wrapAngle(0 - Cam.yaw) * 0.15; Cam.pitch += (0.1 - Cam.pitch) * 0.1; }
    if (S.st === 0 && t > 0.1) { tap('ShiftLeft'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 0.45) { press('KeyC'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && P.state === 'slide' && t > S.lt + 0.15) { tap('ShiftLeft'); S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.35) { up('KeyC'); tap('Space'); S.st = 4; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 0.3) { tap('KeyX'); S.st = 5; S.lt = t; }
    else if (S.st === 5 && P.state === 'meathook' && P.meat && P.meat.armed) { tap('Mouse0'); S.st = 6; S.lt = t; }
    else if (S.st === 5 && t > S.lt + 1.6) { S.st = 6; S.lt = t; }
    else if (S.st === 6 && t > S.lt + 0.35) { tap('Space'); S.st = 7; S.lt = t; }
    else if (S.st === 7 && t > S.lt + 0.3) { tap('Space'); S.st = 8; S.lt = t; }
    else if (S.st === 8 && t > S.lt + 0.3) { press('KeyC'); S.st = 9; S.lt = t; }
    else if (S.st === 9 && (P.onGround || t > S.lt + 1.2)) { up('KeyC'); S.st = 10; S.lt = t; }
    else if (S.st >= 10 && S.st < 14 && t > S.lt + 0.45) { tap(S.st === 12 ? 'ShiftLeft' : 'Mouse0'); S.st++; S.lt = t; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 36) / 60).toFixed(2)} st=${CF.st} ${P.state}${P.onGround ? '' : ':air'} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} ammo=${P.gun.ammo} alive=${CF.foes.filter((e) => e.alive).length}` : null; },
};
