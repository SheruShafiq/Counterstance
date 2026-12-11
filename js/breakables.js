// ─── Counterstance · things that break (CS-121) ────────────────────────────────────────────────────────────────────────
// The user (2026-09-29): "is destructible environment possible? ... physics based chaos"; (2026-10-01) "We need FAR more marks in
// the world, I really really really badly want a physics based, destructive envoirnment, where every little player's move leaves a
// visible impact"; (2026-10-02) "I have also mentioned destructible environment many time but you never commented on it."
// The first step: props on the roofs that break. Crates splinter, clay pots shatter and spill their soil, roof vents fold and
// ring, tile stacks scatter, stone pillars crack off in chunks, lantern posts snap and their light goes out. A cut breaks what it
// crosses; a body sent flying breaks what it hits; a slam, a dive, a Counter or a blast breaks everything around it. The pieces are
// real (they fly, tumble, bounce and settle) and they STAY as rubble (Settings → "Rubble that stays"). Co-op: a break is sent
// ('brk'), so both of you see the same thing broken.
'use strict';
const _bxM = new THREE.Matrix4(); // (reused every frame: AGENTS §4.2)

const BREAK_KINDS = {
  //            size [w,h,d]          hp   material for the pieces and the sound
  crate: { s: [0.9, 0.9, 0.9], hp: 2, mat: 'wood', col: ['#4a3626', '#5c4430', '#3a2a1e'] },
  pot: { s: [0.7, 0.85, 0.7], hp: 1, mat: 'clay', col: ['#6a3a2a', '#7a4632', '#2a1c16'] },
  vent: { s: [0.8, 1.1, 0.8], hp: 3, mat: 'metal', col: ['#3a3e48', '#4a505c', '#262a32'] },
  tiles: { s: [1.2, 0.5, 0.9], hp: 1, mat: 'tile', col: ['#3a2430', '#4a2e3a', '#2a1a22'] },
  pillar: { s: [0.5, 1.8, 0.5], hp: 4, mat: 'stone', col: ['#4a4252', '#5a5262', '#383040'] },
};

