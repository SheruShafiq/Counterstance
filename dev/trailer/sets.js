// Dev-only: trailer sets that match the lore (docs/LORE.md 11, 21): Love Town, a dead honeymoon colony
// on Pluto's glacier. Always pitch-black night; the Sun is only a bright star; Charon hangs
// huge in the sky; neon is the only light, and most of it is dead. Not shipped: lib.js loads it.
//   loveTown()      World.load(LOVETOWN) + the Pluto sky; returns the layout (its named spots)
//   startSet(x,z,yaw) the hero there, the game in a quiet mode (no waves, no hazards, no wave cards)
'use strict';

const LT = { // named spots (all run toward -z)
  overlook: { x: 0, z: 4 },          // the first roof: Charon over the colony
  runway: { x: 0, z: -14 },          // 64 m of roof to sprint, charge and slide (a sign to slide under)
  alley: { x: 0, z: -88 },           // a gap with walls to run across
  towers: { x: 0, z: -150 },         // pillars to grapple
  gaps: { x: 0, z: -196 },           // small roofs, gaps between
  hotel: { x: 0, z: -278 },          // the dead resort tower, 46 m up: the dive
  plaza: { x: 0, z: -312 },          // the plaza: the fights
  boulevard: { x: 60, z: -20 },      // 250 m straight, then a crowd
};
const LOVETOWN = {
  id: 'lovetown', title: 'LOVE TOWN', name: 'Love Town',
  start: { x: 0, z: 4 },
  path: [[0, 12], [0, -80], [0, -160], [0, -240], [0, -340], [60, -270], [60, -10]],
  roofs: [
    { x: 0, z: 2, w: 12, d: 14, y: 0 },                       // the overlook
    { x: 0, z: -40, w: 10, d: 66, y: 0 },                     // the runway
    { x: 0, z: -107, w: 12, d: 22, y: 0 },                    // across the alley
    { x: 0, z: -170, w: 22, d: 26, y: -2 },                   // under the towers
    { x: -2, z: -193, w: 6, d: 6, y: -1.5 }, { x: 3, z: -205, w: 6, d: 6, y: -1 }, { x: -1, z: -219, w: 6, d: 7, y: 0 }, { x: 2, z: -234, w: 8, d: 8, y: -0.5 },
    { x: 0, z: -278, w: 14, d: 14, y: 46, eave: true },          // the hotel's crown
    { x: 0, z: -312, w: 40, d: 40, y: 0 },                    // the plaza
    { x: 60, z: -140, w: 9, d: 250, y: 0 },                   // the boulevard: 250 m of roof for a full rush
    { x: 60, z: -275, w: 24, d: 24, y: 0 },                   // its end, where a crowd waits
  ],
  walls: [
    { x: -3.4, z: -85, w: 1.2, d: 22, y0: -60, y1: 9, trim: true }, { x: 3.4, z: -85, w: 1.2, d: 22, y0: -60, y1: 9, trim: true }, // the alley
    { x: -7, z: -146, w: 3, d: 3, y0: -60, y1: 22, trim: true }, { x: 6, z: -138, w: 3, d: 3, y0: -60, y1: 26, trim: true }, { x: -4, z: -126, w: 3, d: 3, y0: -60, y1: 18, trim: true }, // grapple pillars
    { x: 0, z: -278, w: 13.6, d: 13.6, y0: -60, y1: 45.8 },     // the hotel tower
    { x: 6, z: -318, w: 3, d: 3, y0: 0, y1: 2.4 }, { x: -9, z: -300, w: 2.5, d: 2.5, y0: 0, y1: 3.2 },
  ],
  props: [
    { k: 'sign', x: 0, z: -52, w: 10, d: 0.6, y0: 1.15, y1: 1.8, color: '#ff3a7a' },
    { k: 'lantern', x: -4.6, y: 0, z: 7 }, { k: 'lantern', x: 4.6, y: 0, z: 7 },
    { k: 'lantern', x: -16, y: 0, z: -296 }, { k: 'lantern', x: 16, y: 0, z: -296 }, { k: 'lantern', x: -16, y: 0, z: -328 }, { k: 'lantern', x: 16, y: 0, z: -328 },
    { k: 'tank', x: 12, y: 0, z: -330 },
  ],
};

