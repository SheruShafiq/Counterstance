import { G } from './g.js';
import { rand, pick } from './util.js';
import { Figure, EYE_WHITE, EYE_BLUE } from './figure.js';
import { POSE, ARC } from './poses.js';

export const C_WHITE = [2.6, 2.6, 2.9], C_VEE = [1.5, 0.75, 2.4], C_CLYDE = [3.0, 1.5, 0.45], C_BLUE = [0.3, 1.1, 3.4], C_WARM = [3.0, 1.2, 1.6];

// ------------------------------------------------------------------ the two of them
export class Hero {
  constructor(id) {
    this.id = id; this.name = id === 'vee' ? 'VEE' : 'CLYDE';
    this.fig = id === 'vee'
      ? new Figure({ build: 'vee', weapon: 'blade', tail: true, sheath: true })
      : new Figure({ build: 'clyde', weapon: 'gun', sheath: true });
    this.color = id === 'vee' ? C_VEE : C_CLYDE;
    this.lost = false;       // Clyde, later
    this.note = '';
    this.order = ['aL', 'lR', 'lL', 'aR'];   // the order limbs go
  }
  get guard() { return this.id === 'vee' ? POSE.veeGuard : POSE.clydeGuard; }
  get calm() { return this.id === 'vee' ? POSE.veeCalm : POSE.clydeCalm; }
  parryPose(i) {
    if (!this.fig.armed) return i % 2 ? POSE.meetR : POSE.meet;
    return this.id === 'vee' ? [POSE.veeParryMid, POSE.veeParryHi, POSE.veeParryLow][i % 3] : [POSE.clydeParryA, POSE.clydeParryB][i % 2];
  }
  missing() { const p = this.fig.parts; return this.order.filter((k) => !p[k]); }
  // take a limb; false when there is nothing left but the head
  lose(dx, dz) {
    const f = this.fig, k = this.order.find((q) => f.parts[q]);
    if (!k) return false;
    sever(f, k, dx, dz, 7);
    f.hollow[k] = true;      // the suit keeps the shape
    return true;
  }
  mendOne() {
    const f = this.fig, m = this.missing(); if (!m.length) return false;
    const k = m[m.length - 1];
    f.parts[k] = true; f.hollow[k] = false; f.flash = 1;
    const j = f.J[{ aL: 'elL', aR: 'elR', lL: 'knL', lR: 'knR' }[k]];
    for (let i = 0; i < 7; i++) {
      const a = [j[0] + rand(-1.2, 1.2), j[1] + rand(-0.6, 1.4), j[2] + rand(-1.2, 1.2)];
      G.fx.beam(a, j, 0.012, C_WHITE, 0.22);
    }
    G.fx.star(j[0], j[1], j[2], 0.5, C_WHITE, 0.16);
    return true;
  }
  restore() { const f = this.fig; for (const k of this.order) { f.parts[k] = true; f.hollow[k] = false; } f.parts.head = true; }
}

// ------------------------------------------------------------------ stored blows
export function store(n = 1) {
  G.stored = Math.min(G.maxStored, G.stored + n);
}

// direction helpers
export function dirTo(a, b) {
  let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l, l];
}
const localToWorld = (v, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };

// A blade smear in front of a figure, from the pose library's arc table.
export function smearFor(fig, yaw, arcName, col, dur = 0.13, scale = 1, gain = 1.7) {
  const a = ARC[arcName]; if (!a) return;
  const c = localToWorld(a.c, yaw), s = fig.scale * scale;
  G.fx.smear([fig.pos.x + c[0] * s, fig.pos.y + c[1] * s, fig.pos.z + c[2] * s], localToWorld(a.d0, yaw), localToWorld(a.dm, yaw), a.sweep, a.r0 * s, a.r1 * s, col, dur, gain);
}

// ------------------------------------------------------------------ the parry
// One composed moment: the light goes, sparks stay, the camera takes it, one note sounds.
// full = the player's parry. Partner parries are the same picture without touching the light.
export function parryMoment(def, src, n = 0, full = true, warm = false) {
  const f = def.fig, sf = src.fig;
  // meet point: between the two weapons
  const a = f.armed ? f.wB : f.J.haL, b = sf ? (sf.armed ? sf.wB : sf.J.haR) : null;
  let x, y, z;
  if (src.shotAt) { x = src.shotAt[0]; y = src.shotAt[1]; z = src.shotAt[2]; }
  else if (b) { x = (f.J.neck[0] * 0.55 + b[0] * 0.45); y = (f.J.neck[1] * 0.35 + b[1] * 0.65); z = (f.J.neck[2] * 0.55 + b[2] * 0.45); }
  else { x = a[0]; y = a[1]; z = a[2]; }
  const sx = src.pos ? src.pos.x : x, sz = src.pos ? src.pos.z : z;
  let dx = x - sx, dz = z - sz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const col = warm ? C_WARM : C_WHITE;
  const fx = G.fx;
  fx.star(x, y, z, full ? 1.5 : 0.8, col, 0.11);
  fx.spark(x, y, z, full ? 26 : 10, col, full ? 13 : 8, [dx * 0.4, 0.5, dz * 0.4], 1.1, 0.42, 0.04);
  fx.spark(x, y, z, full ? 10 : 4, warm ? [3, 2.2, 1.2] : [3.2, 2.2, 1.0], 6, null, 1, 0.6, 0.03);
  if (full) {
    if (!warm) G.post.dark(0.05);
    G.cam.punch([dx, 0.1, dz], 2.2, -2.5);
    fx.light(x, y, z, [1, 1, 1], 26, 0.12);
    G.audio.play(warm ? 'catch' : 'parry', { n });
  } else {
    G.audio.play('parry', { n: 2 + (n % 3), at: [x, y, z], vol: 0.5 });
    fx.light(x, y, z, [1, 1, 1], 10, 0.1);
  }
  f.flash = Math.max(f.flash, 0.7);
}

