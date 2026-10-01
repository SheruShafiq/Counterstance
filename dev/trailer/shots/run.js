// Movement 1: the sprint, the charged rush (Weight poured in), the slide under a sign, out of it with a jump,
// across the alley on its walls (run, kick across, run), and down onto the far roof.
let kicks = 0, wallT = 0, side = -1, slid = false, jumped = false, leapt = false;
const tl = timeline([[-0.6, 'tap', 'ShiftLeft'], [0.05, 'down', 'ShiftLeft'], [1.3, 'up', 'ShiftLeft']]);
window.SHOT = {
  pre: 0.9, dur: 7.5,
  setup() { cam({ camDist: 0.85 }); loveTown(); startSet(0, -9, Math.PI); Combat.debt = 6; },
  each(k, t) {
    const P = Player;
    if (t > -0.7) {
      if (!leapt) steer(-P.x * 0.15, -1); // down the middle of the runway
      else if (P.z > -95) steer(side * (P.state === 'wallrun' ? 0.3 : 0.9), -1); // into the wall you're running on
      else steer(-P.x * 0.3, -1, P.z < -103 ? 0 : 0.8);
    }
    tl(t);
    const al = P.z < -71; chase({ back: al ? 4.6 : 4.0, up: al ? 1.3 : 0.9, lookUp: 1.5, side: al ? 0 : 1.1 * Math.sin(t * 0.5 + 0.8), ahead: 2.5, k: 14, turn: 0.05, fov: -14 });
    if (!slid && P.z < -45.5 && P.onGround) { slid = true; press('KeyC'); } else if (slid && !jumped) up('KeyC');
    if (slid && !jumped && P.z < -54.5) { jumped = true; press('Space'); } else if (jumped && !leapt) up('Space');
    if (jumped && !leapt && P.z < -71.2 && P.onGround) { leapt = true; press('Space'); }
    if (leapt) {
      if (P.state === 'wallrun') { wallT += 1 / 60; if (wallT > 0.42 && kicks < 2) { press('Space'); kicks++; wallT = 0; side = -side; } else if (wallT > 0.05) up('Space'); }
      else { wallT = 0; if (k % 8 === 4) up('Space'); }
    }
  },
  log(k) { return k % 6 === 0 ? `${k} ${Player.state}${Player.onGround ? '' : ':air'} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)} rush=${Player.rush} ch=${(Player.rushCharge||0).toFixed(2)}` : null; },
};
