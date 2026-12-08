// The fight's effects on the WebGPU renderer (2026-11-22). Not the old look carried across: drawn new, at the user's word ("if its a
// webgpu thing then lets just make new and better ones"). The look they asked for: "a mix, both sharp and graphic and hot and bright",
// with the Combat Gods films as the teacher of good effects work (their timing and shapes: docs/COMBAT_GODS_VOCABULARY.md), and
// "our colors, and particles and what not should be according to our game" (the films are all white; ours are the game's own).
//
// Redrawn as real things (2026-11-23), at the user's word: the drawn look below "looks a bit cartoonish since transition to WebGPU, none
// of it feels like it belongs in our game". The action stays as big, hot and fast as it was; what it is made of is real, as the places
// and the light are ("our story is realistic, our action is bullshit insane fun").
//
// The game goes on making effects as it always has (js/fx.js: FX.spark, FX.ring, FX.star ... into FX.list, a blade's trail in rig.js
// Smear); this draws them, so every hero, enemy and place gets them without a change of its own.
//  - Light is light (hotMaterial): whatever gives it off is a light in the camera's terms (Light.whiteNode, js/webgpu/light.js), a core
//    past white so the bloom takes it, its shape a lens's: soft, never outlined. A clash is the flash of the contact, not a drawn star; a
//    spark is hot metal, coloured by its heat and dimming as it cools; a clash's dots fly as sparks. The hottest few light the world.
//  - Matter is matter (matterMaterial): dust, smoke, a gun's cloud, blood and ink are lit by the place's own lights, the sun's shadows
//    included, soft-edged and shaded round. A ring on the floor is the floor's dust thrown out by the shock; a ring in the air is faint.
//  - Timed as it happens: every frame (no holds on a film's frames), no anime flare, a blade's trail a soft blur.
//  - Colour: the caller's for light (Vee's warm whites and gold, Clyde's steel, the parry's cyan, a tell's red or gold), the surface's for
//    dust, the blackbody's for sparks.
import { Light } from './light.js';
import { Rubble } from './rubble.js';
import { SpeedFX } from './speedfx.js';

// the club slice (?slice=club, 2026-11-28; dev/targets/club_fight_close.jpg): a clash as the target draws it, over the game's own (its
// star, flare and sparks stay): one razor-thin shock ring, white going ice-cyan, and a tight burst of hot-white sparks at the contact; and every Taken enemy's eyes blazing blue, the implant's ring behind the ear
const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
const Slice = {
  install() {
    FX.muzzleBlast = (pts, dir, s, nuke) => this.muzzleBlast(pts, dir, s, nuke);
    const clash = FX.clash.bind(FX);
    FX.clash = (x, y, z, k = 1, accent = '#ffffff') => {
      clash(x, y, z, k, accent);
      Slice.shock(x, y, z, k);
      // (a tight burst of hot-white sparks at the blade's contact, thrown out all round it, short and fine)
      FX.burst(x, y, z, Math.round(14 * k), { dir: [0, 0.25, 0], spread: 1, speed: [3, 10], colors: ['#ffffff', '#ffffff', '#eaf8ff'], life: [0.05, 0.16], width: [0.007, 0.016], grav: 6, drag: 6 });
    };
  },
  shocks: [],
  // the shock (2026-11-28, second pass after review: the two hoops read as opaque hula-hoops): one razor-thin ring facing the camera, opening
  // fast from the contact, white on its inside edge going ice-cyan out, a soft falloff either side, additive; gone in a tenth of a second
  // (o, wave 5: normal: the ring square to that way, not facing the camera (the blast's pressure ring); warm: white going amber; life; w:
  // its thickness, as a share of the clash's)
  shock(x, y, z, k, o = {}) {
    const THREE = window.THREE, S = window.TSL; if (!R.scene || !S) return;
    if (!this.mat) {
      const { uv, uniform, vec3, float, exp, length, smoothstep, mix } = S, white = Light.whiteNode();
      this.mk = (warm) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fog: false });
        const uR = uniform(0.1), uW = uniform(0.012), uA = uniform(1), d = length(uv().mul(2).sub(1)), x = d.sub(uR);
        const core = exp(x.div(uW).pow(2).negate()), halo = exp(x.div(uW.mul(6)).pow(2).negate()).mul(0.16);
        const col = mix(vec3(2.6, 2.6, 2.6), warm ? vec3(2.5, 1.25, 0.45) : vec3(0.55, 1.5, 2.4), smoothstep(uW.negate(), uW.mul(3), x));
        m.colorNode = col.mul(core.add(halo)).mul(uA).mul(white); m.opacityNode = float(1); m.userData.u = { uR, uW, uA }; return m; };
      this.mat = true; }
    const m = new THREE.Mesh(this.geo || (this.geo = new THREE.PlaneGeometry(2, 2)), this.mk(!!o.warm));
    if (o.normal) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.normal);
    m.position.set(x, y, z); m.scale.setScalar(0.62 * k); m.renderOrder = 20; m.frustumCulled = false; R.scene.add(m); this.shocks.push({ m, t0: Time.real, life: o.life || 0.13, fixed: !!o.normal, w: o.w || 1 }); // (on the real clock: a hit-stop holds the fight, not the shock)
  },
  shocksTick() {
    const q = R.camera.quaternion;
    for (const s of this.shocks) { const u = Math.min(1, Math.max(0, Time.real - s.t0) / s.life), e = 1 - (1 - u) ** 3, U = s.m.material.userData.u; if (!s.fixed) s.m.quaternion.copy(q);
      U.uR.value = 0.08 + 0.86 * e; U.uW.value = (0.006 + 0.01 * (1 - u)) * s.w; U.uA.value = (1 - u) ** (s.fixed ? 2.2 : 1.4);
      if (u >= 1) { R.scene.remove(s.m); s.m.material.dispose(); s.dead = true; } }
    if (this.shocks.some((s) => s.dead)) this.shocks = this.shocks.filter((s) => !s.dead);
  },
  // the Bulkhead's Triple-Bore Breach Blast going off (wave 5, js/clubslice.js Kit.blastFx; the user: "Clyde's sword gunslab shoots
  // nothing"): at each of its three mouths a fire cone thrown forward along the shot (a white-hot core inside an amber flame tearing to
  // orange at its far end, soft at its edges, open for a few hundredths of a second, then gone in a tenth), a pressure ring square to
  // the shot just off the muzzle, and an amber light on Clyde, the floor and whoever is in front for ~120 ms. A Breach (nuke): all of it
  // bigger and longer, with a wall of fire fanned across the floor ahead and a second ring. Cones from a pool made once (and drawn once
  // in the renderer's burn, so the first shot compiles nothing)
  cones: [], live: [], flashes: [],
  coneMat() {
    const THREE = window.THREE, S = window.TSL, { uv, uniform, vec3, float, exp, smoothstep, mix, mx_noise_float, normalView, abs, pow } = S, white = Light.whiteNode();
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fog: false });
    const uA = uniform(0), uP = uniform(0), uSeed = uniform(0), uCore = uniform(0), t = float(1).sub(uv().y); // (t: 0 at the mouth, 1 at the far end)
    const n = mx_noise_float(vec3(uv().x.mul(7), t.mul(3.5).sub(uP.mul(6)), uSeed)).mul(0.5).add(0.5);
    const shape = exp(t.mul(mix(float(2.4), float(4.5), uCore)).negate()).mul(mix(float(0.45), float(0.85), uCore).add(n.mul(mix(float(0.75), float(0.25), uCore)))).mul(smoothstep(float(1), float(0.55), t));
    const edge = mix(float(0.55), float(1), pow(abs(normalView.z), float(1.3))); // (softer at the edges the camera sees past; seen down its length, still bright)
    const hot = vec3(2.7, 2.3, 1.7), amber = vec3(2.1, 0.88, 0.24), red = vec3(1.2, 0.26, 0.05);
    const col = mix(mix(hot, amber, smoothstep(float(0.03), float(0.32), t.add(uCore.mul(-0.25)))), red, smoothstep(float(0.45), float(0.95), t));
    m.colorNode = col.mul(shape).mul(edge).mul(uA).mul(white); m.opacityNode = float(1); m.userData.u = { uA, uP, uSeed, uCore }; return m;
  },
  cone() {
    const THREE = window.THREE; let c = this.cones.find((q) => !q.busy); if (c) return c; if (this.cones.length >= 32) return null;
    if (!this.coneGeo) { this.coneGeo = new THREE.CylinderGeometry(0.1, 1, 1, 20, 6, true); this.coneGeo.translate(0, -0.5, 0); } // (its mouth at the origin, opening down -y)
    const m = new THREE.Mesh(this.coneGeo, this.coneMat()); m.frustumCulled = false; m.renderOrder = 19; m.visible = false; R.scene.add(m);
    c = { m, busy: false }; this.cones.push(c); return c;
  },
  warm(on) { if (!R.scene || !window.TSL) return; if (on && !this.cones.length) for (let i = 0; i < 12; i++) this.cone(); for (const c of this.cones) if (!c.busy) { c.m.visible = on; c.m.material.userData.u.uA.value = 0; } },
  muzzleBlast(pts, dir, s = 1, nuke = false) {
    const THREE = window.THREE; if (!R.scene || !window.TSL) return;
    const D = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize(), down = new THREE.Vector3(0, -1, 0), t0 = Time.real;
    const fire = (p, d, len, rad, core, life, delay = 0) => { const c = this.cone(); if (!c) return; c.busy = true; const m = c.m;
      m.position.set(p[0], p[1], p[2]); m.quaternion.setFromUnitVectors(down, d); m.visible = true; const U = m.material.userData.u; U.uSeed.value = Math.random() * 50; U.uCore.value = core; U.uA.value = 0;
      this.live.push({ c, t0: t0 + delay, len, rad, life }); };
    const L = nuke ? 4.6 * s : 2.9, Rd = nuke ? 0.9 * s : 0.62, life = nuke ? 0.22 : 0.12;
    for (const p of pts) {
      const d = D.clone(); d.x += (Math.random() - 0.5) * 0.05; d.y += (Math.random() - 0.5) * 0.05; d.normalize();
      fire(p, d, L, Rd, 0, life); fire(p, D, L * 0.55, Rd * 0.42, 1, life * 0.8); // (the flame; inside it the white-hot core)
    }
    const m = pts[1], o = [m[0] + D.x * 0.35, m[1] + D.y * 0.35, m[2] + D.z * 0.35];
    this.shock(o[0], o[1], o[2], nuke ? 3.1 * s : 2.0, { normal: D, warm: true, life: nuke ? 0.17 : 0.11, w: 1.35 });
    if (nuke) { this.shock(o[0] + D.x * 1.4, o[1] + D.y * 1.4, o[2] + D.z * 1.4, 4.6 * s, { normal: D, warm: true, life: 0.24, w: 1.8 });
      // the wall of fire: five tongues fanned across the floor ahead, low, long
      for (let i = -2; i <= 2; i++) { const a = i * 0.21, d = new THREE.Vector3(D.x * Math.cos(a) - D.z * Math.sin(a), -0.05, D.x * Math.sin(a) + D.z * Math.cos(a)).normalize();
        fire([m[0], Math.max(m[1] - 0.35, m[1] * 0.5), m[2]], d, 7.5 * s, 1.5 * s, 0, 0.34, 0.02 + Math.abs(i) * 0.015); } }
    this.flashes.push({ x: m[0] + D.x * 0.8, y: m[1] + 0.2, z: m[2] + D.z * 0.8, t0, life: nuke ? 0.20 : 0.11, w: nuke ? 5.5 : 3.2 });
  },
  conesTick() {
    for (const q of this.live) { const u = (Time.real - q.t0) / q.life, m = q.c.m, U = m.material.userData.u;
      if (u < 0) { U.uA.value = 0; continue; }
      const open = Math.min(1, u / 0.22), e = 1 - (1 - open) ** 3; // (thrown out in its first fifth, then held and burnt away)
      m.scale.set(q.rad * (0.55 + 0.45 * e), q.len * (0.35 + 0.65 * e), q.rad * (0.55 + 0.45 * e)); U.uP.value = u; U.uA.value = u >= 1 ? 0 : (u < 0.15 ? 1 : (1 - (u - 0.15) / 0.85) ** 1.6);
      if (u >= 1) { m.visible = false; q.c.busy = false; q.dead = true; } }
    if (this.live.some((q) => q.dead)) this.live = this.live.filter((q) => !q.dead);
    for (const f of this.flashes) { const u = (Time.real - f.t0) / f.life; if (u >= 1) { f.dead = true; continue; } Effects.beams.push([f.x, f.y, f.z, '#ffa850', f.w * (1 - u * u)]); }
    if (this.flashes.some((f) => f.dead)) this.flashes = this.flashes.filter((f) => !f.dead);
  },
  frame() {
    this.shocksTick(); this.conesTick();
    if (typeof Enemies === 'undefined') return; const THREE = window.THREE;
    for (const e of Enemies.list) {
      const f = e.fig, eye = f && f.eye; if (!eye || eye.userData.taken) continue;
      (f.group || eye.parent).traverse((o) => { const u = o.material && o.material.uniforms; if (u && u.uTaken) u.uTaken.value = 1; }); // (their bodies Taken: the overload's veins)
      eye.userData.taken = true; if (f.kind === 'taken') { eye.visible = false; continue; } // (the cast's Taken carry their eyes and the implant in their own body: js/cast.js CAST.taken)
      eye.material.color.set('#7cc8ff').multiplyScalar(3.2); eye.scale.set(1.3, 1.6, 1); // (blazing: past white, so it blooms)
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5fb4ff').multiplyScalar(2.6) }), other = new THREE.Mesh(eye.geometry, eye.material);
      other.position.set(-0.055, 0, 0); eye.add(other); // (the other eye: the glint sits right of the face's middle)
      const ring = new THREE.Mesh(this.ring || (this.ring = new THREE.TorusGeometry(0.032, 0.007, 4, 20)), m); ring.position.set(0.075, 0.005, -0.1); ring.rotation.y = Math.PI / 2; ring.scale.set(1 / 1.3, 1 / 1.6, 1); eye.add(ring);
    }
  },
};
const HOT = 3.4; // a core, in the camera's whites: well past white, so it blooms
const HALO = 1.05; // the colour round a core
const T_FLAME = 10; // (this renderer's own kind: a flame, hotMaterial)
const SPARK_PX = 1.4; // a spark or a line is never drawn thinner than this many pixels (thinner breaks into dots), its light kept the same

