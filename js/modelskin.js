// ─── Counterstance · a whole model worn on a hero's own rig (2026-11-25) ───────────────────────────────────────────────────────────────
// A generated model (the user's Meshy 2 Clyde: one fused mesh, no bones) is what is seen; the hero's figure is what moves it. The figure
// already carries a skin on rings of frames along the torso and each limb (dress.js Skin, kernels.js skin) and rigid parts placed from the
// joints (the head, the hands, the boots). Every vertex of the model is tied to those same frames, so each pose, clip and squash the rig
// makes moves the model with no bones of its own. The figure's own body and clothes are still made each frame, and not drawn.
//   ?cmodel=1 (the user, 2026-11-25: "the actual in game him moving around the playground"): Clyde wears models/clyde_m2.skin wherever
//   he is a HeroFigure, on WebGPU and WebGL; kept across reloads (localStorage), ?cmodel=0 takes it off. Off, this file changes nothing.
//   His look is held at A while it is on: the file is bound to that body's frames.
// The bind is made once, off line (dev/tools/model-proof.mjs bake=): ModelSkin.bind stands the model (straight, arms out) on the rig stood
// the same way and gives each vertex the frames of the figure's skin nearest it (its own side's limb only), the head, hands and boots
// taking over across a short band, smoothed over the model's surface; ModelSkin.pack writes it in the figure's own space, so one file
// serves every figure with that body, anywhere. Each frame (ModelWear.update, after the figure's body is finished): every frame's move
// since the bind as a dual quaternion, blended per vertex (the skin kernel's own math), normals turned with it.
// What hangs loose moves by itself (the user, 2026-11-26: "What about hair and clothing physics?"): ModelCloth. A bind marks the model's
// loose parts (its fit's zones: the hair, the rope's ends, the skirts), spreads particles over each by the model's own surface, and ties
// every loose vertex to the few nearest. Each frame a particle is drawn to where the skinned model has it, falls, lags and swings, held
// within a reach of that place that grows toward a hem or a tip, at its bind's distance from its neighbours, and out of the legs and
// the trunk; the vertices follow their particles, turned as they turn. ?ccloth=0: the model rigid, as it was.
'use strict';

