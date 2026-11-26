// ─── Counterstance · bodies that sell every hit (CS-224, GDD 3.7d; 2026-10-07) ────────────────────────────────────────────
// The user (2026-10-07): "I love the idea of momentum being damage" and "Body as projectiles is great too"; of Sifu, "how awesome the
// envoirnment reacts to the character and enemies". Half a hit's feel is the one it lands on, and that half is what code does well
// (Max Payne 3's bodies: Euphoria moves them by the force and where it came from). A hit carrying a throw (takeHit's h.throw, a
// velocity; the throws of one step add up, so nine pellets throw as one blast) takes them off their feet:
//   flung    head over heels the way it was sent, limp, keeping its speed in the air
//   downed   it lands, skids on its back (or its front, hit from behind) and lies a beat (the heavy's boot punts it)
//   rising   it gets up
//   splat    into a wall faster than 6 m/s: pinned flat while the wall cracks (damage by the speed), then it slides down; past 15 m/s
//            it breaks the wall where the wall gives, and goes on through
// A thrown body is a projectile: whoever it meets goes down too, with a share of its speed. Killed by force, the whole body flies,
// lands and stays (a blade's kill cuts it in two; a shot or a boot doesn't). Played and approved the same day (BOARD §5: "I love the
// enemies tumbling SO much! ... ENEMIES SHOULD HAVE BEEN THIS REACTIVE TO EVERYTHING").
// REACTIVE EVERYTHING (Try options → Both → Reactive everything; the user: "Reactive enemies, reactive environment, EVERYWHERE!"): every
// hit rocks the body where it lands (the head snaps back, the chest rocks, a knee gives); Vee's heavy hits and Clyde's rounds throw
// too (her blade's kills still come apart, harder); the clutter is shoved, tumbles and slides before it breaks (Props, below). Off: as
// approved. (A full ragdoll was tried the same day and taken out, the user: "The ragdoll is ragdolling a bit too much, it doesnt look as
// clean as it did before and getting back up animation for enemies is even worse": the one piece stays, and they spring back up.)
// Co-op: the host's bodies move for the guest, but they don't turn (not yet sent).
'use strict';

const BODY = {
  MIN: 5.5,                    // slower than this (and not up), a throw is a shove, not a flight
  SPLAT: 6, THROUGH: 15,       // into a wall: pinned past 6 m/s; past 15 through it, where the wall gives
  DOWN: 1.05, RISE: 0.45,      // lying, then getting up (s)
  SKID: 20,                    // the roof's friction on a body sliding along it (m/s²; at 12 one rammed at full burn slid 20 m, 2026-10-07)
  FALL: 7,                     // landing from higher than this above where it flew from kills it: off a roof is off a roof (Sifu's ledges)
  BOWL: 0.6, KEEP: 0.55,       // a body meeting another: that one takes this share of its speed, this one keeps that share
  HIP: 0.95, LIE: 0.17,        // the turn's pivot (× scale) and the middle of a body lying flat
  MASS: { ronin: 1, gunner: 0.95, dancer: 0.85, brute: 2.2, caster: 1 },
  SPR_K: 260, SPR_C: 22,       // a hit's rock on a standing body: the spring that brings it back (stiffness, damping)
};
const BODY_STATES = new Set(['flung', 'downed', 'rising', 'splat']);
const _bq = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bqI = new THREE.Quaternion(), _bv = new THREE.Vector3(), _bv2 = new THREE.Vector3(), _bp = new THREE.Vector3();

