// Crew v, e_v_p_behind: a dancer blinks through Vee and lands behind her: the parry from behind, the blackout. Then a blink to her back again and
// the hundred cuts begin (triggered on the dancer's own idle beat; his real AI still plays between them). Vee framed large, a steady side view.
let phase = 0, tPhase = 0;
window.SHOT = {
  pre: 0.6, dur: 5.6, hud: 'clean',
  setup() { loveTown(); startSet(0, -306, Math.PI); cam({ camDist: 0.8 }); autoParry(true);
    window.E = Enemies.spawn('dancer', 0, -309.2, { spawn: 'walk' }); E.hp = E.maxHp = 400;
    window.behind = function (n) { // startHundred, but always to her back
      const P = Player, a = P.yaw + Math.PI, tx = P.x + Math.sin(a) * 1.7, tz = P.z + Math.cos(a) * 1.7;
      FX.ghost(E, E.cfg.rim, 0.6, 0.3); FX.slashLine(E.x, E.y + 1.1, E.z, tx, P.y + 1.1, tz, { color: E.cfg.rim, width: 0.04, life: 0.2 });
      E.x = tx; E.z = tz; E.y = P.y; E.vy = 0; E.yaw = Math.atan2(P.x - E.x, P.z - E.z);
      FX.ring(E.x, E.y + 1, E.z, 1.4, 0.1, { color: E.cfg.rim, life: 0.25 }); Sound.dash(); E.startMelee(hundredCuts(n)); }; },
  each(k, t) {
    operator([Player, E], { yaw: 1.4, dist: 3.6, up: 0.95, follow: 0.3, lookUp: 1.1, k: 6, floor: 0, fov: -6 });
    if (phase === 0 && t > 0.4 && E.alive && E.state === 'idle') { phase = 1; tPhase = t; E.startBlink(); }
    if (phase === 1 && E.alive && E.state === 'idle' && t > tPhase + 1.9) { phase = 2; tPhase = t; behind(14); }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} ph=${phase} lit=${FX.lit.toFixed(2)} streak=${Combat.streak} flow=${Combat.flow.count} E.z=${E.z.toFixed(1)}` : null; },
};
