// ─── Counterstance · hard parts (2026-11-23) ──────────────────────────────────────────────────────────────────────────────────────────
// Rigid pieces that ride a bone: armour plates, a mechanical shin, a joint's disc, a gauntlet, and the thin lit seams between them. The
// user's new look for Clyde (Hanzo's cloth over machine, 2026-11-23) needed the first; every hero, enemy or prop can wear them the same way.
// A piece is made once in its bone's own space and placed every frame from the joints:
//   the bone runs from joint a to joint b; the piece's origin is u of the way along it; its +y points back up the bone (from b toward a),
//   its +z is the limb's front, +x the third axis. Lengths in metres at scale 1; the figure's scale is applied when placed.
// The front: 'F' (the hips' facing) or 'cF' (the chest's), or 'knee' / 'elbow': the side the joint bends away from, so a plate on a shin
// stays on the shin's front through a kick, a crouch and a sit.
'use strict';

const Hard = {
  // ── shapes ──
  // a curved plate round the bone: from y0 down to y1 (y0 > y1), round the bone from angle a0 to a1 (0 the front, + toward +x), r(v) its outer
  // radius at v (0 at y0, 1 at y1) and angle a (a greave's keel: larger at a = 0), th thick, its edges chamfered by bev. Faceted on purpose:
  // machined, not moulded
  shell({ y0, y1, r, a0, a1, th = 0.008, rows = 6, cols = 16, bev = 0.0035 }) {
    const NA = cols + 3, NY = rows + 3, rm = Math.max(0.02, r(0.5, 0)), ea = Math.min(bev / rm, (a1 - a0) * 0.2), ey = Math.min(bev, (y0 - y1) * 0.2);
    const ang = (j) => j === 0 ? a0 : j === NA - 1 ? a1 : lerp(a0 + ea, a1 - ea, (j - 1) / (NA - 3));
    const yy = (i) => i === 0 ? y0 : i === NY - 1 ? y1 : lerp(y0 - ey, y1 + ey, (i - 1) / (NY - 3));
    const P = [], O = [], I = [];
    for (let i = 0; i < NY; i++) for (let j = 0; j < NA; j++) {
      const y = yy(i), a = ang(j), v = (y0 - y) / (y0 - y1), edge = i === 0 || i === NY - 1 || j === 0 || j === NA - 1, rv = r(v, a), ro = rv - (edge ? bev : 0), ri = rv - th;
      O.push([Math.sin(a) * ro, y, Math.cos(a) * ro]); I.push([Math.sin(a) * ri, y, Math.cos(a) * ri]);
    }
    const o = (i, j) => O[i * NA + j], n = (i, j) => I[i * NA + j], tri = (a, b, c) => P.push(...a, ...b, ...c);
    for (let i = 0; i < NY - 1; i++) for (let j = 0; j < NA - 1; j++) {
      tri(o(i, j), o(i + 1, j), o(i, j + 1)); tri(o(i + 1, j), o(i + 1, j + 1), o(i, j + 1)); // outside
      tri(n(i, j), n(i, j + 1), n(i + 1, j)); tri(n(i + 1, j), n(i, j + 1), n(i + 1, j + 1)); // inside
    }
    for (let j = 0; j < NA - 1; j++) { const t = 0, b = NY - 1;
      tri(o(t, j), o(t, j + 1), n(t, j)); tri(o(t, j + 1), n(t, j + 1), n(t, j)); // top edge
      tri(o(b, j), n(b, j), o(b, j + 1)); tri(o(b, j + 1), n(b, j), n(b, j + 1)); } // bottom edge
    for (let i = 0; i < NY - 1; i++) { const l = 0, r2 = NA - 1;
      tri(o(i, l), n(i, l), o(i + 1, l)); tri(o(i + 1, l), n(i, l), n(i + 1, l)); // the a0 side
      tri(o(i, r2), o(i + 1, r2), n(i, r2)); tri(o(i + 1, r2), n(i + 1, r2), n(i, r2)); } // the a1 side
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  },
  // a block lofted along z through sections [z, half width, top, bottom], each a box with its top corners cut by c: a boot, a gauntlet's
  // cuff, a heel. Faceted; its faces turned out from each section's middle
  block(secs, c = 0.012) {
    const ring = ([z, w, t, b]) => { const cc = Math.min(c, w * 0.45, (t - b) * 0.45); return [[w - cc, t, z], [w, t - cc, z], [w, b, z], [-w, b, z], [-w, t - cc, z], [-w + cc, t, z]]; };
    const R = secs.map(ring), mid = secs.map(([z, , t, b]) => [0, (t + b) / 2, z]), P = [], n = R[0].length;
    const tri = (a, b, d, m) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const ox = (a[0] + b[0] + d[0]) / 3 - m[0], oy = (a[1] + b[1] + d[1]) / 3 - m[1], oz = (a[2] + b[2] + d[2]) / 3 - m[2]; if (nx * ox + ny * oy + nz * oz < 0) P.push(...a, ...d, ...b); else P.push(...a, ...b, ...d); };
    for (let s = 0; s < R.length - 1; s++) { const m = [0, (mid[s][1] + mid[s + 1][1]) / 2, (mid[s][2] + mid[s + 1][2]) / 2]; for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; tri(R[s][k], R[s + 1][k], R[s][k2], m); tri(R[s + 1][k], R[s + 1][k2], R[s][k2], m); } }
    for (const [s, dz] of [[0, -1], [R.length - 1, 1]]) { const m = [0, mid[s][1], mid[s][2] - dz]; for (let k = 1; k < n - 1; k++) tri(R[s][0], R[s][k], R[s][k + 1], m); } // the ends
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  },
  // a strut from p0 to p1 in the bone's space (a piston beside a shin, a forearm's tendon)
  strut(p0, p1, r, seg = 8) {
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1).toNonIndexed();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.computeVertexNormals(); return g;
  },
  // a joint's disc, its face along +x (a knee's, an ankle's, an elbow's side): a short faceted drum with a chamfer
  disc(r, h, seg = 14) { const g = new THREE.CylinderGeometry(r * 0.86, r, h, seg, 1).toNonIndexed(); g.rotateZ(-Math.PI / 2); g.computeVertexNormals(); return g; },
  ring(r0, r1, seg = 28) { const g = new THREE.RingGeometry(r0, r1, seg); g.rotateY(Math.PI / 2); return g; }, // a lit ring on a disc's face (+x)
  // a seam of light along a plate: a thin raised strip w wide, round the bone at angle a, from y0 to y1, standing on radius r(v)
  seam(y0, y1, r, a, w = 0.004) { const rm = Math.max(0.02, r(0.5)); return this.shell({ y0, y1, r: (v) => r(v) + 0.0012, a0: a - w / 2 / rm, a1: a + w / 2 / rm, th: 0.0024, rows: 4, cols: 1, bev: 0 }); },
  // a band of light round the bone at y, from a0 to a1
  band(y, r, a0, a1, h = 0.0035) { return this.shell({ y0: y + h / 2, y1: y - h / 2, r: () => r + 0.0012, a0, a1, th: 0.0024, rows: 1, cols: 16, bev: 0 }); },

  // ── a figure's set ──
  // kit(group, glow): the set; glow is the colour of its seams (they brighten as the hero's do: lit(kit, k))
  kit(group, glow) { return { group, pieces: [], glow: [], col: new THREE.Color(glow) }; },
  // add(kit, geo, mat, mount): mount { a, b, u = 0, ref = 'F', off: [x, y, z] (the piece's origin moved, in the bone's axes), side: 1 or -1
  // (mirrors off's x: the outside of a left leg is −x) }; glow: true for a seam (its material is the kit's light)
  add(K, geo, mat, mount, glow = false) {
    if (glow) { mat = new THREE.MeshBasicMaterial({ color: K.col.clone(), fog: true, side: THREE.DoubleSide }); K.glow.push(mat); }
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; K.group.add(m); K.pieces.push({ m, ...mount, u: mount.u || 0, ref: mount.ref || 'F', off: mount.off || null, side: mount.side || 1 }); return m;
  },
  // the joint each front reads: which joint the bone bends at, and the two it bends between
  BEND: { knee: { R: ['hpR', 'knR', 'ftR'], L: ['hpL', 'knL', 'ftL'] }, elbow: { R: ['shR', 'elR', 'haR'], L: ['shL', 'elL', 'haL'] } },
  _t: new THREE.Vector3(), _x: new THREE.Vector3(), _y: new THREE.Vector3(), _z: new THREE.Vector3(), _v: new THREE.Vector3(), _w: new THREE.Vector3(), _m: new THREE.Matrix4(),
  front(J, p, t, out) {
    if (p.ref === 'knee' || p.ref === 'elbow') {
      const B = this.BEND[p.ref][p.a.endsWith('L') || p.b.endsWith('L') ? 'L' : 'R'], A = J[B[0]], K = J[B[1]], E = J[B[2]];
      this._v.subVectors(A, K).normalize(); this._w.subVectors(E, K).normalize(); this._v.add(this._w); // into the bend: behind a knee, in front of an elbow
      out.copy(p.ref === 'knee' ? J.F : J.cF).multiplyScalar(0.35).addScaledVector(this._v, p.ref === 'knee' ? -2.5 : 2.5);
    } else out.copy(J[p.ref] || J.F);
    out.addScaledVector(t, -out.dot(t)); if (out.lengthSq() < 1e-6) out.copy(J.Rt).cross(t); return out.normalize();
  },
  place(K, J, s) {
    const t = this._t, X = this._x, Y = this._y, Z = this._z;
    for (const p of K.pieces) {
      const A = J[p.a], B = J[p.b]; if (!A || !B) continue;
      t.subVectors(B, A); const L = t.length(); if (L < 1e-6) continue; t.divideScalar(L);
      Y.copy(t).negate(); this.front(J, p, t, Z); X.crossVectors(Y, Z).normalize();
      const m = p.m; m.position.copy(A).addScaledVector(t, p.u * L);
      if (p.off) m.position.addScaledVector(X, p.off[0] * p.side * s).addScaledVector(Y, p.off[1] * s).addScaledVector(Z, p.off[2] * s);
      this._m.makeBasis(X, Y, Z); m.quaternion.setFromRotationMatrix(this._m); m.scale.setScalar(s);
    }
  },
  // the seams' light: k 0 at rest, 1 at the full Weight
  lit(K, k) { for (const m of K.glow) m.color.copy(K.col).multiplyScalar(FX.lit * (0.75 + 0.9 * k)); },
  dispose(K) { for (const p of K.pieces) p.m.geometry.dispose(); for (const m of K.glow) m.dispose(); },
};
