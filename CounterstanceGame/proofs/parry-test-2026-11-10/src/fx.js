import * as THREE from 'three';
import { G } from './g.js';
import { rand } from './util.js';
import { BLACK, WHITE } from './limbs.js';

// ---------- instanced additive primitives ----------
class Inst {
  constructor(cap, attrs, vert, frag, scene, blending = THREE.AdditiveBlending) {
    this.cap = cap; this.n = 0; this.attrs = {};
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, size] of attrs) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a); this.attrs[name] = a;
    }
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, blending, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uAspect: { value: 1 } } });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  commit() { this.geo.instanceCount = this.n; for (const k in this.attrs) this.attrs[k].needsUpdate = true; }
}

const SPARK_V = /* glsl */`
attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iCol; attribute float iSize;
varying vec4 vCol; varying vec2 vC;
void main() {
  vec3 head = (viewMatrix * vec4(iPos, 1.0)).xyz;
  vec3 tail = (viewMatrix * vec4(iPos - iVel * 0.028, 1.0)).xyz;
  vec2 d = head.xy - tail.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, 1.0);
  vec2 n = vec2(-d.y, d.x);
  vec3 p = mix(tail, head, position.y);
  float w = iSize * (0.3 + 0.7 * iCol.a);
  p.xy += n * position.x * w + d * (position.y * 2.0 - 1.0) * w;
  gl_Position = projectionMatrix * vec4(p, 1.0);
  vCol = iCol; vC = position.xy;
}`;
const SPARK_F = /* glsl */`
precision highp float; varying vec4 vCol; varying vec2 vC;
void main() { float a = 1.0 - abs(vC.x); a *= a; float t = smoothstep(0.0, 0.35, vC.y); gl_FragColor = vec4(vCol.rgb * a * t * min(1.0, vCol.a * 2.0), 1.0); }`;

const BEAM_V = /* glsl */`
attribute vec3 iA; attribute vec3 iB; attribute vec4 iCol; attribute float iW;
varying vec4 vCol; varying vec2 vC;
void main() {
  vec3 a = (viewMatrix * vec4(iA, 1.0)).xyz, b = (viewMatrix * vec4(iB, 1.0)).xyz;
  vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, 1.0);
  vec2 n = vec2(-d.y, d.x);
  vec3 p = mix(a, b, position.y);
  p.xy += n * position.x * iW;
  gl_Position = projectionMatrix * vec4(p, 1.0);
  vCol = iCol; vC = position.xy;
}`;
const BEAM_F = /* glsl */`
precision highp float; varying vec4 vCol; varying vec2 vC;
void main() { float a = 1.0 - abs(vC.x); a = a * a * (0.6 + 0.4 * a); float e = smoothstep(0.0, 0.08, vC.y) * smoothstep(1.0, 0.92, vC.y); gl_FragColor = vec4(vCol.rgb * a * e * vCol.a, 1.0); }`;

const STAR_V = /* glsl */`
attribute vec3 iPos; attribute vec4 iCol; attribute vec2 iSR;
varying vec4 vCol; varying vec2 vC;
void main() {
  vec3 c = (viewMatrix * vec4(iPos, 1.0)).xyz;
  vec2 q = vec2(position.x, position.y * 2.0 - 1.0);
  float cs = cos(iSR.y), sn = sin(iSR.y);
  c.xy += vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) * iSR.x;
  c.z += 0.3;
  gl_Position = projectionMatrix * vec4(c, 1.0);
  vCol = iCol; vC = q;
}`;
const STAR_F = /* glsl */`
precision highp float; varying vec4 vCol; varying vec2 vC;
void main() {
  vec2 p = abs(vC);
  float a = exp(-p.x * 60.0) * exp(-p.y * 4.5) + exp(-p.y * 60.0) * exp(-p.x * 4.5);
  float core = exp(-dot(vC, vC) * 90.0);
  float fall = smoothstep(1.0, 0.25, length(vC));
  gl_FragColor = vec4(vCol.rgb * (a * 1.2 + core * 0.9) * fall * vCol.a, 1.0);
}`;

