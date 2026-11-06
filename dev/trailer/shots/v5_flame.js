// v5 take, bar 42 (the Flame Dance): the Arcade's rooftop in the rain, the game's camera, the HUD on: Weight 14, the gather, twelve cuts
// 0.22 s apart through the ring, then the ribbon dragon (e_k_flame's inputs, on today's main).
const clicks = []; for (let i = 0; i < 12; i++) clicks.push([0.55 + i * 0.22, 'tap', 'Mouse0']);
const tl = timeline([[-1.2, 'down', 'KeyE'], [0.0, 'up', 'KeyE'], ...clicks]);
window.SHOT = { pre: 2.6, dur: 6.5, hud: 'full', notes: false,
  setup() { cam({ camDist: 0.85 }); arena(Math.PI); window.G = ring('ronin', 6, 6.5, 0, 0, 0.3); for (const e of G) { e.cooldown = 99; } Combat.debt = 14; },
  each(k, t) { tl(t); Cam.pitch += (0.16 - Cam.pitch) * 0.1; },
  log(k) { return k % 15 === 0 ? `${((k - 156) / 60).toFixed(2)} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
