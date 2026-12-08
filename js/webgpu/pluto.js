// Pluto round Tombaugh, as it is (design sheet 6: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc): the ground (the water-ice uplands
// the town stands on, the shore's blocks falling 2.5 km to Sputnik Planitia's nitrogen ice), the black sky, the Sun, the haze, the light.
// All in the town's map frame (Plan.TOWN): metres, x east, z south, y up from the town's datum, the Heart at the origin. What people
// built on it is js/webgpu/tombaugh.js; the fall onto it, js/webgpu/fall.js. Light in lux and nits, through the camera's exposure.
//  · the sky black to the ground (1 Pa of air scatters nothing), steady stars, the Sun a white point (42″ at 46 AU), 57 lux face-on, 8° up
//    in the south-west; the haze (twenty thin tholin layers) seen only along the horizon, blue, brightest toward the Sun; Nix and Hydra
//    as two bright stars; no Charon (it hangs over the other side), Earth lost in the Sun's glare
//  · the true curve (R 1188 km: the horizon 316 km off and 15° down from 42 km); no aerial perspective: 40 km off is as sharp as 40 m
//  · the plain's convection cells (their edges wandering, their troughs of every width and depth), floating hills of water ice, fields
//    of sublimation pits; the shore's blocks, broken, layered, their scree round their feet; shadows razor-sharp (the Sun is a point)
//    and kilometres long (8° up), the gate's a loop a hundred kilometres long across the ice; the shadows filled only by light off the
//    ice (no blue sky to fill them); the opposition surge round the point opposite the Sun; the Sun's glint on smooth nitrogen ice
import { Sprites } from './sprites.js';
import { PASS } from './terrainjs.js';

const deg = Math.PI / 180;
const F2 = typeof location !== 'undefined' && /[?&]fall=2/.test(location.search); // (minute one's round two: the shore's peaks, the layered haze, fewer stars)
export const REGION = {
  R: 1188000, g: 0.62, plain: -2500, bounce: 1.6, ev: 3.3,
  sun: { bearing: 225, el: 8, lux: 57 },
  port: [10300, -2300],
  // the gate: a ring 16 km across standing on the ice, its axis east and west, a quarter of it still a truss (the gap on top)
  gate: { x: 22000, z: 0, r: 8000, half: [260, 450], arc: 1.55 * Math.PI },
  road: [[1380, 560], [2200, 620], [2600, 1400], [3300, 600], [3700, 1500], [4600, 700], [5000, 1500], [6200, 600], [8000, -800], [9600, -2000]],
  layers: [38000, 30000, 23000, 16500, 10500, 5500], // the haze's lowest layers (above the town's datum)
  // the town's outskirts (js/webgpu/tombaugh.js outskirts): each site's centre and the half sizes of its graded pad, in metres. The tank farm
  // by the lock (the dome's air and water, made from the plain's ices); the power station out on the uplands, its radiators in rows; the
  // antenna farm; the crawler sheds by the lock
  // (under the fall's way in from the north-east, where the town's working routes run: the north lock, its tanks, the power station, the
  // antennas; the sheds by the east lock and the port road)
  sites: { tanks: [1250, -1950, 170, 120], power: [-250, -2550, 230, 170], antennas: [-1700, -1950, 140, 110], sheds: [1650, 260, 120, 90] }, lockN: [880, -1130],
  // the tracks worn between them (x0, z0, x1, z1): the crawlers' routes from the lock and round the dome's foot
  tracks: [[880, -1130, 1150, -1830], [880, -1130, -150, -2380], [-600, -1320, -1600, -1850], [1380, 560, 1600, 300], [1700, 340, 2200, 620], [1350, -1900, 2200, 620], [-150, -2380, -1600, -1950]],
};
REGION.gate.cy = REGION.plain + REGION.gate.r + REGION.gate.half[0];
REGION.gate.gap = (2 * Math.PI - REGION.gate.arc) / 2; // (half the unbuilt arc, centred on the top)
export const WHITE = 1.2 * 2 ** REGION.ev; // what reads as white at the plain's exposure (nits)
export const SUN = (() => { const b = REGION.sun.bearing * deg, e = REGION.sun.el * deg; return [Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e)]; })(); // toward the Sun
export const shoreX = (z) => 2000 + 250 * Math.sin(z / 2900 + 0.4) + 120 * Math.sin(z / 1100 + 2); // the shore's top edge, x at map z
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const BASE = (x, z) => REGION.plain * sstep(0, 4000, x - shoreX(z)); // the ground without its blocks, cells and dust (roads, pads)

