// Evolution trailer, crew m (MOVEMENT) 3/7: the dive. Vee sprints off the 25 m tower roof of the Honeymoon Strip, holds C in the air: the dive
// (wind, streaks, the swell), the superhero landing, then C held to charge the dive wave (Weight 10 + 5 a level) and let go through a ring of the town's
// turned. Normal speed: e_m_dive. (e_m_dive_slow is the same take with timescale 0.35 on the impact and the wave only.)
let st = 0, jumpAt = 0, landT = null, flip = 0;
const SLOW = !!window.SHOT_SLOW;
window.SHOT = { pre: 0.9, dur: 6.2, mask: [[500, 60, 1440, 240]],
  setup() { town('strip', -30, -6, Math.PI / 2, 'vee'); World.rain.visible = true; cam({ camDist: 0.85 }); Combat.debt = 45;
    window.G = ring('ronin', 8, 6.5, 0, -6, 0.2, { spawn: 'none' }); for (const e of G) { blue(e); e.cooldown = 99; e.hp = e.maxHp = 150; } },
  each(k, t) {
    const P = Player; if (t > -0.6 && st < 2) steer(1, 0);
    if (t > -0.5 && t < -0.48) press('ShiftLeft'); else up('ShiftLeft');
    if (st === 0 && P.x > -21.6 && P.onGround) { st = 1; jumpAt = t; press('Space'); }
    else if (st === 1 && t > jumpAt + 0.1) { up('Space'); if (!P.onGround && P.x > -19.2) { st = 2; press('KeyC'); } }
    else if (st === 2 && P.state === 'heroLand') { st = 3; landT = t; }
    else if (st === 3 && P.landPhase === 'charge' && P.waveLevel >= 4) { up('KeyC'); st = 4; }
    const V = THREE.Vector3;
    if (st < 2) chase({ yaw: Math.PI / 2, back: 5.5, up: 1.4, lookUp: 0.8, side: 2.2, ahead: 3, k: 10, turn: 0.04, fov: -6 });
    else if (st === 2) chase({ yaw: Math.PI / 2, back: 6, up: 2.5, lookUp: -0.4, side: 3.4, ahead: 1, k: 12, turn: 0.02, fov: 4 });
    else chase({ yaw: Math.PI / 2, back: 7.5, up: 3.2, lookUp: 0.6, side: 4.2, ahead: 0, k: 6, turn: 0.02, fov: 8 });
  },
  log(k) { return k % 6 === 0 ? `${k} st=${st} ${Player.state}${Player.landPhase ? ':' + Player.landPhase : ''}${Player.onGround ? '' : ':air'} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(1)} vy=${Player.vy.toFixed(0)} wl=${Player.waveLevel} debt=${Combat.debt} alive=${G.filter((e) => e.alive).length}` : null; },
};
