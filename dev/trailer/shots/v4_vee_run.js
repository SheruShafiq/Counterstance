// v4 (24.90-34.04, 4 bars): Vee runs, one take on the game's camera (the mouse turned with her, as a player's would): the latched
// sprint, the rush charged with Weight, the slide under the sign, a jump and its double over the alley, along its wall, the grapple
// out to the towers and the spin cut on the way.
let st = 0, lt = 0;
window.SHOT = { pre: 0.8, dur: 9.6, hud: 'full',
  setup() { nightAt(0, -9, Math.PI, 'vee'); Combat.debt = 14; cam({ camDist: 0.8 }); }, // (Settings → camera distance, a player's setting)
  each(k, t) { const P = Player, sp = Math.hypot(P.vx, P.vz);
    if (P.z > -100) Cam.yaw += wrapAngle(0 - Cam.yaw) * 0.2; else if (sp > 3) Cam.yaw += wrapAngle(Math.atan2(-P.vx, -P.vz) - Cam.yaw) * 0.05; // the mouse: straight down the roofs, then following her line
    Cam.pitch += ((P.state === 'grapple' ? -0.05 : 0.18) - Cam.pitch) * 0.05;
    if (t > -0.7) steer(st >= 8 && st < 11 && P.z < -75 ? (-2.2 - P.x) * 0.4 - 0.2 : (-1.2 - P.x) * 0.35, -1); // down the left of the middle; past the wall's end, into it
    if (st === 0 && t > -0.6) { press('ShiftLeft'); st = 1; } else if (st === 1) { up('ShiftLeft'); st = 2; }
    else if (st === 2 && t > 0.25) { press('ShiftLeft'); st = 3; lt = t; } // held: the coil, Weight burning into it
    else if (st === 3 && t > 1.85) { up('ShiftLeft'); st = 4; }            // let go: the rush
    if (st >= 4) {
      if (st === 4 && P.z < -70.5) { press('Space'); st = 7; lt = t; }       // the rush's jump, off the runway's end over the alley
      else if (st === 7 && t > lt + 0.08) { up('Space'); st = 8; }
      else if (st === 8 && P.vy < 1) { press('Space'); st = 9; lt = t; }     // the double, at the top
      else if (st === 9 && t > lt + 0.08) { up('Space'); st = 10; }
      else if (st === 10 && (P.state === 'wallrun' || P.z < -97) && P.z < -92) { press('Space'); st = 11; lt = t; } // off the wall's end
      else if (st === 11 && t > lt + 0.08) { up('Space'); st = 12; }
      else if (st === 12 && P.onGround) { press('KeyC'); st = 12.5; } // landing at a rush: straight into the slide, under the sign
      else if (st === 12.5 && P.z < -115.5) { up('KeyC'); press('Space'); st = 12.6; } // a hop out of the slide, the speed kept
      else if (st === 12.6) { up('Space'); st = 12.7; }
      else if (st === 12.7 && P.onGround) { press('ShiftLeft'); st = 12.8; } else if (st === 12.8) { up('ShiftLeft'); st = 12.85; }
      else if (st === 12.85 && P.z < -135.5) { press('Space'); st = 12.86; } else if (st === 12.86) { up('Space'); st = 12.87; } // and off the end, out over the drop to the towers
      else if (st === 12.87 && P.vy < 0.5) { press('Space'); st = 12.88; } else if (st === 12.88) { up('Space'); st = 12.9; }
      else if (st === 12.9 && window.GRAPPLE && P.z < -114) { Cam.pitch = Cam.pitch; press('KeyX'); st = 13; lt = t; } // the grapple, out at the pillars
      else if (st === 13 && t > lt + 0.06) { up('KeyX'); st = 14; }
      else if (st === 14 && P.state === 'grapple' && t > lt + 0.25 && window.SPIN) { press('Mouse0'); st = 15; lt = t; } // the spin cut on the line
      else if (st === 15 && t > lt + 0.06) { up('Mouse0'); st = 16; }
    } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${st} ${P.state} x=${P.x.toFixed(1)} hook=${P.hook ? P.hook.tz.toFixed(0) + '/' + P.hook.ty.toFixed(0) : '-'} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} debt=${Combat.debt}` : null; },
};