// ── textures ──────────────────────────────────────────────────────────────
function charonTexture() { // Charon: grey, a dark red polar cap (Mordor Macula), lit only as a thin crescent
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R0 = 240;
  g.translate(256, 256);
  const body = g.createRadialGradient(-60, -40, 20, 0, 0, R0); body.addColorStop(0, '#b0aaa4'); body.addColorStop(1, '#5a5552');
  g.beginPath(); g.arc(0, 0, R0, 0, Math.PI * 2); g.fillStyle = body; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = Math.random() * R0, s = 6 + Math.random() * 26; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 6.28); g.fillStyle = `rgba(40,36,34,${0.15 + Math.random() * 0.25})`; g.fill(); }
  const cap = g.createRadialGradient(10, -R0 * 0.95, 10, 10, -R0 * 0.8, R0 * 0.75); cap.addColorStop(0, 'rgba(90,30,22,0.95)'); cap.addColorStop(1, 'rgba(90,30,22,0)');
  g.fillStyle = cap; g.fillRect(-R0, -R0, R0 * 2, R0 * 2);
  // the night side: most of the disc in shadow, a crescent lit from the far-off Sun
  const sh = g.createLinearGradient(-R0, 0, R0, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.3, 'rgba(0,0,0,0.1)'); sh.addColorStop(0.55, 'rgba(2,2,5,0.7)'); sh.addColorStop(1, 'rgba(2,2,5,0.86)');
  g.fillStyle = sh; g.fillRect(-R0, -R0, R0 * 2, R0 * 2);
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function iceTexture() { // the nitrogen-ice plain far below: Sputnik Planitia's cells, pale lines on near-black
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#05060a'; g.fillRect(0, 0, N, N);
  const P = []; for (let i = 0; i < 70; i++) P.push([Math.random() * N, Math.random() * N]);
  const img = g.getImageData(0, 0, N, N), d = img.data;
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    let a = 1e9, b = 1e9;
    for (const [px, py] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; }
    const e = Math.sqrt(b) - Math.sqrt(a), k = Math.max(0, 1 - e / 3), i = (y * N + x) * 4;
    d[i] = 5 + 40 * k; d[i + 1] = 7 + 52 * k; d[i + 2] = 12 + 70 * k;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function neonBar(G, x, y, z, h, color, dead = false, flat = false) { // a neon tube: upright, or lying flat (a rule under a sign)
  const m = new THREE.Mesh(flat ? new THREE.BoxGeometry(h, 0.12, 0.12) : new THREE.BoxGeometry(0.14, h, 0.14), Lit.track(new THREE.MeshBasicMaterial({ color: dead ? '#22101a' : color }), 'color'));
  m.position.set(x, y, z); G.add(m);
  if (!dead) { const glow = new THREE.Sprite(Lit.track(new THREE.SpriteMaterial({ map: World.glowTexture(), color, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }), 'color')); glow.scale.set(flat ? h * 1.3 : 3, flat ? 2.5 : h * 1.3, 1); glow.position.set(x, y, z); G.add(glow); }
  return m;
}
function neonWord(G, text, x, y, z, h, color, rotY = 0, deadIdx = []) { // letters in neon (a canvas each, so some can be dead)
  const L = text.length, out = [];
  for (let i = 0; i < L; i++) {
    if (text[i] === ' ') continue;
    const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
    g.font = '700 132px "Shippori Mincho B1", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const dead = deadIdx.includes(i);
    g.shadowColor = color; g.shadowBlur = dead ? 0 : 18; g.fillStyle = dead ? '#1a0c10' : '#fff'; g.fillText(text[i], 64, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.8, h), Lit.track(new THREE.MeshBasicMaterial({ map: t, color: dead ? '#ffffff' : color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: dead ? THREE.NormalBlending : THREE.AdditiveBlending }), 'color'));
    const dx = (i - (L - 1) / 2) * h * 0.72;
    m.position.set(x + Math.cos(rotY) * dx, y, z - Math.sin(rotY) * dx); m.rotation.y = rotY; G.add(m); out.push(m);
  }
  return out;
}

