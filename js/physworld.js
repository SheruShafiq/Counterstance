// ─── Counterstance · one physics world, the engine's, in both builds (2026-11-26) ──────────────────────────────────────────────────────
// The engine core's physics (Rapier: engine/core/src/physics.rs) for the game. Natively the core is the program itself (cs-core's
// global `core`); in a browser it is the same Rust compiled to WebAssembly without its renderer (engine/core/pkg-physics, ~0.6 MB
// gzipped), loaded only when a switch asks for it. Both are driven through engine/core/js/physics.js (CorePhysics), so the same calls
// run in Chrome and natively.
// The world mirrors the place the game already keeps (world.js): every solid box (walls, floors, steps, crates, a wall's blocks once it
// breaks: a box gone or `off` is taken out, one moved is made again), every slope as a solid wedge, the floor under everything and the
// walls round the area (the verlet ragdoll's clampInside). Nothing is built twice: the game's boxes stay the game's collision; this is
// their copy in the engine's world, for what moves on it (the dead first: CoreRagdoll below).
//   ?rag=core        the dead fall on it (CoreRagdoll in place of ragdoll.js's verlet one)
//   ?ragg=9.8        the dead's gravity (default RAG.G, the enemies' own 30 m/s²)
//   ?phys=debug      what the physics world holds, drawn over the scene: fixed in cyan, moving in orange, joints in pink (dim: asleep or off)
//   ?phys=1          the world loaded and kept, nothing drawn (to measure it)
'use strict';