const step = (age) => Math.max(0, age);
const _tc = [0, 0, 0];
// a stepped particle's drawn state (FX.tl step): its fields as they were on its last stepped frame, counted from its own birth (never the
// clock's own phase, or a whole wake would freeze together and read as lag); a field the draw sets (a seed) stays on the copy
function stepView(p) { const b = Math.floor((FX.frame - p.f0) / p.step); if (!p._d || p._db !== b) { p._d = Object.assign(p._d || {}, p); p._d._d = null; p._db = b; } return p._d; } // (an age as it is: they were held on the films' 24 frames a second, which read as drawn)

export const Effects = {
  installed: false, lights: [], lit: null, pxK: null, fires: [], beams: [],

  // once, when the renderer starts (before any place is built, so the lights a place compiles with are already there): four lights the
  // effects carry. They stay in the scene for good, dark until an effect needs them (adding a light later recompiles every material)
  setup(R) {
    const T = window.THREE;
    for (let i = 0; i < 4; i++) { const l = new T.PointLight('#ffffff', 0, 12, 2); l.castShadow = false; R.scene.add(l); this.lights.push(l); }
  },

  // each frame, before the frame is drawn
  frame(R) {
    if (!this.installed && typeof FX !== 'undefined' && FX.add_) this.install(R);
    if (!this.installed) return;
    if (SLICE) Slice.frame();
    this.lit.value = typeof FX !== 'undefined' ? FX.lit : 1;
    const cam = R.camera; this.pxK.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(1, R.renderer.domElement.height || 720);
    this.light(R);
    this.physics();
    SpeedFX.frame(R);
  },

  // What flies meets the world (WebGPU only; FX.update moves everything, this is what it lacked): a spark that reaches the floor bounces
  // off it, losing most of its fall and some of its run, skids, and the hottest break in two as they strike (a grinder's sparks off
  // concrete); a drop of blood or ink that lands throws a few small droplets round its splat. Each spark's floor is found once, where it
  // was thrown (a fight's floor is flat for a spark's flight)
  physics() {
    const L = FX.list, n = L.length, cap = 2600;
    for (let i = 0; i < n; i++) {
      const p = L[i];
      if (p.spark && p.vx !== undefined && !p.slash) {
        if (p.gy === undefined) { const g = World.groundAt(p.x, p.z, p.y + 0.3); p.gy = Number.isFinite(g) && p.y - g < 6 ? g : null; }
        if (p.gy === null || p.y >= p.gy || p.vy >= 0) continue;
        p.y = p.gy + 0.004; p.vy = -p.vy * 0.32; p.vx *= 0.7; p.vz *= 0.7; p.hits = (p.hits || 0) + 1;
        const heat = p.life / p.max, sp = Math.hypot(p.vx, p.vz);
        if (p.hits <= 1 && heat > 0.5 && sp > 3 && !p.tl && L.length < cap && Math.random() < 0.3) { const a = Math.atan2(p.vz, p.vx) + crand(-0.9, 0.9), k = crand(0.5, 0.9);
          FX.spark(p.x, p.y, p.z, Math.cos(a) * sp * k, Math.abs(p.vy) * crand(0.6, 1.4) + crand(0.3, 1.2), Math.sin(a) * sp * k, { color: p.color, life: p.life * crand(0.5, 0.8), width: p.width * 0.7, drag: p.drag, grav: p.grav, len: p.len }); L[L.length - 1].hits = p.hits; }
      } else if (p.slash && p.width >= 0.06 && !p.sprayed && p.life <= p.max) { // a Counter's cut, as it opens: hot shavings thrown off along it
        p.sprayed = true; if (L.length >= cap) continue;
        const dx = p.x2 - p.x1, dy = p.y2 - p.y1, dz = p.z2 - p.z1;
        for (let j = 0, m = 5 + Math.round(p.width * 30); j < m; j++) { const u = Math.random(), v = crand(3, 9), a = Math.random() * TAU, b = crand(-0.6, 0.9);
          FX.spark(p.x1 + dx * u, p.y1 + dy * u, p.z1 + dz * u, Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v + 1, Math.sin(a) * Math.cos(b) * v, { color: p.color, life: crand(0.3, 0.7), width: 0.02, drag: 2.5, grav: 12, len: 0.035 }); }
      } else if (p.t === T_BLOB && p.floor && !p.splashed && p.grav === 0 && p.vx === 0) {
        p.splashed = true; if (p.r < 0.03 || L.length >= cap) continue;
        for (let j = 0, m = 2 + Math.floor(Math.random() * 3); j < m; j++) { const a = Math.random() * TAU, v = crand(0.8, 2.4), l = crand(0.3, 0.6);
          FX.p({ t: T_BLOB, x: p.x, y: p.y + 0.02, z: p.z, vx: Math.cos(a) * v, vy: crand(0.8, 1.8), vz: Math.sin(a) * v, r: p.r * crand(0.25, 0.45), life: l, max: l, color: p.color, alpha: 1, grav: 14, drag: 1, add: false, floor: true, splashed: true }); }
      }
    }
  },

  // the burn (WGPU.warm): every effect mesh drawn once, an invisible instance where it has none
  warmOn() {
    if (!this.installed) return null;
    const keep = [];
    for (const S of [FX.add_, FX.norm_]) { keep.push([S.g, S.g.instanceCount]); if (!S.g.instanceCount) { S.at.iCol.array[3] = 0; S.at.iCol.needsUpdate = true; S.g.instanceCount = 1; } }
    const G = FX.ghostMesh; keep.push([G, G.count]); if (!G.count) G.count = 1;
    // the blades' trails: their own material from the start (it is put on at a trail's first update, which a burn's stage never runs)
    for (const s of [typeof Player !== 'undefined' && Player.smear, ...(typeof Enemies !== 'undefined' ? Enemies.list.map((e) => e.smear) : [])]) if (s && !s.gpu) { s.gpu = true; tintAttr(s.g, s.max * 2); s.mesh.material = smearMaterial(); if (s.ghost) { tintAttr(s.ghost.g, s.max * 2); s.ghost.mesh.material = smearMaterial(); } }
    if (Fans.mesh) Fans.mesh.visible = true;
    SpeedFX.warm(true);
    if (SLICE) Slice.warm(true); // (the blast's fire cones: js/clubslice.js, wave 5)
    // the rubble and the chips: one piece each, at no size, so their rock material is built before the first blow
    for (const M of [typeof Breakables !== 'undefined' && Breakables.rubbleMesh, FX.shardMesh]) if (M && !M.count) { keep.push([M, 0]); M.setMatrixAt(0, _zeroM || (_zeroM = new window.THREE.Matrix4().makeScale(0, 0, 0))); M.instanceMatrix.needsUpdate = true; M.count = 1; }
    // the scars (js/webgpu/scars.js): one mark, faded to nothing, so both their draws are built before the first blow
    if (typeof Impact !== 'undefined') { if (!Impact.sys) Impact.init(); const g = Impact.sys.g; keep.push([g, g.instanceCount]); if (!g.instanceCount) { Impact.sys.at.iC.array[1] = 0; Impact.sys.at.iC.needsUpdate = true; g.instanceCount = 1; } }
    return keep;
  },
  warmOff(keep) { SpeedFX.warm(false); if (SLICE) Slice.warm(false); if (keep) for (const [o, n] of keep) { if (o.isInstancedBufferGeometry) o.instanceCount = n; else o.count = n; } },

  // the game's effects drawn by this: its two quad systems get the new materials, its upload is this one, a blade's trail is drawn here
  install(R) {
    this.installed = true;
    const TSL = window.TSL;
    this.lit = TSL.uniform(1); this.pxK = TSL.uniform(0.0015);
    FX.add_.mesh.material = hotMaterial(this);
    FX.norm_.mesh.material = matterMaterial(this); FX.norm_.mesh.receiveShadow = true;
    const gm = FX.ghostMesh.material; FX.ghostMesh.material = ghostMaterial(); gm.dispose();
    FX.sync = syncFx;
    Fans.init(R);
    SpeedFX.init(R);
    FX.machShock = (...a) => SpeedFX.shock(...a);
    const fxReset = FX.reset.bind(FX);
    FX.reset = () => { fxReset(); SpeedFX.reset(); };
    translate();
    Rubble.install();
    if (SLICE) Slice.install();
    if (typeof Smear !== 'undefined') { Smear.prototype.update = smearUpdate; Smear.prototype.crescent = function () { return smearUpdate.call(this, null, 0); }; }
  },

  // the light the effects give: the contact's flash (LightRig, as the game always set it) in candela, and the two strongest effects alive
  light(R) {
    const fi = typeof LightRig !== 'undefined' ? LightRig.flashI : 0;
    // (a light at the effect itself sits inside the body it struck and burns it white, as the first try did: each goes 0.6 m from the
    // effect toward the camera, where it lights the faces the camera sees round it)
    const cam = R.camera.position, toward = (x, y, z, out) => { const dx = cam.x - x, dy = cam.y - y, dz = cam.z - z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(0.6, d * 0.5) / d; out.set(x + dx * k, y + dy * k, z + dz * k); };
    if (R.flashLight && typeof LightRig !== 'undefined') { R.flashLight.intensity = SLICE ? Math.min(95, fi * 55) : fi * 90; toward(LightRig.flashPos.x, LightRig.flashPos.y, LightRig.flashPos.z, R.flashLight.position); }
    // the strongest four: a flash, a big glow, a ring's energy (a charge or a shock lights the floor round it in its colour, low, where
    // its hoop was drawn), weighed by how bright, how big and how fresh
    const best = [];
    for (const p of FX.list) {
      if (!p.add || p.weld || (p.vx !== undefined && Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz) > 0.3)) continue;
      if (p.slash && p.width >= 0.06 && p.life <= p.max) { const a = clamp01(p.life / p.max), w = a * Math.min(2, Math.hypot(p.x2 - p.x1, p.y2 - p.y1, p.z2 - p.z1) * 0.25); if (best.length < 4 || w > best[3].w) { best.push({ p: { x: (p.x1 + p.x2) / 2, y: (p.y1 + p.y2) / 2, z: (p.z1 + p.z2) / 2, color: p.color }, w, ground: false }); best.sort((u, v) => v.w - u.w); if (best.length > 4) best.pop(); } continue; } // (a Counter's cut: light along it)
      if (p.t === T_GROUND_RING && p.r1 < p.r0) continue; // (a ring closing in is a charge gathering: the air drawn in, no light of its own: it was a gold spotlight under the hero)
      const ground = p.t === T_GROUND_RING, big = p.burn || ground || p.t === T_STAR || p.t === T_RING || (p.t === T_GLOW && p.r > 0.08); if (!big) continue;
      const col = typeof p.color === 'string' ? linRGB(p.color) : p.color, peak = Math.max(col[0], col[1], col[2]), a = clamp01(p.life / p.max);
      const rad = p.r0 !== undefined ? lerp(p.r0, p.r1, Ease[p.ease || 'outCubic'](1 - a)) : p.r || 0.3;
      const w = a * Math.min(3, peak) * Math.min(ground ? 2.2 : 1.4, rad) * (ground ? 0.9 * Math.max(0, 1 - (1 - a) * 3) : p.burn ? 0.6 : 1); // (a shock lights the floor only as it leaves: a flash, not a pool)
      if (best.length < 4 || w > best[3].w) { best.push({ p, w, ground }); best.sort((u, v) => v.w - u.w); if (best.length > 4) best.pop(); }
    }
    // a fire in the air (the dragon): its head and middle are lights, the strongest there are
    for (const [hd, md, fa] of this.fires) for (const q of [hd, md]) best.unshift({ p: { x: q[0], y: q[1], z: q[2], color: '#ff7a30' }, w: 1.2 * fa, ground: false });
    for (const [x, y, z, color, w] of this.beams) best.push({ p: { x, y, z, color }, w, ground: false });
    this.beams.length = 0; best.sort((u, v) => v.w - u.w); best.length = Math.min(best.length, 4);
    const L = this.lights;
    for (let i = 0; i < L.length; i++) {
      const l = L[i], b = best[i]; if (!b) { l.intensity = 0; continue; }
      const p = b.p, col = typeof p.color === 'string' ? linRGB(p.color) : p.color, m = Math.max(col[0], col[1], col[2], 1e-3);
      if (b.ground) l.position.set(p.x, p.y + 0.35, p.z); else toward(p.x, p.y, p.z, l.position);
      l.color.setRGB(col[0] / m, col[1] / m, col[2] / m); l.intensity = SLICE ? Math.min(115, 76 * b.w) : 130 * b.w;
    }
    this.ripples(R); this.fires.length = 0;
  },

  // the air a shock passes through, bent (js/webgpu/screen.js draws it): a ring in the air and a clash's flash each push the picture
  // outward in a band that grows with them; the six strongest, in the screen's terms (centre, radius, how hard)
  ripples(R) {
    const out = FX.ripples || (FX.ripples = []), cam = R.camera, asp = cam.aspect || 1.7, v = (_rv ||= new window.THREE.Vector3()), e = (_re ||= new window.THREE.Vector3()), list = [];
    out.length = 0; cam.updateMatrixWorld(); const right = e.setFromMatrixColumn(cam.matrixWorld, 0);
    for (const p of FX.list) {
      if (p.t !== T_RING && p.t !== T_STAR) continue;
      const a = clamp01(p.life / p.max), u = 1 - a;
      const r = p.t === T_RING ? lerp(p.r0, p.r1, Ease[p.ease || 'outCubic'](u)) : p.r * (0.4 + 3.5 * Ease.outCubic(u));
      v.set(p.x, p.y, p.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.6 || Math.abs(v.y) > 1.6) continue;
      const cx = v.x * 0.5 + 0.5, cy = v.y * 0.5 + 0.5;
      v.set(p.x + right.x * r, p.y + right.y * r, p.z + right.z * r).project(cam);
      const rr = Math.abs(v.x * 0.5 + 0.5 - cx) * asp; if (rr < 0.004 || rr > 1.5) continue;
      list.push([cx, cy, rr, a * (p.t === T_RING ? 0.55 : 0.4) * Math.min(1, 0.4 + (p.thick || 0.06) * 8)]);
    }
    for (const [hd, md, fa] of this.fires) for (const q of [hd, md]) { v.set(q[0], q[1] + 0.8, q[2]).project(cam); if (v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2) list.push([v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0.04 + 0.02 * Math.sin(performance.now() * 0.01), 0.18 * fa]); } // (heat shimmer over the fire)
    for (const q of FX.rips || []) { const u = clamp01(q.t / q.life), r = lerp(q.r0, q.r1, Ease.outCubic(u)); v.set(q.x, q.y, q.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.6 || Math.abs(v.y) > 1.6) continue; // (FX.ripple: a band of its own, Vee's cue sheets)
      const cx = v.x * 0.5 + 0.5, cy = v.y * 0.5 + 0.5; v.set(q.x + right.x * r, q.y + right.y * r, q.z + right.z * r).project(cam); const rr = Math.abs(v.x * 0.5 + 0.5 - cx) * asp; if (rr < 0.004 || rr > 1.5) continue;
      list.push([cx, cy, rr, q.a * (1 - u) ** 1.5 + 1e-4]); }
    list.sort((x, y) => y[3] - x[3]); for (let i = 0; i < Math.min(6, list.length); i++) out.push(list[i]);
  },
};
let _rv = null, _re = null, _zeroM = null;

