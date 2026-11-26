// ─── Counterstance · a rigid mesh sewn onto a skin (2026-11-23) ───────────────────────────────────────────────────────────────────────
// A part from a model (js/meshfile.js) meets the figure's own skin somewhere: Clyde's look B head meets his neck. Laid one on the other the
// join shows: a step where the two shapes differ, a cut edge, two surfaces lit differently (the user: "its so obvious the frankensteining
// that has taken place here"). Sewn, the part's vertices near its edge follow the skin instead of the part: each is tied once to the nearest
// point on the skin's surface (a triangle and where in it), and every frame, after the skin is made, drawn onto that point by its weight
// (1 at the edge, fading to 0 up the band: the file's third weight), its normal with it. At the edge the two are one surface in any pose;
// up the band the part's own shape takes over. The sewn vertices come first in the file, so only their block is sent each frame.
//   new Stitch(mesh, skin, axis): mesh and skin.mesh under the same parent (their positions in one space); axis() → [a, b], the tube's axis
//   there (optional: the ties then run out from it); apply() after skin.done() each frame.
'use strict';

class Stitch {
  constructor(mesh, skin, axis = null, eps = 0) {
    const g = mesh.geometry; this.mesh = mesh; this.skin = skin; this.axis = axis; this.eps = eps; this.n = g.userData.nStitch || 0;
    const P = g.attributes.position.array, N = g.attributes.normal.array, W = g.attributes.aW;
    this.p0 = Float32Array.from(P.subarray(0, this.n * 3)); this.n0 = Float32Array.from(N.subarray(0, this.n * 3));
    this.w = new Float32Array(this.n); for (let i = 0; i < this.n; i++) this.w[i] = W ? W.getZ(i) : 1;
    this.tri = null; this.bc = null; this.M = new THREE.Matrix4(); this.Mi = new THREE.Matrix4(); this._v = new THREE.Vector3(); this._n = new THREE.Vector3();
  }
  // the ties: each sewn vertex's nearest point on the skin's triangles near the part (done at the first frame the skin is made)
  bind() {
    const S = this.skin, sp = S.pos, I = S.b.idx, M = this.M.copy(this.mesh.matrix), c = new THREE.Vector3().setFromMatrixPosition(M), n = this.n;
    const cand = []; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, x = (sp[a] + sp[b] + sp[d]) / 3 - c.x, y = (sp[a + 1] + sp[b + 1] + sp[d + 1]) / 3 - c.y, z = (sp[a + 2] + sp[b + 2] + sp[d + 2]) / 3 - c.z; if (x * x + y * y + z * z < 0.06) cand.push(t); }
    this.tri = new Uint32Array(n * 3); this.bc = new Float32Array(n * 3);
    { const GI = this.mesh.geometry.index.array, F = []; for (let t = 0; t < GI.length; t += 3) if (GI[t] < n || GI[t + 1] < n || GI[t + 2] < n) F.push(GI[t], GI[t + 1], GI[t + 2]); this.faces = Uint32Array.from(F); this.acc = new Float32Array(n * 3); } // (the faces round the sewn vertices: their normals are made from the shape as it's pulled)
    const p = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q = new THREE.Vector3(), tr = new THREE.Triangle(), bcv = new THREE.Vector3();
    // the tie: with an axis (a neck's: two points, the part's own space's parent's), along the line from it out through the vertex, to where
    // that line crosses the skin (a tube's: each vertex keeps its place round it; the nearest point slid a nape's vertices round to the sides);
    // else, or where the line meets nothing, the nearest point
    const ax = this.axis ? this.axis() : null, ab = ax ? new THREE.Vector3().subVectors(ax[1], ax[0]) : null, abl = ab ? ab.lengthSq() : 0, ray = new THREE.Ray(), hit = new THREE.Vector3(), o = new THREE.Vector3(), dir = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      p.set(this.p0[i * 3], this.p0[i * 3 + 1], this.p0[i * 3 + 2]).applyMatrix4(M); let best = Infinity, bt = -1;
      if (ax && abl > 1e-8) {
        const t = Math.max(0, Math.min(1, dir.subVectors(p, ax[0]).dot(ab) / abl)); o.copy(ax[0]).addScaledVector(ab, t); dir.subVectors(p, o); dir.addScaledVector(ab, -dir.dot(ab) / abl);
        const r = dir.length(); if (r > 1e-5) { dir.divideScalar(r); ray.set(o, dir);
          for (const tt of cand) { A.fromArray(sp, I[tt] * 3); B.fromArray(sp, I[tt + 1] * 3); C.fromArray(sp, I[tt + 2] * 3); if (!ray.intersectTriangle(A, B, C, false, hit)) continue; const d = Math.abs(hit.distanceTo(o) - r); if (d < best) { best = d; bt = tt; q.copy(hit); } } }
      }
      if (bt < 0) for (const t of cand) { A.fromArray(sp, I[t] * 3); B.fromArray(sp, I[t + 1] * 3); C.fromArray(sp, I[t + 2] * 3); tr.set(A, B, C).closestPointToPoint(p, hit); const d = hit.distanceToSquared(p); if (d < best) { best = d; bt = t; q.copy(hit); } }
      if (bt < 0) { this.w[i] = 0; continue; }
      A.fromArray(sp, I[bt] * 3); B.fromArray(sp, I[bt + 1] * 3); C.fromArray(sp, I[bt + 2] * 3); THREE.Triangle.getBarycoord(q, A, B, C, bcv);
      this.tri[i * 3] = I[bt]; this.tri[i * 3 + 1] = I[bt + 1]; this.tri[i * 3 + 2] = I[bt + 2]; this.bc[i * 3] = bcv.x; this.bc[i * 3 + 1] = bcv.y; this.bc[i * 3 + 2] = bcv.z;
    }
  }
  apply() {
    if (!this.n) return; const S = this.skin; if (!S.pos || !S.pos.length) return;
    this.mesh.updateMatrix(); if (!this.tri) this.bind();
    const M = this.M.copy(this.mesh.matrix), Mi = this.Mi.copy(M).invert(), e = M.elements, g = this.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, pa = P.array, na = N.array, sp = S.pos, sn = S.nor, v = this._v, nn = this._n;
    for (let i = 0; i < this.n; i++) {
      const w = this.w[i], k = i * 3; if (w <= 0) continue;
      const a = this.tri[k] * 3, b = this.tri[k + 1] * 3, c = this.tri[k + 2] * 3, u = this.bc[k], vv = this.bc[k + 1], ww = this.bc[k + 2];
      nn.set(sn[a] * u + sn[b] * vv + sn[c] * ww, sn[a + 1] * u + sn[b + 1] * vv + sn[c + 1] * ww, sn[a + 2] * u + sn[b + 2] * vv + sn[c + 2] * ww).normalize();
      const off = this.eps + (S.inset ? S.inset[this.tri[k]] * u + S.inset[this.tri[k + 1]] * vv + S.inset[this.tri[k + 2]] * ww : 0); // (back out by what a Wrap drew the skin in by: onto the model's surface itself)
      v.set(sp[a] * u + sp[b] * vv + sp[c] * ww, sp[a + 1] * u + sp[b + 1] * vv + sp[c + 1] * ww, sp[a + 2] * u + sp[b + 2] * vv + sp[c + 2] * ww).addScaledVector(nn, off).applyMatrix4(Mi);
      pa[k] = this.p0[k] + (v.x - this.p0[k]) * w; pa[k + 1] = this.p0[k + 1] + (v.y - this.p0[k + 1]) * w; pa[k + 2] = this.p0[k + 2] + (v.z - this.p0[k + 2]) * w;
      // (the skin's normal into the part's own space: by the transpose of its matrix's 3×3, the part being scaled unevenly; kept for the edge)
      const lx = e[0] * nn.x + e[1] * nn.y + e[2] * nn.z, ly = e[4] * nn.x + e[5] * nn.y + e[6] * nn.z, lz = e[8] * nn.x + e[9] * nn.y + e[10] * nn.z, ll = Math.hypot(lx, ly, lz) || 1;
      na[k] = lx / ll; na[k + 1] = ly / ll; na[k + 2] = lz / ll;
    }
    // the sewn vertices' normals from their faces as they now lie (blended between the part's and the skin's, they missed the band's own bend:
    // a dark ring round the neck), turning to the skin's own toward the edge, where the two are one surface
    const F = this.faces, acc = this.acc.fill(0), n = this.n;
    for (let t = 0; t < F.length; t += 3) {
      const i0 = F[t] * 3, i1 = F[t + 1] * 3, i2 = F[t + 2] * 3, ux = pa[i1] - pa[i0], uy = pa[i1 + 1] - pa[i0 + 1], uz = pa[i1 + 2] - pa[i0 + 2], qx = pa[i2] - pa[i0], qy = pa[i2 + 1] - pa[i0 + 1], qz = pa[i2 + 2] - pa[i0 + 2];
      const cx = uy * qz - uz * qy, cy = uz * qx - ux * qz, cz = ux * qy - uy * qx; // (area-weighted)
      for (const vi of [F[t], F[t + 1], F[t + 2]]) if (vi < n) { acc[vi * 3] += cx; acc[vi * 3 + 1] += cy; acc[vi * 3 + 2] += cz; }
    }
    for (let i = 0; i < n; i++) { const w = this.w[i], k = i * 3; if (w <= 0) continue; const gl = Math.hypot(acc[k], acc[k + 1], acc[k + 2]) || 1, t = w * w;
      const x = acc[k] / gl + (na[k] - acc[k] / gl) * t, y = acc[k + 1] / gl + (na[k + 1] - acc[k + 1] / gl) * t, z = acc[k + 2] / gl + (na[k + 2] - acc[k + 2] / gl) * t, l = Math.hypot(x, y, z) || 1;
      na[k] = x / l; na[k + 1] = y / l; na[k + 2] = z / l; }
    P.addUpdateRange(0, this.n * 3); P.needsUpdate = true; // (added to, not cleared: the hair's sway sends its own stretch too; the renderer clears them once sent)
    N.clearUpdateRanges(); N.addUpdateRange(0, this.n * 3); N.needsUpdate = true;
  }
}

