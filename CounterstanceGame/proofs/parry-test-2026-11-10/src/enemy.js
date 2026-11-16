import * as THREE from 'three';
import { G } from './g.js';
import { clamp, lerp, rand, pick, angDamp } from './util.js';
import { Figure, EYE_WHITE, EYE_BLUE } from './figure.js';
import { POSE, P, loco, layer, mixPose } from './poses.js';
import { dirTo, sever, behead, collapse, smearFor, blastFx, C_BLUE, C_WHITE, C_CLYDE } from './combat.js';

let BID = 1;
const ORDER = ['aL', 'lL', 'aR', 'lR'];
const WIND = { R: POSE.windR, L: POSE.windL, D: POSE.windUp, H: POSE.stagger, B: POSE.aimArm, S: POSE.clydeGuard, J: POSE.clydeBrace };
const HIT = { R: POSE.hitR, L: POSE.hitL, D: POSE.hitDown, H: POSE.lunge, B: POSE.aimArm, S: POSE.clydeFire, J: POSE.land };
const ARCS = { R: 'hookR', L: 'hookL', D: 'down' };

export const TYPES = {
  // someone you fitted a cheap arm for
  turned: { build: 'person', tough: 1.5, speed: 5.4, reach: 1.75, wind: 0.5, gap: 0.36, cool: [1.0, 2.3], combos: [['R'], ['R', 'L'], ['L', 'R']] },
  blade: { build: 'person', weapon: 'armblade', tough: 2, cost: 2, speed: 6.8, reach: 2.2, wind: 0.5, gap: 0.25, cool: [0.9, 1.9], combos: [['R', 'L', 'R'], ['L', 'R', 'L', 'D']] },
  gunner: { build: 'person', tough: 1.5, speed: 4.6, reach: 24, keep: 12, wind: 0.6, gap: 0.3, cool: [1.6, 2.8], combos: [['B', 'B', 'B']], ranged: true },
  brute: { build: 'brute', tough: 4, cost: 4, speed: 4.1, reach: 2.7, wind: 0.5, gap: 0.46, cool: [1.3, 2.3], combos: [['D', 'R', 'L', 'D'], ['R', 'L', 'R', 'L', 'D']], heavy: true },
  clyde: { build: 'clyde', weapon: 'gun', hp: 230, speed: 7.5, reach: 2.3, wind: 0.5, gap: 0.3, cool: [0.7, 1.3], boss: true, holds: [0.66, 0.33], style: 'clyde' },
  priest: { build: 'priest', weapon: 'staff', coat: true, collar: true, hp: 290, speed: 4.2, reach: 2.9, wind: 0.5, gap: 0.27, cool: [0.8, 1.4], boss: true, style: 'priest', white: true },
};

export class Enemy {
  constructor(type, x, y, z, o = {}) {
    const T = this.T = TYPES[type]; this.type = type;
    this.fig = new Figure({ build: T.build, weapon: T.weapon, coat: T.coat, collar: T.collar });
    if (!T.boss) this.fig.scale *= rand(0.94, 1.07);
    this.pos = new THREE.Vector3(x, y, z); this.vel = new THREE.Vector3();
    const s = this.fig.scale;
    this.body = { pos: this.pos, vel: this.vel, r: 0.3 * s, h: 1.7 * s, grounded: true, mantle: 0.9 };
    this.yaw = o.yaw || 0;
    this.hp = this.maxHp = T.hp || 1; this.wear = 0; this.mendT = 0;
    this.hostile = false; this.dead = false; this.boss = !!T.boss;
    this.state = 'civil'; this.civ = o.civ || { kind: 'stand' };
    this.side = o.side || 0; this.target_ = null; this.target = null;
    this.t = 0; this.stateDur = 0; this.cool = rand(0.2, 1.6); this.bar = null; this.stun = 0; this.sinceHit = 9;
    this.phase = rand(0, 6); this.base = P(); this.over = null; this.overT = 0; this.overRate = 30;
    this.ring = rand(0, 6.28); this.ringR = rand(3.0, 4.8); this.ringDir = Math.random() < 0.5 ? 1 : -1;
    this.stuck = 0; this.leapCd = rand(1, 3); this.turnT = -1; this.tumble = false; this.held = 0; this.final = false; this.holdIdx = 0; this.callCd = 6;
    this.eyeHost = T.white ? EYE_WHITE : EYE_BLUE;
    this.fig.pos.copy(this.pos); this.fig.yaw = this.yaw;
    this.fig.snap(this.civ.pose || POSE.casual);
  }
  // ---- turning ----
  freeze() { if (this.state === 'civil') { this.state = 'frozen'; this.fig.rate = 0; this.vel.set(0, 0, 0); } }
  turn(delay = 0, hostile = true) { this.turnT = delay; this.wakeAfter = hostile; if (this.state === 'civil') this.freeze(); }
  wake() {
    if (this.dead || this.hostile) return;
    this.hostile = true; this.state = 'chase'; this.fig.eyeTo = this.eyeHost; this.fig.armed = true; this.cool = rand(0.2, 1.4);
  }
  _target() {
    const pl = G.player, pa = G.partner;
    if (this.target_ && !this.target_.dead && (this.target_ === pl || pa.present)) return this.target_;
    if (this.side === 1 && pa.present) return pa;
    return pl;
  }

