// ─── Counterstance · the ragdoll (CS-224; 2026-10-07) ───────────────────────────────────────────────────────────────────────
// The user, having played the thrown bodies (bodies.js): "I love the enemies tumbling SO much! ... ENEMIES SHOULD HAVE BEEN THIS REACTIVE
// TO EVERYTHING ... Ideally if possible for it to be procedural, idk if you did ragdolls, or a scripted animation"; then "Reactive
// enemies, reactive environment, EVERYWHERE!". The body thrown as one piece (approved, kept as Try options' "off") becomes fifteen
// points, each its own: the hips, neck and head, the shoulders, elbows and hands, the hip joints, knees and feet, held to their lengths
// (the torso a rigid box, the head lolling a little, elbows and knees that won't fold flat, knees that bend the right way), solved a few
// times a step (position-based dynamics, Müller et al. 2007; the hair is the same idea) and pushed out of the roof and the walls. A
// blow pushes hardest where it lands, so a body folds round a blast to the chest; limbs flop; it folds over an edge and lies the way it
// fell. rig.js draws an enemy as capsules between its joints, so the figure is simply drawn from the points.
// Used by bodies.js when Try options → Both → Reactive everything is on.
'use strict';

const RAG = { ITER: 8, G: 30, DRAG: 0.4, FRICTION: 7, REST: 12, SLEEP: 0.25, SLEEP_T: 0.5 }; // (REST: how fast a body lying on the roof stops jittering; SLEEP: its middle's speed, below which it lies still)
// the points, by the rig's joint names; and how big each is against the roof and the walls (× scale)
const RAG_J = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
const RAG_R = [0.16, 0.14, 0.13, 0.1, 0.1, 0.07, 0.07, 0.06, 0.06, 0.1, 0.1, 0.08, 0.08, 0.07, 0.07];
const RAG_TORSO = [0, 1, 3, 4, 9, 10]; // (what a splat pins to the wall)
// links [a, b, kind, k, via]: kind 0 holds the length; 1 keeps the ends at least k of the limb's straight length apart (an elbow or a
// knee that won't fold flat; via: the joint between); 2 lets the length give by ±k (the head on its neck)
const RAG_L = [
  [0, 1, 0], [0, 3, 0], [0, 4, 0], [1, 3, 0], [1, 4, 0], [3, 4, 0], [0, 9, 0], [0, 10, 0], [9, 10, 0], [1, 9, 0], [1, 10, 0], [3, 9, 0], [4, 10, 0], [3, 10, 0], [4, 9, 0], // the torso, braced
  [1, 2, 0], [2, 3, 2, 0.12], [2, 4, 2, 0.12], // the head
  [3, 5, 0], [5, 7, 0], [4, 6, 0], [6, 8, 0], [9, 11, 0], [11, 13, 0], [10, 12, 0], [12, 14, 0], // the limbs
  [3, 7, 1, 0.42, 5], [4, 8, 1, 0.42, 6], [9, 13, 1, 0.55, 11], [10, 14, 1, 0.55, 12], // elbows and knees
];
const _rg = new THREE.Vector3(), _rg2 = new THREE.Vector3(), _rg3 = new THREE.Vector3();

