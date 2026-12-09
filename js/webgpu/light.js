// The lighting system (2026-11-21): a place lit by what is in it, in real units, so it can be checked against the real thing.
// A place declares its light the way it always has (js/town.js: a lamp, a pool where a lamp's light lands, a spot's cone, a glow, a
// sign, a palette of surfaces); this makes each of those physical: lamps and spots are lights in candela, tubes and signs are
// surfaces that give off light in nits (cd/m²), and every other surface is a material with a real roughness and metalness. The camera
// has an exposure value (EV100), as a photographer's does: a surface of 1.2 x 2^EV nits is the brightest that still reads as white.
// Every place goes through here; a place's own numbers (how bright its fixtures are, its exposure, what its floor is) are in ENV.
// (the user, 2026-11-21: "recreate the Pluto environment and feel as close as possible to reality and science". Outdoors comes next:
// Pluto's sun at its real brightness, a black sky, Charon; the club, indoors, is the first test.)

const SURFACE = { // roughness, metalness: what the palette's surfaces are made of
  // (nothing glossier than 0.15: a near-mirror under a spot made a highlight past what a half-float holds, and its bloom spread it as black)
  stone: [0.8, 0], pave: [0.55, 0], cream: [0.7, 0], dark: [0.5, 0], ice: [0.15, 0], pane: [0.15, 0], glass: [0.15, 0],
  metal: [0.36, 0.85], copper: [0.32, 1], leaf: [0.75, 0],
};
const GLOW = { amber: 1, dim: 0.3, blue: 1, rose: 1, white: 1.3, red: 1 }; // the palette's emitters, as a share of a lit tube
// (what the camera sees of a lit tube or strip and a backlit sign, cd/m²: real ones are brighter, but a camera set for the room
// clips them, and a tube that reads as its colour is what a photograph of a club shows; the tone curve keeps that colour, boot.js)
const TUBE_NITS = 14, SIGN_NITS = 20;
// What a light is made of decides its colour. Neon gas, a tube's phosphors and LEDs give nearly pure colour; the old renderer's palette
// is pastel, a surface's tint. (The user, 2026-11-21, of the first WebGPU club: "the colors of lights are weirdly light, they aren't
// proper neon, like the Cyberpunk2077 radiance/color isn't there".) So each emitter in the palette has its tube's colour, and any other
// light is taken to its pure hue (pinks to neon pink, cyans to neon cyan), unless it is a white or warm lamp, pale by nature.
// The club's two colours and its white are the look's (show.js LOOKS: 'rose' and 'blue' are the plan's names for them); amber is a lamp's.
const NEON = { rose: '#ff1a8c', blue: '#00d5ff', amber: '#ff7a14', dim: '#ffc890', red: '#ff2414', white: '#ffd8b0' };
const _hsl = {}, _rgb = {};
function emitter(color) {
  const THREE = window.THREE, c = new THREE.Color(color), S = THREE.SRGBColorSpace;
  c.getHSL(_hsl, S); c.getRGB(_rgb, S);
  const h = _hsl.h * 360, chroma = Math.max(_rgb.r, _rgb.g, _rgb.b) - Math.min(_rgb.r, _rgb.g, _rgb.b);
  if (chroma < 0.2 || (h >= 18 && h <= 65)) return c; // a white or a warm lamp
  return c.setHSL(_hsl.h, 1, Math.min(0.5, _hsl.l), S); // (its own hue, as pure as a tube gives it)
}
// a colour with a brightness of one (photometric: the eye's weighting of red, green and blue), so a light of so many candela or a tube
// of so many nits is that bright whatever its colour; a pure pink otherwise came out at a quarter of a white of the same number
const unit = (c) => c.multiplyScalar(1 / Math.max(0.05, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b));
const tube = (TA, key) => unit(emitter(NEON[key] || TA.colors[key]));
const lightColor = (c) => unit(emitter(c));
import { Air } from './air.js';
import { Show, look } from './show.js';
import { Surface } from './surface.js';
// the club slice (?slice=club, CLAUDE.md's current focus): its room's own light (sliceRig), never the other modes'
const SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
const CASTER = 11; // (the slice's spots' shadow layer: Air's haze is 10)
const STRIP_LIGHTS = 96, STRIP_FADE = 48; // the strips' real lights, at most (Light.strips), and over how many of the farthest they fade
// the k-th smallest of a[lo..hi] (k counted from 0), a's order changed: Hoare's select, no allocation
function nth(a, k, lo, hi) {
  while (hi > lo) {
    const x = a[(lo + hi) >> 1]; let i = lo, j = hi;
    while (i <= j) { while (a[i] < x) i++; while (a[j] > x) j--; if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; } }
    if (k <= j) hi = j; else if (k >= i) lo = i; else return a[k];
  }
  return a[k];
}

