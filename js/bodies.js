// ─── Counterstance · bodies that sell every hit (CS-224, GDD 3.7d; 2026-10-07) ────────────────────────────────────────────
// The user (2026-10-07): "I love the idea of momentum being damage" and "Body as projectiles is great too"; of Sifu, "how awesome the
// envoirnment reacts to the character and enemies". Half a hit's feel is the one it lands on, and that half is what code does well
// (Max Payne 3's bodies: Euphoria moves them by the force and where it came from). A hit carrying a throw (takeHit's h.throw, a
// velocity; the throws of one step add up, so nine pellets throw as one blast) takes them off their feet:
//   flung    head over heels the way it was sent, limp, keeping its speed in the air
//   downed   it lands, skids on its back (or its front, hit from behind) and lies a beat: finishable
//   rising   it gets up
//   splat    into a wall faster than 6 m/s: pinned flat while the wall cracks (damage by the speed), then it slides down; past 15 m/s
//            it breaks the wall where the wall gives, and goes on through
//   held     a hand has it (Clyde's finisher, heavy.js)
// A thrown body is a projectile: whoever it meets goes down too, with a share of its speed. Killed by force, the whole body flies,
// lands and stays (a blade's kill cuts it in two; a shot or a boot doesn't). Clyde's heavy kit throws; Vee's moves pass no throw, so
// nothing of hers changes until it's chosen (CS-224). Co-op: the host's bodies move for the guest, but they don't turn (not yet sent).
'use strict';

const BODY = {
  MIN: 5.5,                    // slower than this (and not up), a throw is a shove, not a flight
  SPLAT: 6, THROUGH: 15,       // into a wall: pinned past 6 m/s; past 15 through it, where the wall gives
  DOWN: 1.05, RISE: 0.5,       // lying, then getting up (s)
  SKID: 20,                    // the roof's friction on a body sliding along it (m/s²; at 12 one rammed at full burn slid 20 m, 2026-10-07)
  FALL: 7,                     // landing from higher than this above where it flew from kills it: off a roof is off a roof (Sifu's ledges)
  BOWL: 0.6, KEEP: 0.55,       // a body meeting another: that one takes this share of its speed, this one keeps that share
  HIP: 0.95, LIE: 0.17,        // the turn's pivot (× scale) and the middle of a body lying flat
  MASS: { ronin: 1, gunner: 0.95, dancer: 0.85, brute: 2.2, caster: 1 },
};
const BODY_STATES = new Set(['flung', 'downed', 'rising', 'splat', 'held']);
const _bq = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bqI = new THREE.Quaternion(), _bv = new THREE.Vector3(), _bv2 = new THREE.Vector3(), _bp = new THREE.Vector3();

