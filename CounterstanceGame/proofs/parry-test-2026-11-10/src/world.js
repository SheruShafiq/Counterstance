import * as THREE from 'three';
import { G } from './g.js';
import { rand } from './util.js';

// ------------------------------------------------------------------ materials
let MATS = null;
export function mats() {
  if (MATS) return MATS;
  const win = windowTexture();
  MATS = {
    wall: new THREE.MeshLambertMaterial({ vertexColors: true }),
    bldg: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveMap: win, emissiveIntensity: 1.25 }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    sky: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }),
    glass: new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  };
  return MATS;
}
function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
  const pal = ['#ffb86b', '#ffd9a0', '#ff9a52', '#9fe8ff', '#d7f4ff', '#ff5fa2', '#b48cff', '#ffe9c4'];
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const lit = r();
    if (lit > 0.42) continue;
    const col = pal[(r() * pal.length) | 0];
    x.globalAlpha = 0.25 + r() * 0.75;
    x.fillStyle = col;
    const px = i * 32 + 7, py = j * 32 + 8, w = 18, h = 17;
    x.fillRect(px, py, w, h);
    if (r() < 0.35) { x.globalAlpha = 0.85; x.fillStyle = '#000'; x.fillRect(px, py, w, h * (0.3 + r() * 0.5)); }   // blind half down
    if (r() < 0.2) { x.globalAlpha = 0.9; x.fillStyle = '#000'; x.fillRect(px + 6 + r() * 5, py + 6, 5, 11); }     // someone at the window
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------ signs
const FONT = '"Bahnschrift","DIN Alternate","Arial Narrow",Arial,sans-serif';
export function signTexture(lines, o = {}) {
  if (typeof lines === 'string') lines = [lines];
  const px = o.px || 96, weight = o.weight || 600, pad = o.pad !== undefined ? o.pad : px * 0.5, gap = o.gap || 1.18;
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = (l) => `${l.weight || weight} ${Math.round(px * (l.s || 1))}px ${o.font || FONT}`;
  const L = lines.map((l) => (typeof l === 'string' ? { t: l } : l));
  let w = 0, h = pad * 2;
  for (const l of L) { x.font = font(l); l.w = x.measureText(l.t).width + (l.t.length - 1) * (o.track || 0); w = Math.max(w, l.w); l.h = px * (l.s || 1) * gap; h += l.h; }
  c.width = Math.min(2048, Math.ceil(w + pad * 2)); c.height = Math.min(2048, Math.ceil(h));
  if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, c.width, c.height); }
  if (o.frame) { x.strokeStyle = o.frame; x.lineWidth = px * 0.05; x.strokeRect(px * 0.12, px * 0.12, c.width - px * 0.24, c.height - px * 0.24); }
  let y = pad;
  for (const l of L) {
    x.font = font(l); x.textBaseline = 'middle';
    x.fillStyle = l.c || o.color || '#fff';
    x.globalAlpha = l.a !== undefined ? l.a : 1;
    const tx = o.align === 'left' ? pad : (c.width - l.w) / 2;
    if (o.glow !== false) { x.shadowColor = l.c || o.color || '#fff'; x.shadowBlur = px * 0.22; }
    if (o.track) { let cx = tx; for (const ch of l.t) { x.fillText(ch, cx, y + l.h / 2); cx += x.measureText(ch).width + o.track; } }
    else x.fillText(l.t, tx, y + l.h / 2);
    y += l.h;
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData.aspect = c.width / c.height;
  return t;
}

// ------------------------------------------------------------------ static geometry buckets
const FACES = [
  // normal, 4 corners (as unit offsets), axis indices for u (horizontal) on side faces
  { n: [1, 0, 0], c: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], u: 2, us: -1 },
  { n: [-1, 0, 0], c: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], u: 2, us: 1 },
  { n: [0, 0, 1], c: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], u: 0, us: 1 },
  { n: [0, 0, -1], c: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], u: 0, us: -1 },
  { n: [0, 1, 0], c: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], top: 1 },
  { n: [0, -1, 0], c: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], top: 1 },
];
class Bucket {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; this.v = 0; }
  box(cx, cy, cz, sx, sy, sz, col, uv) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    for (const f of FACES) {
      for (const k of f.c) {
        const px = cx + k[0] * hx, py = cy + k[1] * hy, pz = cz + k[2] * hz;
        this.p.push(px, py, pz); this.n.push(f.n[0], f.n[1], f.n[2]);
        let s = 1;
        if (uv && uv.shade) s = f.n[1] > 0 ? 1.15 : f.n[1] < 0 ? 0.5 : 1;
        this.c.push(col[0] * s, col[1] * s, col[2] * s);
        if (uv && uv.win && !f.top) {
          const h = f.u === 0 ? px : pz;
          this.uv.push((h * f.us) / uv.win + uv.ou, py / uv.floor + uv.ov);
        } else this.uv.push(0.004, 0.004);
      }
      const v = this.v; this.i.push(v, v + 1, v + 2, v, v + 2, v + 3); this.v += 4;
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    return g;
  }
}

