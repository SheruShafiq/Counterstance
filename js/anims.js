// ─── Counterstance 3D · animation library ───────────────────────────────────
// Channels (degrees for angles, metres for positions):
//   yaw/lean/roll   hips twist, forward tilt, side tilt      cYaw/cLean  extra chest twist & tilt
//   rR aR yR        right hand: distance from the chest axis, angle around the body (0 = front, +90 = right), height vs neck
//   bY bP           blade yaw (same convention) & pitch (+ up)
//   rL aL yL grip   left hand, and how far it is pulled onto the hilt
//   f?x f?z f?y     feet in the root frame (x = right, z = forward)
'use strict';

const A = {};

// ─── player ──────────────────────────────────────────────────────────────────
A.STANCE = PD({ hy: -0.07, lean: 10, yaw: -18, cYaw: 8, hdP: 4, hdY: 12, rR: 0.34, aR: 28, yR: -0.46, bY: 12, bP: 26, bR: 10, rL: 0.3, aL: -8, yL: -0.46, grip: 0.55, fRx: 0.13, fRz: 0.2, fLx: -0.15, fLz: -0.17 });
A.GUARD = PD({ hy: -0.1, lean: 8, yaw: -10, cYaw: 5, hdP: 6, rR: 0.34, aR: 28, yR: -0.14, bY: -72, bP: 24, rL: 0.3, aL: -20, yL: -0.2, grip: 1, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 });
A.GATHER = PD({ hy: -0.12, lean: 2, hdP: 10, rR: 0.24, aR: 2, yR: -0.2, bY: 0, bP: 88, rL: 0.24, aL: -2, yL: -0.2, grip: 1, fRx: 0.18, fRz: 0.12, fLx: -0.18, fLz: -0.12 });
A.IAI = PD({ hy: -0.24, lean: 24, yaw: -32, cYaw: -12, hdP: 8, hdY: 30, rR: 0.2, aR: -42, yR: -0.58, bY: -168, bP: -14, rL: 0.18, aL: -34, yL: -0.6, grip: 0, fRx: 0.16, fRz: 0.32, fLx: -0.2, fLz: -0.26 });
A.finDraw = { ...clip(0.32, [K(0.1, A.IAI, 'outCubic'), K(0.32, P({ hy: A.IAI.hy - 0.03, lean: A.IAI.lean + 0.07 }, A.IAI), 'linear')]) }; // the finisher's held draw: low, coiled, still
A.DASH = PD({ hy: -0.14, lean: 38, hdP: -12, rR: 0.3, aR: 118, yR: -0.52, bY: 168, bP: -22, rL: 0.3, aL: -80, yL: -0.4, fRx: 0.12, fRz: 0.3, fRy: 0.08, fLx: -0.12, fLz: -0.4, fLy: 0.05 });
A.SLIDE = PD({ hy: -0.52, lean: -18, hdP: 10, rR: 0.32, aR: 128, yR: -0.72, bY: 172, bP: -34, rL: 0.3, aL: -100, yL: -0.55, fRx: 0.1, fRz: 0.62, fLx: -0.12, fLz: 0.02 });
A.AIR_UP = PD({ hy: 0, lean: 6, hdP: -4, rR: 0.34, aR: 40, yR: -0.3, bY: 30, bP: 10, rL: 0.3, aL: -50, yL: -0.25, fRx: 0.12, fRz: 0.14, fRy: 0.3, fLx: -0.12, fLz: -0.08, fLy: 0.16 });
A.AIR_DOWN = PD({ hy: 0, lean: 2, hdP: 6, rR: 0.36, aR: 60, yR: -0.2, bY: 60, bP: 0, rL: 0.34, aL: -70, yL: -0.15, fRx: 0.13, fRz: 0.08, fRy: 0.04, fLx: -0.13, fLz: -0.14, fLy: 0.12 });
A.ZANSHIN = PD({ hy: -0.2, lean: 22, yaw: 30, cYaw: 15, hdP: 26, rR: 0.58, aR: 78, yR: -0.28, bY: 104, bP: -6, rL: 0.2, aL: -60, yL: -0.5, fRx: 0.16, fRz: 0.36, fLx: -0.2, fLz: -0.3 });
// the idle glance: a look over one shoulder, then the other, while nothing is happening
A.glance = clip(2.3, [K(0.45, P({ hdY: 0.6, hdP: 0.06, cYaw: 0.12 }, A.STANCE)), K(1.15, P({ hdY: 0.62, hdP: 0.04, cYaw: 0.12 }, A.STANCE), 'linear'), K(1.6, P({ hdY: -0.35, cYaw: -0.06 }, A.STANCE)), K(2.3, A.STANCE)]);
// A hard landing (2026-10-05): the knees buckle, the free hand slaps the roof, the blade arm flung back for balance; held, then up.
A.STUMBLE = PD({ hy: -0.55, lean: 58, yaw: -10, cYaw: -6, hdP: 10, rR: 0.4, aR: 115, yR: -0.42, bY: 150, bP: 12, bR: 20, rL: 0.32, aL: -10, yL: -0.5, grip: 0, fRx: 0.2, fRz: 0.3, fLx: -0.22, fLz: -0.2, sq: 0.9 });
A.stumbleLand = clip(1.0, [K(0.06, A.STUMBLE, 'outQuad'), K(0.5, P({ hy: A.STUMBLE.hy - 0.04, lean: A.STUMBLE.lean + d2r(4) }, A.STUMBLE), 'inOutSine'), K(1.0, A.STANCE, 'inOutSine', 0.5)]);
A.KNEEL = PD({ hy: -0.46, lean: 38, hdP: 40, rR: 0.36, aR: 20, yR: -0.7, bY: 10, bP: -82, rL: 0.2, aL: -30, yL: -0.6, fRx: 0.14, fRz: 0.3, fLx: -0.14, fLz: -0.2, fLy: 0 });