// ── the quads: every spark, flash, puff, drop and ring the game makes ───────────────────────────────────────────────────────────────
// Each is one instance of a quad: where (iPos), a direction for one that is drawn along it (iDir), its size (iSize), colour and
// alpha (iCol: linear, past 1 for a hot one), and iMisc: its kind, its turn (a needle's: 0 a line, 1 a spark) and one more (a ring's
// thickness, a spark's heat, a puff's age).
// where a quad's corner is: along its direction (a needle), flat on the ground (a ring or a splat), or facing the camera
function quadCorner(E) {
  const TSL = window.TSL, { attribute, positionGeometry, cameraPosition, cameraWorldMatrix, vec2, vec3, normalize, cross, dot, cos, sin, select, length, max, varying } = TSL;
  const iPos = attribute('iPos', 'vec3'), iDir = attribute('iDir', 'vec3'), iSize = attribute('iSize', 'vec2'), iMisc = attribute('iMisc', 'vec3');
  // a needle's width: never under SPARK_PX pixels at its distance; its light spread over the wider shape (thin: the share it keeps)
  const wMin = E.pxK.mul(length(iPos.sub(cameraPosition))).mul(SPARK_PX * 0.5), wDraw = max(iSize.y, wMin), thin = varying(iSize.y.div(wDraw));
  const p = positionGeometry.xy, type = iMisc.x;
  const camR = cameraWorldMatrix.element(0).xyz, camU = cameraWorldMatrix.element(1).xyz;
  const side = normalize(cross(iDir, normalize(cameraPosition.sub(iPos))));
  const along = iPos.add(iDir.mul(p.x.mul(iSize.x))).add(side.mul(p.y.mul(wDraw)));
  const c = cos(iMisc.y), s = sin(iMisc.y);
  const q = vec2(c.mul(p.x).sub(s.mul(p.y)), s.mul(p.x).add(c.mul(p.y))).mul(iSize.x.mul(2));
  const bill = iPos.add(camR.mul(q.x)).add(camU.mul(q.y));
  const ground = iPos.add(vec3(p.x, 0, p.y).mul(iSize.x.mul(2)));
  const flat = type.greaterThan(4.5).and(type.lessThan(5.5)).or(type.greaterThan(8.5).and(type.lessThan(9.5))); // (a floor ring, a splat; never a flame, which stands)
  return { wp: select(flat, ground, select(dot(iDir, iDir).greaterThan(1e-4), along, bill)), thin, flat };
}

// What gives off light: added to the frame, in the camera's units (a core past white, so the bloom takes it). Every shape is a light's
// shape as a lens sees it: a point a gaussian round a hot core, a moving point a streak soft across and at both ends (a camera's blur of
// it). A spark is hot metal: its colour is its heat (a blackbody, near 3000 K white-yellow as it leaves, through orange to a dull red at
// 1000 K), its light falling as it cools; the caller's colour only tints it. Everything else keeps the caller's colour.
function hotMaterial(E) {
  const T = window.THREE, TSL = window.TSL;
  const { attribute, uv, cameraProjectionMatrix, cameraViewMatrix, vec2, vec3, vec4, float, dot, select, Fn, If, abs, max, length, exp, pow, mix, clamp, smoothstep, mx_noise_float, time } = TSL;
  const iSize = attribute('iSize', 'vec2'), iCol = attribute('iCol', 'vec4'), iMisc = attribute('iMisc', 'vec3');
  const white = Light.whiteNode(), K = quadCorner(E);
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
  m.blending = T.AdditiveBlending;
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(K.wp, 1)));
  const shape = Fn(() => {
    const st = uv(), c = st.sub(0.5), r = length(c).mul(2), r2 = r.mul(r), type = iMisc.x, ay = abs(c.y).mul(2);
    const a = float(0).toVar(), core = float(0).toVar(), temp = float(-1).toVar();
    If(type.greaterThan(9.5), () => { // a flame: a tongue of burning gas licking up, torn by turbulence that rises through it; its light is its heat
      const q = c.mul(2), sd = iSize.y, up = q.y.max(0);
      const n = mx_noise_float(vec3(q.x.mul(2.6), q.y.mul(0.9).sub(time.mul(2.4)), sd)).mul(0.65).add(mx_noise_float(vec3(q.x.mul(6.1), q.y.mul(2.2).sub(time.mul(4.6)), sd.add(9))).mul(0.35)); // (turbulence stretched up: a flame's tears run upward)
      const body = iMisc.y.greaterThan(0.5); // (1: a body of fire, a billow that merges with its neighbours, not a lone tongue)
      const d = select(body, length(vec2(q.x.mul(float(1.05).add(up.mul(0.5))), q.y.mul(0.85).add(0.1))), length(vec2(q.x.mul(float(1.6).add(up.mul(1.8))), q.y.mul(0.62).add(0.32)))); // (a tongue: narrow, taller than wide, its base low in the quad)
      const dens = clamp(float(1).sub(d).add(n.mul(0.55)).sub(up.mul(0.15)), 0, 1);
      temp.assign(pow(dens, 1.3).mul(iMisc.z)); a.assign(smoothstep(0.02, 0.45, dens));
    }).ElseIf(type.lessThan(0.5), () => { // a glow: light in the air round a point (its core stays a point however wide the glow)
      const k = clamp(float(0.03).div(iSize.x.max(1e-3)), 0.06, 0.6);
      a.assign(exp(r2.mul(-7)).mul(0.7)); core.assign(exp(r.div(k).pow(2).mul(-2.5)).mul(float(1).sub(iMisc.z))); // (iMisc.z 1: a haze of light, no point in it)
    }).ElseIf(type.lessThan(1.5), () => { // a clash: the flash of the contact, a point white-hot inside a short falloff
      a.assign(exp(r2.mul(-14)).mul(0.55).add(exp(r.mul(-7)).mul(0.08))); core.assign(exp(r2.mul(-160)));
    }).ElseIf(type.lessThan(5.5), () => { // a ring in the air: the air struck, a faint soft band going out (no line of light)
      const th = iMisc.z.max(0.012).mul(2.5), d = r.sub(float(1).sub(th));
      a.assign(exp(d.div(th).pow(2).negate()).mul(0.2).mul(float(1).sub(smoothstep(0.94, 1, r))));
    }).ElseIf(type.lessThan(6.5), () => { // a needle: a spark's streak, or a line in the air; soft across, soft at both ends
      const u = st.x, ends = smoothstep(0, 0.14, u).mul(float(1).sub(smoothstep(0.88, 1, u)));
      const lead = select(iMisc.y.greaterThan(0.5).and(iMisc.y.lessThan(1.5)), u.mul(0.65).add(0.35), select(iMisc.y.greaterThan(2.5), pow(float(1).sub(u), 2.2).mul(1.6), float(1))); // (a spark brightest where it is now; a curtain (3) lit at its foot, fading up)
      a.assign(exp(ay.mul(ay).mul(-4.5)).mul(ends).mul(lead)); core.assign(exp(ay.mul(ay).mul(-24)).mul(ends).mul(lead).mul(iMisc.z));
    }).Else(() => { // an ember: a small hot point
      a.assign(exp(r2.mul(-10)).mul(0.7)); core.assign(exp(r2.mul(-55)));
    });
    return vec3(a, core, temp);
  })();
  const col = iCol.rgb, al = iCol.a, peak = max(col.r, max(col.g, col.b)).max(1e-4), hue = col.div(peak);
  const pure = mix(vec3(dot(hue, vec3(0.2126, 0.7152, 0.0722))), hue, 1.2).max(0); // (a light's colour at its own hue, never pastel)
  const type = iMisc.x, needle = type.greaterThan(5.5).and(type.lessThan(6.5)), spark = needle.and(iMisc.y.greaterThan(0.5)).and(iMisc.y.lessThan(2.5)), heat = clamp(iMisc.z, 0, 1);
  const bb = vec3(1, mix(0.035, 0.5, pow(heat, 1.3)), mix(0, 0.16, heat.mul(heat))); // (linear: 1000 K to 3000 K)
  const h = select(spark, mix(bb, pure, 0.15), pure), I = select(spark, mix(0.1, 1, heat.mul(heat)), float(1)), keep = select(needle, K.thin, float(1));
  const lit = white.mul(select(spark, float(1.6), peak)).mul(al).mul(keep).mul(I).mul(h.mul(shape.x).mul(HALO).add(mix(h, vec3(1), 0.7).mul(shape.y).mul(HOT)));
  const t = shape.z.max(0), fire = vec3(1, mix(0.04, 0.72, pow(t, 1.4)), mix(0, 0.38, pow(t, 3))).mul(mix(0.35, 4.5, t.mul(t))); // (a flame's colour and light from its temperature: dull red at its edges, orange, yellow-white in its heart)
  m.colorNode = select(type.greaterThan(9.5), white.mul(al).mul(shape.x).mul(fire).mul(mix(vec3(1), pure, 0.35)), lit); // (a fire takes a little of its caller's colour: the Release's gold, the Flame Dance's crimson)
  m.opacityNode = float(1);
  return m;
}

