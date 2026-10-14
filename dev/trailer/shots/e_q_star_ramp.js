// Crew q, e_q_star_ramp: the same Star with a speed ramp over the impact only. 1.0 eased down to 0.2 exactly on the blast (game time 2.36 s,
// which the ramp reaches at recording 2.67 s), held 0.5 s of screen time, eased back to 1.0. Nothing else is slowed; no parry, no Wall.
// Recording times below are the sheet's; the blast is game time 2.36 s (the normal take's impact frame 141).
const tl = timeline([[-1.2, 'down', 'KeyE'], [2.6, 'up', 'KeyE']]);
const RA = 1.9, RB = 2.67, HOLD_END = 3.17, BACK_END = 3.5; // ramp down into the impact, hold, ramp back up
const ss = (x) => x * x * (3 - 2 * x);
const tsc = (t) => t < RA ? 1 : t < RB ? 1 - 0.8 * ss((t - RA) / (RB - RA)) : t < HOLD_END ? 0.2 : t < BACK_END ? 0.2 + 0.8 * ss((t - HOLD_END) / (BACK_END - HOLD_END)) : 1;
window.SHOT = { pre: 1.4, dur: 4.2, timescale: tsc,
  setup() { town('strip', 0, 50, Math.PI, 'vee'); Combat.debt = 30; window.G = [...ring('ronin', 6, 5, 0, 36, 0.2, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 36, 0.9, { spawn: 'none' }), ...ring('gunner', 3, 8, 0, 36, 0.5, { spawn: 'none' })]; for (const e of G) { blue(e); } },
  each(k, t) { tl(t); const P = Player;
    if (t < 0) { yawTo(0, 36, 1); }
    Cam.cine = { pos: new THREE.Vector3(P.x + 2.4, P.y + 0.7, P.z + 5.6), look: new THREE.Vector3(P.x, P.y + 13, P.z - 6), k: 3, fovAdd: 4 };
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
