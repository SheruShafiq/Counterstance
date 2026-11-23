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
// many copies of one small thing, each placed, turned and sized
function instances(THREE, geo, mat, list, shadow = false) {
  if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), V = THREE.Vector3;
  list.forEach(([x, y, z, rx, ry, rz, sx, sy, sz], i) => im.setMatrixAt(i, m4.compose(new V(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new V(sx, sy, sz))));
  if (shadow) { im.castShadow = true; im.receiveShadow = true; } return im;
}

export const PodRow = {
  build(M) {
    const THREE = window.THREE, TSL = window.TSL, { positionGeometry, fract, smoothstep, abs, min, mix, vec2, vec3, float, floor, sin, dot } = TSL, f = M.f, G = new THREE.Group();
    G.position.copy(M.O); M.root.add(G); f.podRow = G; f.winK = 0.55;
    const add = (o, x, y, z, rx = 0, ry = 0, rz = 0, shadow = true) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (shadow) { o.castShadow = true; o.receiveShadow = true; } G.add(o); return o; };
    const put = (o) => { if (o) G.add(o); return o; };
    const carbon = Surface.make('metal', '#1d1c1f', 0.55, 0.3), steel = Surface.make('metal', '#3a3c40', 0.45, 0.7);
    const lag = (() => { const m = Surface.make('metal', '#b9bfc2', 0.5, 0.35), r = fract(positionGeometry.y.div(1.2)); m.colorNode = m.colorNode.mul(smoothstep(0, 0.04, r).mul(smoothstep(1, 0.96, r)).mul(0.35).add(0.65)); return m; })(); // (the main's silver lagging, its wraps' seams)
    const lit = (hex, nits) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }); m.colorNode = vec3(...new THREE.Color(hex).toArray()).mul(nits); return m; }; // (a surface giving off light, nits)
    const TONES = ['#8a4229', '#7a3b26', '#6e3220', '#93502f', '#d9cbb0'], walls = TONES.map(() => merger()), rnd = lcg(9);
    const L = { amber: [], grow: [], dark: [], round: [], gallery: [], rail: [], leg: [], stall: [], sign: [[], [], []], tank: [], stack: [], branch: [], drop: [] }, lamps = [];

    // ── the deck: cast slabs over the ice, darker down the middle under the main, a gutter along each house line ──
    { const m = Surface.make('concrete', '#5a5550', 0.85, 0), wx = positionGeometry.x, wz = positionGeometry.y.negate().add(80), ax = abs(wx);
      const hash = (c) => fract(sin(dot(c, vec2(12.9898, 78.233))).mul(43758.5453));
      const s = vec2(wx.div(4), wz.div(3)), fs = fract(s), slab = min(smoothstep(0, 0.012, fs.x).mul(smoothstep(1, 0.988, fs.x)), smoothstep(0, 0.016, fs.y).mul(smoothstep(1, 0.984, fs.y))), tone = hash(floor(s)).mul(0.25).add(0.85);
      const gutter = smoothstep(16.3, 16.5, ax).mul(smoothstep(17.1, 16.9, ax)), spine = smoothstep(3.4, 3, ax).mul(0.25);
      m.colorNode = m.colorNode.mul(tone.mul(slab.mul(0.45).add(0.55))).mul(float(1).sub(gutter.mul(0.55)).sub(spine));
      const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 640), m); g.rotation.x = -Math.PI / 2; g.position.set(0, 0.02, 80); g.receiveShadow = true; G.add(g); }

    // ── the houses along both sides: on legs, storeys stepping back from the street, galleries, panels lit from the rooms ──
    const house = (side, zc, w, front0, detail) => {
      const n = 3 + Math.floor(rnd() * (detail ? 3 : 2.5)), depth0 = 11 + rnd() * 4, tone = Math.floor(rnd() * 4), legX = [front0 + 0.3, front0 + depth0 * 0.5, front0 + depth0 - 0.3];
      for (const lx of legX) for (const dz of [-w / 2 + 0.4, w / 2 - 0.4]) L.leg.push([side * lx, 1.6, zc + dz, 0, 0, 0, 1, 1, 1]);
      let front = front0;
      for (let i = 0; i < n; i++) {
        const y0 = 3.2 + i * 3.25, step = i >= 2 ? 0.8 + rnd() * 1.6 : 0; front += step; const depth = depth0 - (front - front0) * 0.6, top = i === n - 1;
        walls[top && rnd() < 0.55 ? 4 : (tone + (i % 2)) % 4].add(rbox(THREE, depth, 3.15, w, 0.45), side * (front + depth / 2), y0 + 1.6, zc);
        if (!detail) { if (rnd() < 0.6) L.amber.push([side * (front - 0.03), y0 + 1.7, zc, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, w * (0.4 + rnd() * 0.3), 1.0, 1]); continue; }
        // the street face: a lantern band, a grow window or dark glass; now and then a round window
        // (a window to each room: lit amber, a grow lamp's magenta, or dark; now and then a round one)
        const fx = side * (front - 0.03), ry = side > 0 ? -Math.PI / 2 : Math.PI / 2, nw = 1 + Math.floor(w / 3.4);
        for (let k = 0; k < nw; k++) { const zz = zc - w / 2 + (w * (k + 0.5)) / nw + (rnd() - 0.5) * 0.4, u = rnd();
          if (u < 0.12) L.round.push([fx, y0 + 1.65, zz, 0, ry, 0, 0.5, 0.5, 1]);
          else (u < 0.5 ? L.amber : u < 0.64 ? L.grow : L.dark).push([fx, y0 + 1.7 + (rnd() - 0.5) * 0.2, zz, 0, ry, 0, 1.1 + rnd() * 0.9, 1.15 + rnd() * 0.35, 1]); }
        if (rnd() < 0.75) { L.gallery.push([side * (front - 0.65), y0 - 0.05, zc, 0, 0, 0, 1.3, 0.14, w - 0.2]); L.rail.push([side * (front - 1.25), y0 + 0.95, zc, 0, 0, 0, 0.06, 0.06, w - 0.2]);
          if (i < n - 1 && rnd() < 0.4) { const a = Math.atan2(3.25, 4.2), e = (rnd() < 0.5 ? -1 : 1); L.gallery.push([side * (front - 0.75), y0 + 1.62, zc + e * (w / 2 - 2.4), a * e, 0, 0, 0.95, 0.12, 5.3]); } } // (an outside stair up to the next gallery)
      }
      if (rnd() < 0.5) L.tank.push([side * (front + 3 + rnd() * 3), 3.2 + n * 3.25 + 1.1, zc, 0, 0, 0, 1, 1, 1]);
      if (rnd() < 0.6) L.stack.push([side * (front + 6 + rnd() * 3), 3.2 + n * 3.25 + 1.5, zc + (rnd() - 0.5) * w * 0.5, 0, 0, 0, 1, 1, 1]);
      return n;
    };
    for (const side of [-1, 1]) {
      for (let z = 330; z > -175;) {
        const w = 6 + rnd() * 4, zc = z - w / 2; z -= w + 0.35; const n = house(side, zc, w, 17, true);
        // under it: a stall now and then (a betting stall's pink, a limb shop's cyan, a pod fitter's amber), a shrine's candle
        const u = rnd(); if (u < 0.45) { const k = Math.floor(rnd() * 3); L.stall.push([side * 19.2, 1.25, zc, 0, 0, 0, 3.4, 2.5, w * 0.62]); L.sign[k].push([side * 17.45, 2.85, zc, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, w * 0.5, 0.55, 1]); }
        // the house's pipe off the main, overhead across the lane, and down into it (none over the head of the street, where the camera lands)
        if ((zc > 46 || zc < -16) && rnd() < 0.6) { const y = 7.2 + rnd() * 1.6; L.branch.push([side * 9.2, y, zc, 0, 0, Math.PI / 2, 1, 15.6, 1]); L.drop.push([side * 1.4, (y + 3.3) / 2, zc, 0, 0, 0, 1, y - 3.3, 1]); }
        if (zc > -30 && zc < 150 && rnd() < 0.55) lamps.push([side * 14.5, 4.2, zc, 0xffb070, 70]); // (the houses' own light on the lane)
        void n;
      }
      for (let z = 330; z > -175;) { const w = 7 + rnd() * 5, zc = z - w / 2; z -= w + 0.6; house(side, zc, w, 34 + rnd() * 4, false); } // (the row behind)
    }
    TONES.forEach((t, i) => { if (walls[i].count) G.add(walls[i].mesh(THREE, Surface.make('concrete', t, 0.8, 0))); }); // (cast composite: mottled, grimier near the ground)
    const plane = new THREE.PlaneGeometry(1, 1), disc = new THREE.CircleGeometry(1, 24);
    put(instances(THREE, plane, lit('#ffb35c', 6), L.amber)); put(instances(THREE, plane, lit('#e2479e', 5), L.grow)); put(instances(THREE, plane, Surface.make('metal', '#0b0d12', 0.15, 0.2), L.dark)); put(instances(THREE, disc, lit('#ffd9a8', 12), L.round));
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, L.gallery, true)); put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), steel, L.rail));
    put(instances(THREE, new THREE.CylinderGeometry(0.24, 0.3, 3.2, 10), carbon, L.leg, true));
    put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), Surface.make('paint', '#3a2a24', 0.6, 0.1), L.stall, true));
    ['#ff3c96', '#3ad7ee', '#ffb35c'].forEach((c, k) => put(instances(THREE, plane, lit(c, 14), L.sign[k])));
    put(instances(THREE, new THREE.CylinderGeometry(1.3, 1.3, 2.2, 16), Surface.make('paint', '#6d7174', 0.5, 0.4), L.tank, true)); put(instances(THREE, new THREE.CylinderGeometry(0.22, 0.22, 3, 8), steel, L.stack, true));
    put(instances(THREE, new THREE.CylinderGeometry(0.22, 0.22, 1, 10), lag, L.branch, true)); put(instances(THREE, new THREE.CylinderGeometry(0.22, 0.22, 1, 10), lag, L.drop, true));
    for (const [x, y, z, c, cd] of lamps) { const l = new THREE.PointLight(c, cd, 18, 2); l.position.set(x, y, z); G.add(l); }

    // ── the heat main down the middle, on its trestles; it dives into the deck before the head of the street and rises between the two homes ──
    { for (const sx of [-1, 1]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 308, 24), lag), sx * 1.4, 2.6, 176, Math.PI / 2, 0, 0); add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.7, 12, 20, Math.PI / 2), lag), sx * 1.4, 1.7, 22.9, 0, Math.PI / 2, Math.PI); }
      const tr = []; for (let z = 26; z < 330; z += 8) tr.push([0, 1.6, z, 0, 0, 0, 5.2, 0.35, 0.5], [-2.4, 0.9, z, 0, 0, 0, 0.3, 1.8, 0.3], [2.4, 0.9, z, 0, 0, 0, 0.3, 1.8, 0.3]);
      put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, tr, true));
      add(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 2.4), steel), 0, 0.15, 22); // (where it goes under: a hatch in the deck)
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 9.6, 16), lag), 0, 4.8, -9.2); // (rising between the two homes)
      for (const sx of [-1, 1]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 12), lag), sx * 0.9, 8.6, -9.2, 0, 0, Math.PI / 2);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.25, 20), Surface.make('paint', '#8a4229', 0.5, 0.6)), 0, 5.8, -8.6, Math.PI / 2, 0, 0); } // (a valve wheel)

    // ── the trellis arches across the street every 24 m: lamps on them (one a light), washing on lines between ──
    { const seg = [], bulbs = [], wash = [[], [], []];
      for (let z = 26; z < 330; z += 24) {
        const P = (x) => 15.5 - (x / 17) ** 2 * 9, N = 14;
        for (let i = 0; i < N; i++) { const x0 = -17 + (34 * i) / N, x1 = -17 + (34 * (i + 1)) / N, y0 = P(x0), y1 = P(x1), len = Math.hypot(x1 - x0, y1 - y0); seg.push([(x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, Math.atan2(y1 - y0, x1 - x0), len + 0.05, 0.35, 0.35]); }
        for (const x of [-9, 0, 9]) bulbs.push([x, P(x) - 0.45, z, 0, 0, 0, 1, 1, 1]);
        const l = new THREE.PointLight(0xffc890, 320, 34, 2); l.position.set(0, P(0) - 0.8, z); G.add(l);
        if (z > 60) for (let i = 0; i < 9; i++) { const x = -8 + i * 2 + rnd() * 0.6, sag = 0.6 * Math.sin(((x + 9) / 18) * Math.PI); wash[i % 3].push([x, P(8.6) - 0.3 - sag - 0.4, z + 0.05, 0, 0, (rnd() - 0.5) * 0.1, 0.7 + rnd() * 0.5, 0.8 + rnd() * 0.4, 1]); }
      }
      put(instances(THREE, new THREE.BoxGeometry(1, 1, 1), carbon, seg, true)); put(instances(THREE, new THREE.SphereGeometry(0.28, 12, 8), lit('#ffd2a0', 700), bulbs));
      ['#5aa8b8', '#d9cbb0', '#c0446e'].forEach((c, k) => put(instances(THREE, plane, new THREE.MeshLambertNodeMaterial({ color: c, side: THREE.DoubleSide }), wash[k]))); }

    // ── the two homes at the head of the street: two narrow houses on legs, the main rising between them; on each one's first floor the
    // mother's round window, the curtain lit from inside, her shadow on it (its colour the memory's to set) ──
    for (const sx of [-1, 1]) {
      const x0 = sx * 4.1, tone = sx < 0 ? '#7a3b26' : '#8a4229', m = merger(), zf = -6.6; // (zf: the front face)
      m.add(rbox(THREE, 7.0, 3.2, 7, 0.55), x0, 4.8, zf - 3.5); m.add(rbox(THREE, 7.0, 3.2, 7, 0.55), x0, 8.05, zf - 3.6); m.add(rbox(THREE, 5.6, 2.8, 6, 0.5), x0 - sx * 0.5, 11.1, zf - 3.9);
      G.add(m.mesh(THREE, Surface.make('concrete', tone, 0.8, 0)));
      add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.4, 7.0), Surface.make('concrete', '#d9cbb0', 0.85, 0)), sx * 7.45, 6.45, zf - 3.5); // (the outer wall's foam cladding)
      for (const lx of [x0 - 3.1, x0 + 3.1]) for (const lz of [zf - 0.5, zf - 6.5]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 3.2, 10), carbon), lx, 1.6, lz);
      // the window: the curtain lit from inside, its frame, a warm hair of light round it
      const cm = new THREE.MeshBasicMaterial({ map: Descent.curtain(sx), color: new THREE.Color(0.42, 0.42, 0.42) }), win = add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), cm), x0 + sx * 0.1, 4.6, -6.2, 0, 0, 0, false);
      add(new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.12, 10, 48), steel), x0 + sx * 0.1, 4.6, -6.15); add(new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.018, 6, 48), lit('#ffc890', 30)), x0 + sx * 0.1, 4.6, -6.12, 0, 0, 0, false);
      f[sx < 0 ? 'winL' : 'winR'] = win;
      const glow = glowSprite('#ffb65c', 5, 0.35); glow.position.set(x0 + sx * 0.1, 4.6, -5.9); G.add(glow); f[sx < 0 ? 'glowL' : 'glowR'] = glow;
      const beat = glowSprite('#ffa040', 0.7, 0.8); beat.position.set(x0 + sx * 0.1 + (sx < 0 ? 0.18 : -0.18), 4.25, -6.0); G.add(beat); f[sx < 0 ? 'beatL' : 'beatR'] = beat;
      const wl = new THREE.PointLight(0xffb070, 40, 16, 2); wl.position.set(x0, 4.6, -4.8); G.add(wl); f[sx < 0 ? 'winLightL' : 'winLightR'] = wl;
      // the floor above: a lantern band and a grow window; the attic's porthole; the gallery and the outside stair on the outer side
      add(new THREE.Mesh(plane, lit('#ffb35c', 8)), x0 - sx * 0.4, 8.2, zf + 0.03, 0, 0, 0, false); G.children[G.children.length - 1].scale.set(4.6, 1.0, 1);
      add(new THREE.Mesh(plane, lit('#e2479e', 6)), x0 + sx * 2.2, 7.3, zf + 0.03, 0, 0, 0, false); G.children[G.children.length - 1].scale.set(1.5, 0.7, 1);
      add(new THREE.Mesh(disc, sx < 0 ? lit('#ffd9a8', 14) : Surface.make('metal', '#0b0d12', 0.15, 0.2)), x0 - sx * 0.6, 11.0, zf - 0.85, 0, 0, 0, false); G.children[G.children.length - 1].scale.setScalar(0.45);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 7.2), carbon), sx * 8.3, 6.4, zf - 3.5); add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 7.2), steel), sx * 8.95, 7.4, zf - 3.5);
      for (let i = 0; i < 11; i++) add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.34), carbon), sx * 8.3, 0.3 + i * 0.58, zf + 4.6 - i * 0.42); // (its steps, up the outside to the gallery)
      // under it: the porch lamp, and under hers a shrine: a niche with a candle's light
      add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), lit('#ffd9a0', 900)), x0, 3.0, zf - 0.6, 0, 0, 0, false);
      const porch = new THREE.PointLight(0xffc488, 30, 9, 2); porch.position.set(x0, 2.8, zf - 0.4); G.add(porch);
      if (sx > 0) { add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.3, 0.6), Surface.make('paint', '#2a1c16', 0.7, 0)), x0 + 1.6, 0.9, zf - 2.2); add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lit('#ffb35c', 1200)), x0 + 1.6, 0.95, zf - 1.88, 0, 0, 0, false); const c = new THREE.PointLight(0xffa050, 6, 4, 2); c.position.set(x0 + 1.6, 1.0, zf - 1.7); G.add(c); }
    }

    // ── the air under the glass: motes adrift in the light, steam off the main's joints ──
    { const S = Sprites({ R: 1e30 }), r2 = lcg(53);
      for (let i = 0; i < 900; i++) { const life = 8 + 8 * r2(); S.add((r2() - 0.5) * 30, 0.5 + 12 * r2(), -40 + 160 * r2(), 0.03, [9, 7, 5], 2, [(r2() - 0.5) * 0.3, (r2() - 0.3) * 0.2, (r2() - 0.5) * 0.3], r2() * life, life, 1); }
      for (const [vx, vz] of [[-1.4, 98], [1.4, 130], [-1.4, 170], [1.4, 210]]) for (let i = 0; i < 60; i++) { const life = 4 + 2 * r2(); S.add(vx, 3.4, vz, 0.4 + 0.6 * r2(), [0.5, 0.48, 0.46], 2, [(r2() - 0.5) * 0.3, 0.6 + 0.4 * r2(), (r2() - 0.5) * 0.3], r2() * life, life, 0); } // (off the main's joints, away from where the camera comes down)
      this.U = { time: TSL.uniform(0), cam: TSL.uniform(new THREE.Vector3()), pxK: TSL.uniform(0.001), g: TSL.uniform(0) }; const mesh = S.build(this.U); mesh.renderOrder = 30; G.add(mesh); }
  },

  // each frame of the windows' memory (and the fall's end): the pods' beat behind the curtains, the windows' light on the street as bright
  // as the window the memory has lit, the air's clock
  tick(M, t) {
    const f = M.f;
    for (const k of ['beatL', 'beatR']) { const b = f[k]; if (!b) continue; const ph = (t * (k === 'beatL' ? 1.08 : 1.15)) % 1, p = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0); b.material.opacity = 0.35 + 0.6 * p; }
    for (const [w, l] of [['winL', 'winLightL'], ['winR', 'winLightR']]) if (f[w] && f[l]) f[l].intensity = 95 * f[w].material.color.r;
    const U = this.U; if (U && typeof R !== 'undefined' && R.camera) { U.time.value = t; U.cam.value.copy(R.camera.position).sub(M.O); U.pxK.value = (2 * Math.tan((R.camera.fov * Math.PI) / 360)) / Math.max(1, R.h || innerHeight); }
  },
};
