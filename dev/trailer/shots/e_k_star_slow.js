// Crew k, COUNTERS: Vee's Star, slow motion over the blade sweep and the impact only (timescale 0.4), the rest at full speed. Same staging as e_k_star.
const SLOW_A = 2.2, SLOW_B = 3.6;
// 260 m blade climbs out of the top of the frame before the impact. The star command turns Vee to where the camera looks.
const tl = timeline([[-1.2, 'down', 'KeyE'], [2.6, 'up', 'KeyE']]);
window.SHOT = { pre: 1.4, dur: 4.6, timescale: (t) => (t > SLOW_A && t < SLOW_B ? 0.4 : 1), // SLOW_A..SLOW_B: the sweep to the impact (recording seconds)
  setup() { town('strip', 0, 50, Math.PI, 'vee'); Combat.debt = 30; window.G = [...ring('ronin', 6, 5, 0, 36, 0.2, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 36, 0.9, { spawn: 'none' }), ...ring('gunner', 3, 8, 0, 36, 0.5, { spawn: 'none' })]; for (const e of G) { blue(e); e.cooldown = 99; } },
  each(k, t) { tl(t); const P = Player;
    if (t < 0) { yawTo(0, 36, 1); }
    // a low epic angle: beside Vee at knee height, looking up the strip toward the sign
    Cam.cine = { pos: new THREE.Vector3(P.x + 4.2, P.y + 0.9, P.z + 6.5), look: new THREE.Vector3(P.x - 0.6, P.y + 14, P.z - 6), k: 3, fovAdd: 4 };
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
