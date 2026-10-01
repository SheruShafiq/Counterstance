// Movement 5: off the top of the dead hotel (46 m), the dive, the landing that charges the wave, the wave through a crowd.
let st = 0, landT = null;
window.SHOT = {
  pre: 0.7, dur: 6,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -273, Math.PI, 46); Combat.debt = 30;
    window.G = ring('ronin', 7, 6.5, 0, -301, 0.2); for (const e of G) { e.cooldown = 99; e.hp = e.maxHp = 260; } },
  each(k, t) {
    const P = Player; if (t < -0.55) return;
    steer(-P.x * 0.1, -1, st >= 4 ? 0 : 1);
    if (t > -0.5 && t < -0.48) press('ShiftLeft'); else up('ShiftLeft');
    if (st === 0 && P.z < -284.5) { st = 1; press('Space'); }
    else if (st === 1 && P.vy < 0.3) { up('Space'); st = 2; }
    else if (st === 2) { press('Space'); st = 3; }
    else if (st === 3 && P.vy < 0.3) { up('Space'); press('KeyC'); st = 4; }
    else if (st === 4 && P.onGround) { st = 5; landT = t; }
    else if (st === 5 && t > landT + 1.0) { up('KeyC'); st = 6; }
    if (st < 4) chase({ back: 4.5, up: 1.8, lookUp: 0.6, side: 1.8, ahead: 3, k: 10, turn: 0.04, fov: -8 });
    else chase({ back: 5.5, up: 4.5, lookUp: 0.2, side: 2.6, ahead: 0, k: st >= 5 ? 6 : 12, turn: 0.02, fov: st >= 5 ? 8 : -2 });
  },
  log(k) { return k % 6 === 0 ? `${k} st=${st} ${Player.state}${Player.onGround ? '' : ':air'} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} vy=${Player.vy.toFixed(1)} alive=${G.filter((e) => e.alive).length} debt=${Combat.debt}` : null; },
};
