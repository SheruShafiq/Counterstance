// v5 review (2026-11-06): Clyde's Gigaflare on today's main (TO_TEST, 2026-10-25): Weight for the Star, E held past level 5 (~4 s), the
// barrels round both forearms; let go, three beams from each arm where the crosshair is, swept across the crowd for 2 s, then the gold wave.
// The game's camera, the mouse sweeping. In the spaceport's hall.
let sweep = 0;
window.SHOT = { pre: 1.2, dur: 11, hud: 'full',
  setup() { town('port', 0, 26, Math.PI, 'clyde'); autoParry(true); Combat.debt = 40;
    window.G = [...ring('ronin', 10, 7, 0, 14, 0.2, { spawn: 'none' }), ...ring('brute', 3, 3, 0, 14, 0.5, { spawn: 'none' })]; for (const e of G) { e.hp = e.maxHp = 300; e.cooldown = 99; } },
  each(k, t) { const P = Player; if (t > 0.2 && t < 0.25) press('KeyE'); if (t > 5.6 && t < 5.65) up('KeyE');
    if (t < 5.8) look({ x: 0, y: 0, z: 14 }, t < 0 ? 1 : 0.1, 0.9); else { sweep += 1 / 60; Cam.yaw += Math.sin(sweep * 2.2) * 0.012; } },
  log(k) { const P = Player, G = P.gun || {}; return k % 12 === 0 ? `${((k - 72) / 60).toFixed(2)} ${P.state} lvl=${P.gatherLevel} form=${G.form} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} debt=${Combat.debt} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