// ── the Pluto sky: black, stars, a thin blue haze on the horizon (Pluto's real haze layers), one bright star for the Sun ──
function plutoSky() {
  World.sky.material.fragmentShader = `uniform float uTime, uFlash, uHot, uLit; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    void main(){ float y = vD.y;
      vec3 col = vec3(0.004, 0.005, 0.012);
      col += vec3(0.05, 0.09, 0.2) * exp(-abs(y - 0.02) * 26.0) * 0.9;          // the blue haze band
      col += vec3(0.25, 0.06, 0.1) * exp(-max(0.0, y + 0.02) * 40.0) * 0.35;      // the colony's neon, faint, from below the horizon
      vec3 q = floor(vD * 420.0); float s = h(q); col += vec3(0.75, 0.8, 1.0) * step(0.9975, s) * smoothstep(0.02, 0.2, y) * (0.5 + 0.5 * h(q + 7.0));
      vec3 sun = normalize(vec3(0.62, 0.18, -0.76)); float d = max(0.0, dot(vD, sun));
      col += vec3(1.0, 0.95, 0.85) * (smoothstep(0.99996, 1.0, d) * 3.0 + pow(d, 2400.0) * 0.6);   // the Sun: a star
      col += vec3(0.6, 0.7, 1.0) * uFlash * 0.2;
      gl_FragColor = vec4(col * uLit, 1.0); }`;
  World.sky.material.needsUpdate = true;
  // Charon, where the moon was
  const tex = charonTexture();
  const tint = (mat, col) => { mat.color.set(col); for (const it of Lit.items) if (it.o === mat && it.prop === 'color') it.base.set(col); }; // a lights-out restores Lit's stored colour, so change that too
  for (const [m, top] of [[World.moonTop, true], [World.moonBot, false]]) { m.material.map = tex.clone(); m.material.map.repeat.set(1, 0.5); if (top) m.material.map.offset.set(0, 0.5); m.material.map.needsUpdate = true; tint(m.material, '#c8c4c0'); m.scale.set(190, 95, 1); }
  { const h = World.moon.children[2]; tint(h.material, '#3a4a7a'); h.material.opacity = 0.18; h.scale.multiplyScalar(1.6); }
  World.moonDir.set(-0.34, 0.24, -0.91).normalize();
  World.rain.visible = false; // Pluto doesn't rain
  World.fogBaseTarget.setRGB(0.012, 0.014, 0.03); World.fogBase.copy(World.fogBaseTarget); World.fogDensityTarget = 0.006; World.fogDensity = 0.006;
}

