'use strict';
// The eyes' comic shapes, a dev-only lab (CS-190, FB-1021, 2026-10-21, the user: "aim for extreme expressiveness, you know how anime does cute random
// little crazy eyes? Completely unrealistic but it's adorable"). Anime's manpu (漫符) drawn as light on the sheet heads' eye patches: the same patch,
// the same light, only the shape changes (RESEARCH "The eyes' comic shapes"). js/dress.js stays Codex's until its hand-off, so this swaps each eye's
// material from outside and copies the live one's size, side and colour every frame; nothing here runs in the game.
//   loaded by dev/scenarios/eye-manpu.js: (0, eval)(await (await fetch('/dev/lab/eye-manpu.js')).text())
window.EyeManpu = (() => {
  // (each shape a distance field in the eye's own frame: x across, +1 the outer corner, so a chevron mirrors itself; y up; the almond is about ±1 by ±0.45)
  const NAMES = ['joy', 'squeeze', 'swirl', 'dot', 'blank', 'star', 'heart', 'tears', 'jito', 'ko', 'plead', 'sleep'];
  const VS = 'uniform float uSize; varying vec2 vP; void main() { vP = (uv * 2.0 - 1.0) * 1.70 / uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FS = `uniform float uSide, uShape, uT, uPop, uJit, uTh, uFar; uniform vec3 uCol; varying vec2 vP;
    float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
    float arc(vec2 p, float ap, float ra) { p.x = abs(p.x); vec2 sc = vec2(sin(ap), cos(ap)); return (sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra); }
    float dot2(vec2 v) { return dot(v, v); }
    float heart(vec2 p) { p.x = abs(p.x); if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0; return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); }
    float star(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994375, -0.587785252292); const vec2 k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
    float ell(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
    void main() {
      vec2 p = vec2(vP.x * uSide, vP.y); p.x += sin(uT * 71.0) * uJit; p /= max(uPop, 0.01);
      float th = uTh, d = 1e3, hole = 1e3, s = uShape, t = uT;
      if (s < 0.5) d = uFar > 0.5 ? min(seg(p, vec2(-0.85, -0.3), vec2(0.0, 0.5)), seg(p, vec2(0.0, 0.5), vec2(0.85, -0.3))) - th * 1.8 : arc(p - vec2(0.0, -0.5), 1.05, 0.88) - th;
      else if (s < 1.5) d = min(seg(p, vec2(0.7, 0.42), vec2(-0.5, 0.0)), seg(p, vec2(-0.5, 0.0), vec2(0.7, -0.42))) - th;
      else if (s < 2.5) { float r = length(p), a = atan(p.y, p.x * uSide) + t * 9.0, sp = uFar > 0.5 ? 0.4 : 0.2, w = uFar > 0.5 ? th * 1.1 : th * 0.62, n = r / sp - a / 6.2831853; d = max(abs(fract(n) - 0.5) * sp - w, r - 0.8); d = min(d, abs(r - 0.8) - w); if (uFar > 0.5) d = min(d, r - 0.16); }
      else if (s < 3.5) d = ell(p - vec2(0.0, 0.02), vec2(0.21, 0.25));
      else if (s < 4.5) d = abs(ell(p, vec2(0.66, 0.72))) - th * 0.9;
      else if (s < 5.5) { float tw = 1.0 + 0.1 * sin(t * 26.0); vec2 q = p / tw; float a = 0.18 * sin(t * 6.0), c = cos(a), sn = sin(a); q = mat2(c, -sn, sn, c) * q; d = star(q, 0.8, 0.45) * tw; hole = length(p - vec2(-0.95, 0.62)) - 0.13 * (0.6 + 0.4 * sin(t * 19.0)); d = min(d, hole); hole = 1e3; }
      else if (s < 6.5) { float b = 1.0 + 0.12 * max(0.0, sin(t * 15.0)); vec2 q = (p / b + vec2(0.0, 0.66)) / 1.32; d = heart(q) * 1.32 * b; }
      else if (s < 7.5 && uFar > 0.5) { d = seg(p, vec2(-0.8, 0.1), vec2(0.8, 0.1)) - th * 1.6; float flow = 0.7 + 0.3 * step(0.5, fract(p.y * 1.6 + t * 5.0)); d = min(d, max(abs(p.x - 0.15) - 0.2 - 0.06 * (-p.y), max(p.y + 0.3, -1.65 - p.y)) / flow); }
      else if (s < 7.5) { d = min(seg(p, vec2(-0.75, 0.12), vec2(0.75, 0.12)), seg(p, vec2(-0.75, 0.12), vec2(-0.55, 0.3))) - th; float x0 = 0.05 + 0.05 * sin(p.y * 7.0 + t * 20.0), w = 0.2 + 0.08 * (-p.y), flow = 0.55 + 0.45 * step(0.5, fract(p.y * 2.6 + t * 6.0)); float st = max(abs(p.x - x0) - w, max(p.y + 0.12, -1.65 - p.y)); d = min(d, st / flow); }
      else if (s < 8.5 && uFar > 0.5) d = max(abs(p.x) - 0.9, abs(p.y + 0.02 + 0.06 * p.x) - 0.15);
      else if (s < 8.5) { d = max(ell(p - vec2(0.0, 0.06), vec2(0.92, 0.42)), p.y - 0.0); d = min(d, seg(p, vec2(-0.95, 0.0), vec2(0.95, 0.04)) - th * 0.8); }
      else if (s < 9.5) d = min(seg(p, vec2(-0.5, -0.5), vec2(0.5, 0.5)), seg(p, vec2(-0.5, 0.5), vec2(0.5, -0.5))) - th;
      else if (s < 10.5 && uFar > 0.5) d = max(ell(p, vec2(0.62, 0.8)), -(length(p - vec2(0.2, 0.3)) - 0.24));
      else if (s < 10.5) { d = ell(p, vec2(0.6, 0.78)); hole = min(length(p - vec2(0.2, 0.32)) - 0.17, length(p - vec2(-0.18, -0.3)) - 0.08); d = max(d, -hole); }
      else d = arc(vec2(p.x, -p.y) - vec2(0.0, -0.45), 0.95, 0.85) - th * 0.8;
      d *= max(uPop, 0.01);
      float aa = fwidth(d) * 1.2 + 0.004, core = 1.0 - smoothstep(-aa, aa, d), hot = core * smoothstep(0.0, -0.18, d) * (abs(s - 3.0) < 0.5 || abs(s - 5.0) < 0.5 || abs(s - 6.0) < 0.5 || abs(s - 10.0) < 0.5 ? 0.15 : 1.0);
      gl_FragColor = vec4(uCol * (core * 0.84 + hot * 0.3), 1.0); }`;
  // (a filled shape (dot, star, heart, plead) keeps only a trace of the white-hot core, so its glow stays inside it, under the bloom threshold: HQ, 2026-10-18)
  const mats = new WeakMap();
  // (the shape on, or off with null: each eye's own material back)
  function set(fig, name) {
    const E = fig.eyes; if (!E) return;
    E.mm.forEach((m, i) => {
      let L = mats.get(m);
      if (!L) { L = { orig: m.material, mat: new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uSize: { value: 1 }, uSide: { value: 1 }, uShape: { value: 0 }, uT: { value: 0 }, uPop: { value: 1 }, uJit: { value: 0 }, uTh: { value: 0.1 }, uFar: { value: 0 }, uCol: { value: new THREE.Color() } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }) }; L.mat.extensions = { derivatives: true }; mats.set(m, L); }
      m.material = name ? L.mat : L.orig; if (name) L.mat.uniforms.uShape.value = NAMES.indexOf(name);
    });
  }
  // (the almond's width on screen, in pixels: one unit of the shape's frame is the patch's half-width / 1.7 × uSize in the world)
  const _w = new THREE.Vector3(), _s = new THREE.Vector3();
  function eyePx(m, size) {
    const L = mats.get(m), c = R.camera; if (!L.half) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; L.half = (b.max.x - b.min.x) / 2; }
    m.getWorldPosition(_w); m.getWorldScale(_s); const H = (R.renderer && R.renderer.domElement.height) || innerHeight, d = Math.max(0.05, _w.distanceTo(c.position));
    return 2 * L.half * _s.x / 1.7 * size * H / (2 * d * Math.tan(c.fov * Math.PI / 360));
  }
  // (each frame before the draw: the live eye's size, side and colour; t the shape's own clock; pop its scale, 1 held; jit a tremble; far: true or
  // false forces a drawing, null picks it by the almond's width on screen: the far one below 44 px, the close one back above 56 (HQ, 2026-10-21:
  // "bolder and simpler, with fewer strokes, so each still reads at about 30 px"))
  function step(fig, t, pop = 1, jit = 0, far = null) {
    const E = fig.eyes; if (!E) return;
    E.mm.forEach((m, i) => { const L = mats.get(m); if (!L || m.material !== L.mat) return; const U = L.mat.uniforms, O = L.orig.uniforms;
      L.px = eyePx(m, O.uSize.value); L.far = far !== null ? far : L.far ? L.px < 56 : L.px < 44; U.uFar.value = L.far ? 1 : 0;
      U.uSize.value = O.uSize.value; U.uSide.value = O.uSide.value; U.uCol.value.copy(E.white).multiplyScalar(Math.max(FX.lit, 0.35)); U.uT.value = t; U.uPop.value = pop; U.uJit.value = jit;
      // (lines thicken with the camera's distance, so a stroke stays about two pixels at the play camera)
      U.uTh.value = 0.09 * Math.max(1, O.uSize.value * 0.8); });
  }
  // the timing studios use for a gag face (RESEARCH): no in-between in, one overshoot frame, a hold, one squash frame out, the almond back
  const POP = (f) => f <= 0 ? 0 : f === 1 ? 1.18 : 1;
  const FAR = ['joy', 'swirl', 'tears', 'jito', 'plead'];
  return { NAMES, FAR, set, step, POP, px: (fig) => fig.eyes.mm.map((m) => mats.get(m) ? +(mats.get(m).px || 0).toFixed(1) : 0) };
})();