// ── the ground's height, light and shadows, in TSL: one height function the vertices, the light and the shadows all read ──
export function terrain(TSL) {
  const { Fn, vec2, vec3, vec4, float, floor, fract, dot, mix, smoothstep, max, min, abs, length, clamp, sin, cos, select, If, exp, Loop, int, atan } = TSL;
  const PLAIN = REGION.plain, PORT = REGION.port, G = REGION.gate, ROAD = REGION.road;
  // (each 3 x 3 neighbourhood of cells is a real loop, not nine copies: the shader stays small, so it compiles in a moment)
  const around = (body) => Loop({ start: int(-1), end: int(2), type: 'int', name: 'cy' }, ({ cy }) => { Loop({ start: int(-1), end: int(2), type: 'int', name: 'cx' }, ({ cx }) => body(vec2(float(cx), float(cy)))); });
  const L = (name, type, inputs) => ({ name, type, inputs: inputs.map(([n, t]) => ({ name: n, type: t })) });
  const h22 = Fn(([p]) => { const p3 = fract(vec3(p.x, p.y, p.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar(); p3.addAssign(dot(p3, p3.yzx.add(33.33))); return fract(p3.xx.add(p3.yz).mul(p3.zy)); }).setLayout(L('plH22', 'vec2', [['p', 'vec2']]));
  const vn = Fn(([p]) => { const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
    return mix(mix(h22(i).x, h22(i.add(vec2(1, 0))).x, u.x), mix(h22(i.add(vec2(0, 1))).x, h22(i.add(vec2(1, 1))).x, u.x), u.y); }).setLayout(L('plVn', 'float', [['p', 'vec2']]));
  const ridge = (p) => float(1).sub(abs(vn(p).mul(2).sub(1)));
  const shore = (z) => sin(z.div(2900).add(0.4)).mul(250).add(sin(z.div(1100).add(2)).mul(120)).add(2000);
  // the slope down from the uplands to the plain; along the pass (?fall=2, round four) a graded way up, twice as long (js/webgpu/terrainjs.js)
  const passBase = (p, e) => { const b = smoothstep(0, 4000, e).mul(PLAIN); if (!F2) return b; const w = float(1).sub(smoothstep(PASS.half, PASS.wall * 1.6, abs(p.y.sub(PASS.z0)))); return mix(b, smoothstep(0, 8000, e).mul(PLAIN), w); };
  // where the ground is made flat: the town's plateau, the port's apron, the gate's foot, the crawler's road
  // (a site's pad: its rectangle, softened 60 m round)
  const padOf = (p, [x, z, hx, hz]) => { const d = abs(p.sub(vec2(x, z))).sub(vec2(hx - 40, hz - 40)), dist = length(max(d, vec2(0))).add(min(max(d.x, d.y), 0)).sub(40); return smoothstep(220, 0, dist); }; // (rounded, its embankment graded out over 220 m)
  const sitesFlat = (p) => Object.values(REGION.sites).reduce((a, s) => max(a, padOf(p, s)), float(0));
  const flatAreas = Fn(([p]) => max(max(max(smoothstep(1900, 1650, length(p)), smoothstep(3600, 1400, length(p.sub(vec2(...PORT))))), smoothstep(3800, 1300, length(p.sub(vec2(G.x, G.z))))), sitesFlat(p))).setLayout(L('plFlatAreas', 'float', [['p', 'vec2']]));
  const flat = Fn(([p]) => {
    let road = float(1e9);
    for (let i = 0; i < ROAD.length - 1; i++) { const a = vec2(...ROAD[i]), ba = vec2(ROAD[i + 1][0] - ROAD[i][0], ROAD[i + 1][1] - ROAD[i][1]), pa = p.sub(a), h = clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1); road = min(road, length(pa.sub(ba.mul(h)))).toVar(); }
    return max(flatAreas(p), smoothstep(200, 110, road));
  }).setLayout(L('plFlat', 'float', [['p', 'vec2']]));
  // the shore's blocks: water ice broken off the uplands, flat-topped, steep, turned every way, up to 1 km high, their scree round them
  const blocks = Fn(([p]) => {
    const q = p.div(F2 ? 3000 : 1300), i = floor(q), f = fract(q), out = float(0).toVar();
    around((g) => {
      const c = i.add(g), o = h22(c), hh = h22(c.add(17.3)), r = f.sub(g).sub(o.mul(0.7).add(0.15)), th = o.x.mul(6.283), cs = cos(th), sn = sin(th);
      const rx = r.x.mul(cs).sub(r.y.mul(sn)), ry = r.x.mul(sn).add(r.y.mul(cs)), d = max(abs(rx).mul(o.y.mul(0.6).add(0.8)), abs(ry));
      const H = F2 ? select(hh.x.greaterThan(0.25), hh.y.mul(hh.y).mul(2700).add(300), float(0)) : select(hh.x.greaterThan(0.3), hh.y.mul(hh.y).mul(850).add(180), float(0));
      // (?fall=2: the shore's mountains as PIA19948 has them, broken peaks up to 3 km, not flat-topped blocks: a peak's profile, its crest off centre)
      const top = F2 ? H.mul(clamp(float(0.56).sub(d).div(0.5), 0, 1).pow(0.9)).mul(rx.mul(0.5).add(ry.mul(0.3)).add(1)) : H.mul(clamp(float(0.44).sub(d).div(0.22), 0, 1).pow(1.2)).mul(rx.mul(0.8).add(ry.mul(0.4)).add(1)), apron = H.mul(0.18).mul(smoothstep(0.7, 0.42, length(r)));
      out.assign(max(out, max(top, apron)));
    });
    if (!F2) return out;
    // (?fall=2, round four: the pass the way up to the town takes through the peaks, its floor clear, its walls peaks over the camera's line:
    // js/webgpu/terrainjs.js PASS, the route's own line, js/webgpu/route4.js)
    const P = PASS, k = min(float(1), smoothstep(P.half, P.wall, abs(p.y.sub(P.z0))).add(float(1).sub(smoothstep(P.x0 - 600, P.x0, p.x).mul(smoothstep(P.x1, P.x1 - 600, p.x)))));
    let walls = float(0);
    for (const [px, dz, top, rad] of P.peaks) { const zc = P.z0 + dz, b = REGION.plain * Math.min(1, Math.max(0, (px - (2000 + 250 * Math.sin(zc / 2900 + 0.4) + 120 * Math.sin(zc / 1100 + 2))) / 4000)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (px - (2000 + 250 * Math.sin(zc / 2900 + 0.4) + 120 * Math.sin(zc / 1100 + 2))) / 4000)));
      const dx = p.x.sub(px), dzz = p.y.sub(zc), r = length(vec2(dx, dzz)).div(rad); walls = max(walls, max(float(1).sub(r), 0).pow(1.25).mul(dx.div(rad).mul(0.125).sub(dzz.div(rad).mul(0.1)).add(1)).mul(top - b)); }
    return max(out.mul(k), walls);
  }).setLayout(L('plBlocks', 'float', [['p', 'vec2']]));
  // hills of water ice floating in the nitrogen, a few hundred metres high
  const hills = Fn(([p]) => {
    const q = p.div(5000), i = floor(q), f = fract(q), out = float(0).toVar();
    around((g) => {
      const c = i.add(g), o = h22(c.add(5.1)), hh = h22(c.add(41.7)), r = length(f.sub(g).sub(o.mul(0.6).add(0.2))).div(0.13);
      out.assign(max(out, select(hh.x.greaterThan(0.8), hh.y.mul(350).add(180), float(0)).mul(clamp(float(1).sub(r.mul(r)), 0, 1).pow(2))));
    });
    return out;
  }).setLayout(L('plHills', 'float', [['p', 'vec2']]));
  // the convection cells, 10 to 40 km across: each a low swell, the troughs between them of every width and depth, their edges wandering;
  // (height, how much trough, the cell's own tone)
  const cells = Fn(([p]) => {
    const pw = p.add(vec2(vn(p.div(9000)), vn(p.div(9000).add(7.7))).sub(0.5).mul(6000)), q = pw.div(17000), i = floor(q), f = fract(q);
    const a = float(8).toVar(), b = float(8).toVar(), id = vec2(0).toVar();
    around((g) => { const c = i.add(g), d = length(g.add(h22(c.add(9.3))).sub(f)).toVar(); id.assign(select(d.lessThan(a), c, id)); b.assign(min(b, max(a, d))); a.assign(min(a, d)); });
    const edge = b.sub(a).mul(17000), wid = mix(F2 ? 380 : 200, F2 ? 1100 : 700, vn(pw.div(4500).add(3.1))), trough = exp(edge.div(wid).pow(2).negate()), depth = mix(F2 ? 18 : 35, F2 ? 55 : 110, vn(pw.div(6000).add(1.7)));
    return vec4(smoothstep(0, 6000, edge).pow(F2 ? 0.7 : 1).mul(F2 ? 120 : 40), trough, h22(id.add(4.4)).x, depth); // (?fall=2: each cell a gentle dome the low Sun shades, its troughs wide and shallow, not black lines)
  }).setLayout(L('plCells', 'vec4', [['p', 'vec2']]));
  // the uplands' craters: bowls with raised rims, at two sizes (the low Sun lights one wall of each and fills the other with shadow)
  const craters = Fn(([p, sz]) => {
    const q = p.div(sz), i = floor(q), f = fract(q), out = float(0).toVar();
    around((g) => {
      const c = i.add(g), o = h22(c.add(3.7)), hh = h22(c.add(23.1)), rr = hh.y.mul(0.22).add(0.1), d = length(f.sub(g).sub(o.mul(0.6).add(0.2))).div(rr), dep = rr.mul(sz).mul(0.2);
      out.addAssign(select(hh.x.greaterThan(0.45), float(1).sub(d.mul(d)).max(0).mul(dep).negate().add(exp(d.sub(1).div(0.2).pow(2).negate()).mul(dep).mul(0.35)), float(0)));
    });
    return out;
  }).setLayout(L('plCraters', 'float', [['p', 'vec2'], ['sz', 'float']]));
  // the height at a point of the map: (height, how much trough, how much block, the cell's tone). lod: the smallest feature wanted, in
  // metres. The mesh asks for what its vertex spacing can carry (finer detail sampled by vertices that move with the camera swam and
  // pulsed across the whole ground, the user, 2026-11-23); the pixels ask for everything (lod 0), so the fine detail is still there in
  // the light and shadow
  const H = Fn(([p, lod]) => {
    const e = p.x.sub(shore(p.y)), base = passBase(p, e), k = float(1).sub(flat(p)), pm = smoothstep(3500, 5000, e);
    const bl = float(0).toVar(), cl = vec4(0).toVar(), hl = float(0).toVar(), cr = float(0).toVar(), f = (big, small) => smoothstep(big, small, lod);
    If(e.greaterThan(-400).and(e.lessThan(6800)), () => { const b0 = blocks(p).mul(smoothstep(-400, 700, e).mul(smoothstep(6800, 3800, e))).mul(f(14000, 7000)); bl.assign(b0.add(ridge(p.div(F2 ? 520 : 340)).sub(0.5).mul(b0.mul(F2 ? 0.35 : 1).min(F2 ? 600 : 60)).mul(f(F2 ? 1600 : 800, F2 ? 500 : 250))).add(ridge(p.div(160)).sub(0.5).mul(F2 ? b0.mul(0.08).min(120) : float(0)).mul(f(450, 140))).add(vn(p.div(90)).sub(0.5).mul(b0.min(16)).mul(f(220, 70)))); }); // (broken, not cut: crags at two scales)
    If(pm.greaterThan(0.001), () => { cl.assign(cells(p)); hl.assign(hills(p).mul(f(9000, 4500))); });
    If(e.lessThan(1500), () => { cr.assign(craters(p, float(900)).mul(f(6000, 3000)).add(craters(p, float(260)).mul(f(420, 130)))); });
    const up = vn(p.div(900)).sub(0.5).mul(28).mul(f(6000, 3000)).add(vn(p.div(260)).sub(0.5).mul(9).mul(f(450, 150))).add(cr).mul(float(1).sub(pm));
    const pits = smoothstep(0.62, 0.8, vn(p.div(130))).mul(smoothstep(0.6, 0.8, vn(p.div(4000)))).mul(float(1).sub(cl.y)).mul(-7).mul(f(260, 80));
    const cellH = cl.x.sub(cl.y.mul(cl.w).mul(f(5000, 2500))); // (the landforms you can see faded only where they are a few pixels across: faded nearer, the shore's white blocks rose out of the ground as the camera came, the user, 2026-11-23)
    return vec4(base.add(k.mul(up.add(bl).add(pm.mul(cellH.add(hl).add(pits))))), cl.y.mul(pm), bl.mul(k), cl.z);
  }).setLayout(L('plH', 'vec4', [['p', 'vec2'], ['lod', 'float']]));
  // what casts the long shadows: the slope, the blocks, the hills
  const Hc = Fn(([p]) => {
    const e = p.x.sub(shore(p.y)), base = passBase(p, e), k = float(1).sub(flatAreas(p)), pm = smoothstep(3500, 5000, e), x = float(0).toVar();
    If(e.greaterThan(-400).and(e.lessThan(6800)), () => { x.addAssign(blocks(p).mul(smoothstep(-400, 700, e).mul(smoothstep(6800, 3800, e)))); });
    If(pm.greaterThan(0.001), () => { x.addAssign(hills(p).mul(pm)); });
    return base.add(k.mul(x));
  }).setLayout(L('plHc', 'float', [['p', 'vec2']]));
  // the Sun seen from a point (map x, z and its height): 1 in sunlight, 0 in the shadow of the shore's blocks or a hill. The Sun is a
  // point (42″), so the edge is sharp; a march toward it, its steps growing, 13 km out (a 1 km block's shadow at 8° is 7 km long)
  const sxz = Math.hypot(SUN[0], SUN[2]), dir = vec2(SUN[0] / sxz, SUN[2] / sxz), rise = SUN[1] / sxz;
  const sunVis = Fn(([p, y]) => {
    const v = float(1).toVar();
    If(p.x.sub(shore(p.y)).greaterThan(-700), () => {
      const t = float(0).toVar(), st = float(45).toVar();
      Loop(F2 ? 14 : 11, () => { t.addAssign(st); st.mulAssign(1.5); const occ = Hc(p.add(dir.mul(t))); v.assign(min(v, clamp(y.add(t.mul(rise)).sub(occ).div(t.mul(0.004).add(3)).add(0.5), 0, 1))); });
    });
    return v;
  }).setLayout(L('plSunVis', 'float', [['p', 'vec2'], ['y', 'float']]));
  // the gate's shadow: the ray toward the Sun crosses the ring's plane; in shadow if it passes through the built ring there (the loop of
  // it lies a hundred kilometres across the ice to the north-east, the Sun being 8° up)
  const gateShadow = Fn(([p, y]) => {
    const v = float(1).toVar();
    If(p.x.greaterThan(G.x - G.half[1]), () => {
      const lam = float(G.x).sub(p.x).div(SUN[0]), zc = p.y.add(lam.mul(SUN[2])).sub(G.z), yc = y.add(lam.mul(SUN[1])).sub(G.cy);
      const off = abs(length(vec2(zc, yc)).sub(G.r)), soft = lam.mul(0.0004).add(4), gap = abs(atan(yc, zc).sub(Math.PI / 2)).lessThan(G.gap);
      v.assign(select(gap, float(1), smoothstep(float(G.half[0]).sub(soft), float(G.half[0]).add(soft), off)));
    });
    return v;
  }).setLayout(L('plGateShadow', 'float', [['p', 'vec2'], ['y', 'float']]));
  // the ground worked round the town: the apron graded round the dome's foot, the service road round it, each site's pad, the tracks the
  // crawlers have worn between them (two ruts of darker, churned ice in a band of compacted frost). (worn, graded, road)
  const worked = Fn(([p]) => {
    const r = length(p), apron = smoothstep(1385, 1400, r).mul(smoothstep(1580, 1540, r)), road = smoothstep(14, 8, abs(r.sub(1515)));
    const pad = sitesFlat(p).toVar(), worn = float(0).toVar();
    for (const [x0, z0, x1, z1] of REGION.tracks) { const a = vec2(x0, z0), ba = vec2(x1 - x0, z1 - z0), pa = p.sub(a), h = clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1), d = length(pa.sub(ba.mul(h)));
      worn.assign(max(worn, smoothstep(9, 6, d).mul(float(0.45).add(smoothstep(1.8, 0.6, abs(d.sub(3.2))).mul(0.55))))); } // (a band, and its two ruts)
    return vec3(worn, max(apron, pad), road);
  }).setLayout(L('plWorked', 'vec3', [['p', 'vec2']]));
  return { H, Hc, sunVis, gateShadow, vn, h22, shore, worked };
}

