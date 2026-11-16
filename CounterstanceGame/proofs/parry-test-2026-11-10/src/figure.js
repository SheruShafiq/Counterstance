import * as THREE from 'three';
import { P, N, POSE } from './poses.js';
import { WHITE, BLACK } from './limbs.js';

const TORSO = 0.5, UARM = 0.29, FARM = 0.29, THIGH = 0.47, SHIN = 0.47, HIPW = 0.085, PIV = 0.95;
const FIL = [1.5, 1.5, 1.6];
export const EYE_WHITE = [1.4, 1.4, 1.5];
export const EYE_BLUE = [0.2, 0.95, 3.2];

const BUILDS = {
  vee: { shw: 0.155, chest: 0.112, waist: 0.082, limb: 0.9, scale: 1.0 },
  clyde: { shw: 0.2, chest: 0.142, waist: 0.105, limb: 1.12, scale: 1.07 },
  person: { shw: 0.175, chest: 0.125, waist: 0.094, limb: 1.0, scale: 1.0 },
  brute: { shw: 0.25, chest: 0.19, waist: 0.14, limb: 1.5, scale: 1.34 },
  priest: { shw: 0.165, chest: 0.115, waist: 0.09, limb: 0.86, scale: 1.16 },
};

const v3 = () => new Float32Array(3);
// rotate (x,y,z) by roll about z (leaning left is positive), then pitch about x (forward is positive), then yaw about y
function rot(o, x, y, z, roll, pitch, yaw) {
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const x1 = x * cr + y * sr, y1 = -x * sr + y * cr;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const y2 = y1 * cp - z * sp, z2 = y1 * sp + z * cp;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  o[0] = x1 * cy + z2 * sy; o[1] = y2; o[2] = -x1 * sy + z2 * cy;
  return o;
}
function ik(S, T, l1, l2, pole, mid, end) {
  let dx = T[0] - S[0], dy = T[1] - S[1], dz = T[2] - S[2];
  let d = Math.hypot(dx, dy, dz);
  if (d < 1e-5) { dx = 0; dy = -1; dz = 0; d = 1e-5; }
  const nx = dx / d, ny = dy / d, nz = dz / d;
  const dd = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.999);
  const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let px = pole[0], py = pole[1], pz = pole[2];
  const pd = px * nx + py * ny + pz * nz;
  px -= nx * pd; py -= ny * pd; pz -= nz * pd;
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-4) { px = ny; py = -nx; pz = 0; pl = Math.hypot(px, py, pz) || 1; }
  px /= pl; py /= pl; pz /= pl;
  mid[0] = S[0] + nx * a + px * h; mid[1] = S[1] + ny * a + py * h; mid[2] = S[2] + nz * a + pz * h;
  end[0] = S[0] + nx * dd; end[1] = S[1] + ny * dd; end[2] = S[2] + nz * dd;
}

const tU = v3(), tS = v3(), tF = v3(), hU = v3(), hS = v3(), hF = v3(), pS = v3(), tmp = v3(), tmp2 = v3();
const l = {}; for (const k of ['pel', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'haL', 'haR', 'hpL', 'hpR', 'knL', 'knR', 'anL', 'anR']) l[k] = v3();
const JOINTS = Object.keys(l);

export class Figure {
  constructor(o = {}) {
    const b = BUILDS[o.build || 'person'];
    this.b = b;
    this.scale = o.scale || b.scale;
    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.cur = P(); this.tgt = P();
    this.rate = 18;
    this.spin = 0;                    // extra root pitch: flips, tumbling
    this.parts = { aL: true, aR: true, lL: true, lR: true, head: true };
    this.hollow = { aL: false, aR: false, lL: false, lR: false };   // limb replaced by the suit's thread
    this.eye = EYE_WHITE.slice(); this.eyeTo = EYE_WHITE; this.eyeOpen = 1;
    this.col = BLACK; this.out = WHITE;
    this.weapon = o.weapon || null;   // 'blade' | 'gun' | 'armblade' | 'staff'
    this.armed = false; this.sheath = !!o.sheath;
    this.coat = !!o.coat; this.collar = !!o.collar;
    this.visible = true;
    this.fil = FIL;
    this.J = {}; for (const k of JOINTS) this.J[k] = v3();
    this.dir = { tU: v3(), tS: v3(), tF: v3(), hU: v3(), hS: v3(), hF: v3(), fwd: v3(), wpn: v3() };
    this.wA = v3(); this.wB = v3();    // weapon base and tip in the world
    if (o.tail) { this.tail = new Float32Array(6 * 3); this.tailV = new Float32Array(6 * 3); this.tailInit = false; }
    this.flash = 0;                   // outline flare
  }
  set(pose, rate) { this.tgt.set(pose); if (rate) this.rate = rate; }
  snap(pose) { this.cur.set(pose); this.tgt.set(pose); }
  whole() { const p = this.parts; return p.aL && p.aR && p.lL && p.lR; }
  limbsLeft() { const p = this.parts; return (p.aL ? 1 : 0) + (p.aR ? 1 : 0) + (p.lL ? 1 : 0) + (p.lR ? 1 : 0); }