A.slash1 = clip(0.46, [ // horizontal, right to left
  K(0.07, PD({ hy: -0.1, lean: 6, yaw: -38, cYaw: -26, hdP: 4, hdY: 30, rR: 0.3, aR: 92, yR: -0.22, bY: 152, bP: 12, bR: 80, rL: 0.26, aL: -30, yL: -0.35, grip: 0.3, fRx: 0.14, fRz: 0.22, fLx: -0.16, fLz: -0.2 }), 'outQuad'),
  K(0.125, PD({ hy: -0.12, hz: 0.1, yaw: 15, lean: 15, cYaw: 12, hdP: 6, hdY: 5, rR: 0.43, aR: -24, yR: -0.25, bY: -7, bP: 3, bR: 80, rL: 0.27, aL: -59, yL: -0.35, grip: 0.04, fRz: 0.34, fLx: -0.16, fLz: -0.2 }), 'snap', 1), // the contact: the blade at its fastest, across them (CS-207)
  K(0.14, PD({ hy: -0.12, hz: 0.12, lean: 16, yaw: 26, cYaw: 22, hdP: 6, rR: 0.56, aR: -30, yR: -0.26, bY: -84, bP: -2, bR: 80, rL: 0.3, aL: -70, yL: -0.35, grip: 0, fRx: 0.14, fRz: 0.36, fLx: -0.16, fLz: -0.2 }), 'outQuad', 0.5),
  K(0.25, PD({ hy: -0.13, hz: 0.14, lean: 14, yaw: 36, cYaw: 30, hdP: 6, rR: 0.46, aR: -70, yR: -0.3, bY: -134, bP: -6, bR: 80, rL: 0.3, aL: -90, yL: -0.35, fRx: 0.14, fRz: 0.36, fLx: -0.16, fLz: -0.2 }), 'outBackSoft'),
  K(0.46, A.STANCE, 'inOutSine', 0.5),
]);
A.slash2 = clip(0.46, [ // rising backhand, left-low to right-high
  K(0.06, PD({ hy: -0.14, lean: 18, yaw: 30, cYaw: 26, hdP: 8, rR: 0.36, aR: -64, yR: -0.55, bY: -140, bP: -30, bR: -60, rL: 0.3, aL: -80, yL: -0.4, fRx: 0.14, fRz: 0.3, fLx: -0.16, fLz: -0.2 }), 'outQuad'),
  K(0.117, PD({ hy: -0.07, hz: 0.09, yaw: -17, lean: 7, cYaw: -11, hdP: -2, rR: 0.45, aR: 41, yR: 0.06, bY: 12, bP: 35, bR: -60, rL: 0.29, aL: -45, yL: -0.32, fRz: 0.38, fLx: -0.16, fLz: -0.2 }), 'snap', 1), // the contact: the blade at its fastest, rising through them (CS-207)
  K(0.13, PD({ hy: -0.06, hz: 0.1, lean: 4, yaw: -24, cYaw: -18, hdP: -4, rR: 0.46, aR: 58, yR: 0.2, bY: 64, bP: 58, bR: -60, rL: 0.3, aL: -40, yL: -0.3, fRx: 0.14, fRz: 0.38, fLx: -0.16, fLz: -0.2 }), 'outQuad', 0.5),
  K(0.25, PD({ hy: -0.05, hz: 0.1, lean: 0, yaw: -30, cYaw: -24, hdP: -6, rR: 0.36, aR: 76, yR: 0.34, bY: 110, bP: 64, bR: -60, rL: 0.3, aL: -40, yL: -0.28, fRx: 0.14, fRz: 0.38, fLx: -0.16, fLz: -0.2 }), 'outBackSoft'),
  K(0.46, A.STANCE, 'inOutSine', 0.5),
]);
A.slash3 = clip(0.7, [ // overhead two-hander, the finisher
  K(0.11, PD({ hy: -0.04, lean: -12, yaw: -8, hdP: -10, rR: 0.1, aR: 0, yR: 0.42, bY: 180, bP: 40, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.14, fRz: 0.2, fLx: -0.16, fLz: -0.24, sq: 1.05 }), 'outQuad'),
  K(0.21, PD({ hy: -0.24, hz: 0.24, lean: 38, yaw: 0, hdP: 14, rR: 0.58, aR: 4, yR: -0.46, bY: 0, bP: -30, rL: 0.5, aL: -4, yL: -0.46, grip: 1, fRx: 0.14, fRz: 0.48, fLx: -0.16, fLz: -0.26, sq: 0.94 }), 'snap', 1),
  K(0.37, PD({ hy: -0.27, hz: 0.25, lean: 42, hdP: 16, rR: 0.56, aR: 4, yR: -0.58, bY: 0, bP: -52, rL: 0.5, aL: -4, yL: -0.58, grip: 1, fRx: 0.14, fRz: 0.48, fLx: -0.16, fLz: -0.26 }), 'outBackSoft'),
  K(0.7, A.STANCE, 'inOutSine', 0.5),
]);
// Charge level 3, beat by beat from the user's clip (Victor's Élimination Samouraï, dev/refs/victor, 2026-10-01; CS-155: "isn't
// nearly as visually impactful, cool or fun as victors"). Each beat has its own clip now (it borrowed the string's cuts before).
// The tracker lost Victor in the blur of the crouch and the air cuts, so those are posed by eye off the frames; the overhead's
// knee and arms are the tracked pose (2.25 s, --grip 0, 5.9° RMS).
// 1 THE LOW DRAW (0.3-1.2 s): flat to the roof, the front knee deep, the back leg long, the blade trailing low behind, the free
// hand reaching ahead; held still (the stillness the speed is read against), then the cut across and up, white hot.
A.ELIM_LOW = PD({ hy: -0.5, hz: 0.12, lean: 50, yaw: -34, cYaw: -22, hdP: -26, hdY: 22, rR: 0.4, aR: 150, yR: -0.5, bY: 176, bP: -16, bR: 80, rL: 0.46, aL: -14, yL: -0.31, grip: 0, fRx: 0.2, fRz: 0.62, fLx: -0.18, fLz: -0.66, fLy: 0.02, sq: 0.9 });
A.ELIM_DRAW = PD({ hy: -0.28, hz: 0.34, lean: 28, yaw: 34, cYaw: 26, hdP: -6, hdY: -10, rR: 0.41, aR: -44, yR: -0.1, bY: -72, bP: 16, bR: 80, rL: 0.42, aL: -104, yL: -0.36, grip: 0, fRx: 0.2, fRz: 0.66, fLx: -0.18, fLz: -0.44, fLy: 0.04, sq: 0.95 });
A.elimLow = clip(0.78, [
  K(0.05, A.ELIM_LOW, 'outQuad'),
  K(0.27, P({ hy: A.ELIM_LOW.hy - 0.03, lean: A.ELIM_LOW.lean + d2r(4) }, A.ELIM_LOW), 'inOutSine'), // held, coiled
  K(0.31, A.ELIM_DRAW, 'snap', 1),
  K(0.5, PD({ hy: -0.24, hz: 0.34, lean: 22, yaw: 44, cYaw: 32, hdP: -8, rR: 0.38, aR: -86, yR: 0.02, bY: -128, bP: 30, bR: 80, rL: 0.4, aL: -110, yL: -0.34, grip: 0, fRx: 0.2, fRz: 0.66, fLx: -0.18, fLz: -0.42, fLy: 0.04 }), 'outBackSoft'),
  K(0.78, A.STANCE, 'inOutSine', 0.5),
]);
A.elimLow.spin = true; // (the lint: the blade's 248° sweep from behind, through the front, is meant)
// 2 THE DIVE (1.5-1.7 s): above them, one hand, a cartwheel down: the body pitches head first, the free arm flung back, the legs
// trailing, the blade drawing a red crescent down through them
A.elimDown = clip(0.62, [
  K(0.04, PD({ hy: 0, lean: -18, yaw: -20, cYaw: -16, hdP: -6, rR: 0.3, aR: 64, yR: 0.42, bY: 164, bP: 52, bR: 0, rL: 0.4, aL: -40, yL: 0.0, grip: 0, fRx: 0.12, fRz: 0.24, fRy: 0.42, fLx: -0.12, fLz: -0.1, fLy: 0.26, sq: 1.06 }), 'outQuad'),
  K(0.1, PD({ hy: 0, hz: 0.2, lean: 64, yaw: 6, cYaw: 4, hdP: -30, rR: 0.42, aR: 16, yR: -0.35, bY: 8, bP: -72, bR: 0, rL: 0.46, aL: -158, yL: 0.14, grip: 0, fRx: 0.12, fRz: -0.34, fRy: 0.5, fLx: -0.12, fLz: -0.56, fLy: 0.7, sq: 0.9 }), 'snap', 1),
  K(0.3, PD({ hy: 0, hz: 0.2, lean: 58, yaw: 8, cYaw: 6, hdP: -24, rR: 0.41, aR: 18, yR: -0.39, bY: 6, bP: -78, rL: 0.46, aL: -150, yL: 0.1, grip: 0, fRx: 0.12, fRz: -0.3, fRy: 0.44, fLx: -0.12, fLz: -0.5, fLy: 0.6 }), 'outBackSoft'),
  K(0.62, A.AIR_DOWN, 'inOutSine'),
]);
// 3 THE RISING CRESCENT (1.8-2.0 s): from low behind the left hip, one hand, up through them to high right, the right knee driven up
A.elimRise = clip(0.6, [
  K(0.05, PD({ hy: -0.4, lean: 30, yaw: 42, cYaw: 30, hdP: 6, rR: 0.22, aR: -112, yR: -0.45, bY: -160, bP: -40, bR: -60, rL: 0.3, aL: -60, yL: -0.5, grip: 0.6, fRx: 0.18, fRz: 0.4, fLx: -0.18, fLz: -0.4, sq: 0.9 }), 'outQuad'),
  K(0.12, PD({ hy: 0.06, lean: -14, yaw: -32, cYaw: -24, hdP: -16, rR: 0.42, aR: 48, yR: 0.43, bY: 40, bP: 84, bR: -60, rL: 0.36, aL: -124, yL: -0.1, grip: 0, fRx: 0.16, fRz: 0.3, fRy: 0.46, fLx: -0.16, fLz: -0.04, fLy: 0.1, sq: 1.1 }), 'snap', 1),
  K(0.34, PD({ hy: 0.04, lean: -12, yaw: -34, cYaw: -26, hdP: -14, rR: 0.43, aR: 56, yR: 0.43, bY: 50, bP: 84, bR: -60, rL: 0.36, aL: -124, yL: -0.12, grip: 0, fRx: 0.16, fRz: 0.28, fRy: 0.4, fLx: -0.16, fLz: -0.04, fLy: 0.08 }), 'outBackSoft'),
  K(0.6, A.STANCE, 'inOutSine', 0.5),
]);
A.elimRise.spin = true; // (the lint: low behind the hip, through the front, to high right: 200°, meant)
// 4 THE OVERHEAD (2.25-2.85 s): the right knee raised high, both hands over the head, elbows out (tracked); HELD; then straight
// down into a deep lunge, the blade buried in the roof (2.9-3.4 s)
A.ELIM_OVER = PD({ eR: 86, eL: -104, kR: 36, kL: 30, hy: -0.12, lean: -8, roll: -8, yaw: -4, cYaw: -20, hdP: 12, rR: 0.09, aR: 22, yR: 0.46, bY: 180, bP: 50, rL: 0.07, aL: -30, yL: 0.42, grip: 1, fRx: 0.24, fRz: 0.16, fRy: 0.4, fLx: -0.16, fLz: -0.3, sq: 1.06 });
A.ELIM_SLAM = PD({ hy: -0.6, hz: 0.34, lean: 56, hdP: 22, rR: 0.35, aR: 0, yR: -0.39, bY: 0, bP: -66, rL: 0.35, aL: 0, yL: -0.39, grip: 1, fRx: 0.2, fRz: 0.66, fLx: -0.2, fLz: -0.48, fLy: 0.04, sq: 0.82 });
A.elimOver = clip(1.25, [
  K(0.08, A.ELIM_OVER, 'outQuad'),
  K(0.5, P({ hy: A.ELIM_OVER.hy - 0.03, lean: A.ELIM_OVER.lean - d2r(3), fRy: A.ELIM_OVER.fRy + 0.04 }, A.ELIM_OVER), 'inOutSine'), // held, straining, the knee still rising
  K(0.56, A.ELIM_SLAM, 'snap', 1),
  K(0.95, P({ hy: A.ELIM_SLAM.hy + 0.02 }, A.ELIM_SLAM), 'outBackSoft'),
  K(1.25, A.STANCE, 'inOutSine', 0.5),
]);
A.airSlash = clip(0.36, [
  K(0.05, PD({ lean: -4, yaw: -34, cYaw: -24, rR: 0.3, aR: 94, yR: -0.1, bY: 150, bP: 20, bR: 80, rL: 0.26, aL: -40, yL: -0.3, fRx: 0.12, fRz: 0.14, fRy: 0.3, fLx: -0.12, fLz: -0.08, fLy: 0.18 }), 'outQuad'),
  K(0.12, PD({ lean: 18, yaw: 26, cYaw: 20, rR: 0.54, aR: -30, yR: -0.24, bY: -86, bP: -10, bR: 80, rL: 0.3, aL: -70, yL: -0.3, fRx: 0.12, fRz: 0.18, fRy: 0.26, fLx: -0.12, fLz: -0.1, fLy: 0.18 }), 'snap', 1),
  K(0.22, PD({ lean: 16, yaw: 34, cYaw: 26, rR: 0.44, aR: -70, yR: -0.28, bY: -130, bP: -12, bR: 80, rL: 0.3, aL: -80, yL: -0.3, fRx: 0.12, fRz: 0.1, fRy: 0.12, fLx: -0.12, fLz: -0.12, fLy: 0.14 }), 'outBackSoft'),
  K(0.36, A.AIR_DOWN),
]);
// ── the ground string, cuts 3 to 5 (combo pass 1, 2026-09-25) ──────────────
// 3 THE THRUST: chambered at the right hip, point forward; then everything in a line behind it.
A.thrust = clip(0.5, [
  K(0.07, PD({ hy: -0.14, hz: -0.08, lean: 2, yaw: -40, cYaw: -24, hdP: 4, hdY: 30, rR: 0.2, aR: 70, yR: -0.3, bY: 0, bP: 4, rL: 0.3, aL: -40, yL: -0.3, grip: 0.4, fRx: 0.14, fRz: 0.26, fLx: -0.16, fLz: -0.26, sq: 1.04 }), 'outQuad'),
  K(0.108, PD({ hy: -0.23, hz: 0.25, yaw: -6, lean: 21, cYaw: -2, hdP: 6, hdY: 10, rR: 0.45, aR: 15, yR: -0.19, bP: 3, rL: 0.23, aL: -86, yL: -0.3, grip: 0.15, fRz: 0.53, fLx: -0.16, fLz: -0.42, sq: 0.97 }), 'snap', 1), // the contact: the point at its fastest, driving on (CS-207)
  K(0.13, PD({ hy: -0.26, hz: 0.4, lean: 30, yaw: 10, cYaw: 12, hdP: 8, hdY: -6, rR: 0.74, aR: 4, yR: -0.1, bY: 0, bP: 0, rL: 0.3, aL: -120, yL: -0.3, grip: 0, fRx: 0.14, fRz: 0.64, fLx: -0.16, fLz: -0.48, sq: 0.94 }), 'outQuad'),
  K(0.3, PD({ hy: -0.27, hz: 0.38, lean: 28, yaw: 8, cYaw: 10, hdP: 8, rR: 0.7, aR: 6, yR: -0.14, bY: 0, bP: -4, rL: 0.3, aL: -110, yL: -0.32, grip: 0, fRx: 0.14, fRz: 0.62, fLx: -0.16, fLz: -0.46 }), 'outBackSoft'),
  K(0.5, A.STANCE, 'inOutSine', 0.5),
]);
// 4 THE WHEEL: wound up, then the arm flung out and the whole body turns once (the turn is the entity's yaw, player.js)
A.wheel = clip(0.56, [
  K(0.06, PD({ hy: -0.16, lean: 10, yaw: -60, cYaw: -40, hdP: 4, hdY: 40, rR: 0.34, aR: 110, yR: -0.2, bY: 150, bP: 6, bR: 80, rL: 0.26, aL: -20, yL: -0.3, grip: 0, fRx: 0.18, fRz: 0.2, fLx: -0.18, fLz: -0.2, sq: 1.04 }), 'outQuad'),
  K(0.108, PD({ hy: -0.23, yaw: -7, lean: 15, cYaw: 3, hdP: 6, hdY: 6, rR: 0.57, aR: 45, yR: -0.17, bY: 89, bP: 3, bR: 80, rL: 0.28, aL: -64, yL: -0.3, fRx: 0.22, fRz: 0.25, fLx: -0.22, fLz: -0.26, sq: 0.96 }), 'snap', 1), // the contact: the arm flung out at its fastest (CS-207)
  K(0.12, PD({ hy: -0.24, lean: 16, yaw: 0, cYaw: 10, hdP: 6, rR: 0.66, aR: 40, yR: -0.16, bY: 64, bP: 2, bR: 80, rL: 0.3, aL: -70, yL: -0.3, grip: 0, fRx: 0.22, fRz: 0.26, fLx: -0.22, fLz: -0.26, sq: 0.95 }), 'outQuad', 0.5),
  K(0.3, PD({ hy: -0.24, lean: 16, yaw: 4, cYaw: 12, hdP: 6, rR: 0.66, aR: 40, yR: -0.18, bY: 64, bP: 0, bR: 80, rL: 0.3, aL: -70, yL: -0.3, grip: 0, fRx: 0.22, fRz: 0.26, fLx: -0.22, fLz: -0.26 }), 'linear'),
  K(0.56, A.STANCE, 'inOutSine', 0.5),
]);
// 5 THE FALL (finisher): a crouch, a hop with the blade raised back over the head, then down into the ground ahead
A.fallCut = clip(0.85, [
  K(0.1, PD({ hy: -0.3, lean: -4, hdP: -8, rR: 0.1, aR: 0, yR: 0.42, bY: 180, bP: 50, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.16, fRz: 0.16, fLx: -0.16, fLz: -0.16, sq: 0.9 }), 'outQuad'),
  K(0.2, PD({ hy: -0.02, lean: -12, hdP: -10, rR: 0.08, aR: 0, yR: 0.5, bY: 180, bP: 36, rL: 0.08, aL: 0, yL: 0.48, grip: 1, fRx: 0.14, fRz: 0.18, fRy: 0.2, fLx: -0.14, fLz: -0.12, fLy: 0.3, sq: 1.08 }), 'outQuad'),
  K(0.271, PD({ hy: -0.39, hz: 0.27, lean: 39, hdP: 13, rR: 0.51, aR: 0, yR: -0.4, bP: 8, rL: 0.44, aL: 0, yL: -0.41, grip: 1, fRx: 0.18, fRz: 0.46, fRy: 0.02, fLx: -0.18, fLz: -0.37, fLy: 0.04, sq: 0.89 }), 'snap', 1), // the contact: the blade at its fastest, coming down (CS-207)
  K(0.29, PD({ hy: -0.44, hz: 0.3, lean: 46, hdP: 18, rR: 0.6, aR: 0, yR: -0.6, bY: 0, bP: -56, rL: 0.52, aL: 0, yL: -0.6, grip: 1, fRx: 0.18, fRz: 0.5, fLx: -0.18, fLz: -0.4, sq: 0.86 }), 'outQuad'),
  K(0.55, PD({ hy: -0.42, hz: 0.28, lean: 42, hdP: 16, rR: 0.58, aR: 0, yR: -0.58, bY: 0, bP: -58, rL: 0.5, aL: 0, yL: -0.58, grip: 1, fRx: 0.18, fRz: 0.5, fLx: -0.18, fLz: -0.4 }), 'outBackSoft'),
  K(0.85, A.STANCE, 'inOutSine', 0.5),
]);
// THE RISING CUT (the launcher): low, the blade trailing behind; then up onto the toes, the blade overhead
A.riseCut = clip(0.55, [
  K(0.06, PD({ hy: -0.34, lean: 26, yaw: 24, cYaw: 16, hdP: 10, rR: 0.34, aR: -30, yR: -0.62, bY: -150, bP: -40, bR: -60, rL: 0.3, aL: -30, yL: -0.6, grip: 0.6, fRx: 0.18, fRz: 0.36, fLx: -0.18, fLz: -0.3, sq: 0.9 }), 'outQuad'),
  K(0.117, PD({ hy: -0.01, yaw: -7, lean: -6, cYaw: -9, hdP: -11, rR: 0.29, aR: 13, yR: 0.38, bY: -31, bP: 49, bR: -60, aL: -39, yL: 0.09, grip: 0.51, fRx: 0.16, fRz: 0.21, fRy: 0.11, fLx: -0.16, fLz: -0.21, sq: 1.08 }), 'snap', 1), // the contact: the blade at its fastest, rising through them (CS-207)
  K(0.13, PD({ hy: 0.02, lean: -10, yaw: -10, cYaw: -12, hdP: -14, rR: 0.3, aR: 20, yR: 0.55, bY: 10, bP: 80, bR: -60, rL: 0.3, aL: -40, yL: 0.2, grip: 0.5, fRx: 0.16, fRz: 0.2, fRy: 0.12, fLx: -0.16, fLz: -0.2, sq: 1.1 }), 'outQuad', 0.5),
  K(0.32, PD({ hy: -0.02, lean: -8, yaw: -10, cYaw: -12, hdP: -12, rR: 0.3, aR: 20, yR: 0.5, bY: 10, bP: 82, bR: -60, rL: 0.3, aL: -40, yL: 0.18, grip: 0.5, fRx: 0.16, fRz: 0.2, fLx: -0.16, fLz: -0.2 }), 'outBackSoft'),
  K(0.55, A.STANCE, 'inOutSine', 0.5),
]);
// the second air cut: a rising backhand, so the air string alternates like the ground one
// the wheel's kick: the last blow up there, a front kick off the spin that sends them away
A.wheelKick = clip(0.5, [
  K(0.05, PD({ hy: 0, lean: -24, hdP: 12, rR: 0.4, aR: 110, yR: -0.2, bY: 150, bP: -10, rL: 0.3, aL: -80, yL: -0.1, fRx: 0.06, fRz: 0.82, fRy: 0.78, fLx: -0.12, fLz: -0.18, fLy: 0.12 }), 'snap'),
  K(0.2, PD({ hy: 0, lean: -20, hdP: 10, rR: 0.4, aR: 110, yR: -0.2, bY: 150, bP: -10, rL: 0.3, aL: -80, yL: -0.1, fRx: 0.06, fRz: 0.78, fRy: 0.72, fLx: -0.12, fLz: -0.18, fLy: 0.12 }), 'linear'),
  K(0.5, A.AIR_DOWN),
]);
// ── the air string, pass 3 (2026-09-28): four shapes, the body upright, the legs tucked (no tumbling) ──
const AIRF = { fRx: 0.12, fRz: 0.16, fRy: 0.3, fLx: -0.12, fLz: -0.1, fLy: 0.2 }; // the legs, tucked, in the air
// 1 THE RISING CUT: from low behind the left hip, up and out to high right
A.airRise = clip(0.4, [
  K(0.05, PD({ lean: 8, yaw: -34, cYaw: -22, hdP: 6, rR: 0.3, aR: -56, yR: -0.52, bY: -130, bP: -38, rL: 0.26, aL: -50, yL: -0.45, grip: 0.8, ...AIRF }), 'outQuad'),
  K(0.1, PD({ yaw: 8, lean: -4, cYaw: 7, hdP: -3, rR: 0.38, aR: 32, yR: -0.04, bY: -38, bP: 8, rL: 0.28, aL: -35, yL: -0.27, grip: 0.19, ...AIRF }), 'snap', 1), // the contact: the blade at its fastest, through them (CS-207)
  K(0.12, PD({ lean: -8, yaw: 22, cYaw: 18, hdP: -8, rR: 0.56, aR: 46, yR: 0.22, bY: 60, bP: 56, rL: 0.3, aL: -30, yL: -0.2, grip: 0, ...AIRF }), 'outQuad', 0.5),
  K(0.24, PD({ lean: -10, yaw: 28, cYaw: 22, hdP: -10, rR: 0.5, aR: 76, yR: 0.34, bY: 92, bP: 68, rL: 0.3, aL: -40, yL: -0.25, grip: 0, ...AIRF }), 'outBackSoft'),
  K(0.4, A.AIR_UP, 'inOutSine'),
]);
// 2 THE TURN: chambered at the left hip, then the arm flung flat and the whole body turns once (the turn is the yaw)
A.airTurn = clip(0.46, [
  K(0.05, PD({ lean: 10, yaw: -42, cYaw: -26, hdP: 4, rR: 0.24, aR: -74, yR: -0.3, bY: -164, bP: 0, bR: 80, rL: 0.24, aL: -60, yL: -0.3, grip: 0.9, ...AIRF }), 'outQuad'),
  K(0.075, PD({ yaw: -11, lean: 12, cYaw: -8, hdP: 5, rR: 0.35, aR: -32, yR: -0.28, bY: -156, bR: 80, rL: 0.25, aL: -71, yL: -0.3, grip: 0.52, ...AIRF }), 'outQuad', 1), // the hips turn first and drag the blade back: its own key, the last of the wind-up (it doubled back mid-stretch; CS-207)
  K(0.1, PD({ lean: 14, yaw: 24, cYaw: 20, hdP: 6, rR: 0.62, aR: 70, yR: -0.22, bY: 92, bP: -4, bR: 80, rL: 0.3, aL: -90, yL: -0.3, grip: 0, ...AIRF }), 'snap', 0.5),
  K(0.3, PD({ lean: 14, yaw: 30, cYaw: 24, hdP: 6, rR: 0.6, aR: 80, yR: -0.24, bY: 100, bP: -6, bR: 80, rL: 0.3, aL: -90, yL: -0.3, grip: 0, ...AIRF }), 'linear'),
  K(0.46, A.AIR_UP, 'inOutSine'),
]);
// 3 THE SPLIT: both hands over the head, blade laid back, then straight down through them
A.airSplit = clip(0.44, [
  K(0.08, PD({ lean: -14, hdP: -10, rR: 0.1, aR: 0, yR: 0.44, bY: 180, bP: 42, rL: 0.1, aL: 0, yL: 0.42, grip: 1, ...AIRF, fRz: 0.2, fLz: -0.18 }), 'outQuad'),
  K(0.15, PD({ hz: 0.2, lean: 32, hdP: 14, rR: 0.58, aR: 4, yR: -0.42, bY: 0, bP: -40, rL: 0.5, aL: -4, yL: -0.42, grip: 1, ...AIRF, fRy: 0.36, fLy: 0.3, sq: 0.94 }), 'snap', 1),
  K(0.28, PD({ hz: 0.22, lean: 36, hdP: 16, rR: 0.56, aR: 4, yR: -0.52, bY: 0, bP: -58, rL: 0.5, aL: -4, yL: -0.52, grip: 1, ...AIRF, fRy: 0.36, fLy: 0.3 }), 'outBackSoft'),
  K(0.44, A.AIR_DOWN, 'inOutSine'),
]);
// 4 THE SEND-OFF: chambered at the right hip, then the point driven through them (the flip back is the entity's)
A.airSend = clip(0.5, [
  K(0.07, PD({ hz: -0.1, lean: 0, yaw: -40, cYaw: -24, hdP: 4, hdY: 30, rR: 0.2, aR: 70, yR: -0.3, bY: 0, bP: 4, rL: 0.3, aL: -40, yL: -0.3, grip: 0.4, ...AIRF }), 'outQuad'),
  K(0.108, PD({ hz: 0.22, yaw: -6, lean: 17, cYaw: -2, hdP: 6, hdY: 10, rR: 0.46, aR: 14, yR: -0.2, bP: 3, rL: 0.23, aL: -86, yL: -0.3, grip: 0.15, fRx: 0.12, fRz: -0.1, fRy: 0.23, fLx: -0.12, fLz: -0.28, fLy: 0.13, sq: 0.96 }), 'snap', 1), // the contact: the point at its fastest, driving on (CS-207)
  K(0.13, PD({ hz: 0.36, lean: 26, yaw: 10, cYaw: 12, hdP: 8, hdY: -6, rR: 0.76, aR: 4, yR: -0.12, bY: 0, bP: 0, rL: 0.3, aL: -120, yL: -0.3, grip: 0, fRx: 0.12, fRz: -0.2, fRy: 0.2, fLx: -0.12, fLz: -0.36, fLy: 0.1, sq: 0.94 }), 'outQuad'),
  K(0.3, PD({ hz: 0.34, lean: 24, yaw: 8, cYaw: 10, hdP: 8, rR: 0.72, aR: 6, yR: -0.16, bY: 0, bP: -4, rL: 0.3, aL: -110, yL: -0.32, grip: 0, fRx: 0.12, fRz: -0.2, fRy: 0.2, fLx: -0.12, fLz: -0.36, fLy: 0.1 }), 'outBackSoft'),
  K(0.5, A.AIR_UP, 'inOutSine'),
]);
A.airSlash2 = clip(0.36, [
  K(0.05, PD({ lean: 4, yaw: 30, cYaw: 24, rR: 0.34, aR: -60, yR: -0.3, bY: -140, bP: -20, bR: -60, rL: 0.3, aL: -70, yL: -0.3, fRx: 0.12, fRz: 0.14, fRy: 0.3, fLx: -0.12, fLz: -0.08, fLy: 0.18 }), 'outQuad'),
  K(0.12, PD({ lean: 14, yaw: -30, cYaw: -22, rR: 0.5, aR: 60, yR: 0.2, bY: 70, bP: 50, bR: -60, rL: 0.3, aL: -40, yL: -0.3, fRx: 0.12, fRz: 0.18, fRy: 0.26, fLx: -0.12, fLz: -0.1, fLy: 0.18 }), 'snap', 1),
  K(0.22, PD({ lean: 12, yaw: -34, cYaw: -26, rR: 0.46, aR: 70, yR: 0.3, bY: 100, bP: 60, bR: -60, rL: 0.3, aL: -40, yL: -0.3, fRx: 0.12, fRz: 0.14, fRy: 0.2, fLx: -0.12, fLz: -0.1, fLy: 0.16 }), 'outBackSoft'),
  K(0.36, A.AIR_DOWN),
]);
A.plunge = clip(0.3, [
  K(0.09, PD({ lean: -10, hdP: -10, rR: 0.1, aR: 0, yR: 0.42, bY: 0, bP: -80, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.12, fRz: 0.1, fRy: 0.36, fLx: -0.12, fLz: -0.05, fLy: 0.3 }), 'outQuad'),
  K(0.12, PD({ lean: -10, hdP: -10, rR: 0.1, aR: 0, yR: 0.42, bY: 0, bP: -80, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.12, fRz: 0.1, fRy: 0.36, fLx: -0.12, fLz: -0.05, fLy: 0.3 }), 'linear'), // held over her head, then driven down (the films' before; the wind-up was faster than the drive, CS-207)
  K(0.15, PD({ lean: 10, hdP: 8, rR: 0.25, aR: 0, yR: -0.16, bP: -82, rL: 0.25, aL: 0, yL: -0.18, grip: 1, fRx: 0.12, fRz: 0.12, fRy: 0.34, fLx: -0.12, fLz: -0.06, fLy: 0.28 }), 'snap', 1), // the contact: the drive at its fastest
  K(0.16, PD({ lean: 14, hdP: 14, rR: 0.3, aR: 0, yR: -0.35, bY: 0, bP: -84, rL: 0.3, aL: 0, yL: -0.35, grip: 1, fRx: 0.12, fRz: 0.12, fRy: 0.34, fLx: -0.12, fLz: -0.06, fLy: 0.28 }), 'outQuad'),
  K(0.3, PD({ lean: 14, hdP: 14, rR: 0.3, aR: 0, yR: -0.35, bY: 0, bP: -84, rL: 0.3, aL: 0, yL: -0.35, grip: 1, fRx: 0.12, fRz: 0.12, fRy: 0.34, fLx: -0.12, fLz: -0.06, fLy: 0.28 })),
]);
A.plungeLand = clip(0.5, [
  K(0.04, PD({ hy: -0.46, lean: 36, hdP: 16, rR: 0.36, aR: 0, yR: -0.78, bY: 0, bP: -86, rL: 0.36, aL: 0, yL: -0.78, grip: 1, fRx: 0.18, fRz: 0.28, fLx: -0.18, fLz: -0.24, sq: 0.84 }), 'outQuad'),
  K(0.22, PD({ hy: -0.4, lean: 32, hdP: 20, rR: 0.36, aR: 0, yR: -0.74, bY: 0, bP: -84, rL: 0.36, aL: 0, yL: -0.74, grip: 1, fRx: 0.18, fRz: 0.28, fLx: -0.18, fLz: -0.24 }), 'outCubic'),
  K(0.5, A.STANCE, 'inOutSine', 0.5),
]);
A.iaiRelease = clip(0.9, [
  K(0.05, PD({ hy: -0.22, hz: 0.2, lean: 30, yaw: 26, cYaw: 12, hdP: 10, rR: 0.6, aR: 60, yR: -0.3, bY: 86, bP: -2, bR: 80, rL: 0.2, aL: -60, yL: -0.5, fRx: 0.16, fRz: 0.4, fLx: -0.2, fLz: -0.32 }), 'snap', 1),
  K(0.15, A.ZANSHIN, 'outBackSoft'),
  K(0.52, P({ hy: A.ZANSHIN.hy + 0.01 }, A.ZANSHIN), 'linear'),
  K(0.9, A.STANCE, 'inOutSine', 0.5),
]);

