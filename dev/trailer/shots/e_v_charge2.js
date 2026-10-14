// Crew v, e_v_charge2: level 2, then the chain that pays it off. Hold 1.1 s (level 2 at 0.95 s of hold) and let go: a fan of light flicks out
// ahead and marks the swordsmen it touches. Then a level-1 draw (0.6 s of hold): the chain runs through the marks in turn, a leg of light each,
// and they all find out at the end.
const tl = timeline([[0, 'down', 'Mouse0'], [1.1, 'up', 'Mouse0'], [2.45, 'down', 'Mouse0'], [3.05, 'up', 'Mouse0']]);
let G = [];
window.SHOT = {
  pre: 0.8, dur: 4.6,
  setup() {
    cam({ camDist: 0.85 }); loveTown(); startSet(0, -306, Math.PI); autoParry(true); Combat.debt = 0;
    G = [[-2.0, -309.8], [-0.7, -311.2], [0.9, -310.0], [2.0, -312.6], [-2.9, -313.4]].map(([x, z]) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'walk' }); e.hp = e.maxHp = 300; return e; });
  },
  each(k, t) { tl(t); operator([Player, G[1], G[3]], { yaw: 0.45, dist: 6.6, up: 1.1, follow: 0.6, lookUp: 1.1, k: 3, floor: 0, fov: -3 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} lvl=${Player.iaiLevel} debt=${Combat.debt} G=${G.map((g) => g.state + (g.lightTag ? '*' : '') + (g.alive ? '' : 'x')).join(' ')}` : null; },
};
