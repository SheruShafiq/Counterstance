// Debris on WebGPU, moved out of js/webgpu/fx.js (2026-11-23) so the environment's effects (debris, scars, decals, destruction) have files of
// their own. Installed by Effects.install (fx.js) when the renderer starts.
const hash1 = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

// Debris (Breakables' rubble: a wall's blocks, a crater's slabs, a prop's pieces; FX's chips) as what it is, by the material it broke from
// (2026-11-23; the user: destruction "physics based and fun chaotic"). Each a shape of its own, scaled to the piece the game moves (its size
// is its collision box, MaterialMotion), so what you see is what tumbles, skids and piles:
//  - stone (concrete, masonry, a crater's ground): angular chunks with flat fracture faces, a block, a slab, a wedge, a spall; the fracture
//    faces a little paler and rougher than the struck face, which keeps its colour
//  - metal (a vent, a rail, a panel): torn plate, curled, folded or buckled, painted on its faces and bright bare steel at its torn edges
//  - glass (a pane): flat slivers, near-clear, catching the place's lights
// Four shapes of each in one draw: a piece keeps its shape for good (Breakables' chunk.v, written per instance as iVar), the others of the
// draw collapse to nothing. They cast shadows and take them; their colour is the struck surface's (FX.matter, World.surfaceAt), as before.
const VARIANTS = 4;