  // ---- taking it ----
  damage(power, dx, dz, o = {}) {
    if (this.dead || !this.hostile) return;
    const fig = this.fig, p = this.pos;
    this.sinceHit = 0; fig.flash = 1;
    if (this.boss) return this._bossDamage(power, dx, dz, o);
    // Only the head is final, and it has to be earned: a counter, or a strike on someone whose
    // whole barrage you have just read. Anything else only takes limbs, and limbs mend.
    if (o.lethal || this.state === 'stagger') return this.kill(dx, dz, o);
    this.wear += power;
    let cut = 0;
    while (this.wear >= this.T.tough) {
      const k = ORDER.find((q) => fig.parts[q]);
      if (!k) { this.wear = 0; break; }
      this.wear -= this.T.tough; sever(fig, k, dx, dz, 8 + (o.kb || 0) * 0.4, this.eyeHost); cut++;
    }
    G.audio.play(cut ? 'sever' : 'hit', { at: [p.x, p.y + 1, p.z] });
    if (!cut) G.fx.spark(p.x, p.y + 1.1, p.z, 6, this.eyeHost, 6, [dx, 0.5, dz], 1, 0.3, 0.025);
    const kb = o.kb || 3, big = o.heavy || power >= 3 || (power >= 2 && !this.T.heavy);
    if (this.state === 'attack' && !(o.heavy || power >= 3)) {
      // mid-barrage they do not flinch. Parry it, or get out of the way.
      this.vel.x += dx * kb * 0.2; this.vel.z += dz * kb * 0.2;
    } else if (big) {
      this.vel.x += dx * kb; this.vel.z += dz * kb;
      if (o.up) { this.vel.y = Math.max(this.vel.y, o.up); this.body.grounded = false; }
      if (this.state === 'attack') { this.bar = null; this.cool = rand(0.5, 1.2); }
      this.state = 'knock'; this.t = 0; this.stateDur = 0.34 + (o.up > 3 ? 0.3 : 0); this.tumble = o.up > 4;
      this.over = POSE.hurt; this.overT = this.stateDur; this.overRate = 60;
    } else {
      // an ordinary cut: they rock, and keep coming
      this.vel.x += dx * kb * 0.6; this.vel.z += dz * kb * 0.6;
      if (this.state === 'chase') { this.over = POSE.hurt; this.overT = 0.14; this.overRate = 60; }
    }
    if (o.by === G.player || o.by === G.partner) this.target_ = o.by;
  }
  // a bolt sent back: the first one opens them, the next one finishes it
  reflected(dx, dz, by) {
    if (this.dead || !this.hostile) return;
    if (this.boss) return this.damage(2, dx, dz, { by, kb: 4 });
    if (this.state === 'stagger') return this.kill(dx, dz, { by });
    this.bar = null; this.state = 'stagger'; this.t = 0; this.stateDur = 2.4; this.cool = rand(1, 2); this.fig.flash = 1.5;
    G.fx.ring(this.pos.x, this.pos.y + 0.05, this.pos.z, 0.3, 1.7, C_WHITE, 0.4, 1.2);
    if (by === G.player || by === G.partner) this.target_ = by;
  }
  kill(dx, dz, o = {}) {
    if (this.dead) return;
    const p = this.pos;
    this.dead = true; this.hostile = false; this.bar = null;
    behead(this.fig, dx, dz, 6 + (o.kb || 0) * 0.4); collapse(this.fig, dx, dz, 2 + (o.kb || 0) * 0.35);
    G.audio.play('head', { at: [p.x, p.y + 1, p.z], vol: 0.8 });
    if (this.onDeath) this.onDeath(this);
  }
  _bossDamage(power, dx, dz, o) {
    if (this.final) return;
    const fig = this.fig, p = this.pos;
    const before = this.hp / this.maxHp;
    this.hp -= power * (o.heavy ? 1 : this.state === 'stagger' || this.state === 'held' ? 1 : 0.5);   // strikes count for most when he is open
    G.audio.play('sever', { at: [p.x, p.y + 1, p.z] });
    G.fx.spark(p.x, p.y + 1.2, p.z, 10 + power * 3, this.eyeHost, 8, [dx, 0.5, dz], 1, 0.4, 0.03);
    const fr = Math.max(0, this.hp / this.maxHp);
    const gone = fr < 0.2 ? 4 : fr < 0.45 ? 3 : fr < 0.7 ? 2 : fr < 0.88 ? 1 : 0;
    let have = 4 - fig.limbsLeft();
    while (have < gone) { const k = ['aL', 'lL', 'lR', 'aR'].find((q) => fig.parts[q]); if (!k) break; sever(fig, k, dx, dz, 9, this.eyeHost); fig.hollow[k] = true; fig.fil = this.eyeHost; have++; }
    if (this.hp <= 0) {
      this.hp = 0; this.bar = null;
      if (this.onDown) this.onDown(this); else this.kill(dx, dz, o);
      return;
    }
    const holds = this.T.holds;
    if (holds && this.holdIdx < holds.length && fr <= holds[this.holdIdx] && before > holds[this.holdIdx]) {
      this.holdIdx++; this.bar = null; this.state = 'held'; this.t = 0; this.stateDur = 3.2; this.vel.set(0, 0, 0);
      if (this.onHold) this.onHold(this.holdIdx);
      return;
    }
    if (o.heavy && this.state !== 'held' && this.state !== 'stagger') {
      this.vel.x += dx * (o.kb || 4); this.vel.z += dz * (o.kb || 4);
      this.bar = null; this.state = 'knock'; this.t = 0; this.stateDur = 0.5; this.over = POSE.stagger; this.overT = 0.5; this.overRate = 60; this.cool = rand(0.5, 0.9);
    }
  }
  blinkTo(x, z) {
    const p = this.pos, from = [p.x, p.y + 1, p.z], fl = G.world.floorAt(x, z, p.y + 3);
    G.fx.ghost(this.fig, this.eyeHost, 0.25);
    p.set(x, fl, z); this.vel.set(0, 0, 0);
    G.fx.beam(from, [x, fl + 1, z], 0.05, this.eyeHost, 0.18);
  }