// Parries: the first key lands in ~35ms — the answer must look instantaneous.
const parryClip = (strike, recoil, back = A.STANCE, dur = 0.38) => clip(dur, [K(0.035, strike, 'snap', 0.5), K(0.13, recoil, 'outCubic'), K(dur, back)]);
A.parryMid = parryClip(
  PD({ hy: -0.1, hz: -0.06, lean: -6, yaw: -8, hdP: 2, rR: 0.32, aR: 16, yR: -0.2, bY: 22, bP: 80, bR: 0, rL: 0.3, aL: -6, yL: -0.24, grip: 0.8, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }),
  PD({ hy: -0.12, hz: -0.1, lean: -10, yaw: -12, hdP: 0, rR: 0.3, aR: 20, yR: -0.2, bY: 30, bP: 74, rL: 0.28, aL: -6, yL: -0.24, grip: 0.8, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }));
A.parryHigh = parryClip(
  PD({ hy: -0.12, hz: -0.04, lean: -4, hdP: -14, rR: 0.2, aR: 22, yR: 0.26, bY: -76, bP: 12, rL: 0.22, aL: -30, yL: 0.24, grip: 0.4, fRx: 0.15, fRz: 0.18, fLx: -0.17, fLz: -0.2 }),
  PD({ hy: -0.16, hz: -0.07, lean: -6, hdP: -12, rR: 0.2, aR: 24, yR: 0.22, bY: -70, bP: 16, rL: 0.22, aL: -30, yL: 0.2, grip: 0.4, fRx: 0.15, fRz: 0.18, fLx: -0.17, fLz: -0.2 }));
A.parryLow = parryClip(
  PD({ hy: -0.2, hz: -0.04, lean: 16, hdP: 14, rR: 0.42, aR: 10, yR: -0.52, bY: -12, bP: -58, rL: 0.34, aL: -10, yL: -0.52, grip: 0.7, fRx: 0.16, fRz: 0.26, fLx: -0.18, fLz: -0.2 }),
  PD({ hy: -0.22, hz: -0.07, lean: 12, hdP: 12, rR: 0.4, aR: 14, yR: -0.5, bY: -20, bP: -52, rL: 0.32, aL: -10, yL: -0.5, grip: 0.7, fRx: 0.16, fRz: 0.26, fLx: -0.18, fLz: -0.2 }));
A.parryHeavy = clip(0.8, [ // brace, get driven back, strain, then shove it off
  K(0.04, PD({ hy: -0.2, hz: -0.08, lean: 16, yaw: -6, hdP: 16, rR: 0.34, aR: 10, yR: -0.12, bY: -58, bP: 32, rL: 0.3, aL: -16, yL: -0.14, grip: 1, fRx: 0.2, fRz: 0.28, fLx: -0.22, fLz: -0.36, sq: 0.92 }), 'snap', 0.4),
  K(0.3, PD({ hy: -0.24, hz: -0.1, lean: 22, yaw: -8, hdP: 22, rR: 0.3, aR: 12, yR: -0.1, bY: -56, bP: 30, rL: 0.28, aL: -16, yL: -0.12, grip: 1, fRx: 0.22, fRz: 0.3, fLx: -0.24, fLz: -0.38, sq: 0.95 }), 'linear'),
  K(0.43, PD({ hy: -0.1, hz: 0.12, lean: 28, yaw: 10, hdP: 8, rR: 0.54, aR: 6, yR: 0, bY: -30, bP: 46, rL: 0.46, aL: -6, yL: 0, grip: 1, fRx: 0.2, fRz: 0.34, fLx: -0.22, fLz: -0.3 }), 'snap', 1),
  K(0.8, A.STANCE),
]);
// Each height has a forehand and its mirror (the backhand), so quick answers
// flick the blade side to side. The same clip plays whole-body when planted
// and as an upper-body overlay when moving — one parry, whatever the legs do.
const MIRRORED = ['yaw', 'roll', 'cYaw', 'hdY', 'aR', 'bY', 'bR', 'aL', 'lY'];
const mirrorPose = (p) => { const q = copyPose(p); for (const c of MIRRORED) q[c] = -p[c]; return q; };
const mirrorParry = (c) => ({ ...c, keys: c.keys.map((k, i) => (i < c.keys.length - 1 ? { ...k, p: mirrorPose(k.p) } : k)) });
A.parryMids = [A.parryMid, mirrorParry(A.parryMid)];
A.parryHighs = [A.parryHigh, mirrorParry(A.parryHigh)];
A.parryLows = [A.parryLow, mirrorParry(A.parryLow)];
// ── the wider parry library (stylised, 2D-anime logic: poses first, the in-betweens are one frame) ──
// Light: a rising flick, a backhand cross, and a calm tip-down guard (effort hidden: mastery).
A.parryRise = parryClip(
  PD({ hy: -0.08, lean: -4, yaw: -14, cYaw: -6, hdP: -4, rR: 0.36, aR: 32, yR: -0.1, bY: 40, bP: 55, rL: 0.26, aL: -20, yL: -0.3, grip: 0.3, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }),
  PD({ hy: -0.1, hz: -0.06, lean: -8, yaw: -18, cYaw: -8, hdP: -6, rR: 0.36, aR: 36, yR: 0.04, bY: 52, bP: 66, rL: 0.26, aL: -24, yL: -0.3, grip: 0.3, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }));