// the geometry builders: each a unit piece (its box -0.5..0.5 on every axis), its fracture faces marked (frac 1)
function finish(T, g, frac, vari) {
  const n = g.index ? g.toNonIndexed() : g, P = n.attributes.position;
  n.computeBoundingBox(); const bb = n.boundingBox, c = new T.Vector3(), s = new T.Vector3(); bb.getCenter(c); bb.getSize(s);
  for (let i = 0; i < P.count; i++) P.setXYZ(i, (P.getX(i) - c.x) / Math.max(s.x, 1e-3), (P.getY(i) - c.y) / Math.max(s.y, 1e-3), (P.getZ(i) - c.z) / Math.max(s.z, 1e-3));
  n.computeVertexNormals();
  const F = new Float32Array(P.count); for (let f = 0; f < P.count / 3; f++) { const k = frac(f, n); F[f * 3] = F[f * 3 + 1] = F[f * 3 + 2] = k; }
  n.setAttribute('frac', new T.BufferAttribute(F, 1));
  n.setAttribute('variant', new T.BufferAttribute(new Float32Array(P.count).fill(vari), 1));
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'frac', 'variant'].includes(k)) n.deleteAttribute(k);
  return n;
}
// a stone chunk: a dodecahedron's corners pushed in and out, then sheared off by two or three fracture planes (the flat broken faces)
function rock(T, k) {
  const g = new T.DodecahedronGeometry(0.5, 0), P = g.attributes.position, v = new T.Vector3();
  const planes = []; for (let i = 0; i < 2 + (k % 2); i++) { const a = hash1(k * 7.1 + i * 3.3) * Math.PI * 2, b = (hash1(k * 5.7 + i * 1.9) - 0.5) * 2.4; planes.push([new T.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), 0.12 + 0.2 * hash1(k * 2.3 + i)]); }
  const flat = [1, 0.55, 0.8, 0.7][k % 4], long = [1, 1.3, 1.6, 1.1][k % 4];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const h = hash1(Math.round(v.x * 97) * 3.1 + Math.round(v.y * 97) * 7.7 + Math.round(v.z * 97) * 13.3 + k * 11.3);
    v.multiplyScalar(0.75 + 0.45 * h); v.x *= long; v.y *= flat;
    for (const [n, o] of planes) { const d = v.dot(n) - o; if (d > 0) v.addScaledVector(n, -d); }
    P.setXYZ(i, v.x, v.y, v.z); }
  // a face lying on a cut plane is fracture; of the rest, a share (the face it broke away from the struck surface) keeps the surface's colour
  return finish(T, g, (f, n) => { const Q = n.attributes.position, a = new T.Vector3().fromBufferAttribute(Q, f * 3), b = new T.Vector3().fromBufferAttribute(Q, f * 3 + 1), c = new T.Vector3().fromBufferAttribute(Q, f * 3 + 2);
    const nn = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); return planes.some(([p]) => nn.dot(p) > 0.97) || hash1(f * 5.3 + k) < 0.4 ? 1 : 0; }, k);
}
// a torn plate in its bend's box (the box the bent plate fills: its collision): curled, folded, buckled or flat with a lip; its edges ragged
function plate(T, k) {
  const g = new T.BoxGeometry(1, 0.1, 1, 4, 1, 4), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const e = Math.max(Math.abs(x), Math.abs(z)); if (e > 0.49) { const h = hash1(Math.round(x * 60) * 1.7 + Math.round(z * 60) * 4.1 + k * 9.1); x *= 0.8 + 0.2 * h; z *= 0.78 + 0.22 * hash1(h * 31 + k); } // (torn, never cut)
    const bend = [0.9 * x * x, 0.75 * Math.abs(x + 0.1 * z), 0.35 * Math.sin(x * 5 + k) * Math.cos(z * 3), 0.6 * Math.max(0, x - 0.15) ** 1.5 * 3][k % 4];
    P.setXYZ(i, x, y + bend * (1 + 0.6 * z), z); }
  return finish(T, g, (f, n) => { const N = n.attributes.normal; return Math.abs(N.getY(f * 3)) < 0.5 ? 1 : 0; }, k); // (the edges: bare metal)
}
// a glass sliver: a thin prism on an irregular outline, three to five corners
function shard(T, k) {
  const c = 3 + (k % 3), pts = []; for (let i = 0; i < c; i++) { const a = (i / c) * Math.PI * 2 + (hash1(k * 3.1 + i) - 0.5) * 1.1, r = 0.25 + 0.3 * hash1(k * 1.7 + i * 2.9); pts.push(new T.Vector2(Math.cos(a) * r * (k % 2 ? 1.8 : 1), Math.sin(a) * r)); }
  const g = new T.ExtrudeGeometry(new T.Shape(pts), { depth: 0.15, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  return finish(T, g, (f, n) => { const N = n.attributes.normal; return Math.abs(N.getY(f * 3)) < 0.5 ? 1 : 0; }, k);
}
function splinter(T, k) {
  const points = [[-.5, -.27], [-.16, -.48], [.48, -.32], [.28, .03], [.5, .26], [-.38, .47]]
    .map(([x, y], i) => new T.Vector2(x * (.7 + .3 * hash1(k * 3 + i)), y + (hash1(i + k * 7) - .5) * .19));
  const g = new T.ExtrudeGeometry(new T.Shape(points), { depth: .12, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return finish(T, g, (f, n) => Math.abs(n.attributes.normal.getY(f * 3)) < .5 ? 1 : 0, k);
}
function cushion(T, k) {
  const g = new T.BoxGeometry(1, 1, 1, 2, 2, 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const end = hash1(x * 29 + z * 61 + k * 13);
    P.setXYZ(i, x * (.83 + .16 * end), y * (.78 + .2 * end), z + x * (.1 + .17 * end));
  }
  return finish(T, g, (f, n) => Math.abs(n.attributes.normal.getY(f * 3)) < .45 ? 1 : 0, k);
}
function merged(T, make) {
  const parts = []; for (let k = 0; k < VARIANTS; k++) parts.push(make(T, k));
  const n = parts.reduce((a, p) => a + p.attributes.position.count, 0), out = new T.BufferGeometry();
  for (const name of ['position', 'normal', 'frac', 'variant']) { const w = parts[0].attributes[name].itemSize, arr = new Float32Array(n * w); let o = 0; for (const p of parts) { arr.set(p.attributes[name].array, o); o += p.attributes[name].array.length; } out.setAttribute(name, new T.BufferAttribute(arr, w)); }
  out.computeBoundingSphere(); return out;
}

export const Rubble = {
  geos: {}, mats: {},
  geo(form) { const T = window.THREE; return this.geos[form] || (this.geos[form] = merged(T, { rock, plate, shard, splinter, cushion }[form])); },
  // one shape only (FX's chips, which carry no shape of their own): the first rock
  single() { return this.geos.single || (this.geos.single = rock(window.THREE, 0)); },
  material(form, variants = true) {
    const key = form + (variants ? '' : '1'); if (this.mats[key]) return this.mats[key];
    const T = window.THREE, { attribute, mix, float, vec3, select, positionLocal } = window.TSL, frac = attribute('frac', 'float');
    const m = new T.MeshStandardNodeMaterial({ flatShading: true });
    if (form === 'rock') { m.colorNode = mix(vec3(0.86), vec3(1.05), frac); m.roughnessNode = mix(float(0.84), float(0.97), frac); m.metalnessNode = float(0); } // (times the piece's own colour, the instance's)
    if (form === 'plate') { m.colorNode = mix(vec3(1), vec3(2.2), frac); m.roughnessNode = mix(float(0.55), float(0.28), frac); m.metalnessNode = mix(float(0.35), float(0.95), frac); m.side = T.DoubleSide; }
    if (form === 'shard') { m.colorNode = mix(vec3(0.55), vec3(0.8), frac); m.roughnessNode = float(0.04); m.metalnessNode = float(0); m.transparent = true; m.opacity = 0.42; m.depthWrite = false; m.side = T.DoubleSide; }
    if (form === 'splinter' || form === 'cushion') {
      m.colorNode = mix(vec3(0.8), vec3(1.2, 0.89, 0.68), frac);
      m.roughnessNode = float(form === 'cushion' ? .94 : .72);
      m.metalnessNode = float(0);
    }
    if (variants) { const keep = select(attribute('variant', 'float').equal(attribute('iVar', 'float')), float(1), float(0)); m.positionNode = positionLocal.mul(keep); }
    return (this.mats[key] = m);
  },
  dress(M, form = 'rock', variants = true) {
    if (!M || M.userData.rock) return; M.userData.rock = true; const T = window.THREE;
    const g = variants ? this.geo(form).clone() : this.single();
    if (variants) { const cap = M.instanceMatrix.count, v = M.userData.iVar || new T.InstancedBufferAttribute(new Float32Array(cap), 1); M.userData.iVar = v; g.setAttribute('iVar', v); }
    M.geometry = g; const old = M.material; M.material = this.material(form, variants); if (old && old.dispose) old.dispose();
    M.castShadow = form !== 'shard'; M.receiveShadow = true;
  },
  install() {
    if (typeof Breakables !== 'undefined') {
      const club = typeof ClubSlice !== 'undefined' && ClubSlice.on;
      if (club) Object.assign(Breakables.FORM, { wood: 'splinter', composite: 'splinter', upholstery: 'cushion', 'amber-glass': 'shard' });
      const all = () => {
        const forms = Breakables.forms;
        if (!forms) return;
        if (club) for (const form of ['splinter', 'cushion']) if (!forms[form]) {
          const T = window.THREE, cap = Breakables.CAP;
          const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), cap);
          mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
          mesh.count = 1; mesh.setMatrixAt(0, new T.Matrix4().makeScale(0, 0, 0));
          mesh.frustumCulled = false; R.world.add(mesh); forms[form] = mesh;
        }
        for (const [form, mesh] of Object.entries(forms)) this.dress(mesh, form);
      };
      all(); const init = Breakables.init; Breakables.init = function () { init.call(this); all(); };
    }
    if (FX.shardMesh) this.dress(FX.shardMesh, 'rock', false);
  },
};
