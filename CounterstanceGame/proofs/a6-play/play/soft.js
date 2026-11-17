// Proof A6: the loose parts of her. The model is one skin with no bones for hair or cloth: all her hair turns with the head as
// one solid piece and the wide trouser legs are stuck to the shins. Here each loose part gets weight of its own. A part has a
// point that rides on a bone (the middle of the hair behind her back, each trouser hem); two weights on springs chase that
// point, one quick and one slow; and every vertex of the part is moved by how far the weights are from the point, by how loose
// that vertex is (none at the scalp or the knee, all at the tips and the hems). So the part trails what carries it, swings
// past when it stops, and settles. On top: it streams back with her speed, and flutters a little while she moves.
// The moving is done in the material's vertex step, so it costs nothing to speak of.
// In the skin's own frame (what the offsets are handed over in) +X is her front, +Y up, +Z her right.
import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PARTS = [                                                        // region 0 is "not loose"
  null,
  { name: 'hair', bone: 'head', at: [0, 1.22, -0.13], quick: [26, 0.45, 0.06], slow: [13, 0.32, 0.12], wind: 1 },
  { name: 'leg_l', bone: 'foot_l', at: null, quick: [30, 0.5, 0.045], slow: [17, 0.38, 0.075], wind: 0.55 },
  { name: 'leg_r', bone: 'foot_r', at: null, quick: [30, 0.5, 0.045], slow: [17, 0.38, 0.075], wind: 0.55 },
];

