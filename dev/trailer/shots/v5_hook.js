// v5 take, bars 0-1 (the hook, 0-1.45 s then the dark): Vee in the Lower Ring's market, the game's camera close behind her, the HUD on.
// A brute winds up his slam (the gold star) and she parries it on 1.2 s: the world's lights cut, the welding sparks, Ashina's ring; a ronin's
// slash after it (the white star), parried too. Readable with the sound off: the lights go out. autoParry reads the blows on time.
// (Never a one-letter global in a take: R is the renderer, A the animations, P, Q, E, K the game's too; 2026-11-06, a black frame.)
// the slam's contact at about 1.5 s, so a beat of the windup shows before it lands on the music's beat 4 (bar 0.75, 1.45 s into the cut):
// at 0.05 it struck on 1.10 s, earlier than the take's first frame allowed (2026-11-06, the 4K take)
// the ronin's slash at 2.65 s: her first parry's wave holds him in hitstun from 2.2 to about 2.6
const due = [[0.45, 'brute', 'slam'], [2.65, 'ron', 'slash']];
const H5 = { aim: { x: 1.2, y: 0, z: 9.8 }, spots: { brute: [0.2, 9.8], ron: [1.4, 10.6] } };
window.SHOT = { pre: 1.0, dur: 4.4, hud: 'full', notes: false,
  setup() { town('ring', 0, 12, Math.PI, 'vee'); cam({ camDist: 0.7 }); autoParry(true);
    H5.brute = Enemies.spawn('brute', 0.2, 9.8, { spawn: 'none' }); H5.brute.hp = H5.brute.maxHp = 900; H5.brute.cooldown = 99;
    // (2 m: at 2.6 m the slash fell short, 2026-11-06)
    H5.ron = Enemies.spawn('ronin', 1.4, 10.6, { spawn: 'none' }); H5.ron.hp = H5.ron.maxHp = 400; H5.ron.cooldown = 99;
    H5.crowd = ring('ronin', 3, 6, 0, 8, 2.2, { spawn: 'none' }); for (const e of H5.crowd) { e.hp = e.maxHp = 400; e.cooldown = 99; } },
  // each attacker held on its mark, turned to her, until its blow starts (2026-11-06, the 4K takes: idle, they wandered off their marks
  // before a forced blow and it swung at the air; startMelee never turns; v5_coop's fix)
  each(k, t) { for (const [, w] of due) { const e = H5[w], [x, z] = H5.spots[w]; if (e.alive && e.state !== 'attack') { e.x = x; e.z = z; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - x, Player.z - z); } }
    if (due.length && t >= due[0][0]) { const [, w, m] = due.shift(); const e = H5[w]; if (e.alive) { e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); e.startMelee(MELEE[m]); } }
    // the camera aimed past the brute's right shoulder, so his black shape and hers don't merge (2026-11-06, the 4K dry run): brute left,
    // Vee centre, the ronin right
    look(H5.aim, t < 0 ? 1 : 0.1, 1.2); Cam.pitch += (0.12 - Cam.pitch) * 0.08; },
  log(k) { return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state} brute=${H5.brute.state} ron=${H5.ron.state} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
