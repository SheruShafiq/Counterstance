'use strict';
// ─── The Heart: Tombaugh's black-hole plant on every skyline, and the town's emblem over it (CS-029) ───────────────────
// The canon (PROJECT0, STORY 135): a micro black hole of a mountain's mass, smaller than a nucleus, "fed matter and wrapped in
// radiators"; it bends no light anyone could see. What shows is the plant: the housing out of the ice, the radiator sphere (black: it
// sheds its 36 GW as infrared), the live band round its waist where the light comes through between the containment braces, "every
// two metres. You cut between them. Never through" (Storyboard). Above it the town projects what it is proud of: the black hole as a
// picture, lensed, its disc over and under the shadow, one side Doppler-bright (HQ 2026-10-29, option B: "honest because it is a
// projection"; the image is Interstellar's Gargantua, the user's model for the score, FB-758). Heart.emblem(on) is the story's switch.
// Sizes are the descent's (descent.js: the radiators at 520 m, the beacon at 720 m); each place sets it at its map distance, drawn
// nearer and smaller in proportion (the same angle) so it stays inside the camera's far plane. Settings → The Heart: the emblem's quality, 0 off.
const Heart = {
  // map metres from the plant (descent.js PLACES: chapel 550, club 1270, yard 3300, port 4925; the ring "a kilometre", prologue.js;
  // the rest placed between them on the map's line from the square to the hub and the strip)
  D: { chapel: 550, approach: 900, yard: 3300, ring: 1000, works: 400, strip: 2000, port: 4925, line: 1200, roof: 2580 }, // (the roof: home's, descent.js, 2.6 km)
  Y: 520, R: 90, TOP: 720, E: 900, RS: 60, // (the sphere's centre and radius, the beacon, the emblem's centre and its shadow's radius)
  on: 1, here: 1, k: 1, u: null, mats: null,
  setup() {
    if (this.mats) return this.mats;
    const u = this.u = { uTime: { value: 0 }, uFade: { value: 1 }, uQ: { value: 1 }, uLit: Lit.u, uBlink: { value: 0 }, uCut: { value: 1 } };
    const gpu = window.WGPU && WGPU.Looks.heart(u, this); // (on WebGPU the four written natively, on the same uniforms: js/webgpu/looks.js)
    const sphere = gpu ? gpu.sphere : new THREE.ShaderMaterial({ uniforms: u, fog: false,
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      // the band: white-hot through the gaps, the braces dark against it (2 m apart at any distance: averaged out once a gap is under a pixel);
      // the shell lit by the band near it and seamed in radiator panels; a trace of dull red at its rim, the infrared it lives on
      fragmentShader: `uniform float uLit; uniform float uTime; varying vec3 vP; varying vec3 vN; varying vec3 vW;
        void main(){ float R = ${this.R.toFixed(1)}, lat = asin(clamp(vP.y / R, -1., 1.)) * R, lon = atan(vP.z, vP.x) * R;
          float b = 1. - smoothstep(1.6, 2.8, abs(lat)), s = lon / 2., w = fwidth(s), f = abs(fract(s) - .5);
          float gap = mix(clamp((f - .225) / max(w, 1e-4) + .5, 0., 1.), .55, clamp(w * 1.5 - .5, 0., 1.));
          float spill = exp(-abs(lat) / 7.), pl = fwidth(lat) + fwidth(lon), seam = pl > 2. ? 0. : (1. - smoothstep(0., pl * 1.5 + .05, abs(fract(lat / 7.) - .5) * 7. - 3.35)) + (1. - smoothstep(0., pl * 1.5 + .05, abs(fract(lon / 9.) - .5) * 9. - 4.35));
          vec3 V = normalize(cameraPosition - vW); float rim = pow(1. - abs(dot(normalize(vN), V)), 3.);
          float hum = .92 + .08 * sin(uTime * 2.1 + lon * .05);
          vec3 c = b * gap * vec3(1.7, 1.3, .92) * hum + b * (1. - gap) * vec3(.32, .16, .07) + (spill * (.012 + .05 * min(seam, 1.)) * hum) * vec3(1., .5, .2) + rim * vec3(.035, .006, .002);
          gl_FragColor = vec4(c * max(uLit, .3 * b), 1.); }` }); // (a parry's dark leaves the band at 30%: the bare plant, what stands when the town's picture drops)
    // the housing: black, its top warmed by the band above it (what draws its silhouette against the stars)
    const dark = gpu ? gpu.dark : new THREE.ShaderMaterial({ uniforms: u, fog: false,
      vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vY = (modelMatrix * vec4(position, 1.)).y / length(modelMatrix[1].xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uLit; varying float vY; void main(){ gl_FragColor = vec4(vec3(.006, .006, .007) + vec3(.045, .019, .007) * exp(-(${this.Y.toFixed(1)} - vY) / 45.) * uLit, 1.); }` });
    const blink = new THREE.MeshBasicMaterial({ color: '#ff3a2a', fog: false }); blink.userData.c = new THREE.Color('#ff3a2a').multiplyScalar(2.2); // (the aviation lights: blinked in frame(), by Lit.k too)
    const white = Lit.track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1dc').multiplyScalar(2.4), fog: false }), 'color');
    // the projector's beam: a thin cone from the lens on the mast's top all the way up into the picture's base, so the eye joins the two
    // (HQ 2026-10-29: "so the emblem can never be read as a real black hole in the sky"); hot at the lens, a faint haze up its length,
    // soft at its edges (seen through more of it face on), brightening again where it lands
    const beam = gpu ? gpu.beam : new THREE.ShaderMaterial({ uniforms: u, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vW; void main(){ vY = uv.y; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uFade; uniform float uCut; varying float vY; varying vec3 vN; varying vec3 vW;
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.5);
          float b = .11 + .5 * exp(-vY / .025) + .14 * smoothstep(.8, 1., vY);
          gl_FragColor = vec4(vec3(1., .66, .34) * b * f * uFade * uCut, 1.); }` });
    // The emblem: one camera-facing quad, the picture in units of the shadow's radius. The shadow; the photon ring hugging it; the disc
    // nearly edge-on, its near half across the shadow, its far half hidden behind it and lensed into the arc over the top (and a thinner
    // one under); the stars behind lensed toward an Einstein ring (quality 1); the approaching side brighter and whiter, the receding
    // side dim and red (beaming ~D³). A scan line drifts up through it every few seconds: a display, not a thing in the sky.
    const emblem = gpu ? gpu.emblem : new THREE.ShaderMaterial({ uniforms: u, fog: false, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform float uFade; varying vec2 vQ; void main(){ vQ = position.xy; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.);
        float s = length(modelMatrix[0].xyz); gl_Position = projectionMatrix * (c + vec4(position.xy * s, 0., 0.)); }`,
      fragmentShader: `uniform float uTime; uniform float uFade; uniform float uQ; uniform float uCut; varying vec2 vQ;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
        vec3 heat(float t){ return vec3(1., .3 + .55 * smoothstep(0., 1.2, t), .08 + .8 * smoothstep(.6, 2., t)) * t; }
        float disc(float r, float a, float t){ float m = smoothstep(1.25, 1.42, r) * (1. - smoothstep(2.6, 3.9, r)); if (m <= 0.) return 0.;
          float sw = a - t * .5 / pow(r, 1.5), n = vn(vec2(r * 7., sw * 5.)); if (uQ > .5) n = n * .6 + .4 * vn(vec2(r * 19., sw * 13.));
          return m * pow(1.42 / r, 1.8) * (.55 + .7 * n); }
        void main(){ vec2 q = vQ; float rho = length(q), edge = 1. - smoothstep(3.3, 4.2, rho); if (edge <= 0.) discard;
          float t = uTime, sinI = .085; vec3 c = vec3(0.);
          // the lensed sky: a source at β = θ(1 - θE²/θ²) behind, brightened toward the Einstein ring
          if (uQ > .5 && rho > 1.) { vec2 b = q * (1. - 2.3 / (rho * rho)); vec2 g = b * 9., gi = floor(g); float h = h21(gi), d = length(fract(g) - .5 - (vec2(h21(gi + 7.), h21(gi + 3.)) - .5) * .6);
            c += vec3(.75, .8, 1.) * step(.9, h) * smoothstep(.09, 0., d) * .55 * min(1.6, 1.4 / abs(rho * rho - 2.3) + .3); }
          // the arcs: the far half over the top, the near half's underside below, thinner
          float a = atan(q.y, q.x), dop = 1. - .3 * q.x / max(rho, 1.), up = .5 + .5 * smoothstep(-.35, .55, q.y / rho);
          float arc = smoothstep(1.01, 1.06, rho) * exp(-(rho - 1.06) * 2.3) * up, ar = 1.42 + (rho - 1.06) * 2.2;
          c += heat(2.3 * arc * disc(clamp(ar, 1.43, 3.8), -a, t) / .9 * pow(dop, 3.));
          // the disc itself: u along it, v its depth (the image squashed by the inclination); the near half (v < 0) crosses the shadow
          float v = q.y / sinI, rd = length(vec2(q.x, v)), dd = 1. - .3 * q.x / max(rd, .01) * sqrt(1.42 / max(rd, 1.42));
          float m = disc(rd, atan(v, q.x), t) * (v < 0. || rho > 1. ? 1. : 0.);
          c += heat(1.5 * m * pow(dd, 3.));
          // the photon ring, a hair outside the shadow
          c += vec3(1., .8, .55) * exp(-pow((rho - 1.02) / .012, 2.)) * .5 * (.7 + .3 * dop);
          float shadow = (1. - smoothstep(.985, 1.005, rho)) * clamp(1. - m * 2., 0., 1.);
          float scan = exp(-pow((fract(t * .16) * 9. - 4.5 - q.y) / .05, 2.)) * .12 * step(.002, max(c.r, .0));
          float fl = .97 + .03 * vn(vec2(t * 7., 0.));
          gl_FragColor = vec4((c * fl + c * scan) * .52 * edge * uFade * uCut, shadow * edge * uFade * uCut); }` });
    return (this.mats = { sphere, dark, blink, white, beam, emblem });
  },
  // the plant and the emblem in one place: on the bearing of (x, z) from the place's origin, at the map distance of that place; emblem false:
  // a place whose hour is past the town's picture going out (the roof, Day 3 00:17: cut at 21:30, for good)
  place(G, x, z, id, emblem = true) {
    this.here = emblem ? 1 : 0;
    const M = this.setup(), D = this.D[id] || 1500, Dr = Math.min(D, 330), k = Dr / D, a = Math.atan2(z, x), root = new THREE.Group();
    root.position.set(Math.cos(a) * Dr, 0, Math.sin(a) * Dr); root.scale.setScalar(k); root.name = 'heart';
    const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.frustumCulled = false; root.add(m); return m; };
    add(new THREE.CylinderGeometry(46, 115, 470, 20, 1), M.dark, 0, 235, 0); // (the housing out of the ice, the crag the descent dives past)
    add(new THREE.CylinderGeometry(this.R * .62, 46, 40, 20, 1, true), M.dark, 0, this.Y - this.R + 18, 0);
    add(new THREE.SphereGeometry(this.R, 72, 36), M.sphere, 0, this.Y, 0);
    add(new THREE.CylinderGeometry(1.2, 3, this.TOP - this.Y - this.R, 6), M.dark, 0, (this.TOP + this.Y + this.R) / 2, 0);
    add(new THREE.SphereGeometry(3.2, 10, 6), M.white, 0, this.TOP, 0);
    for (let i = 0; i < 4; i++) for (const h of [120, 300]) { const b = i * TAU / 4 + (h > 200 ? .4 : 0), r = 115 - h * .147; add(new THREE.SphereGeometry(2.4, 8, 5), M.blink, Math.cos(b) * r, h, Math.sin(b) * r); }
    const bh = this.E - 1.12 * this.RS - this.TOP - 3.5; add(new THREE.CylinderGeometry(this.RS * .42, 1.1, bh, 16, 1, true), M.beam, 0, this.TOP + 3.5 + bh / 2, 0); // (from the lens over the beacon into the arc under the shadow)
    const e = add(new THREE.PlaneGeometry(8.4, 8.4), M.emblem, 0, this.E, 0); e.scale.setScalar(this.RS); e.renderOrder = 2; this.emblemMesh = e;
    G.add(root); this.root = root; this.frame(0); return root;
  },
  // the story's switch: the town's picture over the plant, on or off (the plant itself never goes out); a second and a half to fade
  emblem(on) { this.on = on ? 1 : 0; },
  // The emblem is the town's overlay (PROJECT0 §2, §8: Tombaugh's beauty is a projection, and a parry's lights-out is that overlay
  // dropping, rule 3), so it does not dim with the world: it cuts out whole while the parry's dark holds, the bare plant left standing,
  // and stutters back on with the lights (HQ 2026-10-29). Clyde's parries keep the lights on by default, so his leave it up.
  cut: 1, back: 0,
  cutFrame(dt) {
    const off = Lit.k < 0.9;
    if (off) { this.cut = 0; this.back = 0.16; return; }
    if (this.back > 0) { this.back = Math.max(0, this.back - dt); this.cut = (this.back * 1000 / 32 | 0) % 2 ? 0 : 1; return; } // (three blinks back, 32 ms each)
    this.cut = 1;
  },
  frame(dt) {
    if (!this.u) return; const q = Settings.get('heart') ?? 1, u = this.u;
    u.uTime.value = (u.uTime.value + dt) % 600; u.uQ.value = q; this.cutFrame(dt); u.uCut.value = this.cut;
    const want = this.on * this.here * (q > 0 ? 1 : 0); this.k += clamp(want - this.k, -dt / 1.5, dt / 1.5); if (!dt) this.k = want; u.uFade.value = this.k * Math.min(1, q * 2);
    if (this.emblemMesh) this.emblemMesh.visible = this.k > 0.002 && this.cut > 0;
    this.mats.blink.color.copy(this.mats.blink.userData.c).multiplyScalar(((u.uTime.value % 1.6) < .22 ? 1 : .06) * Lit.k);
  },
};
