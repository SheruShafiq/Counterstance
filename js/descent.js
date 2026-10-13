// ─── Counterstance · the descent: from the title's Pluto down into Pod Row (CS-030), localhost only until approved ───────────────────
// The user, 2026-10-13: the previs was "too honest, the camera is going down very literally and very literally travelling that
// distance, whereas most games and movies imply alot of tricks to convey the scale and distance ... I think we can achieve much higher
// visual fidelity that way"; "Just do it, I'll test it in localhost"; "Only approved issues are visible to production". So, film tricks:
// the title punches its long lens at Tombaugh's light and flashes out (js/title.js); here, out of that flash, a matte painting of the
// town at night (one big canvas, painted once: the shore, every dome's windows, the streets' lamps, the Heart's glow, the bay, the gate
// line) under haze cards that rush past at four heights (parallax), a few real landmarks standing out of the painting (the Heart's
// rock and its beacon, the domes' rims, the gate's ring far out on the ice), the lens widening as the ground comes up, and the fall
// landing on the windows' street set, where the memory goes on as before. The places are the map's (dev/maps/tombaugh-places.js,
// approved 2026-10-12): metres, x east, y north; here x/z with z = -north, Pod Row's street at the set's origin.
'use strict';

const Descent = {
  on() { return DEV_HOST && (!navigator.webdriver || !!window.__descent) && typeof Prologue !== 'undefined' && Prologue.on(); }, // (not under the harness, its scripts time the windows as they were, unless a scenario asks: window.__descent)
  T: 7.4, LAND: 5.6, // (the whole move; the fall's part, the rest the tilt up to the windows)
  PLACES: { heart: [-100, 0, 330], chapel: [-620, -180, 230], club: [-1240, 560, 210], home: [-1900, 1850, 300], yard: [-900, 3200, 380], hub: [-60, -950, 200], depot: [-2900, -420, 160], port: [-5000, -500, 420] },
  SHORE: [[60, -4200], [10, -2600], [-60, -1500], [40, -700], [180, -200], [200, 250], [40, 700], [-40, 1600], [-20, 2600], [-80, 3600], [-30, 4600]],
  // ── the painting: Tombaugh at night from above, 12 km square, the town's light its whole picture ──
  plate(px) {
    const S = 12000, X0 = -6800, Y1 = 6800, k = px / S, c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
    const P = (x, y) => [(x - X0) * k, (Y1 - y) * k]; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // the land (upland, dark) and the ice (the heart's plain, cold, its cells faintly drawn), the shore between them
    g.fillStyle = '#050608'; g.fillRect(0, 0, px, px);
    g.beginPath(); const sh = this.SHORE.map(([x, y]) => P(x, y)); g.moveTo(sh[0][0], px); for (const [x, y] of sh) g.lineTo(x, y); g.lineTo(sh[sh.length - 1][0], 0); g.lineTo(px, 0); g.lineTo(px, px); g.closePath(); g.fillStyle = '#0b0f17'; g.fill();
    g.save(); g.clip(); g.strokeStyle = 'rgba(120,140,170,0.07)'; g.lineWidth = Math.max(1, px / 2048);
    for (let i = 0; i < 260; i++) { const cx = rnd() * px, cy = rnd() * px, r = (20 + rnd() * 40) * px / 1000; g.beginPath(); for (let j = 0; j <= 7; j++) { const a = j / 7 * Math.PI * 2 + i; g.lineTo(cx + Math.cos(a) * r * (0.8 + 0.3 * rnd()), cy + Math.sin(a) * r * (0.8 + 0.3 * rnd())); } g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(150,160,180,0.25)'; g.lineWidth = Math.max(1.5, px / 1600); g.beginPath(); sh.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, col, a) => { const [cx, cy] = P(x, y), rr = r * k, gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.35, `rgba(${col},${a * 0.35})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); };
    const dot = (x, y, s, col) => { const [cx, cy] = P(x, y); g.fillStyle = col; g.fillRect(cx, cy, s, s); };
    const lamps = (pts, step, col, s = 1.6) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay); for (let d = 0; d < L; d += step) dot(ax + (bx - ax) * d / L, ay + (by - ay) * d / L, s * px / 4096, col); } };
    // the bay the Heart boils into the ice, and the Heart over it
    glow(500, -50, 1300, '255,140,60', 0.22); glow(-100, 0, 700, '255,190,120', 0.5); glow(-100, 0, 160, '255,236,200', 1);
    // each dome: a faint rim of glass, and inside it its town: streets in a grid, windows along them, in its own colours
    const town = (id, cols, dens) => { const [x0, y0, r] = this.PLACES[id], [cx, cy] = P(x0, y0);
      g.strokeStyle = 'rgba(255,207,134,0.22)'; g.lineWidth = Math.max(1, px / 3000); g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2); g.stroke();
      const step = 26; for (let gx = -r; gx <= r; gx += step) for (let gy = -r; gy <= r; gy += step) { if (gx * gx + gy * gy > r * r * 0.9) continue;
        const onX = rnd() < 0.5; for (let q = 0; q < dens; q++) { const u = rnd() * step, x = x0 + gx + (onX ? u : 0), y = y0 + gy + (onX ? 0 : u); if ((x - x0) ** 2 + (y - y0) ** 2 > r * r * 0.92) continue; dot(x, y, (rnd() < 0.08 ? 2.2 : 1.2) * px / 4096, cols[(rnd() * cols.length) | 0]); } }
      glow(x0, y0, r * 1.2, '255,180,110', 0.08); };
    const WARM = ['rgba(255,190,120,0.9)', 'rgba(255,214,160,0.85)', 'rgba(255,160,90,0.8)', 'rgba(255,240,220,0.7)'];
    town('home', WARM, 5); town('chapel', ['rgba(255,226,180,0.9)', 'rgba(255,200,140,0.8)'], 4); town('club', ['rgba(255,90,140,0.9)', 'rgba(122,218,230,0.9)', 'rgba(255,190,120,0.8)'], 7);
    town('yard', ['rgba(255,180,110,0.5)', 'rgba(200,170,140,0.4)'], 1); town('hub', ['rgba(207,232,255,0.9)', 'rgba(255,214,160,0.7)'], 4); town('depot', ['rgba(122,218,230,0.8)'], 3); town('port', ['rgba(207,232,255,0.8)', 'rgba(255,200,140,0.6)'], 2);
    // the Lower Ring's market all the way round the Heart (over the bay on its bridge), the Long Streets' neon up to the Lanterns
    { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2; pts.push([-100 + 1000 * Math.cos(a), 1000 * Math.sin(a)]); } lamps(pts, 9, 'rgba(255,207,134,0.95)', 2.4); }
    lamps([[-620, -180], [-700, -50], [-950, 250], [-1150, 480], [-1240, 560]], 6, 'rgba(255,90,140,0.95)', 2.6); lamps([[-610, -170], [-690, -40], [-940, 260], [-1140, 490]], 7, 'rgba(122,218,230,0.85)', 2);
    // the old strip along the cliff's edge: alive in the south, dying north; LOVE TOWN's last pink at its end
    lamps([[-40, 650], [-60, 1600]], 5, 'rgba(255,214,160,0.95)', 2.4); lamps([[-60, 1600], [-40, 2600], [-90, 3500]], 22, 'rgba(255,170,110,0.35)', 1.6); glow(-90, 3500, 120, '255,79,134', 0.5);
    // roads between the domes, the old road out to the port, and the gate line running east off the edge
    for (const [a, b] of [['home', 'club'], ['home', 'yard'], ['chapel', 'hub'], ['home', 'depot'], ['depot', 'port'], ['yard', 'heart']]) { const A = this.PLACES[a], B = this.PLACES[b]; lamps([[A[0], A[1]], [B[0], B[1]]], 14, 'rgba(255,200,140,0.7)', 1.8); }
    lamps([[-60, -950], [6000, -1000]], 40, 'rgba(255,214,160,0.9)', 3);
    // the heart's rim: other towns strung along it, far off (the title's lights, seen from here)
    for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, x = 4200 + Math.cos(a) * 9000, y = 1800 + Math.sin(a) * 14000; if (x > X0 && x < X0 + S && y < Y1 && y > Y1 - S && rnd() < 0.5) dot(x, y, 1.4 * px / 4096, 'rgba(255,180,110,0.6)'); }
    g.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, S, cx: X0 + S / 2, cy: Y1 - S / 2 };
  },
  haze(px = 512) { // a sheet of thin haze, clouded, transparent at its edges
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), img = g.createImageData(px, px); let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const N = 24, grid = Array.from({ length: N * N }, r), sm = (x) => x * x * (3 - 2 * x), at = (x, y) => grid[((y % N + N) % N) * N + ((x % N + N) % N)];
    const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi); return at(xi, yi) * (1 - u) * (1 - v) + at(xi + 1, yi) * u * (1 - v) + at(xi, yi + 1) * (1 - u) * v + at(xi + 1, yi + 1) * u * v; };
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const u = x / px * 6, v = y / px * 6, f = n(u, v) * 0.6 + n(u * 2.3, v * 2.3) * 0.3 + n(u * 5, v * 5) * 0.1, e = Math.min(x, y, px - x, px - y) / (px * 0.25), a = Math.max(0, f - 0.42) * 2.4 * Math.min(1, e);
      const i = (y * px + x) * 4; img.data[i] = 150; img.data[i + 1] = 170; img.data[i + 2] = 210; img.data[i + 3] = Math.min(255, a * 255); }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  },
  // ── the set: the painting under the street, the haze over it, the landmarks out of it ──
  build(M) {
    const O = M.O, H = this.PLACES.home, toS = (x, y) => [O.x + (x - H[0]), O.z - (y - H[1])], phone = typeof Touch !== 'undefined' && Touch.on;
    const p = this.plate(phone ? 2048 : 4096), [px, pz] = toS(p.cx, p.cy), plate = new THREE.Mesh(new THREE.PlaneGeometry(p.S, p.S), new THREE.MeshBasicMaterial({ map: p.t }));
    plate.rotation.x = -Math.PI / 2; plate.position.set(px, O.y - 0.6, pz); M.root.add(plate);
    const ht = this.haze(), cards = [];
    for (const [h, op, s] of [[5200, 0.2, 16000], [3100, 0.17, 11000], [1700, 0.14, 7000], [800, 0.11, 3600]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: ht, transparent: true, depthWrite: false, opacity: 0, color: '#9fb0cc' }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = h * 0.001; m.position.set(O.x + (h % 700) - 350, O.y + h, O.z - (h % 500)); M.root.add(m); cards.push({ m, h, op }); }
    const glowSpr = (col, size, op, x, y, z) => { const sp = glowSprite(col, size, op); sp.position.set(x, y, z); M.root.add(sp); return sp; }; // (prologue.js's soft sprite)
    // the Heart: its rock, standing 600 m over the town, its radiators lit, its beacon
    { const [hx, hz] = toS(this.PLACES.heart[0], this.PLACES.heart[1]), rock = new THREE.Mesh(new THREE.BoxGeometry(90, 620, 90), new THREE.MeshBasicMaterial({ color: '#0b0a0c' })); rock.position.set(hx, O.y + 310, hz); rock.rotation.y = 0.3; M.root.add(rock);
      for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(2, 40, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3a').multiplyScalar(0.8) })); f.position.set(hx + 50, O.y + 520, hz - 60 + i * 13); M.root.add(f); }
      glowSpr('#ffb65c', 900, 0.5, hx, O.y + 640, hz); glowSpr('#fff1dc', 160, 1, hx, O.y + 640, hz); }
    // the domes' rims, standing up out of the painting (Pod Row's is the one the fall goes through)
    for (const id of ['home', 'chapel', 'club', 'hub', 'yard']) { const [x, y, r] = this.PLACES[id], [dx, dz] = toS(x, y), ring = new THREE.Mesh(new THREE.TorusGeometry(r, Math.max(0.6, r * 0.006), 6, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf86').multiplyScalar(0.9), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = Math.PI / 2; ring.position.set(dx, O.y + 1, dz); M.root.add(ring);
      const glass = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fa6c8', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); glass.position.set(dx, O.y, dz); M.root.add(glass); }
    // the gate, 40 km out on the ice, its half ring of lights against the black
    { const [gx, gz] = toS(40000, 0), pts = []; for (let i = 0; i <= 220; i++) { const a = -Math.PI / 2 - 0.8 * Math.PI + i / 220 * 1.6 * Math.PI; pts.push(gx, O.y + 8000 + Math.sin(a) * 8000, gz + Math.cos(a) * 8000); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); M.root.add(new THREE.Points(gg, new THREE.PointsMaterial({ color: '#ffd9a0', size: 3, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }
    // Pod Row itself, the last few hundred metres in real depth: stacks of pods round the street, windowed (a lit window in three), on a
    // 30 m street grid, the set's own street left clear
    { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#0a0b0f'; g.fillRect(0, 0, 128, 128); let sd = 11; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { const lit = r() < 0.34; g.fillStyle = lit ? (r() < 0.8 ? '#ffc888' : '#ffe8c8') : '#15171d'; g.fillRect(8 + x * 30, 6 + y * 20, 16, 11); }
      const wt = new THREE.CanvasTexture(c); wt.colorSpace = THREE.SRGBColorSpace; const wall = new THREE.MeshBasicMaterial({ map: wt }), roof = new THREE.MeshBasicMaterial({ color: '#07080a' });
      const geo = new THREE.CapsuleGeometry(0.5, 1, 4, 14), inst = new THREE.InstancedMesh(geo, wall, 1800), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(); let n = 0; let sd2 = 5; const r2 = () => { sd2 = (sd2 * 16807) % 2147483647; return sd2 / 2147483647; };
      // (pods like the two homes, stacked one to five high: a lot's height in the knees' band; lying along the street, a few turned)
      for (let gx = -270; gx <= 270; gx += 30) for (let gz = -270; gz <= 270; gz += 30) { if (gx * gx + gz * gz > 280 * 280 || (Math.abs(gx) < 50 && Math.abs(gz) < 60)) continue;
        for (let k = 0; k < 2; k++) { const rad = 1.4 + r2() * 0.5, len = 6 + r2() * 6, stack = 1 + Math.floor(Math.pow(r2(), 1.4) * 5), turn = r2() < 0.3 ? Math.PI / 2 : 0, bx = O.x + gx + (k ? 9 : -6) + r2() * 4, bz = O.z + gz + (r2() - 0.5) * 8;
          for (let h = 0; h < stack && n < 1800; h++) { q4.setFromEuler(new THREE.Euler(0, turn + (r2() - 0.5) * 0.25, Math.PI / 2)); pv.set(bx + (r2() - 0.5) * 1.2, O.y + rad + h * rad * 1.85, bz); sv.set(rad * 2, len, rad * 2); m4.compose(pv, q4, sv); inst.setMatrixAt(n++, m4); } } }
      inst.count = n; inst.frustumCulled = false; M.root.add(inst); }
    const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;background:radial-gradient(ellipse at center,#eef3ff 0%,#cfdcf5 55%,#9fb4dc 100%);opacity:1'; document.body.appendChild(flash);
    M.f.dv = { cards, flash, far: R.camera.far, fog: [World.fogDensity, World.fogDensityTarget], ticks: 0, glass: false };
    R.camera.far = 60000; R.camera.updateProjectionMatrix(); World.fogDensity = World.fogDensityTarget = 0; // (the world's fog would hide the painting: off for the fall, back after)
  },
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
  street(M) {
    const O = M.O, f = M.f; f.winK = 0.55; const mat = (c) => new THREE.MeshLambertMaterial({ color: c }), dark = mat('#14161c'), darker = mat('#0d0f14'), trim = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf86').multiplyScalar(0.7) });
    const add = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(O.x + x, O.y + y, O.z + z); m.rotation.set(rx, ry, rz); M.root.add(m); return m; };
    const pod = (x, y, z, len, r, ry = 0, m = dark) => add(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 20), m), x, y, z, 0, ry, Math.PI / 2);
    const port = (x, y, z, r, col, k = 1) => { add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })), x, y, z); add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.08, 6, 32), darker), x, y, z + 0.02); };
    const ground = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshLambertMaterial({ color: '#0b0c11' })); ground.rotation.x = -Math.PI / 2; ground.position.copy(O); M.root.add(ground); // (a disk: a 90 m square read as a black hole in the town from above)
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
      const porch = glowSprite('#ffcf86', 1.6, 0.8); porch.position.set(O.x + x0 + sx * 0.6, O.y + 2.2, O.z + z0 + 1.9); M.root.add(porch);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 8), darker), x0 + sx * 2.2, 4.5, z0 + 1.2); } // (a downpipe)
    // the rest of Pod Row: stacks of pods down the street, a lit porthole in some
    let sd = 9; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 22; i++) { const sx = i % 2 ? 1 : -1, x0 = sx * (11 + (i % 3) * 7.5), z0 = -12 - Math.floor(i / 2) * 7, n = 2 + ((i * 7) % 3);
      for (let k = 0; k < n; k++) { const rr = 1.5 - k * 0.1, len = 3 + r() * 1.6, y = 1.6 + k * 2.9; pod(x0 + (r() - 0.5) * 0.8, y, z0, len, rr, (r() - 0.5) * 0.3, r() < 0.5 ? dark : darker);
        if (r() < 0.45) port(x0 + (r() - 0.5) * 1.6, y, z0 + rr + 0.02, 0.35 + r() * 0.2, r() < 0.85 ? '#ffc888' : '#7adae6', 0.5 + r() * 0.5); } }
    // cables strung across the street, small lamps hung on them
    for (const z of [-2, -14, -26]) { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = -10 + 20 * u; pts.push(new THREE.Vector3(O.x + x, O.y + 7.5 - 1.4 * Math.sin(Math.PI * u), O.z + z)); }
      M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2a2c33' }))); for (const u of [0.25, 0.5, 0.75]) { const l = glowSprite('#ffcf86', 0.9, 0.85); l.position.copy(pts[Math.round(u * 24)]).add(new THREE.Vector3(0, -0.25, 0)); M.root.add(l); } }
    const lamp = new THREE.PointLight('#ffb66a', 2.2, 18, 1.6); lamp.position.set(O.x, O.y + 6, O.z - 3); M.root.add(lamp); // (the street's warm light on the pods' curves)
  },
  tickStreet(M, t) { for (const k of ['beatL', 'beatR']) { const b = M.f[k]; if (!b) continue; const ph = (t * (k === 'beatL' ? 1.08 : 1.15)) % 1, p = Math.exp(-ph * 9) + 0.6 * Math.exp(-Math.max(0, ph - 0.18) * 11) * (ph > 0.18 ? 1 : 0); b.material.opacity = 0.35 + 0.6 * p; } },
  // ── the move: out of the flash, falling through the haze, the lens widening, down onto the street, then the tilt up to the windows ──
  tick(M, t) {
    const O = M.O, D = M.f.dv, end = new THREE.Vector3(O.x, O.y + 2.2, O.z + 9), endLook = new THREE.Vector3(O.x, O.y + 4.2, O.z - 8);
    D.flash.style.opacity = String(Math.max(0, 1 - t / 0.55));
    const u = Math.min(1, t / this.LAND), alt = 9000 * Math.pow(30 / 9000, u), drift = 1 - u;
    const [hx, hz] = [O.x + (this.PLACES.heart[0] - this.PLACES.home[0]), O.z - (this.PLACES.heart[1] - this.PLACES.home[1])], hk = Math.max(0, 1 - u / 0.55);
    const pos = new THREE.Vector3(O.x + 520 * drift * drift, O.y + alt, O.z + 9 + 900 * drift * drift), look = new THREE.Vector3(pos.x + (hx - pos.x) * 0.45 * hk * hk, O.y, pos.z - alt * 0.18 + (hz - pos.z) * 0.45 * hk * hk); // (the Heart and its bay in frame at first, then Pod Row under us)
    let fov = -32 + 46 * Math.pow(u, 1.6);
    if (t > this.LAND) { const w = Math.min(1, (t - this.LAND) / (this.T - this.LAND)), we = 1 - (1 - w) * (1 - w); pos.lerp(end, we); look.lerp(endLook, we); fov = fov * (1 - we) - 6 * we; }
    Cam.cine = { menu: true, k: 60, pos, look, fovAdd: fov, roll: Math.sin(t * 0.9) * 0.03 * (1 - u) };
    for (const c of D.cards) { const d = Math.abs(pos.y - O.y - c.h); c.m.material.opacity = c.op * Math.min(1, d / (c.h * 0.35)) * Math.min(1, t / 0.4); if (!c.passed && pos.y - O.y < c.h) { c.passed = true; D.flash.style.opacity = String(Math.max(+D.flash.style.opacity, 0.18)); } }
    // (silent: no score of its own, 2026-10-13: "remove your track period. It doesn't work"; the song comes in at the birth)
  },
  // ── the opening's song (the user's pick, 2026-10-12: "Juvenile affection plays during the opening cutscene"; 2026-10-13: "give player like
  // 1 second to settle in and realise they are looking at a child birth and the track slowly builds in"): a second into the birth, six
  // seconds of build, then on under the montage in place of its lullaby. music/ is never served (.vercelignore): localhost only for now
  track: null,
  song(on) { const c = Sound.ctx, dest = Sound.musicIn && Sound.musicIn();
    if (!on) { const T = this.track; this.track = null; if (T && T.g && c) { T.g.gain.cancelScheduledValues(c.currentTime); T.g.gain.setValueAtTime(T.g.gain.value, c.currentTime); T.g.gain.linearRampToValueAtTime(0, c.currentTime + 2); setTimeout(() => { try { T.s.stop(); } catch (e) { /* done */ } }, 2200); } return; }
    if (this.track || !c || !dest || window.__nosong) return; const T = this.track = { s: null, g: null, t0: c.currentTime + 1.0, asked: c.currentTime };
    fetch('music/' + encodeURIComponent('juvenile affection.mp3')).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => c.decodeAudioData(b)).then((buf) => {
      if (this.track !== T) return; const s = c.createBufferSource(), g = c.createGain(), t0 = c.currentTime + 1.0; T.t0 = t0; s.buffer = buf; g.gain.setValueAtTime(0, c.currentTime); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.9, t0 + 6);
      s.connect(g); g.connect(dest); s.start(t0); s.onended = () => { if (this.track === T) this.track = null; }; T.s = s; T.g = g; }).catch(() => { this.track = null; }); },
  playing() { return !!this.track; },
  songT() { const T = this.track, c = Sound.ctx; return T && c ? c.currentTime - T.t0 : null; },
  // ── the montage, birth to marriage, the length of the song (2026-10-13, the user: "The whole cutscene from birth to marriage needs to
  // be the length of the song juvenile affection, screw it being playable ... The tutorial will begin inside the club fight"; earlier:
  // "When juvenile affection reaches it's peak, it's supposed to be their wedding"). The song lifts at 0:47.1 (measured: the short-term
  // loudness climbs from -20 to -15 LUFS there and holds to 1:26), so the wedding begins on it; before it, each memory gets a few seconds,
  // joined at its key moment like a film montage: fast-forwarded under black to there, then played by an autopilot holding the keys a
  // player would, and cut on the song's clock (song time; the song starts a second into the birth) ──
  SLOTS: { birth: [-1, 10], steps: [10, 17], vending: [17, 24], robot: [24, 31], walk: [31, 39], proposal: [39, 47.1], wedding: [47.1, 93.1] },
  AUTO: {
    birth: { from: (M) => M.t >= 6.4, drive: (M) => { const f = M.f; if (f.pov && f.cal <= 0 && f.povT > 1.6) f.gaze = 1.3; } },
    steps: { from: (M) => M.t >= 6.5, drive: (M, k) => { const he = Prologue.hero === 'clyde', f = M.f; if (he) { k.hold('KeyW', f.fallT < 0); k.hold('KeyD', f.fallT < 0); } else k.hold('KeyD', M.t < 3); } },
    vending: { from: (M) => M.f.phase === 'run' || M.t > 30, drive: (M, k) => { const f = M.f, me = M.me; if (!me) return;
      if (f.phase !== 'run' && !f.slow) { const sp = Prologue.hero === 'clyde' ? f.portAt : f.sideAt, d = Math.hypot(me.x - sp.x, me.z - sp.z);
        if (d > 0.4) { const fw = new V3().subVectors(Cam.look, Cam.pos); fw.y = 0; fw.normalize(); const r = new V3(-fw.z, 0, fw.x), dx = sp.x - me.x, dz = sp.z - me.z; Input.touchStick = [(dx * r.x + dz * r.z) / d, (dx * fw.x + dz * fw.z) / d]; k.hold('KeyF', false); }
        else { Input.touchStick = [0, 0]; k.hold('KeyF', true); } k.hold('KeyW', false); }
      else { Input.touchStick = [0, 0]; k.hold('KeyF', false); k.hold('KeyW', !f.slow); } } },
    robot: { from: (M) => M.t >= 1.2, drive: (M) => { for (const e of Enemies.list) if (e.alive && e.state === 'attack' && !M.f.apParried) { M.f.apParried = true; Input.press('parry'); }
      if (M.t > 4.5 && !M.f.apKill) { const e = Enemies.list.find((q) => q.type === 'brute'); if (e) { M.f.apKill = true; e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'cut' }); } } } },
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
  leave(M) { const D = M.f && M.f.dv; if (!D) return; D.flash.remove(); R.camera.far = D.far; R.camera.updateProjectionMatrix(); [World.fogDensity, World.fogDensityTarget] = D.fog; M.f.dv = null; },
};
