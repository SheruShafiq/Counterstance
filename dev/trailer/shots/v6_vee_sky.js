// v5 kit pass (2026-11-06, the user: "her counters can initialise in air"): Vee in the swordsmen's ring holds jump, the gold tiers ring and
// the roof cracks, and she launches high over the square; at the top she holds E, the Counter's charge hangs her in the air, and it is let
// go from up there, down onto the ring. The game's camera at its tightest real settings, pitched up with her as a mouse would be.
const VK = { st: 0, lt: 0 };
window.SHOT = { pre: 0.8, dur: 8.0, hud: 'full', notes: false,
  setup() { town('ring', 0, 12, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Combat.debt = 40;
    VK.foes = ring('ronin', 7, 4.5, 0, 12, 0.2, { spawn: 'none' }); VK.foes.forEach((e, i) => { e.hp = e.maxHp = 200; e.cooldown = 1.2 + i * 0.4; }); },
  each(k, t) { const P = Player, S = VK;
    const f = nearest(); if (f && S.st < 2) look(f, t < 0 ? 1 : 0.1, 1.1);
    if (S.st >= 2) Cam.pitch += (Math.min(0.6, 0.12 + Math.max(0, P.y - 2) * 0.025) - Cam.pitch) * 0.08;
    if (S.st === 0 && t > 0.2) { press('Space'); S.st = 1; S.lt = t; }
    else if (S.st === 1 && t > S.lt + 2.4) { up('Space'); S.st = 2; S.lt = t; }
    else if (S.st === 2 && !P.onGround && P.vy < 2) { press('KeyE'); S.st = 3; S.lt = t; }
    else if (S.st === 3 && t > S.lt + 1.4) { up('KeyE'); S.st = 4; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${VK.st} ${P.state}${P.onGround ? '' : ':air'} y=${P.y.toFixed(1)} vy=${P.vy.toFixed(1)} form=${P.gatherForm || (Game.release && Game.release.form) || '-'} lvl=${P.gatherLevel || 0} debt=${Combat.debt} alive=${VK.foes.filter((e) => e.alive).length}` : null; },
};
