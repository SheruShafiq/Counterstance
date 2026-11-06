// v5 kit pass (2026-11-06, the user: "the sun gun"): v5_r_giga on the game's camera at its tightest real settings, the crowd closer. Clyde's Gigaflare on today's main (TO_TEST, 2026-10-25): Weight for the Star, E held past level 5 (~4 s), the
// barrels round both forearms; let go, three beams from each arm where the crosshair is, swept across the crowd for 2 s, then the gold wave.
// The game's camera, the mouse sweeping. In the spaceport's hall.
let SG_SWEEP = 0;
window.SHOT = { pre: 1.2, dur: 11, hud: 'full', notes: false,
  setup() { town('port', 0, 26, Math.PI, 'clyde'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Combat.debt = 40;
    window.SG_G = [...ring('ronin', 10, 5.5, 0, 17, 0.2, { spawn: 'none' }), ...ring('brute', 3, 2.5, 0, 17, 0.5, { spawn: 'none' })]; for (const e of SG_G) { e.hp = e.maxHp = 300; e.cooldown = 99; } },
  each(k, t) { const P = Player; if (t > 0.2 && t < 0.25) press('KeyE'); if (t > 5.6 && t < 5.65) up('KeyE');
    if (t < 5.8) look({ x: 0, y: 0, z: 17 }, t < 0 ? 1 : 0.1, 0.9); else { SG_SWEEP += 1 / 60; Cam.yaw += Math.sin(SG_SWEEP * 2.2) * 0.012; Cam.pitch += (0.02 - Cam.pitch) * 0.05; } },
  log(k) { const P = Player, G = P.gun || {}; return k % 12 === 0 ? `${((k - 72) / 60).toFixed(2)} ${P.state} lvl=${P.gatherLevel} form=${G.form} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} debt=${Combat.debt} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
