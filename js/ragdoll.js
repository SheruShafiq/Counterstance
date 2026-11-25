// ─── Counterstance · the dead go limp (2026-11-25) ──────────────────────────────────────────────────────────────────────────────────
// The user, after playing ?gpu=1: "The dead bodies still kinda just freeze in the last position they were...". A killed body was turned
// whole about its hips like a plank (bodies.js's tumble), and on the cast's skinned people even that turn never reached the mesh (their
// bones are written in world space from the joints, cast.js castBoneMatrix): the body stood or knelt in its last pose. Now the joints
// themselves fall. Every figure in the game is drawn from the same fifteen points (rig.js solveRig → Figure.update / CastFigure.update),
// so one particle body over those points is every kind's ragdoll: verlet points, the bones' lengths, a rigid chest and pelvis, knees and
// elbows that bend one way, a head and hips that turn only so far; the ground under every point and the walls beside it. It keeps the
// blow's momentum and the flight's spin it had, hits what it meets, skids, settles and sleeps (asleep it costs nothing).
// (A full ragdoll on LIVE bodies was tried 2026-10-07 and taken out: "ragdolling a bit too much ... getting back up animation for
// enemies is even worse". This is the dead only: nobody gets up out of it.)
'use strict';

const RAG = {
  G: 30,                         // the enemies' own gravity (enemies.js physics)
  DT: 1 / 60, MAXSTEPS: 3,       // fixed steps
  ITER: 8,                       // constraint passes a step
  SKID: 16,                      // the roof's friction on a point sliding along it (m/s²)
  ROLL: 0.86,                    // a touching point keeps this share of its sideways speed a step
  AIR: 0.999,                    // air drag a step
  LIMP: 0.94,                    // lying on the ground, the speed a point keeps a step (a dead body's limbs don't swing on like pendulums)
  SLEEP_V: 0.06, SLEEP_T: 0.3,  // (or slower than SLEEP_V2 for SLEEP_T2: what's left is the solver's own trembling)
  SLEEP_V2: 0.35, SLEEP_T2: 0.8,  // every point slower than this (m/s) for this long: it sleeps
  LIFE: 8,                       // asleep by then whatever happens
};
// the points: their joint names, mass (inverse: light points move more), radius (× scale)
const RAG_J = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
const RAG_W = [0.45, 0.55, 1.0, 0.8, 0.8, 1.4, 1.4, 1.9, 1.9, 0.8, 0.8, 1.1, 1.1, 1.4, 1.4];
const RAG_R = [0.13, 0.1, 0.11, 0.08, 0.08, 0.05, 0.05, 0.05, 0.05, 0.09, 0.09, 0.06, 0.06, 0.05, 0.05];
const R_HIP = 0, R_NECK = 1, R_HEAD = 2, R_SHR = 3, R_SHL = 4, R_ELR = 5, R_ELL = 6, R_HAR = 7, R_HAL = 8, R_HPR = 9, R_HPL = 10, R_KNR = 11, R_KNL = 12, R_FTR = 13, R_FTL = 14;
const RAG_CORE = [R_HIP, R_NECK, R_SHR, R_SHL, R_HPR, R_HPL]; // the chest and pelvis: one rigid piece (a spine that bends would be nicer; this reads)
const RAG_BONES = [[R_NECK, R_HEAD, 1], [R_SHR, R_HEAD, 0.6], [R_SHL, R_HEAD, 0.6], [R_SHR, R_ELR, 1], [R_ELR, R_HAR, 1], [R_SHL, R_ELL, 1], [R_ELL, R_HAL, 1], [R_HPR, R_KNR, 1], [R_KNR, R_FTR, 1], [R_HPL, R_KNL, 1], [R_KNL, R_FTL, 1]];
// limbs: [root, mid, end, bends forward (knee) or back (elbow), how near the end may fold to the root (× the limb's reach)]
const RAG_LIMBS = [[R_HPR, R_KNR, R_FTR, 1, 0.4], [R_HPL, R_KNL, R_FTL, 1, 0.4], [R_SHR, R_ELR, R_HAR, -1, 0.3], [R_SHL, R_ELL, R_HAL, -1, 0.3]];
const _rgv = new THREE.Vector3(), _rgv2 = new THREE.Vector3(), _rgup = new THREE.Vector3(), _rgrt = new THREE.Vector3(), _rgfw = new THREE.Vector3();