Object.assign(Enemy.prototype, {
  inBody() { return BODY_STATES.has(this.state); },
  // finishable where it lies (heavy.js): down, pinned to a wall, or held
  isDown() { return this.alive && (this.state === 'downed' || this.state === 'splat'); },
  massK() { return (BODY.MASS[this.type] || 1) * (this.elite ? 1.3 : 1); },
  addThrow(v) { const a = this.thr || (this.thr = [0, 0, 0]); a[0] += v[0]; a[1] += v[1]; a[2] += v[2]; },
  // the step's throws, once: a flight, or (too slow) a shove. A boss is never flung; a brute's committed swing rides most of it out
  takeThrow() {
    const a = this.thr; this.thr = null; if (!a || !this.alive || this.state === 'held') return;
    const boss = !!(this.cfg.boss || (this.opts && this.opts.boss)), m = this.massK() * (boss ? 4 : 1);
    let vx = a[0] / m, vy = a[1] / m, vz = a[2] / m;
    if (this.state === 'attack' && this.atk && this.atk.def && this.atk.def.armor) { vx *= 0.4; vy *= 0.4; vz *= 0.4; }
    if (this.cfg.fly) { this.vx += vx * 0.4; this.vz += vz * 0.4; if (Math.hypot(vx, vz) > 9 || vy > 7) this.knockDown(); return; } // a flyer: out of the sky
    const sp = Math.hypot(vx, vz);
    if (boss || (sp < BODY.MIN && vy < 5 && !this.inBody())) { this.vx += vx; this.vz += vz; return; }
    if (this.state === 'downed' && vy < 3 && sp < BODY.MIN) { this.vx += vx; this.vz += vz; return; } // a nudge along the roof
    this.fling(vx, vy, vz);
  },
  fling(vx, vy, vz) {
    this.cancelAttack(); Combat.releaseToken(this);
    const was = this.state, sp = Math.hypot(vx, vz), L = sp || 1;
    if (was === 'flung') { this.vx += vx; this.vz += vz; this.vy = Math.max(this.vy, vy); }
    else { this.vx = vx; this.vz = vz; this.vy = Math.max(vy, 2.5 + sp * 0.12); this.met = new Set([this, this.thrBy]); }
    this.thrBy = null; this.onGround = false; this.y += 0.04; this.noPhys = false; this.vpx = this.vx; this.vpz = this.vz;
    this.state = 'flung'; this.stateT = 0; if (was !== 'flung') this.flyTop = this.y;
    const T = this.tumble || (this.tumble = { q: new THREE.Quaternion(), ax: 1, az: 0, w: 0, lie: 0 });
    T.ax = vz / L; T.az = -vx / L; T.w = 3 + sp * 0.32; // head over heels, the head leading the way it goes, faster the harder it went
    this.anim.setProc(procFlung, 0.06);
  },
  // a hit on a body already off its feet: it twitches, a downed one bounces; its state is its own (a throw with it is resolved apart)
  bodyHit(h, ux, uz) {
    this.hitFlash = 1; this.bodyJolt = 0.12;
    if (this.state === 'downed' && !h.throw) { this.vy = Math.max(this.vy, 1.5 + (h.power || 1)); this.onGround = false; this.vx += ux; this.vz += uz; }
    if (this.state === 'flung' && !h.throw) { this.vx += ux * (h.power || 1) * 0.8; this.vz += uz * (h.power || 1) * 0.8; }
  },
  hold() { this.cancelAttack(); Combat.releaseToken(this); this.state = 'held'; this.stateT = 0; this.noPhys = true; this.vx = this.vy = this.vz = 0; this.anim.setProc(procHeld, 0.06); if (this.tumble) { this.tumble.lie = 0; this.tumble.q.identity(); } }, // (up off the roof, upright, in his hand)
  // what holding a damage to a body does, without takeHit's own reaction (a splat's damage, a wall's)
  bodyDamage(dmg, dir) {
    if (this.dead || !this.alive) return;
    const dm = dmg * Tune.get('playerDmg') * Combat.dmgBonus(); this.hp -= dm; this.hitFlash = 1; this.shownHpT = 2.5; dmgNumber(this, dm, 'impact', false);
    if (this.hp <= 0) this.die({ dir, kind: 'impact', power: 2 });
  },

  // ── the step of each state (the update's switch); the body's physics follows, unless pinned or held ──
  stateFlung(dt) {
    const T = this.tumble; this.bodyTurn(dt, T.w);
    if (this.wallHit(dt)) return;
    // a projectile: whoever it meets goes down too
    const sp = Math.hypot(this.vx, this.vz);
    if (sp > 4.5) for (const o of Enemies.list) {
      if (o === this || (this.met && this.met.has(o)) || !o.alive || o.state === 'spawn' || o.state === 'held') continue;
      if (Math.abs(o.y - this.y) > 1.5 || Math.hypot(o.x - this.x, o.z - this.z) > this.r + o.r + 0.25) continue;
      if (this.met) this.met.add(o); const ux = this.vx / sp, uz = this.vz / sp; o.thrBy = this;
      o.takeHit({ dmg: sp * 0.8, dir: [ux, uz], power: 2.2, kind: 'impact', throw: [ux * sp * BODY.BOWL, 3.5, uz * sp * BODY.BOWL] });
      this.vx *= BODY.KEEP; this.vz *= BODY.KEEP;
      const mx = (this.x + o.x) / 2, my = o.y + 1, mz = (this.z + o.z) / 2;
      FX.dust(mx, o.y + 0.6, mz, 8, { dir: [ux, uz], speed: 4 }); FX.star(mx, my, mz, 0.7, { color: '#ffe8c8', life: 0.07, rot: crand(0, 3) }); FX.ring(mx, my, mz, 0.2, 1.2, { color: '#ffe8c8', life: 0.14 });
      Sound.say('bodyHit', { pan: panOf(mx, mz), k: Math.min(1, sp / 16) }); if (Math.hypot(mx - Player.x, mz - Player.z) < 14) Cam.addTrauma(0.08);
    }
    this.flyTop = Math.max(this.flyTop ?? this.y, this.y);
    if (this.y < -40) { this.bodyDamage(this.hp + 1, [this.vx, this.vz]); return; } // off the world
    if (this.onGround && this.stateT > 0.04) this.land();
    if (chance(dt * 20) && sp > 6) FX.spark(this.x, this.y + 1, this.z, -this.vx * 0.1, 0.4, -this.vz * 0.1, { color: '#ffe0b0', life: 0.12, grav: 0, width: 0.02, len: 0.05 });
  },
  land() {
    const sp = Math.hypot(this.vx, this.vz), fell = (this.flyTop ?? this.y) - this.y;
    if (fell > BODY.FALL && !this.dead) { this.bodyDamage(this.hp + 1, [this.vx, this.vz]); FX.dust(this.x, this.y, this.z, 12, { speed: 4 }); Sound.say('bodyLand', { pan: this.pan, k: 1 }); return; } // the fall kills them
    this.state = 'downed'; this.stateT = 0; this.downFor = this.dead ? Infinity : BODY.DOWN + Math.min(0.6, sp * 0.03); this.anim.setProc(procDowned, 0.08);
    FX.dust(this.x, this.y, this.z, 6 + Math.round(sp * 0.5), { speed: 2 + sp * 0.2 }); Sound.say('bodyLand', { pan: this.pan, k: Math.min(1, sp / 14) });
  },
  stateDowned(dt) {
    const T = this.tumble; this.bodyLie(dt, 14);
    if (this.wallHit(dt)) return;
    if (this.onGround) { // the skid: friction on the roof, grit thrown up behind
      const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - BODY.SKID * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; }
      if (s > 3 && chance(dt * 30)) { FX.dust(this.x, this.y, this.z, 1, { speed: 1.5, size: [0.15, 0.35] }); FX.chips(this.x, this.y + 0.05, this.z, { dir: [-this.vx / s, 0.4, -this.vz / s], n: 1, speed: [1, 3], size: [0.02, 0.04] }); }
    } else this.bodyTurn(dt, T.w * 0.3);
    if (this.stateT > this.downFor && this.onGround && !this.dead) { this.state = 'rising'; this.stateT = 0; this.anim.setProc(procRising, 0.1); }
  },
  stateRising(dt) {
    const T = this.tumble, k = clamp01(this.stateT / BODY.RISE); this.brake(dt, 20);
    T.q.slerp(_bqI, Math.min(1, dt * (4 + 10 * k))); T.lie = Math.max(0, 1 - Ease.inOutSine(k) * 1.1);
    if (this.stateT >= BODY.RISE) { T.q.identity(); T.lie = 0; this.toIdle(); this.cooldown = Math.max(this.cooldown, 0.7); }
  },
  // into a wall: pinned flat (their back to it, facing out), held while it cracks, then down the wall
  wallHit(dt) {
    const vx = this.vpx || 0, vz = this.vpz || 0; this.vpx = this.vx; this.vpz = this.vz; if (!this.wallN) return false; // (the speed it had going into the last step's collision)
    const n = this.wallN, vin = -(vx * n[0] + vz * n[1]); if (vin < BODY.SPLAT) return false;
    const r = this.r + 0.3, wx = this.x - n[0] * r, wy = this.y + BODY.HIP * this.scale + 0.2, wz = this.z - n[1] * r;
    if (vin > BODY.THROUGH && Destruct.hit(wx, wy, wz, 1.1, vin / 3.2)) { this.vx = vx * 0.65; this.vz = vz * 0.65; this.wallN = null; Cam.addTrauma(0.2); return false; } // through it
    this.splat(n[0], n[1], vin); return true;
  },
  splat(nx, nz, vin) {
    this.state = 'splat'; this.stateT = 0; this.noPhys = true; this.vx = this.vz = 0; this.vy = 0; this.splatN = [nx, nz]; this.splatV = vin;
    this.yaw = Math.atan2(nx, nz); this.anim.setProc(procSplat, 0.04);
    const c = [this.x - nx * this.r, this.y + 1.1 * this.scale, this.z - nz * this.r], k = Math.min(1, (vin - BODY.SPLAT) / 12);
    FX.dust(c[0], c[1], c[2], 10 + Math.round(k * 12), { dir: [nx, nz], speed: 3 + k * 5, size: [0.25, 0.6] }); FX.chips(c[0], c[1], c[2], { dir: [nx, 0.4, nz], n: 4 + Math.round(k * 8), speed: [2, 6], size: [0.02, 0.07] });
    FX.ring(c[0] + nx * 0.05, c[1], c[2] + nz * 0.05, 0.2, 1.4 + k, { color: '#ffe8c8', life: 0.2 });
    Player.wallCracks(c[0], c[1], c[2], nx, nz, 5 + Math.round(k * 5), 0.9 + k * 0.8, { color: '#ffb070', width: 0.03, life: 1.2 });
    Sound.say('bodySplat', { pan: this.pan, k }); const d = Math.hypot(this.x - Player.x, this.z - Player.z); if (d < 16) Cam.addTrauma((0.12 + 0.2 * k) * (1 - d / 16));
    if (k > 0.3) Time.freeze(0.035);
    this.bodyDamage((vin - 4) * 2.4, [-nx, -nz]);
  },
  stateSplat(dt) {
    const hold = 0.32 + Math.min(0.25, this.splatV * 0.015), T = this.tumble;
    T.q.slerp(_bqI, Math.min(1, dt * 20)); T.lie = 0;
    if (this.stateT < hold) return;
    this.noPhys = false; // down the wall
    if (this.onGround && this.stateT > hold + 0.05) { this.state = 'downed'; this.stateT = 0; this.downFor = this.dead ? Infinity : BODY.DOWN + 0.4; this.anim.setProc(procDowned, 0.15); }
  },
  // the turn, about the hips, the way it flies; and the lying target (whatever face it landed on)
  bodyTurn(dt, w) { const T = this.tumble; _bq.setFromAxisAngle(_bv.set(T.ax, 0, T.az), w * dt); T.q.premultiply(_bq); T.lie = Math.max(0, T.lie - dt * 6); },
  bodyLie(dt, rate) {
    const T = this.tumble; _bv.set(0, 1, 0).applyQuaternion(T.q); // its up now
    let hx = _bv.x, hz = _bv.z; const hl = Math.hypot(hx, hz); if (hl < 0.05) { hx = T.az; hz = -T.ax; } else { hx /= hl; hz /= hl; } // (stood on its head: the way it was going)
    _bv2.set(hx, 0, hz); _bq.setFromUnitVectors(_bv, _bv2); _bq2.copy(T.q).premultiply(_bq); T.q.slerp(_bq2, Math.min(1, dt * rate));
    T.lie = Math.min(1, T.lie + dt * 8);
  },
  // a world point on the upright body, where the turned body has it (the rope's anchor)
  bodyPoint(x, y, z) {
    const T = this.tumble, s = this.scale, px = this.x, py = this.y + BODY.HIP * s, pz = this.z;
    _bp.set(x - px, y - py, z - pz).applyQuaternion(T.q); return [px + _bp.x, py + _bp.y - T.lie * (BODY.HIP - BODY.LIE) * s, pz + _bp.z];
  },
  turned() { const T = this.tumble; return !!T && (this.inBody() || this.dead) && (T.lie > 0.001 || Math.abs(T.q.w) < 0.99995); },
  // after the figure is posed: turn it about its hips and lay it down (render)
  bodyRender() {
    const f = this.fig; if (!this.turned()) { if (this.bodyWas) { this.bodyWas = false; f.group.rotation.x = 0; f.group.rotation.z = 0; if (!this.dead) f.shadow.visible = true; } return; } // (upright again: only the twist's turn about y is left)
    this.bodyWas = true; const T = this.tumble, s = this.scale, px = this.x, py = this.y + BODY.HIP * s, pz = this.z;
    _bq.copy(T.q); if (this.bodyJolt > 0) { this.bodyJolt = Math.max(0, this.bodyJolt - 1 / 60); _bq2.setFromAxisAngle(_bv.set(T.ax, 0, T.az), this.bodyJolt * 1.2); _bq.premultiply(_bq2); }
    f.group.quaternion.copy(_bq); f.group.scale.set(1, 1, 1);
    _bp.set(px, py, pz).applyQuaternion(_bq); f.group.position.set(px - _bp.x, py - _bp.y - T.lie * (BODY.HIP - BODY.LIE) * s, pz - _bp.z);
    f.shadow.visible = false;
  },
});

