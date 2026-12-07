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
  const pk = (a.pinK || 0) * h * h; // (a.pinK: a spring pulling the free cloth in toward (pinX, pinZ), 1/s²)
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
        if (pk) { vx += (a.pinX - X[k]) * pk * w; vz += (a.pinZ - X[k + 2]) * pk * w; } // (pin: the free cloth drawn in toward a point, Vee's coil; dress.js vPull)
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

// A dressed hero's body after its rings' frames (dress.js; moved here unchanged on 2026-11-04 so a worker can do it while the main thread
// draws the rest of the frame): the one skin (Skin.apply), the shells over it (Shell.apply), the trousers sewn onto the cloth (Trousers.apply)
// and the calm cloth's smoothing (clothSmooth). dress.js calls the same functions when it runs them itself, so the body is the same either way.
// skin a: { B: { F0, nS, p0, br, cnt, ii, ww, n, idx }, F, M, Q, pos, nor, s, bre }: every vertex to where its rows' frames carry it
KERNELS.skin = function skin(a) {
    const B = a.B, F = a.F, F0 = B.F0, M = a.M, Q = a.Q, s = a.s, bre = a.bre, is = 1 / s;
    for (let k = 0, nS = B.nS; k < nS; k++) {
      const o = k * 12, Xx = F[o + 3], Xy = F[o + 4], Xz = F[o + 5], Tx = F[o + 6], Ty = F[o + 7], Tz = F[o + 8], Zx = F[o + 9], Zy = F[o + 10], Zz = F[o + 11];
      const ax = F0[o + 3], ay = F0[o + 4], az = F0[o + 5], bx = F0[o + 6], by = F0[o + 7], bz = F0[o + 8], cx = F0[o + 9], cy = F0[o + 10], cz = F0[o + 11];
      // R = [X T Z][X0 T0 Z0]ᵀ (the ring's turn from the bind pose), t = C/s − R·C0
      const r00 = Xx * ax + Tx * bx + Zx * cx, r01 = Xx * ay + Tx * by + Zx * cy, r02 = Xx * az + Tx * bz + Zx * cz;
      const r10 = Xy * ax + Ty * bx + Zy * cx, r11 = Xy * ay + Ty * by + Zy * cy, r12 = Xy * az + Ty * bz + Zy * cz;
      const r20 = Xz * ax + Tz * bx + Zz * cx, r21 = Xz * ay + Tz * by + Zz * cy, r22 = Xz * az + Tz * bz + Zz * cz;
      const tx = F[o] * is - (r00 * F0[o] + r01 * F0[o + 1] + r02 * F0[o + 2]), ty = F[o + 1] * is - (r10 * F0[o] + r11 * F0[o + 1] + r12 * F0[o + 2]), tz = F[o + 2] * is - (r20 * F0[o] + r21 * F0[o + 1] + r22 * F0[o + 2]);
      M[o] = r00; M[o + 1] = r01; M[o + 2] = r02; M[o + 3] = r10; M[o + 4] = r11; M[o + 5] = r12; M[o + 6] = r20; M[o + 7] = r21; M[o + 8] = r22; M[o + 9] = tx; M[o + 10] = ty; M[o + 11] = tz;
      let qx, qy, qz, qw; const tr = r00 + r11 + r22;
      if (tr > 0) { const S = 0.5 / Math.sqrt(tr + 1); qw = 0.25 / S; qx = (r21 - r12) * S; qy = (r02 - r20) * S; qz = (r10 - r01) * S; }
      else if (r00 > r11 && r00 > r22) { const S = 2 * Math.sqrt(1 + r00 - r11 - r22); qw = (r21 - r12) / S; qx = 0.25 * S; qy = (r01 + r10) / S; qz = (r02 + r20) / S; }
      else if (r11 > r22) { const S = 2 * Math.sqrt(1 + r11 - r00 - r22); qw = (r02 - r20) / S; qx = (r01 + r10) / S; qy = 0.25 * S; qz = (r12 + r21) / S; }
      else { const S = 2 * Math.sqrt(1 + r22 - r00 - r11); qw = (r10 - r01) / S; qx = (r02 + r20) / S; qy = (r12 + r21) / S; qz = 0.25 * S; }
      const q8 = k * 8; Q[q8] = qx; Q[q8 + 1] = qy; Q[q8 + 2] = qz; Q[q8 + 3] = qw;
      Q[q8 + 4] = 0.5 * (tx * qw + ty * qz - tz * qy); Q[q8 + 5] = 0.5 * (ty * qw + tz * qx - tx * qz); Q[q8 + 6] = 0.5 * (tz * qw + tx * qy - ty * qx); Q[q8 + 7] = -0.5 * (tx * qx + ty * qy + tz * qz);
    }
    const P0 = B.p0, BR = B.br, cnt = B.cnt, II = B.ii, WW = B.ww, pos = a.pos, nor = a.nor;
    for (let v = 0, n = B.n; v < n; v++) {
      const v3 = v * 3, px = P0[v3] + BR[v3] * bre, py = P0[v3 + 1] + BR[v3 + 1] * bre, pz = P0[v3 + 2] + BR[v3 + 2] * bre, c = cnt[v], v6 = v * 6;
      if (c === 1) { const o = II[v6] * 12; pos[v3] = (M[o] * px + M[o + 1] * py + M[o + 2] * pz + M[o + 9]) * s; pos[v3 + 1] = (M[o + 3] * px + M[o + 4] * py + M[o + 5] * pz + M[o + 10]) * s; pos[v3 + 2] = (M[o + 6] * px + M[o + 7] * py + M[o + 8] * pz + M[o + 11]) * s; continue; }
      // dual quaternion blend (each turned to the first's side of the sphere), normalised; then p' = p + 2r×(r×p + w·p) + 2(w·d − dw·r + r×d)
      const q0 = II[v6] * 8; let rx = 0, ry = 0, rz = 0, rw = 0, dx = 0, dy = 0, dz = 0, dw = 0;
      for (let e = 0; e < c; e++) { const q = II[v6 + e] * 8; let w = WW[v6 + e]; if (Q[q] * Q[q0] + Q[q + 1] * Q[q0 + 1] + Q[q + 2] * Q[q0 + 2] + Q[q + 3] * Q[q0 + 3] < 0) w = -w; rx += Q[q] * w; ry += Q[q + 1] * w; rz += Q[q + 2] * w; rw += Q[q + 3] * w; dx += Q[q + 4] * w; dy += Q[q + 5] * w; dz += Q[q + 6] * w; dw += Q[q + 7] * w; }
      const il = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw); rx *= il; ry *= il; rz *= il; rw *= il; dx *= il; dy *= il; dz *= il; dw *= il;
      const ax = ry * pz - rz * py + rw * px, ay = rz * px - rx * pz + rw * py, az = rx * py - ry * px + rw * pz;
      pos[v3] = (px + 2 * (ry * az - rz * ay) + 2 * (rw * dx - dw * rx + ry * dz - rz * dy)) * s; pos[v3 + 1] = (py + 2 * (rz * ax - rx * az) + 2 * (rw * dy - dw * ry + rz * dx - rx * dz)) * s; pos[v3 + 2] = (pz + 2 * (rx * ay - ry * ax) + 2 * (rw * dz - dw * rz + rx * dy - ry * dx)) * s;
    }
    // the normals from the surface as it now lies (each triangle's, by its area, to its corners), as the lofts make theirs: a normal
    // turned with the blend no longer fits a stretched armpit, and the rim lit it up in patches with the arms overhead
    const I = B.idx; nor.fill(0);
    for (let t = 0, nt = I.length; t < nt; t += 3) {
      const a = I[t] * 3, b2 = I[t + 1] * 3, c = I[t + 2] * 3, ux = pos[b2] - pos[a], uy = pos[b2 + 1] - pos[a + 1], uz = pos[b2 + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz; nor[b2] += nx; nor[b2 + 1] += ny; nor[b2 + 2] += nz; nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz;
    }
    for (let k = 0, n3 = B.n * 3; k < n3; k += 3) { const l = 1 / (Math.sqrt(nor[k] * nor[k] + nor[k + 1] * nor[k + 1] + nor[k + 2] * nor[k + 2]) || 1); nor[k] *= l; nor[k + 1] *= l; nor[k + 2] *= l; }
};
// shell a: { sp, sn (the skin's), ids, pos, nor, push, tmp, nbo, nbl, tri, rounds, fill, s }: out along the skin's normals, the hollows bridged
KERNELS.shell = function shell(a) {
    const sp = a.sp, sn = a.sn, ids = a.ids, m = ids.length, P = a.pos, N = a.nor, pu = a.push, T = a.tmp, bo = a.nbo, bl = a.nbl, s = a.s, rounds = a.rounds, fill = a.fill;
    for (let i = 0; i < m; i++) { const k = ids[i] * 3, o = i * 3, d = pu[i] * s; P[o] = sp[k] + sn[k] * d; P[o + 1] = sp[k + 1] + sn[k + 1] * d; P[o + 2] = sp[k + 2] + sn[k + 2] * d; }
    for (let it = 0; it < rounds && fill; it++) {
      T.set(P);
      for (let i = 0; i < m; i++) {
        const a = bo[i], b = bo[i + 1]; if (b - a < 3) continue; let x = 0, y = 0, z = 0; for (let e = a; e < b; e++) { const o = bl[e] * 3; x += T[o]; y += T[o + 1]; z += T[o + 2]; }
        const c = 1 / (b - a), o = i * 3, k = ids[i] * 3, d = (x * c - T[o]) * sn[k] + (y * c - T[o + 1]) * sn[k + 1] + (z * c - T[o + 2]) * sn[k + 2];
        if (d > 0) { const f = d * fill; P[o] += sn[k] * f; P[o + 1] += sn[k + 1] * f; P[o + 2] += sn[k + 2] * f; }
      }
    }
    const I = a.tri; N.fill(0);
    for (let t = 0, nt = I.length; t < nt; t += 3) {
      const a = I[t] * 3, b2 = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b2] - P[a], uy = P[b2 + 1] - P[a + 1], uz = P[b2 + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b2] += nx; N[b2 + 1] += ny; N[b2 + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    for (let k = 0, n3 = m * 3; k < n3; k += 3) { const l = 1 / (Math.sqrt(N[k] * N[k] + N[k + 1] * N[k + 1] + N[k + 2] * N[k + 2]) || 1); N[k] *= l; N[k + 1] *= l; N[k + 2] *= l; }
};
// clothSmooth a: { cx (the cloth), T (its drawn shape), D (the kept offset), pos (out), k, init }: the calm cloth drawn as an eased offset
KERNELS.clothSmooth = function clothSmooth(a) {
  const n = a.cx.length, cx = a.cx, T = a.T, D = a.D, pos = a.pos, k = a.k;
  if (a.init) for (let i = 0; i < n; i++) D[i] = cx[i] - T[i];
  for (let i = 0; i < n; i++) { D[i] += (cx[i] - T[i] - D[i]) * k; pos[i] = T[i] + D[i]; }
};
// trousers a: { P, N, Q (out, its scratch), bufs [the shell's, the two legs'], src [buf, offset, n, first]..., eI [out, buf, a, b, c, d]...,
// eF [u, v, w]..., jI [out, a, b, c]..., jF [f, t]..., smI, smW, smO, smN (the smoothing), SP, SN (the skin's), ids, push (the shell's), tri, scale }
KERNELS.trousers = function trousers(a) {
  const P = a.P, N = a.N, Q = a.Q, bufs = a.bufs, src = a.src, eI = a.eI, eF = a.eF, jI = a.jI, jF = a.jF, scale = a.scale;
  for (let q = 0; q < src.length; q += 4) { const B = bufs[src[q]], f = src[q + 3] * 3; P.set(B.subarray(f, f + src[q + 2] * 3), src[q + 1] * 3); }
  for (let q = 0, e = 0; q < eI.length; q += 6, e += 3) { const Qp = bufs[eI[q + 1]], o = eI[q] * 3, ea = eI[q + 2] * 3, eb = eI[q + 3] * 3, ec = eI[q + 4] * 3, ed = eI[q + 5] * 3, u = eF[e], v = eF[e + 1], w = eF[e + 2];
    for (let k = 0; k < 3; k++) { const x0 = Qp[ea + k] + (Qp[eb + k] - Qp[ea + k]) * v, x1 = Qp[ec + k] + (Qp[ed + k] - Qp[ec + k]) * v, qq = x0 + (x1 - x0) * u; P[o + k] = P[o + k] + (qq - P[o + k]) * w; } }
  for (let q = 0, e = 0; q < jI.length; q += 4, e += 2) { const o = jI[q] * 3, ja = jI[q + 1] * 3, jb = jI[q + 2] * 3, jc = jI[q + 3] * 3, f = jF[e], t = jF[e + 1];
    for (let k = 0; k < 3; k++) { const x = P[ja + k], y = P[jb + k] + (P[jc + k] - P[jb + k]) * f; P[o + k] = x + (y - x) * t; } }
  const SP = a.SP, SN = a.SN, ids = a.ids, push = a.push, sI = a.smI, sW = a.smW, sO = a.smO, sN = a.smN, ns = sI.length;
  for (let pass = 0; pass < 8; pass++) { Q.set(P); for (let q = 0; q < ns; q++) { const a0 = sO[q], b0 = sO[q + 1], c = b0 - a0, o = sI[q] * 3, w = sW[q]; let x = 0, y = 0, z = 0; for (let e = a0; e < b0; e++) { const m = sN[e] * 3; x += P[m]; y += P[m + 1]; z += P[m + 2]; } Q[o] = P[o] + (x / c - P[o]) * w; Q[o + 1] = P[o + 1] + (y / c - P[o + 1]) * w; Q[o + 2] = P[o + 2] + (z / c - P[o + 2]) * w; } P.set(Q);
    // (contact resolved during each relaxation step, so its correction is spread into the next one)
    for (let i = 0; i < ids.length; i++) { const p = i * 3, b = ids[i] * 3, nx = SN[b], ny = SN[b + 1], nz = SN[b + 2], d = (P[p] - SP[b]) * nx + (P[p + 1] - SP[b + 1]) * ny + (P[p + 2] - SP[b + 2]) * nz, pu = Math.max(0, push[i] * scale - d); P[p] += nx * pu; P[p + 1] += ny * pu; P[p + 2] += nz * pu; } }
  N.fill(0); const I = a.tri;
  for (let t = 0; t < I.length; t += 3) { const p = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[p], uy = P[b + 1] - P[p + 1], uz = P[b + 2] - P[p + 2], vx = P[c] - P[p], vy = P[c + 1] - P[p + 1], vz = P[c + 2] - P[p + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[p] += nx; N[p + 1] += ny; N[p + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz; }
  for (let i = 0; i < N.length; i += 3) { const k = 1 / (Math.hypot(N[i], N[i + 1], N[i + 2]) || 1); N[i] *= k; N[i + 1] *= k; N[i + 2] *= k; }
};
// body a: { wait [cloth job slots], flags, smooth [clothSmooth a...], skin, shells [shell a...], trousers }: the whole of it, in the main
// thread's old order: the cloth's jobs waited for (they run on other workers), the calm cloth smoothed, the skin, the shells, the trousers
KERNELS.body = function body(a) {
  if (a.flags) for (const s of a.wait) { if (s < 0) continue; const t0 = Date.now(); while (Atomics.load(a.flags, s) === 0) if (Date.now() - t0 > 1000) break; }
  for (const c of a.smooth) KERNELS.clothSmooth(c);
  KERNELS.skin(a.skin); for (const sh of a.shells) KERNELS.shell(sh); if (a.trousers) KERNELS.trousers(a.trousers);
};
