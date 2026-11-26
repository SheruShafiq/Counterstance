// Pod Row's street, where the fall onto Tombaugh ends and the two windows are chosen (the prologue's first memory, js/prologue.js; the
// fall, js/webgpu/fall.js). On the WebGPU renderer (behind ?gpu=1); the old renderer keeps js/descent.js street().
// Its architecture (design sheet, approved 2026-11-23: https://claude.ai/artifact/Pzr6oKaKDzDnHvDnVDhGz8). Pod Row is named for the belly
// pods on its mothers; it is the young families' street on the town's cold edge, 1.1 km from the Heart. Every shape follows from living
// there: the ground is ice at 40 K, so the houses stand on insulated legs over the street's deck and the open space under them is the
// market; the only warmth comes down the heat main, so the main runs down the middle of the street on trestles and the houses crowd it,
// tapping it with pipes overhead; Pod Row is far from the Heart, so its houses are cheap, thickly clad, rooms added on top as children
// come; they are cast from Pluto's own red-brown organics on black carbon frames, corners rounded, openings round; there is no daylight
// worth the name, so the houses are the street's light, bands of translucent panel glowing amber, grow lamps magenta in the windows;
// the whole town fits under one dome, so lots are narrow and the houses go up, galleries and outside stairs on the street.
// The street's frame: its origin before the two homes, x across it (house fronts at ±17 m), -z up it toward the homes (north-west), y up
// from the deck. Handles the windows' memory drives: f.winL / f.winR (the windows' colour), f.glowL / f.glowR, f.beatL / f.beatR.
import { Sprites } from './sprites.js';
import { Surface } from './surface.js';
import { Air } from './air.js';
import { Windows } from './windows.js';

const lcg = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// a box with rounded edges (a cast panel's), as arrays to merge: w x h x d, edge radius r
function rbox(THREE, w, h, d, r) {
  const k = 2, s = 2 * k + 1, g = new THREE.BoxGeometry(1, 1, 1, s, s, s), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], p = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3);
  r = Math.min(r, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
  const map = (u, h2) => { const i = Math.round((u + 0.5) * s); return i <= k ? -h2 + (r * i) / k : h2 - r + (r * (i - k - 1)) / k; };
  for (let i = 0; i < P.count; i++) {
    const q = [map(P.getX(i), H[0]), map(P.getY(i), H[1]), map(P.getZ(i), H[2])], inner = q.map((v, a) => Math.max(-H[a] + r, Math.min(H[a] - r, v))), dv = q.map((v, a) => v - inner[a]), L = Math.hypot(...dv);
    const nn = L > 1e-6 ? dv.map((v) => v / L) : [N.getX(i), N.getY(i), N.getZ(i)];
    for (let a = 0; a < 3; a++) { p[i * 3 + a] = inner[a] + nn[a] * r; n[i * 3 + a] = nn[a]; }
  }
  return { p, n, idx: g.index.array };
}
// many of them in one mesh (each house's rooms: real sizes, no stretched instances, so their light is true)
function merger() {
  const p = [], n = [], idx = [];
  return { add(b, x, y, z) { const o = p.length / 3; for (let i = 0; i < b.p.length; i += 3) { p.push(b.p[i] + x, b.p[i + 1] + y, b.p[i + 2] + z); n.push(b.n[i], b.n[i + 1], b.n[i + 2]); } for (const i of b.idx) idx.push(i + o); },
    mesh(THREE, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }, get count() { return p.length; } };
}
// boxes merged into one geometry: a module (a railing's run, a stair's flight) to place many times. Each [cx, cy, cz, sx, sy, sz, rx]
function boxes(THREE, list) {
  const p = [], n = [], idx = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [cx, cy, cz, sx, sy, sz, rx = 0] of list) { const g = new THREE.BoxGeometry(sx, sy, sz); g.applyMatrix4(m.compose(new THREE.Vector3(cx, cy, cz), q.setFromEuler(e.set(rx, 0, 0)), new THREE.Vector3(1, 1, 1)));
    const o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) idx.push(i + o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g;
}
// many copies of one small thing, each placed, turned and sized
function instances(THREE, geo, mat, list, shadow = false) {
  if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), V = THREE.Vector3;
  list.forEach(([x, y, z, rx, ry, rz, sx, sy, sz], i) => im.setMatrixAt(i, m4.compose(new V(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new V(sx, sy, sz))));
  if (shadow) { im.castShadow = true; im.receiveShadow = true; } return im;
}