  // ---- giving it ----
  _hand(kind) { const J = this.fig.J; return kind === 'L' ? J.haL : kind === 'D' ? J.head : this.fig.armed && this.fig.weapon ? this.fig.wB : J.haR; }
  startBarrage(kinds, wind) {
    const T = this.T, fig = this.fig, pr = fig.parts;
    if (!this.boss) {
      if (T.ranged && !pr.aR) kinds = ['H'];
      else if (!T.ranged) {
        if ((!pr.aL && !pr.aR) || (!pr.lL && !pr.lR)) kinds = ['H'];
        else kinds = kinds.map((k) => (k === 'R' && !pr.aR ? 'L' : k === 'L' && !pr.aL ? 'R' : k === 'D' && !(pr.aL && pr.aR) ? (pr.aR ? 'R' : 'L') : k));
      }
    }
    this.bar = { id: BID++, kinds, i: 0, t: wind || T.wind, parried: 0, tried: 0, landed: 0 };
    this.state = 'attack'; this.t = 0;
    // the tell: always the same beat before the first blow
    // (a shot gives its flash as it leaves the hand; a leap as it turns to come down)
    if (kinds[0] !== 'B' && kinds[0] !== 'J') {
      const w = this._hand(kinds[0]);
      G.fx.star(w[0], w[1], w[2], this.boss ? 1.3 : 0.9, this.T.white ? C_WHITE : C_BLUE, 0.22);
      G.audio.play('tele', { at: [w[0], w[1], w[2]] });
      fig.flash = 1.2;
    }
    this.over = WIND[kinds[0]]; this.overT = 9; this.overRate = 11;
  }
  _strike(kind) {
    const tg = this.target, fig = this.fig, T = this.T, p = this.pos, bar = this.bar, v = this.vel;
    let d = dirTo(p, tg.pos);
    this.yaw = Math.atan2(d[0], d[1]);
    const reach = kind === 'H' ? 1.7 : T.reach;
    if (kind === 'B') {
      if (!fig.parts.aR && !this.boss) return;
      const h = fig.J.haR, tx = tg.pos.x, ty = tg.pos.y + 1.15, tz = tg.pos.z;
      let dx = tx - h[0], dy = ty - h[1], dz = tz - h[2]; const l = Math.hypot(dx, dy, dz) || 1;
      const sp = clamp(l / 0.45, 18, 44);            // however far, it arrives about half a second after its flash
      G.shots.push({ x: h[0], y: h[1], z: h[2], vx: dx / l * sp, vy: dy / l * sp, vz: dz / l * sp, src: this, bid: bar.id, life: 3, back: false, col: T.white ? C_WHITE : C_BLUE });
      G.fx.star(h[0], h[1], h[2], 0.95, T.white ? C_WHITE : C_BLUE, 0.2); fig.flash = 1.2;
      if (bar.i === 0) G.audio.play('tele', { at: [h[0], h[1], h[2]] });
      G.audio.play('bolt', { at: [h[0], h[1], h[2]] });
      this.over = POSE.aimArm; this.overT = 0.2; this.overRate = 60;
      return;
    }
    if (kind === 'S') {
      // shotgun: one blast is one blow
      const from = [fig.wB[0], fig.wB[1], fig.wB[2]];
      let dx = tg.pos.x - from[0], dy = tg.pos.y + 1.1 - from[1], dz = tg.pos.z - from[2]; const l = Math.hypot(dx, dy, dz) || 1;
      blastFx(from, [dx / l, dy / l, dz / l], { noEnemies: true, pellets: 8, range: l });
      this.over = POSE.clydeFire; this.overT = 0.25; this.overRate = 90;
      v.x -= d[0] * 8; v.z -= d[1] * 8;
      const los = !G.world.ray(from[0], from[1], from[2], dx / l, dy / l, dz / l, l - 0.6);
      if (l < 30 && los) { bar.tried++; const r = tg.tryParry(this, bar.id); if (r === true) bar.parried++; else if (r === false) { tg.hurt(this, d[0], d[1]); bar.landed++; } }
      return;
    }
    if (kind === 'J') {
      G.fx.ring(p.x, p.y + 0.05, p.z, 0.4, 4.2, C_BLUE, 0.3, 1.8); G.fx.spark(p.x, p.y + 0.1, p.z, 30, C_BLUE, 12, [0, 1, 0], 1.2, 0.5, 0.04);
      G.world.blast(p.x, p.y + 0.5, p.z, 3.4, 0, 0.9, 0, 2);
      G.audio.play('slam', { at: [p.x, p.y, p.z] }); G.cam.shake(0.14);
      this.over = POSE.land; this.overT = 0.3; this.overRate = 60;
      if (d[2] < 3.6 && Math.abs(tg.pos.y - p.y) < 2) { bar.tried++; const r = tg.tryParry(this, bar.id); if (r === true) bar.parried++; else if (r === false) { tg.hurt(this, d[0], d[1]); bar.landed++; } }
      return;
    }
    const pr = fig.parts;
    if (!this.boss && ((kind === 'R' && !pr.aR) || (kind === 'L' && !pr.aL) || (kind === 'D' && !pr.aL && !pr.aR))) {
      // thrown with an arm that is no longer there
      this.over = HIT[kind]; this.overT = 0.12; this.overRate = 60; G.audio.play('whiff', { at: [p.x, p.y + 1, p.z], vol: 0.5 });
      return;
    }
    // close the last step so a blow that was read still lands where it was aimed
    if (d[2] > reach * 0.85) {
      const step = Math.min(d[2] - reach * 0.7, this.boss ? 2.4 : 1.5);
      const h = G.world.ray(p.x, p.y + 0.9, p.z, d[0], 0, d[1], step + 0.4);
      const s2 = h ? Math.max(0, h.t - 0.5) : step;
      p.x += d[0] * s2; p.z += d[1] * s2;
      d = dirTo(p, tg.pos);
    }
    fig.pos.copy(p); fig.yaw = this.yaw;
    this.over = HIT[kind]; this.overT = Math.min(0.2, T.gap * 0.5); this.overRate = 95;
    const col = this.T.white ? C_WHITE : C_BLUE;
    if (ARCS[kind]) smearFor(fig, this.yaw, ARCS[kind], col, 0.11, this.T.weapon === 'staff' ? 2.2 : this.T.weapon ? 1.5 : 1, 1.3);
    G.audio.play('whiff', { at: [p.x, p.y + 1, p.z] });
    if (d[2] <= reach + 0.5 && Math.abs(tg.pos.y - p.y) < 1.9) {
      bar.tried++;
      const r = tg.tryParry(this, bar.id);
      if (r === true) { bar.parried++; v.x -= d[0] * 2.2; v.z -= d[1] * 2.2; }
      else if (r === false) { tg.hurt(this, d[0], d[1]); bar.landed++; G.audio.play('hit', { at: [p.x, p.y + 1, p.z] }); }
    }
    if (T.heavy && kind === 'D') { G.world.blast(p.x + d[0] * 1.6, p.y + 0.5, p.z + d[1] * 1.6, 1.9, d[0], 0.5, d[1], 2); G.fx.ring(p.x + d[0] * 1.6, p.y + 0.04, p.z + d[1] * 1.6, 0.3, 2.2, C_BLUE, 0.25, 1); }
  }