const Phys = {
  want: /[?&](rag=core|phys=)/.test(location.search),
  ragOn: /[?&]rag=core/.test(location.search),
  debugOn: /[?&]phys=debug/.test(location.search),
  gravity: +((location.search.match(/[?&]ragg=([\d.]+)/) || [])[1] || 0) || null,
  ready: false, failed: null, P: null, loadMs: 0, native: false,
  layout: undefined, variant: undefined, boxes: new Map(), place: [], gen: 0, floorY: NaN, area: '',
  stepMs: 0, steps: 0, frameNo: 0, ccd: !/[?&]ccd=0/.test(location.search),

  // the core's physics: natively at once; in a browser the WebAssembly, fetched and compiled (async)
  async load() {
    if (this.ready || this.loading) return this.loading;
    const t0 = performance.now();
    this.loading = (async () => {
      try {
        let core = globalThis.core && globalThis.core.physicsCreateBoxes ? globalThis.core : null, CP = globalThis.CorePhysics;
        this.native = !!core;
        if (!core) {
          const base = new URL('engine/core/', document.baseURI).href;
          const [wasm, mod] = await Promise.all([import(base + 'pkg-physics/physics.js'), CP ? null : import(base + 'js/physics.js')]);
          await wasm.default({ module_or_path: base + 'pkg-physics/physics_bg.wasm' });
          core = new wasm.PhysicsCore(); if (!CP) CP = mod.CorePhysics;
        }
        this.P = new CP(THREE, core);
        this.P.gravity([0, -(this.gravity || RAG.G), 0]);
        this.P.rate(RAG.DT ? 1 / RAG.DT : 60); // (ragdoll.js's own fixed step, 60 a second: one a frame)
        this.ready = true; this.loadMs = performance.now() - t0;
        console.log(`[phys] the core's physics ready (${this.native ? 'native' : 'WebAssembly'}), ${this.loadMs.toFixed(0)} ms`);
      } catch (e) { this.failed = e; console.warn('[phys] the core\'s physics did not load:', e); }
    })();
    return this.loading;
  },

  // once a frame (Enemies.updateCorpses: it runs while a Counter holds the world too): the place kept in step, the world stepped, the view drawn
  frame(dt) {
    if (!this.want) return;
    if (!this.ready) { if (!this.loading) this.load(); return; }
    this.sync();
    this.steps = 0;
    if (this.live > 0) { this.stepMs = this.P.core.physicsStep(dt); this.steps = this.P.core.physicsSteps(); }
    this.frameNo++;
    if (this.debugOn) this.draw();
  },
  live: 0, // ragdolls awake in the world (none: it isn't stepped)

  // ── the place ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  sync(force = false) {
    const P = this.P;
    if (World.layout !== this.layout || World.variant !== this.variant) { // a new place: the old one's bodies go, the new one's come
      for (const id of this.place) P.remove(id); for (const r of this.boxes.values()) P.remove(r.id);
      this.place = []; this.boxes.clear(); this.floorY = NaN; this.area = '';
      this.layout = World.layout; this.variant = World.variant; force = true;
      for (const R of World.ramps) { // the wedge: its slope on top, solid down to its base (world.js ramp())
        const c = (x, z) => [x, World.rampY(R, x, z), z], b = R.base;
        this.place.push(P.hull([...c(R.x0, R.z0), ...c(R.x1, R.z0), ...c(R.x1, R.z1), ...c(R.x0, R.z1), R.x0, b, R.z0, R.x1, b, R.z0, R.x1, b, R.z1, R.x0, b, R.z1]));
      }
    }
    // the floor under everything, the walls round the area (as far as the area goes, from well below the floor to well above it)
    const a = World.area, ak = a ? `${a.x0},${a.x1},${a.z0},${a.z1}` : '';
    if (World.floorY !== this.floorY || ak !== this.area) {
      for (const id of this.edges || []) P.remove(id);
      const y = World.floorY, list = [[0, y - 1, 0, 4000, 1, 4000, 0.9]];
      if (a) { const cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2, hx = (a.x1 - a.x0) / 2, hz = (a.z1 - a.z0) / 2, H = 150;
        list.push([a.x0 - 0.5, y + H - 20, cz, 0.5, H, hz + 1, 0.5], [a.x1 + 0.5, y + H - 20, cz, 0.5, H, hz + 1, 0.5], [cx, y + H - 20, a.z0 - 0.5, hx + 1, H, 0.5, 0.5], [cx, y + H - 20, a.z1 + 0.5, hx + 1, H, 0.5, 0.5]); }
      this.edges = P.boxes(list); this.floorY = World.floorY; this.area = ak;
    }
    // the boxes: the new made, the moved made again, the gone or broken taken out (and the mended put back). A place has thousands
    // (the yard 10,350: its floor is tiles), ~0.5 ms to go through: whenever their number changes (a block knocked out, a crate carried
    // off), when asked (force), and a sweep every 20 frames for the rest (a box turned off where it lies)
    if (!force && World.boxes.length === this.count && (this.sweep = (this.sweep || 0) + 1) % 20) return;
    this.count = World.boxes.length;
    const gen = ++this.gen, make = [], made = [];
    for (const b of World.boxes) {
      let r = this.boxes.get(b);
      if (r && (r.x0 !== b.x0 || r.x1 !== b.x1 || r.y0 !== b.y0 || r.y1 !== b.y1 || r.z0 !== b.z0 || r.z1 !== b.z1)) { P.remove(r.id); this.boxes.delete(b); r = null; }
      if (!r) { make.push([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2, 0.7]); made.push(b); continue; }
      r.gen = gen; const on = !b.off; if (on !== r.on) { r.on = on; P.enable(r.id, on); }
    }
    if (make.length) P.boxes(make).forEach((id, i) => { const b = made[i]; const r = { id, gen, on: true, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1 }; this.boxes.set(b, r); if (b.off) { r.on = false; P.enable(id, false); } });
    for (const r of this.boxes.values()) if (r.gen !== gen && r.on) { r.on = false; P.enable(r.id, false); }
  },

  // ── the debug view: the world's own colliders as lines, near the camera ─────────────────────────────────────────────────────────
  draw() {
    if (this.frameNo % 2 && this.lines) return; // (every other frame is enough to look at)
    const c = Cam.pos || { x: Player.x, y: Player.y, z: Player.z }, L = this.P.debugLines([c.x, c.y, c.z], 45), n = L.length / 7;
    if (!this.lines) {
      const g = new THREE.BufferGeometry(); this.cap = 0;
      const front = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: true, transparent: true, opacity: 0.95, fog: false }));
      const behind = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, transparent: true, opacity: 0.18, fog: false }));
      front.frustumCulled = behind.frustumCulled = false; front.renderOrder = 999; behind.renderOrder = 998;
      this.lines = new THREE.Group(); this.lines.add(behind, front); this.lineGeo = g; R.scene.add(this.lines);
    }
    if (n * 2 > this.cap) { this.cap = Math.ceil(n * 2 * 1.5) + 64; this.lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.cap * 3), 3)); this.lineGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.cap * 3), 3)); }
    const P = this.lineGeo.attributes.position.array, C = this.lineGeo.attributes.color.array;
    const COLS = { 0: [0.2, 0.95, 1], 1: [1, 0.55, 0.1], 2: [0.6, 1, 0.3], 3: [1, 0.35, 0.8] };
    for (let i = 0; i < n; i++) {
      const o = i * 7, k = L[o + 6], dim = k >= 10 ? 0.3 : 1, col = COLS[k % 10] || COLS[0];
      P.set([L[o], L[o + 1], L[o + 2], L[o + 3], L[o + 4], L[o + 5]], i * 6);
      C.set([col[0] * dim, col[1] * dim, col[2] * dim, col[0] * dim, col[1] * dim, col[2] * dim], i * 6);
    }
    this.lineGeo.setDrawRange(0, n * 2); this.lineGeo.attributes.position.needsUpdate = this.lineGeo.attributes.color.needsUpdate = true;
  },
};
if (Phys.want) Phys.load();