export const PodRow = {
  build(M) {
    const THREE = window.THREE, TSL = window.TSL, { positionGeometry, fract, smoothstep, step, length, abs, min, max, mix, vec2, vec3, float, floor, sin, dot } = TSL, f = M.f, G = new THREE.Group();
    G.position.copy(M.O); M.root.add(G); f.podRow = G; f.winK = 0.55;
    // the two homes (below): his mother's and hers. (?win=2, a staging for the user to judge, 2026-11-26: next door to each other on the
    // street's west side, his on the first floor and hers on the second, so the two lit windows sit side by side in one dark front, the
    // camera across the street facing it: the shot's two subjects, both whole, both round. As built they face each other across the street,
    // and from the street the two are 90 degrees apart, seen edge on behind their neighbours' galleries)
    const ST2 = /[?&]win=2/.test(location.search);
    const HOMES = ST2 ? [{ s: -1, zc: 4.6, w: 8, fi: 0, fam: 'clyde' }, { s: -1, zc: -4.6, w: 8, fi: 1, fam: 'vee' }] : [{ s: -1, zc: 2, w: 8, fi: 0, fam: 'clyde' }, { s: 1, zc: -7, w: 8, fi: 1, fam: 'vee' }];
    // (one material for each kind and colour, shared: each distinct one is a shader to compile)
    const memo = new Map(), surf = (k, c, r, m) => { const key = [k, c, r, m].join(); if (!memo.has(key)) memo.set(key, Surface.make(k, c, r, m)); return memo.get(key); };
    // the street's light probe: the street seen from the crossing, taken under the hold (js/webgpu/fall.js), its light on every surface
    // here: the lanterns' and the windows' colour in the shadows, their glints on the cast walls. Two targets, so a capture never draws
    // into the one the surfaces are reading
    const cube = (n) => new THREE.CubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.probe = { a: cube(128), b: cube(128), mats: new Set(), at: [0.6, 5.0, 14] };
    const probed = (m) => { if (m && m.isMeshStandardMaterial !== false && 'envMap' in m) { m.envMap = this.probe.a.texture; m.envMapIntensity = 1.0; this.probe.mats.add(m); } return m; };
    // a cast composite wall: mottled (the shared concrete), its panels' joints grooved (every storey, every 2.2 m along the face), grime run
    // down from each storey's windows; the joints and the grime in the surface's relief too, so a raking light finds them
    const castWall = (hex) => { const key = 'wall' + hex; if (memo.has(key)) return memo.get(key); const T = TSL, m = Surface.make('concrete', hex, 0.85, 0), pg = T.positionGeometry, N = T.normalWorld;
      // (the pattern built twice, once for the colour and once for the relief: one node shared by both was declared twice in the shader)
      const pattern = () => { const u = T.select(T.abs(N.x).greaterThan(T.abs(N.z)), pg.z, pg.x), ly = T.fract(pg.y.sub(3.2).div(3.25)), lu = T.fract(u.div(2.2)), side = T.smoothstep(0.35, 0.15, T.abs(N.y)); // (upright faces only: on the rounded edges the joints read as dashes the low sun caught)
        const pid = T.vec2(T.floor(u.div(2.2)), T.floor(pg.y.sub(3.2).div(3.25))), ph = T.fract(T.sin(T.dot(pid, T.vec2(12.9898, 78.233))).mul(43758.5453)), ph2 = T.fract(ph.mul(97.31)); // (each panel its own casting)
        return { tone: ph.mul(0.24).add(0.88), fresh: T.step(0.93, ph2).mul(side), joint: T.max(T.float(1).sub(T.smoothstep(0, 0.014, ly).mul(T.smoothstep(1, 0.986, ly))), T.float(1).sub(T.smoothstep(0, 0.012, lu).mul(T.smoothstep(1, 0.988, lu)))).mul(side),
          streak: T.smoothstep(0.5, 0.85, T.mx_noise_float(T.vec3(u.mul(1.9), pg.y.mul(0.09), 7.3)).mul(0.5).add(0.5)).mul(T.smoothstep(0.75, 0.2, ly)).mul(side) }; };
      const chipAt = () => T.smoothstep(0.8, 0.83, T.mx_noise_float(T.vec3(pg.x.mul(9), pg.y.mul(9), pg.z.mul(9))).mul(0.5).add(0.5)).mul(T.smoothstep(0.9, 0.6, T.abs(N.y))); // (the paint knocked off: the cast under it)
      const C = pattern(); m.colorNode = T.mix(m.colorNode, T.vec3(0.3, 0.13, 0.08), chipAt()).mul(T.float(1).sub(C.joint.mul(0.5))).mul(T.float(1).sub(C.streak.mul(0.32).mul(T.float(1).sub(C.fresh.mul(0.7))))).mul(C.tone.mul(T.float(1).sub(C.fresh)).add(C.fresh.mul(1.22)));
      const B = pattern(), h = B.joint.mul(-0.018).add(B.streak.mul(-0.002)), pv = T.positionView, nv = T.normalView, dpx = T.dFdx(pv), dpy = T.dFdy(pv), r1 = T.cross(dpy, nv), r2 = T.cross(nv, dpx), det = T.dot(dpx, r1), g = T.sign(det).mul(T.dFdx(h).mul(r1).add(T.dFdy(h).mul(r2)));
      m.normalNode = T.normalize(T.abs(det).mul(nv).sub(g)); memo.set(key, probed(m)); return m; };
    const add = (o, x, y, z, rx = 0, ry = 0, rz = 0, shadow = true) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (shadow) { o.castShadow = true; o.receiveShadow = true; } G.add(o); return o; };
    const put = (o) => { if (o) G.add(o); return o; };
    const carbon = surf('metal', '#1d1c1f', 0.55, 0.3), steel = surf('metal', '#3a3c40', 0.45, 0.7);
    const lag = (() => { const m = Surface.make('metal', '#b9bfc2', 0.5, 0.35), r = fract(positionGeometry.y.div(1.2)); m.colorNode = m.colorNode.mul(smoothstep(0, 0.04, r).mul(smoothstep(1, 0.96, r)).mul(0.35).add(0.65)); return m; })(); // (the main's silver lagging, its wraps' seams)
    const lit = (hex, nits) => { const key = 'lit' + hex + nits; if (memo.has(key)) return memo.get(key); const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }); m.colorNode = vec3(...new THREE.Color(hex).toArray()).mul(nits); memo.set(key, m); return m; }; // (a surface giving off light, nits)
    // (the houses painted, each its family's colour: cast walls are cheap and the town makes its own pigments, so people paint them, the way
    // poor towns everywhere do; the cast's own red-brown shows where the paint is knocked off. Unpainted, the whole street was one brown,
    // "why is everything brown yellow ish ... the city devoid of colors and fun", the user, 2026-11-23)
    const F2S = /[?&]fall=2/.test(location.search), TONES = ['#2f7f86', '#c9733c', '#d6b04a', '#7fae8e', '#d0665c', '#5f86c4', '#a585bf', '#3f9a7a', '#e6dcc6'], CREAM = 8, walls = TONES.map(() => merger()), rnd = lcg(9), r3 = lcg(77); // (r3: the facade kit's own choices, so the houses' layout from rnd stays as it was)
    const airLights = []; // (the lamps the street's air shows, each in its halo: js/webgpu/air.js; only lights with a bulb to see)
    const L = { railing: [], pipe: [], hopper: [], unit: [], fan: [], beam: [], brace: [], shop: [[], [], []], counter: [], stair: [], frame: [], sill: [], ring: [], amber: [], grow: [], dark: [], round: [], gallery: [], rail: [], leg: [], stall: [], sign: [[], [], []], tank: [], stack: [], branch: [], drop: [] }, lamps = [];

    // ── the deck: cast slabs over the ice, darker down the middle under the main, a gutter along each house line. It sweats: the deck is the
    // coldest surface in the street (the ice at 40 K is under it) and the air over it is warm and wet with the main's steam, so dew stands
    // in its joints, along the gutters and in shallow pools where the slabs have settled; wet, the cast goes dark and glossy and the
    // street's lights lie in it ──
    { const m = Surface.make('concrete', '#5a5550', 0.85, 0), wx = positionGeometry.x, wz = positionGeometry.y.negate().add(80), ax = abs(wx);
      const hash = (c) => fract(sin(dot(c, vec2(12.9898, 78.233))).mul(43758.5453));
      const vnoise = (q) => { const i = floor(q), u = fract(q), w = u.mul(u).mul(u.mul(-2).add(3)); return mix(mix(hash(i), hash(i.add(vec2(1, 0))), w.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), w.x), w.y); };
      // (built anew for each use: one node shared by the colour and the roughness is declared twice in the shader)
      const deckAt = () => { const sl = vec2(wx.div(4), wz.div(3)), fs = fract(sl), sid = floor(sl), slab = min(smoothstep(0, 0.012, fs.x).mul(smoothstep(1, 0.988, fs.x)), smoothstep(0, 0.016, fs.y).mul(smoothstep(1, 0.984, fs.y)));
        const near = min(min(fs.x, float(1).sub(fs.x)).mul(4), min(fs.y, float(1).sub(fs.y)).mul(3)); // (metres to the nearest joint)
        const q = vec2(wx, wz), gutter = smoothstep(13.1, 13.25, ax).mul(smoothstep(13.85, 13.7, ax)); // (the gutter along the kerb, where the water runs)
        const pool = smoothstep(0.6, 0.72, vnoise(q.div(6.5)).mul(0.65).add(vnoise(q.div(1.9)).mul(0.35))).mul(smoothstep(0.45, 0.6, vnoise(sid.mul(0.37)))); // (pools on the slabs that settled)
        const dry = float(1).sub(smoothstep(2.6, 1.6, ax).mul(0.7)), joint = smoothstep(0.1, 0.02, near).mul(dry), pooled = min(float(1), gutter.mul(0.9).add(pool)).mul(dry); // (dry under the main: it is warm there)
        // what a street gathers: oil and grime stains, paths worn pale down the walking lines, a crack across a slab here and there, a drain
        // grate in the gutter every 7 m, and round the hatches where the main goes under the deck, keep-clear hatching worn off in patches
        const stain = smoothstep(0.66, 0.84, vnoise(q.div(2.7)).mul(0.6).add(vnoise(q.div(0.7)).mul(0.4))), worn = smoothstep(0.5, 0.85, vnoise(q.div(9).add(3.1))).mul(smoothstep(12, 8, ax));
        const ca = hash(sid.add(5.5)).mul(6.283), cd = dot(fs.sub(0.5), vec2(TSL.cos(ca), TSL.sin(ca))).add(vnoise(q.mul(7)).sub(0.5).mul(0.05)).add(vnoise(q.mul(23)).sub(0.5).mul(0.015)); // (a broken line across the slab, its own way)
        const crack = smoothstep(0.008, 0.002, abs(cd)).mul(step(0.8, hash(sid.add(2.2)))).mul(slab).mul(smoothstep(0.5, 0.3, length(fs.sub(0.5))));
        const drain = gutter.mul(step(fract(wz.div(7)), 0.12)), bars = step(0.5, fract(wz.mul(14)));
        const zh = min(abs(wz.sub(40)), abs(wz.add(40))), ring = step(ax, 4.4).mul(step(zh, 3)).mul(float(1).sub(step(ax, 2.9).mul(step(zh, 1.3))));
        const hatch = ring.mul(step(0.5, fract(wx.add(wz).div(0.6)))).mul(step(0.38, vnoise(q.mul(1.7))));
        return { slab, tone: hash(sid).mul(0.25).add(0.85), gutter, spine: smoothstep(3.4, 3, ax).mul(0.25), wet: max(joint.mul(0.7), pooled), pooled, joint, stain, worn, crack, drain, bars, hatch }; };
      const C = deckAt(); m.colorNode = mix(m.colorNode.mul(C.tone.mul(C.slab.mul(0.45).add(0.55))).mul(float(1).sub(C.gutter.mul(0.45)).sub(C.spine)).mul(float(1).sub(C.stain.mul(0.45))).mul(C.worn.mul(0.18).add(1)).mul(float(1).sub(C.crack.mul(0.6))), vec3(0.55, 0.4, 0.06), C.hatch.mul(0.75))
        .mul(mix(float(1), C.bars.mul(0.2).add(0.06), C.drain)).mul(mix(float(1), float(0.5), C.wet));
      const Rn = deckAt(); m.roughnessNode = mix(mix(mix(m.roughnessNode, float(0.45), Rn.stain.mul(0.6)), float(0.65), Rn.joint), float(0.2), Rn.pooled); // (a film of water: near a mirror, its pores filled; the joints only damp; oil a little glossy)
      const Nn = deckAt(); m.normalNode = TSL.normalize(mix(m.normalNode, TSL.normalView, Nn.pooled)); this.deck = m;
      const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 640), m); g.rotation.x = -Math.PI / 2; g.position.set(0, 0.02, 80); g.receiveShadow = true; G.add(g); }
    // ── the footways along the house lines, a kerb's height above the deck: 0.6 m pavers, the market's floor out from under the houses ──
    { const m = Surface.make('concrete', '#6e665d', 0.8, 0), pg = positionGeometry, pv = fract(vec2(pg.x, pg.z).div(0.6)), top = smoothstep(0.5, 0.9, TSL.normalWorld.y);
      m.colorNode = m.colorNode.mul(mix(float(1), min(smoothstep(0, 0.03, pv.x).mul(smoothstep(1, 0.97, pv.x)), smoothstep(0, 0.03, pv.y).mul(smoothstep(1, 0.97, pv.y))).mul(0.4).add(0.6), top)).mul(floor(pg.x.div(0.6)).add(floor(pg.z.div(0.6)).mul(7.1)).sin().mul(0.06).add(1));
      for (const sx of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 505), m), sx * 15.4, 0.09, 77.5); }

    // ── the houses along both sides: on legs, storeys stepping back from the street, galleries, panels lit from the rooms ──
    const house = (side, zc, w, front0, detail) => {
      const n = 3 + Math.floor(rnd() * (detail ? 3 : 2.5)), depth0 = 11 + rnd() * 4, tone = Math.floor(rnd() * 8), legX = [front0 + 0.3, front0 + depth0 * 0.5, front0 + depth0 - 0.3];
      for (const lx of legX) for (const dz of [-w / 2 + 0.4, w / 2 - 0.4]) L.leg.push([side * lx, 1.6, zc + dz, 0, 0, 0, 1, 1, 1]);
      // what carries it: a ring beam along its underside's edges (and, where no shop opens under it, its street-side legs braced: below)
      L.beam.push([side * (front0 + 0.2), 3.02, zc, 0, 0, 0, 0.4, 0.36, w], [side * (front0 + depth0 - 0.2), 3.02, zc, 0, 0, 0, 0.4, 0.36, w]);

      let front = front0;
      for (let i = 0; i < n; i++) {
        const y0 = 3.2 + i * 3.25, step = i >= 2 ? 0.8 + rnd() * 1.6 : 0; front += step; const depth = depth0 - (front - front0) * 0.6, top = i === n - 1;
        walls[top && rnd() < 0.55 ? CREAM : tone].add(rbox(THREE, depth, 3.15, w, 0.45), side * (front + depth / 2), y0 + 1.6, zc);
        if (!detail) { if (rnd() < 0.6) L.amber.push([side * (front - 0.03), y0 + 1.7, zc, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, w * (0.4 + rnd() * 0.3), 1.0, 1]); continue; }
        // the street face: a lantern band, a grow window or dark glass; now and then a round window
        // (a window to each room: lit amber, a grow lamp's magenta, or dark; now and then a round one)
        const fx = side * (front - 0.03), ry = side > 0 ? -Math.PI / 2 : Math.PI / 2, nw = 1 + Math.floor(w / 3.4);
        for (let k = 0; k < nw; k++) { const zz = zc - w / 2 + (w * (k + 0.5)) / nw + (rnd() - 0.5) * 0.4, u = rnd();
          if (u < 0.12) { L.round.push([fx, y0 + 1.65, zz, 0, ry, 0, 0.5, 0.5, 1]); L.ring.push([side * (front - 0.04), y0 + 1.65, zz, 0, ry, 0, 0.6, 0.6, 0.6]); }
          else { const wy = y0 + 1.7 + (rnd() - 0.5) * 0.2, ww = 1.1 + rnd() * 0.9, wh = 1.15 + rnd() * 0.35; (u < (F2S ? 0.3 : 0.5) ? L.amber : u < (F2S ? 0.36 : 0.64) ? L.grow : L.dark).push([fx, wy, zz, 0, ry, 0, ww, wh, 1]);
            L.frame.push([side * front, wy, zz, 0, ry, 0, ww + 0.3, wh + 0.3, 1]); L.sill.push([side * (front - 0.09), wy - wh / 2 - 0.12, zz, 0, 0, 0, 0.2, 0.08, ww + 0.4]); } }
        if (rnd() < 0.75) { L.gallery.push([side * (front - 0.65), y0 - 0.05, zc, 0, 0, 0, 1.3, 0.14, w - 0.2]); L.rail.push([side * (front - 1.25), y0 + 0.95, zc, 0, 0, 0, 0.06, 0.06, w - 0.2]);
          for (let k = 0, nk = Math.floor((w - 0.2) / 1.2); k < nk; k++) L.railing.push([side * (front - 1.25), y0 + 0.02, zc - (nk * 1.2) / 2 + 0.6 + k * 1.2, 0, 0, 0, 1, 1, 1]); // (its railing, in 1.2 m runs)
          if (i < n - 1 && rnd() < 0.4) { const e = i % 2 ? 1 : -1; rnd(); L.stair.push([side * (front - 0.75), y0 + 1.645, zc, 0, e > 0 ? Math.PI : 0, 0, 1, 1, 1]); } } // (an outside stair up to the next gallery: switchbacks, each storey's the other way, so they zigzag up the front)
        // a heat exchanger now and then under a window, its fan's grille to the street
        if (r3() < 0.3) { const uz = zc + (r3() - 0.5) * (w - 1.6); L.unit.push([side * (front - 0.17), y0 + 0.55, uz, 0, 0, 0, 0.34, 0.55, 0.8]); L.fan.push([side * (front - 0.345), y0 + 0.55, uz, 0, ry, 0, 0.21, 0.21, 1]); }
      }
      if (detail) { const pz = zc + (r3() < 0.5 ? -1 : 1) * (w / 2 - 0.3), ph = 3.2 + Math.min(n, 2) * 3.25; L.pipe.push([side * (front0 - 0.12), ph / 2, pz, 0, 0, 0, 1, ph, 1]); L.hopper.push([side * (front0 - 0.14), ph - 0.15, pz, 0, 0, 0, 0.24, 0.3, 0.3]); } // (its downpipe, the roof's water to the gutter)
      if (rnd() < 0.5) L.tank.push([side * (front + 3 + rnd() * 3), 3.2 + n * 3.25 + 1.1, zc, 0, 0, 0, 1, 1, 1]);
      if (rnd() < 0.6) L.stack.push([side * (front + 6 + rnd() * 3), 3.2 + n * 3.25 + 1.5, zc + (rnd() - 0.5) * w * 0.5, 0, 0, 0, 1, 1, 1]);
      return n;
    };
    for (const side of [-1, 1]) {
      for (let z = 330; z > -175;) {
        const w = 6 + rnd() * 4, zc = z - w / 2; z -= w + 0.35; if (HOMES.some((h) => h.s === side && Math.abs(zc - h.zc) < 8.4)) continue; const n = house(side, zc, w, 17, true); // (the two homes' lots: built below)
        // under it: a stall now and then (a betting stall's pink, a limb shop's cyan, a pod fitter's amber), a shrine's candle
        const u = rnd(); if (u < 0.45) { const k = Math.floor(rnd() * 3), ry = side > 0 ? -Math.PI / 2 : Math.PI / 2; L.stall.push([side * 19.2, 1.25, zc, 0, 0, 0, 3.4, 2.5, w * 0.62]); L.sign[k].push([side * 17.45, 2.85, zc, 0, ry, 0, w * 0.5, 0.55, 1]);
          L.shop[k].push([side * 17.48, 1.3, zc, 0, ry, 0, w * 0.6 - 0.2, 2.3, 1]); L.counter.push([side * 16.9, 0.5, zc, 0, 0, 0, 0.6, 1.0, w * 0.45]); } // (its shopfront: the shop lit behind it in its sign's colour, a counter before it)
        else { const b = Math.atan2(2.6, w - 0.8), len = Math.hypot(2.6, w - 0.8); L.brace.push([side * 17.3, 1.6, zc, b, 0, 0, 0.08, 0.1, len], [side * 17.3, 1.6, zc, -b, 0, 0, 0.08, 0.1, len]); } // (no shop: its street-side legs braced across, as it stands on ice that creeps)
        // the house's pipe off the main, overhead across the lane, and down into it (none over the head of the street, where the camera lands)
        if ((zc > 46 || zc < -46) && rnd() < 0.6) { const y = 7.2 + rnd() * 1.6; if (zc > 46 && zc < 95) { /* (none over the camera's way down into the street either: one filled the frame at 15.3 s) */ } else { L.branch.push([side * 9.2, y, zc, 0, 0, Math.PI / 2, 1, 15.6, 1]); L.drop.push([side * 1.4, (y + 3.3) / 2, zc, 0, 0, 0, 1, y - 3.3, 1]); } }
        const lc = Math.round(zc) % 3 ? 0xffb070 : 0xd6e2ff; // (each house's own lamp: some warm, some a cool LED)
        if (zc > -30 && zc < 150) { if (rnd() < 0.55) lamps.push([side * 14.5, 4.2, zc, lc, 70]); } else if (r3() < 0.55) lamps.push([side * 14.5, 4.2, zc, lc, 70]); // (the houses' own light on the lane, the whole street's length)
        void n;
      }
      for (const f0 of [34, 53]) for (let z = 330; z > -175;) { const w = 7 + rnd() * 5, zc = z - w / 2; z -= w + 0.6; house(side, zc, w, f0 + rnd() * 3, false); } // (the rows behind, out to where the districts begin)
    }
    TONES.forEach((t, i) => { if (walls[i].count) G.add(walls[i].mesh(THREE, castWall(F2S ? '#' + new THREE.Color(t).lerp(new THREE.Color('#26262a'), 0.75).getHexString() : t))); }); /* (?fall=2, round three: night; the facades dark and nearly colourless, the colour from light) */ // (cast composite: mottled, jointed, grimy under its windows)
    // the window surrounds: cast frames with rounded corners standing 14 cm proud of the wall, so each window sits in its reveal
    const frameG = (() => { const sh = new THREE.Shape(), r = 0.12, hw = 0.5; sh.moveTo(-hw + r, -hw); sh.lineTo(hw - r, -hw); sh.quadraticCurveTo(hw, -hw, hw, -hw + r); sh.lineTo(hw, hw - r); sh.quadraticCurveTo(hw, hw, hw - r, hw); sh.lineTo(-hw + r, hw); sh.quadraticCurveTo(-hw, hw, -hw, hw - r); sh.lineTo(-hw, -hw + r); sh.quadraticCurveTo(-hw, -hw, -hw + r, -hw);
      const h = new THREE.Path(), k = 0.4; h.moveTo(-k, -k); h.lineTo(-k, k); h.lineTo(k, k); h.lineTo(k, -k); h.lineTo(-k, -k); sh.holes.push(h); return new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 4 }); })();
    put(instances(THREE, frameG, probed(surf('metal', '#1a1a1d', 0.5, 0.6)), L.frame, true)); put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), probed(surf('metal', '#2a2a2e', 0.55, 0.5)), L.sill, true)); put(instances(THREE, new THREE.TorusGeometry(1, 0.16, 8, 32), probed(surf('metal', '#1a1a1d', 0.5, 0.6)), L.ring, true));
    const plane = new THREE.PlaneGeometry(1, 1), disc = new THREE.CircleGeometry(1, 24);
    // (the lit windows: a room behind each, js/webgpu/windows.js; the dark ones glass, the street in them)
    const rooms = Windows.make({ kind: 'warm', yBase: M.O.y + 3.2, nits: 24 }), growRooms = Windows.make({ kind: 'grow', yBase: M.O.y + 3.2, nits: 20 });
    put(instances(THREE, plane, rooms, L.amber)); put(instances(THREE, plane, growRooms, L.grow)); put(instances(THREE, plane, surf('metal', '#0b0d12', 0.15, 0.2), L.dark)); put(instances(THREE, disc, rooms, L.round));
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, L.gallery, true));
    // a railing's run, 1.2 m: a post, top and bottom rails, nine balusters
    const railG = boxes(THREE, [[0, 0.5, -0.6, 0.06, 1.0, 0.06], [0, 1.0, 0, 0.06, 0.05, 1.2], [0, 0.12, 0, 0.04, 0.04, 1.2], ...Array.from({ length: 9 }, (_, i) => [0, 0.56, -0.48 + i * 0.12, 0.02, 0.88, 0.02])]);
    put(instances(THREE, railG, steel, L.railing));
    // a stair's flight, galvanised: two stringers and twelve treads, rising 3.25 m over 4.2 m toward +z (turned round for the other way)
    const sa = Math.atan2(3.25, 4.2), sl = Math.hypot(3.25, 4.2), stairG = boxes(THREE, [[-0.45, 0, 0, 0.05, 0.22, sl, -sa], [0.45, 0, 0, 0.05, 0.22, sl, -sa], ...Array.from({ length: 12 }, (_, i) => [0, -1.625 + ((i + 1) * 3.25) / 12 - 0.03, -2.1 + ((i + 0.5) * 4.2) / 12, 0.9, 0.04, 0.32])]);
    put(instances(THREE, stairG, surf('metal', '#6b6e70', 0.5, 0.6), L.stair, true));
    // the downpipes and their hoppers; the heat exchangers and their fans' grilles; the ring beams and braces under the houses
    put(instances(THREE, new THREE.CylinderGeometry(0.07, 0.07, 1, 8), surf('metal', '#45484c', 0.55, 0.5), L.pipe)); put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), surf('metal', '#45484c', 0.55, 0.5), L.hopper));
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), surf('paint', '#8f9496', 0.55, 0.2), L.unit, true)); put(instances(THREE, new THREE.CircleGeometry(1, 20), surf('metal', '#141518', 0.6, 0.4), L.fan));
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, L.beam, true)); put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, L.brace, true));
    put(instances(THREE, new THREE.CylinderGeometry(0.24, 0.3, 3.2, 10), carbon, L.leg, true));
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), surf('paint', '#3a2a24', 0.6, 0.1), L.stall, true));
    ['#ff3c96', '#3ad7ee', '#ffb35c'].forEach((c, k) => put(instances(THREE, plane, lit(c, 14), L.sign[k])));
    [[1, 0.35, 0.6], [0.35, 0.85, 0.95], [1, 0.7, 0.4]].forEach((c, k) => put(instances(THREE, plane, Windows.make({ kind: 'warm', yBase: M.O.y, storey: 3.2, roomW: 4.2, nits: 30, tint: c }), L.shop[k]))); // (the market's shops: js/webgpu/windows.js)
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), surf('paint', '#2c2420', 0.6, 0.1), L.counter, true));
    put(instances(THREE, new THREE.CylinderGeometry(1.3, 1.3, 2.2, 16), surf('paint', '#6d7174', 0.5, 0.4), L.tank, true)); put(instances(THREE, new THREE.CylinderGeometry(0.22, 0.22, 3, 8), steel, L.stack, true));
    put(instances(THREE, new THREE.CylinderGeometry(0.22, 0.22, 1, 10), lag, L.branch, true)); put(instances(THREE, new THREE.CylinderGeometry(0.22, 0.22, 1, 10), lag, L.drop, true));
    for (const [x, y, z, c, cd] of lamps) { const l = new THREE.PointLight(c, cd, 18, 2); l.position.set(x, y, z); G.add(l); }

    // ── the heat main down the middle, on its trestles; it goes under the deck for the crossing where the two homes face each other ──
    { for (const [z0, z1, zd] of [[40, 330, 40], [-175, -40, -40]]) { const len = z1 - z0, zm = (z0 + z1) / 2, dir = zd > 0 ? 1 : -1;
        for (const sx of [-1, 1]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, len, 24), lag), sx * 1.4, 2.6, zm, Math.PI / 2, 0, 0); add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.7, 12, 20, Math.PI / 2), lag), sx * 1.4, 1.7, zd + dir * 0.9, 0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI); }
        add(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 2.4), steel), 0, 0.15, zd); } // (where it goes under: a hatch in the deck)
      const tr = []; for (let z = 44; z < 330; z += 8) tr.push([0, 1.6, z, 0, 0, 0, 5.2, 0.35, 0.5], [-2.4, 0.9, z, 0, 0, 0, 0.3, 1.8, 0.3], [2.4, 0.9, z, 0, 0, 0, 0.3, 1.8, 0.3]);
      for (let z = -44; z > -175; z -= 8) tr.push([0, 1.6, z, 0, 0, 0, 5.2, 0.35, 0.5], [-2.4, 0.9, z, 0, 0, 0, 0.3, 1.8, 0.3], [2.4, 0.9, z, 0, 0, 0, 0.3, 1.8, 0.3]);
      put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, tr, true)); }

    // ── the trellis arches across the street every 24 m: lamps on them (one a light), washing on lines between ──
    { const seg = [], bulbs = [], wash = [[], [], []];
      // (down the street and up it too, the crossing between them open: up the street, toward the homes and in view as the windows are
      // chosen, there were none, and the street's light stopped at the crossing's three lamps, the user, 2026-11-23)
      const Z = []; for (let z = 26; z < 330; z += 24) Z.push(z); for (let z = -50; z > -175; z -= 24) Z.push(z);
      for (const z of Z) { const rr = z > 0 ? rnd : r3; // (the new ones up the street draw from their own sequence: the rest stays as it was)
        const P = (x) => 15.5 - (x / 17) ** 2 * 9, N = 14;
        for (let i = 0; i < N; i++) { const x0 = -17 + (34 * i) / N, x1 = -17 + (34 * (i + 1)) / N, y0 = P(x0), y1 = P(x1), len = Math.hypot(x1 - x0, y1 - y0); seg.push([(x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0), len + 0.05, 0.35, 0.35]); }
        for (let x = -14; x <= 14; x += 2) bulbs.push([x, P(x) - 0.45, z, 0, 0, 0, 0.7, 0.7, 0.7]); // (a string of coloured bulbs along each arch)
        const l = new THREE.PointLight(0xfff0e2, 320, 34, 2); l.position.set(0, P(0) - 0.8, z); G.add(l); if (z < 60 && z > -80) airLights.push(l);
        if (z > 60 || z < -70) for (let i = 0; i < 9; i++) { const x = -8 + i * 2 + rr() * 0.6, sag = 0.6 * Math.sin(((x + 9) / 18) * Math.PI); wash[i % 3].push([x, P(8.6) - 0.3 - sag - 0.4, z + 0.05, 0, 0, (rr() - 0.5) * 0.1, 0.7 + rr() * 0.5, 0.8 + rr() * 0.4, 1]); }
      }
      put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, seg, true)); { const COL = F2S ? ['#ffb050', '#ffcf6a', '#ff9a40', '#ffe0a0', '#ffb050', '#ff8a3a'] : ['#ff5a4a', '#ffcf4a', '#52d68e', '#4aa8ff', '#ff62d2', '#fff2e0'], by = COL.map(() => []); bulbs.forEach((b, i) => by[i % COL.length].push(b)); COL.forEach((c, k) => put(instances(THREE, new THREE.SphereGeometry(0.28, 12, 8), lit(c, 160), by[k]))); }
      ['#5aa8b8', '#d9cbb0', '#c0446e'].forEach((c, k) => put(instances(THREE, plane, new THREE.MeshLambertNodeMaterial({ color: c, side: THREE.DoubleSide }), wash[k]))); }

    // ── the two homes: neighbours across the street from each other, his mother's on the left on its first floor, hers on the right on its
    // second, a few lots up. Each mother stands at her round window in her lamp's light, her pod on her belly beating, looking across the
    // street at the other's lit window; a sheer curtain half drawn, a crib waiting, a shelf, a grow lamp. The camera stands in the street
    // between them (the crossing where the main goes under), and the choice turns it toward one window and pushes in (js/prologue.js) ──
    this.moms = [];
    // (?win=2, a staging for the user to judge, 2026-11-26: the two homes straight across from each other, the camera further back down the
    // street on a longer lens, so both windows sit inside the frame's middle, as the shot's two subjects; the crossing's lamps behind the
    // camera, lighting the street toward the windows instead of standing in the frame as its brightest things)
    f.stage = /[?&]fall=2/.test(location.search) ? { pos: [-12, 5.8, 16], look: [-3.6, 6.2, -12.8], fov: -8, win: [] } /* (?fall=2: a two-shot on the diagonal: his window near on the left, hers across the street, both whole) */ : ST2 ? { pos: [9, 5.4, 1.5], look: [-17, 6.4, 0], fov: -12, win: [] } : { pos: [0.6, 5.0, 24], look: [-2.0, 6.2, -6], win: [] }; // (eye level with the windows, over the crossing: both inside the frame)
    for (const [x, z] of ST2 ? [[13, 14], [13, -13], [-9, 40]] : /[?&]fall=2/.test(location.search) ? [[-4, -16], [7, 16], [-9, 32]] /* (the crossing's near lamp off the two-shot's line: it glared between the windows) */ : [[-6, 4], [7, 16], [-9, 32]]) { const l = new THREE.PointLight(0xe8eeff, 650, 40, 2); l.position.set(x, 6.5, z); /* (LED, cool white: the town makes its own lamps) */ G.add(l); airLights.push(l); if (z < 20) { l.castShadow = true; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; /* (drawn when asked: a point light's shadow redraws everything six times, and every frame these two redrew the street twelve times over for shadows that never change: most of the fall's lag, 2026-11-25) */ l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.002; l.shadow.camera.near = 0.3; l.shadow.camera.far = 30; } add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), lit('#eef2ff', 240)), x, 6.8, z, 0, 0, 0, false); add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.8, 8), carbon), x, 3.4, z, 0, 0, 0, false); } // (the crossing's own lamps, ~15 lux under each, a real street's; the two by the windows throw the houses' shadows across the crossing. The pole casts none: its lamp is inside it, and it shadowed its own pool)
    for (const { s, zc, w, fi, fam } of HOMES) {
      const tone = fam === 'clyde' ? '#2b6f7a' : '#c95f48', wall = castWall(/[?&]fall=2/.test(location.search) ? '#' + new THREE.Color(tone).lerp(new THREE.Color('#26262a'), 0.6).getHexString() : tone) /* (his family's teal, hers a coral) */, m = merger(), depth = 9, n = 4, y0 = 3.2 + fi * 3.25, yw = y0 + 1.6, wr = 1.2;
      const at = (a, y, b) => [s * (17 + a), y, zc + b], ry = s < 0 ? Math.PI / 2 : -Math.PI / 2; // (a: in from the street face, b: along the street)
      for (let i = 0; i < n; i++) if (i !== fi) { const yy = 3.2 + i * 3.25, st = i >= 2 ? (i - 1) * 0.9 : 0; m.add(rbox(THREE, depth - st, 3.15, w, 0.45), s * (17 + st + (depth - st) / 2), yy + 1.6, zc); }
      G.add(m.mesh(THREE, wall));
      for (const a of [0.3, depth / 2, depth - 0.3]) for (const b of [-w / 2 + 0.4, w / 2 - 0.4]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 3.2, 10), carbon), ...at(a, 1.6, b));
      // the room: floor, ceiling, back and side walls, and its street face a cast panel with the round window through it
      const inner = surf('paint', fam === 'clyde' ? '#b89a7a' : '#c9a98a', 0.8, 0), xs = (a) => s * (17 + a);
      add(new THREE.Mesh(new THREE.BoxGeometry(depth, 0.3, w), wall), xs(depth / 2), y0 + 0.05, zc); add(new THREE.Mesh(new THREE.BoxGeometry(depth, 0.3, w), wall), xs(depth / 2), y0 + 3.2, zc);
      for (const b of [-w / 2 + 0.15, w / 2 - 0.15]) add(new THREE.Mesh(new THREE.BoxGeometry(depth, 3.2, 0.3), wall), xs(depth / 2), yw, zc + b);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, w), inner), xs(depth - 0.15), yw, zc);
      { const sh = new THREE.Shape(), w2 = w / 2, h2 = 1.6, r = 0.5; sh.moveTo(-w2 + r, -h2); sh.lineTo(w2 - r, -h2); sh.quadraticCurveTo(w2, -h2, w2, -h2 + r); sh.lineTo(w2, h2 - r); sh.quadraticCurveTo(w2, h2, w2 - r, h2); sh.lineTo(-w2 + r, h2); sh.quadraticCurveTo(-w2, h2, -w2, h2 - r); sh.lineTo(-w2, -h2 + r); sh.quadraticCurveTo(-w2, -h2, -w2 + r, -h2);
        const hole = new THREE.Path(); hole.absarc(0, 0, wr, 0, Math.PI * 2, true); sh.holes.push(hole);
        add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 32 }), wall), s * 17.3, yw, zc, 0, ry, 0); }
      const wx = s * 17, wz = zc; f.stage.win.push({ at: [wx, yw, wz], push: [wx - s * 1.6, yw - 0.1, wz + 0.4], look: [wx + s * 3, yw - 0.2, wz - 0.4] });
      // inside: the crib, a shelf of things, a grow box, the lamp over her
      add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 1.6), surf('paint', '#d9cbb0', 0.7, 0)), ...at(5.6, y0 + 0.5, 2.0));
      add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 2.2), carbon), ...at(depth - 0.5, y0 + 2.2, -1.0));
      for (let i = 0; i < 5; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3 + (i % 3) * 0.08, 0.18 + (i % 2) * 0.1), surf('paint', ['#6a8c8a', '#c06a4a', '#d9cbb0', '#3a4a6a', '#a89060'][i], 0.7, 0)), ...at(depth - 0.5, y0 + 2.42, -1.8 + i * 0.36));
      add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.8), surf('paint', '#2a2c33', 0.6, 0.2)), ...at(4.2, y0 + 0.4, -3.0)); add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.7), lit('#e2479e', 10)), ...at(4.2, y0 + 1.2, -3.0));
      for (let i = 0; i < 5; i++) add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), (memo.get('leaf') || (memo.set('leaf', new THREE.MeshLambertNodeMaterial({ color: '#4a7a3a' })), memo.get('leaf')))), ...at(4.1 + (i % 2) * 0.12, y0 + 0.75, -3.25 + i * 0.13));
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.3, 16, 1, true), lit('#ffd2a0', 26)), ...at(2.6, y0 + 2.75, 0.6)); add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.45, 4), carbon), ...at(2.6, y0 + 3.05, 0.6));
      const lamp = new THREE.PointLight(0xffb878, 26, 9, 2); lamp.position.set(...at(2.6, y0 + 2.5, 0.6)); G.add(lamp);
      const fill = new THREE.PointLight(0xffc898, 55, 6, 2); fill.position.set(...at(0.5, y0 + 1.6, 0.3)); G.add(fill); // (the window side, so her front reads: the street's lamps and the window across, ~30 lux on her)
      // the curtain: sheer cloth drawn over the window's up-street half, lit from the room; its brightness the windows' memory sets
      const cc = document.createElement('canvas'); cc.width = 256; cc.height = 256; const cg = cc.getContext('2d'); cg.fillStyle = '#fff4e2'; cg.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 4) { const k = 0.5 + 0.5 * Math.sin(x * 0.11) * Math.sin(x * 0.027 + 1.3); cg.fillStyle = 'rgba(150,90,40,' + (0.06 + 0.16 * k).toFixed(3) + ')'; cg.fillRect(x, 0, 2, 256); }
      const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
      const F2W = /[?&]fall=2/.test(location.search); // (?fall=2, landing 7: these two the warmest, softest light of the minute)
      const cm = new THREE.MeshBasicMaterial({ map: ct, color: F2W ? new THREE.Color(1.35, 0.95, 0.62) : new THREE.Color(0.42, 0.42, 0.42), transparent: true, opacity: F2W ? 0.8 : 0.62, depthWrite: false, side: THREE.DoubleSide });
      const win = add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.5), cm), ...at(0.45, yw, -0.8), 0, ry, 0, false); f[fam === 'clyde' ? 'winL' : 'winR'] = win;
      add(new THREE.Mesh(new THREE.TorusGeometry(wr + 0.04, 0.11, 10, 56), steel), ...at(-0.02, yw, 0), 0, ry, 0); add(new THREE.Mesh(new THREE.TorusGeometry(wr - 0.06, 0.016, 6, 56), lit('#ffc890', 26)), ...at(-0.04, yw, 0), 0, ry, 0, false);
      const glow = F2W ? glowSprite('#ffa850', 6.5, 0.5) : glowSprite('#ffb65c', 4, 0.25); glow.position.set(...at(-0.5, yw, 0)); G.add(glow); f[fam === 'clyde' ? 'glowL' : 'glowR'] = glow;
      const wl = new THREE.PointLight(0xffb070, 40, 16, 2); wl.position.set(...at(-1.4, yw, 0)); G.add(wl); f[fam === 'clyde' ? 'winLightL' : 'winLightR'] = wl; // (no halo: it stands for the window's light, with no bulb of its own to stand in one)
      // the mother: a step in from the window, looking out across the street to the other's window
      const O = M.O, other = HOMES.find((h) => h.s !== s || h.zc !== zc), ox = other.s * 17, oz = other.zc, mx = s * 18.3, mz = zc + 0.45, yaw = ST2 ? (s < 0 ? Math.PI / 2 : -Math.PI / 2) + (zc > 0 ? -0.35 : 0.35) : Math.atan2(ox - mx, oz - mz) * 0.75 + (s < 0 ? Math.PI / 2 : -Math.PI / 2) * 0.25; // (?win=2: out at the street, a little toward the other's window)
      const mom = Prologue.extra(M, fam + '.mom', { x: O.x + mx, y: O.y + y0 + 0.2, z: O.z + mz, yaw, rim: fam === 'clyde' ? '#ffd9c0' : '#ffc8d0' });
      const P = PD({ lean: -6, hdP: 10, rR: 0.2, aR: 12, yR: -0.3, rL: 0.22, aL: -8, yL: -0.12 }), ph = fam === 'clyde' ? 0 : 1.7;
      mom.anim.setProc((e, out) => { copyPose(P, out); out.lean += Math.sin(e.time * 0.7 + ph) * 0.03; out.hdP += Math.sin(e.time * 0.45 + ph) * 0.06; return out; }, 0.001);
      // her pod: a smooth shell on her belly, a seam of light round its hatch beating with the baby's heart
      const pod = new THREE.Group(), shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), surf('paint', '#2a2630', 0.35, 0.3)); shell.scale.set(0.2, 0.19, 0.15); pod.add(shell);
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.01, 6, 32), lit('#ffb060', 40)); seam.position.z = 0.13; pod.add(seam); G.add(pod);
      const beat = glowSprite('#ffa040', 0.5, 0.8); G.add(beat); f[fam === 'clyde' ? 'beatL' : 'beatR'] = beat;
      mom.farAt = 1e4; // (never the far tier's stand-in: the shot is about her, js/cast.js CastFar)
      mom.update(0); this.moms.push({ mom, pod, beat, seam, floats: PodRow.floats(mom) }); // (her body built now, and made drawable before its first frame)
      // under it: the porch lamp; under hers a shrine, a niche with a candle's light
      add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lit('#ffd9a0', ST2 ? 30 : 900)), ...at(0.6, 3.0, 1.5), 0, 0, 0, false); // (?win=2: low, under the windows: not the frame's brightest point)
      const porch = new THREE.PointLight(0xffc488, ST2 ? 10 : 30, 9, 2); porch.position.set(...at(0.4, 2.8, 1.5)); G.add(porch); airLights.push(porch);
      if (fam === 'vee') { add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 1.0), surf('paint', '#2a1c16', 0.7, 0)), ...at(1.4, 0.9, -2.0)); add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lit('#ffb35c', 1200)), ...at(1.08, 0.95, -2.0), 0, 0, 0, false); const c = new THREE.PointLight(0xffa050, 6, 4, 2); c.position.set(...at(0.8, 1.0, -2.0)); G.add(c); }
    }

    // ── the air under the glass: warm (70 kPa, the main's steam in it), so the lamps stand in halos and the houses' shadows cut through
    // them; the crossing's stretch of it, where the camera is (js/webgpu/air.js) ──
    this.air = Air.halos(G, { lights: airLights, density: 0.012 }); // (misty: the main's steam in it)
    // ── motes adrift in the light, steam off the main's joints ──
    { const S = Sprites({ R: 1e30 }), r2 = lcg(53);
      for (let i = 0; i < 900; i++) { const life = 8 + 8 * r2(); S.add((r2() - 0.5) * 30, 0.5 + 12 * r2(), -40 + 160 * r2(), 0.03, [9, 7, 5], 2, [(r2() - 0.5) * 0.3, (r2() - 0.3) * 0.2, (r2() - 0.5) * 0.3], r2() * life, life, 1); }
      for (const [vx, vz] of [[-1.4, 98], [1.4, 130], [-1.4, 170], [1.4, 210]]) for (let i = 0; i < 60; i++) { const life = 4 + 2 * r2(); S.add(vx, 3.4, vz, 0.4 + 0.6 * r2(), [0.5, 0.48, 0.46], 2, [(r2() - 0.5) * 0.3, 0.6 + 0.4 * r2(), (r2() - 0.5) * 0.3], r2() * life, life, 0); } // (off the main's joints, away from where the camera comes down)
      for (const m of memo.values()) probed(m); G.traverse((o) => { if (o.material && o.material.isMeshStandardMaterial !== undefined) probed(o.material); });
      if (this.deck) this.deck.envMapIntensity = 0.45; // (the probe sees the street from 5 m up: in a pool at the deck's grazing angle its blurred house fronts read as a pale sheet)
      this.U = { time: TSL.uniform(0), cam: TSL.uniform(new THREE.Vector3()), pxK: TSL.uniform(0.001), g: TSL.uniform(0) }; const mesh = S.build(this.U); mesh.renderOrder = 30; G.add(mesh); this.motes = mesh; }
  },

  // a cast body's finish is one 8-bit number a vertex, a vertex format WebGPU doesn't take: given to it as floats, on a geometry of its own
  // (a new one, so nothing drawn before keeps the old layout). The figures' carrying-across, js/webgpu/figure.js, is the place for this for
  // every body; until then, the mothers'
  floats(who) { let done = false; who.fig.group.traverse((o) => { const a = o.geometry && o.geometry.attributes.aFinish; if (a && a.array instanceof Uint8Array) { const g = o.geometry.clone(); g.setAttribute('aFinish', new window.THREE.Float32BufferAttribute(Float32Array.from(a.array, (v) => v / 255), 1)); o.geometry = g; done = true; } }); return done; },

  // the street's probe taken (under the fall's hold, the camera elsewhere): drawn into the target the surfaces are not reading, then theirs
  capture(M) {
    const P = this.probe; if (!P || typeof R === 'undefined') return; const c = new window.THREE.CubeCamera(0.3, 4000, P.b); c.position.set(M.O.x + P.at[0], M.O.y + P.at[1], M.O.z + P.at[2]); c.updateMatrixWorld(true);
    const f = R.fxGroup && R.fxGroup.visible; if (R.fxGroup) R.fxGroup.visible = false; try { c.update(R.renderer, R.scene); } finally { if (R.fxGroup) R.fxGroup.visible = f; }
    for (const m of P.mats) m.envMap = P.b.texture; [P.a, P.b] = [P.b, P.a];
  },

  // the same, a face a frame, so no frame draws the street six times (a whole capture is ~65 ms of one frame): true when the six are in
  // and the surfaces read them. What it sees is the street alone, as from its own point: everything else the caller names hidden (the
  // fall's town and planet, js/webgpu/fall.js), the street's motes sized for the probe, not for the fall's camera 50 km off (sized for that,
  // each was 75 m across, and the probe came back blown out to white, the street a white glare from 10 s on, 2026-11-26), and the first of
  // the two passes lit without the old probe (one blown out lit the next). Each pass after sees the one before's light on the walls (the fall takes six)
  captureStep(M, hide = []) {
    hide = [...hide, this.motes, M.f.glowL, M.f.glowR].filter(Boolean); // (the street's motes, steam and window glows: additive, faded against the frame's own depth, which the probe's faces aren't; unfaded they piled into a white glow that lit every wall, 2026-11-26)
    const P = this.probe; if (!P || typeof R === 'undefined') return true; const r = R.renderer, THREE = window.THREE;
    if (!P.cam || P.cam.renderTarget !== P.b) { P.cam = new THREE.CubeCamera(0.3, 4000, P.b); P.face = 0; }
    const c = P.cam; if (P.face === 0) { c.position.set(M.O.x + P.at[0], M.O.y + P.at[1], M.O.z + P.at[2]); c.updateMatrixWorld(true); if (c.coordinateSystem !== r.coordinateSystem) { c.coordinateSystem = r.coordinateSystem; c.updateCoordinateSystem(); } }
    const rt = P.b, i = P.face, cur = [r.getRenderTarget(), r.getActiveCubeFace(), r.getActiveMipmapLevel()], auto = rt.texture.mipmapsAutoUpdate, fx = R.fxGroup && R.fxGroup.visible, U = this.U;
    const was = hide.map((o) => o.visible), uc = U && U.cam.value.clone(), up = U && U.pxK.value, dark = !P.lit, ei = dark ? [...P.mats].map((m) => m.envMapIntensity) : null;
    for (const o of hide) o.visible = false; if (R.fxGroup) R.fxGroup.visible = false; if (U) { U.cam.value.set(...P.at); U.pxK.value = 2 / 128; } if (dark) for (const m of P.mats) m.envMapIntensity = 0;
    rt.texture.mipmapsAutoUpdate = i === 5 ? auto : false; // (the mips made with the last face, all six there)
    const nf = r._nodes && r._nodes.nodeFrame; if (nf) nf.update(); // (a frame of its own: what three works out once a frame from the camera, worked out for this face's, not kept from the fall's camera 50 km off)
    try { r.setRenderTarget(rt, i, c.activeMipmapLevel); r.render(R.scene, c.children[i]); }
    finally { r.setRenderTarget(cur[0], cur[1], cur[2]); rt.texture.mipmapsAutoUpdate = auto; hide.forEach((o, k) => { o.visible = was[k]; }); if (R.fxGroup) R.fxGroup.visible = fx; if (U) { U.cam.value.copy(uc); U.pxK.value = up; } if (dark) [...P.mats].forEach((m, k) => { m.envMapIntensity = ei[k]; }); }
    if (++P.face < 6) return false;
    rt.texture.needsPMREMUpdate = true; P.face = 0; P.lit = true; for (const m of P.mats) m.envMap = P.b.texture; [P.a, P.b] = [P.b, P.a]; return true;
  },
  // a new capture from nothing (the first pass lit without the old probe)
  recapture() { if (this.probe) { this.probe.lit = false; this.probe.face = 0; } },

  // each frame of the windows' memory (and the fall's end): the pods' beat behind the curtains, the windows' light on the street as bright
  // as the window the memory has lit, the air's clock
  tick(M, t) {
    const f = M.f;
    for (const k of ['beatL', 'beatR']) { const b = f[k]; if (!b) continue; const ph = (t * (k === 'beatL' ? 1.08 : 1.15)) % 1, p = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0); b.material.opacity = 0.35 + 0.6 * p; }
    for (const [w, l] of [['winL', 'winLightL'], ['winR', 'winLightR']]) if (f[w] && f[l]) f[l].intensity = 95 * f[w].material.color.r;
    // each mother's pod rides her belly (its frame from her torso: up her spine, out of her front), its seam and glow on the heart's beat
    for (const it of this.moms || []) { const { mom, pod, beat, seam } = it;
      if (!it.floats) it.floats = PodRow.floats(mom); // (once her body is built)
      const J = mom.J; if (!J || !J.hip) continue; const THREE = window.THREE, Y = J.torsoUp.clone(), Z = J.cF.clone().addScaledVector(Y, -J.cF.dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
      pod.position.copy(J.hip).lerp(J.neck, 0.3).addScaledVector(Z, 0.12).sub(M.O); pod.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      beat.position.copy(pod.position).addScaledVector(Z, 0.16); seam.scale.setScalar(1 + 0.04 * beat.material.opacity); }
    if (this.air) this.air.update(); // (the window lights brighten with the memory)
    Windows.time(t); // (a television's flicker, someone's sway)
    // a window's glow (the light it puts in the air, seen from the street) fades as the camera comes close: pushed in to the window it
    // hung between the lens and the room, an orange veil over her. Its brightness is what the memory last asked for (js/prologue.js)
    if (typeof R !== 'undefined' && R.camera) for (const k of ['glowL', 'glowR']) { const g = f[k]; if (!g) continue; const u = g.userData, mt = g.material;
      if (u.wrote === undefined || Math.abs(mt.opacity - u.wrote) > 1e-6) u.want = mt.opacity; // (set from outside since this last wrote it)
      const d = R.camera.position.distanceTo(g.getWorldPosition(u.at || (u.at = new window.THREE.Vector3()))), x = Math.min(1, Math.max(0, (d - 3) / 6));
      mt.opacity = u.wrote = u.want * x * x * (3 - 2 * x); }
    const U = this.U; if (U && typeof R !== 'undefined' && R.camera) { U.time.value = t; U.cam.value.copy(R.camera.position).sub(M.O); U.pxK.value = (2 * Math.tan((R.camera.fov * Math.PI) / 360)) / Math.max(1, R.h || innerHeight); }
  },
};