// What is matter (dust, smoke, a gun's cloud, the dust a shock throws off the floor, drops of blood or ink, a splat): lit by the place's
// own lights as any surface is (the sun with its shadows, the lamps, the room's light) by a lit material. A puff is a soft ball (its
// normal a sphere's, softened, so it is lit on the side the light is on and shaded away from it) with a soft torn edge that thins and
// opens as it ages; a drop is glossy and round; a splat lies flat. Nothing in it is drawn: no hard outline, no flat colour.
function matterMaterial(E) {
  const T = window.THREE, TSL = window.TSL;
  const { attribute, uv, cameraViewMatrix, vec2, vec3, vec4, float, normalize, dot, cos, sin, select, Fn, If, abs, max, length, fwidth, exp, pow, mix, clamp, mx_noise_float, sqrt, smoothstep } = TSL;
  const iSize = attribute('iSize', 'vec2'), iCol = attribute('iCol', 'vec4'), iMisc = attribute('iMisc', 'vec3');
  const K = quadCorner(E);
  const m = new T.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
  m.positionNode = K.wp; // (the effects' group is the world's frame)
  const st = uv(), c = st.sub(0.5), r = length(c).mul(2), type = iMisc.x, q = c.mul(2);
  const fw = fwidth(st).mul(2), px = max(fw.x, fw.y).max(1e-5), ax = abs(c.x).mul(2), ay = abs(c.y).mul(2);
  const cov = (sd, w) => clamp(sd.negate().div(w).add(0.5), 0, 1);
  const shape = Fn(() => {
    const a = float(0).toVar(), shade = float(1).toVar(), rough = float(1).toVar();
    If(type.greaterThan(1.5).and(type.lessThan(2.5)).or(type.greaterThan(7.5).and(type.lessThan(8.5))), () => { // a puff, or a gun's cloud
      const ag = iMisc.z, cl = type.greaterThan(7.5), toon = iSize.y.lessThan(0), sv = abs(iSize.y), sd = select(cl, sv, sv.mul(0.37).add(3.1)); // (toon: Vee's dust, a negative seed)
      const n = mx_noise_float(vec3(q.mul(2.2), sd)).mul(0.6).add(mx_noise_float(vec3(q.mul(5.3), sd.mul(1.7))).mul(0.25));
      const f = float(1).sub(r).add(n.mul(select(cl, 0.6, 0.45))).sub(ag.mul(select(cl, 0.45, 0.3)));
      const dens = smoothstep(0, select(cl, 0.42, 0.55), f);
      const hole = mx_noise_float(vec3(q.mul(3.4), sd.add(5))).mul(0.5).add(0.5), toonA = cov(float(0.12).sub(f), px.mul(1.5)).mul(cov(ag.mul(1.25).sub(0.2).sub(hole), px.mul(3))).mul(cov(r.sub(0.95), px.mul(1.5))); // (and clipped round inside its quad: never the quad's square edge) // (a hard edge; eaten from the inside as it ages)
      a.assign(select(toon, toonA, dens.mul(select(cl, float(1).sub(ag.mul(ag)), pow(float(1).sub(ag).max(0), 1.4))))); shade.assign(select(toon, float(1), mix(0.78, 1, dens)));
    }).ElseIf(type.greaterThan(4.5).and(type.lessThan(5.5)), () => { // a shock across the floor: a band of its dust thrown out, torn
      const th = iMisc.z.max(0.03), d = r.sub(float(1).sub(th));
      const n = mx_noise_float(vec3(q.mul(6), iSize.y)).add(mx_noise_float(vec3(q.mul(15), iSize.y.add(7))).mul(0.5));
      const band = exp(d.div(th).pow(2).mul(-2.2)), wake = exp(r.sub(float(1).sub(th.mul(3))).div(th.mul(2.5)).pow(2).negate()).mul(0.25);
      a.assign(clamp(band.add(wake).mul(n.mul(0.6).add(0.6)), 0, 1).mul(float(1).sub(smoothstep(0.97, 1, r))));
    }).ElseIf(type.greaterThan(5.5).and(type.lessThan(6.5)), () => { // a drop in flight: drawn out along its flight, round at both ends
      a.assign(cov(ay.sub(sqrt(float(1).sub(ax.mul(ax)).max(0))), fw.y)); rough.assign(0.3);
    }).ElseIf(type.greaterThan(8.5), () => { // a drop landed: a flat splat with a ragged edge, darker where it is thick
      const n = mx_noise_float(vec3(q.mul(3.1), iSize.y)).mul(0.35), f = float(0.82).sub(r).add(n);
      a.assign(cov(f.negate(), px.mul(1.5))); shade.assign(mix(1, 0.6, clamp(f.mul(4), 0, 1))); rough.assign(0.25);
    }).Else(() => { // a drop, still: a bead
      a.assign(cov(r.sub(0.86), px)); rough.assign(0.3);
    });
    return vec3(a, shade, rough);
  })();
  // its normal, in the camera's frame: a sphere's for a billboard (turned with it), up for what lies on the floor, the camera's for a drop
  const ro = iMisc.y, cr = vec2(cos(ro).mul(q.x).sub(sin(ro).mul(q.y)), sin(ro).mul(q.x).add(cos(ro).mul(q.y)));
  const sph = normalize(vec3(cr.mul(0.6), sqrt(float(1).sub(dot(cr, cr)).max(0)).add(0.6))); // (softened toward the camera: a puff is not a hard ball)
  const up = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz);
  m.normalNode = select(K.flat, up, select(type.greaterThan(5.5).and(type.lessThan(6.5)), vec3(0, 0, 1), normalize(sph.add(up.mul(0.9))))); // (a puff's turned toward the sky as well: dust in shade takes the sky's light as the floor under it does, never darker than it)
  // dust is powder: paler than the solid it came from (a powder scatters what a face absorbs: ground concrete is near white), and dust and
  // smoke scatter a little light of their own, so a puff in shade still shows. Soot (a dark smoke) stays dark
  const scatter = type.greaterThan(1.5).and(type.lessThan(2.5)).or(type.greaterThan(4.5).and(type.lessThan(5.5))).or(type.greaterThan(7.5).and(type.lessThan(8.5)));
  const powder = smoothstep(0.02, 0.15, dot(iCol.rgb, vec3(0.2126, 0.7152, 0.0722))).mul(0.45);
  m.colorNode = select(scatter, mix(iCol.rgb, vec3(0.75), powder), iCol.rgb).mul(shape.y);
  m.roughnessNode = shape.z; m.metalnessNode = float(0);
  m.emissiveNode = select(scatter, iCol.rgb.mul(Light.whiteNode()).mul(select(iSize.y.lessThan(0).and(type.greaterThan(7.5)), float(0.42), float(0.05))).mul(E.lit), vec3(0)); // (toon dust: flat and pale, its own light)
  m.opacityNode = iCol.a.mul(shape.x).clamp(0, 1);
  return m;
}

// afterimages (FX.ghost): the limbs' copies, in their colour, as light
function ghostMaterial() {
  const T = window.THREE, TSL = window.TSL;
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  m.blending = T.AdditiveBlending; m.colorNode = TSL.vec3(0.36).mul(Light.whiteNode()); // crisp luminous silhouette trace readable on bright concrete & night sky
  return m;
}

