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
A.DASH = PD({ hy: -0.14, lean: 38, hdP: -12, rR: 0.3, aR: 118, yR: -0.52, bY: 168, bP: -22, rL: 0.3, aL: -80, yL: -0.4, fRx: 0.12, fRz: 0.3, fRy: 0.08, fLx: -0.12, fLz: -0.4, fLy: 0.05 });
A.SLIDE = PD({ hy: -0.52, lean: -18, hdP: 10, rR: 0.32, aR: 128, yR: -0.72, bY: 172, bP: -34, rL: 0.3, aL: -100, yL: -0.55, fRx: 0.1, fRz: 0.62, fLx: -0.12, fLz: 0.02 });
A.AIR_UP = PD({ hy: 0, lean: 6, hdP: -4, rR: 0.34, aR: 40, yR: -0.3, bY: 30, bP: 10, rL: 0.3, aL: -50, yL: -0.25, fRx: 0.12, fRz: 0.14, fRy: 0.3, fLx: -0.12, fLz: -0.08, fLy: 0.16 });
A.AIR_DOWN = PD({ hy: 0, lean: 2, hdP: 6, rR: 0.36, aR: 60, yR: -0.2, bY: 60, bP: 0, rL: 0.34, aL: -70, yL: -0.15, fRx: 0.13, fRz: 0.08, fRy: 0.04, fLx: -0.13, fLz: -0.14, fLy: 0.12 });
A.ZANSHIN = PD({ hy: -0.2, lean: 22, yaw: 30, cYaw: 15, hdP: 26, rR: 0.58, aR: 78, yR: -0.28, bY: 104, bP: -6, rL: 0.2, aL: -60, yL: -0.5, fRx: 0.16, fRz: 0.36, fLx: -0.2, fLz: -0.3 });
A.KNEEL = PD({ hy: -0.46, lean: 38, hdP: 40, rR: 0.36, aR: 20, yR: -0.7, bY: 10, bP: -82, rL: 0.2, aL: -30, yL: -0.6, fRx: 0.14, fRz: 0.3, fLx: -0.14, fLz: -0.2, fLy: 0 });

