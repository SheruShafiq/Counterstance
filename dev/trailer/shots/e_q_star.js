// Crew q, e_q_star: THE definitive Star (its impact is at recording 2.36 s; the tail after it is trimmed). Vee's Star (Weight 22) under the LOVE TOWN sign on the strip: the hold, the charge, the blade
// climbing to 260 m, the release and the nuke. The camera is low and BEHIND her, up the street's centre line, looking up the blade: the
// street ahead (the crowd) stays out of the lens and nothing stands between the lens and the beam. No enemy is pinned (no cooldown
// override): they fight on their own AI, and the game itself holds the world while the Counter is held.
const tl = timeline([[-1.2, 'down', 'KeyE'], [2.6, 'up', 'KeyE']]);
window.SHOT = { pre: 1.4, dur: 3.0,
  setup() { town('strip', 0, 50, Math.PI, 'vee'); Combat.debt = 30; window.G = [...ring('ronin', 6, 5, 0, 36, 0.2, { spawn: 'none' }), ...ring('brute', 2, 2, 0, 36, 0.9, { spawn: 'none' }), ...ring('gunner', 3, 8, 0, 36, 0.5, { spawn: 'none' })]; for (const e of G) { blue(e); } },
  each(k, t) { tl(t); const P = Player;
    if (t < 0) { yawTo(0, 36, 1); }
    // behind and low, a little to the side: the blade rises up the middle of the frame out of the top of it
    Cam.cine = { pos: new THREE.Vector3(P.x + 2.4, P.y + 0.7, P.z + 5.6), look: new THREE.Vector3(P.x, P.y + 13, P.z - 6), k: 3, fovAdd: 4 };
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