// ── the upload: FX.list into the quads, as js/fx.js FX.sync did, each said as the thing it is ───────────────────
function syncFx() {
  const F = FX, A = F.add_, N = F.norm_;
  Fans.draw(F.arcs);
  A.n = 0; N.n = 0;
  const push = (S, x, y, z, dx, dy, dz, sx, sy, col, alpha, type, rot, extra) => {
    if (S.n >= S.cap) return;
    const i = S.n++, a = S.at;
    a.iPos.array[i * 3] = x; a.iPos.array[i * 3 + 1] = y; a.iPos.array[i * 3 + 2] = z;
    a.iDir.array[i * 3] = dx; a.iDir.array[i * 3 + 1] = dy; a.iDir.array[i * 3 + 2] = dz;
    a.iSize.array[i * 2] = sx; a.iSize.array[i * 2 + 1] = sy;
    const v = typeof col === 'string' ? linRGB(col) : col; a.iCol.array[i * 4] = v[0]; a.iCol.array[i * 4 + 1] = v[1]; a.iCol.array[i * 4 + 2] = v[2];
    a.iCol.array[i * 4 + 3] = alpha;
    a.iMisc.array[i * 3] = type; a.iMisc.array[i * 3 + 1] = rot; a.iMisc.array[i * 3 + 2] = extra;
  };
  let sh = 0;
  const SM = F.shardMesh, m4 = _sm4, q = _sq, e = _se, sc = _ssc, ps = _sps;
  for (const p0 of F.list) {
    // (a timeline's, js/fx.js FX.tl: on a step, the state drawn is the one taken on its last stepped frame, from its own birth; its value in
    // place of the life left, its size from its curve and its exit. Nothing here changes it: this runs once per camera)
    const p = p0.step > 1 ? stepView(p0) : p0, tv = p.tl ? F.tlV(p) : null, tk = p.tl ? F.tlK(p) : 1;
    let a = clamp01(p.life / p.max); if (tv != null) a = tv;
    if (p.shard) {
      if (sh >= 500) continue;
      e.set(p.rx, p.ry, 0); q.setFromEuler(e); const u = Math.min(1, a * (p.eo ? 2.5 : 3)); sc.setScalar(p.size * (p.eo ? u * u * (3 - 2 * u) : u) * tk); ps.set(p.x, p.y, p.z); // (eo: shrunk out eased, Vee's landing grit and flecks. 2026-12-08: the position set again, 44dd9444 had left it in this comment and every shard drew at the world's origin)
      m4.compose(ps, q, sc); SM.setMatrixAt(sh, m4); { const v = linRGB(p.color); _c.setRGB(v[0], v[1], v[2], THREE.LinearSRGBColorSpace); } SM.setColorAt(sh, _c); sh++;
      continue;
    }
    const S = p.add ? A : N, aS = tv != null ? tv : clamp01(1 - step(p.max - p.life) / p.max); // aS: the life left
    if (p.weld) { // welding spatter: a bead's colour is its heat (js/fx.js weldColor); a hot one is a needle with a white core
      const c = weldColor(p.T), al = Math.min(1, p.T * 4);
      if (p.t === T_GLOW) push(S, p.x, p.y, p.z, 0, 0, 0, p.glob ? p.r * (0.5 + 0.5 * p.T) : p.r, 0, c, al * (p.glob ? 0.7 + 0.3 * Math.sin((Time.game + p.seed) * 40) : 1), T_GLOW, 0, 0);
      else {
        const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001, Lz = clamp(sp * 0.03, 0.03, 0.45);
        push(S, p.x - p.vx / sp * Lz / 2, p.y - p.vy / sp * Lz / 2, p.z - p.vz / sp * Lz / 2, p.vx / sp, p.vy / sp, p.vz / sp, Lz, p.width * (0.5 + 0.5 * p.T), c, al, T_STREAK, 1, p.T);
      }
      continue;
    }
    if (p.burn) { flames(p.a, p.b, p.w, clamp01(p.life / p.max), p.seed ??= Math.random() * 50, A, N, push); continue; } // (a path left burning: translate, Game.fireLine)
    if (p.flare) continue; // (the clash's level flare, anime steel's: no lens of ours draws one)
    switch (p.t) {
      case T_STREAK: {
        if (p.slash) { // a blade's light left in the air (the Release's web of cuts), a hot scrape on the floor: soft, drawn in fast, thinning
          if (p.life > p.max) break; // (not yet: delayed)
          if (p.glow) { const u = 1 - p.life / p.max, grow = Ease.outExpo(Math.min(1, u * 7)), x2 = lerp(p.x1, p.x2, grow), y2 = lerp(p.y1, p.y2, grow), z2 = lerp(p.z1, p.z2, grow); // (a discharge: white light, no blackbody: white-hot, cooling to pale, thinning)
            const e1 = p.exit === 'shrink' ? F.tlX(p) : 0, x1 = lerp(p.x1, x2, e1), y1 = lerp(p.y1, y2, e1), z1 = lerp(p.z1, z2, e1), L = Math.hypot(x2 - x1, y2 - y1, z2 - z1) || 0.001; // (a timeline's shrink: eaten from its start toward its end, the oldest end of a scar)
            push(S, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, (x2 - x1) / L, (y2 - y1) / L, (z2 - z1) / L, L, p.tl ? p.width * tk : p.width * (0.5 + 0.5 * aS), aS > 0.45 ? '#ffffff' : '#c9ced6', p.glow * Math.min(1, aS * 1.8) * (0.4 + 0.6 * aS), T_STREAK, 0, aS * aS); break; }
          const u = 1 - p.life / p.max, grow = Ease.outExpo(Math.min(1, u * 5));
          const x2 = lerp(p.x1, p.x2, grow), y2 = lerp(p.y1, p.y2, grow), z2 = lerp(p.z1, p.z2, grow);
          let dx = x2 - p.x1, dy = y2 - p.y1, dz = z2 - p.z1; const L = Math.hypot(dx, dy, dz) || 0.001; dx /= L; dy /= L; dz /= L;
          const floor = Math.abs(p.y1 - p.y2) < 0.06 && p.y1 - World.groundAt(p.x1, p.z1, p.y1 + 0.3) < 0.12, rise = !floor && p.width >= 0.25 && Math.abs(dy) > 0.9 && p.y1 - World.groundAt(p.x1, p.z1, p.y1 + 0.3) < 0.3; // (rise: a wide column of light standing off the ground, the Star's wall: lit at its foot, fading up) // (on the floor: a crack or a scrape, hot where it was struck and cooling)
          push(S, (p.x1 + x2) / 2, (p.y1 + y2) / 2, (p.z1 + z2) / 2, dx, dy, dz, L, p.width * (floor ? 0.7 : 0.35 + 0.65 * aS), p.cold ? '#c4c9d1' : p.color, floor ? Math.min(1, aS * 1.5) : Math.sqrt(aS) * (p.width >= 0.06 ? 1.6 : 1), T_STREAK, floor ? (p.cold ? 0 : 2) : rise ? 3 : 0, floor ? aS * aS : rise ? 0 : (p.width >= 0.06 ? 1.2 : 0.7) * aS); // (a Counter's cut, a wide one, burns hotter: the Release's web)
          if (!floor && !rise && p.width >= 0.08) push(S, (p.x1 + x2) / 2, (p.y1 + y2) / 2, (p.z1 + z2) / 2, dx, dy, dz, L, p.width * 4.5, p.color, Math.sqrt(aS) * 0.25, T_STREAK, 0, 0); // (a wide one, a pillar of light, the Star's: its light in the air round it, a soft sheath)
          break;
        }
        { // a spark: a needle along its flight, hot metal cooling (hotMaterial)
          const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001, L = Math.max(0.05, sp * p.len * 1.2) * tk; // (a timeline's: its value in place of a (a cold one's white or grey, a warm one's heat), its size from its curve and exit only)
          push(S, p.x - p.vx / sp * L / 2, p.y - p.vy / sp * L / 2, p.z - p.vz / sp * L / 2, p.vx / sp, p.vy / sp, p.vz / sp, L, p.tl ? p.width * 0.7 * tk : p.width * 0.7 * (0.5 + 0.5 * a), p.cold ? (a > 0.5 ? '#f2f5fa' : '#c9ced6') : p.color, Math.min(1, a * 1.6), T_STREAK, p.cold ? 0 : 1, a * a); // (cold: Vee's, white cooling to pale cool grey, no blackbody)
        }
        break;
      }
      case T_GROUND_RING: { // a shock across the floor: the floor's own dust thrown out in a ring (lit: matterMaterial), where a hoop of light was
        const u = Ease[p.ease](1 - aS), rad = Math.max(0.05, lerp(p.r0, p.r1, u)), M = F.matter(p.x, p.y, p.z);
        // (puffs standing round the ring, not a flat band: dust is in the air, lit from above, where a band the floor's own colour lay unseen on it)
        const n = Math.max(12, Math.min(80, Math.round(rad * 14))), sz = Math.min(2.8, 0.24 + 0.11 * rad) * (0.7 + 0.5 * u), col = M ? M.dust : '#9a9490', s0 = (p.seed ??= Math.random() * 40), ag = Math.min(0.95, (1 - aS) * 0.9);
        if (p.r1 < p.r0) { // a charge gathering: the air round it drawn in, dust over a broad patch streaming toward the middle (never a ring of it)
          for (let j = 0, m = Math.max(8, Math.min(40, Math.round(p.r0 * 6))); j < m; j++) { const h = hash1(s0 + j * 3.7), th = h * TAU * 3 + j, rr = rad * (0.6 + 1.1 * hash1(s0 * 1.3 + j)), z0 = 0.12 + 0.18 * hash1(j + s0 * 2);
            push(N, p.x + Math.cos(th) * rr, p.y + z0, p.z + Math.sin(th) * rr, 0, 0, 0, 0.12 + 0.12 * h, s0 + j * 1.31, col, Math.sqrt(aS) * 0.4 * (1 - u * 0.5), T_SOFT, j * 0.9, 0.35 + 0.4 * u); }
          break;
        }
        for (let j = 0; j < n; j++) { const th = (j + 0.5) / n * Math.PI * 2 + s0, rr = rad * (0.94 + 0.08 * Math.sin(s0 * 3 + j * 2.3)); push(N, p.x + Math.cos(th) * rr, p.y + sz * (0.45 + 0.9 * u * (0.6 + 0.4 * Math.sin(j * 3.1 + s0))), p.z + Math.sin(th) * rr, 0, 0, 0, sz * (0.8 + 0.35 * Math.sin(j * 1.7 + s0)), s0 + j * 1.31, col, Math.sqrt(aS) * 0.75, T_SOFT, j * 0.9, ag); } // (rising as it goes out: a wall of dust, not a ring on the floor)
        break;
      }
      case T_RING: break; // (a ring in the air: struck air shows nothing, and a hoop of light, however faint, read as drawn; its flash still lights the world: light())
      case T_STAR: { const s = p.r * (p.tl ? tk : 0.5 + 0.5 * Ease.outCubic(aS)); push(S, p.x, p.y, p.z, 0, 0, 0, s, 0, p.color, Math.sqrt(aS), T_STAR, p.rot, 0); break; }
      case T_CLOUD: if (p.tl) { // (a timeline's dust: its size from its curve, its value kept in the grey band it draws in (a darker shade of its colour, never
        // its alpha: a hard shape never turns to fog), eroded from its exit on, no fade at its tail)
        const er = p.exit === 'erode', ag = er ? (p.exitAt != null && p.eu0 == null ? 0 : p.exitAt != null ? 0.16 + 0.84 * F.tlX(p) : F.tlU(p)) : 1 - aS, c = linRGB(p.color), kv = p.valC ? lerp(0.6, 1, clamp01(tv)) : 1;
        push(S, p.x, p.y, p.z, 0, 0, 0, (p.sizeC ? p.r1 || p.r : p.r) * tk, p.toon ? -1 - p.seed : p.seed, kv === 1 ? p.color : (_tc[0] = c[0] * kv, _tc[1] = c[1] * kv, _tc[2] = c[2] * kv, _tc), p.alpha * (er || p.exit ? 1 : Math.min(1, clamp01(p.life / p.max) / 0.08)) * (p.self ? 1 : 0.25 + 0.75 * F.lit), T_CLOUD, p.rot, ag); break; }
        push(S, p.x, p.y, p.z, 0, 0, 0, p.r, p.toon ? -1 - p.seed : p.seed, p.color, p.alpha * Math.min(1, a / 0.08) * (p.self ? 1 : 0.25 + 0.75 * F.lit), T_CLOUD, p.rot, 1 - aS); break;
      case T_EMBER: { const fl = 0.6 + 0.4 * Math.sin((Time.game + p.seed) * 20); push(S, p.x, p.y, p.z, 0, 0, 0, p.r * 0.8, 0, p.color, a * fl, T_EMBER, 0, 0); break; }
      case T_SOFT: push(S, p.x, p.y, p.z, 0, 0, 0, p.r * 0.8, (p.seed ??= Math.random() * 40), p.color, Math.min(1, (p.alpha || 0.3) * 1.3) * Math.min(1, a * 4), T_SOFT, 0, 1 - a); break; // (a puff holds its body and shrinks, where the old one faded)
      case T_BLOB: { // a drop (ink, blood): in flight a bead drawn along its flight, landed a flat splat that stays its while
        const sp = p.vx === undefined ? 0 : Math.hypot(p.vx, p.vy, p.vz), al = Math.min(1, a * 2);
        if (p.floor && sp < 0.01 && p.y - World.groundAt(p.x, p.z, p.y + 0.3) < 0.05) push(S, p.x, p.y + 0.004, p.z, 0, 0, 0, p.r * 1.6, (p.seed ??= Math.random() * 40), p.color, al, 9, 0, 0);
        else if (sp > 1.5) { const L = Math.min(p.r * 6, p.r * 2 + sp * 0.012); push(S, p.x - p.vx / sp * L / 2, p.y - p.vy / sp * L / 2, p.z - p.vz / sp * L / 2, p.vx / sp, p.vy / sp, p.vz / sp, L, p.r * 1.6, p.color, al, T_STREAK, 1, 0); }
        else push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, al, T_BLOB, 0, 0);
        break;
      }
      default: { // a glow: light round a point; one that flies (a clash's dots, a charge's motes) a spark
        if (p.vx !== undefined && p.add && p.t === T_GLOW && Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz) > 0.3) { // (a glow held still with a zero velocity, the Star's sun, stays a glow) // one that flies (a clash's dots): a spark, hot metal cooling as it goes
          const sp = Math.hypot(p.vx, p.vy, p.vz) || 0.001, L = Math.max(0.03, sp * 0.035);
          push(S, p.x - p.vx / sp * L / 2, p.y - p.vy / sp * L / 2, p.z - p.vz / sp * L / 2, p.vx / sp, p.vy / sp, p.vz / sp, L, p.r * 0.5, p.color, Math.min(1, a * 1.6), T_STREAK, 1, a);
        } else push(S, p.x, p.y, p.z, 0, 0, 0, p.r, 0, p.color, p.vx === undefined ? aS : a, p.t, p.rot || 0, 0);
      }
    }
  }
  let nk = 0; if (R.camera) { _camP.x = R.camera.position.x; _camP.y = R.camera.position.y; _camP.z = R.camera.position.z; }
  for (const qd of F.now) if (qd.type === T_STREAK && qd.add && qd.dir && qd.sy >= 0.06) { // a beam (the Star's blade, the dragon's kindling): its light in the air round it, a soft sheath, and its light on the world
    push(A, qd.x, qd.y, qd.z, qd.dir[0], qd.dir[1], qd.dir[2], qd.sx, qd.sy * 4, qd.color, qd.alpha * 0.22, T_STREAK, 0, 0);
    if (qd.alpha > 0.3 && Effects.beams.length < 6) Effects.beams.push([qd.x, qd.y, qd.z, qd.color, Math.min(2, qd.sx * qd.sy * 2) * qd.alpha]);
  }
  for (const qd of F.now) if (qd.type === T_GROUND_RING) reach(qd, nk++, push, A, N); else push(qd.add ? A : N, qd.x, qd.y, qd.z, qd.dir ? qd.dir[0] : 0, qd.dir ? qd.dir[1] : 0, qd.dir ? qd.dir[2] : 0, qd.sx, qd.sy, qd.color, qd.alpha, qd.type, qd.type === T_STREAK ? 0 : qd.rot, qd.type === T_STREAK ? 0.8 : qd.thick);
  F.now.length = 0;
  for (const S of [A, N]) { S.g.instanceCount = S.n; for (const k in S.at) { const at = S.at[k]; at.needsUpdate = true; at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, S.n) * at.itemSize); } }
  SM.count = sh; upInst(SM, sh);
  const G = F.ghostMesh; let gi = 0;
  const up = _sup, dir = _sdir, mid = _smid;
  for (const g of F.ghosts) {
    for (const s of g.segs) {
      if (gi >= 1400) break;
      dir.subVectors(s[1], s[0]); const L = dir.length() || 0.001; dir.divideScalar(L);
      mid.addVectors(s[0], s[1]).multiplyScalar(0.5); q.setFromUnitVectors(up, dir); sc.set(s[2] * 0.8, L * 0.92, s[2] * 0.8);
      m4.compose(mid, q, sc); G.setMatrixAt(gi, m4); _c.copy(g.pure || (g.pure = pureOf(g.color))).multiplyScalar(g.alpha); G.setColorAt(gi, _c); gi++;
    }
  }
  G.count = gi; upInst(G, gi);
}

