// v5 take, bars 26-27 (the parry): the three tells by shape on today's main (Clear, the default): a ronin's slash (the white star), a
// brute's slam (the gold star), a parry-only thrust (the magenta diamond: `obvious` makes it one), each parried with the lights cut. The
// spaceport's hall, the game's camera on each attacker in turn, the HUD on. (No one-letter globals: v5_hook.js.)
const due = [[0.1, 'light', 'slash'], [1.0, 'heavy', 'slam'], [2.35, 'only', 'thrust']];
const T5 = {};
window.SHOT = { pre: 1.0, dur: 4.6, hud: 'full', notes: false,
  setup() { town('port', 0, 22, Math.PI, 'vee'); cam({ camDist: 0.8 }); autoParry(true);
    T5.light = Enemies.spawn('ronin', -1.8, 19.6, { spawn: 'none' }); T5.heavy = Enemies.spawn('brute', 0.4, 18.6, { spawn: 'none' }); T5.only = Enemies.spawn('ronin', 2.0, 19.8, { spawn: 'none' });
    for (const e of [T5.light, T5.heavy, T5.only]) { e.hp = e.maxHp = 600; e.cooldown = 99; } },
  each(k, t) { if (due.length && t >= due[0][0]) { const [, w, m] = due.shift(); const e = T5[w]; if (e.alive) e.startMelee(w === 'only' ? { ...MELEE[m], obvious: true } : MELEE[m]); }
    look(t < 0.9 ? T5.light : t < 2.3 ? T5.heavy : T5.only, t < 0 ? 1 : 0.12, 1.15); Cam.pitch += (0.1 - Cam.pitch) * 0.08; },
  log(k) { const o = T5.only; return k % 6 === 0 ? `${((k - 60) / 60).toFixed(2)} ${Player.state} light=${T5.light.state} heavy=${T5.heavy.state} only=${o.state}${o.atk && o.atk.pierce ? ':pierce' : ''} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
