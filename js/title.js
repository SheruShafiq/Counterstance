'use strict';
// ─── Counterstance · the title (CS-202, 2026-10-07) ─────────────────────────────────────────────────────────────────────────────────────
// GENERATED from dev/ui/title.html by dev/ui/port-title.py: change the mockup, then port (this file's own shell is dev/ui/title-shell.js).
// BUT since 2026-10-13 this copy is edited directly (the real sky, the menu rows; 2026-10-16 the title music) and the mockup is behind:
// a port now reverts them (checked 2026-10-16). Merge by hand, or bring the mockup up to date first.
// The solar system to scale in 7755: it opens on Earth (its ring city, its beam to the Sun), pulls back until Pluto is barely in frame
// while the galaxy carries the system toward Cygnus, then flies to Pluto, backlit with the Sun in frame, and the menu is a terminal.
// The user, 2026-10-07: "I love the solar system representation SO MUCH"; the score: "DAMN NEAR perfect, I actually got chills".
// Its own canvas, renderer and sound, in a shadow root over the game (the game's CSS can't reach it). The game's menu stays the backend:
// each command presses the old title's button, so every action, save, co-op and disabled state works as it did. Menu.open/close show
// and hide it, Menu.onUi gives it the keys and the pad, and the game skips drawing its own title scene behind it.
const Title = (() => {
  let host = null, root = null, api = null;
  // the terminal's commands: the plain word anyone reads, the flag a developer smiles at (2026-10-07: "I love the flags in the ui options")
  const MENU = [['m-continue', 'continue', '--from checkpoint'], ['m-story', 'new', '--campaign'], ['m-town', 'explore', 'cd ~/tombaugh'], ['m-arcade', 'arcade', '--waves'],
    ['m-playground', 'playground', '--every-move'], ['m-hero', 'hero', () => '--' + (Settings.get('hero') || 'vee')], ['m-coop', 'coop', '--room <name>'], ['m-settings', 'settings', '~/.config/counterstance']];
  function setup() {
    const { THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = window;
    let shown = false, running = false, sel = 0, rows = [];


const Q = new URLSearchParams(''), STILL = null, PROF = false;
const V3 = THREE.Vector3, d2r = Math.PI / 180, AU_KM = 149597870.7, DPR = Math.min(devicePixelRatio, 2);
const E2T = (x, y, z) => new V3(x, z, -y); // ecliptic (x to the equinox, z north) to three.js (y up)
const canvas = root.getElementById('c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(DPR); renderer.toneMapping = THREE.ACESFilmicToneMapping;
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.1, 'rgba(255,255,255,0.6)'); r.addColorStop(0.3, 'rgba(255,255,255,0.16)'); r.addColorStop(0.6, 'rgba(255,255,255,0.03)'); r.addColorStop(0.95, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
const sprite = (color, size, opacity = 1, att = false) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity, sizeAttenuation: att, ...add })); s.scale.setScalar(size); return s; };

// ── the frames: the Sun's heading and the galaxy, in ecliptic coordinates (worked out from the IAU galactic frame, J2000)
const HEAD = E2T(0.4653, -0.1558, 0.8713).normalize(), V_SUN = 246 * 3.15576e7 / AU_KM; // 246 km/s, ~51.9 AU a year
const GC = E2T(-0.0549, -0.9938, -0.0965).normalize(), GNP = E2T(-0.8677, -0.0004, 0.4971).normalize(), GY = new V3().crossVectors(GNP, GC);
// ── the real sky (2026-10-13, the user: "I want the stars redone in the intro shot, they look like silly small white dots, our actual
// starry sky is waay prettier, especially on mobile it looks awful"; localhost until approved, the old dots on the live site). A real
// sky's beauty is its range: magnitudes from -1.5 to 9 (each step 2.5× fainter, the faint ones many: N(<m) ~ 10^0.5m), colours by
// temperature (the bright mostly blue-white, the faint mostly gold and orange dwarfs), the bright ones soft-haloed, sized in device
// pixels (the old 1.15 px points were 0.6 of a CSS pixel on a phone at 2×), and the Milky Way as light, not dots: a glowing band, warmer
// and wider toward Sagittarius, broken by the Great Rift's dark dust. No twinkle: there's no air between Pluto and the stars.
function buildRealSky(sky, glow) {
  const R = 5e5, N = 26000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), c = new THREE.Color();
  const TYPES = [[0.61, 0.69, 1.0], [0.79, 0.84, 1.0], [0.97, 0.97, 1.0], [1.0, 0.96, 0.92], [1.0, 0.82, 0.63], [1.0, 0.72, 0.44]]; // B A F G K M
  const gal = (lon, lat) => GC.clone().multiplyScalar(Math.cos(lat) * Math.cos(lon)).addScaledVector(GY, Math.cos(lat) * Math.sin(lon)).addScaledVector(GNP, Math.sin(lat));
  for (let i = 0; i < N; i++) {
    const m = Math.min(9, 9 + Math.log10(Math.max(1e-9, Math.random())) / 0.5), f = Math.pow(10, -0.4 * (m - 6)), faint = Math.min(1, Math.max(0, (m - 2) / 7));
    const band = Math.random() < 0.15 + 0.55 * faint, lon = Math.random() * Math.PI * 2, toC = Math.max(0, Math.cos(lon));
    const lat = band ? (Math.random() + Math.random() + Math.random() - 1.5) * (0.09 + 0.12 * toC) : Math.asin(Math.random() * 2 - 1);
    const v = gal(lon, lat).multiplyScalar(R); pos.set([v.x, v.y, v.z], i * 3);
    const w = Math.random(), k = faint < 0.3 ? (w < 0.35 ? 0 : w < 0.7 ? 1 : w < 0.85 ? 2 : w < 0.93 ? 4 : 5) : (w < 0.04 ? 0 : w < 0.12 ? 1 : w < 0.3 ? 2 : w < 0.55 ? 3 : w < 0.82 ? 4 : 5);
    const t = TYPES[k], b = Math.min(0.9, Math.pow(f, 0.55)); c.setRGB(t[0] * b, t[1] * b, t[2] * b); col.set([c.r, c.g, c.b], i * 3);
    siz[i] = DPR * (1.05 + 2.4 * Math.min(1, Math.pow(f / 40, 0.45)) + (m < 1.5 ? 2.5 : 0));
  }
  // four sizes of soft point (the title's own PointsMaterial, as the old sky: a custom shader's points never showed in Pluto's scene),
  // each star in the bucket nearest its size; a soft star texture, so even the faintest is round
  const starTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.85)'); r.addColorStop(0.4, 'rgba(255,255,255,0.18)'); r.addColorStop(0.7, 'rgba(255,255,255,0.04)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const SIZES = [1.6, 2.6, 4.2, 8], buckets = SIZES.map(() => [[], []]);
  for (let i = 0; i < N; i++) { const s0 = siz[i] / DPR, k = s0 < 1.9 ? 0 : s0 < 3.1 ? 1 : s0 < 5 ? 2 : 3; buckets[k][0].push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); buckets[k][1].push(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]); }
  buckets.forEach(([pp, cc], k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    sky.add(new THREE.Points(g, new THREE.PointsMaterial({ size: SIZES[k] * DPR, map: starTex, sizeAttenuation: false, vertexColors: true, ...add }))); });
  if (!glow) return;
  // the Milky Way's light: a band in galactic latitude, brighter and wider toward the centre, clouded, cut by the Rift's dust
  const mw = new THREE.Mesh(new THREE.SphereGeometry(R * 0.97, 128, 64), new THREE.ShaderMaterial({ ...add, side: THREE.BackSide, uniforms: { GC: { value: GC }, GNP: { value: GNP }, GY: { value: GY } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: `#include <logdepthbuf_pars_fragment>
      uniform vec3 GC; uniform vec3 GNP; uniform vec3 GY; varying vec3 vD;
      float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p *= 2.1; a *= .5; } return s; }
      void main(){
      #include <logdepthbuf_fragment>
      vec3 d = normalize(vD); float lat = asin(clamp(dot(d, GNP), -1., 1.)), lon = atan(dot(d, GY), dot(d, GC)), toC = max(0., cos(lon));
      float wdt = .07 + .11 * toC * toC, band = exp(-lat * lat / (wdt * wdt)), cloud = fbm(d * 7.) * .75 + fbm(d * 23.) * .35;
      float rift = smoothstep(.5, .9, fbm(d * 11. + 3.)) * exp(-(lat + .012) * (lat + .012) / .0009) * smoothstep(-.2, .6, cos(lon - .5));
      float I = band * cloud * (.35 + .9 * toC * toC) * (1. - .85 * rift) + exp(-dot(d - GC, d - GC) / .02) * .5;
      vec3 col = mix(vec3(.55, .62, .85), vec3(1., .82, .62), toC * toC);
      gl_FragColor = vec4(col * I * .07, 1.); }` }));
  mw.renderOrder = -2; sky.add(mw);
}
function buildSky(scene) { // the Milky Way: a band of stars along the galactic plane, thicker and warmer toward the centre in Sagittarius
  const sky = new THREE.Group(); scene.add(sky);
  if (typeof DEV_HOST !== 'undefined' && DEV_HOST) { buildRealSky(sky, true); return sky; } // (the real sky: localhost until approved, 2026-10-13: "Only approved issues are visible to production")
  const N = 30000, p = new Float32Array(N * 3), c = new Float32Array(N * 3), col = new THREE.Color(), R = 5e5;
  for (let i = 0; i < N; i++) {
    const band = i < N * 0.7, lon = Math.random() * Math.PI * 2, toC = Math.max(0, Math.cos(lon));
    const lat = band ? (Math.random() - 0.5) * (0.06 + 0.3 * Math.pow(Math.random(), 3)) * (1 + 1.5 * toC * toC) : Math.asin(Math.random() * 2 - 1);
    const v = GC.clone().multiplyScalar(Math.cos(lat) * Math.cos(lon)).addScaledVector(GY, Math.cos(lat) * Math.sin(lon)).addScaledVector(GNP, Math.sin(lat)).multiplyScalar(R); p.set([v.x, v.y, v.z], i * 3);
    const w = band ? toC : 0, b = band ? 0.18 + 0.5 * Math.random() * (0.5 + 0.8 * w) : 0.25 + 0.75 * Math.pow(Math.random(), 3);
    col.setRGB(0.78 + 0.22 * w, 0.8 + 0.08 * w, 0.95 - 0.3 * w).multiplyScalar(b); c.set([col.r, col.g, col.b], i * 3);
  }
  // most stars one fine device pixel, brightness telling them apart; the brightest 2% a little larger and soft (2026-10-07: they were
  // 2.6 device pixels each, "the dots are too thick")
  const fine = [[], []], big = [[], []];
  for (let i = 0; i < N; i++) { const lum = c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2], t = lum > 1.75 ? big : fine; t[0].push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); t[1].push(c[i * 3] * (t === big ? 1 : 1.25), c[i * 3 + 1] * (t === big ? 1 : 1.25), c[i * 3 + 2] * (t === big ? 1 : 1.25)); }
  for (const [[pp, cc], size, map] of [[fine, 1.15, null], [big, 2.6, glowTex]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    sky.add(new THREE.Points(g, new THREE.PointsMaterial({ size, map, sizeAttenuation: false, vertexColors: true, ...add }))); }
  const bulge = sprite(0xffdcb0, 0.9, 0.16); bulge.position.copy(GC).multiplyScalar(R * 0.98); sky.add(bulge);
  return sky;
}

// ── the planets: JPL's approximate Keplerian elements (J2000; a, e, I, L, dL/century, varpi, d/century, Omega, d/century)
const PL = [
  { k: 'mercury', rkm: 2440, col: 0x9a948c, el: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081] },
  { k: 'venus', rkm: 6052, col: 0xe8d7a8, el: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418] },
  { k: 'earth', rkm: 6371, col: 0x9cc4ff, el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0] },
  { k: 'mars', rkm: 3390, col: 0xd0603a, el: [1.52371034, 0.09339410, 1.84969142, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343] },
  { k: 'jupiter', rkm: 69911, col: 0xd8b58a, el: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106] },
  { k: 'saturn', rkm: 58232, col: 0xe4cf9a, el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794] },
  { k: 'uranus', rkm: 25362, col: 0xa8dce4, el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589] },
  { k: 'neptune', rkm: 24622, col: 0x6f8ff0, el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664] },
  { k: 'pluto', rkm: 1188, col: 0xd8c0a0, el: [39.48211675, 0.24882730, 17.14001206, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482] },
];
// (a, e and I held at J2000: their rates aren't meant for millennia; L, varpi and Omega carried on)
function helio(el, year, out, Mover) {
  const [a, e, I, L0, Ld, w0, wd, O0, Od] = el, T = (year - 2000) / 100, varpi = w0 + wd * T, Om = O0 + Od * T, w = (varpi - Om) * d2r;
  const M = (Mover !== undefined ? Mover : ((L0 + Ld * T - varpi) % 360 + 540) % 360 - 180) * d2r;
  let E = M + e * Math.sin(M); for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(Om * d2r), sO = Math.sin(Om * d2r), cI = Math.cos(I * d2r), sI = Math.sin(I * d2r);
  return out.set((cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp, (sw * sI) * xp + (cw * sI) * yp, -((cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp));
}
// Pluto's map takes seconds to paint: a worker paints it off the main thread while the opening plays. (Painted a few rows a frame, it
// cost ~55 ms of every frame, ~16 fps at Retina: the profile, 2026-10-07. Off the thread: ~8.5 ms a frame, the look unchanged.)
function plutoWorker() { onmessage = () => {
  const W = 2048, H = 1024, d = new Uint8ClampedArray(W * H * 4);
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), cc = hash(xi, yi + 1), e = hash(xi + 1, yi + 1); return a + (b - a) * u + (cc - a) * v + (a - b - cc + e) * u * v; };
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
  const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const blob = (L, B, cl, cb, rl, rb, warp) => { const dl = (L - cl) / rl, db = (B - cb) / rb; return Math.sqrt(dl * dl + db * db) + warp; }; // < 1 inside
  const TAN = [196, 163, 128], TAN2 = [222, 199, 168], ORANGE = [205, 150, 105], NORTH = [214, 206, 196], DARK = [72, 34, 22], DARK2 = [112, 58, 36], ICE = [238, 226, 205], ICE2 = [228, 214, 192];
  const craters = []; for (let i = 0; i < 520; i++) craters.push([hash(i, 1.3) * 360 - 180, hash(i, 7.7) * 150 - 75, 0.3 + Math.pow(hash(i, 3.1), 3) * 1.6]);
  const grid = Array.from({ length: 18 * 36 }, () => []); // each crater in the 10-degree cells it reaches: a pixel checks a few, not all 520
  for (const c of craters) for (let b = Math.floor((c[1] - 2.2 + 90) / 10); b <= Math.floor((c[1] + 2.2 + 90) / 10); b++) for (let l = Math.floor((c[0] - 4.5 + 180) / 10); l <= Math.floor((c[0] + 4.5 + 180) / 10); l++) if (b >= 0 && b < 18) grid[b * 36 + ((l % 36) + 36) % 36].push(c);
  for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) {
    const X = x / 2, Y = y / 2, L = x / W * 360 - 180, B = 90 - y / H * 180, n = fbm(X / 64, Y / 64), n2 = fbm(X / 18 + 9, Y / 18 + 4, 4), w = (fbm(X / 90 + 3, Y / 90 + 7, 3) - 0.5) * 0.6;
    let col = mix(TAN, TAN2, sm(0.35, 0.7, n));
    col = mix(col, ORANGE, sm(15, 35, B) * (1 - sm(45, 60, B)) * sm(0.45, 0.65, n2) * 0.7);
    col = mix(col, NORTH, sm(48, 72, B + (n - 0.5) * 20));
    for (const [cl, cb, r] of grid[Math.min(17, Math.floor((B + 90) / 10)) * 36 + Math.floor((L + 180) / 10) % 36]) { const dl = (L - cl) * Math.cos(B * Math.PI / 180), q = Math.hypot(dl, B - cb) / r; if (q < 1.1) col = mix(col, q < 0.8 ? [160, 132, 106] : [228, 212, 192], q < 0.8 ? 0.18 : 0.1); }
    const cth = blob(L, B, -78, -8, 62, 20, w + (n2 - 0.5) * 0.35);
    if (cth < 1.15) col = mix(col, mix(DARK, DARK2, sm(0.3, 0.7, n2)), sm(1.15, 0.85, cth));
    const krun = blob(L, B, 58, -14, 20, 11, w * 0.8 + (n2 - 0.5) * 0.4);
    if (krun < 1.15) col = mix(col, mix(DARK, DARK2, n2), sm(1.15, 0.85, krun) * 0.9);
    const sput = blob(L, B, -8, 14, 20, 30, w * 0.5), east = blob(L, B, 20, 6, 20, 24, w * 0.9 + (n2 - 0.5) * 0.3);
    if (sput < 1.1) { const cells = Math.abs(vnoise(X / 7, Y / 7) - 0.5) < 0.03 ? 0.08 : 0; col = mix(col, mix(ICE, [210, 196, 176], cells), sm(1.1, 0.9, sput)); }
    if (east < 1.1) col = mix(col, mix(ICE2, TAN2, sm(0.45, 0.7, n2)), sm(1.1, 0.85, east) * 0.85);
    const k = (y * W + x) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
  } }
  postMessage(d.buffer, [d.buffer]);
}; }
const plutoCanvas = Object.assign(document.createElement('canvas'), { width: 2048, height: 1024 }), plutoTex = new THREE.CanvasTexture(plutoCanvas);
plutoTex.colorSpace = THREE.SRGBColorSpace; plutoTex.anisotropy = 8;
let plutoDone = false;
{ const w = new Worker(URL.createObjectURL(new Blob([`(${plutoWorker})()`], { type: 'text/javascript' })));
  const t0 = performance.now(); w.onmessage = (e) => { if (PROF) console.log('pluto map', Math.round(performance.now() - t0), 'ms'); plutoCanvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(e.data), 2048, 1024), 0, 0); plutoTex.needsUpdate = true; plutoDone = true; w.terminate(); renderer.initTexture(plutoTex); /* uploaded now, not at the hand-over */ }; w.postMessage(0); }
const plutoTexture = () => plutoTex;