const ARC_V = /* glsl */`
attribute vec2 aTV; uniform float uSweep; uniform float uR0; uniform float uR1; uniform float uLife;
varying vec2 vTV;
void main() {
  float ang = aTV.x * uSweep;
  float w = sin(3.14159 * aTV.x);
  float rin = mix(uR1, uR0, w * (0.25 + 0.75 * uLife));
  float r = mix(rin, uR1, aTV.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(ang) * r, sin(ang) * r, 0.0, 1.0);
  vTV = aTV;
}`;
const ARC_F = /* glsl */`
precision highp float; uniform vec3 uColor; uniform float uLife; uniform float uGain; varying vec2 vTV;
void main() {
  float edge = smoothstep(0.0, 0.7, vTV.y);
  float core = smoothstep(0.72, 1.0, vTV.y);
  float lead = 0.2 + 0.8 * vTV.x;
  vec3 col = mix(uColor, vec3(1.0), core * 0.85) * (edge * edge * lead + core * 0.6) * uLife * uGain;
  gl_FragColor = vec4(col, 1.0);
}`;

function arcGeometry(n = 28) {
  const tv = [], idx = [], pos = [];
  for (let i = 0; i <= n; i++) { tv.push(i / n, 0, i / n, 1); pos.push(0, 0, 0, 0, 0, 0); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTV', new THREE.Float32BufferAttribute(tv, 2));
  g.setIndex(idx);
  return g;
}

export class FX {
  constructor() {
    const S = G.fxScene;
    this.sparks = new Inst(1800, [['iPos', 3], ['iVel', 3], ['iCol', 4], ['iSize', 1]], SPARK_V, SPARK_F, S);
    this.sp = [];                       // {x,y,z,vx,vy,vz,r,g,b,life,dur,size,grav,drag}
    this.beams = new Inst(260, [['iA', 3], ['iB', 3], ['iCol', 4], ['iW', 1]], BEAM_V, BEAM_F, S);
    this.bm = [];
    this.stars = new Inst(120, [['iPos', 3], ['iCol', 4], ['iSR', 2]], STAR_V, STAR_F, S);
    this.st = [];
    // smears
    const ag = arcGeometry();
    this.arcs = [];
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(ag, new THREE.ShaderMaterial({
        vertexShader: ARC_V, fragmentShader: ARC_F, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uSweep: { value: 2 }, uR0: { value: 0.5 }, uR1: { value: 1.6 }, uLife: { value: 0 }, uColor: { value: new THREE.Color() }, uGain: { value: 1.6 } },
      }));
      m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false;
      S.add(m); this.arcs.push({ m, life: 0, dur: 0.12 });
    }
    // rings
    const rg = new THREE.RingGeometry(0.86, 1, 56);
    this.rings = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
      m.visible = false; m.frustumCulled = false;
      S.add(m); this.rings.push({ m, life: 0, dur: 0.3, r0: 0.3, r1: 4, gain: 1 });
    }
    // rubble
    this.chunkCap = 520;
    this.chunkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), this.chunkCap);
    this.chunkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.chunkMesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.chunkMesh.frustumCulled = false; this.chunkMesh.count = 0;
    G.scene.add(this.chunkMesh);
    this.chunks = [];
    this.ghosts = [];
    this.debris = [];                   // severed body parts
    // two roaming lights for muzzle flashes and sparks
    this.lights = [];
    for (let i = 0; i < 2; i++) {
      const L = new THREE.PointLight(0xffffff, 0, 26, 1.6);
      G.scene.add(L); this.lights.push({ L, life: 0, dur: 0.1, peak: 0 });
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
    this._x = new THREE.Vector3(); this._y = new THREE.Vector3(); this._z = new THREE.Vector3();
  }
  resize() {}

  clear() {
    this.sp.length = 0; this.bm.length = 0; this.st.length = 0; this.chunks.length = 0; this.ghosts.length = 0; this.debris.length = 0;
    for (const a of this.arcs) { a.life = 0; a.m.visible = false; }
    for (const r of this.rings) { r.life = 0; r.m.visible = false; }
    for (const l of this.lights) { l.life = 0; l.L.intensity = 0; }
  }

  // ---- emitters ----
  // A fan of sparks. dir may be null for an even burst.
  spark(x, y, z, n, col, speed = 9, dir = null, spread = 1, dur = 0.38, size = 0.035, grav = 14) {
    for (let i = 0; i < n; i++) {
      if (this.sp.length >= this.sparks.cap) this.sp.shift();
      let vx = rand(-1, 1), vy = rand(-1, 1), vz = rand(-1, 1);
      const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
      if (dir) { vx = dir[0] + vx * spread; vy = dir[1] + vy * spread; vz = dir[2] + vz * spread; const m = Math.hypot(vx, vy, vz) || 1; vx /= m; vy /= m; vz /= m; }
      const sp = speed * rand(0.35, 1.25), k = rand(0.6, 1.3);
      this.sp.push({ x, y, z, vx: vx * sp, vy: vy * sp, vz: vz * sp, r: col[0] * k, g: col[1] * k, b: col[2] * k, life: 1, dur: dur * rand(0.5, 1.3), size: size * rand(0.6, 1.3), grav, drag: 2.2 });
    }
  }
  beam(a, b, w, col, dur = 0.12, grow = 0) {
    if (this.bm.length >= this.beams.cap) this.bm.shift();
    const o = { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], w, r: col[0], g: col[1], b: col[2], life: 1, dur, grow };
    this.bm.push(o); return o;
  }
  star(x, y, z, size, col, dur = 0.1, rot = rand(0, 1.5)) {
    if (this.st.length >= this.stars.cap) this.st.shift();
    this.st.push({ x, y, z, size, r: col[0], g: col[1], b: col[2], life: 1, dur, rot });
  }
  // Blade smear. cx.. = centre, d0 = unit start dir, dm = dir it passes through (world space).
  smear(c, d0, dm, sweep, r0, r1, col, dur = 0.13, gain = 1.7) {
    let a = this.arcs.find((q) => q.life <= 0) || this.arcs[0];
    const x = this._x.set(d0[0], d0[1], d0[2]).normalize();
    const y = this._y.set(dm[0], dm[1], dm[2]); y.addScaledVector(x, -y.dot(x)).normalize();
    const z = this._z.crossVectors(x, y);
    a.m.matrix.makeBasis(x, y, z).setPosition(c[0], c[1], c[2]);
    a.m.matrixWorldNeedsUpdate = true;
    const u = a.m.material.uniforms;
    u.uSweep.value = sweep; u.uR0.value = r0; u.uR1.value = r1; u.uColor.value.setRGB(col[0], col[1], col[2]); u.uGain.value = gain; u.uLife.value = 1;
    a.life = 1; a.dur = dur; a.m.visible = true;
  }
  ring(x, y, z, r0, r1, col, dur = 0.3, gain = 1.5, flat = true) {
    const r = this.rings.find((q) => q.life <= 0) || this.rings[0];
    r.life = 1; r.dur = dur; r.r0 = r0; r.r1 = r1; r.gain = gain; r.m.visible = true;
    r.m.position.set(x, y, z);
    if (flat) r.m.rotation.set(-Math.PI / 2, 0, 0); else r.m.quaternion.copy(G.camera.quaternion);
    r.m.material.color.setRGB(col[0] * gain, col[1] * gain, col[2] * gain);
  }
  light(x, y, z, color, peak = 30, dur = 0.12) {
    let l = this.lights[0]; if (this.lights[1].life < l.life) l = this.lights[1];
    l.L.position.set(x, y, z); l.L.color.setRGB(color[0], color[1], color[2]); l.peak = peak; l.dur = dur; l.life = 1;
  }
  ghost(fig, col = [1.5, 1.5, 1.7], dur = 0.2) {
    this.ghosts.push({ g: fig.ghost(), life: 1, dur, col });
    if (this.ghosts.length > 40) this.ghosts.shift();
  }
  // world rubble
  chunk(x, y, z, n, size, col, speed = 6, dir = null) {
    for (let i = 0; i < n; i++) {
      if (this.chunks.length >= this.chunkCap) this.chunks.shift();
      let vx = rand(-1, 1), vy = rand(0.2, 1.4), vz = rand(-1, 1);
      if (dir) { vx += dir[0] * 1.6; vy += dir[1] * 1.6; vz += dir[2] * 1.6; }
      const s = speed * rand(0.4, 1.2), k = rand(0.7, 1.15);
      this.chunks.push({
        x: x + rand(-size, size) * 1.2, y: y + rand(-size, size), z: z + rand(-size, size) * 1.2, vx: vx * s, vy: vy * s, vz: vz * s,
        sx: size * rand(0.25, 1), sy: size * rand(0.2, 0.8), sz: size * rand(0.25, 1),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(6), rand(6), rand(6))), ax: rand(-1, 1), ay: rand(-1, 1), az: rand(-1, 1), w: rand(4, 14),
        r: col[0] * k, g: col[1] * k, b: col[2] * k, life: rand(3.5, 6), rest: false,
      });
    }
  }
  // A piece of someone. seg = [ax,ay,az,bx,by,bz,r0,r1]
  limb(seg, vx, vy, vz, opts = {}) {
    const cx = (seg[0] + seg[3]) / 2, cy = (seg[1] + seg[4]) / 2, cz = (seg[2] + seg[5]) / 2;
    let ux = seg[3] - seg[0], uy = seg[4] - seg[1], uz = seg[5] - seg[2];
    const len = Math.hypot(ux, uy, uz) || 1e-3; ux /= len; uy /= len; uz /= len;
    const d = {
      x: cx, y: cy, z: cz, ux, uy, uz, half: len / 2, r0: seg[6], r1: seg[7], vx, vy, vz,
      wx: rand(-9, 9), wy: rand(-4, 4), wz: rand(-9, 9), life: opts.life || rand(7, 10), rest: false,
      col: opts.col || BLACK, out: opts.out || WHITE, head: opts.head || null, wide: opts.wide || null,
    };
    this.debris.push(d);
    if (this.debris.length > 150) this.debris.shift();
    return d;
  }

  update(dt) {
    const W = G.world;
    // sparks
    const S = this.sparks, sa = S.attrs; let n = 0;
    for (let i = this.sp.length - 1; i >= 0; i--) {
      const p = this.sp[i];
      p.life -= dt / p.dur;
      if (p.life <= 0) { this.sp.splice(i, 1); continue; }
      const dr = Math.exp(-p.drag * dt);
      p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02 && p.vy < 0) { p.y = 0.02; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; }
    }
    for (const p of this.sp) {
      sa.iPos.setXYZ(n, p.x, p.y, p.z); sa.iVel.setXYZ(n, p.vx, p.vy, p.vz); sa.iCol.setXYZW(n, p.r, p.g, p.b, p.life); sa.iSize.setX(n, p.size); n++;
    }
    S.n = n; S.commit();
    // beams
    const Bm = this.beams, ba = Bm.attrs; n = 0;
    for (let i = this.bm.length - 1; i >= 0; i--) { const b = this.bm[i]; b.life -= dt / b.dur; if (b.life <= 0) this.bm.splice(i, 1); }
    for (const b of this.bm) {
      ba.iA.setXYZ(n, b.ax, b.ay, b.az); ba.iB.setXYZ(n, b.bx, b.by, b.bz); ba.iCol.setXYZW(n, b.r, b.g, b.b, b.life * b.life); ba.iW.setX(n, b.w * (b.grow ? 1 + (1 - b.life) * b.grow : 0.4 + 0.6 * b.life)); n++;
    }
    Bm.n = n; Bm.commit();
    // stars
    const St = this.stars, ta = St.attrs; n = 0;
    for (let i = this.st.length - 1; i >= 0; i--) { const s = this.st[i]; s.life -= dt / s.dur; if (s.life <= 0) this.st.splice(i, 1); }
    for (const s of this.st) {
      ta.iPos.setXYZ(n, s.x, s.y, s.z); ta.iCol.setXYZW(n, s.r, s.g, s.b, s.life); ta.iSR.setXY(n, s.size * (0.55 + 0.45 * s.life), s.rot); n++;
    }
    St.n = n; St.commit();
    // smears and rings
    for (const a of this.arcs) if (a.life > 0) { a.life -= dt / a.dur; if (a.life <= 0) a.m.visible = false; else a.m.material.uniforms.uLife.value = a.life; }
    for (const r of this.rings) if (r.life > 0) {
      r.life -= dt / r.dur;
      if (r.life <= 0) { r.m.visible = false; continue; }
      const t = 1 - r.life, e = 1 - (1 - t) * (1 - t);
      r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * e);
      r.m.material.opacity = r.life * r.life;
    }
    for (const l of this.lights) { if (l.life > 0) { l.life -= dt / l.dur; l.L.intensity = Math.max(0, l.life) * l.peak; } }
    for (let i = this.ghosts.length - 1; i >= 0; i--) { const g = this.ghosts[i]; g.life -= dt / g.dur; if (g.life <= 0) this.ghosts.splice(i, 1); }
    // rubble
    const M = this._m, q = this._q, v = this._v, sc = this._s, c = this._c; n = 0;
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const k = this.chunks[i];
      k.life -= dt;
      if (k.life <= 0) { this.chunks.splice(i, 1); continue; }
      if (!k.rest) {
        k.vy -= 24 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
        q.setFromAxisAngle(v.set(k.ax, k.ay, k.az).normalize(), k.w * dt); k.q.premultiply(q);
        const fl = (W ? W.floorAt(k.x, k.z, k.y + 0.5) : 0) + k.sy * 0.5;
        if (k.y < fl && k.vy < 0) {
          k.y = fl; k.vy *= -0.32; k.vx *= 0.6; k.vz *= 0.6; k.w *= 0.5;
          if (Math.abs(k.vy) < 1.2) { k.rest = true; }
        }
      }
    }
    for (const k of this.chunks) {
      const f = Math.min(1, k.life / 0.6);
      M.compose(v.set(k.x, k.y, k.z), k.q, sc.set(k.sx * f, k.sy * f, k.sz * f));
      this.chunkMesh.setMatrixAt(n, M); this.chunkMesh.setColorAt(n, c.setRGB(k.r, k.g, k.b)); n++;
    }
    this.chunkMesh.count = n; this.chunkMesh.instanceMatrix.needsUpdate = true;
    if (this.chunkMesh.instanceColor) this.chunkMesh.instanceColor.needsUpdate = true;
    // body parts
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) { this.debris.splice(i, 1); continue; }
      if (d.rest) continue;
      d.vy -= 24 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      // spin the axis
      const cx = d.wy * d.uz - d.wz * d.uy, cy = d.wz * d.ux - d.wx * d.uz, cz = d.wx * d.uy - d.wy * d.ux;
      d.ux += cx * dt; d.uy += cy * dt; d.uz += cz * dt;
      const ul = Math.hypot(d.ux, d.uy, d.uz) || 1; d.ux /= ul; d.uy /= ul; d.uz /= ul;
      const rad = Math.max(d.r0, d.r1) * (d.wide || 1);
      const fl = (W ? W.floorAt(d.x, d.z, d.y + 0.5) : 0) + rad;
      if (d.y < fl && d.vy < 0) {
        d.y = fl; d.vy *= -0.3; d.vx *= 0.55; d.vz *= 0.55; d.wx *= 0.4; d.wy *= 0.4; d.wz *= 0.4;
        if (!d.head) { d.uy *= 0.4; }
        if (Math.abs(d.vy) < 1) { d.rest = true; if (!d.head) { d.uy = 0; const l2 = Math.hypot(d.ux, d.uz) || 1; d.ux /= l2; d.uz /= l2; } }
      }
    }
  }

  // everything here that is drawn as bodies
  draw(B) {
    for (const g of this.ghosts) {
      const a = g.g, r = 0.011 * g.life, c = g.col;
      for (let i = 0; i < a.length; i += 6) B.seg(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5], r, r, c, g.life);
    }
    for (const d of this.debris) {
      const f = Math.min(1, d.life / 0.7), h = d.half;
      const ax = d.x - d.ux * h, ay = d.y - d.uy * h, az = d.z - d.uz * h, bx = d.x + d.ux * h, by = d.y + d.uy * h, bz = d.z + d.uz * h;
      if (d.head) {
        // a head keeps its eyes for a moment
        let sx = d.uy, sy = -d.ux, sz = 0; if (Math.abs(d.uy) > 0.9) { sx = 1; sy = 0; sz = 0; }
        const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
        B.shaped(ax, ay, az, bx, by, bz, d.r0 * f, d.r1 * f, sx, sy, sz, 0.9, 1.02, d.col, 0, B.hull, d.out);
        d.head.t += 0.016;
        const e = Math.max(0, 1 - d.head.t / 1.6);
        if (e > 0) {
          const fx = sy * d.uz - sz * d.uy, fy = sz * d.ux - sx * d.uz, fz = sx * d.uy - sy * d.ux;
          for (let sg = -1; sg <= 1; sg += 2) {
            const ex = d.x + sx * sg * 0.046 + fx * 0.098, ey = d.y + sy * sg * 0.046 + fy * 0.098, ez = d.z + sz * sg * 0.046 + fz * 0.098;
            B.shaped(ex - sx * 0.02, ey - sy * 0.02, ez - sz * 0.02, ex + sx * 0.02, ey + sy * 0.02, ez + sz * 0.02, 0.0135 * e, 0.0135 * e, d.ux, d.uy, d.uz, 1, 0.4, d.head.eye, 1);
          }
        }
      } else if (d.wide) {
        let sx = d.uy, sy = -d.ux, sz = 0.01; const sl = Math.hypot(sx, sy, sz) || 1;
        B.shaped(ax, ay, az, bx, by, bz, d.r0 * f, d.r1 * f, sx / sl, sy / sl, sz / sl, d.wide, 0.84, d.col, 0, B.hull, d.out);
      } else B.seg(ax, ay, az, bx, by, bz, d.r0 * f, d.r1 * f, d.col, 0, B.hull, d.out);
    }
  }
}