A.slash1 = clip(0.46, [ // horizontal, right to left
  K(0.07, PD({ hy: -0.1, lean: 6, yaw: -38, cYaw: -26, hdP: 4, hdY: 30, rR: 0.3, aR: 92, yR: -0.22, bY: 152, bP: 12, bR: 80, rL: 0.26, aL: -30, yL: -0.35, grip: 0.3, fRx: 0.14, fRz: 0.22, fLx: -0.16, fLz: -0.2 }), 'outQuad'),
  K(0.14, PD({ hy: -0.12, hz: 0.12, lean: 16, yaw: 26, cYaw: 22, hdP: 6, rR: 0.56, aR: -30, yR: -0.26, bY: -84, bP: -2, bR: 80, rL: 0.3, aL: -70, yL: -0.35, grip: 0, fRx: 0.14, fRz: 0.36, fLx: -0.16, fLz: -0.2 }), 'snap', 1),
  K(0.25, PD({ hy: -0.13, hz: 0.14, lean: 14, yaw: 36, cYaw: 30, hdP: 6, rR: 0.46, aR: -70, yR: -0.3, bY: -134, bP: -6, bR: 80, rL: 0.3, aL: -90, yL: -0.35, fRx: 0.14, fRz: 0.36, fLx: -0.16, fLz: -0.2 }), 'outCubic'),
  K(0.46, A.STANCE),
]);
A.slash2 = clip(0.46, [ // rising backhand, left-low to right-high
  K(0.06, PD({ hy: -0.14, lean: 18, yaw: 30, cYaw: 26, hdP: 8, rR: 0.36, aR: -64, yR: -0.55, bY: -140, bP: -30, bR: -60, rL: 0.3, aL: -80, yL: -0.4, fRx: 0.14, fRz: 0.3, fLx: -0.16, fLz: -0.2 }), 'outQuad'),
  K(0.13, PD({ hy: -0.06, hz: 0.1, lean: 4, yaw: -24, cYaw: -18, hdP: -4, rR: 0.46, aR: 58, yR: 0.2, bY: 64, bP: 58, bR: -60, rL: 0.3, aL: -40, yL: -0.3, fRx: 0.14, fRz: 0.38, fLx: -0.16, fLz: -0.2 }), 'snap', 1),
  K(0.25, PD({ hy: -0.05, hz: 0.1, lean: 0, yaw: -30, cYaw: -24, hdP: -6, rR: 0.36, aR: 76, yR: 0.34, bY: 110, bP: 64, bR: -60, rL: 0.3, aL: -40, yL: -0.28, fRx: 0.14, fRz: 0.38, fLx: -0.16, fLz: -0.2 }), 'outCubic'),
  K(0.46, A.STANCE),
]);
A.slash3 = clip(0.7, [ // overhead two-hander, the finisher
  K(0.11, PD({ hy: -0.04, lean: -12, yaw: -8, hdP: -10, rR: 0.1, aR: 0, yR: 0.42, bY: 180, bP: 40, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.14, fRz: 0.2, fLx: -0.16, fLz: -0.24, sq: 1.05 }), 'outQuad'),
  K(0.21, PD({ hy: -0.24, hz: 0.24, lean: 38, yaw: 0, hdP: 14, rR: 0.58, aR: 4, yR: -0.46, bY: 0, bP: -30, rL: 0.5, aL: -4, yL: -0.46, grip: 1, fRx: 0.14, fRz: 0.48, fLx: -0.16, fLz: -0.26, sq: 0.94 }), 'snap', 1),
  K(0.37, PD({ hy: -0.27, hz: 0.25, lean: 42, hdP: 16, rR: 0.56, aR: 4, yR: -0.58, bY: 0, bP: -52, rL: 0.5, aL: -4, yL: -0.58, grip: 1, fRx: 0.14, fRz: 0.48, fLx: -0.16, fLz: -0.26 }), 'outCubic'),
  K(0.7, A.STANCE),
]);
A.airSlash = clip(0.36, [
  K(0.05, PD({ lean: -4, yaw: -34, cYaw: -24, rR: 0.3, aR: 94, yR: -0.1, bY: 150, bP: 20, bR: 80, rL: 0.26, aL: -40, yL: -0.3, fRx: 0.12, fRz: 0.14, fRy: 0.3, fLx: -0.12, fLz: -0.08, fLy: 0.18 }), 'outQuad'),
  K(0.12, PD({ lean: 18, yaw: 26, cYaw: 20, rR: 0.54, aR: -30, yR: -0.24, bY: -86, bP: -10, bR: 80, rL: 0.3, aL: -70, yL: -0.3, fRx: 0.12, fRz: 0.18, fRy: 0.26, fLx: -0.12, fLz: -0.1, fLy: 0.18 }), 'snap', 1),
  K(0.22, PD({ lean: 16, yaw: 34, cYaw: 26, rR: 0.44, aR: -70, yR: -0.28, bY: -130, bP: -12, bR: 80, rL: 0.3, aL: -80, yL: -0.3, fRx: 0.12, fRz: 0.1, fRy: 0.12, fLx: -0.12, fLz: -0.12, fLy: 0.14 }), 'outCubic'),
  K(0.36, A.AIR_DOWN),
]);
A.plunge = clip(0.3, [
  K(0.08, PD({ lean: -10, hdP: -10, rR: 0.1, aR: 0, yR: 0.42, bY: 0, bP: -80, rL: 0.1, aL: 0, yL: 0.4, grip: 1, fRx: 0.12, fRz: 0.1, fRy: 0.36, fLx: -0.12, fLz: -0.05, fLy: 0.3 }), 'outQuad'),
  K(0.16, PD({ lean: 14, hdP: 14, rR: 0.3, aR: 0, yR: -0.35, bY: 0, bP: -84, rL: 0.3, aL: 0, yL: -0.35, grip: 1, fRx: 0.12, fRz: 0.12, fRy: 0.34, fLx: -0.12, fLz: -0.06, fLy: 0.28 }), 'snap', 1),
  K(0.3, PD({ lean: 14, hdP: 14, rR: 0.3, aR: 0, yR: -0.35, bY: 0, bP: -84, rL: 0.3, aL: 0, yL: -0.35, grip: 1, fRx: 0.12, fRz: 0.12, fRy: 0.34, fLx: -0.12, fLz: -0.06, fLy: 0.28 })),
]);
A.plungeLand = clip(0.5, [
  K(0.04, PD({ hy: -0.46, lean: 36, hdP: 16, rR: 0.36, aR: 0, yR: -0.78, bY: 0, bP: -86, rL: 0.36, aL: 0, yL: -0.78, grip: 1, fRx: 0.18, fRz: 0.28, fLx: -0.18, fLz: -0.24, sq: 0.84 }), 'outQuad'),
  K(0.22, PD({ hy: -0.4, lean: 32, hdP: 20, rR: 0.36, aR: 0, yR: -0.74, bY: 0, bP: -84, rL: 0.36, aL: 0, yL: -0.74, grip: 1, fRx: 0.18, fRz: 0.28, fLx: -0.18, fLz: -0.24 }), 'outCubic'),
  K(0.5, A.STANCE),
]);
A.iaiRelease = clip(0.9, [
  K(0.05, PD({ hy: -0.22, hz: 0.2, lean: 30, yaw: 26, cYaw: 12, hdP: 10, rR: 0.6, aR: 60, yR: -0.3, bY: 86, bP: -2, bR: 80, rL: 0.2, aL: -60, yL: -0.5, fRx: 0.16, fRz: 0.4, fLx: -0.2, fLz: -0.32 }), 'snap', 1),
  K(0.15, A.ZANSHIN, 'outCubic'),
  K(0.52, P({ hy: A.ZANSHIN.hy + 0.01 }, A.ZANSHIN), 'linear'),
  K(0.9, A.STANCE),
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
A.whiff = clip(0.22, [K(0.04, PD({ rR: 0.32, aR: 18, yR: -0.24, bY: 20, bP: 60, grip: 0.6 }), 'outQuad'), K(0.22, PD({ rR: 0.34, aR: 26, yR: -0.42, bY: 14, bP: 32, grip: 0.55 }))]);
A.hurt = clip(0.44, [
  K(0.05, PD({ hy: -0.04, hz: -0.1, lean: -24, hdP: -24, rR: 0.38, aR: 90, yR: 0.12, bY: 100, bP: 60, rL: 0.34, aL: -90, yL: 0.05, fRx: 0.13, fRz: 0.1, fLx: -0.15, fLz: -0.26, sq: 1.05 }), 'snap'),
  K(0.15, PD({ hy: -0.08, hz: -0.12, lean: -16, hdP: -16, rR: 0.36, aR: 70, yR: -0.1, bY: 80, bP: 40, rL: 0.32, aL: -80, yL: -0.1, fRx: 0.13, fRz: 0.12, fLx: -0.15, fLz: -0.26 }), 'outCubic'),
  K(0.44, A.STANCE),
]);
A.land = clip(0.28, [K(0.05, P({ hy: A.STANCE.hy - 0.2, lean: A.STANCE.lean + d2r(10), sq: 0.86 }, A.STANCE), 'outQuad'), K(0.28, A.STANCE, 'outBackSoft')]);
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
A.BACKSTEP = PD({ hy: -0.16, hz: -0.08, lean: -14, hdP: 10, rR: 0.34, aR: 28, yR: -0.3, bY: 18, bP: 30, rL: 0.3, aL: -14, yL: -0.34, grip: 0.8, fRx: 0.14, fRz: 0.34, fRy: 0.1, fLx: -0.14, fLz: -0.1, fLy: 0.04 });
A.death = clip(1.2, [K(0.08, PD({ hz: -0.1, lean: -24, hdP: -30, rR: 0.38, aR: 90, yR: 0.1, bY: 100, bP: 60, rL: 0.3, aL: -90 }), 'snap'), K(0.55, A.KNEEL, 'outCubic'), K(1.2, P({ hy: A.KNEEL.hy - 0.02 }, A.KNEEL), 'linear')]);

// ─── procedural locomotion ───────────────────────────────────────────────────
function procIdle(e, out) {
  copyPose(e.guarding ? A.GUARD : A.STANCE, out);
  const t = e.time;
  out.hy += Math.sin(t * 2.2) * 0.012; out.lean += Math.sin(t * 2.2 + 0.5) * 0.012;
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
function procRun(e, out) {
  const s = clamp01(Math.hypot(e.vx, e.vz) / 8.5), ph = e.runPhase;
  copyPose(e.guarding ? A.GUARD : A.STANCE, out);
  gait(out, ph, s, 0.42, 0.28, 0.04);
  out.hy = -0.04 - 0.05 * s - Math.cos(2 * ph) * 0.045 * s;
  out.lean = d2r(8 + 26 * s) + (e.accelLean || 0);
  out.yaw = Math.sin(ph) * d2r(10) * s; out.cYaw = -out.yaw * 1.4;
  out.hdP = -out.lean * 0.4; out.hdY = 0;
  if (!e.guarding) { // the ninja run: blade trails low behind
    out.rR = lerp(A.STANCE.rR, 0.3, s); out.aR = lerp(A.STANCE.aR, d2r(118), s); out.yR = lerp(A.STANCE.yR, -0.52, s);
    out.bY = lerp(A.STANCE.bY, d2r(168), s); out.bP = lerp(A.STANCE.bP, d2r(-22), s); out.grip = lerp(A.STANCE.grip, 0, s);
    out.aL = d2r(-40) + Math.cos(ph) * d2r(60) * s; out.rL = 0.32; out.yL = -0.42 + Math.max(0, Math.cos(ph)) * 0.12 * s;
  }
  return out;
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
function procWallRun(e, out) {
  procRun(e, out);
  out.roll = e.wallRoll || 0; out.hx = -Math.sign(e.wallRoll || 0) * 0.12;
  out.lean += d2r(6); out.hdP -= d2r(4);
  return out;
}
function procGather(e, out) {
  copyPose(A.GATHER, out);
  const L = e.gatherLevel || 0, t = e.time, tr = 0.012 + L * 0.008; // trembles harder as the debt compounds
  out.bP += Math.sin(t * 61) * tr; out.bY += Math.sin(t * 47) * tr;
  out.hy -= Math.min(0.12, L * 0.03);
  return out;
}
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
// Caster — floating, hands raised
A.C_STANCE = PD({ hy: 0, lean: 2, rR: 0.34, aR: 50, yR: -0.2, bY: 0, bP: 60, rL: 0.34, aL: -50, yL: -0.2, fRx: 0.08, fRz: 0.04, fRy: 0.1, fLx: -0.08, fLz: -0.02, fLy: 0.06 });
A.C_CAST = PD({ hy: 0, lean: -10, hdP: -10, rR: 0.3, aR: 40, yR: 0.36, bY: 0, bP: 80, rL: 0.3, aL: -40, yL: 0.36, fRx: 0.08, fRz: 0.04, fRy: 0.14, fLx: -0.08, fLz: -0.02, fLy: 0.06 });
A.C_THROW = PD({ hy: 0, lean: 16, hdP: 6, rR: 0.6, aR: 8, yR: -0.1, bY: 0, bP: 0, rL: 0.4, aL: -30, yL: -0.2, fRx: 0.08, fRz: 0.02, fRy: 0.1, fLx: -0.08, fLz: -0.06, fLy: 0.06 });
A.C_BEAM = PD({ hy: 0, lean: -4, rR: 0.56, aR: 6, yR: -0.1, bY: 0, bP: 0, rL: 0.56, aL: -6, yL: -0.1, fRx: 0.08, fRz: 0.02, fRy: 0.1, fLx: -0.08, fLz: -0.06, fLy: 0.02 });

function procEnemyWalk(e, out) {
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