// ═══ scene 1: the system ═══
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 16 / 9, 1e-7, 1e7);
const sky = buildSky(scene);
const RSUN = 696000 / AU_KM;
scene.add(new THREE.Mesh(new THREE.SphereGeometry(RSUN, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfff3dc })));
const sunGlow = sprite(0xffc890, 0.05, 0.9), sunHalo = sprite(0xff9a50, 0.22, 0.12); scene.add(sunGlow, sunHalo);
scene.add(new THREE.PointLight(0xfff0dd, 2.6, 0, 0)); scene.add(new THREE.AmbientLight(0xffffff, 0.015));
let YEAR = Q.has('year') ? +Q.get('year') : 7755.0; // the canon's year (the user, 2026-10-07: "we'll stick to the original 7755"). It's the heart's summer (the Sun 46.7° north), so Tombaugh sits low on the heart's western rim, 11°N, where it still sets: a night of 2.8 Earth days, longer than the story (QUESTIONS 152)
const P = {};
for (const o of PL) {
  const r = o.rkm / AU_KM, g = new THREE.Group(); scene.add(g);
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshStandardMaterial({ color: o.col, roughness: 1, metalness: 0 })); g.add(m);
  const orbit = []; for (let i = 0; i <= 512; i++) orbit.push(helio(o.el, YEAR, new V3(), i / 512 * 360 - 180));
  const ol = new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbit), new THREE.LineBasicMaterial({ color: 0xffffff, opacity: o.k === 'pluto' ? 0.2 : o.k === 'earth' ? 0.14 : 0.07, ...add })); scene.add(ol);
  P[o.k] = { ...o, r, g, m, ol, ol0: ol.material.opacity };
}
// Saturn's rings (true size, in its equator); Earth: the shining one
{ const S = P.saturn; const ring = new THREE.Mesh(new THREE.RingGeometry(S.r * 1.24, S.r * 2.27, 128), new THREE.MeshBasicMaterial({ color: 0xd8c4a0, opacity: 0.35, side: THREE.DoubleSide, ...add })); ring.rotation.x = Math.PI / 2 - 26.7 * d2r; S.g.add(ring); }
const E = P.earth, RE = E.r;
// Earth (2026-10-07: "just make the earth look a bit more prettier and the ring a bit more realistic"): the real continents (coarse outlines
// drawn from memory, their coasts roughened with noise) painted by a worker into a day map (oceans, land by climate, ice, clouds) and a night
// map (cities along the coasts, the dense regions brightest); a shader lights the day by the Sun, shows the cities only at night, warms the
// terminator; it turns on its real axis (23.44°) at the real rate
const EPOLE = new V3(0, Math.cos(23.4393 * d2r), Math.sin(23.4393 * d2r)); // ecliptic (0, -sin ε, cos ε) in this frame
const earthMaps = { day: new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 2048, height: 1024 })), night: new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 2048, height: 1024 })) };
for (const t of Object.values(earthMaps)) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
{ const g = earthMaps.day.image.getContext('2d'); g.fillStyle = 'rgb(9,30,60)'; g.fillRect(0, 0, 2048, 1024); earthMaps.day.needsUpdate = true; } // the ocean until the first map lands: a blue world, never a black hole
function earthWorker() { onmessage = (ev) => {
  const W = ev.data.W, H = ev.data.H, MW = W / 2, MH = H / 2; // (the map at any size: a small one first, then the full)
  const POLY = { // [lon, lat], coarse
    na: [[-168,66],[-162,70],[-156,71],[-140,70],[-128,70],[-115,68],[-95,72],[-82,73],[-75,68],[-64,60],[-58,54],[-55,50],[-66,45],[-70,43],[-75,38],[-76,35],[-81,31],[-80,26],[-82,25],[-84,30],[-90,30],[-97,27],[-97,22],[-92,18],[-87,21],[-88,16],[-83,10],[-79,9],[-82,8],[-86,12],[-92,14],[-96,16],[-105,20],[-106,24],[-110,24],[-112,31],[-117,32],[-121,35],[-124,40],[-124,48],[-130,54],[-136,58],[-145,60],[-152,60],[-158,57],[-165,60]],
    gl: [[-55,60],[-45,60],[-40,65],[-22,70],[-18,77],[-22,82],[-35,83.5],[-60,82],[-68,77],[-60,75],[-55,70],[-52,65]],
    sa: [[-80,9],[-75,11],[-62,10],[-52,5],[-50,0],[-35,-5],[-39,-15],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-42],[-67,-47],[-69,-52],[-72,-54],[-75,-50],[-73,-40],[-71,-30],[-71,-20],[-76,-14],[-81,-6],[-80,0],[-77,5]],
    eu: [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[8,57],[5,58],[5,62],[15,69],[25,71],[40,68],[45,68],[60,70],[70,73],[80,73],[100,77],[115,74],[130,72],[140,72],[160,70],[170,70],[180,68],[180,65],[175,62],[163,60],[160,54],[156,51],[150,59],[142,59],[140,53],[135,44],[130,42],[128,38],[126,35],[121,31],[122,26],[118,24],[110,21],[108,17],[106,10],[104,9],[100,13],[100,7],[103,2],[100,4],[98,9],[97,17],[94,16],[92,22],[88,22],[80,15],[78,8],[72,20],[67,25],[57,25],[56,27],[50,30],[48,29],[51,25],[55,26],[56,24],[59,22],[55,17],[52,16],[45,13],[43,13],[39,22],[35,28],[34,31],[36,36],[30,36],[27,37],[26,40],[23,40],[21,37],[15,40],[12,44],[13,45],[16,41],[18,40],[12,38],[10,44],[3,43],[-1,37],[-6,36]],
    af: [[-17,21],[-16,28],[-10,30],[-6,36],[0,36],[10,37],[11,33],[20,31],[25,32],[32,31],[35,28],[43,12],[51,12],[50,4],[40,-3],[40,-11],[35,-20],[33,-26],[28,-33],[20,-35],[18,-32],[12,-18],[13,-8],[9,-1],[9,4],[3,6],[-5,5],[-8,4],[-13,8],[-17,14]],
    au: [[114,-22],[114,-34],[118,-35],[124,-34],[131,-31],[135,-35],[138,-35],[141,-38],[146,-39],[150,-37],[153,-29],[153,-25],[146,-19],[145,-15],[142,-11],[141,-17],[136,-12],[131,-11],[127,-14],[122,-18]],
    an: [[-180,-90],[180,-90],[180,-72],[150,-68],[100,-66],[60,-67],[20,-69],[-10,-71],[-40,-77],[-60,-73],[-60,-64],[-70,-68],[-100,-73],[-140,-75],[-180,-72]],
    uk: [[-6,50],[2,51],[0,54],[-3,59],[-6,58],[-5,54]], ie: [[-10,52],[-6,52],[-6,55],[-8,55]], jp: [[130,31],[136,34],[140,35],[142,40],[145,44],[141,45],[139,40],[135,35],[130,34]],
    mg: [[44,-12],[50,-15],[48,-25],[44,-24]], su: [[95,5],[106,-6],[103,-4],[98,2]], bo: [[109,1],[117,7],[119,1],[116,-4],[110,-3]], jv: [[105,-6],[115,-8],[114,-8.7],[106,-7]],
    ng: [[131,-1],[141,-3],[150,-10],[143,-9],[138,-8]], ph: [[120,18],[122,18],[126,7],[122,7]], nz: [[166,-46],[174,-41],[178,-38],[173,-35],[171,-44]], is: [[-24,64],[-14,64],[-14,66],[-22,66.5]],
    lk: [[80,6],[82,7],[80,10]], cu: [[-85,22],[-74,20],[-77,23]], sv: [[10,77],[25,77],[20,80],[12,80]], nv: [[52,71],[58,75],[68,77],[60,72]],
  };
  const WATER = [[[47,37],[54,37],[54,42],[52,46],[48,46],[47,42]], [[28,41],[41,41],[41,46],[33,46],[29,45]], [[-95,59],[-80,51],[-77,60],[-85,65],[-94,62]]]; // the Caspian, the Black Sea, Hudson Bay
  const inside = (pl, x, y) => { let c = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { const [xi, yi] = pl[i], [xj, yj] = pl[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const mask = new Float32Array(MW * MH);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const L = x / MW * 360 - 180, B = 90 - (y + 0.5) / MH * 180; let land = false; for (const k in POLY) if (inside(POLY[k], L, B)) { land = true; break; } if (land) for (const w of WATER) if (inside(w, L, B)) { land = false; break; } mask[y * MW + x] = land ? 1 : 0; }
  const blur = new Float32Array(MW * MH); { const r = 7; const tmp = new Float32Array(MW * MH); for (let y = 0; y < MH; y++) { let s = 0; for (let x = -r; x <= r; x++) s += mask[y * MW + ((x + MW) % MW)]; for (let x = 0; x < MW; x++) { tmp[y * MW + x] = s / (2 * r + 1); s += mask[y * MW + ((x + r + 1) % MW)] - mask[y * MW + ((x - r + MW) % MW)]; } }
    for (let x = 0; x < MW; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(MH - 1, Math.max(0, y)) * MW + x]; for (let y = 0; y < MH; y++) { blur[y * MW + x] = s / (2 * r + 1); s += tmp[Math.min(MH - 1, y + r + 1) * MW + x] - tmp[Math.max(0, y - r) * MW + x]; } } }
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); a *= 0.5; f *= 2.02; } return s; };
  const samp = (a, L, B) => { const fx = ((L + 180) / 360 * MW - 0.5 + MW) % MW, fy = Math.min(MH - 1.001, Math.max(0, (90 - B) / 180 * MH - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, x1 = (x0 + 1) % MW;
    return (a[y0 * MW + x0] * (1 - tx) + a[y0 * MW + x1] * tx) * (1 - ty) + (a[(y0 + 1) * MW + x0] * (1 - tx) + a[(y0 + 1) * MW + x1] * tx) * ty; };
  const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const POP = [[-10, 40, 36, 60, 1], [-100, -70, 25, 48, 1], [-125, -115, 32, 49, 0.8], [100, 145, 20, 45, 1], [68, 90, 8, 32, 1], [30, 60, 15, 38, 0.6], [95, 125, -8, 20, 0.7], [-60, -35, -35, -5, 0.6], [-17, 40, -35, 37, 0.32], [30, 33, 22, 31, 0.9], [30, 60, 50, 60, 0.5], [140, 153, -38, -25, 0.6], [-105, -95, 18, 25, 0.6]];
  const day = new Uint8ClampedArray(W * H * 4), night = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const L0 = x / W * 360 - 180, B0 = 90 - (y + 0.5) / H * 180, X = x * 1024 / W, Y = y * 512 / H;
    const L = L0 + (fbm(X / 40, Y / 40, 4) - 0.5) * 2.2, B = B0 + (fbm(X / 40 + 7, Y / 40 + 3, 4) - 0.5) * 1.6, m = samp(mask, L, B), land = m > 0.5, near = samp(blur, L0, B0), n = fbm(X / 26, Y / 26), a = Math.abs(B0);
    let c;
    if (land) {
      const desert = (B0 > 14 && B0 < 33 && L0 > -17 && L0 < 60) || (B0 > -31 && B0 < -19 && L0 > 115 && L0 < 145) || (B0 > 36 && B0 < 48 && L0 > 55 && L0 < 112) || (B0 > -28 && B0 < -15 && L0 > 12 && L0 < 25) || (B0 > 25 && B0 < 37 && L0 > -118 && L0 < -105);
      c = desert ? mix([188, 156, 108], [210, 178, 128], n) : a > 58 ? mix([110, 104, 88], [140, 132, 116], n) : mix([44, 72, 36], [96, 104, 58], sm(0.3, 0.7, n) * (a > 40 ? 0.6 : 1));
      if (a > 66 || (B0 > 60 && L0 > -60 && L0 < -15) || B0 < -62) c = mix(c, [232, 238, 244], sm(0.3, 0.6, n + (a - 66) / 20));
    } else { c = mix([6, 20, 46], [14, 44, 78], sm(0.25, 0.8, near) * 0.9 + n * 0.15); if (a > 72) c = mix(c, [220, 230, 240], sm(72, 82, a)); }
    // clouds: bands of weather, swirled
    const cl = sm(0.56, 0.78, fbm(X / 18 + 20, Y / 9 + 5, 5) * (0.75 + 0.35 * Math.cos(B0 * 0.105) ** 2));
    c = mix(c, [236, 240, 246], cl * 0.85);
    const k = (y * W + x) * 4; day[k] = c[0]; day[k + 1] = c[1]; day[k + 2] = c[2]; day[k + 3] = 255;
    // cities: on land, densest near the coasts and in the crowded regions, in clusters; dimmed by cloud
    if (land) { let w = 0.07; for (const [l0, l1, b0, b1, v] of POP) if (L0 > l0 && L0 < l1 && B0 > b0 && B0 < b1) w = Math.max(w, v);
      const coast = 1 - sm(0.55, 0.95, near), cluster = sm(0.45, 0.8, fbm(X / 3 + 3, Y / 3 + 9, 4)), spark = hash(x, y) < 0.22 ? 1 : 0.15, v = w * (0.35 + 0.9 * coast) * cluster * spark * (1 - cl * 0.7);
      night[k] = 255 * Math.min(1, v * 1.15); night[k + 1] = 200 * Math.min(1, v); night[k + 2] = 120 * Math.min(1, v * 0.9); }
    night[k + 3] = 255;
  }
  postMessage([day.buffer, night.buffer, W, H], [day.buffer, night.buffer]);
}; }
// Painted in a worker: every pixel a stack of noise, 5.7 s for the full maps on a Mac (the user, 2026-10-13, FB-695: "why does earth's map
// takes soo long to load in, if you are in a hurry you more or less never see it"). Now a small map first (a sixteenth of the pixels: Earth
// is there in a moment, soft), then the full one over it; the full one is kept on the device (IndexedDB), so every launch after the first
// shows it at once. The key is the painter's own text: change it and the maps are painted again
{ const KEY = 'earth-' + (() => { let h = 0; const t = String(earthWorker); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); })();
  const put = (day, night, W, H) => { for (const [k, buf] of [['day', day], ['night', night]]) { const t = earthMaps[k], c = t.image; if (c.width !== W) { c.width = W; c.height = H; t.dispose(); }
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf), W, H), 0, 0); t.needsUpdate = true; renderer.initTexture(t); } };
  const db = (fn) => new Promise((res) => { try { const q = indexedDB.open('cs-title', 1); q.onupgradeneeded = () => q.result.createObjectStore('maps'); q.onerror = () => res(null); q.onsuccess = () => { try { fn(q.result.transaction('maps', fn.length > 1 ? 'readwrite' : 'readonly').objectStore('maps'), res); } catch (e) { res(null); } }; } catch (e) { res(null); } });
  const paint = () => { const w = new Worker(URL.createObjectURL(new Blob([`(${earthWorker})()`], { type: 'text/javascript' }))); let n = 0;
    w.onmessage = (e) => { const [day, night, W, H] = e.data; put(day, night, W, H); if (++n < 2) return; w.terminate();
      db((st, done) => { const req = st.put({ day, night, W, H }, KEY); req.onsuccess = () => done(true); req.onerror = () => done(false); }); };
    w.postMessage({ W: 512, H: 256 }); w.postMessage({ W: 2048, H: 1024 }); };
  db((st, done) => { const r = st.get(KEY); r.onsuccess = () => done(r.result || null); r.onerror = () => done(null); }).then((m) => { if (m && m.day && m.W) put(m.day, m.night, m.W, m.H); else paint(); });
}
E.m.material = new THREE.ShaderMaterial({ uniforms: { day: { value: earthMaps.day }, night: { value: earthMaps.night }, sun: { value: new V3(1, 0, 0) }, lights: { value: 1 }, cap: { value: 0 } },
  vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
  fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform sampler2D day; uniform sampler2D night; uniform vec3 sun; uniform float lights; uniform float cap; varying vec2 vUv; varying vec3 vW; void main(){\n#include <logdepthbuf_fragment>\nfloat l = dot(normalize(vW), sun); vec3 d = texture2D(day, vUv).rgb, n = texture2D(night, vUv).rgb;\n vec3 c = d * (0.015 + 1.05 * max(l, 0.0)) + vec3(1.0, 0.42, 0.18) * 0.1 * exp(-l * l / 0.006) * step(-0.12, l);\n c += n * (1.0 - smoothstep(-0.1, 0.12, l)) * (1.25 + 2.2 * cap) * lights;\n gl_FragColor = vec4(c, 1.0); }' });
E.m.quaternion.setFromUnitVectors(new V3(0, 1, 0), EPOLE); // its axis
{ const rim = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.02, 64, 48), new THREE.ShaderMaterial({ ...add, uniforms: { sun: { value: new V3() } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vW = normalize((modelMatrix * vec4(normal,0.0)).xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 sun; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 5.0); float lit = 0.18 + 0.82 * smoothstep(-0.25, 0.35, dot(vW, sun)); float a = f * lit; gl_FragColor = vec4(vec3(0.32,0.58,1.0) * a, a); }' }));
  E.g.add(rim); E.rim = rim; }
// Earth as humanity's jewel (2026-10-07, the user: "make it super obvious that Earth is humanity's prized possesion, their absolute kingdom
// center, and the most decorated"; of the ideas, "Earth being wrapped in thousands of tiny station lights like a jewl"): ~2,400 stations in
// real orbital shells round it: low constellations woven at 53° (like today's), polar ones, a band along the equator by the ring, a middle
// layer at 55° (like navigation satellites), a few high ones. Each catches the Sun as a warm glint (gold, so they read as made, not as stars) and in Earth's shadow
// shows only its windows; they drift along their orbits in real seconds (a low orbit in ~70 s, not its true 90 minutes, so they're seen to move)
const swarm = (parent, R, build) => { // a planet's stations (the jewel; the capital take's second swarm and Mars's lesser one, CS-202)
  const orb = [], sp = [], g = new THREE.Group(); parent.add(g); g.quaternion.setFromUnitVectors(new V3(0, 1, 0), EPOLE);
  const shell = (n, planes, r0, r1, inc, size) => { for (let pl = 0; pl < planes; pl++) { const node = pl / planes * Math.PI * 2 + Math.random() * 0.1; for (let i = 0; i < n / planes; i++) { const r = r0 + Math.random() * (r1 - r0); orb.push(r, inc + (Math.random() - 0.5) * 0.03, node, i / (n / planes) * Math.PI * 2 + Math.random() * 0.2); sp.push(0.09 / Math.pow(r, 1.5) * (Math.random() < 0.5 ? 1 : 1), size * (0.6 + Math.random() * 0.8)); } } };
  build(shell, orb);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(sp.length / 2 * 3), 3)); geo.setAttribute('orb', new THREE.Float32BufferAttribute(orb, 4)); geo.setAttribute('sp', new THREE.Float32BufferAttribute(sp, 2));
  const mat = new THREE.ShaderMaterial({ ...add, uniforms: { t: { value: 0 }, sunL: { value: new V3(1, 0, 0) }, re: { value: R }, px: { value: 1.7 * DPR }, k: { value: 1 } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 orb; attribute vec2 sp; uniform float t; uniform vec3 sunL; uniform float re; uniform float px; uniform float k; varying float vL; varying float vW; void main(){ float a = orb.w + sp.x * t; vec3 q = vec3(cos(a), 0.0, sin(a)) * orb.x; float ci = cos(orb.y), si = sin(orb.y); q = vec3(q.x, -q.z * si, q.z * ci); float cn = cos(orb.z), sn = sin(orb.z); q = vec3(q.x * cn + q.z * sn, q.y, -q.x * sn + q.z * cn); q *= re;\n float s = dot(q, sunL); vL = (s > 0.0 || length(q - s * sunL) > re) ? 1.0 : 0.0; vW = fract(sin(dot(orb.xz, vec2(91.7, 37.3))) * 43758.5); vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_PointSize = px * sp.y * (0.75 + 0.5 * vL); gl_Position = projectionMatrix * mv;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform float k; uniform float t; varying float vL; varying float vW; void main(){\n#include <logdepthbuf_fragment>\nvec2 p = gl_PointCoord - 0.5; float d = smoothstep(0.5, 0.05, length(p)); float tw = 0.7 + 0.3 * sin(t * (1.5 + vW * 3.0) + vW * 40.0); vec3 lit = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.95, 0.84), vW) * (0.55 + 0.45 * tw); vec3 dark = vec3(1.0, 0.6, 0.3) * 0.3 * step(0.35, vW); vec3 c = mix(dark, lit, vL) * d * k * 0.8; if (max(c.r, c.g) < 0.004) discard; gl_FragColor = vec4(c, 1.0); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; g.add(pts); return { g, mat };
};
const jewel = swarm(E.g, RE, (shell, orb) => {
  shell(1500, 30, 1.05, 1.09, 53 * d2r, 0.95); shell(550, 22, 1.1, 1.14, 97 * d2r, 0.9); shell(140, 1, 1.2, 1.4, 0.02, 0.8); shell(200, 8, 1.7, 2.1, 55 * d2r, 0.85); shell(48, 16, 2.4, 3.0, 0, 0.95); // (halved, 2026-10-08: "it looks a bit too much")
  for (let i = 0; i < 48; i++) { const k = orb.length - 4 * (48 - i); orb[k + 1] = (Math.random() - 0.5) * 1.6; orb[k + 2] = Math.random() * Math.PI * 2; } // (the high ones scattered)
});
// the ring station (2026-10-07: "the ring a bit more realistic"): a free orbital ring, inclined so the opening sees it (a tethered one must sit
// on the equator, and from the opening's camera that's edge-on, 0.6°). Two rails, segmented modules, eight hubs; lit by the Sun as metal,
// dark where Earth's shadow falls across it, its windows glowing everywhere; the beam lands on the hub facing the Sun
const tilt = new THREE.Group(); E.g.add(tilt); E.tilt = tilt;
// three rings, crossing (2026-10-07, the user: "give it a couple more intersecting rings, I'll work it into lore"): the inclined station
// above, a real orbital ring on the equator (Paul Birch, 1982: turning with the ground, hung with space elevators down to it), and a third
// crossing the station like an X. Each at its own height (1.30, 1.55, 1.80 Earth radii), so they cross on screen and never in space
const eqRing = new THREE.Group(), xRing = new THREE.Group(); E.g.add(eqRing, xRing); tilt.visible = xRing.visible = false; E.eqRing = eqRing; E.xRing = xRing; // (the polar pair hidden for the jewel's stations, 2026-10-07; the equatorial ring and its elevators stay)
// The layout (2026-10-07: "their positioning could be either cooler or more scientifically accurate"): both. Earth's equatorial bulge twists
// any ring that circles it at a slant, turning its plane round the pole (nodal precession, as for satellites), so a fixed crossing can't
// last; it vanishes for exactly two tilts: on the equator, and over the poles. So: one equatorial ring and two polar ones, their planes at
// right angles to the equator and to each other's sides of the view, like a gyroscope. ?rings=x: the earlier crossing, to compare
const RINGS = Q.get('rings') === 'x' ? 'x' : 'polar', PA = Q.has('pa') ? +Q.get('pa') : 25, PB = Q.has('pb') ? +Q.get('pb') : -75; // the polar two: one nearly face-on (a halo round Earth), one nearly edge-on
const R_A = RINGS === 'x' ? 1 : (Q.has('ra') ? +Q.get('ra') : 1.25) / 1.55, R_EQ = (RINGS === 'x' ? 1.30 : Q.has('re') ? +Q.get('re') : 1.62) / 1.55, R_X = (Q.has('rx') ? +Q.get('rx') : RINGS === 'x' ? 1.72 : 1.42) / 1.55, X_ANG = Q.has('xang') ? +Q.get('xang') : 34; // each ring's scale against the station's
const tethers = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xd8e4f0, opacity: 0.32, ...add })); eqRing.add(tethers);
{ const v = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2 + 0.2; for (const dx of [-0.004, 0.004]) { const c = Math.cos(a + dx), sn = Math.sin(a + dx); v.push(c * RE * 1.001, 0, sn * RE * 1.001, c * RE * 1.49 * R_EQ, 0, sn * RE * 1.49 * R_EQ); } } tethers.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); } // two cables each, a hair apart
const ringMat = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { sun: { value: new V3(1, 0, 0) }, center: { value: new V3() }, re: { value: RE }, k: { value: 1 } },
  vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vL; varying vec3 vP; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform vec3 sun; uniform vec3 center; uniform float re; uniform float k; varying vec3 vL; varying vec3 vP;\nfloat h(float n){ return fract(sin(n * 91.7) * 43758.5); }\nvoid main(){\n#include <logdepthbuf_fragment>\nfloat r = length(vL.xy) / re, a = atan(vL.y, vL.x) / 6.2831853 + 0.5;\n float rail = smoothstep(0.012, 0.0, abs(r - 1.505)) + smoothstep(0.012, 0.0, abs(r - 1.595)) + 0.6 * smoothstep(0.004, 0.0, abs(r - 1.55));\n float seg = a * 720.0, si = floor(seg), sf = fract(seg), mod_ = step(0.08, sf) * step(sf, 0.92) * step(1.515, r) * step(r, 1.585);\n vec3 p = vP - center; float s = dot(p, sun); float lit = (s > 0.0 || length(p - s * sun) > re) ? 1.0 : 0.0;\n float body = (0.35 * mod_ + rail) * (0.12 + 0.88 * lit * (0.55 + 0.45 * abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), sun))));\n float win = mod_ * step(0.55, h(si)) * step(abs(r - 1.55), 0.022) * (0.6 + 0.4 * h(si + 7.0));\n vec3 c = vec3(0.78, 0.74, 0.66) * body + vec3(1.0, 0.78, 0.48) * win * 0.9;\n gl_FragColor = vec4(c * k * 0.6, 1.0); }' });
E.hubs = [];
// a far Earth's glow, painted round (2026-10-14, fix 3 of the aliasing pass): the ring city's lights piled into a few hot pixels as Earth
// shrank and the bloom drew them as a square; now they fade out earlier and this soft halo, too dim for the bloom to catch, takes their place
E.halo = sprite(0xffd2a0, RE * 12, 0, true); E.halo.material.depthTest = false; E.g.add(E.halo); // (over Earth's own disc: behind it, a black dot in a ring)
for (const [g, k, nh] of [[tilt, R_A, 8], [eqRing, R_EQ, 6], [xRing, R_X, 10]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(RE * 1.49, RE * 1.61, 512, 1), ringMat); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(k); g.add(ring); if (g === tilt) E.ring = ring; // RingGeometry lies in its own xy plane: turned into the group's xz (the pattern scales with it)
  for (let i = 0; i < nh; i++) { const a = i / nh * Math.PI * 2 + k, s = sprite(0xffe0b0, RE * 0.16 * k, 0.8, true); s.position.set(Math.cos(a) * RE * 1.55 * k, 0, Math.sin(a) * RE * 1.55 * k); g.add(s); E.hubs.push(s); } }
// Earth's rings, three takes (CS-202; the user, 2026-10-07: "Also not a fan of the earth's rings still", FB-407; what they're for, FB-440:
// "make it super obvious that Earth is humanity's prized possesion, their absolute kingdom center, and the most decorated, followed closely
// by Mars"). A localhost Try option, Variant 'earthRings': A today's; B the crown, the rings done right: each a hair of glass with one lit
// rail and its stations strung on it like pearls, the equatorial one with its elevators climbing, a polar one opened toward the camera as a
// halo (the only planes Earth's bulge doesn't twist, FB-400); C the capital, no rings: the night side ablaze, a second swarm of stations,
// traffic streaking between the shells, elevators standing off the equator to their stations, and from afar a warm glint that outshines
// every planet but Mars's, the lesser (from the wide shot on, Mars is a fraction of a pixel: its glint is all that can read)
const RK = { take: null, eqToday: eqRing.children.filter((o) => o !== tethers) };
const glassMat = new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { sun: { value: new V3(1, 0, 0) }, center: { value: new V3() }, re: { value: RE }, k: { value: 1 } },
  vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vL; varying vec3 vP; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform vec3 sun; uniform vec3 center; uniform float re; uniform float k; varying vec3 vL; varying vec3 vP;\nvoid main(){\n#include <logdepthbuf_fragment>\nfloat r = length(vL.xy) / re, w = max(fwidth(r), 1e-5);\n float rail = 1.0 - smoothstep(0.0, 0.9 * w, abs(r - 1.0)), glass = 1.0 - smoothstep(0.0, 0.03, abs(r - 1.0));\n vec3 p = vP - center; float s = dot(p, sun); float lit = (s > 0.0 || length(p - s * sun) > re * 0.62) ? 1.0 : 0.0;\n vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float fr = pow(1.0 - abs(dot(n, normalize(cameraPosition - vP))), 2.0);\n vec3 c = vec3(0.62, 0.78, 1.0) * glass * 0.05 * (0.3 + 1.7 * fr) * (0.25 + 0.75 * lit) + vec3(1.0, 0.92, 0.8) * rail * (0.06 + 0.22 * lit);\n gl_FragColor = vec4(c * k, 1.0); }' });
const crown = (parent, r, n) => { const g = new THREE.Group(); parent.add(g); const ring = new THREE.Mesh(new THREE.RingGeometry(RE * 0.97, RE * 1.03, 720, 1), glassMat); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(r); g.add(ring); // (the band's pattern in Earth radii: r scales it)
  const v = [], col = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.random() * 0.02, b = Math.random() < 0.25 ? 2.2 : 0.9 + Math.random() * 0.5; v.push(Math.cos(a) * RE * r, 0, Math.sin(a) * RE * r); col.push(b, b * 0.86, b * 0.62); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const pearls = new THREE.Points(geo, new THREE.PointsMaterial({ size: 5.5 * DPR, sizeAttenuation: false, vertexColors: true, map: glowTex, ...add })); pearls.frustumCulled = false; g.add(pearls); return { g, pearls }; };
const crownEq = crown(eqRing, 1.62, 140), crownHalo = crown(E.g, 1.36, 72);
{ const vp = new V3(); RK.haloAim = () => { const e = P.earth.g.position, dirE = vp.copy(cam.position).sub(e).normalize(); const h = dirE.clone().addScaledVector(EPOLE, -dirE.dot(EPOLE)).normalize().applyAxisAngle(EPOLE, 58 * d2r); crownHalo.g.quaternion.setFromUnitVectors(new V3(0, 1, 0), h); }; } // (a polar plane turned 58° from the view: an ellipse that passes in front of Earth and behind it, a crown, never edge-on and never a flat circle)
// the elevators (B on today's tethers, C standing alone to 1.75 Earth radii, a station at each top), their climbers riding up and down
const lift = new THREE.Group(); eqRing.add(lift); const LIFT_N = 8, LIFT_TOP = 1.75;
{ const v = []; for (let i = 0; i < LIFT_N; i++) { const a = (i + 0.5) / LIFT_N * Math.PI * 2 + 0.2; v.push(Math.cos(a) * RE * 1.001, 0, Math.sin(a) * RE * 1.001, Math.cos(a) * RE * LIFT_TOP, 0, Math.sin(a) * RE * LIFT_TOP);
    const s = sprite(0xffe0b0, RE * 0.09, 0.85, true); s.position.set(Math.cos(a) * RE * LIFT_TOP, 0, Math.sin(a) * RE * LIFT_TOP); lift.add(s); }
  const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe8c8, opacity: 0.4, ...add })); l.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); lift.add(l); lift.line = l; }