// ── the colony around the route: dead resort towers, a few lit windows, neon tubes (some dead), the ice below ──
function decorate(G, o = {}) { // o.words false: no signs to read (v4, 2026-10-12: every word on screen is the user's to see); o.wall: the boulevard's right tubes on its wall
  // the burning city's street glow and fires don't belong here
  for (const o of G.children.slice()) if (o.material && o.material.color && o.material.opacity === 0.35 && o.geometry && o.geometry.type === 'PlaneGeometry') G.remove(o);
  for (const o of G.children.slice()) if (o.material === World.flameMat) G.remove(o);
  World.fires.length = 0;
  for (const k in World.cityMats) { const u = World.cityMats[k].uniforms; if (u.uWin) u.uWin.value *= 0.35; if (u.uGlow) u.uGlow.value.set('#ff6aa0'); if (u.uColor) u.uColor.value.multiplyScalar(0.55); }
  // the glacier far below
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), Lit.track(new THREE.MeshBasicMaterial({ map: (() => { const t = iceTexture(); t.repeat.set(5, 5); return t; })(), color: '#9ab0ff', fog: true }), 'color'));
  ice.rotation.x = -Math.PI / 2; ice.position.set(0, -40, -160); G.add(ice);
  // the colony's name on the hotel, letters out
  const pink = '#ff3a7a', amber = '#ffb040';
  // neon (no hearts: the user, 2026-10-02, "I do not like the hearts"): tubes on the dead towers, some lit, some dead
  for (const [x, y, z, h, col, dead] of [[-17, 10, -40, 9, pink, false], [19, 8, -96, 7, amber, false], [-24, 14, -150, 10, pink, true], [21, 12, -200, 8, amber, false], [-21, 6, -232, 6, pink, true]]) neonBar(G, x, y, z, h, col, dead);
  for (let i = 0; i < 12; i++) { const z = -30 - i * 20; neonBar(G, 55.2, 2.2, z, 3.2, i % 3 ? amber : pink, i % 5 === 3); if (!o.wall) neonBar(G, 64.8, 2.2, z - 10, 3.2, i % 2 ? pink : amber, i % 4 === 2); } // the boulevard's tubes, for the speed to read against
  // the plaza's backdrop: the colony's own name, one letter dead, over a lit rule
  if (o.words !== false) neonWord(G, 'LOVE TOWN', 0, 7.6, -334, 3.4, pink, 0, [6]);
  neonBar(G, 0, 5.1, -334, 22, amber, false, true);
  for (const [x, y, z, h, col] of [[-2.75, 4.5, -80, 4, amber], [2.75, 4, -90, 5, pink], [-2.75, 5, -93, 3, amber]]) neonBar(G, x, y, z, h, col, false); // in the alley
  if (o.words !== false) neonWord(G, 'LOVE TOWN', 0, 40, -271.1, 1.9, pink, 0, [6]);           // the O of TOWN is dead
  if (o.words !== false) neonWord(G, 'HONEYMOON SUITES', 0, 37.2, -271.1, 0.8, amber, 0, [3, 11]);
  // the plaza's light: neon practicals (they go out with every parry, like all light), neon strips along its edges
  const plz = { x: 0, z: -312, h: 20 };
  for (const [x, y, z, col, I] of [[0, 8, -332, '#ff3a7a', 190], [-15, 3.4, -296, '#ffb040', 70], [15, 3.4, -296, '#ffb040', 70], [-15, 3.4, -328, '#ff6a8a', 70], [15, 3.4, -328, '#ffb040', 70], [0, 6, -300, '#8a7aff', 60]]) {
    const L = Lit.track(new THREE.PointLight(col, I, 34, 1.4), 'intensity'); L.position.set(x, y, z); G.add(L);
  }
  for (const [x, z, w, d, col] of [[0, plz.z - plz.h + 0.3, 40, 0.12, pink], [0, plz.z + plz.h - 0.3, 40, 0.12, amber], [-plz.h + 0.3, plz.z, 0.12, 40, pink], [plz.h - 0.3, plz.z, 0.12, 40, amber]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), Lit.track(new THREE.MeshBasicMaterial({ color: col }), 'color')); m.position.set(plz.x + x, 0.03, z); G.add(m);
  }
  // resort towers along the route, lit by a handful of windows
  const tw = [[-24, -20, 30], [22, -60, 38], [-26, -110, 44], [28, -170, 34], [-22, -210, 52], [26, -262, 40], [-28, -300, 30], [30, -340, 58], [-34, -350, 46]];
  for (const [x, z, h] of tw) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(10, h + 60, 10), World.cityMats.body); m.position.set(x, (h - 60) / 2, z); G.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.4, 10.3), World.topMat); cap.position.set(x, h, z); G.add(cap);
    for (const [ex, ez, ew, ed] of [[0, 5.15, 10.3, 0.08], [0, -5.15, 10.3, 0.08], [5.15, 0, 0.08, 10.3], [-5.15, 0, 0.08, 10.3]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(ew, 0.06, ed), World.trimMat); e.position.set(x + ex, h + 0.2, z + ez); G.add(e); } // a thin lit edge, not a slab
  }
}

// v4's night (2026-10-12, the user: "feel free to just make a custom environment up tailor made for the trailer"): Love Town's roofs (solid
// boxes: nothing crumbles under a fight, v3's spaceport and strip did), no words on any sign, and a 180 m wall along the boulevard's right
// edge to run on at speed (both heroes' wall runs), lit by a strip at its foot and tubes on its face
const NIGHT = { ...LOVETOWN, id: 'night', roofs: LOVETOWN.roofs.map((r) => r.z === -107 ? { ...r, z: -117, d: 42 } : r), props: LOVETOWN.props.map((q) => q.k === 'sign' ? { ...q, z: -106 } : q), walls: [...LOVETOWN.walls, { x: 65.1, z: -130, w: 1.2, d: 180, y0: -60, y1: 8, trim: true }] };
window.night = () => {
  World.load(NIGHT); decorate(World.G, { words: false, wall: true }); plutoSky();
  for (let i = 0; i < 9; i++) neonBar(World.G, 64.45, 4.2, -50 - i * 20, 2.6, i % 2 ? '#ff3a7a' : '#ffb040', i === 3);
  World.area = { x0: -19, x1: 19, z0: -331, z1: -293 };
  // the implant HUD names the mode and the station (PLAYGROUND, THE SQUARE): in the trailer it says where we are, PLUTO, and when, NIGHT
  if (!HUD.__v4) { HUD.__v4 = 1; const it = HUD.iText; HUD.iText = function (ctx, str, ...a) { return it.call(this, ctx, str === 'PLAYGROUND' ? 'PLUTO' : /^THE SQUARE$/.test(str) ? 'NIGHT' : str, ...a); }; }
  return LT;
};

