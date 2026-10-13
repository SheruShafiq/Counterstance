// e_p_behind: a dancer blinks through Vee and lands behind her: the parry from behind. Then it blinks to her back again and the
// hundred cuts begin: one read at her back, the Wall answers the rest.
let phase = 0, tPhase = 0;
window.SHOT = { pre: 1.2, dur: 6.4, hud: 'clean',
  setup() { loveTown(); startSet(0, -306, Math.PI); cam({ camDist: 0.8 }); autoParry(true);
    window.E = Enemies.spawn('dancer', 0, -309.2, { spawn: 'walk' }); E.cooldown = 99; E.hp = E.maxHp = 99999;
    window.behind = function (n) { // startHundred, but always to her back
      const P = Player, a = P.yaw + Math.PI, tx = P.x + Math.sin(a) * 1.7, tz = P.z + Math.cos(a) * 1.7;
      FX.ghost(E, E.cfg.rim, 0.6, 0.3); FX.slashLine(E.x, E.y + 1.1, E.z, tx, P.y + 1.1, tz, { color: E.cfg.rim, width: 0.04, life: 0.2 });
      E.x = tx; E.z = tz; E.y = P.y; E.vy = 0; E.yaw = Math.atan2(P.x - E.x, P.z - E.z);
      FX.ring(E.x, E.y + 1, E.z, 1.4, 0.1, { color: E.cfg.rim, life: 0.25 }); Sound.dash(); E.startMelee(hundredCuts(n)); }; },
  each(k, t) {
    Cam.cine = { pos: new THREE.Vector3(5.8, 1.35, -305.4), look: new THREE.Vector3(0, 1.1, -305.4), k: 20, fovAdd: -2 };
    E.posture = 0;
    if (phase === 0 && t > 0.4 && E.state === 'idle') { phase = 1; tPhase = t; E.startBlink(); }
    if (phase === 1 && E.state === 'idle' && t > tPhase + 1.9) { phase = 2; tPhase = t; behind(14); }
  },
  log(k) { return k % 15 === 0 ? `${k} ${Player.state} E:${E.state} ph=${phase} lit=${FX.lit.toFixed(2)} streak=${Combat.streak} flow=${Combat.flow.count} E.z=${E.z.toFixed(1)}` : null; },
};