const climbers = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xfff0d8, size: 2.6 * DPR, sizeAttenuation: false, map: glowTex, ...add })); climbers.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LIFT_N * 3 * 3), 3)); climbers.frustumCulled = false; eqRing.add(climbers);
// the capital: a second swarm (busier low shells, a middle layer in every plane) and the traffic between them, each craft a short streak along its orbit
const capSwarm = swarm(E.g, RE, (shell) => { shell(1800, 36, 1.03, 1.07, 30 * d2r, 1.0); shell(700, 24, 1.25, 1.6, 75 * d2r, 0.9); shell(260, 1, 1.5, 1.7, 0.01, 1.1); });
const traffic = (() => { const N = 200, orb = [], sp = [], tl = []; for (let i = 0; i < N; i++) { const r = 1.04 + Math.random() * 1.3, inc = Math.random() * Math.PI, node = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 2, w = 0.5 / Math.pow(r, 1.5) * (Math.random() < 0.5 ? 1 : -1), lag = 0.012 + Math.random() * 0.02;
    for (const q of [0, 1]) { orb.push(r, inc, node, ph); sp.push(w, lag * q * Math.sign(w)); tl.push(q); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 6), 3)); geo.setAttribute('orb', new THREE.Float32BufferAttribute(orb, 4)); geo.setAttribute('sp', new THREE.Float32BufferAttribute(sp, 2)); geo.setAttribute('tl', new THREE.Float32BufferAttribute(tl, 1));
  const mat = new THREE.ShaderMaterial({ ...add, uniforms: { t: { value: 0 }, re: { value: RE }, k: { value: 1 } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 orb; attribute vec2 sp; attribute float tl; uniform float t; uniform float re; varying float vT; void main(){ float a = orb.w + sp.x * t - sp.y; vec3 q = vec3(cos(a), 0.0, sin(a)) * orb.x; float ci = cos(orb.y), si = sin(orb.y); q = vec3(q.x, -q.z * si, q.z * ci); float cn = cos(orb.z), sn = sin(orb.z); q = vec3(q.x * cn + q.z * sn, q.y, -q.x * sn + q.z * cn); vT = tl; gl_Position = projectionMatrix * modelViewMatrix * vec4(q * re, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform float k; varying float vT; void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor = vec4(vec3(1.0, 0.9, 0.75) * (1.0 - vT) * 1.3 * k, 1.0); }' });
  const l = new THREE.LineSegments(geo, mat); l.frustumCulled = false; const g = new THREE.Group(); g.quaternion.setFromUnitVectors(new V3(0, 1, 0), EPOLE); g.add(l); E.g.add(g); return { g, mat }; })();
const marsSwarm = swarm(P.mars.g, P.mars.r, (shell) => { shell(500, 12, 1.08, 1.14, 25 * d2r, 0.9); shell(80, 1, 1.3, 1.5, 0.02, 0.9); }); // (Mars's lesser jewel: never near the camera in the title, there for the story)
// from afar, a decorated planet is one point: its stations' summed glints, Earth's warm and bright, Mars's the lesser; drawn while its disc is under a few pixels
const glint = (s, o) => { const g = sprite(0xffd8a0, s, o); g.material.depthTest = false; scene.add(g); return g; };
RK.gE = glint(0.034, 0.75); RK.gM = glint(0.018, 0.55); RK.gE.o0 = 0.75; RK.gM.o0 = 0.55;
RK.apply = (take) => { RK.take = take; const A = take === 'A', B = take === 'B', C = take === 'C';
  for (const o of RK.eqToday) o.visible = A; tethers.visible = A || B; crownEq.g.visible = crownHalo.g.visible = B; climbers.visible = B || C; lift.visible = C;
  capSwarm.g.visible = traffic.g.visible = marsSwarm.g.visible = RK.gE.visible = RK.gM.visible = C; E.m.material.uniforms.cap.value = C ? 1 : 0; tethers.material.color.setHex(B ? 0xffe8c8 : 0xd8e4f0); };
RK.update = (lk, t) => { const take = typeof Variant !== 'undefined' ? Variant.get('earthRings') : 'A'; if (take !== RK.take) RK.apply(take); if (take === 'A') return;
  glassMat.uniforms.k.value = lk; crownEq.pearls.material.opacity = crownHalo.pearls.material.opacity = lk; tethers.material.opacity = (take === 'B' ? 0.5 : 0.32) * lk; lift.line.material.opacity = 0.4 * lk; for (const s of lift.children) if (s.isSprite) s.material.opacity = 0.85 * lk;
  climbers.material.opacity = lk; capSwarm.mat.uniforms.k.value = traffic.mat.uniforms.k.value = lk; capSwarm.mat.uniforms.t.value = traffic.mat.uniforms.t.value = marsSwarm.mat.uniforms.t.value = t; if (take === 'B') RK.haloAim();
  const top = take === 'B' ? 1.49 * R_EQ : LIFT_TOP, cp = climbers.geometry.attributes.position.array; // three climbers per elevator, riding at their own pace
  for (let i = 0; i < LIFT_N; i++) { const a = (i + 0.5) / LIFT_N * Math.PI * 2 + 0.2; for (let j = 0; j < 3; j++) { const f = (t * 0.035 * (1 + j * 0.3) + i * 0.37 + j * 0.31) % 2, u = f > 1 ? 2 - f : f, r = RE * (1.001 + (top - 1.001) * u); cp.set([Math.cos(a) * r, 0, Math.sin(a) * r], (i * 3 + j) * 3); } }
  climbers.geometry.attributes.position.needsUpdate = true; };
RK.glints = (o, px) => { if (o.k === 'mars') marsSwarm.mat.uniforms.k.value = RK.take === 'C' ? Math.max(0, Math.min(1, (px - 30) / 60)) : 0; if (RK.take !== 'C' || (o.k !== 'earth' && o.k !== 'mars')) return; /* (Mars's stations fade as it shrinks, as Earth's do, or they pile into one bright pixel) */ const g = o.k === 'earth' ? RK.gE : RK.gM; g.position.copy(P[o.k].g.position); g.material.opacity = g.o0 * Math.max(0, Math.min(1, (6 - px) / 4)); };
const moon = new THREE.Mesh(new THREE.SphereGeometry(RE * 0.273, 48, 32), new THREE.MeshStandardMaterial({ color: 0x9a9a96, roughness: 1 })); moon.position.set(RE * 60.3 * 0.8, RE * 4, -RE * 60.3 * 0.6); E.g.add(moon);
// the beam that feeds Earth from the Sun: a thread of light, and a line so it still shows from far away
const beam = { core: new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe6c0, opacity: 0.9, ...add })), line: new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), new V3()]), new THREE.LineBasicMaterial({ color: 0xffd8a0, opacity: 0.55, ...add })) };
scene.add(beam.core, beam.line); beam.core.frustumCulled = false; beam.line.frustumCulled = false;
// markers: where a planet is smaller than a pixel, a point of fixed size stands in (dimmed as its true disc grows)
const MK = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 5 * DPR, sizeAttenuation: false, vertexColors: true, map: glowTex, ...add }));
MK.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PL.length * 3), 3)); MK.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PL.length * 3), 3)); MK.frustumCulled = false; scene.add(MK);
// the motion: each planet's recent path through the galaxy (its orbit, plus how far the Sun has carried it since), and the Sun's own
const TAIL_Y = 0.35, TN = 160;
for (const o of PL) { const g = new THREE.BufferGeometry(), col = new Float32Array(TN * 3), c = new THREE.Color(o.col); for (let i = 0; i < TN; i++) { const f = Math.pow(1 - i / (TN - 1), 2) * 0.7; col.set([c.r * f, c.g * f, c.b * f], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, ...add })); l.frustumCulled = false; scene.add(l); P[o.k].tail = l; }
const sunTail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), HEAD.clone().multiplyScalar(-V_SUN * 1.2)]), new THREE.LineBasicMaterial({ vertexColors: true, ...add }));
sunTail.geometry.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.85, 0.6, 0, 0, 0], 3)); sunTail.frustumCulled = false; scene.add(sunTail);
const headLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(), HEAD.clone().multiplyScalar(14)]), new THREE.LineBasicMaterial({ vertexColors: true, ...add }));
headLine.geometry.setAttribute('color', new THREE.Float32BufferAttribute([0.5, 0.5, 0.5, 0.9, 0.9, 0.9], 3)); headLine.frustumCulled = false; scene.add(headLine);
const tv = new V3();
function updatePlanets(year, tailA) {
  const mp = MK.geometry.attributes.position.array, mc = MK.geometry.attributes.color.array, c = new THREE.Color(), h = innerHeight * DPR, fov = Math.tan(cam.fov * d2r / 2);
  PL.forEach((o, i) => { const p = P[o.k]; helio(o.el, year, p.g.position); mp.set([p.g.position.x, p.g.position.y, p.g.position.z], i * 3);
    const px = p.r / Math.max(1e-12, cam.position.distanceTo(p.g.position)) / fov * h / 2, k = Math.max(0, Math.min(1, (3 - px) / 2));
    if (o.k === 'earth') { const rb = roundBloom.enabled, lk = Math.max(0, Math.min(1, rb ? (px - 3) / 14 : (px - 30) / 60)); E.halo.material.opacity = rb ? 0 : 0.55 * (1 - lk) * Math.max(0, Math.min(1, (px - 1) / 2)); /* (the round bloom: Earth's own lights back as they were, the painted halo off: "doesnt look as pretty", 2026-10-14) */ { const cw = 0.07 * px; beam.core.material.opacity = 0.9 * Math.max(0, Math.min(1, (cw - 1) / 1.5)); } /* (the beam's core thinner than a pixel drew as beads the bloom caught: the line alone carries it there) */ E.m.material.uniforms.lights.value = lk; ringMat.uniforms.k.value = lk; tethers.material.opacity = 0.32 * lk; jewel.mat.uniforms.k.value = lk; RK.update(lk, performance.now() / 1000); for (const hb of E.hubs) hb.material.opacity = 0.8 * lk; } /* a shrinking Earth's lights fade, or they pile into one bright pixel and the bloom draws it as a square (2026-10-07: "they booth become light squares") */ RK.glints(o, px); c.set(o.col).multiplyScalar(k); mc.set([c.r, c.g, c.b], i * 3);
    const pos = p.tail.geometry.attributes.position.array; for (let j = 0; j < TN; j++) { const back = TAIL_Y * j / (TN - 1); helio(o.el, year - back, tv).addScaledVector(HEAD, -V_SUN * back); pos.set([tv.x, tv.y, tv.z], j * 3); }
    p.tail.geometry.attributes.position.needsUpdate = true; p.tail.material.opacity = tailA; });
  MK.geometry.attributes.position.needsUpdate = true; MK.geometry.attributes.color.needsUpdate = true; sunTail.material.opacity = tailA; headLine.material.opacity = tailA;
  // the beam: from the Sun's face to the ring city
  const e = P.earth.g.position, dir = tv.copy(e).normalize(), a = dir.clone().multiplyScalar(RSUN * 1.05), rn = new V3(0, 1, 0).applyQuaternion(E.tilt.quaternion), toS = dir.clone().negate(), rq = toS.clone().addScaledVector(rn, -toS.dot(rn)).normalize(), b = e.clone().addScaledVector(toS, RE * 0.98), len = a.distanceTo(b); // it ends on Earth's day side, behind the planet from here (2026-10-07: "I'd rather have the beam shoot into the other side of the planet that I can't see")
  E.m.quaternion.setFromUnitVectors(new V3(0, 1, 0), EPOLE).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), ((year - 7755) * 366.256 % 1) * Math.PI * 2)); // a sidereal day per turn, on its real axis
  E.eqRing.quaternion.copy(E.m.quaternion); // the orbital ring and its elevators turn with the ground they hang from
  jewel.mat.uniforms.sunL.value.copy(toS).applyQuaternion(jewel.g.quaternion.clone().invert()); jewel.mat.uniforms.t.value = performance.now() / 1000;
  E.m.material.uniforms.sun.value.copy(toS); ringMat.uniforms.sun.value.copy(toS); ringMat.uniforms.center.value.copy(e); glassMat.uniforms.sun.value.copy(toS); glassMat.uniforms.center.value.copy(e); capSwarm.mat.uniforms.sunL.value.copy(jewel.mat.uniforms.sunL.value);
  beam.core.position.copy(a).add(b).multiplyScalar(0.5); beam.core.scale.set(RE * 0.035, len, RE * 0.035); beam.core.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize());
  beam.line.geometry.attributes.position.setXYZ(0, a.x, a.y, a.z); beam.line.geometry.attributes.position.setXYZ(1, b.x, b.y, b.z); beam.line.geometry.attributes.position.needsUpdate = true;
  E.rim.material.uniforms.sun.value.copy(dir).negate();
}