  // ---- frame ----
  update(dt) {
    if (this.dead) return;
    const fig = this.fig, b = this.body, v = this.vel, p = this.pos, T = this.T;
    this.t += dt; this.sinceHit += dt;
    if (this.stun > 0) this.stun -= dt;
    if (this.overT > 0) this.overT -= dt;
    if (this.turnT >= 0) {
      this.turnT -= dt;
      if (this.turnT < 0) {
        fig.eyeTo = this.eyeHost; fig.flash = 0.6;
        G.audio.play('tick', { at: [p.x, p.y + 1.6, p.z], vol: 0.6 });
        if (this.wakeAfter) { this.wakeT = rand(0.9, 1.5); } else this.state = 'watch';
        fig.rate = 6; fig.set(POSE.slack, 5);
      }
    }
    if (this.wakeT > 0) { this.wakeT -= dt; if (this.wakeT <= 0) this.wake(); }
    if (!this.hostile) { this._civil(dt); return; }

    const tg = this.target = this._target();
    const d = dirTo(p, tg.pos), dist = d[2], dy = tg.pos.y - p.y;
    const legs = (fig.parts.lL || fig.hollow.lL ? 1 : 0) + (fig.parts.lR || fig.hollow.lR ? 1 : 0);
    const helpless = !this.boss && fig.limbsLeft() === 0;
    const speed = helpless ? 0 : T.speed * (legs === 2 ? 1 : legs === 1 ? 0.62 : 0.32);
    let gx = p.x, gz = p.z, mv = 0, faceYaw = Math.atan2(d[0], d[1]);

    if (this.state === 'chase') {
      this.cool -= dt; this.leapCd -= dt;
      if (this.stun > 0) { /* marked by a counter: stands and waits for it */ }
      else if (this.boss) { const g = this.type === 'clyde' ? this._clydeBrain(dt, d, dist) : this._priestBrain(dt, d, dist); if (g) { gx = g[0]; gz = g[1]; mv = g[2]; } }
      else {
        let n = 0; for (const e of G.enemies) if (e.state === 'attack' && e.target === tg && !!e.T.ranged === !!T.ranged) n++;
        const free = this.cool <= 0 && !helpless && n < (T.ranged ? 1 : (G.flags.maxAtk || 2));
        if (T.ranged && fig.parts.aR) {
          if (dist > T.keep + 3) { gx = tg.pos.x; gz = tg.pos.z; mv = speed; }
          else if (dist < T.keep - 4) { gx = p.x - d[0] * 5; gz = p.z - d[1] * 5; mv = speed; }
          else { gx = p.x - d[1] * 4 * this.ringDir; gz = p.z + d[0] * 4 * this.ringDir; mv = speed * 0.5; }
          if (free && dist < T.reach && !G.world.ray(p.x, p.y + 1.3, p.z, d[0], (dy) / (dist || 1), d[1], dist - 0.8)) this.startBarrage(pick(T.combos).slice());
        } else if (free || dist > 7) {
          gx = tg.pos.x; gz = tg.pos.z; mv = dist > T.reach * 0.75 ? speed : 0;
          if (free && dist <= T.reach + 0.2 && Math.abs(dy) < 1.7) this.startBarrage(pick(T.ranged ? [['H']] : T.combos).slice());
        } else {
          this.ring += dt * 0.45 * this.ringDir;
          gx = tg.pos.x + Math.cos(this.ring) * this.ringR; gz = tg.pos.z + Math.sin(this.ring) * this.ringR; mv = speed * 0.7;
        }
        if (b.grounded && this.leapCd <= 0 && legs > 0 && (dy > 2.3 || this.stuck > 0.5) && dist < 40) this._leap(tg);
        // mending: only the head is final
        if (fig.limbsLeft() < 4) { this.mendT += dt; if (this.mendT > (this.sinceHit > 2.2 ? 1.0 : 2.6)) { this.mendT = 0; this._regrow(); } }
      }
    } else if (this.state === 'attack') {
      const bar = this.bar, kind = bar.kinds[bar.i];
      if (kind === 'J' && bar.jump) {
        // Clyde's leap: up on the recoil, down on the player
        if (bar.jump === 1 && v.y < 2) {
          bar.jump = 2; const tx = tg.pos.x - p.x, ty = tg.pos.y - p.y, tz = tg.pos.z - p.z, l = Math.hypot(tx, ty, tz) || 1;
          const ds = clamp(l / 0.45, 12, 34);          // comes down half a second after the flash, like everything else
          v.set(tx / l * ds, Math.min(-6, ty / l * ds), tz / l * ds);
          G.fx.star(p.x, p.y + 1, p.z, 1.4, C_BLUE, 0.22); this.fig.flash = 1.2;
          G.audio.play('tele', { at: [p.x, p.y, p.z] }); G.audio.play('dive', { at: [p.x, p.y, p.z] });
          this.over = POSE.dive; this.overT = 2; this.overRate = 40;
        } else if (bar.jump === 2 && b.grounded) { this._strike('J'); this._endBarrage(); }
        else if (this.t > 3) this._endBarrage();
      } else {
        bar.t -= dt;
        if (!T.ranged && kind !== 'S' && kind !== 'B') { gx = tg.pos.x; gz = tg.pos.z; mv = dist > T.reach * 0.8 ? speed * 0.9 : 0; }
        if (bar.t <= 0) {
          this._strike(kind); bar.i++;
          if (this.bar && bar.i < bar.kinds.length) {
            bar.t = (bar.kinds[bar.i] === 'S' ? 0.44 : T.gap) * (bar.gaps ? bar.gaps[bar.i] || 1 : 1);
          } else if (this.bar) this._endBarrage();
        }
      }
    } else if (this.state === 'knock' || this.state === 'recover' || this.state === 'stagger') {
      if (this.state === 'stagger') { this.over = POSE.stagger; this.overT = 0.1; this.overRate = 30; fig.flash = Math.max(fig.flash, 0.38 + 0.22 * Math.sin(G.time * 22)); }
      if (this.tumble && !b.grounded) fig.spin += dt * 13; else fig.spin = 0;
      if (this.t > this.stateDur && (b.grounded || this.t > 2)) { this.state = 'chase'; this.tumble = false; fig.spin = 0; }
    } else if (this.state === 'leap') {
      // carried over whatever was in the way: no wall stops a leap dead
      if (b.wallN && !b.grounded && this.t < 1.2) { v.y = Math.max(v.y, 7); v.x += -b.wallN[0] * 2; v.z += -b.wallN[1] * 2; }
      if ((b.grounded && this.t > 0.2) || this.t > 3) { this.state = 'chase'; this.cool = Math.min(this.cool, 0.4); this.body.mantle = 0.9; }
    } else if (this.state === 'held') {
      // his own suit, holding him still
      this.over = POSE.held; this.overT = 0.1; this.overRate = 14; v.x = v.z = 0;
      if (!this.final && this.t > this.stateDur) { this.state = 'chase'; this.cool = 0.6; }
    }

    // steer
    const k = 1 - Math.exp(-9 * dt);
    if (this.state !== 'knock' && this.state !== 'leap' && !(this.bar && this.bar.jump)) {
      const dx = gx - p.x, dz = gz - p.z, dl = Math.hypot(dx, dz);
      if (mv > 0 && dl > 0.2) { v.x += (dx / dl * mv - v.x) * k; v.z += (dz / dl * mv - v.z) * k; }
      else { v.x -= v.x * k; v.z -= v.z * k; }
      // keep off each other
      for (const e of G.enemies) {
        if (e === this || e.dead || !e.hostile) continue;
        const ex = p.x - e.pos.x, ez = p.z - e.pos.z, el = ex * ex + ez * ez;
        if (el < 0.9 && el > 1e-4) { const m = (0.95 - Math.sqrt(el)) * 6; v.x += ex * m; v.z += ez * m; }
      }
    } else if (b.grounded) { const fr = Math.exp(-5 * dt); v.x *= fr; v.z *= fr; }
    v.y -= 30 * dt;
    const pre = Math.hypot(v.x, v.z);
    G.world.move(b, dt);
    if (b.hitBox && this.state === 'knock' && b.hitSpeed > 7) {
      // thrown into something: rooms break
      const n = b.wallN || [0, 0];
      if (b.hitBox.brk) G.world.smash(b.hitBox, -n[0], 0.4, -n[1], 2);
      else { G.fx.chunk(p.x - n[0] * 0.4, p.y + 1, p.z - n[1] * 0.4, 5, 0.16, [0.04, 0.035, 0.06], 4, [n[0], 0.3, n[1]]); G.audio.play('break', { at: [p.x, p.y, p.z], vol: 0.6 }); }
    }
    if (b.wallN && mv > 0) { this.stuck += dt; if (b.grounded && legs > 0 && this.state === 'chase') v.y = 8.5; } else this.stuck = Math.max(0, this.stuck - dt * 0.5);
    if (p.y < -20) { p.set(tg.pos.x, tg.pos.y + 6, tg.pos.z); v.set(0, 0, 0); }
    if (this.state !== 'knock') this.yaw = angDamp(this.yaw, mv > 0 && this.state === 'chase' && dist > 6 ? Math.atan2(v.x, v.z) : faceYaw, 9, dt);
    this._pose(dt, legs);
  }
  _endBarrage() {
    const bar = this.bar, T = this.T;
    const all = bar.tried > 0 && bar.parried === bar.tried;
    this.state = all ? 'stagger' : 'recover'; this.t = 0; this.stateDur = all ? (this.boss ? 1.7 : 1.5) : 0.45;
    if (all) { G.fx.ring(this.pos.x, this.pos.y + 0.05, this.pos.z, 0.3, 1.7, C_WHITE, 0.4, 1.2); this.fig.flash = 1.5; }   // read: open
    this.cool = rand(T.cool[0], T.cool[1]); this.bar = null; this.over = null; this.overT = 0;
  }
  _leap(tg) {
    const p = this.pos, v = this.vel, dx = tg.pos.x - p.x, dz = tg.pos.z - p.z, dyy = tg.pos.y - p.y;
    // the turned do not go round things. They go over.
    const T2 = 0.85 + Math.hypot(dx, dz) / 24;
    v.set(dx / T2 * 0.92, (dyy + 1 + 15 * T2 * T2) / T2, dz / T2 * 0.92);
    this.body.grounded = false; this.state = 'leap'; this.t = 0; this.leapCd = rand(1.6, 3); this.stuck = 0;
    this.body.mantle = 1.6;
    this.over = POSE.jump; this.overT = 1.2; this.overRate = 20;
  }
  _regrow() {
    const fig = this.fig;
    for (let i = ORDER.length - 1; i >= 0; i--) {
      const k = ORDER[i]; if (fig.parts[k]) continue;
      fig.parts[k] = true; fig.flash = 0.8; this.wear = 0;
      const j = fig.J[{ aL: 'shL', aR: 'shR', lL: 'hpL', lR: 'hpR' }[k]];
      for (let q = 0; q < 5; q++) G.fx.beam([j[0] + rand(-1, 1), j[1] + rand(-1, 0.5), j[2] + rand(-1, 1)], j, 0.012, C_BLUE, 0.3);
      G.audio.play('mend', { at: [j[0], j[1], j[2]], vol: 0.35 });
      return;
    }
  }

