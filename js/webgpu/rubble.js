// Debris on WebGPU, moved out of js/webgpu/fx.js (2026-11-23) so the environment's effects (debris, scars, decals, destruction) have files of
// their own. Installed by Effects.install (fx.js) when the renderer starts.
const hash1 = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

// Debris (Breakables' rubble: a wall's blocks, a crater's slabs, a prop's pieces; FX's chips): broken stone, not boxes. The same instances
// the game moves (MaterialMotion, FX.update) drawn as an irregular rock with flat faces, scaled to each piece, so a slab is a broken slab;
// a share of its faces are fracture (the inside of the stone: paler and rougher than the struck surface's own face, which keeps its
// colour); it casts shadows and takes them. The pieces' colours are the struck surface's as before (FX.matter, World.surfaceAt)
export const Rubble = {
  geo: null, mat: null,
  rock() {
    if (this.geo) return this.geo;
    const T = window.THREE, g = new T.IcosahedronGeometry(0.55, 1), P = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const h = hash1(Math.round(v.x * 97) * 3.1 + Math.round(v.y * 97) * 7.7 + Math.round(v.z * 97) * 13.3); v.multiplyScalar(0.72 + 0.42 * h); v.y *= 0.8; P.setXYZ(i, v.x, v.y, v.z); } // (the same point the same on every face that shares it: unbroken)
    const n = g.toNonIndexed(); n.computeVertexNormals();
    const F = new Float32Array(n.attributes.position.count); for (let f = 0; f < F.length / 3; f++) { const k = hash1(f * 5.3 + 1.7) < 0.55 ? 1 : 0; F[f * 3] = F[f * 3 + 1] = F[f * 3 + 2] = k; }
    n.setAttribute('frac', new T.BufferAttribute(F, 1)); n.computeBoundingSphere();
    return (this.geo = n);
  },
  material() {
    if (this.mat) return this.mat;
    const T = window.THREE, { attribute, mix, float, vec3 } = window.TSL, frac = attribute('frac', 'float');
    const m = new T.MeshStandardNodeMaterial({ flatShading: true });
    m.colorNode = mix(vec3(1), vec3(1.5), frac); // (times the piece's own colour, the instance's: its fracture faces paler)
    m.roughnessNode = mix(float(0.82), float(0.97), frac); m.metalnessNode = float(0);
    return (this.mat = m);
  },
  dress(M) { if (!M || M.userData.rock) return; M.userData.rock = true; M.geometry = this.rock(); const old = M.material; M.material = this.material(); if (old && old.dispose) old.dispose(); M.castShadow = true; M.receiveShadow = true; },
  install() {
    if (typeof Breakables !== 'undefined') { if (Breakables.rubbleMesh) this.dress(Breakables.rubbleMesh); const init = Breakables.init; Breakables.init = function () { init.call(this); Rubble.dress(this.rubbleMesh); }; }
    if (FX.shardMesh) this.dress(FX.shardMesh);
  },
};