export class Soft {
  constructor(actor) {
    const mesh = this.mesh = actor.skinned[0], geo = mesh.geometry, pos = geo.attributes.position, sk = mesh.skeleton;
    const names = sk.bones.map((b) => b.name), si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const inv = {}, bind = {};
    sk.bones.forEach((b, i) => { inv[b.name] = sk.boneInverses[i]; bind[b.name] = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); });
    const head = names.indexOf('head'), shoe = new Set(['foot_l', 'foot_r', 'ball_l', 'ball_r'].map((n) => names.indexOf(n)));
    const skull = bind.head.clone().add(new THREE.Vector3(0, 0.08, 0)), knee = bind.calf_l.y;
    const soft = new Float32Array(pos.count * 2), p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      let onHead = 0, onShoe = 0;
      for (let k = 0; k < 4; k++) { const j = si.getComponent(i, k), w = sw.getComponent(i, k); if (j === head) onHead += w; if (shoe.has(j)) onShoe += w; }
      if (onHead > 0.5) {                                              // hair: looser the further from the skull
        soft[i * 2] = smooth(0.15, 0.42, p.distanceTo(skull)); soft[i * 2 + 1] = 1;
      } else if (p.y < knee + 0.1) {                                   // a trouser leg: looser the further out from the shin and the nearer the floor
        const s = p.x > 0 ? 'l' : 'r', a = bind['calf_' + s], b = bind['foot_' + s], t = Math.max(0, Math.min(1.25, (a.y - p.y) / (a.y - b.y)));
        const out = Math.hypot(p.x - (a.x + (b.x - a.x) * t), p.z - (a.z + (b.z - a.z) * t));
        const isShoe = onShoe > 0.5 && p.y < 0.1 && p.z > b.z + 0.02;  // the shoe's toe, under the hem, stays put
        soft[i * 2] = isShoe ? 0 : smooth(0.06, 0.17, out) * smooth(knee + 0.1, 0.22, p.y); soft[i * 2 + 1] = s === 'l' ? 2 : 3;
      }
    }
    geo.setAttribute('aSoft', new THREE.BufferAttribute(soft, 2));
    this.parts = PARTS.map((P, r) => P && {
      ...P, bone: actor.bones[P.bone],
      at: new THREE.Vector3(...(P.at || [bind[P.bone].x, 0.1, bind[P.bone].z])).applyMatrix4(inv[P.bone]),   // the point, in its bone's frame
      a: new THREE.Vector3(), q: [new THREE.Vector3(), new THREE.Vector3()], v: [new THREE.Vector3(), new THREE.Vector3()], was: null, r,
    });
    const V = () => [0, 1, 2, 3].map(() => new THREE.Vector3());
    this.u = { uSoftA: { value: V() }, uSoftB: { value: V() }, uSoftW: { value: new THREE.Vector3() }, uSoftT: { value: 0 }, uSoftK: { value: 0 } };
    this.flutter = 0;
  }

  // Teach a material to move the loose vertices.
  wear(material) {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (sh, renderer) => {
      if (before) before(sh, renderer);
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aSoft;\nuniform vec3 uSoftA[4];\nuniform vec3 uSoftB[4];\nuniform vec3 uSoftW;\nuniform float uSoftT;\nuniform float uSoftK;')
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
	if (aSoft.x > 0.0) {
		int part = int(aSoft.y + 0.5);
		float l = aSoft.x;
		transformed += l * mix(uSoftA[part], uSoftB[part], l) + l * l * uSoftW * (part == 1 ? 1.0 : 0.55)
			+ l * l * uSoftK * vec3(0.5 * cos(uSoftT * 7.3 + position.y * 11.0 + position.x * 9.0), 0.0, sin(uSoftT * 9.0 + position.y * 14.0));
	}`);
    };
    material.customProgramCacheKey = () => 'soft' + (before ? 1 : 0);
    material.needsUpdate = true;
  }

  // One step. vel: her velocity in the world. The bones' world matrices must be this frame's.
  update(dt, vel) {
    if (dt <= 0) return;                                               // the world is holding: so do they
    const rot = this.mesh.getWorldQuaternion(new THREE.Quaternion()).invert(), n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (const P of this.parts) {
      if (!P) continue;
      const a = P.at.clone().applyMatrix4(P.bone.matrixWorld);
      if (!P.was || a.distanceTo(P.was) > 1.5) { P.q.forEach((q) => q.copy(a)); P.v.forEach((v) => v.set(0, 0, 0)); P.was = a.clone(); }
      const va = a.clone().sub(P.was).divideScalar(Math.max(dt, 1e-4));
      [P.quick, P.slow].forEach(([w, z, far], i) => {
        const q = P.q[i], v = P.v[i];
        for (let s = 1; s <= n; s++) {                                 // the point moves evenly through the step; the weight chases it
          const at = P.was.clone().lerp(a, s / n);
          v.addScaledVector(at.clone().sub(q), w * w * h).addScaledVector(va.clone().sub(v), 2 * z * w * h);
          q.addScaledVector(v, h);
        }
        const off = q.clone().sub(a);
        if (off.length() > far) { off.setLength(far); q.copy(a).add(off); v.addScaledVector(off.clone().normalize(), -Math.max(0, v.clone().sub(va).dot(off.clone().normalize()))); }
        off.applyQuaternion(rot);
        if (P.r === 1) { off.x = Math.min(off.x, 0.012); off.y = Math.max(-0.015, Math.min(0.05, off.y * 0.6)); }   // hair lies on her back: it cannot swing forward through it; it lifts, it does not stretch
        else off.y = Math.max(-0.01, Math.min(0.035, off.y * 0.6));     // a hem lifts a little; it does not go through the floor
        (i ? this.u.uSoftB : this.u.uSoftA).value[P.r].copy(off);
      });
      P.was.copy(a);
    }
    const speed = vel.length();
    this.u.uSoftW.value.copy(vel).multiplyScalar(-0.011).setY(0.004 * speed).applyQuaternion(rot);
    this.u.uSoftW.value.x = Math.min(this.u.uSoftW.value.x, 0.012);
    this.flutter += (Math.min(1, speed / 4.4) - this.flutter) * Math.min(1, 5 * dt);
    this.u.uSoftK.value = 0.012 * this.flutter;
    this.u.uSoftT.value += dt;
  }
}
