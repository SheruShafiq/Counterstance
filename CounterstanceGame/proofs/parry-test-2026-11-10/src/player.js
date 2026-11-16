import * as THREE from 'three';
import { G } from './g.js';
import { clamp, lerp, rand, angDamp, wrapPi } from './util.js';
import { POSE, P, loco, aimPose, layer, mixPose } from './poses.js';
import { store, dirTo, parryMoment, slashFx, blastFx, behead, collapse, C_WHITE, C_CLYDE } from './combat.js';

const GRAV = 30;
const VEE_WIND = [POSE.veeWind1, POSE.veeHit1, POSE.veeParryLow];
const VEE_HIT = [POSE.veeHit1, POSE.veeHit2, POSE.veeHit3];

export class Player {
  constructor() {
    this.hero = null;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.body = { pos: this.pos, vel: this.vel, r: 0.32, h: 1.7, grounded: true, mantle: 1.15 };
    this.yaw = 0; this.phase = 0; this.t = 0;
    this.base = P(); this.tmp = P();
    this.reset();
  }
  reset() {
    this.mode = 'free'; this.ctrl = true; this.dead = false;
    this.vel.set(0, 0, 0);
    this.jumps = 0; this.coyote = 0; this.flipT = 0; this.flipDur = 0.4; this.landT = 0;
    this.wall = false; this.wallT = 0; this.wallCd = 0; this.wallGrace = 0; this.wallNrm = [0, 0]; this.wallTan = [0, 0]; this.wallSpeed = 0; this.wallLeft = false; this.climbLeft = 0.5;
    this.slideT = 0; this.slideHit = new Set();
    this.hook = null; this.hookCd = 0;
    this.atk = null; this.atkIdx = 0; this.comboT = 9; this.shotCd = 0; this.aimHold = 0; this.aimPitch = 0; this.recoil = 0; this.lockAtk = 0;
    this.parryT = 0; this.parryCd = 0; this.parryMiss = false; this.parryIdx = 0; this.read = new Set(); this.chain = 0; this.chainT = 0;
    this.pose = null; this.poseT = 0; this.poseRate = 40; this.poseUpper = false;
    this.invuln = 0; this.hurtT = 0; this.mending = false; this.mendT = 0;
    this.ctr = null; this.ctrPose = POSE.veeThrough;
    this.swapT = 0; this.swapCd = 0; this.swapA = new THREE.Vector3(); this.swapB = new THREE.Vector3();
    this.lockT = 0; this.wish = [0, 0, 0]; this.preVy = 0; this.preSp = 0; this.preVx = 0; this.preVz = 0;
    this.force = null;       // scripted pose {pose, rate}
    this.faceTo = null;      // scripted facing
    this.stats = { parries: 0 };
  }
  get fig() { return this.hero.fig; }
  place(x, y, z, yaw) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); if (yaw !== undefined) this.yaw = yaw; this.hero.fig.pos.copy(this.pos); this.hero.fig.yaw = this.yaw; this.hero.fig.tailInit = false; this.body.grounded = true; }

  // ============================================================ frame
  update(dt) {
    const inp = G.input, b = this.body, v = this.vel, cam = G.cam;
    this.t += dt; this.comboT += dt;
    for (const k of ['parryCd', 'invuln', 'hurtT', 'landT', 'coyote', 'wallCd', 'wallGrace', 'hookCd', 'shotCd', 'swapCd', 'aimHold', 'flipT', 'poseT', 'lockT', 'lockAtk']) if (this[k] > 0) this[k] -= dt;
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.chain = 0; }
    this.recoil *= Math.exp(-9 * dt);
    if (this.parryT > 0) { this.parryT -= dt; if (this.parryT <= 0 && this.parryMiss) this.lockAtk = 0.16; }
    if (this.dead) { this._animate(dt); return; }
    if (this.swapT > 0) this.swapT -= dt;

    const ctrl = this.ctrl && this.lockT <= 0 && this.swapT <= 0 && this.mode !== 'held';
    let ix = 0, iz = 0;
    if (ctrl) { if (inp.held('fwd')) iz += 1; if (inp.held('back')) iz -= 1; if (inp.held('right')) ix += 1; if (inp.held('left')) ix -= 1; }
    const wl = Math.hypot(ix, iz), fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
    let wx = 0, wz = 0;
    if (wl > 0) { ix /= wl; iz /= wl; wx = fx * iz - fz * ix; wz = fz * iz + fx * ix; }
    this.wish = [wx, wz, wl > 0 ? 1 : 0];

    if (ctrl) this._actions(dt);
    switch (this.mode) {
      case 'free': this._free(dt); break;
      case 'attack': this._attackUpdate(dt); break;
      case 'dive': this._diveUpdate(dt); break;
      case 'hook': this._hookUpdate(dt); break;
      case 'counter': this._counterUpdate(dt); break;
      default: v.x *= Math.exp(-12 * dt); v.z *= Math.exp(-12 * dt); break;
    }
    this.body.h = this.slideT > 0 && this.mode === 'free' ? 0.7 : 1.7;      // low enough to go under a bar
    // physics
    if (this.mode === 'free' || this.mode === 'held') { if (!this.wall) v.y -= GRAV * (v.y > 0 && inp.held('jump') ? 0.86 : 1) * dt; }
    else if (this.mode === 'attack') v.y -= GRAV * 0.12 * dt;
    else if (this.mode === 'counter' && this.hero.id === 'clyde') v.y -= GRAV * dt;
    if (v.y < -55) v.y = -55;
    this.preVy = v.y; this.preVx = v.x; this.preVz = v.z; this.preSp = Math.hypot(v.x, v.z);
    const wasG = b.grounded;
    G.world.move(b, dt);
    this._post(dt, wasG);
    this._animate(dt);
  }

  // ============================================================ input -> intent
  _actions(dt) {
    const inp = G.input, hero = this.hero, fig = hero.fig, m = this.mode;
    if (inp.buffered('parry', 0.1) && this.parryCd <= 0 && m !== 'counter' && !G.flags.noParry) {
      inp.consume('parry');
      this.parryT = 0.37; this.parryCd = 0.56; this.parryMiss = true;      // press when you see the flash: the blow lands inside this
      this.pose = hero.parryPose(this.parryIdx); this.poseT = 0.34; this.poseRate = 42; this.poseUpper = true;
      if (m === 'attack') this.mode = 'free';
    }
    if (inp.hit('swap')) this.swap();
    if (inp.hit('counter')) this.counter();
    this.mending = inp.held('mend') && this.mode === 'free' && hero.missing().length > 0 && G.stored > 0;
    if (this.mending) {
      this.mendT += dt;
      if (this.mendT >= 0.34) { this.mendT = 0; G.stored--; hero.mendOne(); G.audio.play('mend'); }
    } else this.mendT = 0;
    if (inp.hit('use')) { if (!(G.story && G.story.tryUse())) this._grapple(); }
    const armed = fig.armed && !G.flags.noAttack;
    if (armed && this.lockAtk <= 0) {
      if (hero.id === 'vee') {
        const canChain = this.mode === 'attack' && this.atk.t >= this.atk.cancel;
        if ((this.mode === 'free' || canChain) && (inp.buffered('attack', 0.2) || (inp.held('attack') && this.comboT > 0.02 && this.mode === 'free' && this.atkHeld))) {
          inp.consume('attack'); this.atkHeld = true; this._veeAttack();
        }
        if (!inp.held('attack')) this.atkHeld = false;
      } else if ((this.mode === 'free') && this.shotCd <= 0 && (inp.buffered('attack', 0.2) || inp.held('attack'))) {
        inp.consume('attack'); this._clydeFire();
      }
    }
    if (inp.buffered('jump', 0.13)) this._jump();
    if (inp.hit('slide')) this._slideOrDive();
  }

  _jump() {
    const b = this.body, v = this.vel, inp = G.input, p = this.pos;
    if (this.mode === 'hook') { this._endHook(true); inp.consume('jump'); return; }
    if (this.mode !== 'free' && this.mode !== 'attack') return;
    const [wx, wz, w] = this.wish;
    const redirect = () => { if (w) { const sp = Math.max(Math.hypot(v.x, v.z), 7.6); v.x = wx * sp; v.z = wz * sp; } };
    if (b.grounded || this.coyote > 0) {
      v.y = 10.6; this.jumps = 1; this.coyote = 0; b.grounded = false; this.slideT = 0;
      G.audio.play('jump');
    } else if (this.wall || this.wallGrace > 0) {
      const n = this.wallNrm, t = this.wallTan, sp = Math.max(9.5, this.wallSpeed);
      v.x = t[0] * sp * 0.85 + n[0] * 7.5; v.z = t[1] * sp * 0.85 + n[1] * 7.5; v.y = 11;
      this.wall = false; this.wallGrace = 0; this.wallCd = 0.28; this.jumps = 1; this.climbLeft = 0.5;
      G.audio.play('jump2'); G.fx.spark(p.x - n[0] * 0.3, p.y + 0.3, p.z - n[1] * 0.3, 8, C_WHITE, 5, [n[0], 0.3, n[1]], 0.8, 0.25, 0.025);
    } else if (this.jumps < 2) {
      v.y = 11; redirect(); this.jumps = 2; this.flipT = this.flipDur = 0.42;
      G.audio.play('jump2'); G.fx.ring(p.x, p.y, p.z, 0.2, 1.3, C_WHITE, 0.22, 1.1);
    } else if (G.stored > 0) {
      // every jump past the second is paid for
      G.stored--; v.y = 16; redirect(); this.jumps++; this.flipT = this.flipDur = 0.5;
      G.audio.play('paid', { n: this.jumps - 3 });
      G.fx.ring(p.x, p.y, p.z, 0.3, 2.6, this.hero.color, 0.3, 1.6); G.fx.star(p.x, p.y + 0.2, p.z, 1.0, C_WHITE, 0.1);
      G.fx.spark(p.x, p.y + 0.1, p.z, 22, this.hero.color, 9, [0, -1, 0], 0.7, 0.4, 0.035);
      G.cam.kick(0, -1.6, 0, 3);
    } else return;
    if (this.mode === 'attack') this.mode = 'free';
    inp.consume('jump');
  }

  _slideOrDive() {
    const b = this.body, v = this.vel, p = this.pos;
    if (this.mode !== 'free' && this.mode !== 'attack') return;
    const sp = Math.hypot(v.x, v.z);
    if (b.grounded) {
      if (sp > 4 && this.slideT <= 0 && this.mode === 'free') {
        const s2 = Math.max(sp, 12.5) + 2.5;
        v.x = v.x / sp * s2; v.z = v.z / sp * s2;
        this.slideT = 0.78; this.slideHit.clear();
        G.audio.play('slide');
      }
      return;
    }
    const fl = G.world.floorAt(p.x, p.z, p.y + 0.1);
    if (p.y - fl < 2.6) return;
    this.mode = 'dive'; this.diveFrom = p.y; this.diveT = 0; this.wall = false;
    const a = G.cam.aim(60, true);
    let dx = a.x - p.x, dy = a.y - (p.y + 0.6), dz = a.z - p.z;
    if (!a.hit || dy > -1.5) { dx = Math.sin(G.cam.yaw) * 2.5; dz = Math.cos(G.cam.yaw) * 2.5; dy = -6; }
    let l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    if (dy > -0.5) { dy = -0.5; l = Math.hypot(dx, dz) || 1; dx = dx / l * 0.866; dz = dz / l * 0.866; }
    v.set(dx * 48, dy * 48, dz * 48);
    this.yaw = Math.atan2(dx, dz);
    G.audio.play('dive');
  }

  // ============================================================ movement
  _free(dt) {
    const b = this.body, v = this.vel, inp = G.input;
    const [wx, wz, w] = this.wish;
    let top = inp.held('sprint') && w ? 12.6 : 7.6;
    if (this.mending) top *= 0.5;
    if (this.poseT > 0 && this.parryT > 0) top *= 0.6;
    const sp = Math.hypot(v.x, v.z);
    if (this.slideT > 0) {
      this.slideT -= dt;
      const dr = Math.exp(-0.75 * dt); v.x *= dr; v.z *= dr;
      if (w && sp > 0.1) { let dx = v.x / sp + wx * 1.6 * dt, dz = v.z / sp + wz * 1.6 * dt; const l = Math.hypot(dx, dz); v.x = dx / l * sp; v.z = dz / l * sp; }
      if (sp < 4.5 || !b.grounded) this.slideT = 0;
      if (this.slideT <= 0 && G.world.lowCeiling(b, 1.7)) { this.slideT = 0.08; if (sp < 6) { v.x = v.x / (sp || 1) * 6; v.z = v.z / (sp || 1) * 6; } }   // still under something
      this._slideHits();
    } else if (this.wall) {
      this.wallT += dt;
      const n = this.wallNrm, t = this.wallTan, s2 = Math.max(11, this.wallSpeed);
      v.x = t[0] * s2 - n[0] * 2.5; v.z = t[1] * s2 - n[1] * 2.5;
      v.y = v.y > 0 ? v.y - 11 * dt : Math.max(v.y - 6 * dt, -3.2);
      if (this.wallT > 1.6 || (w && wx * t[0] + wz * t[1] < -0.3)) { this.wall = false; this.wallCd = 0.35; this.wallGrace = 0.16; v.x += n[0] * 3; v.z += n[1] * 3; }
    } else if (b.grounded) {
      const k = 1 - Math.exp(-(w ? 13 : 17) * dt);
      v.x += (wx * top - v.x) * k; v.z += (wz * top - v.z) * k;
    } else if (w) {
      v.x += wx * 36 * dt; v.z += wz * 36 * dt;
      const s1 = Math.hypot(v.x, v.z), cap = Math.max(sp, top);
      if (s1 > cap) { v.x *= cap / s1; v.z *= cap / s1; }
      if (s1 > 24) { v.x *= 24 / s1; v.z *= 24 / s1; }
    } else { const dr = Math.exp(-0.5 * dt); v.x *= dr; v.z *= dr; }
    // facing
    let ty = this.yaw;
    if (this.faceTo) ty = Math.atan2(this.faceTo.x - this.pos.x, this.faceTo.z - this.pos.z);
    else if (this.aimHold > 0) ty = G.cam.yaw;
    else if (this.wall) ty = Math.atan2(this.wallTan[0], this.wallTan[1]);
    else if (this.poseT > 0 && this.faceYaw !== undefined) ty = this.faceYaw;
    else if (sp > 0.6 && (w || this.slideT > 0 || !b.grounded)) ty = Math.atan2(v.x, v.z);
    this.yaw = angDamp(this.yaw, ty, 18, dt);
    if (this.poseT <= 0) this.faceYaw = undefined;
  }

  _slideHits() {
    const p = this.pos, v = this.vel, sp = Math.hypot(v.x, v.z) || 1;
    for (const e of G.enemies) {
      if (e.dead || !e.hostile || this.slideHit.has(e)) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z;
      if (dx * dx + dz * dz < 1.7 && Math.abs(e.pos.y - p.y) < 1.2) {
        this.slideHit.add(e);
        e.damage(1, v.x / sp, v.z / sp, { by: this, kb: 5, up: 7 });
        G.audio.play('hit'); G.cam.kick(0, 0.6, 0, 1.5);
      }
    }
    G.world.blast(p.x + v.x / sp * 0.8, p.y + 0.4, p.z + v.z / sp * 0.8, 0.9, v.x / sp, 0.5, v.z / sp);
  }

  _post(dt, wasG) {
    const b = this.body, v = this.vel, p = this.pos;
    const [wx, wz, w] = this.wish;
    if (b.grounded) {
      if (!wasG) {
        const imp = -this.preVy;
        if (this.mode === 'dive') this._slam();
        else {
          if (imp > 17) { this.landT = 0.2; G.fx.ring(p.x, p.y + 0.03, p.z, 0.3, 1.8, C_WHITE, 0.25, 0.8); G.cam.kick(0, -1.2, 0); }
          else if (imp > 9) this.landT = 0.08;
          if (imp > 4) G.audio.play('land', { hard: clamp(imp / 16, 0.3, 1.3) });
        }
      }
      this.jumps = 0; this.climbLeft = 0.5; this.flipT = 0; this.wall = false; this.coyote = 0.1;
    } else if (wasG && this.mode === 'free' && v.y <= 0.1) { /* walked off: coyote keeps counting down */ }
    // walls
    const n = b.wallN;
    if (this.mode === 'free' && !b.grounded) {
      if (this.wall) { if (!n) { this.wall = false; this.wallGrace = 0.16; } }
      else if (n && this.wallCd <= 0 && w) {
        let tx = -n[1], tz = n[0];
        const d = this.preVx * tx + this.preVz * tz;
        if (d < 0) { tx = -tx; tz = -tz; }
        const along = wx * tx + wz * tz, into = -(wx * n[0] + wz * n[1]);
        if (Math.abs(d) > 4.5 && along > 0.3 && this.slideT <= 0) {
          this.wall = true; this.wallT = 0; this.wallNrm = n; this.wallTan = [tx, tz];
          this.wallSpeed = Math.max(Math.abs(d), this.preSp * 0.92);
          if (v.y < 3.5) v.y = 3.5;
          this.jumps = Math.min(this.jumps, 1); this.flipT = 0;
          this.wallLeft = (-n[0] * tz + n[1] * tx) > 0;
          G.audio.play('wall');
        } else if (into > 0.55 && this.climbLeft > 0) {
          v.y = 9.2; this.climbLeft -= dt; this.wallNrm = n; this.wallTan = [0, 0]; this.wallGrace = 0.12; this.wallSpeed = 0;
        }
      }
    }
    G.cam.rollTo = this.wall ? (this.wallLeft ? 0.11 : -0.11) : 0;
    if (p.y < -30) { p.y = 5; v.set(0, 0, 0); }
  }

  // ============================================================ grapple
  _grapple() {
    if (this.hookCd > 0 || G.flags.noHook || (this.mode !== 'free' && this.mode !== 'attack')) return;
    const p = this.pos, a = G.cam.aim(50, true, 1.0);
    const d0 = Math.hypot(a.x - p.x, a.y - p.y - 1.2, a.z - p.z);
    const hand = this.hero.fig.J.haL;
    if (!a.hit || d0 < 3.2) {
      G.fx.beam(hand, [hand[0] + G.cam.fwd.x * 6, hand[1] + G.cam.fwd.y * 6, hand[2] + G.cam.fwd.z * 6], 0.012, C_WHITE, 0.12);
      this.hookCd = 0.3; G.audio.play('whiff'); return;
    }
    let tx = a.x, ty = a.y, tz = a.z;
    if (!a.enemy) {
      if (a.box && Math.abs(a.ny) < 0.5 && a.box.y1 - a.y < 3.4) { tx = a.x - a.nx * 0.9; tz = a.z - a.nz * 0.9; ty = a.box.y1 + 0.3; }   // over the ledge
      else { tx += a.nx * 0.5; ty += a.ny * 0.2; tz += a.nz * 0.5; }
    }
    this.hook = { x: tx, y: ty, z: tz, ax: a.x, ay: a.y, az: a.z, enemy: a.enemy, t: 0, last: 1e9, stall: 0 };
    this.mode = 'hook'; this.hookCd = 0.85; this.slideT = 0; this.wall = false;
    G.audio.play('hook'); G.fx.star(a.x, a.y, a.z, 0.7, C_WHITE, 0.14);
    G.audio.play('hookhit', { delay: 0.06 });
  }
  _hookUpdate(dt) {
    const h = this.hook, p = this.pos, v = this.vel;
    h.t += dt;
    if (h.enemy) { if (h.enemy.dead) { this._endHook(false); return; } h.x = h.ax = h.enemy.pos.x; h.y = h.enemy.pos.y; h.ay = h.y + 1.1; h.z = h.az = h.enemy.pos.z; }
    const dx = h.x - p.x, dy = h.y - p.y, dz = h.z - p.z, d = Math.hypot(dx, dy, dz) || 1e-3;
    const sp = Math.min(44, 18 + h.t * 120);
    v.set(dx / d * sp, dy / d * sp, dz / d * sp);
    this.yaw = Math.atan2(dx, dz);
    const hand = this.hero.fig.J.haL;
    G.fx.beam(hand, [h.ax, h.ay, h.az], 0.014, C_WHITE, 0.05);
    if (d > h.last - 0.05) h.stall += dt; else h.stall = 0;
    h.last = d;
    if (d < (h.enemy ? 2.2 : 0.9) || h.t > 1.4 || h.stall > 0.12) this._endHook(false);
  }
  _endHook(jumped) {
    const h = this.hook, v = this.vel;
    this.mode = 'free'; this.hook = null;
    v.x *= 0.42; v.z *= 0.42;
    v.y = Math.max(v.y * 0.3, h && h.enemy ? 3 : 7.5) + (jumped ? 4 : 0);
    this.jumps = 1; this.climbLeft = 0.5; this.body.grounded = false;
    if (jumped) { G.audio.play('jump2'); this.flipT = this.flipDur = 0.4; }
    if (h && h.enemy && !jumped && this.hero.id === 'vee' && this.hero.fig.armed) this._veeAttack(h.enemy);
  }

  // ============================================================ dive
  _diveUpdate(dt) {
    this.diveT += dt;
    const v = this.vel; v.y -= 20 * dt;
    if (this.diveT > 2.5) this.mode = 'free';
  }
  _slam() {
    const p = this.pos, drop = Math.max(0, this.diveFrom - p.y);
    const r = clamp(2.8 + drop * 0.3, 3.2, 7.5), power = drop > 10 ? 3 : drop > 5.5 ? 2 : 1;
    this.mode = 'free'; this.vel.set(0, 0, 0); this.landT = 0.26;
    for (const e of G.enemies) {
      if (e.dead || !e.hostile) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d < r && Math.abs(e.pos.y - p.y) < 3) e.damage(power, dx / (d || 1), dz / (d || 1), { by: this, kb: 7, up: 8 });
    }
    G.world.blast(p.x, p.y + 0.5, p.z, r * 0.8, 0, 0.9, 0, 2);
    const col = this.hero.color;
    G.fx.ring(p.x, p.y + 0.05, p.z, 0.4, r, C_WHITE, 0.32, 1.8); G.fx.ring(p.x, p.y + 0.05, p.z, 0.2, r * 0.6, col, 0.42, 1.4);
    G.fx.spark(p.x, p.y + 0.1, p.z, 36, col, 13, [0, 1, 0], 1.2, 0.5, 0.04);
    G.fx.chunk(p.x, p.y + 0.1, p.z, 10, 0.25, [0.03, 0.03, 0.05], 7);
    G.fx.light(p.x, p.y + 1, p.z, [1, 1, 1], 34, 0.16);
    G.cam.kick(0, -3.2, 0, 5); G.cam.shake(0.2);
    G.audio.play('slam');
    if (this.hero.id === 'clyde' && this.hero.fig.armed) { this.aimHold = 0.3; this.recoil = 1; }
  }

  // ============================================================ Vee
  pick(range = 8.5) {
    const p = this.pos, cam = G.cam;
    let ax = Math.sin(cam.yaw), az = Math.cos(cam.yaw);
    if (this.wish[2]) { ax = this.wish[0]; az = this.wish[1]; }
    let best = null, bs = 1e9;
    for (const e of G.enemies) {
      if (e.dead || !e.hostile) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z, dy = e.pos.y - p.y, d = Math.hypot(dx, dz);
      if (d > range || Math.abs(dy) > 7) continue;
      const ang = d > 0.3 ? Math.acos(clamp((dx * ax + dz * az) / d, -1, 1)) : 0;
      if (ang > 1.35 && d > 2.6) continue;
      const s = d * 0.6 + ang * 3.5 + Math.abs(dy) * 0.4 - (e.state === 'stagger' ? 7 : 0);   // the open one first
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }
  blink(x, y, z, col = C_WHITE) {
    const p = this.pos, fig = this.hero.fig;
    const dx = x - p.x, dy = y - p.y, dz = z - p.z, d = Math.hypot(dx, dy, dz);
    if (d < 0.05) return;
    const h = G.world.ray(p.x, p.y + 0.9, p.z, dx / d, dy / d, dz / d, d);
    const k = h ? Math.max(0, (h.t - 0.5) / d) : 1;
    const from = [p.x, p.y + 1, p.z];
    G.fx.ghost(fig, col, 0.2);
    p.set(p.x + dx * k, Math.max(0, p.y + dy * k), p.z + dz * k);
    this.vel.set(0, 0, 0);
    G.fx.beam(from, [p.x, p.y + 1, p.z], 0.06, col, 0.14);
  }
  _veeAttack(force) {
    const idx = this.comboT < 0.55 && this.atkIdx < 2 ? this.atkIdx + 1 : 0;
    this.atkIdx = idx;
    const tgt = force || this.pick(8.5);
    if (tgt) {
      const d = dirTo(this.pos, tgt.pos);
      this.yaw = Math.atan2(d[0], d[1]);
      const want = 1.35 + 0.25 * tgt.fig.scale;
      if (d[2] > want + 0.35 || Math.abs(tgt.pos.y - this.pos.y) > 0.5) this.blink(tgt.pos.x - d[0] * want, tgt.pos.y, tgt.pos.z - d[1] * want);
    } else this.yaw = this.wish[2] ? Math.atan2(this.wish[0], this.wish[1]) : G.cam.yaw;
    this.mode = 'attack'; this.slideT = 0; this.wall = false;
    this.atk = { t: 0, idx, hit: false, tgt, dur: idx === 2 ? 0.36 : 0.25, cancel: idx === 2 ? 0.27 : 0.15 };
    this.pose = VEE_WIND[idx]; this.poseRate = 70; this.poseT = this.atk.dur; this.poseUpper = false;
    this.comboT = 0;
  }
  _attackUpdate(dt) {
    const a = this.atk, v = this.vel;
    a.t += dt; this.comboT = 0;
    const dr = Math.exp(-12 * dt); v.x *= dr; v.z *= dr;
    if (!this.body.grounded && v.y < -1) v.y = -1;
    if (!a.hit && a.t >= 0.045) { a.hit = true; this._veeStrike(a); }
    if (a.t >= a.dur) this.mode = 'free';
  }
  _veeStrike(a) {
    const fig = this.hero.fig, p = this.pos, yaw = this.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw);
    slashFx(fig, yaw, a.idx);
    this.pose = VEE_HIT[a.idx]; this.poseRate = 95;
    const power = a.idx === 2 ? 2 : 1;
    let n = 0, hx = 0, hy = 0, hz = 0;
    for (const e of G.enemies) {
      if (e.dead || !e.hostile) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d > 2.7 + e.fig.scale * 0.5 || Math.abs(e.pos.y - p.y) > 2.2) continue;
      if (d > 0.4 && (dx * fx + dz * fz) / d < 0.1 && e !== a.tgt) continue;
      e.damage(power, d > 0.01 ? dx / d : fx, d > 0.01 ? dz / d : fz, { by: this, kb: a.idx === 2 ? 9 : 3, up: a.idx === 2 ? 5 : 1 });
      hx = e.pos.x; hy = e.pos.y + 1.1 * e.fig.scale; hz = e.pos.z; n++;
    }
    if (a.tgt && a.tgt.dead && !a.tgt.boss) { G.post.flash = Math.max(G.post.flash, 0.16); G.cam.shake(0.08); }   // a riposte
    if (n) {
      G.fx.star(hx, hy, hz, 1.1, C_WHITE, 0.09);
      G.cam.punch([fx, 0, fz], a.idx === 2 ? 3 : 1.8, a.idx === 2 ? 3 : 1.2);
      G.audio.play('hit');
    }
    G.world.blast(p.x + fx * 1.4, p.y + 1, p.z + fz * 1.4, 1.5, fx, 0.4, fz);
    this.vel.x = fx * 4.5; this.vel.z = fz * 4.5;
  }

  // ============================================================ Clyde
  _clydeFire() {
    const p = this.pos, v = this.vel, b = this.body, cam = G.cam;
    this.shotCd = 0.5;
    const a = cam.aim(60, true, 0.9);
    const m = [p.x, p.y + 1.3, p.z];
    let dx = a.x - m[0], dy = a.y - m[1], dz = a.z - m[2]; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
    const from = [m[0] + dx * 0.75, m[1] + dy * 0.75, m[2] + dz * 0.75];
    const hits = blastFx(from, [dx, dy, dz], {});
    for (const [e, c] of hits) {
      const dist = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
      let power = c >= 6 ? 3 : c >= 3 ? 2 : 1; if (dist > 15) power = 1;
      e.damage(power, dx, dz, { by: this, kb: 5 + c * 1.3, up: 2.5 });
    }
    if (hits.size) G.audio.play('hit');
    // the gun throws him
    if (b.grounded && dy < -0.5) { v.y = 12.8; b.grounded = false; this.jumps = Math.max(this.jumps, 1); v.x -= dx * 5; v.z -= dz * 5; }
    else if (b.grounded) { v.x -= dx * 6.5; v.z -= dz * 6.5; }
    else { if (dy < -0.3 && v.y < 0) v.y *= 0.2; v.x -= dx * 12; v.y -= dy * 13; v.z -= dz * 12; }
    cam.punch([-dx, 0.25 - dy * 0.5, -dz], 3.4, 3.5); cam.shake(0.05);
    this.aimHold = 0.75; this.recoil = 1; this.aimPitch = Math.asin(clamp(dy, -1, 1)); this.yaw = Math.atan2(dx, dz);
    this.slideT = 0; this.wall = false;
    G.audio.play('pump', { delay: 0.2 });
  }

  // ============================================================ counter: everything stored, at once
  counter() {
    const fig = this.hero.fig, p = this.pos;
    if (G.stored < 1 || !fig.armed || G.flags.noAttack || (this.mode !== 'free' && this.mode !== 'attack')) return;
    if (this.hero.id === 'vee') {
      const near = G.enemies.filter((e) => !e.dead && e.hostile && Math.hypot(e.pos.x - p.x, e.pos.y - p.y, e.pos.z - p.z) < 24)
        .sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
      if (!near.length) { G.audio.play('whiff'); return; }
      // a head each; the bigger ones cost more. Nearest first, as far as what is stored will go.
      let budget = G.stored; const pool = [], chain = [];
      for (const e of near) { const c = e.boss ? 1 : e.T.cost || 1; if (c <= budget) { pool.push(e); budget -= c; } if (budget <= 0) break; }
      if (!pool.length) { G.audio.play('whiff'); return; }
      const n = pool.length;
      let cx = p.x, cz = p.z;
      while (pool.length) {
        let bi = 0, bd = 1e9;
        pool.forEach((e, i) => { const d = (e.pos.x - cx) ** 2 + (e.pos.z - cz) ** 2; if (d < bd) { bd = d; bi = i; } });
        const e = pool.splice(bi, 1)[0]; chain.push(e); cx = e.pos.x; cz = e.pos.z;
      }
      const boss = chain.find((e) => e.boss);
      const spend = boss ? G.stored : G.stored - budget;
      G.stored -= spend;
      this.ctr = { chain, i: 0, t: 0.05, stage: 0, bossHits: boss ? budget + 1 : 0 };
      this.invuln = Math.max(this.invuln, n * 0.06 + 0.9);
      this.ctrPose = POSE.veeWind1;
    } else {
      this.ctr = { t: 0, stage: 0, n: G.stored };
      G.stored = 0; this.invuln = Math.max(this.invuln, 0.7);
      this.ctrPose = POSE.clydeBrace; this.yaw = G.cam.yaw;
    }
    this.mode = 'counter'; this.slideT = 0; this.wall = false;
    G.audio.play('charge');
  }
  _counterUpdate(dt) {
    const c = this.ctr, v = this.vel, fig = this.hero.fig, p = this.pos;
    c.t += dt;
    if (this.hero.id === 'vee') {
      v.set(0, 0, 0);
      if (c.stage === 0) {
        while (c.t >= 0.055 && c.i < c.chain.length) {
          c.t -= 0.055;
          const e = c.chain[c.i];
          const d = dirTo(p, e.pos);
          this.yaw = Math.atan2(d[0], d[1]);
          this.blink(e.pos.x + d[0] * 1.4, e.pos.y, e.pos.z + d[1] * 1.4, this.hero.color);
          fig.pos.copy(p); fig.yaw = this.yaw;
          slashFx(fig, this.yaw + Math.PI, c.i % 3);
          e.fig.flash = 2; e.stun = 1.2;
          G.fx.star(e.pos.x, e.pos.y + 1.2, e.pos.z, 0.7, C_WHITE, 0.2);
          this.ctrPose = VEE_HIT[c.i % 3];
          c.i++;
        }
        if (c.i >= c.chain.length && c.t >= 0.05) { c.stage = 1; c.t = 0; this.ctrPose = POSE.veeThrough; }
      } else if (c.stage === 1) {
        if (c.t >= 0.2) {
          for (const e of c.chain) {
            const d = dirTo(p, e.pos);
            if (e.boss) e.damage(c.bossHits * 2, -d[0], -d[1], { by: this, kb: 8, up: 3, heavy: true });
            else e.damage(99, rand(-1, 1), rand(-1, 1), { by: this, lethal: true });
          }
          G.post.flash = 0.5; G.cam.shake(0.22); G.cam.kick(0, 1.2, 0, 6);
          G.audio.play('counter'); G.audio.play('head');
          this.ctrPose = POSE.veeSheath; c.stage = 2; c.t = 0;
        }
      } else if (c.t >= 0.3) { this.mode = 'free'; this.comboT = 9; }
      return;
    }
    // Clyde: both barrels
    if (c.stage === 0) {
      const dr = Math.exp(-14 * dt); v.x *= dr; v.z *= dr;
      this.yaw = G.cam.yaw;
      if (c.t >= 0.17) {
        const cam = G.cam, a = [cam.fwd.x, cam.fwd.y, cam.fwd.z], N = c.n;
        const from = [p.x + a[0] * 0.8, p.y + 1.25 + a[1] * 0.8, p.z + a[2] * 0.8];
        const range = 9 + N * 1.3, cosHalf = Math.cos(0.42 + N * 0.03);
        const inCone = [];
        for (const e of G.enemies) {
          if (e.dead || !e.hostile) continue;
          const dx = e.pos.x - p.x, dy = e.pos.y - p.y, dz = e.pos.z - p.z, d = Math.hypot(dx, dy, dz);
          if (d > range) continue;
          if (d > 1.5 && (dx * a[0] + dy * a[1] + dz * a[2]) / d < cosHalf) continue;
          inCone.push([d, e]);
        }
        inCone.sort((x, y) => x[0] - y[0]);
        let budget = N;
        inCone.forEach(([d, e]) => {
          const c = e.T.cost || 1;
          if (e.boss) e.damage(N * 2, a[0], a[2], { by: this, kb: 14, up: 5, heavy: true });
          else if (c <= budget) { budget -= c; e.damage(99, a[0], a[2], { by: this, lethal: true, kb: 16, up: 6 }); }
          else e.damage(3, a[0], a[2], { by: this, kb: 13, up: 5 });
        });
        blastFx(from, a, { pellets: 28, spread: 0.3, big: true, noEnemies: true, range });
        G.fx.ring(from[0], from[1], from[2], 0.3, 3 + N * 0.4, C_CLYDE, 0.25, 2, false);
        G.world.blast(from[0] + a[0] * 2.5, from[1] + a[1] * 2.5, from[2] + a[2] * 2.5, 3.2, a[0], 0.4, a[2], 3);
        G.world.blast(from[0] + a[0] * 6.5, from[1] + a[1] * 6.5, from[2] + a[2] * 6.5, 3.6, a[0], 0.4, a[2], 3);
        G.post.flash = 0.45; G.cam.shake(0.3); G.cam.punch([-a[0], 0.3, -a[2]], 6, 8);
        G.audio.play('counter');
        v.set(-a[0] * (11 + N * 0.8), 6.5, -a[2] * (11 + N * 0.8)); this.body.grounded = false;
        this.ctrPose = POSE.clydeBlown; c.stage = 1; c.t = 0;
      }
    } else if (c.t >= 0.42) this.mode = 'free';
  }

  // ============================================================ trading places
  swap() {
    const o = G.partner;
    if (!o || !o.present || this.swapCd > 0 || this.dead || this.mode === 'counter' || this.mode === 'held' || G.flags.noSwap) return;
    this.swapCd = 0.45; this.swapT = 0.15;
    this.swapA.copy(this.pos); this.swapB.copy(o.pos);
    const a = [this.pos.x, this.pos.y + 1, this.pos.z], b = [o.pos.x, o.pos.y + 1, o.pos.z];
    G.fx.ghost(this.hero.fig, this.hero.color, 0.25); G.fx.ghost(o.hero.fig, o.hero.color, 0.25);
    G.fx.beam(a, b, 0.09, C_WHITE, 0.2); G.fx.beam(b, a, 0.2, this.hero.color, 0.16);
    G.fx.star(a[0], a[1], a[2], 1.2, C_WHITE, 0.12); G.fx.star(b[0], b[1], b[2], 1.2, C_WHITE, 0.12);
    G.audio.play('swap'); G.cam.kick(0, 0, 0, 5);
    if (o.hero.lost || o.hero.headless) {
      // no one to switch to: the body still trades places with her
      const t = this.pos.clone(); this.pos.copy(o.pos); o.pos.copy(t);
      this.vel.set(0, 0, 0); o.vel.set(0, 0, 0);
      this.swapT = 0; this.invuln = Math.max(this.invuln, 0.3);
      if (!G.flags.saidNoOne) { G.flags.saidNoOne = true; G.hud.say('SUIT', 'no one to switch to.', 'sys'); }
      return;
    }
    const h = this.hero; this.hero = o.hero; o.hero = h;
    this.mode = 'free'; this.atk = null; this.poseT = 0; this.aimHold = 0; this.read.clear();
    this.invuln = Math.max(this.invuln, 0.3);
    o.onSwap();
  }

  // ============================================================ defence
  // Called by anything that lands a blow. true = caught, false = it lands, 'void' = passes harmlessly.
  tryParry(src, bid) {
    if (this.dead) return 'void';
    if (this.invuln > 0 || this.mode === 'counter' || this.swapT > 0 || this.mode === 'held') return this.read.has(bid) || this.parryT > 0 ? this._caught(src, bid) : 'void';
    if (this.read.has(bid) || this.parryT > 0) return this._caught(src, bid);
    return false;
  }
  _caught(src, bid) {
    // reading the first blow carries you through the rest of that barrage
    this.read.add(bid); if (this.read.size > 24) this.read.delete(this.read.values().next().value);
    this.parryT = Math.max(this.parryT, 0.12); this.parryCd = 0; this.parryMiss = false; this.lockAtk = 0;
    store(1);
    this.stats.parries++;
    const n = this.chain; this.chain++; this.chainT = 1.6;
    this.parryIdx++;
    if (this.mode !== 'counter') {
      this.pose = this.hero.parryPose(this.parryIdx); this.poseT = 0.17; this.poseRate = 95; this.poseUpper = Math.hypot(this.vel.x, this.vel.z) > 3;
      if (src.pos && this.mode !== 'dive' && this.mode !== 'hook') { this.faceYaw = Math.atan2(src.pos.x - this.pos.x, src.pos.z - this.pos.z); if (this.mode === 'free') this.yaw = this.faceYaw; }
    }
    parryMoment(this, src, n, true, !!src.friendly);
    return true;
  }
  hurt(src, dx, dz) {
    if (this.invuln > 0 || this.dead || this.mode === 'counter' || G.flags.god) return false;
    const p = this.pos, v = this.vel;
    const ok = this.hero.lose(dx, dz);
    G.fx.spark(p.x, p.y + 1.1, p.z, 16, C_WHITE, 8, [dx, 0.5, dz], 1, 0.4, 0.03);
    G.post.aberr = 1.2; G.hud.hurt(1); G.cam.shake(0.2); G.cam.punch([dx, 0, dz], 3); G.audio.play('hurt');
    this.chain = 0;
    if (!ok) { this.die(dx, dz); return true; }
    this.invuln = 0.85; this.hurtT = 0.28;
    v.x += dx * 7; v.z += dz * 7; v.y = Math.max(v.y, 3.2); this.body.grounded = false;
    if (this.mode !== 'free') this.mode = 'free';
    this.wall = false; this.slideT = 0; this.poseT = 0;
    return true;
  }
  die(dx, dz) {
    const fig = this.hero.fig;
    this.dead = true; this.mode = 'dead';
    behead(fig, dx, dz); collapse(fig, dx, dz);
    G.audio.play('head'); G.audio.play('flat', { delay: 0.3 });
    G.post.aberr = 2;
    if (G.story) G.story.onDeath();
  }

  // ============================================================ pose
  _animate(dt) {
    const hero = this.hero, fig = hero.fig, b = this.body, v = this.vel;
    if (this.dead) { fig.update(dt); return; }
    const sp = Math.hypot(v.x, v.z);
    const k = clamp((sp - 7) / 5, 0, 1), amt = clamp(sp / 3, 0, 1);
    const ph0 = this.phase;
    this.phase += dt * sp * (Math.PI * 2) / lerp(4.4, 6.2, k);
    if (b.grounded && sp > 2.5 && this.slideT <= 0 && Math.floor(this.phase / Math.PI) !== Math.floor(ph0 / Math.PI)) G.audio.play('step', { vol: 0.5 + k * 0.6 });
    const ang = sp > 0.6 ? wrapPi(Math.atan2(v.x, v.z) - this.yaw) : 0;
    loco(this.base, this.phase, amt, k, hero.id, ang);
    const idle = fig.armed && G.flags.combat ? hero.guard : hero.calm;
    mixPose(this.base, idle, this.base, amt);
    let over = null, upper = false, rate = 22;
    if (this.force) { over = this.force.pose; rate = this.force.rate || 14; upper = !!this.force.upper; }
    else if (this.mode === 'dive') { over = POSE.dive; rate = 30; }
    else if (this.mode === 'hook') { over = POSE.hook; rate = 30; }
    else if (this.mode === 'counter') { over = this.ctrPose; rate = 85; }
    else if (this.mode === 'attack' || this.poseT > 0) { over = this.pose; rate = this.poseRate; upper = this.poseUpper && b.grounded; }
    else if (this.hurtT > 0) { over = POSE.hurt; rate = 50; }
    else if (this.slideT > 0) { over = POSE.slide; rate = 26; }
    else if (!b.grounded) {
      if (this.wall) {
        loco(this.tmp, this.phase * 1.2, 1, 1, hero.id, 0);
        const wp = this.wallLeft ? POSE.wallL : POSE.wallR;
        layer(this.tmp, this.tmp, wp, 1, true); this.tmp[36] = wp[36];
        this.phase += dt * 9;
        over = this.tmp; rate = 24;
      } else if (this.flipT > 0) { over = POSE.tuck; rate = 30; }
      else if (hero.id === 'clyde' && this.aimHold > 0 && fig.armed) { aimPose(this.tmp, this.aimPitch, this.recoil); this.tmp[14 + 1] = 0.3; this.tmp[17 + 1] = 0.45; over = this.tmp; rate = 40; }
      else { over = v.y > 0.5 ? POSE.jump : POSE.fall; rate = 14; }
    }
    else if (this.landT > 0) { over = POSE.land; rate = 40; }
    else if (this.mending) { over = POSE.mend; upper = true; rate = 14; }
    else if (hero.id === 'clyde' && this.aimHold > 0 && fig.armed) { aimPose(this.tmp, this.aimPitch, this.recoil); over = this.tmp; upper = sp > 1.5; rate = 40; }
    fig.spin = this.flipT > 0 ? (1 - this.flipT / this.flipDur) * Math.PI * 2 : 0;
    if (over) layer(fig.tgt, this.base, over, 1, upper); else fig.tgt.set(this.base);
    fig.rate = over ? rate : 20;
    // where the body is drawn
    if (this.swapT > 0) {
      const t = 1 - this.swapT / 0.15, e = t * t * (3 - 2 * t);
      const px = fig.pos.x, py = fig.pos.y, pz = fig.pos.z;
      fig.pos.lerpVectors(this.swapB, this.pos, e);
      G.fx.beam([px, py + 1, pz], [fig.pos.x, fig.pos.y + 1, fig.pos.z], 0.16, hero.color, 0.16);
      G.fx.ghost(fig, hero.color, 0.14);
    } else fig.pos.copy(this.pos);
    fig.yaw = this.yaw;
    fig.update(dt);
  }
}
