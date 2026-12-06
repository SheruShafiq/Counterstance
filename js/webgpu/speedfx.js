// Multi-layered procedural volumetric supersonic speed VFX for WebGPU (three r187 TSL).
// Completely invisible at walk, jog, and normal sprint (<= 11.4 m/s); scales continuously and procedurally
// with live velocity, Weight overdrive, Running Overdrive charge, and steering turn rate:
//   1. Dual-shell Prandtl-Glauert Mach vapor cone & pressurized bow collar (grazing Fresnel keeps Vee sharp in center)
//   2. Swept volumetric ground-shear V-wake gripping the tarmac behind her feet
//   3. 4 continuous world-space curved GPU slipstream ribbons (blade tip/hand, shoulders, hip wake)
//   4. Object motion blur on her legs alone (legBlur, drawn on the finished picture by js/webgpu/screen.js)
//   5. Pooled 3D expanding Mach shock discs perpendicular to travel (+ screen refraction ripples)
import { Light } from './light.js';

const RIBBON_SEGS = 26;
const RIBBON_COUNT = 4;
const SHOCK_POOL = 12;
const LEG_LAYER = 12; // (her trousers and boots, for the leg blur's matte; the haze is 10, the casters 11)
const LEG_POSES = 8, LEG_TAPS = 32, LEG_SHUTTER = 0.030, LEG_SWEEP = 0.32, LEG_BODY = 2.4, LEG_STEP = 0.205; // (LEG_STEP: metres of her feet's sweep the shutter stays open for) // the leg blur: poses kept through the shutter, looks back per pixel, seconds it stays open, the farthest a foot smears (metres), how solid the smear is (1: a photograph's, seen through)
const BODY_LAYER = 13; // (her whole body, for the outline that the smear and the echoes are cut from)
const ECHOES = 6, ECHO_STEP = 1.05, ECHO_LIFE = 0.34, ECHO_BOX = 3, ECHO_PX = 512, SMEAR_T = 0.24, SMEAR_STEPS = 56; // how many outlines trail her, the metres she covers between two, how long each lives, the metres square each is kept in, and its pixels; how long a smear lasts, and its looks back per pixel
const AIR_N = 1024, AIR_T = 0.07, FAN_N = 256; // (Try options → Speed lines → World: streaks of still air, how many at most, and the seconds of her travel each one is the blur of)
const PATH_N = 16, PATH_STEP = 0.5; // (the way she came, for the air to lie along: points, metres apart)
let _v = null;

