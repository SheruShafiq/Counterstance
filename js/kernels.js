'use strict';
// ─── Kernels: the work a worker can do (CS-139, 2026-10-13; js/jobs.js runs them) ───────────────────────────────────────────────────────
// The user: "get the worker up and working, and don't just build it for one isolated case but as a reusable system that we can easily scale
// with as many things as we feel like". A kernel is plain math on numbers and typed arrays: KERNELS.name = function name(a) { ... }. The same
// function runs on the main thread (no workers, or a job too small to send) or in a worker (Jobs builds each worker from these functions'
// own source), so the result is the same either way. The rules that make that true:
//   · self-contained: nothing from outside but its argument a and Math (no THREE, no Settings, no game state; helpers go inside it);
//   · it writes only into arrays it was given; the arrays a worker writes must be Jobs.f32 / Jobs.i32 (shared memory when isolated);
//   · a kernel returns nothing for Jobs.run (it fills arrays), and a value (cloned back) for Jobs.async.
// A new job: add a kernel here, then Jobs.run('name', args) where the work was. Nothing else to wire.
self.KERNELS = self.KERNELS || {};

// The cloth (the heroes' trousers, dress.js; was Fig.clothStep, moved here unchanged). A Verlet garment: integrate (the air, gravity, the
// drawn shape remembered near the top), then twice: distances down and round it (and two apart for the bend), out of the leg's capsules,
// above the floor, within its tether of the drawn shape. a: { R, C, S, closed, X, Xp, N, W, RV, RA, RB, RC, T (the drawn shape this frame),
// caps (8 floats a capsule), ncaps, floorY, dt, st (Float64Array [ct]: its flutter clock), warm, the cloth's numbers, wind, airX, airZ }
KERNELS.cloth = function cloth(a) {
  const R = a.R, C = a.C, S = a.S, T = a.T, X = a.X, Xp = a.Xp, W = a.W, RV = a.RV, RA = a.RA, RB = a.RB, RC = a.RC, N = a.N, caps = a.caps, nc = a.ncaps, bend = a.bend;
  const L3 = (p, q) => { const x = T[p] - T[q], y = T[p + 1] - T[q + 1], z = T[p + 2] - T[q + 2]; return Math.sqrt(x * x + y * y + z * z); };
  const dist = (p, q, rest, wa, wb) => { // two particles at their drawn distance (the inverse masses wa, wb: a pinned one doesn't move)
    const dx = X[q] - X[p], dy = X[q + 1] - X[p + 1], dz = X[q + 2] - X[p + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, c = (d - rest) / (d * (wa + wb));
    X[p] += dx * c * wa; X[p + 1] += dy * c * wa; X[p + 2] += dz * c * wa; X[q] -= dx * c * wb; X[q + 1] -= dy * c * wb; X[q + 2] -= dz * c * wb;
  };
  const pushOut = (k, o) => { // out of a tapered capsule (a bone and its flesh): caps[o..o+7] = ax, ay, az, bx, by, bz, ra, rb
    const abx = caps[o + 3] - caps[o], aby = caps[o + 4] - caps[o + 1], abz = caps[o + 5] - caps[o + 2], t = Math.min(1, Math.max(0, ((X[k] - caps[o]) * abx + (X[k + 1] - caps[o + 1]) * aby + (X[k + 2] - caps[o + 2]) * abz) / (abx * abx + aby * aby + abz * abz || 1e-9)));
    const qx = caps[o] + abx * t, qy = caps[o + 1] + aby * t, qz = caps[o + 2] + abz * t, dx = X[k] - qx, dy = X[k + 1] - qy, dz = X[k + 2] - qz, d2 = dx * dx + dy * dy + dz * dz, r = caps[o + 6] + (caps[o + 7] - caps[o + 6]) * t;
    if (d2 < r * r && d2 > 1e-12) { const f = r / Math.sqrt(d2); X[k] = qx + dx * f; X[k + 1] = qy + dy * f; X[k + 2] = qz + dz * f; }
  };
  const normals = () => { // the cloth's normal at each particle, from its neighbours round the ring and down the garment (only its line matters to the air)
    for (let i = 0; i < R; i++) {
      const im = Math.max(0, i - 1) * C, ip = Math.min(R - 1, i + 1) * C;
      for (let j = 0; j < C; j++) {
        const k = (i * C + j) * 3; if (a.closed && j === S) { N[k] = N[i * C * 3]; N[k + 1] = N[i * C * 3 + 1]; N[k + 2] = N[i * C * 3 + 2]; continue; }
        const jm = a.closed ? (j + S - 1) % S : Math.max(0, j - 1), jp = a.closed ? (j + 1) % S : Math.min(C - 1, j + 1), p = (i * C + jm) * 3, q = (i * C + jp) * 3, c = (im + j) * 3, d = (ip + j) * 3;
        const ux = X[q] - X[p], uy = X[q + 1] - X[p + 1], uz = X[q + 2] - X[p + 2], vx = X[d] - X[c], vy = X[d + 1] - X[c + 1], vz = X[d + 2] - X[c + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; N[k] = nx / L; N[k + 1] = ny / L; N[k + 2] = nz / L;
      }
    }
  };
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const k = (i * C + j) * 3; RA[i * S + j] = L3(k, (i * C + (j + 1) % S) * 3); RV[i * S + j] = i ? L3(k, k - C * 3) : 0; if (bend) { RB[i * S + j] = i > 1 ? L3(k, k - C * 6) : 0; RC[i * S + j] = L3(k, (i * C + (j + 2) % S) * 3); } } // the drawn lengths, once a frame (and two apart, for the bend)
  if (!a.warm || Math.abs(X[0] - T[0]) + Math.abs(X[1] - T[1]) + Math.abs(X[2] - T[2]) > 1.5) { X.set(T); Xp.set(T); }
  // (calm, Vee's animation pass, 2026-10-15: the Verlet velocity assumed each step as long as the last, and frames wobble; scaled by the
  // steps' ratio now (tcv, st[1] the last step). The rest of the calm is the drawn cloth's smoothing (dress.js clothSmooth). The steps' rate,
  // the constraint passes, the tether's give and the flap are there to try (dress.js CLOTH_CALM): each measured no better)
  const calm = !!a.calm, cc = a.cc || {}, dt = a.dt, hz = calm ? cc.hz ?? 120 : 120, steps = Math.max(1, Math.min(calm ? 8 : 4, Math.round(dt * hz))), h = dt / steps, g = 9.8 * a.grav * h * h, kd = Math.min(1, a.drag * h), ax = a.wind * h, tether = a.max, shape = a.shape;
  const dmp = 1 - a.damp, air = a.air, kn = air * h * h, kt = air * 0.12 * h * h, fk = a.flap * h * h * (calm ? cc.flap ?? 1 : 1), wx = a.airX, wz = a.airZ, st = a.st;
  const iters = calm ? cc.iters ?? 2 : 2, tetherK = calm ? cc.tether ?? 1 : 1, tcv = calm && cc.tcv !== false;
  for (let s = 0; s < steps; s++) {
    if (air) { st[0] += h; normals(); }
    for (let i = 0; i < R; i++) { // integrate: the air (above), gravity, the drawn shape remembered near the top
      const w = W[i], hold = a.hold ? (1 - w) ** 3 * a.hold : (1 - w) * (1 - w) * 0.6, k0 = shape + hold;
      for (let j = 0; j < C; j++) {
        const k = (i * C + j) * 3;
        if (w < 0.002) { Xp[k] = X[k] = T[k]; Xp[k + 1] = X[k + 1] = T[k + 1]; Xp[k + 2] = X[k + 2] = T[k + 2]; continue; }
        let vx = X[k] - Xp[k], vy = X[k + 1] - Xp[k + 1], vz = X[k + 2] - Xp[k + 2];
        if (tcv && st[1] > 0) { const q = Math.min(2, h / st[1]); vx *= q; vy *= q; vz *= q; }
        if (air) {
          const rx = vx / h - wx, ry = vy / h, rz = vz / h - wz, nx = N[k], ny = N[k + 1], nz = N[k + 2], vn = rx * nx + ry * ny + rz * nz, sp = Math.sqrt(rx * rx + ry * ry + rz * rz);
          const f = -kn * vn + fk * sp * w * Math.sin(st[0] * 15 - j * 0.85 - i * 0.55), tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz;
          vx += nx * f - tx * kt; vy += ny * f - ty * kt; vz += nz * f - tz * kt;
        } else { vx += (ax - vx) * kd; vy -= vy * kd; vz -= vz * kd; }
        Xp[k] = X[k]; Xp[k + 1] = X[k + 1]; Xp[k + 2] = X[k + 2];
        X[k] += vx * dmp + (T[k] - X[k]) * k0; X[k + 1] += vy * dmp - g * w + (T[k + 1] - X[k + 1]) * k0; X[k + 2] += vz * dmp + (T[k + 2] - X[k + 2]) * k0;
      }
    }
    if (calm) st[1] = h;
    for (let it = 0; it < iters; it++) {
      for (let i = 1; i < R; i++) { const wa = W[i - 1], wb = W[i]; if (wa + wb < 0.004) continue; for (let j = 0; j < S; j++) dist(((i - 1) * C + j) * 3, (i * C + j) * 3, RV[i * S + j], wa, wb); } // down the garment
      for (let i = 0; i < R; i++) { const w = W[i]; if (w < 0.002) continue; for (let j = 0; j < S; j++) dist((i * C + j) * 3, (i * C + (j + 1) % S) * 3, RA[i * S + j], w, w); } // round it
      // (cloth.bend, 2026-10-06, night: points two apart held part of the way to their drawn distance, down it and round it, so it folds in
      // soft waves; free, it buckled into crumples whose insides caught the rim as specks)
      if (bend) { for (let i = 2; i < R; i++) { const wa = W[i - 2] * bend, wb = W[i] * bend; if (wa + wb < 0.004) continue; for (let j = 0; j < S; j++) dist(((i - 2) * C + j) * 3, (i * C + j) * 3, RB[i * S + j], wa, wb); }
        for (let i = 0; i < R; i++) { const w = W[i] * bend * a.bendU; if (w < 0.002) continue; for (let j = 0; j < S; j++) dist((i * C + j) * 3, (i * C + (j + 2) % S) * 3, RC[i * S + j], w, w); } }
      for (let i = 0; i < R; i++) { // the leg inside it, the floor, the tether
        const w = W[i]; if (w < 0.002) continue; const mx = tether * w;
        for (let j = 0; j < S; j++) {
          const k = (i * C + j) * 3; for (let c = 0; c < nc; c++) pushOut(k, c * 8); if (X[k + 1] < a.floorY) X[k + 1] = a.floorY;
          const dx = X[k] - T[k], dy = X[k + 1] - T[k + 1], dz = X[k + 2] - T[k + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > mx * mx) { const d = Math.sqrt(d2); const f = 1 - (1 - mx / d) * tetherK; X[k] = T[k] + dx * f; X[k + 1] = T[k + 1] + dy * f; X[k + 2] = T[k + 2] + dz * f; }
        }
      }
    }
  }
  if (a.closed) for (let i = 0; i < R; i++) { const p = i * C * 3, q = (i * C + S) * 3; X[q] = X[p]; X[q + 1] = X[p + 1]; X[q + 2] = X[p + 2]; }
};
