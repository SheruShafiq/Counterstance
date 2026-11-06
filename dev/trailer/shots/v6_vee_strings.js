// v5 kit pass (2026-11-06, the user: "Vee has so many variations of her basic attack combo that can be mixed and matched"): one fight,
// the variations in a row: the dash-slash, the five-cut string to the Fall, the sprint lunge, the string held into the launcher, the
// leap after him and the wheel down into the others. Swordsmen who attack, every blow parried. The game's camera, tight.
const VT = { q: [] };
const VT_TL = [[0.0, 'tap', 'ShiftLeft'], [0.06, 'tap', 'Mouse0'], [0.7, 'tap', 'Mouse0'], [0.97, 'tap', 'Mouse0'], [1.24, 'tap', 'Mouse0'], [1.51, 'tap', 'Mouse0'], [1.78, 'tap', 'Mouse0'],
  [3.0, 'tap', 'ShiftLeft'], [3.35, 'tap', 'ShiftLeft'], [3.7, 'tap', 'Mouse0'], [4.5, 'tap', 'Mouse0'], [4.77, 'down', 'Mouse0'], [5.15, 'up', 'Mouse0'], [5.4, 'tap', 'Mouse0'], [5.75, 'tap', 'Mouse0'], [6.05, 'tap', 'Mouse0'], [6.4, 'down', 'Mouse0'], [6.75, 'up', 'Mouse0']];
const vtl = timeline(VT_TL);
window.SHOT = { pre: 1.0, dur: 7.6, hud: 'full', notes: false,
  setup() { town('ring', 0, 16, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true); Combat.debt = 10;
    VT.foes = [...ring('ronin', 4, 3.0, 0, 10.5, 0.2, { spawn: 'none' }), ...ring('ronin', 3, 3.5, 0, 3.5, 0.9, { spawn: 'none' })];
    VT.foes.forEach((e, i) => { e.hp = e.maxHp = 240; e.cooldown = 1 + i * 0.5; }); },
  each(k, t) { const P = Player; if (t >= 0) vtl(t);
    for (const e of VT.foes) if (e.alive && e.cooldown > 2.5) e.cooldown = 1.4;
    const f = nearest(); if (f) { look(f, t < 0 ? 1 : 0.14, 1.0); const d = Math.hypot(f.x - P.x, f.z - P.z); if (d > 2.6 && (t < 0.1 || (t > 2.9 && t < 3.7))) steer(f.x - P.x, f.z - P.z); else steer(null); }
    Cam.pitch += (0.1 - Cam.pitch) * 0.05; },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${P.state}${P.attack ? ':' + P.attack.key : ''}${P.onGround ? '' : ':air'} y=${P.y.toFixed(1)} alive=${VT.foes.filter((e) => e.alive).length}` : null; },
};