// ═══ scene 2: Pluto, in Pluto radii ═══
// the hand-over between the scenes is invisible when everything you can see matches: the same stars (one sky, shared), the same Sun,
// the same dot for Pluto (2026-10-07: "there's a sudden jump")
const scene2 = new THREE.Scene(), cam2 = new THREE.PerspectiveCamera(36, 16 / 9, 0.001, 1e7), sky2 = sky.clone(); scene2.add(sky2);
const plutoMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshStandardMaterial({ map: plutoTexture(), color: 0x8c8c8c, roughness: 1, metalness: 0 })); scene2.add(plutoMesh);
// the haze: thin, blue, and brightest where the Sun shines through it from behind, as New Horizons saw it leaving (July 2015)
const haze = new THREE.Mesh(new THREE.SphereGeometry(1.025, 96, 64), new THREE.ShaderMaterial({ ...add, uniforms: { sun: { value: new V3(1, 0, 0) } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vW = normalize((modelMatrix * vec4(normal, 0.0)).xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 sun; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = 1.0 - abs(dot(vN, vV)); float lit = smoothstep(-0.35, 0.5, dot(vW, sun)); float a = pow(f, 4.5) * (0.08 + 0.75 * lit); gl_FragColor = vec4(vec3(0.42,0.62,1.0) * a, a); }' }));
scene2.add(haze); haze.scale.setScalar(1);
const charon = new THREE.Mesh(new THREE.SphereGeometry(606 / 1188, 48, 32), new THREE.MeshStandardMaterial({ color: 0x6c6a6a, roughness: 1 })); charon.position.set(-19591 / 1188, 0, 0); plutoMesh.add(charon); // over the sub-Charon point, opposite Sputnik
const sun2 = new THREE.DirectionalLight(0xfff0e0, 2.4); scene2.add(sun2); scene2.add(new THREE.AmbientLight(0xffffff, 0.01));
const sunStar = new THREE.Group(); sunStar.add(sprite(0xffc890, 0.05, 0.9), sprite(0xff9a50, 0.22, 0.12)); scene2.add(sunStar);
const mk2 = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)).setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0], 3)), MK.material); mk2.frustumCulled = false; scene2.add(mk2);
// the colony's lights (2026-10-07: "maybe have it night lit? Like building lights ... How earth looks like at night ... To make the heart
// visible"): settlements strung along the rim of Sputnik Planitia's ice the way Earth's cities trace its coasts, fewer on the eastern
// lobe, a few roads across the plain, Tombaugh the brightest. Drawn only on the night side (a shader fades them toward the terminator).
const townMat = new THREE.ShaderMaterial({ ...add, uniforms: { sun: { value: new V3(1, 0, 0) }, px: { value: 1.6 * DPR }, fade: { value: 1 } },
  vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform vec3 sun; uniform float px; uniform float fade; attribute vec3 color; varying vec3 vC; varying float vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vA = fade * (1.0 - smoothstep(-0.14, 0.02, dot(normalize(w.xyz), sun))); vC = color; gl_PointSize = px; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader: '#include <logdepthbuf_pars_fragment>\nvarying vec3 vC; varying float vA; void main(){\n#include <logdepthbuf_fragment>\nvec2 p = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.05, length(p)) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * a, a); }' });
const townPts = new THREE.Points(new THREE.BufferGeometry(), townMat); townPts.frustumCulled = false; plutoMesh.add(townPts);
{ const pts = [], cols = [], c = new THREE.Color(), dir = (L, B) => new V3(Math.cos(B * d2r) * Math.cos(L * d2r), Math.sin(B * d2r), -Math.cos(B * d2r) * Math.sin(L * d2r));
  const put = (L, B, hex, k) => { const q = dir(L, B).multiplyScalar(1.0015); pts.push(q.x, q.y, q.z); c.set(hex).multiplyScalar(k); cols.push(c.r, c.g, c.b); };
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const town = (L, B, n, spread, k) => { for (let i = 0; i < n; i++) put(L + gauss() * spread / Math.cos(B * d2r), B + gauss() * spread, Math.random() < 0.1 ? 0xfff2e0 : 0xffb870, k * (0.35 + Math.random() * 0.65)); };
  // an organic, broken rim: the radius wanders with a few random harmonics, and the lights thin out and gap along it (no clean outline)
  const rim = (cl, cb, rl, rb, nTowns, k, gapK) => { const h = [1, 2, 3].map(() => [Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3]), sites = [];
    const R = (a) => 1 + 0.07 * Math.sin(3 * a + h[0][0]) + 0.05 * Math.sin(5 * a + h[0][1]) + 0.035 * Math.sin(9 * a + h[0][2]), dens = (a) => Math.max(0, Math.sin(2 * a + h[1][0]) * 0.5 + Math.sin(7 * a + h[1][1]) * 0.35 + gapK);
    const at = (a, f) => [cl + Math.cos(a) * rl * R(a) * f, cb + Math.sin(a) * rb * R(a) * f];
    for (let i = 0; i < nTowns; i++) { let a; do a = Math.random() * Math.PI * 2; while (Math.random() > dens(a)); const [L, B] = at(a, 1 + gauss() * 0.05); sites.push([L, B]); town(L, B, 12 + Math.random() * 40, 0.3 + Math.random() * 0.6, k); }
    for (let i = 0; i < 4200; i++) { const a = Math.random() * Math.PI * 2; if (Math.random() > dens(a)) continue; const [L, B] = at(a, 1 + gauss() * 0.06); put(L, B, 0xffa860, k * (0.2 + Math.random() * 0.3)); }
    return sites; };
  const west = rim(-8, 14, 20, 30, 38, 0.5, 0.5), east = rim(20, 6, 20, 24, 16, 0.4, 0.25);
  const road = (a, b) => { const m = [(a[0] + b[0]) / 2 + gauss() * 4, (a[1] + b[1]) / 2 + gauss() * 4]; for (let i = 0; i < 50; i++) { const t = Math.random(), u = 1 - t, L = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], B = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]; put(L + gauss() * 0.12, B + gauss() * 0.12, 0xffc890, 0.12 + Math.random() * 0.14); } };
  for (let i = 0; i < 4; i++) road(west[(i * 5) % west.length], east[(i * 3) % east.length]);
  for (let i = 0; i < 3; i++) road(west[i * 2], west[(i * 2 + 9) % west.length]);
  for (let i = 0; i < 260; i++) { const L = -28 + Math.random() * 46, B = -14 + Math.random() * 42; if (((L + 8) / 20) ** 2 + ((B - 14) / 30) ** 2 < 0.8 && Math.random() < 0.5) put(L, B, 0xffd0a0, 0.1 + Math.random() * 0.15); } // outposts on the ice
  town(-26, 11, 160, 0.7, 0.75); put(-26, 11, 0xe8f0ff, 0.9); // Tombaugh on the heart's western rim (11°N: in 7755's summer the Sun still sets there), the reactor at its heart
  townPts.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); townPts.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); }
// the pole: IAU, RA 132.993 Dec -6.163 (Pluto spins backward, axis 119.6 degrees to its orbit); Tombaugh at the heart's west edge (~18N)
const POLE = (() => { const ra = 132.993 * d2r, de = -6.163 * d2r, eps = 23.4392911 * d2r, q = [Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de)]; return E2T(q[0], Math.cos(eps) * q[1] + Math.sin(eps) * q[2], -Math.sin(eps) * q[1] + Math.cos(eps) * q[2]).normalize(); })();
const TOWN_L = new V3(Math.cos(11 * d2r) * Math.cos(-26 * d2r), Math.sin(11 * d2r), -Math.cos(11 * d2r) * Math.sin(-26 * d2r)).normalize(); // the map's L=-26, B=+11
const CAMDIR0 = new V3(), QNORTH = new THREE.Quaternion(), QI = new THREE.Quaternion(), QT = new THREE.Quaternion();
let SUNDIR = new V3(), CAMDIR = new V3(), CAMUP = new V3(), FEND = new V3();
const NORTHK = Q.has('north') ? +Q.get('north') : 0.5;
const PHASE = (Q.has('phase') ? +Q.get('phase') : 126) * d2r, FOVEND = Q.has('fov') ? +Q.get('fov') : 50, SUNF = Q.has('sunf') ? +Q.get('sunf') : 0.44, TILT = (Q.has('tilt') ? +Q.get('tilt') : -12) * d2r; // ?phase= the angle Sun-Pluto-camera (more: less daylight, the Sun further into frame)
function setPluto(dir0) {
  SUNDIR.copy(P.pluto.g.position).negate().normalize(); haze.material.uniforms.sun.value.copy(SUNDIR); sun2.position.copy(SUNDIR).multiplyScalar(100); sunStar.position.copy(SUNDIR).multiplyScalar(4e5);
  // turn Pluto on its real axis until the town is just before sunrise (it spins right-handed about this pole)
  const a1 = new V3().crossVectors(POLE, new V3(0, 1, 0)).normalize(), a2 = new V3().crossVectors(POLE, a1), basis = (phi) => { const A = a1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(a2, Math.sin(phi)); return new THREE.Matrix4().makeBasis(A, POLE, new V3().crossVectors(A, POLE)); };
  // the ending mirrors the opening (2026-10-07: Pluto "doesnt feel connected to the rest of the solar system like earth does"): the
  // camera stays on the wide shot's side of Pluto (no swing), turned from the Sun by the phase angle, and frames Pluto with the Sun in it
  // in 7755 the north is tipped toward the Sun, and from the wide shot's side the heart sat on the far upper limb (2026-10-07: "the love town
  // is facing the top"): the camera comes in partly from Pluto's north, NORTHK of the way (the night side seen from above the heart)
  const d0 = (dir0 || wideLook.clone().addScaledVector(wideDir, WIDE[2]).sub(P.pluto.g.position)).clone().normalize(), pw = d0.clone().addScaledVector(SUNDIR, -d0.dot(SUNDIR)).normalize(), pn = POLE.clone().addScaledVector(SUNDIR, -POLE.dot(SUNDIR)).normalize(), perp = pw.clone().lerp(pn, NORTHK).normalize();
  CAMDIR.copy(SUNDIR).multiplyScalar(Math.cos(PHASE)).addScaledVector(perp, Math.sin(PHASE)).normalize();
  CAMDIR0.copy(SUNDIR).multiplyScalar(Math.cos(PHASE)).addScaledVector(pw, Math.sin(PHASE)).normalize(); QNORTH.setFromUnitVectors(CAMDIR0, CAMDIR); // the approach heads for CAMDIR0 (no swing far out); the turn to the north is an orbit close in
  // Pluto turned on its real axis until the heart faces the camera from the night side, so its lights show
  const pick = (rising) => { let best = 0, err = 9; for (let i = 0; i < 3600; i++) { const phi = i / 3600 * Math.PI * 2, t = TOWN_L.clone().applyMatrix4(basis(phi)), t2 = TOWN_L.clone().applyMatrix4(basis(phi + 0.01)), el = Math.asin(t.dot(SUNDIR)) / d2r, el2 = Math.asin(t2.dot(SUNDIR)) / d2r;
    if ((el2 > el) === rising && Math.abs(el + 3) < err) { err = Math.abs(el + 3); best = phi; } } return best; };
  const HEART_L = new V3(Math.cos(14 * d2r) * Math.cos(-8 * d2r), Math.sin(14 * d2r), -Math.cos(14 * d2r) * Math.sin(-8 * d2r));
  let best = 0, bestK = -9; for (let i = 0; i < 3600; i++) { const phi = i / 3600 * Math.PI * 2, h = HEART_L.clone().applyMatrix4(basis(phi)), k = h.dot(CAMDIR) - Math.max(0, h.dot(SUNDIR) + 0.12) * 4; if (k > bestK) { bestK = k; best = phi; } } // the heart in the night, facing the camera, its lights on
  plutoMesh.quaternion.setFromRotationMatrix(basis(best));
  const town = TOWN_L.clone().applyMatrix4(basis(best));
  // the end frame: looking between Pluto and the Sun, the two on one horizontal line (the Sun on the right), tilted a little
  FEND.copy(CAMDIR).negate().lerp(SUNDIR, SUNF).normalize();
  CAMUP.crossVectors(SUNDIR, CAMDIR.clone().negate()).normalize(); if (SUNDIR.dot(new V3().crossVectors(FEND, CAMUP)) < 0) CAMUP.negate(); CAMUP.applyAxisAngle(FEND, TILT);
  townMat.uniforms.sun.value.copy(SUNDIR);
}