const Breakables = {
  list: [], chunks: [], nextId: 1, rubbleMesh: null, forms: null, CAP: 1200,

  // the rubble, one draw per form (2026-11-23): rock (stone, clay, tile, wood), plate (metal), shard (glass). Boxes on WebGL; on WebGPU each
  // its own shapes (js/webgpu/rubble.js). rubbleMesh: the rock draw, as before
  FORM: { metal: 'plate', glass: 'shard' },
  init() {
    this.forms = {};
    for (const form of ['rock', 'plate', 'shard']) {
      const M = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), this.CAP);
      M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.CAP * 3), 3);
      M.count = 1; M.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); M.frustumCulled = false; R.world.add(M); this.forms[form] = M;
    }
    this.rubbleMesh = this.forms.rock;
    this.mats = {};
  },
  mat(col) { return this.mats[col] || (this.mats[col] = Lit.track ? Lit.track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }), 'color') : new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })); },

  // Clear everything and place this layout's props (on every start or restart, so a fight begins whole)
  reset() {
    if (!this.rubbleMesh) this.init();
    Destruct.reset(); Destruct.marks.clear(); // walls whole again, craters and weapon scars gone
    TownStructure.reset();
    for (const b of this.list) this.removeProp(b);
    World.index(); this.parts = [];
    this.list.length = 0; this.chunks.length = 0; this.sync(); this.nextId = 1;
    if (!Settings.get('breakables')) return;
    const rnd = seededRand(1234); // the same props in the same places every time (and for both players in co-op)
    const spots = [];
    if (World.layout === 'arena') { const S = World.HALF / 22; for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + rnd() * 0.3, r = (5 + rnd() * 16) * S; spots.push([Math.cos(a) * r, Math.sin(a) * r]); } // (34 spread over the bigger roof since 2026-12-11; 14 within 20 m before)
      for (let c = 0; c < 6; c++) { const a = rnd() * TAU, r = (8 + rnd() * 12) * S, cx = Math.cos(a) * r, cz = Math.sin(a) * r; for (let j = 0; j < 4; j++) spots.push([cx + (j % 2) * 1.7 - 0.85, cz + (j >> 1) * 1.7 - 0.85]); } } // (and six heaps of four: something to slam a body through)
    else if (World.layout && World.layout.kind === 'playground') for (const st of World.layout.stations) for (let i = 0; i < 7; i++) { const a = rnd() * TAU, r = 5 + rnd() * 8; spots.push([st.x + Math.cos(a) * r, st.z + Math.sin(a) * r, st.y]); }
    else for (const l of World.lanterns || []) for (let i = 0; i < 2; i++) { const a = rnd() * TAU, p = l.position; spots.push([p.x + Math.cos(a) * 2.5, p.z + Math.sin(a) * 2.5, p.y]); }
    const kinds = (World.layout && World.layout.props && World.layout.props.kinds) || ['crate', 'crate', 'pot', 'pot', 'vent', 'tiles', 'pillar']; // (a place may name its own: the Riggers' Yard's, js/plans/yard.js)
    for (const [x, z, y0] of spots) {
      const kind = kinds[Math.floor(rnd() * kinds.length)], K = BREAK_KINDS[kind];
      const gy = World.groundAt(x, z, (y0 ?? 0) + 3); if (!Number.isFinite(gy)) continue;
      if (World.solidAt(x, gy + 0.5, z) || this.list.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6)) continue; // not inside a wall, not on top of another
      if (World.area && (x < World.area.x0 + 1 || x > World.area.x1 - 1 || z < World.area.z0 + 1 || z > World.area.z1 - 1)) continue;
      this.add(kind, x, gy, z, rnd() * TAU);
    }
  },
  add(kind, x, y, z, yaw = 0) {
    const P = World.layout && World.layout.props, own = P && P.col && P.col[kind], made = P && P.mat && P.mat[kind], K = own || made ? { ...BREAK_KINDS[kind], col: own || BREAK_KINDS[kind].col, mat: made || BREAK_KINDS[kind].mat } : BREAK_KINDS[kind], [w, h, d] = K.s, g = new THREE.Group(), c = (i) => this.mat(K.col[i]); // (and their colours, and what they're made of: props.col, props.mat)
    if (kind === 'crate') { g.add(this.box(w, h, d, c(0), 0, h / 2, 0)); for (const sx of [-1, 1]) g.add(this.box(0.08, h * 1.02, d * 1.02, c(2), sx * w * 0.42, h / 2, 0)); g.add(this.box(w * 1.02, 0.08, d * 1.02, c(1), 0, h * 0.5, 0)); }
    if (kind === 'pot') { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.32, h, 10), c(0)); m.position.y = h / 2; g.add(m); const s = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.4, 0.05, 10), c(2)); s.position.y = h - 0.03; g.add(s); }
    if (kind === 'vent') { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.35, w * 0.35, h, 10), c(1)); m.position.y = h / 2; g.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.55, 0.3, 10), c(0)); cap.position.y = h + 0.12; g.add(cap); }
    if (kind === 'tiles') for (let i = 0; i < 5; i++) g.add(this.box(w * (0.96 + rnd01() * 0.04), 0.09, d, c(i % 2), rnd01() * 0.06, 0.05 + i * 0.1, rnd01() * 0.06));
    if (kind === 'pillar') { g.add(this.box(w, h, d, c(0), 0, h / 2, 0)); g.add(this.box(w * 1.25, 0.14, d * 1.25, c(2), 0, h + 0.07, 0)); }
    g.position.set(x, y, z); g.rotation.y = yaw; World.G.add(g);
    const r = Math.max(w, d) * 0.5, box = World.box({ x0: x - r * 0.8, x1: x + r * 0.8, z0: z - r * 0.8, z1: z + r * 0.8, y0: y, y1: y + h });
    World.index();
    const b = { id: this.nextId++, kind, K, x, y, z, r, h, hp: K.hp, g, box, alive: true, hitAt: -9 };
    for (const o of g.children) if (o.geometry && /^(Box|Cylinder|Cone)Geometry$/.test(o.geometry.type)) this.instBox(o, b);
    this.list.push(b); return b;
  },
  // The props' parts in one draw a colour and a shape (HQ, 2026-11-04: the four crates on every campaign place were 8 of the club's draws and
  // 16 of the port's; then the pots' and vents' cylinders and cones the same way): each part stays in its prop's group, hidden, carrying its
  // transform (shoved, carried, chipped, tumbling, as before); the frame copies it into its colour's and shape's instanced draw just before
  // the scene renders; a prop that breaks or goes leaves the set (not drawn at all; its pieces are the rubble's, as before). A box is a unit
  // box scaled to its size; a cylinder or a cone shares the first one's geometry of the same make. Past INST parts in a set, a part draws
  // on its own as it did
  INST: 64, parts: [], sets: null,
  instBox(o, b) {
    if (!this.sets) { this.sets = new Map(); this.unit = new THREE.BoxGeometry(1, 1, 1); const s0 = R.scene.onBeforeRender; R.scene.onBeforeRender = function () { s0.apply(this, arguments); Breakables.syncBoxes(); }; }
    if (this.parts.length >= this.INST) this.parts = this.parts.filter((q) => q.b.alive && q.b.g.parent);
    const m = o.material, G = o.geometry, box = G.type === 'BoxGeometry', key = m.uuid + (box ? '|box' : '|' + G.type + JSON.stringify(G.parameters)); let S = this.sets.get(key);
    if (!S) { S = new THREE.InstancedMesh(box ? this.unit : G.clone(), m, this.INST); S.count = 0; R.world.add(S); this.sets.set(key, S); }
    if (this.parts.filter((q) => q.S === S).length >= this.INST) return;
    const P = G.parameters; o.visible = false; this.parts.push({ o, b, S, w: box ? P.width : 1, h: box ? P.height : 1, d: box ? P.depth : 1 });
  },
  syncBoxes() {
    if (!this.sets) return; for (const S of this.sets.values()) S.count = 0;
    for (const q of this.parts) { if (!q.b.alive || !q.b.g.parent) continue; const S = q.S; _bxM.makeScale(q.w, q.h, q.d).premultiply(q.o.matrixWorld); S.setMatrixAt(S.count++, _bxM); }
    // (culled as a whole by where its parts are: off the frame, the props cost no draw, as they didn't before)
    for (const S of this.sets.values()) { S.instanceMatrix.needsUpdate = true; if (S.count) S.computeBoundingSphere(); }
  },
  box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; },
  removeProp(b) { if (b.g.parent) b.g.parent.remove(b.g); b.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (b.box) { b.box.off = true; const i = World.boxes.indexOf(b.box); if (i >= 0) World.boxes.splice(i, 1); } },

  // ── what breaks them ──
  // a cut: everything in the hero's sector (Player.hitScan calls it once a swing)
  hitSector(P, range, half, power = 1, at = null) {
    TownStructure.cut(P, range, half, power, at);
    if(!TownStructure.active)for(const b of World.near(P.z)){
      if(b.off||(at?.scars?.has(b)))continue;const x=clamp(P.x,b.x0,b.x1),z=clamp(P.z,b.z0,b.z1);
      if(b.y1<P.y+.2||b.y0>P.y+2||!P.inSector({x,y:clamp(P.y,b.y0,b.y1),z,r:.1,h:1.5},range,half))continue;
      if(at)(at.scars ||=new Set()).add(b);Destruct.marks.cut(b,P,at,power);
    }
    for (const b of this.list) {
      if (!b.alive || (at && at.props && at.props.has(b))) continue;
      if (!P.inSector({ x: b.x, y: b.y, z: b.z, r: b.r, h: b.h }, range + 0.2, half)) continue;
      if (at) (at.props ||= new Set()).add(b);
      this.damage(b, power, [b.x - P.x, b.z - P.z]);
    }
  },
  // everything around a point: slams, dives, Counters, blasts
  blast(x, y, z, radius, power = 3) {
    if (TownStructure.active) TownStructure.hit(x, y + 0.4, z, radius, power);
    for (const b of this.list) {
      if (!b.alive || Math.abs(b.y - y) > 3) continue;
      const d = Math.hypot(b.x - x, b.z - z); if (d > radius + b.r) continue;
      this.damage(b, power * (1 - 0.5 * d / (radius + b.r)), [b.x - x, b.z - z], true);
    }
  },
  damage(b, power, dir, big = false) {
    if (!b.alive || b.carried) return; // (in Clyde's hands or in flight: heavy.js breaks it where it lands)
    b.hp -= Math.max(0.5, power);
    const L = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / L, uz = dir[1] / L;
    if (b.hp > 0) { // chipped: a piece flies, it shudders
      this.spawnPieces(b, 2, ux, uz, 0.5); b.g.rotation.z = rand(-0.06, 0.06); b.g.rotation.x = rand(-0.06, 0.06);
      Sound.say('chip_' + b.K.mat, { pan: panOf(b.x, b.z) }); Props.shove(b, power, ux, uz); return; // (Reactive everything: shoved, it tumbles and slides: bodies.js)
    }
    this.breakIt(b, ux, uz, big, true);
  },
  breakIt(b, ux = 0, uz = 1, big = false, send = false) {
    if (!b.alive) return; b.alive = false; b.hp = 0;
    this.removeProp(b); World.index();
    this.spawnPieces(b, b.kind === 'pillar' ? 14 : b.kind === 'tiles' ? 10 : 12, ux, uz, big ? 1.6 : 1);
    const cx = b.x, cy = b.y + b.h * 0.5, cz = b.z, M = b.K.mat, mt = FX.matterOfColour(b.K.col[0]);
    FX.dust(cx, b.y, cz, M === 'metal' || M === 'glass' ? 4 : 10, { speed: 3, size: [0.3, 0.7], up: 1, color: M === 'clay' ? '#5a3a2a' : mt ? mt.dust : '#8a7c86' }); // (its own stuff, ground fine; metal and glass hardly any)
    FX.chips(cx, cy, cz, { dir: [ux, 0.6, uz], n: 10, speed: [3, 9], spread: 1.2, size: M === 'glass' ? [0.02, 0.06] : [0.04, 0.1] });
    if (M === 'glass') for (let i = 0; i < 18; i++) FX.shard(cx, cy, cz, ux * rand(1, 6) + rand(-3, 3), rand(1, 5), uz * rand(1, 6) + rand(-3, 3), { size: rand(0.03, 0.1), color: pick(['#d7f9ff', '#82c5d1', '#edfaff']), life: rand(0.4, 1), grav: 22 });
    if (M === 'metal') for (let i = 0; i < 16; i++) FX.spark(cx, cy, cz, ux * rand(2, 8) + rand(-3, 3), rand(1, 6), uz * rand(2, 8) + rand(-3, 3), { color: '#ffd0a0', life: rand(0.2, 0.5) });
    if (M === 'clay') for (let i = 0; i < 14; i++) FX.ink(cx, b.y + 0.4, cz, 1, { dir: [ux, 0.5, uz], spread: 1.2, speed: [1, 4], size: [0.03, 0.07], color: '#2a1c16', accent: '#3a2a1e' }); // the soil
    if (M === 'wood') for (let i = 0; i < 12; i++) FX.spark(cx, cy, cz, ux * rand(2, 7) + rand(-2, 2), rand(1, 5), uz * rand(2, 7) + rand(-2, 2), { color: '#c8a070', life: rand(0.2, 0.45), len: 0.06, grav: 18 }); // splinters
    Decals.add(cx, cz, b.y, { kind: 'splat', size: b.r * 2.4, color: M === 'clay' ? '#1a1210' : '#0a0810', alpha: 0.6, life: 60 });
    Sound.say('break_' + M, { pan: panOf(b.x, b.z), big });
    if (b.kind === 'pillar' || big) Cam.addTrauma(0.08);
    if (send) Net.send('ev', { t: 'brk', id: b.id, ux: r3(ux), uz: r3(uz) }); // (a no-op when nobody's connected)
  },
  onNet(m) { const b = this.list.find((q) => q.id === m.id); if (b && b.alive) this.breakIt(b, m.ux || 0, m.uz || 1, false, false); },

  // ── the pieces: tumbling boxes that settle and stay ──
  spawnPieces(b, n, ux, uz, k = 1) {
    const [w, h, d] = b.K.s, s = (w + h + d) / 3;
    for (let i = 0; i < n; i++) {
      while (this.chunks.length >= Math.min(this.CAP, Settings.get('rubble'))) { if (!this.chunks.length) return; this.chunks.shift().gone = true; this.dirty = true; } // the oldest rubble goes first (Settings → Rubble that stays)
      const M = b.K.mat, flat = M === 'wood' || M === 'tile', small = i % 3 === 2, u = small ? 0.35 : 1; // (every third a small bit: the breaks are of all sizes)
      const sz = flat ? [s * rand(0.35, 0.7) * u, s * rand(0.05, 0.1), s * rand(0.12, 0.25) * u] : M === 'metal' ? [s * rand(0.25, 0.5) * u, s * rand(0.08, 0.16) * u, s * rand(0.2, 0.45) * u] : [s * rand(0.15, 0.35) * u, s * rand(0.12, 0.3) * u, s * rand(0.15, 0.32) * u];
      const sp = rand(2, 7) * k * (small ? 1.3 : 1);
      this.chunks.push({ x: b.x + rand(-w, w) * 0.4, y: b.y + rand(0.1, h), z: b.z + rand(-d, d) * 0.4, vx: ux * sp + rand(-2.5, 2.5), vy: rand(2, 6) * k, vz: uz * sp + rand(-2.5, 2.5),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), rand(0, TAU))), w: [rand(-12, 12), rand(-12, 12), rand(-12, 12)], s: sz, col: pick(b.K.col), material: M, v: Math.floor(Math.random() * 4), rest: false }); this.dirty = true;
    }
  },
  update(dt) {
    TownStructure.tick(dt);
    if (!this.forms || (!this.chunks.length && !this.dirty)) return;
    // (by material since 2026-10-17, Q167, FB-939: metal skips, wood slides, stone grips; embodied.js MaterialMotion)
    if (MaterialMotion.update(this.chunks, dt) || this.dirty) this.sync();
  },
  sync() {
    const F = this.forms; this.dirty = false; for (const M of Object.values(F)) M.count = 0;
    for (const c of this.chunks) { const M = F[this.FORM[c.material] || 'rock'], i = M.count++, v = M.userData.iVar;
      _bkP.set(c.x, c.y, c.z); _bkS.set(c.s[0], c.s[1], c.s[2]); _bkM.compose(_bkP, c.q, _bkS); M.setMatrixAt(i, _bkM); _c.set(c.col); M.setColorAt(i, _c); if (v) v.setX(i, c.v || 0); }
    // (a form with no pieces draws one of no size: its shaders made with the place's, never on the first break: a hitch otherwise)
    for (const M of Object.values(F)) { if (!M.count) { _bkM.makeScale(0, 0, 0); M.setMatrixAt(0, _bkM); M.count = 1; } M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; if (M.userData.iVar) M.userData.iVar.needsUpdate = true; }
  },
  // bodies flung into them (called from the enemies' update): fast enough, and it breaks
  bodyCheck(e) {
    const sp = Math.hypot(e.vx || 0, e.vz || 0); if (sp < 6) return;
    if (sp > 11 && Time.game - (e.wallHitAt ?? -9) > 0.4 && !(e.inBody && (e.inBody() || e.dead))) { const nx = e.x + e.vx / sp * (e.r + 0.3), nz = e.z + e.vz / sp * (e.r + 0.3); if (World.solidAt(nx, e.y + 1, nz)) { e.wallHitAt = Time.game; Destruct.hit(nx, e.y + 1, nz, 1.3, sp / 3.5); } } // thrown through a wall
    for (const b of this.list) if (b.alive && Math.abs(e.y - b.y) < b.h && Math.hypot(e.x - b.x, e.z - b.z) < b.r + (e.r || 0.4) + 0.2) this.damage(b, sp / 3, [e.vx, e.vz], true);
  },
};
const _bkE = new THREE.Euler(), _bkQ = new THREE.Quaternion(), _bkP = new THREE.Vector3(), _bkS = new THREE.Vector3(), _bkM = new THREE.Matrix4();
function seededRand(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let _bkSeed = 99; function rnd01() { _bkSeed = (_bkSeed * 16807) % 2147483647; return _bkSeed / 2147483647; }

// ── Walls, floors and roofs (CS-121, the user, 2026-10-02: "what I actually meant was being able to break walls, floor and roofs,
// large counters leaving enormous marks or craters") ──────────────────────────────────────────────────────────────────────────
// A wall, block, platform or pillar breaks for real. The first heavy blow splits it into a grid of solid blocks (each its own
// collision); every blow knocks out the blocks around it as rubble, and whatever is left hanging (nothing under it, nothing beside
// it holding it up) comes down. Rooftops and floors (the towers go down sixty metres) take craters instead: a jagged rim of slabs,
// a scorched bowl, cracks running out, and they stay. Restarting puts the world back. Co-op: every blow and crater is sent
// ('dst', 'crt') and both screens carve the same blocks.
const Destruct = {
  list: [], craters: [], cellGeo: null,
  register(box, meshes, mat, kind, perm = false) { if (perm) return box; box.dest = { meshes, mat, kind, id: this.list.length }; this.list.push(box); return box; },
  clearLayout() { this.list.length = 0; this.craters.length = 0; }, // World.load: a new world, a new list (the old meshes go with it)
  reset() { // a fight begins whole
    let any = false;
    for (const b of this.list) { const D = b.dest; if (!D.cells) continue; any = true;
      for (const c of D.cells) { const i = World.boxes.indexOf(c.box); if (i >= 0) World.boxes.splice(i, 1); }
      if (D.inst) { D.inst.parent && D.inst.parent.remove(D.inst); D.inst.dispose(); }
      D.cells = null; D.inst = null; for (const m of D.meshes) if (m) m.visible = true; b.off = false; if (!World.boxes.includes(b)) World.boxes.push(b); }
    for (const c of this.craters) for (const m of c.meshes) { m.parent && m.parent.remove(m); m.geometry && m.geometry.dispose(); }
    this.craters.length = 0; if (any) World.index();
  },
  // One shape reaches panels, props and the older rooftop kit. The host owns new shaped damage.
  damage(s) {
    if(!Settings.get('breakables')||!s||!['point','line','sweep','cone'].includes(s.kind)||!Array.isArray(s.from)||s.from.length!==3||!s.from.every(Number.isFinite))return;
    const a=s.from,b=s.to||a;if(!Array.isArray(b)||b.length!==3||!b.every(Number.isFinite))return;
    const r=clamp(Number(s.radius)||1,.1,40),force=clamp(Number(s.force)||3,.1,30),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=dx*dx+dy*dy+dz*dz,dist=Math.sqrt(L),reach=clamp(s.reach||dist||8,.1,150),angle=clamp(s.angle||.5,.02,1.5);
    if(Net.guest_){Net.send('ev',{t:'shapeHit',shape:s,place:Game.mode==='campaign'?Campaign.place:Game.mode});return;}
    const matches=(box)=>{
      const cx=clamp((box.x0+box.x1)/2,box.x0,box.x1),cz=(box.z0+box.z1)/2;
      let t=L?clamp01(((cx-a[0])*dx+(((box.y0+box.y1)/2)-a[1])*dy+(cz-a[2])*dz)/L):0;
      if(s.kind==='point')t=0;
      const x=a[0]+dx*t,y=a[1]+dy*t,z=a[2]+dz*t;
      if(s.kind==='cone'){
        const px=clamp(a[0],box.x0,box.x1)-a[0],pz=clamp(a[2],box.z0,box.z1)-a[2],d=Math.hypot(px,pz),len=Math.hypot(dx,dz)||1;
        return d<=reach&&Math.abs(Math.atan2(px*dz-pz*dx,px*dx+pz*dz))<=angle&&Math.max(box.y0-a[1],0,a[1]-box.y1)<=r+d*.12;
      }
      const vx=Math.max(box.x0-x,0,x-box.x1),vy=Math.max(box.y0-y,0,y-box.y1),vz=Math.max(box.z0-z,0,z-box.z1);
      return Math.hypot(vx,vy,vz)<=r || (s.ground&&box.y1<=y+.2&&box.y1>=y-2&&Math.hypot(vx,vz)<=r);
    };
    if(TownStructure.active){const ids=[];const query=s.kind==='cone'?reach:dist/2+r+4;TownStructure.near(s.kind==='cone'?a[0]:(a[0]+b[0])/2,s.kind==='cone'?a[2]:(a[2]+b[2])/2,query,n=>{if(matches(n.b))ids.push(n.id);});TownStructure.apply(ids,force,...a,true,s.kind==='point'?0:1,r);}
    else if(s.kind==='point')this.hit(...a,r,force);
    else if(s.kind==='cone'){const yaw=Math.atan2(dx,dz),N=12;for(let i=0;i<=N;i++){const an=yaw-angle+2*angle*i/N;this.line(a[0],a[2],a[0]+Math.sin(an)*reach,a[2]+Math.cos(an)*reach,a[1],r,force);}}
    else this.line(a[0],a[2],b[0],b[2],a[1],r,force);
    for(const p of Breakables.list)if(p.alive&&matches(p.box))Breakables.damage(p,force,[p.x-a[0],p.z-a[2]],force>3);
    if(s.ground){
      const E=force*force*force,dir=[dx||0,dz||1];if(s.kind==='point'){if(!TownStructure.active)this.crater(...a,r);Impact.hit(E,'disc',a,dir,{L:r*.8});}else if(s.kind==='cone')Impact.hit(E,'cone',a,dir,{L:reach,ang:angle,W:r*.3});else Impact.hit(E,'line',[(a[0]+b[0])/2,Math.max(a[1],b[1]),(a[2]+b[2])/2],dir,{L:Math.max(.3,Math.hypot(dx,dz)/2),W:r*.3}); // the blow's own shape, one mark (CS-239)
      // torn edges follow the cut, never a row of circular crater rims
      if(s.kind!=='point'&&s.kind!=='cone'){const len=Math.hypot(dx,dz)||1,N=Math.min(32,Math.ceil(len/2));for(let i=0;i<N;i++)for(const sign of [-1,1]){const t=(i+.5)/N,x=a[0]+dx*t-dz/len*r*sign,z=a[2]+dz*t+dx/len*r*sign,y=World.groundAt(x,z,a[1]+1);Breakables.spawnChunk(x,y+.12,z,-dz/len*sign*3,rand(1,3),dx/len*sign*3,rand(.3,.7),.18,rand(.2,.5),'#827a70');}}
    }
    return true;
  },
  // ── blows ──
  // everything within r of a point, if the blow is heavy enough for it (force: ~3 a heavy slam, 5 level 3, 8 a big Counter)
  hit(x, y, z, r, force, send = true) {
    if (TownStructure.active) return TownStructure.hit(x, y, z, r, force, send);
    if (!Settings.get('breakables') || force < 2.5) return;
    let changed = false;
    for (const b of this.list) {
      if (b.dest.kind === 'roof') continue;
      const dx = Math.max(b.x0 - x, 0, x - b.x1), dy = Math.max(b.y0 - y, 0, y - b.y1), dz = Math.max(b.z0 - z, 0, z - b.z1);
      if (Math.hypot(dx, dy, dz) > r) continue;
      if (this.carve(b, x, y, z, r * Math.min(1.4, 0.55 + force * 0.09))) changed = true;
    }
    if (changed) { World.index(); if (send) Net.send('ev', { t: 'dst', x: r3(x), y: r3(y), z: r3(z), r: r3(r), f: r3(force) }); }
    return changed;
  },
  // a cut through walls along a line (level 3's beam, the Thunderclap's flashes)
  line(x1, z1, x2, z2, y, width, force, send = true) {
    if (TownStructure.active) return TownStructure.line(x1, z1, x2, z2, y, width, force, send);
    const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(L / (width * 0.8)));
    let any = false; for (let i = 0; i <= n; i++) { const u = i / n; if (this.hit(lerp(x1, x2, u), y, lerp(z1, z2, u), width, force, false)) any = true; }
    if (send && any) Net.send('ev', { t: 'dsl', a: [r3(x1), r3(z1), r3(x2), r3(z2)], y: r3(y), w: r3(width), f: r3(force) });
  },
  onNet(m) { if (m.t === 'dst') this.hit(m.x, m.y, m.z, m.r, m.f, false); else if (m.t === 'dsl') this.line(m.a[0], m.a[1], m.a[2], m.a[3], m.y, m.w, m.f, false); else if (m.t === 'crt') this.crater(m.x, m.y, m.z, m.R, false); },
  // ── the grid ──
  split(b, s0 = 1.25) {
    const D = b.dest, w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0;
    let s = s0; while (Math.max(1, Math.round(w / s)) * Math.max(1, Math.round(h / s)) * Math.max(1, Math.round(d / s)) > 420) s *= 1.15;
    const nx = Math.max(1, Math.round(w / s)), ny = Math.max(1, Math.round(h / s)), nz = Math.max(1, Math.round(d / s)), cw = w / nx, ch = h / ny, cd = d / nz;
    let geo = this.cellGeo || (this.cellGeo = new THREE.BoxGeometry(1, 1, 1));
    if (D.town) { geo = geo.clone(); geo.setAttribute('townHide', new THREE.InstancedBufferAttribute(new Float32Array(nx * ny * nz).fill(15), 1)); } // (a town wall's blocks: seams between them, never the lit edges of each: WebGL's town look, TownLook.hide)
    const cells = [], inst = new THREE.InstancedMesh(geo, D.mat, nx * ny * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      const x0 = b.x0 + i * cw, y0 = b.y0 + j * ch, z0 = b.z0 + k * cd, idx = cells.length;
      const box = { x0, x1: x0 + cw, y0, y1: y0 + ch, z0, z1: z0 + cd, cellOf: b };
      cells.push({ i, j, k, idx, box, alive: true, x: x0 + cw / 2, y: y0 + ch / 2, z: z0 + cd / 2 }); World.boxes.push(box);
      _bkP.set(x0 + cw / 2, y0 + ch / 2, z0 + cd / 2); _bkS.set(cw * 1.002, ch * 1.002, cd * 1.002); _bkM.compose(_bkP, _bkQ.identity(), _bkS); inst.setMatrixAt(idx, _bkM);
    }
    inst.instanceMatrix.needsUpdate = true; World.G.add(inst);
    if (D.tint) { inst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cells.length * 3), 3); for (const c of cells) inst.setColorAt(c.idx, D.tint); } // (a town piece's own shade, kept by its blocks)
    if (D.shadows) inst.castShadow = inst.receiveShadow = true;
    for (const m of D.meshes) if (m) m.visible = false; if (D.hide) D.hide();
    b.off = true; const bi = World.boxes.indexOf(b); if (bi >= 0) World.boxes.splice(bi, 1); World.index(); // (a blow that splits a wall but takes no block left the index on the whole wall, which is off: its blocks weren't there to stand on, run on or be stopped by, 2026-10-14)
    Object.assign(D, { cells, inst, nx, ny, nz, cw, ch, cd, grid: (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) ? null : cells[(i * ny + j) * nz + k] });
  },
  carve(b, x, y, z, r) {
    const D = b.dest; if (!D.cells) this.split(b, D.cell);
    let gone = 0;
    for (const c of D.cells) if (c.alive && Math.hypot(c.x - x, c.y - y, c.z - z) < r) { this.drop(b, c, x, y, z, true); gone++; }
    if (!gone) return false;
    this.settle(b, x, y, z); this.loosen(b);
    const col = D.mat.uniforms && D.mat.uniforms.uColor ? '#' + D.mat.uniforms.uColor.value.getHexString() : D.mat.color ? '#' + D.mat.color.getHexString() : '#2a2030';
    FX.dust(x, y, z, Math.min(30, 6 + gone * 2), { speed: 5, size: [0.5, 1.2], up: 1.5, color: FX.matterOfColour(col).dust }); // (the wall's own stuff, ground fine)
    FX.chips(x, y, z, { dir: [0, 1, 0], n: 8 + gone, speed: [4, 12], spread: 1.4, size: [0.06, 0.16] });
    Sound.say('wallBreak', { pan: panOf(x, z), n: gone }); Cam.addTrauma(Math.min(0.5, 0.1 + gone * 0.03));
    return true;
  },
  drop(b, c, x, y, z, blown) { // a block leaves the wall: its collision goes, it becomes rubble (blown out of the blast, or falling)
    const D = b.dest; c.alive = false; c.box.off = true; // (off: a wall's scar on it goes too, Impact.update)
    const bi = World.boxes.indexOf(c.box); if (bi >= 0) World.boxes.splice(bi, 1);
    _bkM.makeScale(0, 0, 0); D.inst.setMatrixAt(c.idx, _bkM); D.inst.instanceMatrix.needsUpdate = true;
    const col = FX.matterOfColour(D.mat.uniforms && D.mat.uniforms.uColor ? '#' + D.mat.uniforms.uColor.value.getHexString() : D.mat.color ? '#' + D.mat.color.getHexString() : D.kind === 'plank' ? '#3a2a36' : '#2c2232').chips[Math.floor(Math.random() * 4)]; // (the wall's own colour)
    const dx = c.x - x, dy = c.y - y, dz = c.z - z, L = Math.hypot(dx, dy, dz) || 1, sp = blown ? rand(4, 11) : rand(0, 1.5);
    const n = 1, M = D.matter || 'stone'; // a block comes out as one piece (a blown one smaller: the rest of it is the gravel, below)
    // (a falling block: a little smaller than its place; it topples out of the wall toward the blow, the side the hole is open on, the faster
    // the higher it was, as a wall's top falls over, a little each way: a column of blocks falling together otherwise landed as a tower)
    // (and above the bottom row every other one breaks up as it comes down: chips and dust, not a whole block; a wall's top landed as a stack of
    // whole blocks standing on each other)
    if (!blown && c.j > 0 && (c.i + c.j + c.k) % 2) { FX.chips(c.x, c.y, c.z, { dir: [-dx / L, -0.5, -dz / L], n: 5, speed: [1, 4], spread: 1.4, size: [0.05, 0.14] }); FX.dust(c.x, c.y, c.z, 2, { speed: 1.5, size: [0.3, 0.6], up: 0.2, color: FX.matterOfColour(col)?.dust || '#8a8478' }); return; }
    if (!blown) { const hx = dx / (Math.hypot(dx, dz) || 1), hz = dz / (Math.hypot(dx, dz) || 1), v = (c.y - b.y0) * rand(0.6, 1.3) + rand(0.4, 1.2);
      Breakables.spawnChunk(c.x, c.y, c.z, -hx * v + rand(-0.9, 0.9), rand(-0.5, 0.5), -hz * v + rand(-0.9, 0.9), D.cw * rand(0.6, 0.85), D.ch * rand(0.55, 0.8), D.cd * rand(0.6, 0.85), col, false, 0, M); return; }
    for (let q = 0; q < n; q++) Breakables.spawnChunk(c.x + rand(-0.2, 0.2), c.y + rand(-0.2, 0.2), c.z + rand(-0.2, 0.2), dx / L * sp + rand(-1.5, 1.5), dy / L * sp + rand(2, 5), dz / L * sp + rand(-1.5, 1.5), D.cw * rand(0.45, 0.85), D.ch * rand(0.4, 0.8), D.cd * rand(0.45, 0.85), col, false, 0, M);
    // and what a blown block crumbles to: gravel and grit, thrown wider and faster than the block (FX's chips: physical, lit, short-lived;
    // the rubble's own budget is kept for the pieces that stay)
    if (M === 'stone') FX.chips(c.x, c.y, c.z, { dir: [dx / L, Math.max(0.3, dy / L + 0.5), dz / L], n: 4, speed: [sp * 0.8, sp * 1.4], spread: 0.9, size: [0.04, 0.12] });
  },
  // the blocks left round a hole: loosened, each a little out of true (turned a degree or three, sunk a centimetre), so the hole's edge reads
  // broken rather than cut; their collision stays the grid's
  loosen(b) {
    const D = b.dest; if (!D || !D.cells) return; let any = false;
    for (const c of D.cells) { if (!c.alive || c.loose) continue;
      let open = 0; for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) { const q = D.grid(c.i + di, c.j + dj, c.k + dk); if (q && !q.alive) open++; }
      if (!open || Math.random() < 0.4) continue; c.loose = true; any = true; const k = Math.min(1, open * 0.5);
      _bkE.set(rand(-0.035, 0.035) * k, rand(-0.03, 0.03) * k, rand(-0.04, 0.04) * k); _bkQ.setFromEuler(_bkE);
      _bkP.set(c.x + rand(-0.02, 0.02) * k, c.y - rand(0, 0.03) * k, c.z + rand(-0.02, 0.02) * k); _bkS.set(D.cw * rand(0.975, 1), D.ch * rand(0.975, 1), D.cd * rand(0.975, 1));
      _bkM.compose(_bkP, _bkQ, _bkS); D.inst.setMatrixAt(c.idx, _bkM); }
    if (any) D.inst.instanceMatrix.needsUpdate = true;
  },
  // what nothing holds up comes down: a block stands if it's on the ground (or on something solid), or joined to one that does;
  // a plank or a span is held at its ends
  settle(b, x, y, z) {
    const D = b.dest, held = new Set(), q = [];
    const grounded = (c) => (c.j === 0 && (b.y0 <= World.floorY + 0.2 || World.solidAt(c.x, b.y0 - 0.15, c.z))) || (D.kind === 'plank' && (c.i === 0 || c.i === D.nx - 1 || c.k === 0 || c.k === D.nz - 1) && World.solidAt(c.x + (c.i === 0 ? -D.cw : D.cw), c.y, c.z));
    if (D.span) { // masonry (a town wall's blocks): a block stands on what is under it; sideways it carries only so far (D.span metres) out from
      // a block that stands, and hangs from one above it as far: past that the overhang breaks off and comes down (a hole's lintel, a wall's top
      // cut from its base). Dijkstra on the grid: up costs nothing, across or down costs the block's size
      const far = new Map(), open = []; for (const c of D.cells) if (c.alive && grounded(c)) { far.set(c, 0); open.push(c); }
      while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (far.get(open[i]) < far.get(open[bi])) bi = i; const c = open[bi]; open[bi] = open[open.length - 1]; open.pop(); const f0 = far.get(c);
        for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = D.grid(c.i + di, c.j + dj, c.k + dk); if (!n || !n.alive) continue;
          const f = f0 + (dj > 0 ? 0 : dj < 0 ? D.ch : di ? D.cw : D.cd); if (f > D.span || f >= (far.get(n) ?? Infinity)) continue; far.set(n, f); open.push(n); } }
      for (const c of far.keys()) held.add(c);
    } else {
      for (const c of D.cells) if (c.alive && grounded(c)) { held.add(c); q.push(c); }
      while (q.length) { const c = q.pop(); for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = D.grid(c.i + di, c.j + dj, c.k + dk); if (n && n.alive && !held.has(n)) { held.add(n); q.push(n); } } }
    }
    let fell = 0; for (const c of D.cells) if (c.alive && !held.has(c)) { this.drop(b, c, x, y, z, false); fell++; }
    if (fell) { Sound.say('collapse', { pan: panOf(x, z), n: fell }); Cam.addTrauma(Math.min(0.6, 0.15 + fell * 0.02)); }
  },
  // ── craters ──
  crater(x, y, z, R, send = true) {
    if (TownStructure.active) TownStructure.hit(x, y - 0.25, z, R, 7, send); // (the town's pieces take it too; the crater still throws its rubble: 2026-11-23, in the yard, whose floor is town pieces that only mark a blow as hurt, craters threw none at all)
    if (!Settings.get('breakables') || R < 0.8) return;
    const gy = World.groundAt(x, z, y + 1), Y = Number.isFinite(gy) ? gy : y, meshes = [], M = FX.matter(x, Y, z), cols = M ? M.chips.slice(0, 3) : ['#2c2232', '#3a2a36', '#241a26']; // (the ground's own stuff)
    // the bowl, the scorch and the cracks are the impact system's scar now (CS-239: the caller's Impact.hit); the crater is its rubble
    // the rim: slabs of roof torn up and leaning outward, all the way round (rubble that's already at rest)
    const n = Math.round(10 + R * 7);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.12, 0.12), rr = R * rand(0.75, 1.05), s = rand(0.3, 0.6) * Math.min(3.2, 0.6 + R * 0.32);
      Breakables.spawnChunk(x + Math.cos(a) * rr, Y + s * 0.3, z + Math.sin(a) * rr, 0, 0, 0, s * rand(0.8, 1.6), s * rand(0.3, 0.6), s * rand(0.6, 1.2), pick(cols), true, a); }
    // and some thrown far, still coming down
    for (let i = 0; i < Math.round(R * 4); i++) { const a = rand(0, TAU), sp = rand(5, 9 + R); Breakables.spawnChunk(x + Math.cos(a) * R * 0.5, Y + 0.3, z + Math.sin(a) * R * 0.5, Math.cos(a) * sp, rand(5, 11), Math.sin(a) * sp, rand(0.15, 0.4), rand(0.08, 0.2), rand(0.15, 0.35), pick(cols)); }
    for (let i = 0; i < Math.round(R * 6); i++) FX.ember(x + rand(-R, R) * 0.6, Y + 0.1, z + rand(-R, R) * 0.6, { vy: rand(0.4, 1.5), life: rand(2, 5), color: pick(['#ff8a2a', '#ff5a2a', '#ffb070']) });
    this.craters.push({ x, y: Y, z, R, meshes });
    if (send) Net.send('ev', { t: 'crt', x: r3(x), y: r3(Y), z: r3(z), R: r3(R) });
  },
};
// rubble with a given size and colour (walls coming down, crater rims); rest: placed already lying there, tilted by ang
// material: what it is (stone, metal, glass, wood, clay, tile): how it moves (MaterialMotion) and, on WebGPU, its shape (js/webgpu/rubble.js:
// stone a broken rock, metal a torn and bent plate, glass a sharp shard)
Breakables.spawnChunk = function (x, y, z, vx, vy, vz, sx, sy, sz, col, rest = false, ang = 0, material = 'stone') {
  while (this.chunks.length >= Math.min(this.CAP, Settings.get('rubble'))) { if (!this.chunks.length) return; this.chunks.shift().gone = true; }
  const q = rest ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-0.5, 0.5), -ang, rand(0.2, 0.7) * (chance(0.5) ? 1 : -1))) : new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), rand(0, TAU)));
  if (material === 'glass') sy = Math.min(sy, rand(0.012, 0.025)); // (a pane breaks to pieces as thin as it was)
  else if (material === 'metal') sy = clamp(Math.max(sx, sz) * rand(0.15, 0.32), 0.03, 0.45); // (a torn plate: its box is its bend's)
  this.chunks.push({ x, y, z, vx, vy, vz, q, w: rest ? [0, 0, 0] : [rand(-6, 6), rand(-6, 6), rand(-6, 6)], s: [sx, sy, sz], col, rest, material, v: Math.floor(Math.random() * 4) });
  this.dirty = true;
};


