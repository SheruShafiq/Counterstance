// CS-234, 2026-10-12: "I love all 3, especially 1 ... create a branch of your own and go for it".
// An experimental performance on a separate pose. Gameplay keeps its own joints, clocks and authored contact.
// A = today's game; B = grounded; C = more elastic. No full ragdoll; the approved tumble still owns fallen bodies.
'use strict';

const Embodied = {
  rev: 0,
  contracts: new WeakMap(),
  brace: { support: 'auto', weight: 0.6, contact: 0, release: 0.22, reach: 0.38 },
  specialStates: new Set(['elim', 'release', 'dead', 'dive', 'heroLand', 'wheel', 'mantle']),
  channels: ['hx', 'hy', 'hz', 'lean', 'roll', 'cLean', 'cYaw', 'hdP', 'pR'],
  on(e) { return Variant.get('embodiedMotion') !== 'A' && !e.remote; },
  reset() { this.rev++; ImpactScore.reset(); },
  intent(name, support = 'auto', weight = 1) {
    const c = typeof name === 'string' ? A[name] : name; if (!c || !c.keys) return;
    const contact = strikeT(c); if (contact == null) return;
    this.contracts.set(c, { support, weight, contact, release: Math.min(c.dur, contact + 0.14), reach: 0.48 });
  },
  state(e) {
    let s = e.embodied;
    if (s && s.rev === this.rev && s.anim === e.anim && s.hero === e.hero) return s;
    s = e.embodied = { rev: this.rev, anim: e.anim, hero: e.hero, pose: basePose(), joints: newJoints(), work: { poleR: new V3(), hL: new V3(), poleL: new V3(), fR: new V3(), fL: new V3(), pkR: new V3(), pkL: new V3() }, hitPose: basePose(),
      force: new Float64Array(8), carry: new Float64Array(this.channels.length * 2), load: new Float64Array(this.channels.length), loadBase: new Float64Array(this.channels.length),
      x: e.x, y: e.y, z: e.z, vx: e.vx || 0, vz: e.vz || 0, clip: null, clipT: -1, proc: null, age: 9, hitAge: 9, braceAge: 9, contract: null, phase: 9,
      foot: '', anchor: new V3(), footYaw: 0, support: 0, active: false, began: false, maxCorrection: 0, contactError: 0 };
    copyPose(e.anim.pose, s.pose); return s;
  },
  // Exact critically damped decay, including velocity. No Euler instability when frames are uneven (Holden, Spring-It-On).
  spring(a, i, dt, rate = 22) {
    const x = a[i], v = a[i + 1], j = v + rate * x, d = Math.exp(-rate * dt);
    a[i] = (x + j * dt) * d; a[i + 1] = (v - rate * j * dt) * d;
  },
  receive(e, dx, dz, power = 1, height = 0.6, parry = false) {
    if (!this.on(e)) return;
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) { dx = -Math.sin(e.yaw); dz = -Math.cos(e.yaw); }
    const s = this.state(e), l = Math.hypot(dx, dz) || 1, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
    const forward = (dx * sn + dz * cs) / l, side = (-dx * cs + dz * sn) / l;
    const k = clamp(power, 0.2, 3) * (parry ? 0.6 : 1), high = clamp01(height);
    s.force[1] = clamp(s.force[1] + forward * k * (1.8 + high), -8, 8);
    s.force[3] = clamp(s.force[3] + side * k * 2.1, -7, 7);
    s.force[5] = clamp(s.force[5] + forward * k * (high > 0.8 ? 3.5 : 0.8), -8, 8);
    s.force[7] = clamp(s.force[7] - k * (high < 0.4 ? 1.0 : 0.32), -2.5, 0);
    if (parry) s.braceAge = 0;
    if (!parry) { copyPose(s.active ? s.pose : e.anim.pose, s.hitPose); s.hitAge = 0; }
  },
  pose(e) { const s = e.embodied; return this.on(e) && s && s.active && s.rev === this.rev ? s.pose : e.anim.pose; },
  joints(e) { const s = e.embodied; return this.on(e) && s && s.active && s.rev === this.rev ? s.joints : e.J; },
  step(e, dt) {
    if (!this.on(e)) { if (e.embodied) e.embodied.active = false; return; }
    let s = this.state(e);
    if (Math.hypot(e.x - s.x, e.y - s.y, e.z - s.z) > 3) { e.embodied = null; s = this.state(e); }
    const p = s.pose, a = e.anim, raw = a.pose, k = Variant.is('embodiedMotion', 'C') ? 1.55 : 1;
    copyPose(raw, p); s.active = true; dt = Math.max(0, Math.min(dt, 0.05));
    const fallen = !!(e.inBody && (e.inBody() || e.dead)), special = fallen || Math.abs(raw.flip) > 0.05 || this.specialStates.has(e.state);
    const braced = !special && e.onGround && s.braceAge < this.brace.release && Math.hypot(e.vx || 0, e.vz || 0) < 3;
    const c = !special && (braced ? this.brace : this.contracts.get(a.clip)), phase = braced ? s.braceAge : a.clipT;
    const changed = a.clip !== s.clip || a.proc !== s.proc || c !== s.contract || phase < s.phase;
    if (changed) {
      s.age = 0; s.foot = ''; s.support = 0;
      for (let i = 0; i < this.channels.length; i++) { s.carry[i * 2] = clamp(s.carry[i * 2] + s.load[i], -0.15, 0.15); s.carry[i * 2 + 1] = 0; }
      if (c && e.onGround && s.began) {
        const foot = c.support === 'auto' ? (raw.fRy > raw.fLy + 0.04 ? 'L' : raw.fLy > raw.fRy + 0.04 ? 'R' : raw.fRz < raw.fLz ? 'R' : 'L') : c.support;
        s.foot = foot; s.anchor.copy(s.joints['ft' + foot]); s.footYaw = e.yaw + raw['f' + foot + 'a'];
      }
    }
    s.clip = a.clip; s.proc = a.proc; s.clipT = a.clipT; s.age += dt; s.hitAge += dt; s.braceAge += dt; s.contract = c; s.phase = phase;
    for (let i = 0; i < 8; i += 2) this.spring(s.force, i, dt, i === 4 ? 28 : 20);
    for (let i = 0; i < this.channels.length; i++) { this.spring(s.carry, i * 2, dt, 28); if (!special) p[this.channels[i]] += s.carry[i * 2]; }
    s.load.fill(0);
    if (!special) {
      // Receive from the posture the blow interrupted, then let the authored recovery take over.
      const h = Math.max(0, 1 - s.hitAge / 0.16); if (h > 0) lerpPose(p, s.hitPose, h * h * 0.75, p);
      p.cLean += clamp(s.force[0] * k, -0.25, 0.25); p.roll += clamp(s.force[2] * k, -0.22, 0.22);
      p.hdP += clamp(s.force[4] * k, -0.22, 0.22); p.hy += clamp(s.force[6] * k, -0.1, 0);
      for (let i = 0; i < this.channels.length; i++) s.loadBase[i] = p[this.channels[i]];
      // The incoming running speed loads the supporting leg. This is visual only: the lunge never changes.
      if (c && e.onGround) {
        const t = phase, drive = Math.sin(Math.PI * clamp01(t / Math.max(0.06, c.release))), v = Math.hypot(e.vx, e.vz);
        const load = Math.min(1, v / 9) * drive * c.weight * k;
        p.hy -= 0.045 * load; p.lean += 0.075 * load; p.cLean -= 0.025 * load;
        const side = (-(e.vx || 0) * Math.cos(e.yaw) + (e.vz || 0) * Math.sin(e.yaw)) / 9;
        p.roll += clamp(side, -1, 1) * drive * 0.05 * k;
      }
    }
    s.support = 0;
    if (s.foot && c && e.onGround && !special) {
      const t = phase, F = s.foot, sc = e.scale || 1, dx = s.anchor.x - e.x, dz = s.anchor.z - e.z, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
      const x = (-dx * cs + dz * sn) / sc, z = (dx * sn + dz * cs) / sc, y = (s.anchor.y - e.y) / sc;
      const d = Math.hypot(x - raw['f' + F + 'x'], z - raw['f' + F + 'z']);
      const w = Math.min(1, s.age / 0.025) * clamp01((c.release - t) / 0.08) * clamp01((c.reach + 0.12 - d) / 0.12);
      if (Math.abs(y) < 0.2 && raw['f' + F + 'y'] < 0.15) {
        p['f' + F + 'x'] = lerp(p['f' + F + 'x'], x, w); p['f' + F + 'z'] = lerp(p['f' + F + 'z'], z, w);
        p['f' + F + 'y'] = lerp(p['f' + F + 'y'], y, w); p['f' + F + 'a'] = lerp(p['f' + F + 'a'], wrapAngle(s.footYaw - e.yaw), w);
        p.hx += clamp(x - p.hx, -0.18, 0.18) * 0.18 * w; s.support = w;
      }
    }
    // Only support/load offsets carry between actions. A force already has its own spring: carrying it too doubles the hit.
    if (!special) for (let i = 0; i < this.channels.length; i++) s.load[i] = p[this.channels[i]] - s.loadBase[i];
    solveRig(e, s.joints, p, s.work);
    // Near authored contact, compensate the arm for the body's new support. The steel keeps its authored destination.
    s.contactError = 0;
    if (c && Math.abs(phase - c.contact) < 0.055 && !special) {
      const w = 1 - Math.abs(phase - c.contact) / 0.055, J = s.joints, goal = e.J.haR, sc = e.scale || 1;
      const dx = (goal.x - J.neck.x) / sc, dz = (goal.z - J.neck.z) / sc;
      const f = dx * J.cF.x + dz * J.cF.z, r = dx * J.cRt.x + dz * J.cRt.z;
      p.rR = lerp(p.rR, Math.hypot(f, r), w); p.aR += wrapAngle(Math.atan2(r, f) - p.aR) * w;
      p.yR = lerp(p.yR, (goal.y - J.neck.y) / sc, w);
      p.bY -= ((p.yaw + p.cYaw) - (raw.yaw + raw.cYaw)) * w;
      solveRig(e, J, p, s.work); s.contactError = J.haR.distanceTo(goal);
    }
    s.maxCorrection = Math.max(s.maxCorrection, s.joints.hip.distanceTo(e.J.hip));
    s.x = e.x; s.y = e.y; s.z = e.z; s.began = true;
  },
  draw(e, fn) {
    const s = e.embodied; if (!this.on(e) || !s || !s.active || s.rev !== this.rev) return fn.call(e);
    const j = e.J, p = e.anim.pose; e.J = s.joints; e.anim.pose = s.pose;
    try { return fn.call(e); } finally { e.J = j; e.anim.pose = p; }
  },
};
for (const name of ['slash1', 'slash2', 'slash3', 'thrust', 'vKnife', 'vThrustLong', 'vPause', 'vImpale', 'hPointBlank']) Embodied.intent(name);
Embodied.intent('hKick', 'L', 1.25);
for (const name of ['H', 'S', 'T', 'BSLAM', 'BSWEEP']) Embodied.intent(E_CLIPS[name], 'auto', name[0] === 'B' ? 1.3 : 0.8);

