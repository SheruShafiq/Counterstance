// v5 kit pass (2026-11-06, the user: "high jump, extreme dive"): Clyde in the ring of swordsmen holds jump on the ground, the loader
// chambering shell after shell, lets go: one blast of all of them throws him high over the square; at the top he turns the gun up and
// holds C, the meteor: blast after blast drives him down, the crater, the ring thrown out and up. The game's camera, tight, on him.
const CH = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 0.8, dur: 6.0, hud: 'full', notes: false,
  setup() { town('ring', 0, 12, Math.PI, 'clyde'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Player.gun.ammo = 24;
    CH.foes = ring('ronin', 7, 4.2, 0, 12, 0.2, { spawn: 'none' }); CH.foes.forEach((e, i) => { e.hp = e.maxHp = 200; e.cooldown = 1.0 + i * 0.4; }); },
  each(k, t) { const P = Player, S = CH;
    for (const c of S.q.splice(0)) up(c);
    const f = nearest(); if (f && S.st < 2) look(f, t < 0 ? 1 : 0.1, 1.1);
    if (S.st >= 2) Cam.pitch += (Math.min(0.55, 0.15 + Math.max(0, P.y - 2) * 0.02) - Cam.pitch) * 0.08;
    if (S.st === 0 && t > 0.3) { press('Space'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 1.1) { up('Space'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && !P.onGround && P.vy < 2) { press('KeyC'); S.st = 3; S.lt = t; }
    else if (S.st === 3 && (P.onGround || t > S.lt + 2)) { up('KeyC'); S.st = 4; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${CH.st} ${P.state}${P.onGround ? '' : ':air'} y=${P.y.toFixed(1)} vy=${P.vy.toFixed(1)} ammo=${P.gun.ammo} alive=${CH.foes.filter((e) => e.alive).length}` : null; },
};
