// v5 kit pass (2026-11-06, the user: "she can slide ... her counters can initialise in air"): Vee sprints at a swordsman and slides into
// him, the slide cut launching him; she leaps after him, the air string (rise, turn, split, send-off), the wheel after him and its kick;
// then in the air, with Weight to spend, she holds E: the Counter's charge hangs her there and it is let go from the air.
// The game's camera at its tightest real settings, on the swordsman as a mouse would be.
const VS = { st: 0, lt: 0, q: [] };
window.SHOT = { pre: 0.8, dur: 7.5, hud: 'full', notes: false,
  setup() { town('ring', 0, 22, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Combat.debt = 22;
    VS.e = Enemies.spawn('ronin', 0, 11, { spawn: 'none' }); VS.e.hp = VS.e.maxHp = 900; VS.e.cooldown = 9;
    VS.foes = ring('ronin', 5, 4.5, 0, 6, 0.5, { spawn: 'none' }); VS.foes.forEach((e) => { e.hp = e.maxHp = 200; e.cooldown = 6; }); },
  each(k, t) { const P = Player, S = VS;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    if (S.st < 3) steer(S.e.x - P.x, S.e.z - P.z); else steer(null);
    look(S.e.alive ? S.e : nearest(), t < 0 ? 1 : 0.15, 0.9);
    if (S.st === 0 && t > -0.5) { tap('ShiftLeft'); S.st = 1; }
    else if (S.st === 1 && Math.hypot(S.e.x - P.x, S.e.z - P.z) < 6.5) { tap('KeyC'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && t > S.lt + 0.2) { tap('Mouse0'); S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.3) { tap('Space'); S.st = 4; S.lt = t; }
    else if (S.st >= 4 && S.st < 8 && t > S.lt + (S.st === 4 ? 0.2 : 0.3)) { tap('Mouse0'); S.st++; S.lt = t; }
    else if (S.st === 8 && t > S.lt + 0.3) { tap('Space'); S.st = 9; S.lt = t; }
    else if (S.st === 9 && t > S.lt + 0.3) { tap('Space'); S.st = 9.5; S.lt = t; }
    else if (S.st === 9.5 && t > S.lt + 0.1 && P.vy < 2) { press('KeyE'); S.st = 10; S.lt = t; }
    else if (S.st === 10 && t > S.lt + 1.3) { up('KeyE'); S.st = 11; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${VS.st} ${P.state}${P.attack ? ':' + P.attack.key : ''}${P.onGround ? '' : ':air'} y=${P.y.toFixed(1)} form=${P.gatherForm || (Game.release && Game.release.form) || '-'} lvl=${P.gatherLevel || 0} debt=${Combat.debt} e=${VS.e.state}` : null; },
};
