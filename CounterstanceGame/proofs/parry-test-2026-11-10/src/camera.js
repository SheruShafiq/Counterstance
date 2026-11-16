import * as THREE from 'three';
import { G } from './g.js';
import { clamp, damp, rand } from './util.js';

// Third-person camera. It follows, it gets out of the way of walls, and it takes hits:
// every blow can shove it, punch its field of view, or shake it for a frame.
export class Cam {
  constructor() {
    this.yaw = Math.PI; this.pitch = -0.1;
    this.dist = 4.9; this.curDist = 4.9;
    this.target = new THREE.Vector3(); this.pos = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.off = new THREE.Vector3(); this.offV = new THREE.Vector3();
    this.fovKick = 0; this.roll = 0; this.rollTo = 0; this.shakeA = 0;
    this.speedK = 0;
    this.shot = null; this.shotW = 0; this.shotPos = new THREE.Vector3(); this.shotLook = new THREE.Vector3(); this.shotFov = 50;
    this.fwd = new THREE.Vector3(); this.right = new THREE.Vector3();
    this.height = 1.55; this.side = 0.55;
    this._up = new THREE.Vector3(); this._t = new THREE.Vector3();
  }
  snapTo(p, yaw) {
    this.target.set(p.x, p.y + this.height, p.z);
    if (yaw !== undefined) this.yaw = yaw;
    this.off.set(0, 0, 0); this.offV.set(0, 0, 0);
  }
  kick(x, y, z, fov = 0) { this.offV.x += x; this.offV.y += y; this.offV.z += z; this.fovKick += fov; }
  // shove along a world direction
  punch(dir, amt, fov = 0) { this.kick(dir[0] * amt, dir[1] * amt, dir[2] * amt, fov); }
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }
  // hand the camera to a scripted shot; null gives it back
  setShot(pos, look, fov = 50, cut = false) {
    if (!pos) { this.shot = null; return; }
    this.shot = { pos, look, fov };
    if (cut || this.shotW < 0.01) { this.shotPos.copy(pos); this.shotLook.copy(look); this.shotFov = fov; }
    if (cut) this.shotW = 1;
  }

  update(dt, who) {
    const inp = G.input;
    if (inp && inp.locked && !this.shot) {
      this.yaw -= inp.mx * inp.sens;
      this.pitch = clamp(this.pitch - inp.my * inp.sens, -1.25, 1.2);
    }
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const f = this.fwd.set(Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp);
    const r = this.right.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw));

    if (who) {
      const p = who.pos;
      this.target.x = damp(this.target.x, p.x, 20, dt);
      this.target.z = damp(this.target.z, p.z, 20, dt);
      this.target.y = damp(this.target.y, p.y + this.height, 13, dt);
      const sp2 = who.vel ? Math.hypot(who.vel.x, who.vel.z) : 0;
      this.speedK = damp(this.speedK, clamp((sp2 - 7) / 8, 0, 1), 4, dt);
    }
    // spring for hits
    const k = 260, c = 22;
    this.offV.addScaledVector(this.off, -k * dt).multiplyScalar(Math.exp(-c * dt));
    this.off.addScaledVector(this.offV, dt);
    this.fovKick *= Math.exp(-9 * dt);
    this.shakeA *= Math.exp(-10 * dt);
    this.roll = damp(this.roll, this.rollTo, 9, dt);

    // desired position, pulled in by walls
    const want = this.dist + this.speedK * 0.9;
    const W = G.world;
    // the shoulder offset must not put the camera's pivot inside a wall she is running along
    let side = this.side;
    if (W) { const hs = W.ray(this.target.x, this.target.y, this.target.z, r.x, 0, r.z, this.side + 0.4); if (hs) side = Math.max(0, hs.t - 0.4); }
    this.curSide = this.curSide === undefined || side < this.curSide ? side : damp(this.curSide, side, 5, dt);
    const t = this._t.copy(this.target).addScaledVector(r, this.curSide);
    let d = want;
    if (W) {
      const h = W.ray(t.x, t.y, t.z, -f.x, -f.y, -f.z, want + 0.4);
      if (h) d = Math.max(0.7, h.t - 0.3);
    }
    this.curDist = d < this.curDist ? d : damp(this.curDist, d, 6, dt);
    this.pos.copy(t).addScaledVector(f, -this.curDist);
    if (this.pos.y < 0.25) this.pos.y = 0.25;
    this.look.copy(t).addScaledVector(f, 12);

    const cam = G.camera;
    let fov = 64 + this.speedK * 11 + this.fovKick;
    // scripted shot blend
    this.shotW = damp(this.shotW, this.shot ? 1 : 0, this.shot ? 3.2 : 4.5, dt);
    if (this.shot) {
      const rate = 2.6;
      this.shotPos.lerp(this.shot.pos, 1 - Math.exp(-rate * dt));
      this.shotLook.lerp(this.shot.look, 1 - Math.exp(-rate * dt));
      this.shotFov = damp(this.shotFov, this.shot.fov, rate, dt);
    }
    const w = this.shotW < 0.001 ? 0 : this.shotW > 0.999 ? 1 : this.shotW * this.shotW * (3 - 2 * this.shotW);
    cam.position.copy(this.pos).lerp(this.shotPos, w).add(this.off);
    const lk = this._up.copy(this.look).lerp(this.shotLook, w);
    if (this.shakeA > 0.001) {
      cam.position.x += rand(-1, 1) * this.shakeA; cam.position.y += rand(-1, 1) * this.shakeA; cam.position.z += rand(-1, 1) * this.shakeA;
    }
    cam.up.set(Math.sin(this.roll) * r.x * (1 - w), Math.cos(this.roll), Math.sin(this.roll) * r.z * (1 - w));
    cam.lookAt(lk);
    fov = fov + (this.shotFov - fov) * w;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  // What the crosshair is on: nearest of world and (optionally) enemies. Returns {x,y,z,t,enemy,box,nx,ny,nz}.
  aim(max = 60, withEnemies = true, assist = 0.7) {
    const o = G.camera.position, f = this.fwd;
    let best = max, res = { x: o.x + f.x * max, y: o.y + f.y * max, z: o.z + f.z * max, t: max, enemy: null, box: null, nx: 0, ny: 0, nz: 0, hit: false };
    const h = G.world ? G.world.ray(o.x, o.y, o.z, f.x, f.y, f.z, max) : null;
    if (h) { best = h.t; res = { x: o.x + f.x * h.t, y: o.y + f.y * h.t, z: o.z + f.z * h.t, t: h.t, enemy: null, box: h.box, nx: h.nx, ny: h.ny, nz: h.nz, hit: true }; }
    if (withEnemies) {
      for (const e of G.enemies) {
        if (e.dead || !e.hostile) continue;
        const cx = e.pos.x - o.x, cy = e.pos.y + 1.0 * e.fig.scale - o.y, cz = e.pos.z - o.z;
        const along = cx * f.x + cy * f.y + cz * f.z;
        if (along < 1 || along > best + 1) continue;
        const px = cx - f.x * along, py = cy - f.y * along, pz = cz - f.z * along;
        const miss = Math.hypot(px, py, pz);
        if (miss < assist * e.fig.scale + along * 0.035) {
          best = along;
          res = { x: e.pos.x, y: e.pos.y + 1.1 * e.fig.scale, z: e.pos.z, t: along, enemy: e, box: null, nx: -f.x, ny: 0, nz: -f.z, hit: true };
        }
      }
    }
    return res;
  }
}
