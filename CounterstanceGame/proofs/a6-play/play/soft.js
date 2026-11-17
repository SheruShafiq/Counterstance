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
  { name: 'hair', bone: 'spine_03', at: [0, 1.22, -0.13], quick: [26, 0.45, 0.06], slow: [13, 0.32, 0.12], wind: 1 },
  { name: 'leg_l', bone: 'foot_l', at: null, quick: [30, 0.5, 0.045], slow: [17, 0.38, 0.075], wind: 0.55 },
  { name: 'leg_r', bone: 'foot_r', at: null, quick: [30, 0.5, 0.045], slow: [17, 0.38, 0.075], wind: 0.55 },
];
// Her body, as far as her hair is concerned: balls that ride on bones. [bone, where from that bone's place at rest, the most its radius may be]
// Each ball is made as big as it can be without touching any hair as the model was built, so hair at rest is never pushed.
const BODY = [
  ['head', [0, 0.08, 0], 0.115], ['neck_01', [0, 0.02, 0], 0.07],
  ['spine_03', [0, 0.06, 0], 0.15], ['spine_03', [0.09, 0.05, -0.02], 0.11], ['spine_03', [-0.09, 0.05, -0.02], 0.11],
  ['spine_02', [0, 0.03, 0], 0.15], ['spine_01', [0, 0.02, 0], 0.14], ['pelvis', [0, 0, 0], 0.17],
  ['upperarm_l', [0, 0, 0], 0.075], ['upperarm_r', [0, 0, 0], 0.075], ['upperarm_l', [0.1, 0, 0], 0.06], ['upperarm_r', [-0.1, 0, 0], 0.06],
];

