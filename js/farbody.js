// ─── Counterstance 3D · the far body: one draw call per material for a figure past ~10 m (CS-227, step 6) ───
'use strict';
// HQ, 2026-10-29: "one far-detail system for any figure, the heroes and the cast's people alike, since twelve heroes and the crowds both need
// it. A figure past about 10 m swaps to a merged copy of its own meshes, one draw call per material, posed by the same rig, with no pop."
// A hero is 35 (Vee) to 55 (Clyde) meshes in 17-18 materials; the phone's whole arcade frame is 108-213 draw calls (dev/perf). Past FAR
// metres from the camera, every material a figure uses on two or more meshes is drawn once: its meshes' triangles copied each frame into one
// buffer in world space (the lofts are in world space already; a rigid part goes through its own world matrix), the same materials, so the
// same pixels: no pop, no crossfade needed; the band (far past FAR, near again under NEAR) only keeps it from flickering at the edge. The
// originals are hidden by their layers, never their .visible, so a figure's own showing and hiding stays its own (and a part it hides is
// collapsed in the copy). A material on one mesh stays that mesh. The figure classes (rig.js, dress.js, cast.js) are not touched.
// Who it watches: the partner and the arcade's seats, and anything FarBody.watch(ent) is given ({ x, y, z, fig }: the cast's people, built
// on this by the cast's lane, whose instanced tier takes crowds past 25 m: cast.js CastFar). Live since 2026-10-29 with the arcade for six (FB-1154); ?far=0 turns it off.
const FarBody = {
  NEAR: 9, FAR: 11, on: !/[?&]far=0\b/.test(location.search),
  watched: new Set(), st: new Map(), drawn: 0,
  watch(ent) { this.watched.add(ent); },
  unwatch(ent) { if (ent.fig) this.drop(ent.fig); this.watched.delete(ent); },
  // once a rendered frame, after every figure is posed and before the draw (R.render, below)
  frame() {
    const c = R.camera.position; this.drawn = 0;
    const ents = [Partner]; if (typeof Seats !== 'undefined') for (const f of Seats.figs.values()) ents.push(f); for (const e of this.watched) ents.push(e);
    for (const e of ents) {
      const f = e.fig; if (!f || !f.group) continue;
      const s = this.st.get(f), d = Math.hypot(e.x - c.x, (e.y || 0) + 1 - c.y, e.z - c.z);
      const far = this.on && this.shown(f.group) && (s && s.far ? d > this.NEAR : d > this.FAR);
      if (far) this.draw(f); else if (s && s.far) this.near(f, s);
    }
    for (const [f, s] of this.st) if (!f.group.parent) this.drop(f); // (a figure disposed: its copy with it)
  },
  shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; },
  build(f) {
    const by = new Map();
    f.group.traverse((m) => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.userData.farOwn || !m.geometry || !m.material || Array.isArray(m.material)) return; const g = by.get(m.material) || by.set(m.material, []).get(m.material); g.push(m); });
    const groups = [];
    for (const [mat, ms] of by) {
      if (ms.length < 2) continue;
      const names = Object.keys(ms[0].geometry.attributes).filter((a) => a !== 'position' && a !== 'normal');
      const mem = ms.filter((m) => m.geometry.attributes.position && m.geometry.attributes.normal && names.every((a) => m.geometry.attributes[a] && m.geometry.attributes[a].itemSize === ms[0].geometry.attributes[a].itemSize));
      if (mem.length < 2) continue;
      let nv = 0, ni = 0; for (const m of mem) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
      const extra = names.map((a) => { const s = ms[0].geometry.attributes[a]; return [a, new Float32Array(nv * s.itemSize), s.itemSize]; });
      let v = 0, k = 0; const parts = [];
      for (const m of mem) {
        const g = m.geometry, n = g.attributes.position.count;
        if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) idx[k++] = I[i] + v; } else for (let i = 0; i < n; i++) idx[k++] = i + v;
        for (const [a, arr, sz] of extra) { const A = g.attributes[a]; for (let i = 0; i < n; i++) for (let j = 0; j < sz; j++) arr[(v + i) * sz + j] = A.getComponent(i, j); }
        parts.push({ m, g, n, off: v, mask: m.layers.mask }); v += n;
      }
      for (const [a, arr, sz] of extra) geo.setAttribute(a, new THREE.BufferAttribute(arr, sz));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.userData.farOwn = true;
      mesh.renderOrder = mem[0].renderOrder; mesh.castShadow = mem[0].castShadow; mesh.receiveShadow = mem[0].receiveShadow;
      R.actors.add(mesh); groups.push({ mesh, parts });
    }
    const s = { groups, far: false }; this.st.set(f, s); return s;
  },
  stale(s) { for (const G of s.groups) for (const p of G.parts) if (p.m.geometry !== p.g || p.g.attributes.position.count !== p.n) return true; return false; }, // (a geometry replaced or resized: build again)
  draw(f) {
    let s = this.st.get(f); if (s && this.stale(s)) { this.drop(f); s = null; } if (!s) s = this.build(f);
    f.group.updateMatrixWorld(true);
    for (const G of s.groups) {
      const P = G.mesh.geometry.attributes.position, N = G.mesh.geometry.attributes.normal, pa = P.array, na = N.array;
      for (const p of G.parts) {
        const o = p.off * 3, n3 = p.n * 3, sp = p.g.attributes.position, sn = p.g.attributes.normal;
        if (!s.far) p.mask = p.m.layers.mask; p.m.layers.mask = 0; // (hidden from the camera, its own .visible untouched)
        if (!this.shown(p.m)) { pa.fill(0, o, o + n3); continue; } // (a part the figure hides: collapsed to a point)
        const W = p.m.matrixWorld;
        if (this.ident(W) && !sp.isInterleavedBufferAttribute && !sn.isInterleavedBufferAttribute) { pa.set(sp.array.subarray(0, n3), o); na.set(sn.array.subarray(0, n3), o); continue; }
        const e = W.elements, nm = _farN.getNormalMatrix(W).elements;
        for (let i = 0; i < p.n; i++) {
          const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), j = o + i * 3;
          pa[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; pa[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pa[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          const a = sn.getX(i), b = sn.getY(i), cc = sn.getZ(i); let u = nm[0] * a + nm[3] * b + nm[6] * cc, w = nm[1] * a + nm[4] * b + nm[7] * cc, q = nm[2] * a + nm[5] * b + nm[8] * cc;
          const l = Math.hypot(u, w, q) || 1; na[j] = u / l; na[j + 1] = w / l; na[j + 2] = q / l;
        }
      }
      P.needsUpdate = true; N.needsUpdate = true; G.mesh.visible = true; this.drawn++;
    }
    s.far = true;
  },
  ident(W) { const e = W.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && e[15] === 1 && !e[1] && !e[2] && !e[3] && !e[4] && !e[6] && !e[7] && !e[8] && !e[9] && !e[11] && !e[12] && !e[13] && !e[14]; },
  near(f, s) { for (const G of s.groups) { G.mesh.visible = false; for (const p of G.parts) p.m.layers.mask = p.mask; } s.far = false; },
  drop(f) { const s = this.st.get(f); if (!s) return; if (s.far) this.near(f, s); for (const G of s.groups) { R.actors.remove(G.mesh); G.mesh.geometry.dispose(); } this.st.delete(f); },
  // what a figure costs, near and far (the check and the sheet)
  calls(f) { let n = 0; f.group.traverse((m) => { if (m.isMesh && this.shown(m) && m.layers.mask) n++; }); const s = this.st.get(f); if (s && s.far) n += s.groups.length; return n; },
};
const _farN = new THREE.Matrix3();
{ const r0 = R.render; R.render = function (...a) { try { FarBody.frame(); } catch (e) { console.warn('farbody', e); } return r0.apply(this, a); }; } // (after every figure is posed, before the draw)
