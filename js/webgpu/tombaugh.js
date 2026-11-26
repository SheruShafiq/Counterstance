// What people built round Tombaugh (design sheets 2 and 6: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc), for the views of it from
// far and high (the fall onto it first, js/webgpu/fall.js): the great dome (its glass, its net running to the Heart's collar, its
// anchors), the districts under it, the Heart (its pit, its tower up through the crown, the radiator crown out in the cold glowing dull
// red), the chapel and its antennas, the dead strip on the east rim and its sign, the crawler lock and its road down the shore with a
// crawler on it, the port's pads at the foot of the shore (ships grounded, a tanker venting, a lander coming down), and the gate on the
// ice. All in the town's map frame (Plan.TOWN, js/webgpu/pluto.js): metres, x east, z south, y up, the Heart at the origin.
// ctx: { group, U (the frame's uniforms), GR (the terrain), lights / dyn (Sprites: still and moving lights), put(o, x, y, z) (adds an
// object at a place, kept on the curve), keep(x, z) (true where something nearer is built instead), times: { port } }
import { REGION, WHITE, BASE } from './pluto.js';
import { Surface } from './surface.js';

const lcg = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const deg = Math.PI / 180;
const F2 = typeof location !== 'undefined' && /[?&]fall=2/.test(location.search); // (minute one's round two: a warm dome, a dark net, warm work lights)

