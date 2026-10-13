// Crew k, COUNTERS: the Thunderclap at mid level (Weight 21 but a short hold: about six seconds of charge), in the Love Town plaza.
// The same staging as e_k_hundred (lt_thunder.js), a shorter hold and four map points, so the sky drops on a smaller storm.
const HOLD = 6.0, MARKS = 4;
const tl = timeline([[-HOLD, 'down', 'KeyE'], [0.0, 'up', 'KeyE']]);
let planned = false, fell = false;
window.SHOT = { masks: [[0, 0, 560, 270], [1460, 40, 1920, 225], [0, 820, 560, 1070], [1450, 860, 1920, 1050], [860, 470, 1060, 670]], 
  pre: HOLD + 0.3, dur: 9,
  setup() { cam({ camDist: 0.9 }); plaza(0, -306, Math.PI); window.G = [...ring('ronin', 5, 7, 0, -313, 0.2), ...ring('gunner', 3, 11, 0, -313, 1)]; for (const e of G) { e.cooldown = 99; e.hp = e.maxHp = 400; } Combat.debt = 21; },
  each(k, t) {
    tl(t); Cam.pitch = 0.18;
    const r = Game.release;
    if (r && r.phase === 'plan' && !planned && r.t > 0.35) {
      planned = true; let x = Player.x, z = Player.z; const left = G.filter((e) => e.alive), marks = [];
      while (left.length && marks.length < MARKS) { left.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); const e = left.shift(); const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 1; x = e.x + dx / d * 1.5; z = e.z + dz / d * 1.5; marks.push([x, z]); }
      r.marks = marks; press('KeyE');
    } else if (planned && k % 2 === 0) up('KeyE');
    if (r && r.phase === 'aim' && !fell && r.t > 0.5) { fell = true; press('Mouse0'); } else if (fell) up('Mouse0');
  },
  log(k) { return k % 20 === 0 ? `${k} ${Player.state} lvl=${Player.gatherLevel} rel=${Game.release ? Game.release.form + ':' + Game.release.phase : '-'} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
