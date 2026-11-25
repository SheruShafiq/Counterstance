// Film scene (dev/tools/anim-film.mjs): Clyde's boot on a ronin, as it is in the game: the baseline for the frame-by-frame tool.
const V = (j) => [j.x, j.y, j.z];
window.FilmScene = {
  async setup(A) {
    Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
    const P = Player; Player.setHero('clyde', true); place(-95, 7, 0); __run(0.4);
    this.e = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); this.e.cooldown = 99; this.e.guards = () => false; this.e.hp = this.e.maxHp = 999; __run(0.6);
  },
  step(i, dt) {
    if (i === 4) tap('KeyZ');
    __run(dt);
    const P = Player; return { label: `${P.state} ${P.anim.clip ? 'clip' : 'proc'}`, done: i > 40 };
  },
  cams() { const P = Player, e = this.e, mx = (P.x + e.x) / 2, mz = (P.z + e.z) / 2; return { side: { pos: [mx + 5.5, P.y + 1.2, mz], look: [mx, P.y + 1, mz], fov: 40 } }; },
  tracks() { const J = Player.J; return { haR: V(J.haR), haL: V(J.haL), head: V(J.head), hip: V(J.hip), ftR: V(J.ftR), ftL: V(J.ftL) }; },
};
