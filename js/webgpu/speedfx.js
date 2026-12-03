// Multi-layered procedural volumetric supersonic speed VFX for WebGPU (three r187 TSL).
// Completely invisible at walk, jog, and normal sprint (<= 11.4 m/s); scales continuously and procedurally
// with live velocity, Weight overdrive, Running Overdrive charge, and steering turn rate:
//   1. Dual-shell Prandtl-Glauert Mach vapor cone & pressurized bow collar (grazing Fresnel keeps Vee sharp in center)
//   2. Swept volumetric ground-shear V-wake gripping the tarmac behind her feet
//   3. 4 continuous world-space curved GPU slipstream ribbons (blade tip/hand, shoulders, hip wake)
//   4. High-speed anime leg-blur crescent smears rotating cleanly in her stride plane
//   5. Pooled 3D expanding Mach shock discs perpendicular to travel (+ screen refraction ripples)
import { Light } from './light.js';

const RIBBON_SEGS = 26;
const RIBBON_COUNT = 4;
const SHOCK_POOL = 12;

export const SpeedFX = {
  ready: false,
  group: null,
  shocks: [],
  liveShocks: [],
  ribbons: [],
  lastPos: null,
  lastTime: -1,
  phase: 0,
  legPhase: 0,
  burstEnv: 0,
  smoothK: 0,
  smoothOv: 0,
  smoothCh: 0,
  smoothTurn: 0,

  init(R) {
    if (this.ready || !R?.scene || !window.THREE || !window.TSL) return;
    const T = window.THREE;
    this.ready = true;
    this.group = new T.Group();
    this.group.frustumCulled = false;
    R.fxGroup.add(this.group);

    this.buildMachCones();
    this.buildGroundWake();
    this.buildLegBlur();
    this.buildRibbons();
    this.buildShockPool();
  },

  // Layer 1: Dual-shell Prandtl-Glauert volumetric Mach vapor cone + tight pressurized inner bow collar.
  // Grazing Fresnel suppresses the cone face directly behind Vee so her silhouette & hair stay razor sharp,
  // while the swept outer shock walls frame her like a jet breaking the sound barrier.
  buildMachCones() {
    const T = window.THREE, S = window.TSL;
    const { uv, uniform, vec3, float, sin, cos, exp, pow, abs, clamp, mix, smoothstep, mx_noise_float, normalView } = S;
    const white = Light.whiteNode();

    const makeConeMat = (inner) => {
      const m = new T.MeshBasicNodeMaterial({
        transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false,
      });
      m.blending = T.CustomBlending;
      m.blendSrc = T.OneFactor;
      m.blendDst = T.OneMinusSrcAlphaFactor;
      m.premultipliedAlpha = true;

      const uA = uniform(0), uPhase = uniform(0), uOver = uniform(0), uCharge = uniform(0), uGold = uniform(0);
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
      const nz = abs(normalView.z);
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

  // Layer 2: Swept volumetric ground-shear V-wake skimming the tarmac behind Vee's feet.
  buildGroundWake() {
    const T = window.THREE, S = window.TSL;
    const { uv, uniform, vec3, float, exp, pow, clamp, mix, smoothstep, mx_noise_float } = S;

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

    const uA = uniform(0), uPhase = uniform(0), uGold = uniform(0), uOver = uniform(0);
    const u = uv().x, v = uv().y;
    const n1 = mx_noise_float(vec3(u.mul(4.5).sub(uPhase.mul(4.2)), v.mul(3.0), float(1.7))).mul(0.5).add(0.5);
    const n2 = mx_noise_float(vec3(u.mul(11.0).sub(uPhase.mul(8.5)), v.mul(6.5), float(7.3))).mul(0.5).add(0.5);
    const turb = n1.mul(0.6).add(n2.mul(0.4));

    const envU = smoothstep(0.0, 0.08, u).mul(smoothstep(1.0, 0.22, u));
    const envV = smoothstep(0.0, 0.14, v).mul(smoothstep(1.0, 0.84, v));
    const crest = exp(v.sub(0.76).div(0.11).pow(2).negate()).mul(smoothstep(0.92, 0.05, u)).mul(mix(0.45, 1.0, turb));
    const skirt = smoothstep(0.34, 0.84, turb).mul(envU).mul(envV);

    const iceCol = vec3(0.66, 0.90, 1.0), goldCol = vec3(1.0, 0.78, 0.36);
    const tint = mix(iceCol, goldCol, uGold);
    const darkBody = vec3(0.02, 0.025, 0.04).mul(skirt).mul(float(1).sub(v.mul(0.55))).mul(0.78);
    const hotEdge = mix(tint, vec3(1, 1, 1), 0.45).mul(crest.mul(1.02).add(skirt.mul(0.28))).mul(float(1).add(uOver.mul(0.32)));

    const cov = clamp(skirt.mul(0.62).add(crest.mul(0.68)).mul(uA), 0, 0.76);
    m.colorNode = Light.whiteNode().mul(darkBody.add(hotEdge).mul(uA));
    m.opacityNode = cov;
    m.userData.u = { uA, uPhase, uGold, uOver };

    this.wakeMesh = new T.Mesh(geo, m);
    this.wakeMesh.visible = false;
    this.wakeMesh.frustumCulled = false;
    this.wakeMesh.renderOrder = 16;
    this.group.add(this.wakeMesh);
  },

  // Layer 3: High-speed anime leg-blur crescent smears rotating cleanly in Vee's left/right stride planes.
  buildLegBlur() {
    const T = window.THREE, S = window.TSL;
    const { uv, uniform, vec2, vec3, float, atan, length, sin, exp, clamp, mix, smoothstep, fract } = S;

    const m = new T.MeshBasicNodeMaterial({
      transparent: true, depthWrite: false, depthTest: true, side: T.DoubleSide, fog: false,
    });
    m.blending = T.CustomBlending;
    m.blendSrc = T.OneFactor;
    m.blendDst = T.OneMinusSrcAlphaFactor;
    m.premultipliedAlpha = true;

    const uA = uniform(0), uSpin = uniform(0), uGold = uniform(0);
    // Oval stride plane (longer fore-aft along X, lower vertical height along Y)
    const q = uv().mul(2).sub(1);
    const r = length(vec2(q.x.mul(0.95), q.y.mul(1.22)));
    const ang = atan(q.y, q.x).sub(uSpin);
    // Two razor-tapered opposing crescent arcs (never a full cartoon circle!)
    const arc = fract(ang.div(3.14159265));
    const sweep = smoothstep(0.06, 0.34, arc).mul(smoothstep(0.92, 0.44, arc));
    const ring = exp(r.sub(0.76).div(0.11).pow(2).negate()).mul(sweep);
    const innerRing = exp(r.sub(0.56).div(0.08).pow(2).negate()).mul(smoothstep(0.15, 0.55, arc)).mul(smoothstep(0.96, 0.62, arc));
    const rim = exp(r.sub(0.83).div(0.045).pow(2).negate()).mul(sweep);

    const tint = mix(vec3(0.68, 0.92, 1.0), vec3(1.0, 0.80, 0.38), uGold);
    const ink = vec3(0.012, 0.016, 0.028).mul(ring.mul(0.88).add(innerRing.mul(0.55)));
    const glow = mix(tint, vec3(1, 1, 1), 0.52).mul(rim.mul(1.25).add(innerRing.mul(0.35)));

    const cov = clamp(ring.mul(0.68).add(rim.mul(0.75)).add(innerRing.mul(0.38)).mul(uA), 0, 0.78);
    m.colorNode = Light.whiteNode().mul(ink.add(glow).mul(uA));
    m.opacityNode = cov;
    m.userData.u = { uA, uSpin, uGold };

    const geo = new T.PlaneGeometry(1.18, 0.86);
    geo.rotateY(Math.PI / 2); // plane lies in YZ (stride plane!)

    this.legRoot = new T.Group();
    this.legRoot.visible = false;
    this.legL = new T.Mesh(geo, m);
    this.legR = new T.Mesh(geo, m);
    this.legL.position.set(-0.16, 0.38, -0.08);
    this.legR.position.set(0.16, 0.38, -0.08);
    this.legL.renderOrder = 17;
    this.legR.renderOrder = 17;
    this.legL.frustumCulled = false;
    this.legR.frustumCulled = false;
    this.legRoot.add(this.legL, this.legR);
    this.group.add(this.legRoot);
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
    this.lastPos = null;
    this.burstEnv = 0;
    this.smoothK = 0;
    this.smoothOv = 0;
    this.smoothCh = 0;
    this.smoothTurn = 0;
    if (this.coneRoot) this.coneRoot.visible = false;
    if (this.wakeMesh) this.wakeMesh.visible = false;
    if (this.legRoot) this.legRoot.visible = false;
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
    if (this.legRoot) { this.legRoot.visible = on; this.legL.material.userData.u.uA.value = 0; }
    if (this.ribbonMesh) this.ribbonMesh.visible = on;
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
    const run = active ? P.vm?.run : null;
    const ovCh = active && typeof VeeMove !== 'undefined' && VeeMove.overCharging(P) ? clamp01(0.3 + 0.7 * (P.rushCharge || 0)) : 0;

    // Smooth procedural speed gates (100% zero at <= 11.4 m/s so approved Walk/Jog/Sprint stay completely untouched!)
    const targetK = active && (P.rush || sp > 12.0 || ovCh > 0.05) ? clamp01((sp - 11.5) / 11.5) : 0;
    const targetOv = active ? clamp01((sp - 20.5) / 15.5) : 0;
    const targetTurn = run?.active ? clamp(-run.turn, -3, 3) : 0;
    const rate = targetK > this.smoothK ? 11 : 7;
    this.smoothK += (targetK - this.smoothK) * (1 - Math.exp(-rate * dt));
    this.smoothOv += (targetOv - this.smoothOv) * (1 - Math.exp(-6 * dt));
    this.smoothCh += (ovCh - this.smoothCh) * (1 - Math.exp(-10 * dt));
    this.smoothTurn += (targetTurn - this.smoothTurn) * (1 - Math.exp(-10 * dt));
    this.burstEnv *= Math.exp(-5.5 * dt);

    const k = this.smoothK, ov = this.smoothOv, ch = this.smoothCh;
    const anyFx = active && (k > 0.015 || ch > 0.05);

    if (!anyFx) {
      this.coneRoot.visible = false;
      this.wakeMesh.visible = false;
      this.legRoot.visible = false;
      this.clearRibbons();
      this.lastPos = null;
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
    const rx = -uz, rz = ux;
    const yaw = Math.atan2(ux, uz);
    const gold = (P.rushBonus || 0) > 0 ? 1 : 0;
    const J = P.J;

    this.phase += dt * (1.2 + sp * 0.16);
    this.legPhase += dt * (16 + sp * 0.85);

    // 1. Update dual-shell Mach vapor cone & inner bow collar
    const coneVis = k > 0.06 || ch > 0.1;
    this.coneRoot.visible = coneVis;
    if (coneVis) {
      const chest = J.chest || J.hip;
      this.coneRoot.position.set(chest.x + ux * 0.24 * s, chest.y + 0.04 * s, chest.z + uz * 0.24 * s);
      this.coneRoot.rotation.set(0.06, yaw, clamp(this.smoothTurn * 0.12, -0.35, 0.35));
      const flare = 1 + 0.32 * ov + 0.28 * this.burstEnv - 0.16 * ch;
      this.coneOuter.scale.set(s * flare, s * (0.9 + 0.25 * ov), s * (0.95 + 0.42 * ov + 0.22 * this.burstEnv));
      this.coneInner.scale.set(s * (0.92 + 0.2 * ov - 0.12 * ch), s * 0.92, s * (0.95 + 0.3 * ov));

      const oU = this.coneOuter.material.userData.u;
      oU.uA.value = clamp01(k * 0.92 + this.burstEnv * 0.35 + ch * 0.28) * mfx;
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
    const wakeVis = k > 0.05;
    this.wakeMesh.visible = wakeVis;
    if (wakeVis) {
      this.wakeMesh.position.set(P.x, P.y, P.z);
      this.wakeMesh.rotation.set(0, yaw, 0);
      this.wakeMesh.scale.set(s * (0.85 + 0.38 * ov), s * (0.78 + 0.42 * ov), s * (0.85 + 0.52 * ov));
      const wU = this.wakeMesh.material.userData.u;
      wU.uA.value = clamp01(k * 0.95 + this.burstEnv * 0.25) * mfx;
      wU.uPhase.value = this.phase;
      wU.uGold.value = gold;
      wU.uOver.value = ov;
    }

    // 3. Update anime leg-blur crescent smears past ~16 m/s
    const legK = clamp01((sp - 15.5) / 10.5);
    this.legRoot.visible = legK > 0.02;
    if (this.legRoot.visible) {
      this.legRoot.position.set(P.x, P.y, P.z);
      this.legRoot.rotation.set(0, yaw, clamp(this.smoothTurn * 0.14, -0.35, 0.35));
      this.legRoot.scale.set(s, s, s * (1 + 0.25 * ov));
      const lU = this.legL.material.userData.u;
      lU.uA.value = legK * (0.52 + 0.34 * ov) * mfx;
      lU.uSpin.value = this.legPhase;
      lU.uGold.value = gold;
    }

    // 4. Update 4 continuous world-space curved GPU slipstream ribbons
    this.updateRibbons(R, P, J, ux, uz, rx, rz, s, k, ov, ch, gold, mfx);
  },

  updateRibbons(R, P, J, ux, uz, rx, rz, s, k, ov, ch, gold, mfx) {
    const camPos = R.camera.position;
    const drawn = typeof VG !== 'undefined' && P.vGrip !== VG.SHEATH;
    const tip = drawn && J.tip ? J.tip : J.haR;
    const anchors = [
      [tip.x - ux * 0.06, tip.y, tip.z - uz * 0.06],
      [J.shL.x - rx * 0.16 * s - ux * 0.08, J.shL.y + 0.01 * s, J.shL.z - rz * 0.16 * s - uz * 0.08],
      [J.shR.x + rx * 0.16 * s - ux * 0.08, J.shR.y + 0.01 * s, J.shR.z + rz * 0.16 * s - uz * 0.08],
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

      const n = pts.length;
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
      const baseW = rb.width * s * (0.75 + 0.65 * ov + 0.25 * this.burstEnv);
      const ribK = clamp01(alphaK * rb.boost);

      for (let i = 0; i < RIBBON_SEGS; i++) {
        const u = i / (RIBBON_SEGS - 1);
        const f = u * (n - 1);
        const i0 = Math.min(n - 2, Math.floor(f));
        const t = f - i0;
        const p0 = pts[i0], p1 = pts[i0 + 1];
        const px = p0[0] + (p1[0] - p0[0]) * t;
        const py = p0[1] + (p1[1] - p0[1]) * t;
        const pz = p0[2] + (p1[2] - p0[2]) * t;

        // Tangent along ribbon
        let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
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
        metaArr[o0] = u; metaArr[o0 + 1] = 0; metaArr[o0 + 2] = ribK;
        metaArr[o1] = u; metaArr[o1 + 1] = 1; metaArr[o1 + 2] = ribK;
      }
    }
    this.ribbonMesh.visible = anyDrawn && alphaK > 0.01;
    if (this.ribbonMesh.visible) {
      this.ribbonMesh.geometry.attributes.position.needsUpdate = true;
      this.ribbonMesh.geometry.attributes.aMeta.needsUpdate = true;
    }
  },
};