class Ragdoll {
  // e: an Enemy (or anything with J, scale, build, fig); v: [vx, vy, vz] its body's speed; spin: [ax, ay, az, w] about the hips (rad/s)
  // push: [x, y, z] extra speed on the chest and head (a light kill's topple)
  constructor(e, v, spin = null, push = null) {
    this.e = e; const n = RAG_J.length, s = e.scale || 1;
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.g = new Float32Array(n); this.r = RAG_R.map((x) => x * s);
    const turned = e.turned && e.turned();
    for (let i = 0; i < n; i++) { const j = e.J[RAG_J[i]]; let x = j.x, y = j.y, z = j.z; if (turned) [x, y, z] = e.bodyPoint(x, y, z); this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; }
    // the rest lengths, from the body as it died (its own build and scale)
    this.d = []; const D = (a, b, k, min = 0) => this.d.push([a, b, this.dist(a, b), k, min]);
    for (let a = 0; a < RAG_CORE.length; a++) for (let b = a + 1; b < RAG_CORE.length; b++) D(RAG_CORE[a], RAG_CORE[b], 1);
    for (const [a, b, k] of RAG_BONES) D(a, b, k);
    this.limb = RAG_LIMBS.map(([a, m, b, dir, fold]) => [a, m, b, dir, fold * (this.dist(a, m) + this.dist(m, b))]);
    // the start: last step's place is this one less its speed (verlet), the spin about the hips on top; a light kill's chest pushed on
    const dt = RAG.DT, hx = this.p[0], hy = this.p[1], hz = this.p[2];
    for (let i = 0; i < n; i++) {
      let vx = v[0], vy = v[1], vz = v[2]; const o = i * 3;
      if (spin) { const rx = this.p[o] - hx, ry = this.p[o + 1] - hy, rz = this.p[o + 2] - hz, w = spin[3]; vx += (spin[1] * rz - spin[2] * ry) * w; vy += (spin[2] * rx - spin[0] * rz) * w; vz += (spin[0] * ry - spin[1] * rx) * w; }
      if (push && (i === R_NECK || i === R_HEAD || i === R_SHR || i === R_SHL)) { const k = i === R_HEAD ? 1.3 : 1; vx += push[0] * k; vy += push[1] * k; vz += push[2] * k; }
      this.q[o] = this.p[o] - vx * dt; this.q[o + 1] = this.p[o + 1] - vy * dt; this.q[o + 2] = this.p[o + 2] - vz * dt;
    }
    this.acc = 0; this.t = 0; this.calm = 0; this.asleep = false; this.splatted = false; this.landed = false;
    if (e.fig && e.fig.group) { e.fig.group.quaternion.identity(); e.fig.group.scale.set(1, 1, 1); e.fig.group.position.set(0, 0, 0); } // (the tumble's turn is the joints' now)
    if (e.anim && e.anim.pose) { e.anim.pose.sq = 1; e.anim.pose.flip = 0; }
    this.pose();
  }
  dist(a, b) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  // the hips' speed (m/s), from the last step
  vel(i = R_HIP) { const o = i * 3, k = 1 / RAG.DT; return [(this.p[o] - this.q[o]) * k, (this.p[o + 1] - this.q[o + 1]) * k, (this.p[o + 2] - this.q[o + 2]) * k]; }
  // a blow on a body lying there (or still falling): it wakes and takes it
  kick(v, at = R_HIP) { this.asleep = false; this.calm = 0; for (let i = 0; i < RAG_J.length; i++) { const k = i === at ? 1 : 0.35, o = i * 3; this.q[o] -= v[0] * k * RAG.DT; this.q[o + 1] -= v[1] * k * RAG.DT; this.q[o + 2] -= v[2] * k * RAG.DT; } }