// ─── the dead on it: a ragdoll of capsules and joints over the same fifteen points as ragdoll.js (RAG_J) ──────────────────────────────
// The chest and pelvis are one rigid piece (as ragdoll.js's RAG_CORE), the head, the upper and lower arms and legs a capsule each. Knees and
// elbows are hinges that bend one way; the head turns only so far off the spine (0.95 rad), the thighs only so far off the hips' down-and-
// forward (1.45 rad), as ragdoll.js's cones. Joints have a little friction (a limp body's limbs don't swing on). Its pose goes back into
// the fifteen points, and from them into the figure (Ragdoll.pose: the same frames every kind of figure reads), so heroes, cast and
// enemies all get it. It starts as ragdoll.js's does (it is one: the same start, the blow's speed and the flight's spin), lands, splats
// on walls (and goes through those that give), and sleeps; asleep, its bodies leave the world.
const CRAG = {
  FRICTION: 0.8, DENSITY: 985, DAMP: [0.05, 0.5],
  DOWN_DAMP: [0.3, 3],               // lying on the ground: a dead body's limbs don't swing on like pendulums (ragdoll.js's LIMP)
  JOINT_DAMP: 0.4,                   // the joints' friction (N m s / rad, × the body's scale²)
  ELBOW_MAX: 2.55, KNEE_MAX: 2.45,   // how far they fold (rad)
  NECK: 0.7, NECK_TWIST: 0.6,        // the head's swing off the spine on each of two axes (≈0.95 corner to corner), its twist
  HIP: 1.05, HIP_TWIST: 0.5,         // the thigh's off the hips' down-and-forward (≈1.45 corner to corner)
  HIP_PITCH: 0.575,                  // that rest's lean forward (tan: 0.575 is 30° off straight down)
  SHOULDER: 1.65, SHOULDER_TWIST: 0.9,
};
const _pwq = new THREE.Quaternion(), _pwq2 = new THREE.Quaternion(), _pwv = new THREE.Vector3(), _pwv2 = new THREE.Vector3(), _pwX = new THREE.Vector3(1, 0, 0), _pwY = new THREE.Vector3(0, 1, 0);
const _pwm = new THREE.Matrix4(), _pwdummy = new THREE.Object3D();

