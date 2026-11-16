import * as THREE from 'three';
import { G } from './g.js';
import { clamp, lerp, rand, angDamp, wrapPi } from './util.js';
import { POSE, P, loco, aimPose, layer, mixPose } from './poses.js';
import { dirTo, parryMoment, slashFx, blastFx, C_WHITE } from './combat.js';

const VEE_HIT = [POSE.veeHit1, POSE.veeHit2, POSE.veeHit3];

// The one you aren't playing. Holds their own side of the fight and never needs saving.
export class Partner {
  constructor() {
    this.hero = null;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.body = { pos: this.pos, vel: this.vel, r: 0.32, h: 1.7, grounded: true, mantle: 1.15 };
    this.yaw = 0; this.phase = 0; this.base = P(); this.tmp = P();
    this.present = true;
    this.mode = 'auto';        // auto | script
    this.goal = null; this.goalSpeed = 7.6; this.faceTo = null; this.force = null;
    this.foe = null; this.atkCd = 1; this.atkIdx = 0; this.pose = null; this.poseT = 0; this.poseRate = 40;
    this.aimHold = 0; this.aimPitch = 0; this.recoil = 0; this.stuck = 0; this.parryIdx = 0; this.blinkCd = 0; this.flash = 0;
    this.hostile = true;
  }
  place(x, y, z, yaw) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); if (yaw !== undefined) this.yaw = yaw; this.hero.fig.pos.copy(this.pos); this.hero.fig.yaw = this.yaw; this.hero.fig.tailInit = false; }
  get fig() { return this.hero.fig; }
  onSwap() { this.poseT = 0; this.aimHold = 0; this.atkCd = 0.5; this.foe = null; this.vel.set(0, 0, 0); }
  go(x, z, speed = 7.6) { this.mode = 'script'; this.goal = new THREE.Vector3(x, 0, z); this.goalSpeed = speed; }
  stay(face) { this.mode = 'script'; this.goal = null; this.faceTo = face || null; }
  auto() { this.mode = 'auto'; this.goal = null; this.faceTo = null; this.force = null; }

  // nothing gets through
  tryParry(src) {
    if (!this.present) return 'void';
    this.parryIdx++;
    this.pose = this.hero.parryPose(this.parryIdx); this.poseT = 0.17; this.poseRate = 95;
    if (src.pos) this.yaw = Math.atan2(src.pos.x - this.pos.x, src.pos.z - this.pos.z);
    parryMoment(this, src, this.parryIdx, false);
    return true;
  }
  hurt() { return false; }

  blink(x, y, z) {
    const p = this.pos, fig = this.hero.fig, from = [p.x, p.y + 1, p.z];
    G.fx.ghost(fig, this.hero.color, 0.2);
    p.set(x, y, z); this.vel.set(0, 0, 0);
    G.fx.beam(from, [x, y + 1, z], 0.05, this.hero.color, 0.16);
    this.blinkCd = 1.2; this.stuck = 0;
  }

  _pickFoe() {
    const p = this.pos, pl = G.player.pos;
    let best = null, bs = 1e9;
    for (const e of G.enemies) {
      if (e.dead || !e.hostile) continue;
      const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
      if (d > 26) continue;
      const mine = e.target === this ? 0 : 9;
      const nearPl = Math.hypot(e.pos.x - pl.x, e.pos.z - pl.z) < 4 ? 8 : 0;   // leave the player their own
      const s = d + mine + nearPl + (e.boss ? 20 : 0) - (e.state === 'stagger' && e.target === this ? 12 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  update(dt) {
    const hero = this.hero, fig = hero.fig, pl = G.player, p = this.pos, v = this.vel, b = this.body;
    if (!this.present) { fig.visible = false; return; }
    for (const k of ['atkCd', 'poseT', 'aimHold', 'blinkCd']) if (this[k] > 0) this[k] -= dt;
    this.recoil *= Math.exp(-9 * dt);
    let gx = p.x, gz = p.z, speed = 0, face = null;
    const armed = fig.armed;
    if (this.mode === 'script') {
      if (this.goal) { gx = this.goal.x; gz = this.goal.z; speed = this.goalSpeed; }
      if (this.faceTo) face = Math.atan2(this.faceTo.x - p.x, this.faceTo.z - p.z);
    } else {
      let foe = this.foe;
      if (!foe || foe.dead || !foe.hostile) foe = this.foe = armed && G.flags.combat ? this._pickFoe() : null;
      if (foe) {
        const d = dirTo(p, foe.pos), vee = hero.id === 'vee';
        face = Math.atan2(d[0], d[1]);
        const far = vee ? 2.1 : foe.state === 'stagger' ? 5 : 9;
        if (d[2] > far) { gx = foe.pos.x; gz = foe.pos.z; speed = 11.5; }
        if ((this.stuck > 0.7 || Math.abs(foe.pos.y - p.y) > 2.6) && this.blinkCd <= 0 && d[2] > 2.5) this.blink(foe.pos.x - d[0] * 2, foe.pos.y, foe.pos.z - d[1] * 2);
        if (foe.state === 'stagger' && foe.target === this && this.atkCd > 0.12) this.atkCd = 0.12;      // it is open: take it
        // holds the line: softens them as they come, but leaves them limbs enough to try it
        const open = foe.state === 'stagger', worth = open || foe.boss || foe.fig.limbsLeft() > 2;
        if (worth && d[2] <= (vee ? 2.6 : open ? 16 : 11) && this.atkCd <= 0 && Math.abs(foe.pos.y - p.y) < 2.5) {
          this.yaw = face;
          if (vee) {
            const idx = this.atkIdx = (this.atkIdx + 1) % 3;
            fig.pos.copy(p); fig.yaw = this.yaw;
            slashFx(fig, this.yaw, idx, hero.color, true);
            this.pose = VEE_HIT[idx]; this.poseT = 0.26; this.poseRate = 90;
            foe.damage(idx === 2 ? 2 : 1, d[0], d[1], { by: this, kb: idx === 2 ? 7 : 3, up: idx === 2 ? 4 : 1 });
            G.world.blast(p.x + d[0] * 1.4, p.y + 1, p.z + d[1] * 1.4, 1.3, d[0], 0.4, d[1]);
            this.atkCd = rand(0.7, 1.05);
          } else {
            const dy = (foe.pos.y + 1 - (p.y + 1.3)) / (d[2] || 1), l = Math.hypot(1, dy);
            const dir = [d[0] / l, dy / l, d[1] / l], from = [p.x + dir[0] * 0.75, p.y + 1.3, p.z + dir[2] * 0.75];
            const hits = blastFx(from, dir, { quiet: true, pellets: 8 });
            for (const [e, c] of hits) e.damage(c >= 5 ? 2 : 1, d[0], d[1], { by: this, kb: 5 + c, up: 2.5 });
            this.aimHold = 0.7; this.recoil = 1; this.aimPitch = Math.asin(clamp(dir[1], -1, 1));
            v.x -= d[0] * 5; v.z -= d[1] * 5;
            this.atkCd = rand(1.0, 1.4);
          }
        }
      } else {
        // keep to the player's side
        const cam = G.cam, ox = pl.pos.x + cam.right.x * 2.1 - Math.sin(cam.yaw) * 0.4, oz = pl.pos.z + cam.right.z * 2.1 - Math.cos(cam.yaw) * 0.4;
        const d = Math.hypot(ox - p.x, oz - p.z);
        if (d > 1.3) { gx = ox; gz = oz; speed = clamp(d * 3.2, 3, 13.5); }
        if ((d > 24 || this.stuck > 1 || (pl.pos.y - p.y > 2.6 && pl.body.grounded && d < 14)) && this.blinkCd <= 0) {
          const fl = G.world.floorAt(ox, oz, pl.pos.y + 0.5);
          this.blink(ox, fl, oz);
        }
      }
    }
    // move
    const dx = gx - p.x, dz = gz - p.z, dl = Math.hypot(dx, dz);
    const k = 1 - Math.exp(-11 * dt);
    if (speed > 0 && dl > 0.25) { v.x += (dx / dl * speed - v.x) * k; v.z += (dz / dl * speed - v.z) * k; }
    else { v.x -= v.x * k; v.z -= v.z * k; if (this.mode === 'script' && this.goal && dl <= 0.25) this.goal = null; }
    v.y -= 30 * dt;
    const pre = Math.hypot(v.x, v.z);
    G.world.move(b, dt);
    if (b.wallN && speed > 0) { this.stuck += dt; if (b.grounded) v.y = 10.5; else v.y = Math.max(v.y, 7); } else this.stuck = Math.max(0, this.stuck - dt * 2);
    const sp = Math.hypot(v.x, v.z);
    let ty = this.yaw;
    if (face !== null) ty = face; else if (sp > 0.6) ty = Math.atan2(v.x, v.z);
    this.yaw = angDamp(this.yaw, ty, 14, dt);

    // pose
    const kk = clamp((sp - 7) / 5, 0, 1), amt = clamp(sp / 3, 0, 1);
    this.phase += dt * sp * (Math.PI * 2) / lerp(4.4, 6.2, kk);
    const ang = sp > 0.6 ? wrapPi(Math.atan2(v.x, v.z) - this.yaw) : 0;
    loco(this.base, this.phase, amt, kk, hero.id, ang);
    mixPose(this.base, armed && G.flags.combat ? hero.guard : hero.calm, this.base, amt);
    let over = null, rate = 20, upper = false;
    if (this.force) { over = this.force.pose; rate = this.force.rate || 14; upper = !!this.force.upper; }
    else if (this.poseT > 0) { over = this.pose; rate = this.poseRate; upper = sp > 3; }
    else if (!b.grounded) { over = v.y > 0.5 ? POSE.jump : POSE.fall; rate = 14; }
    else if (hero.id === 'clyde' && this.aimHold > 0 && armed) { aimPose(this.tmp, this.aimPitch, this.recoil); over = this.tmp; upper = sp > 1.5; rate = 40; }
    if (over) layer(fig.tgt, this.base, over, 1, upper); else fig.tgt.set(this.base);
    fig.rate = rate;
    fig.visible = true;
    if (pl.swapT > 0 && !hero.headless) {
      const t = 1 - pl.swapT / 0.15, e = t * t * (3 - 2 * t);
      const px = fig.pos.x, py = fig.pos.y, pz = fig.pos.z;
      fig.pos.lerpVectors(pl.swapA, p, e);
      G.fx.beam([px, py + 1, pz], [fig.pos.x, fig.pos.y + 1, fig.pos.z], 0.16, hero.color, 0.16);
      G.fx.ghost(fig, hero.color, 0.14);
    } else fig.pos.copy(p);
    fig.yaw = this.yaw;
    fig.update(dt);
  }
}