  update(dt) {
    if (this.asleep) return false;
    this.acc = Math.min(this.acc + dt, RAG.DT * RAG.MAXSTEPS);
    let stepped = false;
    while (this.acc >= RAG.DT) { this.acc -= RAG.DT; this.step(RAG.DT); stepped = true; if (this.asleep) break; }
    if (stepped) this.pose();
    return stepped;
  }
  step(dt) {
    const p = this.p, q = this.q, g = this.g, n = RAG_J.length; this.t += dt;
    let fast = 0; const limp = this.down ? RAG.LIMP : 1; this.down = false;
    const hx = (p[0] - q[0]) * RAG.AIR, hy = (p[1] - q[1]) * RAG.AIR, hz = (p[2] - q[2]) * RAG.AIR; // (the hips' own step: a skid keeps it)
    for (let i = 0; i < n; i++) { // move: verlet, gravity, drag; lying on the ground, the limbs' swing about the hips dies quickly
      const o = i * 3, x = p[o], y = p[o + 1], z = p[o + 2];
      const vx = hx + ((x - q[o]) * RAG.AIR - hx) * limp, vy = hy + ((y - q[o + 1]) * RAG.AIR - hy) * limp, vz = hz + ((z - q[o + 2]) * RAG.AIR - hz) * limp;
      q[o] = x; q[o + 1] = y; q[o + 2] = z;
      p[o] = x + vx; p[o + 1] = y + vy - RAG.G * dt * dt; p[o + 2] = z + vz;
      g[i] = World.groundAt(p[o], p[o + 2], Math.max(y, p[o + 1]) + 0.3);
      fast = Math.max(fast, Math.hypot(vx, vy, vz) / dt);
    }
    for (let it = 0; it < RAG.ITER; it++) { this.solve(); this.ground(it === RAG.ITER - 1, dt); }
    this.walls(dt);
    // asleep when every point has been near still a while (or long enough has gone: no body twitches for ever)
    if (fast < RAG.SLEEP_V) this.calm += dt; else this.calm = 0;
    if (fast < RAG.SLEEP_V2) this.calm2 = (this.calm2 || 0) + dt; else this.calm2 = 0;
    if (((this.calm > RAG.SLEEP_T || this.calm2 > RAG.SLEEP_T2) && this.t > 0.5) || this.t > RAG.LIFE || p[1] < -60) { this.asleep = true; for (let i = 0; i < n * 3; i++) q[i] = p[i]; }
  }
  solve() {
    const p = this.p, w = RAG_W;
    for (const [a, b, L, k] of this.d) { // the lengths
      const ao = a * 3, bo = b * 3, dx = p[bo] - p[ao], dy = p[bo + 1] - p[ao + 1], dz = p[bo + 2] - p[ao + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
      const wa = w[a], wb = w[b], c = ((d - L) / d) * k / (wa + wb);
      p[ao] += dx * c * wa; p[ao + 1] += dy * c * wa; p[ao + 2] += dz * c * wa; p[bo] -= dx * c * wb; p[bo + 1] -= dy * c * wb; p[bo + 2] -= dz * c * wb;
    }
    // the chest's frame: up the spine, right across the shoulders, forward out of the chest
    _rgup.set(p[R_NECK * 3] - p[0], p[R_NECK * 3 + 1] - p[1], p[R_NECK * 3 + 2] - p[2]).normalize();
    _rgrt.set(p[R_SHR * 3] - p[R_SHL * 3], p[R_SHR * 3 + 1] - p[R_SHL * 3 + 1], p[R_SHR * 3 + 2] - p[R_SHL * 3 + 2]).normalize();
    _rgfw.crossVectors(_rgup, _rgrt).normalize();
    for (const [a, m, b, dir, fold] of this.limb) { // knees bend forward, elbows back; neither folds flat
      const ao = a * 3, mo = m * 3, bo = b * 3;
      let ex = p[bo] - p[ao], ey = p[bo + 1] - p[ao + 1], ez = p[bo + 2] - p[ao + 2]; const el = Math.hypot(ex, ey, ez) || 1e-6;
      if (el < fold) { const c = (fold - el) / el * 0.5; p[bo] += ex * c; p[bo + 1] += ey * c; p[bo + 2] += ez * c; p[ao] -= ex * c * 0.3; p[ao + 1] -= ey * c * 0.3; p[ao + 2] -= ez * c * 0.3; ex = p[bo] - p[ao]; ey = p[bo + 1] - p[ao + 1]; ez = p[bo + 2] - p[ao + 2]; }
      const L = Math.hypot(ex, ey, ez) || 1e-6; ex /= L; ey /= L; ez /= L;
      const mx = p[mo] - p[ao], my = p[mo + 1] - p[ao + 1], mz = p[mo + 2] - p[ao + 2], along = mx * ex + my * ey + mz * ez;
      const ox = mx - ex * along, oy = my - ey * along, oz = mz - ez * along; // the joint's bend, off the line root → end
      _rgv.copy(_rgfw).addScaledVector(_rgv2.set(ex, ey, ez), -_rgfw.dot(_rgv2)); // forward, square to the limb
      const f = (ox * _rgv.x + oy * _rgv.y + oz * _rgv.z) * dir;
      if (f < 0) { const c = -f * dir * 1.05; p[mo] += _rgv.x * c; p[mo + 1] += _rgv.y * c; p[mo + 2] += _rgv.z * c; }
    }
    // the head turns only so far off the spine; the thighs swing only so far off the hips' down-and-forward
    this.cone(R_NECK, R_HEAD, _rgup, 0.95, 1);
    _rgv2.copy(_rgup).multiplyScalar(-0.87).addScaledVector(_rgfw, 0.5).normalize();
    this.cone(R_HPR, R_KNR, _rgv2, 1.45, 0.6); this.cone(R_HPL, R_KNL, _rgv2, 1.45, 0.6);
  }
  // b off a's axis no more than max radians (b moved; k: how much of it a step)
  cone(a, b, axis, max, k) {
    const p = this.p, ao = a * 3, bo = b * 3; _rgv.set(p[bo] - p[ao], p[bo + 1] - p[ao + 1], p[bo + 2] - p[ao + 2]); const L = _rgv.length(); if (L < 1e-6) return;
    _rgv.divideScalar(L); const c = _rgv.dot(axis); if (c >= Math.cos(max)) return;
    _rgv.addScaledVector(axis, -c); if (_rgv.lengthSq() < 1e-8) _rgv.set(axis.y, axis.z, axis.x); _rgv.normalize();
    const tx = p[ao] + (axis.x * Math.cos(max) + _rgv.x * Math.sin(max)) * L, ty = p[ao + 1] + (axis.y * Math.cos(max) + _rgv.y * Math.sin(max)) * L, tz = p[ao + 2] + (axis.z * Math.cos(max) + _rgv.z * Math.sin(max)) * L;
    p[bo] += (tx - p[bo]) * k; p[bo + 1] += (ty - p[bo + 1]) * k; p[bo + 2] += (tz - p[bo + 2]) * k;
  }
  // the ground under each point; on the last pass, its friction (a skid, then a stop)
  ground(last, dt) {
    const p = this.p, q = this.q, g = this.g;
    for (let i = 0; i < RAG_J.length; i++) {
      const o = i * 3, floor = g[i] + this.r[i]; if (p[o + 1] >= floor) continue;
      const vIn = (q[o + 1] - p[o + 1]) / dt; p[o + 1] = floor;
      if (!last) continue;
      if (i === R_HIP || i === R_NECK) this.down = true;
      if (!this.landed && i === R_HIP && vIn > 4) { this.landed = true; this.onLand(vIn); }
      q[o + 1] = floor; // (no bounce: bodies are not balls)
      const vx = p[o] - q[o], vz = p[o + 2] - q[o + 2], sp = Math.hypot(vx, vz);
      if (sp > 1e-7) { const ns = Math.max(0, sp - RAG.SKID * dt * dt) * RAG.ROLL, k = ns / sp; q[o] = p[o] - vx * k; q[o + 2] = p[o + 2] - vz * k; }
    }
  }
  // the walls: a point that went into one stops at it (the chest, fast enough, splats on it: bodies.js's crack and crater)
  walls(dt) {
    const p = this.p, q = this.q, e = this.e;
    for (let i = 0; i < RAG_J.length; i++) {
      const o = i * 3, vx = p[o] - q[o], vz = p[o + 2] - q[o + 2];
      if (World.clampInside) { const [cx, cz] = World.clampInside(p[o], p[o + 2], 0.15); if (cx !== p[o] || cz !== p[o + 2]) { p[o] = cx; p[o + 2] = cz; q[o] = cx + vx * 0.2; q[o + 2] = cz + vz * 0.2; continue; } }
      if (vx * vx + vz * vz < 1e-6 || !World.solidAt(p[o], p[o + 1], p[o + 2])) continue;
      if (!World.solidAt(q[o], p[o + 1], q[o + 2])) {
        const sp = Math.hypot(vx, vz) / dt;
        if ((i === R_HIP || i === R_NECK) && !this.splatted && sp > BODY.SPLAT && e.ragSplat) { this.splatted = true; if (e.ragSplat(p[o], p[o + 1], p[o + 2], vx / dt, vz / dt, sp)) continue; } // (through it: the wall gave)
        p[o] = q[o]; p[o + 2] = q[o + 2]; q[o] = p[o] + vx * 0.15; q[o + 2] = p[o + 2] + vz * 0.15; // back out, a little rebound
      }
    }
  }
  onLand(vIn) { const e = this.e; if (e.ragLand) e.ragLand(vIn); }
  // the joints the figure is drawn from, out of the points (and the frames the meshes and bones read)
  pose() {
    const p = this.p, J = this.e.J, s = this.e.scale || 1, b = this.e.build;
    for (let i = 0; i < RAG_J.length; i++) J[RAG_J[i]].set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    J.torsoUp.subVectors(J.neck, J.hip).normalize();
    J.cRt.subVectors(J.shR, J.shL); J.cRt.addScaledVector(J.torsoUp, -J.cRt.dot(J.torsoUp)).normalize();
    J.cF.crossVectors(J.torsoUp, J.cRt).normalize(); J.F.copy(J.cF); J.Rt.copy(J.cRt);
    _rgv.subVectors(J.head, J.neck).normalize(); J.faceF.copy(J.cF).addScaledVector(_rgv, -J.cF.dot(_rgv)).normalize();
    J.bDir.subVectors(J.haR, J.elR).normalize(); J.lDir.subVectors(J.haL, J.elL).normalize();
    J.tip.copy(J.haR).addScaledVector(J.bDir, (b.blade || 0) * s); J.pom.copy(J.haR).addScaledVector(J.bDir, -(b.hilt || 0) * s);
    J.tipL.copy(J.haL).addScaledVector(J.lDir, (b.blade || 0) * 0.72 * s); J.pomL.copy(J.haL).addScaledVector(J.lDir, -(b.hilt || 0) * 0.6 * s);
    J.scarf.copy(J.neck).addScaledVector(J.cF, -0.07 * s).addScaledVector(J.torsoUp, -0.02 * s);
    J.root.set(J.hip.x, Math.min(this.g[R_HIP], J.hip.y), J.hip.z);
  }
}