  _w(src, out) {     // body space -> world
    const s = this.scale;
    const x = src[0], y = src[1] - PIV, z = src[2];
    const x1 = x * this._cr + y * this._sr, y1 = -x * this._sr + y * this._cr;
    const y2 = y1 * this._cp - z * this._sp + PIV, z2 = y1 * this._sp + z * this._cp;
    out[0] = this.pos.x + (x1 * this._cy + z2 * this._sy) * s;
    out[1] = this.pos.y + y2 * s;
    out[2] = this.pos.z + (-x1 * this._sy + z2 * this._cy) * s;
    return out;
  }
  _d(src, out) {     // direction: rotate only
    const x = src[0], y = src[1], z = src[2];
    const x1 = x * this._cr + y * this._sr, y1 = -x * this._sr + y * this._cr;
    const y2 = y1 * this._cp - z * this._sp, z2 = y1 * this._sp + z * this._cp;
    out[0] = x1 * this._cy + z2 * this._sy; out[1] = y2; out[2] = -x1 * this._sy + z2 * this._cy;
    return out;
  }

  update(dt) {
    const k = 1 - Math.exp(-this.rate * dt), c = this.cur, t = this.tgt;
    for (let i = 0; i < N; i++) c[i] += (t[i] - c[i]) * k;
    const e = this.eye, et = this.eyeTo, ke = 1 - Math.exp(-9 * dt);
    e[0] += (et[0] - e[0]) * ke; e[1] += (et[1] - e[1]) * ke; e[2] += (et[2] - e[2]) * ke;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 6);
    this.solve();
    if (this.tail) this._tail(dt);
  }

  solve() {
    const p = this.cur, b = this.b, J = this.J, D = this.dir;
    const rp = p[35] + this.spin, rr = p[36];
    this._cy = Math.cos(this.yaw); this._sy = Math.sin(this.yaw);
    this._cp = Math.cos(rp); this._sp = Math.sin(rp);
    this._cr = Math.cos(rr); this._sr = Math.sin(rr);
    const pitch = p[3], yaw = p[4], roll = p[5];
    rot(tU, 0, 1, 0, roll, pitch, yaw); rot(tS, 1, 0, 0, roll, pitch, yaw); rot(tF, 0, 0, 1, roll, pitch, yaw);
    rot(pS, 1, 0, 0, roll * 0.3, 0, yaw * 0.35);
    // head = torso * headYaw * headPitch
    const hp = p[6], hy = p[7];
    rot(tmp, 0, 1, 0, 0, hp, hy); rot(hU, tmp[0], tmp[1], tmp[2], roll, pitch, yaw);
    rot(tmp, 1, 0, 0, 0, hp, hy); rot(hS, tmp[0], tmp[1], tmp[2], roll, pitch, yaw);
    rot(tmp, 0, 0, 1, 0, hp, hy); rot(hF, tmp[0], tmp[1], tmp[2], roll, pitch, yaw);

    l.pel[0] = p[0]; l.pel[1] = p[1]; l.pel[2] = p[2];
    for (let i = 0; i < 3; i++) {
      l.neck[i] = l.pel[i] + tU[i] * TORSO;
      l.shL[i] = l.pel[i] + tU[i] * (TORSO - 0.065) + tS[i] * b.shw;
      l.shR[i] = l.pel[i] + tU[i] * (TORSO - 0.065) - tS[i] * b.shw;
      l.hpL[i] = l.pel[i] + pS[i] * HIPW;
      l.hpR[i] = l.pel[i] - pS[i] * HIPW;
      l.head[i] = l.neck[i] + tU[i] * 0.05 + hU[i] * 0.105;
    }
    l.hpL[1] -= 0.02; l.hpR[1] -= 0.02;
    ik(l.shL, p.subarray(8, 11), UARM, FARM, p.subarray(20, 23), l.elL, l.haL);
    ik(l.shR, p.subarray(11, 14), UARM, FARM, p.subarray(23, 26), l.elR, l.haR);
    ik(l.hpL, p.subarray(14, 17), THIGH, SHIN, p.subarray(26, 29), l.knL, l.anL);
    ik(l.hpR, p.subarray(17, 20), THIGH, SHIN, p.subarray(29, 32), l.knR, l.anR);
    for (const k of JOINTS) this._w(l[k], J[k]);
    this._d(tU, D.tU); this._d(tS, D.tS); this._d(tF, D.tF);
    this._d(hU, D.hU); this._d(hS, D.hS); this._d(hF, D.hF);
    tmp[0] = 0; tmp[1] = 0; tmp[2] = 1; this._d(tmp, D.fwd);
    // weapon
    let wx = p[32], wy = p[33], wz = p[34];
    const wl = Math.hypot(wx, wy, wz) || 1; tmp[0] = wx / wl; tmp[1] = wy / wl; tmp[2] = wz / wl;
    this._d(tmp, D.wpn);
    const s = this.scale, h = J.haR, w = D.wpn;
    if (this.weapon === 'blade') {
      for (let i = 0; i < 3; i++) { this.wA[i] = h[i] + w[i] * 0.07 * s; this.wB[i] = h[i] + w[i] * 1.08 * s; }
    } else if (this.weapon === 'gun') {
      for (let i = 0; i < 3; i++) { this.wA[i] = h[i] - w[i] * 0.2 * s; this.wB[i] = h[i] + w[i] * 0.62 * s; }
    } else if (this.weapon === 'staff') {
      for (let i = 0; i < 3; i++) { this.wA[i] = h[i] - w[i] * 0.85 * s; this.wB[i] = h[i] + w[i] * 0.95 * s; }
    } else {
      const e = J.elR; let dx = h[0] - e[0], dy = h[1] - e[1], dz = h[2] - e[2]; const dl = Math.hypot(dx, dy, dz) || 1;
      for (let i = 0; i < 3; i++) { this.wA[i] = h[i]; }
      this.wB[0] = h[0] + dx / dl * 0.55 * s; this.wB[1] = h[1] + dy / dl * 0.55 * s; this.wB[2] = h[2] + dz / dl * 0.55 * s;
    }
  }

  _tail(dt) {
    const J = this.J, D = this.dir, t = this.tail, v = this.tailV, s = this.scale;
    const ax = J.head[0] - D.hF[0] * 0.085 * s + D.hU[0] * 0.05 * s;
    const ay = J.head[1] - D.hF[1] * 0.085 * s + D.hU[1] * 0.05 * s;
    const az = J.head[2] - D.hF[2] * 0.085 * s + D.hU[2] * 0.05 * s;
    const n = 6, seg = 0.105 * s;
    if (!this.tailInit || Math.hypot(t[0] - ax, t[1] - ay, t[2] - az) > 4) {
      for (let i = 0; i < n; i++) { t[i * 3] = ax - D.hF[0] * seg * i; t[i * 3 + 1] = ay - seg * i * 0.6; t[i * 3 + 2] = az - D.hF[2] * seg * i; v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0; }
      this.tailInit = true;
    }
    t[0] = ax; t[1] = ay; t[2] = az;
    const d = Math.min(dt, 0.033), dr = Math.exp(-5 * d);
    for (let i = 1; i < n; i++) {
      const o = i * 3;
      v[o] *= dr; v[o + 1] = v[o + 1] * dr - 9 * d; v[o + 2] *= dr;
      // a little push back from the head so it sits behind her
      v[o] -= D.hF[0] * 3 * d; v[o + 2] -= D.hF[2] * 3 * d;
      const px = t[o], py = t[o + 1], pz = t[o + 2];
      let x = px + v[o] * d, y = py + v[o + 1] * d, z = pz + v[o + 2] * d;
      let dx = x - t[o - 3], dy = y - t[o - 2], dz = z - t[o - 1];
      const dl = Math.hypot(dx, dy, dz) || 1;
      x = t[o - 3] + dx / dl * seg; y = t[o - 2] + dy / dl * seg; z = t[o - 1] + dz / dl * seg;
      v[o] = (x - px) / d; v[o + 1] = (y - py) / d; v[o + 2] = (z - pz) / d;
      t[o] = x; t[o + 1] = y; t[o + 2] = z;
    }
  }

  // world-space capsules for one severable part: [ax,ay,az,bx,by,bz,r0,r1]...
  partSegs(part) {
    const J = this.J, L = this.b.limb * this.scale, r = [];
    const S = (a, b, r0, r1) => r.push([a[0], a[1], a[2], b[0], b[1], b[2], r0 * L, r1 * L]);
    if (part === 'aL') { S(J.shL, J.elL, 0.044, 0.037); S(J.elL, J.haL, 0.037, 0.03); }
    else if (part === 'aR') { S(J.shR, J.elR, 0.044, 0.037); S(J.elR, J.haR, 0.037, 0.03); }
    else if (part === 'lL') { S(J.hpL, J.knL, 0.068, 0.05); S(J.knL, J.anL, 0.05, 0.034); }
    else if (part === 'lR') { S(J.hpR, J.knR, 0.068, 0.05); S(J.knR, J.anR, 0.05, 0.034); }
    else if (part === 'torso') {
      const s = this.scale; r.push([J.pel[0], J.pel[1], J.pel[2], J.neck[0], J.neck[1], J.neck[2], this.b.waist * s, this.b.chest * s]);
    }
    return r;
  }

  // thin-line copy of the body, for afterimages
  ghost() {
    const J = this.J, g = [];
    const S = (a, b) => g.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    S(J.pel, J.neck); S(J.neck, J.head);
    S(J.shL, J.elL); S(J.elL, J.haL); S(J.shR, J.elR); S(J.elR, J.haR);
    S(J.hpL, J.knL); S(J.knL, J.anL); S(J.hpR, J.knR); S(J.knR, J.anR);
    S(J.shL, J.shR);
    if (this.armed && this.weapon) S(this.wA, this.wB);
    return g;
  }

  draw(B) {
    if (!this.visible) return;
    const J = this.J, D = this.dir, b = this.b, s = this.scale, L = b.limb * s, P_ = this.parts, H = this.hollow;
    const col = this.col, hull = B.hull * (1 + this.flash * 1.4);
    let out = this.out;
    if (this.flash > 0) { const f = 1 + this.flash * 2.5; out = [out[0] * f, out[1] * f, out[2] * f]; }
    const seg = (a, c, r0, r1) => B.seg(a[0], a[1], a[2], c[0], c[1], c[2], r0, r1, col, 0, hull, out);
    const fil = (a, c) => B.seg(a[0], a[1], a[2], c[0], c[1], c[2], 0.007 * s, 0.007 * s, this.fil, 1);
    const tUw = D.tU, tSw = D.tS;

    if (this.coat) {
      const mx = (J.anL[0] + J.anR[0]) / 2, mz = (J.anL[2] + J.anR[2]) / 2, my = Math.min(J.anL[1], J.anR[1]) + 0.22 * s;
      B.shaped(mx, my, mz, J.pel[0], J.pel[1] + 0.04 * s, J.pel[2], 0.3 * s, 0.125 * s, tSw[0], tSw[1], tSw[2], 1, 0.85, col, 0, hull, out);
    }
    // torso, hips, neck, head
    B.shaped(J.pel[0] - tUw[0] * 0.02 * s, J.pel[1] - tUw[1] * 0.02 * s, J.pel[2] - tUw[2] * 0.02 * s,
      J.neck[0] - tUw[0] * 0.07 * s, J.neck[1] - tUw[1] * 0.07 * s, J.neck[2] - tUw[2] * 0.07 * s,
      b.waist * s, b.chest * s, tSw[0], tSw[1], tSw[2], 1.32, 0.84, col, 0, hull, out);
    seg(J.hpL, J.hpR, 0.078 * L, 0.078 * L);
    if (P_.head) {
      const hUw = D.hU, hSw = D.hS, hFw = D.hF, c = J.head;
      B.seg(J.neck[0] - tUw[0] * 0.05 * s, J.neck[1] - tUw[1] * 0.05 * s, J.neck[2] - tUw[2] * 0.05 * s,
        c[0] - hUw[0] * 0.04 * s, c[1] - hUw[1] * 0.04 * s, c[2] - hUw[2] * 0.04 * s, 0.036 * s, 0.034 * s, col, 0, hull, out);
      B.shaped(c[0] - hUw[0] * 0.03 * s, c[1] - hUw[1] * 0.03 * s, c[2] - hUw[2] * 0.03 * s,
        c[0] + hUw[0] * 0.05 * s, c[1] + hUw[1] * 0.05 * s, c[2] + hUw[2] * 0.05 * s,
        0.098 * s, 0.108 * s, hSw[0], hSw[1], hSw[2], 0.9, 1.02, col, 0, hull, out);
      if (this.eyeOpen > 0.02) {
        for (let sg = -1; sg <= 1; sg += 2) {
          const cx = c[0] + (hSw[0] * sg * 0.046 + hUw[0] * 0.012 + hFw[0] * 0.098) * s;
          const cy = c[1] + (hSw[1] * sg * 0.046 + hUw[1] * 0.012 + hFw[1] * 0.098) * s;
          const cz = c[2] + (hSw[2] * sg * 0.046 + hUw[2] * 0.012 + hFw[2] * 0.098) * s;
          let ex = hSw[0] * sg * 0.92 + hUw[0] * 0.4, ey = hSw[1] * sg * 0.92 + hUw[1] * 0.4, ez = hSw[2] * sg * 0.92 + hUw[2] * 0.4;
          const sx = ey * hFw[2] - ez * hFw[1], sy = ez * hFw[0] - ex * hFw[2], sz = ex * hFw[1] - ey * hFw[0];
          const el = 0.02 * s;
          B.shaped(cx - ex * el, cy - ey * el, cz - ez * el, cx + ex * el, cy + ey * el, cz + ez * el,
            0.0135 * s * this.eyeOpen, 0.0135 * s * this.eyeOpen, sx, sy, sz, 1, 0.4, this.eye, 1);
        }
      }
      if (this.collar) {
        const nx = J.neck[0] + D.tF[0] * 0.045 * s, ny = J.neck[1] + D.tF[1] * 0.045 * s - 0.005, nz = J.neck[2] + D.tF[2] * 0.045 * s;
        B.seg(nx - tSw[0] * 0.022 * s, ny, nz - tSw[2] * 0.022 * s, nx + tSw[0] * 0.022 * s, ny, nz + tSw[2] * 0.022 * s, 0.012 * s, 0.012 * s, EYE_WHITE, 0.9);
      }
    }
    // arms
    if (P_.aL) { seg(J.shL, J.elL, 0.044 * L, 0.037 * L); seg(J.elL, J.haL, 0.037 * L, 0.03 * L); }
    else if (H.aL) { fil(J.shL, J.elL); fil(J.elL, J.haL); }
    if (P_.aR) { seg(J.shR, J.elR, 0.044 * L, 0.037 * L); seg(J.elR, J.haR, 0.037 * L, 0.03 * L); }
    else if (H.aR) { fil(J.shR, J.elR); fil(J.elR, J.haR); }
    // legs
    const f = D.fwd, fl = 0.13 * s;
    if (P_.lL) {
      seg(J.hpL, J.knL, 0.068 * L, 0.05 * L); seg(J.knL, J.anL, 0.05 * L, 0.034 * L);
      B.seg(J.anL[0], J.anL[1] - 0.012, J.anL[2], J.anL[0] + f[0] * fl, J.anL[1] + f[1] * fl - 0.028 * s, J.anL[2] + f[2] * fl, 0.035 * L, 0.027 * L, col, 0, hull, out);
    } else if (H.lL) { fil(J.hpL, J.knL); fil(J.knL, J.anL); }
    if (P_.lR) {
      seg(J.hpR, J.knR, 0.068 * L, 0.05 * L); seg(J.knR, J.anR, 0.05 * L, 0.034 * L);
      B.seg(J.anR[0], J.anR[1] - 0.012, J.anR[2], J.anR[0] + f[0] * fl, J.anR[1] + f[1] * fl - 0.028 * s, J.anR[2] + f[2] * fl, 0.035 * L, 0.027 * L, col, 0, hull, out);
    } else if (H.lR) { fil(J.hpR, J.knR); fil(J.knR, J.anR); }

    if (this.tail && P_.head) {
      const t = this.tail;
      for (let i = 0; i < 5; i++) {
        const o = i * 3, r0 = (0.034 - i * 0.006) * s, r1 = (0.028 - i * 0.006) * s;
        B.seg(t[o], t[o + 1], t[o + 2], t[o + 3], t[o + 4], t[o + 5], r0, Math.max(0.004, r1), col, 0, hull, out);
      }
    }
    this._weapon(B, hull, out);
  }

  _weapon(B, hull, out) {
    const w = this.weapon; if (!w) return;
    const J = this.J, D = this.dir, s = this.scale, col = this.col, A = this.wA, T = this.wB, h = J.haR, d = D.wpn;
    const handOk = this.parts.aR || this.hollow.aR;
    if (w === 'blade') {
      if (this.armed && handOk) {
        B.seg(h[0] - d[0] * 0.1 * s, h[1] - d[1] * 0.1 * s, h[2] - d[2] * 0.1 * s, A[0], A[1], A[2], 0.017 * s, 0.017 * s, col, 0, hull, out);
        B.seg(A[0], A[1], A[2], T[0], T[1], T[2], 0.012 * s, 0.003 * s, [1.3, 1.3, 1.45], 1);
      } else if (this.sheath) {
        const p = J.hpL, x = p[0] + D.tS[0] * 0.07 * s, y = p[1] + 0.06 * s, z = p[2] + D.tS[2] * 0.07 * s, f = D.fwd;
        B.seg(x + f[0] * 0.16 * s, y + 0.07 * s, z + f[2] * 0.16 * s, x - f[0] * 0.62 * s, y - 0.24 * s, z - f[2] * 0.62 * s, 0.016 * s, 0.01 * s, col, 0, hull, out);
      }
    } else if (w === 'gun') {
      if (this.armed && handOk) {
        B.seg(A[0], A[1], A[2], T[0], T[1], T[2], 0.036 * s, 0.03 * s, col, 0, hull, out);
        const ux = D.tU[0] * 0.04 * s, uy = D.tU[1] * 0.04 * s, uz = D.tU[2] * 0.04 * s;
        B.seg(h[0] + d[0] * 0.14 * s - ux, h[1] + d[1] * 0.14 * s - uy, h[2] + d[2] * 0.14 * s - uz,
          h[0] + d[0] * 0.5 * s - ux, h[1] + d[1] * 0.5 * s - uy, h[2] + d[2] * 0.5 * s - uz, 0.03 * s, 0.03 * s, col, 0, hull, out);
      } else if (this.sheath) {
        const p = J.pel, n = J.neck, tf = D.tF, ts = D.tS;
        B.seg(p[0] - tf[0] * 0.14 * s - ts[0] * 0.1 * s, p[1] + 0.02 * s, p[2] - tf[2] * 0.14 * s - ts[2] * 0.1 * s,
          n[0] - tf[0] * 0.15 * s + ts[0] * 0.14 * s, n[1] + 0.06 * s, n[2] - tf[2] * 0.15 * s + ts[2] * 0.14 * s, 0.034 * s, 0.028 * s, col, 0, hull, out);
      }
    } else if (w === 'armblade') {
      if (this.armed && this.parts.aR) B.seg(A[0], A[1], A[2], T[0], T[1], T[2], 0.014 * s, 0.003 * s, this.eye, 1);
    } else if (w === 'staff') {
      if (this.armed && handOk) {
        B.seg(A[0], A[1], A[2], T[0], T[1], T[2], 0.011 * s, 0.011 * s, [1.6, 1.6, 1.7], 1);
        B.seg(T[0], T[1], T[2], T[0] + d[0] * 0.01, T[1] + d[1] * 0.01, T[2] + d[2] * 0.01, 0.045 * s, 0.045 * s, col, 0, hull, out);
      }
    }
  }
}
export { POSE };