export const Tombaugh = {
  build(ctx) {
    const THREE = window.THREE; ctx.std = (color, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardNodeMaterial({ color, roughness: rough, metalness: metal, fog: false, ...extra });
    ctx.L = (x, y, z, size, col, nits, kind = 0, life = 1, t0 = 0) => ctx.lights.add(x, y, z, size, col.map((c) => c * nits), kind, [0, 0, 0], t0, life);
    const ticks = [];
    this.dome(ctx); this.districts(ctx); this.heart(ctx); this.chapel(ctx); this.rim(ctx); this.outskirts(ctx);
    ticks.push(this.crawler(ctx), this.crawler(ctx, REGION.lockN, [REGION.sites.power[0] + 100, REGION.sites.power[1] + 150], 4, 0.25, 23, 0.25, 450), this.port(ctx)); this.gate(ctx); // (the second: out of the north lock to the power station, under the fall's way in; its floodlights dimmer and its dust lighter: in full Sun, 4200 lit grains a few pixels across at 2 km summed into a star)
    return { tick: (t) => { for (const f of ticks) f && f(t); } };
  },

  // ── the great dome: its glass (dark, the black sky in it, the Sun's one glint sliding over the panes), its net to the Heart's collar,
  // its anchors; a ring of light across the panes where the fall goes through ──
  dome({ U, GR, std, put }) {
    const THREE = window.THREE, TSL = window.TSL, { vec3, float, Fn, normalize, dot, max, mix, smoothstep, length, pow, exp, reflect, abs, select, positionWorld, cameraPosition, normalWorld, positionLocal } = TSL;
    const T = Plan.TOWN, segs = 192, rr = 60, pos = [], idx = [];
    for (let i = 0; i <= rr; i++) { const r = T.collar + (T.R - T.collar) * Math.sin((Math.PI / 2) * i / rr); for (let j = 0; j <= segs; j++) { const a = (j / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, Plan.domeY(r), Math.sin(a) * r); } }
    for (let i = 0; i < rr; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    m.colorNode = Fn(() => {
      const V = normalize(cameraPosition.sub(positionWorld)), pane = GR.h22(TSL.floor(positionWorld.xz.div(4.5))).sub(0.5).mul(0.006); // (each pane laid a hair off true)
      const N = normalize(normalWorld.add(vec3(pane.x, 0, pane.y))), Nf = select(dot(N, V).lessThan(0), N.negate(), N);
      const glint = pow(max(dot(reflect(V.negate(), Nf), U.sunW), 0), 6000).mul(WHITE * 22), fres = pow(float(1).sub(abs(dot(Nf, V))), 5).mul(0.08);
      const rd = length(positionWorld.xz.sub(U.ring.xy)), flash = exp(rd.sub(U.ring.z).div(10).pow(2).negate()).mul(U.ring.w);
      // (?fall=2: the town's light through the glass, a warm bubble on the cold ice: brightest toward the foot, where the panes are seen at a slant)
      const inner = F2 ? vec3(1, 0.5, 0.18).mul(pow(float(1).sub(abs(dot(Nf, V))), 1.5).mul(0.8).add(0.35)).mul(smoothstep(T.crown, 0, positionLocal.y).mul(0.6).add(0.4)).mul(smoothstep(400, 2500, length(cameraPosition.sub(positionWorld)))).mul(WHITE * 0.24) : vec3(0); // (from afar a warm bubble; close, clear glass: the cold outside seen through it)
      return vec3(1, 0.98, 0.95).mul(glint).add(vec3(0.5, 0.62, 0.9).mul(fres)).add(vec3(0.85, 0.92, 1).mul(flash.mul(WHITE * 3))).add(inner);
    })();
    const glass = new THREE.Mesh(geo, m); glass.renderOrder = 20; glass.frustumCulled = false; put(glass, 0, 0, 0);
    // the net: meridians from the foot to the collar, rings across them; a cable catches the Sun on the dome's sunward side as a fine line
    const v = [], MER = 96, RINGS = 34, P = (a, r) => [Math.cos(a) * r, Plan.domeY(r) + 0.6, Math.sin(a) * r], ring = (j) => T.collar + (T.R - T.collar) * Math.sin((Math.PI / 2) * j / RINGS);
    for (let i = 0; i < MER; i++) { const a = (i / MER) * Math.PI * 2; for (let j = 0; j < RINGS; j++) v.push(...P(a, ring(j)), ...P(a, ring(j + 1))); }
    for (let j = 1; j < RINGS; j++) { const r = ring(j), n = 192; for (let i = 0; i < n; i++) v.push(...P((i / n) * Math.PI * 2, r), ...P(((i + 1) / n) * Math.PI * 2, r)); }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const nm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: F2 ? THREE.NormalBlending : THREE.AdditiveBlending });
    nm.colorNode = Fn(() => {
      const lp = positionLocal, r = length(lp.xz).max(1), u = r.div(T.R), dy = u.mul(u).mul(-1.5 * T.crown / T.R).div(float(1).sub(u.mul(u).mul(u)).max(0.02).sqrt());
      const N = normalize(vec3(lp.x.div(r).mul(dy.negate()), 1, lp.z.div(r).mul(dy.negate()))), dist = length(cameraPosition.sub(positionWorld));
      return vec3(0.75, 0.8, 0.88).mul(max(dot(N, U.sun), 0).mul(1.2).add(0.06)).mul(smoothstep(16000, 3000, dist)).mul(WHITE * 0.35);
    })();
    if (F2) { nm.colorNode = vec3(0.012, 0.011, 0.012).mul(WHITE); nm.opacityNode = TSL.smoothstep(9000, 1500, TSL.length(cameraPosition.sub(positionWorld))).mul(0.85); } // (?fall=2: the cables dark against the lit ice and the haze, not glowing)
    const net = new THREE.LineSegments(ng, nm); net.frustumCulled = false; net.renderOrder = 21; put(net, 0, 0, 0);
    const anchor = new THREE.InstancedMesh(new THREE.BoxGeometry(46, 22, 46), std('#5d5a55', 0.9), 16), m4 = new THREE.Matrix4();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; anchor.setMatrixAt(i, m4.makeRotationY(-a).setPosition(Math.cos(a) * 1450, 6, Math.sin(a) * 1450)); }
    anchor.frustumCulled = false; put(anchor, 0, 0, 0);
  },

  // ── the town's outskirts (the user, 2026-11-23: "the planet surroundings around the dome could use some love"). What a town of
  // generations out here makes of the ground round it, each thing for its reason: the dome's foot a foundation ring, an anchor at every
  // meridian of its net; beacons on masts for the landers; the tank farm by the lock (the air and water are made from the plain's ices,
  // kept as liquids in spheres); the air plant out on the uplands (the dome's air distilled from the plain's ices; the town's power is the Heart's reactor), its radiators in rows, dull red with the work's heat; the antenna farm; the crawler sheds and their containers by the
  // lock; pipelines on trestles and a power line on pylons into the town. The pads graded and the tracks worn between: js/webgpu/pluto.js ──
  outskirts({ std, put, L, U }) {
    const THREE = window.THREE, TSL = window.TSL, T = Plan.TOWN, S = REGION.sites, V3 = THREE.Vector3, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const red = [1, 0.06, 0.03], sod = [1, 0.6, 0.24], rnd = lcg(41);
    // a site: a group on its pad at the site's centre (placed and kept on the curved ground as one thing), its parts instanced in it
    const site = (x, z) => { const g = new THREE.Group(); put(g, x, BASE(x, z), z); return g; };
    const inst = (g, geo, mat, list, shadow = true) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0], i) => im.setMatrixAt(i, m4.compose(new V3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new V3(sx, sy, sz))));
      im.frustumCulled = false; im.castShadow = im.receiveShadow = shadow; g.add(im); return im; };
    const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), concrete = std('#6b665e', 0.92), steel = std('#7a7c7e', 0.45, 0.7), dark = std('#2c2b2b', 0.85, 0.2), white = std('#c9c6c0', 0.55, 0.3);
    // the foundation ring round the dome's foot, and an anchor block at each of the net's 96 meridians (the 16 great ones are the dome's)
    { const prof = [[1388, -3], [1388, 7], [1394, 9.5], [1420, 9.5], [1432, 2], [1436, -3]].map(([r, y]) => new THREE.Vector2(r, y)), ring = new THREE.Mesh(new THREE.LatheGeometry(prof, 256), concrete);
      ring.frustumCulled = false; ring.receiveShadow = true; put(ring, 0, 0, 0);
      const g = site(0, 0), an = [], masts = [];
      for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2, x = Math.cos(a) * 1446, z = Math.sin(a) * 1446; an.push([x, 4, z, -a, 16, 8, 10]);
        if (i % 12 === 3) { masts.push([Math.cos(a) * 1452, 18, Math.sin(a) * 1452, 0, 0.9, 36, 0.9]); L(Math.cos(a) * 1452, 37, Math.sin(a) * 1452, 1.3, red, 1500, 1, 1.6, i * 0.37); } } // (the landers' beacons)
      inst(g, box, concrete, an); inst(g, box, steel, masts); }
    // the tank farm: spheres of the ices made liquid, on legs, two rows; long tanks behind; the pipe rack; the line to the lock on trestles
    { const [cx, cz] = S.tanks, g = site(cx, cz), sph = [], legs = [], tanks = [], rack = [];
      for (let i = 0; i < 5; i++) for (const row of [-38, 38]) { const x = -110 + i * 52, z = row - 20; sph.push([x, 22, z, 0, 15, 15, 15]); for (const [lx, lz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) legs.push([x + lx, 6, z + lz, 0, 0.8, 12, 0.8]); }
      for (let i = 0; i < 3; i++) tanks.push([-60 + i * 60, 8, 75, 0, 6.5, 50, 6.5, 0, Math.PI / 2]);
      for (let x = -130; x <= 130; x += 13) rack.push([x, 5, 0, 0, 1, 10, 1]); rack.push([0, 10, 0, 0, 270, 1.2, 3]);
      inst(g, new THREE.SphereGeometry(1, 28, 18), white, sph); inst(g, cyl, steel, legs); inst(g, cyl, white, tanks); inst(g, box, steel, rack);
      for (const [x, z] of [[-150, -100], [150, -100], [-150, 100], [150, 100]]) { inst(g, box, steel, [[x, 12, z, 0, 0.7, 24, 0.7]]); L(cx + x, BASE(cx, cz) + 25, cz + z, 2, sod, 450); }
      // the line to the north lock: a pipe on trestles every 25 m, straight in
      const [lx, lz] = REGION.lockN, dx = lx - cx, dz = lz - cz, len = Math.hypot(dx, dz), a = Math.atan2(dz, dx), tr = [];
      for (let s2 = 140; s2 < len - 40; s2 += 25) tr.push([dx * s2 / len, 3, dz * s2 / len, -a, 1.2, 6, 4]);
      inst(g, box, steel, tr); inst(g, cyl, white, [[dx * ((len + 100) / 2) / len, 6.6, dz * ((len + 100) / 2) / len, -a, 1.3, len - 180, 1.3, 0, Math.PI / 2]]); }
    // the air plant: the dome's air distilled from the plain's ices (nitrogen, with oxygen split from water ice); its halls and the tall
    // column; three rows of radiators shedding the work's heat, dull red; its power from the Heart's reactor, on pylons out from the town
    { const [cx, cz] = S.power, g = site(cx, cz), U2 = TSL, rad = std('#3a2c28', 0.6, 0.5);
      rad.emissiveNode = U2.vec3(1, 0.2, 0.06).mul(U2.smoothstep(0, 1, U2.positionGeometry.y.add(0.5)).mul(0.6).add(0.4)).mul(WHITE * 0.22); // (hotter at the top, where the coolant comes in)
      inst(g, new THREE.CylinderGeometry(24, 24, 40, 40), white, [[-120, 20, -40]]); inst(g, new THREE.SphereGeometry(24, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), white, [[-120, 40, -40]]);
      inst(g, box, concrete, [[-120, 14, 30, 0, 80, 28, 50], [-30, 10, -40, 0, 60, 20, 36]]); const pan = [];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 10; i++) pan.push([30 + i * 18, 11, -110 + row * 75, 0, 1.4, 20, 46]);
      inst(g, box, rad, pan); inst(g, box, steel, [[110, 2, -35, 0, 190, 1.2, 200]]);
      for (const [x, z] of [[-200, -150], [200, -150], [-200, 150], [200, 150]]) L(cx + x, BASE(cx, cz) + 22, cz + z, 2, sod, 400);
      L(cx - 120, BASE(cx, cz) + 66, cz - 40, 1.3, red, 1500, 1, 1.8, 0.4); inst(g, box, steel, [[-120, 54, -40, 0, 0.8, 26, 0.8]]);
      // the line in: pylons every 120 m to the dome's foot, three wires each span, sagging
      const fa = Math.atan2(cz, cx), [tx, tz] = [Math.cos(fa) * 1460, Math.sin(fa) * 1460], dx = tx - cx, dz = tz - cz, len = Math.hypot(dx, dz), n = Math.floor(len / 120), py = [], wires = [];
      for (let i = 0; i <= n; i++) { const x = (dx * i) / n, z = (dz * i) / n; py.push([x, 15, z, -Math.atan2(dz, dx), 1.2, 30, 1.2], [x, 29, z, -Math.atan2(dz, dx) + Math.PI / 2, 1, 1, 12]); }
      for (let i = 0; i < n; i++) for (const o of [-5, 0, 5]) { const px = -dz / len * o, pz = dx / len * o; for (let k = 0; k < 12; k++) { const u0 = k / 12, u1 = (k + 1) / 12, sag = (u) => 3.5 * Math.sin(u * Math.PI);
        wires.push(dx * (i + u0) / n + px, 29.5 - sag(u0), dz * (i + u0) / n + pz, dx * (i + u1) / n + px, 29.5 - sag(u1), dz * (i + u1) / n + pz); } }
      inst(g, box, steel, py); const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); const wl = new THREE.LineSegments(wg, new THREE.LineBasicNodeMaterial({ color: '#3a3b3d' })); wl.frustumCulled = false; g.add(wl); }
    // the north lock: the town's working door, for the tanks and the power station; its doors lit
    { const [x, z] = REGION.lockN, a = Math.atan2(z, x), g = site(x, z); inst(g, box, std('#4a4844', 0.85, 0.3), [[0, 14, 0, -a, 60, 28, 40]]); for (const o of [-14, 14]) L(x + Math.cos(a) * 32 - Math.sin(a) * o, 20, z + Math.sin(a) * 32 + Math.cos(a) * o, 2, sod, 400); }
    // the antenna farm: dishes on pedestals turned up to the sky; a lattice mast, its beacons
    { const [cx, cz] = S.antennas, g = site(cx, cz), dish = new THREE.SphereGeometry(16, 28, 8, 0, Math.PI * 2, 0, 0.75), dm = std('#d4d2cc', 0.5, 0.2, { side: THREE.DoubleSide }), ds = [];
      for (const [x, z, ry] of [[-70, -40, 0.4], [-10, -55, 1.3], [50, -30, 2.4], [-40, 40, 3.6], [40, 45, 5.0]]) { ds.push([x, 14, z, ry, 1, 1, 1, -0.7]); inst(g, cyl, steel, [[x, 6, z, 0, 2.2, 12, 2.2]]); }
      inst(g, dish, dm, ds); inst(g, box, steel, [[100, 45, 0, 0, 2, 90, 2]]); L(cx + 100, BASE(cx, cz) + 91, cz, 1.3, red, 1500, 1, 1.4, 0.9); L(cx + 100, BASE(cx, cz) + 50, cz, 1, red, 900, 1, 1.4, 1.2); }
    // the crawler sheds by the lock: three halls, half drums lying along the pad, doors to the road; the containers in rows; a hauler parked
    { const [cx, cz] = S.sheds, g = site(cx, cz), hall = new THREE.CylinderGeometry(16, 16, 90, 28, 1, false, 0, Math.PI), cont = [];
      inst(g, hall, std('#8d8579', 0.85, 0.2), [[-40, 0, -50, 0, 1, 1, 1, 0, Math.PI / 2], [-40, 0, -15, 0, 1, 1, 1, 0, Math.PI / 2], [-40, 0, 20, 0, 1, 1, 1, 0, Math.PI / 2]]);
      const C = ['#8a3b2a', '#2e4a5e', '#7a6a3a', '#5b5f63'], byCol = C.map(() => []);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 1 + ((i + j) % 3); k++) byCol[(i * 7 + j * 3 + k) % 4].push([40 + i * 16, 1.35 + k * 2.7, -60 + j * 4.2, 0, 12, 2.6, 2.4]);
      C.forEach((c, i) => inst(g, box, std(c, 0.7, 0.4), byCol[i])); inst(g, box, std('#8a7a55', 0.7, 0.3), [[20, 6, 60, 0.3, 40, 10, 15]]);
      for (const [x, z] of [[-90, -80], [90, -80], [-90, 80], [90, 80]]) L(cx + x, BASE(cx, cz) + 18, cz + z, 1.8, sod, 400); }
  },

  // ── the town under it: the districts (Plan.districts, the backdrop every place in town shows), their windows, the streets' lamps ──
  districts({ std, put, L, keep }) {
    const THREE = window.THREE, { blocks, wins } = Plan.districts(), list = blocks.filter(([x, z]) => !keep(x, z));
    // (in a few tones, each its own draw: composites and foams, dark, a few rust-red)
    const tones = ['#2c3644', '#3d3a2c', '#2b4440', '#5c2c2a'] /* (slate blue, olive, teal, a red: painted, not one brown) */, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    // (?fall=2, the user, 2026-11-26: "the different between our main street and the rest of the city stands out far too much": the
    // districts in Pod Row's palette (js/webgpu/podrow.js TONES), rooms lit on their faces in the street's mix, strings of light along the
    // streets, so from the air Pod Row is one good street of the same town. One instanced draw; the windows a pattern in its shader)
    if (F2) {
      const TSL = window.TSL, { positionWorld, normalWorld, floor, fract, abs, vec2, vec3, float, step, mix, smoothstep, dot, sin } = TSL;
      const GREY = new THREE.Color(0.16, 0.155, 0.15), PAL = ['#2f7f86', '#c9733c', '#d6b04a', '#7fae8e', '#d0665c', '#5f86c4', '#a585bf', '#3f9a7a', '#e6dcc6'], c = new THREE.Color();
      const mat = new THREE.MeshLambertNodeMaterial({ color: '#ffffff', fog: false });
      const h = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
      mat.emissiveNode = TSL.Fn(() => {
        const side = smoothstep(0.6, 0.3, abs(normalWorld.y)), u = positionWorld.x.add(positionWorld.z).div(3.4), v = positionWorld.y.div(3.1), cell = vec2(floor(u), floor(v)), f = vec2(fract(u), fract(v));
        const pane = step(0.28, f.x).mul(step(f.x, 0.78)).mul(step(0.3, f.y)).mul(step(f.y, 0.78)), r = h(cell), lit = step(0.52, r), hue = h(cell.add(7.3));
        const col = mix(mix(vec3(1, 0.68, 0.36), vec3(1, 0.78, 0.5), hue.mul(2).min(1)), mix(vec3(1, 0.35, 0.8), vec3(0.35, 0.9, 0.85), hue.sub(0.97).mul(30).clamp(0, 1)), step(0.97, hue));
        return col.mul(pane.mul(lit).mul(side).mul(r.mul(1.4).add(0.6)).mul(2.2));
      })();
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
      list.forEach(([x, z, w, d, h2, ry], i) => { mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x, h2 / 2, z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(w, h2, d))); mesh.setColorAt(i, c.set(PAL[(i * 7 + (i >> 3)) % PAL.length]).lerp(GREY, 0.82).multiplyScalar(0.5)); /* (round three: night under the glass; the facades dark and nearly colourless, the colour from light) */ });
      mesh.frustumCulled = false; put(mesh, 0, 0, 0);
    } else tones.forEach((tone, ti) => {
      // (matte: a far backdrop of composites and foams; a standard material's sheen in the low Sun turned them into white boxes)
      const mat = new THREE.MeshLambertNodeMaterial({ color: tone, fog: false, emissive: new THREE.Color('#d8dcef'), emissiveIntensity: 0.08 });
      const mine = list.filter((b, i) => (ti === 3 ? (i * 7) % 10 === 0 : (i * 7) % 10 !== 0 && i % 3 === ti)), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, mine.length);
      mine.forEach(([x, z, w, d, h, ry], i) => mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x, h / 2, z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(w, h, d))));
      mesh.frustumCulled = false; put(mesh, 0, 0, 0);
    });
    const rnd = lcg(3), warm = [1, 0.72, 0.42];
    // (the windows: warm and cool rooms, and now and then a grow lamp's magenta or a screen's blue-green: a town's own mix, not all gold)
    const HUES = F2 ? [warm, warm, warm, warm, [1, 0.8, 0.5], [1, 0.62, 0.3], [1, 0.8, 0.5], [1, 0.35, 0.8]] : [warm, warm, warm, [0.82, 0.9, 1], [0.82, 0.9, 1], [1, 0.35, 0.8], [0.35, 0.9, 0.85], [0.5, 0.7, 1]]; // (?fall=2: gold, a neon now and then)
    for (const [x, y, z] of wins) if (!keep(x, z)) L(x, y, z, 1.3, HUES[Math.floor(rnd() * HUES.length)], 40 + 50 * rnd());
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); for (let r = 200; r < 1250; r += 28) for (const o of [-13, 13]) { const x = c * r - sn * o, z = sn * r + c * o; if (!keep(x, z)) L(x, 7, z, 1.4, F2 ? [1, 0.66, 0.32] : [1, 0.82, 0.6], F2 ? 70 : 160); } }
    // (?fall=2: strings of small lights across the streets, as Pod Row hangs them, in its colours: warm mostly, a neon now and then)
    if (F2) { const SC = [[1, 0.7, 0.4], [1, 0.7, 0.4], [1, 0.82, 0.55], [1, 0.62, 0.3], [1, 0.7, 0.4], [1, 0.3, 0.6], [1, 0.82, 0.55], [1, 0.62, 0.3]]; let n = 0;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8 * 0, cc = Math.cos(a), sn = Math.sin(a); for (let r = 214; r < 1240; r += 56) for (let j = 0; j <= 8; j++) { const o = -12 + 3 * j, sag = 1.6 * (1 - ((j - 4) / 4) ** 2), x = cc * r - sn * o, z = sn * r + cc * o; if (!keep(x, z)) L(x, 9 - sag, z, 0.8, SC[n++ % SC.length], 70); } }
      for (const R0 of [600, 1250]) for (let i = 0, m = Math.round(2 * Math.PI * R0 / 5); i < m; i++) { const a = (i / m) * Math.PI * 2, x = Math.cos(a) * R0, z = Math.sin(a) * R0; if (!keep(x, z)) L(x, 8 + Math.sin(i * 0.9) * 0.8, z, 0.7, SC[i % SC.length], 60); } }
    for (const R0 of [600, 1250]) for (let i = 0, n = Math.round((Math.PI * 2 * R0) / 26); i < n; i++) { const a = (i / n) * Math.PI * 2; for (const o of [-14, 14]) L(Math.cos(a) * (R0 + o), 7, Math.sin(a) * (R0 + o), 1.4, [1, 0.82, 0.6], 160); }
  },

  // ── the Heart: its pit stepping down to the reactor hall's lit floor, steam rising out of it; its tower up through the crown, ribbed,
  // ringed with lights, its coolant pipes running up the outside; the collar the net is tied to; the live band's white light through its
  // braces; and the radiator crown out in the cold at +700 to +850. 36 GW has nowhere to go but out as light: 24 fins, each 115 m long,
  // 160 m tall at the root, 0.6 km² of radiating face at ~1000 K, glowing dull red, hottest at the root; no shimmer over them, there is no air to carry the
  // heat; the beacon on top ──
  heart({ std, put, L, lights, U }) {
    const THREE = window.THREE, TSL = window.TSL, { vec3, mix, smoothstep, exp, length, Fn, positionLocal, positionGeometry } = TSL, V2 = THREE.Vector2, g = new THREE.Group(); put(g, 0, 0, 0);
    const concrete = std('#3c3a37', 0.9, 0, { side: THREE.DoubleSide }), metal = std('#3b3e45', 0.45, 0.7), dark = std('#26282d', 0.55, 0.7), pipeM = std('#5b5550', 0.4, 0.85);
    const pit = new THREE.Mesh(new THREE.LatheGeometry([[0, -66], [80, -66], [80, -44], [104, -44], [104, -22], [128, -22], [128, -2], [150, -2], [150, 0]].map(([r, y]) => new V2(r, y)).reverse(), 96), concrete); g.add(pit);
    const floorM = new THREE.MeshBasicNodeMaterial({ fog: false }); floorM.colorNode = Fn(() => vec3(1, 0.66, 0.34).mul(exp(length(positionLocal.xy).div(-34)).mul(14).add(1.2)))();
    const fl = new THREE.Mesh(new THREE.CircleGeometry(80, 64), floorM); fl.rotation.x = -Math.PI / 2; fl.position.y = -65.5; g.add(fl);
    for (const [r, y] of [[150, 1], [128, -21], [104, -43]]) for (let i = 0, n = Math.round((Math.PI * 2 * r) / 7); i < n; i++) { const a = (i / n) * Math.PI * 2; L(Math.cos(a) * r, y + 1, Math.sin(a) * r, 0.8, [1, 0.78, 0.5], 260); }
    const rnd = lcg(61);
    for (let i = 0; i < 500; i++) { const a = rnd() * Math.PI * 2, r = 20 + 50 * rnd(), life = 9 + 7 * rnd(), n = 0.5 + 0.5 * rnd(); lights.add(Math.cos(a) * r, -60, Math.sin(a) * r, 6 + 10 * rnd(), [1.4 * n, 1.0 * n, 0.7 * n], 2, [(rnd() - 0.5) * 2, 5 + 4 * rnd(), (rnd() - 0.5) * 2], rnd() * life, life, 0); } // (steam off the reactor hall, rising in the town's air)
    // the tower
    const core = new THREE.Mesh(new THREE.LatheGeometry([[0, -66], [46, -66], [44, 100], [40, 400], [36, 600], [33, 700], [31, 940], [0, 940]].map(([r, y]) => new V2(r, y)), 48), metal); g.add(core);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8, rib = new THREE.Mesh(new THREE.BoxGeometry(16, 640, 7), dark); rib.position.set(Math.cos(a) * 46, 254, Math.sin(a) * 46); rib.rotation.y = -a; g.add(rib); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 790, 12), pipeM); p.position.set(Math.cos(a) * 55, 330, Math.sin(a) * 55); g.add(p); }
    for (const y of [120, 240, 360, 480]) { const t = new THREE.Mesh(new THREE.TorusGeometry(52, 3, 8, 72), dark); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; L(Math.cos(a) * 55, y + 4, Math.sin(a) * 55, 1, i % 7 ? [1, 0.85, 0.6] : [1, 0.2, 0.1], 500); } }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(56, 9, 12, 72), std('#55585f', 0.4, 0.8)); collar.rotation.x = Math.PI / 2; collar.position.y = Plan.domeY(56) + 3; g.add(collar);
    // the live band: white light through the braces
    const bandM = new THREE.MeshBasicNodeMaterial({ fog: false }); bandM.colorNode = vec3(1, 0.97, 0.92).mul(WHITE * 6);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 46, 48, 1, true), bandM); band.position.y = 657; g.add(band);
    for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 64, 2.6), dark), a = (i / 24) * Math.PI * 2; b.position.set(Math.cos(a) * 44, 657, Math.sin(a) * 44); b.rotation.set(0, -a, (i % 2 ? 1 : -1) * 0.75); g.add(b); }
    // the radiator crown: the fin's root by the tower hottest (~1050 K, orange), its tip coolest (~900 K, a deep dull red)
    const rad = std('#2b2522', 0.7, 0.5); rad.emissiveNode = mix(vec3(1, 0.28, 0.04).mul(F2 ? 0.9 : 4), vec3(1, 0.08, 0).mul(F2 ? 0.3 : 1.1), smoothstep(-55, 57, positionGeometry.x)); // (?fall=2: dull, so the dome's glow is the warm thing at the spark) // (the fin's own frame, before it is placed)
    const fs = new THREE.Shape([new V2(-57.5, -80), new V2(57.5, -34), new V2(57.5, 30), new V2(-57.5, 80)]), finG = new THREE.ExtrudeGeometry(fs, { depth: 2.6, bevelEnabled: false }); finG.translate(0, 0, -1.3); // (tall at the root, short at the tip: each reads as a fin)
    const fins = new THREE.InstancedMesh(finG, rad, 24), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; fins.setMatrixAt(i, m4.compose(new THREE.Vector3(Math.cos(a) * 97.5, 775, Math.sin(a) * 97.5), q.setFromEuler(e.set(0, -a, 0)), new THREE.Vector3(1, 1, 1))); }
    fins.frustumCulled = false; g.add(fins);
    for (const y of [700, 850]) { const t = new THREE.Mesh(new THREE.TorusGeometry(155, 3, 8, 96), dark); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(34, 40, 30, 32), metal); cap.position.y = 868; g.add(cap);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.5, 70, 8), dark); mast.position.y = 918; g.add(mast);
    L(0, 955, 0, 2.5, [1, 1, 1], 5000, 4, 1.6); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; L(Math.cos(a) * 156, 852, Math.sin(a) * 156, 1.6, [1, 0.06, 0.03], 1200, 1, 2, i * 0.33); }
  },

  // ── Chapel Square: the founders' pressure hall, its barrel and its antennas, red lights on their tips; the old depot, MOTOR / OFF ──
  chapel({ std, put, L }) {
    const THREE = window.THREE, [cx, cz] = Plan.TOWN.chapel, hg = new THREE.CylinderGeometry(13, 13, 48, 28, 1, false, 0, Math.PI); hg.rotateX(Math.PI / 2); hg.rotateZ(Math.PI / 2); // (a half barrel along north and south, its round on top)
    put(new THREE.Mesh(hg, std('#b9b1a2', 0.85)), cx, 0, cz - 50);
    const mast = std('#8d8a86', 0.5, 0.8), red = [1, 0.06, 0.03];
    for (const [dx, dz, h] of [[-6, -62, 66], [5, -44, 52], [0, -70, 40]]) { put(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, h, 8), mast), cx + dx, 12 + h / 2, cz + dz); L(cx + dx, 12 + h + 0.8, cz + dz, 1.2, red, 1200, 1, 1.5, dx * 0.1); }
    const dish = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 10, 0, Math.PI * 2, 0, 0.9), std('#cfcac2', 0.5, 0.3, { side: THREE.DoubleSide })); dish.rotation.x = -2.2; put(dish, cx + 8, 26, cz - 56);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; L(cx + Math.cos(a) * 55, 5, cz + Math.sin(a) * 55, 1.2, [1, 0.8, 0.55], 220); } // (the square round it, lit)
    put(new THREE.Mesh(new THREE.BoxGeometry(110, 22, 60), std('#3a3936', 0.9)), Plan.TOWN.depot[0], 11, Plan.TOWN.depot[1]);
  },

  // ── on the east rim: the dead strip, its buildings dark, and its sign on a roof, tilted to the sky for the traffic coming up from the
  // port: LOVE TOWN in white enamel tubes, unlit (the Sun catches their sides); the crawler lock, and the road out of it down the shore ──
  rim({ std, put, L, U }) {
    const THREE = window.THREE, [dx, dz] = Plan.TOWN.dead, dark = std('#232325', 0.9), a0 = Math.atan2(dz, dx);
    for (let i = 0; i < 11; i++) { const a = a0 + (i - 5) * 0.04, r = 1255 + (i % 3) * 24, h = 14 + (i % 4) * 7, b = new THREE.Mesh(new THREE.BoxGeometry(32, h, 26), dark); b.rotation.y = -a; put(b, Math.cos(a) * r, h / 2, Math.sin(a) * r); }
    // the sign: strokes on a 4 x 6 grid a letter, as tubes (a cylinder a stroke, a ball at each joint)
    const glyph = { L: [[[0, 6], [0, 0], [3, 0]]], O: [[[0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0], [0, 1]]], V: [[[0, 6], [2, 0], [4, 6]]], E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3, 3]]], T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], W: [[[0, 6], [1, 0], [2, 4], [3, 0], [4, 6]]], N: [[[0, 0], [0, 6], [4, 0], [4, 6]]] };
    // (dying, not dark: the tubes a faint pink, two letters out, one of them still catching; an unlit sign facing away from the Sun
    // couldn't be seen at all)
    const sets = [[[], []], [[], []]]; let x = 0, li = 0;
    for (const ch of 'LOVE TOWN') { if (ch === ' ') { x += 3; continue; } const dead = li === 3 || li === 6 ? 1 : 0; li++;
      for (const st of glyph[ch]) { for (let i = 0; i < st.length; i++) { sets[dead][1].push([x + st[i][0], st[i][1]]); if (i) sets[dead][0].push([[x + st[i - 1][0], st[i - 1][1]], [x + st[i][0], st[i][1]]]); } } x += 5.6; }
    const k = 150 / (x - 1.6), W = (x - 1.6) * k, sign = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
    const TSL = window.TSL, { vec3, fract, sin, step, float } = TSL, pink = vec3(1, 0.16, 0.42);
    sets.forEach(([segs, joints], dead) => { const tube = std('#e8dfe2', 0.32, 0.1); tube.emissiveNode = dead ? pink.mul(step(0.93, fract(sin(U.time.mul(9.1).floor().mul(12.9898)).mul(43758.5))).mul(1.8)) : pink.mul(float(1.6).mul(step(0.08, fract(sin(U.time.mul(13.7).floor().mul(78.233)).mul(43758.5))).mul(0.35).add(0.65)));
      const cyl = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 10), tube, segs.length), ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 10, 8), tube, joints.length);
      segs.forEach(([a, b], i) => { const ax = a[0] * k - W / 2, ay = a[1] * k, bx = b[0] * k - W / 2, by = b[1] * k, len = Math.hypot(bx - ax, by - ay); d.set(bx - ax, by - ay, 0).normalize(); cyl.setMatrixAt(i, m4.compose(new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, 1.6), q.setFromUnitVectors(up, d), new THREE.Vector3(1, len, 1))); });
      joints.forEach(([jx, jy], i) => ball.setMatrixAt(i, m4.makeTranslation(jx * k - W / 2, jy * k, 1.6))); sign.add(cyl, ball); }); const back = new THREE.Mesh(new THREE.BoxGeometry(W + 12, 6 * k + 12, 1), std('#2a2a2c', 0.85, 0.3)); back.position.set(0, 3 * k, 0); sign.add(back);
    sign.rotation.set(-1.05, Math.PI / 2, 0, 'YXZ'); put(sign, dx + 60, 30, dz + 10); // (facing east, tipped back 60° to the sky)
    for (const o of [-50, 50]) put(new THREE.Mesh(new THREE.BoxGeometry(2, 30, 2), dark), dx + 60, 15, dz + 10 + o);
    const [lx, lz] = Plan.TOWN.lock, sod = [1, 0.6, 0.24]; put(new THREE.Mesh(new THREE.BoxGeometry(70, 30, 44), std('#4a4844', 0.85, 0.3)), lx, 15, lz); L(lx + 38, 22, lz, 2, sod, 400); L(lx + 38, 22, lz + 16, 2, sod, 400);
    const R = REGION.road; for (let i = 0; i < R.length - 1; i++) { const [ax, az] = R[i], [bx, bz] = R[i + 1], len = Math.hypot(bx - ax, bz - az); for (let s = 0; s < len; s += 90) { const x2 = ax + (bx - ax) * s / len, z2 = az + (bz - az) * s / len; L(x2, BASE(x2, z2) + 4, z2, 1.2, [1, 0.7, 0.35], 120); } }
  },

  // ── a crawler climbing the shore road: a hauler 46 m long on four tracks, floodlit; its tracks throw ice dust in arcs that hang
  // (kicked at 2 to 6 m/s it climbs 3 to 30 m and is in the air 6 to 20 s), lit where it climbs out of the shore's shadow into the Sun ──
  // (any route: from a to b at sp m/s, starting `at` of the way along; the shore road's, and the north track's out to the power station)
  crawler({ std, put, lights, dyn }, a = REGION.road[2], b = REGION.road[3], sp = 5, at = 0.5, seed = 17, lamp = 1, dust = 4200) {
    const THREE = window.THREE, [ax, az] = a, [bx, bz] = b, len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    const x0 = ax + ux * len * at, z0 = az + uz * len * at, y0 = BASE(x0, z0), body = new THREE.Group(), paint = std('#8a7a55', 0.7, 0.3), dark = std('#232324', 0.9), steel = std('#6d6e70', 0.45, 0.8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(18, 6, 5), dark); t.position.set(sx * 12, 3, sz * 9); body.add(t); }
    const hull = new THREE.Mesh(new THREE.BoxGeometry(46, 8, 16), paint); hull.position.y = 10; body.add(hull);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(28, 7, 15), steel); bed.position.set(-7, 17.5, 0); body.add(bed);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(9, 8, 12), paint); cab.position.set(17, 18, 0); body.add(cab);
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1, 14, 1), steel); mast.position.set(20, 29, 0); body.add(mast);
    body.rotation.y = -Math.atan2(uz, ux); put(body, x0, y0, z0);
    const fl = [4000, 4000, 3800].map((c) => c * lamp), lamps = [dyn.add(0, 0, 0, 1.4, fl), dyn.add(0, 0, 0, 1.4, fl), dyn.add(0, 0, 0, 1.2, [2400, 1100, 200], 1, [0, 0, 0], 0, 1.1)];
    const rnd = lcg(seed);
    for (let i = 0; i < dust; i++) {
      const tr = i % 4, sx = tr < 2 ? -1 : 1, sz = tr % 2 ? 1 : -1, vy = 2 + 4 * rnd() ** 1.5, life = (2 * vy) / REGION.g + 0.3, back = 1 + 3 * rnd(), lat = (rnd() - 0.5) * 3, n = (0.65 * REGION.sun.lux / Math.PI) * (0.6 + 0.6 * rnd());
      const ox = x0 + ux * (sx * 12 - 9) - uz * sz * 9, oz = z0 + uz * (sx * 12 - 9) + ux * sz * 9; // (off the back of each track)
      lights.add(ox, y0 + 1, oz, 1.2 + 1.6 * rnd(), [n, n * 0.97, n * 0.92], 2, [-ux * back - uz * lat, vy, -uz * back + ux * lat], rnd() * life, life, 7, [ux * sp, uz * sp]);
    }
    return (t) => { const s = sp * t, x = x0 + ux * s, z = z0 + uz * s, y = BASE(x, z); body.position.x = x; body.position.z = z; body.userData.y0 = y;
      dyn.move(lamps[0], x + ux * 24 + uz * 5, y + 12, z + uz * 24 - ux * 5); dyn.move(lamps[1], x + ux * 24 - uz * 5, y + 12, z + uz * 24 + ux * 5); dyn.move(lamps[2], x + ux * 20, y + 37, z + uz * 20); };
  },

  // ── the port's pads at the foot of the shore, 2.5 km down on the plain: ships grounded; a tanker venting its boil-off (the gas freezes as
  // it leaves, a cone of ice crystals flying straight out and falling, glittering on the Sun's side); a lander coming down as the fall
  // passes, its blast throwing the ice out flat in straight lines for kilometres ──
  port({ std, put, L, lights, dyn, times }) {
    const THREE = window.THREE, P = REGION.port, y = REGION.plain, PADS = [[-500, -300], [300, -500], [-200, 450], [600, 300]].map(([x, z]) => [P[0] + x, P[1] + z]);
    const pad = std('#4f4d4b', 0.9), hullM = std('#c9c8c6', 0.4, 0.75), sod = [1, 0.6, 0.24], red = [1, 0.06, 0.03], rnd = lcg(29);
    PADS.forEach(([px, pz], k) => {
      put(new THREE.Mesh(new THREE.CylinderGeometry(120, 124, 3, 56), pad), px, y + 1.5, pz);
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; L(px + Math.cos(a) * 118, y + 3.5, pz + Math.sin(a) * 118, 1.2, k === 1 ? [0.3, 1, 0.5] : [1, 0.75, 0.4], 160); }
      for (const a of [0.6, 2.7, 4.8]) L(px + Math.cos(a) * 140, y + 34, pz + Math.sin(a) * 140, 2.2, sod, 500);
    });
    const ship = (px, pz, r, h) => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), hullM); c.position.y = h / 2 + 6; g.add(c);
      const n = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.4, 24), hullM); n.position.y = h + 6 + r * 0.7; g.add(n);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), hullM); l.position.set(Math.cos(a) * (r + 3), 5, Math.sin(a) * (r + 3)); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(l); }
      put(g, px, y + 3, pz); L(px, y + h + r * 1.4 + 11, pz, 1, red, 1500, 1, 1.4, px * 0.001); return g; };
    ship(PADS[0][0], PADS[0][1], 9, 56); ship(PADS[2][0], PADS[2][1], 8, 44);
    const [tx, tz] = PADS[3]; ship(tx, tz, 15, 70); ship(tx + 34, tz - 10, 7, 30);
    for (let i = 0; i < 4500; i++) { // the vent: out of the tanker's side 40 m up, east and up 25°
      const sp = 15 + 70 * rnd(), az = (rnd() - 0.5) * 0.45 + 0.25, el = 25 * deg + (rnd() - 0.5) * 0.4, life = 18 + 12 * rnd(), n = (0.8 * REGION.sun.lux / Math.PI) * (0.5 + 0.9 * rnd());
      lights.add(tx + 16, y + 46, tz, 1.5 + 3 * rnd(), [n, n, n * 0.97], 2, [Math.cos(az) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(az) * Math.cos(el) * sp], rnd() * life, life, 7);
    }
    const tp = (times && times.port) || 7, [lx, lz] = PADS[1], ld = ship(lx, lz, 6, 16), glow = dyn.add(lx, y + 600, lz, 3, [9000, 10000, 12000]);
    for (let i = 0; i < 3400; i++) { const sp = 40 + 260 * rnd() ** 1.5, az = rnd() * Math.PI * 2, el = (0.5 + 4.5 * rnd()) * deg, t0 = tp - 1.4 + 1.7 * rnd(), n = (0.8 * REGION.sun.lux / Math.PI) * (0.5 + 0.7 * rnd());
      lights.add(lx + Math.cos(az) * 20, y + 1, lz + Math.sin(az) * 20, 1.5 + 2.5 * rnd(), [n, n, n * 0.96], 3, [Math.cos(az) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(az) * Math.cos(el) * sp], t0, 40, 7); }
    for (let i = 0; i < 5; i++) put(new THREE.Mesh(new THREE.BoxGeometry(60 + i * 12, 16, 40), std('#55534f', 0.85, 0.2)), P[0] - 900 + i * 90, y + 8, P[1] + 700 - i * 40);
    return (t) => { const u = Math.min(1, Math.max(0, (t - (tp - 4.2)) / 4.5)), h = 620 * (1 - u) ** 2.2; ld.userData.y0 = y + 3 + h; dyn.move(glow, lx, y + 1 + h, lz); dyn.glow(glow, u < 1 ? 1 : 0); };
  },

  // ── the gate: a ring 16 km across standing on the ice 22 km east of the town, its axis east and west. A box girder 520 m deep and 900 m
  // wide, panelled; three quarters of it built, the last quarter, on top, a truss with the construction fronts at either end, floodlit;
  // its edges lined with work lights, red beacons round it, the builders' camp at its foot ──
  gate({ std, put, lights }) {
    const THREE = window.THREE, TSL = window.TSL, { attribute, floor, fract, vec2, vec3, float, Fn, smoothstep, min, max, abs } = TSL, G = REGION.gate;
    const r0 = G.r - G.half[0], r1 = G.r + G.half[0], ax = G.half[1], aS = Math.PI / 2 + G.gap, aE = aS + G.arc, n = 1100, pos = [], nor = [], pan = [], idx = [];
    const P = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r];
    // (each face's triangles wound to face the way its normals do: front faces only, so its inside is never drawn lit wrong)
    const V = THREE.Vector3, facing = (p0, p1, p2, nn) => new V().subVectors(new V(...p1), new V(...p0)).cross(new V().subVectors(new V(...p2), new V(...p0))).dot(new V(...nn)) >= 0;
    const strip = (fp, fn, fa) => { const base = pos.length / 3, a1 = aS + (aE - aS) / n, ok = facing(fp(aS, 0), fp(aS, 1), fp(a1, 0), fn(aS)); for (let i = 0; i <= n; i++) { const a = aS + (aE - aS) * (i / n); for (const s of [0, 1]) { pos.push(...fp(a, s)); nor.push(...fn(a)); pan.push(a * G.r, fa(s)); } } for (let i = 0; i < n; i++) { const b = base + i * 2; if (ok) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } };
    const cap = (a, out) => { const c = [P(a, r0, -ax), P(a, r1, -ax), P(a, r1, ax), P(a, r0, ax)], nn = [0, Math.cos(a) * out, -Math.sin(a) * out], base = pos.length / 3; for (const q of c) { pos.push(...q); nor.push(...nn); pan.push(0, 0); } if (facing(c[0], c[1], c[2], nn)) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 2, base + 1, base, base + 3, base + 2); };
    strip((a, s) => P(a, r0, s ? ax : -ax), (a) => [0, -Math.sin(a), -Math.cos(a)], (s) => (s ? 900 : 0)); // inner face
    strip((a, s) => P(a, r1, s ? -ax : ax), (a) => [0, Math.sin(a), Math.cos(a)], (s) => (s ? 900 : 0)); // outer face
    strip((a, s) => P(a, s ? r1 : r0, ax), () => [1, 0, 0], (s) => (s ? 520 : 0)); // east face
    strip((a, s) => P(a, s ? r0 : r1, -ax), () => [-1, 0, 0], (s) => (s ? 520 : 0)); // west face
    cap(aS, -1); cap(aE, 1); // (the open ends of the built arc)
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('pan', new THREE.Float32BufferAttribute(pan, 2)); geo.setIndex(idx);
    const mat = std('#4a4742', 0.5, 0.6);
    mat.colorNode = Fn(() => { const p = attribute('pan', 'vec2'), c = floor(p.div(vec2(60, 45))), f = fract(p.div(vec2(60, 45))), seam = min(smoothstep(0, 0.04, f.x), smoothstep(0, 0.05, f.y));
      const tone = fract(c.x.mul(0.7071).add(c.y.mul(0.3183)).mul(43.7)).mul(0.45).add(0.75), rib = smoothstep(0.97, 1, abs(fract(p.x.div(480)).sub(0.5)).mul(2)).mul(0.35).add(1);
      return vec3(0.17, 0.165, 0.155).mul(tone).mul(seam.mul(0.45).add(0.55)).mul(rib); })();
    const ring = new THREE.Mesh(geo, mat); ring.frustumCulled = false; put(ring, G.x, G.cy, G.z);
    // the ends' faces, the construction fronts' scaffolds and cranes, the truss across the gap
    const v = [], L2 = (a, b) => v.push(G.x + a[0], G.cy + a[1], G.z + a[2], G.x + b[0], G.cy + b[1], G.z + b[2]);
    for (const aEnd of [aS, aE]) { const dirA = aEnd === aS ? -1 : 1;
      for (let k = 0; k <= 7; k++) { const a = aEnd + dirA * (k * 100) / G.r; for (const [ra, rb] of [[r0 - 60, r1 + 60]]) for (const x of [-ax - 60, -ax / 3, ax / 3, ax + 60]) L2(P(a, ra, x), P(a, rb, x)); for (const r of [r0 - 60, (r0 + r1) / 2, r1 + 60]) L2(P(a, r, -ax - 60), P(a, r, ax + 60)); if (k) for (const x of [-ax - 60, ax + 60]) for (const r of [r0 - 60, r1 + 60]) L2(P(a - dirA * 100 / G.r, r, x), P(a, r, x)); }
      for (const x of [-ax, ax]) L2(P(aEnd, r1 + 60, x), P(aEnd + dirA * 1400 / G.r, r1 + 420, x * 0.5)); } // (two cranes reaching into the gap)
    for (let i = 0; i < 180; i++) { const a = aE + (2 * G.gap) * (i / 180), b = aE + (2 * G.gap) * ((i + 1) / 180); for (const x of [-ax, ax]) for (const r of [r0, r1]) L2(P(a, r, x), P(b, r, x)); L2(P(a, r0, -ax), P(b, r1, ax)); if (i % 3 === 0) { L2(P(a, r0, -ax), P(a, r1, -ax)); L2(P(a, r0, ax), P(a, r1, ax)); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const sm = new THREE.LineBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); sm.colorNode = vec3(0.9, 0.82, 0.7).mul(F2 ? 0.08 : 0.5); // (?fall=2: the truss a dark lace against the haze)
    const scaff = new THREE.LineSegments(sg, sm); scaff.frustumCulled = false; put(scaff, 0, 0, 0); scaff.userData.cx = G.x; scaff.userData.cz = G.z;
    // its lights: rows along the east and west faces' edges, the inner face's, floods at the fronts, beacons round the outside, the camp
    const sod = [1, 0.6, 0.24], white = F2 ? [1, 0.74, 0.42] : [0.9, 0.95, 1], rnd = lcg(41), at = (a, r, x) => { const p = P(a, r, x); return [G.x + p[0], G.cy + p[1], G.z + p[2]]; };
    for (let i = 0, m = Math.round((G.arc * G.r) / 50); i < m; i++) { const a = aS + G.arc * (i / m); if (!F2 || i % 4 === 0) for (const x of [ax + 4, -ax - 4]) for (const r of [r0 + 8, r1 - 8]) lights.add(...at(a, r, x), 4, sod.map((c) => c * (F2 ? 160 : 280))); /* (?fall=2: pinpricks along its edges, not a lit outline: a dark shape against the haze) */ if (i % 3 === 0) for (const x of [-ax * 0.6, 0, ax * 0.6]) lights.add(...at(a, r0 - 4, x), 4, white.map((c) => c * 220)); }
    for (const aEnd of [aS, aE]) for (let i = 0; i < 160; i++) { const a = aEnd + (aEnd === aS ? -1 : 1) * rnd() * 700 / G.r, r = r0 - 60 + (r1 - r0 + 120) * rnd(), x = (rnd() - 0.5) * (2 * ax + 120); lights.add(...at(a, r, x), 4 + 3 * rnd(), (rnd() < 0.5 ? white : sod).map((c) => c * (280 + 420 * rnd()))); }
    for (let i = 0; i < 400; i++) { const a = aE + 2 * G.gap * rnd(), r = rnd() < 0.5 ? r0 : r1, x = rnd() < 0.5 ? -ax : ax; lights.add(...at(a, r, x), 5, sod.map((c) => c * 420)); }
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; if (Math.abs(((a - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < G.gap) continue; lights.add(...at(a, r1 + 12, 0), 8, [900, 54, 27], 1, [0, 0, 0], i * 0.13, 2.2); }
    for (let i = 0; i < 1600; i++) { const a = rnd() * Math.PI * 2, r = 300 + 5200 * rnd() ** 1.6; lights.add(G.x + Math.cos(a) * r * 0.6, REGION.plain + 3, G.z + Math.sin(a) * r, 4, (rnd() < 0.85 ? sod : white).map((c) => c * (150 + 150 * rnd()))); }
  },
};
