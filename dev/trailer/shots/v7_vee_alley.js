// v5 slow pass (2026-11-06, the user: "a proper showcase of wall running", "the wall hop ... run"): the Playground's alley, two walls 6.5 m
// apart and fifty metres long, then panels side to side: Vee sprints in, jumps onto the left wall, runs it, kicks across to the right, and
// back, and on down the panels. A camera behind and above her, easing with her line (it never turns her).
const VAL7 = { st: 0, lt: 0, side: -1, q: [], n: 0 };
window.SHOT = { pre: 0.6, dur: 7.5, hud: 'full', notes: false,
  setup() { playset(34.25, -6, Math.PI, 'vee'); autoParry(true); Combat.debt = 10; },
  each(k, t) { const P = Player, S = VAL7;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
        if (S.st === 0 || (S.st === 1 && P.z > -26)) steer((34.25 - P.x) * 0.5, -1); else steer(S.side * 0.7, -1);
    chase({ back: 5.2, up: 2.4, side: 0, ahead: 4, k: 8, turn: 0.05, fov: 4, lookUp: 1.0 });
    if (S.st === 0 && t > -0.4) { tap('ShiftLeft'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && P.z < -26 && P.x < 33.0) { tap('Space'); S.st = 1.5; S.lt = t; }
    else if (S.st === 1.5 && P.vy < 1.5 && P.state !== 'wallrun') { tap('Space'); S.st = 2; S.lt = t; }
    else if (S.st === 1.5 && P.state === 'wallrun') { S.st = 2; S.lt = t; }
    else if (S.st === 2 && P.state === 'wallrun' && t > S.lt + 0.6) { tap('Space'); S.side = -S.side; S.n++; S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.2) { S.st = 2; S.lt = t; }
    else if (S.st === 2 && P.onGround && t > S.lt + 0.5 && S.n > 0) { tap('Space'); S.st = 4; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 0.2) { S.st = 2; S.lt = t; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 36) / 60).toFixed(2)} st=${VAL7.st} n=${VAL7.n} ${P.state}${P.onGround ? '' : ':air'} x=${P.x.toFixed(1)} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)}` : null; },
};