const propCache = new Map();

// ------------------------------------------------------------------ the world: colliders + scenery
export class World {
  constructor() {
    this.boxes = [];
    this.group = new THREE.Group();
    this.buckets = {};
    this.use = [];          // things you can press E on
    this.ticks = [];        // per-frame callbacks (flicker, pulses)
    this.reflect = [];      // meshes that show in the wet floor
    this.textures = [];
    this.points = {};       // named places
    this.limbs = null;      // optional fn(batch) for set dressing drawn as bodies
    this.bound = null;      // {x0,x1,z0,z1}
  }
  // ---- building ----
  bucket(k) { return this.buckets[k] || (this.buckets[k] = new Bucket()); }
  // static box. mat: wall | bldg | neon | sky
  box(mat, cx, cy, cz, sx, sy, sz, col, o = {}) {
    this.bucket(mat).box(cx, cy, cz, sx, sy, sz, col, o.uv || (mat === 'wall' ? { shade: 1 } : null));
    if (o.solid !== false && mat !== 'neon' && mat !== 'sky') return this.solid(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2);
    return null;
  }
  solid(x0, y0, z0, x1, y1, z1, extra) {
    const b = { x0, y0, z0, x1, y1, z1, solid: true, brk: null };
    if (extra) Object.assign(b, extra);
    this.boxes.push(b); return b;
  }
  neon(cx, cy, cz, sx, sy, sz, col) { this.bucket('neon').box(cx, cy, cz, sx, sy, sz, col, null); }
  // A lettered sign. ry = facing. h = height in metres.
  sign(text, x, y, z, ry, h, o = {}) {
    const tex = signTexture(text, o); this.textures.push(tex);
    const g = o.gain !== undefined ? o.gain : 1.7;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(g, g, g), side: o.double ? THREE.DoubleSide : THREE.FrontSide, fog: o.fog !== false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * tex.userData.aspect, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry;
    if (o.rx) mesh.rotation.x = o.rx;
    this.group.add(mesh);
    if (o.reflect !== false) this.reflect.push(mesh);
    if (o.flick) {
      let t = rand(0, 5), on = 1;
      this.ticks.push((dt) => { t -= dt; if (t < 0) { on = on > 0.5 ? rand(0.05, 0.4) : 1; t = on < 0.5 ? rand(0.03, 0.14) : rand(0.4, 5) * (1 / o.flick); } m.color.setScalar(g * on); });
    }
    mesh.userData.w = h * tex.userData.aspect;
    return mesh;
  }
  // A screen whose text can change.
  screen(x, y, z, ry, w, h, o = {}) {
    const c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 * h / w);
    const ctx = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; this.textures.push(tex);
    const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; this.group.add(mesh); this.reflect.push(mesh);
    const scr = {
      mesh, lines: [],
      set(lines, opt = {}) {
        this.lines = lines;
        ctx.fillStyle = opt.bg || '#06101c'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = opt.bar || '#c8102e'; ctx.fillRect(0, 0, c.width, 54);
        ctx.fillStyle = '#fff'; ctx.font = `700 30px ${FONT}`; ctx.textBaseline = 'middle';
        ctx.fillText(opt.head || 'DOME 4 PUBLIC FEED', 22, 28);
        ctx.textAlign = 'right'; ctx.fillText(opt.time || '', c.width - 22, 28); ctx.textAlign = 'left';
        let y = 96;
        for (const l of lines) {
          const o2 = typeof l === 'string' ? { t: l } : l;
          const px = o2.px || 44;
          ctx.font = `${o2.w || 600} ${px}px ${FONT}`; ctx.fillStyle = o2.c || '#eaf4ff';
          // wrap
          const words = o2.t.split(' '); let line = '';
          for (const wd of words) {
            const test = line ? line + ' ' + wd : wd;
            if (ctx.measureText(test).width > c.width - 44 && line) { ctx.fillText(line, 22, y); y += px * 1.2; line = wd; } else line = test;
          }
          ctx.fillText(line, 22, y); y += px * 1.5;
        }
        tex.needsUpdate = true;
      },
    };
    scr.set(o.lines || [], o);
    return scr;
  }

  // Breakable furniture. spec = [[mat, cx,cy,cz, sx,sy,sz, col], ...] around the origin, feet at y=0.
  prop(kind, spec, x, y, z, size, o = {}) {
    let geos = propCache.get(kind);
    if (!geos) {
      const bk = {};
      for (const s of spec) { (bk[s[0]] || (bk[s[0]] = new Bucket())).box(s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[0] === 'wall' ? { shade: 1 } : null); }
      geos = {}; for (const k in bk) geos[k] = bk[k].geometry();
      propCache.set(kind, geos);
    }
    const grp = new THREE.Group();
    const M = mats();
    for (const k in geos) grp.add(new THREE.Mesh(geos[k], M[k]));
    grp.position.set(x, y, z);
    if (o.ry) grp.rotation.y = o.ry;
    this.group.add(grp);
    let sx = size[0], sz = size[2];
    if (o.ry && Math.abs(Math.sin(o.ry)) > 0.7) { sx = size[2]; sz = size[0]; }
    const b = this.solid(x - sx / 2, y, z - sz / 2, x + sx / 2, y + size[1], z + sz / 2);
    b.brk = { mesh: grp, hp: o.hp || 1, col: o.col || [0.05, 0.045, 0.08], glow: o.glow || null, kind, n: o.n || 10, big: Math.max(size[0], size[1], size[2]) };
    if (o.soft) b.solid = false;       // can be broken but does not block
    b.soft = !!o.soft;
    return b;
  }

  finish(o = {}) {
    const M = mats();
    for (const k in this.buckets) {
      const mesh = new THREE.Mesh(this.buckets[k].geometry(), M[k]);
      this.group.add(mesh);
      if (k === 'neon' || k === 'bldg') this.reflect.push(mesh);
    }
    this.buckets = {};
    if (o.floor !== false) {
      // wet ground: the scenery mirrored underneath a dark, slightly clear floor
      const mir = new THREE.Group(); mir.scale.y = -1;
      for (const m of this.reflect) {
        const c = m.clone(); c.renderOrder = -2;
        if (m.material.transparent) { c.material = m.material.clone(); c.material.opacity = 0.9; }
        mir.add(c);
      }
      this.group.add(mir);
      const fm = new THREE.MeshBasicMaterial({ color: o.floorColor || 0x05040c, transparent: true, opacity: o.floorOpacity || 0.84 });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(o.floorSize || 1400, o.floorSize || 1400), fm);
      floor.rotation.x = -Math.PI / 2; floor.position.set(o.floorX || 0, 0, o.floorZ || 0); floor.renderOrder = -1;
      this.group.add(floor);
    }
  }
  dispose() {
    this.group.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.userData.shared) { let cached = false; for (const g of propCache.values()) for (const k in g) if (g[k] === o.geometry) cached = true; if (!cached) o.geometry.dispose(); } });
    for (const t of this.textures) t.dispose();
  }
  tick(dt) { for (const f of this.ticks) f(dt); }

  // ---- queries ----
  floorAt(x, z, yMax) {
    let f = 0;
    const B = this.boxes;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.solid && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= yMax && b.y1 > f) f = b.y1;
    }
    return f;
  }
  // nearest hit along a ray. Returns {t, nx, ny, nz, box} (box null for the ground) or null.
  ray(ox, oy, oz, dx, dy, dz, max, soft = false) {
    let best = max, hit = null, hnx = 0, hny = 0, hnz = 0;
    if (dy < -1e-6) { const t = -oy / dy; if (t > 0 && t < best) { best = t; hit = 'ground'; hny = 1; } }
    const B = this.boxes;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (!b.solid && !(soft && b.brk)) continue;
      let t1 = (b.x0 - ox) * ix, t2 = (b.x1 - ox) * ix; let ax = 0;
      let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
      t1 = (b.y0 - oy) * iy; t2 = (b.y1 - oy) * iy;
      let lo = Math.min(t1, t2), hi = Math.max(t1, t2);
      if (lo > tmin) { tmin = lo; ax = 1; } if (hi < tmax) tmax = hi;
      t1 = (b.z0 - oz) * iz; t2 = (b.z1 - oz) * iz;
      lo = Math.min(t1, t2); hi = Math.max(t1, t2);
      if (lo > tmin) { tmin = lo; ax = 2; } if (hi < tmax) tmax = hi;
      if (tmax >= Math.max(tmin, 0) && tmin > 0 && tmin < best) {
        best = tmin; hit = b; hnx = hny = hnz = 0;
        if (ax === 0) hnx = dx > 0 ? -1 : 1; else if (ax === 1) hny = dy > 0 ? -1 : 1; else hnz = dz > 0 ? -1 : 1;
      }
    }
    if (!hit) return null;
    return { t: best, nx: hnx, ny: hny, nz: hnz, box: hit === 'ground' ? null : hit };
  }

  // Move a standing capsule {pos, vel, r, h}. Sets grounded, wallN, hitBox, hitSpeed.
  move(b, dt) {
    const p = b.pos, v = b.vel, r = b.r, h = b.h, B = this.boxes, eps = 0.001;
    const step = b.grounded ? 0.5 : (b.mantle || 0.75);
    b.wallN = null; b.hitBox = null; b.hitSpeed = 0;
    let stepTo = -1;
    // x
    let nx = p.x + v.x * dt;
    for (let i = 0; i < B.length; i++) {
      const o = B[i];
      if (!o.solid || p.y + 0.02 >= o.y1 || p.y + h <= o.y0 || p.z + r <= o.z0 || p.z - r >= o.z1 || nx + r <= o.x0 || nx - r >= o.x1) continue;
      if (o.y1 - p.y <= step && !b.noStep) { if (o.y1 > stepTo) stepTo = o.y1; continue; }
      const left = p.x <= (o.x0 + o.x1) / 2;
      nx = left ? o.x0 - r - eps : o.x1 + r + eps;
      b.wallN = [left ? -1 : 1, 0]; b.hitBox = o; b.hitSpeed = Math.abs(v.x); v.x = 0;
    }
    p.x = nx;
    // z
    let nz = p.z + v.z * dt;
    for (let i = 0; i < B.length; i++) {
      const o = B[i];
      if (!o.solid || p.y + 0.02 >= o.y1 || p.y + h <= o.y0 || p.x + r <= o.x0 || p.x - r >= o.x1 || nz + r <= o.z0 || nz - r >= o.z1) continue;
      if (o.y1 - p.y <= step && !b.noStep) { if (o.y1 > stepTo) stepTo = o.y1; continue; }
      const near = p.z <= (o.z0 + o.z1) / 2;
      nz = near ? o.z0 - r - eps : o.z1 + r + eps;
      if (Math.abs(v.z) > b.hitSpeed) { b.wallN = [0, near ? -1 : 1]; b.hitBox = o; b.hitSpeed = Math.abs(v.z); }
      v.z = 0;
    }
    p.z = nz;
    if (stepTo > p.y) { p.y = stepTo; if (v.y < 0) v.y = 0; b.stepped = true; } else b.stepped = false;
    // y
    let ny = p.y + v.y * dt;
    b.grounded = false; b.ground = null;
    if (ny <= 0) { ny = 0; if (v.y < 0) v.y = 0; b.grounded = true; }
    for (let i = 0; i < B.length; i++) {
      const o = B[i];
      if (!o.solid || p.x + r <= o.x0 || p.x - r >= o.x1 || p.z + r <= o.z0 || p.z - r >= o.z1) continue;
      if (v.y <= 0 && p.y >= o.y1 - 0.03 && ny <= o.y1) { ny = o.y1; v.y = 0; b.grounded = true; b.ground = o; }
      else if (v.y > 0 && p.y + h <= o.y0 + 0.03 && ny + h > o.y0) { ny = o.y0 - h; v.y = 0; }
    }
    p.y = ny;
    const bd = this.bound;
    if (bd) {
      // the edge of a place is a wall like any other: you can run along it
      const edge = (nx, nz, sp) => { if (!b.wallN || sp > b.hitSpeed) { b.wallN = [nx, nz]; b.hitSpeed = sp; } };
      if (p.x < bd.x0) { p.x = bd.x0; if (v.x < 0) { edge(1, 0, -v.x); v.x = 0; } } else if (p.x > bd.x1) { p.x = bd.x1; if (v.x > 0) { edge(-1, 0, v.x); v.x = 0; } }
      if (p.z < bd.z0) { p.z = bd.z0; if (v.z < 0) { edge(0, 1, -v.z); v.z = 0; } } else if (p.z > bd.z1) { p.z = bd.z1; if (v.z > 0) { edge(0, -1, v.z); v.z = 0; } }
    }
  }

  // is there something solid over a body's head (can it stand up?)
  lowCeiling(b, h) {
    const p = b.pos, r = b.r, B = this.boxes;
    for (let i = 0; i < B.length; i++) {
      const o = B[i];
      if (o.solid && p.x + r > o.x0 && p.x - r < o.x1 && p.z + r > o.z0 && p.z - r < o.z1 && o.y0 < p.y + h && o.y1 > p.y + 0.72) return true;
    }
    return false;
  }

  // ---- breaking things ----
  smash(b, dx = 0, dy = 0.4, dz = 0, force = 1) {
    const k = b.brk; if (!k || k.dead) return false;
    k.hp -= force;
    if (k.hp > 0) return false;
    k.dead = true; b.solid = false;
    const i = this.boxes.indexOf(b); if (i >= 0) this.boxes.splice(i, 1);
    k.mesh.visible = false;
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
    G.fx.chunk(cx, cy, cz, k.n, k.big * 0.3, k.col, 5 + force * 2, [dx, dy, dz]);
    if (k.glow) { G.fx.spark(cx, cy, cz, 16, k.glow, 7, null, 1, 0.6, 0.03); G.fx.light(cx, cy, cz, k.glow, 14, 0.2); }
    G.audio && G.audio.play(k.glow ? 'glass' : 'break', { at: [cx, cy, cz] });
    if (k.on) k.on();
    return true;
  }
  // break everything breakable within r of a point
  blast(x, y, z, r, dx = 0, dy = 0.5, dz = 0, force = 1) {
    let n = 0;
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      const b = this.boxes[i]; if (!b.brk) continue;
      const cx = Math.max(b.x0, Math.min(x, b.x1)), cy = Math.max(b.y0, Math.min(y, b.y1)), cz = Math.max(b.z0, Math.min(z, b.z1));
      if ((cx - x) ** 2 + (cy - y) ** 2 + (cz - z) ** 2 <= r * r) {
        let ddx = dx, ddz = dz;
        if (!dx && !dz) { ddx = (b.x0 + b.x1) / 2 - x; ddz = (b.z0 + b.z1) / 2 - z; const l = Math.hypot(ddx, ddz) || 1; ddx /= l; ddz /= l; }
        if (this.smash(b, ddx, dy, ddz, force)) n++;
      }
    }
    return n;
  }
}