  // ---- bosses ----
  _clydeBrain(dt, d, dist) {
    const p = this.pos, tg = this.target, fr = this.hp / this.maxHp, ph = fr < 0.36 ? 3 : fr < 0.7 ? 2 : 1;
    if (this.cool <= 0) {
      const r = Math.random();
      if (dist > 10 || r < 0.3) this.startBarrage(ph === 1 ? ['S'] : ph === 2 ? ['S', 'S'] : ['S', 'S', 'S'], 0.5);
      else if (r < 0.5) {
        this.startBarrage(['J'], 9); this.bar.jump = 1;
        const from = [p.x, p.y + 0.6, p.z]; blastFx(from, [0, -1, 0], { noEnemies: true, pellets: 6 });
        this.vel.set((tg.pos.x - p.x) * 0.45, 17, (tg.pos.z - p.z) * 0.45); this.body.grounded = false;
        this.over = POSE.tuck; this.overT = 2; this.overRate = 30;
      } else {
        if (dist > 2.4) this.blinkTo(tg.pos.x - d[0] * 2, tg.pos.z - d[1] * 2);
        const n = ph === 1 ? 3 : ph === 2 ? 5 : 7, seq = ['R', 'L', 'R', 'D', 'L', 'R', 'D'];
        this.startBarrage(seq.slice(0, n), 0.5);
      }
      return null;
    }
    // prowl
    this.ring += dt * 0.7 * this.ringDir;
    return [tg.pos.x + Math.cos(this.ring) * 6.5, tg.pos.z + Math.sin(this.ring) * 6.5, this.T.speed];
  }
  _priestBrain(dt, d, dist) {
    const p = this.pos, tg = this.target, fr = this.hp / this.maxHp, ph = fr < 0.36 ? 3 : fr < 0.7 ? 2 : 1;
    this.callCd -= dt;
    if (this.cool <= 0) {
      const r = Math.random(), bd = G.world.bound;
      if (ph >= 2 && this.onCall && this.callCd <= 0 && r < 0.4) {
        this.callCd = 16; this.over = POSE.cast; this.overT = 1.3; this.overRate = 10; this.cool = 1.6;
        G.fx.ring(p.x, p.y + 0.05, p.z, 0.5, 9, C_WHITE, 0.6, 1.2); G.audio.play('turn', { at: [p.x, p.y, p.z] });
        this.onCall(ph);
      } else if (r < 0.55) {
        const a = Math.atan2(d[0], d[1]) + rand(-0.9, 0.9);
        this.blinkTo(tg.pos.x - Math.sin(a) * 2.3, tg.pos.z - Math.cos(a) * 2.3);
        const n = [4, 6, 8][ph - 1], seq = ['R', 'L', 'D', 'R', 'L', 'R', 'L', 'D'];
        this.startBarrage(seq.slice(0, n), 0.5);
        this.bar.gaps = n > 4 ? [1, 1, 1, 1.9, 1, 1, 1.9, 1] : [1, 1, 1.9, 1];
      } else {
        const a = rand(0, 6.28); let x = tg.pos.x + Math.sin(a) * 12, z = tg.pos.z + Math.cos(a) * 12;
        if (bd) { x = clamp(x, bd.x0 + 1.5, bd.x1 - 1.5); z = clamp(z, bd.z0 + 1.5, bd.z1 - 1.5); }
        this.blinkTo(x, z);
        const n = [4, 6, 8][ph - 1];
        this.startBarrage(Array(n).fill('B'), 0.6); this.bar.gaps = Array(n).fill(0.8);
      }
      return null;
    }
    return dist > 5 ? [tg.pos.x, tg.pos.z, this.T.speed] : null;
  }