// A bounded score of simultaneous contacts. This composes the optional accents; it never drops an existing tell or parry.
const ImpactScore = {
  pool: Array.from({ length: 24 }, () => ({ active: false })), serial: 0, clock: 0, quietUntil: 0, soundsAt: -9,
  seed: 234,
  random() { let s = ImpactScore.seed = (ImpactScore.seed + 0x6d2b79f5) | 0; s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; },
  stats: { received: 0, shown: 0, merged: 0, sounds: 0 },
  reset() { for (const e of this.pool) e.active = false; this.serial = 0; this.clock = 0; this.quietUntil = 0; this.soundsAt = -9; for (const k in this.stats) this.stats[k] = 0; },
  emit(kind, x, y, z, dx, dy, dz, weight = 1, material = 'stone', remote = false) {
    if (Variant.is('embodiedImpact', 'A') || ![x, y, z, dx, dy, dz, weight].every(Number.isFinite)) return;
    const priority = kind === 'parry' ? 5 : kind === 'hit' ? 3 : 1, dist = Math.hypot(x - Player.x, z - Player.z);
    if (dist > 32) return;
    const score = priority * 10 + Math.min(weight, 5) - dist * 0.2;
    // Pellets in one chest and chips at one contact are one accent, not four stacked flashes.
    for (const e of this.pool) if (e.active && kind !== 'parry' && e.kind === kind && e.material === material && e.remote === remote && Math.hypot(e.x - x, e.y - y, e.z - z) < 0.45) {
      e.weight = Math.min(5, e.weight + weight * 0.35); e.score = Math.max(e.score, score); this.stats.received++; this.stats.merged++; return;
    }
    let slot = null;
    for (const e of this.pool) { if (!e.active) { slot = e; break; } if (!slot || e.score < slot.score) slot = e; }
    if (slot.active && slot.score > score) return;
    const l = Math.hypot(dx, dy, dz) || 1;
    Object.assign(slot, { active: true, kind, x, y, z, dx: dx / l, dy: dy / l, dz: dz / l, weight: clamp(weight, 0.1, 5), material, score, remote, id: ++this.serial });
    this.stats.received++; if (kind === 'parry') this.quietUntil = this.clock + 0.14;
  },
  flush(dt) {
    this.clock += Math.max(0, dt);
    if (Variant.is('embodiedImpact', 'A')) { for (const e of this.pool) e.active = false; return; }
    for (let i = 0; i < 4; i++) {
      let e = null; for (const q of this.pool) if (q.active && (!e || q.score > e.score || (q.score === e.score && q.id < e.id))) e = q;
      if (!e) break; e.active = false;
      if (!e.remote && e.kind !== 'debris' && Net.connected) Net.send('ev', { t: 'embImpact', k: e.kind, p: [e.x, e.y, e.z], d: [e.dx, e.dy, e.dz], w: e.weight });
      // A synchronous cosmetic stream, like Sound's bake scope. Existing gun flourishes share Math.random and feed the
      // muzzle: consuming their dice changed two combat fingerprints. Never hold this scope across a timer or an await.
      const random = Math.random; this.seed = e.id; Math.random = this.random; Net.muted++;
      try {
        const scale = clamp(Settings.get('motionFx'), 0, 1.5), k = Math.sqrt(e.weight) * scale;
        if (k > 0) {
          if (e.kind === 'debris') {
            FX.dust(e.x, e.y + 0.03, e.z, Math.ceil(2 * k), { dir: [e.dx, e.dz], speed: 0.5 + k, size: [0.06, 0.18] });
            if (e.material === 'metal') FX.spark(e.x, e.y + 0.03, e.z, e.dx * 2, 1, e.dz * 2, { color: '#ffb070', life: 0.12, width: 0.015, len: 0.05 });
          } else {
            FX.impactLines(e.x, e.y, e.z, { n: Math.ceil(3 * k), dir: [e.dx, e.dy, e.dz], spread: 0.32, len: [0.15, 0.55 + k * 0.2], color: '#ffbd75', life: 0.1, width: 0.018 });
          }
        }
        // One existing, trimmed material voice per 90 ms; a local parry reserves the foreground first.
        if (e.kind === 'debris' && this.clock >= this.quietUntil && this.clock - this.soundsAt >= 0.09) {
          Sound.say('chip_' + (MaterialMotion.materials[e.material] ? e.material : 'stone'), { pan: panOf(e.x, e.z) }); this.soundsAt = this.clock; this.stats.sounds++;
        }
      } finally { Net.muted--; Math.random = random; }
      this.stats.shown++;
    }
    for (const e of this.pool) if (e.active) { e.active = false; this.stats.merged++; }
  },
  receive(m) {
    if (!m || !['hit', 'parry'].includes(m.k) || !Array.isArray(m.p) || !Array.isArray(m.d) || m.p.length !== 3 || m.d.length !== 3) return;
    this.emit(m.k, ...m.p, ...m.d, m.w, 'stone', true);
  },
};

