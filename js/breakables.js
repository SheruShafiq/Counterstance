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

const BREAK_KINDS = {
  //            size [w,h,d]          hp   material for the pieces and the sound
  crate: { s: [0.9, 0.9, 0.9], hp: 2, mat: 'wood', col: ['#4a3626', '#5c4430', '#3a2a1e'] },
  pot: { s: [0.7, 0.85, 0.7], hp: 1, mat: 'clay', col: ['#6a3a2a', '#7a4632', '#2a1c16'] },
  vent: { s: [0.8, 1.1, 0.8], hp: 3, mat: 'metal', col: ['#3a3e48', '#4a505c', '#262a32'] },
  tiles: { s: [1.2, 0.5, 0.9], hp: 1, mat: 'tile', col: ['#3a2430', '#4a2e3a', '#2a1a22'] },
  pillar: { s: [0.5, 1.8, 0.5], hp: 4, mat: 'stone', col: ['#4a4252', '#5a5262', '#383040'] },
};

const Breakables = {
  list: [], chunks: [], nextId: 1, rubbleMesh: null, CAP: 1200,

  init() {
    const g = new THREE.BoxGeometry(1, 1, 1);
    this.rubbleMesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#ffffff' }), this.CAP);
    this.rubbleMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.CAP * 3), 3);
    this.rubbleMesh.count = 0; this.rubbleMesh.frustumCulled = false; R.world.add(this.rubbleMesh);
    this.mats = {};
  },
  mat(col) { return this.mats[col] || (this.mats[col] = Lit.track ? Lit.track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }), 'color') : new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })); },

  // Clear everything and place this layout's props (on every start or restart, so a fight begins whole)
  reset() {
    if (!this.rubbleMesh) this.init();
    Destruct.reset(); // walls whole again, craters gone
    TownStructure.reset();
    for (const b of this.list) this.removeProp(b);
    World.index();
    this.list.length = 0; this.chunks.length = 0; this.rubbleMesh.count = 0; this.nextId = 1;
    if (!Settings.get('breakables')) return;
    const rnd = seededRand(1234); // the same props in the same places every time (and for both players in co-op)
    const spots = [];
    if (World.layout === 'arena') for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd() * 0.3, r = 8 + rnd() * 12; spots.push([Math.cos(a) * r, Math.sin(a) * r]); }
    else if (World.layout && World.layout.kind === 'playground') for (const st of World.layout.stations) for (let i = 0; i < 7; i++) { const a = rnd() * TAU, r = 5 + rnd() * 8; spots.push([st.x + Math.cos(a) * r, st.z + Math.sin(a) * r, st.y]); }
    else for (const l of World.lanterns || []) for (let i = 0; i < 2; i++) { const a = rnd() * TAU, p = l.position; spots.push([p.x + Math.cos(a) * 2.5, p.z + Math.sin(a) * 2.5, p.y]); }
    const kinds = ['crate', 'crate', 'pot', 'pot', 'vent', 'tiles', 'pillar'];
    for (const [x, z, y0] of spots) {
      const kind = kinds[Math.floor(rnd() * kinds.length)], K = BREAK_KINDS[kind];
      const gy = World.groundAt(x, z, (y0 ?? 0) + 3); if (!Number.isFinite(gy)) continue;
      if (World.solidAt(x, gy + 0.5, z) || this.list.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6)) continue; // not inside a wall, not on top of another
      if (World.area && (x < World.area.x0 + 1 || x > World.area.x1 - 1 || z < World.area.z0 + 1 || z > World.area.z1 - 1)) continue;
      this.add(kind, x, gy, z, rnd() * TAU);
    }
  },
  add(kind, x, y, z, yaw = 0) {
    const K = BREAK_KINDS[kind], [w, h, d] = K.s, g = new THREE.Group(), c = (i) => this.mat(K.col[i]);
    if (kind === 'crate') { g.add(this.box(w, h, d, c(0), 0, h / 2, 0)); for (const sx of [-1, 1]) g.add(this.box(0.08, h * 1.02, d * 1.02, c(2), sx * w * 0.42, h / 2, 0)); g.add(this.box(w * 1.02, 0.08, d * 1.02, c(1), 0, h * 0.5, 0)); }
    if (kind === 'pot') { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.32, h, 10), c(0)); m.position.y = h / 2; g.add(m); const s = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.4, 0.05, 10), c(2)); s.position.y = h - 0.03; g.add(s); }
    if (kind === 'vent') { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.35, w * 0.35, h, 10), c(1)); m.position.y = h / 2; g.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.55, 0.3, 10), c(0)); cap.position.y = h + 0.12; g.add(cap); }
    if (kind === 'tiles') for (let i = 0; i < 5; i++) g.add(this.box(w * (0.96 + rnd01() * 0.04), 0.09, d, c(i % 2), rnd01() * 0.06, 0.05 + i * 0.1, rnd01() * 0.06));
    if (kind === 'pillar') { g.add(this.box(w, h, d, c(0), 0, h / 2, 0)); g.add(this.box(w * 1.25, 0.14, d * 1.25, c(2), 0, h + 0.07, 0)); }
    g.position.set(x, y, z); g.rotation.y = yaw; World.G.add(g);
    const r = Math.max(w, d) * 0.5, box = World.box({ x0: x - r * 0.8, x1: x + r * 0.8, z0: z - r * 0.8, z1: z + r * 0.8, y0: y, y1: y + h });
    World.index();
    const b = { id: this.nextId++, kind, K, x, y, z, r, h, hp: K.hp, g, box, alive: true, hitAt: -9 };
    this.list.push(b); return b;
  },
  box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; },
  removeProp(b) { if (b.g.parent) b.g.parent.remove(b.g); b.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (b.box) { b.box.off = true; const i = World.boxes.indexOf(b.box); if (i >= 0) World.boxes.splice(i, 1); } },

  // ── what breaks them ──
  // a cut: everything in the hero's sector (Player.hitScan calls it once a swing)
  hitSector(P, range, half, power = 1, at = null) {
    TownStructure.cut(P, range, half, power, at);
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
    if (!b.alive) return;
    b.hp -= Math.max(0.5, power);
    const L = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / L, uz = dir[1] / L;
    if (b.hp > 0) { // chipped: a piece flies, it shudders
      this.spawnPieces(b, 2, ux, uz, 0.5); b.g.rotation.z = rand(-0.06, 0.06); b.g.rotation.x = rand(-0.06, 0.06);
      Sound.say('chip_' + b.K.mat, { pan: panOf(b.x, b.z) }); return;
    }
    this.breakIt(b, ux, uz, big, true);
  },
  breakIt(b, ux = 0, uz = 1, big = false, send = false) {
    if (!b.alive) return; b.alive = false; b.hp = 0;
    this.removeProp(b); World.index();
    this.spawnPieces(b, b.kind === 'pillar' ? 14 : b.kind === 'tiles' ? 10 : 12, ux, uz, big ? 1.6 : 1);
    const cx = b.x, cy = b.y + b.h * 0.5, cz = b.z, M = b.K.mat;
    FX.dust(cx, b.y, cz, 10, { speed: 3, size: [0.3, 0.7], up: 1, color: M === 'clay' ? '#5a3a2a' : '#8a7c86' });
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
      while (this.chunks.length >= Math.min(this.CAP, Settings.get('rubble'))) { if (!this.chunks.length) return; this.chunks.shift(); this.dirty = true; } // the oldest rubble goes first (Settings → Rubble that stays)
      const flat = b.K.mat === 'wood' || b.K.mat === 'tile', sz = flat ? [s * rand(0.35, 0.7), s * rand(0.05, 0.1), s * rand(0.12, 0.25)] : [s * rand(0.15, 0.35), s * rand(0.12, 0.3), s * rand(0.15, 0.32)];
      const sp = rand(2, 7) * k;
      this.chunks.push({ x: b.x + rand(-w, w) * 0.4, y: b.y + rand(0.1, h), z: b.z + rand(-d, d) * 0.4, vx: ux * sp + rand(-2.5, 2.5), vy: rand(2, 6) * k, vz: uz * sp + rand(-2.5, 2.5),
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), rand(0, TAU))), w: [rand(-12, 12), rand(-12, 12), rand(-12, 12)], s: sz, col: pick(b.K.col), rest: false });
    }
  },
  update(dt) {
    TownStructure.tick(dt);
    if (!this.rubbleMesh || !this.chunks.length) return;
    let moving = false;
    for (const c of this.chunks) {
      if (c.rest) continue; moving = true;
      c.vy -= 24 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      _bkE.set(c.w[0] * dt, c.w[1] * dt, c.w[2] * dt); _bkQ.setFromEuler(_bkE); c.q.premultiply(_bkQ);
      const gy = World.groundAt(c.x, c.z, c.y + 0.4), floor = (Number.isFinite(gy) ? gy : -60) + c.s[1] * 0.5;
      if (c.y < floor) { c.y = floor; c.vy *= -0.3; c.vx *= 0.55; c.vz *= 0.55; c.w = c.w.map((v) => v * 0.5); if (Math.abs(c.vy) < 0.8 && Math.hypot(c.vx, c.vz) < 0.4) { c.rest = true; c.vx = c.vz = c.vy = 0; } }
      if (c.y < -80) c.rest = true;
    }
    if (moving || this.dirty) this.sync();
  },
  sync() {
    const M = this.rubbleMesh; let i = 0; this.dirty = false;
    for (const c of this.chunks) { _bkP.set(c.x, c.y, c.z); _bkS.set(c.s[0], c.s[1], c.s[2]); _bkM.compose(_bkP, c.q, _bkS); M.setMatrixAt(i, _bkM); _c.set(c.col); M.setColorAt(i, _c); i++; }
    M.count = i; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  },
  // bodies flung into them (called from the enemies' update): fast enough, and it breaks
  bodyCheck(e) {
    const sp = Math.hypot(e.vx || 0, e.vz || 0); if (sp < 6) return;
    if (sp > 11 && Time.game - (e.wallHitAt ?? -9) > 0.4) { const nx = e.x + e.vx / sp * (e.r + 0.3), nz = e.z + e.vz / sp * (e.r + 0.3); if (World.solidAt(nx, e.y + 1, nz)) { e.wallHitAt = Time.game; Destruct.hit(nx, e.y + 1, nz, 1.3, sp / 3.5); } } // thrown through a wall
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
  split(b) {
    const D = b.dest, w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0;
    let s = 1.25; while (Math.max(1, Math.round(w / s)) * Math.max(1, Math.round(h / s)) * Math.max(1, Math.round(d / s)) > 420) s *= 1.15;
    const nx = Math.max(1, Math.round(w / s)), ny = Math.max(1, Math.round(h / s)), nz = Math.max(1, Math.round(d / s)), cw = w / nx, ch = h / ny, cd = d / nz;
    const cells = [], inst = new THREE.InstancedMesh(this.cellGeo || (this.cellGeo = new THREE.BoxGeometry(1, 1, 1)), D.mat, nx * ny * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      const x0 = b.x0 + i * cw, y0 = b.y0 + j * ch, z0 = b.z0 + k * cd, idx = cells.length;
      const box = { x0, x1: x0 + cw, y0, y1: y0 + ch, z0, z1: z0 + cd, cellOf: b };
      cells.push({ i, j, k, idx, box, alive: true, x: x0 + cw / 2, y: y0 + ch / 2, z: z0 + cd / 2 }); World.boxes.push(box);
      _bkP.set(x0 + cw / 2, y0 + ch / 2, z0 + cd / 2); _bkS.set(cw * 1.002, ch * 1.002, cd * 1.002); _bkM.compose(_bkP, _bkQ.identity(), _bkS); inst.setMatrixAt(idx, _bkM);
    }
    inst.instanceMatrix.needsUpdate = true; World.G.add(inst);
    for (const m of D.meshes) if (m) m.visible = false;
    b.off = true; const bi = World.boxes.indexOf(b); if (bi >= 0) World.boxes.splice(bi, 1);
    Object.assign(D, { cells, inst, nx, ny, nz, cw, ch, cd, grid: (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) ? null : cells[(i * ny + j) * nz + k] });
  },
  carve(b, x, y, z, r) {
    const D = b.dest; if (!D.cells) this.split(b);
    let gone = 0;
    for (const c of D.cells) if (c.alive && Math.hypot(c.x - x, c.y - y, c.z - z) < r) { this.drop(b, c, x, y, z, true); gone++; }
    if (!gone) return false;
    this.settle(b, x, y, z);
    const col = D.mat.uniforms && D.mat.uniforms.uColor ? '#' + D.mat.uniforms.uColor.value.getHexString() : D.mat.color ? '#' + D.mat.color.getHexString() : '#2a2030';
    FX.dust(x, y, z, Math.min(30, 6 + gone * 2), { speed: 5, size: [0.5, 1.2], up: 1.5, color: '#6a5c6a' });
    FX.chips(x, y, z, { dir: [0, 1, 0], n: 8 + gone, speed: [4, 12], spread: 1.4, size: [0.06, 0.16] });
    Sound.say('wallBreak', { pan: panOf(x, z), n: gone }); Cam.addTrauma(Math.min(0.5, 0.1 + gone * 0.03));
    return true;
  },
  drop(b, c, x, y, z, blown) { // a block leaves the wall: its collision goes, it becomes rubble (blown out of the blast, or falling)
    const D = b.dest; c.alive = false;
    const bi = World.boxes.indexOf(c.box); if (bi >= 0) World.boxes.splice(bi, 1);
    _bkM.makeScale(0, 0, 0); D.inst.setMatrixAt(c.idx, _bkM); D.inst.instanceMatrix.needsUpdate = true;
    const col = D.kind === 'plank' ? '#3a2a36' : '#2c2232';
    const dx = c.x - x, dy = c.y - y, dz = c.z - z, L = Math.hypot(dx, dy, dz) || 1, sp = blown ? rand(4, 11) : rand(0, 1.5);
    const n = blown ? 2 : 1; // a blown block breaks in two; a falling one comes down whole
    for (let q = 0; q < n; q++) Breakables.spawnChunk(c.x + rand(-0.2, 0.2), c.y + rand(-0.2, 0.2), c.z + rand(-0.2, 0.2), dx / L * sp + rand(-1.5, 1.5), (blown ? dy / L * sp + rand(2, 5) : 0), dz / L * sp + rand(-1.5, 1.5), D.cw / n * rand(0.7, 1), D.ch * rand(0.6, 0.95), D.cd * rand(0.7, 1), col);
  },
  // what nothing holds up comes down: a block stands if it's on the ground (or on something solid), or joined to one that does;
  // a plank or a span is held at its ends
  settle(b, x, y, z) {
    const D = b.dest, held = new Set(), q = [];
    const grounded = (c) => (c.j === 0 && (b.y0 <= World.floorY + 0.2 || World.solidAt(c.x, b.y0 - 0.15, c.z))) || (D.kind === 'plank' && (c.i === 0 || c.i === D.nx - 1 || c.k === 0 || c.k === D.nz - 1) && World.solidAt(c.x + (c.i === 0 ? -D.cw : D.cw), c.y, c.z));
    for (const c of D.cells) if (c.alive && grounded(c)) { held.add(c); q.push(c); }
    while (q.length) { const c = q.pop(); for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const n = D.grid(c.i + di, c.j + dj, c.k + dk); if (n && n.alive && !held.has(n)) { held.add(n); q.push(n); } } }
    let fell = 0; for (const c of D.cells) if (c.alive && !held.has(c)) { this.drop(b, c, x, y, z, false); fell++; }
    if (fell) { Sound.say('collapse', { pan: panOf(x, z), n: fell }); Cam.addTrauma(Math.min(0.6, 0.15 + fell * 0.02)); }
  },
  // ── craters ──
  crater(x, y, z, R, send = true) {
    if (TownStructure.active) return TownStructure.hit(x, y - 0.25, z, R, 7, send);
    if (!Settings.get('breakables') || R < 0.8) return;
    const gy = World.groundAt(x, z, y + 1), Y = Number.isFinite(gy) ? gy : y, meshes = [];
    // the bowl: dark, darkest in the middle, fading at the rim (a disc just above the roof)
    const tex = this.bowlTex || (this.bowlTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.97)'); gr.addColorStop(0.55, 'rgba(6,3,6,0.9)'); gr.addColorStop(0.85, 'rgba(20,12,18,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })());
    const bowl = new THREE.Mesh(new THREE.CircleGeometry(R * 1.15, 40), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); bowl.rotation.x = -Math.PI / 2; bowl.position.set(x, Y + 0.025, z); bowl.renderOrder = 1; World.G.add(bowl); meshes.push(bowl);
    // the rim: slabs of roof torn up and leaning outward, all the way round (rubble that's already at rest)
    const n = Math.round(10 + R * 7);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.12, 0.12), rr = R * rand(0.75, 1.05), s = rand(0.3, 0.6) * Math.min(3.2, 0.6 + R * 0.32);
      Breakables.spawnChunk(x + Math.cos(a) * rr, Y + s * 0.3, z + Math.sin(a) * rr, 0, 0, 0, s * rand(0.8, 1.6), s * rand(0.3, 0.6), s * rand(0.6, 1.2), pick(['#2c2232', '#3a2a36', '#241a26']), true, a); }
    // and some thrown far, still coming down
    for (let i = 0; i < Math.round(R * 4); i++) { const a = rand(0, TAU), sp = rand(5, 9 + R); Breakables.spawnChunk(x + Math.cos(a) * R * 0.5, Y + 0.3, z + Math.sin(a) * R * 0.5, Math.cos(a) * sp, rand(5, 11), Math.sin(a) * sp, rand(0.15, 0.4), rand(0.08, 0.2), rand(0.15, 0.35), pick(['#2c2232', '#3a2a36'])); }
    Decals.add(x, z, Y, { kind: 'scorch', size: R * 2.6, color: '#040204', alpha: 0.95, heat: 0.45, cool: 0.12, life: 3600 }); // a scorch that cools slowly and never really goes
    Player.groundCracks(x, Y, z, Math.round(8 + R * 2), R * 2.2, { color: '#ffb070', width: 0.05 + R * 0.01, life: 40 });
    for (let i = 0; i < Math.round(R * 6); i++) FX.ember(x + rand(-R, R) * 0.6, Y + 0.1, z + rand(-R, R) * 0.6, { vy: rand(0.4, 1.5), life: rand(2, 5), color: pick(['#ff8a2a', '#ff5a2a', '#ffb070']) });
    this.craters.push({ x, y: Y, z, R, meshes });
    if (send) Net.send('ev', { t: 'crt', x: r3(x), y: r3(Y), z: r3(z), R: r3(R) });
  },
};
// rubble with a given size and colour (walls coming down, crater rims); rest: placed already lying there, tilted by ang
Breakables.spawnChunk = function (x, y, z, vx, vy, vz, sx, sy, sz, col, rest = false, ang = 0) {
  while (this.chunks.length >= Math.min(this.CAP, Settings.get('rubble'))) { if (!this.chunks.length) return; this.chunks.shift(); }
  const q = rest ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-0.5, 0.5), -ang, rand(0.2, 0.7) * (chance(0.5) ? 1 : -1))) : new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, TAU), rand(0, TAU), rand(0, TAU)));
  this.chunks.push({ x, y, z, vx, vy, vz, q, w: rest ? [0, 0, 0] : [rand(-6, 6), rand(-6, 6), rand(-6, 6)], s: [sx, sy, sz], col, rest });
  this.dirty = true;
};