// ------------------------------------------------------------------ coming apart
// Throw one limb of a figure. Leaves fig.parts[part] false.
export function sever(fig, part, dx, dz, speed = 8, col) {
  if (!fig.parts[part]) return;
  const segs = fig.partSegs(part);
  fig.parts[part] = false;
  for (const s of segs) {
    G.fx.limb(s, dx * speed * rand(0.5, 1.2) + rand(-2, 2), rand(3, 7), dz * speed * rand(0.5, 1.2) + rand(-2, 2), { col: fig.col, out: fig.out });
  }
  const j = segs[0];
  G.fx.spark(j[0], j[1], j[2], 12, col || fig.eye, 7, [dx, 0.6, dz], 0.9, 0.5, 0.03);
}
// The head. Final.
export function behead(fig, dx, dz, speed = 7) {
  if (!fig.parts.head) return;
  const J = fig.J, D = fig.dir, s = fig.scale;
  fig.parts.head = false;
  const c = J.head;
  G.fx.limb([c[0] - D.hU[0] * 0.03 * s, c[1] - D.hU[1] * 0.03 * s, c[2] - D.hU[2] * 0.03 * s, c[0] + D.hU[0] * 0.05 * s, c[1] + D.hU[1] * 0.05 * s, c[2] + D.hU[2] * 0.05 * s, 0.098 * s, 0.108 * s],
    dx * speed + rand(-1.5, 1.5), rand(6, 9), dz * speed + rand(-1.5, 1.5), { head: { t: 0, eye: fig.eye.slice() }, col: fig.col, out: fig.out, life: 14 });
  G.fx.spark(c[0], c[1], c[2], 22, fig.eye, 9, [dx * 0.3, 1, dz * 0.3], 0.8, 0.7, 0.035);
  G.fx.star(c[0], c[1], c[2], 1.1, C_WHITE, 0.12);
}
// What is left falls down in pieces.
export function collapse(fig, dx, dz, speed = 3) {
  for (const k of ['aL', 'aR', 'lL', 'lR']) if (fig.parts[k]) {
    for (const s of fig.partSegs(k)) G.fx.limb(s, dx * speed + rand(-1.5, 1.5), rand(0.5, 3), dz * speed + rand(-1.5, 1.5), { col: fig.col, out: fig.out });
    fig.parts[k] = false;
  }
  const t = fig.partSegs('torso')[0];
  G.fx.limb(t, dx * speed, rand(1, 2.5), dz * speed, { col: fig.col, out: fig.out, wide: 1.32 });
  fig.visible = false;
}

// ------------------------------------------------------------------ what the heroes' weapons look and sound like
export function slashFx(fig, yaw, idx, col = C_VEE, quiet = false) {
  smearFor(fig, yaw, ['vee1', 'vee2', 'vee3'][idx], col, idx === 2 ? 0.17 : 0.13);
  G.audio.play('slash', quiet ? { at: [fig.pos.x, fig.pos.y + 1, fig.pos.z], vol: 0.5 } : { vol: idx === 2 ? 1 : 0.8 });
}
// Shotgun: returns per-enemy pellet counts. from = muzzle, dir = unit aim.
export function blastFx(from, dir, o = {}) {
  const fx = G.fx, n = o.pellets || 10, spread = o.spread || 0.085, range = o.range || 34, W = G.world;
  const hits = new Map();
  fx.star(from[0], from[1], from[2], o.big ? 2.6 : 1.5, C_CLYDE, 0.09);
  fx.spark(from[0], from[1], from[2], o.big ? 40 : 16, C_CLYDE, o.big ? 22 : 16, dir, 0.35, 0.3, 0.04, 6);
  fx.light(from[0], from[1], from[2], [1, 0.7, 0.35], o.big ? 60 : 34, 0.1);
  for (let i = 0; i < n; i++) {
    let dx = dir[0] + rand(-spread, spread), dy = dir[1] + rand(-spread, spread) * 0.7, dz = dir[2] + rand(-spread, spread);
    const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let best = range, hitE = null;
    const wh = W.ray(from[0], from[1], from[2], dx, dy, dz, range, true);
    if (wh) best = wh.t;
    if (!o.noEnemies) for (const e of G.enemies) {
      if (e.dead || (!e.hostile && !o.all)) continue;
      const cx = e.pos.x - from[0], cy = e.pos.y + 1.0 * e.fig.scale - from[1], cz = e.pos.z - from[2];
      const along = cx * dx + cy * dy + cz * dz;
      if (along < 0 || along > best) continue;
      const miss = Math.hypot(cx - dx * along, (cy - dy * along) * 0.6, cz - dz * along);
      if (miss < 0.55 * e.fig.scale) { best = along; hitE = e; }
    }
    const ex = from[0] + dx * best, ey = from[1] + dy * best, ez = from[2] + dz * best;
    if (i % 2 === 0 || o.big) fx.beam(from, [ex, ey, ez], 0.016, [2.6, 1.6, 0.7], 0.07);
    if (hitE) hits.set(hitE, (hits.get(hitE) || 0) + 1);
    else if (wh && best === wh.t) {
      fx.spark(ex, ey, ez, 3, [2.4, 1.6, 0.8], 5, [wh.nx, wh.ny + 0.3, wh.nz], 0.8, 0.3, 0.025);
      if (wh.box && wh.box.brk) W.smash(wh.box, dx, 0.3, dz, 1);
    }
  }
  G.audio.play('shot', o.quiet ? { at: from, vol: 0.55 } : {});
  return hits;
}

export { EYE_WHITE, EYE_BLUE, pick };
