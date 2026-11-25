// ─── Counterstance · the descent: from the title's Pluto down into Pod Row (CS-030), localhost only until approved ───────────────────
// The user, 2026-10-13: the previs was "too honest ... most games and movies imply alot of tricks to convey the scale"; "Just do it, I'll
// test it in localhost"; "Only approved issues are visible to production". 2026-10-14: smooth on a MacBook Air, prettier, Vee's dive's
// feel. The title punches its long lens at Tombaugh into a flash (js/title.js); out of it the dive (prepare, build, tick below), onto
// Pod Row's street, the two mothers' windows (street), and then the montage on the song's clock. How and why: docs/guide/cinematics.md.
// The places are the map's (dev/maps/tombaugh-places.js, approved 2026-10-12): metres, x east, y north; z = -north, the street at 0.
'use strict';

const Descent = {
  on() { return DEV_HOST && (!navigator.webdriver || !!window.__descent) && typeof Prologue !== 'undefined' && Prologue.on(); }, // (not under the harness, its scripts time the windows as they were, unless a scenario asks: window.__descent)
  T: 7.4, LAND: 5.6, // (the whole move; the fall's part, the rest the tilt up to the windows)
  PLACES: { heart: [-100, 0, 330], chapel: [-620, -180, 230], club: [-1240, 560, 210], home: [-1900, 1850, 300], yard: [-900, 3200, 380], hub: [-60, -950, 200], depot: [-2900, -420, 160], port: [-5000, -500, 420] },
  SHORE: [[60, -4200], [10, -2600], [-60, -1500], [40, -700], [180, -200], [200, 250], [40, 700], [-40, 1600], [-20, 2600], [-80, 3600], [-30, 4600]],
  // ══ the dive, v5 (2026-10-14, the user: "the lag, it's not a smooth intro at all on my macbook air ... the buildings paint looks horror
  // the closer you get ... Vee's dive fx work is one of the best visual feels ... Surely we can do something similar here ... the planet
  // and the larger scale buildings and dome as well, some stylistic way or just pure procedural"). docs/guide/cinematics.md has the why.
  // Built once, at the title's menu (prepare), compiled there, and only attached at New Game: no stall, no first-frame hitch. Nothing in it
  // is a big texture or a light: the ground is one procedural shader (crisp at every height, the planet's curve exaggerated high up and
  // flattening as we come down), the town is light (one draw of points from the map, sized in pixels), the domes are fresnel glass, the
  // houses one instanced draw whose windows the shader draws, the Heart a crag with a beacon. The camera dives the way Vee does: fast out of
  // the title's flash, air threads streaming past at the true speed, the haze layers igniting the air around the lens, an air brake
  // and a hang over Pod Row, then the plunge through the dome's glass and the swoop into the street ══
  G: null,
  toS(x, y) { const H = this.PLACES.home; return [x - H[0], -(y - H[1])]; }, // (map metres → the set's, Pod Row's street at the origin)
  NOISE: `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++) { s += a * vn(p); p = p * 2.03 + 17.; a *= .5; } return s; }
    vec2 vor(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = h22(i + g); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }`,
  prepare() {
    if (!this.on() || typeof R === 'undefined' || !R.renderer || window.WGPU) return; if (this.G) return void this.warm(); // (on the WebGPU renderer the fall is js/webgpu/fall.js)
    const T0 = performance.now(), phone = typeof Touch !== 'undefined' && Touch.on;
    const G = this.G = { root: new THREE.Group(), u: { uCurve: { value: 1 / 150000 }, uCam: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() }, uDpr: { value: Math.min(2, devicePixelRatio || 1) }, uTime: { value: 0 }, uExp: { value: 1 } } };
    G.root.name = 'descent'; G.root.matrixAutoUpdate = false; const U = G.u, H = this.PLACES.home;
    const sh = this.SHORE.map(([x, y]) => new THREE.Vector2(x - H[0], y - H[1])), hx = this.PLACES.heart[0] - H[0], hy = this.PLACES.heart[1] - H[1];
    // the ground: two quads of one shader (60 km coarse, 8 km fine), the vertex bending them down by the exaggerated curve; the ice
    // 3 km below the shore (the cliff), the land's dust and craters, the plain's convection cells at two scales, the town's light pool
    const groundMat = new THREE.ShaderMaterial({ uniforms: { ...U, uShore: { value: sh }, uHeart: { value: new THREE.Vector2(hx, hy) } }, depthWrite: false,
      vertexShader: `uniform float uCurve; uniform vec3 uCam; uniform vec3 uO; uniform vec2 uShore[11]; varying vec2 vM; varying float vD; varying float vE; varying vec2 vRel;
        float shoreX(float y){ float x = uShore[0].x; for (int i = 0; i < 10; i++) { vec2 a = uShore[i], b = uShore[i + 1]; if (y >= a.y && y <= b.y) x = mix(a.x, b.x, (y - a.y) / (b.y - a.y)); } if (y > uShore[10].y) x = uShore[10].x; return x; }
        void main(){ vec4 w = modelMatrix * vec4(position, 1.); vM = vec2(w.x - uO.x, -(w.z - uO.z)); float e = vM.x - shoreX(vM.y); vE = e;
          w.y += -3000. * smoothstep(-40., 260., e) + 40. * smoothstep(-400., -40., e) * (1. - smoothstep(-40., 60., e)); // (the ice 3 km down; the shore's lip a little raised)
          vRel = w.xz - uCam.xz; float d = length(vRel); vD = d; w.y -= d * d * uCurve; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec2 uHeart; uniform vec3 uCam; uniform float uFine; uniform float uExp; varying vec2 vM; varying float vD; varying float vE; varying vec2 vRel; ${this.NOISE}
        void main(){ if (uFine < .5 && max(abs(vRel.x), abs(vRel.y)) < 3900.) discard; vec2 m = vM; float land = 1. - smoothstep(-30., 30., vE);
          vec2 c1 = vor(m / 26000.); float cells = smoothstep(0., .06, c1.y - c1.x); if (vD < 9000.) { vec2 c2 = vor(m / 2600. + 3.); cells *= .85 + .15 * smoothstep(0., .1, c2.y - c2.x); }
          vec3 ice = vec3(.016, .021, .03) * (.5 + .5 * cells) + vec3(.006, .008, .012) * fbm(m / 900.);
          float cr = land > .01 ? vor(m / 1800. + 5.).x : 1., rim = smoothstep(.36, .3, cr) * smoothstep(.2, .3, cr), chaos = smoothstep(1400., 0., -vE) * land;
          vec3 dirt = mix(vec3(.008, .006, .005), vec3(.018, .014, .012), fbm(m / 400.)) * (1. + rim * .6) + chaos * vec3(.012, .013, .016) * smoothstep(.3, .7, vn(m / 300.));
          vec3 c = mix(ice, dirt, land) * .45; // (near-black: Tombaugh before sunrise, the opening shot's black, FB-1213)
          float dh = length(m - uHeart), dp = length(m); c += vec3(1., .55, .22) * (.12 * exp(-dh / 700.) + .025 * exp(-dh / 3000.)) + mix(vec3(.55, .56, .6), vec3(1., .7, .4), smoothstep(150., 900., vD)) * .025 * exp(-dp / 900.);
          float bay = exp(-length((m - uHeart - vec2(600., -50.)) / vec2(1300., 900.)) * 2.) * (1. - land); c = mix(c, vec3(.18, .07, .03), bay * .7); // (Pod Row's own light on the ground: warm far off, neutral under the camera, so in the street it isn't an orange wash the murk's teal turns olive, C 2026-11-08)
          
          float haze = 1. - exp(-vD / 90000.); c = mix(c, vec3(.006, .01, .022), haze * .5) * uExp; c += (h21(gl_FragCoord.xy + fract(vD)) - .5) * (2. / 255.); gl_FragColor = vec4(c, 1.); }` }); // (dithered: the dark ground's slow gradients broke into 8-bit bands, the dive's worst look beside the title's clean black, FB-1213)
    // (the coarse ground 200 km: at 60 km it ended short of the curve's horizon and the town floated over the limb)
    for (const [size, seg] of [[200000, phone ? 128 : 224], [8000, phone ? 160 : 256]]) { const gm = groundMat.clone(); gm.uniforms = { ...groundMat.uniforms, uFine: { value: size < 10000 ? 1 : 0 } }; const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size, seg, seg), gm); g.rotation.x = -Math.PI / 2; g.renderOrder = -10 - size / 200000; g.frustumCulled = false; g.userData.follow = size; G.root.add(g); }
    // the town as light: every light from the map, one draw; each sized in metres and drawn at least a pixel, the faint ones fading out
    { let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pos = [], col = [], siz = [], C = new THREE.Color();
      const put = (x, y, h, hex, k, sz) => { const [sx, sz2] = this.toS(x, y); pos.push(sx, h, sz2); C.set(hex).multiplyScalar(k); col.push(C.r, C.g, C.b); siz.push(sz); };
      const line = (pts, step, hex, k, sz, h = 6) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay); for (let d = 0; d < L; d += step) put(ax + (bx - ax) * d / L, ay + (by - ay) * d / L, h, hex, k, sz); } };
      const WARM = ['#ffc888', '#ffd9a8', '#ffa65c', '#fff0dc'], dome = (id, cols, n) => { const [x0, y0, rr] = this.PLACES[id]; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * rr * 0.92, gx = Math.round((x0 + Math.cos(a) * d) / 9) * 9, gy = y0 + Math.sin(a) * d; put(r() < 0.5 ? gx : x0 + Math.cos(a) * d, r() < 0.5 ? gy : Math.round(gy / 9) * 9, 2 + r() * 22, cols[(r() * cols.length) | 0], 0.5 + r() * 0.8, 2.2); } };
      dome('home', WARM, phone ? 2600 : 5200); dome('chapel', ['#ffe2b4', '#ffc888'], 1600); dome('club', ['#ff5a8c', '#7adae6', '#ffc888', '#ff5a8c'], 2400); dome('hub', ['#cfe8ff', '#ffd9a8'], 900); dome('yard', ['#ffb46e', '#c8aa8c'], 500); dome('depot', ['#7adae6'], 300); dome('port', ['#cfe8ff', '#ffc888'], 700);
      { const pts = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * 6.283; pts.push([this.PLACES.heart[0] + 1000 * Math.cos(a), 1000 * Math.sin(a)]); } line(pts, 8, '#ffcf86', 1.2, 2.6, 7); }
      line([[-620, -180], [-700, -50], [-950, 250], [-1150, 480], [-1240, 560]], 5, '#ff5a8c', 1.2, 2.4, 8); line([[-610, -170], [-690, -40], [-940, 260], [-1140, 490]], 6, '#7adae6', 1, 2, 8);
      line([[-40, 650], [-60, 1600]], 5, '#ffd9a8', 1.1, 2.4, 10); line([[-60, 1600], [-40, 2600], [-90, 3500]], 18, '#ffaa6e', 0.5, 2, 10);
      for (const [a, b] of [['home', 'club'], ['home', 'yard'], ['chapel', 'hub'], ['home', 'depot'], ['depot', 'port'], ['yard', 'heart']]) { const A = this.PLACES[a], B = this.PLACES[b]; line([[A[0], A[1]], [B[0], B[1]]], 12, '#ffc88c', 0.8, 2.2); }
      line([[-60, -950], [36000, -1000]], 60, '#ffd9a8', 1.3, 5, -2990); // (the gate line, across the ice, 3 km down)
      { const gx = 40000; for (let i = 0; i <= 600; i++) { const a = -Math.PI / 2 - 0.8 * Math.PI + i / 600 * 1.6 * Math.PI, [sx, sz] = this.toS(gx, Math.cos(a) * 8000); pos.push(sx, -3000 + 8000 + Math.sin(a) * 8000, sz); C.set(i % 11 ? '#ffd9a0' : '#ff4040').multiplyScalar(1.3); col.push(C.r, C.g, C.b); siz.push(22); } }
      for (let i = 0; i < 2400; i++) put(28000 + r() * 24000, (r() - 0.5) * 16000, -2990, r() < 0.8 ? '#ffe2b0' : '#ff7040', 0.6 + r() * 0.6, 6); // (the gate's raft, its work lights)
      for (const [x, y, n] of [[1500, 30000, 900], [-2500, -42000, 1100], [6000, 70000, 600], [-1000, -90000, 800]]) for (let i = 0; i < n; i++) put(x + (r() - 0.5) * 2600, y + (r() - 0.5) * 2600, 4, WARM[(r() * 4) | 0], 0.7, 4); // (other towns on the shore, far off: the heart is ringed with them)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(siz, 1));
      const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `uniform float uCurve; uniform vec3 uCam; uniform float uDpr; attribute float size; attribute vec3 color; varying vec3 vC; varying float vA;
          void main(){ vec4 w = modelMatrix * vec4(position, 1.); float d = length(w.xz - uCam.xz); w.y -= d * d * uCurve; vec4 mv = viewMatrix * w; float px = size * projectionMatrix[1][1] * 450. / -mv.z;
            vA = clamp(px / 1.2, 0., 1.); vC = color; gl_PointSize = clamp(px, 1.2, 6.) * uDpr; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vC; varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = (exp(-r * r * 16.) * 1.4 + exp(-r * r * 3.) * .12) * vA; if (a < .01) discard; gl_FragColor = vec4(vC * a, 1.); }` })); // (hard cores, a faint halo: the opening shot's fine bright lights, not bokeh discs, FB-1213)
      pts.frustumCulled = false; G.root.add(pts); G.lights = pos.length / 3; }
    // the domes: glass seen by its rim (fresnel), a faint lattice, a lit ring at the base
    { const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vL = position; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vL; void main(){ float f = pow(1. - abs(dot(vN, vV)), 3.); vec3 n = normalize(vL); float lat = asin(clamp(n.y, -1., 1.)), lon = atan(n.z, n.x); float grid = max(smoothstep(.96, 1., abs(sin(lon * 24.))), smoothstep(.96, 1., abs(sin(lat * 16.)))); float base = smoothstep(.06, 0., n.y);\n gl_FragColor = vec4(vec3(.55, .65, .85) * (f * .16 + grid * .03 * (.3 + f)) + vec3(1., .75, .45) * base * .4, 1.); }' });
      for (const id of ['home', 'chapel', 'club', 'hub', 'yard', 'depot', 'port']) { const [x, y, rr] = this.PLACES[id], [sx, sz] = this.toS(x, y), m = new THREE.Mesh(new THREE.SphereGeometry(rr, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.position.set(sx, 0, sz); G.root.add(m); if (id === 'home') G.homeDome = m; } }
    // the houses round Pod Row: one instanced draw of pods, their windows drawn by the shader (a lit window in three, warm)
    { const geo = new THREE.CapsuleGeometry(0.5, 1, 2, 10), n0 = phone ? 700 : 1400, inst = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: U,
        vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `varying vec3 vW; varying vec3 vN; ${this.NOISE} void main(){ vec2 g = vec2(vW.x + vW.z * .7, vW.y) / vec2(2.6, 3.1), id = floor(g), f = fract(g); float win = step(.25, f.x) * step(f.x, .75) * step(.3, f.y) * step(f.y, .75), lit = step(.66, h21(id)), side = 1. - abs(vN.y);
          vec3 c = vec3(.018, .019, .024) + vec3(.03, .025, .02) * max(vN.y, 0.) + win * side * (lit * mix(vec3(1., .7, .4), vec3(1., .9, .75), h21(id + 3.)) * 1.3 + (1. - lit) * vec3(.03, .03, .04)); gl_FragColor = vec4(c, 1.); }` }), n0);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), e = new THREE.Euler(); let n = 0, s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let gx = -285; gx <= 285; gx += 26) for (let gz = -285; gz <= 330; gz += 26) { if (gx * gx + gz * gz > 290 * 290 || (Math.abs(gx) < 40 && gz > -30 && gz < 300)) continue; // (the street's corridor is cards: below)
        for (let k = 0; k < 2; k++) { const rad = 1.5 + r() * 0.5, len = 5 + r() * 6, stack = 1 + Math.floor(Math.pow(r(), 1.5) * 5), turn = r() < 0.3 ? Math.PI / 2 : 0, bx = gx + (k ? 7 : -6) + r() * 3, bz = gz + (r() - 0.5) * 7;
          for (let hh = 0; hh < stack && n < n0; hh++) { e.set(0, turn + (r() - 0.5) * 0.25, Math.PI / 2); q.setFromEuler(e); pv.set(bx + (r() - 0.5), rad + hh * rad * 1.9, bz); sv.set(rad * 2, len, rad * 2); m4.compose(pv, q, sv); inst.setMatrixAt(n++, m4); } } }
      inst.count = n; inst.frustumCulled = false; G.root.add(inst); }
    // the Heart: its crag out of the ice, the radiators lit, the beacon; the bay's fog lit amber below it
    { const [x, z] = this.toS(this.PLACES.heart[0], this.PLACES.heart[1]), rock = new THREE.Mesh(new THREE.CylinderGeometry(55, 120, 3700, 7, 6), new THREE.ShaderMaterial({ uniforms: U,
        vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `varying vec3 vW; varying vec3 vN; ${this.NOISE} void main(){ float k = smoothstep(-3000., 600., vW.y); vec3 c = vec3(.025, .022, .024) * (.7 + .6 * fbm(vW.xy / 60.)) + vec3(1., .5, .2) * .25 * pow(k, 6.) * max(dot(vN, normalize(vec3(.6, .4, 0.))), 0.) + vec3(.9, .4, .15) * .12 * (1. - k); gl_FragColor = vec4(c, 1.); }` }));
      rock.position.set(x, -1150, z); rock.rotation.y = 0.4; G.root.add(rock);
      for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(2, 70, 34), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a2a').multiplyScalar(0.9) })); f.position.set(x + 62, 520, z - 70 + i * 17); G.root.add(f); }
      const beam = glowSprite('#fff1dc', 120, 1); beam.position.set(x, 720, z); G.root.add(beam); const halo = glowSprite('#ffb65c', 900, 0.2); halo.position.set(x, 700, z); G.root.add(halo);
      for (let i = 0; i < 24; i++) { const sp = glowSprite(i % 3 ? '#ff8a3a' : '#c9b8a8', 500 + i * 60, 0.03); sp.position.set(x + 700 + (i % 5) * 160 - 300, -2700 + (i % 4) * 90, z + ((i * 37) % 900) - 450); G.root.add(sp); } }
    // the gate's ring itself, floodlit, 40 km out
    { const [gx, gz] = this.toS(40000, 0), ring = new THREE.Mesh(new THREE.TorusGeometry(8000, 220, 10, 160, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: '#2a2622' })); ring.position.set(gx, -3000 + 8000, gz); ring.rotation.set(0, Math.PI / 2, -Math.PI / 2 - 0.8 * Math.PI); G.root.add(ring); }
    // the haze, three sheets (Pluto's layers), and the air threads and embers of the dive
    { const c = document.createElement('canvas'), W = 256; c.width = c.height = W; const g = c.getContext('2d'); for (let i = 0; i < 90; i++) { const x0 = Math.random() * W, y0 = Math.random() * W, rr = 20 + Math.random() * 60; for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { const x = x0 + ox, y = y0 + oy; if (x + rr < 0 || x - rr > W || y + rr < 0 || y - rr > W) continue; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(160,180,220,0.10)'); gr.addColorStop(1, 'rgba(160,180,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); } } // (each puff drawn across the tile's edges too: repeated, the tiles' seams ran straight across the frame, FB-1213)
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); G.haze = [];
      for (const h of [26000, 16000, 9000]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending, dithering: true })); m.rotation.x = -Math.PI / 2; m.position.y = h; m.userData.h = h; m.frustumCulled = false; G.root.add(m); G.haze.push(m); } }
    { const N = 70, pos = new Float32Array(N * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#bcd0f0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; G.root.add(m);
      G.threads = { m, pos, N, p: Array.from({ length: N }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1]) }; }
    { const N = 260, pos = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ff8a3a', size: 3, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; G.root.add(m);
      G.embers = { m, pos, N, p: Array.from({ length: N }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1, 0.5 + Math.random()]) }; }
    // the stars (Pluto's sky, black, no air to scatter: the title's own colours, fine), round the camera
    { const N = phone ? 1500 : 3000, pos = [], col = [], C = new THREE.Color(); for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, s = Math.sqrt(1 - u * u), m = Math.pow(Math.random(), 3); pos.push(s * Math.cos(a) * 3e5, Math.abs(u) * 3e5 - 4e4, s * Math.sin(a) * 3e5); C.setRGB(0.8 + 0.2 * Math.random(), 0.82, 0.95 - 0.3 * Math.random()).multiplyScalar(0.25 + 0.75 * m); col.push(C.r, C.g, C.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.4 * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })); st.frustumCulled = false; st.userData.stars = true; G.root.add(st); G.stars = st; }
    // the sky's haze band and the Sun (HQ's reset 2026-11-07, FB-1213, beside the opening shot and New Horizons' look back at the crescent,
    // PIA20038: a dozen thin blue layers along the limb, brightest toward the Sun behind it): a shell round the camera drawn before the
    // ground (the ground covers it below the horizon), the band hugging the horizon the camera really sees (uHor, from the curve), thin
    // layers in it, warm where the Sun is; the Sun a hard point that sets behind the curve as we fall (the title's Sun, carried on)
    { const K0 = new THREE.Vector3(...this.toS(78000, -11000).flatMap((v, i) => i ? [0, v] : [v])), K1 = new THREE.Vector3(...this.toS(14000, 500).flatMap((v, i) => i ? [0, v] : [v])), h = K1.sub(K0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.32);
      G.sunH = h; U.uHor = { value: -0.3 }; U.uSun = { value: h.clone() }; U.uBand = { value: 1 };
      const sky = new THREE.Mesh(new THREE.SphereGeometry(2e5, 64, 48), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float uHor; uniform vec3 uSun; uniform float uBand; varying vec3 vD; ${this.NOISE} void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1., 1.)), e = el - uHor;
          if (e < -.004) discard; float az = max(dot(normalize(d.xz + 1e-6), normalize(uSun.xz)), 0.), fwd = .18 + 1.6 * pow(az, 10.) + 3. * pow(az, 80.);
          float band = exp(-max(e, 0.) / .007) * smoothstep(-.004, .002, e), layers = .55 + .45 * sin(e * 1400. + 1.3 * sin(e * 300.));
          vec3 c = mix(vec3(.42, .62, 1.), vec3(1., .74, .46), pow(az, 40.)) * band * (.75 + .25 * layers) * fwd * .3 * uBand; c += vec3(1., .78, .5) * pow(az, 300.) * exp(-max(e, 0.) / .025) * .12 * uBand;
          gl_FragColor = vec4(c * (1. + (h21(gl_FragCoord.xy) - .5) * .06), 1.); }` }));
      sky.renderOrder = -30; sky.frustumCulled = false; G.root.add(sky); G.sky = sky;
      const sun = new THREE.Group(), core = glowSprite('#fff0dc', 900, 1), glow = glowSprite('#ff9a50', 4000, 0.12); for (const sp of [core, glow]) { sp.material.depthTest = false; sp.renderOrder = -25; sun.add(sp); } G.root.add(sun); G.sun = sun; G.sunS = [core, glow]; }
    // ── the street's multiplane (the user's reference, 2026-10-14: Guillaume Scoffier's parallax opening, docs/guide/cinematics.md §6):
    // flat painted cards set out in depth along the corridor the camera flies, pod stacks in silhouette with lit round windows, near ones
    // darkest, a skyline behind the homes, cables strung with lanterns across the street; each card painted once for its distance ──
    { let sd = 21; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const card = (w, h, draw, px = 512) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'); draw(g, c.width, c.height, c.width / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; try { R.renderer.initTexture(t); } catch (e) { /* uploaded on first use */ } return t; };
      const pods = (tone) => (g, W, H, k) => { const body = tone === 0 ? '#040406' : tone === 1 ? '#07080c' : '#0d111a', rim = tone === 0 ? 'rgba(255,196,128,.9)' : 'rgba(255,196,128,.6)';
        let x = 0; while (x < W) { const pw = (3.4 + r() * 2.2) * k * 2, n = 1 + Math.floor(r() * 4), rr = pw * 0.5; let y = H;
          for (let i = 0; i < n; i++) { const len = pw * (1.4 + r() * 1.2), cy = y - rr; g.fillStyle = body; g.beginPath(); g.roundRect(x, cy - rr, len, rr * 2, rr); g.fill();
            g.strokeStyle = rim; g.lineWidth = Math.max(1, k * 0.05); g.beginPath(); g.arc(x + rr, cy, rr, Math.PI * 1.05, Math.PI * 1.5); g.lineTo(x + len - rr, cy - rr); g.arc(x + len - rr, cy, rr, Math.PI * 1.5, Math.PI * 1.95); g.stroke(); // (the warm street light catching its top)
            for (let q = 0; q < 2; q++) if (r() < 0.55) { const wx = x + rr * 0.8 + r() * (len - rr * 1.6), wr = rr * (0.1 + r() * 0.07), lit = r() < 0.45; // (small hard windows, no halo: C, the prologue brief)
              g.fillStyle = lit ? (r() < 0.85 ? '#ffc888' : '#ffe9cc') : '#14161d'; g.beginPath(); g.arc(wx, cy, wr, 0, Math.PI * 2); g.fill(); }
            if (r() < 0.25) { g.fillStyle = body; g.fillRect(x + len - rr * 0.3, cy - rr * 2.2, k * 0.25, rr * 2.2); } // (a downpipe)
            y -= rr * 2 * (0.94 + r() * 0.08); }
          x += pw * (1.5 + r() * 1.4); } };
      const mat = (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.02, depthWrite: true, side: THREE.DoubleSide });
      G.cards = [];
      for (const [z, side, tone] of [[262, -1, 1], [245, 1, 0], [214, -1, 0], [196, 1, 1], [168, -1, 1], [150, 1, 0], [126, -1, 0], [108, 1, 1], [86, -1, 1], [70, 1, 0], [52, -1, 0], [38, 1, 1], [24, -1, 1], [18, 1, 0]]) {
        const w = 22 + r() * 8, h = 18 + r() * 8, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(card(w, h, pods(tone)))); m.position.set(side * (8 + w / 2 + r() * 3), h / 2, z); m.rotation.y = side * 0.35; G.root.add(m); G.cards.push(m); }
      { const w = 160, h = 46, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(card(w, h, (g, W, H, k) => { pods(2)(g, W, H, k); g.strokeStyle = 'rgba(160,180,220,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(W / 2, H * 1.9, W * (0.4 + i * 0.09), H * (1.4 + i * 0.1), 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } }, 1024)));
        m.position.set(0, h / 2, -100); G.root.add(m); G.cards.push(m); } // (behind the homes: the far stacks, the dome's lattice arching over)
      for (const z of [232, 176, 122, 74, 40]) { const w = 30, h = 6, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(card(w, h, (g, W, H, k) => { g.strokeStyle = '#06070a'; g.lineWidth = Math.max(2, k * 0.08); g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, x = u * W, y = H * 0.15 + H * 0.45 * Math.sin(Math.PI * u); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
          for (const u of [0.2, 0.38, 0.55, 0.72, 0.86]) { const x = u * W, y = H * 0.15 + H * 0.45 * Math.sin(Math.PI * u) + k * 0.6, gr = g.createRadialGradient(x, y, 0, x, y, k * 0.6); gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.25, 'rgba(255,200,130,.5)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gr; g.fillRect(x - k * 0.6, y - k * 0.6, k * 1.2, k * 1.2); } }, 768)));
        m.position.set(0, 9.5 + r() * 2, z); G.root.add(m); G.cards.push(m); } }
    // the path (map metres and altitude): in over the ice from the east, past the gate's top, over the shore and the Heart, to Pod Row
    const K = [[78000, -11000, 42000], [44000, -2500, 21000], [14000, 500, 6500], [400, 900, 2600], [-1500, 1700, 1300], [-1880, 1660, 420], [-1900, 1600, 30]].map(([x, y, a]) => { const [sx, sz] = this.toS(x, y); return new THREE.Vector3(sx, a, sz); });
    G.path = new THREE.CatmullRomCurve3(K, false, 'centripetal'); G.tab = []; for (let i = 0; i <= 2000; i++) G.tab.push([i / 2000, Math.log(Math.max(1, G.path.getPoint(i / 2000).y))]);
    // (what the shaders don't bend by the curve, bent as a whole each frame: the domes, the Heart, the gate stood ~10 km over the bent ground
    // seen from 30 km, floating over the limb)
    { const skip = new Set([G.sky, G.sun, G.stars, ...G.haze, G.threads.m, G.embers.m]); for (const c of G.root.children) if (!skip.has(c) && !(c.material && c.material.vertexShader && c.material.vertexShader.includes('uCurve'))) c.userData.y0 = c.position.y; }
    G.ms = Math.round(performance.now() - T0); this.warm();
  },
  get T() { return window.WGPU && WGPU.Fall ? WGPU.Fall.T : 15.6; }, // (the dive's whole length; the windows' own move takes over after. On WebGPU the fall's: js/webgpu/fall.js)
  // ln(altitude) against time: fast out of the flash and braking (the air), the hang over Pod Row, the plunge through the glass
  altAt(t) { const L = Math.log, A = [[0, L(42000)], [8.6, L(1600)], [10.8, L(430)], [11.9, L(26)]]; if (t >= 11.9) return 26;
    for (let i = 0; i < A.length - 1; i++) if (t <= A[i + 1][0]) { const u = (t - A[i][0]) / (A[i + 1][0] - A[i][0]), e = i === 0 ? 1 - Math.pow(1 - u, 1.7) : i === 1 ? u * u * (3 - 2 * u) : u * u * u; return Math.exp(A[i][1] + (A[i + 1][1] - A[i][1]) * e); } return 26; },
  uAt(alt) { const T = this.G.tab, l = Math.log(Math.max(1, alt)); for (let i = 1; i < T.length; i++) if (T[i][1] <= l) { const a = T[i - 1], b = T[i]; return a[0] + (b[0] - a[0]) * (a[1] - l) / Math.max(1e-6, a[1] - b[1]); } return 1; },
  build(M) {
    if (window.WGPU && WGPU.Fall) { WGPU.Fall.build(M).fall = true; return; } // (the fall redrawn for one dome, on the WebGPU renderer: js/webgpu/fall.js)
    this.prepare(); const G = this.G; if (!G) return; G.root.position.copy(M.O); G.root.updateMatrix(); G.root.matrixWorldNeedsUpdate = true; M.root.add(G.root); G.u.uO.value.copy(M.O);
    // (no white: the title's Pluto held over the game dissolves into the dive; without the title, out of black)
    const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;background:#000;opacity:' + (typeof Title !== 'undefined' && Title.covers && Title.covers() ? 0 : 1); document.body.appendChild(flash);
    const heat = document.createElement('div'); heat.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:39;background:radial-gradient(ellipse at center,rgba(255,120,40,0) 84%,rgba(255,110,30,.5) 100%);opacity:0;mix-blend-mode:screen'; document.body.appendChild(heat);
    const ro = document.createElement('div'); ro.style.cssText = 'position:fixed;left:34px;top:28px;z-index:41;font:13px/1.6 "Chivo Mono",ui-monospace,Menlo,monospace;color:#f2f1ec;letter-spacing:.06em;white-space:pre;opacity:.85;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,.8)'; document.body.appendChild(ro);
    const labels = [['THE GATE', '16 km · half built', 40000, 0, -3000 + 16300], ['THE HEART', 'tombaugh reactor', this.PLACES.heart[0], this.PLACES.heart[1], 760], ['POD ROW', '/home', this.PLACES.home[0], this.PLACES.home[1], 330]].map(([a, b, x, y, h]) => {
      const el = document.createElement('div'); el.style.cssText = 'position:fixed;z-index:41;font:12px/1.4 "Chivo Mono",ui-monospace,Menlo,monospace;color:#f2f1ec;letter-spacing:.08em;white-space:pre;pointer-events:none;opacity:0;transform:translate(10px,-50%);text-shadow:0 0 6px #000'; el.textContent = `${a}\n${b}`; document.body.appendChild(el); const [sx, sz] = this.toS(x, y); return { el, p: new THREE.Vector3(M.O.x + sx, M.O.y + h, M.O.z + sz) }; });
    const hide = []; for (const o of R.scene.children) if (o !== M.root && !o.isLight && o.visible) { o.visible = false; hide.push(o); } // (the world beneath the set, out of the way of the fall)
    const D0 = M.f.dv = { flash, heat, ro, labels, hide, far: R.camera.far, near: R.camera.near, fog: [World.fogDensity, World.fogDensityTarget], last: null, crossed: new Set(), glass: false, v: 0 };
    R.camera.far = 400000; World.fogDensity = World.fogDensityTarget = 0; if (R.bg) { D0.bg = R.bg.clone(); R.bg.setRGB(0, 0, 0); } // (the world's own sky colour, R.bg, washed the night brown-grey)
    // every shader the street and the set need, compiled in the background under the white (KHR_parallel_shader_compile where the GPU has
    // it); the dive waits for it, holding the white, rather than freezing on its first frame (412 ms, 35 programs, 2026-10-14)
    const D = D0; D.ready = false; M.root.visible = false; const mats = new Set();
    const done = () => { if (D.ready) return; D.ready = true; M.root.visible = true; if (typeof Pencil !== 'undefined' && typeof Prologue !== 'undefined' && Prologue.M === M) Pencil.warm(); }; // (not once the memory's gone: warm sets the paper's uniforms) // (the pencil's two passes drawn once their programs are linked, js/pencil.js)
    { const r = R.renderer, rt = r.getRenderTarget(); if (R.composer) r.setRenderTarget(R.composer.renderTarget1); // (the target the game draws into: its programs' key, 2026-11-07)
      // (and the world as the frame lights it: the sun's two lights are in a group the hide above takes, and a program's key counts the
      // visible lights; compiled hidden, every lit one came out keyed for none and was compiled again on the frame, 2026-11-07)
      // (the whole scene: R.render shows the world's group again every frame, so the dive draws it, and a press before the launch's burn had
      // ended compiled it on the frame, 28 programs, 2.6 s; and the post's passes, the burn's last step, 10 more, 925 ms)
      for (const o of D0.hide) o.visible = true; M.root.visible = true; try { for (const m of r.compile(R.scene, R.camera)) mats.add(m); } catch (e) { /* compiled on the frame instead */ } finally { M.root.visible = false; for (const o of D0.hide) o.visible = false; r.setRenderTarget(rt); } }
    for (const m of this.post()) mats.add(m);
    if (typeof Pencil !== 'undefined' && Pencil.prewarm) for (const m of Pencil.prewarm()) mats.add(m);
    // hidden until it's ready, the title's held picture over it (drawn while held, the first frames linked every program at once, 2026-11-07):
    // its programs linked, and, if the title's warm hadn't finished, its buffers sent a few objects a frame (HQ: "the burn goes on behind the
    // dive's first black frames rather than in one draw")
    (async () => { await this.linked(mats); if (!M.f.warm) for (let i = 0, o = M.root.children.slice(); i < o.length && !D.ready; i += 3) { await new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(); ch.port2.postMessage(0); }); if (M.root.parent) this.upload(o.slice(i, i + 3)); } done(); })().catch(() => done());
    setTimeout(() => done(), 2500); // (never held longer than this)
    if (typeof IntroSound !== 'undefined') { IntroSound.start(); const T = IntroSound.title(); if (T) T.duck(false); } // (the fall heard: the title's flight carried on under the game's air, js/introsound.js)
  },
  tick(M, t, dt) {
    if (M.f.dv && M.f.dv.fall) return WGPU.Fall.tick(M, t, dt);
    const G = this.G, D = M.f.dv, O = M.O; if (!G || !D) return; dt = dt || 1 / 60; G.u.uTime.value = t;
    if (!D.released) { D.released = true; M.root.visible = true; D.flash0 = +D.flash.style.opacity; // (shown however it got ready: a check sets ready itself)
      if (typeof Title !== 'undefined' && Title.release) Title.release(); } // (the dive's first frame: the title's Pluto dissolves into it)
    if (!D.glass) D.flash.style.opacity = String(D.flash0 * Math.max(0, 1 - t / 0.45));
    const alt = this.altAt(t), u = this.uAt(alt), p = G.path.getPoint(Math.min(1, u)), pos = new THREE.Vector3(O.x + p.x, O.y + alt, O.z + p.z);
    const ahead = G.path.getPoint(Math.min(1, u + 0.02)), hd = new THREE.Vector3(ahead.x - p.x, 0, ahead.z - p.z); if (hd.lengthSq() < 1e-6) hd.set(-1, 0, 0); hd.normalize();
    // (from -36°: the limb just above the frame's middle, an arch like the title's crescent; from -24° it sat below and curved up, HQ's reset 2026-11-07)
    // the attitude: the horizon in frame high up (the curve, the gate), steeper over the town, straight down in the hang, then the street
    // the hand-off (HQ 2026-11-09, FB-1213: "the cut from the title to the dive is a jump"; one take showed the limb and the Sun carried
    // through the dissolve, then in half a second the labels, the heat ring, the streaks and the ground's murk all at once, and the limb
    // pitched out of the top with the stars): over the dive's first 3.5 s the camera holds the title's framing, the limb 7 deg over the
    // middle, the ground comes up out of the night side's black, and the readouts, the streaks and the heat come after it
    const h = Math.min(1, t / 3.5), he = h * h * (3 - 2 * h), h2 = he * he;
    const pitch0 = t < 8.6 ? -36 - 28 * Math.pow(t / 8.6, 1.4) : t < 11.9 ? -64 - 24 * Math.min(1, (t - 8.6) / 2) : -88;
    const cH = 1 / (2 * Math.max(1188000 * 0.12, 1188000 * 0.12 * Math.pow(42000 / Math.max(alt, 30), 0.8))), horD = -Math.atan(2 * Math.sqrt(Math.max(alt, 1) * cH)) * 180 / Math.PI;
    const pitch = h < 1 ? horD - 7 + (pitch0 - (horD - 7)) * he : pitch0; G.u.uExp.value = 0.04 + 0.96 * he;
    const pr = pitch * Math.PI / 180, dir = new THREE.Vector3(hd.x * Math.cos(pr), Math.sin(pr), hd.z * Math.cos(pr));
    let look = pos.clone().addScaledVector(dir, Math.max(60, alt * 1.2)), fov = -30 + 40 * Math.min(1, Math.log(42000 / alt) / Math.log(42000 / 30)), altE = alt; // (a long lens high up, 28°, wide by the glass, 68°)
    // the swoop: from under the glass into the street, carrying the plunge's speed, onto the windows (the windows' own first pose)
    // the catch: out of the plunge the camera pulls up like a bird out of a dive and flies the street's corridor low, threading its
    // cards (the multiplane, below), the cables and lanterns whipping past, braking onto the windows
    if (t > 11.9) { const w = Math.min(1, (t - 11.9) / (this.T - 11.9)), we = 1 - Math.pow(1 - w, 2.6), S0 = new THREE.Vector3(O.x + p.x, O.y + 30, O.z + p.z), C = new THREE.Vector3(O.x, O.y + 5, O.z + 150), end = new THREE.Vector3(O.x, O.y + 2.2, O.z + 9), endLook = new THREE.Vector3(O.x, O.y + 4.2, O.z - 8);
      pos.copy(S0.multiplyScalar((1 - we) * (1 - we))).addScaledVector(C, 2 * (1 - we) * we).addScaledVector(end, we * we);
      const fwd = endLook.clone().sub(end).normalize(), ld = new THREE.Vector3(0, -1, -0.05).normalize().lerp(fwd, Math.min(1, Math.pow(w * 3.2, 0.8))).normalize();
      look = pos.clone().addScaledVector(ld, 30).lerp(endLook, Math.pow(we, 3)); fov = 14 * (1 - we) - 6 * we; altE = pos.y - O.y; D.roll = Math.sin(Math.min(1, w * 2.2) * Math.PI) * 0.06; }
    // the speed (for every effect: they all grow with it), from the move itself
    const v = D.last ? pos.distanceTo(D.last) / dt : 0; D.last = pos.clone(); D.v += (v - D.v) * Math.min(1, dt * 6); const sp = D.v, rel = Math.min(1, sp / Math.max(30, alt * 0.9)); // (speed against height: how fast it reads)
    // the haze layers ignite the air: each crossing a burst; heat builds in them, embers stream up past the lens, the frame shakes
    // (the sheets unseen, their heights kept for the heat: their puffs were the grey-blue murk, then ragged 8-bit patches on the black ground, they were the grey-blue murk against the title's clean black, FB-1213; the haze is seen edge-on now, the sky's band)
    let heat = 0; for (const m of G.haze) { const d = (pos.y - O.y) - m.userData.h; m.position.x = pos.x - O.x; m.position.z = pos.z - O.z; m.visible = false; heat = Math.max(heat, Math.exp(-Math.abs(d) / (m.userData.h * 0.18)));
      if (d < 0 && !D.crossed.has(m)) { D.crossed.add(m); D.burst = 1; Cam.addTrauma && Cam.addTrauma(0.25); FX.chroma = Math.max(FX.chroma, 0.8); if (typeof IntroSound !== 'undefined') IntroSound.burst(); } }
    // (the heat at the frame's edges only, and less: it washed the black dive brown, FB-1213)
    D.burst = Math.max(0, (D.burst || 0) - dt * 2.5); const hk = Math.min(1, heat * rel * 1.6 + D.burst * 0.7) * (t < 11.9 ? 1 : 0);
    D.heat.style.opacity = (hk * h2 * 0.45).toFixed(3); FX.chroma = Math.max(FX.chroma, hk * h2 * 0.6); if (typeof IntroSound !== 'undefined') IntroSound.dive(t, alt, rel, hk, t > 11.9);
    if (t < 11.9) FX.zoomBlur(look.x, look.y, look.z, (0.05 + 0.25 * rel * rel) * h2);
    // the air threads (3D, so their parallax is true): a box round the camera that scales with the height, streaming against the motion
    { const T = G.threads, S = Math.max(6, alt * 0.08), dv = D.prev ? pos.clone().sub(D.prev) : new THREE.Vector3(), L = Math.min(S * 0.5, dv.length() * 1.1); D.prev = pos.clone(); const n = dv.lengthSq() > 1e-10 ? dv.clone().normalize() : new THREE.Vector3(0, -1, 0);
      for (let i = 0; i < T.N; i++) { const q = T.p[i]; for (let a = 0; a < 3; a++) { q[a] -= [dv.x, dv.y, dv.z][a] / S; q[a] = ((q[a] + 1) % 2 + 2) % 2 - 1; } // (each thread still in the world, the box round us moving: they stream past at the true speed)
        const ax = pos.x - O.x + q[0] * S, ay = pos.y - O.y + q[1] * S, az = pos.z - O.z + q[2] * S; T.pos.set([ax, ay, az, ax + n.x * L, ay + n.y * L, az + n.z * L], i * 6); }
      T.m.geometry.attributes.position.needsUpdate = true; T.m.material.opacity = Math.min(0.28, 0.05 + rel * 0.25) * h2 * (t < 11.9 ? 1 : Math.max(0, 1 - (t - 11.9) * 0.7)); T.m.material.color.set(alt < 2500 ? '#ffd2a0' : '#bcd0f0'); }
    { const E = G.embers, S = Math.max(4, alt * 0.04); for (let i = 0; i < E.N; i++) { const q = E.p[i]; q[1] += dt * q[3] * 2.4; if (q[1] > 1) { q[1] = -1; q[0] = Math.random() * 2 - 1; q[2] = Math.random() * 2 - 1; } E.pos.set([pos.x - O.x + q[0] * S, pos.y - O.y - S * 0.5 + q[1] * S, pos.z - O.z + q[2] * S], i * 3); }
      E.m.geometry.attributes.position.needsUpdate = true; E.m.material.opacity = hk * h2; }
    // the glass: the plunge goes through Pod Row's dome, a ring of light across it, a hit, the frame punched in
    if (!D.glass && alt < this.PLACES.home[2]) { D.glass = true; D.hit = 1; D.flash.style.background = 'radial-gradient(ellipse at center,#eef3ff 0%,#cfdcf5 55%,#9fb4dc 100%)'; if (typeof IntroSound !== 'undefined') IntroSound.glass(); Cam.addTrauma && Cam.addTrauma(0.45); FX.chroma = 1; FX.zoomBlur(pos.x, O.y, pos.z, 1); }
    if (D.hit) { D.hit = Math.max(0, D.hit - dt * 3); D.flash.style.opacity = String(Math.max(+D.flash.style.opacity, D.hit * 0.35)); fov += D.hit * -8; }
    // the shake, by hand (the cine camera has none): trauma squared, small, never a turn
    const tr = (Cam.trauma || 0), sh = tr * tr * Math.max(0.3, alt * 0.004); pos.x += (Math.random() - 0.5) * sh; pos.y += (Math.random() - 0.5) * sh; look.x += (Math.random() - 0.5) * sh;
    Cam.cine = { menu: true, k: 60, pos, look, fovAdd: fov, roll: t > 11.9 ? (D.roll || 0) : 0 };
    G.u.uCam.value.copy(pos); G.u.uCurve.value = 1 / (2 * Math.max(1188000 * 0.12, 1188000 * 0.12 * Math.pow(42000 / Math.max(altE, 30), 0.8))); if (G.stars) G.stars.position.set(pos.x - O.x, pos.y - O.y, pos.z - O.z); for (const c of G.root.children) { if (c.userData.follow) { c.position.x = pos.x - O.x; c.position.z = pos.z - O.z; } else if (c.userData.y0 != null) { const dx = c.position.x + O.x - pos.x, dz = c.position.z + O.z - pos.z; c.position.y = c.userData.y0 - (dx * dx + dz * dz) * G.u.uCurve.value; } }
    R.camera.near = Math.max(0.1, Math.min(50, altE * 0.004)); R.camera.updateProjectionMatrix();
    // the horizon the camera sees (the ground bent by uCurve: the tangent point, or the coarse ground's edge if that's nearer) and the Sun on it,
    // a little above at the top of the fall, set behind the curve by about 1.5 km
    { const c = G.u.uCurve.value, hh = Math.max(altE, 1), E = 100000, dt0 = Math.sqrt(hh / c), hor = dt0 < E ? -Math.atan(2 * Math.sqrt(hh * c)) : -Math.atan((hh + E * E * c) / E);
      G.u.uHor.value = hor; G.u.uBand.value = t < 11.9 ? 1 : Math.max(0, 1 - (t - 11.9) * 0.8); const se = hor + 0.05 * Math.min(1, Math.log(Math.max(altE, 1) / 1500) / Math.log(28)) + 0.035 * (1 - he), H = G.sunH;
      G.sun.position.set(pos.x - O.x + H.x * Math.cos(se) * 1.9e5, pos.y - O.y + Math.sin(se) * 1.9e5, pos.z - O.z + H.z * Math.cos(se) * 1.9e5); const sk = t < 11.9 ? clamp01((se - hor + 0.01) / 0.012) : 0; G.sun.visible = sk > 0; G.sunS[0].material.opacity = sk; G.sunS[1].material.opacity = 0.12 * sk; G.sky.position.set(pos.x - O.x, pos.y - O.y, pos.z - O.z); }
    // the readouts (the title's code): the year rolling back as we fall, and the names of what we pass
    { const yr = 7755.42 - 19.72 * Math.min(1, t / 11.5), km = alt / 1000; D.ro.textContent = t < 12.2 ? `t   = ${yr.toFixed(4)} y\nalt = ${km >= 10 ? km.toFixed(1) : km.toFixed(2)} km\nv   = ${(sp / 1000).toFixed(2)} km/s` : '7735-09-14 02:40:12\nTOMBAUGH · POD ROW'; const hr = (typeof Title !== 'undefined' && Title.covers && Title.covers()) ? 0 : Math.max(0, Math.min(1, (h - 0.8) / 0.2)); D.ro.style.opacity = String((t < 13.5 ? 0.85 : Math.max(0, 0.85 - (t - 13.5))) * hr);
      const s = [0, 0, 0]; for (const L of D.labels) { R.toScreen(L.p.x, L.p.y - ((L.p.x - pos.x) ** 2 + (L.p.z - pos.z) ** 2) * G.u.uCurve.value, L.p.z, s); const d = pos.distanceTo(L.p), on = s[2] < 1 && s[0] > 0 && s[0] < R.w && s[1] > 0 && s[1] < R.h, k = on && t < 11.6 ? Math.min(1, Math.max(0, 1 - Math.abs(Math.log(d / Math.max(400, alt * 1.6))) * 0.9)) : 0;
        L.el.style.opacity = (k * hr).toFixed(2); L.el.style.left = s[0] + 'px'; L.el.style.top = s[1] + 'px'; } }
  },
  endDive(M) { const D = M.f && M.f.dv; if (D && D.fall) return WGPU.Fall.end(M); if (!D || D.ended) return; D.ended = true; if (typeof IntroSound !== 'undefined') IntroSound.land(); for (const e of [D.flash, D.heat, D.ro, ...D.labels.map((l) => l.el)]) e.remove(); R.camera.far = D.far; R.camera.near = D.near; R.camera.updateProjectionMatrix(); [World.fogDensity, World.fogDensityTarget] = D.fog; if (D.bg && R.bg) R.bg.copy(D.bg); for (const o of D.hide) o.visible = true; D.hide = []; },
  leave(M) { if (M.f && M.f.dv && M.f.dv.fall) return WGPU.Fall.leave(M); this.endDive(M); if (this.G && this.G.root.parent) this.G.root.parent.remove(this.G.root); }, // (the dive's set is kept for the next New Game: prologue.js disposes only what stays in M.root)
  // ── Pod Row's street, the present (2026-10-13, the user: "The actual final houses are not that pretty neither is the representation of
  // the mothers ... the visualisation needs an upgrade ... either by you putting in much more detail or putting a stylistic spin on it"):
  // the homes as what the name says, pod modules (rounded capsule units stacked two and three high, round windows, pipes between them,
  // a round door and its porch light); the mothers as shadow play, each a shadow on a sheer curtain, lit from inside the room, her hand on
  // the pod on her belly, its glow beating with the baby's heart. Replaces the windows set's boxes (prologue.js keeps the same handles:
  // winL/winR for the chosen light, glowL/glowR its glow) ──
  curtain(sx) { // the curtain's picture: the room's warm light through sheer cloth (folds), and her shadow on it, soft at its edges
    const c = document.createElement('canvas'), W = 512; c.width = c.height = W; const g = c.getContext('2d'), gr = g.createRadialGradient(W * 0.5, W * 0.45, 20, W * 0.5, W * 0.5, W * 0.62);
    gr.addColorStop(0, '#fff0d6'); gr.addColorStop(0.45, '#ffcc8a'); gr.addColorStop(1, '#8a4a22'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    for (let x = 0; x < W; x += 6) { const k = 0.5 + 0.5 * Math.sin(x * 0.09) * Math.sin(x * 0.023 + 1.3); g.fillStyle = `rgba(90,40,10,${(0.05 + 0.1 * k).toFixed(3)})`; g.fillRect(x, 0, 3, W); } // (the folds)
    g.save(); g.translate(sx < 0 ? W * 0.56 : W * 0.44, 0); g.scale(sx < 0 ? 1 : -1, 1); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(28,12,8,0.9)';
    g.beginPath(); g.ellipse(0, 150, 34, 40, -0.15, 0, Math.PI * 2); g.fill(); // her head, a little bowed
    g.beginPath(); g.moveTo(-14, 186); g.bezierCurveTo(-30, 200, -60, 214, -66, 250); g.bezierCurveTo(-74, 300, -70, 380, -66, W); g.lineTo(70, W); g.bezierCurveTo(66, 440, 92, 410, 104, 372);
    g.bezierCurveTo(116, 334, 96, 300, 60, 284); g.bezierCurveTo(40, 268, 30, 230, 18, 188); g.closePath(); g.fill(); // shoulders, back, the belly round under the pod
    g.lineWidth = 22; g.lineCap = 'round'; g.strokeStyle = 'rgba(28,12,8,0.9)'; g.beginPath(); g.moveTo(-40, 236); g.bezierCurveTo(-20, 320, 40, 360, 92, 352); g.stroke(); // her arm, the hand on the pod
    g.restore(); g.filter = 'none';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; },
  // New Game's first frames, ready while the title holds (HQ, 2026-11-07: "QA pinned the 2 s freeze on New Game ... compiling 78 programs";
  // the title's shot holds until the press, so that time is free). The dive's programs were compiled at the title for the screen, but the
  // game draws into the post chain's target, a different key: all of them compiled again on the first frames, with Pod Row's street, built
  // only on the press (a frame of 576 ms and one of 521 after the launch's burn, 3.6 s without it; dev/scenarios/newgame-first.js). So the
  // street is built ahead and the two compiled into that target, a few objects a step (KHR_parallel_shader_compile links them off the
  // thread where the GPU has it); street() takes the built one on the press
  pre: null, warming: null, warmed: false,
  warm() {
    // (part of the launch's burn: off, the first time things appear hitches, its row says)
    if (this.warming || this.warmed || !this.G || !R.composer || Game.state !== 'title' || (typeof Gfx !== 'undefined' && !Gfx.burnOn())) return; const r = R.renderer, laps = this.warmLaps = []; let t0 = performance.now();
    // (it stops when the title's left: the press compiles its own set, and the rest would only compete with the dive's frames)
    const tick = (k) => { laps.push([k, +(performance.now() - t0).toFixed(1)]); if (Game.state !== 'title') return Promise.reject(this); return new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => { t0 = performance.now(); res(); }; ch.port2.postMessage(0); }); }; // (each step's time kept: dev/scenarios/newgame-first.js)
    const run = async () => { await tick('start'); if (!this.pre) { const P = { O: new THREE.Vector3(0, 400, 0), root: new THREE.Group(), f: {} }; this.street(P); this.pre = P; } // (M.O: every memory's set stands there)
      const objs = [...this.G.root.children, ...this.pre.root.children], mats = new Set();
      for (let i = 0; i < objs.length; i += 6) { await tick(i ? 'compile' : 'street'); const rt = r.getRenderTarget(); r.setRenderTarget(R.composer.renderTarget1);
        try { for (const o of objs.slice(i, i + 6)) for (const m of r.compile(o, R.camera, R.scene)) mats.add(m); } catch (e) { /* compiled on the frame instead */ } finally { r.setRenderTarget(rt); } }
      await tick('compile'); for (const m of this.post()) mats.add(m); if (typeof Pencil !== 'undefined' && Pencil.prewarm) for (const m of Pencil.prewarm()) mats.add(m); // (the montage's paper: its two passes, drawn at the press, held the first frame 300 ms)
      // the set's pictures sent to the GPU ahead (the first drawn frame uploaded 50, 118 ms), a few a step; and the intro score's noise and hall
      // made (cached, js/introsound.js: 54 ms at the press), connected to nothing, so nothing is heard
      const tex = new Set(); for (const o of objs) o.traverse((q) => { for (const m of [].concat(q.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) tex.add(v); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) tex.add(u.value); } });
      let k = 0; for (const t of tex) { if (k++ % 4 === 0) await tick(k > 1 ? 'texture' : 'pencil'); try { r.initTexture(t); } catch (e) { /* uploaded on its first frame instead */ } }
      // and their buffers: drawn once, a few objects a step, into a 16 px target with the title's own scene round them (its lights: the keys the
      // frame will use, the programs above already linked), everything else of the set hidden (the first drawn frame sent 196, 70 ms)
      for (let i = 0; i < objs.length; i += 3) { await tick(i ? 'upload' : 'texture'); this.upload(objs.slice(i, i + 3)); }
      await tick('upload'); if (typeof IntroSound !== 'undefined' && typeof Sound !== 'undefined' && Sound.ctx) try { IntroSound.noise(Sound.ctx, 'white'); await tick('white'); IntroSound.noise(Sound.ctx, 'brown'); await tick('brown'); for (const _ of IntroSound.hallSteps(Sound.ctx)) await tick('hall'); laps.push(['hall', +(performance.now() - t0).toFixed(1)]); } catch (e) { /* made at the press instead */ }
      await this.linked(mats);
      this.warmed = !!this.pre; }; // (taken by a press mid-warm: the next title warms a new one)
    this.warming = run().catch((e) => { if (e !== this) console.error('dive warm', e); }).finally(() => { this.warming = null; });
  },
  // the post's passes compiled on a stand-in quad into what each draws into (the last on the screen), as Pencil.prewarm; returns them to wait on
  post() { const r = R.renderer, C = R.composer, out = []; if (!C) return out; const q = this.pq || (this.pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))), was = r.getRenderTarget(), on = C.passes.filter((ps) => ps.enabled);
    try { for (const ps of on) { const t = ps === on[on.length - 1] ? null : C.renderTarget1; for (const v of Object.values(ps)) for (const m of [].concat(v || [])) if (m && m.isMaterial) { q.material = m; r.setRenderTarget(t); for (const x of r.compile(q, R.camera, q)) out.push(x); } } }
    catch (e) { /* compiled on the frame instead */ } finally { r.setRenderTarget(was); } return out; },
  // until every program of a set is linked (KHR_parallel_shader_compile: polled, never waited on; 20 s at most)
  linked(mats) { const r = R.renderer; return new Promise((res) => { const t1 = performance.now(), go = () => { for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); } if (!mats.size || performance.now() - t1 > 20000) res(); else setTimeout(go, 16); }; go(); }); },
  // a few of a set's objects drawn once into a 16 px target, so their buffers and pictures are on the GPU before the frame that shows them (the
  // first drawn frame sent 196, 70 ms): the scene round them as the frame has it (its lights: the keys the frame uses, the programs already
  // linked), every other drawable hidden for the draw (the title's world never drawn offscreen would compile here; their groups stay, so the
  // lights count the same), their roots added if they stand outside the scene
  upload(batch) { const r = R.renderer, rt = r.getRenderTarget(), t = this.t16 || (this.t16 = new THREE.WebGLRenderTarget(16, 16)), mine = new Set(), off = [], cull = [], add = [], show = [];
    for (const o of batch) { let q = o; while (q.parent) q = q.parent; if (q !== R.scene && !add.includes(q)) add.push(q); for (let p = o.parent; p && p !== R.scene; p = p.parent) if (!p.visible) { p.visible = true; show.push(p); } o.traverse((n) => { mine.add(n); if (n.frustumCulled) { n.frustumCulled = false; cull.push(n); } }); }
    for (const g of add) R.scene.add(g); R.scene.traverse((q) => { if (q.material && q.visible && !mine.has(q)) { q.visible = false; off.push(q); } });
    try { r.setRenderTarget(t); r.render(R.scene, R.camera); } catch (e) { /* uploaded on its first frame instead */ }
    finally { for (const q of off) q.visible = true; for (const g of add) R.scene.remove(g); for (const p of show) p.visible = false; for (const q of cull) q.frustumCulled = true; r.setRenderTarget(rt); } },
  street(M) {
    if (window.WGPU && WGPU.Fall) return WGPU.Fall.street(M); // (on WebGPU, Pod Row lit for real: js/webgpu/podrow.js)
    { const P = this.pre; if (P && P.O.equals(M.O)) { M.f.warm = this.warmed; this.pre = null; this.warmed = false; while (P.root.children.length) M.root.add(P.root.children[0]); Object.assign(M.f, P.f); return; } }
    const O = M.O, f = M.f; f.winK = 0.55; const mat = (c) => new THREE.MeshLambertMaterial({ color: c }), dark = mat('#0a0b0e'), darker = mat('#07080a'), trim = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf86').multiplyScalar(0.7) });
    const add = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(O.x + x, O.y + y, O.z + z); m.rotation.set(rx, ry, rz); M.root.add(m); return m; };
    // (C, the prologue brief 2026-11-06: "fine warm rim lines on the pods instead of glowing discs; small hard windows; the two mothers' windows
    // the only big warm shapes"): each pod's top edge toward the street a hair of warm light (one shared line, scaled to its length)
    const rimG = this.rimG || (this.rimG = new THREE.CylinderGeometry(0.03, 0.03, 1, 4)), rimM = this.rimM || (this.rimM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc890').multiplyScalar(0.85) }));
    const pod = (x, y, z, len, r, ry = 0, m = dark) => { const rim = add(new THREE.Mesh(rimG, rimM), x, y + r * 0.9, z + r * 0.48, 0, ry, Math.PI / 2); rim.scale.x = rim.scale.z = 1; rim.scale.y = len + r * 0.6; return add(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 20), m), x, y, z, 0, ry, Math.PI / 2); };
    const port = (x, y, z, r, col, k = 1) => { add(new THREE.Mesh(new THREE.CircleGeometry(r * 0.45, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })), x, y, z); // (a small hard window in its dark frame)
      add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.08, 6, 32), darker), x, y, z + 0.02); };
    // (no ground of its own: the dive's procedural ground runs under the street; a disk read as a black hole from above, 2026-10-14)
    // the two homes: a stack of three pods, the middle one hers (a big round window, the curtain, the shadow), a door below, a porch light
    for (const sx of [-1, 1]) { const x0 = sx * 3.8, z0 = -8;
      pod(x0, 1.7, z0, 3.4, 1.6, 0); pod(x0 + sx * 0.4, 4.6, z0 + 0.1, 3.8, 1.55, 0); pod(x0 - sx * 0.3, 7.4, z0 - 0.2, 2.8, 1.35, 0);
      for (const y of [3.15, 6.05]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.2, 12), darker), x0, y, z0 + 1.0, 0, 0, Math.PI / 2); // (the seams between the pods)
      // (the window stands in front of the pod's curve, which cut a bar across it)
      const cm = new THREE.MeshBasicMaterial({ map: this.curtain(sx), color: new THREE.Color(0.42, 0.42, 0.42) }), win = add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), cm), x0 + sx * 0.4, 4.6, z0 + 1.8);
      add(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 8, 48), trim), x0 + sx * 0.4, 4.6, z0 + 1.82); f[sx < 0 ? 'winL' : 'winR'] = win;
      const glow = glowSprite('#ffb65c', 5, 0.35); glow.position.set(O.x + x0 + sx * 0.4, O.y + 4.6, O.z + z0 + 2.1); M.root.add(glow); f[sx < 0 ? 'glowL' : 'glowR'] = glow;
      const beat = glowSprite('#ffa040', 0.7, 0.8); beat.position.set(O.x + x0 + sx * 0.4 + (sx < 0 ? 0.18 : -0.18), O.y + 4.25, O.z + z0 + 1.9); M.root.add(beat); f[sx < 0 ? 'beatL' : 'beatR'] = beat; // (the pod's glow, through the curtain)
      port(x0 - sx * 1.1, 1.5, z0 + 1.62, 0.55, '#3a2a1c'); port(x0 - sx * 0.3, 7.5, z0 + 1.4, 0.4, '#ffd9a0', 0.7); port(x0 + sx * 1.4, 1.9, z0 + 1.6, 0.35, '#ffd9a0', 0.4);
      add(new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), new THREE.MeshBasicMaterial({ color: '#07080b' })), x0 + sx * 0.6, 1.05, z0 + 1.63); // (the round door)
      const porch = glowSprite('#ffcf86', 0.45, 0.9); porch.position.set(O.x + x0 + sx * 0.6, O.y + 2.2, O.z + z0 + 1.9); M.root.add(porch);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 8), darker), x0 + sx * 2.2, 4.5, z0 + 1.2); } // (a downpipe)
    // the rest of Pod Row: stacks of pods down the street, a lit porthole in some
    let sd = 9; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 22; i++) { const sx = i % 2 ? 1 : -1, x0 = sx * (11 + (i % 3) * 7.5), z0 = -12 - Math.floor(i / 2) * 7, n = 2 + ((i * 7) % 3);
      for (let k = 0; k < n; k++) { const rr = 1.5 - k * 0.1, len = 3 + r() * 1.6, y = 1.6 + k * 2.9; pod(x0 + (r() - 0.5) * 0.8, y, z0, len, rr, (r() - 0.5) * 0.3, r() < 0.5 ? dark : darker);
        if (r() < 0.45) port(x0 + (r() - 0.5) * 1.6, y, z0 + rr + 0.02, 0.35 + r() * 0.2, r() < 0.85 ? '#ffc888' : '#7adae6', 0.5 + r() * 0.5); } }
    // cables strung across the street, small lamps hung on them
    for (const z of [-2, -14, -26]) { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = -10 + 20 * u; pts.push(new THREE.Vector3(O.x + x, O.y + 7.5 - 1.4 * Math.sin(Math.PI * u), O.z + z)); }
      M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2a2c33' }))); for (const u of [0.25, 0.5, 0.75]) { const l = glowSprite('#ffcf86', 0.32, 0.95); l.position.copy(pts[Math.round(u * 24)]).add(new THREE.Vector3(0, -0.25, 0)); M.root.add(l); } }
    // (no light of its own: a light added mid-scene recompiles every lit material in the game, the stall at New Game, 2026-10-14)
  },
  tickStreet(M, t) { if (window.WGPU && WGPU.Fall) return WGPU.Fall.tickStreet(M, t); for (const k of ['beatL', 'beatR']) { const b = M.f[k]; if (!b) continue; const ph = (t * (k === 'beatL' ? 1.08 : 1.15)) % 1, p = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0); b.material.opacity = 0.35 + 0.6 * p; } },
  // ── the opening's song (the user's pick, 2026-10-12: "Juvenile affection plays during the opening cutscene"; 2026-10-13: "give player like
  // 1 second to settle in and realise they are looking at a child birth and the track slowly builds in"): a second into the birth, six
  // seconds of build, then on under the montage in place of its lullaby. music/ is never served (.vercelignore): localhost only for now
  // (its end fades over 6 s, the town's bed already in under it a second after the doors: a 2 s cut read as a cliff, HQ 2026-11-07)
  track: null,
  song(on, at = null, now = false) { const c = Sound.ctx, dest = Sound.musicIn && Sound.musicIn(); // (at: start the song at that second, a partner joining mid-montage; now: stop without the fade)
    if (!on) { const T = this.track; this.track = null; if (T && T.g && c) { T.g.gain.cancelScheduledValues(c.currentTime); T.g.gain.setValueAtTime(T.g.gain.value, c.currentTime); T.g.gain.linearRampToValueAtTime(0, c.currentTime + (now ? 0.05 : 6)); setTimeout(() => { try { T.s.stop(); } catch (e) { /* done */ } }, now ? 100 : 6200); } return; }
    if (this.track || !c || !dest || window.__nosong) return; const T = this.track = { s: null, g: null, t0: at == null ? c.currentTime + 1.0 : c.currentTime - at, asked: c.currentTime };
    fetch('music/' + encodeURIComponent('juvenile affection.mp3')).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => c.decodeAudioData(b)).then((buf) => {
      if (this.track !== T) return; const s = c.createBufferSource(), g = c.createGain(), off = at == null ? 0 : at + (c.currentTime - T.asked) + 0.05, t0 = at == null ? c.currentTime + 1.0 : c.currentTime + 0.05 - off; T.t0 = t0; s.buffer = buf; g.gain.setValueAtTime(0, c.currentTime); g.gain.setValueAtTime(0.0001, Math.max(t0, c.currentTime)); g.gain.linearRampToValueAtTime(0.9, at == null ? t0 + 6 : c.currentTime + 0.5);
      s.connect(g); g.connect(dest); if (at == null) s.start(t0); else s.start(c.currentTime + 0.05, Math.max(0, off)); s.onended = () => { if (this.track === T) this.track = null; }; T.s = s; T.g = g; }).catch(() => { this.track = null; }); },
  playing() { return !!this.track; },
  songT() { const T = this.track, c = Sound.ctx; return T && c ? c.currentTime - T.t0 : null; },
  // ── the montage, birth to marriage, the length of the song (2026-10-13, the user: "The whole cutscene from birth to marriage needs to
  // be the length of the song juvenile affection, screw it being playable ... The tutorial will begin inside the club fight"; earlier:
  // "When juvenile affection reaches it's peak, it's supposed to be their wedding"). The song lifts at 0:47.1 (measured: the short-term
  // loudness climbs from -20 to -15 LUFS there and holds to 1:26), so the wedding begins on it; before it, each memory gets a few seconds,
  // joined at its key moment like a film montage: fast-forwarded under black to there, then played by an autopilot holding the keys a
  // player would, and cut on the song's clock (song time; the song starts a second into the birth) ──
  SLOTS: { birth: [-1, 10], steps: [10, 17], vending: [17, 24], robot: [24, 31], walk: [31, 39], proposal: [39, 47.1], wedding: [47.1, 93.1] },
  // the child's age at each memory (the stamps' dates; the present, at the chapel doors, is 20): the pencil's hand matures on it (js/pencil.js)
  AGES: { birth: 0, steps: 1.05, vending: 6.5, robot: 13.9, walk: 18.2, proposal: 19.3, wedding: 19.6 },
  // the montage's clock: the song's seconds (the birth begins at -1); without the song, the memory's own clock from its slot's start
  montageT(M) { const S = this.SLOTS[M.def.id]; if (!S) return null; const st = this.songT(); return st != null && this.track ? st : S[0] + (M.t - (M.f.joinT || 0)); },
  // the child's age on that clock: the memory's own at its key moment, maturing into the next memory's over the slot's back half, so the
  // cut itself changes nothing (one drawing growing up, not a look per shot)
  ageAt(M) { const S = this.SLOTS[M.def.id], t = this.montageT(M); if (!S || t == null) return null; const ids = Object.keys(this.SLOTS), i = ids.indexOf(M.def.id), a0 = this.AGES[M.def.id], a1 = i + 1 < ids.length ? this.AGES[ids[i + 1]] : 20;
    const u = clamp01((t - S[0]) / (S[1] - S[0])), k = clamp01((u - 0.55) / 0.45); return a0 + (a1 - a0) * k * k * (3 - 2 * k); },
  AUTO: {
    birth: { from: (M) => M.t >= 6.4, drive: (M) => { const f = M.f; if (f.pov && f.cal <= 0 && f.povT > 1.6) f.gaze = 1.3; } },
    steps: { from: (M) => M.t >= 6.5, drive: (M, k) => { const he = Prologue.hero === 'clyde', f = M.f; if (he) { k.hold('KeyW', f.fallT < 0); k.hold('KeyD', f.fallT < 0); } else k.hold('KeyD', M.t < 3); } },
    vending: { from: (M) => M.f.phase === 'run' || M.t > 30, drive: (M, k) => { const f = M.f, me = M.me; if (!me) return;
      if (f.phase !== 'run' && !f.slow) { const sp = Prologue.hero === 'clyde' ? f.portAt : f.sideAt, d = Math.hypot(me.x - sp.x, me.z - sp.z);
        if (d > 0.4) { const fw = new V3().subVectors(Cam.look, Cam.pos); fw.y = 0; fw.normalize(); const r = new V3(-fw.z, 0, fw.x), dx = sp.x - me.x, dz = sp.z - me.z; Input.touchStick = [(dx * r.x + dz * r.z) / d, (dx * fw.x + dz * fw.z) / d]; k.hold('KeyF', false); }
        else { Input.touchStick = [0, 0]; k.hold('KeyF', true); } k.hold('KeyW', false); }
      else { Input.touchStick = [0, 0]; k.hold('KeyF', false); k.hold('KeyW', !f.slow); } } },
    robot: { from: (M) => M.t >= 1.2, drive: (M) => { for (const e of Enemies.list) if (e.alive && e.state === 'attack' && !M.f.apParried) { M.f.apParried = true; Input.press('parry'); }
      if (M.t > 4.5 && !M.f.apKill && !Net.guest_) { const e = Enemies.list.find((q) => q.type === 'brute'); if (e) { M.f.apKill = true; e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'cut' }); } } } },
    walk: { from: (M) => M.t >= 14, drive: (M, k) => { const f = M.f; k.hold('KeyW', f.phase === 'walk'); if (Prologue.hero === 'vee' && f.phase !== 'walk' && !f.apF) { f.apF = true; Input.press('use'); } } },
    proposal: { from: (M) => !M.f.clyde || Math.hypot(M.f.clyde.x - M.f.vee.x, M.f.clyde.z - M.f.vee.z) < 3.2, drive: (M, k) => { const f = M.f; if (!f.clyde) return; const d = Math.hypot(f.clyde.x - f.vee.x, f.clyde.z - f.vee.z);
      k.hold('KeyW', d >= 1.5 && !f.apNear); if (d < 1.5 && !f.apNear) { f.apNear = true; f.apT = M.t; } const he = Prologue.hero === 'clyde';
      if (f.apNear && !he && M.t - f.apT > 1 && !f.apF1) { f.apF1 = true; Input.press('use'); } if (f.apNear && he && M.t - f.apT > 3 && !f.apF2) { f.apF2 = true; Input.press('use'); } } },
    wedding: { from: (M) => M.t >= 2.5, drive: (M, k) => { const f = M.f; k.hold('KeyW', f.phase === 'aisle' || f.phase === 'out'); if (f.line === 2 && !f.apF) { f.apF = true; Input.press('use'); } } },
  },
  join(M, Pro) { const A = this.AUTO[M.def.id]; if (!A) return; M.f.auto = new Set(); let n = 0; while (n++ < 60 * 40 && !A.from(M)) { this.drive(M); Pro.sim(M, 1 / 60); } M.f.joinT = M.t; },
  drive(M) { const A = this.AUTO[M.def.id]; if (!A || !M.f.auto) return; const keys = M.f.auto;
    A.drive(M, { hold: (code, on) => { if (on && !keys.has(code)) { keys.add(code); Input.keys.add(code); for (const a of Input.actionsFor(code)) Input.press(a); } else if (!on && keys.has(code)) { keys.delete(code); Input.keys.delete(code); } } }); },
  release(M) { if (!M || !M.f.auto) return; for (const c of M.f.auto) Input.keys.delete(c); M.f.auto.clear(); Input.touchStick = [0, 0]; },
  // the cut: when the song's clock passes the memory's slot (or, if the song failed, its own clock past the slot's length)
  due(M) { const S = this.SLOTS[M.def.id]; if (!S) return false; const st = this.songT(); return st != null && this.track ? st >= S[1] : M.t - (M.f.joinT || 0) >= S[1] - S[0]; },
};
// nothing of the game drawn while the dive is held for its programs: the title's picture (its own canvas) or the dive's black is over it, and a
// held frame drawn linked whatever wasn't ready at once (the post's 10 on a press before the launch's burn ended, 925 ms, 2026-11-07)
{ const r0 = R.render; R.render = function () { const M = typeof Prologue !== 'undefined' && Prologue.M; if (M && M.f.dv && (!M.f.dv.ready || M.f.dv.covered)) return; return r0.apply(this, arguments); }; }
