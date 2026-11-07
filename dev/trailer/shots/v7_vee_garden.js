// v5 slow pass (2026-11-06, the user: "best showcases the grapple"): the Playground's garden, Vee swinging pillar to pillar on the
// grapple (each hook bitten into a pillar's face high up: the rope swings her past it and lets go with the speed), up to the tallest, then
// a dive (C held) down into the swordsmen below and the superhero landing. A camera behind and above her line.
const VGD = { st: 0, lt: 0, q: [], n: 0 };
const VGD_PTS = [[60, 11, -50], [78, 17, -58], [95, 23, -48]];
const vgdFire = (p) => { const P = Player; P.aim = { x: p[0] - 1.5 * Math.sign(p[0] - P.x), y: p[1], z: p[2], dist: Math.hypot(p[0] - P.x, p[2] - P.z), actor: null, ok: true }; P.fireHook(); };
window.SHOT = { pre: 0.6, dur: 8.0, hud: 'full', notes: false,
  setup() { playset(48, -38, Math.PI * 0.75, 'vee'); autoParry(true); Combat.debt = 12;
    VGD.foes = ring('ronin', 6, 3.4, 69.5, -68.5, 0.3, { spawn: 'none' }); VGD.foes.forEach((e) => { e.hp = e.maxHp = 160; e.cooldown = 6; }); },
  each(k, t) { const P = Player, S = VGD;
    for (const c of S.q.splice(0)) up(c);
    const tap = (c) => { press(c); S.q.push(c); };
    const nx = S.n < 3 ? VGD_PTS[S.n] : [69.5, 0, -68.5];
    steer(nx[0] - P.x, nx[2] - P.z, P.onGround ? 1 : 0.6);
    chase({ back: 6.5, up: 2.6, side: 1.4, ahead: 4, k: 7, turn: 0.04, fov: 6, lookUp: 1.2 });
    if (S.st === 0 && t > -0.4) { tap('ShiftLeft'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 0.5) { tap('Space'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && t > S.lt + 0.25) { vgdFire(VGD_PTS[0]); S.n = 1; S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 0.4 && P.state !== 'grapple') { vgdFire(VGD_PTS[1]); S.n = 2; S.st = 4; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 1.6) { vgdFire(VGD_PTS[1]); S.n = 2; S.st = 4; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 0.4 && P.state !== 'grapple') { vgdFire(VGD_PTS[2]); S.n = 3; S.st = 5; S.lt = t; }
    else if (S.st === 4 && t > S.lt + 1.6) { vgdFire(VGD_PTS[2]); S.n = 3; S.st = 5; S.lt = t; }
    else if (S.st === 5 && t > S.lt + 0.5 && P.state !== 'grapple' && P.vy < 1) { press('KeyC'); S.st = 6; S.lt = t; }
    else if (S.st === 6 && P.onGround) { S.st = 7; S.lt = t; }
    else if (S.st === 7 && t > S.lt + 0.5) { up('KeyC'); S.st = 8; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 36) / 60).toFixed(2)} st=${VGD.st} ${P.state}${P.onGround ? '' : ':air'} x=${P.x.toFixed(1)} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vy, P.vz).toFixed(1)} hook=${P.hook ? 1 : 0} alive=${VGD.foes.filter((e) => e.alive).length}` : null; },
};
