// Vee's Star under the LOVE TOWN sign: twenty-two Weight, the charge, the beam, the whole strip.
const tl = timeline([[-1.2, 'down', 'KeyE'], [2.6, 'up', 'KeyE']]);
window.SHOT = { pre: 1.4, dur: 7.5,
  setup() { town('strip', 0, 50, Math.PI, 'vee'); Combat.debt = 30; window.G = [...ring('ronin', 6, 5, 0, 36, 0.2, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 36, 0.9, { spawn: 'none' }), ...ring('gunner', 3, 8, 0, 36, 0.5, { spawn: 'none' })]; for (const e of G) { blue(e); e.cooldown = 99; } },
  each(k, t) { tl(t); if (t < 0) { yawTo(0, 36, 1); } Cam.pitch = 0.1; },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
