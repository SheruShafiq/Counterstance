// ─── Counterstance 3D · rooftops of a burning city ──────────────────────────
'use strict';

const World = {
  HALF: 22,            // arena half-extent (metres)
  boxes: [],           // solid AABBs {x0,x1,y0,y1,z0,z1}; a ward sets `off` once its room is cleared
  ramps: [],           // slopes: walkable, slidable, solid underneath (see ramp())
  pads: [],            // launch pads {x,y,z,r,h}: the playground's way of throwing you skyward
  cells: new Map(),    // z-buckets of boxes: the level is long, the queries are local
  edge: true,          // the arena has walls at ±HALF; the level has only drops
  floorY: 0,           // what's under everything: the arena floor, or the streets far below
  area: { x0: -22, x1: 22, z0: -22, z1: 22 }, // where enemies, blinks and strikes are kept
  layout: null,
  wind: -1.2, windTarget: -1.2,
  lightning: 0, storm: 0, time: 0, fogDensity: 0.011, fogColor: new THREE.Color(0.16, 0.08, 0.13),
  fogBase: new THREE.Color(0.16, 0.08, 0.13), fogBaseTarget: new THREE.Color(0.16, 0.08, 0.13), fogDensityTarget: 0.011,
  moonCut: 0,
  fires: [], lanterns: [],
  sky: null, rain: null, moon: null, moonB: null, clouds: [], tear: null,

  // sky, moon, rain and the shared materials: built once
  build() {
    this.cityMats = { body: makeCityMat('#261c2a', 1), far: makeCityMat('#1c1420', 1), roof: makeCityMat('#140e16', 0) };
    this.wallMat = new THREE.MeshLambertMaterial({ color: '#241a26' });
    this.topMat = new THREE.MeshLambertMaterial({ color: '#3a2a36' });
    this.eaveMat = new THREE.MeshLambertMaterial({ color: '#281c26', side: THREE.DoubleSide });
    this.trimMat = Lit.track(new THREE.MeshBasicMaterial({ color: '#e0703a' }), 'color');
    this.capMat = Lit.track(new THREE.MeshLambertMaterial({ color: '#3a2a34', emissive: '#40140a' }), 'emissive');
    this.lanternMat = Lit.track(new THREE.MeshBasicMaterial({ color: '#ff5a3a' }), 'color');
    this.flameMat = Lit.shader(new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vec4 c = modelMatrix * vec4(0.0,0.0,0.0,1.0); vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0); vec3 wp = c.xyz + camR * position.x * sc.x + vec3(0.0,1.0,0.0) * position.y * sc.y; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
      fragmentShader: `uniform float uTime, uLit; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec2 uv = vUv; float t = uTime;
          float f = n(vec2(uv.x * 4.0, uv.y * 3.0 - t * 2.2)) * 0.6 + n(vec2(uv.x * 9.0, uv.y * 7.0 - t * 4.0)) * 0.4;
          float shape = smoothstep(0.5, 0.0, abs(uv.x - 0.5) * (1.0 + uv.y * 1.6)) * (1.0 - uv.y);
          float a = smoothstep(0.25, 0.75, f * shape * 1.8);
          vec3 col = mix(vec3(1.0, 0.25, 0.05), vec3(1.0, 0.85, 0.4), smoothstep(0.4, 1.0, a));
          gl_FragColor = vec4(col * 1.5 * uLit, a); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.fireLights = []; // fire glow comes from the flames, windows and street sheet — point lights hot-spotted the parapet
    this.skyAndWeather();
  },

  // Swap the walkable world: 'arena' (the wave rooftop), the town's places or the Playground (Night One's rooftop level retired, CS-055).
  load(layout) {
    if (this.layout === layout) return;
    if (typeof TownArt !== 'undefined' && this.layout && this.layout.kind === 'campaign') TownArt.clear();
    this.layout = layout;
    if (this.G) { R.world.remove(this.G); this.G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    this.G = new THREE.Group(); R.world.add(this.G);
    this.arenaNight = false; this.boxes = []; this.ramps = []; this.pads = []; this.fires = []; this.lanterns = []; this.fades = []; Destruct.clearLayout();
    if (layout === 'arena') this.buildArena(this.G);
    else if (layout.kind === 'campaign') TownArt.build(this.G, layout);
    else if (layout.kind === 'playground') this.buildPlayground(this.G, layout);
    const town = layout.kind === 'campaign', night = layout === 'arena' && this.arenaNight; // (the arcade's night rooftop: no dusk sky, the rain kept)
    this.sky.visible = this.moon.visible = !town && !night; this.rain.visible = !town;
    R.bg.set(town || night ? '#020203' : '#1a0f1e');
    if (!town && !night) this.fogDensityTarget = 0.011;
    this.index();
  },
  index() {
    this.cells.clear();
    for (const b of this.boxes) for (let c = Math.floor((b.z0 - 1) / 8); c <= Math.floor((b.z1 + 1) / 8); c++) { if (!this.cells.has(c)) this.cells.set(c, []); this.cells.get(c).push(b); }
  },
  near(z) { return this.cells.get(Math.floor(z / 8)) || NO_BOXES; },
  // the wall a body is against, as one face: every box whose face lies in the contact's plane and covers its spot, stacked into one span
  // from the lowest within reach of the feet up through the gaps a hand can bridge. A wall broken into blocks (Destruct.split: ~1.25 m
  // each) is still a wall to run on (FB-720, 2026-10-13: "Or wall run, it's patchy work, it works on some surfaces and some in doesnt":
  // the run's gate read the one block it touched). The town's walls do the same (town.js wallFace); null off an axis-aligned face
  wallFace(P, normal) {
    const nx = normal[0], nz = normal[1]; if (Math.max(Math.abs(nx), Math.abs(nz)) < 0.98) return null;
    const xFace = Math.abs(nx) > 0.9, plane = (xFace ? P.x : P.z) - (xFace ? nx : nz) * P.r, tang = xFace ? P.z : P.x;
    let lo = Infinity, hi = -Infinity, seed = null; const spans = [];
    for (const b of this.near(P.z)) {
      if (b.off) continue; const face = xFace ? (nx > 0 ? b.x1 : b.x0) : (nz > 0 ? b.z1 : b.z0), a = xFace ? b.z0 : b.x0, c = xFace ? b.z1 : b.x1;
      if (Math.abs(face - plane) < 0.16 && tang > a - P.r * 0.7 && tang < c + P.r * 0.7 && b.y1 > P.y - 0.5 && b.y0 < P.y + 3) spans.push(b);
    }
    spans.sort((p, q) => p.y0 - q.y0);
    for (const b of spans) { if (!seed) { if (b.y0 > P.y + 0.45) continue; lo = b.y0; hi = b.y1; seed = b; } else if (b.y0 <= hi + 0.22) hi = Math.max(hi, b.y1); }
    return seed ? { ...seed, y0: lo, y1: hi } : null;
  },

  buildArena(G) {
    const H = this.HALF;
    this.edge = true; this.floorY = 0; this.area = { x0: -H, x1: H, z0: -H, z1: H }; this.floorSolid = true;
    this.arenaNight = typeof Variant !== 'undefined' && Variant.is('arena', 'B'); if (this.arenaNight) return this.buildArenaNight(G);
    this.fogBaseTarget.setRGB(0.16, 0.08, 0.13); this.fogDensityTarget = 0.011;
    // ── the rooftop floor
    const floorTex = this.roofTexture();
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(10, 10);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(H * 2 + 6, H * 2 + 6), new THREE.MeshStandardMaterial({ color: '#5a4a5c', map: floorTex, roughness: 0.7, metalness: 0.0 }));
    floor.rotation.x = -Math.PI / 2; G.add(floor);
    // parapet: segments of about 2 m, each a wall like the structures (CS-239, HQ 2026-10-30: a body thrown at the edge passed through the wall
    // the eye saw and stopped at an invisible clamp): Destruct gives it collision, a thrown body's splat and its crater (Impact.wall), the
    // break-through past 15 m/s, every fight whole again, and co-op. The run-off clamp stays: a broken segment never drops anyone off the roof
    const seg = (cx, cz, along, len, d) => { const w = along ? len : d, dd = along ? d : len;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, dd), this.wallMat); m.position.set(cx, 0.55, cz); G.add(m);
      const c = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.12, dd + 0.2), this.capMat); c.position.set(cx, 1.16, cz); G.add(c);
      Destruct.register(this.box({ x0: cx - w / 2, x1: cx + w / 2, y0: 0, y1: 1.1, z0: cz - dd / 2, z1: cz + dd / 2 }), [m, c], this.wallMat, 'wall'); };
    { const L = H * 2 + 1.6, n = Math.ceil(L / 2), s = L / n; for (let i = 0; i < n; i++) { const t = -L / 2 + s * (i + 0.5); seg(t, -H - 0.4, true, s, 0.8); seg(t, H + 0.4, true, s, 0.8); } }
    { const n = H, s = (H * 2) / n; for (let i = 0; i < n; i++) { const t = -H + s * (i + 0.5); seg(-H - 0.4, t, false, s, 0.8); seg(H + 0.4, t, false, s, 0.8); } } // (the sides between the ends' corners)
    for (let i = -H; i <= H; i += 4) for (const [x, z] of [[i, -H - 0.4], [i, H + 0.4], [-H - 0.4, i], [H + 0.4, i]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), this.wallMat); p.position.set(x, 1.1, z); G.add(p);
    }
    // ── structures you can fight on
    const defs = [
      { x: -9, z: -6, w: 5, d: 5, h: 2.4 },
      { x: 10, z: 5, w: 6, d: 4, h: 3.2 },
      { x: 4, z: -14, w: 8, d: 3, h: 1.6 },
      { x: -12, z: 12, w: 4, d: 4, h: 4.2 },
      { x: 14, z: -12, w: 3.5, d: 3.5, h: 5.2 },
    ];
    for (const d of defs) this.structure(G, d);
    // ── lanterns strung between posts
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, r = 16 + (i % 3) * 3;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.boxes.some((b) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue;
      this.lantern(G, x, 0, z);
    }
    // ── the city
    this.city(G, (x, z) => Math.hypot(x, z) > 34, 0, 0, 240);
  },

  // The arcade's rooftop at night (HQ, 2026-10-30: "take the arcade's floor ... it should sit in the look as the story's places now do"; "night
  // with the faint dusk band ... low on the horizon, just enough to keep the arcade's mark and to put an edge on the dark skyline"; "Same
  // layout, heights and parapet, so it fights the same"). The same roof, parapet, posts, five structures (Destruct's, as before) and
  // lanterns, in the town's night materials (TownArt.material: lit only by what's in it, every edge a line in its light; each piece a unit
  // box scaled, as the edge lines read them), the lanterns real lights with their cones, a rooftop's things along the parapet (nothing in the
  // fight), cables between the posts, the city a dark skyline, a dusk band low on the horizon. Variant arena: A the dusk rooftop, B this.
  buildArenaNight(G) {
    const H = this.HALF, unit = new THREE.BoxGeometry(1, 1, 1), M = {}, mat = (k) => M[k] || (M[k] = TownArt.material(k));
    TownArt.clear(); this.fogBaseTarget.setRGB(0.004, 0.006, 0.011); this.fogDensityTarget = 0.0042;
    const ub = (k, x, y, z, w, h, d, solid = false) => { const m = new THREE.Mesh(unit, typeof k === 'string' ? mat(k) : k); m.scale.set(w, h, d); m.position.set(x, y, z); G.add(m); if (solid) this.box({ x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2, z0: z - d / 2, z1: z + d / 2 }); return m; };
    // the many small pieces that never break (the parapet's posts, their caps and points, the floor's seams, the cables) drawn as one instanced
    // mesh a material, not a draw each: the town material's uniforms went up with every draw, about 1 ms of the CPU's frame (HQ, 2026-10-30)
    // The breakable pieces (the parapet's segments, the structures) are instances too (the places lane, 2026-11-01: the world was ~143 of the
    // render's 197 draws, about 0.8 ms of its CPU, twice over by a lantern with TownShade's pass): each one a slot Destruct holds in place of
    // a mesh, its only use of one being .visible (a split hides it, a fight's reset shows it), hidden as a zero scale
    const inst = {}, ib = (k, x, y, z, w, h, d, ry = 0) => { const l = inst[k] || (inst[k] = []), sl = this.slot(l.length); l.push([x, y, z, w, h, d, ry, sl]); return sl; };
    ub('pave', 0, -0.1, 0, H * 2 + 6, 0.2, H * 2 + 6);
    for (let i = -H + 4; i < H; i += 8) for (const [x, z, w, d] of [[i, 0, 0.04, H * 2], [0, i, H * 2, 0.04]]) ib('stone', x, 0.006, z, w, 0.012, d); // (the roof's seams: scale on the floor in its own edges)
    // the parapet in segments of about 2 m, each registered like a structure (CS-239: collision, a thrown body's splat and crater, the break,
    // whole again each fight, co-op; the run-off clamp still keeps everyone on the roof)
    const seg = (cx, cz, along, len) => { const w = along ? len : 0.8, d = along ? 0.8 : len, a = ib('stone', cx, 0.55, cz, w, 1.1, d), b = ib('metal', cx, 1.16, cz, w + 0.2, 0.12, d + 0.2);
      Destruct.register(this.box({ x0: cx - w / 2, x1: cx + w / 2, y0: 0, y1: 1.1, z0: cz - d / 2, z1: cz + d / 2 }), [a, b], mat('stone'), 'wall'); };
    { const L = H * 2 + 1.6, n = Math.ceil(L / 2), s = L / n; for (let i = 0; i < n; i++) { const t = -L / 2 + s * (i + 0.5); seg(t, -H - 0.4, true, s); seg(t, H + 0.4, true, s); } }
    for (let i = 0; i < H; i++) { const t = -H + 2 * (i + 0.5); seg(-H - 0.4, t, false, 2); seg(H + 0.4, t, false, 2); } // (the sides between the ends' corners)
    // a marker on every post: a dark cap, a point of light on it, the drop's edge a dotted line round the roof (HQ: "the parapet's edge
    // clear when you're near a drop"; the pale cube there was a flat lit box, and "tiny, very bright highlights")
    for (let i = -H; i <= H; i += 4) for (const [x, z] of [[i, -H - 0.4], [i, H + 0.4], [-H - 0.4, i], [H + 0.4, i]]) { ib('metal', x, 1.1, z, 0.25, 2.2, 0.25); ib('dark', x, 2.24, z, 0.34, 0.08, 0.34); ib('amber', x, 2.31, z, 0.05, 0.05, 0.05); }
    for (const d of [{ x: -9, z: -6, w: 5, d: 5, h: 2.4 }, { x: 10, z: 5, w: 6, d: 4, h: 3.2 }, { x: 4, z: -14, w: 8, d: 3, h: 1.6 }, { x: -12, z: 12, w: 4, d: 4, h: 4.2 }, { x: 14, z: -12, w: 3.5, d: 3.5, h: 5.2 }]) {
      const body = ib('dark', d.x, d.h / 2, d.z, d.w, d.h, d.d), top = ib('metal', d.x, d.h - 0.08, d.z, d.w + 0.2, 0.16, d.d + 0.2);
      Destruct.register(this.box({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, y0: 0, y1: d.h, z0: d.z - d.d / 2, z1: d.z + d.d / 2 }), [body, top], mat('dark'), 'wall');
    }
    // the lanterns where they were, each a real light (TownArt.lights: the town shader's practicals) with its cone, and cables between them
    const poolMat = TownArt.palette.pool.clone(); poolMat.color.set('#e0884c'); poolMat.opacity = 1; const lanG = new THREE.SphereGeometry(0.09, 10, 8), pools = [];
    const posts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = 16 + (i % 3) * 3, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.boxes.some((b) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue;
      const post = ub(TownArt.material('metal'), x, 1.7, z, 0.18, 3.4, 0.18), lan = new THREE.Mesh(lanG, mat('amber')); lan.position.set(x, 3.0, z); G.add(lan); ib('dark', x, 3.14, z, 0.36, 0.06, 0.36); // (a small bright point under a dark shade: at 0.22 m it bloomed into a halo, HQ)
      this.lanterns.push(lan); this.fades.push({ post, lan, x, z, y0: 0, y1: 3.4, a: 1 });
      pools.push([x, z]); // (its light on the roof, as the towns' pools: one instanced mesh, below)
      const light = { x, y: 2.6, z, r: 7, color: '#ffa86a', parent: { alive: true } }; TownArt.lights.push(light); TownHaze.cone(x, 2.85, z, 2.85, 1.9, '#ffa86a', light.parent, light); posts.push([x, z]); }
    for (let i = 0; i < posts.length; i++) { const [ax, az] = posts[i], [bx, bz] = posts[(i + 1) % posts.length], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az); ib('dark', (ax + bx) / 2, 3.25, (az + bz) / 2, 0.03, 0.03, L, ry); }
    // a rooftop's things, along the parapet only (the fight keeps its floor): air units, a water tank on its legs, the stair's shed, vents
    const fans = [], vents = [];
    for (const [x, z, k] of [[-H + 1.6, -15, 0], [-H + 1.6, 3, 0], [H - 1.6, 18, 0], [H - 2.5, -H + 2.5, 1], [-H + 2.2, H - 2.2, 2], [6, H - 1.4, 3], [-16, -H + 1.4, 3], [H - 1.4, -2, 0]]) {
      if (k === 0) { ib('dark', x, 0.7, z, 1.6, 1.4, 2.2); this.box({ x0: x - 0.8, x1: x + 0.8, y0: 0, y1: 1.4, z0: z - 1.1, z1: z + 1.1 }); fans.push([x, 1.43, z]); }
      if (k === 1) { for (const sx of [-0.9, 0.9]) for (const sz of [-0.9, 0.9]) ib('dark', x + sx, 1.2, z + sz, 0.14, 2.4, 0.14); const t = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 20), mat('dark')); t.position.set(x, 3.5, z); G.add(t); this.box({ x0: x - 1.1, x1: x + 1.1, y0: 0, y1: 4.6, z0: z - 1.1, z1: z + 1.1 }); }
      if (k === 2) { ib('dark', x, 1.4, z, 2.6, 2.8, 2.6); this.box({ x0: x - 1.3, x1: x + 1.3, y0: 0, y1: 2.8, z0: z - 1.3, z1: z + 1.3 }); ib('amber', x + 1.31, 2.3, z - 0.6, 0.04, 0.12, 0.5); TownArt.lights.push({ x: x + 2, y: 2.2, z: z - 0.6, r: 4, color: '#ffc47a', parent: { alive: true } }); }
      if (k === 3) for (let j = 0; j < 3; j++) vents.push([x + j * 0.7, 0.55, z]);
    }
    const many = (geo, m, list, ro = 0) => { const im = new THREE.InstancedMesh(geo, m, list.length), Mx = new THREE.Matrix4(); list.forEach((p, i) => im.setMatrixAt(i, p.length === 2 ? Mx.makeRotationX(-Math.PI / 2).setPosition(p[0], 0.03, p[1]) : Mx.makeTranslation(p[0], p[1], p[2]))); im.frustumCulled = false; im.renderOrder = ro; G.add(im); };
    many(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 16), mat('metal'), fans); many(new THREE.CylinderGeometry(0.18, 0.18, 1.1, 10), mat('metal'), vents); many(new THREE.PlaneGeometry(9, 9), poolMat, pools, 1);
    // the city round it, a dark skyline (its own lit windows), and the dusk band: low on the horizon, the black kept above it
    this.city(G, (x, z) => Math.hypot(x, z) > 34, 0, 0, 240);
    // the dusk band: the old dusk kept low, amber at the horizon into purple, about a tenth of the frame high behind the skyline (the city its
    // silhouettes, fogged to black against it), black above (HQ: "a low band of the old dusk (purple into amber) behind the skyline")
    { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0);
      gr.addColorStop(0, 'rgba(232,124,60,0.95)'); gr.addColorStop(0.3, 'rgba(214,104,70,0.88)'); gr.addColorStop(0.55, 'rgba(132,58,104,0.6)'); gr.addColorStop(0.78, 'rgba(60,24,58,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
      // (the band from the horizon to about 17° up: its amber clears the skyline's tops, the purple fades out above them)
      const band = new THREE.Mesh(new THREE.CylinderGeometry(420, 420, 130, 48, 1, true), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.BackSide, fog: false })); band.position.y = 65; band.renderOrder = -1; G.add(band); }
    for (const [k, list] of Object.entries(inst)) { const im = new THREE.InstancedMesh(unit, mat(k), list.length), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
      list.forEach(([x, y, z, w, h, d, ry, sl], i) => { im.setMatrixAt(i, Mx.compose(new THREE.Vector3(x, y, z), Q.setFromAxisAngle(Y, ry), new THREE.Vector3(w, h, d))); sl.im = im; sl.m = Mx.clone(); }); im.frustumCulled = false; G.add(im); }
    TownHaze.build(G); TownArt.lightFrame();
  },

  box(b) { this.boxes.push(b); return b; },
  // one instance as Destruct sees a mesh (buildArenaNight): visible false scales it to nothing, true puts its matrix back
  slot(i) { return { im: null, i, m: null, v: true, get visible() { return this.v; }, set visible(on) { if (on === this.v) return; this.v = on; if (!this.im) return; this.im.setMatrixAt(this.i, on ? this.m : World.ZERO); this.im.instanceMatrix.needsUpdate = true; } }; },
  ZERO: new THREE.Matrix4().makeScale(0, 0, 0),
  solid(G, w) { // walls and blocks: {x,z,w,d,y0,y1}
    const h = w.y1 - w.y0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, h, w.d), w.plain ? this.wallMat : this.cityMats.body); m.position.set(w.x, w.y0 + h / 2, w.z); G.add(m);
    let t = null; if (w.trim) { t = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.1, 0.05, w.d + 0.1), this.trimMat); t.position.set(w.x, w.y1, w.z); G.add(t); }
    Destruct.register(this.box({ x0: w.x - w.w / 2, x1: w.x + w.w / 2, y0: w.y0, y1: w.y1, z0: w.z - w.d / 2, z1: w.z + w.d / 2 }), [m, t], m.material, 'wall', !!w.perm); // walls and blocks break (CS-121)
  },
  plank(G, p) { // a beam or board across a gap: {x,z,w,d,y}
    const m = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.22, p.d), this.topMat); m.position.set(p.x, p.y - 0.11, p.z); G.add(m);
    Destruct.register(this.box({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - 0.22, y1: p.y, z0: p.z - p.d / 2, z1: p.z + p.d / 2 }), [m], this.topMat, 'plank');
  },
  prop(G, o) {
    if (o.k === 'lantern') return this.lantern(G, o.x, o.y, o.z);
    if (o.k === 'fire') { const fm = new THREE.Mesh(this.flameGeo || (this.flameGeo = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); return g; })()), this.flameMat); fm.position.set(o.x, o.y - 0.2, o.z); fm.scale.set((o.s || 2) * 1.4, (o.s || 2) * 2.2, 1); G.add(fm); return; }
    if (o.k === 'tank') { // a water tank on legs: solid, and tall enough to wall-kick off
      const r = o.r || 1.1, h = o.h || 2.2;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), this.wallMat); m.position.set(o.x, o.y + 0.6 + h / 2, o.z); G.add(m);
      const c = new THREE.Mesh(new THREE.ConeGeometry(r * 1.05, 0.5, 12), this.eaveMat); c.position.set(o.x, o.y + 0.6 + h + 0.25, o.z); G.add(c);
      this.box({ x0: o.x - r * 0.85, x1: o.x + r * 0.85, y0: o.y, y1: o.y + 0.6 + h, z0: o.z - r * 0.85, z1: o.z + r * 0.85 });
      return;
    }
    if (o.k === 'sign') { // a hanging sign: slide under it or climb over it
      const h = o.y1 - o.y0, m = new THREE.Mesh(new THREE.BoxGeometry(o.w, h, o.d), this.wallMat); m.position.set(o.x, o.y0 + h / 2, o.z); G.add(m);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(o.w * 0.9, h * 0.7), Lit.track(new THREE.MeshBasicMaterial({ color: o.color || '#ff3a55' }), 'color'));
      face.position.set(o.x, o.y0 + h / 2, o.z + o.d / 2 + 0.01); G.add(face);
      const back = face.clone(); back.rotation.y = Math.PI; back.position.z = o.z - o.d / 2 - 0.01; G.add(back);
      this.box({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y0, y1: o.y1, z0: o.z - o.d / 2, z1: o.z + o.d / 2 });
    }
  },
  lantern(G, x, y, z) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), this.wallMat.clone()); post.position.set(x, y + 1.7, z); G.add(post);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), this.lanternMat); lan.scale.y = 1.3; lan.position.set(x, y + 3.0, z); G.add(lan);
    this.lanterns.push(lan);
    this.fades.push({ post, lan, x, z, y0: y, y1: y + 3.4, a: 1 });
  },
  // Thin things between the camera and the hero fade (GDD 2: "walls between you and the camera fade").
  // Walls and roofs already pull the camera in front of them; posts are too thin for that, so they go. So does one right beside
  // the camera, on the line or not (the audit, 2026-10-02: a lamp's head beside the lens filled a fifth of the screen as a flat
  // orange disc).
  fadeOccluders(from, to, dt) {
    const sx = to.x - from.x, sz = to.z - from.z, L2 = sx * sx + sz * sz || 1;
    for (const f of this.fades) {
      const u = clamp01(((f.x - from.x) * sx + (f.z - from.z) * sz) / L2), px = from.x + sx * u, pz = from.z + sz * u, py = from.y + (to.y - from.y) * u;
      const hit = (u > 0.02 && u < 0.98 && Math.hypot(f.x - px, f.z - pz) < 0.6 && py > f.y0 - 0.3 && py < f.y1 + 0.5)
        || (Math.hypot(f.x - from.x, f.z - from.z) < 1.5 && from.y > f.y0 - 0.5 && from.y < f.y1 + 1.5); // or at the lens
      f.a = damp(f.a, hit ? 0.12 : 1, 12, dt);
      const m = f.post.material, t = f.a < 0.99;
      if (m.transparent !== t) { m.transparent = t; m.depthWrite = !t; m.needsUpdate = true; }
      m.opacity = f.a; f.lan.visible = f.a > 0.4;
    }
  },
  boxUnder(x, z, fromY) { let best = null; for (const b of this.near(z)) if (!b.off && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= fromY + 0.05 && (!best || b.y1 > best.y1)) best = b; return best; },

  structure(G, d) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, d.d), this.cityMats.body); body.position.set(d.x, d.h / 2, d.z); G.add(body);
    // flat walkable top with flared eaves
    const top = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.2, 0.16, d.d + 0.2), this.topMat); top.position.set(d.x, d.h - 0.08, d.z); G.add(top);
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(d.w, d.d) * 0.78, Math.max(d.w, d.d) * 0.62, 0.35, 4, 1, true), this.eaveMat);
    eave.rotation.y = Math.PI / 4; eave.scale.set(d.w / Math.max(d.w, d.d), 1, d.d / Math.max(d.w, d.d)); eave.position.set(d.x, d.h - 0.35, d.z); G.add(eave);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.24, 0.03, d.d + 0.24), this.trimMat); trim.position.set(d.x, d.h + 0.005, d.z); G.add(trim);
    Destruct.register(this.box({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, y0: 0, y1: d.h, z0: d.z - d.d / 2, z1: d.z + d.d / 2 }), [body, top, eave, trim], this.cityMats.body, 'wall');
  },

  city(G, keep, cx, cz, rMax, N = 380) {
    // instanced towers & pagodas at street level, far below and around
    const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
    const inst = new THREE.InstancedMesh(bg, this.cityMats.far, N);
    const roofG = new THREE.ConeGeometry(0.75, 0.45, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, 0.225, 0);
    const roofs = new THREE.InstancedMesh(roofG, this.cityMats.roof, N * 3);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), p = new V3();
    let ri = 0, n = 0;
    for (let tries = 0; n < N && tries < N * 6; tries++) {
      const a = crand(0, TAU), r = Math.sqrt(crand(0.02, 1)) * rMax;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!keep(x, z)) continue;
      const w = crand(4, 14), d = crand(4, 14);
      const top = crand(-26, 12) + (r > rMax * 0.5 ? crand(0, 24) : 0);
      const base = -40;
      q.setFromAxisAngle(new V3(0, 1, 0), crand(-0.3, 0.3));
      p.set(x, base, z); s.set(w, top - base, d);
      m.compose(p, q, s); inst.setMatrixAt(n++, m);
      // pagoda tiers on some
      const tiers = cchance(0.35) ? crandi(2, 4) : 1;
      let tw = Math.max(w, d) * 1.15, ty = top;
      for (let k = 0; k < tiers && ri < N * 3; k++) {
        p.set(x, ty, z); s.set(tw, tw * 0.34, tw); m.compose(p, q, s); roofs.setMatrixAt(ri++, m);
        ty += tw * 0.2; tw *= 0.74;
      }
      if (r > 50 && cchance(0.14)) this.fires.push({ x, y: top + 0.3, z, s: crand(3, 6) });
    }
    inst.count = n; roofs.count = ri;
    G.add(inst, roofs);
    // the burning streets: a glow sheet far below, seen past the parapet
    const street = new THREE.Mesh(new THREE.PlaneGeometry(rMax * 2.6, rMax * 2.6), Lit.track(new THREE.MeshBasicMaterial({ color: '#ff5a24', transparent: true, opacity: 0.35, fog: true }), 'color'));
    street.rotation.x = -Math.PI / 2; street.position.set(cx, -38, cz); G.add(street);
    // fires: flame billboards
    const fg = new THREE.PlaneGeometry(1, 1); fg.translate(0, 0.5, 0);
    for (const f of this.fires) { const fm = new THREE.Mesh(fg, this.flameMat); fm.position.set(f.x, f.y - 0.5, f.z); fm.scale.set(f.s * 1.4, f.s * 2.2, 1); G.add(fm); }
  },

  skyAndWeather() {
    const S = R.world; // hidden during impact frames along with everything else
    // sky dome
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), Lit.shader(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uHot: { value: 0 } },
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uFlash, uHot, uLit; varying vec3 vD;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
        void main(){ float y = vD.y;
          vec3 top = mix(vec3(0.03,0.025,0.07), vec3(0.06,0.01,0.03), uHot);
          vec3 mid = mix(vec3(0.12,0.04,0.12), vec3(0.2,0.02,0.05), uHot);
          vec3 hor = mix(vec3(0.55,0.14,0.08), vec3(0.7,0.1,0.05), uHot);
          vec3 col = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, y)) : mix(hor, mid, smoothstep(-0.05, 0.12, y));
          vec2 cp = vD.xz / max(0.15, y + 0.2) * 1.4 + vec2(uTime * 0.02, uTime * 0.008);
          float c = fbm(cp);
          float cl = smoothstep(0.45, 0.85, c) * smoothstep(0.02, 0.35, y);
          col = mix(col, vec3(0.05,0.03,0.07) + hor * 0.08 * (1.0 - y), cl * 0.85);
          col += vec3(0.6,0.7,1.0) * uFlash * (0.4 + cl) * smoothstep(-0.1, 0.5, y);
          gl_FragColor = vec4(col * uLit, 1.0); }`,
    })));
    S.add(this.sky);
    // moon: two halves so a big enough release can cut it
    const moonTex = this.moonTexture();
    const mk = (flip) => { const m = new THREE.Sprite(Lit.track(new THREE.SpriteMaterial({ map: moonTex, color: '#f3dccb', fog: false, depthWrite: false }), 'color')); m.scale.set(120, 120, 1); m.center.set(0.5, flip ? 1 : 0); return m; };
    this.moonDir = new V3(-0.55, 0.42, -0.72).normalize();
    this.moon = new THREE.Group(); const top = mk(false), bot = mk(true);
    top.material.map = moonTex.clone(); top.material.map.offset.set(0, 0.5); top.material.map.repeat.set(1, 0.5); top.material.map.needsUpdate = true; top.scale.set(120, 60, 1);
    bot.material.map = moonTex.clone(); bot.material.map.repeat.set(1, 0.5); bot.material.map.needsUpdate = true; bot.scale.set(120, 60, 1);
    this.moonTop = top; this.moonBot = bot;
    this.moon.add(top, bot);
    const halo = new THREE.Sprite(Lit.track(new THREE.SpriteMaterial({ map: this.glowTexture(), color: '#ff9a7a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }), 'color')); halo.scale.set(420, 420, 1);
    this.moon.add(halo);
    S.add(this.moon);
    // rain: GPU-animated streaks in a box that follows the camera
    const N = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 2500 : 5000, pos = new Float32Array(N * 6), seed = new Float32Array(N * 2); // phones: half the rain
    for (let i = 0; i < N; i++) { const x = crand(-30, 30), y = crand(0, 30), z = crand(-30, 30); pos.set([x, y, z, x, y, z], i * 6); seed[i * 2] = 0; seed[i * 2 + 1] = 1; }
    const end = new Float32Array(N * 2); for (let i = 0; i < N; i++) { end[i * 2] = 0; end[i * 2 + 1] = 1; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.rainMat = Lit.shader(new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCam: { value: new V3() }, uWind: { value: 0 }, uAmt: { value: 0.5 }, uFlashPos: { value: new V3() }, uFlashI: { value: 0 }, uFlashCol: { value: new THREE.Color('#fff2dc') } },
      vertexShader: `attribute float aEnd; uniform float uTime; uniform vec3 uCam; uniform float uWind, uAmt; uniform vec3 uFlashPos; uniform float uFlashI; varying float vA; varying float vL;
        void main(){ vec3 p = position; float sp = 22.0 + fract(p.x * 13.1) * 8.0;
          p.y = mod(p.y - uTime * sp, 30.0) - 12.0; p.x += uWind * (p.y + 12.0) * 0.05;
          p.x = mod(p.x - uCam.x + 30.0, 60.0) - 30.0 + uCam.x; p.z = mod(p.z - uCam.z + 30.0, 60.0) - 30.0 + uCam.z; p.y += uCam.y;
          p += aEnd * vec3(uWind * 0.03, 0.55, 0.0);
          vA = step(fract(position.z * 7.31), uAmt) * (0.25 + aEnd * 0.35);
          float fd = distance(p, uFlashPos); vL = uFlashI / (1.0 + fd * fd * 0.06); // the parry's light catches the rain round it
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uLit; uniform vec3 uFlashCol; varying float vA; varying float vL; void main(){ if (vA <= 0.0) discard; float l = clamp(vL, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(0.72, 0.74, 0.9) * max(uLit, 0.2), uFlashCol * 1.6, l), vA * min(1.0, uLit + 1.8 * l)); }`,
      transparent: true, depthWrite: false,
    }));
    this.rain = new THREE.LineSegments(rg, this.rainMat); this.rain.frustumCulled = false; R.fxGroup.add(this.rain);
    // sky tear (big releases)
    const tg = new THREE.BufferGeometry(); const tp = []; for (let i = 0; i <= 40; i++) { const u = i / 40; tp.push(-700 + u * 1400, 180 + u * 60 + (Math.random() - 0.5) * 20, -600); }
    tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
    this.tear = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: '#fff0dc', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false }));
    S.add(this.tear);
  },

  // ── collision ─────────────────────────────────────────────────────────────
  groundAt(x, z, fromY = 1e9) {
    let best = this.floorY;
    for (const b of this.near(z)) if (!b.off && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= fromY + 0.05 && b.y1 > best) best = b.y1;
    for (const R of this.ramps) if (x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1) { const h = this.rampY(R, x, z); if (h <= fromY + 0.6 && h > best) best = h; } // walking uphill steps up onto the slope
    return best;
  },
  solidAt(x, y, z) {
    for (const b of this.near(z)) if (!b.off && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return true;
    for (const R of this.ramps) if (x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1 && y < this.rampY(R, x, z) && y > R.base) return true;
    return false;
  },
  // ── slopes ─────────────────────────────────────────────────────────────────
  // {x, z, w, d, lo, hi, up}: the surface rises from `lo` to `hi` toward `up`
  // ('+z' | '-z' | '+x' | '-x'). Solid from `base` up to the surface.
  ramp(G, r) {
    const R = { x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2, lo: r.lo, hi: r.hi, up: r.up, base: r.base ?? Math.min(r.lo, r.hi) - 0.5 };
    // the wedge: six corners, surface on top
    const c = (x, z) => [x, this.rampY(R, x, z), z], b = R.base;
    const T = [c(R.x0, R.z0), c(R.x1, R.z0), c(R.x1, R.z1), c(R.x0, R.z1)], B = [[R.x0, b, R.z0], [R.x1, b, R.z0], [R.x1, b, R.z1], [R.x0, b, R.z1]];
    const quad = (a, b2, c2, d) => [...a, ...b2, ...c2, ...a, ...c2, ...d];
    const pos = [...quad(T[3], T[2], T[1], T[0]), ...quad(B[0], B[1], T[1], T[0]), ...quad(B[1], B[2], T[2], T[1]), ...quad(B[2], B[3], T[3], T[2]), ...quad(B[3], B[0], T[0], T[3])];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: r.color || '#5a4a5c', roughness: 0.75, metalness: 0, side: THREE.DoubleSide }));
    G.add(m);
    this.ramps.push(R); return R;
  },
  rampY(R, x, z) {
    const u = R.up === '+z' ? (z - R.z0) / (R.z1 - R.z0) : R.up === '-z' ? (R.z1 - z) / (R.z1 - R.z0) : R.up === '+x' ? (x - R.x0) / (R.x1 - R.x0) : (R.x1 - x) / (R.x1 - R.x0);
    return R.lo + (R.hi - R.lo) * clamp01(u);
  },
  // The slope under (x, z) as [dy/dx, dy/dz]: zero on the flat. Only counts if you're on it.
  slopeAt(x, z, y) {
    for (const R of this.ramps) {
      if (x <= R.x0 || x >= R.x1 || z <= R.z0 || z >= R.z1 || Math.abs(this.rampY(R, x, z) - y) > 0.3) continue;
      const k = R.up === '+z' || R.up === '-z' ? (R.hi - R.lo) / (R.z1 - R.z0) : (R.hi - R.lo) / (R.x1 - R.x0);
      return R.up === '+z' ? [0, k] : R.up === '-z' ? [0, -k] : R.up === '+x' ? [k, 0] : [-k, 0];
    }
    return [0, 0];
  },
  // ── rays (the grapple's aim) ───────────────────────────────────────────────
  // The first solid thing along a ray: boxes, slopes and the floor. Returns
  // {d, x, y, z, nx, ny, nz} or null. The direction must be normalised.
  raycast(ox, oy, oz, dx, dy, dz, maxD) {
    let best = maxD, n = null;
    const O = [ox, oy, oz], D = [dx, dy, dz];
    const slab = (lo, hi) => {
      let t0 = -Infinity, t1 = Infinity, ax = -1;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo[i] || O[i] > hi[i]) return null; continue; }
        let a = (lo[i] - O[i]) / D[i], b = (hi[i] - O[i]) / D[i];
        if (a > b) { const t = a; a = b; b = t; }
        if (a > t0) { t0 = a; ax = i; }
        if (b < t1) t1 = b;
        if (t0 > t1) return null;
      }
      return t0 > 0.01 && ax >= 0 ? [t0, ax] : null;
    };
    let box = null;
    for (const k of this.boxes) {
      if (k.off) continue;
      const h = slab([k.x0, k.y0, k.z0], [k.x1, k.y1, k.z1]);
      if (h && h[0] < best) { best = h[0]; n = [0, 0, 0]; n[h[1]] = -Math.sign(D[h[1]]); box = k; }
    }
    for (const R of this.ramps) { // the sloped top as a plane, inside the footprint
      const g = this.slopeAt((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2, this.rampY(R, (R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2));
      const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, cy = this.rampY(R, cx, cz);
      const denom = dy - g[0] * dx - g[1] * dz; if (Math.abs(denom) < 1e-6) continue;
      const t = (cy - oy + g[0] * (ox - cx) + g[1] * (oz - cz)) / denom;
      if (t <= 0.01 || t >= best) continue;
      const hx = ox + dx * t, hz = oz + dz * t;
      if (hx < R.x0 || hx > R.x1 || hz < R.z0 || hz > R.z1) continue;
      best = t; box = null; const L = Math.hypot(g[0], 1, g[1]); n = [-g[0] / L, 1 / L, -g[1] / L];
    }
    if (dy < -1e-6) { const t = (this.floorY - oy) / dy; if (t > 0.01 && t < best && this.floorSolid) { best = t; n = [0, 1, 0]; box = null; } }
    return n ? { d: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx: n[0], ny: n[1], nz: n[2], box } : null;
  },
  STEP: 0.3, // the highest lip a grounded body walks up without a jump (stairs' risers are 0.3)
  // room for the body standing at y (no solid box through its cylinder between its feet and its head)
  headroom(b, y) { for (const k of this.near(b.z)) if (!k.off && k.y0 < y + b.h && k.y1 > y + 0.02 && Math.hypot(b.x - clamp(b.x, k.x0, k.x1), b.z - clamp(b.z, k.z0, k.z1)) < b.r * 0.9) return false; return true; },
  // move a vertical cylinder {x,y,z,vx,vy,vz,r,h}; returns contact flags (step: a grounded body, steps up lips to STEP; the hero's snap stands for it)
  moveBody(b, dt) {
    const res = { ground: false, wall: false, wallN: [0, 0], wallBox: null, ceil: false };
    const H = this.HALF, step = b.step ?? b.snap;
    // on a stair, the step reaches its top: the deck it leads onto, whose edge meets the last risers (the club's, the works', the port's stopped
    // a body 0.6 m short, FB-1152)
    let lim = this.STEP; if (step) for (const R of this.ramps) if (b.x > R.x0 && b.x < R.x1 && b.z > R.z0 && b.z < R.z1 && R.top - b.y < 1) { lim = Math.max(lim, Math.min(1, R.top - b.y + 0.05)); break; }
    // horizontal
    b.x += b.vx * dt; b.z += b.vz * dt;
    for (const k of this.near(b.z)) {
      if (k.off || b.y + b.h <= k.y0 || b.y >= k.y1 - 0.02) continue;
      if (step && k.y1 - b.y <= lim && (k.y0 <= b.y + 0.05 || lim > this.STEP) && this.headroom(b, k.y1)) continue; // (a lip a grounded body steps onto: below, once its centre is over it)
      const cx = clamp(b.x, k.x0, k.x1), cz = clamp(b.z, k.z0, k.z1);
      let dx = b.x - cx, dz = b.z - cz; const d = Math.hypot(dx, dz);
      if (d < b.r + (k.town ? .006 : 0)) {
        if (d < 1e-5) { // centre inside: push out along the shallowest axis
          const px = Math.min(b.x - k.x0, k.x1 - b.x), pz = Math.min(b.z - k.z0, k.z1 - b.z);
          if (px < pz) { dx = b.x - k.x0 < k.x1 - b.x ? -1 : 1; dz = 0; } else { dz = b.z - k.z0 < k.z1 - b.z ? -1 : 1; dx = 0; }
          b.x += dx * (px + b.r); b.z += dz * (pz + b.r);
        } else { const push = Math.max(0, b.r - d) / d; b.x += dx * push; b.z += dz * push; dx /= d; dz /= d; }
        const vn = b.vx * dx + b.vz * dz; if (vn < 0) { b.vx -= dx * vn; b.vz -= dz * vn; }
        res.wall = true; res.wallN = [dx, dz]; res.wallBox = k;
      }
    }
    // the sides of a slope are walls; its surface is ground
    for (const R of this.ramps) {
      if (b.y + b.h <= R.base) continue;
      const cx = clamp(b.x, R.x0, R.x1), cz = clamp(b.z, R.z0, R.z1);
      if (b.y >= this.rampY(R, cx, cz) - 0.45) continue;
      let dx = b.x - cx, dz = b.z - cz; const d = Math.hypot(dx, dz);
      if (d < b.r && d > 1e-5) { const push = (b.r - d) / d; b.x += dx * push; b.z += dz * push; dx /= d; dz /= d; const vn = b.vx * dx + b.vz * dz; if (vn < 0) { b.vx -= dx * vn; b.vz -= dz * vn; } res.wall = true; res.wallN = [dx, dz]; res.wallBox = { x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, y0: R.base, y1: this.rampY(R, cx, cz), ramp: R }; }
    }
    // arena edge
    if (this.edge) for (const [ax, sgn] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
      const lim = H - b.r;
      if (sgn * b[ax] > lim) { b[ax] = sgn * lim; const vk = 'v' + ax; if (sgn * b[vk] > 0) b[vk] = 0; res.wall = true; res.wallN = ax === 'x' ? [-sgn, 0] : [0, -sgn]; res.wallBox = null; }
    }
    // stepping up: a grounded body whose centre is now over a surface up to STEP above its feet stands on it (FB-1152, HQ 2026-10-29: "a 2 cm
    // lip being a wall is a bug every place inherits"); above STEP a box stays a wall, so climbing, vaulting and wall-runs trigger as before
    if (step) { const g = this.groundAt(b.x, b.z, b.y + lim - 0.05); if (g > b.y + 1e-4 && g - b.y <= lim && this.headroom(b, g)) { b.y = g; if (b.vy < 0) b.vy = 0; } }
    // vertical
    const prevY = b.y;
    b.y += b.vy * dt;
    const gy = this.groundAt(b.x, b.z, prevY);
    if (b.y <= gy && b.vy <= 0) { b.y = gy; b.vy = 0; res.ground = true; }
    else if (b.snap && b.vy <= 0.5) { // walking down a slope keeps your feet on it instead of skipping off
      const g2 = this.groundAt(b.x, b.z, b.y + 0.05);
      if (b.y - g2 < 0.4 && b.y >= g2) { b.y = g2; b.vy = 0; res.ground = true; }
    }
    for (const k of this.near(b.z)) { // head bump
      if (!k.off && b.vy > 0 && b.x > k.x0 && b.x < k.x1 && b.z > k.z0 && b.z < k.z1 && prevY + b.h <= k.y0 && b.y + b.h > k.y0) { b.y = k.y0 - b.h; b.vy = 0; res.ceil = true; }
    }
    return res;
  },
  // segment blocked by a structure? (line of sight)
  losClear(x1, y1, z1, x2, y2, z2) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1, z2 - z1) / 0.4);
    for (let i = 1; i < n; i++) {
      const u = i / n;
      if (this.solidAt(lerp(x1, x2, u), lerp(y1, y2, u), lerp(z1, z2, u))) return false;
    }
    return true;
  },
  // how far along a segment before it enters something solid (0..1) — for the camera
  rayFrac(x1, y1, z1, x2, y2, z2, step = 0.25) {
    const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1, z2 - z1) / step));
    for (let i = 1; i <= n; i++) { const u = i / n; if (this.solidAt(lerp(x1, x2, u), lerp(y1, y2, u), lerp(z1, z2, u))) return (i - 1) / n; }
    return 1;
  },
  clampInside(x, z, m = 1) { const a = this.area; return [clamp(x, a.x0 + m, a.x1 - m), clamp(z, a.z0 + m, a.z1 - m)]; },

  update(dt, intensity) {
    this.time += dt;
    this.wind = damp(this.wind, this.windTarget, 0.8, dt);
    this.lightning = Math.max(0, this.lightning - dt * 3.2);
    const cam = R.camera.position;
    this.sky.position.copy(cam);
    this.sky.material.uniforms.uTime.value = this.time;
    this.sky.material.uniforms.uFlash.value = this.lightning;
    this.sky.material.uniforms.uHot.value = Math.min(1, Combat.tier * 0.12);
    this.moon.position.copy(cam).addScaledVector(this.moonDir, 700);
    const cut = this.moonCut * 8;
    this.moonTop.position.set(-cut, cut * 0.2, 0); this.moonBot.position.set(cut, -cut * 0.2, 0);
    this.flameMat.uniforms.uTime.value = this.time;
    for (const k in this.cityMats) this.cityMats[k].uniforms.uTime.value = this.time;
    this.rainMat.uniforms.uTime.value = this.time; this.rainMat.uniforms.uCam.value.copy(cam); this.rainMat.uniforms.uWind.value = this.wind; this.rainMat.uniforms.uAmt.value = 0.35 + this.storm * 0.65;
    { const u = this.rainMat.uniforms; u.uFlashPos.value.copy(LightRig.flashPos); u.uFlashI.value = LightRig.flashI * 0.9; u.uFlashCol.value.copy(LightRig.flashColor); } // a blackout leaves the rain lit only where the contact is
    for (const L of this.fireLights) L.intensity = 800 + Math.sin(this.time * 7 + L.position.x) * 150 + Math.random() * 120;
    for (const l of this.lanterns) l.rotation.z = Math.sin(this.time * 1.7 + l.position.x) * 0.15 + this.wind * 0.02;
    this.tear.material.opacity = FX.skyTear; this.tear.position.copy(cam);
    // lightning also lights the ground
    this.fogBase.lerp(this.fogBaseTarget, 1 - Math.exp(-0.8 * dt)); this.fogDensity = damp(this.fogDensity, this.fogDensityTarget, 0.8, dt);
    this.fogColor.setRGB(this.fogBase.r + this.lightning * 0.25, this.fogBase.g + this.lightning * 0.25, this.fogBase.b + this.lightning * 0.35);
    // embers rise from the streets, smoke drifts from the fires
    for (let i = 0; this.layout.kind !== 'campaign' && i < 2 + intensity * 3; i++) if (cchance(dt * 22)) FX.ember(cam.x + crand(-18, 18), crand(-2, 1), cam.z + crand(-18, 18), { vy: crand(1.2, 3.2), color: cchance(0.8) ? COL.ember : COL.gold });
  },

  // ── procedural textures ─────────────────────────────────────────────────────
  roofTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#7a6a80'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = '#3a2c40'; g.fillRect(0, y, 256, 3);
      for (let x = (y / 16) % 2 ? 0 : 16; x < 256; x += 32) { g.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.2})`; g.fillRect(x, y + 3, 30, 13); }
    }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,${120 + Math.random() * 60},80,${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  windowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    for (let y = 4; y < 128; y += 10) for (let x = 4; x < 128; x += 9) if (Math.random() < 0.18) { g.fillStyle = Math.random() < 0.7 ? '#ff8a40' : '#ffcf7a'; g.globalAlpha = crand(0.3, 1); g.fillRect(x, y, 4, 6); }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  },
  moonTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 90, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(0.9, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
    g.fillStyle = 'rgba(150,90,100,0.18)';
    for (const [x, y, r] of [[96, 100, 28], [160, 150, 20], [140, 80, 12], [80, 170, 16]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  },
};
const NO_BOXES = [];
