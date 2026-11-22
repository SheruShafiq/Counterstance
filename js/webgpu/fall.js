// The fall onto Tombaugh (design sheet 6, redrawn for one dome 2026-11-22: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc), on the
// WebGPU renderer, behind ?gpu=1. The title's Pluto gives way to it; it ends in Pod Row's street on the two lit windows, where the
// prologue's windows take over (js/descent.js hands its build, its frames and its end to this when the renderer is this one).
// One sweep west in 15.6 s from 42 km: the gate standing on the plain of nitrogen ice, the port's pads at the foot of the shore, the
// great dome with its net running to the Heart's tower, the dead strip on the rim, the chapel's antennas, through the glass into Pod Row.
// Everything is as Pluto is (the user, 2026-11-22: "account for everything, Pluto accurate Sky, particles and everything"; "account for
// any other FX that could happen but don't happen on earth"):
//  · the sky black to the ground (1 Pa of air scatters nothing), steady stars, the Sun a white point (42″ at 46 AU), 57 lux face-on,
//    8° up in the south-west; the haze (twenty thin tholin layers) seen only along the horizon, blue, brightest toward the Sun; Nix and
//    Hydra as two bright stars; no Charon (it hangs over the other side), Earth lost in the Sun's glare
//  · the true curve (R 1188 km: the horizon 316 km off and 15° down from 42 km, 2.2 km off on the ice); no aerial perspective at all:
//    a thing 40 km off is as sharp and as dark as one at 40 m
//  · the plain's convection cells, their troughs, floating hills of water ice; the shore's blocks, kilometres high, their shadows
//    razor-sharp (the Sun is a point) and kilometres long (8° up), filled only by light bounced off the ice (no blue sky to fill them);
//    the opposition surge (the ice brightening round the point opposite the Sun, where every grain hides its own shadow); the Sun's glint
//    on smooth nitrogen ice
//  · what moves: no wind, no cloud; thrown dust in arcs that hang 16 s (0.62 m/s², no air to slow it), lit only where it climbs into
//    the Sun; a tanker venting a cone of frozen gas; a lander's blast throwing a flat sheet of ice out in straight lines; each haze layer
//    a blue veil flashing past toward the Sun; the radiators' dull red with no shimmer over them (no air to carry their heat)
// Units: metres; the set's frame has Pod Row's street at its origin, x east, z south, y up from the street (the town's datum); the map's
// frame (Plan.TOWN) has the Heart at its origin. Light in lux and nits, through the light system's exposure (js/webgpu/light.js).
import { Light } from './light.js';
import { Sprites } from './sprites.js';

const PR = 1188000, G_PLUTO = 0.62, PLAIN = -2500;
const SUN_B = 225, SUN_EL = 8, SUN_LUX = 57, BOUNCE_LUX = 1.6; // (8 lux on level ice; the bounce off the ice into shadow)
const EV = 3.3, WHITE = 1.2 * 2 ** EV; // one exposure for the whole fall, the plain's: level ice in the Sun (~2.4 nits) a little under mid-grey, a dusk
const SHORE = (z) => 2000 + 250 * Math.sin(z / 2900 + 0.4) + 120 * Math.sin(z / 1100 + 2); // the shore's top edge, x at map z
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BASE = (mx, mz) => PLAIN * sstep(0, 4000, mx - SHORE(mz)); // the ground without its blocks, cells and dust (the road, the pads)
const PORT = [10300, -2300], GATE = [40000, 0], GATE_R = 8000;
const PADS = [[-500, -300], [300, -500], [-200, 450], [600, 300]].map(([x, z]) => [PORT[0] + x, PORT[1] + z]);
const ROAD = [[1380, 560], [2200, 620], [2600, 1400], [3300, 600], [3700, 1500], [4600, 700], [5000, 1500], [6200, 600], [8000, -800], [PORT[0] - 700, PORT[1] + 300]];
const LAYERS = [38000, 30000, 23000, 16500, 10500, 5500]; // the haze's layers the fall crosses (above the town's datum)
const deg = Math.PI / 180;
const SUN = [Math.sin(SUN_B * deg) * Math.cos(SUN_EL * deg), Math.sin(SUN_EL * deg), -Math.cos(SUN_B * deg) * Math.cos(SUN_EL * deg)]; // (toward the Sun: x east, z south)

// the camera's way down: [time, map x, map z, height, bearing (° from north), pitch (°), field of view (°, vertical)]
const KEYS = [
  [0, 26000, 14000, 42000, 52, -24, 34], // over the plain, the title's framing: the limb high in the frame
  [3.5, 21500, 9000, 20000, 60, -34, 44], // the gate on the ice, under its scaffolding
  [6.0, 15000, 3500, 7000, 205, -14, 50], // turning west; the Sun comes in
  [7.5, 12000, 600, 900, 318, -36, 56], // the port below, the lander coming down, the tanker venting
  [8.6, 7000, 400, 1800, 268, -14, 52], // the shore's blocks backlit, the crawler on its road
  [10.0, 2600, 0, 1000, 280, -24, 54], // over the dome's east rim, the dead strip
  [10.9, 1200, -300, 820, 300, -36, 56], // the dome fills the frame, its net running to the Heart
  [11.5, 380, -520, 720, 330, -40, 58], // past the Heart's radiators
  [12.1, 120, -980, 560, 300, -62, 58], // over the chapel's antennas
  [12.9, -520, -840, 480, 250, -50, 60], // the glass
  [13.4, -700, -770, 380, 232, -46, 60], // inside, the air
  [14.5, -752, -690, 40, 355, -30, 56], // down into Pod Row's street
  [15.6, -759.5, -751, 2.2, 360, 6.7, 52], // the two windows (the windows' own first shot, js/prologue.js)
];