A.parryCross = parryClip(
  PD({ hy: -0.1, lean: 4, yaw: 16, cYaw: 10, hdP: 2, rR: 0.3, aR: -22, yR: -0.18, bY: -40, bP: 60, rL: 0.26, aL: -30, yL: -0.26, grip: 0.6, fRx: 0.16, fRz: 0.16, fLx: -0.16, fLz: -0.22 }),
  PD({ hy: -0.12, hz: -0.06, lean: 0, yaw: 20, cYaw: 12, hdP: 0, rR: 0.3, aR: -28, yR: -0.2, bY: -52, bP: 50, rL: 0.26, aL: -30, yL: -0.26, grip: 0.6, fRx: 0.16, fRz: 0.16, fLx: -0.16, fLz: -0.22 }));
A.parryHang = parryClip(
  PD({ hy: -0.05, lean: 3, yaw: -4, hdP: 4, rR: 0.3, aR: 6, yR: -0.1, bY: 4, bP: -78, rL: 0.26, aL: -4, yL: -0.12, grip: 0.9, fRx: 0.14, fRz: 0.14, fLx: -0.14, fLz: -0.16 }),
  PD({ hy: -0.06, hz: -0.04, lean: 1, yaw: -6, hdP: 3, rR: 0.3, aR: 8, yR: -0.08, bY: 8, bP: -72, rL: 0.26, aL: -4, yL: -0.1, grip: 0.9, fRx: 0.14, fRz: 0.14, fLx: -0.14, fLz: -0.16 }));
A.parryMids.push(A.parryRise, mirrorParry(A.parryRise), A.parryCross, A.parryHang);
A.parryLows.push(A.parryHang);
// Medium: a two-handed bind that knocks the other blade aside, and a low cross-body cut-off.
A.parryBind = parryClip(
  PD({ hy: -0.16, hz: -0.08, lean: 6, yaw: -22, cYaw: -10, hdP: 6, rR: 0.34, aR: 14, yR: -0.2, bY: -30, bP: 62, rL: 0.3, aL: -6, yL: -0.22, grip: 1, fRx: 0.2, fRz: 0.28, fLx: -0.22, fLz: -0.34 }),
  PD({ hy: -0.14, hz: -0.14, lean: 2, yaw: 12, cYaw: 8, hdP: 4, rR: 0.42, aR: 52, yR: -0.22, bY: 44, bP: 28, rL: 0.34, aL: 20, yL: -0.24, grip: 0.9, fRx: 0.2, fRz: 0.28, fLx: -0.22, fLz: -0.34 }), A.STANCE, 0.5);
A.parryCut = parryClip(
  PD({ hy: -0.22, hz: -0.06, lean: 18, yaw: -10, hdP: 14, rR: 0.38, aR: 20, yR: -0.42, bY: -50, bP: -20, rL: 0.32, aL: 6, yL: -0.42, grip: 1, fRx: 0.2, fRz: 0.3, fLx: -0.22, fLz: -0.34 }),
  PD({ hy: -0.2, hz: -0.1, lean: 14, yaw: 8, hdP: 10, rR: 0.44, aR: 56, yR: -0.36, bY: 40, bP: -8, rL: 0.34, aL: 20, yL: -0.4, grip: 0.9, fRx: 0.2, fRz: 0.3, fLx: -0.22, fLz: -0.34 }), A.STANCE, 0.5);
A.parryMediums = [A.parryBind, mirrorParry(A.parryBind), A.parryCut, mirrorParry(A.parryCut)];
// Heavy: three answers to the same weight. Braced and driven back (parryHeavy), a roof that
// lets it slide off overhead, and a guide that drives it into the ground beside you.
A.parryRoof = clip(0.8, [
  K(0.04, PD({ hy: -0.3, hz: -0.06, lean: 20, yaw: -10, hdP: 20, rR: 0.28, aR: 18, yR: 0.22, bY: -70, bP: 20, bR: -30, rL: 0.24, aL: 8, yL: 0.2, grip: 1, fRx: 0.24, fRz: 0.3, fLx: -0.26, fLz: -0.38, sq: 0.9 }), 'snap', 0.4),
  K(0.3, PD({ hy: -0.34, hz: -0.08, lean: 24, yaw: 6, hdP: 24, rR: 0.28, aR: 26, yR: 0.16, bY: -54, bP: 14, bR: -30, rL: 0.24, aL: 14, yL: 0.14, grip: 1, fRx: 0.24, fRz: 0.3, fLx: -0.26, fLz: -0.38, sq: 0.94 }), 'linear'),
  K(0.43, PD({ hy: -0.18, hz: 0.1, lean: 26, yaw: 24, cYaw: 10, hdP: 8, rR: 0.56, aR: 72, yR: -0.44, bY: 120, bP: -30, rL: 0.3, aL: -30, yL: -0.4, grip: 0.4, fRx: 0.22, fRz: 0.34, fLx: -0.24, fLz: -0.32 }), 'snap', 1),
  K(0.8, A.STANCE),
]);
A.parryGround = clip(0.8, [
  K(0.04, PD({ hy: -0.3, hz: 0.02, lean: 26, yaw: 14, cYaw: 8, hdP: 18, rR: 0.36, aR: 10, yR: -0.45, bY: -40, bP: -45, rL: 0.3, aL: 4, yL: -0.45, grip: 1, fRx: 0.3, fRz: 0.18, fLx: -0.12, fLz: -0.36, sq: 0.9 }), 'snap', 0.4),
  K(0.3, PD({ hy: -0.34, hz: 0.02, lean: 30, yaw: 18, cYaw: 10, hdP: 22, rR: 0.38, aR: 6, yR: -0.52, bY: -46, bP: -55, rL: 0.3, aL: 0, yL: -0.52, grip: 1, fRx: 0.3, fRz: 0.18, fLx: -0.12, fLz: -0.36, sq: 0.94 }), 'linear'),
  K(0.43, PD({ hy: -0.12, hz: 0.1, lean: 10, yaw: -20, cYaw: -10, hdP: 0, rR: 0.5, aR: 44, yR: -0.02, bY: 34, bP: 44, rL: 0.3, aL: -20, yL: -0.3, grip: 0.4, fRx: 0.24, fRz: 0.3, fLx: -0.2, fLz: -0.3 }), 'snap', 1),
  K(0.8, A.STANCE),
]);
// Bullets: a flick of the wrist, nothing else (the defender barely moves; the bullet pays).
A.parryFlick = clip(0.26, [
  K(0.03, PD({ rR: 0.42, aR: 42, yR: -0.14, bY: 62, bP: 70, rL: 0.3, aL: -10, yL: -0.4, grip: 0 }), 'snap', 0.5),
  K(0.1, PD({ rR: 0.42, aR: 50, yR: -0.18, bY: 84, bP: 48, rL: 0.3, aL: -10, yL: -0.4, grip: 0 }), 'outCubic'),
  K(0.26, PD({ rR: 0.34, aR: 28, yR: -0.46, bY: 12, bP: 26, grip: 0.55 })),
]);
A.parryFlicks = [A.parryFlick, mirrorParry(A.parryFlick)];
// Fireballs and shells: raised, then one cut straight through.
A.parryCleave = clip(0.45, [
  K(0.03, PD({ hy: -0.06, lean: -4, hdP: -8, rR: 0.2, aR: 20, yR: 0.22, bY: 20, bP: 72, rL: 0.2, aL: 10, yL: 0.18, grip: 0.8, fRx: 0.15, fRz: 0.2, fLx: -0.17, fLz: -0.2 }), 'snap', 0.5),
  K(0.07, PD({ hy: -0.18, hz: 0.08, lean: 22, hdP: 12, rR: 0.5, aR: 12, yR: -0.52, bY: -12, bP: -58, rL: 0.4, aL: 4, yL: -0.5, grip: 0.8, fRx: 0.16, fRz: 0.32, fLx: -0.18, fLz: -0.28 }), 'snap', 1),
  K(0.2, PD({ hy: -0.2, hz: 0.08, lean: 24, hdP: 14, rR: 0.5, aR: 14, yR: -0.56, bY: -14, bP: -62, rL: 0.4, aL: 4, yL: -0.54, grip: 0.8, fRx: 0.16, fRz: 0.32, fLx: -0.18, fLz: -0.28 }), 'outCubic'),
  K(0.45, A.STANCE),
]);
// Lightning: the blade raised to take it, then flung down and away as it grounds out.
A.parryBolt = clip(0.62, [
  K(0.03, PD({ hy: -0.12, lean: -6, hdP: -30, rR: 0.12, aR: 0, yR: 0.46, bY: 0, bP: 88, rL: 0.12, aL: 0, yL: 0.42, grip: 1, fRx: 0.18, fRz: 0.2, fLx: -0.2, fLz: -0.24 }), 'snap', 0.5),
  K(0.26, PD({ hy: -0.18, lean: -4, hdP: -26, rR: 0.12, aR: 0, yR: 0.42, bY: 0, bP: 86, rL: 0.12, aL: 0, yL: 0.38, grip: 1, fRx: 0.2, fRz: 0.2, fLx: -0.22, fLz: -0.24, sq: 0.96 }), 'linear'),
  K(0.36, PD({ hy: -0.2, hz: 0.06, lean: 20, yaw: 20, hdP: 10, rR: 0.56, aR: 80, yR: -0.4, bY: 110, bP: -40, rL: 0.3, aL: -30, yL: -0.4, grip: 0.3, fRx: 0.2, fRz: 0.3, fLx: -0.22, fLz: -0.3 }), 'snap', 1),
  K(0.62, A.STANCE),
]);
// Ground waves: raised, then driven down into the earth ahead so the wave splits on it.
A.parryWave = clip(0.5, [
  K(0.03, PD({ hy: -0.06, lean: -6, hdP: -6, rR: 0.2, aR: 10, yR: 0.2, bY: 0, bP: 80, rL: 0.2, aL: 6, yL: 0.16, grip: 1, fRx: 0.16, fRz: 0.2, fLx: -0.18, fLz: -0.22 }), 'snap', 0.5),
  K(0.07, PD({ hy: -0.32, hz: 0.12, lean: 32, hdP: 20, rR: 0.52, aR: 6, yR: -0.62, bY: 0, bP: -70, rL: 0.44, aL: 2, yL: -0.6, grip: 1, fRx: 0.18, fRz: 0.36, fLx: -0.2, fLz: -0.34, sq: 0.9 }), 'snap', 1),
  K(0.24, PD({ hy: -0.3, hz: 0.12, lean: 30, hdP: 18, rR: 0.52, aR: 6, yR: -0.62, bY: 0, bP: -72, rL: 0.44, aL: 2, yL: -0.6, grip: 1, fRx: 0.18, fRz: 0.36, fLx: -0.2, fLz: -0.34 }), 'outCubic'),
  K(0.5, A.STANCE),
]);
// Holding a beam apart: blade upright in front, both hands, braced wide, leaning into it.
A.BEAM_HOLD = PD({ hy: -0.22, hz: 0.04, lean: 20, hdP: 12, rR: 0.36, aR: 4, yR: -0.1, bY: 0, bP: 82, rL: 0.32, aL: -2, yL: -0.12, grip: 1, fRx: 0.22, fRz: 0.36, fLx: -0.24, fLz: -0.42 });
A.whiff = clip(0.22, [K(0.04, PD({ rR: 0.32, aR: 18, yR: -0.24, bY: 20, bP: 60, grip: 0.6 }), 'outQuad'), K(0.22, PD({ rR: 0.34, aR: 26, yR: -0.42, bY: 14, bP: 32, grip: 0.55 }))]);
A.hurt = clip(0.44, [
  K(0.05, PD({ hy: -0.04, hz: -0.1, lean: -24, hdP: -24, rR: 0.38, aR: 90, yR: 0.12, bY: 100, bP: 60, rL: 0.34, aL: -90, yL: 0.05, fRx: 0.13, fRz: 0.1, fLx: -0.15, fLz: -0.26, sq: 1.05 }), 'snap'),
  K(0.15, PD({ hy: -0.08, hz: -0.12, lean: -16, hdP: -16, rR: 0.36, aR: 70, yR: -0.1, bY: 80, bP: 40, rL: 0.32, aL: -80, yL: -0.1, fRx: 0.13, fRz: 0.12, fLx: -0.15, fLz: -0.26 }), 'outCubic'),
  K(0.44, A.STANCE),
]);
A.land = clip(0.28, [K(0.05, P({ hy: A.STANCE.hy - 0.2, lean: A.STANCE.lean + d2r(10), sq: 0.86 }, A.STANCE), 'outQuad'), K(0.28, A.STANCE, 'outBackSoft')]);
// Landings with a shape (the user, 2026-09-29: "The landing doesnt look great, the character just kinda shakes a little"):
// a firm one takes it in the knees with the off hand thrown out for balance and the blade trailing, head up;
// a heavy one goes all the way down, the off hand to the roof, and holds a beat before it stands
A.LAND_FIRM = PD({ hy: -0.36, lean: 30, yaw: -10, cYaw: 10, hdP: -14, hdY: 6, rR: 0.42, aR: 38, yR: -0.2, bY: 150, bP: -8, bR: 16, rL: 0.46, aL: -62, yL: -0.1, grip: 0, fRx: 0.18, fRz: 0.34, fLx: -0.2, fLz: -0.28, sq: 0.88 });
A.LAND_HEAVY = PD({ hy: -0.62, lean: 44, yaw: 8, cYaw: 8, hdP: -26, rR: 0.6, aR: 96, yR: -0.2, bY: 165, bP: -4, bR: 22, rL: 0.34, aL: -8, yL: -1.0, grip: 0, fRx: 0.22, fRz: 0.4, fLx: -0.18, fLz: -0.32, sq: 0.84 });
A.landFirm = clip(0.5, [K(0.04, A.LAND_FIRM, 'outQuad'), K(0.2, P({ hy: A.LAND_FIRM.hy + 0.04 }, A.LAND_FIRM), 'linear'), K(0.5, A.STANCE, 'outBackSoft')]);
A.landHeavy = clip(0.8, [K(0.04, A.LAND_HEAVY, 'outQuad'), K(0.42, P({ hy: A.LAND_HEAVY.hy + 0.03, hdP: A.LAND_HEAVY.hdP - d2r(6) }, A.LAND_HEAVY), 'linear'), K(0.8, A.STANCE, 'inOutSine')]);
A.chiburi = clip(0.62, [ // flick the blade clean after the wall
  K(0.08, PD({ hy: -0.1, lean: 12, yaw: -20, hdP: 4, rR: 0.3, aR: 70, yR: 0.1, bY: 70, bP: 50, rL: 0.26, aL: -40, yL: -0.4, fRx: 0.14, fRz: 0.2, fLx: -0.16, fLz: -0.18 }), 'outQuad'),
  K(0.17, PD({ hy: -0.12, lean: 16, yaw: 10, hdP: 10, rR: 0.54, aR: 50, yR: -0.4, bY: 40, bP: -36, rL: 0.26, aL: -40, yL: -0.4, fRx: 0.14, fRz: 0.2, fLx: -0.16, fLz: -0.18 }), 'snap', 1),
  K(0.36, PD({ hy: -0.12, lean: 14, yaw: 10, hdP: 12, rR: 0.52, aR: 50, yR: -0.42, bY: 40, bP: -34, rL: 0.26, aL: -40, yL: -0.4, fRx: 0.14, fRz: 0.2, fLx: -0.16, fLz: -0.18 }), 'linear'),
  K(0.62, A.STANCE),
]);
A.releaseOut = clip(1.15, [
  K(0.01, A.ZANSHIN, 'linear'),
  K(0.5, P({ hy: A.ZANSHIN.hy - 0.01 }, A.ZANSHIN), 'linear'),
  K(0.64, A.IAI, 'snap', 1), // the click of the sheath
  K(1.15, A.STANCE),
]);
// over a ledge: hands planted on the edge, knees tucked, then up and through
A.MANTLE = PD({ hy: -0.3, lean: 34, hdP: -14, rR: 0.36, aR: 40, yR: -0.78, bY: 160, bP: -30, rL: 0.34, aL: -40, yL: -0.8, grip: 0, fRx: 0.14, fRz: -0.12, fRy: 0.55, fLx: -0.14, fLz: 0.06, fLy: 0.4 });
A.mantle = clip(0.3, [K(0.06, A.MANTLE, 'outQuad'), K(0.2, P({ hy: A.MANTLE.hy + 0.1, lean: d2r(20), fRy: 0.2, fRz: 0.25, fLy: 0.3 }, A.MANTLE), 'outCubic'), K(0.3, A.STANCE, 'outCubic')]);
// the superhero landing: one knee, a fist in the roof, the blade held out behind
A.HERO = PD({ hy: -0.66, lean: 40, yaw: 12, cYaw: 6, hdP: -24, rR: 0.64, aR: 104, yR: -0.3, bY: 160, bP: -6, bR: 20, rL: 0.3, aL: -6, yL: -1.02, grip: 0, fRx: 0.2, fRz: 0.36, fLx: -0.17, fLz: -0.3 });
A.heroLand = clip(0.62, [
  K(0.035, P({ sq: 0.8 }, A.HERO), 'snap'),
  K(0.34, P({ hy: A.HERO.hy + 0.02, hdP: A.HERO.hdP + d2r(8) }, A.HERO), 'outCubic'),
  K(0.62, A.STANCE, 'outCubic'),
]);
// After a dive: the hold (kneeling over the buried blade), the dig (driven deeper to let the
// wave out), and the pull (slow, stylish: the head lifts, the blade drags up out of the ground,
// a flick, and back). A dive is a hard stop, so nothing about getting up is hurried.
A.HERO_BURIED = PD({ hy: -0.6, lean: 34, yaw: 8, cYaw: 4, hdP: 16, rR: 0.42, aR: 4, yR: -0.5, bY: 0, bP: -84, rL: 0.38, aL: -2, yL: -0.52, grip: 1, fRx: 0.2, fRz: 0.36, fLx: -0.17, fLz: -0.3 }); // kneeling, both hands on the hilt, blade point-first in the ground
A.heroHold = clip(0.34, [K(0.035, P({ sq: 0.8 }, A.HERO_BURIED), 'snap'), K(0.34, P({ hy: A.HERO_BURIED.hy + 0.02, hdP: A.HERO_BURIED.hdP + d2r(6) }, A.HERO_BURIED), 'outCubic')]);
A.heroDig = clip(0.2, [K(0.05, P({ hy: A.HERO_BURIED.hy - 0.08, lean: A.HERO_BURIED.lean + d2r(10), yR: A.HERO_BURIED.yR - 0.12, sq: 0.86 }, A.HERO_BURIED), 'snap', 1), K(0.2, P({ hy: A.HERO_BURIED.hy - 0.06, lean: A.HERO_BURIED.lean + d2r(8), yR: A.HERO_BURIED.yR - 0.1 }, A.HERO_BURIED), 'outCubic')]);
A.swordPull = clip(1.0, [
  K(0.3, P({ hy: A.HERO_BURIED.hy + 0.02, hdP: A.HERO_BURIED.hdP - d2r(26) }, A.HERO_BURIED), 'inOutSine'),      // a still beat; the head comes up
  K(0.55, PD({ hy: -0.3, lean: 22, hdP: 0, rR: 0.3, aR: 20, yR: -0.3, bY: 10, bP: -84, rL: 0.28, aL: 10, yL: -0.36, grip: 0.6, fRx: 0.18, fRz: 0.26, fLx: -0.18, fLz: -0.28 }), 'inOutCubic'), // rising, dragging the blade up
  K(0.68, PD({ hy: -0.08, lean: 6, yaw: 18, cYaw: 10, hdP: 4, rR: 0.56, aR: 84, yR: -0.3, bY: 112, bP: -20, rL: 0.26, aL: -40, yL: -0.4, grip: 0, fRx: 0.15, fRz: 0.22, fLx: -0.17, fLz: -0.2 }), 'snap', 1), // out, and flicked clean
  K(1.0, A.STANCE, 'outCubic'),
]);
A.BACKSTEP = PD({ hy: -0.16, hz: -0.08, lean: -14, hdP: 10, rR: 0.34, aR: 28, yR: -0.3, bY: 18, bP: 30, rL: 0.3, aL: -14, yL: -0.34, grip: 0.8, fRx: 0.14, fRz: 0.34, fRy: 0.1, fLx: -0.14, fLz: -0.1, fLy: 0.04 });
A.death = clip(1.2, [K(0.08, PD({ hz: -0.1, lean: -24, hdP: -30, rR: 0.38, aR: 90, yR: 0.1, bY: 100, bP: 60, rL: 0.3, aL: -90 }), 'snap'), K(0.55, A.KNEEL, 'outCubic'), K(1.2, P({ hy: A.KNEEL.hy - 0.02 }, A.KNEEL), 'linear')]);

