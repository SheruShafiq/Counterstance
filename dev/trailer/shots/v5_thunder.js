// v5 take, bar 43 (the Thunderclap): the Arcade's rooftop, the game's camera, the HUD on: Weight 21, E held about six seconds (the levels),
// the map through four points placed by script (a player places them with the mouse), the strike: the sky falls on them (e_k_thunder's
// staging, moved off the old Love Town set).
const HOLD = 6.0, MARKS = 4;
const tl = timeline([[-HOLD, 'down', 'KeyE'], [0.0, 'up', 'KeyE']]);
let planned = false, fell = false;
window.SHOT = { pre: HOLD + 0.3, dur: 7, hud: 'full', notes: false,
  setup() { cam({ camDist: 0.9 }); arena(Math.PI); window.G = [...ring('ronin', 5, 7, 0, -1, 0.2), ...ring('gunner', 3, 11, 0, -1, 1)]; for (const e of G) { e.cooldown = 99; e.hp = e.maxHp = 400; } Combat.debt = 21; },
  each(k, t) { tl(t); Cam.pitch += (0.2 - Cam.pitch) * 0.1;
    const r = Game.release;
    if (r && r.phase === 'plan' && !planned && r.t > 0.35) {
      planned = true; let x = Player.x, z = Player.z; const left = G.filter((e) => e.alive), marks = [];
      while (left.length && marks.length < MARKS) { left.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); const e = left.shift(); const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; x = e.x + dx / d * 1.5; z = e.z + dz / d * 1.5; marks.push([x, z]); }
      r.marks = marks; press('KeyE');
    } else if (planned && k % 2 === 0) up('KeyE');
    if (r && r.phase === 'aim' && !fell && r.t > 0.5) { fell = true; press('Mouse0'); } else if (fell) up('Mouse0'); },
  log(k) { return k % 20 === 0 ? `${((k - 378) / 60).toFixed(2)} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter((e) => e.alive).length}` : null; },
};