// What the game draws as signs, said as things on this renderer (WebGPU only: js/fx.js and the WebGL game keep theirs): the ink frames as a
// camera's reaction to a hit (below). The manga's lines
// round a blow are the sparks that would fly along them, as far and as fast (twice as many filled the frame with confetti: the user); a shock across the floor throws the floor's
// grit as well as its dust (its ring is drawn as a dust wall and lights the floor in its colour: syncFx, Effects.light)
function translate() {
  FX.impactLines = function (x, y, z, { n = 10, len = [0.8, 2], color = '#ffffff', life = 0.12, width = 0.025, dir = null, spread = Math.PI, r0 = 0.3, flat = false } = {}) {
    for (let i = 0; i < n; i++) {
      let dx, dy, dz;
      if (flat) { const a = Math.random() * TAU; dx = Math.sin(a); dy = 0; dz = Math.cos(a); }
      else { dx = crand(-1, 1); dy = crand(-1, 1); dz = crand(-1, 1); }
      if (dir) { const k = Math.cos(spread); dx = dir[0] + dx * (1 - k); dy = dir[1] + dy * (1 - k); dz = dir[2] + dz * (1 - k); }
      const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      const sp = crand(len[0], len[1]) / life * crand(0.45, 0.85), r = r0 * crand(0.3, 0.8);
      FX.spark(x + dx * r, y + dy * r, z + dz * r, dx * sp, dy * sp, dz * sp, { color, life: life * crand(1, 1.6), width: width * crand(0.7, 1.2), drag: 4, grav: 6, len: 0.03 });
    }
  };
  // the Flame Dance's ribbon: fire along its spine, its width the ribbon's (widest behind the head), the head hottest; embers as before
  FX.flameRibbon = function (pts, t, a = 1, w = 1.6) {
    const n = pts.length; if (n < 3 || a <= 0) return;
    const W = (u) => w * (u < 0.1 ? 0.55 + 4.5 * u : Math.pow(1 - u, 0.6) * 0.92 + 0.08);
    for (let i = 0; i < n - 1; i++) {
      const A = pts[i], B = pts[i + 1], u = i / (n - 1), wd = W(u), dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz), m = Math.max(1, Math.ceil(L / (wd * 0.34)));
      for (let j = 0; j < m; j++) {
        const v = (j + 0.5) / m, h = hash1(i * 13.7 + j), x = A[0] + dx * v, y = A[1] + dy * v, z = A[2] + dz * v, sz = wd * (0.42 + 0.2 * h);
        FX.now.push({ type: T_FLAME, x, y, z, color: '#ff5a20', alpha: Math.min(1, a * 0.42), sx: sz * 1.2, sy: i * 5.1 + j * 1.3, dir: null, rot: 1, thick: (0.55 + 0.35 * (1 - u)) * (0.85 + 0.15 * h), add: true });
        if (j === 0 && i % 2 === 0) FX.now.push({ type: T_GLOW, x, y, z, color: '#ff6a24', alpha: 0.1 * a, sx: wd * 1.6, sy: 0, dir: null, rot: 0, thick: 1, add: true }); // (the light it throws into the air round it)
        if ((i + j) % 3 === 0) FX.now.push({ type: T_SOFT, x, y: y + sz * 1.2, z, color: '#140e10', alpha: 0.2 * a, sx: sz * 1.2, sy: i * 2.3 + j, dir: null, rot: h * 6, thick: 0.35, add: false });
      }
    }
    Effects.fires.push([pts[0], pts[Math.floor(n / 2)], a]); // (its light on the world: Effects.light; the air over it bent by its heat: Effects.ripples)
    for (let e = 0, ne = Math.round(3 * a); e < ne; e++) { const q = pts[Math.floor(Math.random() * n)]; FX.ember(q[0] + crand(-0.3, 0.3), q[1], q[2] + crand(-0.3, 0.3), { vx: crand(-1, 1), vy: crand(1.5, 4), vz: crand(-1, 1), life: crand(0.6, 1.4), size: crand(0.02, 0.05), color: cpick(['#ffb050', '#ff7a2a', '#ffe28a']) }); }
    const h = pts[0]; FX.now.push({ type: T_FLAME, x: h[0], y: h[1], z: h[2], color: '#ffb040', alpha: a, sx: 0.75 * w, sy: 77, dir: null, rot: 0, thick: 1, add: true }); // the head: the hottest of it
    FX.quad(T_GLOW, h[0], h[1], h[2], '#ffb040', 0.35 * a, 1.2 * w);
    if (Math.random() < 0.6 * a) { const q = pts[Math.floor(Math.random() * n)]; FX.ember(q[0], q[1], q[2], { vy: crand(1, 3), life: crand(0.5, 1.1), color: cpick(['#ff8a2a', '#ffe28a', '#ff6a2a']) }); }
  };
  // a line of fire left on the Flame Dance's path (counters.js fireLine: three lines of colour): the path burning, dying down over its life
  FX.burnLine = function (a, b, w = 1, life = 2) { FX.p({ burn: true, a: a.slice(), b: b.slice(), w, r: w, color: '#ff7a30', x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, life, max: life, add: true }); };
  if (typeof Game !== 'undefined' && Game.fireLine) Game.fireLine = (a, b, w = 1, life = 2) => FX.burnLine(a, b, w, life);
  // Lightning (Player.bolt: the Thunderclap's, the charge's bolts out of the ground): a real discharge, not five straight lines. Its path
  // split and split again (each half pushed aside by a quarter of its length), forks thrown off it, a white-hot core in a sheath of its
  // colour, and a flash at its middle that lights everything round it
  if (typeof Player !== 'undefined' && Player.bolt) Player.bolt = function (x0, y0, z0, x1, y1, z1, { color = '#cfefff', width = 0.035, life = 0.14, jag = 0.35 } = {}) {
    const segs = [], fork = (a, b, w, depth, forks) => {
      if (depth <= 0) { segs.push([a, b, w]); return; }
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), o = L * 0.22 * (jag / 0.35);
      const m = [(a[0] + b[0]) / 2 + crand(-o, o), (a[1] + b[1]) / 2 + crand(-o, o) * 0.6, (a[2] + b[2]) / 2 + crand(-o, o)];
      fork(a, m, w, depth - 1, forks); fork(m, b, w, depth - 1, forks);
      if (forks && Math.random() < 0.35) { const e = [m[0] + dx * 0.4 + crand(-L, L) * 0.35, m[1] + dy * 0.4 + crand(-L, L) * 0.2, m[2] + dz * 0.4 + crand(-L, L) * 0.35]; fork(m, e, w * 0.5, depth - 2, false); }
    };
    const big = width >= 0.025 && Math.hypot(x1 - x0, y1 - y0, z1 - z0) > 1.2; // (a strain's arc between two joints is a crackle: a jag, no forks, no light; the Thunderclap's bolts are lightning)
    fork([x0, y0, z0], [x1, y1, z1], width, big ? 4 : 2, big);
    for (const [a, b, w] of segs) { FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color: '#ffffff', width: w * 0.7, life }); if (big) FX.slashLine(a[0], a[1], a[2], b[0], b[1], b[2], { color, width: w * 2.6, life: life * 0.8 }); }
    if (big) FX.glow((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0.4, color, life * 0.7); // (a flash at its middle that lights round it; wider, several near the camera blew the frame out)
  };
  // The Flare-up's aura (beatfx.js FX.beatAura: licks up both edges of the silhouette, drawn as thin streaks of colour): fire, tongues up
  // both edges of the outline from wherever it is seen, a little behind the body so it hides their roots, as tall as the game asks, hotter
  // as the aura is stronger; embers off the top now and then
  const _ar = new window.THREE.Vector3();
  FX.beatAura = function (pts, a, col, t, len = 1) {
    if (a <= 0.01) return;
    const cam = Cam.pos, r = Cam.right(_ar), n = pts.length / 5;
    for (let i = 0; i < n; i++) {
      const x = pts[i * 5], y = pts[i * 5 + 1], z = pts[i * 5 + 2], h = pts[i * 5 + 3], hw = pts[i * 5 + 4], head = i === n - 1 && n > 1;
      let bx = x - cam.x, bz = z - cam.z; const bl = Math.hypot(bx, bz) || 1; bx = bx / bl * 0.12; bz = bz / bl * 0.12;
      for (const sd of head ? [-1, 0, 1] : [-1, 1]) {
        const k = hash1(i * 7.3 + sd * 3.1), sz = Math.max(0.1, h * len * (0.3 + 0.25 * k)) * Math.min(1, 0.4 + a);
        FX.now.push({ type: T_FLAME, x: x + r.x * sd * hw * 0.9 + bx, y: y + sz * 0.42, z: z + r.z * sd * hw * 0.9 + bz, color: col, alpha: Math.min(0.85, a * 0.9), sx: sz, sy: i * 11.7 + sd * 4.3, dir: null, rot: 0, thick: 0.5 + 0.45 * Math.min(1, a), add: true });
      }
    }
    if (Math.random() < 0.25 * a) { const i = Math.floor(Math.random() * n); FX.ember(pts[i * 5], pts[i * 5 + 1] + pts[i * 5 + 3] * 0.6, pts[i * 5 + 2], { vy: crand(1, 2.5), life: crand(0.5, 1), color: '#ffb060' }); }
  };
  const ring = FX.ring; let gritT = -9;
  FX.ring = function (x, y, z, r0, r1, o = {}) {
    const p = ring.call(FX, x, y, z, r0, r1, o);
    if (o.ground && r1 > r0 && r1 >= 1 && Time.real - gritT > 0.08) { gritT = Time.real; FX.chips(x, y, z, { dir: [0, 1, 0], n: Math.min(14, Math.round(3 + r1 * 1.5)), speed: [2, 3 + r1 * 1.2], spread: 1.4, size: [0.02, 0.06], streak: 0.2 }); }
    return p;
  };
  // The ink frames and the Cut-in's cards (paper and ink, hatching, the manga's lines and spatter, the world hidden behind them): what a
  // camera does at a violent hit instead. The contact's light blows the exposure out for a moment in its colour, the lens is pulled toward
  // it, the colours split at the edges, the air round it bends (FX.star: the flash, its ripple and its light). The hit-stop is the game's,
  // as it was. Under the same flash budget and settings (Ink frames off: nothing; Flashes down: no exposure flash)
  const hit = (x, y, z, color, big, mine) => {
    if (!Settings.get('inkFrames')) return;
    const k = (big ? 1 : 0.6) * (mine ? 1 : 0.5);
    if (FX.flashOK()) FX.screenFlash((big ? 0.42 : 0.18) * k, color); // (a dash or a parry: a lift of light, not the frame blown out)
    FX.zoomBlur(x, y, z, 0.55 * k); FX.chroma = Math.max(FX.chroma, 1.4 * k);
    FX.star(x, y, z, 0.5 + 0.6 * k, { color, life: 0.14 + 0.08 * k });
    if (big && mine) { // a Counter, a finisher, the Gigaflare: the world answers too. A shock across the floor from it (its dust wall, grit, the floor's flash), the moment's light over everything round it
      const gy = World.groundAt(x, z, y + 0.5);
      if (Number.isFinite(gy) && y - gy < 3) { FX.ring(x, gy + 0.04, z, 0.4, 7, { color, life: 0.7, thick: 0.18, ground: true }); FX.dust(x, gy + 0.05, z, 18, { speed: 7, size: [0.5, 1.1], life: [0.7, 1.4], up: 1.2 }); }
      FX.glow(x, y, z, 3.2, color, 0.35);
    }
  };
  FX.impactFrame = function (x, y, z, { dur = 0.06, mode = 'parry', color = COL.cyan, cut = null, mine = true } = {}) {
    if (mode === 'black') return; // (a black card: the world already dark, the hot thing lit, which the blackout does)
    hit(x, y, z, color, !!cut && cut !== 'parry' && cut !== 'kill' || dur > 0.08 || mode === 'color', mine);
  };
  FX.cutIn = function (x, y, z, kind, color, mine = true) { hit(x, y, z, color, kind === 'counter' || kind === 'finisher' || kind === 'giga', mine); };
  // (co-op sends every FX call to the partner by wrapping it at boot, net.js capture: these replaced the wrapped ones, so they are wrapped again)
  if (typeof Net !== 'undefined' && Net.capture && Net.repOK) { for (const k of ['impactLines', 'ring', 'flameRibbon', 'burnLine', 'cutIn', 'beatAura']) Net.capture(FX, k); Net.capture(FX, 'impactFrame', true); }
}

