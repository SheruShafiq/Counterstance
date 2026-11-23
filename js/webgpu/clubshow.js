// The club's light show on WebGPU (2026-11-23): js/clublights.js's five shaders carried across, so the rig is drawn as it is on the
// old renderer, from the same uniforms the game drives each frame: the moving heads' beams, bright at the lamp and gone by the floor;
// the room falling off into the dark outside the dance floor (a multiplied plane); the floor's own light, its chase of amber and magenta
// cells on the beat, the ring under you and the cells a blow or a parry lights; the surviving lamps' warm pools after 00:17; and the
// door's scan (js/clubdoor.js), a ring of light down your body as you pass the rope. On WebGPU
// they were hidden (a WebGL shader can't draw here), and the club played without its show (the user, 2026-11-23: the club "could use
// alot of work"). Recognised by their shaders' text; anything else is not ours (null).
// Units: the old shaders' colours are the camera's (1 = white), so each is scaled by the camera's white (js/webgpu/light.js).
import { Light } from './light.js';

const T = () => window.THREE, N = () => window.TSL;
const KIND = [
  ['beams', 'pow(abs(dot(normalize(vN), normalize(vV))), 2.4)'],
  ['fall', 'mix(1.0, uF, k)'],
  ['pool', 'uPool[i]'],
  ['floor', 'float lane = mod(c.x + c.y + uN, 4.0)'],
  ['scan', 'gl_FragColor = vec4(vec3(0.85, 0.95, 1.0) * uA * uLit, 1.0)'], // (js/clubdoor.js: the door's scan, a ring of light down your body)
];

export function clubShow(p) {
  if (!p || !p.fragmentShader || typeof RIG === 'undefined') return null;
  const hit = KIND.find(([, mark]) => p.fragmentShader.includes(mark)); if (!hit) return null;
  const THREE = T(), kind = hit[0];
  const m = new THREE.MeshBasicNodeMaterial();
  for (const k of ['transparent', 'depthWrite', 'side', 'blending', 'blendEquation', 'blendSrc', 'blendDst']) if (p[k] !== undefined) m[k] = p[k];
  m.fog = false; m.uniforms = p.uniforms || {}; m.vertexShader = p.vertexShader; m.fragmentShader = p.fragmentShader; m.userData.clubShow = kind; // (the game reads the text back: the halves share the pools')
  if (kind === 'fall') { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.SrcColorFactor; m.premultipliedAlpha = false; }
  // the nodes at the first draw (Lit.shader puts uLit in after the material is made)
  const setup = m.setup.bind(m); let made = false;
  m.setup = function (builder) { if (!made) { made = true; make(this, kind); } return setup(builder); };
  return m;
}

function make(m, kind) {
  const TSL = N(), { reference, attribute, vec2, vec3, vec4, float, positionGeometry, positionWorld, normalWorld, cameraPosition, smoothstep, mix, floor, fract, mod, length, exp, abs, max, min, dot, select, clamp } = TSL;
  const U = m.uniforms, r = (name, type, fallback) => (U[name] ? reference('value', type, U[name]) : fallback), white = Light.whiteNode();
  const lit = r('uLit', 'float', float(1)), W = positionWorld.xz;
  if (kind === 'beams') {
    const c = attribute('aCol', 'vec4'), vA = positionGeometry.y.negate() /* (the cone's own: 0 at the lamp, 1 at its mouth; positionLocal is after the instance's move) */, e = abs(dot(normalWorld, cameraPosition.sub(positionWorld).normalize())).pow(2.4);
    const a = float(1).sub(vA.clamp(0, 1)).pow(1.4).mul(e).mul(c.w).mul(lit).mul(r('uK', 'float', float(1)));
    m.colorNode = c.xyz.mul(a).mul(1.3).mul(white); m.opacityNode = float(1);
  } else if (kind === 'fall') {
    const d = max(vec2(abs(W.x).sub(10.5), max(W.y.sub(13.5), float(-19.5).sub(W.y))), 0), k = smoothstep(0, RIG.FALLW, length(d));
    m.colorNode = vec3(mix(1, r('uF', 'float', float(1)), k)); m.opacityNode = float(1);
  } else if (kind === 'pool') {
    const P = U.uPool ? U.uPool.value : []; let a = float(0);
    for (let i = 0; i < P.length; i++) { const q = reference(String(i), 'vec3', P); a = a.add(select(q.z.greaterThan(0), q.z.mul(exp(length(W.sub(q.xy)).div(RIG.POOLR).pow(2).negate())), float(0))); }
    m.colorNode = vec3(1, 0.93, 0.82).mul(a).mul(RIG.POOL).mul(r('uK', 'float', float(0))).mul(lit).mul(white); m.opacityNode = float(1);
  } else if (kind === 'scan') {
    m.colorNode = vec3(0.85, 0.95, 1).mul(r('uA', 'float', float(0))).mul(lit).mul(white); m.opacityNode = float(1);
  } else { // the floor: the chase, the ring, the struck cells
    const uN = r('uN', 'float', float(0)), uB = r('uB', 'float', float(0)), c = floor(W.div(2)), f = fract(W.div(2));
    const lane = mod(c.x.add(c.y).add(uN), 4), on = select(lane.lessThan(0.5), float(1), float(0)).mul(float(1).sub(uB));
    const edge = smoothstep(0, 0.12, f.x).mul(smoothstep(1, 0.88, f.x)).mul(smoothstep(0, 0.12, f.y)).mul(smoothstep(1, 0.88, f.y));
    const uDie = r('uDie', 'float', float(-1)), dead = select(uDie.greaterThanEqual(0).and(length(c.add(0.5).mul(2).sub(r('uO', 'vec2', vec2(0)))).lessThan(uDie)), float(0), float(1));
    const cell = on.mul(edge).mul(dead), col = mix(r('uCa', 'color', vec3(1, 0.62, 0.2)), r('uCb', 'color', vec3(1, 0.26, 0.62)), mod(c.x.add(c.y), 2));
    const dd = length(W.sub(r('uP', 'vec2', vec2(0)))), z = dd.sub(1.25).sub(float(1).sub(uB).mul(0.15)).div(0.12), ring = r('uRing', 'float', float(0)).mul(exp(z.mul(z).negate()));
    const H = U.uHit ? U.uHit.value : []; let h = float(0);
    for (let i = 0; i < H.length; i++) { const q = reference(String(i), 'vec3', H); h = h.add(select(q.z.greaterThan(0), q.z.mul(exp(length(c.add(0.5).mul(2).sub(q.xy)).div(1.6).pow(2).negate())), float(0))); }
    const show = col.mul(cell).mul(0.38).add(vec3(1, 0.85, 0.7).mul(ring).mul(0.5)).add(vec3(r('uS', 'float', float(0))).mul(0.35)).mul(r('uK', 'float', float(0)));
    m.colorNode = show.add(vec3(0.92, 0.94, 1).mul(edge).mul(min(h, 1)).mul(0.3).mul(r('uKh', 'float', float(0)))).mul(lit).mul(white); m.opacityNode = float(1);
  }
}