const ModelSkin = {
  // a .body file (dev/tools/blender/bake-body.py): the model as Blender left it
  parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'CSB1') throw new Error('not a CSB1 body');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true); let o = 12;
    const take = (C, n) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return a; };
    return { nv, ni, pos: take(Float32Array, nv * 3), nor: take(Float32Array, nv * 3), uv: take(Float32Array, nv * 2), weld: take(Uint32Array, nv), idx: take(Uint32Array, ni) };
  },
  // the figure's rigid parts a model's head, hands and boots ride on, in the order a bind keeps them
  rigid(fig, J, s = 1) {
    const v = new THREE.Vector3(), near = (J0) => { let best = null, bd = 0.2; fig.dress.traverse((o) => { if (!o.isMesh || o.isModelWear || o.geometry.attributes.position.count < 200) return; o.updateWorldMatrix(true, false); const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(J0); if (d < bd) { bd = d; best = o; } }); return best; };
    return [fig.headM, ...ModelSkin.hands(fig, J, s), near(J.ftR) || fig.footR, near(J.ftL) || fig.footL];
  },
  // A hand's frame, from the joints alone: at the wrist, along the forearm, its palm turned by the chest's frame (the open hand's own law,
  // dress.js), whichever hand the figure draws there. (The model's hands rode the figure's open-hand meshes at first, and a hand that
  // closes round a gun is drawn as a fist: its open mesh is not placed, so the model's hand stayed where that mesh last was, or at the
  // world's origin if it had never been placed, the wrist's skin drawn out to it: the user's "enormous scythe coming out of him")
  hands(fig, J, s) {
    const H = fig._wearHands || (fig._wearHands = [new THREE.Object3D(), new THREE.Object3D()]), a = ModelSkin._a || (ModelSkin._a = new THREE.Vector3()), b = ModelSkin._b || (ModelSkin._b = new THREE.Vector3()), c = ModelSkin._c || (ModelSkin._c = new THREE.Vector3()), m = ModelSkin._m || (ModelSkin._m = new THREE.Matrix4());
    for (let i = 0; i < 2; i++) { const el = i ? J.elL : J.elR, ha = i ? J.haL : J.haR, sd = i ? -1 : 1, o = H[i];
      a.subVectors(ha, el); if (!(a.lengthSq() > 1e-10)) continue; a.normalize(); // (a forearm of no length: the frame kept as it was)
      b.copy(J.cRt).multiplyScalar(-0.4 * sd).addScaledVector(J.cF, -1); b.y -= 0.3; b.addScaledVector(a, -b.dot(a)); if (b.lengthSq() < 1e-6) b.copy(J.cF).addScaledVector(a, -J.cF.dot(a)); b.normalize();
      c.crossVectors(a, b); o.quaternion.setFromRotationMatrix(m.makeBasis(c, a, b)); o.position.copy(ha); o.scale.setScalar(s); o.updateMatrix(); o.matrixWorld.copy(o.matrix); }
    return H;
  },
  // the body a loose part is kept out of: a capsule from joint to joint, its radius (m)
  CAPS: [['hpR', 'knR', 0.1], ['hpL', 'knL', 0.1], ['knR', 'ftR', 0.07], ['knL', 'ftL', 0.07], ['hip', 'neck', 0.12]],
  // The loose parts (dev, within a bind). zones (a fit's `cloth`), in the rig's space at the bind (m: x its left, y up from the sole, z its
  // front), the first that holds a point taking it: { in: [shapes], out: [shapes], ramp: [ramps], h, max, k, damp, air, grav, shape, caps, chain }.
  // A shape: { box: [min, max] } or { ell: centre, r: radii }, with white / dark: the picture's brightness there at least / under that.
  // A ramp: how loose, 0 to 1, from `from` to `to` along { axis } or out from { point } or { ell, r } (in radii); several multiply
  // ({ all: [ramps] } the same, { any: [ramps] } the loosest of them).
  // h: the particles' spacing; max: a fully loose particle's reach from where the skin has it; k, damp: the pull back there and its
  // damping; air: the air's drag; grav: gravity's share; shape: how firmly neighbours keep the skin's shape between them (0-1); caps: kept out of the body (capR: as
  // if every limb were that thick, for what lies over the clothes).
  // edge: its seams' fade (m: ModelSkin.seams).
  // hang: the zone's skin is its seam's (what it hangs from), not each point's own: a rope's end tied at the belt is carried by the
  // belt alone, and falls and swings from there (skinned point by point it was squashed between the hip and a lifted thigh).
  // mark → each welded point's zone (-1: none) and how loose it is; cloth → the particles, from that.
  mark(m, lp, zones, pix, nw, rep) {
    const nZ = zones.length, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const lum = (i) => { if (!pix) return 0.5; const x = Math.min(pix.w - 1, Math.max(0, Math.floor(m.uv[i * 2] * pix.w))), y = Math.min(pix.h - 1, Math.max(0, Math.floor(m.uv[i * 2 + 1] * pix.h))), o = (y * pix.w + x) * 4; return (pix.data[o] * 0.3 + pix.data[o + 1] * 0.6 + pix.data[o + 2] * 0.1) / 255; };
    const ell = (c, r, x, y, z) => Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]);
    const inside = (sh, x, y, z, L) => { if (sh.white !== undefined && L < sh.white) return false; if (sh.dark !== undefined && L >= sh.dark) return false;
      if (sh.box) return x >= sh.box[0][0] && x <= sh.box[1][0] && y >= sh.box[0][1] && y <= sh.box[1][1] && z >= sh.box[0][2] && z <= sh.box[1][2];
      if (sh.ell) return ell(sh.ell, sh.r, x, y, z) <= 1; return true; };
    const ramp = (r, x, y, z) => r.any ? Math.max(...r.any.map((q) => ramp(q, x, y, z))) : r.all ? r.all.reduce((t, q) => t * ramp(q, x, y, z), 1) : sm(r.from, r.to, r.ell ? ell(r.ell, r.r, x, y, z) : r.point ? Math.hypot(x - r.point[0], y - r.point[1], z - r.point[2]) : [x, y, z]['xyz'.indexOf(r.axis)]);
    const zone = new Int8Array(nw).fill(-1), loose = new Float32Array(nw);
    for (let q = 0; q < nw; q++) { const i = rep[q]; if (i < 0) continue; const x = lp[i * 3], y = lp[i * 3 + 1], z = lp[i * 3 + 2], L = lum(i);
      for (let zi = 0; zi < nZ; zi++) { const Z = zones[zi]; if (!Z.in.some((sh) => inside(sh, x, y, z, L)) || (Z.out || []).some((sh) => inside(sh, x, y, z, L))) continue; let l = 1; for (const r of Z.ramp || []) l *= ramp(r, x, y, z); zone[q] = zi; loose[q] = l; break; } }
    return { zone, loose };
  },
  // A zone's seams (its `edge`, m): where it is one surface with what is not loose (a generated model is one fused mesh: a sash on the
  // chest is sewn to the skin round its edges), how loose it is fades to nothing over that distance along the surface, so it never tears
  // from what holds it (loose to its very edge, the sash's edge pulled off the still skin into a saw's teeth). An edge free in space is no seam.
  seams(mk, zones, nb, rep, lp) {
    const nw = nb.length, D = new Float32Array(nw).fill(Infinity), hd = [], hq = [], zone = mk.zone;
    const push = (d, q) => { let i = hd.length; hd.push(d); hq.push(q); while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hq[i] = hq[p]; i = p; } hd[i] = d; hq[i] = q; };
    const pop = () => { const top = hq[0], d = hd.pop(), q = hq.pop(), k = hd.length; if (k) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= k) break; if (c + 1 < k && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; hd[i] = hd[c]; hq[i] = hq[c]; i = c; } hd[i] = d; hq[i] = q; } return top; };
    const dist = (a, b) => { const i = rep[a] * 3, j = rep[b] * 3; return Math.hypot(lp[i] - lp[j], lp[i + 1] - lp[j + 1], lp[i + 2] - lp[j + 2]); };
    for (let q = 0; q < nw; q++) { const z = zone[q]; if (z < 0 || !zones[z].edge) continue; for (const o of nb[q]) if (zone[o] !== z) { D[q] = 0; push(0, q); break; } }
    while (hd.length) { const d = hd[0], q = pop(); if (d > D[q]) continue; const E = zones[zone[q]].edge; for (const o of nb[q]) { if (zone[o] !== zone[q]) continue; const nd = d + dist(q, o); if (nd < D[o] && nd < E) { D[o] = nd; push(nd, o); } } }
    const sm = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    for (let q = 0; q < nw; q++) { const z = zone[q]; if (z >= 0 && zones[z].edge) mk.loose[q] *= sm(D[q] / zones[z].edge); }
  },
  cloth(m, lp, zones, mk, nb, wid, rep, caps) {
    const n = m.nv, nw = nb.length, nZ = zones.length, nC = caps.length, zone = mk.zone, loose = mk.loose, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // ── the particles: spread over each zone's surface no nearer than h along it (the loosest points first, so a hem and a tip carry
    // theirs), every point of the zone owned by the particle nearest along the surface ──
    const D = new Float32Array(nw).fill(Infinity), own = new Int32Array(nw).fill(-1), seed = [], hd = [], hq = [];
    const push = (d, q) => { let i = hd.length; hd.push(d); hq.push(q); while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hq[i] = hq[p]; i = p; } hd[i] = d; hq[i] = q; };
    const pop = () => { const top = hq[0], d = hd.pop(), q = hq.pop(), k = hd.length; if (k) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= k) break; if (c + 1 < k && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; hd[i] = hd[c]; hq[i] = hq[c]; i = c; } hd[i] = d; hq[i] = q; } return top; };
    const dist = (a, b) => { const i = rep[a] * 3, j = rep[b] * 3; return Math.hypot(lp[i] - lp[j], lp[i + 1] - lp[j + 1], lp[i + 2] - lp[j + 2]); };
    const pl = []; // (a particle's own looseness, where it is not its point's: a chain's)
    for (let zi = 0; zi < nZ; zi++) { const h = zones[zi].h, mem = []; for (let q = 0; q < nw; q++) if (zone[q] === zi) mem.push(q); mem.sort((a, b) => loose[b] - loose[a]);
      // (a chain: a rope, a tail, anything thick that hangs. Cut across its length (down, at the bind) every h, each cut's points gathered
      // into the strands they are (points nearer than 0.6 h), a particle for each strand of each cut, at the point nearest its middle,
      // owning the whole cut: its cross-section moves as one, so it keeps its thickness. Spread over its surface like cloth, a tassel
      // pressed on a lifted thigh was pressed flat and crumpled)
      if (zones[zi].chain) { if (!mem.length) continue; let top = -Infinity; for (const q of mem) top = Math.max(top, lp[rep[q] * 3 + 1]); const cuts = new Map(); for (const q of mem) { const k = Math.floor((top - lp[rep[q] * 3 + 1]) / h); (cuts.get(k) || cuts.set(k, []).get(k)).push(q); }
        for (const [, pts] of [...cuts].sort((a, b) => a[0] - b[0])) { const par = pts.map((_, i) => i), find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
          const cell = new Map(), g = 0.6 * h, key = (q) => { const i = rep[q] * 3; return Math.floor(lp[i] / g) + ',' + Math.floor(lp[i + 2] / g); }; pts.forEach((q, i) => { const k = key(q); (cell.get(k) || cell.set(k, []).get(k)).push(i); });
          pts.forEach((q, i) => { const x = Math.floor(lp[rep[q] * 3] / g), z = Math.floor(lp[rep[q] * 3 + 2] / g); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of cell.get((x + a) + ',' + (z + b)) || []) if (o > i && Math.hypot(lp[rep[q] * 3] - lp[rep[pts[o]] * 3], lp[rep[q] * 3 + 2] - lp[rep[pts[o]] * 3 + 2]) < g) par[find(i)] = find(o); });
          const groups = new Map(); pts.forEach((q, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(q); });
          for (const grp of groups.values()) { let cx = 0, cy = 0, cz = 0, l = 0; for (const q of grp) { const i = rep[q] * 3; cx += lp[i]; cy += lp[i + 1]; cz += lp[i + 2]; l += loose[q]; } cx /= grp.length; cy /= grp.length; cz /= grp.length;
            let best = grp[0], bd = Infinity; for (const q of grp) { const i = rep[q] * 3, d = Math.hypot(lp[i] - cx, lp[i + 1] - cy, lp[i + 2] - cz); if (d < bd) { bd = d; best = q; } }
            const sid = seed.length; seed.push(best); pl[sid] = l / grp.length; for (const q of grp) { own[q] = sid; D[q] = 0; } } }
        continue; }
      // (a thin part is a shell with two faces, a long way apart along the surface and no way apart in space: a particle starts with every
      // point of its zone within 0.6 h of it in space, so both faces are its own and move as one sheet; a face each, a hem opened into a
      // saw's edge)
      const g = 0.6 * h, cell = new Map(), ck = (x, y, z) => x + ',' + y + ',' + z; for (const q of mem) { const i = rep[q] * 3, k = ck(Math.floor(lp[i] / g), Math.floor(lp[i + 1] / g), Math.floor(lp[i + 2] / g)); (cell.get(k) || cell.set(k, []).get(k)).push(q); }
      for (const q0 of mem) { if (D[q0] <= h) continue; const sid = seed.length; seed.push(q0); D[q0] = 0; own[q0] = sid; push(0, q0);
        { const i = rep[q0] * 3, x = Math.floor(lp[i] / g), y = Math.floor(lp[i + 1] / g), z = Math.floor(lp[i + 2] / g); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const o of cell.get(ck(x + a, y + b, z + c)) || []) { const e = dist(q0, o); if (o !== q0 && e < g && e < D[o]) { D[o] = e; own[o] = sid; push(e, o); } } }
        while (hd.length) { const d = hd[0], q = pop(); if (d > D[q]) continue; for (const o of nb[q]) { if (zone[o] !== zi) continue; const nd = d + dist(q, o); if (nd < D[o] && nd <= 2 * h) { D[o] = nd; own[o] = sid; push(nd, o); } } } } }
    const nP = seed.length, pv = new Uint32Array(nP), pr = new Float32Array(nP), pz = new Uint8Array(nP), lim = new Float32Array(nP * nC * 4), cd = new Float32Array(nC * 3), adj = Array.from({ length: nP }, () => new Set());
    for (let j = 0; j < nP; j++) { const q = seed[j], i = rep[q], Z = zones[zone[q]], x = lp[i * 3], y = lp[i * 3 + 1], z = lp[i * 3 + 2]; const lj = pl[j] ?? loose[q]; pv[j] = i; pz[j] = zone[q]; pr[j] = lj < 0.02 ? 0 : lj * Z.max;
      // (no nearer a limb's axis than it was at the bind, nor than the limb is thick; and the way out of the limb: from the axis to it as it
      // is at the bind)
      if (Z.caps) for (let c = 0; c < nC; c++) { const [ax, ay, az, bx, by, bz, R] = caps[c], ux = bx - ax, uy = by - ay, uz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz))), ox = x - ax - ux * t, oy = y - ay - uy * t, oz = z - az - uz * t, rho = Math.hypot(ox, oy, oz), l = Math.min(rho - 0.004, Z.capR ?? R), o = (j * nC + c) * 4; if (l < 0.012) continue; lim[o] = l; lim[o + 1] = ox / rho; lim[o + 2] = oy / rho; lim[o + 3] = oz / rho; } }
    caps.forEach(([ax, ay, az, bx, by, bz], c) => { const l = Math.hypot(bx - ax, by - ay, bz - az); cd.set([(bx - ax) / l, (by - ay) / l, (bz - az) / l], c * 3); });
    for (let t = 0; t < m.ni; t += 3) for (let e = 0; e < 3; e++) { const a = wid[m.idx[t + e]], b = wid[m.idx[t + (e + 1) % 3]]; if (zone[a] < 0 || zone[a] !== zone[b] || own[a] < 0 || own[b] < 0 || own[a] === own[b]) continue; adj[own[a]].add(own[b]); adj[own[b]].add(own[a]); }
    // (a generated model is many loose pieces, a tassel's head and fringe, a hem's flakes: a small piece's particles, and those of a piece
    // that is held nowhere (none of it at a seam), tied to the nearest particles of other pieces, so it moves with what it lies on and
    // hangs from what it hangs from; left to itself each flew or fell its own way, a part in shards)
    const strand = adj.map((a) => new Set(a)); // (each particle's neighbours along the surface alone, before the ties below: what a chain's vertices follow)
    const par = Array.from({ length: nP }, (_, j) => j), find = (j) => { while (par[j] !== j) j = par[j] = par[par[j]]; return j; }; for (let a = 0; a < nP; a++) for (const b of adj[a]) par[find(a)] = find(b);
    const size = new Uint32Array(nP), held = new Uint8Array(nP), piece = new Int32Array(nP); for (let j = 0; j < nP; j++) { piece[j] = find(j); size[piece[j]]++; if (pr[j] === 0) held[piece[j]] = 1; } let tied = 0;
    for (let a = 0; a < nP; a++) { const small = size[piece[a]] < 8; if (!small && held[piece[a]]) continue; const h = zones[pz[a]].h, near = [];
      for (let b = 0; b < nP; b++) { if (pz[b] !== pz[a] || piece[b] === piece[a]) continue; const d = dist(seed[a], seed[b]); if (d < (small ? 2.5 : 1.6) * h) near.push([d, b]); }
      near.sort((x, y) => x[0] - y[0]); for (const [, b] of near.slice(0, small ? 3 : 2)) { adj[a].add(b); adj[b].add(a); tied++; } }
    // (and a thin part is a shell with two faces, a long way apart along the surface and no way apart in space: particles nearer in
    // space than the spacing along the surface allows are sewn, so the faces move as one sheet; apart, a hem opened into a saw's edge)
    let sewn = 0; for (let a = 0; a < nP; a++) { const h = zones[pz[a]].h, near = []; for (let b = 0; b < nP; b++) { if (b === a || pz[b] !== pz[a] || adj[a].has(b)) continue; const d = dist(seed[a], seed[b]); if (d < 0.75 * h) near.push([d, b]); }
      near.sort((x, y) => x[0] - y[0]); for (const [, b] of near.slice(0, 2)) { adj[a].add(b); adj[b].add(a); sewn++; } } // (its two nearest: enough to hold the faces together)
    // (what is still held nowhere, through every tie: told, a zone's ramp or spacing to be looked at)
    for (let a = 0; a < nP; a++) for (const b of adj[a]) par[find(a)] = find(b); const held2 = new Uint8Array(nP); for (let j = 0; j < nP; j++) if (pr[j] === 0) held2[find(j)] = 1; let adrift = 0; for (let j = 0; j < nP; j++) if (!held2[find(j)]) adrift++;
    const ea = [], el = []; for (let a = 0; a < nP; a++) for (const b of adj[a]) if (b > a && (pr[a] > 0 || pr[b] > 0)) { ea.push(a, b); el.push(dist(seed[a], seed[b])); }
    // ── every loose vertex: its owner and the owner's neighbours, the four nearest, by how near; the weights sum to how loose it is ──
    const lv = [], l4 = [], lw = [];
    for (let i = 0; i < n; i++) { const q = wid[i], s = own[q]; if (zone[q] < 0 || s < 0) continue; const sv = Math.round(sm(0, 0.12, loose[q]) * 255); if (sv < 2) continue; const h = zones[zone[q]].h;
      // (a chain's vertex follows its own strand only, its cut and the next: tied to the other tassel for the sim's sake and skinned by it
      // too, a tassel's vertices were drawn out toward the other whenever a knee parted them, streaks between)
      const ch = zones[zone[q]].chain, c = [s, ...(ch ? strand[s] : adj[s])].map((j) => { const k = pv[j] * 3, d = Math.hypot(lp[i * 3] - lp[k], lp[i * 3 + 1] - lp[k + 1], lp[i * 3 + 2] - lp[k + 2]); return [j, Math.max(0, 1 - d / ((ch ? 1.5 : 2.5) * h)) ** 2]; }).sort((a, b) => b[1] - a[1]).slice(0, 4).filter((e) => e[1] > 0); if (!c.length) c.push([s, 1]);
      let t = 0; for (const e of c) t += e[1]; let left = sv; lv.push(i); for (let e = 0; e < 4; e++) { if (e >= c.length) { l4.push(0); lw.push(0); continue; } const w = e === c.length - 1 ? left : Math.min(left, Math.round(c[e][1] / t * sv)); l4.push(c[e][0]); lw.push(w); left -= w; } }
    const zp = new Float32Array(nZ * 8); zones.forEach((Z, zi) => zp.set([Z.k ?? 20, Z.damp ?? 4, Z.air ?? 0.5, Z.grav ?? 1, Z.shape ?? 0.3, 0, 0, 0], zi * 8));
    if (nP > 65535) throw new Error('too many particles');
    return { nZ, nP, nE: el.length, nLV: lv.length, nC, zp, pv, pr, pz, lim, cd, ea: Uint32Array.from(ea), el: Float32Array.from(el), lv: Uint32Array.from(lv), l4: Uint16Array.from(l4), lw: Uint8Array.from(lw), info: zones.map((Z, zi) => { let p = 0, f = 0; for (let j = 0; j < nP; j++) if (pz[j] === zi) { p++; if (pr[j] > 0) f++; } return Z.name + ': ' + p + ' particles, ' + f + ' free'; }).concat([el.length + ' edges', tied + ' ties between pieces', sewn + ' sewn across a shell', adrift + ' particles adrift', lv.length + ' loose vertices']) };
  },
  sum(F0) { let t = 0; for (let i = 0; i < F0.length; i++) t += Math.abs(F0[i]) * (1 + (i % 7)); return t; },

  // The bind (dev): model m on figure fig as ent stands now (straight, arms out, at scale 1). fit: the model's own landmarks, in its units
  // (y up, +z its front, +x its left): k its scale to metres; sole, shoulderY (the arms' axis), chinY; armZ (the arms' axis, front to
  // back); shX, elX, wrX (the shoulder joint, the elbow, the wrist, out along an arm). → the data ModelWear draws from (pack writes it).
  bind(m, fig, ent, fit, opts = {}) {
    const n = m.nv, S = fig.skin, B = S.b, J = ent.J, k = fit.k; if ((ent.scale || 1) !== 1) throw new Error('bind at scale 1');
    const P0 = new THREE.Vector3(ent.x, ent.y, ent.z), F = J.F.clone(), L = J.Rt.clone().multiplyScalar(-1), v3 = new THREE.Vector3();
    const loc = (v) => { const d = v.clone().sub(P0); return [d.dot(L), d.y, d.dot(F)]; };
    const shR = loc(J.shR), SW = Math.abs(shR[0]), EL = Math.abs(loc(J.elR)[0]), WR = Math.abs(loc(J.haR)[0]), YS = shR[1], ZS = shR[2], hipY = loc(J.hpR)[1];
    if (!(EL > SW + 0.15 && WR > EL + 0.15 && Math.abs(loc(J.haR)[1] - YS) < 0.03 && Math.abs(loc(J.haL)[1] - YS) < 0.03)) throw new Error('bind: the figure is not stood as the model stands (arms straight out)');
    // ── conform: model units → the rig's own space (metres from its root: x its left, y up, z its front) ──
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const armX = (ax) => ax < fit.elX ? SW + (ax - fit.shX) * (EL - SW) / (fit.elX - fit.shX) : ax < fit.wrX ? EL + (ax - fit.elX) * (WR - EL) / (fit.wrX - fit.elX) : WR + (ax - fit.wrX) * k;
    const lp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], ax = Math.abs(x), sg = x < 0 ? -1 : 1;
      let lx = x * k, ly = (y - fit.sole) * k, lz = z * k;
      const a = sm(fit.shX - 0.05, fit.shX + 0.04, ax) * sm(fit.shoulderY - 0.2, fit.shoulderY - 0.1, y); // (an arm: out past the shoulder, at the arms' height)
      if (a > 0) { lx += (sg * armX(ax) - lx) * a; ly += (YS + (y - fit.shoulderY) * k - ly) * a; lz += (ZS + (z - fit.armZ) * k - lz) * a; }
      lp[i * 3] = lx; lp[i * 3 + 1] = ly; lp[i * 3 + 2] = lz;
    }
    // ── the frames: the skin's rings, then the rigid parts ──
    const nS = B.nS, rig = ModelSkin.rigid(fig, J), NF = nS + rig.length, HEAD = nS, HANDR = nS + 1, HANDL = nS + 2, FOOTR = nS + 3, FOOTL = nS + 4;
    // ── weights from the figure's skin, as it stands now ──
    const sp = S.pos, sv = B.n, par = skinParams(B), sl = new Float32Array(sv * 3);
    for (let i = 0; i < sv; i++) { const l = loc(v3.set(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2])); sl[i * 3] = l[0]; sl[i * 3 + 1] = l[1]; sl[i * 3 + 2] = l[2]; }
    const CELL = 0.06, key = (a, b, c) => (a + 512) + (b + 512) * 1024 + (c + 512) * 1048576, grid = new Map();
    for (let i = 0; i < sv; i++) { const kk = key(Math.floor(sl[i * 3] / CELL), Math.floor(sl[i * 3 + 1] / CELL), Math.floor(sl[i * 3 + 2] / CELL)); (grid.get(kk) || grid.set(kk, []).get(kk)).push(i); }
    // (the parts: 0 the torso, 1 the neck, 2 the right arm, 3 the left, 4 the right leg, 5 the left, 6 a hip's bridge, 7 a shoulder's; the
    // character's right is the model's -x)
    const W = new Array(n), nearOut = [];
    const allowed = (part, lx, ly) => {
      if (Math.abs(lx) > SW + 0.07) return part === (lx < 0 ? 2 : 3) || part === 7;
      if (part === 2) return lx < -SW + 0.1; if (part === 3) return lx > SW - 0.1;
      if (ly < hipY - 0.06) { if (part === 4) return lx < 0.02; if (part === 5) return lx > -0.02; }
      return true;
    };
    let far = 0;
    for (let i = 0; i < n; i++) {
      const lx = lp[i * 3], ly = lp[i * 3 + 1], lz = lp[i * 3 + 2], cx = Math.floor(lx / CELL), cy = Math.floor(ly / CELL), cz = Math.floor(lz / CELL); let d0 = Infinity;
      for (let r = 1; r <= 9; r++) { nearOut.length = 0; d0 = Infinity; const r2 = (r * CELL) ** 2;
        for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const g = grid.get(key(cx + a, cy + b, cz + c)); if (!g) continue;
          for (const j of g) { if (!allowed(par[j * 4], lx, ly)) continue; const dx = sl[j * 3] - lx, dy = sl[j * 3 + 1] - ly, dz = sl[j * 3 + 2] - lz, d = dx * dx + dy * dy + dz * dz; if (d <= r2) { nearOut.push(d, j); if (d < d0) d0 = d; } } }
        if (d0 < Infinity && Math.sqrt(d0) + 0.06 <= r * CELL) break; } // (far enough out to hold everything within 6 cm of the nearest)
      const w = W[i] = new Map(); if (d0 === Infinity) { far++; continue; }
      // (every skin vertex within 6 cm of the nearest one, each by 1 / (d² + 2 cm²): the weights change smoothly across the model's surface)
      const lim = (Math.sqrt(d0) + 0.06) ** 2;
      for (let e = 0; e < nearOut.length; e += 2) { const d = nearOut[e], j = nearOut[e + 1]; if (d > lim) continue; const wj = 1 / (d + 0.0004); for (let c = 0; c < B.cnt[j]; c++) { const f = B.ii[j * 6 + c]; w.set(f, (w.get(f) || 0) + wj * B.ww[j * 6 + c]); } }
    }
    // ── smoothed over the model's own surface (its welded points: the vertices split by their UVs are one) ──
    const wid = m.weld; let nw = 0; for (let i = 0; i < n; i++) if (wid[i] >= nw) nw = wid[i] + 1;
    const rep = new Int32Array(nw).fill(-1), nb = Array.from({ length: nw }, () => new Set());
    for (let i = 0; i < n; i++) if (rep[wid[i]] < 0) rep[wid[i]] = i;
    for (let t = 0; t < m.ni; t += 3) { const a = wid[m.idx[t]], b = wid[m.idx[t + 1]], c = wid[m.idx[t + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    const norm = (w) => { let t = 0; for (const v of w.values()) t += v; if (t > 0) for (const [f, v] of w) w.set(f, v / t); return w; };
    let WW = Array.from({ length: nw }, (_, q) => norm(new Map(rep[q] >= 0 ? W[rep[q]] : [])));
    for (let it = 0; it < (opts.smooth ?? 12); it++) { const nx = new Array(nw);
      for (let q = 0; q < nw; q++) { const w = new Map(); for (const [f, v] of WW[q]) w.set(f, v * 1.5); for (const o of nb[q]) for (const [f, v] of WW[o]) w.set(f, (w.get(f) || 0) + v / nb[q].size); nx[q] = norm(w); }
      WW = nx; }
    // (loose cloth that hangs between two limbs, the skirts between the legs and what lies over a shoulder: smoothed much further, so it
    // is shared out across the gap instead of parting at a line down the middle)
    { const wide = new Uint8Array(nw), yw = new Float32Array(nw), xw = new Float32Array(nw); for (let i = 0; i < n; i++) { yw[wid[i]] = lp[i * 3 + 1]; xw[wid[i]] = Math.abs(lp[i * 3]); }
      for (let q = 0; q < nw; q++) wide[q] = (yw[q] > 0.5 && yw[q] < hipY + 0.12 && xw[q] < 0.3) || (yw[q] > YS - 0.22 && yw[q] < YS + 0.12 && xw[q] > SW - 0.13 && xw[q] < SW + 0.1) ? 1 : 0;
      for (let it = 0; it < (opts.smoothWide ?? 40); it++) { const nx = WW.slice();
        for (let q = 0; q < nw; q++) { if (!wide[q]) continue; const w = new Map(); for (const [f, v] of WW[q]) w.set(f, v); for (const o of nb[q]) for (const [f, v] of WW[o]) w.set(f, (w.get(f) || 0) + v / nb[q].size); if (w.size > 8) { const t = [...w].sort((p, r) => r[1] - p[1]).slice(0, 8); w.clear(); for (const [f, v] of t) w.set(f, v); } nx[q] = norm(w); }
        WW = nx; } }
    // ── the loose parts marked; a zone that hangs takes its seam's skin (the mean of its points held fast), each point by how loose ──
    const mk = fit.cloth ? ModelSkin.mark(m, lp, fit.cloth, opts.pix, nw, rep) : null;
    if (mk) ModelSkin.seams(mk, fit.cloth, nb, rep, lp);
    if (mk) fit.cloth.forEach((Z, zi) => { if (!Z.hang) return; const an = new Map(); let c = 0; for (let q = 0; q < nw; q++) if (mk.zone[q] === zi && mk.loose[q] < 0.05) { c++; for (const [f, v] of WW[q]) an.set(f, (an.get(f) || 0) + v); } if (!c) return; norm(an);
      for (let q = 0; q < nw; q++) { if (mk.zone[q] !== zi) continue; const a = sm(0, 0.3, mk.loose[q]), w = new Map(); for (const [f, v] of WW[q]) w.set(f, v * (1 - a)); for (const [f, v] of an) w.set(f, (w.get(f) || 0) + v * a); WW[q] = norm(w); } });
    // ── the rigid parts take their own: the head above the chin, each hand past its wrist, each boot under its ankle ──
    const chin = (fit.chinY - fit.sole) * k, ankle = opts.ankle ?? 0.1, ii = new Uint8Array(n * 4), ww = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const lx = lp[i * 3], ly = lp[i * 3 + 1], w = new Map(WW[wid[i]]); let rf = -1, rw = 0;
      if (Math.abs(lx) > WR - 0.04) { rf = lx < 0 ? HANDR : HANDL; rw = sm(WR - 0.04, WR + 0.03, Math.abs(lx)); }
      else if (ly > chin - 0.07 && Math.abs(lx) < SW) { rf = HEAD; rw = sm(chin - 0.07, chin + 0.01, ly); }
      else if (ly < ankle) { rf = lx < 0 ? FOOTR : FOOTL; rw = sm(ankle, ankle - 0.06, ly); }
      if (rw > 0) { for (const [f, v] of w) w.set(f, v * (1 - rw)); w.set(rf, rw); }
      const top = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4); let t = 0; for (const e of top) t += e[1];
      if (!top.length || !(t > 0)) { ii[i * 4] = 0; ww[i * 4] = 255; continue; }
      let left = 255; for (let e = 0; e < top.length; e++) { const q = e === top.length - 1 ? left : Math.min(left, Math.round(top[e][1] / t * 255)); ii[i * 4 + e] = top[e][0]; ww[i * 4 + e] = q; left -= q; }
    }
    // ── into the figure's own space: each ring's and each rigid part's place at the bind, undone (D: a ring's X(bind)⁻¹ after the
    // root's frame; E: a part's matrix at the bind, inverted, after it), so a figure anywhere, facing anywhere, wears the same file ──
    const Cm = new THREE.Matrix4().makeBasis(L, new THREE.Vector3(0, 1, 0), F).setPosition(P0), ce = Cm.elements, M = S.M, D = new Float64Array(nS * 12);
    for (let q = 0; q < nS; q++) { const o = q * 12, dx = P0.x - M[o + 9], dy = P0.y - M[o + 10], dz = P0.z - M[o + 11];
      for (let r = 0; r < 3; r++) { // row r of R(bind)ᵀ is column r of R(bind): M[o + r], M[o + 3 + r], M[o + 6 + r]
        const a = M[o + r], b = M[o + 3 + r], c = M[o + 6 + r];
        D[o + r * 3] = a * ce[0] + b * ce[1] + c * ce[2]; D[o + r * 3 + 1] = a * ce[4] + b * ce[5] + c * ce[6]; D[o + r * 3 + 2] = a * ce[8] + b * ce[9] + c * ce[10];
        D[o + 9 + r] = a * dx + b * dy + c * dz; } }
    const E = new Float32Array(rig.length * 16); rig.forEach((o, j) => { o.updateWorldMatrix(true, false); E.set(new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(Cm).elements, j * 16); });
    const nor = new Int8Array(n * 3); for (let i = 0; i < n * 3; i++) nor[i] = Math.round(Math.max(-1, Math.min(1, m.nor[i])) * 127);
    const cloth = mk ? ModelSkin.cloth(m, lp, fit.cloth, mk, nb, wid, rep, ModelSkin.CAPS.map(([a, b, R]) => [...loc(J[a]), ...loc(J[b]), R])) : null;
    return { cloth, nv: n, ni: m.ni, nS, nR: rig.length, f0: ModelSkin.sum(B.F0), lp, nor, uv: m.uv, ii, ww, D, E, idx: m.idx, info: { vertices: n, frames: NF, noSkinNear: far, rig: { SW, EL, WR, YS, hipY, headY: loc(J.head)[1], neckY: loc(J.neck)[1], headR: ent.build.headR }, cloth: cloth && cloth.info } };
  },
  // 'CSW1', uint32 vertices, indices, rings, rigid parts; float64 the skin's bind checked (sum); float32 positions (xyz, the figure's own
  // space), int8 normals (padded to 4), float32 uvs, uint8 frames (4 a vertex), uint8 weights (4, of 255), float64 D (12 a ring), float32
  // E (16 a part), uint32 indices
  // 'CSW2': the same, then the loose parts: uint32 zones, particles, edges, loose vertices, capsules; float32 the zones' numbers (8 a
  // zone: k, damp, air, grav, shape); uint32 each particle's vertex, float32 its reach, uint8 its zone (padded), float32 its limits (a capsule: how near its
  // axis, the way out, 4), float32 the capsules' directions at the bind (3 each); uint32 the edges' ends, float32 their lengths; uint32 the loose vertices, uint16 their particles (4), uint8 weights (4)
  pack(d) {
    const pad = (n) => (4 - (n % 4)) % 4, c = d.cloth, size = 20 + 8 + d.nv * 12 + d.nv * 3 + pad(d.nv * 3) + d.nv * 8 + d.nv * 8 + d.nS * 96 + d.nR * 64 + d.ni * 4 + (c ? 20 + c.nZ * 32 + c.nP * 8 + c.nP + pad(c.nP) + c.nP * c.nC * 16 + c.nC * 12 + c.nE * 12 + c.nLV * 16 : 0), out = new Uint8Array(size), dv = new DataView(out.buffer); let o = 0;
    for (const ch of c ? 'CSW2' : 'CSW1') out[o++] = ch.charCodeAt(0); for (const v of [d.nv, d.ni, d.nS, d.nR]) { dv.setUint32(o, v, true); o += 4; } dv.setFloat64(o, d.f0, true); o += 8;
    const put = (a, p = 0) => { out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o); o += a.byteLength + p; };
    put(d.lp); put(d.nor, pad(d.nv * 3)); put(d.uv); put(d.ii); put(d.ww); put(d.D); put(d.E); put(d.idx);
    if (c) { for (const v of [c.nZ, c.nP, c.nE, c.nLV, c.nC]) { dv.setUint32(o, v, true); o += 4; } put(c.zp); put(c.pv); put(c.pr); put(c.pz, pad(c.nP)); put(c.lim); put(c.cd); put(c.ea); put(c.el); put(c.lv); put(c.l4); put(c.lw); }
    return out;
  },
  unpack(buf) {
    const dv = new DataView(buf), mg = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)); if (mg !== 'CSW1' && mg !== 'CSW2') throw new Error('not a CSW skin');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), nS = dv.getUint32(12, true), nR = dv.getUint32(16, true), f0 = dv.getFloat64(20, true); let o = 28;
    const take = (C, n, p = 0) => { const a = new C(buf.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT + p; return a; };
    const d = { nv, ni, nS, nR, f0, lp: take(Float32Array, nv * 3), nor: take(Int8Array, nv * 3, (4 - ((nv * 3) % 4)) % 4), uv: take(Float32Array, nv * 2), ii: take(Uint8Array, nv * 4), ww: take(Uint8Array, nv * 4), D: take(Float64Array, nS * 12), E: take(Float32Array, nR * 16), idx: take(Uint32Array, ni), cloth: null };
    if (mg === 'CSW2') { const nZ = dv.getUint32(o, true), nP = dv.getUint32(o + 4, true), nE = dv.getUint32(o + 8, true), nLV = dv.getUint32(o + 12, true), nC = dv.getUint32(o + 16, true); o += 20;
      d.cloth = { nZ, nP, nE, nLV, nC, zp: take(Float32Array, nZ * 8), pv: take(Uint32Array, nP), pr: take(Float32Array, nP), pz: take(Uint8Array, nP, (4 - (nP % 4)) % 4), lim: take(Float32Array, nP * nC * 4), cd: take(Float32Array, nC * 3), ea: take(Uint32Array, nE * 2), el: take(Float32Array, nE), lv: take(Uint32Array, nLV), l4: take(Uint16Array, nLV * 4), lw: take(Uint8Array, nLV * 4) }; }
    return d;
  },
  // does this figure carry the body a bind was made on?
  fits(d, fig) { const S = fig.skin; return !!S && S.b.nS === d.nS && Math.abs(ModelSkin.sum(S.b.F0) - d.f0) < 1e-6 * Math.max(1, d.f0); },

  // ── the model's material: its own picture, lit by the place's lights, with every sign the game gives a figure (the rim's colour and
  // strength, a hit's white, the fade, lights out, the impact frames' flat colour): the uniforms are a figure material's own (makeShadow),
  // so whatever the game writes to a figure's materials reaches it. Its vertex stage moves the model (w: the ModelWear): each vertex's four
  // frames read from a texture (two texels a frame: a dual quaternion's real and dual parts), blended and applied to its place at the
  // bind; then, where it is loose, its four particles' shift and turn from a second texture (three texels a particle: a row of the
  // shift and of the turn less one in each). The shadow pass draws it by positionNode, the same move without the normal ──
  // (o.skinned: a rigged model (js/rigwear.js), moved by three's own skinning, none of the vertex stage below; o.eyes its painted eyes)
  material(tex, w, o = {}) {
    const T = window.TSL; if (!T || !THREE.MeshStandardNodeMaterial) throw new Error('no node materials');
    const U = makeShadow('#15161b').uniforms, r = (k, t) => T.reference('value', t, U[k]), white = window.WGPU.Light.whiteNode(), lit = r('uLit', 'float');
    const m = new THREE.MeshStandardNodeMaterial(); m.roughness = 0.5; m.metalness = 0; m.side = THREE.DoubleSide;
    // (2026-11-30, wave 6: a hero built clean in Blender (dev/tools/blender/hero-models.py, its rig file's look 'shade': Vee, Clyde) is drawn in
    // the slice's one graphic look, dev/targets/club_fight_{wide,close}.jpg: a deep matte-black suit, a crisp white Fresnel line round the
    // whole silhouette, the Weight seams exactly where the file marks them. A Taken (o.glowCol), a weapon and the old models keep their own)
    const SK = w && w.d && w.d.skel, shade = !!(o.skinned && SK && SK.look === 'shade' && !o.glowCol);
    const meshyShade = !!(o.skinned && SK && SK.look === 'meshy_shade' && !o.glowCol);
    if (!o.skinned) {
    const I = T.attribute('wearI', 'vec4'), W = T.attribute('wearW', 'vec4'), uS = T.reference('value', 'float', w.uS), uLoose = T.reference('value', 'float', w.uLoose), ft = w.ftex, pt = w.ptex, AX = ['x', 'y', 'z', 'w'];
    const moved = (withNormal) => {
      const q0 = T.textureLoad(ft, T.ivec2(0, T.int(I.x))), R = T.vec4(0).toVar(), D = T.vec4(0).toVar();
      for (const ax of AX) { const i = T.int(I[ax]), qr = T.textureLoad(ft, T.ivec2(0, i)), qd = T.textureLoad(ft, T.ivec2(1, i)), sw = T.select(T.dot(qr, q0).lessThan(0), W[ax].negate(), W[ax]); R.addAssign(qr.mul(sw)); D.addAssign(qd.mul(sw)); }
      const il = T.float(1).div(T.length(R)); R.mulAssign(il); D.mulAssign(il);
      // (the fingers curled first, in the bind's own space: ModelWear.hands)
      let g0 = T.positionGeometry, n0 = T.normalGeometry;
      if (w.curl) { const cA = T.attribute('curlS', 'vec2'), cS = cA.x, tA = cA.y, k = cS.abs(), GP = g0.toVar(), GN = n0.toVar();
        w.curl.forEach((h, i) => { const q = h.E.mul(T.vec4(g0, 1)).xyz.toVar(), m = h.E.mul(T.vec4(n0, 0)).xyz.toVar(), y0 = q.y;
          for (let j = 2; j >= 0; j--) { const px = h.px[j], py = h.py[j], a = h.a[AX[j]].mul(T.smoothstep(py - 0.013, py + 0.013, y0)).mul(k), c = T.cos(a), s = T.sin(a), dx = q.x.sub(px), dy = q.y.sub(py);
            q.assign(T.vec3(dx.mul(c).sub(dy.mul(s)).add(px), dx.mul(s).add(dy.mul(c)).add(py), q.z)); m.assign(T.vec3(m.x.mul(c).sub(m.y.mul(s)), m.x.mul(s).add(m.y.mul(c)), m.z)); }
          // (the thumb: swung about the hand's length from its root, across the bent fingers)
          { const tw = tA.mul(i ? -1 : 1).max(0).mul(T.smoothstep(h.tx0, h.tx1, q.x.mul(h.sd))), a = h.a.w.mul(tw), c = T.cos(a), s = T.sin(a), dx = q.x.sub(h.tp[0]), dz = q.z.sub(h.tp[1]);
            q.assign(T.vec3(dx.mul(c).add(dz.mul(s)).add(h.tp[0]), q.y, dx.mul(s).negate().add(dz.mul(c)).add(h.tp[1]))); m.assign(T.vec3(m.x.mul(c).add(m.z.mul(s)), m.y, m.x.mul(s).negate().add(m.z.mul(c)))); }
          const on = i ? cS.lessThan(-0.001).or(tA.lessThan(-0.001)) : cS.greaterThan(0.001).or(tA.greaterThan(0.001)); GP.assign(T.select(on, h.Ei.mul(T.vec4(q, 1)).xyz, GP)); GN.assign(T.select(on, h.Ei.mul(T.vec4(m, 0)).xyz, GN)); });
        g0 = GP; n0 = GN; }
      const p0 = g0.mul(uS), P = p0.add(T.cross(R.xyz, T.cross(R.xyz, p0).add(p0.mul(R.w))).mul(2)).add(D.xyz.mul(R.w).sub(R.xyz.mul(D.w)).add(T.cross(R.xyz, D.xyz)).mul(2)).toVar();
      const Nn = withNormal ? n0.add(T.cross(R.xyz, T.cross(R.xyz, n0).add(n0.mul(R.w))).mul(2)).toVar() : null;
      if (pt) { const CI = T.attribute('clothI', 'vec4'), CW = T.attribute('clothW', 'vec4'), dP = T.vec3(0).toVar(), dN = T.vec3(0).toVar();
        for (const ax of AX) { const j = T.int(CI[ax]), cw = CW[ax].mul(uLoose), a = T.textureLoad(pt, T.ivec2(0, j)), b = T.textureLoad(pt, T.ivec2(1, j)), c = T.textureLoad(pt, T.ivec2(2, j));
          dP.addAssign(T.vec3(a.x.add(T.dot(a.yzw, P)), b.x.add(T.dot(b.yzw, P)), c.x.add(T.dot(c.yzw, P))).mul(cw)); if (withNormal) dN.addAssign(T.vec3(T.dot(a.yzw, Nn), T.dot(b.yzw, Nn), T.dot(c.yzw, Nn)).mul(cw)); }
        P.addAssign(dP); if (withNormal) Nn.addAssign(dN); }
      return { P, N: Nn };
    };
    m.positionNode = T.Fn(() => moved(false).P)(); // (the shadow pass, and anything else that asks a material where its vertices are)
    const both = T.Fn(() => { const o = moved(true); T.positionLocal.assign(o.P); T.normalLocal.assign(o.N); }, 'void');
    m.setupPosition = function () { both(); return T.positionLocal; }; // (the colour pass: the place and the normal together, as three's own skinning sets them)
    }
    const EYES = o.skinned ? o.eyes : CModel.eyes;
    let a = T.texture(tex, T.uv()).rgb;
    // (its painted eyes put out: the game's own are drawn there instead, ModelWear.fitEyes; what is bright within a small ellipsoid round
    // each, at the bind, taken to the face's own dark)
    if (EYES) { const p = T.positionGeometry; let k = T.float(0); for (const e of EYES) { const c = e.c || e, R = e.r ? [e.r[0] * 1.6 + 0.004, e.r[1] * 1.8 + 0.004, 0.03] : [0.032, 0.022, 0.03]; k = T.max(k, T.float(1).sub(T.smoothstep(0.75, 1, T.length(p.sub(T.vec3(...c)).div(T.vec3(...R)))))); }
      a = T.mix(a, T.vec3(0.03, 0.031, 0.036), k.mul(T.smoothstep(0.055, 0.2, T.dot(a, T.vec3(0.3, 0.6, 0.1))))); }
    const n = T.normalWorld, V = T.cameraPosition.sub(T.positionWorld).normalize(), edge = T.float(1).sub(T.dot(n, V).abs().clamp(0, 1));
    const band = T.smoothstep(0.64, 0.9, edge).mul(T.float(1).sub(T.smoothstep(0.55, 0.95, n.y).mul(0.6))), hit = r('uHit', 'float');
    m.colorNode = a.mul(lit);
    // (the rim and the hit's white are light the figure gives off: the camera's white, as the figures' own; and its own picture under the
    // moon, the old law's numbers: the figures are drawn by that law where a place has no light of its own)
    const moon = T.dot(n, r('uMoonDir', 'vec3')).mul(0.75).add(0.35).clamp(0, 1);
    const aE = o.skinned ? a.mul(0.55) : a; // (a rigged model's whites under the bloom's threshold: its sash and wraps are paper white; its lines to glow by a mask of their own)
    // (its lines: bright where the rig file found the surface round them dark, the white of the figures' own lines, under the world's light)
    // (a tinted glow (o.glowCol, a Taken's) is its mask alone: the rig file marks exactly what glows, and its picture there a deep blue under it)
    const line = o.glow ? (o.glowCol || shade ? T.attribute('glow', 'float') : T.smoothstep(meshyShade ? 0.36 : 0.55, meshyShade ? 0.70 : 0.85, T.dot(T.texture(tex, T.uv()).rgb, T.vec3(0.3, 0.6, 0.1))).mul(T.attribute('glow', 'float'))) : null;
    m.emissiveNode = aE.mul(moon.mul(1.3).add(0.3)).add(r('uRim', 'color').mul(r('uRimI', 'float')).mul(band).mul(moon.mul(moon).add(0.3)).mul(0.5)).mul(lit).add(T.vec3(1).mul(hit.mul(band.mul(0.85).add(0.15)))).mul(white);
    if (shade) {
      // (matte: pitch-black suit/hair never turn grey plastic or golden under spotlights; stark white sash stays crisp matte cloth BELOW bloom;
      // hair strands get restrained silhouette-only rim so Vee's multi-tier ponytail reads lush and dark instead of zebra-striped)
      const uCol = T.uv().x;
      const isHair = T.step(0.25, uCol).mul(T.step(uCol, 0.375));
      const isSash = T.step(0.375, uCol).mul(T.step(uCol, 0.50));
      m.roughnessNode = T.mix(T.float(0.90), T.float(0.78), isSash);
      // Keep diffuse response restrained on pitch-black suits and below-bloom on stark white sashes
      const diffScale = T.mix(T.float(0.52), T.float(0.68), isSash);
      m.colorNode = a.mul(diffScale).mul(lit);
      const eV = T.float(1).sub(T.dot(T.normalView, T.positionView.negate().normalize()).abs().clamp(0, 1));
      const rimSuit = T.smoothstep(0.84, 0.96, eV).mul(0.88);
      const rimHair = T.smoothstep(0.90, 0.985, eV).mul(0.28);
      const rimSash = T.smoothstep(0.88, 0.98, eV).mul(0.22);
      const rimBase = T.mix(T.mix(rimSuit, rimHair, isHair), rimSash, isSash);
      const rimS = rimBase.mul(T.float(1).sub(T.smoothstep(0.72, 0.98, n.y).mul(0.42)));
      const rimC = T.mix(T.vec3(1), r('uRim', 'color'), 0.2).mul(r('uRimI', 'float')).mul(moon.mul(0.25).add(0.92));
      const amb = T.mix(a.mul(0.22), a.mul(0.16), isSash).mul(moon.mul(0.45).add(0.55));
      m.emissiveNode = amb.add(rimC.mul(rimS)).mul(lit).add(T.vec3(1).mul(hit.mul(band.mul(0.85).add(0.15)))).mul(white);
    } else if (meshyShade) {
      // Studio-rigged sculpted Meshy hero (models/vee_b): preserves 2K/4K sculpted leather folds, buckles, chains,
      // companion tangent-space normal & roughness maps, sleek obsidian darks, crisp white Fresnel silhouette rim,
      // and pixel-sharp 2K glowing eyes + Weight-driven torso circuit seams (zero bloom on white sash/boot cuffs).
      const isHair = o.hair ? T.attribute('hair', 'float') : T.float(0); // (js/rigwear.js: the hair chains' share of each vertex)
      if (o.maps && o.maps.normal) { m.normalMap = o.maps.normal; m.normalScale = new THREE.Vector2(0.85, 0.85); }
      if (o.maps && o.maps.rough) {
        const mr = T.texture(o.maps.rough, T.uv());
        m.roughnessNode = T.mix(mr.g.clamp(0.32, 0.88), T.float(0.78), isHair);
        m.metalnessNode = mr.b.mul(0.45).clamp(0.0, 0.42).mul(T.float(1).sub(isHair));
      } else {
        m.roughnessNode = T.mix(T.float(0.62), T.float(0.78), isHair);
        m.metalnessNode = T.float(0.12).mul(T.float(1).sub(isHair));
      }
      const lumA = T.dot(a, T.vec3(0.299, 0.587, 0.114));
      const isLight = T.smoothstep(0.45, 0.72, lumA);
      m.colorNode = a.mul(T.mix(T.float(0.86), T.float(0.72), isLight)).mul(lit);
      const eV = T.float(1).sub(T.dot(T.normalView, T.positionView.negate().normalize()).abs().clamp(0, 1));
      // (the rim: the suit's crisp, the sash's faint, and a hair strand's only a razor-thin silver at the most grazing edge: thin layered
      // ponytail ribbons seen edge-on never flare broad white)
      const rimSuit = T.smoothstep(0.84, 0.96, eV).mul(0.68);
      const rimLight = T.smoothstep(0.88, 0.98, eV).mul(0.16);
      const rimHair = T.smoothstep(0.94, 0.994, eV).mul(0.16);
      const rimBase = T.mix(T.mix(rimSuit, rimLight, isLight), rimHair, isHair);
      const rimS = rimBase.mul(T.float(1).sub(T.smoothstep(0.72, 0.98, n.y).mul(0.42)));
      const rimC = T.mix(T.vec3(1), r('uRim', 'color'), 0.2).mul(r('uRimI', 'float')).mul(moon.mul(0.25).add(0.92));
      const amb = T.mix(a.mul(0.22), a.mul(0.14), isLight).mul(moon.mul(0.45).add(0.55));
      m.emissiveNode = amb.add(rimC.mul(rimS)).mul(lit).add(T.vec3(1).mul(hit.mul(band.mul(0.85).add(0.15)))).mul(white);
    }
    // (o.glowU: the lines' strength a value the wearer sets each frame ({ value }), the Weight in its seams: js/rigwear.js; else a fixed 1.6)
    // (o.glowCol: the lines' colour, white unless told (a Taken's electric blue, js/rigwear.js CRig.taken); o.crackle ({ value }: the time):
    // the overload's crackle on the veins (below the head: the eyes and the implant's ring stay steady), a wave running up them and sparks
    // that jump between their segments, frame to frame)
    let lk = line;
    if (line && o.crackle) { const p = T.positionGeometry, t = T.reference('value', 'float', o.crackle);
      const wave = T.sin(p.x.mul(80).add(p.y.mul(55)).add(p.z.mul(30)).sub(t.mul(26))).mul(0.5).add(0.5);
      const flick = T.fract(T.sin(T.floor(t.mul(22)).mul(12.9898).add(p.x.mul(31)).add(p.y.mul(57)).add(p.z.mul(13))).mul(43758.5453));
      lk = line.mul(T.mix(T.float(0.6).add(wave.pow(5).mul(0.9)).add(T.step(0.86, flick).mul(1.2)), T.float(1.15), T.smoothstep(1.56, 1.6, p.y))); }
    if (line) m.emissiveNode = m.emissiveNode.add((o.glowCol ? T.vec3(...o.glowCol) : T.vec3(1)).mul(lk).mul(o.glowU ? T.reference('value', 'float', o.glowU) : 1.6).mul(lit).mul(white));
    m.opacityNode = r('uAlpha', 'float');
    m.outputNode = T.select(r('uFlat', 'float').greaterThan(0.5), T.vec4(r('uFlatColor', 'color'), 1), T.output);
    m.uniforms = U; m._rimK = 1; m.isFigure = true; m.isModelWear = true; return m; // (_rimK: the rim's share setRim multiplies by, as makeShadow's own)
  },
};