// ─── procedural locomotion ───────────────────────────────────────────────────
function procIdle(e, out) {
  copyPose(e.guarding ? A.GUARD : A.STANCE, out);
  const t = e.time, br = e.breathPh !== undefined ? Math.sin(e.breathPh) * (e.breathK || 1) : Math.sin(t * 2.2); // (a hero's breath follows their effort: manner)
  out.hy += br * 0.009; out.lean -= br * 0.012; out.hdP -= br * 0.01; // in: the chest lifts, the back straightens, the chin comes up
  out.bP += Math.sin(t * 1.3) * 0.03; out.hdY += Math.sin(t * 0.7) * 0.08;
  if (e.guardShake > 0) { out.hz -= e.guardShake * 0.08; out.hy -= e.guardShake * 0.06; }
  return out;
}
function gait(out, ph, s, stride, lift, base) {
  const A_ = stride * (0.35 + 0.65 * s);
  out.fRz = Math.cos(ph) * A_ + base; out.fRy = Math.max(0, -Math.sin(ph)) * lift * s;
  out.fLz = Math.cos(ph + Math.PI) * A_ + base; out.fLy = Math.max(0, -Math.sin(ph + Math.PI)) * lift * s;
  out.fRx = 0.11; out.fLx = -0.11;
  return A_;
}
// ─── the hero's locomotion ───────────────────────────────────────────────────
// One gait model from a walk to the rush, so the feet never skate. The leg only
// reaches about ±0.35 m under the hip, so speed comes from *cadence and flight*,
// as it does for real runners: a walk always has a foot down; a run, a sprint and
// the rush spend more and more of each stride in the air.
//   A     half the stance: how far a planted foot travels under the hip (m)
//   duty  the share of a stride each foot is on the ground
//   lift  how high the swinging foot rises; over: heel kick behind, knee drive ahead
//   bob   hip rise at mid-stance (+, a walk vaults over the leg) or dip (−, a run loads it)
//   fly   hip rise in the flight between steps
const GAITS = [
  { v: 0.8, A: 0.2, duty: 0.62, lift: 0.07, over: 0, bob: 0.012, fly: 0, hy: -0.02, off: 0 },
  { v: 1.8, A: 0.33, duty: 0.56, lift: 0.12, over: 0, bob: 0.022, fly: 0, hy: -0.025, off: 0 },          // walk
  { v: 7.2, A: 0.34, duty: 0.2, lift: 0.32, over: 0.1, bob: -0.045, fly: 0.05, hy: -0.05, off: -0.04 },   // run
  { v: 10.5, A: 0.35, duty: 0.155, lift: 0.44, over: 0.17, bob: -0.05, fly: 0.07, hy: -0.055, off: -0.06 }, // sprint
  // the rush (2026-10-08, the user's three references, RESEARCH "Anime high-speed runs": a sprinter's form): the fast steps the user
  // loved (~9.6 a second at 17 m/s: A and duty as the Iansan row had them), the stance set back under the hips (off) so the planted leg
  // leaves straight behind at toe-off, a high heel kick and a high knee drive (lift, over), the hips low; at 30 m/s the stance grows so the
  // cadence stays under gaitRate's cap. (The bounding rows of 2026-10-07, ~5.5 steps/s, went: "now her speed isn't sold as well")
  { v: 17, A: 0.3, duty: 0.17, lift: 0.46, over: 0.28, bob: -0.04, fly: 0.06, hy: -0.08, off: -0.24 },
  { v: 30, A: 0.4, duty: 0.17, lift: 0.5, over: 0.32, bob: -0.03, fly: 0.07, hy: -0.08, off: -0.26 },
];
const _gait = {};
function gaitAt(v) {
  const G = GAITS; let a = G[0], b = G[0], u = 0;
  if (v >= G[G.length - 1].v) a = b = G[G.length - 1];
  else for (let i = 0; i < G.length - 1; i++) if (v < G[i + 1].v) { a = G[i]; b = G[i + 1]; u = clamp01((v - a.v) / (b.v - a.v)); break; }
  for (const k in a) _gait[k] = lerp(a[k], b[k], u);
  return _gait;
}
// Phase speed so a planted foot moves exactly with the ground.
function gaitRate(v) { const g = gaitAt(Math.max(v, 0.8)); return Math.min(46, Math.PI * g.duty * v / g.A); } // capped at ~14.6 steps/s
// One foot at phase p: [z, y, stanceProgress or −1 while swinging]
function footAt(p, g, out = []) {
  p = ((p % TAU) + TAU) % TAU;
  const st = TAU * g.duty;
  if (p < st) { const u = p / st; out[0] = g.off + g.A - 2 * g.A * u; out[1] = 0; out[2] = u; return out; }
  const u = (p - st) / (TAU - st);
  out[0] = g.off - g.A + 2 * g.A * Ease.inOutSine(u) - g.over * Math.sin(TAU * u); out[1] = g.lift * Math.pow(Math.sin(Math.PI * u), 0.8); out[2] = -1; return out;
}
// Upper bodies for the three gaits, blended by speed: the sword is carried, not brandished.
const CARRY = {
  // walking into the fight: blade lowered at the side, tip forward and down
  walk:   { lean: 4, hdP: -2, rR: 0.22, aR: 96, yR: -0.6, bY: 24, bP: -48, rL: 0.2, aL: -85, yL: -0.58, armR: 6, armL: 24, pumpY: 0.03, grip: 0 },
  // the run: one hand, blade trailing low behind, the free arm pumping
  run:    { lean: 18, hdP: -9, rR: 0.26, aR: 114, yR: -0.56, bY: 172, bP: -22, rL: 0.26, aL: -60, yL: -0.42, armR: 8, armL: 60, pumpY: 0.1, grip: 0 },
  // the charge (waki-gamae on the move): both hands low at the right hip, blade flat behind, deep lean
  sprint: { lean: 38, hdP: -22, rR: 0.3, aR: 122, yR: -0.5, bY: 178, bP: -6, rL: 0.28, aL: -40, yL: -0.4, armR: 4, armL: 0, pumpY: 0, grip: 1 },
};
function carryAt(v) {
  const W = CARRY.walk, Rn = CARRY.run, S = CARRY.sprint, o = {};
  const [a, b, u] = v < 7.2 ? [W, Rn, clamp01((v - 1.8) / 5.4)] : [Rn, S, clamp01((v - 7.2) / 3.3)];
  for (const k in a) o[k] = lerp(a[k], b[k], u);
  return o;
}
// how far into a held charge (a sprint's coil, a charged jump) the body is, 0..1: its gait's bob and flight fade out with it, in ~0.2 s
function chargeStill(e) { return clamp01(Math.max(e.rushCharge || 0, e.jumpCharge || 0) * 5); }
function procRun(e, out) {
  const v = Math.hypot(e.vx, e.vz), g = gaitAt(v), ph = e.runPhase;
  copyPose(e.guarding ? A.GUARD : A.STANCE, out);
  const R = footAt(ph, g), L = footAt(ph + Math.PI, g);
  out.fRx = 0.1; out.fLx = -0.1; out.fRz = R[0]; out.fRy = R[1]; out.fLz = L[0]; out.fLy = L[1];
  // the hips: rise or dip over the planted foot, float in the flight between steps
  let hy = g.hy;
  const stanceU = R[2] >= 0 ? R[2] : L[2] >= 0 ? L[2] : -1;
  // (a charge held, the hips hold their height: a coiled body is still; 2026-10-17, FB-958: "she still bounces when you are charging a sprint")
  const still = 1 - chargeStill(e);
  if (stanceU >= 0) hy += still * g.bob * Math.sin(Math.PI * stanceU);
  else { const st = TAU * g.duty, q = (((ph - st) % Math.PI) + Math.PI) % Math.PI; hy += still * g.fly * Math.sin(Math.PI * clamp01(q / (Math.PI - st))); }
  out.hy = hy - (e.rushCharge || 0) * 0.08; // the coil: sinking into it
  // hips swing with the legs, the chest counters them
  const k = clamp01(v / 4);
  out.yaw = Math.sin(ph) * d2r(9) * (0.5 + 0.5 * k); out.cYaw = -out.yaw * 1.3;
  if (e.guarding) return out;
  const c = carryAt(v), sw = Math.cos(ph); // sw = +1 when the right foot is forward: the left arm leads
  out.lean = d2r(c.lean) + (e.accelLean || 0) + (e.rushCharge || 0) * 0.16;
  out.hdP = d2r(c.hdP); out.hdY = 0;
  out.rR = c.rR; out.aR = d2r(c.aR + c.armR * sw); out.yR = c.yR; // the sword arm swings a little, opposite the left
  out.bY = d2r(c.bY); out.bP = d2r(c.bP); out.bR = 0; out.grip = c.grip;
  out.rL = c.rL + Math.max(0, sw) * 0.08; out.aL = d2r(c.aL + c.armL * 0.5 * sw); out.yL = c.yL + c.pumpY * sw; // the free arm pumps
  return out;
}
// The rush at top speed: a sprinter's form (2026-10-08, the user's three references, after "Not a fan of Vee's pose during any of the new
// extreme sprint": RESEARCH "Anime high-speed runs", the references). The torso one line from the push-off foot to the head, ~36°
// forward, the head up and looking ahead; the rear leg straight behind at toe-off and the lead knee driven high and forward (the gait
// table's rush rows); the arms bent at the elbow and pumping straight front and back, opposite the legs (each hand a point in the
// chest's frame, so the pump is a line beside the body, not a swing round it), the back elbow up behind the shoulder; the blade
// streaming back from the fist; the toes pointed behind, the feet flat ahead; the pelvis dropping on the swinging side; dust off the
// push-off foot; the fast steps the user loved; afterimages at speed. (The Try row of 2026-10-08 went with the cleanup of 2026-10-09:
// "none of Vee's new poses are great": the sword-arm-back and Naruto versions deleted; this one stays as the rush, its pose still open, CS-207.)
function procRush(e, out) {
  procRun(e, out); const sp = Math.hypot(e.vx, e.vz), k = clamp01((sp - MV.SPRINT) / 5), sw = Math.cos(e.runPhase); // k: eased in as the rush builds; sw +1: the right foot forward, the left arm leads
  // a pumping arm: lead +1 forward (the fist before the chest at chin height, the elbow down), −1 back (the hand behind the hip, the elbow high:
  // e turns the elbow about the shoulder-to-hand line)
  const pump = (lead, side) => { const f = 0.08 + 0.26 * lead, r = 0.16 * side, y = lerp(-0.46, -0.1, (lead + 1) / 2); return { r: Math.hypot(f, r), a: Math.atan2(r, f), y, e: side * 1.5 * clamp01(-lead) }; };
  const L = pump(sw, -1), R = pump(-sw, 1);
  const want = { hy: -0.14, lean: d2r(36), grip: 0, bR: d2r(90), rL: L.r, aL: L.a, yL: L.y, eL: L.e, rR: R.r, aR: R.a, yR: R.y, eR: R.e, bY: d2r(180), bP: d2r(-12 + 14 * sw) }; // the blade streams back from the fist: level behind her when the arm is back, dipping below the shoulder as the fist comes forward (never up past her head like a flag)
  for (const c in want) out[c] = lerp(out[c], want[c], k);
  out.hdP = -out.lean * 0.72; out.hdY = 0; // the head up, the eyes ahead
  out.tR = clamp(-out.fRz * 1.4, -0.25, 0.75) * k; out.tL = clamp(-out.fLz * 1.4, -0.25, 0.75) * k; // the feet (Clyde's channels, CS-207): toes down behind, flat ahead
  out.pR = -(out.fRy - out.fLy) * d2r(14) * k; // the swinging side's hip drops
  if (k > 0.6 && e === Player && Settings.get('motionFx') > 0) {
    if (Time.real - (e.rushGhostAt ?? -9) > 0.05) { e.rushGhostAt = Time.real; FX.ghost(e, '#e8f2ff', 0.22 * Settings.get('motionFx'), 0.16); } // afterimages at speed
    if (e.J) { // dust off the push-off foot, the moment it leaves the roof (the references' "pro tip 3")
      const g = gaitAt(sp), Rf = footAt(e.runPhase, g), Lf = footAt(e.runPhase + Math.PI, g), was = e.rushDown || (e.rushDown = { R: true, L: true });
      for (const [key, foot, j] of [['R', Rf, e.J.ftR], ['L', Lf, e.J.ftL]]) { const down = foot[2] >= 0; if (was[key] && !down && e.onGround) FX.dust(j.x, e.y, j.z, Math.round(3 * Settings.get('motionFx')), { dir: [-e.vx / sp, -e.vz / sp], speed: 2.5, size: [0.1, 0.24] }); was[key] = down; }
    }
  }
  return out;
}
// ─── how a hero carries themselves (CS-189; the user, 2026-10-03: "as expressive as possible with their movements", "Clyde hunches
// too much when sprinting"). The heroes are shadows now (dress.js), so the body says what a face would. A layer over every
// procedural pose, tuned per hero by their definition's manner: effort raises the breath (quick and deep after a sprint or a fight,
// slow at rest; the chest swells with it, dress.js); the head watches the nearest threat and leads a turn; the body leans into a
// turn and into a start, and its chest carries on past a sudden stop and rocks back once (follow-through); each runs in their own
// posture (the shared run was posed on Vee: her sprint a low charge; a heavier body runs taller, head up). Clips keep their own.
const MANNER = { lean: 1, head: 0, rate: 1, depth: 1, bank: 1, look: 1, stance: null };
const BUSY = new Set(['attack', 'dash', 'slide', 'wheel', 'wheelCharge', 'release', 'hurt', 'grapple', 'wallrun', 'climb', 'dive', 'launch', 'spreeDash', 'spreeSpin', 'dome']);
function nearestThreat(e, R) {
  let best = null, bd = R * R;
  for (const q of Enemies.list) { if (!q.alive || q.state === 'spawn') continue; const d = (q.x - e.x) ** 2 + (q.z - e.z) ** 2; if (d < bd) { bd = d; best = q; } }
  return best;
}
function manner(e, p, dt) {
  if (!(dt > 0)) return;
  const M = e.def.manner || MANNER, a = e.anim, own = !!a.clip && !a.done, v = Math.hypot(e.vx, e.vz);
  const sharedRun = !own && (a.proc === procRun || a.proc === procRush);
  const veeRun = !own && e.hero === 'vee' && a.proc === mvRun, veeWalk = !own && a.proc === mvVeeWalk;
  const still = !own && a.proc === procIdle, free = e.state === 'free' && !own;
  // effort: a sprint, a fight or a parry raise it fast; rest lets it fall (about eight seconds from spent to calm)
  const want = v > MV.SPRINT - 0.5 || BUSY.has(e.state) || e.time - (e.lastParryAt ?? -9) < 0.5 ? 1 : v > 2 ? 0.4 : 0, ex = e.exert || 0;
  e.exert = clamp01(ex + (want - ex) * dt * (want > ex ? 0.45 : 0.13));
  // the breath: about 14 a minute at rest, about 36 spent, and nearly three times as deep
  e.breathK = lerp(1, 2.8, e.exert) * M.depth; e.breathPh = ((e.breathPh || 0) + dt * TAU * lerp(0.23, 0.6, e.exert) * M.rate) % TAU;
  e.breathV = Math.sin(e.breathPh) * e.breathK;
  if (sharedRun) { p.lean *= M.lean; p.hdP = lerp(p.hdP, -p.lean * 0.62, M.head); } // their run: how far they lean into it, how high the head rides
  if (still && M.stance) { p.hy += M.stance.hy || 0; p.lean += M.stance.lean || 0; p.cLean += M.stance.cLean || 0; } // how they stand
  // into a turn: from how fast the heading swings, at speed (turning left, the body leans left)
  const h = Math.atan2(e.vx, e.vz), rate = e._h === undefined || v < 1.5 ? 0 : wrapAngle(h - e._h) / dt; e._h = h;
  e.turn = damp(e.turn || 0, clamp(rate, -6, 6), 10, dt);
  e.bankK = damp(e.bankK || 0, (sharedRun || (!own && a.proc && a.proc.banks)) && e.onGround ? clamp(-e.turn * v * 0.013 * M.bank, -0.36, 0.36) : 0, 9, dt);
  if (!veeWalk) p.roll += e.bankK;
  // into a start (the lean into the push, procRun reads it) and past a stop (a kick to the chest that a spring rocks back once)
  const fv = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw), dv = e._fv === undefined ? 0 : fv - e._fv, acc = dv / dt; e._fv = fv;
  e.accelLean = damp(e.accelLean || 0, e.onGround && free ? clamp(acc * 0.012, 0, 0.22) : 0, 8, dt);
  if (e.onGround && free && !veeRun && !veeWalk && acc < -12) e.rockV = (e.rockV || 0) - dv * 0.26;
  e.rockV = (e.rockV || 0) + (-130 * (e.rock || 0) - 7 * (e.rockV || 0)) * dt; e.rock = clamp((e.rock || 0) + e.rockV * dt, -0.3, 0.35);
  if (!veeWalk) { p.cLean += e.rock; p.hdP -= e.rock * 0.5; }
  // the head: on the threat they're locked to, or the nearest one in front of them, and into a turn
  const tgt = e.hardLock && e.hardLock.alive ? e.hardLock : nearestThreat(e, 14); let wy = 0, wp = 0;
  if (free && tgt) {
    const ch = e.yaw + p.yaw + p.cYaw, dx = tgt.x - e.x, dz = tgt.z - e.z, f = dx * Math.sin(ch) + dz * Math.cos(ch), r = -dx * Math.cos(ch) + dz * Math.sin(ch), ang = Math.atan2(r, f);
    if (Math.abs(ang) < 1.9) { wy = clamp(ang, -1, 1) * M.look; wp = clamp(Math.atan2(tgt.y + 1.2 - (e.y + 1.5), Math.hypot(dx, dz)), -0.4, 0.4); }
  }
  if (sharedRun || veeRun || veeWalk) wy += clamp(-e.turn * 0.09, -0.4, 0.4);
  e.lookY = damp(e.lookY || 0, free ? wy : 0, 7, dt); e.lookP = damp(e.lookP || 0, free ? wp : 0, 6, dt);
  p.hdY += e.lookY; p.hdP -= e.lookP * 0.8; // (the face pitches by −hdP × 0.6, rig.js)
}
function procAir(e, out) {
  const k = clamp01((-e.vy + 6) / 12);
  lerpPose(A.AIR_UP, A.AIR_DOWN, Ease.inOutSine(k), out);
  out.hdP += Math.sin(e.time * 8) * 0.02;
  return out;
}
const procStatic = (pose) => (e, out) => copyPose(pose, out);
const PROC_SLIDE = procStatic(A.SLIDE), PROC_DASH = procStatic(A.DASH), PROC_BACKSTEP = procStatic(A.BACKSTEP);
// running along a wall: the sprint, tilted away from the wall so the feet are on it
// The dive: upright over the blade, point down, knees drawn up: ready to bury it (GDD 1.6)
A.DIVE = PD({ hy: 0, lean: 16, hdP: 22, rR: 0.3, aR: 4, yR: -0.12, bY: 0, bP: -88, rL: 0.28, aL: -4, yL: -0.08, grip: 1, fRx: 0.14, fRz: 0.06, fRy: 0.46, fLx: -0.14, fLz: -0.2, fLy: 0.26 });
// The rush: coiled low before the step, then stretched out in a flying leap
A.CROUCH = PD({ hy: -0.34, lean: 30, hdP: -18, rR: 0.3, aR: 130, yR: -0.55, bY: 170, bP: -25, rL: 0.3, aL: -70, yL: -0.45, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: -0.35, sq: 0.9 });
A.LEAP = PD({ hy: 0, lean: 34, hdP: -14, rR: 0.32, aR: 125, yR: -0.45, bY: 170, bP: -20, rL: 0.3, aL: -60, yL: -0.3, fRx: 0.12, fRz: 0.38, fRy: 0.42, fLx: -0.12, fLz: -0.45, fLy: 0.28 });
const PROC_DIVE = procStatic(A.DIVE), PROC_LEAP = procStatic(A.LEAP);
function PROC_CROUCH(e, out) { // deeper with the charge, deeper still with every tier of Weight
  const c = Math.max(e.rushCharge || 0, e.jumpCharge || 0) + softLv(e.jumpTier || 0) * 0.15; // (soft: tiers have no ceiling since 2026-10-05)
  copyPose(A.CROUCH, out); out.hy -= c * 0.07; out.sq -= c * 0.04;
  out.hy += Math.sin(e.time * 40) * 0.004 * c; // trembling with it
  return out;
}
function procBeamHold(e, out) { copyPose(A.BEAM_HOLD, out); out.hz += Math.sin(e.time * 60) * 0.006; out.bY += Math.sin(e.time * 47) * 0.03; return out; } // trembling against it
// Climbing: hand over hand, feet walking up the wall
A.CLIMB = PD({ hy: 0, lean: -4, hdP: -25, rR: 0.3, aR: 20, yR: 0.3, bY: 0, bP: 60, rL: 0.3, aL: -20, yL: 0.2, grip: 0, fRx: 0.12, fRz: 0.15, fRy: 0.3, fLx: -0.12, fLz: 0.1, fLy: 0.1 });
function procClimb(e, out) {
  copyPose(A.CLIMB, out);
  const s = Math.sin(e.climbPhase || 0);
  out.yR = 0.18 + 0.2 * s; out.yL = 0.18 - 0.2 * s; out.fRy = 0.28 - 0.18 * s; out.fLy = 0.28 + 0.18 * s;
  return out;
}
// On the rope: the free hand points at the anchor, the body hangs under it
function procGrapple(e, out) {
  procAir(e, out);
  const g = e.grapple; if (!g) return out;
  const dx = g.x - e.x, dy = g.y - (e.y + 1.4), dz = g.z - e.z, d = Math.hypot(dx, dy, dz) || 1;
  const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), rx = -Math.cos(e.yaw), rz = Math.sin(e.yaw); // the rig's own frame
  out.rL = 0.58; out.aL = Math.atan2((dx * rx + dz * rz) / d, (dx * fx + dz * fz) / d); out.yL = clamp(dy / d * 0.6, -0.3, 0.55); out.grip = 0;
  out.lean -= d2r(10); out.hdP -= clamp(dy / d, 0, 1) * d2r(20);
  return out;
}
function procWallRun(e, out) {
  procRun(e, out);
  out.roll = e.wallRoll || 0; out.hx = -Math.sign(e.wallRoll || 0) * 0.12;
  out.lean += d2r(6); out.hdP -= d2r(4);
  return out;
}
// Every Counter gathers in its own stance (the user, 2026-09-25):
//  RELEASE: Zenitsu before Thunderclap and Flash. Folded almost flat over the front knee, the rear
//           leg long behind, head down, the right hand on the hilt at the left hip and the blade laid
//           back along the hip as if still sheathed.
//  THUNDER: the same, lower still: the one it really belongs to.
//  FLAME DANCE: coiled low, turned away, the burning blade held low behind, tip back: one big sweep loaded.
//  THE STAR: Saber's raise (above).
// Thunderclap's family, matched to the user's clip (dev/refs/zenitsu/b.mp4, 28.5 s and 60.5 s; CS-158, FB-004: "randomly up and then back
// down again without a clear transition or intent"): ONE height. The crouch is near flat, the head lowest, the stance long; after each
// flash he is still low, folded over the front knee (the old drawn pose stood him up 40 cm and dropped him again every cut).
A.ZEN = PD({ hy: -0.36, lean: 74, yaw: -14, cYaw: -6, hdP: 26, hdY: 4, rR: 0.19, aR: -60, yR: -0.43, bY: -172, bP: 22, rL: 0.2, aL: -44, yL: -0.48, grip: 1, fRx: 0.18, fRz: 0.5, fLx: -0.16, fLz: -0.8, fLy: 0.05 });
A.ZEN_DEEP = PD({ hy: -0.41, lean: 78, yaw: -16, cYaw: -8, hdP: 28, hdY: 4, rR: 0.19, aR: -62, yR: -0.43, bY: -172, bP: 26, rL: 0.2, aL: -46, yL: -0.48, grip: 1, fRx: 0.2, fRz: 0.54, fLx: -0.18, fLz: -0.86, fLy: 0.06 });
A.KASUMI = PD({ hy: -0.36, lean: 26, yaw: -44, cYaw: -30, hdP: 6, hdY: 44, rR: 0.34, aR: 104, yR: -0.46, bY: 166, bP: -22, bR: 80, rL: 0.3, aL: 90, yL: -0.46, grip: 1, fRx: 0.2, fRz: -0.42, fLx: -0.2, fLz: 0.46 });
// the flash: already past them, low, the arm long and the blade out level behind the cut
A.ZEN_DRAWN = PD({ hy: -0.52, lean: 58, yaw: 34, cYaw: 22, hdP: 22, rR: 0.52, aR: 24, yR: -0.25, bY: 76, bP: -2, bR: 80, rL: 0.19, aL: -64, yL: -0.58, grip: 0, fRx: 0.24, fRz: 0.62, fLx: -0.2, fLz: -0.66, sq: 0.92 });
A.ZEN_DRAWN_L = PD({ hy: -0.52, lean: 56, yaw: -30, cYaw: -24, hdP: 20, rR: 0.37, aR: -70, yR: -0.12, bY: -96, bP: 4, bR: -80, rL: 0.15, aL: 60, yL: -0.48, grip: 0, fRx: 0.24, fRz: -0.6, fLx: -0.22, fLz: 0.62, sq: 0.92 }); // the backhand: the next corner comes the other way
A.zenSheath = clip(0.9, [ // hold the cut a breath, then the blade goes home with a click
  K(0.02, A.ZEN_DRAWN, 'linear'),
  K(0.3, P({ hy: A.ZEN_DRAWN.hy - 0.02 }, A.ZEN_DRAWN), 'linear'),
  K(0.4, A.ZEN, 'snap', 1),
  K(0.9, A.ZEN),
]);
A.zenSheath.spin = true; // (the lint: the blade swinging home round the back, 248°, is meant)
function procGatherStance(e, out, pose) {
  const k = Ease.outCubic(clamp01((e.gatherT || 0) / 0.3)), t = e.time;
  lerpPose(A.GATHER, pose, k, out);
  out.hy += Math.sin(t * 2.2) * 0.012 * k; out.lean += Math.sin(t * 2.2) * d2r(1.2) * k; // it breathes
  const tr = (0.002 + (e.gatherLevel || 0) * 0.002) * k; out.bP += Math.sin(t * 61) * tr; out.bY += Math.sin(t * 47) * tr;
  return out;
}
// Thunderclap's crouch held while you draw the points on the map (the user, 2026-09-29: "when am drawing the points
// on the map the pose is back to default, which is a little immersion breaking"): the breath, and the sheath shaking
function procThunderHold(e, out) {
  copyPose(A.ZEN_DEEP, out); const t = e.time, L = Game.release ? Game.release.L || 1 : 1;
  out.hy += Math.sin(t * 2.6) * 0.01; out.lean += Math.sin(t * 2.6) * d2r(1);
  const tr = 0.006 + Math.min(10, L) * 0.0025; out.bP += Math.sin(t * 61) * tr; out.bY += Math.sin(t * 47) * tr;
  return out;
}
function procGather(e, out) {
  if (e.def && e.def.gatherPose) return e.def.gatherPose(e, out); // a hero's own charge (Clyde's: no sword stance)
  if (e.gatherForm === 'star') return procGatherStar(e, out);
  if (e.gatherForm === 'release') return procGatherStance(e, out, A.ZEN);
  if (e.gatherForm === 'thunder') return procGatherStance(e, out, A.ZEN_DEEP);
  if (e.gatherForm === 'kagura') return procGatherStance(e, out, A.KASUMI);
  copyPose(A.GATHER, out);
  const L = e.gatherLevel || 0, t = e.time, tr = 0.012 + L * 0.008; // trembles harder as the debt compounds
  out.bP += Math.sin(t * 61) * tr; out.bY += Math.sin(t * 47) * tr;
  out.hy -= Math.min(0.12, L * 0.03);
  return out;
}
// The Star: Saber's stance. Both hands high over the head, the blade straight up,
// feet planted wide; it leans back and sinks lower as the blade of light grows.
A.STAR_RAISE = PD({ hy: -0.16, lean: -6, hdP: -2, rR: 0.08, aR: 0, yR: 0.6, bY: 0, bP: 89, rL: 0.08, aL: 0, yL: 0.56, grip: 1, fRx: 0.2, fRz: 0.26, fLx: -0.22, fLz: -0.32 });
function procGatherStar(e, out) {
  const k = Ease.outCubic(clamp01((e.gatherT || 0) / 0.35)), g = e.starGrow || 0; // the raise, then the strain
  lerpPose(A.GATHER, A.STAR_RAISE, k, out);
  const t = e.time, tr = (0.004 + g * 0.01) * k;
  out.lean -= d2r(4) * g; out.hy -= 0.08 * g; out.hdP -= d2r(3) * g;
  out.yR += Math.sin(t * 53) * tr; out.yL += Math.sin(t * 53) * tr; out.hx = Math.sin(t * 41) * tr * 0.6;
  return out;
}
// The swing: a breath at the top (up on the toes, arched), then everything comes down at once.
A.starSwing = clip(1.2, [
  K(0.14, PD({ hy: -0.08, lean: -12, hdP: -6, rR: 0.06, aR: 0, yR: 0.66, bY: 0, bP: 86, rL: 0.06, aL: 0, yL: 0.62, grip: 1, fRx: 0.2, fRz: 0.26, fLx: -0.22, fLz: -0.32, sq: 1.06 }), 'outQuad'),
  K(0.3, PD({ hy: -0.34, hz: 0.3, lean: 40, hdP: 12, rR: 0.62, aR: 0, yR: -0.34, bY: 0, bP: -4, rL: 0.54, aL: 0, yL: -0.34, grip: 1, fRx: 0.2, fRz: 0.56, fLx: -0.22, fLz: -0.4, sq: 0.9 }), 'inQuad'),
  K(0.8, PD({ hy: -0.38, hz: 0.3, lean: 44, hdP: 16, rR: 0.6, aR: 0, yR: -0.42, bY: 0, bP: -12, rL: 0.54, aL: 0, yL: -0.42, grip: 1, fRx: 0.2, fRz: 0.56, fLx: -0.22, fLz: -0.4 }), 'outCubic'),
  K(1.2, A.STANCE),
]);
function procIai(e, out) { copyPose(A.IAI, out); const L = e.iaiLevel || 0; out.hy -= L * 0.03; out.lean += L * 0.03; out.bP += Math.sin(e.time * 55) * 0.006 * L; return out; }

