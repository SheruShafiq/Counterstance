// Movement 4: roof to roof over the drop: jump, double jump, air dash, never stopping.
const roofs = [[0, -170, -183], [-2, -193, -196], [3, -205, -208], [-1, -219, -222.5], [2, -234, -238]]; // [x, centre z, far edge z]
let i = 0, air = 0, n = 0;
window.SHOT = {
  pre: 0.8, dur: 4.6,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -172, Math.PI); },
  each(k, t) {
    const P = Player; if (t < -0.6) return;
    while (i < roofs.length - 1 && P.z < roofs[i][2] - 0.5) i++;
    const nx = roofs[Math.min(i + 1, roofs.length - 1)];
    steer((nx[0] - P.x) * 0.12, -1);
    if (t > -0.5 && t < -0.48) press('ShiftLeft'); else up('ShiftLeft');
    if (P.onGround) { air = 0; if (P.z < roofs[i][2] + 0.9 && i < roofs.length - 1) press('Space'); else up('Space'); }
    else { if (air === 0 && P.vy < 0.5) { up('Space'); air = 1; } else if (air === 1) { air = 2; n++; if (n % 2) press('Space'); else press('ShiftLeft'); } else if (air === 2 && P.vy < 0.5) { up('Space'); up('ShiftLeft'); air = 3; } }
    chase({ back: 4.6, up: 1.2, lookUp: 1.3, side: -2.4, ahead: 2.5, k: 11, turn: 0.04, fov: -10 });
  },
  log(k) { return k % 6 === 0 ? `${k} i=${i} ${Player.state}${Player.onGround ? '' : ':air'} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)}` : null; },
};