// Cosmetic rubble only. Collision, support destruction and propelled props keep their gameplay rules on both peers.
const MaterialMotion = {
  materials: { wood: [0.18, 0.5, 12], clay: [0.12, 0.7, 16], metal: [0.46, 0.24, 6], tile: [0.25, 0.38, 10], stone: [0.16, 0.72, 18] },
  euler: new THREE.Euler(), q: new THREE.Quaternion(), axis: new V3(), target: new THREE.Quaternion(), up: new V3(),
  origin: new Float64Array(3), delta: new Float64Array(3), extent: new Float64Array(3),
  walls(c, x, y, z, m) {
    const O = this.origin, D = this.delta, E = this.extent, q = c.q;
    O[0] = x; O[1] = y; O[2] = z; D[0] = c.x - x; D[1] = c.y - y; D[2] = c.z - z;
    E[0] = (Math.abs(1 - 2 * (q.y * q.y + q.z * q.z)) * c.s[0] + Math.abs(2 * (q.x * q.y - q.w * q.z)) * c.s[1] + Math.abs(2 * (q.x * q.z + q.w * q.y)) * c.s[2]) * 0.5;
    E[1] = (Math.abs(2 * (q.x * q.y + q.w * q.z)) * c.s[0] + Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) * c.s[1] + Math.abs(2 * (q.y * q.z - q.w * q.x)) * c.s[2]) * 0.5;
    E[2] = (Math.abs(2 * (q.x * q.z - q.w * q.y)) * c.s[0] + Math.abs(2 * (q.y * q.z + q.w * q.x)) * c.s[1] + Math.abs(1 - 2 * (q.x * q.x + q.y * q.y)) * c.s[2]) * 0.5;
    let first = 2, axis = -1, normal = 0;
    const loCell = Math.floor((Math.min(z, c.z) - E[2]) / 8), hiCell = Math.floor((Math.max(z, c.z) + E[2]) / 8);
    for (let cell = loCell; cell <= hiCell; cell++) for (const b of World.near(cell * 8 + 4)) {
      if (b.off) continue; let enter = -Infinity, exit = Infinity, ax = -1;
      for (let i = 0; i < 3; i++) {
        const lo = (i === 0 ? b.x0 : i === 1 ? b.y0 : b.z0) - E[i], hi = (i === 0 ? b.x1 : i === 1 ? b.y1 : b.z1) + E[i];
        if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo || O[i] > hi) { exit = -Infinity; break; } continue; }
        let a = (lo - O[i]) / D[i], d = (hi - O[i]) / D[i]; if (a > d) { const t = a; a = d; d = t; }
        if (a > enter) { enter = a; ax = i; } exit = Math.min(exit, d);
      }
      // Floor/roof support is resolved below. Pieces born inside a prop are allowed to leave it.
      if (enter >= 0 && enter <= 1 && enter <= exit && enter < first && ax !== 1) { first = enter; axis = ax; normal = -Math.sign(D[ax]); }
    }
    if (axis < 0) return;
    c.x = x + D[0] * first; c.y = y + D[1] * first; c.z = z + D[2] * first;
    const key = axis === 0 ? 'vx' : 'vz', speed = Math.abs(c[key]); c[key] *= -m[0];
    if (axis === 0) { c.x += normal * 0.002; c.vz *= 1 - m[1] * 0.3; } else { c.z += normal * 0.002; c.vx *= 1 - m[1] * 0.3; }
    for (let i = 0; i < 3; i++) c.w[i] *= 0.75;
    if (speed > 1.8 && c.age - (c.contactAt ?? -9) > 0.07) {
      c.contactAt = c.age; ImpactScore.emit('debris', c.x, c.y, c.z, axis === 0 ? normal : 0, 0.15, axis === 2 ? normal : 0, Math.min(2, speed / 6), c.material || 'stone');
    }
  },
  tick(c, dt) {
    const m = this.materials[c.material] || this.materials.stone;
    c.age = (c.age || 0) + dt;
    // Substeps keep a fast fragment from skipping a narrow roof. No simulation random draws here.
    const steps = Math.min(8, Math.max(1, Math.ceil(Math.hypot(c.vx, c.vy, c.vz) * dt / 0.18))), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const oldX = c.x, oldY = c.y, oldZ = c.z, vin = c.vy; c.vy -= 24 * h; c.x += c.vx * h; c.y += c.vy * h; c.z += c.vz * h;
      this.euler.set(c.w[0] * h, c.w[1] * h, c.w[2] * h); this.q.setFromEuler(this.euler); c.q.premultiply(this.q).normalize();
      const a = c.q, xx = a.x * a.x, zz = a.z * a.z;
      const extent = (Math.abs(2 * (a.x * a.y + a.w * a.z)) * c.s[0] + Math.abs(1 - 2 * (xx + zz)) * c.s[1] + Math.abs(2 * (a.y * a.z - a.w * a.x)) * c.s[2]) * 0.5;
      this.walls(c, oldX, oldY, oldZ, m);
      const gy = World.groundAt(c.x, c.z, oldY - extent + 0.06), floor = (Number.isFinite(gy) ? gy : -60) + extent;
      if (c.y <= floor) {
        c.y = floor; const speed = Math.hypot(c.vx, c.vz), impact = Math.max(0, -vin);
        if (impact > 1.8 && c.age - (c.contactAt || -9) > 0.07) { c.contactAt = c.age; ImpactScore.emit('debris', c.x, floor - extent, c.z, c.vx, 0.15, c.vz, Math.min(2, impact / 6), c.material || 'stone'); }
        c.vy = impact > 1.5 ? Math.max(0, -c.vy * m[0]) : 0;
        const ns = Math.max(0, speed - m[1] * (impact + 24 * h)); if (speed) { c.vx *= ns / speed; c.vz *= ns / speed; }
        const damp = Math.exp(-m[2] * h); for (let n = 0; n < 3; n++) c.w[n] *= damp;
        if (c.vy < 0.55 && ns < 0.45) {
          // Find the nearest face and settle onto it, instead of freezing a corner in mid-air.
          let best = 0; for (let n = 0; n < 3; n++) { this.axis.set(n === 0 ? 1 : 0, n === 1 ? 1 : 0, n === 2 ? 1 : 0).applyQuaternion(c.q); if (Math.abs(this.axis.y) > best) { best = Math.abs(this.axis.y); this.up.copy(this.axis).multiplyScalar(this.axis.y < 0 ? -1 : 1); } }
          this.target.setFromUnitVectors(this.up, _U).multiply(c.q); c.q.slerp(this.target, 1 - Math.exp(-16 * h));
          if (best > 0.9995) { c.q.copy(this.target); const q = c.q; c.y = (Number.isFinite(gy) ? gy : -60) + (Math.abs(2 * (q.x * q.y + q.w * q.z)) * c.s[0] + Math.abs(1 - 2 * (q.x * q.x + q.z * q.z)) * c.s[1] + Math.abs(2 * (q.y * q.z - q.w * q.x)) * c.s[2]) * 0.5; c.rest = true; c.vx = c.vy = c.vz = 0; c.w[0] = c.w[1] = c.w[2] = 0; }
        }
      }
    }
    if (c.age > 12 || c.y < -80) c.rest = true;
  },
};