// ─── enemies ─────────────────────────────────────────────────────────────────
// Ronin: hasso-no-kamae (blade raised by the right shoulder)
A.R_STANCE = PD({ hy: -0.06, lean: 8, yaw: -20, cYaw: -8, hdP: 4, rR: 0.24, aR: 44, yR: 0.02, bY: 24, bP: 72, rL: 0.2, aL: 20, yL: 0, grip: 1, fRx: 0.14, fRz: -0.16, fLx: -0.15, fLz: 0.2 });
A.R_WIND_H = PD({ hy: -0.08, lean: -12, yaw: -10, hdP: -6, rR: 0.1, aR: 0, yR: 0.44, bY: 180, bP: 42, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.16, fRz: -0.2, fLx: -0.16, fLz: 0.26 });
A.R_STRIKE_H = PD({ hy: -0.2, hz: 0.28, lean: 36, hdP: 14, rR: 0.56, aR: 0, yR: -0.36, bY: 0, bP: -24, rL: 0.5, aL: 0, yL: -0.36, grip: 1, fRx: 0.16, fRz: -0.24, fLx: -0.16, fLz: 0.44 });
A.R_FOLLOW_H = PD({ hy: -0.24, hz: 0.3, lean: 40, hdP: 16, rR: 0.54, aR: 0, yR: -0.5, bY: 0, bP: -46, rL: 0.5, aL: 0, yL: -0.5, grip: 1, fRx: 0.16, fRz: -0.24, fLx: -0.16, fLz: 0.44 });
A.R_WIND_S = PD({ hy: -0.1, lean: -4, yaw: -44, cYaw: -24, hdY: 34, rR: 0.3, aR: 112, yR: -0.3, bY: 170, bP: 10, bR: 80, rL: 0.26, aL: 60, yL: -0.3, grip: 0.8, fRx: 0.16, fRz: -0.2, fLx: -0.16, fLz: 0.24 });
A.R_STRIKE_S = PD({ hy: -0.14, hz: 0.24, lean: 22, yaw: 30, cYaw: 22, rR: 0.54, aR: -40, yR: -0.22, bY: -92, bP: 0, bR: 80, rL: 0.3, aL: -60, yL: -0.3, grip: 0.2, fRx: 0.16, fRz: -0.2, fLx: -0.16, fLz: 0.4 });
A.R_FOLLOW_S = PD({ hy: -0.15, hz: 0.25, lean: 18, yaw: 38, cYaw: 28, rR: 0.44, aR: -80, yR: -0.26, bY: -140, bP: -6, bR: 80, rL: 0.3, aL: -80, yL: -0.3, grip: 0, fRx: 0.16, fRz: -0.2, fLx: -0.16, fLz: 0.4 });
A.R_THRUST_W = PD({ hy: -0.14, hz: -0.12, lean: 2, yaw: -30, cYaw: -10, rR: 0.2, aR: 92, yR: -0.34, bY: 0, bP: 4, rL: 0.2, aL: 60, yL: -0.34, grip: 1, fRx: 0.16, fRz: -0.26, fLx: -0.16, fLz: 0.22 });
A.R_THRUST = PD({ hy: -0.18, hz: 0.42, lean: 30, yaw: 10, rR: 0.72, aR: 4, yR: -0.2, bY: 0, bP: 0, rL: 0.56, aL: 4, yL: -0.2, grip: 1, fRx: 0.16, fRz: -0.3, fLx: -0.16, fLz: 0.52 });
A.STAGGER = PD({ hy: -0.06, hz: -0.14, lean: -28, hdP: -30, rR: 0.36, aR: 80, yR: 0.3, bY: 90, bP: 70, rL: 0.3, aL: -90, yL: 0.1, grip: 0, fRx: 0.14, fRz: 0.1, fLx: -0.15, fLz: -0.3 });
A.BROKEN = PD({ hy: -0.46, lean: 42, hdP: 36, rR: 0.34, aR: 30, yR: -0.72, bY: 40, bP: -70, rL: 0.3, aL: -30, yL: -0.6, grip: 0, fRx: 0.14, fRz: 0.28, fLx: -0.14, fLz: -0.2 });
A.FLINCH = PD({ hy: -0.06, hz: -0.08, lean: -14, hdP: -18, rR: 0.34, aR: 70, yR: 0.05, bY: 80, bP: 50, rL: 0.3, aL: -70, yL: -0.1, grip: 0, fRx: 0.14, fRz: 0.12, fLx: -0.15, fLz: -0.2 });
A.eStrike = (wind, strike, follow, stance, st = 0.07, dur = 0.5) => clip(dur, [K(st * 0.35, wind, 'inQuad'), K(st, strike, 'snap', 1), K(st + 0.12, follow, 'outCubic'), K(dur, stance)]);