export const Light = {
  ENV: {
    // spotLux: lux where a fixture's beam lands; washLux: lux under a coloured wash; glowLux: lux at a glow's reach; signLux: a sign's
    // light per square metre of sign, in candela; ambient: the light that bounces about a room, in lux (until real bounce light); fill: an
    // outdoor place's own colours for it, from above and from below (the yard's: the sun scattered back off the dome's glass and its cable
    // net, cool, and the concrete's bounce, warm; at 1.4 lux in the old town's purple its shadows were holes, the user, 2026-11-23: "the
    // lighting is mostly shadows, it's just a sad look")
    // stripCd: a lit strip's light per metre of strip, in candela; haze: how much of the camera's white the distance fog glows at;
    // air: how thick the place's haze is (0: clear air; a club's haze machine, about 0.08), airH: how high it fills; airGlow: how much
    // of the room's average light the haze shows everywhere (the rest of its light is where beams pass)
    default: { indoor: false, ev: 1.5, ambient: 0.3, spotLux: 60, washLux: 4, glowLux: 6, signLux: 1.5, stripCd: 4, haze: 0.08, air: 0, airGlow: 0.12, shadows: 4, probe: [0, 2.5, 0], probeK: 1, surface: {} },
    club: { indoor: true, ev: 2.3, figInk: 1, ambient: 0.5, spotLux: 170, washLux: 2, glowLux: 8, signLux: 2, stripCd: 2, haze: 0.02, air: 0.075, airGlow: 0.045, airH: 14, shadows: 6, probe: [0, 2.2, -3], probeK: 0.45, surface: { pave: [0.22, 0], stone: [0.3, 0] } },
    // Pluto's daylight under the town's glass (the design, call 2: the wedding night falls in Pluto's day): a black sky, the Sun a
    // dazzling point low in the south-west, about 80 lux at Pluto's distance, ~55 through the domes' vacuum-gap glazing; faint, sharp
    // shadows. sun: [lux, its bearing in the place's frame (x, z toward it), its elevation in degrees]. The places' frames differ (the
    // chapel faces south down +z, the Long Streets run south down -z), so the bearing is each place's own. No air glow outside: too thin
    chapel: { indoor: false, ev: 3.8, ambient: 5, fill: ['#8f9db6', '#7d7062'], spotLux: 30, washLux: 4, glowLux: 7, signLux: 1.5, stripCd: 4, haze: 0.01, shadows: 4, probe: [0, 2.5, -4], probeK: 0.6, detail: true, surface: { pave: [0.9, 0], stone: [0.92, 0], cream: [0.85, 0] }, sun: [55, [-0.7, 0.7], 14], stars: true },
    // the Riggers' Yard at the dome's north foot (js/plans/yard.js): the same Pluto daylight through the glass, the Sun low in the south-west
    yard: { indoor: false, ev: 4.9, ambient: 6, fill: ['#9aa6b4', '#8a847a'], spotLux: 150, washLux: 6, glowLux: 9, signLux: 2, stripCd: 5, haze: 0.03, air: 0.02, airGlow: 0.08, airH: 40, shadows: 6, probe: [0, 4, 0], probeK: 0.9, detail: true, surface: { pave: [0.8, 0], stone: [0.85, 0], cream: [0.8, 0], concrete: [0.85, 0], plate: [0.7, 0.05], yellow: [0.5, 0.1], teal: [0.5, 0.1], hazard: [0.6, 0.05], bands: [0.55, 0.1] }, sun: [90, [-0.85, -0.5], 10], stars: true }, // (more floodlight, a breath of haze to carry it, surfaces with material: the user, 2026-11-23, "the lighting is mostly shadows, it's just a sad look"). The Sun where it is: Pluto's north in its long summer (the subsolar point near 57° N in 2026), Tombaugh near 25° N, the end of a Pluto afternoon (the wedding night): 10° up in the north-west, 90 lux (1/1200 of Earth's), 16 on the ground. The camera is exposed for the floodlit work areas (100-160 lux), so the lamps' pools read as the light and the Sun's as the dusk round them (at 35° up its 52 lux made the yard a white car park, 2026-11-23): the user, 2026-11-23, "we aim for realism ... wherever the natural sunlight is low, place ... a street lamp or floodlight"
    approach: { indoor: false, ev: 3.6, ambient: 11, fill: ['#8a97b0', '#7d6a5c'], spotLux: 60, washLux: 4, glowLux: 7, signLux: 1.5, stripCd: 4, haze: 0.01, shadows: 4, probe: [0, 2.5, 200], probeK: 0.5, detail: true, surface: { pave: [0.9, 0], stone: [0.92, 0], cream: [0.85, 0] }, sun: [55, [0.7, -0.7], 14], stars: true },
  },
  ev: 2, env: null, lights: [], HAZE_LAYER: Air.LAYER,
  // what reads as white to the camera (1.2 x 2^EV nits), for materials that give off light in the camera's terms (figure.js)
  whiteNode() { return this.white || (this.white = window.TSL.uniform(1.2 * 2 ** this.ev)); },
  // how much a place holds its figures to the ink's law (js/cast.js: near-black shapes, colour only in small lights): 0 lit as they are,
  // 1 the light on their bodies rolled off to a thirtieth of white, their rims and glows whole (figure.js). The club's 1: under its spots its
  // people came out as pale shop dummies, where the old renderer's are black shapes with a rim (the user, 2026-11-23)
  inkNode() { return this.ink || (this.ink = window.TSL.uniform(0)); },
  // the place's light probe, one target for the life of the game, so a material can point at it before the first place is lit
  envTexture() {
    const THREE = window.THREE;
    if (!this.cubeRT) { this.cubeRT = new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cube = new THREE.CubeCamera(0.1, 150, this.cubeRT); }
    return this.cubeRT.texture;
  },

  place(TA, L, W) {
    const THREE = window.THREE, G = TA.G, env = this.env = { ...this.ENV.default, ...(this.ENV[L.id] || {}) };
    this.ev = env.ev; this.inkNode().value = env.figInk || 0; this.lights = []; this.shadowed = []; this.stripSegs = null; this.turn = 0; this.probeDue = true; if (R.scene) R.scene.environment = null;
    const lk = this.look = look(); NEON.rose = lk.A; NEON.blue = lk.B; NEON.white = lk.W; this.k = -1; this.heads = [];
    // surfaces
    const swap = new Map();
    for (const [key, old] of Object.entries(TA.palette)) { const m = this.material(key, old, TA, env); swap.set(old, m); if (m) { m.userData.from = old; TA.mats.push(m); } } // (from: the palette's material it stands for)
    G.traverse((o) => {
      if (!o.isInstancedMesh || !swap.has(o.material)) return;
      const m = swap.get(o.material); if (!m) { o.visible = false; return; }
      o.material = m; const solid = !m.userData.glow && !m.transparent; o.castShadow = solid; o.receiveShadow = solid;
    });
    // the old stand-ins for light (the painted pools above, TownHaze's sprites and cones): real light lands there now
    for (const m of TownHaze.meshes || []) m.visible = false;
    // a fixture with a beam: a spot from the fixture straight down, as wide as its cone
    const used = new Set(); let shadows = 0;
    // (a moving head, the rig's: show.js moves it; two of them, the middle two of the first row, keep shadows, redrawn every frame)
    const heads = TownHaze.list.filter((h) => h.head), shadowHeads = new Set(heads.filter((h) => h.z === Math.min(...heads.map((q) => q.z))).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, 2));
    for (const h of TownHaze.list) {
      if (h.k === 1) { this.sign(h, env, G); continue; }
      const s = new THREE.SpotLight(lightColor(h.color), env.spotLux * h.h * h.h, h.h * 2.6, Math.min(1.2, Math.atan2(h.r, h.h) * (h.head ? 0.8 : 1.15)), 0.5, 2);
      s.position.set(h.x, h.y, h.z); s.target.position.set(h.x, h.y - h.h, h.z);
      if (h.head ? shadowHeads.has(h) : shadows++ < env.shadows) { s.castShadow = true; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true; this.shadowed.push(s); s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.camera.near = 0.3; s.shadow.camera.far = h.h * 2.6; }
      G.add(s, s.target); this.lights.push({ light: s, parent: h.parent, head: !!h.head });
      if (h.head) this.heads.push({ light: s, x: h.x, y: h.y, z: h.z, fy: h.y - h.h, base: s.intensity });
      if (h.light) used.add(h.light);
    }
    // a pool without a beam is a coloured wash from up in the rig; a glow is a small source (a table lamp, the mirror ball, a desk)
    // an LED wall's light, the show's (it follows the wall's picture): three lights before it
    const screens = [];
    for (const rec of TA.lights) {
      if (used.has(rec)) continue;
      // a lamp of its own strength (a floodlight mast's head, a light tower): cd, its intensity in candela; r, how far it reaches
      if (rec.cd) { const p = new THREE.PointLight(lightColor(rec.color), rec.cd, rec.r, 2); p.position.set(rec.x, rec.y, rec.z); G.add(p); this.lights.push({ light: p, parent: rec.parent }); continue; }
      if (rec.screen) { const p = new THREE.PointLight(lightColor(lk.A), env.glowLux * 40, rec.r, 2); p.position.set(rec.x, rec.y, rec.z); G.add(p); const e = { light: p, parent: rec.parent, screen: true, base: p.intensity }; this.lights.push(e); screens.push(e); continue; }
      const wash = !!(rec.parent && rec.parent.mat === 'pool'), up = wash ? 5 : rec.r * 0.6;
      const p = new THREE.PointLight(lightColor(rec.named ? NEON[rec.named] || rec.color : rec.color), (wash ? env.washLux : env.glowLux) * up * up, wash ? rec.r * 1.6 : rec.r * 1.4, 2);
      p.position.set(rec.x, wash ? rec.y + 3 : rec.y, rec.z);
      G.add(p); this.lights.push({ light: p, parent: rec.parent, tag: rec.tag, tagI: rec.tagI }); // (tag: what the light is, a plan's name for it: the slice's budget and its breathing, js/plans/club.js)
    }
    Show.place(this.heads, L, screens);
    const slice = SLICE && L.id === 'club'; this.slice = null;
    if (slice) this.sliceRig(env, G); else this.strips(TA, env, G); // (the slice's lit strips are their own glow: a light every 2.5 m of them was its frame's cost and read as rows of lamps on the floor)
    this.haze(L, env, G);
    this.sky(env, G);
    // the room's own light: an indoor place has no sky, no moon; what bounces about it is a little even light in the look's colour (a
    // club's darks are coloured, never a neutral black), until real bounce light
    for (const it of Lit.items) {
      if (!(it.o.isHemisphereLight || it.o.isDirectionalLight) || !R.scene) continue;
      if (it.wgpuBase === undefined) { it.wgpuBase = it.base; if (it.o.isHemisphereLight) it.wgpuCols = [it.o.color.clone(), it.o.groundColor.clone()]; }
      it.base = it.o.isHemisphereLight ? env.ambient : env.indoor || env.sun ? 0 : it.wgpuBase; // (a place with a real sun has no other)
      if (it.o.isHemisphereLight) { if (env.indoor) { it.o.color.copy(unit(new THREE.Color(lk.fill[0]))); it.o.groundColor.copy(unit(new THREE.Color(lk.fill[1]))).multiplyScalar(0.35); } else if (env.fill) { it.o.color.set(env.fill[0]); it.o.groundColor.set(env.fill[1]); } else { it.o.color.copy(it.wgpuCols[0]); it.o.groundColor.copy(it.wgpuCols[1]); } }
    }
    for (const e of this.lights) e.base = e.light.intensity;
    Lit.k = -1; Lit.apply(typeof FX !== 'undefined' ? FX.lit : 1);
  },

  // a lit strip (a neon tube, an LED edge: the palette's emitters) lights what it is mounted on: a light every 2.5 m or so along it, a
  // little off the surface it lights (the side away from what holds it), as many as a strip is long
  // (on a budget, 2026-12-09: the yard's strips made 2,048 lights, past the 1,024 the clustered lighting holds (boot.js), so half of them,
  // whichever came last, lit nothing. A place with more than STRIP_LIGHTS of them keeps each as a point it knows, and that many real
  // lights, made with the place and never more or fewer (a changed count remakes shaders), go each frame to the ones nearest the
  // player (stripFrame). The strips themselves glow as before: their material and the bloom)
  strips(TA, env, G) {
    const THREE = window.THREE, segs = [];
    for (const n of TownStructure.nodes) {
      if (GLOW[n.mat] === undefined || n.shape !== 'box' || n.latent) continue;
      const len = Math.max(n.w, n.h, n.d); if (len < 0.8) continue;
      const along = n.w === len ? [1, 0, 0] : n.h === len ? [0, 1, 0] : [0, 0, 1];
      const p = n.supports && n.supports[0], off = [0, 0, 0];
      // (a strip set into a floor or a deck's top lights nothing here: a row of point lights over a glossy floor reads as a row of lamps.
      // Its glow on the floor is the reflection of the strip itself, and real bounce light, when it comes)
      if (n.face) { if (n.face[1] > 0.5) continue; off[0] = n.face[0] * 0.5; off[1] = n.face[1] * 0.5; off[2] = n.face[2] * 0.5; } // (a strip that says which way it faces: js/plan.js)
      else if (p) { const dims = [p.w, p.h, p.d], k = dims.indexOf(Math.min(...dims)), d = [n.x - p.x, n.y - p.y, n.z - p.z][k]; if (k === 1) continue; off[k] = (d >= 0 ? 1 : -1) * 0.5; }
      const seg = Math.max(1, Math.round(len / 2.5)), step = len / seg, color = tube(TA, n.mat);
      for (let i = 0; i < seg; i++) {
        const t = -len / 2 + step * (i + 0.5);
        segs.push({ x: n.x + along[0] * t + off[0], y: n.y + along[1] * t + off[1], z: n.z + along[2] * t + off[2], color, cd: env.stripCd * step * GLOW[n.mat], parent: n });
      }
    }
    if (segs.length <= STRIP_LIGHTS) { // (few enough: each its own light, as they always were)
      for (const s of segs) { const l = new THREE.PointLight(s.color, s.cd, 5, 2); l.position.set(s.x, s.y, s.z); G.add(l); this.lights.push({ light: l, parent: s.parent }); }
      return;
    }
    const pool = [];
    for (let i = 0; i < STRIP_LIGHTS; i++) { const l = new THREE.PointLight(0xffffff, 0, 5, 2); l.position.set(0, -1e4, 0); G.add(l); pool.push(l); this.lights.push({ light: l, head: true }); } // (head: its strength is stripFrame's, never the room's k loop)
    this.stripSegs = { segs, pool, d2: new Float32Array(segs.length), sel: new Float32Array(segs.length) };
  },

  // the strip lights each frame: the STRIP_LIGHTS points nearest the player lit, faded out over the last STRIP_FADE of them by how far
  // they are, so a point comes and goes as smoothly as she moves (the nth-nearest distance moves smoothly with her), never popping
  stripFrame(k) {
    const S = this.stripSegs; if (!S) return;
    const { segs, pool, d2, sel } = S, n = pool.length, P = typeof Player !== 'undefined' ? Player : null;
    const px = P ? P.x : 0, py = P ? P.y || 0 : 0, pz = P ? P.z : 0;
    for (let i = 0; i < segs.length; i++) { const s = segs[i], dx = s.x - px, dy = s.y - py, dz = s.z - pz; d2[i] = dx * dx + dy * dy + dz * dz; }
    sel.set(d2);
    // (far2 as the squared distance itself, never sqrt then squared: rounded up, it let the next point in, at nothing, in a slot a lit one needed)
    const far2 = nth(sel, n, 0, sel.length - 1), far = Math.sqrt(far2), near = Math.min(Math.sqrt(nth(sel, n - STRIP_FADE, 0, n - 1)), far - 0.5), near2 = Math.max(0, near) ** 2;
    let j = 0;
    for (let i = 0; i < segs.length && j < n; i++) {
      const d = d2[i]; if (d >= far2) continue;
      const s = segs[i]; if (s.parent.alive === false) continue;
      let w = 1; if (d > near2) { w = (far - Math.sqrt(d)) / (far - near); w = w * w * (3 - 2 * w); }
      const l = pool[j++]; l.position.set(s.x, s.y, s.z); l.color.copy(s.color); l.intensity = s.cd * w * k;
    }
    for (; j < n; j++) { pool[j].intensity = 0; pool[j].position.set(0, -1e4, 0); }
  },
  roomK() { return Math.max(0, typeof Lit !== 'undefined' ? Lit.k : 1) * (!this.slice && typeof Club !== 'undefined' && Club.dark ? 0.05 : 1); },

  // The club slice's own light (Track 6A, 2026-11-30, against dev/targets/club_fight_wide.jpg): the room's base a cool dark slate from above
  // and a warm near-black from below (a hemisphere: the dome's ribs, the booths, the speakers, the cloth and the people read as dark forms,
  // never cut-outs), against which the warm practicals pool; the rig's moving heads as real spots, the first two casting shadows (1024², redrawn
  // in turn, one every other frame), swept on the music by js/clublights.js; two wells of light for the floor under a blow or a parry
  // (ClubLights.contact), dark until one lands. All made here, with the place, so no light is added later (a new light remakes every lit
  // material's shader). this.slice: { spots, wells, hemi }; the frame below breathes the lamps with Light.sliceBeat.
  // (The shadows draw only what moves: the room as built is kept off the caster layer, CASTER, so a spot's shadow pass is the fighters,
  // the Taken and what breaks off the room, not the whole room's draws again: three full passes a frame cost the frame 4 ms of CPU.)
  sliceRig(env, G) {
    const THREE = window.THREE, S = this.slice = { spots: [], wells: [], hemi: null };
    const hemi = new THREE.HemisphereLight(unit(new THREE.Color('#7d8fb0')), unit(new THREE.Color('#3a2414')).multiplyScalar(0.5), env.fillLux || 5);
    G.add(hemi); this.lights.push({ light: hemi, slice: 'fill' }); S.hemi = hemi;
    const heads = [[-50, 10.2], [70, 10.2], [190, 10.2]]; // (azimuth°, hung from the middle ring's frame)
    for (const [deg, y] of heads) {
      const a = deg * Math.PI / 180, x = Math.sin(a) * 9.6, z = -Math.cos(a) * 9.6, s = new THREE.SpotLight(lightColor('#ffc27a'), env.beamCd || 1100, 30, 0.16, 0.6, 2);
      s.position.set(x, y, z); s.target.position.set(x * 0.3, -0.45, z * 0.3);
      if (S.spots.length < 2) { s.castShadow = true; s.shadow.camera.layers.set(CASTER); s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.03; s.shadow.camera.near = 1; s.shadow.camera.far = 30; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true; }
      G.add(s, s.target); const e = { light: s, slice: 'beam', head: true, x, y, z }; this.lights.push(e); S.spots.push(e);
    }
    for (let i = 0; i < 2; i++) { const p = new THREE.PointLight(lightColor('#fff0dc'), 0, 9.5, 2); p.position.set(0, -10, 0); G.add(p); const e = { light: p, slice: 'well', head: true }; this.lights.push(e); S.wells.push(e); }
    G.traverse((o) => { if (o.isMesh) o.userData.roomStatic = true; }); // (the room as built: never on the caster layer)
  },

  // The place's haze: a box of air the size of the place, raymarched (three's volume material): at each step it gathers the light the spots
  // put there (their beams, with the shadows of what stands in them) and the room's glow, the average of every other light at the room's
  // middle, so the air carries the room's colour as a club's haze does. Thickness from ENV.air; drawn by its own pass (boot.js).
  haze(L, env, G) {
    const THREE = window.THREE;
    if (!env.air) return;
    const at = new THREE.Vector3(...env.probe), glow = new THREE.Vector3(), c = new THREE.Vector3();
    for (const e of this.lights) {
      const l = e.light; if (!l.isPointLight) continue;
      const d2 = Math.max(1, l.position.distanceToSquared(at)); if (l.distance && d2 > l.distance * l.distance) continue;
      glow.add(c.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity / d2));
    }
    for (const s of this.stripSegs ? this.stripSegs.segs : []) { const d2 = Math.max(1, at.distanceToSquared(s)); if (d2 < 25) glow.add(c.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.cd / d2)); } // (the strips' every point, lit or not at the moment)
    const beams = this.lights.filter((e) => e.light.isSpotLight).map((e) => e.light); // (the beams: the spots)
    const [w, d] = L.size, a = Air.box(G, { size: [w, env.airH, d], density: env.air, glow: glow.multiplyScalar(env.airGlow).toArray(), lights: beams, height: env.airFloor }); // (js/webgpu/air.js; airFloor: the air thin below its first height, whole above its second)
    this.air = a && { density: a.density, air: a.glow, box: a.mesh };
  },

  // A place under Pluto's sky: the Sun as a directional light in lux, its shadow a box that follows the player (Light.frame), and the
  // sky itself: black, thick with stars (no air to wash them out), the Sun a small white point, far past the fog
  sky(env, G) {
    const THREE = window.THREE; this.sun = null; this.stars = null; if (!env.sun || /[?&]sky=0/.test(location.search)) return; // (?sky=0: none, to compare)
    const [lux, [bx, bz], el] = env.sun, e = el * Math.PI / 180, h = Math.hypot(bx, bz) || 1, d = new THREE.Vector3(bx / h * Math.cos(e), Math.sin(e), bz / h * Math.cos(e));
    const s = new THREE.DirectionalLight(lightColor('#fff4e8'), lux); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0003; s.shadow.normalBias = 0.03;
    const c = s.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 400; G.add(s, s.target);
    // (the shadow camera's own right and up, as its lookAt makes them, and a shadow texel's size: the box moves in whole texels, Light.frame)
    const right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = new THREE.Vector3().crossVectors(d, right);
    this.sun = { light: s, dir: d, right, up, texel: (c.right - c.left) / s.shadow.mapSize.x };
    this.lights.push({ light: s }); s.userData.sun = true;
    if (env.stars) {
      // (a star's brightness in the camera's whites, as this PointsMaterial takes it (boot.js): 0.3 to 0.8, under the bloom's threshold. A star
      // is one pixel: over the threshold, its halo came and went as the camera turned, a sky of blinking lamps. They were given nits, which this
      // material scales by white again: every one of them clipped, some at 17 times white)
      const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); const rnd = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < n; i++) { const u = rnd(i, 1) * 2 - 1, a = rnd(i, 2) * TAU, r = Math.sqrt(1 - u * u), y = Math.abs(u) * 0.98 + 0.02, b = 0.3 + 0.5 * Math.min(1, 2.5 * rnd(i, 3) ** 3); pos.set([Math.cos(a) * r * 900, y * 900, Math.sin(a) * r * 900], i * 3); const w = rnd(i, 4); col.set([b * (0.85 + 0.15 * w), b * 0.92, b * (1.1 - 0.2 * w)], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false });
      const st = new THREE.Points(g, m); st.frustumCulled = false; st.renderOrder = -2; G.add(st); this.stars = st;
      // the Sun: a point, not a disc (at Pluto it is 1/40 the width it is from Earth, a star too bright to look at): just over white,
      // so it reads as the brightest thing in the sky without its glow flooding the frame (a disc far past white did)
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
      const sm = new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, fog: false, depthWrite: false }); sm.color.set('#fff6ea').multiplyScalar(1.2 * 2 ** env.ev * 1.15);
      const sp = new THREE.Points(sg, sm); sp.position.copy(d).multiplyScalar(880); sp.frustumCulled = false; sp.visible = !/[?&]sun=0/.test(location.search); G.add(sp); this.sunDisc = sp; // (?sun=0: no disc, to compare)
    }
  },

  // a backlit sign lights what is in front of it
  sign(h, env, G) {
    const THREE = window.THREE, n = [Math.sin(h.yaw || 0), Math.cos(h.yaw || 0)];
    const p = new THREE.PointLight(lightColor(h.color), env.signLux * h.w * h.h, Math.max(6, h.w * 1.4), 2);
    p.position.set(h.x + n[0] * 1.2, h.y, h.z + n[1] * 1.2); G.add(p); this.lights.push({ light: p, parent: h.parent });
  },

  material(key, old, TA, env) {
    const THREE = window.THREE, { texture, attribute, uv, frontFacing, vec2, select, saturation } = window.TSL;
    if (key === 'pool') return null; // the painted pools of light: real light lands there now
    if (key === 'vglass') return new THREE.MeshStandardNodeMaterial({ color: TA.colors[key], roughness: 0.06, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }); // (the domes' and vaults' vacuum-gap glazing: the sky through it, the place's lights in it)
    if (key === 'lumen') return Show.floorMaterial(this.look); // a dance floor's glass, lit from below by the show
    if (key === 'screen') return Show.screenMaterial(this.look); // an LED wall: the show's picture
    if (key.startsWith('sign')) { // a sign: its canvas, lit from behind; a sheet of signs reads its own cell (signRect), either face
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const u = uv(), face = select(frontFacing, u, vec2(u.x.oneMinus(), u.y));
      const at = key.startsWith('signSheet') ? (() => { const r = attribute('signRect', 'vec4'); return r.xy.add(face.mul(r.zw)); })() : face;
      const t = texture(old.map, at); m.colorNode = saturation(t.rgb, 1.7).mul(SIGN_NITS); // (its paint as a lit tube's colour) m.opacityNode = t.a; m.fog = old.fog !== false; m.userData.glow = true;
      return m;
    }
    if (GLOW[key] !== undefined) { const m = new THREE.MeshBasicNodeMaterial({ color: tube(TA, key).multiplyScalar(TUBE_NITS * GLOW[key]) }); m.userData.glow = true; return m; }
    const s = env.surface[key] || SURFACE[key] || [0.7, 0];
    if (env.detail && Surface.has(key)) { // (a place that asks: surfaces with material to them, js/webgpu/surface.js)
      const m = Surface.make(key, TA.colors[key], s[0], s[1]), { positionWorld, fwidth, length, smoothstep, max } = window.TSL;
      // never glossier than the pixels can hold: the more of the world a pixel covers, the rougher (specular antialiasing: far masts threw
      // one-pixel sparks that blinked as the camera turned; close up as it was. On every one of them, so they still share one shader)
      m.roughnessNode = max(m.roughnessNode, smoothstep(0.005, 0.06, length(fwidth(positionWorld))).mul(0.5));
      return this.rolled(m);
    }
    const m = new THREE.MeshStandardNodeMaterial({ color: TA.colors[key], roughness: s[0], metalness: s[1] });
    return env.detail ? this.rolled(m) : m; // (the plain ones too: a lamp's glass, a few centimetres from its light)
  },

  // a surface's own light rolled off above 3 of the camera's whites, softly toward 6, before the samples are averaged: with 4x antialiasing
  // a sliver of a floodlight's housing covering one sample shaded at over a thousand whites, a pulsing halo round the lamp (the tubes, signs
  // and screens are not of these: their glow is as it was)
  rolled(m) {
    const { min, exp, float, dot, vec3, vec4, output } = window.TSL;
    const l = dot(output.rgb, vec3(0.2126, 0.7152, 0.0722)).max(1e-5), knee = this.whiteNode().mul(3);
    m.outputNode = vec4(output.rgb.mul(min(knee.add(knee.mul(float(1).sub(exp(l.sub(knee).max(0).div(knee).negate())))).div(l), 1)), output.a);
    return m;
  },

  // the slice's lamps alive (Track 6A): on the music's beat (Light.sliceBeat, js/clublights.js; its own clock at the track's tempo before the
  // music starts) the rings' lamps and the DJ's lift a little and fall back; the rings' half-dead ones (one in four) stutter, each at its own
  // time; the bar and the balcony breathe slowly. A light whose piece is broken stays dark (above)
  breathe(k) {
    const B = this.sliceBeat || { pulse: 0, bar: 0 }, t = typeof Time !== 'undefined' ? Time.real : performance.now() / 1000;
    for (const e of this.lights) {
      if (!e.tag || e.base === undefined || !e.light.visible) continue; const i = e.tagI || 0;
      let m = 1;
      if (e.tag === 'ring') { const sick = (i * 7 + 3) % 4 === 0; m = 0.86 + 0.3 * B.pulse; if (sick) { const f = Math.sin(t * (11 + i) + i * 1.7) * Math.sin(t * (3.1 + i * 0.37)); m *= f > 0.55 ? 0.15 : f > 0.3 ? 0.6 : 1; } }
      else if (e.tag === 'dj') m = 0.8 + 0.45 * B.pulse;
      else if (e.tag === 'bar' || e.tag === 'backbar' || e.tag === 'mezz') m = 0.94 + 0.06 * Math.sin(t * 0.9 + i * 1.3);
      else if (e.tag === 'lounge') m = 0.95 + 0.05 * Math.sin(t * 2.3 + i * 0.7) * Math.sin(t * 0.37 + i);
      e.light.intensity = e.base * k * m;
    }
  },

  // The place's light probe: the room seen from one point, once, after it is built, kept as the light that comes from everywhere: every
  // glossy surface reflects the room's own neon and signs, and what is in shadow gets the room's coloured bounce light. (One point for a
  // whole room is off by the room's size in what a reflection shows: placed where the eye spends its time. Taken again when the place
  // changes; a fight's lights and flashes are not in it.)
  probe(R) {
    const THREE = window.THREE, at = this.env.probe;
    this.envTexture();
    // (no figure in it: a figure's rim reads this very target, and a target can't be drawn into and read in one pass; the townsfolk
    // stand in the place's own group, so they're found by their material)
    const a = R.actors.visible, f = R.fxGroup.visible, off = []; R.actors.visible = false; R.fxGroup.visible = false; R.scene.environment = null;
    R.scene.traverseVisible((o) => { if (o.material && [].concat(o.material).some((m) => m.isFigure)) off.push(o); }); for (const o of off) o.visible = false;
    this.cube.position.set(at[0], at[1], at[2]); this.cube.updateMatrixWorld(true); this.cube.update(R.renderer, R.scene);
    for (const o of off) o.visible = true; R.actors.visible = a; R.fxGroup.visible = f; R.scene.environment = this.cubeRT.texture; R.scene.environmentIntensity = this.env.probeK;
  },

  // each frame: a broken fixture goes dark; the camera's exposure; bloom from what is brighter than white
  frame(R, W) {
    if (this.sun) {
      // the Sun's shadow box where the camera looks, moved in whole shadow texels across the light (and in whole metres along it): moved by
      // any amount, every turn of the camera sampled the shadows afresh and their edges swam
      const { light: s, dir, right, up, texel } = this.sun, c = R.camera, f = c.getWorldDirection(this.sunF || (this.sunF = new window.THREE.Vector3()));
      const at = f.set(c.position.x + f.x * 30, 0, c.position.z + f.z * 30), a = Math.round(at.dot(right) / texel) * texel, b = Math.round(at.dot(up) / texel) * texel, d = Math.round(at.dot(dir));
      s.target.position.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(dir, d); s.position.copy(s.target.position).addScaledVector(dir, 200);
      if (this.stars) { this.stars.position.set(c.position.x, 0, c.position.z); this.sunDisc.position.copy(dir).multiplyScalar(880).add(this.stars.position); }
    }
    // (taken again a second and a half on: a pipeline made off the thread draws its object a frame or two late, boot.js, and the first
    // take would keep that object missing from the room's reflections for good)
    this.stripFrame(this.roomK()); // (before the probe: it sees the strips' light)
    if (this.probeDue && this.env) { this.probeDue = false; this.probe(R); this.probeAgain = performance.now() + 1500; }
    else if (this.probeAgain && performance.now() > this.probeAgain) { this.probeAgain = 0; this.probe(R); }
    // shadows on a budget: each shadowed spot redraws the whole place, so a frame redraws the one nearest the player and one more in turn
    // (a body walking under the others has its shadow a few frames late; the place itself doesn't move)
    const S = this.shadowed;
    if (S.length) {
      const px = typeof Player !== 'undefined' ? Player.x : 0, pz = typeof Player !== 'undefined' ? Player.z : 0;
      let near = null, nd = 1e9; for (const s of S) { const d = (s.position.x - px) ** 2 + (s.position.z - pz) ** 2; if (d < nd) { nd = d; near = s; } }
      near.shadow.needsUpdate = true; S[this.turn++ % S.length].shadow.needsUpdate = true;
    }
    for (const e of this.lights) e.light.visible = !e.parent || e.parent.alive !== false;
    // the room's light now: a parry's blackout (Lit.k) and the club's night after 00:17 (Club.dark), on every light of the place; the
    // rig's heads are the show's (show.js), which takes the same k
    // (the slice: never the night's 5%. Its room is the club after 00:17 from its first frame, and at 5% its every lamp was a twentieth of
    // itself, the room a black field round the bowl, Track 6A 2026-11-30: its night is the rig's and the lamps' own, below)
    const k = this.roomK();
    if (k !== this.k) { this.k = k; for (const e of this.lights) if (!e.head && !e.screen && e.base !== undefined) e.light.intensity = e.base * k; }
    if (this.slice) { this.breathe(k); const sh = this.slice.spots.filter((e) => e.light.castShadow); const turn = this.slice.turn = (this.slice.turn || 0) + 1; if (sh.length && turn % 2 === 0) sh[(turn / 2) % sh.length].light.shadow.needsUpdate = true; // (one shadow redrawn every other frame, the two in turn: a redraw is ~2 ms of CPU in the fight, the bodies' skinned parts; each spot's shadow is a frame or four behind at most)
      // (what casts into the spots' shadows, looked for twice a second: whatever casts a shadow and isn't the room as built, the bodies and the
      // pieces broken off it, js/breakables.js, js/webgpu/rubble.js)
      if (turn % 30 === 1) R.scene.traverse((o) => { if (o.isMesh && o.castShadow && !o.userData.roomStatic) o.layers.enable(CASTER); }); }
    { const now = typeof Time !== 'undefined' ? Time.real : performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (this.t0 ?? now))); this.t0 = now; Show.frame(dt, k); }
    const white = 1.2 * 2 ** this.ev; this.whiteNode().value = white;
    R.renderer.toneMappingExposure = 1 / white; if (W.exposure) W.exposure.value = 1 / white;
    W.glow.threshold.value = white * (R.bloom && R.bloom.threshold != null ? R.bloom.threshold : 1); // (the game's threshold, the old renderer's units: 0.86 of white, so a white rim blooms as it did; a parry's dark lowers it)
    if (R.scene.fog) R.scene.fog.color.multiplyScalar(white * this.env.haze); // the haze lit by the room (until real haze): R.render sets its colour each frame
    if (R.scene.background && R.scene.background.isColor) R.scene.background.multiplyScalar(white); // the backdrop's colour is the old renderer's, as seen (1 white): in the camera's whites (R.render sets it each frame; the model viewer's grey sheet drew black)
  },
};
