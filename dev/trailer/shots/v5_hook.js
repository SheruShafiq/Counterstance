// v5 take, bars 0-1 (the hook, 0-1.45 s then the dark): Vee in the Lower Ring's market, the game's camera close behind her, the HUD on.
// A brute winds up his slam (the gold star) and she parries it on 1.2 s: the world's lights cut, the welding sparks, Ashina's ring; a ronin's
// slash after it (the white star), parried too. Readable with the sound off: the lights go out. autoParry reads the blows on time.
// (Never a one-letter global in a take: R is the renderer, A the animations, P, Q, E, K the game's too; 2026-11-06, a black frame.)
const due = [[0.05, 'brute', 'slam'], [1.75, 'ron', 'slash']];
const H5 = {};
window.SHOT = { pre: 1.0, dur: 3.6, hud: 'full', notes: false,
  setup() { town('ring', 0, 12, Math.PI, 'vee'); cam({ camDist: 0.62 }); autoParry(true);
    H5.brute = Enemies.spawn('brute', 0.2, 9.8, { spawn: 'none' }); H5.brute.hp = H5.brute.maxHp = 900; H5.brute.cooldown = 99;
    H5.ron = Enemies.spawn('ronin', -1.9, 10.2, { spawn: 'none' }); H5.ron.hp = H5.ron.maxHp = 400; H5.ron.cooldown = 99;
    H5.crowd = ring('ronin', 3, 6, 0, 8, 2.2, { spawn: 'none' }); for (const e of H5.crowd) { e.hp = e.maxHp = 400; e.cooldown = 99; } },
  each(k, t) { if (due.length && t >= due[0][0]) { const [, w, m] = due.shift(); const e = H5[w]; if (e.alive) e.startMelee(MELEE[m]); }
    look(t < 1.6 ? H5.brute : H5.ron, t < 0 ? 1 : 0.1, 1.2); Cam.pitch += (0.12 - Cam.pitch) * 0.08; },
  log(k) { return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state} brute=${H5.brute.state} ron=${H5.ron.state} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