// Gunner — rifle (left hand forward on the barrel)
A.G_STANCE = PD({ hy: -0.03, lean: 4, hdP: 6, rR: 0.3, aR: 30, yR: -0.28, bY: 0, bP: -30, rL: 0.3, aL: -10, yL: -0.3, grip: 1, fRx: 0.13, fRz: -0.1, fLx: -0.14, fLz: 0.14 });
A.G_AIM = PD({ hy: -0.06, lean: -2, hdP: 0, rR: 0.22, aR: 26, yR: -0.07, bY: 0, bP: 0, rL: 0.3, aL: 0, yL: -0.1, grip: 1, fRx: 0.16, fRz: -0.18, fLx: -0.14, fLz: 0.22 });
A.G_RECOIL = PD({ hy: -0.06, hz: -0.06, lean: -10, hdP: -6, rR: 0.2, aR: 28, yR: -0.02, bY: 0, bP: 12, rL: 0.3, aL: 0, yL: -0.05, grip: 1, fRx: 0.16, fRz: -0.18, fLx: -0.14, fLz: 0.22 });
A.G_BRACE = PD({ hy: -0.2, lean: 8, hdP: 2, rR: 0.22, aR: 26, yR: -0.07, bY: 0, bP: 0, rL: 0.3, aL: 0, yL: -0.1, grip: 1, fRx: 0.24, fRz: -0.22, fLx: -0.22, fLz: 0.3 });
// Brute — kanabō
A.B_STANCE = PD({ hy: -0.05, lean: 10, hdP: 6, rR: 0.34, aR: 36, yR: -0.3, bY: 150, bP: 54, rL: 0.3, aL: 10, yL: -0.3, grip: 1, fRx: 0.2, fRz: 0.14, fLx: -0.2, fLz: -0.14 });
A.B_WIND = PD({ hy: -0.1, lean: -22, hdP: -14, rR: 0.1, aR: 0, yR: 0.55, bY: 180, bP: 26, rL: 0.1, aL: 0, yL: 0.5, grip: 1, fRx: 0.22, fRz: 0.2, fLx: -0.22, fLz: -0.22 });
A.B_SLAM = PD({ hy: -0.26, hz: 0.3, lean: 46, hdP: 20, rR: 0.72, aR: 0, yR: -0.62, bY: 0, bP: -42, rL: 0.6, aL: 0, yL: -0.62, grip: 1, fRx: 0.24, fRz: 0.4, fLx: -0.24, fLz: -0.24 });
A.B_SLAM_F = PD({ hy: -0.32, hz: 0.32, lean: 52, hdP: 24, rR: 0.7, aR: 0, yR: -0.74, bY: 0, bP: -58, rL: 0.6, aL: 0, yL: -0.74, grip: 1, fRx: 0.24, fRz: 0.4, fLx: -0.24, fLz: -0.24 });
A.B_WIND_S = PD({ hy: -0.12, lean: -6, yaw: -48, cYaw: -24, hdY: 36, rR: 0.36, aR: 124, yR: -0.2, bY: 172, bP: 4, rL: 0.3, aL: 110, yL: -0.2, grip: 1, fRx: 0.22, fRz: 0.2, fLx: -0.22, fLz: -0.2 });
A.B_SWEEP = PD({ hy: -0.18, hz: 0.24, lean: 22, yaw: 36, cYaw: 20, rR: 0.66, aR: -58, yR: -0.24, bY: -100, bP: -6, rL: 0.5, aL: -58, yL: -0.24, grip: 1, fRx: 0.22, fRz: 0.34, fLx: -0.22, fLz: -0.2 });
A.B_SWEEP_F = PD({ hy: -0.18, hz: 0.24, lean: 18, yaw: 44, cYaw: 28, rR: 0.56, aR: -100, yR: -0.26, bY: -150, bP: -8, rL: 0.46, aL: -100, yL: -0.26, grip: 1, fRx: 0.22, fRz: 0.34, fLx: -0.22, fLz: -0.2 });
// Dancer — twin blades
A.D_STANCE = PD({ hy: -0.18, lean: 24, hdP: 14, rR: 0.34, aR: 44, yR: -0.3, bY: 96, bP: -18, rL: 0.34, aL: -60, yL: -0.1, lY: -120, lP: 10, fRx: 0.18, fRz: 0.24, fLx: -0.18, fLz: -0.2 });
A.D_WIND = PD({ hy: -0.28, lean: 32, hdP: 20, cYaw: 20, rR: 0.3, aR: -30, yR: -0.1, bY: -150, bP: 10, rL: 0.3, aL: 36, yL: -0.2, lY: 150, lP: 10, fRx: 0.2, fRz: 0.3, fLx: -0.2, fLz: -0.28 });
A.D_CUTS = [
  PD({ hy: -0.2, hz: 0.12, lean: 28, cYaw: -20, rR: 0.54, aR: 40, yR: 0.05, bY: 80, bP: 30, rL: 0.3, aL: -40, yL: -0.2, lY: -100, lP: -10, fRx: 0.18, fRz: 0.32, fLx: -0.18, fLz: -0.22 }),
  PD({ hy: -0.22, hz: 0.14, lean: 22, cYaw: 22, rR: 0.34, aR: 60, yR: -0.3, bY: 120, bP: -20, rL: 0.54, aL: -30, yL: 0.02, lY: -70, lP: 30, fRx: 0.18, fRz: 0.3, fLx: -0.18, fLz: -0.24 }),
  PD({ hy: -0.24, hz: 0.16, lean: 34, cYaw: -10, rR: 0.56, aR: -10, yR: -0.4, bY: -40, bP: -30, rL: 0.3, aL: -50, yL: -0.3, lY: -120, lP: 0, fRx: 0.18, fRz: 0.34, fLx: -0.18, fLz: -0.22 }),
  PD({ hy: -0.2, hz: 0.12, lean: 20, cYaw: 16, rR: 0.3, aR: 50, yR: -0.2, bY: 100, bP: 10, rL: 0.56, aL: 10, yL: -0.36, lY: 40, lP: -30, fRx: 0.18, fRz: 0.3, fLx: -0.18, fLz: -0.24 }),
];
// Noor — a courier's hands (HQ, 2026-10-29: "a quick jab and a light flurry, hand strikes, fast in and out, readable at play distance beside her
// two drones"): a southpaw's mirror would hide the jab behind her pair, so the left leads, fists at the chin, light on the balls of her feet;
// every blow snaps out and comes straight back to the guard (boss.js 'noor'; her body is the courier's, cast.js, no sword: grip 0, as grip 1 is the left hand on a hilt)
// (the arms' angles are in the chest's frame, so each one takes back the chest's turn: the blow lands on her centreline, at the face)
A.N_GUARD = PD({ hy: -0.1, lean: 10, yaw: -22, cYaw: -6, hdP: 8, rR: 0.18, aR: -20, yR: -0.04, rL: 0.28, aL: -33, yL: -0.04, eR: 30, eL: 20, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 10 });
A.N_WIND = PD({ hy: -0.14, hz: -0.04, lean: 6, yaw: -28, cYaw: -14, hdP: 10, rR: 0.16, aR: -34, yR: -0.02, rL: 0.22, aL: -50, yL: -0.06, eR: 30, eL: 30, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 14 });
// the jab: the lead hand straight down the line at the face, the lead shoulder turned in, the weight onto the front foot
A.N_JAB = PD({ hy: -0.11, hz: 0.12, lean: 14, yaw: -26, cYaw: -16, hdP: 8, rR: 0.18, aR: -34, yR: -0.04, rL: 0.6, aL: -42, yL: 0.02, eR: 30, eL: 0, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 14 });
A.N_JAB_F = PD({ hy: -0.1, hz: 0.08, lean: 12, yaw: -24, cYaw: -14, hdP: 8, rR: 0.18, aR: -30, yR: -0.04, rL: 0.4, aL: -40, yL: -0.01, eR: 30, eL: 10, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 12 });
// the flurry: the rear cross (the hips and the rear heel turn through), the lead hook (the elbow out level, the body turned back), the rear palm heel up under the chin (open hand, the last and the heaviest)
A.N_CROSS = PD({ hy: -0.12, hz: 0.16, lean: 16, yaw: 4, cYaw: 18, hdP: 8, rR: 0.62, aR: 22, yR: 0.02, rL: 0.24, aL: 14, yL: -0.04, eR: 0, eL: 30, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 40 });
A.N_CROSS_F = PD({ hy: -0.12, hz: 0.14, lean: 14, yaw: 0, cYaw: 10, hdP: 8, rR: 0.4, aR: 12, yR: -0.02, rL: 0.26, aL: 0, yL: -0.04, eR: 20, eL: 30, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 30 });
A.N_HOOK = PD({ hy: -0.14, hz: 0.16, lean: 12, yaw: -26, cYaw: -24, hdP: 6, rR: 0.2, aR: -42, yR: -0.04, rL: 0.42, aL: -50, yL: 0.0, eR: 30, eL: 55, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 10, tL: 30 });
A.N_HOOK_F = PD({ hy: -0.14, hz: 0.14, lean: 12, yaw: -30, cYaw: -30, hdP: 6, rR: 0.2, aR: -52, yR: -0.04, rL: 0.36, aL: -45, yL: -0.02, eR: 30, eL: 55, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 10, tL: 30 });
A.N_PALM = PD({ hy: -0.16, hz: 0.22, lean: 22, yaw: 8, cYaw: 20, hdP: 4, rR: 0.6, aR: 28, yR: 0.1, rL: 0.24, aL: 18, yL: -0.06, eR: 0, eL: 30, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 44 });
A.N_PALM_F = PD({ hy: -0.15, hz: 0.2, lean: 18, yaw: 6, cYaw: 14, hdP: 6, rR: 0.44, aR: 22, yR: 0.04, rL: 0.24, aL: 10, yL: -0.05, eR: 16, eL: 30, fRx: 0.15, fRz: -0.2, fLx: -0.13, fLz: 0.2, tR: 36 });
A.N_JAB_C = A.eStrike(A.N_WIND, A.N_JAB, A.N_JAB_F, A.N_GUARD, 0.05, 0.3);
A.N_CROSS_C = A.eStrike(A.N_JAB_F, A.N_CROSS, A.N_CROSS_F, A.N_GUARD, 0.05, 0.3);
A.N_HOOK_C = A.eStrike(A.N_CROSS_F, A.N_HOOK, A.N_HOOK_F, A.N_GUARD, 0.05, 0.3);
A.N_PALM_C = A.eStrike(A.N_HOOK_F, A.N_PALM, A.N_PALM_F, A.N_GUARD, 0.05, 0.42);
// The cycle's seats (cycle.js; HQ 2026-10-29): the driver tucked low over the bars, the rider upright behind with the hands free (Clyde's
// gun takes his arms); the hips on the seat, the feet on the pegs. The bike's lean rides on top (Cycle.proc)
A.CY_DRIVE = PD({ hy: -0.36, hz: 0.04, lean: 30, hdP: -18, rR: 0.32, aR: 22, yR: -0.22, rL: 0.32, aL: -22, yL: -0.22, eR: 40, eL: 40, fRx: 0.17, fRz: 0.16, fRy: 0.14, fLx: -0.17, fLz: 0.16, fLy: 0.14, tR: 20, tL: 20 });
A.CY_RIDE = PD({ hy: -0.36, lean: 6, hdP: -4, rR: 0.24, aR: 36, yR: -0.42, rL: 0.24, aL: -36, yL: -0.42, fRx: 0.19, fRz: 0.08, fRy: 0.16, fLx: -0.19, fLz: 0.08, fLy: 0.16, tR: 16, tL: 16 });
// Caster — floating, hands raised
A.C_STANCE = PD({ hy: 0, lean: 2, rR: 0.34, aR: 50, yR: -0.2, bY: 0, bP: 60, rL: 0.34, aL: -50, yL: -0.2, fRx: 0.08, fRz: 0.04, fRy: 0.1, fLx: -0.08, fLz: -0.02, fLy: 0.06 });
A.C_CAST = PD({ hy: 0, lean: -10, hdP: -10, rR: 0.3, aR: 40, yR: 0.36, bY: 0, bP: 80, rL: 0.3, aL: -40, yL: 0.36, fRx: 0.08, fRz: 0.04, fRy: 0.14, fLx: -0.08, fLz: -0.02, fLy: 0.06 });
A.C_THROW = PD({ hy: 0, lean: 16, hdP: 6, rR: 0.6, aR: 8, yR: -0.1, bY: 0, bP: 0, rL: 0.4, aL: -30, yL: -0.2, fRx: 0.08, fRz: 0.02, fRy: 0.1, fLx: -0.08, fLz: -0.06, fLy: 0.06 });
A.C_BEAM = PD({ hy: 0, lean: -4, rR: 0.56, aR: 6, yR: -0.1, bY: 0, bP: 0, rL: 0.56, aL: -6, yL: -0.1, fRx: 0.08, fRz: 0.02, fRy: 0.1, fLx: -0.08, fLz: -0.06, fLy: 0.02 });