// ── the switch, and what a hit with no throw of its own throws when it's on ──
const Reactive = {
  // CS-234, 2026-10-18: Combat Gods' defender sinks and stays there. Localhost first; the existing Motion effects scale owns it.
  victimScale() { return DEV_HOST ? clamp(Settings.get('motionFx'), 0, 1) : 0; },
  victimFlinch(e) { return e.anim.clip === E_CLIPS.FLINCH || e.anim.overlay === E_CLIPS.FLINCH || (e === Player && e.state === 'hurt'); },
  victimBase(e, s, p, dt, special) {
    if (!this.victimScale() || special || s.hitAge >= 2 || (e === Player && e.state !== 'free' && e.state !== 'parry' && e.state !== 'hurt')) { s.victimBlend = 0; return; }
    if (this.victimFlinch(e)) s.victimBlend = 1;
    else s.victimBlend = Math.max(0, s.victimBlend - dt / .12);
    if (s.victimBlend > 0) lerpPose(p, s.hitPose, s.victimBlend * this.victimScale(), p);
  },
  victimStance(e, s, p, dt, special) {
    const k = this.victimScale();
    // A jump, a throw, a death or a player's next action owns its whole body. No recovery tax on their controls.
    if (!k || special || !e.onGround || (e === Player && e.state !== 'free' && e.state !== 'parry' && e.state !== 'hurt')) {
      s.stanceLevel = s.stanceDrop = s.stanceFrom = 0; s.stanceAge = 9; s.victimBlend = 0; return;
    }
    s.stanceAge += dt;
    const t = s.stanceAge, u = clamp01(t / .05), rise = clamp01((t - .65) / .25);
    s.stanceDrop = (s.stanceFrom + (.16 * s.stanceLevel - s.stanceFrom) * (1 - (1-u) ** 3)) * (1 - rise * rise * (3 - 2 * rise));
    // Three levels, with feet left where they were. Never bury an already-low authored pose below a crouch.
    p.hy -= Math.min(s.stanceDrop * k, Math.max(0, p.hy + .5));
    if (t >= .9) s.stanceLevel = s.stanceDrop = s.stanceFrom = 0;
  },
  // Vee's heavy hits (power 2 and up: the charged cuts, the Counters, the dive's wave), a launcher (up, staying near), Clyde's rounds (a
  // shove each, a shotgun's nine adding up to a throw). Not level 3's beats (each blinks to them where they stand), the grapple's pull,
  // a finisher's own timing, or a flyer (its own rule)
  throwFor(e, h, ux, uz) {
    const k = h.kind, p = h.power || 1;
    if (e.cfg.fly || k === 'yank' || k === 'recoil' || k === 'finisher' || k === 'grounded' || Player.state === 'elim') return null;
    if (k === 'shot') return [ux * 1.2 * p, 0.35 * p, uz * 1.2 * p];
    if (h.launch >= 6) return [ux * 2, h.launch, uz * 2];
    if (p >= 2 || k === 'release' || k === 'blast' || k === 'dive' || k === 'ability') { const v = 2.5 + 3 * p; return [ux * v, 2.5 + p, uz * v]; }
    return null;
  },
  // a blade's kill comes apart, as approved, even when it throws (the halves just fly harder)
  blade(h) { return ['slash', 'finisher', 'dive', 'iai'].includes(h.kind) || (h.kind === 'release' && Player.hero === 'vee'); },
};

