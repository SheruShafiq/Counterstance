// Crew v, e_v_charge1: the level-1 charged draw-cut, a pass-through. Vee framed large from a side-on operator, perpendicular to the line:
// four swordsmen in a line 3-6 m in front of her. Hold attack 0.7 s (level 1 at 0.55 s of hold) and let go: the 4 m cut carries her THROUGH the line,
// and they react or fall.
const tl = timeline([[0.0, 'down', 'Mouse0'], [0.7, 'up', 'Mouse0']]);
let G = [];
window.SHOT = {
  pre: 0.8, dur: 3.6,
  setup() {
    cam({ camDist: 0.85 }); loveTown(); startSet(0, -305, Math.PI); autoParry(true);
    G = [[-0.35, -308.0], [0.35, -308.9], [-0.35, -309.8], [0.35, -310.7]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'walk' }); e.hp = e.maxHp = 300; return e; });
  },
  each(k, t) { tl(t); operator([Player, G[1], G[2]], { yaw: Math.PI / 2, dist: 4.6, up: 1.0, follow: 0.4, lookUp: 1.0, k: 3, floor: 0, fov: -3 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} lvl=${Player.iaiLevel} z=${Player.z.toFixed(1)} G=${G.map((g) => g.state + '@' + g.z.toFixed(1) + (g.alive ? '' : 'x')).join(' ')}` : null; },
};