export class Soft {
  constructor(actor) {
    const mesh = this.mesh = actor.skinned[0], geo = mesh.geometry, pos = geo.attributes.position, sk = mesh.skeleton;
    const names = sk.bones.map((b) => b.name), si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const inv = {}, bind = {};
    sk.bones.forEach((b, i) => { inv[b.name] = sk.boneInverses[i]; bind[b.name] = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); });
    const head = names.indexOf('head'), chest = names.indexOf('spine_03'), hairAt = [], shoe = new Set(['foot_l', 'foot_r', 'ball_l', 'ball_r'].map((n) => names.indexOf(n)));
    const skull = bind.head.clone().add(new THREE.Vector3(0, 0.08, 0)), knee = bind.calf_l.y;
    const soft = new Float32Array(pos.count * 2), p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      let onHead = 0, onShoe = 0;
      for (let k = 0; k < 4; k++) { const j = si.getComponent(i, k), w = sw.getComponent(i, k); if (j === head) onHead += w; if (shoe.has(j)) onShoe += w; }
      if (onHead > 0.5) {                                              // hair: looser the further from the skull
        const far = p.distanceTo(skull);
        soft[i * 2] = smooth(0.15, 0.42, far); soft[i * 2 + 1] = 1;
        if (soft[i * 2] > 0) hairAt.push(p.clone());
        // The model hangs all her hair on her head, so it turned with her head as one piece, through her shoulders. Hair below
        // the nape now hangs on her chest instead: it lies on her back and shoulders, and only the hair on her head turns with it.
        const down = smooth(0.14, 0.27, far) * smooth(1.52, 1.44, p.y);
        si.setXYZW(i, head, chest, 0, 0); sw.setXYZW(i, 1 - down, down, 0, 0);
      } else if (p.y < knee + 0.1) {                                   // a trouser leg: looser the further out from the shin and the nearer the floor
        const s = p.x > 0 ? 'l' : 'r', a = bind['calf_' + s], b = bind['foot_' + s], t = Math.max(0, Math.min(1.25, (a.y - p.y) / (a.y - b.y)));
        const out = Math.hypot(p.x - (a.x + (b.x - a.x) * t), p.z - (a.z + (b.z - a.z) * t));
        const isShoe = onShoe > 0.5 && p.y < 0.1 && p.z > b.z + 0.02;  // the shoe's toe, under the hem, stays put
        soft[i * 2] = isShoe ? 0 : smooth(0.06, 0.17, out) * smooth(knee + 0.1, 0.22, p.y); soft[i * 2 + 1] = s === 'l' ? 2 : 3;
      }
    }
    si.needsUpdate = true; sw.needsUpdate = true;
    geo.setAttribute('aSoft', new THREE.BufferAttribute(soft, 2));
    this.body = BODY.map(([bone, at, most]) => {
      const c = bind[bone].clone().add(new THREE.Vector3(...at));
      let r = most + 0.006;
      for (const h of hairAt) r = Math.min(r, h.distanceTo(c));
      return { bone: actor.bones[bone], at: c.clone().applyMatrix4(inv[bone]), r: Math.max(0.02, r - 0.006) };
    });
    this.chest = actor.bones.spine_03;
    this.chestRest = new THREE.Quaternion().setFromRotationMatrix(inv.spine_03.clone().invert()).invert();
    this.parts = PARTS.map((P, r) => P && {
      ...P, bone: actor.bones[P.bone],
      at: new THREE.Vector3(...(P.at || [bind[P.bone].x, 0.1, bind[P.bone].z])).applyMatrix4(inv[P.bone]),   // the point, in its bone's frame
      a: new THREE.Vector3(), q: [new THREE.Vector3(), new THREE.Vector3()], v: [new THREE.Vector3(), new THREE.Vector3()], was: null, r,
    });
    const V = () => [0, 1, 2, 3].map(() => new THREE.Vector3());
    this.u = { uSoftA: { value: V() }, uSoftB: { value: V() }, uSoftW: { value: new THREE.Vector3() }, uSoftT: { value: 0 }, uSoftK: { value: 0 },
      uSoftS: { value: BODY.map(() => new THREE.Vector4(0, -99, 0, 0)) } };
    this.flutter = 0;
  }

  // Teach a material to move the loose vertices.
  wear(material) {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (sh, renderer) => {
      if (before) before(sh, renderer);
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aSoft;\nuniform vec3 uSoftA[4];\nuniform vec3 uSoftB[4];\nuniform vec3 uSoftW;\nuniform float uSoftT;\nuniform float uSoftK;\nuniform vec4 uSoftS[' + BODY.length + '];')
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
	if (aSoft.x > 0.0) {
		int part = int(aSoft.y + 0.5);
		float l = aSoft.x;
		transformed += l * mix(uSoftA[part], uSoftB[part], l) + l * l * uSoftW * (part == 1 ? 1.0 : 0.55)
			+ l * l * uSoftK * vec3(0.5 * cos(uSoftT * 7.3 + position.y * 11.0 + position.x * 9.0), 0.0, sin(uSoftT * 9.0 + position.y * 14.0));
		if (part == 1) {
			for (int i = 0; i < ${BODY.length}; i++) {
				vec3 from = transformed - uSoftS[i].xyz;
				float d = length(from);
				if (d < uSoftS[i].w) transformed = uSoftS[i].xyz + from * (uSoftS[i].w / max(d, 0.0001));
			}
		}
	}`);
    };
    material.customProgramCacheKey = () => 'soft2' + (before ? 1 : 0);
    material.needsUpdate = true;
  }

  // One step. vel: her velocity in the world. The bones' world matrices must be this frame's.
  update(dt, vel) {
    const back = this.mesh.matrixWorld.clone().invert(), rot = this.mesh.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.body.forEach((b, i) => { const c = b.at.clone().applyMatrix4(b.bone.matrixWorld).applyMatrix4(back); this.u.uSoftS.value[i].set(c.x, c.y, c.z, b.r); });
    if (dt <= 0) return;                                               // the world is holding: so do they
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    const front = new THREE.Vector3(0, 0, 1).applyQuaternion(rot.clone().multiply(this.chest.getWorldQuaternion(new THREE.Quaternion())).multiply(this.chestRest));   // the way her chest faces, in the skin's frame
    const notThrough = (v) => v.addScaledVector(front, -Math.max(0, v.dot(front) - 0.012));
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
        if (P.r === 1) { notThrough(off); off.y = Math.max(-0.015, Math.min(0.05, off.y * 0.6)); }   // hair lies on her back: it cannot swing forward through it; it lifts, it does not stretch
        else off.y = Math.max(-0.01, Math.min(0.035, off.y * 0.6));     // a hem lifts a little; it does not go through the floor
        (i ? this.u.uSoftB : this.u.uSoftA).value[P.r].copy(off);
      });
      P.was.copy(a);
    }
    const speed = vel.length();
    this.u.uSoftW.value.copy(vel).multiplyScalar(-0.011).setY(0.004 * speed).applyQuaternion(rot);
    notThrough(this.u.uSoftW.value);
    this.flutter += (Math.min(1, speed / 4.4) - this.flutter) * Math.min(1, 5 * dt);
    this.u.uSoftK.value = 0.012 * this.flutter;
    this.u.uSoftT.value += dt;
  }
}