Object.assign(Enemy.prototype, {
  inBody() { return BODY_STATES.has(this.state); },
  // down where it lies, or pinned to a wall
  isDown() { return this.alive && (this.state === 'downed' || this.state === 'splat'); },
  massK() { return (BODY.MASS[this.type] || 1) * (this.elite ? 1.3 : 1); },
  addThrow(v) { const a = this.thr || (this.thr = [0, 0, 0]); a[0] += v[0]; a[1] += v[1]; a[2] += v[2]; },
  // the step's throws, once: a flight, or (too slow) a shove. A boss is never flung; a brute's committed swing rides most of it out
  takeThrow() {
    const a = this.thr; this.thr = null; if (!a || !this.alive) return;
    const boss = isBoss(this), m = this.massK() * (boss ? 4 : 1);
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
    this.hitFlash = 1; this.bodyJolt = 0.12; const p = h.power || 1;
    if (this.state === 'downed' && !h.throw) { this.vy = Math.max(this.vy, 1.5 + p); this.onGround = false; this.vx += ux; this.vz += uz; }
    if (this.state === 'flung' && !h.throw) { this.vx += ux * p * 0.8; this.vz += uz * p * 0.8; }
  },
  // what holding a damage to a body does, without takeHit's own reaction (a splat's damage, a wall's)
  bodyDamage(dmg, dir) {
    if (this.dead || !this.alive) return;
    const dm = dmg * Tune.get('playerDmg') * Combat.dmgBonus(); this.hp -= dm; this.hitFlash = 1; this.shownHpT = 2.5; dmgNumber(this, dm, 'impact', false);
    if (this.hp <= 0) this.die({ dir, kind: 'impact', power: 2 });
  },

  // ── the step of each state (the update's switch); the body's physics follows, unless pinned ──
  stateFlung(dt) {
    const T = this.tumble; this.bodyTurn(dt, T.w); if (this.wallHit(dt)) return;
    this.bowl();
    this.flyTop = Math.max(this.flyTop ?? this.y, this.y);
    if (this.y < -40) { this.bodyDamage(this.hp + 1, [this.vx, this.vz]); return; } // off the world
    if (this.onGround && this.stateT > 0.04) this.land();
    const sp = Math.hypot(this.vx, this.vz); if (chance(dt * 20) && sp > 6) { const c = this.center; FX.spark(c[0], c[1], c[2], -this.vx * 0.1, 0.4, -this.vz * 0.1, { color: '#ffe0b0', life: 0.12, grav: 0, width: 0.02, len: 0.05 }); }
  },
  // a projectile: whoever it meets goes down too
  bowl() {
    const sp = Math.hypot(this.vx, this.vz); if (sp <= 4.5) return;
    for (const o of Enemies.list) {
      if (o === this || (this.met && this.met.has(o)) || !o.alive || o.state === 'spawn') continue;
      if (Math.abs(o.y - this.y) > 1.5 || Math.hypot(o.x - this.x, o.z - this.z) > this.r + o.r + 0.25) continue;
      if (this.met) this.met.add(o); const ux = this.vx / sp, uz = this.vz / sp; o.thrBy = this;
      o.takeHit({ dmg: sp * 0.8, dir: [ux, uz], power: 2.2, kind: 'impact', throw: [ux * sp * BODY.BOWL, 3.5, uz * sp * BODY.BOWL] });
      this.vx *= BODY.KEEP; this.vz *= BODY.KEEP;
      const mx = (this.x + o.x) / 2, my = o.y + 1, mz = (this.z + o.z) / 2;
      FX.dust(mx, o.y + 0.6, mz, 8, { dir: [ux, uz], speed: 4 }); FX.star(mx, my, mz, 0.7, { color: '#ffe8c8', life: 0.07, rot: crand(0, 3) }); FX.ring(mx, my, mz, 0.2, 1.2, { color: '#ffe8c8', life: 0.14 });
      Sound.say('bodyHit', { pan: panOf(mx, mz), k: Math.min(1, sp / 16) }); if (Math.hypot(mx - Player.x, mz - Player.z) < 14) Cam.addTrauma(0.08);
    }
  },
  land() {
    const sp = Math.hypot(this.vx, this.vz), fell = (this.flyTop ?? this.y) - this.y;
    if (fell > BODY.FALL && !this.dead) { this.bodyDamage(this.hp + 1, [this.vx, this.vz]); FX.dust(this.x, this.y, this.z, 12, { speed: 4 }); Sound.say('bodyLand', { pan: this.pan, k: 1 }); return; } // the fall kills them
    this.state = 'downed'; this.stateT = 0; this.downFor = this.dead ? Infinity : BODY.DOWN + Math.min(0.6, sp * 0.03); this.anim.setProc(procDowned, 0.08);
    FX.dust(this.x, this.y, this.z, 6 + Math.round(sp * 0.5), { speed: 2 + sp * 0.2 }); Sound.say('bodyLand', { pan: this.pan, k: Math.min(1, sp / 14) });
    Player.splash(this.x, this.y, this.z, 4 + Math.round(sp * 0.3), 0.8 + sp * 0.05); // (the rain on the roof)
  },
  stateDowned(dt) {
    const T = this.tumble; this.bodyLie(dt, 14);
    if (this.wallHit(dt)) return;
    if (this.onGround) { // the skid: friction on the roof, grit thrown up behind
      const s = Math.hypot(this.vx, this.vz), ns = Math.max(0, s - BODY.SKID * dt); if (s > 0) { this.vx *= ns / s; this.vz *= ns / s; }
      if (s > 3 && chance(dt * 30)) { FX.dust(this.x, this.y, this.z, 1, { speed: 1.5, size: [0.15, 0.35] }); FX.chips(this.x, this.y + 0.05, this.z, { dir: [-this.vx / s, 0.4, -this.vz / s], n: 1, speed: [1, 3], size: [0.02, 0.04] }); }
    } else this.bodyTurn(dt, T.w * 0.3);
    if (this.stateT > this.downFor && this.onGround && !this.dead) this.rise();
  },
  // up again: a spring back to their feet (a hop, the body turned upright in it, landing crouched), not a plank hinged up off the roof
  rise() {
    this.state = 'rising'; this.stateT = 0; this.anim.setProc(procRising, 0.05);
    if (!this.cfg.fly) { this.vy = 4.2; this.onGround = false; } this.vx *= 0.3; this.vz *= 0.3;
    FX.dust(this.x, this.y, this.z, 6, { speed: 2.5, size: [0.2, 0.45] }); Sound.say('bodyLand', { pan: this.pan, k: 0.15 });
  },
  stateRising(dt) {
    const T = this.tumble; this.brake(dt, 12);
    T.q.slerp(_bqI, 1 - Math.exp(-dt * 16)); T.lie = Math.max(0, T.lie - dt * 7);
    if (this.onGround && this.stateT > 0.12 && !this.landedUp) { this.landedUp = true; FX.dust(this.x, this.y, this.z, 4, { speed: 2 }); }
    if (this.stateT >= BODY.RISE && this.onGround) { T.q.identity(); T.lie = 0; this.landedUp = false; this.toIdle(); this.cooldown = Math.max(this.cooldown, 0.6); }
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
    this.state = 'splat'; this.stateT = 0; this.splatN = [nx, nz]; this.splatV = vin;
    const k = Math.min(1, (vin - BODY.SPLAT) / 12);
    this.noPhys = true; this.vx = this.vz = 0; this.vy = 0; this.yaw = Math.atan2(nx, nz); this.anim.setProc(procSplat, 0.04);
    const c = [this.x - nx * this.r, this.y + 1.1 * this.scale, this.z - nz * this.r];
    FX.dust(c[0], c[1], c[2], 10 + Math.round(k * 12), { dir: [nx, nz], speed: 3 + k * 5, size: [0.25, 0.6] }); FX.chips(c[0], c[1], c[2], { dir: [nx, 0.4, nz], n: 4 + Math.round(k * 8), speed: [2, 6], size: [0.02, 0.07] });
    FX.ring(c[0] + nx * 0.05, c[1], c[2] + nz * 0.05, 0.2, 1.4 + k, { color: '#ffe8c8', life: 0.2 });
    Player.wallCracks(c[0], c[1], c[2], nx, nz, 5 + Math.round(k * 5), 0.9 + k * 0.8, { color: '#ffb070', width: 0.03, life: 1.2 });
    if (!this.remote) Impact.wall(0.04 * vin * vin * this.scale, 'disc', c, [nx, 0, nz], null); // its crater in the wall, by the speed it hit at (CS-239)
    Sound.say('bodySplat', { pan: this.pan, k }); const d = Math.hypot(this.x - Player.x, this.z - Player.z); if (d < 16) Cam.addTrauma((0.12 + 0.2 * k) * (1 - d / 16));
    if (k > 0.3) Time.freeze(0.035);
    this.bodyDamage((vin - 4) * 2.4, [-nx, -nz]);
  },
  stateSplat(dt) {
    const hold = 0.32 + Math.min(0.25, this.splatV * 0.015);
    const T = this.tumble; T.q.slerp(_bqI, Math.min(1, dt * 20)); T.lie = 0;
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
  // the joints, with a hit's rock on a standing body on top of the animation's (animate). Returns true when it solved them
  bodyJoints(dt) {
    if (this.spr) { solveRig(this, this.J); this.springs(dt); return true; }
    return false;
  },
  // ── a hit where it lands, on a body still on its feet (Reactive everything): the head snaps back, the chest rocks, a knee gives ──
  hitSpring(h, ux, uz) {
    const s = this.scale, y = h.y ?? (this.y + 1.25 * s), rel = (y - this.y) / this.h, k = 0.7 + 0.45 * Math.min(3, h.power || 1);
    const S = this.spr || (this.spr = { head: new Float32Array(6), up: new Float32Array(6), legR: new Float32Array(6), legL: new Float32Array(6) });
    const right = (ux * Math.cos(this.yaw) - uz * Math.sin(this.yaw)) > 0; // (the rig's right is (-cos, sin): a blow travelling to his left came from his right, and lands on his right leg)
    const part = rel > 0.8 ? S.head : rel > 0.42 ? S.up : right ? S.legR : S.legL, up = rel > 0.8 ? 0.15 : rel < 0.42 ? -0.4 : 0;
    part[3] += ux * k; part[4] += up * k; part[5] += uz * k;
    if (part === S.head) { S.up[3] += ux * k * 0.35; S.up[5] += uz * k * 0.35; } // (the chest follows the head a little)
  },
  springs(dt) {
    const S = this.spr, J = this.J; let any = false;
    for (const p of [S.head, S.up, S.legR, S.legL]) {
      for (let a = 0; a < 3; a++) { p[a + 3] += (-BODY.SPR_K * p[a] - BODY.SPR_C * p[a + 3]) * dt; p[a] = clamp(p[a] + p[a + 3] * dt, -0.3, 0.3); }
      if (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) + Math.abs(p[3]) + Math.abs(p[4]) + Math.abs(p[5]) > 1e-3) any = true;
    }
    const add = (k, p, w) => { J[k].x += p[0] * w; J[k].y += p[1] * w; J[k].z += p[2] * w; };
    for (const [k, w] of [['neck', 1], ['head', 1.15], ['shR', 1], ['shL', 1], ['elR', 0.9], ['elL', 0.9], ['haR', 0.8], ['haL', 0.8], ['tip', 0.8], ['pom', 0.8], ['tipL', 0.8], ['pomL', 0.8]]) add(k, S.up, w);
    add('head', S.head, 1.4); add('knR', S.legR, 1); add('knL', S.legL, 1); J.hip.y += Math.min(0, S.legR[1] + S.legL[1]) * 0.5; // (a knee giving drops the hips)
    J.torsoUp.subVectors(J.neck, J.hip).normalize();
    if (!any) this.spr = null;
  },
  // after the figure is posed: turn it about its hips and lay it down (render)
  bodyRender() {
    const f = this.fig;
    if (!this.turned()) { if (this.bodyWas) { this.bodyWas = false; f.group.rotation.x = 0; f.group.rotation.z = 0; if (!this.dead) f.shadow.visible = true; } return; } // (upright again: only the twist's turn about y is left)
    this.bodyWas = true; const T = this.tumble, s = this.scale, px = this.x, py = this.y + BODY.HIP * s, pz = this.z;
    _bq.copy(T.q); if (this.bodyJolt > 0) { this.bodyJolt = Math.max(0, this.bodyJolt - 1 / 60); _bq2.setFromAxisAngle(_bv.set(T.ax, 0, T.az), this.bodyJolt * 1.2); _bq.premultiply(_bq2); }
    f.group.quaternion.copy(_bq); f.group.scale.set(1, 1, 1);
    _bp.set(px, py, pz).applyQuaternion(_bq); f.group.position.set(px - _bp.x, py - _bp.y - T.lie * (BODY.HIP - BODY.LIE) * s, pz - _bp.z);
    f.shadow.visible = false;
  },
});

