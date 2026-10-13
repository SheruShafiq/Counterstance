// Crew v, e_v_p_heavy: a brute's slam, parried. Real AI, and the slam is triggered on his idle beat twice (a trigger, not a freeze). Vee framed
// large, a side view; the parry is one blackout, deeper for the weight, and the braced strain after.
const due = [0.4, 2.9];
window.SHOT = {
  pre: 0.6, dur: 5.0, hud: 'clean',
  setup() { loveTown(); startSet(0, -306, Math.PI); autoParry(true); cam({ camDist: 0.8 });
    window.E = Enemies.spawn('brute', 0.2, -309.8, { spawn: 'walk' }); E.hp = E.maxHp = 600; },
  each(k, t) {
    if (due.length && t >= due[0] && E.alive && E.state === 'idle') { due.shift(); E.startMelee(MELEE.slam); }
    operator([Player, E], { yaw: 1.4, dist: 4.0, up: 1.1, follow: 0.3, lookUp: 1.2, k: 6, floor: 0, fov: -6 });
  },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} E:${E.state} due=${due.length} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
