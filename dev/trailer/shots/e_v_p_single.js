// Crew v, e_v_p_single: one swordsman, real AI, Vee framed large from the side. Autoparry on: his cuts come when his own AI throws them, and each
// one is one parry: one blackout, the welding sparks. Nothing is pinned; he walks and fights as he would.
window.SHOT = {
  pre: 0.6, dur: 4.6, hud: 'clean',
  setup() { loveTown(); startSet(0, -306, Math.PI); autoParry(true); cam({ camDist: 0.8 });
    window.E = Enemies.spawn('ronin', 0.2, -308.6, { spawn: 'walk' }); E.hp = E.maxHp = 300; },
  each(k, t) { operator([Player, E], { yaw: 1.4, dist: 3.4, up: 0.95, follow: 0.3, lookUp: 1.0, k: 6, floor: 0, fov: -6 }); },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} E:${E.state} lit=${FX.lit.toFixed(2)} streak=${Combat.streak}` : null; },
};
