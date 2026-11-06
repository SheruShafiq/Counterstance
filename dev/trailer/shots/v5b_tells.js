// v5 rebuild (2026-11-06): v5's take on the game's camera at its tightest real settings (fov 45, Camera distance 0.7), the user's verdict FB-1233.
// v5 take, bars 26-27 (the parry): the three tells by shape on today's main (Clear, the default): a ronin's slash (the white star), a
// brute's slam (the gold star), a parry-only thrust (the magenta diamond: `obvious` makes it one), each parried with the lights cut. The
// spaceport's hall, the game's camera on each attacker in turn, the HUD on. (No one-letter globals: v5_hook.js.)
const due = [[0.1, 'light', 'slash'], [1.0, 'heavy', 'slam'], [2.35, 'only', 'thrust']];
const T5 = { spots: { light: [-1.2, 20.5], heavy: [0.4, 18.6], only: [2.0, 19.8] } };
window.SHOT = { pre: 1.0, dur: 5.0, hud: 'full', notes: false,
  setup() { town('port', 0, 22, Math.PI, 'vee'); cam({ camDist: 0.7, fov: 45 }); autoParry(true);
    // the light one at 1.9 m (from 3 m its slash fell short and only two parries came: the 4K take, 2026-11-06)
    T5.light = Enemies.spawn('ronin', -1.2, 20.5, { spawn: 'none' }); T5.heavy = Enemies.spawn('brute', 0.4, 18.6, { spawn: 'none' }); T5.only = Enemies.spawn('ronin', 2.0, 19.8, { spawn: 'none' });
    for (const e of [T5.light, T5.heavy, T5.only]) { e.hp = e.maxHp = 600; e.cooldown = 99; } },
  // each attacker held on its mark, turned to her, until its blow starts (2026-11-06, the 4K takes: idle, they wandered off their marks
  // before a forced blow and it swung at the air; startMelee never turns; v5_coop's fix)
  each(k, t) { for (const [, w] of due) { const e = T5[w], [x, z] = T5.spots[w]; if (e.alive && e.state !== 'attack') { e.x = x; e.z = z; e.vx = e.vz = 0; e.yaw = Math.atan2(Player.x - x, Player.z - z); } }
    if (due.length && t >= due[0][0]) { const [, w, m] = due.shift(); const e = T5[w]; if (e.alive) { e.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); e.startMelee(w === 'only' ? { ...MELEE[m], obvious: true } : MELEE[m]); } }
    look(t < 0.9 ? T5.light : t < 2.3 ? T5.heavy : T5.only, t < 0 ? 1 : 0.12, 1.15); Cam.pitch += (0.1 - Cam.pitch) * 0.08; },
  log(k) { const o = T5.only; return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state} light=${T5.light.state} heavy=${T5.heavy.state} only=${o.state}${o.atk && o.atk.pierce ? ':pierce' : ''} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