  // ---- people ----
  _civil(dt) {
    const fig = this.fig, c = this.civ, p = this.pos, v = this.vel;
    if (this.state === 'frozen') { fig.pos.copy(p); fig.yaw = this.yaw; fig.update(dt); return; }
    if (this.state === 'watch') {
      const pl = G.player.pos; this.yaw = angDamp(this.yaw, Math.atan2(pl.x - p.x, pl.z - p.z), 2.5, dt);
      fig.set(POSE.slack, 5);
    } else if (c.kind === 'dance') {
      const bt = G.audio.beat() * 0.5 + (c.seed || 0);
      const i = Math.floor(bt) % 4;
      fig.set([POSE.sway1, POSE.sway2, POSE.sway4, POSE.sway3][(i + (c.seed | 0)) % 4], 7);
      this.yaw += Math.sin(bt * 0.7 + (c.seed || 0) * 3) * dt * 0.5;
    } else if (c.kind === 'walk') {
      const to = c.dir > 0 ? c.b : c.a, dx = to[0] - p.x, dz = to[1] - p.z, dl = Math.hypot(dx, dz);
      if (dl < 0.5) c.dir = c.dir > 0 ? -1 : 1;
      else { const s = c.speed || 1.5; v.x = dx / dl * s; v.z = dz / dl * s; p.x += v.x * dt; p.z += v.z * dt; this.yaw = angDamp(this.yaw, Math.atan2(dx, dz), 6, dt); }
      this.phase += dt * (c.speed || 1.5) * 3.6;
      loco(this.base, this.phase, 0.75, 0, 'civil', 0); fig.set(this.base, 16);
    } else if (c.kind === 'sit') fig.set(POSE.sit, 8);
    else {
      fig.set(c.pose || POSE.casual, 6);
      if (c.look) this.yaw = angDamp(this.yaw, Math.atan2(c.look[0] - p.x, c.look[1] - p.z), 3, dt);
    }
    fig.pos.copy(p); fig.yaw = this.yaw; fig.update(dt);
  }
  _pose(dt, legs) {
    const fig = this.fig, v = this.vel, p = this.pos, T = this.T;
    const sp = Math.hypot(v.x, v.z), k = clamp((sp - 3) / 4, 0, 1), amt = clamp(sp / 2, 0, 1);
    this.phase += dt * sp * (Math.PI * 2) / lerp(3.2, 5.2, k);
    const style = T.style || 'turned';
    if (legs === 0) {
      this.base.set(POSE.crawl);
      const s = Math.sin(this.phase * 1.4) * amt;
      this.base[8 + 2] = 0.55 + s * 0.25; this.base[11 + 2] = 0.55 - s * 0.25;
    } else {
      loco(this.base, this.phase, amt, k, style, 0);
      mixPose(this.base, style === 'clyde' ? POSE.clydeGuard : style === 'priest' ? POSE.staffGuard : POSE.slack, this.base, amt);
      if (legs === 1) this.base[1] -= 0.05 + Math.abs(Math.sin(this.phase)) * 0.08;
    }
    let over = null, rate = this.overRate;
    if (this.overT > 0) over = this.over;
    else if (this.bar && this.state === 'attack' && !this.bar.jump) { over = WIND[this.bar.kinds[this.bar.i]]; rate = 26; }   // drawing back for the next one
    else if (!this.body.grounded && this.state !== 'knock') { over = POSE.fall; rate = 14; }
    if (over && legs > 0) layer(fig.tgt, this.base, over, 1, false); else fig.tgt.set(this.base);
    fig.rate = over ? rate : 16;
    fig.pos.copy(p);
    if (this.state === 'held') { fig.pos.x += rand(-0.012, 0.012); fig.pos.z += rand(-0.012, 0.012); }
    fig.yaw = this.yaw;
    fig.update(dt);
  }
}