// CS-192: weapons leave the battlefield behind them. Scars belong to the surface, and go when it goes. Since 2026-10-26 the mark is the
// impact system's (Impact.wall, CS-239: the same gouge, lit rim, cooling edge and dust as the ground's); here a blow finds the face it met
Destruct.marks = {
  clear() { Impact.clearWalls(); }, // (walls whole again: their scars gone)
  // the face of a box nearest a point (the side the blow came from), as its outward normal, and the point on it
  faceOf(b, x, y, z) {
    const px = clamp(x, b.x0, b.x1), py = clamp(y, b.y0, b.y1), pz = clamp(z, b.z0, b.z1);
    const f = [[Math.abs(px - b.x0), -1, 0, 0], [Math.abs(px - b.x1), 1, 0, 0], [Math.abs(py - b.y0), 0, -1, 0], [Math.abs(py - b.y1), 0, 1, 0], [Math.abs(pz - b.z0), 0, 0, -1], [Math.abs(pz - b.z1), 0, 0, 1]].sort((p, q) => p[0] - q[0])[0];
    return { n: [f[1], f[2], f[3]], p: [f[1] ? (f[1] > 0 ? b.x1 : b.x0) : px, py, f[3] ? (f[3] > 0 ? b.z1 : b.z0) : pz] };
  },
  // a cut that met a wall: the gash where the blade crossed the face toward the hero, laid along the blade's own way (an overhead cut's
  // runs down the wall, a side cut's level); a thrust or a boot, its pock
  cut(b, P, at, power) {
    const def = at && at.def, t = P.J && P.J.tip, tp = P.tipPrev, F = this.faceOf(b, P.x, P.y + 1, P.z); if (F.n[1]) return;
    const q = t ? [t.x, t.y, t.z] : [P.x, P.y + 1, P.z], pt = [F.n[0] ? F.p[0] : clamp(q[0], b.x0, b.x1), clamp(q[1], b.y0, b.y1), F.n[2] ? F.p[2] : clamp(q[2], b.z0, b.z1)];
    { const ex = pt[0] - P.x, ey = pt[1] - P.y - 1.1, ez = pt[2] - P.z, d = Math.hypot(ex, ey, ez) || 1, h = World.raycast(P.x, P.y + 1.1, P.z, ex / d, ey / d, ez / d, d + 0.3); if (!h || h.box !== b) return; } // (a face the blade could reach: not one behind another box)
    Impact.wall(1.6 * power * power, def && (def.blunt || def.cut === 2) ? 'point' : 'line', pt, F.n, t && tp ? [t.x - tp[0], t.y - tp[1], t.z - tp[2]] : null);
  },
  boxScar(b, x, y, z, kind = 0, power = 1) {
    const n = b.town || { b, solid: true, alive: !b.off }; this.surface(n, x, y, z, kind, power);
  },
  // a round that stopped in a wall: its pock (a blast's pellets each their own: the scatter)
  wallShot(x, y, z, size) {
    for (const b of World.near(z)) if (!b.off && x >= b.x0 - .06 && x <= b.x1 + .06 && z >= b.z0 - .06 && z <= b.z1 + .06 && y >= b.y0 - .06 && y <= b.y1 + .06) { this.boxScar(b, x, y, z, 0, Math.max(.1, (size - .22) / .13)); return true; }
    return false;
  },
  // kind: 0 a round's pock, 1 a cut's gash, 2 a crater (the town's damage, felt on both screens: their own, never sent)
  surface(n, x, y, z, kind = 0, power = 1) {
    if (!n.alive || !n.solid) return; const F = this.faceOf(n.b, x, y, z); if (F.n[1]) return; // (a top is the ground: its marks are Impact.hit's)
    // a crater on a wall is a crack (2026-11-23): a small spall where it was struck and fissures running out from it a metre and more, the
    // harder the blow the farther; the wall breaks open only when it has taken enough (TownStructure.fractureHit)
    if (kind === 2) { Impact.wall(Math.max(20, 8 * power), 'point', F.p, F.n, null, { remote: TownStructure.active, W: 0.08 + 0.035 * Math.min(4, power), crack: clamp(2 + power * 1.1, 2, 9) }); return; }
    Impact.wall(kind === 1 ? 1.6 * power * power : kind === 2 ? 8 * power : 0.8 + 5.2 * Math.min(1, power), ['point', 'line', 'disc'][clamp(Math.round(kind), 0, 2)], F.p, F.n, null, { remote: TownStructure.active });
  },
};
