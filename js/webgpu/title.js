// The title's solar system (js/title.js) on three r187's WebGPU renderer (2026-11-23, the user: the solar system on WebGPU, "as good as
// before if not better"). js/title.js stays one file for both renderers: under ?gpu=1 it asks this module for its three.js, its renderer,
// its post chain and a node-material twin of each of its WebGL shaders; each twin is the same maths, line for line, and carries a
// `.uniforms` object of TSL uniforms, so the title's code goes on writing `mat.uniforms.sun.value` as it did. ?titlegl=1 keeps the
// WebGL title under ?gpu=1, to compare the two side by side.
import * as T from 'three/webgpu';
import {
  Fn, uniform, float, vec2, vec3, vec4, uv, texture, normalWorld, normalView, positionViewDirection, positionLocal, bufferAttribute,
  materialColor, smoothstep, max, abs, pow, exp, step, dot, normalize, length, mix, sin, cos, fract, floor, asin, atan, clamp, varying,
  modelWorldMatrix, screenDPR, pass, cameraViewMatrix,
} from 'three/tsl';
import BloomNode from '../../vendor/three@0.187.0/examples/jsm/tsl/display/BloomNode.js';
import { Loop, int, array, add, nodeObject } from 'three/tsl';

// The WebGL title's bloom, exactly: three r170's UnrealBloomPass blurred each of its five levels over 3, 5, 7, 9 and 11 texels with a
// Gaussian as wide as the kernel (cut at one sigma, then normalised): a broad, nearly flat haze. r187's BloomNode blurs over 6 to 22 texels
// with sigma a third of that, a tighter glow, and the shrinking Earth lost the soft light it turns into (the user on their Mac, 2026-11-23:
// "the transition from earth into a shiny ball ... a bit dull"). Same levels, threshold and composite; only the kernel is r170's.
class GLBloom extends BloomNode {
  _getSeparableBlurMaterial(sharedContext, k) {
    const K = k / 2, c = []; for (let i = 0; i < K; i++) c.push(Math.exp(-0.5 * i * i / (K * K))); // (r170: radius k, sigma k)
    const sum = c[0] + 2 * c.slice(1).reduce((a, b) => a + b, 0), w = c.map((x) => x / sum);
    const offsets = [], weights = []; for (let i = 1; i < K; i += 2) { const wa = w[i], wb = i + 1 < K ? w[i + 1] : 0; offsets.push((i * wa + (i + 1) * wb) / (wa + wb)); weights.push(wa + wb); } // (pairs of taps as one bilinear fetch)
    const colorTexture = texture(null), gOff = array(offsets), gW = array(weights), invSize = uniform(new T.Vector2()), direction = uniform(new T.Vector2(0.5, 0.5)), uvNode = uv();
    const pass1 = Fn(() => {
      const sumC = colorTexture.sample(uvNode).rgb.mul(w[0]).toVar();
      Loop({ start: int(0), end: int(offsets.length), type: 'int', condition: '<' }, ({ i }) => { const o = direction.mul(invSize).mul(gOff.element(i)); sumC.addAssign(add(colorTexture.sample(uvNode.add(o)).rgb, colorTexture.sample(uvNode.sub(o)).rgb).mul(gW.element(i))); });
      return vec4(sumC, 1.0);
    });
    const m = new T.NodeMaterial(); m.contextNode = sharedContext; m.fragmentNode = pass1(); m.name = 'Bloom_separable_r170'; m.needsUpdate = true;
    m.colorTexture = colorTexture; m.direction = direction; m.invSize = invSize; return m;
  }
}
const bloom = (node, strength, radius, threshold) => new GLBloom(nodeObject(node), strength, radius, threshold);