const Ragdoll = {
  // from the body as it stands (its joints as drawn this frame), every point moving as the body was
  start(e) {
    const R = e.rag || (e.rag = { p: new Float32Array(45), v: new Float32Array(45), o: new Float32Array(45), rest: new Float32Array(RAG_L.length), w: [0, 0, 0], snap: null });
    const J = e.J, s = e.scale || 1, P = R.p, V = R.v;
    for (let i = 0; i < 15; i++) { const j = J[RAG_J[i]], k = i * 3; P[k] = j.x; P[k + 1] = j.y; P[k + 2] = j.z; V[k] = e.vx; V[k + 1] = e.vy; V[k + 2] = e.vz; }
    const d = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    RAG_L.forEach((l, n) => { R.rest[n] = l[2] === 1 ? l[3] * (d(l[0], l[4]) + d(l[4], l[1])) : d(l[0], l[1]); });
    R.on = true; R.s = s; R.pin = 0; R.sleep = 0; R.asleep = false; R.wall = null; R.ground = false; R.skidAt = 0;
    R.w[0] = e.vx; R.w[1] = e.vy; R.w[2] = e.vz;
    return R;
  },
  stop(e) { if (e.rag) e.rag.on = false; },
  on(e) { return !!(e.rag && e.rag.on); },
  // a throw: every point given it, hardest round where it landed (y: the hit's height), and a turn head over heels the way it goes
  push(e, vx, vy, vz, y = null, spin = 0, fresh = false) {
    const R = e.rag, P = R.p, V = R.v, s = R.s; let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < 15; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; } cx /= 15; cy /= 15; cz /= 15;
    const L = Math.hypot(vx, vz) || 1, ax = vz / L, az = -vx / L;
    for (let i = 0; i < 15; i++) {
      const k = i * 3, w = y === null ? 1 : 0.65 + 0.7 * Math.max(0, 1 - Math.abs(P[k + 1] - y) / (0.7 * s));
      if (fresh) { V[k] = 0; V[k + 1] = 0; V[k + 2] = 0; }
      V[k] += vx * w; V[k + 1] += vy * w; V[k + 2] += vz * w;
      if (spin) { const rx = P[k] - cx, ry = P[k + 1] - cy, rz = P[k + 2] - cz; V[k] += spin * -az * ry; V[k + 1] += spin * (az * rx - ax * rz); V[k + 2] += spin * ax * ry; }
    }
    R.sleep = 0; R.asleep = false;
  },
  // one step: velocities others wrote (a juggle's lift, a send) carried to every point; gravity; the links; the roof and the walls
  step(e, dt) {
    const R = e.rag, P = R.p, V = R.v, O = R.o, s = R.s;
    if (dt <= 0) return;
    { const dx = e.vx - R.w[0], dy = e.vy - R.w[1], dz = e.vz - R.w[2]; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1e-4) { for (let i = 0; i < 15; i++) { V[i * 3] += dx; V[i * 3 + 1] += dy; V[i * 3 + 2] += dz; } R.sleep = 0; R.asleep = false; } }
    if (R.asleep) return this.out(e);
    O.set(P); const drag = Math.exp(-RAG.DRAG * dt);
    for (let i = 0; i < 15; i++) {
      const k = i * 3; if (R.pin > 0 && RAG_TORSO.includes(i)) { V[k] = V[k + 1] = V[k + 2] = 0; continue; } // pinned to the wall
      V[k + 1] -= RAG.G * dt; V[k] *= drag; V[k + 1] *= drag; V[k + 2] *= drag;
      P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
    }
    R.wall = null; R.ground = false; let wallV = 0;
    for (let it = 0; it < RAG.ITER; it++) {
      for (let n = 0; n < RAG_L.length; n++) this.link(R, RAG_L[n], R.rest[n]);
      if (it === 2 || it === RAG.ITER - 1) this.knees(R);
      if (it % 2 === 1) { const wv = this.collide(R, O, dt, s); if (wv > wallV) wallV = wv; }
    }
    if (R.pin > 0) { R.pin -= dt; for (const i of RAG_TORSO) { const k = i * 3; P[k] = O[k]; P[k + 1] = O[k + 1]; P[k + 2] = O[k + 2]; } }
    let touching = 0; for (let i = 0; i < 15; i++) if (R.touch & (1 << i)) touching++;
    const lying = touching >= 4 && Math.abs(R.w[0]) + Math.abs(R.w[1]) + Math.abs(R.w[2]) < 1.5 ? Math.exp(-RAG.REST * dt) : 1; // (lying on the roof and nearly still, what's left of the links' jostling dies away; a skid keeps its speed)
    for (let i = 0; i < 15; i++) {
      const k = i * 3; V[k] = (P[k] - O[k]) / dt; V[k + 1] = (P[k + 1] - O[k + 1]) / dt; V[k + 2] = (P[k + 2] - O[k + 2]) / dt;
      if (R.touch & (1 << i)) { const f = Math.exp(-RAG.FRICTION * dt); V[k] *= f; V[k + 2] *= f; }
      V[k] *= lying; V[k + 1] *= lying; V[k + 2] *= lying;
    }
    this.out(e);
    R.sleep = R.ground && Math.abs(e.vx) + Math.abs(e.vy) + Math.abs(e.vz) < RAG.SLEEP ? R.sleep + dt : 0; if (R.sleep > RAG.SLEEP_T) R.asleep = true;
  },
  link(R, l, rest) {
    const P = R.p, a = l[0] * 3, b = l[1] * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
    let want = rest; if (l[2] === 1) { if (d >= rest) return; } else if (l[2] === 2) { const lo = rest * (1 - l[3]), hi = rest * (1 + l[3]); if (d >= lo && d <= hi) return; want = d < lo ? lo : hi; }
    const pa = R.pin > 0 && RAG_TORSO.includes(l[0]), pb = R.pin > 0 && RAG_TORSO.includes(l[1]); if (pa && pb) return;
    const f = (d - want) / d, wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5;
    P[a] += dx * f * wa; P[a + 1] += dy * f * wa; P[a + 2] += dz * f * wa; P[b] -= dx * f * wb; P[b + 1] -= dy * f * wb; P[b + 2] -= dz * f * wb;
  },
  // knees bend forward: a knee behind the line from its hip to its foot (against the body's front) is put back in front of it
  knees(R) {
    const P = R.p;
    _rg.set(P[3] - P[0], P[4] - P[1], P[5] - P[2]); _rg2.set(P[9] - P[12], P[10] - P[13], P[11] - P[14]); // up (hip → neck), right (shL → shR)
    _rg3.crossVectors(_rg, _rg2).normalize(); // the front
    for (const [h, k, f] of [[9, 11, 13], [10, 12, 14]]) {
      const H = h * 3, Kk = k * 3, F = f * 3, mx = (P[H] + P[F]) / 2, my = (P[H + 1] + P[F + 1]) / 2, mz = (P[H + 2] + P[F + 2]) / 2;
      const off = (P[Kk] - mx) * _rg3.x + (P[Kk + 1] - my) * _rg3.y + (P[Kk + 2] - mz) * _rg3.z;
      if (off < 0) { P[Kk] -= _rg3.x * off * 1.2; P[Kk + 1] -= _rg3.y * off * 1.2; P[Kk + 2] -= _rg3.z * off * 1.2; }
    }
  },
  // out of the roof and the walls; a torso point hitting a wall hard is a splat (bodies.js reads R.wall)
  collide(R, O, dt, s) {
    const P = R.p; let wallV = 0; R.touch = R.touch || 0;
    for (let i = 0; i < 15; i++) {
      const k = i * 3, r = RAG_R[i] * s; let x = P[k], y = P[k + 1], z = P[k + 2];
      const g = World.groundAt(x, z, y + 0.6);
      if (y < g + r) { y = g + r; R.ground = true; R.touch |= (1 << i); } else R.touch &= ~(1 << i);
      for (const b of World.near(z)) {
        if (b.off || y < b.y0 - r || y > b.y1 - 0.05 || x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
        const px0 = x - (b.x0 - r), px1 = (b.x1 + r) - x, pz0 = z - (b.z0 - r), pz1 = (b.z1 + r) - z, m = Math.min(px0, px1, pz0, pz1);
        let nx = 0, nz = 0; if (m === px0) { x = b.x0 - r; nx = -1; } else if (m === px1) { x = b.x1 + r; nx = 1; } else if (m === pz0) { z = b.z0 - r; nz = -1; } else { z = b.z1 + r; nz = 1; }
        const vin = -((P[k] - O[k]) / dt * nx + (P[k + 2] - O[k + 2]) / dt * nz);
        if (RAG_TORSO.includes(i) && vin > wallV) { wallV = vin; R.wall = { nx, nz, v: vin, x, y, z, box: b }; }
      }
      if (World.edge) { const H = World.HALF - r; if (x > H) { x = H; } else if (x < -H) { x = -H; } if (z > H) { z = H; } else if (z < -H) { z = -H; } }
      P[k] = x; P[k + 1] = y; P[k + 2] = z;
    }
    return wallV;
  },
  // the body's own place and speed, for everything else that asks where it is (the aim, a finisher, the bowling, the clutter): x and z
  // at the hips, y at its lowest point (its middle, `center`, is the hips: enemies.js)
  out(e) {
    const R = e.rag, P = R.p, V = R.v, s = R.s;
    let low = 1e9; for (let i = 0; i < 15; i++) low = Math.min(low, P[i * 3 + 1] - RAG_R[i] * s);
    e.x = P[0]; e.z = P[2]; e.y = low;
    let vx = 0, vy = 0, vz = 0; for (const i of RAG_TORSO) { vx += V[i * 3]; vy += V[i * 3 + 1]; vz += V[i * 3 + 2]; }
    e.vx = vx / 6; e.vy = vy / 6; e.vz = vz / 6; R.w[0] = e.vx; R.w[1] = e.vy; R.w[2] = e.vz;
    e.onGround = R.ground;
  },
  // the joints the figure is drawn from, out of the points (and the frames the rig would have given them)
  toJ(e) {
    const P = e.rag.p, J = e.J;
    for (let i = 0; i < 15; i++) J[RAG_J[i]].set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    this.frames(e);
    J.root.set(J.hip.x, Math.min(J.ftR.y, J.ftL.y), J.hip.z); J.scarf.copy(J.neck);
  },
  frames(e) {
    const J = e.J, b = e.build, s = e.scale || 1;
    J.torsoUp.subVectors(J.neck, J.hip).normalize(); J.cRt.subVectors(J.shR, J.shL).normalize();
    J.cF.crossVectors(J.torsoUp, J.cRt).normalize(); J.Rt.copy(J.cRt); J.F.copy(J.cF); // (the rig's right is front × up)
    J.faceF.subVectors(J.head, J.neck).normalize().multiplyScalar(0.35).add(J.cF).normalize();
    J.bDir.subVectors(J.haR, J.elR).normalize(); J.lDir.subVectors(J.haL, J.elL).normalize(); // a weapon goes on along the forearm
    J.tip.copy(J.haR).addScaledVector(J.bDir, b.blade * s); J.pom.copy(J.haR).addScaledVector(J.bDir, -b.hilt * s);
    J.tipL.copy(J.haL).addScaledVector(J.lDir, b.blade * 0.72 * s); J.pomL.copy(J.haL).addScaledVector(J.lDir, -b.hilt * 0.6 * s);
  },
  // getting up: from where the points lie to the pose the animation gives, over the rise (u 0 → 1)
  blend(e, u) {
    const R = e.rag, P = R.p, J = e.J;
    for (let i = 0; i < 15; i++) J[RAG_J[i]].set(lerp(P[i * 3], J[RAG_J[i]].x, u), lerp(P[i * 3 + 1], J[RAG_J[i]].y, u), lerp(P[i * 3 + 2], J[RAG_J[i]].z, u));
    this.frames(e);
  },
  // where a point of the body is, for an effect (the head, a hand)
  at(e, name) { const i = RAG_J.indexOf(name) * 3, P = e.rag.p; return [P[i], P[i + 1], P[i + 2]]; },
};