// A ring the game holds on the floor each frame (a Counter's reach while it gathers, the dome's rings over it; the Flame Dance's mark under
// every enemy it will reach): the edge of the charge said as the air there, stirred. On the floor, a slow swirl of the floor's own dust
// at the radius, the charge's light on the floor there, and motes of it rising off it all round, steady from frame to frame (each mote's place is its own hash
// of the clock); the dome's rings above the floor say nothing more. A wide pool (thick 0.5+: an aura's light on the ground) is the
// light the game already casts there (FX.keyLight), so it draws nothing.
const _camP = { x: 0, y: 0, z: 0 };
const hash1 = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
function reach(qd, k, push, A, N) {
  if ((qd.thick || 0) >= 0.5 || qd.sx < 0.2) return;
  const gy = World.groundAt(qd.x, qd.z, qd.y + 0.3); if (qd.y - gy > 0.2) return;
  const rad = qd.sx, al = Math.min(1, qd.alpha * 1.4), t = Time.real, M = FX.matter(qd.x, gy, qd.z), dust = M ? M.dust : '#9a9490';
  // the charge's light on the floor at its edge: a soft band some 0.7 m across, falling off both ways (a light's, never a line)
  if (rad >= 2) push(A, qd.x, gy + 0.02, qd.z, 0, 0, 0, rad + 0.35, 0, qd.color, al * 2.2, T_GROUND_RING, 0, Math.min(0.3, 0.14 / (rad + 0.35))); // (a small one, a charge's gauge round the feet or a mark, has no band: on a metre's ring it filled into a glowing disc under the hero)
  // the light caught in the air over that edge, a curtain rising off the band and fading up it (the dome it was, said as lit dust and air):
  // soft upright streaks side by side round the edge, each lit most at its foot, breathing a little
  if (rad >= 2) { const m = Math.max(12, Math.min(72, Math.round(rad * 4))), Hc = Math.min(4.5, 1.4 + rad * 0.22);
    for (let j = 0; j < m; j++) { const th = (j + 0.5) / m * TAU + t * 0.05, h = hash1(j * 2.7 + k * 5.3), br = 0.75 + 0.25 * Math.sin(t * (1.3 + h) + j);
      push(A, qd.x + Math.cos(th) * rad, gy + Hc * 0.5, qd.z + Math.sin(th) * rad, 0, 1, 0, Hc, rad * TAU / m * 1.6, qd.color, al * 0.16 * br, T_STREAK, 3, 0); } }
  if (rad < 2) { // a charge's gauge round the feet: the floor under strain. Dust pushed out from under them along the floor, motes rising off it
    // all over the patch (each its own place and clock): grounded, and never a ring
    for (let j = 0, m = Math.max(6, Math.round(rad * 10)); j < m; j++) {
      const h0 = hash1(j * 7.1 + k * 31.7), th = h0 * TAU * 5, u = (t * (0.5 + 0.4 * h0) + hash1(j * 2.3)) % 1, rr = rad * (0.25 + 1.1 * u), c = Math.cos(th), sn = Math.sin(th);
      if (j % 2 === 0) push(N, qd.x + c * rr, gy + 0.06 + 0.05 * u, qd.z + sn * rr, 0, 0, 0, 0.1 + 0.16 * u, 5 + j * 1.7 + k * 13, dust, 0.4 * al * (1 - u), T_SOFT, j + t, 0.2 + 0.6 * u);
      const v = (u + 0.37) % 1, r2 = rad * (0.2 + 0.9 * hash1(j * 5.1 + k)), sz = 0.02 + 0.02 * h0;
      push(A, qd.x + Math.cos(th + 1) * r2, gy + 0.03 + v * (0.6 + 0.8 * h0), qd.z + Math.sin(th + 1) * r2, 0, 0, 0, sz, 0, qd.color, Math.sin(Math.PI * v) * al * 1.2, T_EMBER, 0, 0);
    }
    return;
  }
  const n = Math.max(16, Math.min(140, Math.round(rad * 12))), sw = 0.25 / Math.max(1, rad * 0.25); // (a wide one turns slower)
  for (let j = 0; j < n; j++) {
    const h0 = hash1(j * 7.1 + k * 31.7), th = (j + h0) / n * TAU + t * sw, rr = rad * (0.96 + 0.06 * hash1(j * 3.3 + k));
    // the dust: low, soft, lit by what is there (and by the charge's light when the game casts one)
    if (j % 2 === 0) push(N, qd.x + Math.cos(th) * rr, gy + 0.12 + 0.1 * h0, qd.z + Math.sin(th) * rr, 0, 0, 0, 0.3 + 0.2 * h0 + rad * 0.03, 5 + j * 1.7 + k * 13, dust, 0.5 * al, T_SOFT, j * 0.7 + t * 0.4, 0.3);
    // a mote: carried up off the edge, bright in the middle of its climb
    const u = (t * (0.35 + 0.25 * h0) + hash1(j * 5.9 + k * 2.1)) % 1, a = Math.sin(Math.PI * u) * al;
    const cl = Math.hypot(qd.x + Math.cos(th) * rr - _camP.x, gy - _camP.y, qd.z + Math.sin(th) * rr - _camP.z), sz = Math.max(0.035 + 0.03 * h0, cl * 0.0035); // (never smaller than a few pixels: it has to read across the field)
    push(A, qd.x + Math.cos(th + u * 0.4) * rr, gy + 0.05 + u * (1.2 + 1.4 * h0), qd.z + Math.sin(th + u * 0.4) * rr, 0, 0, 0, sz, 0, qd.color, a * 1.4, T_EMBER, 0, 0);
    if (h0 > 0.6) { const v = (u + 0.5) % 1; push(A, qd.x + Math.cos(th) * rr, gy + 0.05 + v * 0.6, qd.z + Math.sin(th) * rr, 0, 1, 0, 0.2 + 0.25 * h0, 0.012, qd.color, Math.sin(Math.PI * v) * al * 0.9, T_STREAK, 1, 0.5); } // (a few rising as streaks)
  }
}

// Fire along a path (a burning trail the Flame Dance leaves, its ribbon): flames standing every third of their own size, each its own noise
// (seeded by its place on the path, so the fire holds its shape and only the turbulence moves), hotter where it is fresh, and smoke off
// the top of every third. k: 0 dying to 1 fresh
function flames(a, b, w, k, seed, A, N, push) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), sz = 0.32 * w * (0.45 + 0.55 * k), m = Math.max(1, Math.ceil(L / (sz * 0.7)));
  for (let j = 0; j < m; j++) {
    const u = (j + 0.5) / m, h = hash1(seed + j * 3.1), x = a[0] + dx * u, y = a[1] + dy * u, z = a[2] + dz * u;
    push(A, x, y + sz * 0.55, z, 0, 0, 0, sz * (0.8 + 0.4 * h), seed + j * 7.3, '#ff5a20', Math.min(1, 1.6 * k), T_FLAME, 0, 0.45 + 0.55 * k * (0.7 + 0.3 * h));
    if (j % 3 === 0 && k > 0.15) push(N, x, y + sz * (1.6 + 0.4 * h), z, 0, 0, 0, sz * 1.1, seed + j * 1.9, '#1a1214', 0.22 * k, T_SOFT, h * 6, 0.35);
  }
}


// a colour at its pure hue, its brightest channel at one (a ghost's pale tint made a light's colour)
function pureOf(c) { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, o = c.clone(); o.r = Math.max(0, l + (c.r - l) * 1.8); o.g = Math.max(0, l + (c.g - l) * 1.8); o.b = Math.max(0, l + (c.b - l) * 1.8); return o.multiplyScalar(1 / Math.max(1e-3, o.r, o.g, o.b)); }