// A worn model's loose parts, moving by themselves (a bind's `cloth`, ModelSkin.cloth). Particles on the model's surface, each with the
// place the skinned model has it now (its target): pulled there, falling, dragged by the air, held within its reach of the target (none
// at a seam, the most at a hem or a tip), keeping with its neighbours the shape the skin gives them, no further from them than at the bind,
// and out of the body's capsules. The loose vertices then follow their particles, moved as they moved, turned as they turned: in the
// vertex stage (ModelSkin.material), from what `fill` writes of each particle.
class ModelCloth {
  constructor(c) {
    const nP = c.nP; this.c = c; this.ok = false;
    this.p = new Float32Array(nP * 3); this.v = new Float32Array(nP * 3); this.t = new Float32Array(nP * 3); this.tp = new Float32Array(nP * 3); this.tt = new Float32Array(nP * 3); this.pp = new Float32Array(nP * 3);
    this.q = new Float32Array(nP * 4); for (let j = 0; j < nP; j++) this.q[j * 4 + 3] = 1; this.M = new Float32Array(nP * 9); this.dl = new Float32Array(nP * 3);
    // each particle's neighbours (its edges' other ends), for its turn
    const cnt = new Uint32Array(nP + 1); for (let e = 0; e < c.nE * 2; e++) cnt[c.ea[e] + 1]++; for (let j = 0; j < nP; j++) cnt[j + 1] += cnt[j];
    this.n0 = cnt; this.nn = new Uint16Array(c.nE * 2); const at = cnt.slice(0, nP); for (let e = 0; e < c.nE; e++) { const a = c.ea[e * 2], b = c.ea[e * 2 + 1]; this.nn[at[a]++] = b; this.nn[at[b]++] = a; }
  }
  // T: where the skin has each particle's vertex this frame (3 a particle); dt: seconds since the last (0: nothing moves, the loose
  // parts drawn as they were left); s: the body's scale; caps: the capsules' ends now (6 a capsule, the world's); root: the figure's
  // left and front now (6)
  step(T, dt, s, caps, root) {
    // each capsule's frame now: the figure's own, turned the short way from the capsule's direction at the bind to its direction now
    // (a thigh lifted to the front: what was in front of it is now above it)
    const CM = this.CM || (this.CM = new Float32Array(this.c.nC * 9));
    for (let q = 0; q < this.c.nC; q++) { const o = q * 6, cd = this.c.cd, Lx = root[0], Ly = root[1], Lz = root[2], Fx = root[3], Fy = root[4], Fz = root[5];
      const ax = cd[q * 3] * Lx + cd[q * 3 + 2] * Fx, ay = cd[q * 3] * Ly + cd[q * 3 + 1] + cd[q * 3 + 2] * Fy, az = cd[q * 3] * Lz + cd[q * 3 + 2] * Fz;
      let bx = caps[o + 3] - caps[o], by = caps[o + 4] - caps[o + 1], bz = caps[o + 5] - caps[o + 2]; const bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= bl; by /= bl; bz /= bl;
      const vx = ay * bz - az * by, vy = az * bx - ax * bz, vz = ax * by - ay * bx, f = 1 / (1 + Math.max(-0.999, ax * bx + ay * by + az * bz));
      // R = 1 + [v]x + [v]x² f, then R · (L, up, F)
      const r00 = 1 - (vy * vy + vz * vz) * f, r01 = -vz + vx * vy * f, r02 = vy + vx * vz * f, r10 = vz + vx * vy * f, r11 = 1 - (vx * vx + vz * vz) * f, r12 = -vx + vy * vz * f, r20 = -vy + vx * vz * f, r21 = vx + vy * vz * f, r22 = 1 - (vx * vx + vy * vy) * f, m = q * 9;
      CM[m] = r00 * Lx + r01 * Ly + r02 * Lz; CM[m + 1] = r01; CM[m + 2] = r00 * Fx + r01 * Fy + r02 * Fz; CM[m + 3] = r10 * Lx + r11 * Ly + r12 * Lz; CM[m + 4] = r11; CM[m + 5] = r10 * Fx + r11 * Fy + r12 * Fz; CM[m + 6] = r20 * Lx + r21 * Ly + r22 * Lz; CM[m + 7] = r21; CM[m + 8] = r20 * Fx + r21 * Fy + r22 * Fz; }
    const c = this.c, nP = c.nP, nC = c.nC, p = this.p, v = this.v, t = this.t, tp = this.tp, tt = this.tt, pp = this.pp, pr = c.pr, pz = c.pz, zp = c.zp, lim = c.lim;
    let jump = !this.ok; for (let k = 0; k < nP * 3; k += 3) { t[k] = T[k]; t[k + 1] = T[k + 1]; t[k + 2] = T[k + 2]; if (!jump && Math.abs(t[k] - tp[k]) + Math.abs(t[k + 1] - tp[k + 1]) + Math.abs(t[k + 2] - tp[k + 2]) > 1.2 * s) jump = true; }
    if (jump || !(p[0] === p[0])) { p.set(t); tp.set(t); v.fill(0); for (let j = 0; j < nP; j++) { this.q[j * 4] = this.q[j * 4 + 1] = this.q[j * 4 + 2] = 0; this.q[j * 4 + 3] = 1; } this.ok = true; } // (the first frame, a cut, a fault: at rest where the skin has it)
    const n = dt > 0.04 ? 3 : dt > 0.024 ? 2 : 1, h = dt / n, idt = 1 / dt, ET = this.et || (this.et = new Float32Array(c.nE * 4));
    for (let a = 1; a <= n && dt > 0; a++) { const f = a / n;
      for (let j = 0, k = 0; j < nP; j++, k += 3) {
        tt[k] = tp[k] + (t[k] - tp[k]) * f; tt[k + 1] = tp[k + 1] + (t[k + 1] - tp[k + 1]) * f; tt[k + 2] = tp[k + 2] + (t[k + 2] - tp[k + 2]) * f;
        if (pr[j] === 0) { p[k] = tt[k]; p[k + 1] = tt[k + 1]; p[k + 2] = tt[k + 2]; continue; }
        const z = pz[j] * 8, K = zp[z], dm = zp[z + 1], air = zp[z + 2], g = zp[z + 3] * 9.81 * s;
        for (let x = 0; x < 3; x++) { const vt = (t[k + x] - tp[k + x]) * idt; let vv = v[k + x]; vv += (K * (tt[k + x] - p[k + x]) - dm * (vv - vt) - air * vv - (x === 1 ? g : 0)) * h; v[k + x] = vv; pp[k + x] = p[k + x]; p[k + x] += vv * h; }
      }
      // (each edge as the skin has it this step, and how long it may be: once, for every pass)
      for (let e = 0, o = 0; e < c.nE; e++, o += 4) { const ka = c.ea[e * 2] * 3, kb = c.ea[e * 2 + 1] * 3, tx = tt[ka] - tt[kb], ty = tt[ka + 1] - tt[kb + 1], tz = tt[ka + 2] - tt[kb + 2], L = c.el[e] * s, ds = Math.sqrt(tx * tx + ty * ty + tz * tz); ET[o] = tx; ET[o + 1] = ty; ET[o + 2] = tz; ET[o + 3] = L > ds ? L : ds; }
      for (let it = 0; it < 3; it++) {
        // out of the body: no nearer a limb's axis than its limit, on the side of the limb it was at the bind (the way out is that side's,
        // carried in the limb's frame, the same for neighbours: pushed straight out from the axis, or from where the skin has it now, which
        // may be inside the limb, each went its own way round, a tassel split over a lifted thigh); then within its reach of the target
        for (let j = 0, k = 0; j < nP; j++, k += 3) { const r = pr[j] * s; if (r === 0) continue;
          for (let q = 0; q < nC && ModelCloth.caps; q++) { const lo = (j * nC + q) * 4, l = lim[lo] * s; if (l === 0) continue; const o = q * 6, ax = caps[o], ay = caps[o + 1], az = caps[o + 2], ux = caps[o + 3] - ax, uy = caps[o + 4] - ay, uz = caps[o + 5] - az, uu = ux * ux + uy * uy + uz * uz; if (uu < 1e-8) continue;
            let u = ((p[k] - ax) * ux + (p[k + 1] - ay) * uy + (p[k + 2] - az) * uz) / uu; u = u < 0 ? 0 : u > 1 ? 1 : u; const ox = ax + ux * u, oy = ay + uy * u, oz = az + uz * u, m9 = q * 9, n0x = lim[lo + 1], n0y = lim[lo + 2], n0z = lim[lo + 3];
            const nx = CM[m9] * n0x + CM[m9 + 1] * n0y + CM[m9 + 2] * n0z, ny = CM[m9 + 3] * n0x + CM[m9 + 4] * n0y + CM[m9 + 5] * n0z, nz = CM[m9 + 6] * n0x + CM[m9 + 7] * n0y + CM[m9 + 8] * n0z;
            // (only while it is inside the limb: moved along its way out as far as the limb's surface)
            const cx = p[k] - ox, cy = p[k + 1] - oy, cz = p[k + 2] - oz, d2 = cx * cx + cy * cy + cz * cz; if (d2 < l * l) { const b = cx * nx + cy * ny + cz * nz, m = -b + Math.sqrt(b * b - d2 + l * l); p[k] += nx * m; p[k + 1] += ny * m; p[k + 2] += nz * m; } }
          const ex = p[k] - tt[k], ey = p[k + 1] - tt[k + 1], ez = p[k + 2] - tt[k + 2], d2 = ex * ex + ey * ey + ez * ez; if (d2 > r * r) { const m = r / Math.sqrt(d2); p[k] = tt[k] + ex * m; p[k + 1] = tt[k + 1] + ey * m; p[k + 2] = tt[k + 2] + ez * m; } }
        for (let e = 0; e < c.nE; e++) { const A = c.ea[e * 2], B = c.ea[e * 2 + 1], ka = A * 3, kb = B * 3, wa = pr[A] > 0 ? 1 : 0, wb = pr[B] > 0 ? 1 : 0;
          // (its shape: the edge drawn part of the way to the edge as the skin has it, length and direction, so neighbours move together
          // and a part swings as a whole, not each particle by itself: with lengths alone a skirt crumpled into shards)
          const e4 = e * 4, tx = ET[e4], ty = ET[e4 + 1], tz = ET[e4 + 2], hi = ET[e4 + 3], sh = zp[pz[A] * 8 + 4] / (wa + wb);
          let dx = p[ka] - p[kb], dy = p[ka + 1] - p[kb + 1], dz = p[ka + 2] - p[kb + 2]; const gx = (dx - tx) * sh, gy = (dy - ty) * sh, gz = (dz - tz) * sh;
          if (wa) { p[ka] -= gx; p[ka + 1] -= gy; p[ka + 2] -= gz; } if (wb) { p[kb] += gx; p[kb + 1] += gy; p[kb + 2] += gz; }
          // (and no longer than at the bind, or than the skin has stretched it)
          dx = p[ka] - p[kb]; dy = p[ka + 1] - p[kb + 1]; dz = p[ka + 2] - p[kb + 2]; const d2 = dx * dx + dy * dy + dz * dz; if (d2 <= hi * hi) continue;
          const d = Math.sqrt(d2), cr = (d - hi) / d / (wa + wb); if (wa) { p[ka] -= dx * cr; p[ka + 1] -= dy * cr; p[ka + 2] -= dz * cr; } if (wb) { p[kb] += dx * cr; p[kb + 1] += dy * cr; p[kb + 2] += dz * cr; } }
      }
      for (let j = 0, k = 0; j < nP; j++, k += 3) { const r = pr[j] * s; if (r === 0) continue; const ex = p[k] - tt[k], ey = p[k + 1] - tt[k + 1], ez = p[k + 2] - tt[k + 2], d2 = ex * ex + ey * ey + ez * ez; if (d2 > r * r) { const m = r / Math.sqrt(d2); p[k] = tt[k] + ex * m; p[k + 1] = tt[k + 1] + ey * m; p[k + 2] = tt[k + 2] + ez * m; } }
      const ih = 1 / h; for (let j = 0, k = 0; j < nP; j++, k += 3) { if (pr[j] === 0) continue; v[k] = (p[k] - pp[k]) * ih; v[k + 1] = (p[k + 1] - pp[k + 1]) * ih; v[k + 2] = (p[k + 2] - pp[k + 2]) * ih; }
    }
    if (dt > 0) tp.set(t);
    // each particle's turn: the one that best carries its neighbours' places about it on the skin to their places now (found a little
    // further each frame from the last frame's: Müller et al. 2016, "A robust method to extract the rotational part of deformations")
    const Q = this.q, M = this.M, dl = this.dl, n0 = this.n0, nn = this.nn;
    for (let j = 0, k = 0; j < nP; j++, k += 3) { const m = j * 9, q4 = j * 4; dl[k] = p[k] - t[k]; dl[k + 1] = p[k + 1] - t[k + 1]; dl[k + 2] = p[k + 2] - t[k + 2];
      if (pr[j] === 0 || n0[j + 1] === n0[j] || !ModelCloth.turn) { for (let x = 0; x < 9; x++) M[m + x] = 0; continue; }
      let a00 = 0, a01 = 0, a02 = 0, a10 = 0, a11 = 0, a12 = 0, a20 = 0, a21 = 0, a22 = 0;
      for (let e = n0[j]; e < n0[j + 1]; e++) { const o = nn[e] * 3, cx = p[o] - p[k], cy = p[o + 1] - p[k + 1], cz = p[o + 2] - p[k + 2], rx = t[o] - t[k], ry = t[o + 1] - t[k + 1], rz = t[o + 2] - t[k + 2];
        a00 += cx * rx; a01 += cx * ry; a02 += cx * rz; a10 += cy * rx; a11 += cy * ry; a12 += cy * rz; a20 += cz * rx; a21 += cz * ry; a22 += cz * rz; }
      let qx = Q[q4], qy = Q[q4 + 1], qz = Q[q4 + 2], qw = Q[q4 + 3], r00, r01, r02, r10, r11, r12, r20, r21, r22;
      for (let it = 0; it < 1; it++) { // (one step a frame, from the last frame's: it follows within a few)
        r00 = 1 - 2 * (qy * qy + qz * qz); r01 = 2 * (qx * qy - qz * qw); r02 = 2 * (qx * qz + qy * qw); r10 = 2 * (qx * qy + qz * qw); r11 = 1 - 2 * (qx * qx + qz * qz); r12 = 2 * (qy * qz - qx * qw); r20 = 2 * (qx * qz - qy * qw); r21 = 2 * (qy * qz + qx * qw); r22 = 1 - 2 * (qx * qx + qy * qy);
        // (the columns of R against the columns of A: their cross products summed, over their dot products summed)
        const den = 1 / (Math.abs(r00 * a00 + r10 * a10 + r20 * a20 + r01 * a01 + r11 * a11 + r21 * a21 + r02 * a02 + r12 * a12 + r22 * a22) + 1e-9);
        const ox = (r10 * a20 - r20 * a10 + r11 * a21 - r21 * a11 + r12 * a22 - r22 * a12) * den, oy = (r20 * a00 - r00 * a20 + r21 * a01 - r01 * a21 + r22 * a02 - r02 * a22) * den, oz = (r00 * a10 - r10 * a00 + r01 * a11 - r11 * a01 + r02 * a12 - r12 * a02) * den;
        const w = Math.sqrt(ox * ox + oy * oy + oz * oz); if (w < 1e-6) break; const sn = Math.sin(w / 2) / w, bx = ox * sn, by = oy * sn, bz = oz * sn, bw = Math.cos(w / 2);
        const nx = bw * qx + bx * qw + by * qz - bz * qy, ny = bw * qy - bx * qz + by * qw + bz * qx, nz = bw * qz + bx * qy - by * qx + bz * qw, nw = bw * qw - bx * qx - by * qy - bz * qz, il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw); qx = nx * il; qy = ny * il; qz = nz * il; qw = nw * il;
      }
      if (!(qw === qw)) { qx = qy = qz = 0; qw = 1; } Q[q4] = qx; Q[q4 + 1] = qy; Q[q4 + 2] = qz; Q[q4 + 3] = qw;
      M[m] = -2 * (qy * qy + qz * qz); M[m + 1] = 2 * (qx * qy - qz * qw); M[m + 2] = 2 * (qx * qz + qy * qw); M[m + 3] = 2 * (qx * qy + qz * qw); M[m + 4] = -2 * (qx * qx + qz * qz); M[m + 5] = 2 * (qy * qz - qx * qw); M[m + 6] = 2 * (qx * qz - qy * qw); M[m + 7] = 2 * (qy * qz + qx * qw); M[m + 8] = -2 * (qx * qx + qy * qy); // (R - 1)
      // (and its shift for a vertex anywhere: the particle's own, less the turn of its own place)
      dl[k] -= M[m] * t[k] + M[m + 1] * t[k + 1] + M[m + 2] * t[k + 2]; dl[k + 1] -= M[m + 3] * t[k] + M[m + 4] * t[k + 1] + M[m + 5] * t[k + 2]; dl[k + 2] -= M[m + 6] * t[k] + M[m + 7] * t[k + 1] + M[m + 8] * t[k + 2]; }
  }
  // each particle's shift and turn, for the vertex stage: three texels a particle, (the shift's x, the first row of the turn less one),
  // then y and the second row, z and the third
  fill(out) { const dl = this.dl, M = this.M; for (let j = 0, nP = this.c.nP; j < nP; j++) { const o = j * 12, k = j * 3, m = j * 9; out[o] = dl[k]; out[o + 1] = M[m]; out[o + 2] = M[m + 1]; out[o + 3] = M[m + 2]; out[o + 4] = dl[k + 1]; out[o + 5] = M[m + 3]; out[o + 6] = M[m + 4]; out[o + 7] = M[m + 5]; out[o + 8] = dl[k + 2]; out[o + 9] = M[m + 6]; out[o + 10] = M[m + 7]; out[o + 11] = M[m + 8]; } }
}