// ── killed by force: the body goes limp and falls (ragdoll.js, 2026-11-25: the user, "The dead bodies still kinda just freeze in the last
// position they were"). It keeps the flight it was in, or the one the killing blow gives it, and the spin it had; a light kill crumples
// where it stood, the chest pushed the way the blow went. Whoever a flying body meets goes down too; into a wall fast, it splats there
// (or goes through where the wall gives); it lands, skids, settles and sleeps. Hacked townsfolk: no gore; once it lies still the hack
// leaves them, as a mercy's does (GDD 3.5). Aliens: their ichor where it lands.
Enemies.bodyCorpse = function (e, h, dir) {
  e.dead = true; e.alive = false; const mercy = e.faction !== 'alien';
  if (e.cfg.fly) e.cfg = Object.assign({}, e.cfg, { fly: false }); // (a flyer's body falls like any other: its hover goes with it)
  if (e.ribbon) { e.ribbon.dispose(); e.ribbon = null; }
  if (h.throw) e.addThrow(h.throw); // (the killing blow's own throw)
  const a = e.thr, m = e.massK(); e.thr = null;
  const was = e.diedIn, inFlight = was === 'flung' || was === 'splat' || !e.onGround;
  const v = [e.vx || 0, inFlight ? e.vy || 0 : 0, e.vz || 0]; let spin = null, push = null;
  if (a && (Math.hypot(a[0], a[2]) > 1 || a[1] > 2)) { // thrown: head over heels the way it goes, faster the harder it went
    const vx = a[0] / m, vy = a[1] / m, vz = a[2] / m, sp = Math.hypot(vx, vz), L = sp || 1;
    v[0] += vx; v[1] = Math.max(v[1], vy, 1.5 + sp * 0.1); v[2] += vz;
    spin = [vz / L, 0, -vx / L, 2 + sp * 0.28]; push = [vx * 0.25, 0, vz * 0.25];
  } else if (was === 'flung' && e.tumble) spin = [e.tumble.ax, 0, e.tumble.az, e.tumble.w]; // (killed in the air: the turn it was in)
  else if (!BODY_STATES.has(was)) { const k = 1.6 + Math.min(2.5, (h.power || 1) * 0.8); push = [dir[0] * k, -0.4, dir[1] * k]; } // killed standing: it crumples, the chest going the way the blow went
  e.state = 'ragdoll'; e.noPhys = true; e.vx = e.vy = e.vz = 0; e.met = new Set([e]);
  e.rag = Phys.ragOn && Phys.ready ? new CoreRagdoll(e, v, spin, push) : new Ragdoll(e, v, spin, push); // (?rag=core: the engine's physics, js/physworld.js)
  const self = { t: 0, life: Infinity, x: e.x, z: e.z, gy: e.y, groups: [e.fig.group], e };
  self.update = (dt) => {
    if (self.still) return;
    self.t += dt; e.time += dt;
    if (!e.rag.update(dt)) return; // (between fixed steps, nothing moved)
    const J = e.J, hv = e.rag.vel(); e.x = J.hip.x; e.z = J.hip.z; e.y = J.root.y; e.vx = hv[0]; e.vz = hv[2];
    if (Math.hypot(hv[0], hv[2]) > 4.5) e.bowl(); // (a body in flight is a projectile, dead or alive)
    Breakables.bodyCheck(e); // (and breaks the clutter it meets)
    e.fig.update(J, e); e.fig.shadow.visible = false; e.fig.setRim(e.cfg.rim, Math.max(0.15, 1 - self.t));
    self.x = e.x; self.z = e.z; self.gy = e.y;
    if (e.rag.asleep) {
      self.still = true; if (J.hip.y < -50) return; // (off the world)
      const c = [J.hip.x, J.root.y + 0.3, J.hip.z];
      if (mercy) { // the hack leaves them: a thread drawn up out of the body, pale motes (a mercy's, GDD 3.5)
        FX.slashLine(c[0], c[1], c[2], c[0], c[1] + 2.2, c[2], { color: '#cfefff', width: 0.02, life: 0.6 });
        for (let i = 0; i < 8; i++) FX.ember(c[0] + crand(-0.3, 0.3), c[1] + crand(0, 0.3), c[2] + crand(-0.3, 0.3), { vy: crand(1.2, 2.6), life: crand(0.7, 1.4), color: '#cfefff' });
        Sound.mercyRelease();
      } else { const sz = crand(1.1, 1.6); Impact.blood([c[0], c[1] + 0.2, c[2]], [0, -1, 0], Math.pow((sz / 2 - 0.12) / 0.3, 3)); } // its pool (the impact system's stain kind)
    }
  };
  self.dispose = () => { if (e.rag && e.rag.dispose) e.rag.dispose(); e.dispose(); };
  this.corpses.push(self);
};