// Your own set (2026-10-13): customSet({ roofs, walls, planks, props, path, area }, { pluto: true, ice: true }) loads a layout in World's own format
// (see LOVETOWN above; js/world.js buildLevel), optionally the Pluto sky and the glacier below; returns the layout. Then startSet(x, z, yaw).
//   roofs  [{x,z,w,d,y, eave?}]  walkable tops (w along x, d along z; y = surface height; the body drops to -60)
//   walls  [{x,z,w,d,y0,y1, trim?, plain?}]  solid blocks and pillars (grapple them: any solid face or lip is a hook point)
//   planks [{x,z,w,d,y}] boards;  props [{k:'lantern'|'tank'|'sign'|'fire', ...}];  pads: pad(x, z, h) after loading
window.customSet = (layout, o = {}) => {
  const L = Object.assign({ id: 'custom' + (window.__customN = (window.__customN || 0) + 1), title: 'SET', name: 'Set', start: { x: 0, z: 0 }, roofs: [], walls: [], props: [], path: [[0, 0], [0, -1]] }, layout);
  World.load(L);
  for (const c of World.G.children.slice()) if (c.material && c.material.opacity === 0.35 && c.geometry && c.geometry.type === 'PlaneGeometry') World.G.remove(c); // the burning city's street glow
  if (o.pluto !== false) plutoSky();
  if (o.ice !== false) { const ice = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), Lit.track(new THREE.MeshBasicMaterial({ map: (() => { const t = iceTexture(); t.repeat.set(5, 5); return t; })(), color: '#9ab0ff', fog: true }), 'color')); ice.rotation.x = -Math.PI / 2; ice.position.set(L.start.x, -40, L.start.z); World.G.add(ice); }
  if (L.area) World.area = L.area; // enemies, blinks and Counters stay inside {x0,x1,z0,z1}
  return L;
};
window.loveTown = () => {
  World.load(LOVETOWN); decorate(World.G); plutoSky();
  World.area = { x0: -19, x1: 19, z0: -331, z1: -293 }; // enemies, blinks and Counters keep to the plaza
  return LT;
};
// the hero at a spot, in a quiet mode: the playground's rules (no waves, no hazards), nothing announced
window.pad = (x, z, h) => World.pad(World.G, { x, z, r: 1.6, h, label: `${h} m` }); // a launch pad (the playground's), anywhere
window.plaza = (x = 0, z = -306, yaw = Math.PI) => { loveTown(); startSet(x, z, yaw); };
window.nightAt = (x = 0, z = -306, yaw = Math.PI, hero = 'vee') => { Player.setHero(hero, true); night(); startSet(x, z, yaw); }; // v4: the night, the hero at a spot
window.startSet = (x, z, yaw = Math.PI, y = null) => {
  Game.mode = 'playground'; Game.pgStation = 0; Game.begin(true); Game.banner = null; Prompt.cur = null;
  Player.init(x, z); Player.y = y ?? World.groundAt(x, z); Player.yaw = yaw; Player.apexY = Player.y; Player.fig.setVisible(true);
  for (const r of [Player.scarf, Player.hair, ...Player.tails]) r.reset(x, Player.y + 1.2, z);
  Cam.yaw = yaw + Math.PI; Cam.look.set(x, Player.y + 1.3, z); Cam.pos.set(x - Math.sin(yaw) * 4, Player.y + 2, z - Math.cos(yaw) * 4);
  if (typeof Level !== 'undefined') Level.lastSafe = { x, y: Player.y, z }; // (Level is gone from the game since the campaign's places: 2026-11-06)
};

// The Playground as a trailer set (2026-11-06, FB-1239: "in a non story location, playground for example ... that best showcases the
// grapple, the meat hook, the wall hop ... charged sprints"): the game's own movement range (js/playground.js: the runway, the alley, the
// garden's pillars and gantry), loaded with its signs left off (World.label) and the HUD's station names said as PLUTO; World.load builds
// only the arena, the town and the playground since 2026-11-06, so the night set above no longer collides: this is the set to run on.
window.playset = (x, z, yaw = Math.PI, hero = 'vee') => {
  Player.setHero(hero, true);
  const lab = World.label; World.label = () => null; try { World.load(PLAYGROUND); } finally { World.label = lab; }
  startSet(x, z, yaw);
  if (!HUD.__v7) { HUD.__v7 = 1; const it = HUD.iText; HUD.iText = function (ctx, str, ...a) { return it.call(this, ctx, str === 'PLAYGROUND' ? 'PLUTO' : (typeof PLAYGROUND !== 'undefined' && PLAYGROUND.stations.some((s) => s.name === str)) ? 'NIGHT' : str, ...a); }; }
};