// ── killed by force: the whole body goes on (the flight it was in, or the one the blow gives it), lands, skids and stays ──
// Hacked townsfolk: no gore; once it lies still the hack leaves them, as a mercy's does (GDD 3.5). Aliens: their ichor where it lands.
Enemies.bodyCorpse = function (e, h, dir) {
  e.dead = true; e.alive = false; const mercy = e.faction !== 'alien';
  if (e.cfg.fly) e.cfg = Object.assign({}, e.cfg, { fly: false }); // (a flyer's body falls like any other: its hover goes with it)
  const was = e.diedIn; e.state = BODY_STATES.has(was) ? (was === 'held' || was === 'rising' ? 'downed' : was) : 'free';
  if (e.ribbon) { e.ribbon.dispose(); e.ribbon = null; }
  if (h.throw) e.addThrow(h.throw); // (the killing blow's own throw)
  const a = e.thr, m = e.massK(); e.thr = null;
  if (a && (Math.hypot(a[0], a[2]) > 1 || a[1] > 2)) e.fling(a[0] / m, a[1] / m, a[2] / m);
  else if (e.state === 'free') e.fling(dir[0] * 3, 3, dir[1] * 3); // killed standing: down the way the blow went
  if (e.state === 'downed') e.downFor = Infinity;
  const self = { t: 0, life: Infinity, x: e.x, z: e.z, gy: e.y, groups: [e.fig.group], e };
  self.update = (dt) => {
    if (self.still) return;
    self.t += dt; e.time += dt; e.stateT += dt;
    if (e.state === 'flung') e.stateFlung(dt); else if (e.state === 'downed') e.stateDowned(dt); else if (e.state === 'splat') e.stateSplat(dt);
    if (!e.noPhys) e.physics(dt);
    Breakables.bodyCheck(e); // (a body in flight breaks the clutter it meets, dead or alive)
    e.anim.update(dt, e); solveRig(e, e.J); e.fig.update(e.J, e); e.bodyRender(); e.fig.setRim(e.cfg.rim, Math.max(0.15, 1 - self.t));
    self.x = e.x; self.z = e.z; self.gy = e.y;
    if (e.y < -60) self.still = true; // off the world
    else if (e.state === 'downed' && e.stateT > 0.5 && e.onGround && Math.hypot(e.vx, e.vz) < 0.2) {
      self.still = true; const c = [e.x, e.y + 0.3, e.z];
      if (mercy) { // the hack leaves them: a thread drawn up out of the body, pale motes (a mercy's, GDD 3.5)
        FX.slashLine(c[0], c[1], c[2], c[0], c[1] + 2.2, c[2], { color: '#cfefff', width: 0.02, life: 0.6 });
        for (let i = 0; i < 8; i++) FX.ember(c[0] + crand(-0.3, 0.3), c[1] + crand(0, 0.3), c[2] + crand(-0.3, 0.3), { vy: crand(1.2, 2.6), life: crand(0.7, 1.4), color: '#cfefff' });
        Sound.mercyRelease();
      } else Decals.add(e.x, e.z, e.y, { size: crand(1.1, 1.6), color: BLOOD_POOL, alpha: 0.95, heat: 0.6, cool: 0.05, life: 45 });
    }
  };
  self.dispose = () => e.dispose();
  this.corpses.push(self);
};

