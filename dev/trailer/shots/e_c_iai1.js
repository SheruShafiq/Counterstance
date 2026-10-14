// Crew c, e_c_iai1: the pass-through cut. Hold attack for about 0.6 s (level 1), let go into a line of swordsmen: the cut passes through them.
const tl = timeline([[0.00, 'down', 'Mouse0'], [0.60, 'up', 'Mouse0']]);
window.SHOT = {
  pre: 1.4, dur: 3.0,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -306, Math.PI); autoParry(true);
    window.G = [tough(Enemies.spawn('ronin', -0.6, -309.0, {}), 3000), tough(Enemies.spawn('ronin', 0.6, -310.6, {}), 3000), tough(Enemies.spawn('ronin', -0.1, -312.2, {}), 3000)]; },
  each(k, t) { tl(t); operator([Player, G[1]], { yaw: -0.8, dist: 5.2, up: 0.9, follow: 0.6, lookUp: 1.2, k: 3.2, floor: 0, fov: -4 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} lvl=${Player.iaiLevel} G=${G.map((g) => g.state).join(',')}` : null; },
};