const _gv = new THREE.Vector3(), T_uniform = (v) => window.TSL.uniform(v); // (a node uniform whose value is that object: written in place each frame)

// one figure wearing a bound model: its own vertices, moved each frame by the figure's frames
class ModelWear {
  constructor(fig, d, tex) {
    const NF = d.nS + d.nR, n = d.nv, c = d.cloth && d.cloth.nC === ModelSkin.CAPS.length && CModel.loose ? d.cloth : null;
    this.fig = fig; this.d = d; this.rigid = null; this.ms = 0; this.frames = 0; this.Q = new Float64Array(NF * 8); this._m4 = new THREE.Matrix4();
    // the frames and the particles as textures the vertex stage reads; the body's scale; whether the loose parts are let move
    const dataTex = (w, h) => { const t = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    this.ftex = dataTex(2, NF); this.ptex = c ? dataTex(3, c.nP) : null; this.uS = { value: 1 }; this.uLoose = { value: 1 };
    for (let k = 0; k < NF; k++) this.ftex.image.data[k * 8 + 3] = 1; // (no move, until the first frame's)
    const g = this.geo = new THREE.BufferGeometry(), n0 = new Float32Array(n * 3), wI = Float32Array.from(d.ii), wW = new Float32Array(n * 4); for (let i = 0; i < n * 3; i++) n0[i] = d.nor[i] / 127; for (let i = 0; i < n * 4; i++) wW[i] = d.ww[i] / 255;
    g.setAttribute('position', new THREE.BufferAttribute(d.lp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n0, 3)); g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
    g.setAttribute('wearI', new THREE.BufferAttribute(wI, 4)); g.setAttribute('wearW', new THREE.BufferAttribute(wW, 4));
    if (c) { const cI = new Float32Array(n * 4), cW = new Float32Array(n * 4); for (let e = 0; e < c.nLV; e++) { const v = c.lv[e] * 4; for (let q = 0; q < 4; q++) { cI[v + q] = c.l4[e * 4 + q]; cW[v + q] = c.lw[e * 4 + q] / 255; } } g.setAttribute('clothI', new THREE.BufferAttribute(cI, 4)); g.setAttribute('clothW', new THREE.BufferAttribute(cW, 4)); }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); // (its vertices are moved in the vertex stage: never culled, below)
    this.hands(g); this.mat = ModelSkin.material(tex, this); fig.mats.push(this.mat);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.isModelWear = true; this.mesh.visible = false; fig.dress.add(this.mesh);
    this.cloth = c ? new ModelCloth(c) : null; this.T = c ? new Float32Array(c.nP * 3) : null; this.caps = new Float32Array(ModelSkin.CAPS.length * 6); this.root = new Float32Array(6); this.last = 0;
  }
  // the joints the loose parts are kept out of, as the figure has them this frame (HeroFigure.update)
  joints(J) { const c = this.caps; ModelSkin.CAPS.forEach(([a, b], q) => { const A = J[a], B = J[b], o = q * 6; c[o] = A.x; c[o + 1] = A.y; c[o + 2] = A.z; c[o + 3] = B.x; c[o + 4] = B.y; c[o + 5] = B.z; }); const r = this.root; r[0] = -J.Rt.x; r[1] = -J.Rt.y; r[2] = -J.Rt.z; r[3] = J.F.x; r[4] = J.F.y; r[5] = J.F.z; }
  // after the figure's body is finished (HeroFigure.bodyFinish): s the body's scale
  update(s = 1) {
    const t0 = performance.now(), f = this.fig, d = this.d, S = f.skin, M = S.M, D = d.D, nS = d.nS, Q = this.Q, m4 = this._m4;
    if (!this.rigid) { const J = f._wearJ; if (!J) return; this.rigid = ModelSkin.rigid(f, J, s); }
    if (!this.eyes && f.eyes && CModel.eyes) this.fitEyes();
    const put = (k, r00, r01, r02, r10, r11, r12, r20, r21, r22, tx, ty, tz) => {
      let qx, qy, qz, qw; const tr = r00 + r11 + r22;
      if (tr > 0) { const A = 0.5 / Math.sqrt(tr + 1); qw = 0.25 / A; qx = (r21 - r12) * A; qy = (r02 - r20) * A; qz = (r10 - r01) * A; }
      else if (r00 > r11 && r00 > r22) { const A = 2 * Math.sqrt(1 + r00 - r11 - r22); qw = (r21 - r12) / A; qx = 0.25 * A; qy = (r01 + r10) / A; qz = (r02 + r20) / A; }
      else if (r11 > r22) { const A = 2 * Math.sqrt(1 + r11 - r00 - r22); qw = (r02 - r20) / A; qx = (r01 + r10) / A; qy = 0.25 * A; qz = (r12 + r21) / A; }
      else { const A = 2 * Math.sqrt(1 + r22 - r00 - r11); qw = (r10 - r01) / A; qx = (r02 + r20) / A; qy = (r12 + r21) / A; qz = 0.25 * A; }
      const o = k * 8; Q[o] = qx; Q[o + 1] = qy; Q[o + 2] = qz; Q[o + 3] = qw;
      Q[o + 4] = 0.5 * (tx * qw + ty * qz - tz * qy); Q[o + 5] = 0.5 * (ty * qw + tz * qx - tx * qz); Q[o + 6] = 0.5 * (tz * qw + tx * qy - ty * qx); Q[o + 7] = -0.5 * (tx * qx + ty * qy + tz * qz);
    };
    // a ring now: X(now) · D, X the kernel's own (a turn R and a shift t, the body's scale after): R = Rn · Rd, t = s (Rn · td + tn)
    for (let k = 0; k < nS; k++) { const o = k * 12, a = M, b = D;
      const r00 = a[o] * b[o] + a[o + 1] * b[o + 3] + a[o + 2] * b[o + 6], r01 = a[o] * b[o + 1] + a[o + 1] * b[o + 4] + a[o + 2] * b[o + 7], r02 = a[o] * b[o + 2] + a[o + 1] * b[o + 5] + a[o + 2] * b[o + 8];
      const r10 = a[o + 3] * b[o] + a[o + 4] * b[o + 3] + a[o + 5] * b[o + 6], r11 = a[o + 3] * b[o + 1] + a[o + 4] * b[o + 4] + a[o + 5] * b[o + 7], r12 = a[o + 3] * b[o + 2] + a[o + 4] * b[o + 5] + a[o + 5] * b[o + 8];
      const r20 = a[o + 6] * b[o] + a[o + 7] * b[o + 3] + a[o + 8] * b[o + 6], r21 = a[o + 6] * b[o + 1] + a[o + 7] * b[o + 4] + a[o + 8] * b[o + 7], r22 = a[o + 6] * b[o + 2] + a[o + 7] * b[o + 5] + a[o + 8] * b[o + 8];
      const dx = b[o + 9], dy = b[o + 10], dz = b[o + 11];
      put(k, r00, r01, r02, r10, r11, r12, r20, r21, r22, s * (a[o] * dx + a[o + 1] * dy + a[o + 2] * dz + a[o + 9]), s * (a[o + 3] * dx + a[o + 4] * dy + a[o + 5] * dz + a[o + 10]), s * (a[o + 6] * dx + a[o + 7] * dy + a[o + 8] * dz + a[o + 11])); }
    // a rigid part now: its matrix · E (its size against the bind's taken out of the turn: the vertices are scaled themselves)
    for (let j = 0; j < d.nR; j++) { const o = this.rigid[j]; o.updateWorldMatrix(true, false); m4.fromArray(d.E, j * 16).premultiply(o.matrixWorld); const e = m4.elements;
      const ia = 1 / (Math.hypot(e[0], e[1], e[2]) || 1), ib = 1 / (Math.hypot(e[4], e[5], e[6]) || 1), ic = 1 / (Math.hypot(e[8], e[9], e[10]) || 1);
      put(nS + j, e[0] * ia, e[4] * ib, e[8] * ic, e[1] * ia, e[5] * ib, e[9] * ic, e[2] * ia, e[6] * ib, e[10] * ic, e[12], e[13], e[14]); }
    { const fd = this.ftex.image.data; for (let i = 0, e = (nS + d.nR) * 8; i < e; i++) fd[i] = Q[i]; this.ftex.needsUpdate = true; this.uS.value = s; }
    // the loose parts: where the skin has each particle's vertex now (the vertex stage's own blend, here for those few), then their step
    { const now = ModelWear.now(), dt = this.lastC ? Math.min(0.1, (now - this.lastC) / 1000) : 1; this.lastC = now; this.curlStep(dt); }
    const cl = this.cloth; this.uLoose.value = cl && !this.rigidOnly ? 1 : 0;
    if (cl && !this.rigidOnly) { const R = d.lp, T = this.T, II = d.ii, WW = d.ww, pv = cl.c.pv;
      for (let j = 0, nP = cl.c.nP; j < nP; j++) { const v = pv[j], v4 = v * 4, v3 = v * 3, q0 = II[v4] * 8; let rx = 0, ry = 0, rz = 0, rw = 0, dx = 0, dy = 0, dz = 0, dw = 0;
        for (let e = 0; e < 4; e++) { let w = WW[v4 + e]; if (w === 0) continue; const q = II[v4 + e] * 8; if (Q[q] * Q[q0] + Q[q + 1] * Q[q0 + 1] + Q[q + 2] * Q[q0 + 2] + Q[q + 3] * Q[q0 + 3] < 0) w = -w; rx += Q[q] * w; ry += Q[q + 1] * w; rz += Q[q + 2] * w; rw += Q[q + 3] * w; dx += Q[q + 4] * w; dy += Q[q + 5] * w; dz += Q[q + 6] * w; dw += Q[q + 7] * w; }
        const il = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz + rw * rw); rx *= il; ry *= il; rz *= il; rw *= il; dx *= il; dy *= il; dz *= il; dw *= il;
        const px = R[v3] * s, py = R[v3 + 1] * s, pz = R[v3 + 2] * s, ax = ry * pz - rz * py + rw * px, ay = rz * px - rx * pz + rw * py, az = rx * py - ry * px + rw * pz, k = j * 3;
        T[k] = px + 2 * (ry * az - rz * ay) + 2 * (rw * dx - dw * rx + ry * dz - rz * dy); T[k + 1] = py + 2 * (rz * ax - rx * az) + 2 * (rw * dy - dw * ry + rz * dx - rx * dz); T[k + 2] = pz + 2 * (rx * ay - ry * ax) + 2 * (rw * dz - dw * rz + rx * dy - ry * dx); }
      const now = ModelWear.now(), dt = (now - this.last) / 1000; this.last = now; cl.step(T, dt > 0 ? Math.min(0.05, Math.max(0.002, dt)) : 0, s, this.caps, this.root); cl.fill(this.ptex.image.data); this.ptex.needsUpdate = true; }
    this.mesh.visible = true;
    if (this.frames % 30 === 0) this.show(this.mode || 'model'); // (a part the figure makes later is not drawn either)
    this.ms += performance.now() - t0; this.frames++;
  }
  // The model's hands close as his do (its own are open; the user's list, 2026-11-26: "his fingers closing around the gun"): in each
  // hand's frame at the bind (its fingers out along y from the wrist, spread across z, the palm toward the thumb's side, x), each finger
  // bent at three joints (CModel.knuckles: how far out along the hand) about the axis across them, the joints' angles at a fist
  // (CModel.fist) times how closed the hand is: a gun in it, a fist; empty, his own hand's curl (dress.js handC). The thumb as it is.
  // In the vertex stage, before the skinning (ModelSkin.material): curlS each vertex's hand (+ right, − left) and how far it is the hand's, as a finger, as the thumb.
  hands(g) {
    const d = this.d, n = d.nv, K = CModel.knuckles, TH = CModel.thumb, cS = new Float32Array(n * 2), v = new THREE.Vector3(), curl = [];
    for (let h = 0; h < 2; h++) { const sd = h ? -1 : 1, F = d.nS + 1 + h, E = new THREE.Matrix4().fromArray(d.E, (1 + h) * 16), px = [0, 0, 0], pn = [0, 0, 0];
      for (let i = 0; i < n; i++) { let w = 0; for (let e = 0; e < 4; e++) if (d.ii[i * 4 + e] === F) w += d.ww[i * 4 + e]; if (w < 8) continue;
        v.set(d.lp[i * 3], d.lp[i * 3 + 1], d.lp[i * 3 + 2]).applyMatrix4(E); if (v.x * sd > TH[0] && v.y < K[0]) { cS[i * 2 + 1] = sd * w / 255; continue; } // (the thumb: out across, short of the knuckles)
        if (v.y < K[0] - 0.02 || v.x * sd > 0.075) continue; // (the fingers: past the thumb's reach, not the thumb)
        cS[i * 2] = sd * w / 255; for (let j = 0; j < 3; j++) if (Math.abs(v.y - K[j]) < 0.01) { px[j] += v.x; pn[j]++; } }
      curl.push({ E: T_uniform(E), Ei: T_uniform(E.clone().invert()), px: px.map((x, j) => x / Math.max(1, pn[j])), py: K, a: T_uniform(new THREE.Vector4()), sd, tx0: TH[0], tx1: TH[1], tp: [sd * TH[0], TH[2]], c: 0 }); }
    g.setAttribute('curlS', new THREE.BufferAttribute(cS, 2)); // (one attribute, the fingers' and the thumb's: WebGPU draws from 8 buffers at most)
    this.curl = curl;
  }
  // how closed each hand is now, eased (about 55 ms, as his own fingers)
  curlStep(dt) {
    const f = this.fig, G = f.guns, A = CModel.fist;
    for (let h = 0; h < 2; h++) { const H = this.curl[h], grip = !!G && (h ? G.smgL.visible : G.pistol.visible || G.shotgun.visible || G.sniper.visible || G.smgR.visible || G.cannon.visible);
      const want = grip ? 1 : Math.max(0, Math.min(1, (f.handC && f.handC[h]) || 0)) * 0.75; H.c += (want - H.c) * Math.min(1, dt * 18); H.a.value.set(-H.sd * A[0] * H.c, -H.sd * A[1] * H.c, -H.sd * A[2] * H.c, -H.sd * A[3] * H.c); }
  }
  // a gun's grip is where his own small fist is, at the wrist: carried into the model's, which closes further out (after Gun.place, CModel.hook)
  gunsIn() {
    const f = this.fig, G = f.guns; if (!G || !this.curl) return;
    for (let h = 0; h < 2; h++) { const H = this.curl[h], W = f._wearHands && f._wearHands[h]; if (!W || H.c < 0.01) continue;
      for (const k of h ? ['smgL'] : ['pistol', 'shotgun', 'sniper', 'smgR', 'cannon']) { const o = G[k]; if (o && o.visible) o.position.copy(_gv.set(H.sd * CModel.grip[0], CModel.grip[1], CModel.grip[2]).multiplyScalar(W.scale.x * H.c).applyQuaternion(W.quaternion).add(W.position)); } }
  }
  // The game's own eyes on the model's face (the user, 2026-11-26: "doesnt have white eyes"; its painted ones are put out in its
  // material): each almond moved from our head's face to the model's eye on that side (CModel.eyes), its patch cut from the model's own
  // surface there. In the head's frame: the model's head rides it (weighted to it whole), so the almond stays on the face as it moves.
  fitEyes() {
    const f = this.fig, E = f.eyes, d = this.d, HEAD = d.nS, m4 = new THREE.Matrix4().fromArray(d.E, 0), nm = new THREE.Matrix3().getNormalMatrix(m4), v = new THREE.Vector3();
    const at = CModel.eyes.map((c) => new THREE.Vector3(...c).applyMatrix4(m4)), head = (i) => d.ii[i * 4] === HEAD && d.ww[i * 4] >= 250;
    // (the almond's size as our head has it: its patch's width over its uvs' span)
    const g0 = E.mm[0].geometry, gp = g0.attributes.position, gu = g0.attributes.uv; let a = 0, b = 0; for (let i = 1; i < gp.count; i++) { if (gu.getX(i) - gu.getX(0) > gu.getX(a) - gu.getX(0)) a = i; if (gu.getX(i) - gu.getX(0) < gu.getX(b) - gu.getX(0)) b = i; }
    const span = Math.abs(gp.getX(a) - gp.getX(b)) / Math.max(1e-6, Math.abs(gu.getX(a) - gu.getX(b))) / 2, near = span * 2;
    // (the model's face round its eyes, in the head's frame: each triangle of the head within reach of an eye)
    const map = new Map(), P = [], N = [], ix = [], put = (i) => { let k = map.get(i); if (k !== undefined) return k; k = P.length / 3; map.set(i, k);
      v.set(d.lp[i * 3], d.lp[i * 3 + 1], d.lp[i * 3 + 2]).applyMatrix4(m4); P.push(v.x, v.y, v.z); v.set(d.nor[i * 3], d.nor[i * 3 + 1], d.nor[i * 3 + 2]).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); return k; };
    for (let t = 0; t < d.ni; t += 3) { const A = d.idx[t], B = d.idx[t + 1], C = d.idx[t + 2]; if (!head(A) || !head(B) || !head(C)) continue;
      v.set(d.lp[A * 3], d.lp[A * 3 + 1], d.lp[A * 3 + 2]).applyMatrix4(m4); if (!at.some((c) => c.distanceTo(v) < near)) continue; ix.push(put(A), put(B), put(C)); }
    const face = new THREE.BufferGeometry(); face.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); face.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); face.setIndex(ix);
    this.eyes = E.mm.map((m, q) => { const c = at.find((e) => Math.sign(e.x) === Math.sign(m.position.x)) || at[q], sp = E.st[q];
      let bi = 0, bd = Infinity; for (let i = 0; i < P.length / 3; i++) { const e = (P[i * 3] - c.x) ** 2 + (P[i * 3 + 1] - c.y) ** 2 + (P[i * 3 + 2] - c.z) ** 2; if (e < bd) { bd = e; bi = i; } }
      const n = new THREE.Vector3(N[bi * 3], N[bi * 3 + 1], N[bi * 3 + 2]);
      return { m, sp, ours: { g: m.geometry, p: m.position.clone(), s: sp.position.clone() }, model: { g: headEyePatch(face, c.x, c.y, span, 1, c), p: c.clone(), s: c.clone().addScaledVector(n, 0.004) } }; });
    face.dispose(); this.eyesOn(this.mode !== 'ours');
  }
  eyesOn(on) { for (const e of this.eyes || []) { const w = on ? e.model : e.ours; e.m.geometry = w.g; e.m.position.copy(w.p); e.sp.position.copy(w.s); } }
  // 'model': the model alone (the figure's own body and clothes not drawn: off the camera's layers, so nothing the figure sets each frame
  // brings them back; its weapons and its shadow kept); 'ours': the figure alone; 'both'
  show(mode) {
    const f = this.fig; this.mode = mode; this.mesh.layers.mask = mode === 'ours' ? 0 : 1;
    const keep = new Set(); for (const w of f.weaponParts || []) for (const o of [w.g, w.saya, w.kojiri]) if (o) o.traverse((c) => keep.add(c)); if (f.guns) for (const k in f.guns) f.guns[k].traverse((c) => keep.add(c));
    if (f.eyes) { f.eyes.g.traverse((c) => keep.add(c)); for (const t of f.eyes.tr) keep.add(t.m); } this.eyesOn(mode !== 'ours'); // (the eyes the game's own, on the model's face)
    const hide = mode === 'model'; f.group.traverse((o) => { if (!o.isMesh || o === this.mesh || o === f.shadow) return; if (keep.has(o)) { if (o.userData.msLayer !== undefined) o.layers.mask = o.userData.msLayer; return; } if (o.userData.msLayer === undefined) o.userData.msLayer = o.layers.mask; o.layers.mask = hide ? 0 : o.userData.msLayer; });
  }
  dispose() { for (const e of this.eyes || []) { this.eyesOn(false); e.model.g.dispose(); } this.geo.dispose(); this.mat.dispose(); this.ftex.dispose(); if (this.ptex) this.ptex.dispose(); }
  stats() { return { msPerFrame: +(this.ms / Math.max(1, this.frames)).toFixed(2), frames: this.frames, particles: this.cloth ? this.cloth.c.nP : 0 }; }
}