// ── the poses (placeholders until the animation pass: the user's order, "build, then animate"). The turn does the big work; these are
// the limbs: thrown limp, lying spread, getting up, splatted, held up by a hand ──
A.E_FLUNG = PD({ hy: -0.1, lean: -24, hdP: -30, rR: 0.5, aR: 120, yR: 0.25, bY: 120, bP: 40, rL: 0.5, aL: -120, yL: 0.2, grip: 0, fRx: 0.2, fRz: 0.3, fRy: 0.15, fLx: -0.22, fLz: -0.25, fLy: 0.05 });
A.E_DOWN = PD({ hy: 0, lean: 0, hdP: -10, hdY: 25, rR: 0.55, aR: 95, yR: 0.1, bY: 90, bP: 0, rL: 0.55, aL: -95, yL: 0.05, grip: 0, fRx: 0.18, fRz: 0.05, fLx: -0.2, fLz: -0.08 });
A.E_RISE = PD({ hy: -0.55, lean: 45, hdP: 20, rR: 0.35, aR: 20, yR: -1.0, bY: 30, bP: -20, rL: 0.3, aL: -40, yL: -0.6, grip: 0, fRx: 0.2, fRz: 0.25, fLx: -0.2, fLz: -0.3 });
A.E_SPLAT = PD({ hy: -0.05, lean: -8, hdP: -15, rR: 0.62, aR: 100, yR: 0.2, bY: 110, bP: 20, rL: 0.62, aL: -100, yL: 0.25, grip: 0, fRx: 0.3, fRz: 0, fRy: 0.12, fLx: -0.32, fLz: -0.04, fLy: 0.05 });
A.E_HELD = PD({ hy: -0.02, lean: -10, hdP: -25, rR: 0.25, aR: 15, yR: 0, bY: 60, bP: -30, rL: 0.25, aL: -15, yL: -0.02, grip: 0, fRx: 0.12, fRz: 0.1, fLx: -0.12, fLz: -0.06 });
function procFlung(e, out) { copyPose(A.E_FLUNG, out); const t = e.time * 9 + e.seed; out.aR += Math.sin(t) * 0.5; out.aL += Math.sin(t + 1.3) * 0.5; out.yR += Math.sin(t * 0.7) * 0.15; out.yL += Math.cos(t * 0.8) * 0.15; out.fRz += Math.sin(t * 0.9) * 0.15; out.fLz -= Math.sin(t * 0.9) * 0.15; return out; }
function procDowned(e, out) { return copyPose(A.E_DOWN, out); }
function procRising(e, out) { return lerpPose(A.E_RISE, e.stancePose, Ease.inOutSine(clamp01((e.stateT / BODY.RISE - 0.4) / 0.6)), out); }
function procSplat(e, out) { return copyPose(A.E_SPLAT, out); }
function procHeld(e, out) { copyPose(A.E_HELD, out); const t = e.time * 14; out.fRz += Math.sin(t) * 0.08; out.fLz += Math.sin(t + 2) * 0.08; return out; }