// ------------------------------------------------------------------ furniture catalogue
const D = [0.03, 0.028, 0.05], D2 = [0.05, 0.04, 0.075], D3 = [0.022, 0.02, 0.036];
export const PROPS = {
  crate: { size: [0.9, 0.9, 0.9], spec: [['wall', 0, 0.45, 0, 0.9, 0.9, 0.9, D2], ['neon', 0, 0.45, 0.455, 0.5, 0.06, 0.01, [0.9, 0.5, 0.1]]], n: 9 },
  table: { size: [1.3, 0.78, 1.3], spec: [['wall', 0, 0.74, 0, 1.3, 0.07, 1.3, D2], ['wall', 0, 0.36, 0, 0.14, 0.72, 0.14, D], ['wall', 0, 0.03, 0, 0.6, 0.06, 0.6, D], ['neon', 0, 0.8, 0, 0.1, 0.05, 0.1, [2.2, 1.3, 0.5]]], n: 10 },
  stool: { size: [0.42, 0.7, 0.42], spec: [['wall', 0, 0.66, 0, 0.42, 0.08, 0.42, D2], ['wall', 0, 0.32, 0, 0.08, 0.64, 0.08, D]], n: 5 },
  bench: { size: [2.2, 0.5, 0.6], spec: [['wall', 0, 0.44, 0, 2.2, 0.08, 0.6, D2], ['wall', -0.9, 0.2, 0, 0.1, 0.4, 0.5, D], ['wall', 0.9, 0.2, 0, 0.1, 0.4, 0.5, D]], n: 9 },
  pew: { size: [3.4, 1.0, 0.7], spec: [['wall', 0, 0.44, 0.05, 3.4, 0.08, 0.5, D2], ['wall', 0, 0.6, -0.28, 3.4, 0.9, 0.08, D2], ['wall', -1.65, 0.3, 0, 0.1, 0.6, 0.6, D], ['wall', 1.65, 0.3, 0, 0.1, 0.6, 0.6, D]], n: 14 },
  stall: { size: [2.8, 2.5, 1.6], spec: [['wall', 0, 0.5, 0, 2.8, 1.0, 1.4, D2], ['wall', -1.3, 1.6, 0, 0.08, 1.4, 0.08, D], ['wall', 1.3, 1.6, 0, 0.08, 1.4, 0.08, D], ['wall', 0, 2.36, 0.1, 3.0, 0.1, 1.9, [0.09, 0.03, 0.06]], ['neon', 0, 2.24, 0.98, 2.6, 0.05, 0.04, [2.4, 0.5, 1.1]], ['neon', -0.6, 1.08, 0.3, 0.3, 0.14, 0.3, [1.6, 1.1, 0.3]], ['neon', 0.5, 1.07, 0.2, 0.4, 0.12, 0.3, [0.3, 1.5, 1.7]]], n: 22, glow: [2.4, 0.5, 1.1] },
  vend: { size: [1.1, 2.0, 0.8], spec: [['wall', 0, 1.0, 0, 1.1, 2.0, 0.8, D2], ['neon', 0, 1.2, 0.405, 0.85, 1.3, 0.01, [0.35, 1.3, 1.6]], ['neon', 0, 0.3, 0.405, 0.6, 0.12, 0.01, [1.8, 1.6, 1.2]]], n: 16, glow: [0.5, 1.6, 2.0] },
  barrel: { size: [0.7, 1.0, 0.7], spec: [['wall', 0, 0.5, 0, 0.7, 1.0, 0.7, D], ['neon', 0, 0.75, 0, 0.72, 0.04, 0.72, [1.6, 0.9, 0.1]]], n: 8 },
  barrier: { size: [3.6, 1.05, 0.3], spec: [['wall', 0, 0.9, 0, 3.6, 0.22, 0.12, [0.1, 0.07, 0.02]], ['wall', -1.6, 0.4, 0, 0.12, 0.8, 0.3, D], ['wall', 1.6, 0.4, 0, 0.12, 0.8, 0.3, D], ['neon', 0, 0.9, 0.065, 3.4, 0.07, 0.01, [2.2, 1.2, 0.1]]], n: 10, glow: [2.2, 1.2, 0.1] },
  rail: { size: [2.0, 1.0, 0.1], spec: [['wall', 0, 0.96, 0, 2.0, 0.07, 0.07, D2], ['wall', -0.9, 0.5, 0, 0.05, 1.0, 0.05, D], ['wall', 0.9, 0.5, 0, 0.05, 1.0, 0.05, D], ['wall', 0, 0.5, 0, 0.05, 1.0, 0.05, D], ['neon', 0, 0.06, 0, 2.0, 0.03, 0.03, [0.3, 1.2, 1.5]]], n: 8 },
  panel: { size: [2.0, 2.6, 0.12], spec: [['wall', 0, 1.3, 0, 2.0, 2.6, 0.12, D2], ['neon', 0, 2.5, 0.065, 1.8, 0.03, 0.01, [1.4, 0.3, 0.8]]], n: 12 },
  lamp: { size: [0.3, 2.4, 0.3], spec: [['wall', 0, 1.1, 0, 0.07, 2.2, 0.07, D], ['wall', 0, 0.04, 0, 0.36, 0.08, 0.36, D], ['neon', 0, 2.3, 0, 0.3, 0.26, 0.3, [2.6, 1.9, 1.0]]], n: 6, glow: [2.6, 1.9, 1.0] },
  speaker: { size: [1.2, 1.9, 0.9], spec: [['wall', 0, 0.95, 0, 1.2, 1.9, 0.9, D3], ['neon', 0, 1.35, 0.455, 0.7, 0.7, 0.01, [0.2, 0.1, 0.4]], ['neon', 0, 0.5, 0.455, 0.5, 0.5, 0.01, [0.2, 0.1, 0.4]]], n: 14 },
  shelf: { size: [2.2, 2.2, 0.4], spec: [['wall', 0, 1.1, -0.15, 2.2, 2.2, 0.08, D], ['wall', 0, 0.7, 0, 2.2, 0.05, 0.36, D2], ['wall', 0, 1.3, 0, 2.2, 0.05, 0.36, D2], ['wall', 0, 1.9, 0, 2.2, 0.05, 0.36, D2],
    ['neon', -0.8, 0.86, 0, 0.08, 0.26, 0.08, [1.7, 0.5, 0.2]], ['neon', -0.5, 0.86, 0, 0.08, 0.26, 0.08, [0.3, 1.4, 0.6]], ['neon', -0.1, 0.84, 0, 0.08, 0.22, 0.08, [0.4, 0.8, 2.0]], ['neon', 0.4, 0.86, 0, 0.08, 0.26, 0.08, [1.8, 1.4, 0.3]], ['neon', 0.8, 0.85, 0, 0.08, 0.24, 0.08, [1.8, 0.3, 1.0]],
    ['neon', -0.7, 1.46, 0, 0.08, 0.26, 0.08, [0.4, 0.8, 2.0]], ['neon', -0.2, 1.45, 0, 0.08, 0.24, 0.08, [1.8, 0.3, 1.0]], ['neon', 0.3, 1.46, 0, 0.08, 0.26, 0.08, [1.7, 0.5, 0.2]], ['neon', 0.7, 1.46, 0, 0.08, 0.26, 0.08, [0.3, 1.4, 0.6]]], n: 18, glow: [1.6, 1.2, 1.8] },
  bar: { size: [3.0, 1.1, 0.8], spec: [['wall', 0, 0.52, 0, 3.0, 1.04, 0.7, D2], ['wall', 0, 1.07, 0, 3.1, 0.06, 0.86, [0.07, 0.05, 0.1]], ['neon', 0, 0.12, 0.36, 3.0, 0.04, 0.01, [2.2, 0.4, 1.2]]], n: 18, hp: 2 },
  glass: { size: [2.0, 2.4, 0.08], spec: [['neon', 0, 1.2, 0, 2.0, 2.4, 0.03, [0.05, 0.12, 0.16]], ['neon', 0, 2.38, 0, 2.0, 0.03, 0.05, [0.5, 1.4, 1.8]], ['neon', 0, 0.02, 0, 2.0, 0.03, 0.05, [0.5, 1.4, 1.8]]], n: 4, glow: [0.9, 1.6, 2.2] },
  kiosk: { size: [1.3, 2.3, 1.0], spec: [['wall', 0, 1.15, 0, 1.3, 2.3, 1.0, D2], ['neon', 0, 2.34, 0, 1.4, 0.06, 1.1, [0.3, 1.2, 1.6]]], n: 16, hp: 99 },
  bed: { size: [2.0, 0.5, 1.5], spec: [['wall', 0, 0.2, 0, 2.0, 0.24, 1.5, D], ['wall', 0, 0.4, 0, 1.96, 0.18, 1.46, [0.09, 0.08, 0.13]], ['wall', -0.7, 0.54, 0.35, 0.5, 0.1, 0.4, [0.14, 0.13, 0.18]], ['wall', -0.7, 0.54, -0.35, 0.5, 0.1, 0.4, [0.14, 0.13, 0.18]]], n: 12, hp: 99 },
  bench2: { size: [2.6, 0.9, 0.9], spec: [['wall', 0, 0.82, 0, 2.6, 0.1, 0.9, D2], ['wall', -1.2, 0.4, 0, 0.1, 0.8, 0.8, D], ['wall', 1.2, 0.4, 0, 0.1, 0.8, 0.8, D], ['neon', 0.6, 0.9, 0, 0.5, 0.03, 0.3, [0.4, 1.5, 1.8]]], n: 12, hp: 99 },
};
export function addProp(w, kind, x, y, z, o = {}) {
  const k = PROPS[kind];
  return w.prop(kind, k.spec, x, y, z, k.size, { n: k.n, glow: k.glow, hp: k.hp, ...o });
}
