// ─── Counterstance 3D · light shafts in the world ────────────────────────────
// The user, 2026-10-16: "I really hate our light shafts, not the concept itself but the way we have done it looks very bad". The old
// ones (render.js) were a screen filter: a star of soft wedges painted round a point, over everything, the fighters included, the same
// shape for their whole life, and a milky lift on the black. These are things in the world instead: cones of light from the contact,
// depth-tested, so a body in front cuts them (the light read by what eats it: RESEARCH, "geodraws' beam breakdown"), each its own
// length and width, dust drifting out along them, turned side-on to the camera so you see down their length: soft volumetric cones
// that open and fade. Beams, the one look since 2026-10-19 (FB-1014, HQ's pick; the screen filter and Blades, a few hard thin rays,
// removed). Settings → Light shafts.
'use strict';

const SHAFT = { POOL: 24, LIFE: 0.7 };
const ShaftShader = {
  vert: /* glsl */`
    varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
  frag: /* glsl */`
    varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uA, uT, uSeed;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      // 0 at the source (the apex: three's cylinder gives its bottom v 0), 1 at the far rim (until 2026-10-19 it read 1 - v: dark at the
      // contact, brightest at the open far end, a grey tube with a lit cap); clamped: a hair past the end made pow() below NaN, and the
      // bloom spread it over the whole frame, black for as long as the beams lived (found 2026-10-19)
      float t = clamp(vUv.y, 0.0, 1.0);
      float face = abs(dot(vN, vV)); // 1 down its middle as you see it, 0 at its silhouette
      float across = pow(face, 2.2);
      float along = pow(1.0 - t, 1.6) * smoothstep(0.0, 0.06, t);
      float dust = 0.65 + 0.7 * vn(vec2(vUv.x * 9.0 + uSeed, t * 7.0 - uT * 2.2)); // motes drifting out along it
      gl_FragColor = vec4(uCol * across * along * dust * uA, 1.0);
    }`,
};
const Shafts = {
  pool: [], live: [], geo: null,
  make() {
    if (!this.geo) { this.geo = new THREE.CylinderGeometry(1, 0, 1, 16, 1, true); this.geo.translate(0, 0.5, 0); } // apex at the origin, opening along +y
    const m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 }, uSeed: { value: 0 } },
      vertexShader: ShaftShader.vert, fragmentShader: ShaftShader.frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.frustumCulled = false; m.renderOrder = 2; m.visible = false; R.fxGroup.add(m); return { m, on: false };
  },
  take() { let o = this.pool.find((q) => !q.on); if (!o) { if (this.pool.length < SHAFT.POOL) this.pool.push(o = this.make()); else { o = this.live.shift(); } } this.live = this.live.filter((q) => q !== o); this.live.push(o); return o; },
  // a burst of them from (x, y, z); a the strength (FX.shafts' a, times the setting)
  fire(x, y, z, a, color) {
    const n = 7, cam = Cam.pos, vx = x - cam.x, vy = y - cam.y, vz = z - cam.z, vl = Math.hypot(vx, vy, vz) || 1;
    for (let i = 0; i < n; i++) {
      // a direction: anywhere round the source, but never straight at or away from the camera (end-on, a cone is a disc), a little upward
      let dx = 0, dy = 0, dz = 0; for (let j = 0; j < 6; j++) { const u = crand(-1, 1), th = crand(0, TAU), s = Math.sqrt(1 - u * u); dx = s * Math.cos(th); dy = u * 0.7 + 0.25; dz = s * Math.sin(th); const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; if (Math.abs((dx * vx + dy * vy + dz * vz) / vl) < 0.55) break; }
      const o = this.take(), M = o.m, U = M.material.uniforms; o.on = true; o.t = 0; o.life = SHAFT.LIFE * crand(0.8, 1.15);
      o.len = crand(4, 9) * Math.min(1.4, 0.6 + 0.4 * a); o.w = crand(0.35, 0.9); o.a = a * crand(0.35, 0.7);
      M.position.set(x, y, z); M.quaternion.setFromUnitVectors(_shUp, _shD.set(dx, dy, dz)); M.visible = true;
      U.uCol.value.set(color); U.uSeed.value = crand(0, 40); U.uA.value = 0;
    }
  },
  update(dtReal) {
    for (const o of this.live) {
      o.t += dtReal; const u = o.t / o.life, M = o.m, U = M.material.uniforms; if (u >= 1) { o.on = false; M.visible = false; continue; }
      const open = 0.3 + 0.7 * Ease.outCubic(Math.min(1, o.t / 0.09)), fade = 1 - Ease.inQuad(u);
      const w = o.w * (0.75 + 0.35 * u); // (a beam spreads a little as it goes)
      M.scale.set(w, o.len * open, w); U.uA.value = o.a * fade; U.uT.value = o.t;
    }
    this.live = this.live.filter((o) => o.on);
  },
  reset() { for (const o of this.pool) { o.on = false; o.m.visible = false; } this.live.length = 0; },
};
const _shUp = new THREE.Vector3(0, 1, 0), _shD = new THREE.Vector3();