// ═══ sound: every sound synthesized here (rule 9). Round 2 (2026-10-07: "it doesnt convey the gravity and scale and heft of an interstellar
// spectacle"): a score, not effects. Two characters to pick from (S switches, ?sfx=abyss): "organ", pipe-organ chords in the spirit of
// Interstellar over a sub-bass floor and a 9 s dark hall; "abyss", detuned brass-like drones and a throat-like growl. The opening's chord
// grows with the view and resolves into a braam when the system is whole; the flight is a Shepard tone (it rises forever) over a rumble;
// the arrival is a reversed swell into a deep impact, then a cold high chord. M mutes.
const Snd = (() => {
  let ac = null, master, dry, wet, white, brown, shaper, set = Q.get('sfx') === 'abyss' ? 'abyss' : 'organ', muted = false;
  let chord = null, sub = null, beam = null, flightV = null, near = 0, wide = 0, phase = 0;
  const LVL = AGENT && !agentWants('sound') ? 0 : 0.7; // silent in an agent's browser pane, as the game is (audio.js AGENT_PANE): now that it wakes, it would play there
  const N = (n) => 27.5 * Math.pow(2, n / 12); // semitones above A0
  const CH = { open: [12, 19, 24, 27, 31], whole: [8, 15, 20, 24, 27, 32, 36], flight: [10, 17, 22, 26, 29, 34], cold: [27, 34, 39, 43] }; // the cold chord now C3-E4 (it was C5-E6) // Am, F(add9), G, C high
  const lin = (g, v, t, d = 0.05) => g.gain.setTargetAtTime(v, t, d);
  // ── devil 1 over this sound (CS-020; the user, 2026-10-16: "Menu, title screen to menu, score it, and put it in the game, I'll test it
  // there directly"). Everything above and below stays as approved; this is a music layer in devil 1's DNA, rendered offline
  // (dev/music/title-cue.mjs) and started on this sound's own events, since the picture's clock is clamped per frame: the pull's piece on
  // the key, the wide's on the bloom, out on the jump (the Shepard flight is the sound's), the menu loop after the arrival's hit.
  // Approved 2026-10-16: "SO good, I LOVE IT. The timing, the pacing, the selection of when to be quite, vs when to play what. It's all
  // beyond perfect" (FB-874); shipped the same day ("compressed for phones, still loop-exact"): AAC in audio/ (2 MB). AAC pads both ends,
  // so the menu's file holds its loop twice and plays a window of exactly one cycle (CYCLE: the master's length) from its middle: two identical
  // cycles make the window seamless wherever the padding falls. ──
  const MUS = { files: { pull: 'title-pull.m4a', wide: 'title-wide.m4a', menu: 'title-menu.m4a' }, raw: {}, buf: {}, on: false, bus: null, live: [], LVL: 1.3, CYCLE: 1486450 / 48000, gen: {} }; // (the master's own sample count: 16 bars at 124 is 1.6 samples longer, a slip each pass) // (0.6 measured 8-12 dB under the title's sound: inaudible, as FB-866's moves were)
  if (typeof DEV_HOST !== 'undefined' && DEV_HOST) window.__titleSnd = { MUS, ac: () => ac, master: () => master }; // (localhost: a page measures the mix: MUS.lim is the output)
  // (never in the harness, navigator.webdriver: the check's copy of the game had no music/ and the 404s failed its boot, 2026-10-16)
  const musWanted = () => !navigator.webdriver;
  const musFetch = () => { for (const [k, f] of Object.entries(MUS.files)) MUS.raw[k] ||= fetch('audio/' + f).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); };
  // decoded before the key (an offline context needs no gesture, and a buffer plays in any context): fetched on the key, the pull began
  // 1.04 s late and lost the hook's first note (measured 2026-10-16)
  const musBuf = (k) => MUS.buf[k] || (MUS.buf[k] = Promise.resolve(MUS.raw[k]).then((b) => (b ? (ac || new OfflineAudioContext(2, 1, 48000)).decodeAudioData(b) : null)).catch(() => null));
  if (musWanted()) { musFetch(); for (const k of Object.keys(MUS.files)) musBuf(k); }
  // late (still decoding) starts at the offset it should be at; stopped while it decoded (a skip, a reset: MUS.gen), it never starts
  function mplay(k, at, { loop = false, fade = 0.05 } = {}) {
    if (!MUS.on) return; const g0 = MUS.gen[k] = (MUS.gen[k] || 0); musBuf(k).then((buf) => { if (!buf || !MUS.on || MUS.gen[k] !== g0) return; const now = ac.currentTime, t = Math.max(now, at), off = Math.max(0, now - at);
      if (!loop && off >= buf.duration) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = loop;
      const x = loop ? seamAt(buf) : 0; if (loop) { s.loopStart = x; s.loopEnd = x + Math.min(MUS.CYCLE, buf.duration); } // the window from the middle
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + fade); s.connect(g); g.connect(MUS.bus); s.start(t, loop ? x + off % MUS.CYCLE : off); MUS.live.push({ k, s, g }); }); }
  // the loop's window: from the file's middle, moved up to 2048 samples to where the wrap's jump is smallest (Safari keeps AAC's padding
  // and its wrap measured 0.025 at the exact middle, Chrome 0.0016; any window inside the two cycles repeats, so only the seam's spot matters)
  function seamAt(buf) { const sr = buf.sampleRate, C = Math.round(MUS.CYCLE * sr), mid = Math.round((buf.length - C) / 2), ch = [...Array(buf.numberOfChannels)].map((_, c) => buf.getChannelData(c));
    let best = mid, bj = Infinity; for (let x = Math.max(0, mid - 2048); x <= mid + 2048 && x + C < buf.length; x++) { let j = 0; for (const d of ch) j += Math.abs(d[x + C - 1] - d[x]) + Math.abs(d[x + C] - d[x]); if (j < bj) { bj = j; best = x; } }
    return best / sr; }
  // (a stop also silences pieces still decoding: MUS.gen)
  function mstop(k, fade) { if (!ac) return; const t = ac.currentTime; for (const q of Object.keys(MUS.files)) if (!k || q === k) MUS.gen[q] = (MUS.gen[q] || 0) + 1; MUS.live = MUS.live.filter((m) => { if (k && m.k !== k) return true;
    const p = m.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(0.0001, t, fade / 3); try { m.s.stop(t + fade * 2 + 0.1); } catch (e) { /* stopped */ } return false; }); }
  const live = [], keep = (...gs) => { live.push(...gs); if (live.length > 60) live.splice(0, live.length - 60); }; // the hits still sounding, for a skip to silence
  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    AudioWake.add(ac); // (made on a press, it waits for the finger to lift on an iPhone: util.js)
    document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); }); // put away, the score sleeps too (the game's sound does: audio.js)
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.3; lim.connect(ac.destination);
    master = ac.createGain(); master.gain.value = LVL; master.connect(lim); MUS.lim = lim;
    if (PROF) { const an = ac.createAnalyser(); an.fftSize = 2048; lim.connect(an); const buf = new Float32Array(2048); let pk = 0, ss = 0, n = 0; setInterval(() => { an.getFloatTimeDomainData(buf); for (const x of buf) { pk = Math.max(pk, Math.abs(x)); ss += x * x; n++; } }, 50); setInterval(() => { console.log('level', (performance.now() / 1000).toFixed(1), (20 * Math.log10(Math.sqrt(ss / Math.max(1, n)) + 1e-9)).toFixed(1), 'dB rms, peak', (20 * Math.log10(pk + 1e-9)).toFixed(1)); pk = ss = n = 0; }, 500); }
    // a dark hall: 9 s, highs dying faster than lows, a little pre-delay
    const len = ac.sampleRate * 9, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len, k = 0.02 + 0.9 * t; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 2.2) * Math.min(1, i / (ac.sampleRate * 0.05)); } }
    const conv = ac.createConvolver(); conv.buffer = ir; const pre = ac.createDelay(); pre.delayTime.value = 0.04; pre.connect(conv); conv.connect(master);
    wet = ac.createGain(); wet.gain.value = 0.9; wet.connect(pre); dry = ac.createGain(); dry.gain.value = 0.55; dry.connect(master);
    white = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); brown = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    { const w = white.getChannelData(0), b = brown.getChannelData(0); let l = 0; for (let i = 0; i < w.length; i++) { w[i] = Math.random() * 2 - 1; l = (l + 0.02 * w[i]) / 1.02; b[i] = l * 3.5; } }
    shaper = (amt) => { const ws = ac.createWaveShaper(), c = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1024 - 1; c[i] = Math.tanh(x * amt) / Math.tanh(amt); } ws.curve = c; return ws; };
    // the floor: a sub that never leaves
    sub = mkOsc('sine', N(0)); sub.g = ac.createGain(); sub.g.gain.value = 0; sub.connect(sub.g); sub.g.connect(dry); sub.start();
    // Earth's beam: a glassy cluster, slowly beating, only while you're near it
    beam = ac.createGain(); beam.gain.value = 0; beam.connect(dry); beam.connect(wet);
    for (const [f, a] of [[N(48), 0.03], [N(48) * 1.0035, 0.03], [N(55), 0.02], [N(60), 0.012], [N(67), 0.006]]) { const o = mkOsc('sine', f), g = ac.createGain(); g.gain.value = a; o.connect(g); g.connect(beam); o.start(); }
    // the flight: a Shepard tone (eight octaves gliding up under a bell-shaped window: it rises and never arrives), a rumble, air
    { const g = ac.createGain(); g.gain.value = 0; g.connect(dry); g.connect(wet); const vs = [];
      for (let i = 0; i < 8; i++) { const o = mkOsc('triangle', 30), og = ac.createGain(); og.gain.value = 0; o.connect(og); og.connect(g); o.start(); vs.push({ o, og, i }); }
      const rum = src(brown), rl = ac.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 90; const rg = ac.createGain(); rg.gain.value = 0; rum.connect(rl); rl.connect(rg); rg.connect(dry); rum.start();
      const air = src(white), ab = ac.createBiquadFilter(); ab.type = 'bandpass'; ab.Q.value = 0.7; ab.frequency.value = 700; const agn = ac.createGain(); agn.gain.value = 0; air.connect(ab); ab.connect(agn); agn.connect(dry); agn.connect(wet); air.start();
      flightV = { g, vs, rg, agn, ab }; }
    setChord('open', 6, 0.0);
  }
  const mkOsc = (type, f) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const src = (buf) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; return s; };
  const organWave = () => { const h = [0, 1, 0.62, 0.32, 0.46, 0.1, 0.26, 0.04, 0.09, 0, 0.03, 0, 0.04, 0, 0, 0, 0.05], re = new Float32Array(h.length), im = Float32Array.from(h); return ac.createPeriodicWave(re, im); };
  // one note of the bed, in the chosen character
  function note(f, out, vel) {
    const g = ac.createGain(); g.gain.value = vel; g.connect(out); const oscs = [];
    if (set === 'organ') { const w = organWave(); for (const dt of [-4, 4]) { const o = mkOsc('sine', f); o.setPeriodicWave(w); o.detune.value = dt; o.connect(g); oscs.push(o); } }
    else { for (const dt of [-11, 0, 9]) { const o = mkOsc('sawtooth', f); o.detune.value = dt; const og = ac.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(g); oscs.push(o); } }
    oscs.forEach((o) => o.start()); return { g, stop: (t) => oscs.forEach((o) => o.stop(t)) };
  }
  function setChord(name, fade = 4, level = 0.0) {
    const t = ac.currentTime, old = chord;
    const out = ac.createGain(); out.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = set === 'abyss' ? 4 : 0.5; lp.frequency.value = set === 'abyss' ? 260 : 500; lp.connect(out); out.connect(dry); out.connect(wet);
    const notes = CH[name].map((n, k) => note(N(n), lp, (set === 'organ' ? 0.11 : 0.07) / (1 + k * 0.18)));
    let growl = null;
    if (set === 'abyss') { const n = src(brown), b1 = ac.createBiquadFilter(), b2 = ac.createBiquadFilter(); b1.type = b2.type = 'bandpass'; b1.frequency.value = 230; b2.frequency.value = 640; b1.Q.value = b2.Q.value = 6; const gg = ac.createGain(); gg.gain.value = 0.5; n.connect(b1); n.connect(b2); b1.connect(gg); b2.connect(gg); gg.connect(lp); n.start(); growl = n;
      const l = mkOsc('sine', 0.07), lg = ac.createGain(); lg.gain.value = 60; l.connect(lg); lg.connect(b1.frequency); l.start(); }
    out.gain.setTargetAtTime(level, t, fade / 3);
    chord = { out, lp, notes, growl, name };
    if (old) { old.out.gain.setTargetAtTime(0, t, fade / 3); const end = t + fade * 2.5; old.notes.forEach((n) => n.stop(end)); if (old.growl) old.growl.stop(end); }
    sub.frequency.setTargetAtTime(N(CH[name][0]), t, 1.5); // the chord's root (an octave lower sat near 22 Hz: no speaker plays it, and it ate the headroom)
  }
  const on = () => ac && ac.state === 'running' && !muted;
  let skips = 0; // (a skip voids the opening's late timers: the bloom's chord)
  // the braam: detuned saws on a root, its octaves and fifth, through a shaper; a filter that opens fast and closes slow; a sub that drops;
  // a blast of brown noise. Low roots only (2026-10-07: the arrival's high shimmer was "a little annoying how long it goes and how high it is")
  function braam(t, root, level = 0.34, len = 7, bend = 1) {
    const g = ac.createGain(); g.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; const sh = shaper(set === 'abyss' ? 5 : 2.5);
    for (const [mul, dt] of [[1, -9], [1, 8], [2, -6], [2, 7], [3, 0], [4, 5]]) { const o = mkOsc('sawtooth', root * mul); o.detune.value = dt; if (bend !== 1) o.frequency.exponentialRampToValueAtTime(root * mul * bend, t + len * 0.6); o.connect(sh); o.start(t); o.stop(t + len + 2); }
    sh.connect(lp); lp.connect(g); g.connect(dry); g.connect(wet); keep(g);
    lp.frequency.setValueAtTime(110, t); lp.frequency.exponentialRampToValueAtTime(1500, t + 0.42); lp.frequency.exponentialRampToValueAtTime(240, t + len * 0.7);
    env(g, t, 0.18, (set === 'abyss' ? 1.25 : 1) * level, len);
    const s = mkOsc('sine', root), sg = ac.createGain(); s.frequency.setValueAtTime(root, t); s.frequency.exponentialRampToValueAtTime(root * 0.62, t + len * 0.6); s.connect(sg); sg.connect(dry); keep(sg); env(sg, t, 0.08, Math.min(1, level * 2.8), len * 0.7); s.start(t); s.stop(t + len);
    const nz = src(brown), nl = ac.createBiquadFilter(); nl.type = 'lowpass'; nl.frequency.value = 220; const ng = ac.createGain(); nz.connect(nl); nl.connect(ng); ng.connect(dry); ng.connect(wet); keep(ng); env(ng, t, 0.2, Math.min(0.8, level * 1.8), len * 0.45); nz.start(t); nz.stop(t + len);
  }
  const env = (g, t0, a, peak, d) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); };
  return {
    init() { init(); braam(ac.currentTime + 0.15, N(12), 0.16, 8);
      if (!MUS.bus && musWanted()) { musFetch(); MUS.on = true; MUS.bus = ac.createGain(); MUS.bus.gain.value = MUS.LVL; MUS.bus.connect(master); mplay('pull', ac.currentTime + 0.15); } }, bloomed: false, labelled: false,
    mute() { if (!ac) return; muted = !muted; master.gain.setTargetAtTime(muted ? 0 : LVL, ac.currentTime, 0.05); },
    duck(d) { if (!ac) return; master.gain.setTargetAtTime(d || muted ? 0 : LVL, ac.currentTime, d ? 0.25 : 0.8); }, // the game's title: quiet while you play, back when you return
    toggle() { if (!ac) return; set = set === 'organ' ? 'abyss' : 'organ'; if (chord) setChord(chord.name, 2, chord.out.gain.value || 0.2); return set; },
    reset() { this.bloomed = false; this.labelled = false; if (ac) { setChord('open', 3, 0.05); mstop(null, 1); mplay('pull', ac.currentTime + 0.15); } },
    // the opening: the chord grows and brightens as the view widens; the beam's cluster while near Earth
    scene(n, w) { if (!on()) return; const t = ac.currentTime; near = n; wide = w;
      lin(beam, 0.9 * n, t, 0.4); lin(chord.out, 0.05 + 0.26 * w * w, t, 0.6); chord.lp.frequency.setTargetAtTime((set === 'abyss' ? 260 : 450) + (set === 'abyss' ? 900 : 2600) * w * w, t, 0.8); lin(sub.g, 0.13 * w * w, t, 0.8); },
    // the whole system: a braam into the full chord
    bloom() { this.bloomed = true; if (!on()) return 0; const t0 = ac.currentTime, t = t0 + 0.32, root = N(CH.whole[0]); // a beat of near-silence before the hit: weight is contrast
      chord.out.gain.setTargetAtTime(0.004, t0, 0.05); lin(sub.g, 0, t0, 0.05);
      braam(t, root, 0.34, 7);
      const g0 = skips; setTimeout(() => { if (skips !== g0) return; setChord('whole', 2.5, 0.15); chord.lp.frequency.setTargetAtTime(set === 'abyss' ? 1200 : 3200, ac.currentTime, 1); lin(sub.g, 0.1, ac.currentTime, 1.5); }, 320);
      mstop('pull', 3); mplay('wide', t0); return 0; }, // (the wide's piece carries the beat of near-silence itself)
    key(k = 1) { if (!on()) return; const t = ac.currentTime + 0.005, n = src(white), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200 + Math.random() * 1400; bp.Q.value = 1.1; const g = ac.createGain(); n.connect(bp); bp.connect(g); g.connect(dry); env(g, t, 0.001, 0.18 * k, 0.03); n.start(t, Math.random()); n.stop(t + 0.06);
      const o = mkOsc('sine', 140 + Math.random() * 30), g2 = ac.createGain(); o.frequency.exponentialRampToValueAtTime(70, t + 0.05); o.connect(g2); g2.connect(dry); g2.connect(wet); env(g2, t, 0.002, 0.3 * k, 0.07); o.start(t); o.stop(t + 0.12); },
    tick(f = 1600, k = 1) { if (!on()) return; const t = ac.currentTime, o = mkOsc('sine', f), g = ac.createGain(); o.connect(g); g.connect(dry); g.connect(wet); env(g, t, 0.002, 0.05 * k, 0.06); o.start(t); o.stop(t + 0.1); },
    select() { if (!on()) return; const t = ac.currentTime; [[N(60), 0], [N(67), 0.08]].forEach(([f, d]) => { const o = mkOsc('sine', f), g = ac.createGain(); o.connect(g); g.connect(dry); g.connect(wet); env(g, t + d, 0.004, 0.07, 0.3); o.start(t + d); o.stop(t + d + 0.5); }); },
    // the jump: a reversed swell into the flight's chord
    go() { if (!on()) return; const t = ac.currentTime, n = src(white), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(400, t); hp.frequency.exponentialRampToValueAtTime(4000, t + 1.4); const g = ac.createGain(); n.connect(hp); hp.connect(g); g.connect(wet); g.connect(dry); keep(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); n.start(t); n.stop(t + 2);
      lin(beam, 0, t, 0.3); setChord('flight', 3, 0.1); braam(t + 0.05, N(10), 0.26, 6, 0.84); mstop(null, 0.8); },
    flight(speed) { if (!on() || !Number.isFinite(speed)) return; const t = ac.currentTime, sp = Math.min(1.2, speed), F = flightV; phase = (phase + sp * 0.012) % 1;
      F.vs.forEach((v) => { const oct = (v.i + phase) % 8, f = 24 * Math.pow(2, oct), x = (oct - 4) / 1.6; v.o.frequency.setTargetAtTime(f, t, 0.02); v.og.gain.setTargetAtTime(Math.exp(-x * x) * 0.09, t, 0.05); });
      lin(F.g, 0.6 * Math.min(1, sp * 1.4), t, 0.15); lin(F.rg, 0.4 * sp, t, 0.1); lin(F.agn, 0.07 * sp, t, 0.1); F.ab.frequency.setTargetAtTime(500 + 1800 * sp, t, 0.1); },
    // the arrival: a deep impact under a reversed cymbal, then Pluto's cold chord
    arrive() { if (!on()) return; const t0 = ac.currentTime, t = t0 + 0.34; // the flight sucks out, then the hit
      lin(flightV.g, 0, t0, 0.06); lin(flightV.rg, 0, t0, 0.08); lin(flightV.agn, 0, t0, 0.06); chord.out.gain.setTargetAtTime(0.003, t0, 0.05);
      braam(t, N(3), 0.4, 5.5);
      setTimeout(() => setChord('cold', 5, 0.07), 340); lin(sub.g, 0.08, t + 1, 3); sub.frequency.setTargetAtTime(N(3), t, 2);
      mstop(null, 0.3); mplay('menu', t + 1.4, { loop: true, fade: 2.5 }); }, // the hit alone, then the menu's loop
    // a skip: everything out in a few hundredths, the hall left to ring under the cut; the arrival's hit follows
    skip() { skips++; if (!on()) return; const t = ac.currentTime; for (const g of live.splice(0)) { const p = g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(0.0001, t, 0.03); }
      for (const g of [beam, sub.g, flightV.g, flightV.rg, flightV.agn, chord.out]) lin(g, 0, t, 0.03); mstop(null, 0.09); },
    update() {},
  };
})();

