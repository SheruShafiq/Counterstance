// Movement 3: off the roof, the grapple to a pillar, the swing, the next pillar, the spin cut at speed, the landing.
let st = 0, relT = 0;
const hook = (x, y, z) => { const P = Player; Player.aim = { x, y, z, dist: Math.hypot(x - P.x, y - P.y - 1.3, z - P.z), ok: true }; Player.fireHook(); };
window.SHOT = {
  pre: 0.8, dur: 6,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(1, -103, Math.PI); },
  each(k, t) {
    const P = Player;
    if (t > -0.6 && st < 9) steer(-P.x * 0.1, -1);
    if (t > -0.5 && t < -0.48) press('ShiftLeft'); else if (t > -0.45 && t < -0.43) up('ShiftLeft');
    if (st === 0 && P.z < -116.5 && P.onGround) { st = 1; press('Space'); }
    else if (st === 1 && P.vy < 2) { st = 2; up('Space'); hook(6, 17, -136.4); }
    else if (st === 2 && P.state === 'grapple' && P.stateT < 0.1) { press('Space'); st = 3; }
    else if (st === 3) { up('Space'); if (P.state !== 'grapple' && !P.hook) { st = 4; relT = t; } }
    else if (st === 4 && t > relT + 0.15) { hook(-7, 13, -144.4); st = 5; }
    else if (st === 5 && P.state === 'grapple' && P.stateT < 0.1) { press('Space'); st = 6; }
    else if (st === 6) { up('Space'); if (P.state !== 'grapple' && !P.hook) { st = 7; relT = t; press('Mouse0'); } }
    else if (st === 7) { up('Mouse0'); }
    chase({ back: 5, up: 1.6, lookUp: 1.2, side: 2.2, ahead: 2, k: 10, turn: 0.04, fov: -10 });
  },
  log(k) { return k % 6 === 0 ? `${k} st=${st} ${Player.state}${Player.onGround ? '' : ':air'} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} v=${Math.hypot(Player.vx, Player.vy, Player.vz).toFixed(1)} hook=${!!Player.hook}` : null; },
};
