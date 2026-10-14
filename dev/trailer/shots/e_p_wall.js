// e_p_wall: the Wall at scale. Dancer's hundred, a gunner's volley and a second dancer's hundred, one after another, all carried by the Wall;
// the streak climbs through the tiers (5 EMBER, 12 TIDE, 21 GALE, 32 THUNDER, 45 ECLIPSE) and ends on the Wall's end ring and the noto half-sheathe.
let T = [], done = {};
window.SHOT = { pre: 1.2, dur: 8, hud: 'clean',
  setup() { loveTown(); startSet(0, -312, Math.PI); cam({ camDist: 0.8 }); Game.wave = 8; autoParry(true);
    window.D1 = Enemies.spawn('dancer', 2, -312, { spawn: 'walk' }); window.D2 = Enemies.spawn('dancer', -2, -312, { spawn: 'walk' });
    window.GN = Enemies.spawn('gunner', 0, -323, { spawn: 'walk' }); GN.thinkGunner = function (dt) { this.brake(dt, 10); };
    for (const e of [D1, D2, GN]) { e.cooldown = 99; e.hp = e.maxHp = 99999; }
    window.hundred = function (e, n, side) { // startHundred with the side chosen
      const P = Player, a = P.yaw + side, tx = P.x + Math.sin(a) * 1.7, tz = P.z + Math.cos(a) * 1.7;
      FX.ghost(e, e.cfg.rim, 0.6, 0.3); FX.slashLine(e.x, e.y + 1.1, e.z, tx, P.y + 1.1, tz, { color: e.cfg.rim, width: 0.04, life: 0.2 });
      e.x = tx; e.z = tz; e.y = P.y; e.vy = 0; e.yaw = Math.atan2(P.x - e.x, P.z - e.z);
      FX.ring(e.x, e.y + 1, e.z, 1.4, 0.1, { color: e.cfg.rim, life: 0.25 }); Sound.dash(); e.startMelee(hundredCuts(n)); }; },
  each(k, t) {
    const a = 0.5 + Math.max(0, t) * 0.07;
    Cam.cine = { pos: new THREE.Vector3(Math.sin(a) * 7.4, 2.0, -312 + Math.cos(a) * 7.4), look: new THREE.Vector3(0, 1.0, -312), k: 6, fovAdd: -4 };
    for (const e of [D1, D2, GN]) { e.cooldown = 99; e.posture = 0; }
    if (!done.d1 && t > 0.2 && D1.state === 'idle') { done.d1 = 1; hundred(D1, 20, Math.PI / 2); }
    if (!done.g && t > 1.0 && GN.state === 'idle') { done.g = 1; GN.startVolley(); }
    if (!done.d2 && t > 3.0 && D2.state === 'idle') { done.d2 = 1; hundred(D2, 20, -Math.PI / 2); }
  },
  log(k) { return k % 20 === 0 ? `${k} hp=${Player.hp | 0} streak=${Combat.streak} tier=${Combat.tier} flow=${Combat.flow.count}/${Combat.flow.active} lit=${FX.lit.toFixed(2)}` : null; },
};
