import { lerp, clamp } from './util.js';

// A pose is a flat array. Hands and feet are targets in body space (x = the figure's
// left, y = up, z = forward); arms and legs are solved to reach them.
export const N = 37;
export const I = { hip: 0, tilt: 3, head: 6, hL: 8, hR: 11, fL: 14, fR: 17, eL: 20, eR: 23, kL: 26, kR: 29, wpn: 32, root: 35 };
const LEN = { hip: 3, tilt: 3, head: 2, hL: 3, hR: 3, fL: 3, fR: 3, eL: 3, eR: 3, kL: 3, kR: 3, wpn: 3, root: 2 };
const DEF = {
  hip: [0, 0.95, 0], tilt: [0, 0, 0], head: [0, 0],
  hL: [0.21, 0.83, 0.04], hR: [-0.21, 0.83, 0.04],
  fL: [0.1, 0.05, 0.02], fR: [-0.1, 0.05, -0.02],
  eL: [0.45, -0.35, -1], eR: [-0.45, -0.35, -1],
  kL: [0.18, 0, 1], kR: [-0.18, 0, 1],
  wpn: [0, -0.9, 0.4], root: [0, 0],
};

export function P(o = {}) {
  const a = new Float32Array(N);
  for (const k in DEF) {
    const src = o[k] || DEF[k];
    for (let i = 0; i < LEN[k]; i++) a[I[k] + i] = src[i];
  }
  if (!o.head) { a[6] = -a[3] * 0.55; a[7] = -a[4] * 0.9; }   // keep the eyes on the fight
  return a;
}
export function mirror(p) {
  const a = new Float32Array(p);
  const swap = (i, j) => { for (let k = 0; k < 3; k++) { const t = a[i + k]; a[i + k] = a[j + k]; a[j + k] = t; } a[i] = -a[i]; a[j] = -a[j]; };
  swap(I.hL, I.hR); swap(I.fL, I.fR); swap(I.eL, I.eR); swap(I.kL, I.kR);
  a[0] = -a[0]; a[4] = -a[4]; a[5] = -a[5]; a[7] = -a[7]; a[32] = -a[32]; a[36] = -a[36];
  return a;
}
export function mixPose(out, a, b, t) { for (let i = 0; i < N; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; }
const UPPER = new Uint8Array(N);
for (const k of ['tilt', 'head', 'hL', 'hR', 'eL', 'eR', 'wpn']) for (let i = 0; i < LEN[k]; i++) UPPER[I[k] + i] = 1;
// Lay `over` on top of `base`: whole body, or only torso/arms/head so the legs keep running.
export function layer(out, base, over, w, upperOnly) {
  for (let i = 0; i < N; i++) {
    const t = upperOnly && !UPPER[i] ? 0 : w;
    out[i] = base[i] + (over[i] - base[i]) * t;
  }
  return out;
}
const set3 = (o, i, x, y, z) => { o[i] = x; o[i + 1] = y; o[i + 2] = z; };

export const POSE = {
  stand: P(),
  casual: P({ hip: [0.02, 0.95, 0], tilt: [0.02, 0.12, 0.03], hL: [0.22, 0.84, 0.06], hR: [-0.2, 0.84, 0], fL: [0.1, 0.05, 0.06], fR: [-0.12, 0.05, -0.05] }),
  lean: P({ hip: [0.05, 0.94, -0.02], tilt: [-0.06, 0.2, 0.08], hL: [0.1, 1.12, 0.2], hR: [-0.06, 1.08, 0.22], eL: [1, -0.5, 0], eR: [-1, -0.5, 0], fL: [0.12, 0.05, 0.1], fR: [-0.1, 0.05, -0.04] }),

  // ---- air and ground ----
  jump: P({ hip: [0, 1.0, 0], tilt: [0.12, 0, 0], hL: [0.3, 1.5, 0.12], hR: [-0.3, 1.0, -0.25], fL: [0.1, 0.48, 0.22], fR: [-0.1, 0.12, -0.28] }),
  tuck: P({ hip: [0, 1.0, 0], tilt: [0.5, 0, 0], hL: [0.24, 0.85, 0.3], hR: [-0.24, 0.85, 0.3], fL: [0.1, 0.55, 0.22], fR: [-0.1, 0.5, 0.2] }),
  fall: P({ hip: [0, 1.0, 0], tilt: [0.22, 0, 0], hL: [0.48, 1.45, -0.1], hR: [-0.48, 1.4, -0.1], fL: [0.14, 0.32, 0.16], fR: [-0.14, 0.16, -0.22] }),
  land: P({ hip: [0, 0.52, 0], tilt: [0.55, 0, 0], head: [-0.2, 0], hL: [0.3, 0.2, 0.34], hR: [-0.4, 0.95, -0.32], fL: [0.22, 0.05, 0.26], fR: [-0.22, 0.05, -0.22] }),
  slide: P({ hip: [0, 0.34, -0.1], tilt: [-0.85, 0, 0.12], head: [0.75, 0], fL: [0.1, 0.1, 0.78], fR: [-0.16, 0.08, 0.26], kR: [-0.3, 1, 0.3], kL: [0.2, 1, 0.4], hL: [0.32, 0.22, -0.36], hR: [-0.36, 0.72, 0.2] }),
  wallL: P({ tilt: [0.3, 0, -0.1], hL: [0.42, 1.25, 0.12], hR: [-0.36, 1.0, -0.3], root: [0, -0.5] }),
  dive: P({ hip: [0, 0.95, 0], tilt: [0, 0, 0], head: [-0.5, 0], hL: [0.06, 1.78, 0.14], hR: [-0.06, 1.82, 0.16], eL: [1, 0, 0.2], eR: [-1, 0, 0.2], fL: [0.07, 0.02, -0.12], fR: [-0.07, 0.1, -0.02], wpn: [0, 1, 0.12], root: [2.75, 0] }),
  hook: P({ hip: [0, 0.98, 0], tilt: [0.25, 0.25, 0], hL: [0.14, 1.82, 0.42], hR: [-0.32, 0.8, -0.3], fL: [0.1, 0.32, -0.2], fR: [-0.1, 0.14, -0.46], wpn: [-0.2, -0.2, -1], root: [0.5, 0] }),
  hurt: P({ hip: [0, 0.85, -0.2], tilt: [-0.45, 0.3, 0], head: [-0.3, 0], hL: [0.5, 1.2, 0.1], hR: [-0.46, 1.0, -0.2], fL: [0.14, 0.05, 0.22], fR: [-0.16, 0.05, -0.3] }),
  mend: P({ hip: [0, 0.9, 0], tilt: [0.22, 0, 0], head: [0.35, 0], hL: [-0.1, 1.24, 0.2], hR: [0.1, 1.18, 0.22], eL: [0.6, -1, 0], eR: [-0.6, -1, 0] }),
  embrace: P({ hip: [0, 0.93, 0.08], tilt: [0.16, 0, 0.04], head: [0.3, 0.3], hL: [0.24, 1.36, 0.52], hR: [-0.24, 1.3, 0.52], eL: [1, -0.4, 0], eR: [-1, -0.4, 0], fL: [0.1, 0.05, 0.12], fR: [-0.1, 0.05, -0.1], wpn: [0.6, 0.75, 0.3] }),
  kneel: P({ hip: [0, 0.5, 0], tilt: [0.3, 0, 0], head: [0.5, 0], fL: [0.14, 0.05, 0.3], fR: [-0.14, 0.06, -0.38], kR: [-0.1, -0.6, 1], hL: [0.24, 0.42, 0.3], hR: [-0.22, 0.42, 0.24] }),
  sit: P({ hip: [0, 0.5, 0], tilt: [0.04, 0, 0], head: [0, 0], fL: [0.1, 0.05, 0.42], fR: [-0.1, 0.05, 0.42], hL: [0.12, 0.6, 0.3], hR: [-0.12, 0.6, 0.3] }),

  // ---- the dance ----
  sway1: P({ hip: [0.06, 0.92, 0], tilt: [0, 0.2, 0.1], hL: [0.36, 1.58, 0.1], hR: [-0.3, 1.25, 0.2], fL: [0.14, 0.05, 0.04], fR: [-0.1, 0.09, -0.04] }),
  sway2: P({ hip: [0, 0.88, 0.02], tilt: [0.08, -0.25, 0], hL: [0.3, 1.05, 0.25], hR: [-0.32, 1.02, 0.22], fL: [0.12, 0.05, 0.02], fR: [-0.12, 0.05, 0.02] }),
  sway3: P({ hip: [0, 0.96, 0], tilt: [-0.06, 0, 0], hL: [0.2, 1.86, 0.06], hR: [-0.2, 1.86, 0.06], eL: [1, 0, 0], eR: [-1, 0, 0], fL: [0.1, 0.05, 0], fR: [-0.1, 0.05, 0] }),
  offer: P({ hip: [0, 0.93, 0.04], tilt: [0.08, 0.3, 0], hR: [-0.06, 1.28, 0.6], hL: [0.3, 0.95, -0.12], fL: [0.12, 0.05, -0.12], fR: [-0.1, 0.05, 0.2] }),
  offerWind: P({ hip: [0, 0.94, -0.04], tilt: [-0.04, -0.5, 0], hR: [-0.42, 1.2, -0.12], hL: [0.26, 1.0, 0.16], fL: [0.12, 0.05, 0.1], fR: [-0.1, 0.05, -0.12] }),
  meet: P({ hip: [0, 0.93, 0.04], tilt: [0.08, -0.3, 0], hL: [0.06, 1.28, 0.6], hR: [-0.3, 0.95, -0.12], fL: [0.1, 0.05, 0.2], fR: [-0.12, 0.05, -0.12], wpn: [-0.2, -0.6, -0.8] }),
  twirl: P({ hip: [0, 0.99, 0], tilt: [-0.08, 0, 0], hR: [-0.04, 1.92, 0.12], hL: [0.36, 1.1, 0], fL: [0.06, 0.05, 0], fR: [-0.1, 0.3, -0.12], wpn: [-0.3, -0.5, -0.8] }),

  // ---- Vee ----
  veeGuard: P({ hip: [0, 0.9, 0], tilt: [0.05, -0.35, 0], hR: [-0.28, 0.86, 0.2], wpn: [0.25, -0.5, 0.83], hL: [0.26, 0.96, -0.05], fL: [0.12, 0.05, 0.22], fR: [-0.16, 0.05, -0.24] }),
  veeCalm: P({ hip: [0.02, 0.95, 0], tilt: [0.02, 0.1, 0.02], hL: [0.2, 1.0, 0.1], eL: [1, -0.3, -0.6], hR: [-0.2, 0.84, 0], fL: [0.09, 0.05, 0.06], fR: [-0.11, 0.05, -0.05] }),
  veeWind1: P({ hip: [0, 0.9, 0], tilt: [-0.05, -0.7, 0], hR: [-0.45, 1.55, -0.25], wpn: [-0.3, 0.6, -0.75], hL: [0.2, 1.1, 0.25], fL: [0.12, 0.05, 0.25], fR: [-0.15, 0.05, -0.25] }),
  veeHit1: P({ hip: [0.05, 0.8, 0.12], tilt: [0.3, 0.7, 0], hR: [0.38, 0.82, 0.3], wpn: [0.7, -0.65, 0.1], hL: [-0.1, 1.0, -0.32], fL: [0.14, 0.05, 0.5], fR: [-0.2, 0.05, -0.5] }),
  veeHit2: P({ hip: [-0.05, 0.82, 0.1], tilt: [0.15, -0.8, 0], hR: [-0.56, 1.2, 0], wpn: [-0.95, 0.05, -0.3], hL: [0.15, 1.05, 0.3], fL: [0.2, 0.05, 0.35], fR: [-0.25, 0.05, -0.35] }),
  veeHit3: P({ hip: [0, 1.02, 0.1], tilt: [-0.2, -0.4, 0.1], head: [-0.3, 0.3], hR: [-0.44, 1.5, 0.06], wpn: [-0.77, 0.63, -0.15], hL: [0.36, 0.9, -0.2], fL: [0.1, 0.05, 0.1], fR: [-0.12, 0.36, -0.36] }),
  veeParryHi: P({ hip: [0, 0.86, -0.05], tilt: [-0.1, 0.3, 0], hR: [-0.12, 1.55, 0.36], wpn: [0.9, 0.25, 0.3], hL: [0.3, 1.36, 0.32], eL: [1, -0.4, 0], fL: [0.15, 0.05, 0.15], fR: [-0.18, 0.05, -0.3] }),
  veeParryMid: P({ hip: [0, 0.88, -0.05], tilt: [0.05, -0.5, 0], hR: [-0.25, 1.15, 0.42], wpn: [0.35, 0.9, 0.25], hL: [0.25, 1.0, 0], fL: [0.14, 0.05, 0.2], fR: [-0.18, 0.05, -0.26] }),
  veeParryLow: P({ hip: [0, 0.78, 0], tilt: [0.25, 0.4, 0], hR: [0.05, 0.86, 0.46], wpn: [0.55, -0.75, 0.35], hL: [0.3, 1.1, -0.1], fL: [0.16, 0.05, 0.3], fR: [-0.2, 0.05, -0.3] }),
  veeThrough: P({ hip: [0, 0.74, 0.1], tilt: [0.42, 0.5, 0], head: [0.2, -0.3], hR: [-0.5, 0.9, -0.42], wpn: [-0.6, 0.12, -0.8], hL: [0.3, 0.9, 0.3], fL: [0.14, 0.05, 0.56], fR: [-0.2, 0.05, -0.56] }),
  veeSheath: P({ hip: [0, 0.9, 0], tilt: [0.1, 0.3, 0], head: [0.25, 0], hR: [0.1, 0.98, 0.2], wpn: [0.3, -0.2, -0.93], hL: [0.2, 0.95, 0.05], fL: [0.12, 0.05, 0.1], fR: [-0.14, 0.05, -0.16] }),

  // ---- Clyde ----
  clydeGuard: P({ hip: [0, 0.9, 0], tilt: [0.12, -0.3, 0], hR: [-0.25, 0.95, 0.12], wpn: [0.35, -0.15, 0.92], hL: [-0.12, 0.89, 0.47], fL: [0.16, 0.05, 0.2], fR: [-0.18, 0.05, -0.2] }),
  clydeCalm: P({ hip: [0.02, 0.95, 0], tilt: [0.02, -0.1, -0.03], hL: [0.22, 0.84, 0.04], hR: [-0.22, 0.84, 0.04], fL: [0.12, 0.05, 0.04], fR: [-0.13, 0.05, -0.05] }),
  clydeFire: P({ hip: [0, 0.84, -0.1], tilt: [-0.18, -0.45, 0], hR: [-0.25, 1.42, 0.1], wpn: [0, 0.5, 0.87], hL: [0.14, 1.22, 0.36], fL: [0.2, 0.05, 0.28], fR: [-0.24, 0.05, -0.34] }),
  clydeParryA: P({ hip: [0, 0.84, -0.04], tilt: [-0.05, 0.2, 0], hR: [-0.05, 1.3, 0.36], wpn: [0.85, 0.5, 0.1], hL: [0.29, 1.5, 0.39], fL: [0.2, 0.05, 0.18], fR: [-0.22, 0.05, -0.28] }),
  clydeParryB: P({ hip: [0, 0.82, -0.04], tilt: [0.12, -0.3, 0], hR: [-0.25, 1.35, 0.32], wpn: [0.7, -0.6, 0.2], hL: [0.07, 1.08, 0.4], fL: [0.2, 0.05, 0.2], fR: [-0.22, 0.05, -0.26] }),
  clydeBrace: P({ hip: [0, 0.72, 0], tilt: [0.3, -0.4, 0], hR: [-0.24, 0.98, 0.16], wpn: [0, 0, 1], hL: [-0.18, 0.96, 0.56], fL: [0.26, 0.05, 0.36], fR: [-0.28, 0.05, -0.4] }),
  clydeBlown: P({ hip: [0, 0.78, -0.22], tilt: [-0.5, -0.3, 0], head: [0.3, 0.2], hR: [-0.3, 1.62, -0.05], wpn: [0, 0.85, 0.5], hL: [0.42, 1.25, 0.1], fL: [0.2, 0.05, 0.4], fR: [-0.22, 0.05, -0.2] }),
  clydeStock: P({ hip: [0, 0.84, 0.14], tilt: [0.3, 0.7, 0], hR: [0.1, 1.25, 0.56], wpn: [0.5, 0.3, -0.8], hL: [0.3, 1.0, -0.2], fL: [0.14, 0.05, 0.42], fR: [-0.18, 0.05, -0.4] }),

  // ---- the turned, and anyone else who throws a hand ----
  slack: P({ hip: [0, 0.91, 0], tilt: [0.26, 0, 0.07], head: [0.3, 0.1], hL: [0.22, 0.72, 0.12], hR: [-0.22, 0.72, 0.14], fL: [0.09, 0.05, 0.02], fR: [-0.1, 0.05, -0.02] }),
  windR: P({ hip: [0, 0.86, -0.05], tilt: [0, -0.8, 0], hR: [-0.5, 1.3, -0.35], hL: [0.2, 1.15, 0.3], fL: [0.12, 0.05, 0.25], fR: [-0.15, 0.05, -0.25] }),
  hitR: P({ hip: [0, 0.82, 0.15], tilt: [0.3, 0.75, 0], hR: [0.22, 1.22, 0.64], hL: [0.3, 1.0, -0.25], fL: [0.12, 0.05, 0.4], fR: [-0.15, 0.05, -0.4] }),
  windUp: P({ hip: [0, 1.0, 0], tilt: [-0.35, 0, 0], hR: [-0.15, 1.9, -0.2], hL: [0.15, 1.9, -0.2], eL: [1, 0, -0.3], eR: [-1, 0, -0.3], fL: [0.14, 0.05, 0.1], fR: [-0.14, 0.05, -0.1] }),
  hitDown: P({ hip: [0, 0.75, 0.15], tilt: [0.7, 0, 0], hR: [-0.1, 0.62, 0.62], hL: [0.1, 0.62, 0.62], fL: [0.16, 0.05, 0.3], fR: [-0.16, 0.05, -0.3] }),
  lunge: P({ hip: [0, 0.8, 0.35], tilt: [0.9, 0, 0], head: [-0.7, 0], hL: [0.3, 0.9, -0.3], hR: [-0.3, 0.9, -0.3], fL: [0.12, 0.05, 0.3], fR: [-0.12, 0.05, -0.5] }),
  stagger: P({ hip: [0, 0.85, -0.25], tilt: [-0.5, 0.2, 0.15], head: [-0.4, 0], hL: [0.5, 1.3, -0.1], hR: [-0.55, 1.1, -0.2], fL: [0.15, 0.05, 0.2], fR: [-0.15, 0.05, -0.35] }),
  crawl: P({ hip: [0, 0.3, 0], tilt: [1.3, 0, 0], head: [-0.9, 0], hL: [0.25, 0.08, 0.7], hR: [-0.25, 0.08, 0.4], fL: [0.12, 0.08, -0.7], fR: [-0.12, 0.08, -0.8] }),
  aimArm: P({ hip: [0, 0.92, 0], tilt: [0.04, -0.4, 0], hR: [-0.14, 1.38, 0.62], hL: [0.24, 0.9, 0], fL: [0.12, 0.05, 0.16], fR: [-0.14, 0.05, -0.2] }),
  held: P({ hip: [0, 0.9, 0], tilt: [0.1, 0, 0], head: [0.2, 0], hL: [0.5, 1.02, 0.1], hR: [-0.5, 1.02, 0.1], eL: [0.3, 1, 0], eR: [-0.3, 1, 0], fL: [0.16, 0.05, 0], fR: [-0.16, 0.05, 0] }),
  cast: P({ hip: [0, 0.96, 0], tilt: [-0.12, 0, 0], head: [-0.15, 0], hL: [0.62, 1.5, 0.1], hR: [-0.62, 1.5, 0.1], wpn: [0, 1, 0], fL: [0.1, 0.05, 0], fR: [-0.1, 0.05, 0] }),
  priest: P({ hip: [0, 0.96, 0], tilt: [0, 0, 0], hL: [0.05, 0.96, 0.2], hR: [-0.05, 0.96, 0.2], eL: [1, -0.4, 0], eR: [-1, -0.4, 0], wpn: [0, 1, 0], fL: [0.08, 0.05, 0], fR: [-0.08, 0.05, 0] }),
  staffGuard: P({ hip: [0, 0.94, 0], tilt: [0, -0.2, 0], hR: [-0.26, 1.05, 0.2], hL: [0.2, 0.9, 0.02], wpn: [0.1, 1, 0.1], fL: [0.1, 0.05, 0.1], fR: [-0.1, 0.05, -0.1] }),
};
POSE.wallR = mirror(POSE.wallL);
POSE.windL = mirror(POSE.windR);
POSE.hitL = mirror(POSE.hitR);
POSE.sway4 = mirror(POSE.sway1);
POSE.meetR = mirror(POSE.meet);
POSE.offerL = mirror(POSE.offer);
POSE.offerWindL = mirror(POSE.offerWind);

// Blade smears. c = centre, d0 = where the edge starts, dm = a direction it passes through.
export const ARC = {
  vee1: { c: [0, 1.2, 0.15], d0: [-0.55, 0.75, 0.35], dm: [0.2, 0.1, 1], sweep: 2.6, r0: 0.5, r1: 1.7 },
  vee2: { c: [0, 1.2, 0.1], d0: [0.9, 0, 0.3], dm: [0, 0.05, 1], sweep: 3.3, r0: 0.5, r1: 1.75 },
  vee3: { c: [0, 1.1, 0.15], d0: [0.75, -0.6, 0.25], dm: [0, 0.1, 1], sweep: 3.0, r0: 0.55, r1: 1.95 },
  hookR: { c: [0, 1.25, 0.1], d0: [-0.9, 0, 0.1], dm: [0, 0, 1], sweep: 2.3, r0: 0.3, r1: 0.85 },
  hookL: { c: [0, 1.25, 0.1], d0: [0.9, 0, 0.1], dm: [0, 0, 1], sweep: 2.3, r0: 0.3, r1: 0.85 },
  down: { c: [0, 1.2, 0.1], d0: [0, 0.95, -0.2], dm: [0, 0.2, 1], sweep: 2.4, r0: 0.35, r1: 0.95 },
};

// Procedural run. ph = stride phase, amt = how much it is moving at all, k = sprint amount,
// ang = direction of travel relative to facing.
export function loco(out, ph, amt, k, style, ang = 0) {
  const s = Math.sin(ph), c = Math.cos(ph);
  const A = lerp(0.2, 0.52, k) * amt, lift = lerp(0.1, 0.34, k) * amt;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const zL = A * c, zR = -A * c;
  set3(out, I.fL, 0.1 + sa * zL, 0.05 + Math.max(0, -s) * lift, ca * zL - 0.04 * k);
  set3(out, I.fR, -0.1 + sa * zR, 0.05 + Math.max(0, s) * lift, ca * zR - 0.04 * k);
  set3(out, I.kL, 0.18, 0, 1); set3(out, I.kR, -0.18, 0, 1);
  set3(out, I.eL, 0.45, -0.35, -1); set3(out, I.eR, -0.45, -0.35, -1);
  const bob = Math.cos(2 * ph) * lerp(0.012, 0.035, k) * amt;
  let pitch = lerp(0.06, 0.4, k) * amt, hipY = lerp(0.94, 0.89, k * amt) + bob, twist = 0.16 * c * amt, roll = 0;
  const B = lerp(0.16, 0.34, k) * amt, hy = lerp(0.86, 1.04, k * amt);
  let hLx = 0.24, hLy = hy + 0.05 * c * amt, hLz = 0.05 - B * c;
  let hRx = -0.24, hRy = hy - 0.05 * c * amt, hRz = 0.05 + B * c;
  let wx = 0, wy = -0.9, wz = 0.4;
  if (style === 'vee') {
    // blade low and behind; at a sprint both arms trail
    pitch = lerp(0.08, 0.62, k) * amt; hipY -= 0.03 * k * amt;
    const t = k * amt;
    hRx = lerp(-0.3, -0.34, t); hRy = lerp(0.86, 1.02, t); hRz = lerp(-0.1 + 0.1 * c * amt, -0.46, t);
    hLx = lerp(hLx, 0.32, t); hLy = lerp(hLy, 1.04, t); hLz = lerp(hLz, -0.46, t);
    wx = lerp(-0.15, -0.12, t); wy = lerp(-0.4, 0.14, t); wz = lerp(-0.9, -1, t);
  } else if (style === 'clyde') {
    pitch = lerp(0.1, 0.34, k) * amt; hipY -= 0.02;
    const sw = 0.05 * c * amt;
    hRx = -0.2 + sw; hRy = 1.05 + bob * 2; hRz = 0.16;
    wx = 0.75; wy = 0.45; wz = 0.45;
    hLx = hRx + wx * 0.4; hLy = hRy + wy * 0.4; hLz = hRz + wz * 0.4;
  } else if (style === 'turned') {
    pitch = lerp(0.24, 0.5, k) * amt + 0.2 * (1 - amt); roll = 0.08;
    hLx = 0.26; hLy = 0.78; hLz = 0.1 - 0.3 * k * amt + 0.06 * c;
    hRx = -0.26; hRy = 0.76; hRz = 0.12 - 0.3 * k * amt - 0.06 * c;
  } else if (style === 'priest') {
    pitch = 0.02; twist *= 0.3;
    hLx = 0.05; hLy = 0.96; hLz = 0.2; hRx = -0.05; hRy = 0.96; hRz = 0.2;
    set3(out, I.eL, 1, -0.4, 0); set3(out, I.eR, -1, -0.4, 0);
    wx = 0; wy = 1; wz = 0;
  }
  set3(out, I.hip, 0, hipY, 0.03 * k * amt);
  set3(out, I.tilt, pitch, twist, roll);
  out[6] = -pitch * 0.55 + (style === 'turned' ? 0.25 : 0); out[7] = -twist * 0.9;
  set3(out, I.hL, hLx, hLy, hLz); set3(out, I.hR, hRx, hRy, hRz);
  set3(out, I.wpn, wx, wy, wz);
  out[35] = 0; out[36] = 0;
  return out;
}

// Clyde's aim: the gun follows the camera's pitch.
export function aimPose(out, pitch, recoil = 0) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const dx = 0, dy = sp, dz = cp;
  set3(out, I.hip, 0, 0.86, -0.04 * recoil);
  set3(out, I.tilt, 0.1 - pitch * 0.35 - 0.3 * recoil, -0.45, 0);
  out[6] = -pitch * 0.5; out[7] = 0.42;
  const hx = -0.2, hy = 1.3 + dy * 0.3 + 0.12 * recoil, hz = 0.06 + dz * 0.26 - 0.12 * recoil;
  set3(out, I.hR, hx, hy, hz);
  const ry = clamp(dy + recoil * 0.5, -1, 1), rz = dz;
  set3(out, I.wpn, dx, ry, rz);
  set3(out, I.hL, hx + 0.06, hy + ry * 0.36 - 0.03, hz + rz * 0.36);
  set3(out, I.fL, 0.2, 0.05, 0.3); set3(out, I.fR, -0.22, 0.05, -0.3);
  set3(out, I.kL, 0.18, 0, 1); set3(out, I.kR, -0.18, 0, 1);
  set3(out, I.eL, 0.45, -0.6, -0.4); set3(out, I.eR, -0.6, -0.35, -1);
  out[35] = 0; out[36] = 0;
  return out;
}
