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
  list: [], chunks: [], nextId: 1, rubbleMesh: null, CAP: 500,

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
    for (const b of this.list) {
      if (!b.alive || (at && at.props && at.props.has(b))) continue;
      if (!P.inSector({ x: b.x, y: b.y, z: b.z, r: b.r, h: b.h }, range + 0.2, half)) continue;
      if (at) (at.props ||= new Set()).add(b);
      this.damage(b, power, [b.x - P.x, b.z - P.z]);
    }
  },
  // everything around a point: slams, dives, Counters, blasts
  blast(x, y, z, radius, power = 3) {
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
    for (const b of this.list) if (b.alive && Math.abs(e.y - b.y) < b.h && Math.hypot(e.x - b.x, e.z - b.z) < b.r + (e.r || 0.4) + 0.2) this.damage(b, sp / 3, [e.vx, e.vz], true);
  },
};
const _bkE = new THREE.Euler(), _bkQ = new THREE.Quaternion(), _bkP = new THREE.Vector3(), _bkS = new THREE.Vector3(), _bkM = new THREE.Matrix4();
function seededRand(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let _bkSeed = 99; function rnd01() { _bkSeed = (_bkSeed * 16807) % 2147483647; return _bkSeed / 2147483647; }