// ------------------------------------------------------------------ bolts
export function updateShots(dt) {
  const S = G.shots, W = G.world;
  for (let i = S.length - 1; i >= 0; i--) {
    const s = S[i];
    s.life -= dt;
    const px = s.x, py = s.y, pz = s.z, sp = Math.hypot(s.vx, s.vy, s.vz) || 1;
    const step = sp * dt, h = W.ray(px, py, pz, s.vx / sp, s.vy / sp, s.vz / sp, step);
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    G.fx.beam([px, py, pz], [s.x, s.y, s.z], 0.03, s.col, 0.12);
    let done = s.life <= 0;
    if (h) { G.fx.spark(px + s.vx / sp * h.t, py + s.vy / sp * h.t, pz + s.vz / sp * h.t, 6, s.col, 5, [h.nx, h.ny, h.nz], 0.9, 0.3, 0.025); if (h.box && h.box.brk) W.smash(h.box, s.vx / sp, 0.3, s.vz / sp); done = true; }
    if (!done && !s.back) {
      for (const tg of [G.player, G.partner]) {
        if (!tg || tg.dead || tg.present === false) continue;
        const dx = tg.pos.x - s.x, dy = tg.pos.y + 1.1 - s.y, dz = tg.pos.z - s.z;
        if (dx * dx + dy * dy * 0.5 + dz * dz > 0.62) continue;
        const r = tg.tryParry({ pos: s.src.pos, shotAt: [s.x, s.y, s.z] }, s.bid);
        if (r === true) {
          // sent back where it came from
          const e = s.src, ex = e.pos.x - s.x, ey = e.pos.y + 1.1 * e.fig.scale - s.y, ez = e.pos.z - s.z, el = Math.hypot(ex, ey, ez) || 1;
          s.vx = ex / el * 48; s.vy = ey / el * 48; s.vz = ez / el * 48; s.back = true; s.life = 2; s.col = C_WHITE; s.by = tg;
        } else if (r === false) { tg.hurt(s.src, s.vx / sp, s.vz / sp); done = true; }
        break;
      }
    } else if (!done && s.back) {
      for (const e of G.enemies) {
        if (e.dead || !e.hostile) continue;
        const dx = e.pos.x - s.x, dy = e.pos.y + 1.0 * e.fig.scale - s.y, dz = e.pos.z - s.z;
        if (dx * dx + dy * dy * 0.5 + dz * dz < 0.7) {
          e.reflected(s.vx / sp, s.vz / sp, s.by);
          G.fx.star(s.x, s.y, s.z, 0.9, C_WHITE, 0.1); G.audio.play('hit', { at: [s.x, s.y, s.z] });
          done = true; break;
        }
      }
    }
    if (done) S.splice(i, 1);
  }
}
export function drawShots(B) {
  for (const s of G.shots) {
    const sp = Math.hypot(s.vx, s.vy, s.vz) || 1, k = 0.3 / sp;
    B.seg(s.x - s.vx * k, s.y - s.vy * k, s.z - s.vz * k, s.x, s.y, s.z, 0.02, 0.05, s.col, 1);
  }
}
export { EYE_WHITE, EYE_BLUE };