class CoreRagdoll extends Ragdoll {
  constructor(e, v, spin = null, push = null) {
    super(e, v, spin, push); // (the points, their start speeds (in this.q: verlet's last step) and the figure readied, as ragdoll.js's)
    const P = Phys.P, s = e.scale || 1, p = this.p, pt = (i) => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    const vel = (i) => new THREE.Vector3((p[i * 3] - this.q[i * 3]) / RAG.DT, (p[i * 3 + 1] - this.q[i * 3 + 1]) / RAG.DT, (p[i * 3 + 2] - this.q[i * 3 + 2]) / RAG.DT);
    // the chest's frame: up the spine, right across the shoulders, forward out of the chest (as ragdoll.js's solve)
    const up = pt(R_NECK).sub(pt(R_HIP)).normalize(), rt = pt(R_SHR).sub(pt(R_SHL)); rt.addScaledVector(up, -rt.dot(up)).normalize(); const fw = new THREE.Vector3().crossVectors(up, rt).normalize();
    const parts = this.parts = []; // [{ id, pts: [[joint index, local xyz]], v }]
    const add = (pos, quat, shape, size, pts, extra = {}) => {
      _pwdummy.position.copy(pos); _pwdummy.quaternion.copy(quat); _pwdummy.scale.set(1, 1, 1); _pwdummy.updateMatrixWorld(true);
      const id = P.body(_pwdummy, { shape, size, density: CRAG.DENSITY, friction: CRAG.FRICTION, damping: CRAG.DAMP, group: this.group, ...extra }); P.objects[id] = null; // (its pose is read here, not put on an object)
      const inv = _pwq.copy(quat).invert(), part = { id, pts: pts.map((i) => [i, pt(i).sub(pos).applyQuaternion(inv)]) };
      parts.push(part); return part;
    };
    this.group = (Phys.groups = ((Phys.groups || 0) % 31) + 1);
    // the trunk: a box from the hips to the neck, as wide as the shoulders
    const hip = pt(R_HIP), neck = pt(R_NECK), mid = hip.clone().add(neck).multiplyScalar(0.5), len = hip.distanceTo(neck);
    // (its basis right-handed: fw = up × rt, so x × y = z needs x = -rt. With rt as x the matrix was a mirror (det -1), and the
    // quaternion taken from a mirror is no rotation: the box lay turned off the chest whenever the body was tilted, 2026-11-27)
    const qT = new THREE.Quaternion().setFromRotationMatrix(_pwm.makeBasis(rt.clone().negate(), up, fw)).normalize();
    const wide = Math.max(pt(R_SHR).distanceTo(pt(R_SHL)), pt(R_HPR).distanceTo(pt(R_HPL))) / 2;
    // (the trunk touches its own forearms and shins, group 0: they fold against the ribs instead of through them. The limbs keep the
    // body's group, so they pass each other, and a limb and what it hangs from never touch: the joints leave their contacts off)
    const trunk = add(mid, qT, 'box', [Math.max(0.1 * s, wide * 0.8), len / 2, 0.1 * s], [R_HIP, R_NECK, R_SHR, R_SHL, R_HPR, R_HPL], { fast: Phys.ccd, group: 0 }); // (continuous collision for the trunk: a body thrown into a wall)
    // a capsule from point a to point b
    const seg = (a, b, r, pts) => { const A = pt(a), B = pt(b), d = B.clone().sub(A), L = d.length() || 1e-3; d.divideScalar(L);
      return add(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(_pwY, d), 'capsule', [Math.max(0.02, L / 2 - r * 0.5), r], pts); };
    const head = seg(R_NECK, R_HEAD, 0.1 * s, [R_HEAD]);
    const uaR = seg(R_SHR, R_ELR, 0.055 * s, [R_ELR]), faR = seg(R_ELR, R_HAR, 0.045 * s, [R_HAR]);
    const uaL = seg(R_SHL, R_ELL, 0.055 * s, [R_ELL]), faL = seg(R_ELL, R_HAL, 0.045 * s, [R_HAL]);
    const thR = seg(R_HPR, R_KNR, 0.075 * s, [R_KNR]), shR = seg(R_KNR, R_FTR, 0.055 * s, [R_FTR]);
    const thL = seg(R_HPL, R_KNL, 0.075 * s, [R_KNL]), shL = seg(R_KNL, R_FTL, 0.055 * s, [R_FTL]);
    // the joints. A ball joint's frame: x along its rest (the spine, the hips' down-and-forward, out to the side), its child's frame turned
    // from that by the bone's turn now, so the limits are about the rest and not about the pose it died in.
    const frameX = (dir) => new THREE.Quaternion().setFromUnitVectors(_pwX, dir.clone().normalize());
    const ball = (a, b, at, rest, bone, swing, twist) => { const fa = frameX(rest), fb = new THREE.Quaternion().setFromUnitVectors(rest.clone().normalize(), bone.clone().normalize()).multiply(fa);
      return P.joint(a.id, b.id, { kind: 'ball', at: pt(at).toArray(), frame: fa.toArray(), frameB: fb.toArray(), swing, twist }); };
    // a hinge: its axis square to the bend (the bend it has, or the way it goes when straight); 0 is the pose now, the limits from straight
    // (a little past it) to fully folded
    const hinge = (a, b, root, at, end, toward, max) => {
      const u = pt(at).sub(pt(root)).normalize(), f = pt(end).sub(pt(at)).normalize(), bend = Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1));
      const n = new THREE.Vector3().crossVectors(u, f);
      if (bend < 0.15 || n.lengthSq() < 1e-6) { const t = toward.clone().addScaledVector(u, -toward.dot(u)).normalize(); n.crossVectors(u, t); }
      n.normalize(); const fr = frameX(n).toArray();
      return P.joint(a.id, b.id, { kind: 'hinge', at: pt(at).toArray(), frame: fr, limits: [-bend - 0.03, max - bend] });
    };
    const back = fw.clone().negate(), hipRest = up.clone().multiplyScalar(-1).addScaledVector(fw, CRAG.HIP_PITCH).normalize();
    const J = this.joints = [
      ball(trunk, head, R_NECK, up, pt(R_HEAD).sub(neck), CRAG.NECK, CRAG.NECK_TWIST),
      ball(trunk, uaR, R_SHR, rt, pt(R_ELR).sub(pt(R_SHR)), CRAG.SHOULDER, CRAG.SHOULDER_TWIST),
      ball(trunk, uaL, R_SHL, rt.clone().negate(), pt(R_ELL).sub(pt(R_SHL)), CRAG.SHOULDER, CRAG.SHOULDER_TWIST),
      hinge(uaR, faR, R_SHR, R_ELR, R_HAR, fw, CRAG.ELBOW_MAX), hinge(uaL, faL, R_SHL, R_ELL, R_HAL, fw, CRAG.ELBOW_MAX),
      ball(trunk, thR, R_HPR, hipRest, pt(R_KNR).sub(pt(R_HPR)), CRAG.HIP, CRAG.HIP_TWIST),
      ball(trunk, thL, R_HPL, hipRest, pt(R_KNL).sub(pt(R_HPL)), CRAG.HIP, CRAG.HIP_TWIST),
      hinge(thR, shR, R_HPR, R_KNR, R_FTR, back, CRAG.KNEE_MAX), hinge(thL, shL, R_HPL, R_KNL, R_FTL, back, CRAG.KNEE_MAX),
    ];
    for (const j of J) P.drive(j, [0, 0, 0], 0, CRAG.JOINT_DAMP * s * s); // (friction only: no pose to hold)
    // each part's start: the mean of its points' speeds, and the flight's spin
    for (const part of parts) { const vv = new THREE.Vector3(); for (const [i] of part.pts) vv.add(vel(i)); vv.divideScalar(part.pts.length);
      P.setVelocity(part.id, [vv.x, vv.y, vv.z, spin ? spin[0] * spin[3] : 0, spin ? spin[1] * spin[3] : 0, spin ? spin[2] * spin[3] : 0]); }
    this.ids = Uint32Array.from(parts.map((x) => x.id)); this.prev = null; this.v = [0, 0, 0]; this.vNeck = [0, 0, 0];
    this.g = new Float32Array(RAG_J.length); this.g[R_HIP] = World.groundAt(hip.x, hip.z, hip.y + 0.3);
    this.core = true; Phys.live++;
  }
  vel() { return this.v; }
  kick(v, at = R_HIP) { // a blow on a body lying there: it wakes and takes it
    if (!this.ids) return; if (this.asleep) return; this.calm = 0;
    for (const part of this.parts) { const k = part.pts.some(([i]) => i === at) ? 1 : 0.35, c = Phys.P.velocity(part.id); Phys.P.setVelocity(part.id, [c[0] + v[0] * k, c[1] + v[1] * k, c[2] + v[2] * k, c[3], c[4], c[5]]); }
  }
  update(dt) {
    if (this.asleep || !this.ids) return false;
    if (!Phys.steps) return false; // (the world didn't step this frame)
    this.t += dt; const P = Phys.P, X = P.posesOf(this.ids), p = this.p;
    for (let k = 0; k < this.parts.length; k++) { const o = k * 7; _pwv.set(X[o], X[o + 1], X[o + 2]); _pwq.set(X[o + 3], X[o + 4], X[o + 5], X[o + 6]);
      for (const [i, l] of this.parts[k].pts) { _pwv2.copy(l).applyQuaternion(_pwq).add(_pwv); p[i * 3] = _pwv2.x; p[i * 3 + 1] = _pwv2.y; p[i * 3 + 2] = _pwv2.z; } }
    // speeds from the last frame's poses: the hips' (the game's), the fastest point's (to sleep), the landing and the splat
    let fast = 0; const q = this.q, h = dt > 1e-5 ? 1 / dt : 0;
    if (this.prev) for (let i = 0; i < RAG_J.length; i++) { const o = i * 3; const sp = Math.hypot(p[o] - q[o], p[o + 1] - q[o + 1], p[o + 2] - q[o + 2]) * h; if (sp > fast) { fast = sp; this.fastI = i; } }
    const v = [(p[0] - q[0]) * h, (p[1] - q[1]) * h, (p[2] - q[2]) * h], vn = [(p[3] - q[3]) * h, (p[4] - q[4]) * h, (p[5] - q[5]) * h];
    if (this.prev) {
      this.g[R_HIP] = World.groundAt(p[0], p[2], p[1] + 0.3);
      if (!this.landed && this.v[1] < -4 && v[1] > this.v[1] * 0.4 && p[1] - this.g[R_HIP] < 0.45) { this.landed = true; this.onLand(-this.v[1]); if (!this.damped) { this.damped = true; for (const part of this.parts) P.damping(part.id, CRAG.DOWN_DAMP); } } // (on the ground: limp from the first touch, not tumbling on into a ball)
      // the chest into a wall at speed: its crack and crater there, or through it where the wall gives (then on at the speed it had)
      for (const [i, was, now] of [[R_HIP, this.v, v], [R_NECK, this.vNeck, vn]]) {
        const sp = Math.hypot(was[0], was[2]), sn = Math.hypot(now[0], now[2]);
        if (this.splatted || !this.e.ragSplat || sp < BODY.SPLAT || sn > sp * 0.5) continue;
        const o = i * 3, ax = p[o] + was[0] / sp * 0.35, az = p[o + 2] + was[2] / sp * 0.35;
        if (!World.solidAt(ax, p[o + 1], az)) continue;
        this.splatted = true;
        if (this.e.ragSplat(ax, p[o + 1], az, was[0], was[2], sp)) { Phys.sync(true); for (const part of this.parts) { const c = P.velocity(part.id); P.setVelocity(part.id, [was[0], c[1], was[2], c[3], c[4], c[5]]); } }
        break;
      }
    }
    this.prev = true; this.v = v; this.vNeck = vn; q.set(p); this.fast = fast;
    // down: the trunk on the ground (hips or neck within a hand of it) and no longer thrown about
    if (!this.down && this.t > 0.3 && Math.hypot(v[0], v[1], v[2]) < 3 && Math.min(p[1] - this.g[R_HIP], p[4] - World.groundAt(p[3], p[5], p[4] + 0.3)) < 0.3) { this.down = true; if (!this.damped) { this.damped = true; for (const part of this.parts) P.damping(part.id, CRAG.DOWN_DAMP); } }
    // asleep when every point has been near still a while (as ragdoll.js), or long enough has gone; its bodies leave the world
    if (fast < RAG.SLEEP_V) this.calm += dt; else this.calm = 0;
    if (fast < RAG.SLEEP_V2) this.calm2 = (this.calm2 || 0) + dt; else this.calm2 = 0;
    if (((this.calm > RAG.SLEEP_T || this.calm2 > RAG.SLEEP_T2 || P.sleeping(this.ids[0])) && this.t > 0.5) || this.t > RAG.LIFE || p[1] < -60) { this.asleep = true; this.dispose(); } // (or Rapier has put it to sleep)
    this.pose();
    return true;
  }
  dispose() { if (!this.ids) return; for (const id of this.ids) Phys.P.remove(id); this.ids = null; Phys.live--; }
}