Object.assign(Enemy.prototype, {
  // the ragdoll's hips meet the ground hard: dust, the thud (as land() for a live body)
  ragLand(vIn) {
    const J = this.J, k = Math.min(1, vIn / 14);
    FX.dust(J.hip.x, J.root.y, J.hip.z, 5 + Math.round(vIn * 0.6), { speed: 1.5 + vIn * 0.2 }); Sound.say('bodyLand', { pan: this.pan, k });
    Player.splash(J.hip.x, J.root.y, J.hip.z, 3 + Math.round(vIn * 0.3), 0.6 + vIn * 0.04);
  },
  // the ragdoll's chest into a wall at speed: through it where the wall gives (true), else its crack and crater there (splat's effects)
  ragSplat(x, y, z, vx, vz, sp) {
    const L = sp || 1, nx = -vx / L, nz = -vz / L;
    if (sp > BODY.THROUGH && Destruct.hit(x, y, z, 1.1, sp / 3.2)) { Cam.addTrauma(0.2); return true; }
    const k = Math.min(1, (sp - BODY.SPLAT) / 12), c = [x, y, z];
    FX.dust(c[0], c[1], c[2], 10 + Math.round(k * 12), { dir: [nx, nz], speed: 3 + k * 5, size: [0.25, 0.6] }); FX.chips(c[0], c[1], c[2], { dir: [nx, 0.4, nz], n: 4 + Math.round(k * 8), speed: [2, 6], size: [0.02, 0.07] });
    Player.wallCracks(c[0], c[1], c[2], nx, nz, 5 + Math.round(k * 5), 0.9 + k * 0.8, { color: '#ffb070', width: 0.03, life: 1.2 });
    if (!this.remote) Impact.wall(0.04 * sp * sp * this.scale, 'disc', c, [nx, 0, nz], null);
    Sound.say('bodySplat', { pan: this.pan, k }); const d = Math.hypot(x - Player.x, z - Player.z); if (d < 16) Cam.addTrauma((0.12 + 0.2 * k) * (1 - d / 16));
    return false;
  },
});

