// ─── Counterstance · rigid meshes from files (2026-11-23) ─────────────────────────────────────────────────────────────────────────────
// A part cut from a reference model and simplified (dev/tools/blender/cut-head.py), for what is rigid on a figure: Clyde's look B's head
// and hair, from the user's Meshy model. The figures are drawn from their joints every frame (dress.js); a part that never bends, a head, a
// gauntlet, a mask, can come from a model instead of being shaped by hand, and keeps the reference's exact form.
// The file: 'CSM1', uint32 vertices, uint32 indices, float32 positions (xyz, metres, glTF's axes: y up, +z the front), int8 normals (×127,
// padded to 4 bytes), uint16 (under 65536 vertices) or uint32 indices.
// MeshFile.want(url): start fetching it (at load, so it's ready before the figure is made); MeshFile.get(url): its geometry once it's
// here (a copy each time), else null; whenReady(url, fn): fn once it's here (a figure made before it arrived is made again).
'use strict';

const MeshFile = {
  store: new Map(), // url → { g, p: promise, wait: [fn] }
  want(url) {
    let e = this.store.get(url); if (e) return e.p;
    e = { g: null, wait: [] }; this.store.set(url, e);
    e.p = fetch(url).then((r) => { if (!r.ok) throw new Error(url + ': ' + r.status); return r.arrayBuffer(); }).then((buf) => {
      e.g = this.parse(buf); for (const fn of e.wait) try { fn(); } catch (err) { console.error(err); } e.wait.length = 0; return e.g;
    }).catch((err) => { console.warn('MeshFile', err); return null; });
    return e.p;
  },
  get(url) { const e = this.store.get(url); return e && e.g ? e.g.clone() : null; },
  whenReady(url, fn) { const e = this.store.get(url); if (!e) { this.want(url); this.store.get(url).wait.push(fn); } else if (e.g) fn(); else e.wait.push(fn); },
  parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'CSM1') throw new Error('not a CSM1 mesh');
    const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true); let o = 12;
    const pos = new Float32Array(buf.slice(o, o + nv * 12)); o += nv * 12;
    const n8 = new Int8Array(buf, o, nv * 3), nor = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) nor[i] = n8[i] / 127; o += nv * 3; o += (4 - (o % 4)) % 4;
    const idx = nv < 65536 ? new Uint16Array(buf.slice(o, o + ni * 2)) : new Uint32Array(buf.slice(o, o + ni * 4));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  },
};
MeshFile.want('models/clyde_b_head.mesh'); // (Clyde's look B head: fetched at load, 0.2 MB)