// ═══ the camera ═══
const ui = Object.fromEntries(['press', 'logo', 'term', 'stamp', 'foot', 'where', 'again', 'rate', 'epoch', 'typed', 'boot', 'tgt', 'wr', 'cut', 'skip'].map((k) => [k, root.getElementById(k)]));
ui.logo.dataset.v = Q.get('logo') || '1';
// one prompt (2026-10-07: "Why are there two press any keys now...?"): a browser starts sound only on a key, so the title waits on black
// with the logo and PRESS ANY KEY; that key starts the sound and the opening, which then runs on by itself to Pluto (any key skips ahead)
if (STILL || Q.has('nogate')) { ui.boot.classList.add('gone'); ui.press.style.opacity = 0; } else for (const k of ['stamp', 'foot']) ui[k].style.opacity = 0;
const labels = PL.filter((o) => !['mercury', 'venus', 'mars'].includes(o.k)).map((o) => { const d = document.createElement('div'); d.className = 'lab' + (o.k === 'pluto' || o.k === 'earth' ? ' hi' : ''); d.innerHTML = `${o.k === 'pluto' ? 'pluto · tombaugh' : o.k}<small></small>`; root.getElementById('ui').appendChild(d); return { o, d, s: d.querySelector('small') }; }); // the inner three sit inside Earth's label at this scale
const headLab = document.createElement('div'); headLab.className = 'head'; headLab.textContent = '→ cygnus · 246 km/s'; root.getElementById('ui').appendChild(headLab);
// azimuth, elevation (degrees); the distance is worked out. 108° and 28°, exactly: from the opening's Earth shot that's the ~126° sweep the
// user called "perfection". Changing either reroutes it (following Pluto's azimuth cut it to 12°; picking the elevation for Pluto's label
// lost the Sun mid-sweep: "the camera work from earth to sun for some reason got worse"). Pluto's label moves instead, never the camera.
const WIDE = Q.has('wide') ? Q.get('wide').split(',').map(Number) : [108, 28];
const wideDir = new V3(Math.cos(WIDE[1] * d2r) * Math.cos(WIDE[0] * d2r), Math.sin(WIDE[1] * d2r), Math.cos(WIDE[1] * d2r) * Math.sin(WIDE[0] * d2r)), wideLook = new V3();
function frameWide() { // the Sun in the middle, seen side-on to Pluto; the distance worked out so Pluto sits at 92% of the half-width: barely in frame
  const fwd = wideDir.clone().negate(), R = new V3().crossVectors(fwd, new V3(0, 1, 0)).normalize(), pp = P.pluto.g.position, tanH = Math.tan(cam.fov * d2r / 2) * cam.aspect;
  wideLook.set(0, 0, 0); WIDE[2] = Math.abs(pp.dot(R)) / (0.92 * tanH) + pp.dot(wideDir);
}
const easeIO = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp01 = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const PULL = 16, HOLD = 9, D0 = RE * 7, FLY = 8, ARC = Q.has('arc') ? +Q.get('arc') * d2r : -0.25;
const GATE = !STILL && !Q.has('nogate'); let state = STILL === 'wide' ? 'wide' : GATE ? 'boot' : 'pull', T = STILL === 'wide' ? PULL : 0, fT = 0, flight = null, active = 1, vis = state === 'boot' ? 0 : 1, tailK = 0; // (vis from 0 on the waiting shot: from 1 every orbit showed for its first half second, 2026-10-14)
const camPos = new V3(), camLook = new V3();
const pullRate = (u) => Math.exp(Math.log(1 / 35064) + (Math.log(0.1) - Math.log(1 / 35064)) * sm(0.15, 0.9, u)); // fifteen minutes a second near Earth, a turn in ~1.5 min (an hour spun it 15° a second, "ridiclously fast"; two minutes, "it doesnt it even seem like it's rotating": 2026-10-07), a year in ten seconds wide
const flyRate = (v) => Math.exp(Math.log(1 / 31557600) + (Math.log(0.1) - Math.log(1 / 31557600)) * v); // time slows back to real time as you arrive: the opening, mirrored
const flyDist = (u, d0) => { const f = Math.pow(sm(0, 1, u), 1.6), k = 1 - (1 - f) * (1 - f); return d0 * Math.pow(3.3 * P.pluto.r / d0, k); };
// any key once the opening runs skips it (2026-10-07: "Don't let the user input decide when we should start transitioning to pluto, let
// the whole sequence play out at the perfect pace ... with an option to skip if any other key is pressed"; a key used to start the flight
// from wherever the camera was, and the sounds piled up). A cut to black, the clock run forward as the opening would have, the arrival.
let cutting = false;
// the first time, the opening plays through, no skip (the user, 2026-10-12: "our opening title card, which shouldnt be skippable first
// time around btw, only on subsequent visits"); seen once to the end, any key skips it from then on (Settings → Skip the intro still does)
// From the second visit, any key, button or tap once the opening has run a second skips to the resting title, the score settling (Snd.skip,
// then arrive); the first second is the key that started it (a double tap isn't a skip). On a first visit a try says so in red and touches
// nothing else (FB-745, the user, 2026-10-16: "No all first time visitors must watch the whole intro once, if they try to skip it by clicking
// around or esc or something then a small red text should let them know that they can skip next time")
const SKIP_AFTER = 1, skippable = () => T >= SKIP_AFTER || state !== 'pull';
const hint = document.createElement('div'); hint.style.cssText = `position:absolute;left:50%;bottom:66px;transform:translateX(-50%);font:400 11px/1 "JetBrains Mono";letter-spacing:0.08em;color:${typeof COL !== 'undefined' ? COL.red : '#ff2d4a'};white-space:nowrap;opacity:0;transition:opacity 0.6s`;
hint.textContent = '// the opening plays once · skippable from your next visit'; root.getElementById('ui').appendChild(hint);
let hintT = 0; const hintShow = () => { hint.style.transition = 'none'; hint.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { hint.style.transition = 'opacity 0.6s'; hint.style.opacity = 0; }, 2000); };
const seen = { get() { try { return localStorage.getItem('cs3_titleSeen') === '1'; } catch (e) { return true; } }, set() { try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* storage blocked: fine */ } } };
// how: 'route' (an address straight into a mode, route.js): silent, and the intro isn't marked seen, so a first visit still gets it later
function skip(force, how) {
  if (cutting || !['pull', 'wide', 'fly'].includes(state) || (!force && !skippable())) return; if (!force && !seen.get()) { hintShow(); return; } cutting = true; if (how !== 'route') Snd.skip(); ui.cut.classList.add('on'); ui.skip.style.opacity = 0;
  setTimeout(() => {
    const step = 1 / 30, d0 = state === 'fly' ? flight.d0 : new V3().copy(wideLook).addScaledVector(wideDir, WIDE[2]).distanceTo(P.pluto.g.position);
    if (state !== 'fly') { for (let t = T; t < PULL; t += step) YEAR += pullRate(t / PULL) * step; YEAR += 0.1 * Math.max(0, PULL + HOLD - Math.max(T, PULL)); }
    for (let t = state === 'fly' ? fT : 0; t < FLY * 0.88; t += step) YEAR += flyRate(sm(Math.log(0.25), Math.log(5), Math.log(flyDist(t / FLY, d0)))) * step;
    if (state !== 'fly') { state = 'wide'; T = PULL + HOLD; camPos.copy(wideLook).addScaledVector(wideDir, WIDE[2]); camLook.copy(wideLook); cam.position.copy(camPos); go(true); }
    fT = FLY * 0.88; vis = 0; tailK = 0; Snd.bloomed = Snd.labelled = true; arrive(true, how); cutting = false; // the last second of the approach plays under the fade-in
    requestAnimationFrame(() => ui.cut.classList.remove('on'));
  }, 200);
}
function go(quiet) {
  if (state !== 'pull' && state !== 'wide') return; state = 'fly'; if (!quiet) Snd.go(); fT = 0;
  const pp = P.pluto.g.position; flight = { from: cam.position.clone(), look0: camLook.clone(), d0: cam.position.distanceTo(pp), dir0: cam.position.clone().sub(pp).normalize(), visT: 1 }; setPluto(flight.dir0);
  for (const k of ['press', 'foot']) ui[k].style.opacity = 0; ui.logo.style.opacity = 0; // the readouts stay through the flight, counting down
}
// quick (a skip): all of it at once (the user, 2026-10-12: "when I skip the intro, why don't the menu options render immediately ... the wait is very
// annoying for testing"; it was 3.3 s of typing and printing after the cut)
function arrive(quick, how) { // in steps: the logo, then the prompt typing, then the output printed line by line, then where you are
  setTimeout(() => { if (typeof Descent !== 'undefined' && typeof Descent.prepare === 'function') Descent.prepare(); }, 1500); // (New Game's dive built and compiled while the menu sits, js/descent.js)
  if (how !== 'route') { seen.set(); Snd.arrive(); } state = 'menu'; ui.skip.style.opacity = 0; hint.style.opacity = 0; ui.logo.classList.add('small'); ui.stamp.style.opacity = 0;
  { const pe = P.pluto.g.position.distanceTo(P.earth.g.position); ui.wr.textContent = `r = ${P.pluto.g.position.length().toFixed(1)} au · light from earth ${(pe * 499.005 / 3600).toFixed(1)} h`; }
  buildRows(); const outLines = [...ui.term.querySelectorAll('.dim, .row, .ps2')];
  if (quick) { ui.logo.style.opacity = 1; ui.term.classList.add('on'); ui.typed.textContent = 'counterstance --help'; outLines.forEach((l) => l.classList.remove('hid')); ui.where.classList.add('on'); ui.again.classList.add('on'); Snd.key(0.9); return; }
  outLines.forEach((l) => l.classList.add('hid'));
  setTimeout(() => { ui.logo.style.opacity = 1; }, 200);
  setTimeout(() => { ui.term.classList.add('on'); const s = 'counterstance --help'; let i = 0; ui.typed.textContent = '';
    const iv = setInterval(() => { ui.typed.textContent = s.slice(0, ++i); Snd.key(0.5); if (i >= s.length) { clearInterval(iv);
      setTimeout(() => { Snd.key(0.9); outLines.forEach((l, j) => setTimeout(() => { l.classList.remove('hid'); Snd.tick(1500 + j * 90, 0.35); }, 120 + j * 70)); }, 260); } }, 48 + Math.random() * 30); }, 900);
  setTimeout(() => { ui.where.classList.add('on'); ui.again.classList.add('on'); }, 2600);
}
function stampBuild() { const b = root.getElementById('bid'); if (b && typeof buildId === 'function') b.textContent = buildId(); } // the foot's build id (util.js; news.js loads after this file)
function reset() { stampBuild(); state = 'pull'; T = 0; active = 1; Snd.reset(); flight = null; cam.fov = cam2.fov = 36; cam.updateProjectionMatrix(); cam2.updateProjectionMatrix(); ui.stamp.style.opacity = 1; cam.up.set(0, 1, 0); ui.logo.classList.remove('small'); ui.logo.style.opacity = 1; ui.term.classList.remove('on'); ui.where.classList.remove('on'); ui.again.classList.remove('on'); for (const k of ['stamp', 'foot', 'skip']) ui[k].style.opacity = 1; }
function boot() { if (state !== 'boot') return; stampBuild(); Snd.init(); state = 'pull'; T = 0; ui.boot.classList.add('gone'); ui.press.style.opacity = 0; for (const k of ['stamp', 'foot']) ui[k].style.opacity = 1; ui.skip.style.opacity = seen.get() ? 1 : 0; Snd.key(1); }
// (localhost: the check's handle on the opening's clock, dev/checks.js titleSkip; the harness stubs requestAnimationFrame, so T is aged by hand)
if (typeof DEV_HOST !== 'undefined' && DEV_HOST) window.__titleIntro = { get: () => ({ state, T, cutting, hint: +hint.style.opacity }), snd: Snd, age(s) { T += s; }, draw(n = 1) { for (let i = 0; i < n; i++) frame(last + 1000 / 60); },
  restart(toBoot) { cutting = false; clearTimeout(hintT); hint.style.opacity = 0; ui.cut.classList.remove('on'); reset(); if (toBoot) { state = 'boot'; ui.boot.classList.remove('gone'); } } };
ui.again.addEventListener('pointerdown', (e) => { e.stopPropagation(); reset(); });