// ── a cut's shape: a blade's trail (rig.js Smear) and a crescent left in the air (FX.crescent) ──────────────────────────────────────
// The films' smear (standard 5, Remake 4:02+06): a solid crescent filling the blade's arc from the hilt, 1 to 3 frames and gone. Here a
// band of the arc the blade swept: the edge the tip drew a white-hot line; inside it a solid body in the cut's colour (a hero's warm
// white, warming to the streak's colour; an enemy's tell), thin at its tail and full at the blade, a crescent with a hard inner edge.
// Each vertex carries u (0 the oldest of the arc, 1 the blade now), v (0 the hilt, 1 the edge) and k (how strong) in 'color', and its
// colour in 'tint'.
const smearMats = {};
function smearMaterial(style = 'default') {
  if (smearMats[style]) return smearMats[style];
  const T = window.THREE, TSL = window.TSL, { attribute, vec3, float, fwidth, pow, clamp, mix, smoothstep, max } = TSL;
  const d = attribute('color', 'vec3'), tint = attribute('tint', 'vec3'), u = d.x, v = d.y, k = d.z;
  const fv = fwidth(v).max(1e-5), fu = fwidth(u).max(1e-5);
  const cov = (sd, w) => clamp(sd.negate().div(w).add(0.5), 0, 1);
  const club = style !== 'default', slab = style === 'bulkhead';
  const inner = float(1).sub(pow(u.max(0), club ? 0.85 : 0.6).mul(slab ? 0.66 : club ? 0.58 : 0.8));
  const body = cov(inner.sub(v), fv.mul(6)).mul(cov(float(0.03).sub(u), fu.mul(3))); // (soft-edged: a blur, not a cut-out)
  const across = clamp(v.sub(inner).div(float(1).sub(inner).max(0.02)), 0, 1); // 0 at the crescent's inner edge, 1 at the tip's
  // (solid, as the films' smear is, not light added: added light all but vanished on a lit floor, the user, 2026-11-23, "none of our
  // existing FX work really works anymore"): the body covers what is behind it, a warm deeper fringe inside, the blade's end past white
  // so it blooms, the tip's line white-hot
  const bodyCol = mix(tint.mul(vec3(...(style === 'cutter' ? [0.72, 0.72, 0.72] : [1, 0.55, 0.3]))), tint, smoothstep(0, 0.6, across)).mul(mix(slab ? 0.36 : 0.7, 1.6, across.mul(across)));
  const rim = cov(float(1).sub(u.mul(0.05).add(0.025)).sub(v), fv.mul(3)).mul(smoothstep(0, 0.45, u));
  const cover = body.mul(k).mul(club ? smoothstep(0, 0.85, u) : max(float(0.45), u)).clamp(0, 1), a = cover.mul(slab ? 0.48 : 0.92).max(rim.mul(k)).clamp(0, 1);
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false });
  m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.premultipliedAlpha = true; // (premultiplied: its colour over, what's behind it kept by 1 - a)
  m.colorNode = Light.whiteNode().mul(bodyCol.mul(cover).add(mix(tint, vec3(1), slab ? 0.52 : 0.85).mul(rim).mul(k).mul(club ? 3.8 : 3)));
  m.opacityNode = a;
  return (smearMats[style] = m);
}
function tintAttr(g, n) { let t = g.getAttribute('tint'); if (!t) { t = new window.THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(window.THREE.DynamicDrawUsage); g.setAttribute('tint', t); } return t; }

// rig.js Smear.update, drawn here: the same history (the hilt and the tip each frame of the last tenth of a second), the same gate (the
// blade moving against the body: running doesn't smear, swinging does), the same growth with the streak (rig.js: held longer, its body
// warming to the tier's colour, a ghost arc past the tip from about 8 parries); the shape is the material's
function smearUpdate(color, streak = 0) {
  const H = this.hist, n = H.length;
  const club = this.club, style = club ? (club.blunt ? 'bulkhead' : 'cutter') : 'default';
  if (this.gpu !== style) { this.gpu = style; this.mesh.material = smearMaterial(style); if (this.ghost) this.ghost.mesh.material = smearMaterial(); }
  let sp = 0;
  for (let i = 1; i < n; i++) sp += Math.hypot((H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz));
  const age = club && n ? club.time - H[n - 1].t : 0;
  const k = club ? clamp01((sp - 0.15) / 0.8) * clamp01((0.17 - age) / 0.10)
    : clamp01((sp - 0.6) / 1.6);
  if (color) this.color.set(color);
  const sc = this.hero && typeof Settings !== 'undefined' ? Settings.get('trailStreak') : 0, g = (this.glow = this.hero ? Math.min(1.5, streakGlow(streak) * sc) : 0);
  this.keep = club ? 0.14 : 0.09 + 0.06 * g;
  this.tint.copy(this.hero ? _bone : this.color); if (this.hero) this.tint.lerp(this.color, Math.min(1, g));
  if (club) this.tint.set(club.blunt ? '#ffd8a6' : '#ffffff');
  // the sweep now: from where the tip (against the body) last turned back, so a cut and the blade's return don't fold into a zigzag; a
  // smooth curve through its samples (Catmull-Rom), all the trail's slots along it, so a fast cut is an arc and not a few straight sides
  let s0 = 0;
  for (let i = n - 2; i >= 1; i--) {
    const ax = (H[i].tx - H[i].bx) - (H[i - 1].tx - H[i - 1].bx), ay = (H[i].ty - H[i].by) - (H[i - 1].ty - H[i - 1].by), az = (H[i].tz - H[i].bz) - (H[i - 1].tz - H[i - 1].bz);
    const bx = (H[i + 1].tx - H[i + 1].bx) - (H[i].tx - H[i].bx), by = (H[i + 1].ty - H[i + 1].by) - (H[i].ty - H[i].by), bz = (H[i + 1].tz - H[i + 1].bz) - (H[i].tz - H[i].bz);
    if (ax * bx + ay * by + az * bz < 0 && (!club || n - i >= 3)) { s0 = i; break; }
  }
  const P = this.pos, C = this.col, Tn = tintAttr(this.g, this.max * 2).array, kk = k * (1 + 0.15 * g), m = n - s0;
  for (let i = 0; i < this.max; i++) {
    const u = i / (this.max - 1), sf = s0 + u * Math.max(0, m - 1), j = Math.max(s0, Math.min(n - 2, Math.floor(sf))), t = sf - j;
    const a = H[Math.max(s0, j - 1)], b = H[j], c = H[Math.min(n - 1, j + 1)], d = H[Math.min(n - 1, j + 2)];
    if (!b || !c) { for (let q = 0; q < 6; q++) P[i * 6 + q] = q % 3 === 1 ? -99 : 0; continue; }
    const tx = cr(a.tx, b.tx, c.tx, d.tx, t), ty = cr(a.ty, b.ty, c.ty, d.ty, t), tz = cr(a.tz, b.tz, c.tz, d.tz, t), hx = cr(a.hx, b.hx, c.hx, d.hx, t), hy = cr(a.hy, b.hy, c.hy, d.hy, t), hz = cr(a.hz, b.hz, c.hz, d.hz, t);
    P[i * 6] = lerp(tx, hx, 0.97); P[i * 6 + 1] = lerp(ty, hy, 0.97); P[i * 6 + 2] = lerp(tz, hz, 0.97);
    P[i * 6 + 3] = tx; P[i * 6 + 4] = ty; P[i * 6 + 5] = tz;
    C[i * 6] = u; C[i * 6 + 1] = 0; C[i * 6 + 2] = kk; C[i * 6 + 3] = u; C[i * 6 + 4] = 1; C[i * 6 + 5] = kk;
    for (let q = 0; q < 2; q++) { Tn[i * 6 + q * 3] = this.tint.r; Tn[i * 6 + q * 3 + 1] = this.tint.g; Tn[i * 6 + q * 3 + 2] = this.tint.b; }
  }
  this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; this.g.attributes.tint.needsUpdate = true;
  this.mesh.visible = k > 0.01 && m >= (club ? 2 : 3);
  const G = this.ghost; if (!G) return;
  const e = clamp01((g - 0.6) / 0.25), lag = 3; G.mesh.visible = !club && this.mesh.visible && e > 0.01 && n > lag + 2; if (!G.mesh.visible) return;
  const GT = tintAttr(G.g, this.max * 2).array;
  for (let i = 0; i < this.max; i++) {
    const h = H[Math.min(n - 1 - lag, Math.max(0, i - (this.max - n + lag)))], u = clamp01((i - (this.max - n + lag)) / (n - 1 - lag));
    G.pos[i * 6] = lerp(h.hx, h.tx, 0.9); G.pos[i * 6 + 1] = lerp(h.hy, h.ty, 0.9); G.pos[i * 6 + 2] = lerp(h.hz, h.tz, 0.9);
    G.pos[i * 6 + 3] = lerp(h.hx, h.tx, 1.2); G.pos[i * 6 + 4] = lerp(h.hy, h.ty, 1.2); G.pos[i * 6 + 5] = lerp(h.hz, h.tz, 1.2);
    const kg = k * e * 0.5; G.col[i * 6] = u; G.col[i * 6 + 1] = 0; G.col[i * 6 + 2] = kg; G.col[i * 6 + 3] = u; G.col[i * 6 + 4] = 1; G.col[i * 6 + 5] = kg;
    for (let j = 0; j < 2; j++) { GT[i * 6 + j * 3] = this.tint.r; GT[i * 6 + j * 3 + 1] = this.tint.g; GT[i * 6 + j * 3 + 2] = this.tint.b; }
  }
  G.g.attributes.position.needsUpdate = true; G.g.attributes.color.needsUpdate = true; G.g.attributes.tint.needsUpdate = true;
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const _bone = { r: 1, g: 0.9, b: 0.8, isColor: true }; // (replaced by the real colour at the first update: COL.bone, linear)

// FX.crescent (a charged cut's arc, Clyde's kick, the dancers' fans): the same shape on a fan from a fifth of the radius to the tip,
// drawn in over its sweep (one of the films' frames at most), held, gone. One mesh for all of them (FX keeps at most 13).
const Fans = {
  N: 24, MAX: 14, mesh: null,
  init(R) {
    const T = window.THREE, V = this.MAX * (this.N + 1) * 2, g = new T.BufferGeometry();
    const at = (n) => new T.BufferAttribute(new Float32Array(V * n), n).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', at(3)); g.setAttribute('color', at(3)); g.setAttribute('tint', at(3));
    const idx = []; for (let a = 0; a < this.MAX; a++) for (let i = 0; i < this.N; i++) { const o = (a * (this.N + 1) + i) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setIndex(idx); g.setDrawRange(0, 0);
    this.g = g; this.mesh = new T.Mesh(g, smearMaterial()); this.mesh.frustumCulled = false; R.fxGroup.add(this.mesh);
    _bone.r = linRGB(COL.bone)[0]; _bone.g = linRGB(COL.bone)[1]; _bone.b = linRGB(COL.bone)[2];
  },
  draw(arcs) {
    if (!this.g) return;
    const P = this.g.attributes.position.array, C = this.g.attributes.color.array, Tn = this.g.attributes.tint.array, N = this.N; let na = 0;
    for (const A of arcs) {
      if (na >= this.MAX) break;
      const end = clamp01(A.t / Math.max(1e-3, A.sweep)), k = A.alpha * (A.life > CG.SMEAR_OUT ? 1 : clamp01(A.life / CG.SMEAR_OUT)), col = linRGB(A.tint), r0 = A.r * 0.2;
      for (let i = 0; i <= N; i++) {
        const u = i / N, ang = A.a * end * u, cs = Math.cos(ang), sn = Math.sin(ang), o = (na * (N + 1) + i) * 6;
        for (let j = 0; j < 2; j++) {
          const rr = j ? A.r : r0, b = o + j * 3;
          P[b] = A.c[0] + (A.u[0] * cs + A.v[0] * sn) * rr; P[b + 1] = A.c[1] + (A.u[1] * cs + A.v[1] * sn) * rr; P[b + 2] = A.c[2] + (A.u[2] * cs + A.v[2] * sn) * rr;
          C[b] = u; C[b + 1] = j; C[b + 2] = k; Tn[b] = col[0]; Tn[b + 1] = col[1]; Tn[b + 2] = col[2];
        }
      }
      na++;
    }
    this.g.setDrawRange(0, na * N * 6); this.mesh.visible = na > 0;
    if (na) for (const k of ['position', 'color', 'tint']) this.g.attributes[k].needsUpdate = true;
  },
};
