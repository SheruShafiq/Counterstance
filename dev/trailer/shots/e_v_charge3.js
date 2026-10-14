// Crew v, e_v_charge3: level 3. Hold 1.65 s (level 3 at 1.45 s of hold) with nobody in reach, and let go: the beam, a crescent of light down the plaza
// that finds the swordsmen 13 m off. A press of attack while it's on them and she blinks in behind them. The swordsmen come in at 1.3 s, just
// before the release, so the beam meets them at range (inside 9 m, the teleport combo would take the release instead).
const tl = timeline([[0, 'down', 'Mouse0'], [1.65, 'up', 'Mouse0'], [2.2, 'tap', 'Mouse0']]);
let spawned = false, H = [];
window.SHOT = {
  pre: 0.8, dur: 3.8,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -306, Math.PI); autoParry(true); Combat.debt = 0; },
  each(k, t) {
    tl(t);
    if (!spawned && t >= 1.3) { spawned = true; H = [[0.1, -319.3], [-1.2, -320.8]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'walk' }); e.hp = e.maxHp = 300; return e; }); }
    if (H.length) operator([Player, H[0]], { yaw: 0.22, dist: 11, up: 2.6, follow: 0.3, lookUp: 1.4, k: 3, floor: 0, fov: -2 });
    else operator([Player], { yaw: 0.22, dist: 9, up: 2.6, follow: 0.3, lookUp: 1.4, k: 3, floor: 0, fov: -2 });
  },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state}${Player.attack ? ':' + Player.attack.key : ''} lvl=${Player.iaiLevel} blink=${!!Player.blk} H=${H.map((g) => g.state + '@' + Math.hypot(g.x - Player.x, g.z - Player.z).toFixed(1) + (g.alive ? '' : 'x')).join(' ')}` : null; },
};