// The other way round: the skin's own vertices drawn onto a guide that moves with the part (a model's neck, never drawn: models/
// clyde_b_neck.mesh), each by the guide's own weight where it lands (dev/tools/blender/cut-tube.py: 1 along the part's edge, fading to 0 at
// the guide's lower and outer edges, so the drawn and the undrawn meet without a step wherever it ends). So the figure's neck becomes the
// model's neck where the model's head meets it, and the head's stitch lands on what is already the same surface.
//   new Wrap(skin, guideGeo, mesh, axis, weightOf?, inset?): guideGeo in the mesh's own space (as its geometry), its aW.x the weight, aW.y
//   where the part covers the skin (drawn `inset` inside the guide there); weightOf(p) → 0..1, an extra weight from where a vertex lies in
//   that space (optional); apply() after skin.done(), before the part's Stitch.
class Wrap {
  constructor(skin, guide, mesh, axis, weightOf, inset = 0.005) { this.skin = skin; this.g = guide; this.mesh = mesh; this.axis = axis; this.weightOf = weightOf; this.inset = inset; this.ids = null; this.M = new THREE.Matrix4(); this.Mi = new THREE.Matrix4(); this.N3 = new THREE.Matrix3(); }
  bind() {
    const S = this.skin, sp = S.pos, M = this.M.copy(this.mesh.matrix), Mi = this.Mi.copy(M).invert(), GP = this.g.attributes.position.array, GI = this.g.index.array, GW = this.g.attributes.aW || null;
    const ax = this.axis(), ab = new THREE.Vector3().subVectors(ax[1], ax[0]), abl = ab.lengthSq();
    // the guide's triangles in the parent's space, bucketed by their height in the part's (2 cm bins)
    const gw = new Float32Array(GP.length), v = new THREE.Vector3(); for (let i = 0; i < GP.length; i += 3) { v.set(GP[i], GP[i + 1], GP[i + 2]).applyMatrix4(M); gw[i] = v.x; gw[i + 1] = v.y; gw[i + 2] = v.z; }
    const bins = new Map(), bin = (y) => Math.floor(y / 0.02); for (let t = 0; t < GI.length; t += 3) { const ys = [GP[GI[t] * 3 + 1], GP[GI[t + 1] * 3 + 1], GP[GI[t + 2] * 3 + 1]]; for (let b = bin(Math.min(...ys)); b <= bin(Math.max(...ys)); b++) (bins.get(b) || bins.set(b, []).get(b)).push(t); }
    const ids = [], tri = [], bc = [], w = [], ins = [], tr = new THREE.Triangle(), p = new THREE.Vector3(), lp = new THREE.Vector3(), o = new THREE.Vector3(), dir = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q = new THREE.Vector3(), bcv = new THREE.Vector3();
    for (let k = 0; k < S.b.n; k++) {
      p.fromArray(sp, k * 3); lp.copy(p).applyMatrix4(Mi); const wk = this.weightOf ? this.weightOf(lp) : 1; if (wk <= 0) continue;
      const t0 = Math.max(0, Math.min(1, dir.subVectors(p, ax[0]).dot(ab) / abl)); o.copy(ax[0]).addScaledVector(ab, t0); dir.subVectors(p, o); dir.addScaledVector(ab, -dir.dot(ab) / abl); const r = dir.length(); if (r < 1e-5 || r > 0.16) continue; dir.divideScalar(r); ray.set(o, dir);
      let best = Infinity, bt = -1; const b0 = bin(lp.y);
      // (the innermost of the guide's surfaces out that way: the neck's own skin, not hair hanging over it; nearest the vertex, a nape's
      // vertices took the neck and their neighbours the hair's underside, and the skin between them folded)
      for (let b = b0 - 1; b <= b0 + 1; b++) for (const t of bins.get(b) || []) { A.fromArray(gw, GI[t] * 3); B.fromArray(gw, GI[t + 1] * 3); C.fromArray(gw, GI[t + 2] * 3); if (!ray.intersectTriangle(A, B, C, false, hit)) continue; const d = hit.distanceTo(o); if (d < best) { best = d; bt = t; q.copy(hit); } }
      if (bt >= 0 && Math.abs(best - r) > 0.06) bt = -1; // (too far out that way to draw it to)
      if (bt < 0) { best = 0.03 * 0.03; for (let b = b0 - 1; b <= b0 + 1; b++) for (const t of bins.get(b) || []) { A.fromArray(gw, GI[t] * 3); B.fromArray(gw, GI[t + 1] * 3); C.fromArray(gw, GI[t + 2] * 3); tr.set(A, B, C).closestPointToPoint(p, hit); const d = hit.distanceToSquared(p); if (d < best) { best = d; bt = t; q.copy(hit); } } } // (the ray found nothing, a hole or an edge of the guide: its nearest point, if within 3 cm)
      if (bt < 0) continue;
      A.fromArray(gw, GI[bt] * 3); B.fromArray(gw, GI[bt + 1] * 3); C.fromArray(gw, GI[bt + 2] * 3); THREE.Triangle.getBarycoord(q, A, B, C, bcv);
      const gf = GW ? GW.getX(GI[bt]) * bcv.x + GW.getX(GI[bt + 1]) * bcv.y + GW.getX(GI[bt + 2]) * bcv.z : 1; if (wk * gf <= 0.002) continue; // (the guide's own fade: 0 at its lower and outer edges)
      ids.push(k); tri.push(GI[bt], GI[bt + 1], GI[bt + 2]); bc.push(bcv.x, bcv.y, bcv.z); w.push(wk * gf); ins.push(GW ? GW.getY(GI[bt]) * bcv.x + GW.getY(GI[bt + 1]) * bcv.y + GW.getY(GI[bt + 2]) * bcv.z : 0);
    }
    this.ids = Uint32Array.from(ids); this.tri = Uint32Array.from(tri); this.bc = Float32Array.from(bc); this.w = Float32Array.from(w); this.ins = Float32Array.from(ins);
    // (the guide's normals at its vertices, for the drawn skin's: the file's own, smoothed (cut-tube.py smooth=), else its triangles' faces, area-weighted)
    const GN = this.g.attributes.normal; if (GN) { this.gn = Float32Array.from(GN.array); return; }
    const gn = new Float32Array(GP.length); for (let t = 0; t < GI.length; t += 3) { const a = GI[t] * 3, b = GI[t + 1] * 3, c = GI[t + 2] * 3, ux = GP[b] - GP[a], uy = GP[b + 1] - GP[a + 1], uz = GP[b + 2] - GP[a + 2], qx = GP[c] - GP[a], qy = GP[c + 1] - GP[a + 1], qz = GP[c + 2] - GP[a + 2], cx = uy * qz - uz * qy, cy = uz * qx - ux * qz, cz = ux * qy - uy * qx; for (const i of [a, b, c]) { gn[i] += cx; gn[i + 1] += cy; gn[i + 2] += cz; } }
    this.gn = gn;
  }
  apply() {
    const S = this.skin; if (!S.pos || !S.pos.length) return; this.mesh.updateMatrix(); if (!this.ids) this.bind();
    const M = this.M.copy(this.mesh.matrix), N3 = this.N3.getNormalMatrix(M), GP = this.g.attributes.position.array, gn = this.gn, sp = S.pos, sn = S.nor, v = new THREE.Vector3(), n = new THREE.Vector3();
    if (!S.inset) S.inset = new Float32Array(S.b.n); this.sc = Math.cbrt(Math.abs(M.determinant())); // (the inset in the parent's space, for the stitch: the part's scale)
    for (let j = 0; j < this.ids.length; j++) {
      const k = this.ids[j] * 3, t = j * 3, a = this.tri[t] * 3, b = this.tri[t + 1] * 3, c = this.tri[t + 2] * 3, u = this.bc[t], vv = this.bc[t + 1], ww = this.bc[t + 2], w = this.w[j];
      n.set(gn[a] * u + gn[b] * vv + gn[c] * ww, gn[a + 1] * u + gn[b + 1] * vv + gn[c + 1] * ww, gn[a + 2] * u + gn[b + 2] * vv + gn[c + 2] * ww).normalize();
      // (where the part covers it, a little inside the guide: laid on the same surface the two fought, patches of each through the other)
      v.set(GP[a] * u + GP[b] * vv + GP[c] * ww, GP[a + 1] * u + GP[b + 1] * vv + GP[c + 1] * ww, GP[a + 2] * u + GP[b + 2] * vv + GP[c + 2] * ww).addScaledVector(n, -this.inset * this.ins[j]).applyMatrix4(M);
      n.applyMatrix3(N3).normalize();
      sp[k] += (v.x - sp[k]) * w; sp[k + 1] += (v.y - sp[k + 1]) * w; sp[k + 2] += (v.z - sp[k + 2]) * w; S.inset[this.ids[j]] = this.inset * this.ins[j] * w * this.sc;
      const x = sn[k] + (n.x - sn[k]) * w, y = sn[k + 1] + (n.y - sn[k + 1]) * w, z = sn[k + 2] + (n.z - sn[k + 2]) * w, l = Math.hypot(x, y, z) || 1; sn[k] = x / l; sn[k + 1] = y / l; sn[k + 2] = z / l;
    }
    S.geo.attributes.position.needsUpdate = true; S.geo.attributes.normal.needsUpdate = true;
  }
}
