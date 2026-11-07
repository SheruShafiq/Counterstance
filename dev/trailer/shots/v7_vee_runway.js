// v5 slow pass (2026-11-06, the user: "a proper showcase of ... charged sprints", "we can also take a slow moment ... a longer cut to do
// some of the mechanics justice"): the Playground's runway, Vee latched into the sprint, Shift held: the coil, the Weight burning into it
// (gold rings), let go: the break, and the rush down the hundred metres on the game's own rush camera; into a line of swordsmen at its end,
// the lunge out of the sprint and the string.
const VR = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 0.6, dur: 7.0, hud: 'full', notes: false,
  setup() { playset(14, 34, Math.PI / 2, 'vee'); autoParry(true); Combat.debt = 24;
    VR.foes = [-2.2, 0, 2.2, -1.1, 1.1].map((dz, i) => { const e = Enemies.spawn('ronin', 86 + (i > 2 ? 2.5 : 0), 34 + dz, { spawn: 'none' }); e.hp = e.maxHp = 160; e.cooldown = 9; return e; }); },
  // (the line held on its marks until she arrives: the rush meets them at the runway's end)
  each(k, t) { const P = Player, S = VR;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    steer(1, (34 - P.z) * 0.3); Cam.yaw += wrapAngle(-Math.PI / 2 - Cam.yaw) * 0.2; Cam.pitch += (0.12 - Cam.pitch) * 0.1;
    if (S.st < 4) for (const f of S.foes) { f.vx = f.vz = 0; f.cooldown = 9; }
    const e = nearest(); const d = e ? Math.hypot(e.x - P.x, e.z - P.z) : 99;
    if (S.st === 0 && t > -0.5) { tap('ShiftLeft'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 0.5) { press('ShiftLeft'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && t > S.lt + 2.2) { up('ShiftLeft'); S.st = 3; S.lt = t; }
    else if (S.st === 3 && d < 7) { tap('Mouse0'); S.st = 4; S.lt = t; }
    else if (S.st >= 4 && S.st < 8 && t > S.lt + 0.28) { tap('Mouse0'); S.st++; S.lt = t; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 36) / 60).toFixed(2)} st=${VR.st} ${P.state}${P.attack ? ':' + P.attack.key : ''} x=${P.x.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} debt=${Combat.debt} alive=${VR.foes.filter((e) => e.alive).length}` : null; },
};
