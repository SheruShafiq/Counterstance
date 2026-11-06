// v5 rebuild (2026-11-06): v5's take on the game's camera at its tightest real settings (fov 45, Camera distance 0.7), the user's verdict FB-1233.
// v5 take, bars 28-29 (Clyde parries): the Lower Ring, the game's camera close, the HUD on. His parries are his limbs (the open hand on a
// light cut, the forearm on a medium, the knee or the elbow on a heavy), his arm lit with each (approved: "His arm/hand having a highlight on
// parry is phenomenal"), the lights on (rule 3's exception for Clyde: his own darkness, the live site's 0.5); a gunner's round slapped away.
const due = [[0.1, 'a', 'slash'], [0.75, 'b', 'thrust'], [1.45, 'c', 'slam']]; const PZ = {}; // (no one-letter globals: v5_hook.js)
window.SHOT = { pre: 1.0, dur: 4.4, hud: 'full', notes: false,
  setup() { town('ring', 0, 30, Math.PI, 'clyde'); cam({ camDist: 0.7, fov: 45 }); autoParry(true);
    PZ.a = Enemies.spawn('ronin', -1.2, 27.6, { spawn: 'none' }); PZ.b = Enemies.spawn('ronin', 1.3, 27.5, { spawn: 'none' }); PZ.c = Enemies.spawn('brute', 0.1, 26.8, { spawn: 'none' });
    PZ.gun = Enemies.spawn('gunner', 4, 21, { spawn: 'none' });
    for (const e of [PZ.a, PZ.b, PZ.c, PZ.gun]) { e.hp = e.maxHp = 600; e.cooldown = 99; } },
  each(k, t) { if (due.length && t >= due[0][0]) { const [, w, m] = due.shift(); const e = PZ[w]; if (e.alive) e.startMelee(MELEE[m]); }
    if (t > 2.5 && t < 2.55 && PZ.gun.alive) PZ.gun.cooldown = 0;
    look(t < 0.8 ? PZ.a : t < 1.7 ? PZ.b : t < 2.5 ? PZ.c : PZ.gun, t < 0 ? 1 : 0.12, 1.2); Cam.pitch += (0.1 - Cam.pitch) * 0.08; },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${P.state} limb=${P.limb || '-'} a=${PZ.a.state} b=${PZ.b.state} c=${PZ.c.state} gun=${PZ.gun.state} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