// a smooth curve through values at times that never overshoots between them (Fritsch and Carlson)
function mono(ts, ys) {
  const n = ts.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (ts[i + 1] - ts[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (ts[i + 1] - ts[i - 1])) / ((2 * ts[i + 1] - ts[i] - ts[i - 1]) / d[i - 1] + (ts[i + 1] + ts[i] - 2 * ts[i - 1]) / d[i]);
  return (t) => {
    if (t <= ts[0]) return ys[0]; if (t >= ts[n - 1]) return ys[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}

// ── the ground, in TSL: one height function the vertices, the light and the shadows all read ──────────────────────────────────────────
function ground(TSL, U) {
  const { Fn, vec2, vec3, vec4, float, floor, fract, dot, mix, smoothstep, max, min, abs, length, clamp, sin, cos, select, If, exp, pow, Loop, int } = TSL;
  // (each 3 x 3 neighbourhood of cells is a real loop, not nine copies: the shader stays small, so it compiles in a moment)
  const around = (body) => Loop({ start: int(-1), end: int(2), type: 'int', name: 'cy' }, ({ cy }) => { Loop({ start: int(-1), end: int(2), type: 'int', name: 'cx' }, ({ cx }) => body(vec2(float(cx), float(cy)))); });
  const L = (name, type, inputs) => ({ name, type, inputs: inputs.map(([n, t]) => ({ name: n, type: t })) });
  const h22 = Fn(([p]) => { const p3 = fract(vec3(p.x, p.y, p.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar(); p3.addAssign(dot(p3, p3.yzx.add(33.33))); return fract(p3.xx.add(p3.yz).mul(p3.zy)); }).setLayout(L('fallH22', 'vec2', [['p', 'vec2']]));
  const vn = Fn(([p]) => { const i = floor(p), f = fract(p), u = f.mul(f).mul(f.mul(-2).add(3));
    return mix(mix(h22(i).x, h22(i.add(vec2(1, 0))).x, u.x), mix(h22(i.add(vec2(0, 1))).x, h22(i.add(vec2(1, 1))).x, u.x), u.y); }).setLayout(L('fallVn', 'float', [['p', 'vec2']]));
  const shoreX = (z) => sin(z.div(2900).add(0.4)).mul(250).add(sin(z.div(1100).add(2)).mul(120)).add(2000);
  // where the ground is made flat: the town's plateau, the port's apron, the gate's foot, the crawler's road
  const flatAreas = Fn(([p]) => max(max(smoothstep(1900, 1650, length(p)), smoothstep(2600, 1900, length(p.sub(vec2(...PORT))))), smoothstep(2600, 1500, length(p.sub(vec2(...GATE)))))).setLayout(L('fallFlatAreas', 'float', [['p', 'vec2']]));
  const flat = Fn(([p]) => {
    let road = float(1e9);
    for (let i = 0; i < ROAD.length - 1; i++) { const a = vec2(...ROAD[i]), ba = vec2(ROAD[i + 1][0] - ROAD[i][0], ROAD[i + 1][1] - ROAD[i][1]), pa = p.sub(a), h = clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1); road = min(road, length(pa.sub(ba.mul(h)))).toVar(); }
    return max(flatAreas(p), smoothstep(200, 110, road));
  }).setLayout(L('fallFlat', 'float', [['p', 'vec2']]));
  // the shore's blocks: water ice broken off the uplands, flat-topped, steep, turned every way, up to 1.3 km high
  const blocks = Fn(([p]) => {
    const q = p.div(1300), i = floor(q), f = fract(q), out = float(0).toVar();
    around((g) => {
      const c = i.add(g), o = h22(c), hh = h22(c.add(17.3)), r = f.sub(g).sub(o.mul(0.7).add(0.15)), th = o.x.mul(6.283), cs = cos(th), sn = sin(th);
      const rx = r.x.mul(cs).sub(r.y.mul(sn)), ry = r.x.mul(sn).add(r.y.mul(cs)), d = max(abs(rx).mul(o.y.mul(0.6).add(0.8)), abs(ry));
      const H = select(hh.x.greaterThan(0.3), hh.y.mul(hh.y).mul(850).add(180), float(0)), v = H.mul(clamp(float(0.44).sub(d).div(0.3), 0, 1).pow(1.4)).mul(rx.mul(0.8).add(ry.mul(0.4)).add(1));
      out.assign(max(out, v));
    });
    return out;
  }).setLayout(L('fallBlocks', 'float', [['p', 'vec2']]));
  // hills of water ice floating in the nitrogen, a few hundred metres high
  const hills = Fn(([p]) => {
    const q = p.div(5000), i = floor(q), f = fract(q), out = float(0).toVar();
    around((g) => {
      const c = i.add(g), o = h22(c.add(5.1)), hh = h22(c.add(41.7)), r = length(f.sub(g).sub(o.mul(0.6).add(0.2))).div(0.13);
      out.assign(max(out, select(hh.x.greaterThan(0.8), hh.y.mul(350).add(180), float(0)).mul(clamp(float(1).sub(r.mul(r)), 0, 1).pow(2))));
    });
    return out;
  }).setLayout(L('fallHills', 'float', [['p', 'vec2']]));
  // the convection cells, 10 to 40 km across: each a low swell, the troughs between them dark lines up to 100 m deep
  const cells = Fn(([p]) => {
    const q = p.div(18000), i = floor(q), f = fract(q), a = float(8).toVar(), b = float(8).toVar();
    around((g) => { const d = length(g.add(h22(i.add(g).add(9.3))).sub(f)).toVar(); b.assign(min(b, max(a, d))); a.assign(min(a, d)); });
    const edge = b.sub(a).mul(18000), trough = exp(edge.div(420).pow(2).negate());
    return vec2(smoothstep(0, 5000, edge).mul(30).sub(trough.mul(95)), trough);
  }).setLayout(L('fallCells', 'vec2', [['p', 'vec2']]));
  // the uplands' craters: bowls with raised rims, at two sizes (the low Sun lights one wall of each and fills the other with shadow)
  const craters = Fn(([p, sz]) => {
    const q = p.div(sz), i = floor(q), f = fract(q), out = float(0).toVar();
    around((g) => {
      const c = i.add(g), o = h22(c.add(3.7)), hh = h22(c.add(23.1)), rr = hh.y.mul(0.22).add(0.1), d = length(f.sub(g).sub(o.mul(0.6).add(0.2))).div(rr), dep = rr.mul(sz).mul(0.2);
      out.addAssign(select(hh.x.greaterThan(0.45), float(1).sub(d.mul(d)).max(0).mul(dep).negate().add(exp(d.sub(1).div(0.2).pow(2).negate()).mul(dep).mul(0.35)), float(0)));
    });
    return out;
  }).setLayout(L('fallCraters', 'float', [['p', 'vec2'], ['sz', 'float']]));
  // the height at a point of the map: (height, how much trough, how much block, how much plain)
  const H = Fn(([p]) => {
    const e = p.x.sub(shoreX(p.y)), base = smoothstep(0, 4000, e).mul(PLAIN), k = float(1).sub(flat(p)), pm = smoothstep(3500, 5000, e);
    const bl = float(0).toVar(), cl = vec2(0).toVar(), hl = float(0).toVar();
    If(e.greaterThan(-400).and(e.lessThan(6800)), () => { const b0 = blocks(p).mul(smoothstep(-400, 700, e).mul(smoothstep(6800, 3800, e))); bl.assign(b0.add(vn(p.div(170)).sub(0.5).mul(b0.min(60)).add(vn(p.div(55)).sub(0.5).mul(b0.min(18))))); }); // (broken, not cut: their faces rough at two scales)
    If(pm.greaterThan(0.001), () => { cl.assign(cells(p)); hl.assign(hills(p)); });
    const cr = float(0).toVar(); If(e.lessThan(1500), () => { cr.assign(craters(p, float(900)).add(craters(p, float(260)))); });
    const up = vn(p.div(900)).sub(0.5).mul(28).add(vn(p.div(260)).sub(0.5).mul(9)).add(cr).mul(float(1).sub(pm));
    const pits = smoothstep(0.6, 0.75, vn(p.div(140))).mul(smoothstep(0.55, 0.7, vn(p.div(3500)))).mul(float(1).sub(cl.y)).mul(-10);
    return vec4(base.add(k.mul(up.add(bl).add(pm.mul(cl.x.add(hl).add(pits))))), cl.y.mul(pm), bl.mul(k), pm);
  }).setLayout(L('fallH', 'vec4', [['p', 'vec2']]));
  // what casts the long shadows: the slope, the blocks, the hills
  const Hc = Fn(([p]) => {
    const e = p.x.sub(shoreX(p.y)), base = smoothstep(0, 4000, e).mul(PLAIN), k = float(1).sub(flatAreas(p)), pm = smoothstep(3500, 5000, e), x = float(0).toVar();
    If(e.greaterThan(-400).and(e.lessThan(6800)), () => { x.addAssign(blocks(p).mul(smoothstep(-400, 700, e).mul(smoothstep(6800, 3800, e)))); });
    If(pm.greaterThan(0.001), () => { x.addAssign(hills(p).mul(pm)); });
    return base.add(k.mul(x));
  }).setLayout(L('fallHc', 'float', [['p', 'vec2']]));
  // the Sun seen from a point (map x, z and its height): 1 in sunlight, 0 in the shadow of the shore's blocks or a hill. The Sun is a
  // point (42″), so the edge is sharp; a march toward it, its steps growing, 13 km out (a 1.3 km block's shadow at 8° is 9 km long)
  const sxz = Math.hypot(SUN[0], SUN[2]), dir = vec2(SUN[0] / sxz, SUN[2] / sxz), rise = SUN[1] / sxz;
  const sunVis = Fn(([p, y]) => {
    const v = float(1).toVar();
    If(p.x.sub(shoreX(p.y)).greaterThan(-700), () => {
      const t = float(0).toVar(), st = float(45).toVar();
      Loop(11, () => { t.addAssign(st); st.mulAssign(1.5); const occ = Hc(p.add(dir.mul(t))); v.assign(min(v, clamp(y.add(t.mul(rise)).sub(occ).div(t.mul(0.004).add(3)).add(0.5), 0, 1))); });
    });
    return v;
  }).setLayout(L('fallSunVis', 'float', [['p', 'vec2'], ['y', 'float']]));
  return { H, Hc, sunVis, vn, h22 };
}

export const Fall = {
  T: 15.6,
  on() { return !!window.WGPU; },

  build(M) {
    const THREE = window.THREE, TSL = window.TSL, { uniform, vec2, vec3, vec4, float, Fn, positionGeometry, varying, normalize, dot, max, min, mix, smoothstep, clamp, length, pow, exp, reflect, abs, select, If, sin, atan, fract, asin, positionWorld, cameraPosition, normalWorld, screenCoordinate, interleavedGradientNoise } = TSL;
    const O = M.O, root = new THREE.Group(); root.name = 'fall'; root.position.copy(O); M.root.add(root);
    const POD = Plan.TOWN.pod, toSet = (mx, mz) => [mx - POD[0], mz - POD[1]], HEART = toSet(0, 0);
    const U = { time: uniform(0), cam: uniform(new THREE.Vector3()), pxK: uniform(0.001), g: uniform(G_PLUTO), sun: uniform(new THREE.Vector3(...SUN)), center: uniform(new THREE.Vector2()), ring: uniform(new THREE.Vector4(0, 0, 0, 0)), haze: uniform(1) };
    const S = this.S = { M, root, U, statics: [], t: 0 };
    const GR = ground(TSL, U), sunNits = (alb) => (alb * SUN_LUX) / Math.PI;
    const std = (color, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardNodeMaterial({ color, roughness: rough, metalness: metal, fog: false, ...extra });
    const put = (o, mx, y, mz) => { const [x, z] = toSet(mx, mz); o.position.set(x, y, z); o.userData.y0 = y; root.add(o); S.statics.push(o); return o; };
    const lights = Sprites({ lit: (p) => GR.sunVis(p.xz.add(vec2(POD[0], POD[1])), p.y) }); S.lights = lights;
    const warm = [1, 0.72, 0.42], sodium = [1, 0.6, 0.24], red = [1, 0.06, 0.03];
    const L = (mx, y, mz, size, col, nits, kind = 0, life = 1, t0 = 0) => { const [x, z] = toSet(mx, mz); return lights.add(x, y, z, size, col.map((c) => c * nits), kind, [0, 0, 0], t0, life); };

    // ── the ground: one mesh round the camera out to 400 km, rings ever wider apart; the curve and the heights in its vertices, the light
    // in its pixels ──
    {
      const rings = 230, segs = 300, pos = [], idx = [];
      pos.push(0, 0, 0);
      for (let i = 0; i < rings; i++) { const r = 4 * Math.pow(400000 / 4, i / (rings - 1)); for (let j = 0; j < segs; j++) { const a = (j / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
      for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
      for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) { const a = 1 + i * segs + j, b = 1 + i * segs + ((j + 1) % segs), c = a + segs, d = b + segs; idx.push(a, b, c, b, d, c); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); S.discGeo = geo;
      const setXZ = positionGeometry.xz.add(U.center), mapXZ = setXZ.add(vec2(POD[0], POD[1])), hv = GR.H(mapXZ).x, d = setXZ.sub(U.cam.xz);
      const vMap = varying(mapXZ), vH = varying(hv);
      const m = new THREE.MeshBasicNodeMaterial({ fog: false });
      m.positionNode = vec3(positionGeometry.x, hv.sub(dot(d, d).div(2 * PR)), positionGeometry.z);
      m.colorNode = Fn(() => {
        const p = vMap, c0 = GR.H(p), h = c0.x, camM = U.cam.xz.add(vec2(POD[0], POD[1])), toCam = vec3(camM.x.sub(p.x), U.cam.y.sub(h), camM.y.sub(p.y)), dist = length(toCam), V = toCam.div(dist);
        const eps = clamp(dist.mul(0.0015), 1.5, 80), hx = GR.H(p.add(vec2(eps, 0))).x, hz = GR.H(p.add(vec2(0, eps))).x;
        const N = normalize(vec3(h.sub(hx), eps, h.sub(hz))), Sd = U.sun, ndl = max(dot(N, Sd), 0);
        const r = length(p), trough = c0.y, blk = c0.z, pm = c0.w;
        const sh = GR.sunVis(p, h.add(0.5));
        // what it is: the uplands' reddish tholin dust over water ice, the shore's blocks of water ice, the plain's pale nitrogen ice
        // (its troughs darker, where the tholins gather), the ring round the dome's foot the town's leaking heat has stripped of frost
        const upl = mix(vec3(0.27, 0.18, 0.13), vec3(0.44, 0.39, 0.35), smoothstep(0.58, 0.85, GR.vn(p.div(520))).mul(0.7)).mul(GR.vn(p.div(140)).mul(0.25).add(0.85));
        const cellTone = GR.vn(p.div(7000)).mul(0.6).add(GR.vn(p.div(1700)).mul(0.4)), streak = smoothstep(0.62, 0.9, GR.vn(p.div(vec2(5200, 1900)))).mul(0.45);
        const ice = mix(mix(vec3(0.95, 0.91, 0.84), vec3(0.8, 0.75, 0.68), cellTone), vec3(0.62, 0.52, 0.44), max(trough.mul(0.65), streak)).mul(GR.vn(p.div(90)).mul(0.12).add(0.94)), block = vec3(0.6, 0.55, 0.5), steep = smoothstep(0.25, 0.65, float(1).sub(N.y));
        let alb = mix(mix(upl, block, smoothstep(5, 60, blk).max(steep.mul(0.8))), ice, pm.mul(float(1).sub(smoothstep(20, 120, blk))));
        alb = alb.mul(mix(float(1), 0.45, smoothstep(1350, 1450, r).mul(smoothstep(2000, 1700, r))));
        const town = smoothstep(1420, 1380, r); alb = mix(alb, vec3(0.08, 0.08, 0.09), town);
        // the opposition surge: round the point opposite the Sun every grain hides its own shadow, and frost brightens sharply there
        const opp = exp(clamp(dot(V, Sd).negate(), -1, 1).acos().negate().div(0.05)).mul(0.6).add(1);
        const E = ndl.mul(sh).mul(opp).mul(SUN_LUX).add(BOUNCE_LUX);
        let col = alb.mul(E).div(Math.PI);
        // the Sun's glint on smooth nitrogen ice
        col = col.add(vec3(1, 0.98, 0.95).mul(pow(max(dot(reflect(Sd.negate(), N), V), 0), 90)).mul(pm.mul(float(1).sub(trough)).mul(sh).mul(SUN_LUX * 0.05)));
        // the town's own light on its streets: the eight radial streets, the ring road, the Heart's pit
        const a = atan(p.y, p.x), sp = fract(a.div(Math.PI / 4)), street = max(smoothstep(20, 12, min(sp, sp.oneMinus()).mul(r).mul(Math.PI / 4)).mul(smoothstep(150, 190, r)), max(smoothstep(22, 14, abs(r.sub(600))), smoothstep(16, 10, abs(r.sub(1250)))));
        col = col.add(vec3(...warm).mul(street.mul(0.5).add(0.1)).mul(town)).add(vec3(1, 0.62, 0.3).mul(exp(r.div(-110)).mul(5)));
        return col.mul(interleavedGradientNoise(screenCoordinate).sub(0.5).mul(0.03).add(1));
      })();
      const g = new THREE.Mesh(geo, m); g.frustumCulled = false; g.renderOrder = -10; root.add(g); S.ground = g;
    }

    // ── the sky: black; the haze along the horizon, blue, brightest toward the Sun; the stars; the Sun; Nix and Hydra ──
    {
      const white = WHITE, hor = uniform(-0.2); S.hor = hor;
      const sky = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, transparent: true, blending: THREE.AdditiveBlending });
      sky.colorNode = Fn(() => {
        const V = normalize(positionWorld.sub(cameraPosition)), el = asin(clamp(V.y, -1, 1)), e = el.sub(hor), Sd = U.sun;
        const az = max(dot(normalize(V.xz.add(1e-6)), normalize(Sd.xz)), 0), fwd = pow(az, 6).mul(0.5).add(pow(az, 60).mul(2.5)).add(0.09);
        const band = exp(max(e, 0).div(-0.045)).mul(smoothstep(-0.002, 0.004, e)), layers = sin(e.mul(170).add(sin(e.mul(41)).mul(2))).mul(0.2).add(0.8);
        const sunGlow = exp(clamp(dot(V, Sd), -1, 1).acos().div(-0.035)).mul(0.12);
        return vec3(0.33, 0.52, 1).mul(band.mul(layers).mul(fwd).add(sunGlow.mul(band.mul(0.5).add(0.15)))).mul(U.haze).mul(white * 0.35);
      })();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(2.3e5, 64, 48), sky); shell.frustumCulled = false; shell.renderOrder = -100; root.add(shell); S.shell = shell;
      // the stars: as many as a camera set for the plain still catches (no air to dim them), and the Milky Way's band
      const n = 6000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      const mw = new THREE.Vector3(0.3, 0.55, -0.78).normalize(), tmp = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        tmp.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (tmp.lengthSq() > 1 || tmp.lengthSq() < 1e-4) { i--; continue; } tmp.normalize();
        if (i % 3 === 0) { tmp.addScaledVector(mw, -tmp.dot(mw) * (1 - 0.12 * rnd())).normalize(); } // (a third of them in the band)
        const b = white * (0.03 + 0.5 * rnd() ** 7), w = rnd(); pos.set([tmp.x * 2.2e5, tmp.y * 2.2e5, tmp.z * 2.2e5], i * 3); col.set([b * (0.85 + 0.2 * w), b * 0.93, b * (1.12 - 0.25 * w)], i * 3);
      }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const sm = new THREE.PointsNodeMaterial({ depthWrite: false, fog: false, transparent: true, blending: THREE.AdditiveBlending }); sm.colorNode = TSL.attribute('color', 'vec3');
      const stars = new THREE.Points(sg, sm); stars.frustumCulled = false; stars.renderOrder = -90; root.add(stars); S.stars = stars;
      // the Sun, the brightest stars, Nix and Hydra: points a few pixels across, round the camera
      const sky2 = Sprites({ R: 1e30, conserve: false, pxMin: 1.6 }), at = (b, el, d = 2.1e5) => [Math.sin(b * deg) * Math.cos(el * deg) * d, Math.sin(el * deg) * d, -Math.cos(b * deg) * Math.cos(el * deg) * d];
      sky2.add(...at(SUN_B, SUN_EL), 260, [white * 60, white * 59, white * 57]); // (a point far past white: the brightest thing there is, its bloom its only size)
      sky2.add(...at(96, 31), 1, [white * 0.9, white * 0.88, white * 0.84]); sky2.add(...at(118, 17), 1, [white * 0.7, white * 0.7, white * 0.68]); // Nix, Hydra
      for (let i = 0; i < 40; i++) { const b = rnd() * 360, el = Math.asin(rnd() * 2 - 1) / deg, k = white * (0.4 + 0.9 * rnd() ** 3), w = rnd(); sky2.add(...at(b, el), 1, [k * (0.8 + 0.3 * w), k * 0.92, k * (1.15 - 0.35 * w)]); }
      S.skyU = { time: U.time, cam: uniform(new THREE.Vector3()), pxK: U.pxK, g: uniform(0) };
      const sp = sky2.build(S.skyU); sp.renderOrder = -80; root.add(sp); S.skySprites = sp;
    }

    // ── the haze's layers, as veils the fall passes through: each a sheet at its height, curved with the ground, lit only looking toward
    // the Sun (it scatters forward), a flash of blue as the lens goes through ──
    {
      S.veils = [];
      for (const hgt of LAYERS) {
        const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), H = uniform(hgt);
        const setXZ = positionGeometry.xz.add(U.center), d = setXZ.sub(U.cam.xz);
        m.positionNode = vec3(positionGeometry.x, H.sub(dot(d, d).div(2 * PR)), positionGeometry.z);
        m.colorNode = Fn(() => {
          const V = normalize(positionWorld.sub(cameraPosition)), near = exp(abs(U.cam.y.sub(H)).div(-700)), phase = pow(max(dot(V, U.sun), 0), 4).mul(1.5).add(0.04);
          const streak = GR.vn(setXZ.div(vec2(9000, 2500))).mul(0.6).add(0.4), path = min(float(1).div(abs(V.y).max(0.03)), 20);
          return vec3(0.35, 0.55, 1).mul(phase.mul(path).mul(streak).mul(near)).mul(WHITE * 0.05);
        })();
        const v = new THREE.Mesh(S.discGeo, m); v.frustumCulled = false; v.renderOrder = 5; root.add(v); S.veils.push({ mesh: v, h: hgt });
      }
    }

    // ── the light: the Sun, a point 8° up in the south-west, 57 lux face-on; the ice's bounce into the shadows ──
    {
      const sun = new THREE.DirectionalLight(0xffffff, SUN_LUX); sun.position.set(SUN[0] * 1000, SUN[1] * 1000, SUN[2] * 1000); sun.target.position.set(0, 0, 0); root.add(sun, sun.target); S.sun = sun;
      const hemi = new THREE.HemisphereLight(0x000000, 0xfff1e0, BOUNCE_LUX); root.add(hemi); S.hemi = hemi;
    }

    // ── the great dome: its glass (dark, the black sky in it, the Sun's one glint sliding over the panes), its net to the Heart's collar,
    // its anchors; a ring of light across the pane where the fall goes through ──
    {
      const T = Plan.TOWN, segs = 192, rr = 60, pos = [], idx = [];
      for (let i = 0; i <= rr; i++) { const r = T.collar + (T.R - T.collar) * Math.sin((Math.PI / 2) * i / rr); for (let j = 0; j <= segs; j++) { const a = (j / segs) * Math.PI * 2; pos.push(Math.cos(a) * r, Plan.domeY(r), Math.sin(a) * r); } }
      for (let i = 0; i < rr; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      m.colorNode = Fn(() => {
        const V = normalize(cameraPosition.sub(positionWorld)), wl = positionWorld.xz, pane = GR.h22(TSL.floor(wl.div(4.5))).sub(0.5).mul(0.012); // (each pane laid a hair off true)
        const N0 = normalWorld, N = normalize(N0.add(vec3(pane.x, 0, pane.y))), Nf = select(dot(N, V).lessThan(0), N.negate(), N);
        const glint = pow(max(dot(reflect(V.negate(), Nf), U.sun), 0), 2500).mul(WHITE * 90), fres = pow(float(1).sub(abs(dot(Nf, V))), 5).mul(0.08);
        const ring = U.ring, rd = length(positionWorld.xz.sub(ring.xy)), flash = exp(rd.sub(ring.z).div(10).pow(2).negate()).mul(ring.w);
        return vec3(1, 0.98, 0.95).mul(glint).add(vec3(0.5, 0.62, 0.9).mul(fres)).add(vec3(0.85, 0.92, 1).mul(flash.mul(WHITE * 3)));
      })();
      const glass = new THREE.Mesh(geo, m); glass.renderOrder = 20; glass.frustumCulled = false; put(glass, 0, 0, 0); S.glass = glass;
      // the net: meridians from the foot to the collar, rings across them; a cable catches the Sun on the dome's sunward side as a fine line
      const v = [], MER = 96, RINGS = 34, P = (a, r) => [Math.cos(a) * r, Plan.domeY(r) + 0.6, Math.sin(a) * r];
      for (let i = 0; i < MER; i++) { const a = (i / MER) * Math.PI * 2; for (let j = 0; j < RINGS; j++) { const r0 = T.collar + (T.R - T.collar) * Math.sin((Math.PI / 2) * j / RINGS), r1 = T.collar + (T.R - T.collar) * Math.sin((Math.PI / 2) * (j + 1) / RINGS); v.push(...P(a, r0), ...P(a, r1)); } }
      for (let j = 1; j < RINGS; j++) { const r = T.collar + (T.R - T.collar) * Math.sin((Math.PI / 2) * j / RINGS), n = 192; for (let i = 0; i < n; i++) v.push(...P((i / n) * Math.PI * 2, r), ...P(((i + 1) / n) * Math.PI * 2, r)); }
      const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const nm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      nm.colorNode = Fn(() => {
        const lp = TSL.positionLocal, r = length(lp.xz).max(1), u = r.div(T.R), dy = u.mul(u).mul(-1.5 * T.crown / T.R).div(float(1).sub(u.mul(u).mul(u)).max(0.02).sqrt());
        const N = normalize(vec3(lp.x.div(r).mul(dy.negate()), 1, lp.z.div(r).mul(dy.negate()))), dist = length(cameraPosition.sub(positionWorld));
        return vec3(0.75, 0.8, 0.88).mul(max(dot(N, U.sun), 0).mul(1.2).add(0.06)).mul(smoothstep(16000, 3000, dist)).mul(WHITE * 0.35);
      })();
      const net = new THREE.LineSegments(ng, nm); net.frustumCulled = false; net.renderOrder = 21; put(net, 0, 0, 0);
      const anchor = new THREE.InstancedMesh(new THREE.BoxGeometry(46, 22, 46), std('#5d5a55', 0.9), 16), m4 = new THREE.Matrix4();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; anchor.setMatrixAt(i, m4.makeRotationY(-a).setPosition(Math.cos(a) * 1450, 6, Math.sin(a) * 1450)); }
      anchor.frustumCulled = false; put(anchor, 0, 0, 0);
    }

    // ── the town under it: the districts (Plan.districts, the backdrop every place in town shows), their windows, the streets' lamps ──
    {
      const { blocks, wins } = Plan.districts(), keep = (mx, mz) => Math.abs(mx - POD[0]) < 50 && mz - POD[1] > -110 && mz - POD[1] < 40; // (Pod Row's street is the windows' set)
      // (in a few tones, each its own draw: composites and foams, dark, a few rust-red)
      const list = blocks.filter(([x, z]) => !keep(x, z)), tones = ['#26272b', '#36322d', '#2d3035', '#3d2a22'], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      tones.forEach((tone, ti) => {
        const mine = list.filter((b, i) => (ti === 3 ? (i * 7) % 10 === 0 : (i * 7) % 10 !== 0 && i % 3 === ti)), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(tone, 0.95, 0, { emissive: new THREE.Color('#ffb070'), emissiveIntensity: 0.1 }), mine.length);
        mine.forEach(([x, z, w, d, h, ry], i) => mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x, h / 2, z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(w, h, d))));
        mesh.frustumCulled = false; put(mesh, 0, 0, 0);
      });
      let s = 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (const [x, y, z] of wins) if (!keep(x, z)) L(x, y, z, 1.3, rnd() < 0.85 ? warm : [0.82, 0.9, 1], 40 + 50 * rnd());
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); for (let r = 200; r < 1250; r += 28) for (const o of [-13, 13]) L(c * r - sn * o, 7, sn * r + c * o, 1.4, [1, 0.82, 0.6], 160); }
      for (const R0 of [600, 1250]) for (let i = 0, n = Math.round((Math.PI * 2 * R0) / 26); i < n; i++) { const a = (i / n) * Math.PI * 2; for (const o of [-14, 14]) L(Math.cos(a) * (R0 + o), 7, Math.sin(a) * (R0 + o), 1.4, [1, 0.82, 0.6], 160); }
    }

    // ── the Heart: its pit, its tower up through the crown, the collar the net is tied to, the live band's white light through its braces,
    // the radiators out in the cold at +760 glowing dull red (36 GW has nowhere to go but out, as light: ~950 K, no shimmer over them,
    // there's no air to carry their heat), the beacon on top ──
    {
      const g = new THREE.Group(); put(g, 0, 0, 0);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(36, 46, 1010, 32), std('#3b3e45', 0.45, 0.7)); tower.position.y = 425; g.add(tower);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(54, 9, 10, 64), std('#55585f', 0.4, 0.8)); collar.rotation.x = Math.PI / 2; collar.position.y = Plan.domeY(54) + 2; g.add(collar);
      const bandM = new THREE.MeshBasicNodeMaterial({ fog: false }); bandM.colorNode = vec3(1, 0.97, 0.92).mul(WHITE * 6);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(47, 47, 46, 48, 1, true), bandM); band.position.y = 660; g.add(band);
      const brace = std('#2a2c31', 0.6, 0.7); for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 62, 2.4), brace), a = (i / 24) * Math.PI * 2; b.position.set(Math.cos(a) * 50, 660, Math.sin(a) * 50); b.rotation.set(0, -a, (i % 2 ? 1 : -1) * 0.75); g.add(b); }
      const rad = std('#2b2522', 0.7, 0.5); rad.emissiveNode = mix(vec3(1, 0.3, 0.04).mul(9), vec3(1, 0.1, 0).mul(3), smoothstep(-24, 26, TSL.positionLocal.x)); // (a fin's root by the tower hottest)
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(52, 120, 1.6), rad); f.position.set(Math.cos(a) * 64, 765, Math.sin(a) * 64); f.rotation.y = -a; g.add(f); }
      const pit = new THREE.MeshBasicNodeMaterial({ fog: false }); pit.colorNode = Fn(() => vec3(1, 0.6, 0.28).mul(exp(length(TSL.positionLocal.xy).div(-60)).mul(6).add(0.3)))();
      const pd = new THREE.Mesh(new THREE.CircleGeometry(150, 64), pit); pd.rotation.x = -Math.PI / 2; pd.position.y = 0.3; g.add(pd);
      L(0, 936, 0, 2.5, [1, 1, 1], 4000, 4, 1.6); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; L(Math.cos(a) * 92, 828, Math.sin(a) * 92, 1.6, red, 900, 1, 2, i * 0.5); }
    }

    // ── Chapel Square: the founders' pressure hall, its barrel and its antennas, red lights on their tips; the old depot, MOTOR / OFF ──
    {
      const [cx, cz] = Plan.TOWN.chapel, hg = new THREE.CylinderGeometry(13, 13, 48, 28, 1, false, 0, Math.PI); hg.rotateX(Math.PI / 2); hg.rotateZ(Math.PI / 2); // (a half barrel along north and south, its round on top)
      const hall = new THREE.Mesh(hg, std('#b9b1a2', 0.85)); put(hall, cx, 0, cz - 50);
      const mast = std('#8d8a86', 0.5, 0.8);
      for (const [dx, dz, h] of [[-6, -62, 46], [5, -44, 38], [0, -70, 30]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, h, 8), mast); m.position.y = 12 + h / 2; put(m, cx + dx, 12 + h / 2, cz + dz); L(cx + dx, 12 + h + 0.8, cz + dz, 0.9, red, 900, 1, 1.5, dx * 0.1); }
      const dish = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, 0.9), std('#cfcac2', 0.5, 0.3, { side: THREE.DoubleSide })); dish.rotation.x = -2.2; put(dish, cx + 7, 24, cz - 56);
      put(new THREE.Mesh(new THREE.BoxGeometry(110, 22, 60), std('#3a3936', 0.9)), Plan.TOWN.depot[0], 11, Plan.TOWN.depot[1]);
    }

    // ── on the east rim: the dead strip, dark, its sign LOVE TOWN unlit; the crawler lock, the road out of it down the shore ──
    {
      const [dx, dz] = Plan.TOWN.dead, dark = std('#232325', 0.9);
      for (let i = 0; i < 9; i++) { const a = Math.atan2(dz, dx) + (i - 4) * 0.045, r = 1255 + (i % 3) * 22, b = new THREE.Mesh(new THREE.BoxGeometry(30, 14 + (i % 4) * 6, 24), dark); b.rotation.y = -a; put(b, Math.cos(a) * r, 8, Math.sin(a) * r); }
      const c = document.createElement('canvas'); c.width = 1024; c.height = 240; const g2 = c.getContext('2d'); g2.strokeStyle = '#c9c4bd'; g2.lineWidth = 16; g2.font = '700 190px "Chivo Mono", monospace'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.strokeText('LOVE TOWN', 512, 128);
      g2.strokeStyle = '#3b3b3e'; g2.lineWidth = 6; g2.strokeRect(8, 8, 1008, 224);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(96, 22.5), std('#ffffff', 0.6, 0.2, { map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide })); sign.rotation.y = Math.PI / 4; put(sign, dx + 70, 40, dz + 30);
      for (const o of [-40, 40]) { const post = new THREE.Mesh(new THREE.BoxGeometry(1.5, 30, 1.5), dark); put(post, dx + 70 + o * 0.7, 15, dz + 30 - o * 0.7); }
      const [lx, lz] = Plan.TOWN.lock; put(new THREE.Mesh(new THREE.BoxGeometry(70, 30, 44), std('#4a4844', 0.85, 0.3)), lx, 15, lz); L(lx + 38, 22, lz, 2, sodium, 400); L(lx + 38, 22, lz + 16, 2, sodium, 400);
      for (let i = 0; i < ROAD.length - 1; i++) { const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], len = Math.hypot(bx - ax, bz - az); for (let d = 0; d < len; d += 90) { const x = ax + (bx - ax) * d / len, z = az + (bz - az) * d / len; L(x, BASE(x, z) + 4, z, 1.2, [1, 0.7, 0.35], 120); } }
    }

    // ── a crawler climbing the shore road, its tracks throwing ice dust in arcs that hang: kicked at 2 to 6 m/s, up 3 to 30 m, in the air
    // 6 to 20 s, lit where it climbs out of the shore's shadow into the Sun ──
    {
      const [ax, az] = ROAD[2], [bx, bz] = ROAD[3], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, sp = 5;
      const x0 = ax + ux * len * 0.3, z0 = az + uz * len * 0.3, y0 = BASE(x0, z0);
      const body = new THREE.Group(), hull = new THREE.Mesh(new THREE.BoxGeometry(34, 11, 15), std('#6a6354', 0.75, 0.3)); hull.position.y = 9; body.add(hull);
      for (const s of [-1, 1]) { const tr = new THREE.Mesh(new THREE.BoxGeometry(36, 5, 4), std('#232324', 0.9)); tr.position.set(0, 2.5, s * 8.5); body.add(tr); }
      body.rotation.y = -Math.atan2(uz, ux); put(body, x0, y0, z0); S.crawler = { body, x0, z0, ux, uz, sp, lamps: [] };
      const [sx, sz] = toSet(x0, z0);
      for (const s of [-1, 1]) S.crawler.lamps.push(lights.add(sx + ux * 18 - uz * s * 5, y0 + 8, sz + uz * 18 + ux * s * 5, 0.8, [1500, 1500, 1450]));
      S.crawler.lamps.push(lights.add(sx, y0 + 16, sz, 0.8, [1500, 700, 150], 1, [0, 0, 0], 0, 1.2));
      let s2 = 17; const rnd = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
      for (let i = 0; i < 2600; i++) {
        const side = i % 2 ? 1 : -1, vy = 2 + 4 * rnd() ** 1.5, life = (2 * vy) / G_PLUTO + 0.3, back = 1 + 3 * rnd(), lat = (rnd() - 0.5) * 3, nits = sunNits(0.65) * (0.6 + 0.6 * rnd());
        lights.add(sx - ux * 15 - uz * side * 8.5, y0 + 1, sz - uz * 15 + ux * side * 8.5, 1.2 + 1.6 * rnd(), [nits, nits * 0.97, nits * 0.92], 2, [-ux * back - uz * lat, vy, -uz * back + ux * lat], rnd() * life, life, 7, [ux * sp, uz * sp]);
      }
    }

    // ── the port's pads at the foot of the shore, 2.5 km down on the plain: ships grounded, a tanker venting its boil-off (the gas freezes
    // as it leaves, a cone of ice crystals flying straight out and falling, glittering on the Sun's side), a lander coming down, its blast
    // throwing the ice out flat in straight lines for kilometres ──
    {
      const pad = std('#4f4d4b', 0.9), hullM = std('#c9c8c6', 0.4, 0.75), y = PLAIN;
      PADS.forEach(([px, pz], k) => {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(120, 124, 3, 56), pad); put(d, px, y + 1.5, pz);
        for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; L(px + Math.cos(a) * 118, y + 3.5, pz + Math.sin(a) * 118, 1.2, k === 1 ? [0.3, 1, 0.5] : [1, 0.75, 0.4], 160); }
        for (const a of [0.6, 2.7, 4.8]) L(px + Math.cos(a) * 140, y + 34, pz + Math.sin(a) * 140, 2.2, sodium, 500);
      });
      const ship = (px, pz, r, h) => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), hullM); c.position.y = h / 2 + 6; g.add(c);
        const n = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.4, 24), hullM); n.position.y = h + 6 + r * 0.7; g.add(n);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), hullM); l.position.set(Math.cos(a) * (r + 3), 5, Math.sin(a) * (r + 3)); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(l); }
        put(g, px, y + 3, pz); L(px, y + h + r * 1.4 + 11, pz, 1, red, 1500, 1, 1.4, px * 0.001); return g; };
      ship(PADS[0][0], PADS[0][1], 9, 56); ship(PADS[2][0], PADS[2][1], 8, 44);
      const [tx, tz] = PADS[3]; ship(tx, tz, 15, 70); ship(tx + 34, tz - 10, 7, 30);
      // the vent: out of the tanker's side 40 m up, toward the east and up 25°; the crystals glitter, each in the Sun
      let s = 29; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, [vx, vz] = toSet(tx + 16, tz);
      for (let i = 0; i < 4500; i++) {
        const sp = 15 + 70 * rnd(), az = (rnd() - 0.5) * 0.45 + 0.25, el = 25 * deg + (rnd() - 0.5) * 0.4, life = 18 + 12 * rnd(), nits = sunNits(0.8) * (0.5 + 0.9 * rnd());
        lights.add(vx, y + 46, vz, 1.5 + 3 * rnd(), [nits, nits, nits * 0.97], 2, [Math.cos(az) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(az) * Math.cos(el) * sp], rnd() * life, life, 7);
      }
      // the lander: down from 620 m onto pad 2 between 3 s and 8.4 s, its engine a hard blue-white point, its blast's sheet of ice
      const [lx, lz] = PADS[1], ld = ship(lx, lz, 6, 16); S.lander = { g: ld, x: lx, z: lz, y0: y + 3, glow: lights.add(...(() => { const [a, b] = toSet(lx, lz); return [a, y + 600, b]; })(), 3, [9000, 10000, 12000]) };
      const [px, pz] = toSet(lx, lz);
      for (let i = 0; i < 3400; i++) {
        const sp = 40 + 260 * rnd() ** 1.5, az = rnd() * Math.PI * 2, el = (0.5 + 4.5 * rnd()) * deg, t0 = 6.6 + 1.8 * rnd(), nits = sunNits(0.8) * (0.5 + 0.7 * rnd());
        lights.add(px + Math.cos(az) * 20, y + 1, pz + Math.sin(az) * 20, 1.5 + 2.5 * rnd(), [nits, nits, nits * 0.96], 3, [Math.cos(az) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(az) * Math.cos(el) * sp], t0, 40, 7);
      }
      for (let i = 0; i < 5; i++) put(new THREE.Mesh(new THREE.BoxGeometry(60 + i * 12, 16, 40), std('#55534f', 0.85, 0.2)), PORT[0] - 900 + i * 90, y + 8, PORT[1] + 700 - i * 40);
    }

    // ── the gate: a ring 16 km across standing on the ice 40 km east, half built, under scaffolding, its work lights sodium-warm, red
    // beacons round it, the builders' camp at its foot ──
    {
      const arc = 1.55 * Math.PI, gap = (2 * Math.PI - arc) / 2, geo = new THREE.TorusGeometry(GATE_R, 420, 16, 360, arc);
      geo.rotateZ(Math.PI / 2 - (arc + gap)); geo.rotateY(Math.PI / 2);
      const ring = new THREE.Mesh(geo, std('#3d3b38', 0.55, 0.7)); put(ring, GATE[0], PLAIN + GATE_R + 420, GATE[1]);
      const v = [], cy = PLAIN + GATE_R + 420, [gx, gz] = toSet(...GATE), P = (a, r, off = 0) => [gx + off, cy + Math.sin(a) * r, gz + Math.cos(a) * r];
      // the truss across the gap, and frames round the built ring
      const a0 = Math.PI / 2 - gap, a1 = Math.PI / 2 + gap;
      for (let i = 0; i < 160; i++) { const a = a0 + (a1 - a0) * i / 160, b = a0 + (a1 - a0) * (i + 1) / 160; for (const o of [-260, 260]) for (const r of [GATE_R - 300, GATE_R + 300]) v.push(...P(a, r, o), ...P(b, r, o)); v.push(...P(a, GATE_R - 300, -260), ...P(b, GATE_R + 300, 260)); }
      for (let i = 0; i < 90; i++) { const a = a1 + (2 * Math.PI - 2 * gap) * i / 90; for (const o of [-320, 320]) v.push(...P(a, GATE_R - 330, o), ...P(a, GATE_R + 330, o)); v.push(...P(a, GATE_R + 330, -320), ...P(a, GATE_R + 330, 320)); }
      for (const a of [a0, a1]) { const top = P(a, GATE_R); for (const o of [-400, 400]) for (const w of [-400, 400]) v.push(gx + o, PLAIN, gz + Math.cos(a) * GATE_R + w, top[0] + o * 0.3, top[1], top[2] + w * 0.3); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const sm = new THREE.LineBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); sm.colorNode = vec3(0.9, 0.82, 0.7).mul(0.45);
      const scaff = new THREE.LineSegments(sg, sm); scaff.frustumCulled = false; root.add(scaff); scaff.userData.y0 = 0; S.statics.push(scaff); scaff.userData.cx = gx; scaff.userData.cz = gz;
      for (let i = 0; i < 900; i++) { const a = a1 + (2 * Math.PI - 2 * gap) * i / 900, o = i % 2 ? 300 : -300; const p = P(a, GATE_R + 300, o); lights.add(p[0], p[1], p[2], 5, sodium.map((c) => c * 260)); }
      for (let i = 0; i < 160; i++) { const a = a0 + (a1 - a0) * i / 160, p = P(a, GATE_R + (i % 2 ? 300 : -300), i % 3 ? 260 : -260); lights.add(p[0], p[1], p[2], 5, sodium.map((c) => c * 320)); }
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; if (Math.abs(((a - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < gap) continue; const p = P(a, GATE_R + 330); lights.add(p[0], p[1], p[2], 8, red.map((c) => c * 900), 1, [0, 0, 0], i * 0.13, 2.2); }
      let s = 41; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 1400; i++) { const a = rnd() * Math.PI * 2, r = 300 + 5000 * rnd() ** 1.6; L(GATE[0] + Math.cos(a) * r * 0.6, PLAIN + 3, GATE[1] + Math.sin(a) * r, 4, rnd() < 0.85 ? sodium : [0.85, 0.92, 1], 150 + 150 * rnd()); }
    }

    // ── inside the glass: motes adrift in Pod Row's light ──
    {
      let s = 53; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 700; i++) { const life = 8 + 8 * rnd(); lights.add((rnd() - 0.5) * 40, 0.5 + 14 * rnd(), -60 + 80 * rnd(), 0.03, [9, 7, 5], 2, [(rnd() - 0.5) * 0.3, (rnd() - 0.3) * 0.2, (rnd() - 0.5) * 0.3], rnd() * life, life, 1); }
    }

    const sp = lights.build(U); sp.renderOrder = 30; root.add(sp);
    // what the frame needs set while the fall is on: the world's own things hidden, no fog, a far camera, the plain's exposure
    const D = M.f.dv = { ready: true, released: false, hide: [], far: R.camera.far, near: R.camera.near, fog: [World.fogDensity, World.fogDensityTarget], ev: Light.ev, crossed: new Set(), glass: false, last: null, v: 0 };
    // (the world's group is shown again by every R.render, so what is in it is hidden one by one; and the place's light probe taken off)
    const holds = (o) => { let q = M.root; while (q) { if (q === o) return true; q = q.parent; } return false; };
    for (const g of [R.scene, R.world]) for (const o of g ? g.children : []) if (o !== R.world && !holds(o) && o.visible) { o.visible = false; D.hide.push(o); }
    D.env = R.scene.environment; R.scene.environment = null;
    R.camera.far = 5.2e5; World.fogDensity = World.fogDensityTarget = 0; if (R.bg) { D.bg = R.bg.clone(); R.bg.setRGB(0, 0, 0); } Light.ev = EV;
    D.flash = document.createElement('div'); D.flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;background:#000;opacity:1'; document.body.appendChild(D.flash);
    D.ro = document.createElement('div'); D.ro.style.cssText = 'position:fixed;left:34px;top:28px;z-index:41;font:13px/1.6 "Chivo Mono",ui-monospace,Menlo,monospace;color:#f2f1ec;letter-spacing:.06em;white-space:pre;opacity:0;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,.8)'; document.body.appendChild(D.ro);
    // the camera's way: through the keys' places on a curve, at the keys' times, the angles eased between them
    const ts = KEYS.map((k) => k[0]); S.path = new THREE.CatmullRomCurve3(KEYS.map(([, x, z, a]) => { const [sx, sz] = toSet(x, z); return new THREE.Vector3(sx, a, sz); }), false, 'centripetal');
    S.u = mono(ts, KEYS.map((_, i) => i / (KEYS.length - 1))); S.bear = mono(ts, KEYS.map((k) => k[4])); S.pitch = mono(ts, KEYS.map((k) => k[5])); S.fov = mono(ts, KEYS.map((k) => k[6]));
    S.toSet = toSet; S.HEART = HEART;
    if (typeof IntroSound !== 'undefined') { IntroSound.start(); const T = IntroSound.title && IntroSound.title(); if (T) T.duck(false); }
    return D;
  },

  // the camera at time t of the fall (the set's frame), for the frame and for stills
  at(t) {
    const S = this.S, p = S.path.getPoint(Math.min(1, Math.max(0, S.u(t)))), b = S.bear(t) * deg, pt = S.pitch(t) * deg;
    const dir = new window.THREE.Vector3(Math.sin(b) * Math.cos(pt), Math.sin(pt), -Math.cos(b) * Math.cos(pt));
    return { pos: p, dir, fov: S.fov(t) };
  },

  tick(M, t, dt) {
    const S = this.S, D = M.f.dv, THREE = window.THREE; if (!S || !D) return; dt = dt || 1 / 60; const O = M.O, U = S.U;
    if (!D.released) { D.released = true; if (typeof Title !== 'undefined' && Title.release) Title.release(); }
    D.flash.style.opacity = D.glassT != null ? String(Math.max(0, 0.35 - (t - D.glassT) * 1.4)) : String(Math.max(0, 1 - t / 0.6));
    const { pos, dir, fov } = this.at(t), alt = pos.y;
    // the frame's uniforms: the camera in the set's frame, the ground's mesh round it, a pixel's angle, the clock
    U.time.value = t; U.cam.value.copy(pos); S.ground.position.set(pos.x, 0, pos.z); U.center.value.set(pos.x, pos.z);
    for (const v of S.veils) v.mesh.position.set(pos.x, 0, pos.z);
    U.pxK.value = (2 * Math.tan((fov * deg) / 2)) / Math.max(1, R.h || innerHeight);
    for (const o of [S.shell, S.stars, S.skySprites]) o.position.copy(pos);
    // the curve: everything not bent in its shader drops by d²/2R from where the camera is
    for (const o of S.statics) { const cx = o.userData.cx ?? o.position.x, cz = o.userData.cz ?? o.position.z, d2 = (cx - pos.x) ** 2 + (cz - pos.z) ** 2; o.position.y = o.userData.y0 - d2 / (2 * PR); }
    S.hor.value = -Math.acos(PR / (PR + Math.max(1, alt - Math.min(0, BASE(pos.x + Plan.TOWN.pod[0], pos.z + Plan.TOWN.pod[1])))));
    U.haze.value = 1; R.scene.environment = null; Light.probeDue = false; Light.probeAgain = 0; // (no place's light probe on the fall: it would light the town with the place's room)
    // the crawler on its road, the lander coming down
    { const C = S.crawler, k = C.sp * t, x = C.x0 + C.ux * k, z = C.z0 + C.uz * k, [sx, sz] = S.toSet(x, z), y = BASE(x, z); C.body.position.x = sx; C.body.position.z = sz; C.body.userData.y0 = y;
      S.lights.move(C.lamps[0], sx + C.ux * 18 + C.uz * 5, y + 8, sz + C.uz * 18 - C.ux * 5); S.lights.move(C.lamps[1], sx + C.ux * 18 - C.uz * 5, y + 8, sz + C.uz * 18 + C.ux * 5); S.lights.move(C.lamps[2], sx, y + 16, sz); }
    { const Ld = S.lander, u = Math.min(1, Math.max(0, (t - 3) / 5.4)), h = 620 * (1 - u) ** 2.2, [sx, sz] = S.toSet(Ld.x, Ld.z); Ld.g.userData.y0 = Ld.y0 + h; S.lights.move(Ld.glow, sx, Ld.y0 + h - 2, sz); S.lights.glow(Ld.glow, u < 1 ? 1 : 0); }
    // the haze's layers: each one crossed a blue veil past the lens, and a breath in the score
    for (const h of LAYERS) if (alt < h && !D.crossed.has(h)) { D.crossed.add(h); if (typeof IntroSound !== 'undefined') IntroSound.burst(); }
    // through the glass: a ring of light runs out across the panes from where the fall went through
    { const mx = pos.x + Plan.TOWN.pod[0], mz = pos.z + Plan.TOWN.pod[1], r = Math.hypot(mx, mz);
      if (!D.glass && r < Plan.TOWN.R && alt < Plan.domeY(r)) { D.glass = true; D.glassT = t; S.ring = [O.x + pos.x, O.z + pos.z]; if (typeof IntroSound !== 'undefined') IntroSound.glass(); if (Cam.addTrauma) Cam.addTrauma(0.3); }
      if (D.glass) { const k = t - D.glassT; U.ring.value.set(S.ring[0], S.ring[1], 4 + 260 * k, Math.max(0, 1 - k * 0.8)); } }
    // the speed, for the readouts and the score
    const w = pos.clone().add(new THREE.Vector3(O.x, O.y, O.z)), v = D.last ? w.distanceTo(D.last) / dt : 0; D.last = w; D.v += (v - D.v) * Math.min(1, dt * 6);
    const rel = Math.min(1, D.v / Math.max(30, alt * 0.9)); if (typeof IntroSound !== 'undefined') IntroSound.dive(t, alt, rel, 0, t > 12.9);
    // the camera: near and far for the height (the ground 400 km out, the street's pods a metre off)
    R.camera.near = Math.max(0.1, Math.min(60, alt * 0.004)); R.camera.far = 5.2e5; R.camera.updateProjectionMatrix();
    const look = w.clone().addScaledVector(dir, Math.max(60, alt * 1.2));
    Cam.cine = { menu: true, k: 60, pos: w, look, fovAdd: fov - (Cam.fovBase || 58), roll: 0 };
    // the readouts (the title's code): the year rolling back as we fall, the height, the speed; then the date and the place
    { const yr = 7755.42 - 19.72 * Math.min(1, t / 11.5), km = alt / 1000; D.ro.textContent = t < 12.2 ? `t   = ${yr.toFixed(4)} y\nalt = ${km >= 10 ? km.toFixed(1) : km.toFixed(2)} km\nv   = ${(D.v / 1000).toFixed(2)} km/s` : '7735-09-14 02:40:12\nTOMBAUGH · POD ROW';
      D.ro.style.opacity = String(Math.min(1, Math.max(0, (t - 2.8) / 0.7)) * (t < 13.5 ? 0.85 : Math.max(0, 0.85 - (t - 13.5)))); }
  },

  end(M) {
    const D = M.f && M.f.dv; if (!D || D.ended) return; D.ended = true; if (typeof IntroSound !== 'undefined') IntroSound.land();
    for (const e of [D.flash, D.ro]) e.remove(); R.camera.far = D.far; R.camera.near = D.near; R.camera.updateProjectionMatrix();
    [World.fogDensity, World.fogDensityTarget] = D.fog; if (D.bg && R.bg) R.bg.copy(D.bg); for (const o of D.hide) o.visible = true; D.hide = []; Light.ev = D.ev; if (D.env) R.scene.environment = D.env;
  },
  leave(M) { this.end(M); const S = this.S; if (S && S.root.parent) S.root.parent.remove(S.root); this.S = null; },
};
