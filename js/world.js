// ─── Counterstance 3D · rooftops of a burning city ──────────────────────────
'use strict';

const World = {
  HALF: 22,            // playable half-extent (metres)
  boxes: [],           // solid AABBs {x0,x1,y0,y1,z0,z1}
  wind: -1.2, windTarget: -1.2,
  lightning: 0, storm: 0, time: 0, fogDensity: 0.011, fogColor: new THREE.Color(0.16, 0.08, 0.13),
  moonCut: 0,
  fires: [], lanterns: [],
  sky: null, rain: null, moon: null, moonB: null, clouds: [], tear: null,

  build() {
    const G = R.world;
    this.boxes = [];
    const H = this.HALF;
    // ── the rooftop floor
    const floorTex = this.roofTexture();
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(10, 10);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(H * 2 + 6, H * 2 + 6), new THREE.MeshStandardMaterial({ color: '#5a4a5c', map: floorTex, roughness: 0.7, metalness: 0.0 }));
    floor.rotation.x = -Math.PI / 2; G.add(floor);
    // parapet
    const wallMat = new THREE.MeshLambertMaterial({ color: '#241a26' });
    const capMat = Lit.track(new THREE.MeshLambertMaterial({ color: '#3a2a34', emissive: '#40140a' }), 'emissive');
    for (const [x, z, w, d] of [[0, -H - 0.4, H * 2 + 1.6, 0.8], [0, H + 0.4, H * 2 + 1.6, 0.8], [-H - 0.4, 0, 0.8, H * 2 + 1.6], [H + 0.4, 0, 0.8, H * 2 + 1.6]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), wallMat); m.position.set(x, 0.55, z); G.add(m);
      const c = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.12, d + 0.2), capMat); c.position.set(x, 1.16, z); G.add(c);
    }
    for (let i = -H; i <= H; i += 4) for (const [x, z] of [[i, -H - 0.4], [i, H + 0.4], [-H - 0.4, i], [H + 0.4, i]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), wallMat); p.position.set(x, 1.1, z); G.add(p);
    }
    // ── structures you can fight on
    const defs = [
      { x: -9, z: -6, w: 5, d: 5, h: 2.4 },
      { x: 10, z: 5, w: 6, d: 4, h: 3.2 },
      { x: 4, z: -14, w: 8, d: 3, h: 1.6 },
      { x: -12, z: 12, w: 4, d: 4, h: 4.2 },
      { x: 14, z: -12, w: 3.5, d: 3.5, h: 5.2 },
    ];
    const winTex = null;
    this.cityMats = { body: makeCityMat('#261c2a', 1), far: makeCityMat('#1c1420', 1), roof: makeCityMat('#140e16', 0) };
    for (const d of defs) this.structure(G, d, winTex);
    // ── lanterns strung between posts
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, r = 16 + (i % 3) * 3;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.boxes.some((b) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)) continue;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), wallMat); post.position.set(x, 1.7, z); G.add(post);
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), Lit.track(new THREE.MeshBasicMaterial({ color: '#ff5a3a' }), 'color')); lan.scale.y = 1.3; lan.position.set(x, 3.0, z); G.add(lan);
      this.lanterns.push(lan);
    }
    // ── the city
    this.city(G, winTex);
    this.skyAndWeather();
  },

  structure(G, d, winTex) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(d.w, d.h, d.d), this.cityMats.body); body.position.set(d.x, d.h / 2, d.z); G.add(body);
    // flat walkable top with flared eaves
    const top = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.2, 0.16, d.d + 0.2), new THREE.MeshLambertMaterial({ color: '#3a2a36' })); top.position.set(d.x, d.h - 0.08, d.z); G.add(top);
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(d.w, d.d) * 0.78, Math.max(d.w, d.d) * 0.62, 0.35, 4, 1, true), new THREE.MeshLambertMaterial({ color: '#281c26', side: THREE.DoubleSide }));
    eave.rotation.y = Math.PI / 4; eave.scale.set(d.w / Math.max(d.w, d.d), 1, d.d / Math.max(d.w, d.d)); eave.position.set(d.x, d.h - 0.35, d.z); G.add(eave);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.24, 0.03, d.d + 0.24), Lit.track(new THREE.MeshBasicMaterial({ color: '#e0703a' }), 'color')); trim.position.set(d.x, d.h + 0.005, d.z); G.add(trim);
    this.boxes.push({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, y0: 0, y1: d.h, z0: d.z - d.d / 2, z1: d.z + d.d / 2 });
  },

  city(G, winTex) {
    // instanced towers & pagodas at street level, far below and around
    const N = 380;
    const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0);
    const inst = new THREE.InstancedMesh(bg, this.cityMats.far, N);
    const roofG = new THREE.ConeGeometry(0.75, 0.45, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, 0.225, 0);
    const roofs = new THREE.InstancedMesh(roofG, this.cityMats.roof, N * 3);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), p = new V3();
    let ri = 0;
    for (let i = 0; i < N; i++) {
      const a = rand(0, TAU), r = rand(34, 240);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const w = rand(4, 14), d = rand(4, 14);
      const top = rand(-26, 12) + (r > 120 ? rand(0, 24) : 0);
      const base = -40;
      q.setFromAxisAngle(new V3(0, 1, 0), rand(-0.3, 0.3));
      p.set(x, base, z); s.set(w, top - base, d);
      m.compose(p, q, s); inst.setMatrixAt(i, m);
      // pagoda tiers on some
      const tiers = chance(0.35) ? randi(2, 4) : 1;
      let tw = Math.max(w, d) * 1.15, ty = top;
      for (let k = 0; k < tiers && ri < N * 3; k++) {
        p.set(x, ty, z); s.set(tw, tw * 0.34, tw); m.compose(p, q, s); roofs.setMatrixAt(ri++, m);
        ty += tw * 0.2; tw *= 0.74;
      }
      if (r > 70 && chance(0.14)) this.fires.push({ x, y: top + 0.3, z, s: rand(3, 6) });
    }
    roofs.count = ri;
    G.add(inst, roofs);
    // the burning streets: a glow sheet far below, seen past the parapet
    const street = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), Lit.track(new THREE.MeshBasicMaterial({ color: '#ff5a24', transparent: true, opacity: 0.35, fog: true }), 'color'));
    street.rotation.x = -Math.PI / 2; street.position.y = -38; G.add(street);
    // fires: flame billboards + a couple of real lights
    const flameMat = Lit.shader(new THREE.ShaderMaterial({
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
    this.flameMat = flameMat;
    const fg = new THREE.PlaneGeometry(1, 1); fg.translate(0, 0.5, 0);
    for (const f of this.fires) { const fm = new THREE.Mesh(fg, flameMat); fm.position.set(f.x, f.y - 0.5, f.z); fm.scale.set(f.s * 1.4, f.s * 2.2, 1); G.add(fm); }
    this.fireLights = []; // fire glow comes from the flames, windows and street sheet — point lights hot-spotted the parapet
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
    const N = 5000, pos = new Float32Array(N * 6), seed = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const x = rand(-30, 30), y = rand(0, 30), z = rand(-30, 30); pos.set([x, y, z, x, y, z], i * 6); seed[i * 2] = 0; seed[i * 2 + 1] = 1; }
    const end = new Float32Array(N * 2); for (let i = 0; i < N; i++) { end[i * 2] = 0; end[i * 2 + 1] = 1; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.rainMat = Lit.shader(new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uCam: { value: new V3() }, uWind: { value: 0 }, uAmt: { value: 0.5 } },
      vertexShader: `attribute float aEnd; uniform float uTime; uniform vec3 uCam; uniform float uWind, uAmt; varying float vA;
        void main(){ vec3 p = position; float sp = 22.0 + fract(p.x * 13.1) * 8.0;
          p.y = mod(p.y - uTime * sp, 30.0) - 12.0; p.x += uWind * (p.y + 12.0) * 0.05;
          p.x = mod(p.x - uCam.x + 30.0, 60.0) - 30.0 + uCam.x; p.z = mod(p.z - uCam.z + 30.0, 60.0) - 30.0 + uCam.z; p.y += uCam.y;
          p += aEnd * vec3(uWind * 0.03, 0.55, 0.0);
          vA = step(fract(position.z * 7.31), uAmt) * (0.25 + aEnd * 0.35);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uLit; varying float vA; void main(){ if (vA <= 0.0) discard; gl_FragColor = vec4(0.72, 0.74, 0.9, vA * uLit); }`,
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
    let best = 0;
    for (const b of this.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= fromY + 0.05 && b.y1 > best) best = b.y1;
    return best;
  },
  // move a vertical cylinder {x,y,z,vx,vy,vz,r,h}; returns contact flags
  moveBody(b, dt) {
    const res = { ground: false, wall: false, wallN: [0, 0], ceil: false };
    const H = this.HALF;
    // horizontal
    b.x += b.vx * dt; b.z += b.vz * dt;
    for (const k of this.boxes) {
      if (b.y + b.h <= k.y0 || b.y >= k.y1 - 0.02) continue;
      const cx = clamp(b.x, k.x0, k.x1), cz = clamp(b.z, k.z0, k.z1);
      let dx = b.x - cx, dz = b.z - cz; const d = Math.hypot(dx, dz);
      if (d < b.r) {
        if (d < 1e-5) { // centre inside: push out along the shallowest axis
          const px = Math.min(b.x - k.x0, k.x1 - b.x), pz = Math.min(b.z - k.z0, k.z1 - b.z);
          if (px < pz) { dx = b.x - k.x0 < k.x1 - b.x ? -1 : 1; dz = 0; } else { dz = b.z - k.z0 < k.z1 - b.z ? -1 : 1; dx = 0; }
          b.x += dx * (px + b.r); b.z += dz * (pz + b.r);
        } else { const push = (b.r - d) / d; b.x += dx * push; b.z += dz * push; dx /= d; dz /= d; }
        const vn = b.vx * dx + b.vz * dz; if (vn < 0) { b.vx -= dx * vn; b.vz -= dz * vn; }
        res.wall = true; res.wallN = [dx, dz];
      }
    }
    // arena edge
    for (const [ax, sgn] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
      const lim = H - b.r;
      if (sgn * b[ax] > lim) { b[ax] = sgn * lim; const vk = 'v' + ax; if (sgn * b[vk] > 0) b[vk] = 0; res.wall = true; res.wallN = ax === 'x' ? [-sgn, 0] : [0, -sgn]; }
    }
    // vertical
    const prevY = b.y;
    b.y += b.vy * dt;
    const gy = this.groundAt(b.x, b.z, prevY);
    if (b.y <= gy && b.vy <= 0) { b.y = gy; b.vy = 0; res.ground = true; }
    for (const k of this.boxes) { // head bump
      if (b.vy > 0 && b.x > k.x0 && b.x < k.x1 && b.z > k.z0 && b.z < k.z1 && prevY + b.h <= k.y0 && b.y + b.h > k.y0) { b.y = k.y0 - b.h; b.vy = 0; res.ceil = true; }
    }
    return res;
  },
  // segment blocked by a structure? (line of sight)
  losClear(x1, y1, z1, x2, y2, z2) {
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1, z2 - z1) / 0.4);
    for (let i = 1; i < n; i++) {
      const u = i / n, x = lerp(x1, x2, u), y = lerp(y1, y2, u), z = lerp(z1, z2, u);
      for (const b of this.boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y > b.y0 && y < b.y1) return false;
    }
    return true;
  },
  clampInside(x, z, m = 1) { const H = this.HALF - m; return [clamp(x, -H, H), clamp(z, -H, H)]; },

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
    for (const L of this.fireLights) L.intensity = 800 + Math.sin(this.time * 7 + L.position.x) * 150 + Math.random() * 120;
    for (const l of this.lanterns) l.rotation.z = Math.sin(this.time * 1.7 + l.position.x) * 0.15 + this.wind * 0.02;
    this.tear.material.opacity = FX.skyTear; this.tear.position.copy(cam);
    // lightning also lights the ground
    this.fogColor.setRGB(0.16 + this.lightning * 0.25, 0.08 + this.lightning * 0.25, 0.13 + this.lightning * 0.35);
    // embers rise from the streets, smoke drifts from the fires
    for (let i = 0; i < 2 + intensity * 3; i++) if (chance(dt * 22)) FX.ember(cam.x + rand(-18, 18), rand(-2, 1), cam.z + rand(-18, 18), { vy: rand(1.2, 3.2), color: chance(0.8) ? COL.ember : COL.gold });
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
    for (let y = 4; y < 128; y += 10) for (let x = 4; x < 128; x += 9) if (Math.random() < 0.18) { g.fillStyle = Math.random() < 0.7 ? '#ff8a40' : '#ffcf7a'; g.globalAlpha = rand(0.3, 1); g.fillRect(x, y, 4, 6); }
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
