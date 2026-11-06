// v5 take, bars 16-17 (Vee runs): the Long Streets on the game's camera (the mouse straight down the street), the HUD on. The latched
// sprint, Shift held: the coil, Weight burning into it (the tiers, the horizontal rain of the charged sprint); let go: the rush down the
// street at full speed, a slide and its hop. (v4_vee_run's inputs, in a real place.)
let st = 0, lt = 0;
window.SHOT = { pre: 0.9, dur: 6.5, hud: 'full', notes: false,
  setup() { town('approach', 0, 200, Math.PI, 'vee'); cam({ camDist: 0.8 }); Combat.debt = 14; },
  each(k, t) { const P = Player; steer((0 - P.x) * 0.3, -1); yawTo(0, P.z - 40, t < 0 ? 1 : 0.08); Cam.pitch += (0.12 - Cam.pitch) * 0.05;
    if (st === 0 && t > -0.8) { press('ShiftLeft'); st = 1; } else if (st === 1) { up('ShiftLeft'); st = 2; }
    else if (st === 2 && t > -0.2) { press('ShiftLeft'); st = 3; }   // held: the coil, Weight burning into it
    else if (st === 3 && t > 1.6) { up('ShiftLeft'); st = 4; lt = t; } // let go: the rush
    else if (st === 4 && t > lt + 2.4) { press('KeyC'); st = 5; lt = t; } // a slide at speed
    else if (st === 5 && t > lt + 0.7) { up('KeyC'); press('Space'); st = 6; } else if (st === 6) { up('Space'); st = 7; } },
  log(k) { const P = Player; return k % 12 === 0 ? `${((k - 54) / 60).toFixed(2)} ${P.state} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} debt=${Combat.debt}` : null; },
};