// ── the ground: one mesh round the camera out to 400 km, rings ever wider apart; the curve and the heights in its vertices, the light in
// its pixels. U: the frame's uniforms (cam: the camera in the map's frame; center: the mesh's middle; sun: toward the Sun) ──
// The shore's blocks have a mesh of their own, fixed on the map (js/webgpu/pluto.js shoreStrip): the round mesh's vertices move with the
// camera and are spaced by its distance, so the blocks, a kilometre high and a kilometre and a half apart, could only be put in its heights
// close to, and rose out of the ground as the camera came (the user, 2026-11-23: the white uplands rising), and its heights slid under
// them as it moved, the ground swimming. The round mesh steps aside over the strip (discarded there)
export const STRIP = { u0: -400, u1: 6800, du: 100, Z: 150000, fade: [100000, 150000] }; // (across the shore from its top edge, metres; along it, either way)
export function ground(group, U, GR) {
  const THREE = window.THREE, TSL = window.TSL, { vec2, vec3, float, Fn, fwidth, positionGeometry, varying, normalize, dot, max, min, mix, smoothstep, clamp, length, pow, exp, reflect, abs, atan, fract, sin, screenCoordinate, interleavedGradientNoise, If, Discard } = TSL;
  const FAR = /[?&]fall=2/.test(location.search) && !/[?&]off=[\w,]*far/.test(location.search) ? 1.0e6 : 400000; // (?fall=2 starts at 100 km: the ground out to its horizon, 1,000 km)
  const rings = 290, segs = 340, pos = [0, 0, 0], idx = [];
  for (let i = 0; i < rings; i++) { const r = 3 * Math.pow(FAR / 3, i / (rings - 1)); for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) { const a = 1 + i * segs + j, b = 1 + i * segs + ((j + 1) % segs), c = a + segs, d = b + segs; idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const R = REGION.R, warm = vec3(1, 0.72, 0.42), lux = REGION.sun.lux;
  // the material, made anew for each mesh (a node shared by two materials is declared twice in a shader): where its map point comes from,
  // its height, and whether it steps aside over the shore's strip
  const make = (strip) => {
  const mapXZ = strip ? positionGeometry.xz : positionGeometry.xz.add(U.center), d = mapXZ.sub(U.cam.xz), vMap = varying(mapXZ);
  // (the round mesh's spacing is ~4% of its distance from the camera: it asks only for what at least six vertices hold a wave of, or it slid
  // under them. The strip's vertices stand still on the map, 100 m apart: the blocks whole from any distance, the crags as far as they hold)
  const hv = strip ? GR.H(mapXZ, max(length(d).mul(0.01), 250)).x.mul(smoothstep(STRIP.fade[1], STRIP.fade[0], abs(mapXZ.y))).add(GR.H(mapXZ, length(d).mul(0.25).add(10)).x.mul(smoothstep(STRIP.fade[0], STRIP.fade[1], abs(mapXZ.y)))).sub(positionGeometry.y) : GR.H(mapXZ, length(d).mul(0.25).add(10)).x;
  const m = new THREE.MeshBasicNodeMaterial({ fog: false });
  // (?fall=2, round four: the Sun as it stands over each point, not over the camera's foot: the ground round a camera high over Pluto's
  // night side is the night, and the dawn's terminator sweeps toward the limb until the Sun breaks it, js/webgpu/globe.js. The point's own
  // up is the camera's turned by the arc between them; the Sun turned back by as much)
  const sunHere = (p) => { const dd = p.sub(U.cam.xz), l = max(length(dd), 1e-3), th = l.div(R), dh = dd.div(l), k = vec3(dh.y, 0, dh.x.negate()), S0 = U.sun, c = TSL.cos(th), sn = TSL.sin(th);
    return S0.mul(c).sub(TSL.cross(k, S0).mul(sn)).add(k.mul(dot(k, S0)).mul(c.oneMinus())); };
  // (the curve exact, not the parabola: from 100 km up the horizon is 500 km off, where the parabola puts the ground kilometres wrong. Each
  // point the arc's distance d along the ground from the camera's foot, drawn at R sin(d/R) out and R (1 - cos(d/R)) down)
  const th = length(d).div(R).max(1e-9), k = strip ? float(1) : TSL.sin(th).div(th);
  m.positionNode = strip ? vec3(positionGeometry.x, hv.sub(dot(d, d).div(2 * R)), positionGeometry.z) : vec3(positionGeometry.x.mul(k), hv.mul(TSL.cos(th)).sub(float(1).sub(TSL.cos(th)).mul(R)), positionGeometry.z.mul(k)); // (the strip's skirt: its edge's vertices carry how far below to hang, in y)
  m.colorNode = Fn(() => {
    if (!strip) { const e = vMap.x.sub(GR.shore(vMap.y)); If(e.greaterThan(STRIP.u0 + 1).and(e.lessThan(STRIP.u1 - 1)).and(abs(vMap.y).lessThan(STRIP.Z - 1)), () => { Discard(); }); }
    // (each pixel asks only for the detail its own footprint can hold: from kilometres up a pixel covers tens of metres, and the metre-scale
    // relief it sampled crawled over the whole surface as the camera dived, the user, 2026-11-23)
    const fp = length(fwidth(vMap)).toVar(), lodPx = fp.mul(2.5), fade = (period) => smoothstep(period * 0.5, period * 0.2, fp);
    const p = vMap, c0 = GR.H(p, lodPx), h = c0.x, toCam = vec3(U.cam.x.sub(p.x), U.cam.y.sub(h), U.cam.z.sub(p.y)), dist = length(toCam), V = toCam.div(dist);
    const eps = clamp(max(dist.mul(0.0015), fp.mul(1.5)), 1.5, 600), hx = GR.H(p.add(vec2(eps, 0)), lodPx).x, hz = GR.H(p.add(vec2(0, eps)), lodPx).x;
    const N = normalize(vec3(h.sub(hx), eps, h.sub(hz))), Sd = F2 ? sunHere(p) : U.sun, ndl = max(dot(N, Sd), 0), day = F2 ? smoothstep(-0.03, 0.05, Sd.y) : float(1);
    const r = length(p), trough = c0.y, blk = c0.z, tone = c0.w, pm = smoothstep(3500, 5000, p.x.sub(GR.shore(p.y)));
    const sh = min(GR.sunVis(p, h.add(0.5)), GR.gateShadow(p, h.add(1)));
    // what it is: the uplands' reddish tholin dust over water ice; the shore's blocks of water ice, in layers; the plain's pale nitrogen
    // ice, each cell its own tone, the troughs darker (the tholins gather there), streaks and pit fields; the ring round the dome's foot
    // the town's leaking heat has stripped of frost
    const near = smoothstep(16000, 3000, dist), upl = mix(vec3(0.27, 0.18, 0.13), vec3(0.44, 0.39, 0.35), smoothstep(0.58, 0.85, GR.vn(p.div(520))).mul(0.7).mul(near.mul(0.6).add(0.4))).mul(GR.vn(p.div(140)).sub(0.5).mul(0.25).mul(near).mul(fade(140)).add(1)).mul(GR.vn(p.div(26000)).mul(0.5).add(0.7)); // (the fine grain only near: far off it was a gravel carpet)
    const streak = smoothstep(0.62, 0.9, GR.vn(p.div(vec2(5200, 1900)))).mul(0.4), pits = smoothstep(0.62, 0.8, GR.vn(p.div(130))).mul(smoothstep(0.6, 0.8, GR.vn(p.div(4000)))).mul(0.6).mul(fade(130));
    const ice = mix(mix(vec3(0.96, 0.92, 0.85), vec3(0.78, 0.73, 0.66), tone.mul(0.8).add(GR.vn(p.div(2500)).mul(0.2))), vec3(0.6, 0.5, 0.42), max(trough.mul(F2 ? 0.3 : 0.6), streak)).mul(F2 ? vec3(0.76, 0.81, 0.88) : vec3(1)).mul(float(1).sub(pits.mul(0.25))).mul(GR.vn(p.div(90)).sub(0.5).mul(0.1).mul(fade(90)).add(1));
    const steep = smoothstep(0.25, 0.65, float(1).sub(N.y)), strata = sin(h.div(55).add(GR.vn(p.div(900)).mul(3))).mul(0.07).mul(steep).add(0.93), block = vec3(0.6, 0.55, 0.5).mul(strata).mul(GR.vn(p.div(300)).sub(0.5).mul(0.25).mul(fade(300)).add(1));
    let alb = mix(mix(upl, block, smoothstep(5, 60, blk).max(steep.mul(0.8))), ice, pm.mul(float(1).sub(smoothstep(20, 120, blk))));
    alb = alb.mul(mix(float(1), 0.45, smoothstep(1350, 1450, r).mul(smoothstep(2000, 1700, r))));
    // (the ground the town has worked: graded frost, compacted paler; its tracks churned darker; the service road round the dome darker still)
    { const wk = GR.worked(p), fine = GR.vn(p.div(7)).sub(0.5).mul(0.12).mul(fade(7)).add(1); alb = mix(alb, vec3(0.5, 0.47, 0.43).mul(fine), wk.y.mul(0.75)); alb = mix(alb, alb.mul(0.55), wk.x); alb = mix(alb, vec3(0.2, 0.19, 0.18), wk.z.mul(0.85)); }
    const town = smoothstep(1420, 1380, r); alb = mix(alb, vec3(0.08, 0.08, 0.09), town);
    // (?fall=2: the dome's warm light spilling a little onto the ice round its foot, the first warm thing on the plain)
    const spill = F2 ? vec3(1, 0.52, 0.2).mul(exp(r.sub(1400).max(0).div(-650)).mul(smoothstep(1360, 1420, r)).mul(1.4)) : vec3(0);
    // the opposition surge: round the point opposite the Sun every grain hides its own shadow, and the frost brightens sharply there
    const opp = exp(clamp(dot(V, Sd).negate(), -1, 1).acos().negate().div(0.05)).mul(0.6).add(1);
    let col = F2 ? alb.mul(vec3(ndl.mul(sh).mul(opp).mul(lux * 1.5)).add(vec3(0.7, 0.8, 1.08).mul(smoothstep(5, 80, blk).mul(1.3).add(0.85)).mul(day))).div(Math.PI) : alb.mul(ndl.mul(sh).mul(opp).mul(lux).add(REGION.bounce)).div(Math.PI); // (?fall=2: the shadows filled blue-grey by the bright ice round them, the peaks' shadow sides most) // (?fall=2: the ice's bounce a fill, not the light: the 8° Sun rakes the cells, the shadows go deep)
    // the Sun's glint on smooth nitrogen ice
    col = col.add(vec3(1, 0.98, 0.95).mul(pow(max(dot(reflect(Sd.negate(), N), V), 0), 90)).mul(pm.mul(float(1).sub(trough)).mul(sh).mul(lux * 0.05)));
    // the town's own light on its streets: the eight radial streets, the ring road, the Heart's pit
    const a = atan(p.y, p.x), sp = fract(a.div(Math.PI / 4)), street = max(smoothstep(20, 12, min(sp, sp.oneMinus()).mul(r).mul(Math.PI / 4)).mul(smoothstep(150, 190, r)), max(smoothstep(22, 14, abs(r.sub(600))), smoothstep(16, 10, abs(r.sub(1250)))));
    col = col.add(warm.mul(street.mul(0.5).add(0.1)).mul(town)).add(vec3(1, 0.62, 0.3).mul(exp(r.div(-110)).mul(5))).add(spill.mul(alb).mul(6));
    return col.mul(interleavedGradientNoise(screenCoordinate).sub(0.5).mul(0.03).add(1));
  })();
  return m; };
  const g = new THREE.Mesh(geo, make(false)); g.frustumCulled = false; g.renderOrder = -10; group.add(g);
  // the strip along the shore: across it every 100 m from just off its top edge to where the plain begins, along it every 100 m near the
  // town's crossing, the rows wider apart further out (to 150 km either way, where it is past the horizon); a skirt hung 400 m down round
  // its edge, so no crack shows between it and the round mesh
  const zs = [0]; for (let z = 0, dz = STRIP.du; z < STRIP.Z; ) { z = Math.min(STRIP.Z, z + dz); zs.push(z); dz = Math.min(2500, STRIP.du * Math.max(1, z / 8000)); }
  const Zr = [...zs.slice(1).reverse().map((z) => -z), ...zs], us = []; for (let u = STRIP.u0; u <= STRIP.u1 + 1e-6; u += STRIP.du) us.push(u);
  const sp = [], si = [], nu = us.length + 2, nz = Zr.length + 2, row = (k) => Zr[Math.min(Zr.length - 1, Math.max(0, k - 1))];
  for (let k = 0; k < nz; k++) for (let j = 0; j < nu; j++) { const z = row(k), u = us[Math.min(us.length - 1, Math.max(0, j - 1))], skirt = k === 0 || k === nz - 1 || j === 0 || j === nu - 1; sp.push(shoreX(z) + u, skirt ? 400 : 0, z); }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < nu - 1; j++) { const a = k * nu + j, b = a + 1, c = a + nu, d2 = c + 1; si.push(a, c, b, b, c, d2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si);
  const strip = new THREE.Mesh(sg, make(true)); strip.frustumCulled = false; strip.renderOrder = -10; strip.material.side = THREE.DoubleSide; group.add(strip);
  return { mesh: g, geo, strip };
}

// ── the sky: black; the haze along the horizon, blue, brightest toward the Sun; the stars; the Sun; Nix and Hydra. All round the camera ──
export function sky(group, U) {
  const THREE = window.THREE, TSL = window.TSL, { uniform, vec3, Fn, normalize, dot, max, pow, exp, sin, abs, clamp, smoothstep, asin, positionWorld, cameraPosition, positionLocal } = TSL;
  const hor = uniform(-0.2), m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false }); // (opaque, drawn first: as a transparent it was drawn over the walls)
  m.colorNode = Fn(() => {
    const V = normalize(positionWorld.sub(cameraPosition)), e = asin(clamp(V.y, -1, 1)).sub(hor), Sd = U.sunW;
    const az = max(dot(normalize(V.xz.add(1e-6)), normalize(Sd.xz)), 0), fwd = pow(az, 6).mul(0.5).add(pow(az, 60).mul(2.5)).add(0.09);
    const band = exp(max(e, 0).div(F2 ? -0.03 : -0.045)).mul(smoothstep(-0.002, 0.004, e)), layers = F2 ? pow(abs(sin(e.mul(230).add(sin(e.mul(37)).mul(2.6)))), 3).mul(pow(abs(sin(e.mul(47).add(0.7))), 2).mul(0.9).add(0.15)).mul(0.35).add(0.8) : sin(e.mul(170).add(sin(e.mul(41)).mul(2))).mul(0.2).add(0.8); // (?fall=2: the twenty thin layers PIA19948 shows, bright lines over a faint band)
    const sunGlow = exp(clamp(dot(V, Sd), -1, 1).acos().div(-0.035)).mul(0.12);
    return vec3(0.33, 0.52, 1).mul(band.mul(layers).mul(fwd).add(sunGlow.mul(band.mul(0.5).add(0.15)))).mul(U.haze).mul(WHITE * 0.35);
  })();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(2.3e5, 64, 48), m); shell.frustumCulled = false; shell.renderOrder = -100; group.add(shell);
  // the stars: as many as a camera set for the plain still catches (no air to dim them), and the Milky Way's band
  const n = 6000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const mw = new THREE.Vector3(0.3, 0.55, -0.78).normalize(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (v.lengthSq() > 1 || v.lengthSq() < 1e-4) { i--; continue; } v.normalize();
    if (i % 3 === 0) v.addScaledVector(mw, -v.dot(mw) * (1 - 0.12 * rnd())).normalize(); // (a third of them in the band)
    const b = WHITE * (0.03 + 0.5 * rnd() ** 7), w = rnd(); pos.set([v.x * 2.2e5, v.y * 2.2e5, v.z * 2.2e5], i * 3); col.set([b * (0.85 + 0.2 * w), b * 0.93, b * (1.12 - 0.25 * w)], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sm = new THREE.PointsNodeMaterial({ depthWrite: false, fog: false, transparent: true, blending: THREE.AdditiveBlending }); sm.colorNode = TSL.attribute('color', 'vec3');
  // (?fall=2: over sunlit ice a camera set for the ice catches only the brightest stars, and none in the Sun's glow or the haze's band)
  if (F2) { const sd = normalize(positionLocal), away = smoothstep(0.82, 0.55, dot(sd, U.sunW)), up = smoothstep(0.02, 0.12, sd.y); sm.colorNode = TSL.attribute('color', 'vec3').mul(away).mul(up).mul(0.45).mul(U.starK || 1); } // (U.starK: none in the eclipse's exposure, js/webgpu/fall.js space)
  const stars = new THREE.Points(sg, sm); stars.frustumCulled = false; stars.renderOrder = -90; group.add(stars);
  // the Sun, the brightest stars, Nix and Hydra: points a few pixels across
  const pts = Sprites({ R: 1e30, conserve: false, pxMin: 1.6 }), at = (b, el, d = 2.1e5) => [Math.sin(b * deg) * Math.cos(el * deg) * d, Math.sin(el * deg) * d, -Math.cos(b * deg) * Math.cos(el * deg) * d];
  pts.add(...at(REGION.sun.bearing, REGION.sun.el), 260, [WHITE * 60, WHITE * 59, WHITE * 57]); // (a point far past white: the brightest thing there is, its bloom its only size)
  pts.add(...at(96, 31), 1, [WHITE * 0.9, WHITE * 0.88, WHITE * 0.84]); pts.add(...at(118, 17), 1, [WHITE * 0.7, WHITE * 0.7, WHITE * 0.68]); // Nix, Hydra
  for (let i = 0; i < 40; i++) { const b = rnd() * 360, el = Math.asin(rnd() * 2 - 1) / deg, k = WHITE * (0.4 + 0.9 * rnd() ** 3), w = rnd(); pts.add(...at(b, el), 1, [k * (0.8 + 0.3 * w), k * 0.92, k * (1.15 - 0.35 * w)]); }
  const skyU = { time: U.time, cam: uniform(new THREE.Vector3()), pxK: U.pxK, g: uniform(0) }, sp = pts.build(skyU); sp.renderOrder = -80; group.add(sp);
  return { hor, follow: [shell, stars, sp] };
}

// ── the haze's layers, as veils the fall passes through: each a sheet at its height, curved with the ground, lit only looking toward the
// Sun (it scatters forward), a flash of blue as the lens goes through ──
export function veils(group, U, GR, geo) {
  const THREE = window.THREE, TSL = window.TSL, { uniform, vec2, vec3, float, Fn, positionGeometry, normalize, dot, max, min, abs, pow, exp, positionWorld, cameraPosition } = TSL, out = [];
  for (const hgt of REGION.layers) {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), H = uniform(hgt);
    const mapXZ = positionGeometry.xz.add(U.center), d = mapXZ.sub(U.cam.xz);
    m.positionNode = vec3(positionGeometry.x, H.sub(dot(d, d).div(2 * REGION.R)), positionGeometry.z);
    m.colorNode = Fn(() => {
      const V = normalize(positionWorld.sub(cameraPosition)), near = exp(abs(U.cam.y.sub(H)).div(-120)), phase = pow(max(dot(V, U.sunW), 0), 6).mul(1.5).add(0.02); // (only right at the layer, and toward the Sun: a flash, not a cloud)
      const streak = GR.vn(mapXZ.div(vec2(9000, 2500))).mul(0.6).add(0.4), path = min(float(1).div(abs(V.y).max(0.03)), 20);
      return vec3(0.35, 0.55, 1).mul(phase.mul(path).mul(streak).mul(near)).mul(WHITE * 0.014);
    })();
    const v = new THREE.Mesh(geo, m); v.frustumCulled = false; v.renderOrder = 5; group.add(v); out.push(v);
  }
  return out;
}

// ── the light: the Sun, a point 8° up in the south-west, 57 lux face-on, its shadows kept for where the camera ends (a box round `at`);
// the ice's bounce into the shadows ──
export function light(group, at) {
  const THREE = window.THREE, sun = new THREE.DirectionalLight(0xffffff, REGION.sun.lux);
  sun.target.position.set(at[0], at[1], at[2]); sun.position.set(at[0] + SUN[0] * 1500, at[1] + SUN[1] * 1500, at[2] + SUN[2] * 1500);
  sun.castShadow = true; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; /* (drawn when asked: the street under it doesn't move, js/webgpu/fall.js hold) */ sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const c = sun.shadow.camera; c.left = c.bottom = -95; c.right = c.top = 95; c.near = 10; c.far = 3200;
  const hemi = new THREE.HemisphereLight(0x000000, 0xfff1e0, REGION.bounce); group.add(sun, sun.target, hemi);
  return { sun, hemi };
}