// ── the clutter, reactive (Reactive everything: "reactive environment, EVERYWHERE!"): a crate, a pot, a vent, a stack of tiles or a
// pillar that's hit and survives isn't only chipped: it's shoved, tumbles and slides, and settles where it stops (its collider with it).
// Thrown or kicked by Clyde, it breaks where it lands. Whoever a moving one meets takes it (heavy.js's props fly here too) ──
const Props = {
  flying: [],
  reset() { this.flying.length = 0; },
  // out of the world's colliders while it moves
  take(b) { b.carried = true; if (b.box) { b.box.off = true; const i = World.boxes.indexOf(b.box); if (i >= 0) World.boxes.splice(i, 1); World.index(); } },
  // o: { kicked: low along the roof, into the legs; rest: settles where it stops (a shove) rather than breaking; by: whose (onHit) }
  launch(b, vx, vy, vz, o = {}) {
    if (!b.alive) return; const f = this.flying.find((q) => q.b === b);
    if (f) { f.vx += vx; f.vy = Math.max(f.vy, vy); f.vz += vz; f.rest = f.rest && !!o.rest; return f; }
    if (!b.carried) this.take(b);
    const g = { b, vx, vy, vz, spin: o.spin || [crand(-6, 6), crand(-6, 6)], t: 0, kicked: !!o.kicked, dropped: !!o.dropped, rest: !!o.rest, onHit: o.onHit || null, hit: new Set() };
    this.flying.push(g); return g;
  },
  // a shove: how a hit that doesn't break it moves it (Breakables.damage, when Reactive everything is on)
  shove(b, power, ux, uz) { const sp = Math.min(12, 1.5 + power * 1.8); this.launch(b, ux * sp, 1 + power * 0.6, uz * sp, { rest: true }); },
  settle(f) { // where it stopped, it stays: back in the world's colliders there
    const b = f.b, K = b.K, r = Math.max(K.s[0], K.s[2]) * 0.5; b.carried = false;
    b.box = World.box({ x0: b.x - r * 0.8, x1: b.x + r * 0.8, z0: b.z - r * 0.8, z1: b.z + r * 0.8, y0: b.y, y1: b.y + K.s[1] }); World.index();
    b.g.position.set(b.x, b.y, b.z);
  },
  update(dt) {
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i], b = f.b, h = b.K.s[1]; f.t += dt;
      if (!b.alive || !Breakables.list.includes(b)) { this.flying.splice(i, 1); continue; }
      f.vy -= 24 * dt; b.x += f.vx * dt; b.y += f.vy * dt; b.z += f.vz * dt;
      const sp = Math.hypot(f.vx, f.vz), ux = f.vx / (sp || 1), uz = f.vz / (sp || 1), cy = b.y + h * 0.5;
      let end = f.t > (f.rest ? 6 : 4), brk = !f.rest;
      if (!f.dropped && sp > 4) for (const e of Enemies.list) { // whoever it meets takes it: a thrown one sends them flying, a kicked or shoved one takes their legs
        if (!e.alive || e.state === 'spawn' || f.hit.has(e)) continue;
        if (Math.hypot(e.x - b.x, e.z - b.z) > e.r + b.r * 0.7 + 0.1 || cy < e.y - 0.2 || b.y > e.y + e.h) continue;
        f.hit.add(e); const low = f.kicked || f.rest;
        if (low) e.takeHit({ dmg: 6 + sp * 0.4, dir: [ux, uz], power: 1.6, kind: 'impact', throw: [ux * Math.max(4, sp * 0.4), 5.5, uz * Math.max(4, sp * 0.4)] }); // the legs taken from under them
        else e.takeHit({ dmg: PROP_DMG[b.kind] || 18, dir: [ux, uz], power: 2.4, kind: 'impact', throw: [ux * sp * 0.5, 4, uz * sp * 0.5] });
        const c = e.center, hs = Settings.get('hitstop'); Time.freeze(0.03 * hs); e.freezeFor(0.06 * hs); FX.star(c[0], c[1], c[2], 0.9, { color: '#fff2dc', life: 0.08, rot: crand(0, 3) }); Cam.addTrauma(0.12);
        Sound.say('propHit', { pan: panOf(e.x, e.z) }); if (f.onHit) f.onHit(e);
        if (!low || f.hit.size > 2) { end = true; brk = true; break; } // (a low one can take a second pair of legs)
        f.vx *= 0.6; f.vz *= 0.6;
      }
      for (const o of Breakables.list) if (o !== b && o.alive && !o.carried && Math.abs(o.y - b.y) < o.h && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r * 0.6) Breakables.damage(o, 1 + sp * 0.25, [ux, uz], true); // into the others
      const gy = World.groundAt(b.x, b.z, b.y + 0.5);
      if (b.y <= gy) {
        if ((f.kicked || f.rest) && sp > 0.4 && f.t < 5) { // it skids and tumbles on along the roof
          b.y = gy; if (f.vy < -6 && !f.rest) { end = true; } else { f.vy = Math.abs(f.vy) > 3 ? -f.vy * 0.25 : 0; const ns = Math.max(0, sp - 9 * dt); f.vx = ux * ns; f.vz = uz * ns; f.spin[0] *= 0.95; f.spin[1] *= 0.95; if (chance(dt * 30)) FX.dust(b.x, b.y, b.z, 1, { speed: 1.5 }); }
        } else if (f.rest) { b.y = gy; end = true; brk = f.vy < -9; }
        else end = true;
        if (f.rest && sp <= 0.4 && Math.abs(f.vy) < 0.5) { end = true; brk = false; }
      }
      if (World.solidAt(b.x, cy, b.z)) { end = true; brk = brk || sp > 8; if (!brk) { b.x -= ux * 0.3; b.z -= uz * 0.3; } }
      if (end) {
        this.flying.splice(i, 1); b.y = Math.max(b.y, Number.isFinite(gy) ? gy : b.y);
        if (brk) { Breakables.breakIt(b, ux, uz, true, true); if (b.kind === 'pillar' && !f.rest) Destruct.hit(b.x, cy, b.z, 1.2, 4); }
        else { b.g.rotation.x = Math.round(b.g.rotation.x / (Math.PI / 2)) * (Math.PI / 2); b.g.rotation.z = Math.round(b.g.rotation.z / (Math.PI / 2)) * (Math.PI / 2); this.settle(f); } // (it comes to rest on a face)
        continue;
      }
      b.g.position.set(b.x, b.y, b.z); b.g.rotation.x += f.spin[0] * dt; b.g.rotation.z += f.spin[1] * dt;
    }
  },
};
const PROP_DMG = { crate: 22, pot: 14, vent: 26, tiles: 16, pillar: 34 };