// ── points bigger than a pixel. WebGPU draws a point primitive one pixel wide whatever its size, so a cloud of points is drawn here as
// one instanced sprite, a quad per point, the points' positions (and colours) read per instance from the geometry they were given.
// The title keeps that geometry (G(points) in js/title.js) and writes it as before; the sprite's own geometry is its quad.
const inst = (g, name) => {
  let a = g.attributes[name]; if (!a) return null;
  if (!a.isInstancedBufferAttribute) { const b = new T.InstancedBufferAttribute(a.array, a.itemSize); b.usage = a.usage; g.setAttribute(name, b); a = b; }
  return a;
};
const clouds = []; // (every cloud made, for a look from the console: WGPU.Title.clouds)
class Points extends T.Sprite {
  constructor(geo, material) {
    super(material);
    this.geo = geo; this.built = false; this.frustumCulled = false; clouds.push(this); // (a cloud's bounds are its geometry's, not a sprite's point)
    // (a material shared by two clouds, the marker and Pluto's marker: each its own, as each reads its own geometry)
    if (material && material.userData.cloud) this.material = material.clone();
    if (material) this.material.userData.cloud = true;
    if (geo && geo.attributes.position) this.build();
  }
  build() {
    const g = this.geo, m = this.material, pos = inst(g, 'position');
    if (m.cloud) m.cloud(g, (n) => bufferAttribute(inst(g, n)));
    else { m.positionNode = bufferAttribute(pos); if (!m.userData.sky) m.sizeNode = float(m.userData.px); /* (WebGL's size in device pixels: the belt, the markers, the climbers; see SIZE below) */ const c = m.userData.vc && inst(g, 'color'); if (c) m.colorNode = materialColor.mul(vec4(bufferAttribute(c), 1)); }
    this.count = pos.count; m.needsUpdate = true; this.built = true;
  }
  // (a geometry given its points after the cloud was made, the town's and the climbers': built at its first draw)
  onBeforeRender() { if (!this.built && this.geo && this.geo.attributes.position) this.build(); if (this.built) this.count = this.geo.attributes.position.count; }
  copy(s, rec) { super.copy(s, rec); this.geo = s.geo; this.built = s.built; this.count = s.count; this.frustumCulled = s.frustumCulled; return this; }
}

// a cloud's own material: what three's PointsMaterial was given, its size in the device pixels the title asks for. The sky's stars (userData.sky,
// js/title.js) keep the finer size they first drew at here: on a Retina screen half WebGL's (the user on their Mac, 2026-11-23: "The stars in
// the bg look arguably a 100 times better, I love it")
const pointsMaterial = (DPR) => class extends T.PointsNodeMaterial {
  constructor(p = {}) { const { vertexColors, size = 1, ...rest } = p; super({ ...rest, size: size / DPR }); this.alphaToCoverage = false; this.userData.vc = !!vertexColors; this.userData.px = size; }
};

// SIZE: a plain cloud (three's PointsMaterial: the belt, the markers, the climbers) is given sizeNode = the device pixels WebGL drew it at,
// matched frame by frame at 1x and 2x (2026-11-23; with size / DPR they drew half WebGL's on the Mac: the belt's stations lost their bloom
// and Earth's turn into a point of light went dull). The sky's stars keep the finer size they first drew at. The station lights and the town
// (their own size nodes below) match WebGL as they are.
const U = (o) => { const u = {}; for (const [k, v] of Object.entries(o)) u[k] = uniform(v); return u; };
const additive = (m) => { m.transparent = true; m.blending = T.AdditiveBlending; m.depthWrite = false; return m; };
const pointDisc = () => smoothstep(0.5, 0.05, length(uv().sub(0.5))); // (gl_PointCoord's soft disc)

