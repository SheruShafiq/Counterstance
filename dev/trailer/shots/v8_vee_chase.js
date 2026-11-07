// v5's level 3 (2026-11-07, the user on the slow pass: "I still dont see Vee's level 3 charged attack"): v7_vee_charge let go of level 3
// and never pressed again, so the chase stopped at its first cut (MISSED). Every beat here is pressed in its window, as a player would:
// the wide cut sends the crowd flying, a blink behind them and the rising cut sends them up, a blink above them and the overhead held
// (charged: attack still down, the light pulled into the blade), let go, down into the roof with the shaft of light. The game's camera.
const VH = { st: 0, rel: 0 };
window.SHOT = { pre: 1.0, dur: 5.6, hud: 'full', notes: false,
  setup() { town('ring', 0, 16, Math.PI, 'vee'); cam({ camDist: 0.85, fov: 50 }); autoParry(true); Combat.debt = 16;
    VH.foes = [[-1.6, 11.6], [0, 11.1], [1.6, 11.6], [-0.9, 10.2], [0.9, 10.2], [0, 12.6]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'none' }); e.hp = e.maxHp = 70; e.cooldown = 9; return e; });
    VH.mid = { x: 0, y: 0, z: 11.2 }; },
  each(k, t) { const P = Player, m = P.elm;
    for (const e of VH.foes) if (e.alive) { e.cooldown = 9; if (VH.st < 2) e.vx = e.vz = 0; }
    // the inputs, each on the game's own cue: hold to level 3, let go; a tap in the wide cut's window; in the rising cut's, press and hold
    // through the hang (the charge), let go past half (charged: the shaft of light) so the hang doesn't drag a trailer's beat
    if (VH.st === 0 && t >= 0.15) { press('Mouse0'); VH.st = 1; }
    else if (VH.st === 1 && (P.chargeLevel ?? P.iaiLevel) >= 3) { VH.rel = t; VH.st = 2; }
    else if (VH.st === 2 && t >= VH.rel + 0.12) { up('Mouse0'); VH.st = 3; }
    else if (VH.st === 3 && P.state === 'elim' && m && m.step === 0 && !m.pend && P.stateT >= m.at + 0.04) { press('Mouse0'); VH.st = 4; }
    else if (VH.st === 4) { up('Mouse0'); VH.st = 5; }
    else if (VH.st === 5 && P.state === 'elim' && m && m.step === 1 && P.stateT >= m.at + 0.04) { press('Mouse0'); VH.st = 6; }
    else if (VH.st === 6 && m && m.step === 3 && m.charge >= 0.62) { up('Mouse0'); VH.st = 7; }
    const f = m && m.e && m.e.alive ? m.e : VH.mid; look(f, t < 0 ? 1 : 0.1, 1.0); Cam.pitch += (0.12 - Cam.pitch) * 0.04; },
  log(k) { const P = Player, m = P.elm; return k % 3 === 0 ? `${((k - 60) / 60).toFixed(2)} ${P.state} st=${VH.st} lvl=${P.chargeLevel ?? P.iaiLevel ?? '-'} step=${m ? m.step : '-'} ch=${m ? (m.charge || 0).toFixed(2) : '-'} fall=${m ? !!m.falling : '-'} done=${m ? !!m.done : '-'} y=${P.y.toFixed(1)} alive=${VH.foes.filter((e) => e.alive).length}` : null; },
};