// ── the poses (placeholders until the animation pass: the user's order, "build, then animate"). The turn does the big work; these are
// the limbs: thrown limp, lying spread, getting up, splatted ──
A.E_FLUNG = PD({ hy: -0.1, lean: -24, hdP: -30, rR: 0.5, aR: 120, yR: 0.25, bY: 120, bP: 40, rL: 0.5, aL: -120, yL: 0.2, grip: 0, fRx: 0.2, fRz: 0.3, fRy: 0.15, fLx: -0.22, fLz: -0.25, fLy: 0.05 });
A.E_DOWN = PD({ hy: 0, lean: 0, hdP: -10, hdY: 25, rR: 0.55, aR: 95, yR: 0.1, bY: 90, bP: 0, rL: 0.55, aL: -95, yL: 0.05, grip: 0, fRx: 0.18, fRz: 0.05, fLx: -0.2, fLz: -0.08 });
A.E_TUCK = PD({ hy: -0.42, lean: 34, hdP: 18, rR: 0.25, aR: 35, yR: -0.32, bY: 40, bP: -30, rL: 0.25, aL: -35, yL: -0.32, grip: 0, fRx: 0.15, fRz: 0.25, fRy: 0.3, fLx: -0.15, fLz: 0.2, fLy: 0.26 });
A.E_RISE = PD({ hy: -0.55, lean: 45, hdP: 20, rR: 0.35, aR: 20, yR: -1.0, bY: 30, bP: -20, rL: 0.3, aL: -40, yL: -0.6, grip: 0, fRx: 0.2, fRz: 0.25, fLx: -0.2, fLz: -0.3 });
A.E_SPLAT = PD({ hy: -0.05, lean: -8, hdP: -15, rR: 0.62, aR: 100, yR: 0.2, bY: 110, bP: 20, rL: 0.62, aL: -100, yL: 0.25, grip: 0, fRx: 0.3, fRz: 0, fRy: 0.12, fLx: -0.32, fLz: -0.04, fLy: 0.05 });
function procFlung(e, out) { copyPose(A.E_FLUNG, out); const t = e.time * 9 + e.seed; out.aR += Math.sin(t) * 0.5; out.aL += Math.sin(t + 1.3) * 0.5; out.yR += Math.sin(t * 0.7) * 0.15; out.yL += Math.cos(t * 0.8) * 0.15; out.fRz += Math.sin(t * 0.9) * 0.15; out.fLz -= Math.sin(t * 0.9) * 0.15; return out; }
function procDowned(e, out) { return copyPose(A.E_DOWN, out); }
function procRising(e, out) { const u = e.stateT / BODY.RISE; return u < 0.45 ? lerpPose(A.E_TUCK, A.E_RISE, Ease.inOutSine(clamp01(u / 0.45)), out) : lerpPose(A.E_RISE, e.stancePose, Ease.inOutSine(clamp01((u - 0.45) / 0.55)), out); } // tucked in the hop, crouched as the feet land, then standing
function procSplat(e, out) { return copyPose(A.E_SPLAT, out); }
