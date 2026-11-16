import * as THREE from 'three';

// One draw call for every body in the game.
// Each instance is a tapered capsule from A to B: black fill plus a white hull that is
// pushed outward in screen space, so the outline stays a fine line at any distance.
const RAD = 10, RINGS = 4, STRIDE = 22;

function buildGeometry() {
  const dirs = [], caps = [], hulls = [], idx = [];
  const cols = RAD + 1;
  const addCopy = (hull) => {
    const base = dirs.length / 3;
    for (let h = 0; h < 2; h++) {
      for (let i = 0; i <= RINGS; i++) {
        const phi = h === 0 ? -Math.PI / 2 + (i / RINGS) * (Math.PI / 2) : (i / RINGS) * (Math.PI / 2);
        const y = Math.sin(phi), r = Math.cos(phi);
        for (let j = 0; j <= RAD; j++) {
          const th = (j / RAD) * Math.PI * 2;
          dirs.push(Math.cos(th) * r, y, Math.sin(th) * r);
          caps.push(h); hulls.push(hull);
        }
      }
    }
    const rows = 2 * (RINGS + 1);
    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < RAD; j++) {
        const a = base + i * cols + j, b = a + 1, c = a + cols, d = c + 1;
        if (!hull) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
  };
  addCopy(0); addCopy(1);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(dirs, 3));
  g.setAttribute('aCap', new THREE.Float32BufferAttribute(caps, 1));
  g.setAttribute('aHull', new THREE.Float32BufferAttribute(hulls, 1));
  g.setIndex(idx);
  return g;
}

const VERT = /* glsl */`
attribute float aCap; attribute float aHull;
attribute vec3 iA; attribute vec3 iB; attribute vec3 iX; attribute vec4 iR; attribute vec2 iS; attribute vec3 iC; attribute vec3 iO;
uniform vec2 uRes;
varying float vHull; varying vec3 vColor; varying vec3 vOutline; varying float vEm; varying vec3 vN; varying vec3 vV; varying float vDepth;
void main() {
  vec3 up = iB - iA; float len = length(up);
  up = len > 1e-5 ? up / len : vec3(0.0, 1.0, 0.0);
  vec3 side = iX - up * dot(iX, up);
  side = normalize(side);
  vec3 fwd = cross(side, up);
  float r = mix(iR.x, iR.y, aCap);
  vec3 base = mix(iA, iB, aCap);
  vec3 d = position;
  vec3 wpos = base + (side * (d.x * iS.x) + up * d.y + fwd * (d.z * iS.y)) * r;
  vec3 wn = normalize(side * (d.x / iS.x) + up * d.y + fwd * (d.z / iS.y));
  vec4 mv = viewMatrix * vec4(wpos, 1.0);
  vec4 clip = projectionMatrix * mv;
  vec3 vn = normalize(mat3(viewMatrix) * wn);
  if (aHull > 0.5) {
    if (iR.z <= 0.0) { clip = vec4(0.0, 0.0, -2.0, 1.0); }
    else {
      vec2 o = vn.xy; float l = length(o);
      o = o * min(1.0 / max(l, 1e-4), 4.0);
      clip.xy += o * iR.z * 2.0 / uRes * clip.w;
      clip.z += 0.0004 * clip.w;
    }
  }
  vHull = aHull; vColor = iC; vOutline = iO; vEm = iR.w; vN = vn; vV = -mv.xyz; vDepth = -mv.z;
  gl_Position = clip;
}`;

const FRAG = /* glsl */`
precision highp float;
uniform vec3 uFogColor; uniform float uFogDensity; uniform vec3 uRim;
varying float vHull; varying vec3 vColor; varying vec3 vOutline; varying float vEm; varying vec3 vN; varying vec3 vV; varying float vDepth;
void main() {
  vec3 col;
  float fogAmt = 1.0 - exp(-uFogDensity * uFogDensity * vDepth * vDepth);
  if (vHull > 0.5) { col = vOutline; fogAmt *= 0.6; }
  else if (vEm > 0.0) { col = vColor * vEm; fogAmt *= 0.5; }
  else {
    float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.5);
    col = vColor + uRim * f;
  }
  col = mix(col, uFogColor, clamp(fogAmt, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}`;

const WHITE = [0.92, 0.92, 0.98];
const BLACK = [0.004, 0.004, 0.008];

export class LimbBatch {
  constructor(capacity = 4000) {
    this.cap = capacity;
    this.n = 0;
    this.data = new Float32Array(capacity * STRIDE);
    const geo = buildGeometry();
    const ib = new THREE.InstancedInterleavedBuffer(this.data, STRIDE);
    ib.setUsage(THREE.DynamicDrawUsage);
    this.ib = ib;
    geo.setAttribute('iA', new THREE.InterleavedBufferAttribute(ib, 3, 0));
    geo.setAttribute('iB', new THREE.InterleavedBufferAttribute(ib, 3, 3));
    geo.setAttribute('iX', new THREE.InterleavedBufferAttribute(ib, 3, 6));
    geo.setAttribute('iR', new THREE.InterleavedBufferAttribute(ib, 4, 9));
    geo.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 2, 13));
    geo.setAttribute('iC', new THREE.InterleavedBufferAttribute(ib, 3, 15));
    geo.setAttribute('iO', new THREE.InterleavedBufferAttribute(ib, 3, 18));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {
        uRes: { value: new THREE.Vector2(1280, 720) },
        uFogColor: { value: new THREE.Color(0x05030f) },
        uFogDensity: { value: 0.01 },
        uRim: { value: new THREE.Color(0.05, 0.035, 0.09) },
      },
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.geo = geo;
    this.hull = 1.5;       // outline width in pixels
  }
  begin() { this.n = 0; }
  // Tapered capsule from a to b. `em` > 0 makes it a glowing line with no outline.
  seg(ax, ay, az, bx, by, bz, r0, r1, col = BLACK, em = 0, hull = this.hull, out = WHITE) {
    if (this.n >= this.cap) return;
    let sx = 1, sy = 0, sz = 0;
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    if (Math.abs(dx) > 0.85 * Math.hypot(dx, dy, dz)) { sx = 0; sz = 1; }
    this.shaped(ax, ay, az, bx, by, bz, r0, r1, sx, sy, sz, 1, 1, col, em, hull, out);
  }
  // Same, with an explicit side axis and width/depth scaling (torsos, heads, eyes).
  shaped(ax, ay, az, bx, by, bz, r0, r1, sx, sy, sz, wx, wz, col = BLACK, em = 0, hull = this.hull, out = WHITE) {
    if (this.n >= this.cap) return;
    const d = this.data, o = this.n * STRIDE;
    d[o] = ax; d[o + 1] = ay; d[o + 2] = az;
    d[o + 3] = bx; d[o + 4] = by; d[o + 5] = bz;
    d[o + 6] = sx; d[o + 7] = sy; d[o + 8] = sz;
    d[o + 9] = r0; d[o + 10] = r1; d[o + 11] = em > 0 ? 0 : hull; d[o + 12] = em;
    d[o + 13] = wx; d[o + 14] = wz;
    d[o + 15] = col[0]; d[o + 16] = col[1]; d[o + 17] = col[2];
    d[o + 18] = out[0]; d[o + 19] = out[1]; d[o + 20] = out[2];
    this.n++;
  }
  end(scene) {
    this.geo.instanceCount = this.n;
    this.ib.needsUpdate = true;
    if (scene && scene.fog) {
      this.mat.uniforms.uFogColor.value.copy(scene.fog.color);
      this.mat.uniforms.uFogDensity.value = scene.fog.density;
    }
  }
}
export { WHITE, BLACK };