const _workerRight = [0, 0, 0], _workerLeft = [0, 0, 0];
function procWorkerStep(e, out) {
  const speed = Math.hypot(e.vx, e.vz), den = speed || 1, sin = Math.sin(e.yaw), cos = Math.cos(e.yaw);
  const side = (-cos * e.vx + sin * e.vz) / den, fore = (sin * e.vx + cos * e.vz) / den, stride = e.stepScale || e.worker.stride;
  const g = gaitAt(speed / (e.scale * stride)), R = footAt(e.runPhase, g, _workerRight), L = footAt(e.runPhase + Math.PI, g, _workerLeft), cast = e.stancePose;
  copyPose(cast, out);
  out.fRx += R[0] * stride * side; out.fLx += L[0] * stride * side;
  out.fRz += R[0] * stride * fore; out.fLz += L[0] * stride * fore;
  out.fRy = R[1] * stride; out.fLy = L[1] * stride;
  const sign = Math.cos(e.runPhase), shift = Math.sin(e.runPhase), k = clamp01(speed / 1.8);
  out.hx += 0.036 * shift * k; out.hy += g.bob * Math.cos(2 * e.runPhase) * k;
  out.yaw += 0.09 * sign * fore * k; out.cYaw -= 0.13 * sign * fore * k;
  out.lean += (e.type === 'brute' ? 0.12 : 0.07) * fore * k; out.roll += (0.04 * shift - 0.06 * side) * k;
  out.yR += (e.type === 'brute' ? 0.025 : 0.055) * sign * k; out.hdY -= 0.055 * sign * fore * k;
  out.tR = R[2] >= 0 ? 0.30 * sstep(0.68, 1, R[2]) * fore : -0.12 * fore;
  out.tL = L[2] >= 0 ? 0.30 * sstep(0.68, 1, L[2]) * fore : -0.12 * fore;
  return out;
}
function procEnemyWalk(e, out) {
  if (e.worker) return procWorkerStep(e, out);
  copyPose(e.stancePose, out);
  const sp = Math.hypot(e.vx, e.vz), s = clamp01(sp / (e.cfg.speed || 3));
  const fwd = e.vx * Math.sin(e.yaw) + e.vz * Math.cos(e.yaw);
  const back = fwd < -0.1 ? -1 : 1;
  const base = (e.stancePose.fRz + e.stancePose.fLz) * 0.5;
  gait(out, e.runPhase * back, s, 0.34, 0.2, base);
  out.hy = e.stancePose.hy - 0.02 * s - Math.cos(2 * e.runPhase) * 0.03 * s;
  out.lean = e.stancePose.lean + d2r(8) * s * back;
  return out;
}
function procEnemyIdle(e, out) {
  copyPose(e.stancePose, out);
  const t = e.time + e.seed;
  out.hy += Math.sin(t * 2) * 0.012; out.lean += Math.sin(t * 2 + 0.3) * 0.015; out.bP += Math.sin(t * 1.2) * 0.04;
  if (e.type === 'caster') { out.fRy += Math.sin(t * 1.5) * 0.04; out.fLy += Math.sin(t * 1.5 + 1) * 0.04; }
  return out;
}

// The lint (CS-159, 2026-10-01): these blades sweep more than 180° between two keys on purpose (a cut from one side, across the
// front, to the other); marked so that a new, accidental wrap stands out. (spin is read by dev/tools/clip-lint.mjs only.)
for (const k of ['slash1', 'slash2', 'airSlash', 'airRise', 'airTurn', 'airSlash2', 'releaseOut']) if (A[k]) A[k].spin = true;

// slash1's wind-up went through her (2026-11-26, the animation pass; the user: "the way Vee holds her blade sometimes makes no sense"): from
// the carry to the coil (the chest turned 64° to her right, the blade laid back behind her) the blade's line was blended straight, and on the
// way it passed through her hips and then her chest for four frames (dev/tools/grip-audit.mjs: 5 cm from her spine's line). A passing key
// halfway there takes the hand out to her right and stands the blade up beside her shoulder, so it goes round her; the timing, the coil and the contact are as approved.
{ const c = A.slash1, k1 = c.keys[0], mid = PD({ rR: 0.44, aR: 78, yR: -0.12, bY: 90, bP: 72 }, lerpPose(A.STANCE, k1.p, 0.5)); mid.bR = k1.p.bR; c.keys.unshift(K(0.035, mid, 'inQuad')); delete c._cv; delete c._strikeT; delete c._peakT; }