ModelCloth.caps = true; ModelCloth.turn = true; // (dev: the capsules, the particles' turns)
ModelWear.now = () => (typeof Time !== 'undefined' && Time.real !== undefined ? Time.real * 1000 : performance.now()); // (the loose parts' clock: the figures' own, so they hold when the viewer holds and step with a film's frames)

// ── ?cmodel=1: Clyde wears the model ──
const CModel = {
  on: false, loose: true, data: null, tex: null, file: 'models/clyde_m2.skin', v: 6, pic: 'models/clyde_m2.jpg', told: false, // (v: the file's version, in its address, so no browser wears an old bind on new frames)
  // his trunk, neck and shoulders the model's own lengths while he wears it (its fit, dev/look-2026-11-25/clyde_m2.fit.json, at its scale
  // of 1.04: the shoulders' line 1.52 m up, the head's middle 1.73 m, the shoulder joints 0.225 m out; his own body is a shorter trunk
  // under a longer neck, and the model's head would turn about a point at its crown). His hips, legs and arms are his own.
  build: { torso: 0.5705, neck: 0.0717, sw: 0.2246 },
  // the model's painted eyes, at the bind (the rig's space, m: x its left): found by its picture's white on the head's front
  eyes: [[0.0354, 1.7332, 0.0938], [-0.0344, 1.7335, 0.0958]],
  // its fingers' joints, out along the hand from the wrist (m: the model's hand is 0.224 long, its fingers from 0.125), and their bends at a fist (radians)
  knuckles: [0.125, 0.163, 0.195], fist: [1.45, 1.7, 1.15, 1.3],
  // the thumb (out across the hand past [0], wholly past [1], its root at [0] across and [2] deep), its swing at a fist (fist[3]); a gun's grip in the fist (the hand's frame, m)
  thumb: [0.055, 0.075, -0.034], grip: [0.035, 0.1, 0.02],
  init() {
    const q = /[?&]cmodel=([01])/.exec(location.search); let v = q && q[1];
    try { if (q) localStorage.setItem('cs3_cmodel', q[1]); else v = localStorage.getItem('cs3_cmodel'); } catch (e) { /* storage blocked: the link's own word */ }
    this.on = v === '1'; if (!this.on || typeof HeroFigure === 'undefined') return;
    if (/[?&]crig=1/.test(location.search) || (() => { try { return localStorage.getItem('cs3_crig') === '1' && !/[?&]crig=0/.test(location.search); } catch (e) { return false; } })()) { this.on = false; return; } // (the rigged Clyde, js/rigwear.js, wins)
    this.loose = !/[?&]ccloth=0/.test(location.search); // (?ccloth=0: the model rigid on the body, to set beside it)
    // (his look held at A: the file is bound to that body's frames; the user's saved pick is not touched)
    const get = Variant.get.bind(Variant), body = applyClydeBody, self = this; Variant.get = (id) => (id === 'cLook' ? 'A' : get(id));
    window.applyClydeBody = function () { body(); BUILD.clyde.neck = self.build.neck + (0.092 - BUILD.clyde.headR); BUILD.clyde.torso = self.build.torso + (1 - BUILD.clyde.hipH); BUILD.clyde.sw = self.build.sw; }; window.applyClydeBody();
    fetch(this.file + '?v=' + this.v).then((r) => { if (!r.ok) throw new Error(this.file + ': ' + r.status); return r.arrayBuffer(); }).then((b) => { this.data = ModelSkin.unpack(b); }).catch((e) => console.warn('CModel', e));
    this.hook();
  },
  texture() { if (!this.tex) { const t = this.tex = new THREE.TextureLoader().load(this.pic); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return this.tex; },
  wear(fig, d = this.data) { return (fig.wear = new ModelWear(fig, d, this.texture())); },
  hook() {
    const H = HeroFigure.prototype, up = H.update, fin = H.bodyFinish, dis = H.dispose, self = this;
    H.update = function (J, ent) {
      const r = up.apply(this, arguments);
      if (this.wear === undefined && self.data && this.look === DRESS.clyde && this.skin) { if (ModelSkin.fits(self.data, this)) { try { self.wear(this); } catch (e) { this.wear = false; console.warn('CModel: not worn', e); } } else { this.wear = false; if (!self.told) { self.told = true; console.warn('CModel: this body is not the one the model was bound to; not worn'); } } }
      if (this.wear) { this._wearJ = J; ModelSkin.hands(this, J, ent.scale || 1); this.wear.joints(J); }
      if (!self.gunHook && typeof Gun !== 'undefined' && Gun.place) { self.gunHook = true; const pl = Gun.place; Gun.place = function (e) { const r = pl.apply(this, arguments); if (e && e.fig && e.fig.wear) e.fig.wear.gunsIn(); return r; }; }
      return r;
    };
    H.bodyFinish = function () { const p = this._bpend; fin.apply(this, arguments); if (p && this.wear) { try { this.wear.update(this.skin._ka ? this.skin._ka.s : 1); } catch (e) { console.warn('CModel: taken off', e); this.wear.show('ours'); this.wear.mesh.visible = false; this.wear = false; } } }; // (a fault takes the model off and leaves him as he was: the flag never stops the game)
    H.dispose = function () { if (this.wear) { this.wear.dispose(); this.wear = null; } return dis.apply(this, arguments); };
  },
};
CModel.init();