let ready = false;
export const TitleGPU = {
  // three.js as the title's code uses it: the classic materials it names are their node twins (set each frame, read each frame)
  three(DPR) {
    return { ...T, SpriteMaterial: T.SpriteNodeMaterial, MeshBasicMaterial: T.MeshBasicNodeMaterial, LineBasicMaterial: T.LineBasicNodeMaterial, MeshStandardMaterial: T.MeshStandardNodeMaterial, PointsMaterial: pointsMaterial(DPR), Points };
  },
  renderer(canvas) {
    // (its own renderer on its own canvas, as the WebGL title had: the game's renderer draws its own frame under it. The depth buffer
    // logarithmic: one scene holds a satellite metres from the camera and the stars 500,000 au out)
    const r = new T.WebGPURenderer({ canvas, antialias: false, alpha: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance', forceWebGL: !!(window.WGPU && !window.WGPU.adapter) });
    r.init().then(() => { ready = true; }, (e) => console.error('[gpu] the title renderer did not start', e));
    return r;
  },
  ready: () => ready, clouds,
  // the post chain the WebGL title had: the scene in half floats, UnrealBloom's bloom at the same strength, radius and threshold added
  // on, then ACES and sRGB (the renderer's output transform). rp is the scene's pass: rp.scene and rp.camera switch Earth's scene for Pluto's
  post(renderer, scene, cam) {
    const pipe = new T.RenderPipeline(renderer), rp = pass(scene, cam), col = rp.getTextureNode('output'), glow = bloom(col, 1.7, 0.5, 0.55); // (strength: WebGL's 0.8 gives these nodes a dimmer haze round a thin bright source, the beam, the belt, the
    // stations: 1.7 measured to match WebGL's glow frame by frame through Earth's turn into a point of light, 2026-11-23, and the wide shot and Pluto still match)
    pipe.outputNode = vec4(col.rgb.add(glow.rgb), 1);
    // (each draw a new frame for three's nodes: a pass draws once a frame, and the title draws Pluto's scene and the system in one at its start)
    const render = () => { const nf = renderer._nodes && renderer._nodes.nodeFrame; if (nf) nf.update(); pipe.render(); };
    TitleGPU.glow = glow; // (for a look from the console)
    return { pipe, rp, glow, render };
  },

  // ── the twins of js/title.js's shaders, in its order ──
  // the Milky Way's light (buildRealSky)
  milkyWay(GC, GNP, GY) {
    const u = U({ GC, GNP, GY });
    const h3 = Fn(([p0]) => { const p = fract(p0.mul(0.3183099).add(0.1)).mul(17.0).toVar(); return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z))); }).setLayout({ name: 'tH3', type: 'float', inputs: [{ name: 'p0', type: 'vec3' }] });
    const n3 = Fn(([x]) => {
      const i = floor(x).toVar(), f0 = fract(x), f = f0.mul(f0).mul(vec3(3).sub(f0.mul(2))).toVar();
      const H = (a, b, c) => h3(i.add(vec3(a, b, c)));
      return mix(mix(mix(H(0, 0, 0), H(1, 0, 0), f.x), mix(H(0, 1, 0), H(1, 1, 0), f.x), f.y), mix(mix(H(0, 0, 1), H(1, 0, 1), f.x), mix(H(0, 1, 1), H(1, 1, 1), f.x), f.y), f.z);
    }).setLayout({ name: 'tN3', type: 'float', inputs: [{ name: 'x', type: 'vec3' }] });
    const fbm = Fn(([p0]) => { let p = p0, a = 0.5, s = float(0); for (let k = 0; k < 5; k++) { s = s.add(n3(p).mul(a)); p = p.mul(2.1); a *= 0.5; } return s; }).setLayout({ name: 'tFbm', type: 'float', inputs: [{ name: 'p0', type: 'vec3' }] });
    const m = additive(new T.MeshBasicNodeMaterial({ side: T.BackSide }));
    m.colorNode = Fn(() => {
      const d = normalize(varying(normalize(positionLocal))).toVar(), lat = asin(clamp(dot(d, u.GNP), -1, 1)).toVar(), lon = atan(dot(d, u.GY), dot(d, u.GC)).toVar(), toC = max(0, cos(lon)).toVar();
      const wdt = toC.mul(toC).mul(0.11).add(0.07), band = exp(lat.mul(lat).negate().div(wdt.mul(wdt))), cloud = fbm(d.mul(7)).mul(0.75).add(fbm(d.mul(23)).mul(0.35));
      const lr = lat.add(0.012), rift = smoothstep(0.5, 0.9, fbm(d.mul(11).add(3))).mul(exp(lr.mul(lr).negate().div(0.0009))).mul(smoothstep(-0.2, 0.6, cos(lon.sub(0.5))));
      const dc = d.sub(u.GC), I = band.mul(cloud).mul(toC.mul(toC).mul(0.9).add(0.35)).mul(rift.mul(-0.85).add(1)).add(exp(dot(dc, dc).negate().div(0.02)).mul(0.5));
      return mix(vec3(0.55, 0.62, 0.85), vec3(1, 0.82, 0.62), toC.mul(toC)).mul(I).mul(0.07);
    })();
    m.uniforms = u; return m;
  },
  // Earth: the day lit by the Sun, a warm terminator, the cities only at night
  earth(day, night) {
    const u = U({ sun: new T.Vector3(1, 0, 0), lights: 1 }), m = new T.MeshBasicNodeMaterial();
    m.colorNode = Fn(() => {
      const l = dot(normalWorld, u.sun).toVar(), d = texture(day, uv()).rgb, n = texture(night, uv()).rgb;
      const c = d.mul(max(l, 0).mul(1.05).add(0.015)).add(vec3(1, 0.42, 0.18).mul(0.1).mul(exp(l.mul(l).negate().div(0.006))).mul(step(-0.12, l)));
      return c.add(n.mul(smoothstep(-0.1, 0.12, l).oneMinus()).mul(1.25).mul(u.lights));
    })();
    m.uniforms = { ...u, day: { value: day }, night: { value: night } }; return m;
  },
  // Far Earth's light, once its disc is too small to show its own day and night (the user, 2026-11-23: "the only thing it's lacking is a bit
  // of light I'd say, the circle is too flat"). It was a round warm glow laid flat over the disc. Here it is the sphere as the deep-space
  // photographs show a crescent Earth (Galileo's and Cassini's, NASA): a sunlit sliver, blue-white, where the Sun really lights the disc;
  // the night disc dark but for the cities' warm glow; the thin air brightest along the sunlit limb; the glow round it leaning sunward.
  // A sprite 12 Earth radii across (title.js E.halo), lit by the direction to the Sun in the camera's frame; its opacity the title's.
  earthHalo(glowTex) {
    const u = U({ sun: new T.Vector3(1, 0, 0) }), m = additive(new T.SpriteNodeMaterial({ map: glowTex, sizeAttenuation: true, depthTest: false }));
    m.colorNode = Fn(() => {
      const p = uv().sub(0.5).mul(12).toVar(), r = length(p).toVar(), sv = normalize(cameraViewMatrix.mul(vec4(u.sun, 0)).xyz).toVar();
      const s2 = sv.xy.div(max(length(sv.xy), 1e-4)), toward = smoothstep(-0.5, 1, dot(p.div(max(r, 1e-4)), s2)).toVar(); // (how sunward this side is)
      const g = texture(glowTex, uv()).a; // (the old glow's falloff)
      const z = clamp(r.mul(r).oneMinus(), 0, 1).sqrt(), n = vec3(p.x, p.y, z), lit = smoothstep(-0.04, 0.22, dot(n, sv)); // (the disc's sunlit part)
      const inDisc = smoothstep(1.04, 0.96, r);
      // (from here the night side faces the camera: the disc is the cities' light, as bright as the old glow, a little brighter toward the
      // limb where a sphere's surface crowds; the air round it lit from behind, a ring brightest sunward; the sunlit sliver white-blue)
      const day = vec3(0.8, 0.9, 1.0).mul(2.2).mul(lit), night = vec3(1.0, 0.78, 0.56).mul(0.7).mul(z.oneMinus().mul(0.45).add(0.7)).mul(lit.oneMinus());
      const rim = exp(r.sub(1.03).div(0.08).pow(2).negate()).mul(toward.mul(toward).mul(0.9).add(0.1)).mul(vec3(0.42, 0.64, 1.0)).mul(1.1);
      const glow = g.mul(toward.mul(0.7).add(0.3)).mul(vec3(1.0, 0.84, 0.66)).mul(inDisc.oneMinus());
      return day.add(night).mul(inDisc).add(rim).add(glow);
    })();
    m.uniforms = u; return m;
  },
  // a limb's glow, brighter on the lit side: Earth's blue rim, Pluto's haze (the GL shaders' vec4(c * a, a), added)
  rim(color, power, lit0, lit1, base, gain) {
    const u = U({ sun: new T.Vector3(1, 0, 0), far: 0 }), m = additive(new T.MeshBasicNodeMaterial());
    // (far: 0 near, 1 once the disc is small; the limb's light widens and brightens on the lit side, so a shrinking sphere keeps its edge)
    const a = Fn(() => { const f = abs(dot(normalView, positionViewDirection)).oneMinus(); return pow(f, mix(float(power), float(power * 0.7), u.far)).mul(smoothstep(lit0, lit1, dot(normalWorld, u.sun)).mul(gain).add(base)); })();
    m.colorNode = vec3(...color).mul(a); m.opacityNode = a;
    m.uniforms = u; return m;
  },
  // Pluto's haze as New Horizons saw it (PIA19964, PIA20038): light scattered by the thin layers above the limb, never a veil over the
  // disc. Each pixel's ray from the eye: the height above the ground of its closest approach to Pluto's centre (b - 1, in Pluto radii);
  // a ray that meets the ground draws none. Its light the column of haze along it (thick low, thinning by its scale height, in layers ~10 km
  // apart), scattered forward: faint seen from the Sun's side, bright looking toward the Sun, the whole ring when Pluto covers it, and
  // brightest on the ring's Sun side. Drawn on a shell 1.08 radii round Pluto (centre at the scene's origin). (?fall=2's dive: js/title.js)
  // (the same haze round the fall's own Pluto, js/webgpu/fall.js, ?fall=2 round four: centre and rad, where Pluto's centre is in the scene and
  // its radius in the scene's units; the title's own is at the origin, its radius 1. cam: the eye, in the scene's units)
  limb() {
    const u = U({ sun: new T.Vector3(1, 0, 0), k: 1, cam: new T.Vector3(), centre: new T.Vector3(), rad: 1, tint: new T.Vector3(1, 1, 1) }), m = additive(new T.MeshBasicNodeMaterial({ side: T.BackSide, depthTest: false }));
    m.colorNode = Fn(() => {
      const d = normalize(varying(modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz).sub(u.cam)).toVar(), c = u.cam.sub(u.centre).div(u.rad).toVar(), tc = dot(c, d).negate(), q = c.add(d.mul(tc)).toVar(), b = length(q).toVar();
      const ahead = smoothstep(-0.02, 0.02, tc); // (the closest approach in front of the eye)
      const h = b.sub(1).toVar(), clear = smoothstep(0, 0.0015, h); // (a ray that meets the ground: none)
      const col = exp(h.max(0).div(-0.03)).mul(1.0).add(exp(h.max(0).div(-0.09)).mul(0.2)); // (the haze's column along the ray: 13 km and 40 km scale heights)
      const layers = pow(abs(sin(h.mul(6.2832 / 0.016))), 3).mul(0.28).add(0.8).mul(pow(abs(sin(h.mul(6.2832 / 0.055).add(0.6))), 2).mul(0.3).add(0.8));
      const fwd = pow(max(dot(d, u.sun), 0), 3).mul(2.4).add(0.07); // (forward scattering)
      const sp = u.sun.sub(d.mul(dot(u.sun, d))), side = dot(normalize(q), normalize(sp.add(vec3(1e-5)))).mul(0.45).add(0.55); // (the ring's Sun side)
      return vec3(0.36, 0.58, 1.0).mul(u.tint).mul(col.mul(layers).mul(fwd).mul(side).mul(clear).mul(ahead).mul(u.k).mul(1.6)); // (tint: the fall's grade against the title's, matched at the cut)
    })();
    m.uniforms = u; return m;
  },
  // Earth's stations: each on its own orbit, turned in the vertex stage, a warm glint by day and its windows in Earth's shadow
  swarm(R, DPR) {
    const u = U({ t: 0, sunL: new T.Vector3(1, 0, 0), re: R, px: 1.7 * DPR, k: 1 }), m = additive(new T.PointsNodeMaterial({ sizeAttenuation: false }));
    m.alphaToCoverage = false;
    m.cloud = (g, at) => {
      const orb = at('orb'), sp = at('sp');
      const q = Fn(() => {
        const a = orb.w.add(sp.x.mul(u.t)), q0 = vec3(cos(a), 0, sin(a)).mul(orb.x), ci = cos(orb.y), si = sin(orb.y);
        const q1 = vec3(q0.x, q0.z.negate().mul(si), q0.z.mul(ci)), cn = cos(orb.z), sn = sin(orb.z);
        return vec3(q1.x.mul(cn).add(q1.z.mul(sn)), q1.y, q1.x.negate().mul(sn).add(q1.z.mul(cn))).mul(u.re);
      })();
      const s = dot(q, u.sunL), lit = s.greaterThan(0).or(length(q.sub(u.sunL.mul(s))).greaterThan(u.re)).select(float(1), float(0));
      const vL = varying(lit), vW = varying(fract(sin(dot(vec2(orb.x, orb.z), vec2(91.7, 37.3))).mul(43758.5)));
      m.positionNode = q;
      m.sizeNode = u.px.mul(sp.y).mul(lit.mul(0.5).add(0.75)).div(screenDPR); // (matched to WebGL's by eye at 1x and 2x)
      const tw = sin(u.t.mul(vW.mul(3).add(1.5)).add(vW.mul(40))).mul(0.3).add(0.7);
      const litC = mix(vec3(1, 0.86, 0.6), vec3(1, 0.95, 0.84), vW).mul(tw.mul(0.45).add(0.55)), dark = vec3(1, 0.6, 0.3).mul(0.3).mul(step(0.35, vW));
      m.colorNode = mix(dark, litC, vL).mul(pointDisc()).mul(u.k).mul(0.8);
    };
    m.uniforms = u; return m;
  },
  // Pluto's settlements: lit only on the night side, fading toward the terminator
  town(DPR) {
    const u = U({ sun: new T.Vector3(1, 0, 0), px: 1.6 * DPR, fade: 1 }), m = additive(new T.PointsNodeMaterial({ sizeAttenuation: false }));
    m.alphaToCoverage = false;
    m.cloud = (g, at) => {
      const p = at('position'), c = at('color');
      const w = modelWorldMatrix.mul(vec4(p, 1)).xyz, vA = varying(u.fade.mul(smoothstep(-0.14, 0.02, dot(normalize(w), u.sun)).oneMinus()));
      m.positionNode = p; m.sizeNode = u.px.div(screenDPR); // (matched to WebGL's by eye at 1x and 2x)
      const a = pointDisc().mul(vA);
      m.colorNode = varying(c).mul(a); m.opacityNode = a;
    };
    m.uniforms = u; return m;
  },
};
