// v5 take, bars 44-46 (the Star): Vee on the Old Honeymoon Strip, the LOVE TOWN sign ahead, 30 Weight; E held through the charge (the
// pillar of light, the levels), let go: the beam down the strip and the white. The game's camera, the HUD on (the banner THE STAR).
const tl = timeline([[-0.6, 'down', 'KeyE'], [3.4, 'up', 'KeyE']]); // (the charge from the take's start: the white lands about 3.8 s in, on bar 46)
window.SHOT = { pre: 0.8, dur: 6.0, hud: 'full', notes: false,
  setup() { town('strip', 0, 50, Math.PI, 'vee'); cam({ camDist: 0.85 }); Combat.debt = 30;
    window.G = [...ring('ronin', 6, 5, 0, 36, 0.2, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 36, 0.9, { spawn: 'none' }), ...ring('gunner', 3, 8, 0, 36, 0.5, { spawn: 'none' })];
    for (const e of G) e.cooldown = 99; },
  each(k, t) { tl(t); yawTo(0, 36, t < 0 ? 1 : 0.05); Cam.pitch += (0.06 - Cam.pitch) * 0.06; },
  log(k) { return k % 12 === 0 ? `${((k - 96) / 60).toFixed(2)} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