// Narrow integration points. No patches to the approved clips or their evaluator.
{
  const animate = Player.animate, render = Player.render, eAnimate = Enemy.prototype.animate, eRender = Enemy.prototype.render, springHit = Enemy.prototype.hitSpring;
  Player.animate = function (dt) { animate.call(this, dt); Embodied.step(this, dt); };
  Player.render = function () { return Embodied.draw(this, render); };
  Enemy.prototype.animate = function (dt) { eAnimate.call(this, dt); if (!this.remote) Embodied.step(this, dt); };
  Enemy.prototype.render = function () { return Embodied.draw(this, eRender); };
  Enemy.prototype.hitSpring = function (h, x, z) {
    // Keep the original gameplay joints too: a caster's projectile origin reads them after a hit.
    const r = springHit.call(this, h, x, z);
    Embodied.receive(this, x, z, h.power || 1, ((h.y ?? this.y + this.h * 0.65) - this.y) / this.h); return r;
  };
  const answer = Combat.answer;
  Combat.answer = function (s, carried) {
    const result = answer.call(this, s, carried);
    Embodied.receive(Player, s.x - s.fx, s.z - s.fz, s.weight === 'heavy' ? 2.5 : 1, 0.65, true);
    ImpactScore.emit('parry', s.x, s.y, s.z, s.x - s.fx, s.y - s.fy, s.z - s.fz, s.weight === 'heavy' ? 2 : 1);
    return result;
  };
  const hurt = Player.takeHit, blast = Gun.blast;
  Player.takeHit = function (s) {
    const hp = this.hp, over = this.over, r = hurt.call(this, s);
    if (this.hp < hp || this.over < over) Embodied.receive(this, this.x - s.fx, this.z - s.fz, s.weight === 'heavy' ? 2.5 : 1, 0.65);
    return r;
  };
  Gun.blast = function (P, form, breaker, damage, shells = 0) {
    const r = blast.call(this, P, form, breaker, damage, shells);
    Embodied.receive(P, -Math.sin(P.yaw), -Math.cos(P.yaw), 0.8 + Math.min(1.5, Math.sqrt(shells || 1) * 0.4), 0.65, true); return r;
  };
  const takeHit = Enemy.prototype.takeHit;
  Enemy.prototype.takeHit = function (h) {
    const hp = this.hp; const result = takeHit.call(this, h);
    if (!this.remote && this.hp < hp) ImpactScore.emit('hit', this.x, h.y ?? this.y + this.h * 0.6, this.z, h.dir ? h.dir[0] : 0, 0.15, h.dir ? h.dir[1] : 1, h.power || 1);
    return result;
  };
  const realTick = FX.realTick, reset = FX.reset;
  FX.realTick = function (dt) { const r = realTick.call(this, dt); ImpactScore.flush(dt); return r; };
  FX.reset = function (...a) { Embodied.reset(); return reset.apply(this, a); };
}