// everything but the sky in one group, moved each frame so the camera sits at the origin: Earth is 1 AU out and the camera a few Earth
// radii from it, and the GPU's 32-bit floats can't hold that difference steadily (2026-10-07: "Earth is shaking alot")
const world = new THREE.Group(); for (const o of [...scene.children]) if (o !== sky) world.add(o); scene.add(world);
const composer = new EffectComposer(renderer), rp = new RenderPass(scene, cam); composer.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.8, 0.5, 0.55); composer.addPass(bloom);
// ── the round bloom (2026-10-14, localhost until approved; the user: "some square halo is still formed at lower resolutions around lights from
// pluto"; Earth's city and the bright planets went square too). three's UnrealBloomPass halves the frame with a plain blur, so a small hot
// light comes back from its coarse levels as a square, bigger the lower the resolution. This is the bloom games use now (Jimenez, "Next
// generation post processing in Call of Duty: Advanced Warfare", 2014; Unity's and Unreal's since): each level down a 13-tap filter (the
// first with Karis's average, so one hot pixel can't flicker or block), back up a 3x3 tent added into the level above. Round at any size.
// B on localhost flips it with the old one to compare.
const roundBloom = (() => { const Pass = Object.getPrototypeOf(UnrealBloomPass), N = 6, mips = [];
  for (let i = 0; i < N; i++) mips.push(new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const down = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, first: { value: 0 }, threshold: { value: 0.55 }, knee: { value: 0.2 } }, vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 texel; uniform float first, threshold, knee; varying vec2 vUv;
      vec3 S(float x, float y){ return texture2D(tSrc, vUv + vec2(x, y) * texel).rgb; }
      float L(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
      vec3 K(vec3 c){ return c / (1.0 + L(c)); }
      void main(){
        vec3 a = S(-2.,2.), b = S(0.,2.), c = S(2.,2.), d = S(-2.,0.), e = S(0.,0.), f = S(2.,0.), g = S(-2.,-2.), h = S(0.,-2.), i = S(2.,-2.), j = S(-1.,1.), k = S(1.,1.), l = S(-1.,-1.), m = S(1.,-1.);
        vec3 col;
        if (first > 0.5) { vec3 g0 = (a+b+d+e)*.25, g1 = (b+c+e+f)*.25, g2 = (d+e+g+h)*.25, g3 = (e+f+h+i)*.25, g4 = (j+k+l+m)*.25;
          float w0 = .125/(1.+L(g0)), w1 = .125/(1.+L(g1)), w2 = .125/(1.+L(g2)), w3 = .125/(1.+L(g3)), w4 = .5/(1.+L(g4));
          col = (g0*w0 + g1*w1 + g2*w2 + g3*w3 + g4*w4) / (w0+w1+w2+w3+w4);
          float br = L(col), soft = clamp(br - threshold + knee, 0., 2.*knee); soft = soft*soft / (4.*knee + 1e-5);
          col *= max(soft, br - threshold) / max(br, 1e-5); }
        else col = e*.125 + (a+c+g+i)*.03125 + (b+d+f+h)*.0625 + (j+k+l+m)*.125;
        gl_FragColor = vec4(max(col, 0.), 1.); }` });
  const up = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, gain: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, // (texel × 1.6: the old bloom's wide haze)
    fragmentShader: `uniform sampler2D tSrc; uniform vec2 texel; uniform float gain; varying vec2 vUv;
      vec3 S(float x, float y){ return texture2D(tSrc, vUv + vec2(x, y) * texel).rgb; }
      void main(){ vec3 c = (S(-1.,1.) + 2.*S(0.,1.) + S(1.,1.) + 2.*S(-1.,0.) + 4.*S(0.,0.) + 2.*S(1.,0.) + S(-1.,-1.) + 2.*S(0.,-1.) + S(1.,-1.)) / 16.;
        gl_FragColor = vec4(c * gain, 1.); }` });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
  const quad = new THREE.Mesh(geo, down), qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const pass = new Pass(); pass.needsSwap = false; pass.strength = 0.95; // (matched by eye to the old bloom's 0.8 at radius 0.5 over five levels, 2026-10-14)
  pass.setSize = (w, h) => { let mw = Math.max(1, w >> 1), mh = Math.max(1, h >> 1); for (const m of mips) { m.setSize(mw, mh); mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1); } };
  const draw = (r, target, mat) => { quad.material = mat; r.setRenderTarget(target); r.render(quad, qcam); };
  pass.render = (r, writeBuffer, readBuffer) => { const ac = r.autoClear; r.autoClear = false;
    let src = readBuffer.texture, sw = readBuffer.width, sh = readBuffer.height;
    for (let i = 0; i < N; i++) { down.uniforms.tSrc.value = src; down.uniforms.texel.value.set(1 / sw, 1 / sh); down.uniforms.first.value = i === 0 ? 1 : 0; draw(r, mips[i], down); src = mips[i].texture; sw = mips[i].width; sh = mips[i].height; }
    up.uniforms.gain.value = 1;
    for (let i = N - 1; i > 0; i--) { up.uniforms.tSrc.value = mips[i].texture; up.uniforms.texel.value.set(1.6 / mips[i].width, 1.6 / mips[i].height); up.uniforms.gain.value = 1.15; draw(r, mips[i - 1], up); }
    up.uniforms.tSrc.value = mips[0].texture; up.uniforms.texel.value.set(1 / mips[0].width, 1 / mips[0].height); up.uniforms.gain.value = pass.strength; draw(r, pass.renderToScreen ? null : readBuffer, up);
    r.autoClear = ac; };
  return pass; })();
composer.addPass(roundBloom); composer.addPass(new OutputPass());
const ROUND_OK = typeof DEV_HOST !== 'undefined' && DEV_HOST; // (localhost until approved: the live site keeps the old bloom)
const setBloom = (round) => { roundBloom.enabled = round; bloom.enabled = !round; };
setBloom(ROUND_OK && !/[?&]bloom=old\b/.test(location.search));
const bloomLab = document.createElement('div'); bloomLab.style.cssText = 'position:absolute;left:56px;bottom:46px;font:400 11px "JetBrains Mono",monospace;color:var(--t4);letter-spacing:0.04em';
if (ROUND_OK) { bloomLab.textContent = 'bloom: ' + (roundBloom.enabled ? 'round' : 'old') + ' · B'; root.getElementById('ui').appendChild(bloomLab); }
// the screen's own pixels at any page zoom (util.js PixelBox; up to 2.5, past it the old cap of 2 as before)
const exactPR = typeof PixelBox !== 'undefined' ? PixelBox.watch(canvas, () => resize()) : () => null;
function resize() { const w = innerWidth, h = innerHeight, ex = exactPR(), pr = ex && ex <= 2.5 ? ex : DPR; if (renderer.getPixelRatio() !== pr) { renderer.setPixelRatio(pr); composer.setPixelRatio(pr); } renderer.setSize(w, h, false); composer.setSize(w, h); if (Q.has('bloom')) bloom.setSize(w * DPR * +Q.get('bloom'), h * DPR * +Q.get('bloom')); for (const c of [cam, cam2]) { c.aspect = w / h; c.updateProjectionMatrix(); } }
window.addEventListener('resize', resize); resize();
updatePlanets(YEAR, 0); frameWide();
{ // the ring city opened toward the opening's camera, ~28° (on the equator it was seen edge-on, a line: "The light ring around earth is too thin")
  const e = P.earth.g.position, away = e.clone().normalize(), dirE = away.clone().addScaledVector(new V3(0, 1, 0), 0.32).addScaledVector(new V3().crossVectors(away, new V3(0, 1, 0)).normalize(), 0.42).normalize();
  const up = new V3(0, 1, 0).addScaledVector(dirE, -dirE.y).normalize(), n = up.multiplyScalar(Math.cos(28 * d2r)).addScaledVector(dirE, Math.sin(28 * d2r)).normalize();
  if (RINGS === 'x') { E.tilt.quaternion.setFromUnitVectors(new V3(0, 1, 0), n); E.xRing.quaternion.setFromUnitVectors(new V3(0, 1, 0), n.clone().applyAxisAngle(dirE, X_ANG * d2r)); } // (the crossing layout: the station's plane turned about the view)
  else { const vp = dirE.clone().addScaledVector(EPOLE, -dirE.dot(EPOLE)).normalize(); // the polar two: their axes in the equator's plane, either side of the view
    E.tilt.quaternion.setFromUnitVectors(new V3(0, 1, 0), vp.clone().applyAxisAngle(EPOLE, PA * d2r)); E.xRing.quaternion.setFromUnitVectors(new V3(0, 1, 0), vp.clone().applyAxisAngle(EPOLE, PB * d2r)); } }
// Pluto's scene drawn once in the first frame, then drawn over: the GPU builds its pipelines on the first real draw, not on compile, and
// building them at the hand-over stalled it (~2 s in the profile, 2026-10-07)
setPluto(); cam2.position.copy(CAMDIR).multiplyScalar(4); cam2.lookAt(0, 0, 0); let warm = true;

let last = performance.now();
const rateTxt = (r) => r < 1 / 31557600 * 1.5 ? 'real time' : r < 1 / 525960 ? `${(r * 525960).toFixed(1)} min/s` : r < 1 / 365.25 ? `${(r * 8766).toFixed(r * 8766 < 10 ? 1 : 0)} h/s` : r < 0.1 ? `${(r * 365.25).toFixed(0)} d/s` : `1 yr / ${(1 / r).toFixed(0)} s`;
function frame(now) {
  if (!shown || devHold) { running = false; return; }
  const dt = Math.min(0.05, (now - last) / 1000); if (PROF) window.__ft.push(now - last); last = now;
  if (dive) { diveFrame(dt); composer.render(); Snd.update(dt); requestAnimationFrame(frame); return; }
  let rate = 0, tailA = 0; vis += ((state === 'pull' || state === 'wide' ? 1 : flight ? flight.visT : 0) - vis) * Math.min(1, dt * 4); // orbits, trails and labels fade with the distance to Pluto
  // waiting on the key, the opening's first frame lives on: Earth turning, its beam, the city lights (2026-10-07: "an endless shot of earth
  // until u hit start"); the key starts the pull-back from exactly here
  if (state === 'pull' || state === 'wide' || state === 'boot') {
    if (state !== 'boot' && !cutting) T += dt; const u = clamp01(T / PULL); if (u >= 1) state = 'wide';
    rate = pullRate(u);
    tailA = tailK = sm(0.6, 1, u);
    YEAR += dt * rate; helio(P.earth.el, YEAR, P.earth.g.position); // Earth moved first, then the camera placed on it (it was the other
    // way round: the camera aimed at last frame's Earth, a frame's orbital motion behind, which shook as frame times varied: 2026-10-07)
    const e = P.earth.g.position, away = e.clone().normalize(), dirE = away.clone().addScaledVector(new V3(0, 1, 0), 0.32).addScaledVector(new V3().crossVectors(away, new V3(0, 1, 0)).normalize(), 0.42).normalize();
    const k = easeIO(u), dist = D0 * Math.pow(WIDE[2] / D0, k), s = sm(0.08, 1, dist / Math.max(1e-9, wideLook.distanceTo(e))), dir = dirE.clone().lerp(wideDir, sm(0.15, 1, u)).normalize(); // the look point moves only once the view is wide enough to hold the move
    camLook.copy(e).lerp(wideLook, s); camPos.copy(camLook).addScaledVector(dir, dist);
    if (state === 'wide' && T > PULL + HOLD && !STILL && !cutting) { go(); }
    else if (state === 'wide') { const a = Math.sin((T - PULL) * 0.05) * 0.05; camPos.copy(wideLook).addScaledVector(wideDir.clone().applyAxisAngle(new V3(0, 1, 0), a), WIDE[2]); }
    // (not under a skip's cut: the opening's frames ran on for its 200 ms and a skip just before 16 s or 25 s fired the bloom's or the
    // jump's braam beside the arrival's, two hits on the menu; the user, 2026-10-16: "rarely, but I hear two generic either spawning or
    // hitting sfx upon reaching the menu"; dev/scenarios/title-skip-sounds.js)
    active = 1; if (!cutting) Snd.scene(1 - sm(0.02, 0.3, u), u, state === 'wide' && !Snd.bloomed ? Snd.bloom() : 0);
  } else if (state === 'fly' || state === 'menu') {
    // one move, start to finish (it was two, the first ending at a standstill and the second starting at speed: the jump). Distances
    // ease in log space; the hand-over to Pluto's scene happens at 20000 Pluto radii, where Pluto is a dot in both
    // the arrival (2026-10-07: "The last 1-2 seconds ... camera work needs improvement"): the ease settles long instead of stopping, the
    // camera arcs round Pluto through the last part so the terminator sweeps across, and it keeps drifting once there
    fT += dt; const u = clamp01(fT / FLY), f = Math.pow(sm(0, 1, u), 1.6), k = 1 - (1 - f) * (1 - f), pp = P.pluto.g.position, R = P.pluto.r, dist = flight.d0 * Math.pow(3.3 * R / flight.d0, k);
    // the arc is only ever close in: the approach aims at the arc's start, and the arc unwinds in the last stretch (it ramped up mid-flight,
    // with the camera far out, and swung the whole system across the screen: "a very violent camera shift", 2026-10-07)
    const idle = Math.max(0, fT - FLY), arc = ARC * (1 - sm(0.62, 1, u)) + Math.sin(idle * 0.06) * 0.06 * sm(0, 4, idle);
    const dir = flight.dir0.clone().lerp(CAMDIR0.clone().applyAxisAngle(CAMUP, ARC), sm(0, 0.7, u)).normalize().applyAxisAngle(CAMUP, arc - ARC).applyQuaternion(QT.slerpQuaternions(QI, QNORTH, sm(0.55, 1, u))), up = new V3(0, 1, 0).lerp(CAMUP, sm(0.2, 0.9, u)).normalize();
    // one viewing direction for both cameras, so the hand-over between the scenes can't turn the view (it snapped at 567 degrees a second)
    const toPluto = dir.clone().negate(), fEnd = toPluto.clone().lerp(SUNDIR, SUNF).normalize();
    const F = pp.clone().addScaledVector(dir, dist).negate().add(flight.look0).normalize().lerp(toPluto, sm(0, 0.5, u)).normalize().lerp(fEnd, sm(0.5, 1, u)).normalize();
    flight.visT = sm(Math.log(0.25), Math.log(5), Math.log(dist)); flight.dist = dist;
    { const f = 36 + (FOVEND - 36) * sm(0.45, 1, u); if (cam.fov !== f) { cam.fov = cam2.fov = f; cam.updateProjectionMatrix(); cam2.updateProjectionMatrix(); } }
    rate = flyRate(flight.visT); YEAR += dt * rate;
    Snd.flight(Math.abs(Math.log(dist) - (flight.lnd ?? Math.log(dist))) / Math.max(dt, 1e-3) / 4); flight.lnd = Math.log(dist);
    active = dist > 20000 * R ? 1 : 2;
    if (active === 1) { camPos.copy(pp).addScaledVector(dir, dist); camLook.copy(camPos).add(F); cam.up.copy(up); }
    else { cam2.position.copy(dir).multiplyScalar(dist / R); cam2.up.copy(up); cam2.lookAt(cam2.position.clone().add(F)); sky2.position.copy(cam2.position);
      const px = 1 / (dist / R) / Math.tan(cam2.fov * d2r / 2) * innerHeight * DPR / 2, mkK = Math.max(0, Math.min(1, (3 - px) / 2)), _f = (townMat.uniforms.fade.value = Math.max(0, Math.min(1, (px - 8) / 40))), c = new THREE.Color(P.pluto.col).multiplyScalar(mkK); mk2.geometry.attributes.color.setXYZ(0, c.r, c.g, c.b); mk2.geometry.attributes.color.needsUpdate = true; }
    if (state === 'fly' && u >= 0.88) arrive();
    plutoMesh.rotateOnWorldAxis(POLE, -dt * 0.0004);
  }
  if (active === 1) {
    // the orbits, one by one as the pull-back takes them in (2026-10-14, the user: "don't show them at all in the beginning, and then fade them
    // in I'd say within 5 seconds, but only earth's line first and as more of the solar system comes into view, then the rest of them too";
    // all at once at the key, the outer ones seen edge-on from beside Earth were a bundle of lines across the top). Earth's in over the first
    // 1-4 s; each other one once the camera is out past about its own orbit (the inner ones with Mars), so it reads as a whole ellipse
    updatePlanets(YEAR, tailK * vis);
    { const pre = state === 'boot', pull = state === 'pull' || state === 'wide', dS = camPos.length(), t0 = sm(1, 4, T);
      for (const o of PL) { const k = pre ? 0 : !pull ? 1 : o.k === 'earth' ? t0 : t0 * sm(0.6, 1.4, dS / Math.max(o.el[0], 1.5)); P[o.k].ol.material.opacity = P[o.k].ol0 * vis * k; } } cam.position.copy(camPos); cam.lookAt(camLook);
    sunHalo.material.opacity = 0.12 * sm(0.002, 0.05, cam.position.length());
    sky.position.copy(cam.position); rp.scene = scene; rp.camera = cam;
    const show = (state === 'wide' || state === 'pull') ? sm(0.75, 1, T / PULL) : vis; if (show > 0.05 && !Snd.labelled && !cutting) { Snd.labelled = true; labels.forEach((l, j) => setTimeout(() => { if (!cutting && state !== 'menu') Snd.tick(1700 - j * 80, 0.25); }, j * 110)); } // labels and the heading, once the system is in view
    for (const l of labels) { const pp = P[l.o.k].g.position, v = pp.clone().project(cam); l.s.textContent = `r = ${pp.length().toFixed(pp.length() < 2 ? 2 : 1)} au`; l.d.style.opacity = show; l.d.style.left = (v.x * 0.5 + 0.5) * innerWidth + 'px'; l.d.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px'; const corner = v.x < -0.45 && v.y > 0.45; l.d.style.transform = v.x > 0.6 ? 'translate(calc(-100% - 8px), -50%)' : corner ? 'translate(8px, 70%)' : ''; l.d.style.textAlign = v.x > 0.6 ? 'right' : ''; } // near the right edge the label goes left; under the readouts it drops below its point // near the right edge, the label goes on the left
    { const v = HEAD.clone().multiplyScalar(14).project(cam); headLab.style.opacity = show; headLab.style.left = (v.x * 0.5 + 0.5) * innerWidth + 'px'; headLab.style.top = (-v.y * 0.5 + 0.5) * innerHeight + 'px'; }
  } else { rp.scene = scene2; rp.camera = cam2; for (const l of labels) l.d.style.opacity = 0; headLab.style.opacity = 0; }
  ui.rate.textContent = rate ? rateTxt(rate) : 'paused';
  { const d = state === 'fly' ? (flight.dist || 0) : state === 'pull' ? cam.position.distanceTo(P.earth.g.position) : cam.position.length(), name = state === 'fly' ? 'pluto' : state === 'pull' && T < PULL * 0.6 ? 'earth' : 'sol';
    ui.tgt.textContent = `${name} · ${d < 0.01 ? Math.round(d * AU_KM).toLocaleString('en') + ' km' : d.toFixed(d < 10 ? 3 : 1) + ' au'}`; } ui.epoch.textContent = YEAR.toFixed(3);
  if (warm) { warm = false; rp.scene = scene2; rp.camera = cam2; composer.render(); // and the whole system once from the wide shot, for the same reason
    const wc = cam.clone(); wc.position.copy(wideLook).addScaledVector(wideDir, WIDE[2]); wc.lookAt(wideLook); wc.updateMatrixWorld(); tailK = 1; updatePlanets(YEAR, 1); rp.scene = scene; rp.camera = wc; composer.render(); rp.camera = cam; tailK = 0; updatePlanets(YEAR, 0); } // (and the trails back to hidden: the warm-up left them at full for the first frame shown)
  if (active === 1) { const cp = cam.position.clone(); world.position.copy(cp).negate(); sky.position.set(0, 0, 0); cam.position.set(0, 0, 0); cam.updateMatrixWorld(); const r0 = performance.now(); composer.render(); if (PROF && performance.now() - r0 > 50) console.log('slow render', Math.round(performance.now() - r0), 'ms at T', T.toFixed(2), 'progs', renderer.info.programs.length); cam.position.copy(cp); world.position.set(0, 0, 0); }
  else composer.render();
  Snd.update(dt);
  requestAnimationFrame(frame);
}
// ── New Game's dive (CS-030, localhost until approved: Descent.on): the camera off the menu's view and onto Tombaugh's light, the long
// lens punching in as it goes, and a flash the game's descent
// (js/descent.js) opens out of. A trick, not a journey (2026-10-13: "most games and movies imply alot of tricks to convey the scale"):
// 2.1 s from the menu to a few hundred km, the zoom doing most of the work
// (no score of its own: 2026-10-13, "don't bother with your own track transitioning into mine, remove your track period")
let dive = null, diveEnd = -1e9;
function startDive(done) { const F = new V3(); cam2.getWorldDirection(F);
  dive = { t: 0, T: 2.1, done, dir: cam2.position.clone().normalize(), a0: cam2.position.length() - 1, F, up: cam2.up.clone(), fov: cam2.fov, ui: {} };
  for (const k in ui) if (ui[k] && ui[k].style) dive.ui[k] = ui[k].style.opacity;
  const fl = document.createElement('div'); fl.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,#eef3ff 0%,#cfdcf5 55%,#9fb4dc 100%);opacity:0'; root.appendChild(fl); dive.fl = fl;
  }
function diveFrame(dt) { const D = dive; D.t += dt; const u = Math.min(1, D.t / D.T), s = u * u, A1 = 320 / 1188;
  const LL = (L, B) => new V3(Math.cos(B * d2r) * Math.cos(L * d2r), Math.sin(B * d2r), -Math.cos(B * d2r) * Math.sin(L * d2r));
  const town = TOWN_L.clone().applyQuaternion(plutoMesh.quaternion).normalize(), hc = LL(-8, 14).applyQuaternion(plutoMesh.quaternion), up1 = hc.clone().addScaledVector(town, -hc.dot(town)).normalize();
  const sm = (e0, e1, x) => { const v = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return v * v * (3 - 2 * v); };
  const a = Math.exp(Math.log(D.a0) + s * (Math.log(A1) - Math.log(D.a0))), q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(D.dir, town), sm(0, 0.75, u));
  cam2.position.copy(D.dir).applyQuaternion(q).multiplyScalar(1 + a); cam2.up.copy(D.up).lerp(up1, sm(0.1, 0.9, u)).normalize();
  cam2.lookAt(cam2.position.clone().add(D.F.clone().lerp(town.clone().negate(), sm(0.05, 0.85, u)).normalize())); sky2.position.copy(cam2.position);
  cam2.fov = D.fov + (18 - D.fov) * sm(0.15, 1, u); cam2.updateProjectionMatrix(); townMat.uniforms.fade.value = 1; rp.scene = scene2; rp.camera = cam2;
  for (const k in D.ui) ui[k].style.opacity = String(Math.min(+(D.ui[k] || 1), Math.max(0, 1 - D.t / 0.5)));
  // (no speed lines: 2026-10-13, "The speed lines are ugly")
  D.fl.style.opacity = String(sm(0.8, 1, u));
  if (u >= 1 && !D.fired) { D.fired = true; diveEnd = performance.now(); const done = D.done;
    setTimeout(() => { D.fl.remove(); for (const k in D.ui) ui[k].style.opacity = D.ui[k]; dive = null; }, 400); done(); } }
// the descent's previs only (?devdescent; CS-030, 2026-10-13, the user: "the beginning has to transition from Pluto's position during the
// title screen, so you click new game and the transition begins right into the background"): the title's own camera, frame by frame, off
// the menu's view and down onto Tombaugh's light, to 200 km straight down (screen-top toward the heart's middle), where the descent's
// scene takes over at the first haze layer. The fall's ln(altitude) runs at the descent's own rate (0.627/s) after an easing from rest
let devHold = false;
// (the game's Q is empty on purpose: the page's own query here)
if (new URLSearchParams(location.search).has('devdescent')) { let p0 = null; const RATE = 0.627, TAU = 0.6, A1 = 200 / 1188;
  const LL = (L, B) => new V3(Math.cos(B * d2r) * Math.cos(L * d2r), Math.sin(B * d2r), -Math.cos(B * d2r) * Math.sin(L * d2r));
  window.__TD = {
    start() { devHold = true; const F = new V3(); cam2.getWorldDirection(F); p0 = { dir: cam2.position.clone().normalize(), a0: cam2.position.length() - 1, F, up: cam2.up.clone(), fov: cam2.fov };
      const g = Math.log(p0.a0 / A1) / RATE; let T = g; for (let i = 0; i < 30; i++) T = g + TAU * (1 - Math.exp(-T / TAU)); p0.T = T; return T; },
    set(t) { const town = TOWN_L.clone().applyQuaternion(plutoMesh.quaternion).normalize(), hc = LL(-8, 14).applyQuaternion(plutoMesh.quaternion), up1 = hc.clone().addScaledVector(town, -hc.dot(town)).normalize();
      const g = Math.max(0, t - TAU * (1 - Math.exp(-t / TAU))), la = Math.log(p0.a0) - RATE * g, a = Math.max(A1, Math.exp(la)), prog = Math.min(1, (Math.log(p0.a0) - Math.log(a)) / Math.log(p0.a0 / A1));
      const sm = (e0, e1, x) => { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };
      const Q1 = new THREE.Quaternion().setFromUnitVectors(p0.dir, town), qd = new THREE.Quaternion().slerp(Q1, sm(0, 0.8, prog)), dir = p0.dir.clone().applyQuaternion(qd);
      const F = p0.F.clone().lerp(town.clone().negate(), sm(0.05, 0.85, prog)).normalize(), up = p0.up.clone().lerp(up1, sm(0.05, 0.85, prog)).normalize();
      cam2.position.copy(dir).multiplyScalar(1 + a); cam2.up.copy(up); cam2.lookAt(cam2.position.clone().add(F)); sky2.position.copy(cam2.position);
      cam2.fov = p0.fov + (41.5 - p0.fov) * sm(0, 1, prog); cam2.updateProjectionMatrix(); townMat.uniforms.fade.value = 1;
      const k = Math.max(0, 1 - t / 0.8); for (const key in ui) if (ui[key] && ui[key].style) ui[key].style.opacity = String(Math.min(+(ui[key].dataset.o0 ??= ui[key].style.opacity || getComputedStyle(ui[key]).opacity), k));
      rp.scene = scene2; rp.camera = cam2; composer.render(); return { alt_km: a * 1188, prog }; } }; }

    // ── the game's side ───────────────────────────────────────────────────────────────────────────────────────────────────────────
    function buildRows() { // from the old title's buttons: their words, whether they show, whether they work yet
      const box = root.getElementById('rows'); if (!box) return;
      const keep = rows[sel] && rows[sel].id;
      rows = MENU.map(([id, cmd, flag]) => ({ id, cmd, flag, b: document.getElementById(id) })).filter((r) => r.b && !r.b.hidden);
      box.innerHTML = rows.map((r, i) => { const d = r.b.querySelector('.mi-s'), k = r.b.querySelector('.mi-k'); return `<div class="row${r.b.disabled ? ' off' : ''}" data-i="${i}"><span> </span><b>${r.cmd}</b><span class="d">${(d && d.textContent || k && k.textContent || '').replace(/</g, '&lt;')}</span><span class="f">${(typeof r.flag === 'function' ? r.flag() : r.flag).replace(/</g, '&lt;')}</span></div>`; }).join('');
      box.querySelectorAll('.row').forEach((el) => { const i = +el.dataset.i;
        el.addEventListener('pointerenter', () => { if (i !== sel) { select(i); Snd.tick(1400, 0.4); } });
        el.addEventListener('pointerdown', (e) => { e.stopPropagation(); select(i); activate(i); }); });
      const k = rows.findIndex((r) => r.id === keep); select(k >= 0 ? k : Math.max(0, rows.findIndex((r) => !r.b.disabled)));
    }
    function select(i) { if (!rows.length) return; sel = (i + rows.length) % rows.length; root.querySelectorAll('#rows .row').forEach((el, j) => { el.classList.toggle('on', j === sel); el.firstChild.textContent = j === sel ? '›' : ' '; }); }
    function activate(i) { const r = rows[i]; if (!r || r.b.disabled) { Snd.tick(320, 0.6); return; } Snd.select();
      if (r.id === 'm-story' && state === 'menu' && !dive && typeof Descent !== 'undefined' && Descent.on() && !(typeof Net !== 'undefined' && Net.connected)) { startDive(() => r.b.click()); return; } r.b.click(); }
    function fromGame(how) { if (state !== 'boot') return; boot(); Menu.unsplash(how); if (typeof Touch !== 'undefined' && Touch.on && Touch.fullscreen) Touch.fullscreen(); if (how || Settings.get('skipIntro') || (AGENT && !agentWants('intro'))) skip(true, how); } // Settings → Skip the intro (for testing: "its quite a hassle waiting for the whole thing")
    // a shortcut (Cmd+Shift+4 for a screenshot, Cmd+Tab) isn't "any key": it skipped the intro (2026-10-14, the user: "the game registers the
    // shortcut inputs as two inputs hence skips the intro before I can capture")
    let mods = false; const modsOf = (e) => { mods = e.metaKey || e.ctrlKey || e.altKey; };
    window.addEventListener('keydown', modsOf, true); window.addEventListener('keyup', modsOf, true); window.addEventListener('blur', () => { mods = false; });
    function key(code) {
      if (!Menu.ready) return true;
      if (code === 'KeyB' && ROUND_OK) { setBloom(!roundBloom.enabled); console.log('title bloom:', roundBloom.enabled ? 'round' : 'old (UnrealBloomPass)'); bloomLab.textContent = 'bloom: ' + (roundBloom.enabled ? 'round' : 'old') + ' · B'; return true; } // (localhost: compare the blooms)
      if (mods || /^(Meta|Shift|Control|Alt|OS|CapsLock)/.test(code)) return false; // (false: not ours, so the browser keeps Cmd+R and the rest)
      const arrow = code.startsWith('Arrow') || /^pad:1[2-5]$/.test(code);
      if (state === 'boot') { if (!arrow) fromGame(); return true; }
      if (state === 'pull' || state === 'wide' || state === 'fly') { if (!arrow) skip(); return true; }
      if (code === 'KeyM') { Snd.mute(); return true; }
      if (code === 'ArrowUp' || code === 'pad:12') { select(sel - 1); Snd.tick(1400, 0.4); return true; }
      if (code === 'ArrowDown' || code === 'pad:13') { select(sel + 1); Snd.tick(1400, 0.4); return true; }
      if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'pad:0') { activate(sel); return true; }
      return false;
    }
    root.host.addEventListener('pointerdown', () => key('pointer'));
    { const f = root.getElementById('foot'); if (f) { f.style.pointerEvents = 'auto'; f.addEventListener('pointerdown', (e) => { e.stopPropagation(); DevGate.tap(); }); } } // developer mode on the public site: the build id tapped 7 times asks the password (util.js DevGate, 2026-10-13)
    if (typeof Touch !== 'undefined' && Touch.detect()) { const pr = root.getElementById('press'), sk = root.getElementById('skip'); if (pr) pr.lastChild.textContent = 'Tap to start'; if (sk) sk.textContent = 'tap to skip'; } // a phone has no keys (2026-10-13, CS-119)
    return {
      show() { root.host.hidden = false; shown = true; Snd.duck(false); if (state === 'menu') buildRows(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } },
      hide() { root.host.hidden = true; shown = false; Snd.duck(true); },
      key, boot: fromGame, refresh() { if (state === 'menu') buildRows(); }, covers: () => shown,
    };
  }
  return {
    on: false,
    init() {
      if (api) return;
      const fonts = document.createElement('link'); fonts.rel = 'stylesheet'; fonts.href = 'https://fonts.googleapis.com/css2?family=Michroma&family=Saira+Condensed:wght@400;500;600&family=JetBrains+Mono:wght@300;400;500;700&display=swap'; document.head.appendChild(fonts);
      // (the loading veil is the code language's own now, in index.html)
      // the old title stays only as the buttons' backend: solid black, nothing of it painted (it was a see-through gradient over the game's
      // old 3D backdrop, which showed for a moment on a reload)
      { const st = document.createElement('style'); st.textContent = '#title { background: #000 !important; } #title > * { visibility: hidden !important; }'; document.head.appendChild(st); }
      host = document.createElement('div'); host.id = 'title3'; host.hidden = true; document.body.appendChild(host);
      root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${"\n:host { --t: #f2f1ec; --t2: rgba(242,241,236,0.74); --t3: rgba(242,241,236,0.45); --t4: rgba(242,241,236,0.28); --sig: #ffffff; }\n/* the accent (2026-10-07: orange out; \"Mint isn't great either\"): white by default, a terminal's own; selection is inverse video */\n:host { position: fixed; inset: 0; z-index: 25; background: #000; overflow: hidden; color: var(--t); font-family: \"JetBrains Mono\", monospace; -webkit-user-select: none; user-select: none; }\n:host([hidden]) { display: none; }\ncanvas { display: block; width: 100%; height: 100%; position: absolute; inset: 0; }\n.ui { position: fixed; inset: 0; pointer-events: none; z-index: 6; }\n.fade { transition: opacity 0.6s; }\n.corner { position: absolute; width: 22px; height: 22px; border: 0 solid var(--t4); }\n.corner.tl { left: 24px; top: 24px; border-width: 1px 0 0 1px; } .corner.tr { right: 24px; top: 24px; border-width: 1px 1px 0 0; }\n.corner.bl { left: 24px; bottom: 24px; border-width: 0 0 1px 1px; } .corner.br { right: 24px; bottom: 24px; border-width: 0 1px 1px 0; }\n.stamp { position: absolute; left: 56px; top: 46px; font: 400 12px/1.8 \"JetBrains Mono\"; color: var(--t3); white-space: pre; }\n.stamp .c { color: var(--t4); } .stamp .k { color: var(--t2); } .stamp .n { color: var(--t); }\n.press { position: absolute; left: 50%; bottom: 12%; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; font: 600 16px \"Saira Condensed\"; letter-spacing: 0.32em; text-transform: uppercase; color: var(--t); white-space: nowrap; }\n.press::before, .press::after { content: \"\"; width: 46px; border-top: 1px solid rgba(242,241,236,0.35); }\n.press i { width: 7px; height: 7px; background: var(--sig); animation: br 1.4s ease-in-out infinite; }\n@keyframes br { 50% { opacity: 0.2; } }\n.cut { position: absolute; inset: 0; background: #000; opacity: 0; pointer-events: none; transition: opacity 0.6s ease-out; z-index: 4; } .cut.on { opacity: 1; transition: opacity 0.16s ease-in; }\n.skip { position: absolute; left: 50%; bottom: 46px; transform: translateX(-50%); font: 400 11px/1 \"JetBrains Mono\"; letter-spacing: 0.08em; color: var(--t4); white-space: nowrap; }\n.foot { position: absolute; right: 56px; bottom: 46px; font: 400 12px/1.8 \"JetBrains Mono\"; color: var(--t4); text-align: right; }\n.foot b { font-weight: 400; color: var(--t3); }\n.lab { position: absolute; font: 400 11px/1.3 \"JetBrains Mono\"; color: var(--t3); white-space: nowrap; transform: translate(8px, -50%); transition: opacity 0.4s; }\n.lab small { display: block; font-size: 10px; color: var(--t4); }\n.lab.hi { color: var(--t); } .lab.hi small { color: var(--t3); }\n.head { position: absolute; font: 400 11px \"JetBrains Mono\"; color: var(--t2); white-space: nowrap; transform: translate(6px, -50%); transition: opacity 0.4s; }\n\n.logo { position: absolute; left: 50%; top: 18%; transform: translate(-50%, -50%); text-align: center; white-space: nowrap; transition: opacity 0.6s; }\n.logo .l { display: none; }\n.logo[data-v=\"1\"] .l1, .logo[data-v=\"3\"] .l3 { display: block; } .logo[data-v=\"2\"] .l2 { display: flex; }\n.l1 { font: 300 clamp(34px, 5vw, 68px)/1 \"JetBrains Mono\"; letter-spacing: -0.02em; }\n.l1 .p { color: var(--t3); margin-right: 0.35em; }\n.l1 .cur { display: inline-block; width: 0.5em; height: 0.82em; margin-left: 0.08em; vertical-align: -0.06em; background: var(--sig); animation: br 1.1s steps(1) infinite; }\n.l2 { align-items: center; justify-content: center; gap: 0.5em; font: 500 clamp(26px, 3.8vw, 50px)/1 \"Saira Condensed\"; letter-spacing: 0.42em; text-transform: uppercase; padding-left: 0.42em; }\n.l2::before, .l2::after { content: \"\"; width: 1.4em; border-top: 1px solid rgba(242,241,236,0.4); }\n.l3 { font: 400 clamp(26px, 3.8vw, 50px)/1 \"Michroma\"; letter-spacing: 0.12em; }\n.l3 sup { font: 400 0.26em \"JetBrains Mono\"; letter-spacing: 0; color: var(--t3); vertical-align: 2.4em; margin-left: 0.4em; }\n.logo.small { left: 56px; top: 50px; transform: none; text-align: left; }\n.logo.small .l1 { font-size: 30px; } .logo.small .l2 { font-size: 22px; justify-content: flex-start; padding-left: 0; } .logo.small .l2::before, .logo.small .l2::after { display: none; } .logo.small .l3 { font-size: 22px; }\n\n/* the menu as a terminal (the user, 2026-10-07: \"Maybe we should make the UI look like operating the terminal???\"): plain words to\n   read, the flags for the developers; the selected line in inverse video, as a shell's own selection */\n.term { position: absolute; left: 56px; bottom: 96px; font: 400 15px/1.75 \"JetBrains Mono\"; color: var(--t2); opacity: 0; transition: opacity 0.5s 0.2s; pointer-events: auto; white-space: pre; }\n.term.on { opacity: 1; }\n.term .ps { color: var(--t3); } .term .hid { opacity: 0; } .term .dim, .term .row, .term .ps2 { transition: opacity 0.12s; } .term .cmd { color: var(--t); } .term .dim { color: var(--t4); }\n.term .row { display: grid; grid-template-columns: 22px 136px minmax(0, 430px) auto; column-gap: 18px; align-items: baseline; padding: 1px 10px 1px 0; cursor: pointer; }\n.term .row .d { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.term .row b { font-weight: 700; color: var(--t); font-size: 18px; } .term .row .d { color: var(--t3); } .term .row .f { color: var(--t4); }\n.term .row.off b, .term .row.off .d { opacity: 0.4; } .term .row.on { background: var(--sig); } .term .row.on * { color: #000 !important; }\n.term .cur { display: inline-block; width: 0.6em; height: 1.05em; vertical-align: -0.2em; background: var(--sig); animation: br 1.1s steps(1) infinite; }\n.where { position: absolute; right: 56px; bottom: 46px; text-align: right; font: 400 12px/1.8 \"JetBrains Mono\"; color: var(--t3); opacity: 0; transition: opacity 0.6s 0.4s; white-space: pre; }\n.where b { font-weight: 400; color: var(--t); }\n.where.on { opacity: 1; }\n.again { position: absolute; right: 56px; top: 46px; font: 400 12px \"JetBrains Mono\"; color: var(--t3); opacity: 0; transition: opacity 0.6s 1s; pointer-events: auto; cursor: pointer; }\n.again.on { opacity: 1; }\n.boot { position: fixed; inset: 0; z-index: 5; display: grid; place-content: center; justify-items: center; gap: 14px; background: transparent; font: 400 18px \"JetBrains Mono\"; color: var(--t); transition: opacity 1.2s; cursor: pointer; }\n.boot .bp { color: var(--t3); margin-right: 0.6em; } .boot .bc { display: inline-block; width: 0.6em; height: 1.05em; margin-left: 0.15em; vertical-align: -0.2em; background: var(--sig); animation: br 1.1s steps(1) infinite; }\n.boot small { font: 600 12px \"Saira Condensed\"; letter-spacing: 0.32em; text-transform: uppercase; color: var(--t3); }\n.boot.gone { opacity: 0; pointer-events: none; }\n@media (max-width: 700px), (max-height: 450px) {\n  .stamp, .lab small { display: none; } .foot { right: 28px; bottom: 18px; font-size: 10px; }\n  .logo { top: 16%; } .press { bottom: 9%; }\n  .term { left: 28px; bottom: 16px; font-size: 12px; line-height: 1.6; } .term .row { grid-template-columns: 18px 96px minmax(0, 260px); column-gap: 10px; } .term .row .f { display: none; } .term .row b { font-size: 14px; }\n  .where { right: 28px; bottom: 18px; font-size: 10px; } .again { right: 28px; top: 18px; }\n  .logo.small { left: 28px; top: 20px; } .logo.small .l1 { font-size: 20px; } .logo.small .l2, .logo.small .l3 { font-size: 15px; }\n}\n"}</style>${"\n<canvas id=\"c\"></canvas>\n<div class=\"boot\" id=\"boot\"></div>\n<div class=\"cut\" id=\"cut\"></div>\n<div class=\"ui\" id=\"ui\">\n  <div class=\"corner tl\"></div><div class=\"corner tr\"></div><div class=\"corner bl\"></div><div class=\"corner br\"></div>\n  <div class=\"stamp fade\" id=\"stamp\"><span class=\"c\">// sol \u00b7 to scale \u00b7 epoch </span><span class=\"n\" id=\"epoch\">7755.000</span>\n<span class=\"k\">sun.v</span>      = <span class=\"n\">246</span> km/s <span class=\"c\">\u2192 cygnus, 60.6\u00b0 off the ecliptic</span>\n<span class=\"k\">time.scale</span> = <span class=\"n\" id=\"rate\">1 h/s</span>\n<span class=\"k\">target</span>     = <span class=\"n\" id=\"tgt\">earth</span></div>\n  <div class=\"logo fade\" id=\"logo\" data-v=\"1\">\n    <div class=\"l l1\"><span class=\"p\">&gt;</span>counterstance<span class=\"cur\"></span></div>\n    <div class=\"l l2\">Counterstance</div>\n    <div class=\"l l3\">COUNTERSTANCE<sup>v7755</sup></div>\n  </div>\n  <div class=\"press fade\" id=\"press\"><i></i>Press any key</div>\n  <div class=\"skip fade\" id=\"skip\" style=\"opacity:0\">press any key to skip</div>\n  <div class=\"foot fade\" id=\"foot\"><b>build 0.9.7755</b> \u00b7 <span id=\"bid\"></span></div>\n  <div class=\"term\" id=\"term\"><span class=\"ps\">tombaugh@pluto:~$</span> <span class=\"cmd\" id=\"typed\"></span>\n<span class=\"dim\">usage: counterstance &lt;command&gt; [flags]</span>\n\n<div id=\"rows\"></div>\n<span class=\"ps ps2\">tombaugh@pluto:~$</span></div>\n  <div class=\"where\" id=\"where\"><b>pluto</b> \u00b7 tombaugh, 11\u00b0N \u00b7 night\n<span id=\"wr\">r = 39.0 au \u00b7 light from earth 5.4 h</span></div>\n  <div class=\"again\" id=\"again\">\u25b8 replay()</div>\n</div>\n"}`;
      try { api = setup(); this.on = true; } catch (e) { console.error('title', e); host.remove(); api = null; this.on = false; }
    },
    visible(v) { if (api) (v ? api.show() : api.hide()); },
    ui(code) { return api ? api.key(code) : false; },
    boot(how) { if (api) api.boot(how); }, // how: 'route' or 'agent' (route.js), straight to the menu
    refresh() { if (api) api.refresh(); },
    covers() { return !!api && api.covers(); },
  };
})();