export const SpeedFX = {
  ready: false,
  group: null,
  shocks: [],
  liveShocks: [],
  ribbons: [],
  legHist: [],
  lastPos: null,
  lastTime: -1,
  phase: 0,
  legK: 0,
  legV: 0,
  legLive: false,
  legWarm: 0,
  burstEnv: 0,
  smoothK: 0,
  smoothOv: 0,
  smoothCh: 0,
  path: [],

  init(R) {
    if (this.ready || !R?.scene || !window.THREE || !window.TSL) return;
    const T = window.THREE;
    this.ready = true;
    this.group = new T.Group();
    this.group.frustumCulled = false;
    R.fxGroup.add(this.group);

    this.airU = { p: window.TSL.uniformArray(Array.from({ length: PATH_N }, () => new T.Vector3()), 'vec3'), t: window.TSL.uniformArray(Array.from({ length: PATH_N }, () => new T.Vector3(0, 0, 1)), 'vec3') };
    this.buildMachCones();
    this.buildCollar();
    this.buildGroundWake();
    this.buildWakeLines();
    this.buildRibbons();
    this.buildShockPool();
    this.buildBody();
    this.buildAir();
  },

  // The air lies in the world. A shape modelled along +Z (z = 0 at her, -Z behind) is laid on the path she came by: each slice of it stands
  // upright across the path where she was that many metres ago, so a turn bends it and nothing of it banks or swings round with her.
  onPath(m, round) {
    const T = window.THREE, { Fn, uniform, vec3, float, int, floor, clamp, mix, min, normalize, positionGeometry, normalGeometry, cameraViewMatrix, varying } = window.TSL, A = this.airU;
    const size = uniform(new T.Vector3(1, 1, 1)), off = uniform(new T.Vector3()); // (off: to the side, up and ahead of her feet; what is to the side eases out behind her)
    const g = positionGeometry.mul(size), d = g.z.add(off.z).negate(), f = clamp(d.div(PATH_STEP), 0, PATH_N - 1.001), i = int(floor(f)), k = f.sub(floor(f));
    const t = normalize(mix(A.t.element(i), A.t.element(i.add(1)), k)), side = vec3(t.z, 0, t.x.negate());
    m.positionNode = Fn(() => mix(A.p.element(i), A.p.element(i.add(1)), k).sub(t.mul(min(d, 0))).add(side.mul(g.x.add(off.x.mul(clamp(float(1).sub(d.div(2.5)), 0, 1))))).add(vec3(0, g.y.add(off.y), 0)))();
    m.userData.air = { size, off };
    if (!round) return null;
    const n = normalGeometry.div(size); return normalize(varying(cameraViewMatrix.mul(window.TSL.vec4(side.mul(n.x).add(vec3(0, n.y, 0)).add(t.mul(n.z)), 0)).xyz));
  },

  // Layer 1: Dual-shell Prandtl-Glauert volumetric Mach vapor cone + tight pressurized inner bow collar.
  // Grazing Fresnel suppresses the cone face directly behind Vee so her silhouette & hair stay razor sharp,
  // while the swept outer shock walls frame her like a jet breaking the sound barrier.
  buildMachCones() {
    const T = window.THREE, S = window.TSL;
    const { uv, uniform, vec3, float, sin, cos, exp, pow, abs, clamp, mix, smoothstep, mx_noise_float } = S;
    const white = Light.whiteNode();

    const makeConeMat = (inner) => {
      const m = new T.MeshBasicNodeMaterial({
        transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false,
      });
      m.blending = T.CustomBlending;
      m.blendSrc = T.OneFactor;
      m.blendDst = T.OneMinusSrcAlphaFactor;
      m.premultipliedAlpha = true;

      const uA = uniform(0), uPhase = uniform(0), uOver = uniform(0), uCharge = uniform(0), uGold = uniform(0), facing = this.onPath(m, true);
      const t = float(1).sub(uv().y); // 0 at leading bow apex, 1 at trailing tail
      const ang = uv().x.mul(6.2831853);
      const cx = cos(ang), sx = sin(ang);

      // Seamless cylindrical turbulence scrolling rapidly backward along the cone
      const n1 = mx_noise_float(vec3(cx.mul(2.4), sx.mul(2.4), t.mul(3.6).sub(uPhase.mul(2.6)))).mul(0.5).add(0.5);
      const n2 = mx_noise_float(vec3(cx.mul(6.8), sx.mul(6.8), t.mul(8.2).sub(uPhase.mul(5.4)))).mul(0.5).add(0.5);
      const streaks = n1.mul(0.62).add(n2.mul(0.38));

      // Sharp leading shock lip + torn turbulent vapor wake (restrained bloom, zero whiteout!)
      const lipPos = inner ? float(0.16) : float(0.13);
      const lipW = inner ? float(0.055) : float(0.044);
      const lip = exp(t.sub(lipPos).div(lipW).pow(2).negate());
      const bodyFade = smoothstep(0.02, 0.11, t).mul(smoothstep(1.0, 0.22, t));
      const torn = smoothstep(float(0.38).sub(uOver.mul(0.08)), 0.88, streaks).mul(bodyFade);

      // Tight grazing-angle Fresnel cutout: center over Vee stays 100% crystal transparent, outer flanks carve a razor Prandtl-Glauert cone!
      const nz = abs(facing.z);
      const edge = pow(clamp(float(1).sub(nz), 0, 1), inner ? float(1.65) : float(1.95));
      const rimMask = edge.mul(float(1).add(lip.mul(0.55)));

      const baseDens = clamp(lip.mul(inner ? 0.72 : 0.62).add(torn.mul(inner ? 0.52 : 0.56)), 0, 0.85);
      const cov = clamp(baseDens.mul(rimMask).mul(uA), 0, 0.72);

      // Stylized dark-graphic contrast: cool slate vapor shadow + crisp blooming ice-cyan / Weight-gold leading shock lip
      const iceCol = vec3(0.68, 0.92, 1.0), goldCol = vec3(1.0, 0.80, 0.40);
      const tint = mix(iceCol, goldCol, uGold);
      const inkUnder = vec3(0.03, 0.045, 0.08).mul(torn).mul(edge).mul(inner ? 0.35 : 0.55);
      const hotCore = mix(tint, vec3(1, 1, 1), lip.mul(0.62)).mul(lip.mul(1.18).add(torn.mul(0.46))).mul(float(1).add(uOver.mul(0.32)).add(uCharge.mul(0.25)));

      m.colorNode = Light.whiteNode().mul(inkUnder.add(hotCore.mul(rimMask)).mul(uA));
      m.opacityNode = cov;
      m.userData.u = { uA, uPhase, uOver, uCharge, uGold };
      return m;
    };

    // CylinderGeometry axis is Y (+Y top -> -Y bottom). Rotate -PI/2 around X so top apex faces +Z (forward) and flares backward (-Z)
    const outerGeo = new T.CylinderGeometry(0.18, 1.52, 2.35, 36, 10, true);
    outerGeo.translate(0, -1.175, 0);
    outerGeo.rotateX(Math.PI / 2); // now y=0 apex at z=0, y=-2.35 tail at z=-2.35!

    const innerGeo = new T.CylinderGeometry(0.11, 0.74, 1.05, 28, 6, true);
    innerGeo.translate(0, -0.525, 0);
    innerGeo.rotateX(Math.PI / 2);

    this.coneRoot = new T.Group();
    this.coneRoot.visible = false;
    this.coneOuter = new T.Mesh(outerGeo, makeConeMat(false));
    this.coneInner = new T.Mesh(innerGeo, makeConeMat(true));
    this.coneOuter.renderOrder = 18;
    this.coneInner.renderOrder = 19;
    this.coneOuter.frustumCulled = false;
    this.coneInner.frustumCulled = false;
    this.coneRoot.add(this.coneOuter, this.coneInner);
    this.group.add(this.coneRoot);
    void white;
  },

  // Rush effects → Clean (2026-12-06, the second pass; Neon's review, scratch/neon_review/fx_2026-12-06.md): in place of the two cones, one
  // short collar swept back round her chest, open behind. Only its grazed edges show (a Fresnel rim, cool white, a fifth opaque at most, under
  // the bloom), so seen from behind its middle is clear and never covers her; it holds while she is fast and not braking (frame: collarK).
  buildCollar() {
    const T = window.THREE, { uv, uniform, vec3, float, abs, pow, clamp, smoothstep } = window.TSL;
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false });
    m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true;
    const uA = uniform(0), facing = this.onPath(m, true), t = float(1).sub(uv().y); // (0 at its lip, 1 at its open back)
    const edge = pow(clamp(float(1).sub(abs(facing.z)), 0, 1), 1.6), along = smoothstep(0, 0.2, t).mul(smoothstep(1, 0.45, t));
    const a = clamp(edge.mul(along).mul(uA), 0, 0.25);
    m.colorNode = Light.whiteNode().mul(vec3(0.91, 0.94, 1.0)).mul(a); m.opacityNode = a; // (#E8F0FF)
    m.userData.u = { uA };
    const g = new T.CylinderGeometry(0.12, 0.78, 0.95, 40, 4, true); g.translate(0, -0.475, 0); g.rotateX(Math.PI / 2); // (a 35° half-angle, 0.95 m long, 0.78 m round at the back)
    this.collar = new T.Mesh(g, m); this.collar.visible = false; this.collar.frustumCulled = false; this.collar.renderOrder = 19; this.collarK = 0; this.lastSp = 0; this.accel = 0;
    this.group.add(this.collar);
  },

  // Rush effects → Clean: the ground's wake as three razor lines skimming the tarmac back from her heels along the way she came (two splaying
  // out, a short one between), each tapering to nothing two and a half to three and a half metres behind her; never within a few metres of
  // the lens, and gone as she slows through 20 m/s. Each is a strip turned to face the camera, so it reads thin from any side.
  buildWakeLines() {
    const T = window.THREE, { Fn, uniform, attribute, vec3, float, int, floor, clamp, mix, min, abs, pow, normalize, cross, length, smoothstep, positionGeometry, positionWorld, cameraPosition } = window.TSL, A = this.airU;
    const N = 18, pos = [], aw = [], idx = [];
    for (const [x0, x1, len] of [[0.13, 0.64, 1], [-0.13, -0.64, 1], [0, 0, 0.55]]) { // (out from her heels to so far to the side; its length, of the whole)
      const b = pos.length / 3;
      for (let i = 0; i <= N; i++) { const u = i / N; for (const s of [-1, 1]) { pos.push(x0 + (x1 - x0) * Math.pow(u, 0.85), 0.035, -u * len); aw.push(s, u); } }
      for (let i = 0; i < N; i++) { const a = b + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('aW', new T.Float32BufferAttribute(aw, 2)); geo.setIndex(idx);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false });
    m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true;
    const uA = uniform(0), uLen = uniform(3), w = attribute('aW', 'vec2'), u = w.y;
    const g = positionGeometry.mul(vec3(1, 1, uLen)), d = g.z.negate().add(0.12), f = clamp(d.div(PATH_STEP), 0, PATH_N - 1.001), i = int(floor(f)), k = f.sub(floor(f)); // (laid on the way she came, as onPath)
    const tn = normalize(mix(A.t.element(i), A.t.element(i.add(1)), k)), side = vec3(tn.z, 0, tn.x.negate());
    const base = mix(A.p.element(i), A.p.element(i.add(1)), k).sub(tn.mul(min(d, 0))).add(side.mul(g.x)).add(vec3(0, g.y, 0));
    const hw = float(0.013).mul(pow(float(1).sub(u), 0.7)).add(0.002); // (half its width: a few pixels at her heels, a hair at its end)
    m.positionNode = Fn(() => base.add(normalize(cross(tn, base.sub(cameraPosition))).mul(hw.mul(w.x))))();
    const core = clamp(float(1).sub(abs(w.x)), 0, 1).mul(1.6).min(1), fade = pow(float(1).sub(u), 1.3).mul(smoothstep(0, 0.05, u));
    const lens = smoothstep(2.2, 4.6, length(positionWorld.sub(cameraPosition))); // (Clean's keep-out round the lens)
    const a = clamp(core.mul(fade).mul(lens).mul(uA), 0, 0.45);
    m.colorNode = Light.whiteNode().mul(0.9).mul(a); m.opacityNode = a;
    m.userData.u = { uA, uLen };
    this.wakeLines = new T.Mesh(geo, m); this.wakeLines.visible = false; this.wakeLines.frustumCulled = false; this.wakeLines.renderOrder = 16; this.wakeK = 0;
    this.group.add(this.wakeLines);
  },

  // Layer 2: Swept volumetric ground-shear V-wake skimming the tarmac behind Vee's feet.
  buildGroundWake() {
    const T = window.THREE, S = window.TSL;
    const { uv, uniform, vec3, float, exp, pow, clamp, mix, smoothstep, mx_noise_float, length, positionWorld, cameraPosition } = S;

    // Build twin V-chevron curved wake wings in local space (+Z forward, -Z backward trailing 4.4 m)
    const segZ = 18, segV = 5;
    const pos = [], uvs = [], idx = [];
    for (let side = 0; side < 2; side++) {
      const sg = side === 0 ? -1 : 1;
      const baseV = pos.length / 3;
      for (let iz = 0; iz <= segZ; iz++) {
        const u = iz / segZ; // 0 = near Vee's feet, 1 = 4.5 m behind
        const z = 0.18 - u * 4.55;
        // Starts cleanly outside her leg corridor (0.44 m) so her stilettos & black trousers read razor-sharp in the center!
        const spread = 0.44 + Math.pow(u, 0.85) * 1.95;
        const crestH = (0.08 + 0.38 * Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.65)) * (1 - 0.38 * u);
        for (let iv = 0; iv <= segV; iv++) {
          const v = iv / segV; // 0 = tarmac grip edge, 1 = swept upper shock crest
          const x = sg * (spread + v * (0.24 + 0.48 * u));
          const y = 0.015 + Math.pow(v, 1.15) * crestH;
          pos.push(x, y, z);
          uvs.push(u, v);
        }
      }
      const stride = segV + 1;
      for (let iz = 0; iz < segZ; iz++) {
        for (let iv = 0; iv < segV; iv++) {
          const a = baseV + iz * stride + iv;
          const b = a + stride;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);

    const m = new T.MeshBasicNodeMaterial({
      transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false,
    });
    m.blending = T.CustomBlending;
    m.blendSrc = T.OneFactor;
    m.blendDst = T.OneMinusSrcAlphaFactor;
    m.premultipliedAlpha = true;

    this.onPath(m, false);
    const uA = uniform(0), uPhase = uniform(0), uGold = uniform(0), uOver = uniform(0);
    const u = uv().x, v = uv().y;
    const n1 = mx_noise_float(vec3(u.mul(4.5).sub(uPhase.mul(4.2)), v.mul(3.0), float(1.7))).mul(0.5).add(0.5);
    const n2 = mx_noise_float(vec3(u.mul(11.0).sub(uPhase.mul(8.5)), v.mul(6.5), float(7.3))).mul(0.5).add(0.5);
    const turb = n1.mul(0.6).add(n2.mul(0.4));

    const envU = smoothstep(0.0, 0.08, u).mul(smoothstep(1.0, 0.22, u));
    const envV = smoothstep(0.0, 0.14, v).mul(smoothstep(1.0, 0.84, v));
    const uCrest = uniform(1), uNear = uniform(0); // (Clean: the crests a fifth as bright, and none of it within a few metres of the lens)
    const crest = exp(v.sub(0.76).div(0.11).pow(2).negate()).mul(smoothstep(0.92, 0.05, u)).mul(mix(0.45, 1.0, turb)).mul(uCrest);
    const skirt = smoothstep(0.34, 0.84, turb).mul(envU).mul(envV);

    const iceCol = vec3(0.66, 0.90, 1.0), goldCol = vec3(1.0, 0.78, 0.36);
    const tint = mix(iceCol, goldCol, uGold);
    const darkBody = vec3(0.02, 0.025, 0.04).mul(skirt).mul(float(1).sub(v.mul(0.55))).mul(0.78);
    const hotEdge = mix(tint, vec3(1, 1, 1), 0.45).mul(crest.mul(1.02).add(skirt.mul(0.28))).mul(float(1).add(uOver.mul(0.32)));

    const lens = mix(float(1), smoothstep(2.2, 4.6, length(positionWorld.sub(cameraPosition))), uNear);
    const cov = clamp(skirt.mul(0.62).add(crest.mul(0.68)).mul(uA).mul(lens), 0, 0.76);
    m.colorNode = Light.whiteNode().mul(darkBody.add(hotEdge).mul(uA).mul(lens));
    m.opacityNode = cov;
    m.userData.u = { uA, uPhase, uGold, uOver, uCrest, uNear };

    this.wakeMesh = new T.Mesh(geo, m);
    this.wakeMesh.visible = false;
    this.wakeMesh.frustumCulled = false;
    this.wakeMesh.renderOrder = 16;
    this.group.add(this.wakeMesh);
  },

  // Layer 3: true object motion blur on her legs alone (2026-12-03, the user: from the side "her legs look a little funny... blur her legs
  // in motion, not world motion blur but object based"). The shutter stays open for a few hundredths of a second: each pixel looks back along
  // the arc each leg swung through (relative to her hips, so it is the stride that blurs, never the run), and averages what it saw. Only
  // pixels that are trousers or boot (a matte of those meshes, drawn in a small pass of its own) are ever moved; anything nearer than the leg,
  // her hands, katana or torso, stays as drawn. Called by js/webgpu/screen.js on the finished picture.
  legSetup(R) {
    const T = window.THREE, TSL = window.TSL, { uniform, uniformArray, pass, vec4, vec3, float, positionWorld, positionView, smoothstep, dot, length, clamp } = TSL;
    const V3 = () => new T.Vector3(), V4 = () => new T.Vector4();
    const U = this.legU = {
      on: uniform(0), box: uniform(new T.Vector4(0, 0, 0, 0)), aspect: uniform(1.7), reach: uniform(0.1), near: uniform(0.1), far: uniform(1200), gain: uniform(1), res: uniform(720), tick: uniform(0),
      pose: uniformArray(Array.from({ length: LEG_POSES * 4 }, V4), 'vec4'), // (leg, pose: hip and knee, then ankle and toe; up the screen, in screen heights)
      j: uniformArray(Array.from({ length: 8 }, V3), 'vec3'), // (each leg's hip, knee, ankle, toe in the world, now: which leg a pixel of cloth is on)
    };
    const m = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, fog: false });
    const seg = (a, b) => { const ab = b.sub(a), pa = positionWorld.sub(a); return length(pa.sub(ab.mul(clamp(dot(pa, ab).div(dot(ab, ab).max(1e-6)), 0, 1)))); };
    const leg = (o) => seg(U.j.element(o), U.j.element(o + 1)).min(seg(U.j.element(o + 1), U.j.element(o + 2))).min(seg(U.j.element(o + 2), U.j.element(o + 3)));
    const dR = leg(0).toVar(), dL = leg(4).toVar();
    m.colorNode = vec4(vec3(smoothstep(0.03, 0, dR.sub(dL)), smoothstep(0.03, 0, dL.sub(dR)), positionView.z.negate()), float(1)); // (right leg, left leg, how far off)
    const layers = new T.Layers(); layers.set(LEG_LAYER);
    const P = this.legPass = pass(R.scene, R.camera, { samples: 0 }); P.setLayers(layers); P.overrideMaterial = m; P.transparent = false;
    P.getTextureNode(); P.renderTarget.texture.minFilter = P.renderTarget.texture.magFilter = T.NearestFilter;
    const ub = P.updateBefore.bind(P); // (drawn only while her legs blur; off, nothing reads it)
    P.updateBefore = (f) => { if (!this.legLive && !this.legWarm) return undefined; if (this.legWarm) this.legWarm--; const bg = R.scene.background; R.scene.background = null; try { return ub(f); } finally { R.scene.background = bg; } };
  },

  // p: up the screen, 0 to 1; col: the picture there; at(p): the picture anywhere; depth: the scene's depth texture
  legBlur(p, col, pic, depth) {
    const TSL = window.TSL, U = this.legU, matte = this.legPass.getTextureNode();
    const { Fn, If, Loop, vec2, vec3, float, int, dot, length, normalize, fract, floor, clamp, mix, max, min, smoothstep, select, perspectiveDepthToViewZ } = TSL;
    const uvOf = (q) => vec2(q.x.div(U.aspect), q.y.oneMinus()); // (q: in screen heights)
    const at = (q) => pic.sample(uvOf(q)).level(0).rgb, mat = (q) => matte.sample(uvOf(q)).level(0);
    const far = (q) => perspectiveDepthToViewZ(depth.sample(uvOf(q)).level(0).r, U.near, U.far).negate();
    // where the point of the leg that was at q then is now, weighed over its three bones by how near each is
    const bone = (q, a, b, a0, b0, acc) => {
      const ab = b.sub(a), h = clamp(dot(q.sub(a), ab).div(dot(ab, ab).max(1e-7)), 0, 1), o = q.sub(a.add(ab.mul(h))), ab0 = b0.sub(a0);
      const r = normalize(vec2(dot(ab, ab0).add(1e-5), ab.x.mul(ab0.y).sub(ab.y.mul(ab0.x)))), d2 = dot(o, o), w = float(1).div(d2.add(2e-5).pow(2));
      const to = a0.add(ab0.mul(h)).add(vec2(o.x.mul(r.x).sub(o.y.mul(r.y)), o.x.mul(r.y).add(o.y.mul(r.x))));
      acc.xy.addAssign(to.mul(w)); acc.z.addAssign(w); acc.w.assign(min(acc.w, d2));
    };
    return Fn(() => {
      const out = vec3(col).toVar(), q = vec2(p.x.mul(U.aspect), p.y).toVar();
      const inside = U.on.greaterThan(0).and(q.x.greaterThan(U.box.x)).and(q.y.greaterThan(U.box.y)).and(q.x.lessThan(U.box.z)).and(q.y.lessThan(U.box.w));
      If(inside, () => {
        const m0 = mat(q).toVar(), z0 = far(q).toVar(), mine = max(m0.x, m0.y).greaterThan(0.5).and(m0.z.lessThan(z0.add(0.05))).toVar();
        // (and the thread of pixels round it that its smoothed edge and lit rim spill onto: left as drawn they stood as a hard wire outline round a soft leg)
        If(mine.not(), () => { for (const [x, y] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [2.4, 2.4], [-2.4, 2.4], [2.4, -2.4], [-2.4, -2.4]]) { const b = q.add(vec2(x, y).div(U.res)).toVar(), mb = mat(b).toVar(); If(mine.not().and(max(mb.x, mb.y).greaterThan(0.5)).and(mb.z.lessThan(far(b).add(0.05))).and(z0.greaterThan(mb.z.sub(0.02))), () => { m0.assign(mb); mine.assign(true); }); } });
        const jit = fract(fract(dot(floor(q.mul(U.res)).add(U.tick), vec2(0.06711056, 0.00583715))).mul(52.9829189)).toVar();
        // what is behind the leg: the picture to either side of it, past the light its rim throws, the nearest most
        const bg = vec3(col).toVar();
        If(mine, () => {
          const sum = vec3(0).toVar(), n = float(0).toVar(), clear = (b) => { const mb = mat(b); return max(mb.x, mb.y).lessThan(0.1); };
          Loop({ start: int(0), end: int(9), type: 'int', condition: '<' }, ({ i }) => {
            const d = U.reach.mul(float(i).add(jit).mul(0.22).add(0.12)).toVar(), w = float(1).div(float(i).add(jit).add(1.5).pow(2)).toVar();
            for (const s of [-1, 1]) { const b = q.add(vec2(d.mul(s), 0)).toVar(); If(clear(b).and(clear(b.sub(vec2(U.reach.mul(0.1 * s), 0)))).and(far(b).greaterThan(m0.z.add(0.12))), () => { sum.addAssign(at(b).mul(w)); n.addAssign(w); }); }
          });
          If(n.greaterThan(0), () => { bg.assign(sum.div(n)); });
        });
        const acc = vec3(0).toVar(), hit = float(0).toVar(), wt = float(0).toVar();
        Loop({ start: int(0), end: int(LEG_TAPS), type: 'int', condition: '<' }, ({ i }) => {
          const t = min(float(i).add(jit).div(LEG_TAPS), 1).toVar(), ft = t.mul(LEG_POSES - 1), k = min(int(floor(ft)), int(LEG_POSES - 2)).toVar(), f = ft.sub(float(k)).toVar(); // (t: 0 the shutter's opening, 1 now)
          const c = vec3(0).toVar(), on = float(0).toVar(), best = float(1e6).toVar(), dMin = float(1e6).toVar();
          for (let l = 0; l < 2; l++) {
            const o = l * LEG_POSES * 2, E = (n) => U.pose.element(n), kk = k.mul(2).add(o);
            const A = mix(E(kk), E(kk.add(2)), f).toVar(), B = mix(E(kk.add(1)), E(kk.add(3)), f).toVar(), A0 = E(int(o + LEG_POSES * 2 - 2)), B0 = E(int(o + LEG_POSES * 2 - 1));
            const a = TSL.vec4(0, 0, 0, 1e6).toVar();
            bone(q, A.xy, A.zw, A0.xy, A0.zw, a); bone(q, A.zw, B.xy, A0.zw, B0.xy, a); bone(q, B.xy, B.zw, B0.xy, B0.zw, a);
            dMin.assign(min(dMin, a.w));
            If(a.w.lessThan(U.reach.mul(U.reach)), () => {
              const to = a.xy.div(a.z).toVar(), mt = mat(to).toVar();
              // (cloth of this leg, not hidden behind anything there; nearer than the other leg's; and nothing of hers nearer still over it here)
              If((l ? mt.y : mt.x).greaterThan(0.5).and(mt.z.lessThan(best)).and(mt.z.lessThan(far(to).add(0.05))), () => { best.assign(mt.z); If(mine.or(z0.greaterThan(mt.z.sub(0.02))), () => {
                // (the lit rim is two pixels wide: caught by one look in thirty it came out as hatching, so it dims the farther the leg has moved)
                const x = at(to).toVar(), lum = dot(x, vec3(0.2126, 0.7152, 0.0722)), cap = mix(float(1), float(0.1), smoothstep(0.004, 0.03, length(to.sub(q))));
                c.assign(x.mul(min(cap.div(lum.max(1e-4)), 1))); on.assign(1); }); });
            });
          }
          If(mine.and(dMin.greaterThan(U.reach.mul(U.reach))), () => { c.assign(col); on.assign(1); }); // (cloth past the bones' reach stays where it is)
          const w = mix(float(0.3), float(1.7), t.mul(t)).mul(smoothstep(-0.02, 0.2, t));
          acc.addAssign(c.mul(w)); hit.addAssign(on.mul(w)); wt.addAssign(w);
        });
        const hip = (o) => length(q.sub(U.pose.element(o + LEG_POSES * 2 - 2).xy)), root = min(hip(0), hip(LEG_POSES * 2)); // (her hips are her body, not her legs: sharp)
        out.assign(mix(col, mix(bg, acc.div(hit.max(1e-4)), hit.div(wt).oneMinus().max(0).pow(LEG_BODY).oneMinus()), smoothstep(0.7, 1.6, root.div(U.reach)).mul(U.gain)));
      });
      return out;
    })();
  },

  // Layer 4: 4 continuous curved world-space GPU slipstream ribbons (blade tip/hand, shoulders, hip core).
  buildRibbons() {
    const T = window.THREE, S = window.TSL;
    const { attribute, uniform, vec3, float, exp, clamp, mix, smoothstep, mx_noise_float } = S;

    const vertsPerRibbon = RIBBON_SEGS * 2;
    const totalVerts = RIBBON_COUNT * vertsPerRibbon;
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(totalVerts * 3);
    const uvAttr = new Float32Array(totalVerts * 3); // x: u (0 tail -> 1 head), y: v (0..1 across), z: intensity
    const idx = [];
    for (let r = 0; r < RIBBON_COUNT; r++) {
      const base = r * vertsPerRibbon;
      for (let i = 0; i < RIBBON_SEGS - 1; i++) {
        const o = base + i * 2;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('aMeta', new T.BufferAttribute(uvAttr, 3).setUsage(T.DynamicDrawUsage));
    geo.setIndex(idx);

    const m = new T.MeshBasicNodeMaterial({
      transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false,
    });
    m.blending = T.CustomBlending;
    m.blendSrc = T.OneFactor;
    m.blendDst = T.OneMinusSrcAlphaFactor;
    m.premultipliedAlpha = true;

    const uGold = uniform(0), uPhase = uniform(0);
    const meta = attribute('aMeta', 'vec3');
    const u = meta.x, v = meta.y, k = meta.z;
    const across = v.sub(0.5).mul(2); // -1..1
    const core = exp(across.mul(across).mul(-9.5));
    const sheath = exp(across.mul(across).mul(-2.8));
    const n = mx_noise_float(vec3(u.mul(12.0).sub(uPhase.mul(6.5)), v.mul(2.5), float(3.1))).mul(0.5).add(0.5);
    const wisp = smoothstep(0.28, 0.85, n);
    const lengthFade = smoothstep(0.0, 0.25, u).mul(smoothstep(1.0, 0.92, u));
    const body = clamp(sheath.mul(0.42).add(core.mul(0.78)).mul(mix(float(0.38), float(1.05), wisp)).mul(lengthFade), 0, 0.82);

    const tint = mix(vec3(0.64, 0.90, 1.0), vec3(1.0, 0.78, 0.36), uGold);
    const inkFringe = vec3(0.02, 0.03, 0.055).mul(sheath).mul(float(1).sub(core)).mul(lengthFade).mul(0.65);
    const hot = mix(tint, vec3(1, 1, 1), core.mul(0.62)).mul(core.mul(1.08).add(sheath.mul(0.32))).mul(mix(float(0.5), float(1.0), wisp)).mul(lengthFade);

    m.colorNode = Light.whiteNode().mul(inkFringe.add(hot).mul(k));
    m.opacityNode = clamp(body.mul(k), 0, 0.75);
    m.userData.u = { uGold, uPhase };

    this.ribbonMesh = new T.Mesh(geo, m);
    this.ribbonMesh.frustumCulled = false;
    this.ribbonMesh.visible = false;
    this.ribbonMesh.renderOrder = 20;
    this.group.add(this.ribbonMesh);

    // Razor-fine wind-sheared slipstream filaments (never thick blinding laser beams!)
    this.ribbons = Array.from({ length: RIBBON_COUNT }, (_, i) => ({
      pts: [],
      width: i === 0 ? 0.036 : i === 3 ? 0.020 : 0.026,
      boost: i === 0 ? 1.05 : 0.78,
    }));
  },

  // Speed lines in the world (Try options → Speed lines → World, 2026-12-05; the user: "the speed lines are still poorly executed... they
  // tilt alongside Vee when am turning her"). Each is a point of still air ahead of her and round her line, drawn as the streak a moving
  // camera's shutter makes of it: from where it is to where it was, a twentieth of a second of her travel on. Pinned in the world, they come
  // at her and pass the props round her with their real parallax; nothing about them is on the screen, so there is no vanishing point to
  // jump and nothing rolls with her or the camera. Faster, there are more of them and each is longer, with no ceiling, as her speed has none.
  buildAir() {
    this.air = this.lineSet(AIR_N, 22); this.airAt = 0; this.airOwe = 0;
    this.fanW = this.lineSet(FAN_N, 21, true); this.fanAt = 0; this.fanOwe = 0; this.gusts = []; this.gustT = 0; this.camP = null; this.camV = null;
  },
  // streaks of still air, each pinned where it was put: an instanced quad from a (aA.xyz) along d (aD.xyz), born at aA.w, living aD.w seconds;
  // perLine: each its own width in pixels and brightness (aE)
  lineSet(N, order, perLine = false) {
    const T = window.THREE, { attribute, uniform, vec3, float, Fn, clamp, max, abs, dot, mix, exp, normalize, cross, length, smoothstep, cameraPosition, positionGeometry } = window.TSL;
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).translate(0.5, 0, 0); // (x 0 to 1 along it, y -0.5 to 0.5 across)
    g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = N;
    const A = new Float32Array(N * 4), D = new Float32Array(N * 4); for (let i = 0; i < N; i++) A[i * 4 + 3] = -99;
    g.setAttribute('aA', new T.InstancedBufferAttribute(A, 4).setUsage(T.DynamicDrawUsage)); // (where it is; when it was put there)
    g.setAttribute('aD', new T.InstancedBufferAttribute(D, 4).setUsage(T.DynamicDrawUsage)); // (the travel it is the blur of, in metres; how long it lives)
    if (perLine) g.setAttribute('aE', new T.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(T.DynamicDrawUsage));
    const U = { t: uniform(0), px: uniform(0.001), her: uniform(new T.Vector3()), k: uniform(0), gold: uniform(0), cl: uniform(0), torso: uniform(new T.Vector3()) }; // (cl: Rush effects → Clean's keep-outs, World's lines only)
    const a = attribute('aA', 'vec4'), d = attribute('aD', 'vec4'), e = perLine ? attribute('aE', 'vec2') : null, age = U.t.sub(a.w), u = positionGeometry.x, across = positionGeometry.y.mul(2);
    const P = a.xyz.add(d.xyz.mul(u)), away = length(P.sub(cameraPosition)), side = normalize(cross(d.xyz, P.sub(cameraPosition)).add(vec3(0, 1e-5, 0)));
    const width = max(float(0.011), away.mul(U.px).mul(perLine ? e.x : 1.25)); // (never thinner than a pixel and a bit: a thinner one only shimmers)
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false });
    m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true;
    m.positionNode = Fn(() => P.add(side.mul(width.mul(across).mul(0.5))))();
    const life = clamp(age.div(0.05), 0, 1).mul(smoothstep(d.w, d.w.mul(0.65), age)).mul(age.greaterThanEqual(0).select(1, 0));
    const her = length(P.xz.sub(U.her.xz)), clear = smoothstep(0.55, 1.05, her).max(smoothstep(U.her.y.add(2.1), U.her.y.add(2.6), P.y)); // (never over her)
    // (Clean: gone within 2.5 m of the lens, where a hard turn swung the near ones into wide slats; and none across her chest and head: where the
    // line is, carried along the line of sight to her depth, kept 0.8 m off a short upright from her chest to her head)
    const near = mix(smoothstep(1.4, 3.2, away), smoothstep(2.5, 4.2, away), U.cl); // (gone before one runs through the lens: a metre-long streak there fills the frame)
    const toP = P.sub(cameraPosition), h = U.torso.sub(cameraPosition), qv = toP.mul(dot(h, h).div(max(dot(toP, h), 1e-3))).sub(h), qy = max(abs(qv.y).sub(0.32), 0);
    const keep = mix(float(1), smoothstep(0.55, 0.9, length(vec3(qv.x, qy, qv.z))), U.cl);
    const along = exp(u.mul(u).mul(-2.2)), core = exp(across.mul(across).mul(-3.2)); // (sharp where the air is now, thinning back to where it was)
    const k = life.mul(clear).mul(near).mul(keep).mul(along).mul(core).mul(U.k).mul(perLine ? e.y : 1).toVar();
    m.colorNode = Light.whiteNode().mul(mix(vec3(1.25, 1.3, 1.35), vec3(1.4, 1.15, 0.7), U.gold)).mul(k);
    m.opacityNode = k.mul(0.6);
    const mesh = new T.Mesh(g, m); mesh.U = U; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = order; this.group.add(mesh);
    return mesh;
  },
  // Vee's rush, Speed lines → Shipped: the lines the screen's fan drew (js/webgpu/screen.js, which leaves them to this while she rushes), as air
  // the camera runs through. A fan painted on the screen stays where it is when the camera turns while the world sweeps across the frame
  // (the user, 2026-12-05: "Speed lines are still turning alongside the camera"). These are streaks pinned in the world in a sleeve round the
  // camera's own line of travel, laid along it, placed to come into the frame's outer band, its sides and corners (as the fan's were), in loose
  // gusts: they stream past at the camera's speed and sweep across the frame when it turns. kIn: the fan's own strength (render.js uSpeed: the
  // run's say, motionFx, and the fan's step back on side views).
  camLines(R, P, kIn, gold) {
    const M = this.fanW; if (!M) return;
    const U = M.U, now = Time.real, dt = Math.min(0.05, Math.max(0, now - (this.fanT ?? now))), cam = R.camera, c = cam.position; this.fanT = now;
    // the camera's own velocity, eased over a tenth of a second: what the air does on the screen is the camera's doing, not her heading's
    if (!this.camP) { this.camP = c.clone(); this.camV = c.clone().set(0, 0, 0); }
    else if (dt > 0) { const vx = (c.x - this.camP.x) / dt, vy = (c.y - this.camP.y) / dt, vz = (c.z - this.camP.z) / dt, e = 1 - Math.exp(-dt / 0.1); if (Math.hypot(vx, vy, vz) > 90) this.camV.set(0, 0, 0); else this.camV.set(this.camV.x + (vx - this.camV.x) * e, this.camV.y + (vy - this.camV.y) * e, this.camV.z + (vz - this.camV.z) * e); this.camP.copy(c); }
    const v = this.camV.length(), want = kIn > 0.02 && v > 8;
    const g = M.geometry, A = g.attributes.aA, D = g.attributes.aD, E = g.attributes.aE;
    if (!want && !M.visible) return;
    if (want) {
      const ux = this.camV.x / v, uy = Math.max(-0.3, Math.min(0.3, this.camV.y / v)), uz = this.camV.z / v, hl = Math.hypot(ux, uz) || 1, sx = uz / hl, sz = -ux / hl; // (side: level, across the travel)
      const tanV = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1), asp = cam.aspect, kk = Math.min(1, kIn);
      // the gusts: a few loose groups at a time, each a fifth of a second or so of lines at much the same place round the frame
      this.gustT -= dt;
      if (this.gustT <= 0) { this.gustT = (0.05 + Math.random() * 0.12) / (0.4 + kk); const sideA = Math.random() < 0.85; this.gusts.push({ th: sideA ? (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() * 2 - 1) * 0.7 : Math.random() * Math.PI * 2, end: now + 0.12 + Math.random() * 0.2 }); }
      for (let i = this.gusts.length - 1; i >= 0; i--) if (this.gusts[i].end < now) this.gusts.splice(i, 1);
      this.fanOwe += dt * 95 * kk;
      for (; this.fanOwe >= 1; this.fanOwe--) {
        const G = this.gusts.length && Math.random() < 0.8 ? this.gusts[(Math.random() * this.gusts.length) | 0] : null;
        const th = G ? G.th + (Math.random() + Math.random() - 1) * 0.16 : (Math.random() < 0.6 ? (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() * 2 - 1) * 0.8 : Math.random() * Math.PI * 2);
        const ct = Math.cos(th), st = Math.sin(th), edge = Math.min(asp / Math.max(1e-3, Math.abs(ct)), 1 / Math.max(1e-3, Math.abs(st))); // (how far the frame reaches that way, in half-heights)
        const rho = Math.max(0.62, edge * (0.68 + Math.random() * 0.3)), d = 4.5 + Math.pow(Math.random(), 0.7) * (3 + v * 0.3), r = rho * tanV * d, L = d * (0.25 + Math.random() * 0.4);
        const x = c.x + ux * d + sx * ct * r, z = c.z + uz * d + sz * ct * r, gy = World.groundAt(x, z, c.y); let y = c.y + uy * d + st * r;
        if (y < gy + 0.12) y = gy + 0.12 + Math.random() * 0.3; // (skimming the floor, never under it)
        const i = this.fanAt = (this.fanAt + 1) % FAN_N;
        A.array.set([x, y, z, now], i * 4); D.array.set([ux * L, uy * L, uz * L, d / v + 0.04], i * 4); E.array.set([1 + Math.random() * 1.6, 0.4 + Math.random() * 0.6], i * 2);
      }
      A.needsUpdate = D.needsUpdate = E.needsUpdate = true;
    }
    U.t.value = now; U.her.value.set(P.x, P.y, P.z); U.gold.value = gold; U.k.value = want ? 0.95 * Math.min(1, kIn * 1.25) : 0;
    U.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, R.renderer.domElement.height || 720);
    M.visible = want; if (!want) { for (let i = 0; i < FAN_N; i++) A.array[i * 4 + 3] = -99; A.needsUpdate = true; this.gusts.length = 0; }
  },
  clean() { return typeof Variant !== 'undefined' && Variant.is('rushFx', 'clean'); }, // (Try options → Rush effects → Clean)
  // while Vee rushes, her speed lines are air in the world (camLines; airLines with World), never the screen's fan
  ownsLines(P) { return this.ready && !!P && P.hero === 'vee' && (P.rush || P.sprint || P.state === 'launch') && Math.hypot(P.vx, P.vz) > 11; },
  airLines(R, P, sp, ux, uz, k, mfx, gold) {
    const M = this.air, U = M.U, now = Time.real, dt = Math.min(0.05, now - (this.airT ?? now)); this.airT = now;
    const want = typeof Variant !== 'undefined' && Variant.is('speedLines', 'world') && mfx > 0 && k > 0.02;
    if (!want && !M.visible) return;
    const g = M.geometry, A = g.attributes.aA, D = g.attributes.aD, cam = R.camera, s = P.scale || 1;
    if (want) {
      // more of them the faster, and from farther ahead: spawned where she will be in up to half a second, in a sleeve round her line
      this.airOwe += dt * 6.5 * sp * Math.max(0, sp - 11) / 10 * k;
      const L = sp * AIR_T, gy = P.y;
      for (; this.airOwe >= 1; this.airOwe--) {
        const i = this.airAt = (this.airAt + 1) % AIR_N, ahead = 2 + Math.random() * (2 + sp * 0.35), th = Math.random() * Math.PI * 2, r = (1.0 + Math.pow(Math.random(), 0.8) * 2.6) * s;
        const ox = -uz * Math.cos(th) * r, oy = Math.max(0.08, 1.0 * s + Math.sin(th) * r * 0.5), oz = ux * Math.cos(th) * r;
        A.array.set([P.x + ux * ahead + ox, gy + oy, P.z + uz * ahead + oz, now], i * 4);
        D.array.set([ux * L * (0.6 + 0.8 * Math.random()), 0, uz * L * (0.6 + 0.8 * Math.random()), (ahead + 4) / sp + 0.12], i * 4);
      }
      A.needsUpdate = D.needsUpdate = true;
    }
    U.t.value = now; U.her.value.set(P.x, P.y, P.z); U.gold.value = gold; U.k.value = want ? Math.min(1.6, 0.55 + 0.9 * k) * Math.min(1, mfx) : 0;
    U.cl.value = SpeedFX.clean() ? 1 : 0; U.torso.value.set(P.x, P.y + 1.3 * s, P.z); // (Clean: the keep-outs round the lens and round her chest and head)
    U.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, R.renderer.domElement.height || 720);
    M.visible = want; if (!want) { for (let i = 0; i < AIR_N; i++) A.array[i * 4 + 3] = -99; A.needsUpdate = true; }
  },

  // Layer 5: Pooled expanding 3D volumetric Mach shock discs perpendicular to velocity.
  buildShockPool() {
    const T = window.THREE, S = window.TSL;
    const { uv, uniform, vec3, float, atan, length, exp, clamp, mix, smoothstep, mx_noise_float } = S;
    this.shockGeo = new T.PlaneGeometry(2, 2);

    const makeShockMat = () => {
      const m = new T.MeshBasicNodeMaterial({
        transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false,
      });
      m.blending = T.CustomBlending;
      m.blendSrc = T.OneFactor;
      m.blendDst = T.OneMinusSrcAlphaFactor;
      m.premultipliedAlpha = true;

      const uR = uniform(0.15), uW = uniform(0.022), uA = uniform(0), uGold = uniform(0), uSeed = uniform(0);
      const q = uv().mul(2).sub(1), r = length(q), ang = atan(q.y, q.x);
      // Seamless cylindrical angular break-up: reads as shredded sonic vapor arcs, NEVER a solid cartoon O-ring hula-hoop!
      const nA = mx_noise_float(vec3(q.x.mul(3.4), q.y.mul(3.4), uSeed)).mul(0.5).add(0.5);
      const nB = mx_noise_float(vec3(q.x.mul(7.8), q.y.mul(7.8), uSeed.add(5.3))).mul(0.5).add(0.5);
      const shred = smoothstep(0.28, 0.78, nA.mul(0.68).add(nB.mul(0.32)));
      const d = r.sub(uR);
      const core = exp(d.div(uW.mul(0.55)).pow(2).negate()).mul(mix(0.22, 1.0, shred));
      const halo = exp(d.div(uW.mul(2.8)).pow(2).negate()).mul(shred);
      const clip = float(1).sub(smoothstep(0.90, 1.0, r));

      const tint = mix(vec3(0.68, 0.92, 1.0), vec3(1.0, 0.78, 0.36), uGold);
      const ink = vec3(0.025, 0.038, 0.065).mul(halo).mul(0.55);
      const hot = mix(tint, vec3(1, 1, 1), core.mul(0.68)).mul(core.mul(1.22).add(halo.mul(0.42)));

      m.colorNode = Light.whiteNode().mul(ink.add(hot).mul(clip).mul(uA));
      m.opacityNode = clamp(core.mul(0.76).add(halo.mul(0.38)).mul(clip).mul(uA), 0, 0.78);
      m.userData.u = { uR, uW, uA, uGold, uSeed };
      void ang;
      return m;
    };

    for (let i = 0; i < SHOCK_POOL; i++) {
      const mesh = new T.Mesh(this.shockGeo, makeShockMat());
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 21;
      this.group.add(mesh);
      this.shocks.push({ mesh, busy: false });
    }
  },

  shock(x, y, z, dx, dy, dz, radius = 2.0, { warm = false, life = 0.24, delay = 0 } = {}) {
    if (!this.ready || !(Settings.get('motionFx') > 0)) return;
    const slot = this.shocks.find((s) => !s.busy) || this.shocks[0];
    slot.busy = true;
    const T = window.THREE;
    const dir = new T.Vector3(dx, dy, dz);
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); else dir.normalize();
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
    slot.mesh.scale.setScalar(radius);
    slot.mesh.visible = delay <= 0;
    const U = slot.mesh.material.userData.u;
    U.uGold.value = warm ? 1 : 0;
    U.uSeed.value = Math.random() * 60;
    U.uA.value = 0;
    this.liveShocks.push({ slot, t0: Time.real + delay, life });
    this.burstEnv = Math.min(1.5, this.burstEnv + 0.55);
  },

  clearRibbons() {
    for (const r of this.ribbons) r.pts.length = 0;
    if (this.ribbonMesh) this.ribbonMesh.visible = false;
  },

  reset() {
    this.clearRibbons();
    this.bodyOff();
    this.lastPos = null;
    this.legOff();
    this.burstEnv = 0;
    this.smoothK = 0;
    this.smoothOv = 0;
    this.smoothCh = 0;
    this.path.length = 0;
    if (this.coneRoot) this.coneRoot.visible = false;
    if (this.wakeMesh) this.wakeMesh.visible = false;
    if (this.collar) { this.collar.visible = false; this.collarK = 0; this.lastSp = 0; this.accel = 0; }
    if (this.wakeLines) { this.wakeLines.visible = false; this.wakeK = 0; }
    for (const M of [this.air, this.fanW]) if (M) { const A = M.geometry.attributes.aA; for (let i = 3; i < A.array.length; i += 4) A.array[i] = -99; A.needsUpdate = true; M.visible = false; }
    this.camP = null; if (this.gusts) this.gusts.length = 0;
    for (const q of this.liveShocks) { q.slot.mesh.visible = false; q.slot.busy = false; }
    this.liveShocks.length = 0;
  },

  warm(on) {
    if (!this.ready) return;
    const setVis = (m, aVal) => {
      if (!m) return;
      m.visible = on;
      if (m.material?.userData?.u?.uA) m.material.userData.u.uA.value = aVal;
    };
    if (this.coneRoot) this.coneRoot.visible = on;
    setVis(this.coneOuter, 0);
    setVis(this.coneInner, 0);
    setVis(this.wakeMesh, 0);
    setVis(this.collar, 0); setVis(this.wakeLines, 0); // (Clean's: their pipelines made now too)
    if (on && this.body) this.body.warm = 2;
    if (on && typeof Player !== 'undefined' && this.legMeshes(Player)) this.legWarm = 2; // (her matte drawn in the next two frames, so its pipelines are made now and not at her first sprint; the warming draw itself skips it)
    if (this.ribbonMesh) this.ribbonMesh.visible = on;
    for (const M of [this.air, this.fanW]) if (M) { M.visible = on; M.U.k.value = 0; } // (their pipelines made now, not at her first rush)
    if (this.shocks[0] && !this.shocks[0].busy) setVis(this.shocks[0].mesh, 0);
  },

  frame(R) {
    if (!this.ready) return;
    const now = typeof Time !== 'undefined' ? Time.real : performance.now() * 0.001;
    const dt = this.lastTime < 0 ? 1 / 60 : Math.min(0.05, Math.max(0, now - this.lastTime));
    this.lastTime = now;

    // Tick pooled 3D Mach shock discs (always runs on real clock so breaks stay crisp even during hitstop)
    for (let i = this.liveShocks.length - 1; i >= 0; i--) {
      const q = this.liveShocks[i];
      const u = (now - q.t0) / q.life;
      if (u < 0) { q.slot.mesh.visible = false; continue; }
      if (u >= 1) {
        q.slot.mesh.visible = false;
        q.slot.busy = false;
        this.liveShocks.splice(i, 1);
        continue;
      }
      q.slot.mesh.visible = true;
      const e = 1 - (1 - u) ** 3;
      const U = q.slot.mesh.material.userData.u;
      U.uR.value = 0.16 + 0.78 * e;
      U.uW.value = 0.026 * (1 - 0.55 * u);
      U.uA.value = (1 - u) ** 1.6;
    }

    const P = typeof Player !== 'undefined' ? Player : null;
    const mfx = typeof Settings !== 'undefined' ? (Settings.get('motionFx') || 0) : 1;
    const active = P && P.hero === 'vee' && P.J && P.onGround && mfx > 0;
    const sp = active ? Math.hypot(P.vx, P.vz) : 0;
    const ovCh = active && typeof VeeMove !== 'undefined' && VeeMove.overCharging(P) ? clamp01(0.3 + 0.7 * (P.rushCharge || 0)) : 0;

    // Smooth procedural speed gates (100% zero at <= 11.4 m/s so approved Walk/Jog/Sprint stay completely untouched!)
    const targetK = active && (P.rush || sp > 12.0 || ovCh > 0.05) ? clamp01((sp - 11.5) / 11.5) : 0;
    const targetOv = active ? clamp01((sp - 20.5) / 15.5) : 0;
    const rate = targetK > this.smoothK ? 11 : 7;
    this.smoothK += (targetK - this.smoothK) * (1 - Math.exp(-rate * dt));
    this.smoothOv += (targetOv - this.smoothOv) * (1 - Math.exp(-6 * dt));
    this.smoothCh += (ovCh - this.smoothCh) * (1 - Math.exp(-10 * dt));
    this.burstEnv *= Math.exp(-5.5 * dt);

    const k = this.smoothK, ov = this.smoothOv, ch = this.smoothCh, clean = SpeedFX.clean();
    const anyFx = active && (k > 0.015 || ch > 0.05);
    // (Clean: the collar while she is past 26 m/s and not braking, cut fast as she brakes; the wake's lines gone by 20 m/s)
    if (dt > 0) { this.accel += ((sp - this.lastSp) / dt - this.accel) * (1 - Math.exp(-dt / 0.06)); this.lastSp = sp; }
    const wantCollar = clean && anyFx && sp > 26 && this.accel > -8 ? clamp01((sp - 26) / 5) : 0, wantWake = clean && anyFx ? clamp01((sp - 20) / 6) : 0;
    this.collarK += (wantCollar - this.collarK) * (1 - Math.exp(-(wantCollar > this.collarK ? 9 : 30) * dt));
    this.wakeK += (wantWake - this.wakeK) * (1 - Math.exp(-(wantWake > this.wakeK ? 9 : 25) * dt));
    if (!(wantCollar > 0) && this.collarK < 0.02) this.collarK = 0;
    if (!(wantWake > 0) && this.wakeK < 0.02) this.wakeK = 0;

    // her own body's effects, at any sprint: the legs' blur, the burst's smear, the echoes (everything below is the rush's air and ground)
    if (active && P.J.hip) this.updateLegBlur(R, P, P.J, P.scale || 1, sp, ov, mfx, dt); else this.legOff();
    this.bodyFx(R, P, mfx, dt);
    if (P && P.hero === 'vee' && P.J) this.airPath(P);
    if (P) this.camLines(R, P, this.ownsLines(P) && !(typeof Variant !== 'undefined' && Variant.is('speedLines', 'world')) ? R.post.uniforms.uSpeed.value : 0, (P.rushBonus || 0) > 0 ? 1 : 0);

    if (!anyFx) {
      this.coneRoot.visible = false;
      this.wakeMesh.visible = false;
      this.collar.visible = false; this.wakeLines.visible = false;
      this.clearRibbons();
      this.lastPos = null;
      if (this.air && this.air.visible) this.airLines(R, P, 0, 0, 1, 0, 0, 0);
      return;
    }

    // Detect teleports/runway loops (> 4.5 m jump in a single frame) so ribbons never smear across the world
    if (this.lastPos && Math.hypot(P.x - this.lastPos[0], P.y - this.lastPos[1], P.z - this.lastPos[2]) > 4.5) {
      this.clearRibbons();
    }
    this.lastPos = [P.x, P.y, P.z];

    const s = P.scale || 1;
    const ux = sp > 0.5 ? P.vx / sp : Math.sin(P.yaw);
    const uz = sp > 0.5 ? P.vz / sp : Math.cos(P.yaw);
    const gold = (P.rushBonus || 0) > 0 ? 1 : 0;
    const J = P.J;

    this.phase += dt * (1.2 + sp * 0.16);

    // 1. Update dual-shell Mach vapor cone & inner bow collar
    const coneVis = !clean && (k > 0.06 || ch > 0.1); // (Clean: the collar below in their place)
    this.coneRoot.visible = coneVis;
    this.collar.visible = this.collarK > 0.01;
    if (this.collar.visible) {
      const chest = J.chest || J.hip, ax = chest.x - P.x, az = chest.z - P.z, hd = this.airU.t.array[0];
      this.collar.material.userData.air.off.value.set(ax * hd.z - az * hd.x, chest.y - P.y + 0.06 * s, ax * hd.x + az * hd.z + 0.12 * s);
      this.collar.material.userData.air.size.value.set(s, s, s * (0.9 + 0.25 * ov));
      this.collar.material.userData.u.uA.value = 0.5 * this.collarK * (0.92 + 0.08 * Math.sin(this.phase * 1.3)) * Math.min(1, mfx);
    }
    if (coneVis) {
      const chest = J.chest || J.hip;
      const ax = chest.x - P.x, az = chest.z - P.z, hd = this.airU.t.array[0], flare = 1 + 0.32 * ov + 0.28 * this.burstEnv - 0.16 * ch;
      for (const m of [this.coneOuter, this.coneInner]) m.material.userData.air.off.value.set(ax * hd.z - az * hd.x, chest.y - P.y + 0.04 * s, ax * hd.x + az * hd.z + 0.24 * s);
      this.coneOuter.material.userData.air.size.value.set(s * flare, s * (0.9 + 0.25 * ov), s * (0.95 + 0.42 * ov + 0.22 * this.burstEnv));
      this.coneInner.material.userData.air.size.value.set(s * (0.92 + 0.2 * ov - 0.12 * ch), s * 0.92, s * (0.95 + 0.3 * ov));

      const oU = this.coneOuter.material.userData.u;
      oU.uA.value = clamp01(k * 0.92 + this.burstEnv * 0.35 + ch * 0.28) * mfx * (clean ? 0.3 : 1); // (Clean: its arc over the chase camera's frame faint)
      oU.uPhase.value = this.phase;
      oU.uOver.value = ov;
      oU.uCharge.value = ch;
      oU.uGold.value = gold;

      const iU = this.coneInner.material.userData.u;
      iU.uA.value = clamp01(k * 0.78 + this.burstEnv * 0.45 + ch * 0.55) * mfx;
      iU.uPhase.value = this.phase * 1.25;
      iU.uOver.value = ov;
      iU.uCharge.value = ch;
      iU.uGold.value = gold;
    }

    // 2. Update ground-shear V-wake gripping the tarmac
    const wakeVis = !clean && k > 0.05; // (Clean: the wake's lines below in its place)
    this.wakeMesh.visible = wakeVis;
    this.wakeLines.visible = this.wakeK > 0.01;
    if (this.wakeLines.visible) { const wU = this.wakeLines.material.userData.u; wU.uA.value = 0.42 * this.wakeK * Math.min(1, mfx); wU.uLen.value = s * (2.6 + 0.9 * ov); }
    if (wakeVis) {
      this.wakeMesh.material.userData.air.size.value.set(s * (0.85 + 0.38 * ov), s * (0.78 + 0.42 * ov) * (clean ? 0.45 : 1), s * (0.85 + 0.52 * ov));
      const wU = this.wakeMesh.material.userData.u;
      wU.uA.value = clamp01(k * 0.95 + this.burstEnv * 0.25) * mfx;
      wU.uPhase.value = this.phase;
      wU.uGold.value = gold;
      wU.uOver.value = ov;
      wU.uCrest.value = clean ? 0.2 : 1; wU.uNear.value = clean ? 1 : 0;
    }

    // 3. Update 4 continuous world-space curved GPU slipstream ribbons
    this.updateRibbons(R, P, J, ux, uz, s, k, ov, ch, gold, mfx);
    this.airLines(R, P, sp, ux, uz, k, mfx, gold);
  },

  // The way she came, read back from her feet at even steps, its corners rounded
  airPath(P) {
    const H = this.path, A = this.airU, pts = A.p.array, tan = A.t.array, last = H[H.length - 1], sp = Math.hypot(P.vx, P.vz);
    const y = P.onGround || !last ? P.y : last[1], gone = last ? Math.hypot(P.x - last[0], P.z - last[2]) : 0;
    if (gone > 4.5 || (last && Math.abs(y - last[1]) > 2)) H.length = 0; // (put somewhere else: the runway's loop)
    if (!H.length || gone > 0.2) H.push([P.x, y, P.z]);
    if (H.length > 60) H.shift();
    const fx = sp > 0.5 ? P.vx / sp : Math.sin(P.yaw), fz = sp > 0.5 ? P.vz / sp : Math.cos(P.yaw);
    let i = H.length - 1, x = P.x, py = y, z = P.z, dx = -fx, dz = -fz; pts[0].set(x, py, z);
    for (let n = 1; n < PATH_N; n++) {
      let left = PATH_STEP;
      while (i >= 0) { const h = H[i], l = Math.hypot(h[0] - x, h[2] - z); if (l > left) break; if (l > 1e-4) { dx = (h[0] - x) / l; dz = (h[2] - z) / l; } x = h[0]; py = h[1]; z = h[2]; left -= l; i--; }
      if (i >= 0) { const h = H[i], l = Math.hypot(h[0] - x, h[2] - z), k = left / l; dx = (h[0] - x) / l; dz = (h[2] - z) / l; py += (h[1] - py) * k; }
      x += dx * left; z += dz * left; pts[n].set(x, py, z); // (past the start of it, straight on)
    }
    for (let r = 0; r < 3; r++) for (let n = 1, ox = pts[0].x, oz = pts[0].z; n < PATH_N - 1; n++) { const a = pts[n], b = pts[n + 1], cx = a.x, cz = a.z; a.x = (ox + 2 * cx + b.x) / 4; a.z = (oz + 2 * cz + b.z) / 4; ox = cx; oz = cz; }
    for (let n = 0; n < PATH_N; n++) { const a = pts[Math.max(0, n - 1)], b = pts[Math.min(PATH_N - 1, n + 1)]; tan[n].set(a.x - b.x, 0, a.z - b.z).normalize(); }
  },

  // The legs' swing over the shutter's time, for legBlur: her joints, from her hips, kept for a tenth of a second by the clock (never by
  // the frame), then read back at even steps through the shutter and put on the screen through this frame's camera.
  updateLegBlur(R, P, J, s, sp, ov, mfx, dt) {
    const U = this.legU; if (!U) return;
    const want = (0.8 * clamp01((sp - 8.2) / 1.8) + 0.2 * clamp01((sp - 12) / 8)) * clamp01(mfx);
    this.legK += (want - this.legK) * (1 - Math.exp(-9 * dt));
    if (!(want > 0) && this.legK < 0.02 || !J.hpR || !J.knR || !J.ftR) { this.legOff(); return; }
    const boots = this.legMeshes(P); if (!boots) { this.legOff(); return; }

    const now = this.lastTime, H = this.legHist, hip = J.hip, snap = { t: now, p: [] }, v = _v || (_v = new window.THREE.Vector3());
    for (const side of ['R', 'L']) {
      const b = boots.find((q) => q.side === side), ft = J['ft' + side];
      v.set(0, 0, 0.15 * s).applyQuaternion(b.m.quaternion).add(ft);
      for (const j of [J['hp' + side], J['kn' + side], ft, v]) snap.p.push(j.x - hip.x, j.y - hip.y, j.z - hip.z);
    }
    if (H.length && now - H[H.length - 1].t < 1e-4) H[H.length - 1] = snap; else H.push(snap);
    while (H.length > 2 && H[1].t < now - 0.1) H.shift();
    for (let i = 0; i < 8; i++) U.j.array[i].set(hip.x + snap.p[i * 3], hip.y + snap.p[i * 3 + 1], hip.z + snap.p[i * 3 + 2]);

    // (from behind or ahead the swing runs along the view and hardly crosses the screen: the shutter stays open longer there, so a run reads from the chase camera)
    const cam = R.camera, m = cam.matrixWorld.elements, along = 1 + 1.1 * clamp01((Math.abs(m[8] * P.vx + m[10] * P.vz) / Math.max(sp, 1) - 0.5) / 0.4);
    // (the shutter stays open for a set sweep of her feet, not a set time: her quicker steps at speed (8-10 a second, from 5.5) smeared them
    // to the cap every frame and the stride stopped reading; this keeps each frame's smear where the old stride had it)
    let walked = 0, took = 0; for (let i = 1; i < H.length; i++) { took += 2 * (H[i].t - H[i - 1].t); for (const o of [6, 18]) walked += Math.hypot(H[i].p[o] - H[i - 1].p[o], H[i].p[o + 1] - H[i - 1].p[o + 1], H[i].p[o + 2] - H[i - 1].p[o + 2]); }
    if (took > 0) this.legV += (walked / took - this.legV) * (1 - Math.exp(-dt / 0.25));
    const open = Math.min(now - H[0].t, this.legK * along * Math.min(LEG_SHUTTER + 0.010 * ov, LEG_STEP * (1 + 0.55 * ov) * s / Math.max(this.legV, 1))), asp = cam.aspect, pose = U.pose.array, box = [1e6, 1e6, -1e6, -1e6];
    // (each leg its own shutter: a foot whipping through a metre in two frames would smear to nothing, so its blur stops at LEG_SWEEP)
    const shutter = [0, 1].map((l) => { let far = 0, o = l * 12 + 6; for (let i = H.length - 1; i > 0 && H[i].t > now - open; i--) { const a = H[i - 1], b = H[i], part = Math.min(1, (b.t - now + open) / (b.t - a.t)); far += part * Math.hypot(b.p[o] - a.p[o], b.p[o + 1] - a.p[o + 1], b.p[o + 2] - a.p[o + 2]); } return open * Math.min(1, LEG_SWEEP * along * s / Math.max(far, 1e-4)); });
    const bones = new Float32Array(24);
    for (let k = 0; k < LEG_POSES; k++) {
      for (let l = 0; l < 2; l++) this.legAt(now - shutter[l] * (1 - k / (LEG_POSES - 1)), l, bones);
      for (let l = 0; l < 2; l++) for (let j = 0; j < 4; j++) {
        const o = l * 12 + j * 3; v.set(hip.x + bones[o], hip.y + bones[o + 1], hip.z + bones[o + 2]).project(cam);
        if (v.z > 1 || v.z < -1) { this.legOff(); return; } // (behind the camera)
        const x = (v.x * 0.5 + 0.5) * asp, y = v.y * 0.5 + 0.5, q = pose[(l * LEG_POSES + k) * 2 + (j >> 1)];
        if (j & 1) { q.z = x; q.w = y; } else { q.x = x; q.y = y; }
        box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
      }
    }
    const away = Math.max(0.3, v.set(hip.x, hip.y, hip.z).distanceTo(cam.position)), perM = 0.5 * cam.projectionMatrix.elements[5] / away; // (a metre there, in screen heights)
    const reach = 0.2 * s * perM; U.reach.value = reach;
    U.box.value.set(box[0] - reach, box[1] - reach, box[2] + reach, box[3] + reach); U.aspect.value = asp; U.near.value = cam.near; U.far.value = cam.far;
    U.res.value = R.renderer.domElement.height || 720;
    U.tick.value = (U.tick.value + 5.588238) % 357.6; // (the grain of the looks new every frame, so the eye averages it away)
    U.on.value = 1; this.legLive = true;
  },
  // a leg's four joints at a time gone by, from her hips (the bones of it into out, 12 to a leg)
  legAt(t, l, out) {
    const H = this.legHist; let i = H.length - 1; while (i > 0 && H[i].t > t) i--;
    const a = H[i], b = H[Math.min(i + 1, H.length - 1)], f = b === a ? 0 : clamp01((t - a.t) / (b.t - a.t));
    for (let j = 0; j < 4; j++) { // (each bone turned, not cut across: its direction eased between the two frames, its length kept)
      const o = l * 12 + j * 3, pr = o - 3;
      if (!j) { for (let c = 0; c < 3; c++) out[o + c] = a.p[o + c] + (b.p[o + c] - a.p[o + c]) * f; continue; }
      let x = 0, y = 0, z = 0, la = 0, lb = 0;
      { const ax = a.p[o] - a.p[pr], ay = a.p[o + 1] - a.p[pr + 1], az = a.p[o + 2] - a.p[pr + 2], bx = b.p[o] - b.p[pr], by = b.p[o + 1] - b.p[pr + 1], bz = b.p[o + 2] - b.p[pr + 2];
        la = Math.hypot(ax, ay, az); lb = Math.hypot(bx, by, bz); x = ax + (bx - ax) * f; y = ay + (by - ay) * f; z = az + (bz - az) * f; }
      const L = (la + (lb - la) * f) / (Math.hypot(x, y, z) || 1);
      out[o] = out[pr] + x * L; out[o + 1] = out[pr + 1] + y * L; out[o + 2] = out[pr + 2] + z * L;
    }
  },
  // her trousers and boots, put on the matte's layer; null for anyone without them
  legMeshes(P) {
    const fig = P && P.fig, tr = fig && fig.trousers, boots = fig && fig.parts ? fig.parts.filter((b) => b.veeBoot) : [];
    if (!tr || boots.length < 2) return null;
    for (const m of [tr.mesh, ...boots.flatMap((b) => [b.m, b.sole, ...b.extra])]) if (m) m.layers.enable(LEG_LAYER);
    return boots;
  },
  legOff() { this.legLive = false; this.legK = 0; this.legV = 0; this.legHist.length = 0; if (this.legU) this.legU.on.value = 0; },

  updateRibbons(R, P, J, ux, uz, s, k, ov, ch, gold, mfx) {
    const camPos = R.camera.position;
    const drawn = typeof VG !== 'undefined' && P.vGrip !== VG.SHEATH;
    const tip = drawn && J.tip ? J.tip : J.haR;
    // (the two off her shoulders leave her level and a set width apart: off the joints themselves they twisted round each other as she banked)
    const hd = this.airU.t.array[0], wide = 0.33 * s, mx = (J.shL.x + J.shR.x) / 2 - hd.x * 0.08, my = (J.shL.y + J.shR.y) / 2 + 0.01 * s, mz = (J.shL.z + J.shR.z) / 2 - hd.z * 0.08;
    const anchors = [
      [tip.x - ux * 0.06, tip.y, tip.z - uz * 0.06],
      [mx + hd.z * wide, my, mz - hd.x * wide],
      [mx - hd.z * wide, my, mz + hd.x * wide],
      [J.hip.x - ux * 0.18, J.hip.y - 0.14 * s, J.hip.z - uz * 0.18],
    ];

    const alphaK = clamp01(k * 0.95 + ch * 0.45 + this.burstEnv * 0.25) * mfx;
    const posArr = this.ribbonMesh.geometry.attributes.position.array;
    const metaArr = this.ribbonMesh.geometry.attributes.aMeta.array;
    const uR = this.ribbonMesh.material.userData.u;
    uR.uGold.value = gold;
    uR.uPhase.value = this.phase;

    let anyDrawn = false;
    for (let r = 0; r < RIBBON_COUNT; r++) {
      const rb = this.ribbons[r], pts = rb.pts, a = anchors[r];
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(a[0] - last[0], a[1] - last[1], a[2] - last[2]) > 0.06) {
        pts.push([a[0], a[1], a[2]]);
        if (pts.length > RIBBON_SEGS) pts.shift();
      } else {
        last[0] = a[0]; last[1] = a[1]; last[2] = a[2];
      }

      const world = typeof Variant !== 'undefined' && (Variant.is('speedLines', 'world') || Variant.is('rushFx', 'clean')), first = world ? Math.max(0, pts.length - 14) : 0, n = pts.length - first; // (World, and Rush effects → Clean: shorter)
      const baseV = r * RIBBON_SEGS * 2;
      if (n < 2) {
        for (let i = 0; i < RIBBON_SEGS * 2; i++) {
          const o = (baseV + i) * 3;
          posArr[o] = posArr[o + 1] = posArr[o + 2] = 0;
          metaArr[o] = metaArr[o + 1] = metaArr[o + 2] = 0;
        }
        continue;
      }
      anyDrawn = true;
      const baseW = rb.width * s * (0.75 + 0.65 * ov + 0.25 * this.burstEnv) * (world ? 0.55 : 1);
      const ribK = clamp01(alphaK * rb.boost);

      for (let i = 0; i < RIBBON_SEGS; i++) {
        const u = i / (RIBBON_SEGS - 1);
        const f = u * (n - 1);
        const i0 = Math.min(n - 2, Math.floor(f));
        const t = f - i0;
        // (a curve through the points, not straight runs between them: one is laid each frame, so a hard turn read as a row of kinks)
        const pa = pts[first + Math.max(0, i0 - 1)], p0 = pts[first + i0], p1 = pts[first + i0 + 1], pb = pts[first + Math.min(n - 1, i0 + 2)], t2 = t * t, t3 = t2 * t;
        const cr = (c) => 0.5 * (2 * p0[c] + (p1[c] - pa[c]) * t + (2 * pa[c] - 5 * p0[c] + 4 * p1[c] - pb[c]) * t2 + (3 * p0[c] - pa[c] - 3 * p1[c] + pb[c]) * t3);
        const dc = (c) => 0.5 * ((p1[c] - pa[c]) + 2 * (2 * pa[c] - 5 * p0[c] + 4 * p1[c] - pb[c]) * t + 3 * (3 * p0[c] - pa[c] - 3 * p1[c] + pb[c]) * t2);
        const px = cr(0), py = cr(1), pz = cr(2);

        // Tangent along ribbon
        let tx = dc(0), ty = dc(1), tz = dc(2);
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl; ty /= tl; tz /= tl;

        // Camera-facing perpendicular side vector
        const vx = camPos.x - px, vy = camPos.y - py, vz = camPos.z - pz;
        let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx;
        const sl = Math.hypot(sx, sy, sz) || 1;
        sx /= sl; sy /= sl; sz /= sl;

        // Taper: sleek needle at tail (u=0), full dynamic ribbon near Vee, pinches tight into anchor tip (u=1)
        const w = baseW * (0.2 + 0.8 * Math.sin(Math.pow(u, 0.72) * Math.PI * 0.85));
        const o0 = (baseV + i * 2) * 3;
        const o1 = o0 + 3;
        posArr[o0] = px - sx * w; posArr[o0 + 1] = py - sy * w; posArr[o0 + 2] = pz - sz * w;
        posArr[o1] = px + sx * w; posArr[o1 + 1] = py + sy * w; posArr[o1 + 2] = pz + sz * w;
        const fade = world ? ribK * clamp01((Math.hypot(vx, vy, vz) - 1.6) / 2.2) : ribK; // (World: gone before it reaches the lens)
        metaArr[o0] = u; metaArr[o0 + 1] = 0; metaArr[o0 + 2] = fade;
        metaArr[o1] = u; metaArr[o1 + 1] = 1; metaArr[o1 + 2] = fade;
      }
    }
    this.ribbonMesh.visible = anyDrawn && alphaK > 0.01;
    if (this.ribbonMesh.visible) {
      this.ribbonMesh.geometry.attributes.position.needsUpdate = true;
      this.ribbonMesh.geometry.attributes.aMeta.needsUpdate = true;
    }
  },

  // ── her body at speed: the smear and the echoes (2026-12-04) ─────────────────────────────────────────────────────
  // Both are cut from her own outline, drawn alone as this frame's camera has her, so they follow whatever pose she is in. The smear is a
  // fifth of a second of ink dragged off her back the way she came: a dash, the rush's launch, a gear, a hard turn; never at a steady run.
  // The echoes are her outline left where she was: each stays at the place in the world it was born and is drawn the size it is from here, so
  // from any camera they lie on the path she took (the user, 2026-12-04, of echoes that parted to either side of her: "the ghosts direction of
  // appearance doesnt make alot of sense"). They stand in for the capsule afterimages (FX.ghost) that her dash and her run ask for, hers alone:
  // every other ghost (an enemy's, Clyde's, her attacks') is drawn as ever.
  ghostIsEcho(P) { return P === Player && P.hero === 'vee' && !!P.J && Settings.get('motionFx') > 0 && (P.state === 'dash' || P.state === 'launch' || (P.state === 'free' && P.onGround && Math.hypot(P.vx, P.vz) > 8)); },
  echo(color, alpha) { const B = this.body; if (alpha >= (B.ask ? B.ask.a : 0)) B.ask = { c: color, a: alpha }; },
  kick(len, a) { const k = this.body.kick; k.t = this.lastTime; k.len = len; k.a = a; },
  bodyOff() { const B = this.body; if (!B) return; B.kick.t = -9; B.ask = null; B.head.set(0, 0, 0); for (const q of B.slots) { q.t = -9; q.mesh.visible = false; if (q.meshC) q.meshC.visible = false; } B.smear.visible = false; },

  bodyFx(R, P, mfx, dt) {
    const B = this.body, now = this.lastTime, ask = B.ask; B.ask = null;
    if (B.warm > 0 && P && P.fig) { B.warm--; this.bodyMatte(R, P); for (const q of B.slots) { this.bodyMatte(R, P, q.rt); this.bodyKeep(R, q.rt, B.crop); } this.bodyKeep(R, B.low); B.smear.U.a.value = 0; B.smear.visible = true; for (const q of B.slots) { q.mesh.U.a.value = 0; q.mesh.visible = true; q.meshC.U.a.value = 0; q.meshC.visible = true; } return; } // (drawn at nothing once, so no pipeline is made at her first dash)
    B.smear.visible = false; for (const q of B.slots) { q.mesh.visible = false; q.meshC.visible = false; }
    if (!P || P.hero !== 'vee' || !P.J || !P.J.hip || !P.fig || P.visible === false || !(mfx > 0)) { B.was = ''; return; }
    const J = P.J, s = P.scale || 1, sp = Math.hypot(P.vx, P.vz), fx = Math.min(1, mfx), run = P.vm?.run, k = B.kick;

    // the moments. Her heading eased is where she came from: a turn is the angle she has broken off it by
    const v = B.v1.set(P.vx, 0, P.vz), fast = P.onGround && (P.sprint || P.rush) && sp > 6, gear = run?.gear || 0;
    if (B.head.lengthSq() < 1) B.head.copy(v);
    const off = sp > 1 && B.head.lengthSq() > 1 ? B.head.angleTo(v) : 0;
    B.head.lerp(v, 1 - Math.exp(-dt / 0.09));
    const state = P.state === 'dash' || P.state === 'launch' ? P.state : '';
    if (state && (state !== B.was || P.stateT < B.stateT)) this.kick(state === 'launch' ? 3 : 2.3, 1);
    else if (fast && gear > B.gear && now - k.t > 0.3) this.kick(2.4, 0.9);
    else if (fast && off > 0.6 && !B.turned && now - k.t > 0.3) { B.turned = true; this.kick(1.7, 0.85); this.echo('#e8f2ff', 0.3); }
    if (off < 0.2) B.turned = false;
    B.was = state; B.stateT = P.stateT; B.gear = gear;

    const age = now - k.t, env = age < 0 || age >= SMEAR_T ? 0 : Math.min(1, 0.6 + age / 0.04) * (1 - clamp01((age - 0.07) / (SMEAR_T - 0.07)) ** 1.5);
    const prev = B.slots[B.si], born = ask && (now - prev.t > ECHO_LIFE || prev.at.distanceTo(J.hip) > ECHO_STEP * s), live = B.slots.some((q) => now - q.t < ECHO_LIFE);
    if (!(env > 0.02) && !born && !live) return;

    const cam = R.camera, G = B.G, K = 0.5 * cam.projectionMatrix.elements[5], hip = J.hip, hv = B.v1.copy(hip).applyMatrix4(cam.matrixWorldInverse), z0 = -hv.z;
    if (z0 < 0.7) return;
    const u = B.u.copy(B.head); u.y = 0; if (u.lengthSq() < 1) u.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); u.normalize();
    const uv = B.v2.copy(u).transformDirection(cam.matrixWorldInverse), room = uv.z < -0.02 ? z0 * 0.65 / -uv.z : 9; // (from behind, what trails her comes at the camera: it ends well short of it)
    G.z0.value = z0; G.K.value = K; G.asp.value = cam.aspect; G.u.value.copy(uv); G.hip.value.set(hv.x / z0 * K, hv.y / z0 * K);
    this.bodyMatte(R, P);
    if (env > 0.02) {
      const U = B.smear.U, len = Math.min(k.len * s, room) * (0.35 + 0.65 * env);
      U.len.value = len; U.a.value = k.a * fx * Math.min(1, env * 2.2); U.seed.value = k.t * 7.3 % 50; U.gold.value = (P.rushBonus || 0) > 0 ? 1 : 0;
      this.bodyKeep(R, B.low);
      B.smear.visible = true; this.bodyQuad(cam, B.smear, hip, u, len, s);
    }
    if (born) { B.si = (B.si + 1) % ECHOES; const q = B.slots[B.si]; q.t = now; q.at.copy(hip); q.up0 = this.upAng(cam, hip); q.s = s; q.k = K / z0; q.mesh.U.col.value.set(ask.c); q.a = clamp01(0.55 + ask.a); B.cut.value.set(G.hip.value.x * 2 / cam.aspect, G.hip.value.y * 2, ECHO_BOX * s * q.k / cam.aspect, ECHO_BOX * s * q.k);
      // (cut from the frame's own outline when that holds her finely enough; small in the frame, as the chase camera has her, she is drawn again for it, close up: magnified, the coarse one broke into dashes)
      if (B.cut.value.w * B.now.height >= 0.8 * ECHO_PX) this.bodyKeep(R, q.rt, B.crop); else this.bodyMatte(R, P, q.rt, B.cut.value.toArray()); }
    const clean = SpeedFX.clean();
    for (const q of B.slots) {
      const g = (now - q.t) / ECHO_LIFE; if (g >= 1) continue;
      if (clean) { // (Clean: faded out between 3.5 and 1.8 m from the camera; pale gold as it is left, white as it goes; behind what stands in front of it)
        const v = B.v1.copy(q.at).applyMatrix4(cam.matrixWorldInverse), z = -v.z, dist = v.length(), nf = clamp01((dist - 1.8) / 1.7), A = (1 - g) * clamp01(g * 8) * nf * nf * (3 - 2 * nf) * q.a * fx;
        if (!(A > 0.004) || z < 1.2) continue;
        const U = q.meshC.U, S = ECHO_BOX * q.s; U.a.value = A; U.len.value = Math.max(0.0028, 0.011 * q.s * q.k) * Math.sqrt(Math.min(1, q.k * z / K)) / (ECHO_BOX * q.s * q.k);
        U.col.value.copy(B.gold).lerp(B.white, clamp01((now - q.t) / 0.3)); U.Z.value = z; U.C.value.copy(q.at);
        const rq = B.rq || (B.rq = new window.THREE.Quaternion()); rq.setFromRotationMatrix(cam.matrixWorld).multiply(B.roll.setFromAxisAngle(B.zAxis, (q.up0 ?? 0) - this.upAng(cam, q.at)));
        U.R.value.set(S, 0, 0).applyQuaternion(rq); U.Up.value.set(0, S, 0).applyQuaternion(rq); q.meshC.visible = true;
        continue;
      }
      const v = B.v1.copy(q.at).applyMatrix4(cam.matrixWorldInverse), z = -v.z, A = (1 - g) * clamp01(g * 8) * clamp01((z - 0.9) / 1.3) * q.a * fx; // (gone before the camera runs through it)
      if (!(A > 0.004)) continue;
      const U = q.mesh.U, near = (z - 0.5) / z; // (its card stands half a metre nearer than it is, so the floor doesn't cut its feet)
      U.a.value = A; U.len.value = Math.max(0.0028, 0.011 * q.s * q.k) * Math.sqrt(Math.min(1, q.k * z / K)) / (ECHO_BOX * q.s * q.k);
      q.mesh.position.copy(v).multiplyScalar(near).applyMatrix4(cam.matrixWorld); q.mesh.quaternion.setFromRotationMatrix(cam.matrixWorld).multiply(B.roll.setFromAxisAngle(B.zAxis, (q.up0 ?? 0) - this.upAng(cam, q.at))); q.mesh.scale.setScalar(ECHO_BOX * q.s * near); q.mesh.visible = true; // (turned on the screen as the world's upright there has turned since she was cut: the camera rolls and swings through a hard turn, and an outline held square to the frame leaned off the world round it)
    }
  },
  // where the world's upright at p points on the screen: radians clockwise from the frame's up
  upAng(cam, p) {
    const B = this.body, a = B.ua.copy(p).applyMatrix4(cam.matrixWorldInverse), ax = a.x / -a.z, ay = a.y / -a.z, b = B.ub.copy(p); b.y += 0.5; b.applyMatrix4(cam.matrixWorldInverse);
    return Math.atan2(b.x / -b.z - ax, b.y / -b.z - ay);
  },
  // the quad an effect is drawn on: square to the camera, over her and what trails her, a little nearer than she is
  bodyQuad(cam, m, hip, u, len, s) {
    const B = this.body, r = 1.35 * s, z0 = B.G.z0.value, z = Math.max(0.5, z0 - 0.7 + Math.min(0, B.G.u.value.z * len)), k = z / z0;
    const a = B.v1.copy(hip).applyMatrix4(cam.matrixWorldInverse), b = B.v2.copy(hip).addScaledVector(u, -len).applyMatrix4(cam.matrixWorldInverse), kb = z / Math.max(0.4, -b.z);
    const x0 = Math.min(a.x * k - r * k, b.x * kb - r * kb), x1 = Math.max(a.x * k + r * k, b.x * kb + r * kb), y0 = Math.min(a.y * k - r * k, b.y * kb - r * kb), y1 = Math.max(a.y * k + r * k, b.y * kb + r * kb);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -z).applyMatrix4(cam.matrixWorld); m.quaternion.setFromRotationMatrix(cam.matrixWorld); m.scale.set(x1 - x0, y1 - y0, 1);
  },
  // her outline drawn alone (r: her, g: her hair); box: only this much of the picture, filling the target (its middle and half its size, -1 to 1)
  bodyMatte(R, P, rt = this.body.now, box = null) {
    const B = this.body, r = R.renderer, c = R.camera, S = B.solo, w = Math.round(r.domElement.width * 0.75), h = Math.round(r.domElement.height * 0.75);
    if (rt === B.now && (rt.width !== w || rt.height !== h)) rt.setSize(w, h);
    if (B.fig !== P.fig || !(B.seen++ % 30)) {
      B.fig = P.fig; const F = P.fig, hair = new Set([F.hairM, F.clumpM, ...(F.ropes || []).map((q) => q.ra && q.ra.mesh)]);
      F.group.traverse((o) => { if (o.isMesh && !o.material.transparent && o.geometry.attributes.position.count > 30) { o.layers.enable(BODY_LAYER); let hr = false; for (let q = o; q && q !== F.group; q = q.parent) hr = hr || hair.has(q); o.userData.bodyHair = hr ? 1 : 0; } });
    }
    P.fig.group.updateMatrixWorld(); // (the frame's own draw has not placed her head and boots yet)
    S.children[0] = P.fig.group; // (drawn on her own, never walking the whole world to find her: placed where she is, not taken out of it)
    const was = [r.getRenderTarget(), c.layers.mask, S.overrideMaterial, S.background, S.matrixWorldAutoUpdate, r.shadowMap.autoUpdate], proj = B.proj.copy(c.projectionMatrix), cc = r.getClearColor(B.cc), ca = r.getClearAlpha();
    if (box) c.projectionMatrix.premultiply(B.cropM.set(1 / box[2], 0, 0, -box[0] / box[2], 0, 1 / box[3], 0, -box[1] / box[3], 0, 0, 1, 0, 0, 0, 0, 1));
    try { c.layers.set(BODY_LAYER); S.overrideMaterial = B.mat; S.background = null; S.matrixWorldAutoUpdate = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.render(S, c); } finally {
      c.projectionMatrix.copy(proj);
      r.setRenderTarget(was[0]); c.layers.mask = was[1]; S.overrideMaterial = was[2]; S.background = was[3]; S.matrixWorldAutoUpdate = was[4]; r.shadowMap.autoUpdate = was[5]; r.setClearColor(cc, ca); S.children.length = 0; }
  },
  bodyKeep(R, rt, how = this.body.blur) { const r = R.renderer, was = r.getRenderTarget(); try { r.setRenderTarget(rt); how.render(r); } finally { r.setRenderTarget(was); } },

  buildBody() {
    const T = window.THREE, TSL = window.TSL, { Fn, If, Loop, uniform, select, vec2, vec3, vec4, float, int, screenUV, uv, texture, mx_noise_float, smoothstep, mix, clamp, max, min, length, atan } = TSL;
    const V2 = () => new T.Vector2(), V3 = () => new T.Vector3(), white = Light.whiteNode();
    const G = { z0: uniform(3), K: uniform(1), asp: uniform(1.7), u: uniform(V3()), hip: uniform(V2()) };
    const nowRT = new T.RenderTarget(960, 540, { samples: 4, type: T.UnsignedByteType, depthBuffer: true });
    const softRT = new T.RenderTarget(240, 135, { type: T.UnsignedByteType, depthBuffer: false });
    const B = this.body = { G, now: nowRT, low: softRT, seen: 0, warm: 0, si: 0, ask: null, was: '', stateT: 0, gear: 9, turned: false, head: V3(), u: V3(), v1: V3(), v2: V3(), v3: V3(), ua: V3(), ub: V3(), roll: new T.Quaternion(), zAxis: new T.Vector3(0, 0, 1), cc: new T.Color(), proj: new T.Matrix4(), cropM: new T.Matrix4(), solo: new T.Scene(), kick: { t: -9, len: 2, a: 1 },
      slots: Array.from({ length: ECHOES }, () => ({ rt: new T.RenderTarget(ECHO_PX, ECHO_PX, { samples: 4, type: T.UnsignedByteType, depthBuffer: true }), t: -9, at: V3(), s: 1, k: 1, a: 1, mesh: null })) };
    const hair = uniform(0).onObjectUpdate(({ object }) => object.userData.bodyHair || 0);
    B.mat = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, fog: false }); B.mat.colorNode = vec4(1, hair, 0, 1);
    // (an echo's square, cut from the frame's outline at its birth)
    const cut = B.cut = uniform(new T.Vector4(0, 0, 1, 1)), km = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false }); B.crop = new T.QuadMesh(km);
    { const at = screenUV.mul(2).sub(1).mul(vec2(1, -1)).mul(cut.zw).add(cut.xy), f = vec2(at.x.mul(0.5).add(0.5), float(0.5).sub(at.y.mul(0.5))); km.colorNode = vec4(texture(nowRT.texture, f).level(0).rg, 0, 1); }
    const bm = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false }); B.blur = new T.QuadMesh(bm); // (the outline small and soft, for the smear: looked for in the sharp one, every step back left its own tooth along the edge)
    { let sum = float(0), w = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const g = Math.exp(-(x * x + y * y) / 2.6); w += g; sum = sum.add(texture(nowRT.texture, screenUV.add(vec2(x / 240, y / 135).mul(1.25))).level(0).r.mul(g)); } bm.colorNode = vec4(vec3(sum.div(w)), 1); }
    const plane = new T.PlaneGeometry(1, 1);
    const add = (order, U, out) => {
      const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
      m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true;
      const o = out(U).toVar(); m.colorNode = o.rgb; m.opacityNode = o.a;
      const mesh = new T.Mesh(plane, m); mesh.U = U; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = order; this.group.add(mesh); return mesh;
    };
    // here on the screen, in screen heights from its middle; and the place on her that a trail s metres long drew to here
    const here = () => vec2(screenUV.x.sub(0.5).mul(G.asp), float(0.5).sub(screenUV.y));
    const src = (q, s) => q.mul(G.z0.add(G.u.z.mul(s))).add(G.u.xy.mul(s.mul(G.K))).div(G.z0);
    const at = (t, q) => texture(t, vec2(q.x.div(G.asp).add(0.5), float(0.5).sub(q.y))).level(0);
    // across the trail, in metres on her: every point of one streak has the same, seen from the side or from behind (there, round where the streaks meet)
    const across = (p) => { const v = G.u.xy.mul(G.K), far = p.sub(v.div(min(G.u.z, float(-0.02))).negate()), side = v.x.mul(p.y).sub(v.y.mul(p.x)).div(length(v).max(1e-4));
      return select(G.u.z.lessThan(-0.35), atan(far.y, far.x).mul(0.45), side).mul(G.z0.div(G.K)); };
    const n1 = (p, k, z) => mx_noise_float(vec3(p.mul(k), z, 0.5)).mul(0.5).add(0.5);

    // a brush dragged off her: ink, a few of its hairs lit
    B.smear = add(17, { a: uniform(0), len: uniform(1), seed: uniform(0), gold: uniform(0) }, (U) => Fn(() => {
      const q = here().toVar(), o = vec4(0).toVar(), body = at(nowRT.texture, q).r.toVar();
      If(body.lessThan(0.99), () => {
        const c = across(q).toVar(), tip = clamp(n1(c, 5, U.seed).mul(0.9).add(n1(c, 15, U.seed.add(3)).mul(0.45)).sub(0.08), 0.35, 1).toVar(), ink = float(0).toVar();
        Loop({ start: int(0), end: int(SMEAR_STEPS), type: 'int', condition: '<' }, ({ i }) => { const t = float(i).add(0.5).div(SMEAR_STEPS).toVar(), m = smoothstep(0.16, 0.5, at(softRT.texture, src(q, t.mul(U.len))).r); ink.assign(max(ink, m.mul(smoothstep(0, 0.4, tip.sub(t))))); });
        const x = ink.mul(U.a).mul(body.oneMinus()).toVar(), hairs = smoothstep(0.66, 0.84, n1(c, 26, U.seed.add(4.4))).mul(0.75);
        o.assign(vec4(mix(vec3(0.004), mix(vec3(0.86, 0.96, 1), vec3(1, 0.82, 0.42), U.gold), hairs).mul(white).mul(x), x.mul(0.9)));
      });
      return o; })());

    for (const sl of B.slots) sl.mesh = add(16, { a: uniform(0), len: uniform(0.004), col: uniform(new T.Color()) }, (U) => Fn(() => {
      const o = vec4(0).toVar(), body = texture(nowRT.texture, screenUV).level(0).r.toVar(), p = vec2(uv().x, uv().y.oneMinus()), kept = (q) => texture(sl.rt.texture, q).level(0);
      If(body.lessThan(0.99), () => {
        const t = kept(p).toVar(), m = t.r;
        If(m.greaterThan(0.02), () => { const e = U.len, ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => kept(p.add(vec2(e.mul(x), e.mul(y)))).r).reduce((x, y) => x.add(y)).div(8);
          const line = clamp(m.sub(ring).mul(3), 0, 1).mul(t.g.mul(-0.6).add(1));
          o.assign(vec4(mix(U.col, vec3(1), 0.35).mul(white).mul(line).mul(U.a).mul(1.4), max(line, m.mul(0.4)).mul(U.a)).mul(body.oneMinus())); });
      });
      return o; })());

    // Rush effects → Clean's echo (2026-12-06): the same outline, but it meets the world's depth: a crate or a barrier between it and the camera
    // hides it. Its card stands on her hip's own depth (the old one stood half a metre nearer, which is how it drew over a crate right beside
    // her), all but its foot, which comes half a metre nearer so the floor never cuts her boots; each vertex is only slid along its own line of
    // sight, so on the screen the card is where it ever was, and the outline is looked up by where each pixel's ray meets the flat card.
    const { positionGeometry, positionWorld, cameraPosition, cross, dot, normalize } = TSL, ePlane = new T.PlaneGeometry(1, 1, 1, 12);
    for (const sl of B.slots) {
      const U = { a: uniform(0), len: uniform(0.004), col: uniform(new T.Color()), C: uniform(V3()), R: uniform(V3()), Up: uniform(V3()), Z: uniform(3) };
      const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false });
      m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true;
      const l = positionGeometry, flat = U.C.add(U.R.mul(l.x)).add(U.Up.mul(l.y)), off = mix(float(0.5), float(0.1), smoothstep(-0.27, -0.12, l.y));
      m.positionNode = cameraPosition.add(flat.sub(cameraPosition).mul(U.Z.sub(off).div(U.Z)));
      const o = Fn(() => {
        const o = vec4(0).toVar(), body = texture(nowRT.texture, screenUV).level(0).r.toVar();
        const n = normalize(cross(U.R, U.Up)), ray = positionWorld.sub(cameraPosition), hit = cameraPosition.add(ray.mul(dot(U.C.sub(cameraPosition), n).div(dot(ray, n))));
        const p = vec2(dot(hit.sub(U.C), U.R).div(dot(U.R, U.R)).add(0.5), float(0.5).sub(dot(hit.sub(U.C), U.Up).div(dot(U.Up, U.Up)))), kept = (q) => texture(sl.rt.texture, q).level(0);
        If(body.lessThan(0.99), () => {
          const t = kept(p).toVar(), mm = t.r;
          If(mm.greaterThan(0.02), () => { const e = U.len, ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => kept(p.add(vec2(e.mul(x), e.mul(y)))).r).reduce((x, y) => x.add(y)).div(8);
            const line = clamp(mm.sub(ring).mul(3), 0, 1).mul(t.g.mul(-0.6).add(1));
            o.assign(vec4(U.col.mul(white).mul(line).mul(U.a).mul(1.4), max(line, mm.mul(0.4)).mul(U.a)).mul(body.oneMinus())); });
        });
        return o; })().toVar();
      m.colorNode = o.rgb; m.opacityNode = o.a;
      const mesh = new T.Mesh(ePlane, m); mesh.U = U; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 16; mesh.matrixAutoUpdate = false; this.group.add(mesh); sl.meshC = mesh;
    }
    B.gold = new T.Color('#ffd878'); B.white = new T.Color('#ffffff');

    const ghost = FX.ghost.bind(FX);
    FX.ghost = (e, color, alpha = 0.5, life = 0.25) => (this.ghostIsEcho(e) ? this.echo(color, alpha) : ghost(e, color, alpha, life));
  },
};
