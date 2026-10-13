// v4 (34.04-43.19, 4 bars): Clyde runs the boulevard on his gun, the game's camera behind him: blasts that throw him on, a jump and
// blasts under him to climb the air, a slide the gun kicks into a launch, onto the new wall, along it, off it with a blast, down running.
let st = 0, lt = 0, q = 0;
const BEAT = 0.5714;
window.SHOT = { pre: 0.8, dur: 9.6, hud: 'full',
  setup() { nightAt(60, -16, Math.PI, 'clyde'); cam({ camDist: 0.8 }); Player.gun.ammo = 24; }, // (shells over the magazine: what a fight's kills leave him)
  each(k, t) { const P = Player; Cam.yaw += wrapAngle((st >= 9 && st < 13 ? -0.6 : 0) - Cam.yaw) * (st >= 9 && st < 13 ? 0.06 : 0.2); // (on the wall, the mouse swung to the open side: the camera off the wall, not squeezed against it) Cam.pitch += (0.16 - Cam.pitch) * 0.1;
    const wall = st >= 9 && st < 12; steer(wall ? (64.3 - P.x) * 0.6 + 0.3 : (60.5 - P.x) * 0.3, -1); // down the middle; to the wall and along it
    if (q) { up(q); q = 0; }
    const B = (n) => t > n * BEAT - 0.004;                                            // on the song's beats (the take starts on a downbeat)
    if (st === 0 && B(0)) { tap('ShiftLeft'); st = 1; }                               // blasts behind him on the beat: thrown on, and on
    else if (st === 1 && B(1)) { tap('ShiftLeft'); st = 2; }
    else if (st === 2 && B(2)) { tap('ShiftLeft'); st = 3; }
    else if (st === 3 && B(3)) { tap('Space'); st = 4; }                              // a jump, then two blasts under him: the air climbed
    else if (st === 4 && B(3.5)) { tap('Space'); st = 5; }
    else if (st === 5 && B(4)) { tap('Space'); st = 6; }
    else if (st === 6 && !P.onGround && P.vy < 0 && P.y < 2.2) { press('KeyC'); st = 7; } // held into the landing: down into a slide
    else if (st === 7 && P.state === 'slide') { st = 8; lt = t; }
    else if (st === 8 && t > lt + 0.3) { up('KeyC'); tap('ShiftLeft'); st = 9; lt = t; }       // and the gun kicks the slide off the roof
    else if (st === 9 && P.x > 63.4 && P.onGround) { tap('Space'); st = 10; }        // at the wall, a jump onto it
    else if (st === 10 && P.state === 'wallrun') { st = 11; lt = t; }
    else if (st === 11 && (t > lt + 1.4 || P.state !== 'wallrun')) { tap('Space'); st = 12; lt = t; } // off it: a blast into it
    else if (st === 12 && t > lt + 0.35) { tap('Space'); st = 13; }
    else if (st === 13 && !P.onGround && P.vy < 0 && P.y < 2.2) { press('KeyC'); st = 14; }
    else if (st === 14 && P.state === 'slide') { st = 15; lt = t; }
    else if (st === 15 && t > lt + 0.3) { up('KeyC'); tap('ShiftLeft'); st = 16; lt = t; }
    else if (st === 16 && t > lt + 0.7) { tap('ShiftLeft'); st = 17; lt = t; }          // and on, a blast at a time
    else if (st === 17 && t > lt + BEAT) { tap('ShiftLeft'); st = 18; } },
  log(k) { const P = Player; return k % 6 === 0 ? `${((k - 48) / 60).toFixed(2)} st=${st} ${P.state} x=${P.x.toFixed(1)} y=${P.y.toFixed(1)} z=${P.z.toFixed(1)} v=${Math.hypot(P.vx, P.vz).toFixed(1)} ammo=${P.gun.ammo}` : null; },
};
