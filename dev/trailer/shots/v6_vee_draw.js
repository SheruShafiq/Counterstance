// v5 kit pass (2026-11-06, the user: "she has sick sheethed animations ... she has a grapple"): Vee calm in the square, the blade home in
// its scabbard, three swordsmen in front of her; the draw-cut out of the scabbard (attack held, let go) through them; then the grapple at a
// swordsman across the square, yanked in, and the catch cut meets him in the air; the string on him. The game's camera, tight.
const VD = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 4.0, dur: 6.5, hud: 'full', notes: false,
  setup() { town('ring', 0, 21, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Combat.debt = 10;
    VD.line = [-1.2, 0, 1.2].map((x) => Enemies.spawn('ronin', x, 16.8, { spawn: 'none' })); VD.line.forEach((e) => { e.hp = e.maxHp = 90; e.cooldown = 9; });
    VD.far = Enemies.spawn('ronin', 0.5, 3, { spawn: 'none' }); VD.far.hp = VD.far.maxHp = 400; VD.far.cooldown = 9; },
  each(k, t) { const P = Player, S = VD;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    if (t < -0.2) { for (const e of [...S.line, S.far]) e.cooldown = 9; look(S.line[1], 1, 1.0); return; }
    const tgt = S.st < 3 ? S.line.find((e) => e.alive) || S.far : S.far; look(tgt, 0.15, 1.0);
    if (S.st === 0 && t > 0.4) { press('Mouse0'); S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.65) { up('Mouse0'); S.st = 4; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 1.1) { press('KeyX'); S.st = 5; S.lt = t; }
    else if (S.st === 5 && t > S.lt + 0.3) { up('KeyX'); S.st = 6; S.lt = t; }
    else if (S.st === 6 && t > S.lt + 0.4) { tap('Mouse0'); S.st = 7; S.lt = t; }
    else if (S.st >= 7 && S.st < 11 && t > S.lt + 0.3) { tap('Mouse0'); S.st++; S.lt = t; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 240) / 60).toFixed(2)} st=${VD.st} ${P.state}${P.attack ? ':' + P.attack.key : ''}${P.onGround ? '' : ':air'} sheathed=${!!P.sheathed} grip=${P.vGrip || '-'} z=${P.z.toFixed(1)} line=${VD.line.filter((e) => e.alive).length}@${VD.line[1].z.toFixed(1)} far=${VD.far.state}` : null; },
};
