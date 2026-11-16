import * as THREE from 'three';
import { G } from './g.js';
import { rng, rand } from './util.js';
import { World, addProp, signTexture } from './world.js';
import { Figure } from './figure.js';
import { POSE } from './poses.js';

const NEON = { mag: [2.4, 0.3, 1.2], cy: [0.3, 1.7, 2.3], am: [2.4, 1.4, 0.3], vi: [1.2, 0.6, 2.5], red: [2.5, 0.25, 0.3], gr: [0.4, 2.0, 0.9], wh: [1.8, 1.8, 2.0] };
const CSS = { mag: '#ff3d9a', cy: '#3fd8ff', am: '#ffb347', vi: '#a77bff', red: '#ff4d5e', gr: '#5dffa8', wh: '#ffffff' };
const KEYS = Object.keys(NEON);
const DARK = [0.03, 0.028, 0.05];

const SIGNS = ['NOODLES', 'PAWN · WE BUY LIMBS', 'ROOMS BY THE WEEK', 'KUIPER MOBILE', 'REMIT TO NEPTUNE · LOW FEES', 'VISAS · PERMITS · PAPERS', 'REFURB IMPLANTS · 0% DOWN', 'HEART-SAFE WATER', 'LAUNDRY 24H',
  'RENT DUE THE 1ST', 'DOME 4 CREDIT UNION', 'OXYGEN INCLUDED', 'DENTIST', 'BAIL BONDS', 'PRAYER · LOANS', 'KARAOKE', 'NO VACANCY', 'COLD BEER', 'TRITON STYLE GRILL', 'LAST STOP BEFORE THE DARK',
  'CHEAP', 'OPEN', 'WORK PERMITS CHECKED', 'DAY LABOUR 05:00', 'HONEYMOON SUITES', 'JUST MARRIED? STAY FOREVER', 'CASH FOR RINGS', 'TEA', 'SECOND-HAND SUITS', 'NIGHT CLINIC'];

function sky(W) {
  const g = W.group;
  // stars
  const n = 2600, pos = new Float32Array(n * 3), R = rng(11);
  for (let i = 0; i < n; i++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(a) * r * 2000; pos[i * 3 + 1] = Math.abs(u) * 2000 + 20; pos[i * 3 + 2] = Math.sin(a) * r * 2000;
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.7, sizeAttenuation: false, fog: false, toneMapped: false }));
  stars.frustumCulled = false; g.add(stars);
  // Charon, large and close; the sun, just another star
  const ch = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), new THREE.MeshLambertMaterial({ color: 0x4a5066, fog: false }));
  ch.position.set(-760, 600, -1050); g.add(ch);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.5, 7), fog: false, toneMapped: false }));
  sun.position.set(900, 700, 1400); g.add(sun);
  // the dome
  const dome = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(520, 4)), new THREE.LineBasicMaterial({ color: 0x3a9fd0, transparent: true, opacity: 0.16, fog: false }));
  dome.position.set(0, -80, 330); g.add(dome);
  return { stars, dome };
}

function heartOf(W, x, y, z, r) {
  const g = W.group;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = max(dot(normalize(vN), normalize(vV)), 0.0); vec3 c = mix(vec3(0.42, 0.015, 0.07), vec3(2.3, 0.36, 0.42), pow(f, 1.7)) * uK; gl_FragColor = vec4(c, 1.0); }',
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), mat); core.position.set(x, y, z); g.add(core);
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d');
    const gr = q.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,50,80,0.55)'); gr.addColorStop(0.35, 'rgba(255,30,70,0.16)'); gr.addColorStop(1, 'rgba(255,0,60,0)');
    q.fillStyle = gr; q.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); W.textures.push(t); return t;
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, color: new THREE.Color(1, 1, 1) }));
  halo.position.set(x, y, z); halo.scale.setScalar(r * 5.2); g.add(halo);
  const cageM = new THREE.MeshBasicMaterial({ color: 0x030208, fog: false });
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r * 1.13, r * 0.035, 6, 48), cageM);
    t.position.set(x, y, z); t.rotation.set(i === 0 ? Math.PI / 2 : 0.5 * i, i * 1.1, 0); g.add(t);
  }
  const H = { core, halo, mat, t: 0, beat: 0, rate: 1.55, amt: 1 };
  W.heart = H;
  W.ticks.push((dt) => {
    H.t += dt;
    const ph = (H.t % H.rate) / H.rate;
    const e = Math.exp(-ph * 9) + 0.7 * Math.exp(-Math.max(0, ph - 0.16) * 11) * (ph > 0.16 ? 1 : 0);
    const k = 1 + e * 0.35 * H.amt;
    mat.uniforms.uK.value = k;
    core.scale.setScalar(1 + e * 0.012); halo.scale.setScalar(r * (5.2 + e * 0.5));
    if (G.lights) G.lights.heart.intensity = (W.cfg.heartI || 0.5) * (0.8 + e * 0.7);
    if (ph < H.beat && G.audio && W.heartVol) G.audio.play('heart', { vol: W.heartVol });
    H.beat = ph;
  });
  return H;
}

function building(W, R, x0, x1, z0, z1, h, side, o = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const t = 0.016 + R() * 0.02, tint = [t, t * 0.9, t * 1.7];
  W.box('bldg', cx, h / 2, cz, w, h, d, tint, { uv: { win: 24, floor: 51.2, ou: R.int(0, 15) / 16, ov: R.int(0, 15) / 16 } });
  const n = o.bare ? 0 : R.int(0, 2);
  for (let i = 0; i < n; i++) {
    const bw = R.range(1.6, 4), bh = R.range(1, 2.6), bd = R.range(1.6, 4);
    if (w > 7 && d > 7) W.box('wall', R.range(x0 + 2.6, x1 - 2.6), h + bh / 2, R.range(z0 + 2.6, z1 - 2.6), bw, bh, bd, DARK);
  }
  if (!side) return;
  const fx = side < 0 ? x1 : x0, out = side < 0 ? 1 : -1, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  if (R.chance(0.55)) { const c = NEON[R.pick(KEYS)]; W.neon(fx + out * 0.07, h - 0.25, cz, 0.08, 0.1, d - 0.8, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]); }
  if (!o.plain) {
    // shopfront glow, awning line, a sign
    const k = R.pick(KEYS), c = NEON[k];
    W.neon(fx + out * 0.04, 1.5, cz, 0.04, 2.1, d * R.range(0.3, 0.6), R.chance(0.5) ? [0.5, 0.32, 0.16] : [0.14, 0.4, 0.5]);
    W.neon(fx + out * 0.3, 3.15, cz, 0.6, 0.06, d * 0.8, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7]);
    W.box('wall', fx + out * 0.35, 3.3, cz, 0.7, 0.14, d * 0.82, DARK, { solid: false });
    if (R.chance(0.8)) {
      const txt = SIGNS[(W._sign = (W._sign || 0) + 1 + R.int(0, 3)) % SIGNS.length];
      const sh = R.range(0.7, 1.25);
      W.sign(txt, fx + out * 0.16, Math.min(h - 1.5, R.range(4.6, 8.5)), cz + R.range(-d * 0.15, d * 0.15), ry, sh, { color: CSS[k], flick: R.chance(0.25) ? 1 : 0, px: 80 });
    }
  }
}

// ====================================================================== the town
export function buildTown() {
  const W = new World(), R = rng(7755);
  W.cfg = { fog: 0x070419, fogD: 0.0072, sky: 0x40308c, ground: 0x0c0718, hemi: 1.5, keyAI: 0.85, keyBI: 0.75, heartI: 0.55, heartDir: [0, 0.35, 1], bloom: 0.72 };
  W.name = 'town';
  sky(W);
  heartOf(W, 0, 78, 262, 38);
  W.heartVol = 0.12;
  // pylons that hold the Heart
  for (const sx of [-1, 1]) { W.box('wall', sx * 52, 60, 262, 7, 120, 7, [0.012, 0.01, 0.02], { solid: false }); W.neon(sx * 48.4, 60, 262, 0.2, 110, 0.2, [1.2, 0.1, 0.2]); }

  const blocks = [[-150, -112], [-58, -20], [-12, 26], [34, 72], [80, 118]];
  for (const side of [-1, 1]) {
    for (const [z0, z1] of blocks) {
      if (side === 1 && z0 === -12) continue;          // the Forever Room
      let z = z0;
      const shop = side === -1 && z0 === 34, office = side === -1 && z0 === 80;
      while (z < z1 - 3) {
        let len = Math.min(z1 - z, R.range(10, 17)); if (z1 - (z + len) < 6) len = z1 - z;
        let depth = R.range(13, 17), set = R.range(0, 1.2);
        let h = R.range(8, 24);
        let plain = false;
        if (shop && z < 50 && z + len > 50) len = 50 - z;
        else if (shop && z >= 50 && z < 62) { len = 62 - z; h = 7.4; plain = true; set = 0; depth = 14; }
        if (office) { len = z1 - z; h = 44; plain = true; set = 0; }
        const xa = side < 0 ? -(8 + set + depth) : 8 + set, xb = side < 0 ? -(8 + set) : 8 + set + depth;
        building(W, R, xa, xb, z, z + len, h, side, { plain });
        z += len;
      }
    }
    // the far row: taller, closing the town in
    let z = -176;
    while (z < 150) {
      const len = R.range(16, 30), h = R.range(26, 52);
      const xa = side < 0 ? -62 : 34, xb = side < 0 ? -34 : 62;
      if (!(z < -62 && z + len > -108)) building(W, R, xa, xb, z, Math.min(150, z + len), h, 0, { bare: true });
      else building(W, R, side < 0 ? -78 : 46, side < 0 ? -46 : 78, z, Math.min(150, z + len), h, 0, { bare: true });
      z += len + (R.chance(0.3) ? 4 : 0);
    }
  }
  // avenue furniture
  for (let z = -144; z <= 136; z += 8) W.neon(0, 0.012, z, 0.12, 0.01, 3, [0.16, 0.16, 0.22]);
  for (let z = -140; z <= 132; z += 17) {
    if (z > -108 && z < -62) continue;
    addProp(W, 'lamp', -7.2, 0, z + 3); addProp(W, 'lamp', 7.2, 0, z - 4);
  }
  // strings of lights across the road
  for (let z = -136; z <= 128; z += 22) {
    const k = R.pick(['am', 'mag', 'am', 'cy']), c = NEON[k];
    for (let i = 0; i <= 14; i++) { const t = i / 14; W.neon(-8 + t * 16, 6.6 - Math.sin(Math.PI * t) * 0.9, z + Math.sin(t * 5) * 0.2, 0.11, 0.11, 0.11, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]); }
  }
  const props = [['bench', -6.4, -130, 1.57], ['vend', 7.2, -124, -1.57], ['crate', -6.6, -52, 0], ['crate', -6.6, -50.9, 0], ['barrel', 6.8, -44, 0], ['bench', 6.5, -30, 1.57], ['vend', -7.2, -26, 1.57],
    ['crate', 6.4, 30, 0], ['barrel', 6.6, 31.4, 0], ['bench', -6.4, 66, 1.57], ['vend', 7.2, 60, -1.57], ['crate', 6.6, 92, 0], ['crate', 6.6, 93.2, 0], ['crate', 5.5, 92.5, 0], ['barrel', -6.6, 108, 0], ['bench', 6.4, 112, 1.57],
    ['stall', -5.4, 12, 1.57], ['stall', -5.4, -4, 1.57], ['stall', 5.6, 44, -1.57], ['barrel', -6.5, 40, 0], ['crate', -6.5, 84, 0], ['vend', -7.2, 96, 1.57]];
  for (const [k, x, z, ry] of props) addProp(W, k, x, 0, z, { ry });
  // walkways over the cross streets
  for (const z of [-62, 76]) {
    W.box('wall', 0, 7.2, z, 17, 0.4, 3, [0.035, 0.03, 0.06]); W.neon(0, 6.96, z - 1.5, 17, 0.06, 0.06, NEON.cy); W.neon(0, 6.96, z + 1.5, 17, 0.06, 0.06, NEON.cy);
    for (let x = -7; x <= 7; x += 2) { addProp(W, 'rail', x, 7.4, z - 1.4); addProp(W, 'rail', x, 7.4, z + 1.4); }
  }

  // ---- V&C Implants (home)
  W.sign('V&C IMPLANTS', -7.84, 5.6, 56, Math.PI / 2, 1.3, { color: CSS.cy, px: 110 });
  W.sign('FITTED WHILE YOU WAIT', -7.84, 4.3, 56, Math.PI / 2, 0.5, { color: CSS.am });
  W.neon(-7.96, 1.2, 56, 0.05, 2.4, 1.3, [0.6, 0.4, 0.2]);                 // the door
  W.sign(['CLOSED', { t: 'JUST MARRIED', s: 0.62 }], -7.9, 1.55, 56, Math.PI / 2, 0.62, { color: '#ffffff', bg: 'rgba(8,6,16,0.92)', frame: '#ffffff', glow: false, gain: 1.15 });
  W.neon(-7.96, 2.3, 59.5, 0.05, 1.6, 3.2, [0.3, 0.22, 0.12]);
  W.points.shop = [-6.4, 0, 56];
  // maintenance bar across the road: slide under it, or go over
  W.box('wall', 0, 1.2, 46, 16, 0.24, 0.24, [0.12, 0.08, 0.02]); W.neon(0, 1.2, 46.13, 16, 0.08, 0.02, NEON.am); W.neon(0, 1.2, 45.87, 16, 0.08, 0.02, NEON.am);
  W.sign('DOME MAINTENANCE · MIND YOUR HEAD', 0, 1.95, 46.2, 0, 0.42, { color: CSS.am, double: true });
  // a stack of containers: over it, or along the wall
  W.box('wall', -2.5, 1.4, 33, 11, 2.8, 3, [0.05, 0.035, 0.03]); W.neon(-2.5, 2.82, 34.52, 11, 0.06, 0.04, NEON.red); W.neon(-2.5, 2.82, 31.48, 11, 0.06, 0.04, NEON.red);
  W.box('wall', -5, 3.9, 33, 5.5, 2.2, 2.8, [0.03, 0.045, 0.05]);
  W.sign('KUIPER FREIGHT', -2.5, 1.5, 34.56, 0, 0.7, { color: CSS.wh, gain: 0.5, glow: false });
  // ---- colony services kiosk
  addProp(W, 'kiosk', -5.6, 0, 22, { ry: Math.PI / 2 });
  W.sign(['COLONY SERVICES', { t: 'REPORT A FAULT', s: 0.7 }], -4.9, 1.75, 22, Math.PI / 2, 0.62, { color: CSS.cy, bg: 'rgba(4,10,18,0.95)', frame: CSS.cy });
  W.points.kiosk = [-4.2, 0, 22];

  // ---- the Forever Room (dance hall)
  building(W, R, 8, 38, -10, 24, 15.5, 0, { bare: true });
  W.sign('THE FOREVER ROOM', 7.8, 9.4, 7, -Math.PI / 2, 2.3, { color: CSS.mag, px: 128, flick: 0.6 });
  W.sign('DANCING · TILL ONE', 7.82, 7.3, 7, -Math.PI / 2, 0.6, { color: CSS.am });
  W.box('wall', 6.2, 4.4, 7, 3.6, 0.3, 9, [0.05, 0.03, 0.06]);                    // marquee you can stand on
  W.neon(4.38, 4.4, 7, 0.06, 0.2, 9, NEON.mag); W.neon(6.2, 4.24, 7, 3.4, 0.03, 8.6, [1.5, 1.0, 0.6]);
  W.neon(7.96, 1.5, 7, 0.05, 3.0, 3.2, [1.5, 0.8, 0.5]);                          // open doors, warm
  W.sign('HONEYMOON ON PLUTO', 7.8, 12.6, -2, -Math.PI / 2, 0.8, { color: CSS.am, gain: 0.55, flick: 2 });
  W.sign('WHERE THE NIGHT NEVER ENDS', 7.8, 11.6, -2, -Math.PI / 2, 0.42, { color: CSS.am, gain: 0.45 });
  W.points.hall = [6.6, 0, 7];

  // ---- the plaza, with what is left of the resort
  W.box('wall', 0, 0.8, -85, 5, 1.6, 5, [0.04, 0.035, 0.06]); W.neon(0, 1.62, -82.48, 5, 0.04, 0.04, NEON.am); W.neon(0, 1.62, -87.52, 5, 0.04, 0.04, NEON.am);
  W.sign(['HONEYMOON CAPITAL', { t: 'OF THE OUTER SYSTEM · EST. 7401', s: 0.5 }], 0, 0.85, -82.46, 0, 0.8, { color: CSS.am, gain: 0.9 });
  const sa = new Figure({ build: 'person' }), sb = new Figure({ build: 'person' });
  sa.pos.set(-0.42, 1.6, -85); sb.pos.set(0.42, 1.6, -85); sa.eyeOpen = sb.eyeOpen = 0;
  sa.snap(POSE.offerL); sb.snap(POSE.offer); sa.yaw = Math.PI / 2; sb.yaw = -Math.PI / 2;
  sa.solve(); sb.solve();
  W.limbs = (B) => { sa.draw(B); sb.draw(B); };
  const stalls = [[-14, -74, 0], [-20, -86, 1.57], [-14, -98, 3.14], [14, -74, 0], [20, -86, -1.57], [14, -98, 3.14], [-24, -72, 0], [24, -100, 3.14]];
  for (const [x, z, ry] of stalls) addProp(W, 'stall', x, 0, z, { ry });
  for (const [x, z] of [[-9, -70], [9, -100], [-10, -92], [10, -78], [-22, -94], [22, -80]]) { addProp(W, 'crate', x, 0, z); addProp(W, 'barrel', x + 1.1, 0, z + 0.3); }
  for (const [x, z] of [[-6, -78], [6, -92]]) addProp(W, 'bench', x, 0, z, { ry: 1.57 });
  W.sign('LOVE LASTS LONGER ON PLUTO', -45.8, 17, -85, Math.PI / 2, 2.4, { color: CSS.mag, gain: 0.7, flick: 1.5, px: 110 });
  W.sign(['RENT WEEK', { t: 'PAY AT ANY KIOSK · NO EXCEPTIONS', s: 0.45 }], 45.8, 14, -85, -Math.PI / 2, 2.2, { color: CSS.cy, gain: 0.9 });
  for (let i = 0; i < 4; i++) for (let j = 0; j <= 16; j++) { const t = j / 16, a = i * 0.8 + 0.4; W.neon(Math.cos(a) * 26 * (t * 2 - 1), 7.5 - Math.sin(Math.PI * t) * 1.4, -85 + Math.sin(a) * 20 * (t * 2 - 1), 0.11, 0.11, 0.11, i % 2 ? [1.8, 1.1, 0.3] : [1.9, 0.4, 0.9]); }
  W.points.plaza = [0, 0, -72];

  // ---- the ferry terminal and the border
  for (const sx of [-1, 1]) W.box('bldg', sx * 20, 8, -168, 28, 16, 16, [0.02, 0.02, 0.04], { uv: { win: 24, floor: 51.2, ou: 0.25, ov: 0.5 } });
  W.box('wall', 0, 11.5, -168, 12, 9, 16, [0.02, 0.02, 0.04], { solid: false });
  W.solid(-6, 7, -176, 6, 16, -160);
  W.sign('CHARON FERRY · DEPARTURES', 0, 12.6, -159.9, 0, 1.7, { color: CSS.cy, px: 120 });
  W.sign('DOME 4 BORDER CONTROL', 0, 10.4, -159.9, 0, 0.8, { color: CSS.wh, gain: 1.1 });
  W.sign('HAVE PAPERS READY', -14, 4.6, -159.9, 0, 0.7, { color: CSS.am });
  W.sign('NO PERMIT · NO EXIT', 14, 4.6, -159.9, 0, 0.7, { color: CSS.red });
  W.neon(-6.06, 3.5, -160.05, 0.12, 7, 0.1, NEON.cy); W.neon(6.06, 3.5, -160.05, 0.12, 7, 0.1, NEON.cy); W.neon(0, 7.02, -160.05, 12.2, 0.12, 0.1, NEON.cy);
  for (const x of [-4, -2, 2, 4]) { W.box('wall', x, 0.55, -163, 0.25, 1.1, 2.4, [0.05, 0.05, 0.08]); W.neon(x, 1.12, -163, 0.26, 0.04, 2.4, NEON.gr); }
  W.box('wall', 0, 1.0, -164.6, 0.5, 2.0, 0.5, [0.05, 0.05, 0.08]); W.neon(0, 1.7, -164.34, 0.4, 0.3, 0.02, NEON.gr);
  W.gate = W.solid(-6, 0, -167, 6, 7, -166.4);                                   // until the tickets are read
  W.points.gate = [0, 0, -162.4];
  W.board = W.screen(-11.5, 5.2, -159.88, 0, 7, 3.6, { head: 'DEPARTURES', bar: '#0b4a6b', lines: [{ t: '13:00  CHARON  BOARDING', c: '#9dffb0' }, { t: '19:00  CHARON  CANCELLED', c: '#ff7a7a' }, { t: 'TRITON  NO SERVICE', c: '#8a94a8', px: 36 }, { t: 'FARES +12% FROM THE 1ST', c: '#ffcf70', px: 30 }] });
  // the ferry, outside the glass
  W.box('sky', 0, 16, -230, 80, 22, 26, [0.02, 0.024, 0.04]);
  for (let i = 0; i < 18; i++) W.box('sky', -36 + i * 4.2, 15 + (i % 3) * 3, -216.9, 1.6, 0.5, 0.1, [1.6, 1.3, 0.8]);
  W.box('sky', 0, 30, -216.8, 60, 0.3, 0.2, [0.4, 1.8, 2.4]);

  // ---- the colony office
  W.sign('COLONY OFFICE', -7.6, 20, 99, Math.PI / 2, 2.6, { color: CSS.wh, px: 120, gain: 1.2 });
  W.pa = W.screen(-7.72, 11.5, 99, Math.PI / 2, 12, 6, { head: 'PUBLIC ADDRESS', bar: '#19406a', lines: [{ t: 'ALL IS WELL.', px: 110 }, { t: 'HEART OUTPUT 61% · ROLLING DIMS TONIGHT, SECTORS C–F', px: 36, c: '#9ab4d8' }] });
  W.neon(-7.9, 1.6, 99, 0.05, 3.2, 4, [0.3, 0.6, 0.9]);
  W.points.office = [-6, 0, 99];
  // public screens along the avenue
  W.news = [W.screen(7.7, 6.2, -36, -Math.PI / 2, 7, 3.6, {}), W.screen(-7.7, 6.4, 20, Math.PI / 2, 7, 3.6, {}), W.screen(7.7, 6.0, 86, -Math.PI / 2, 7, 3.6, {})];

  // ---- the chapel, under the Heart
  for (let i = 0; i < 6; i++) W.box('wall', 0, 0.2 + i * 0.4, 141 + i * 2 + 9, 26, 0.4, 20 - i * 2 + 0.01, [0.045, 0.035, 0.06]);
  for (const sx of [-1, 1]) W.box('bldg', sx * 9.75, 15, 164, 13.5, 30, 20, [0.02, 0.012, 0.02], { uv: { win: 24, floor: 51.2, ou: 0.5, ov: 0.25 } });
  W.box('wall', 0, 20.5, 164, 6, 19, 20, [0.02, 0.012, 0.02]); W.box('wall', 0, 6, 166, 6, 9, 16, [0.008, 0.004, 0.008]);
  W.neon(-3.06, 6.7, 153.95, 0.12, 8.6, 0.1, NEON.red); W.neon(3.06, 6.7, 153.95, 0.12, 8.6, 0.1, NEON.red); W.neon(0, 11.02, 153.95, 6.2, 0.12, 0.1, NEON.red);
  W.neon(0, 5.4, 157.9, 5.6, 6.2, 0.05, [0.9, 0.12, 0.2]);                       // red light inside the door
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; W.neon(Math.cos(a) * 3.2, 18 + Math.sin(a) * 3.2, 153.95, 0.5, 0.5, 0.08, [2.4, 0.3, 0.45]); }
  W.sign('CHAPEL OF THE HEART', 0, 13.2, 153.9, Math.PI, 1.25, { color: CSS.red, px: 110 });
  W.sign('WEDDINGS · FUNERALS · NOTARY', 0, 12.1, 153.9, Math.PI, 0.44, { color: CSS.wh, gain: 0.8 });
  W.sign([{ t: 'TODAY', s: 0.55 }, 'V & C · 23:00', { t: 'TOMORROW', s: 0.55 }, { t: '—', s: 0.8 }], -4.6, 4.3, 153.9, Math.PI, 1.9, { color: '#ffffff', bg: 'rgba(6,4,10,0.95)', frame: '#ffffff', glow: false, gain: 1.1 });
  W.points.chapel = [0, 2.0, 152.6];
  W.bound = { x0: -33.4, x1: 33.4, z0: -159.2, z1: 153.2 };
  W.plazaBound = { x0: -45.4, x1: 45.4 };
  const baseMove = W.move.bind(W);
  W.move = (b, dt) => { const p = b.pos; const wide = p.z > -107 && p.z < -63; W.bound.x0 = wide ? -45.4 : -33.4; W.bound.x1 = wide ? 45.4 : 33.4; baseMove(b, dt); };
  W.finish({ floorZ: 0 });
  return W;
}

// ====================================================================== the Forever Room
export function buildHall() {
  const W = new World(), R = rng(17);
  W.name = 'hall';
  W.cfg = { fog: 0x0a0418, fogD: 0.006, sky: 0x5a3aa0, ground: 0x120818, hemi: 1.3, keyA: 0xff3d9a, keyAI: 0.7, keyB: 0x2ad4ff, keyBI: 0.6, heartI: 0, bloom: 0.75 };
  const c = [0.04, 0.03, 0.065];
  W.box('wall', 0, 6.5, -17.5, 46, 13, 1, c); W.box('wall', 0, 6.5, 17.5, 46, 13, 1, c);
  W.box('wall', -22.5, 6.5, 0, 1, 13, 36, c); W.box('wall', 22.5, 6.5, 0, 1, 13, 36, c);
  W.box('wall', 0, 13.3, 0, 46, 0.6, 36, [0.02, 0.016, 0.035]);
  // dance floor: lit tiles
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1.92, 0.03, 1.92), new THREE.MeshBasicMaterial({ toneMapped: false }), 48);
  const M = new THREE.Matrix4(), col = new THREE.Color(); let ti = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { M.makeTranslation(-7 + i * 2, 0.016, -5 + j * 2); tiles.setMatrixAt(ti, M); tiles.setColorAt(ti, col.setRGB(0.1, 0.04, 0.1)); ti++; }
  W.group.add(tiles); W.reflect.push(tiles);
  W.floorMode = 'dance'; let lastBeat = -1;
  const PAL = [[0.5, 0.07, 0.27], [0.07, 0.36, 0.5], [0.5, 0.3, 0.06], [0.27, 0.13, 0.55], [0.045, 0.02, 0.055], [0.045, 0.02, 0.055]];
  W.ticks.push(() => {
    const b = Math.floor(G.audio.beat());
    if (W.floorMode === 'dance') {
      if (b !== lastBeat) { lastBeat = b; for (let i = 0; i < 48; i++) { const p = PAL[(Math.random() * PAL.length) | 0]; tiles.setColorAt(i, col.setRGB(p[0], p[1], p[2])); } tiles.instanceColor.needsUpdate = true; }
    } else if (W.floorMode !== W._fm) {
      W._fm = W.floorMode;
      for (let i = 0; i < 48; i++) tiles.setColorAt(i, W.floorMode === 'still' ? col.setRGB(0.2, 0.2, 0.23) : col.setRGB(0.008, 0.045, 0.16));
      tiles.instanceColor.needsUpdate = true;
    }
  });
  W.neon(0, 0.02, -6.06, 16.2, 0.03, 0.08, NEON.mag); W.neon(0, 0.02, 6.06, 16.2, 0.03, 0.08, NEON.mag); W.neon(-8.06, 0.02, 0, 0.08, 0.03, 12.2, NEON.cy); W.neon(8.06, 0.02, 0, 0.08, 0.03, 12.2, NEON.cy);
  // the bar
  for (let i = 0; i < 5; i++) { addProp(W, 'bar', -6.4 + i * 3.2, 0, -14.2); addProp(W, 'shelf', -6.4 + i * 3.2, 0, -16.7); }
  for (let i = 0; i < 8; i++) addProp(W, 'stool', -7 + i * 2, 0, -13.1);
  W.sign('THE FOREVER ROOM', 0, 8.8, -16.95, 0, 2.4, { color: CSS.mag, px: 128, flick: 0.5 });
  W.sign('EST. 7401 · THE RESORT AT THE EDGE OF EVERYTHING', 0, 6.9, -16.95, 0, 0.42, { color: CSS.am, gain: 0.7 });
  W.news = [W.screen(15.5, 6.2, -16.95, 0, 7.5, 4, {})];
  // tables along the sides
  for (const sx of [-1, 1]) for (let j = 0; j < 5; j++) {
    const x = sx * (13.5 + (j % 2) * 3), z = -10 + j * 5;
    addProp(W, 'table', x, 0, z); addProp(W, 'stool', x - 1.05, 0, z); addProp(W, 'stool', x + 1.05, 0, z);
  }
  // balconies
  for (const sx of [-1, 1]) {
    W.box('wall', sx * 19.75, 5, 0, 4.5, 0.4, 34, [0.05, 0.035, 0.075]);
    W.neon(sx * 17.48, 4.86, 0, 0.06, 0.08, 34, sx < 0 ? NEON.cy : NEON.mag);
    for (let z = -15; z <= 15; z += 2) addProp(W, 'rail', sx * 17.62, 5.2, z, { ry: Math.PI / 2 });
    for (let j = 0; j < 4; j++) addProp(W, 'table', sx * 20.2, 5.2, -11 + j * 7.4);
  }
  // pillars
  for (const [x, z] of [[-11, -9], [11, -9], [-11, 9], [11, 9]]) {
    W.box('wall', x, 6.5, z, 1.2, 13, 1.2, [0.05, 0.04, 0.08]);
    for (const [ox, oz] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]]) W.neon(x + ox, 6.5, z + oz, 0.04, 12.6, 0.04, [0.9, 0.3, 1.5]);
  }
  for (const sx of [-1, 1]) { addProp(W, 'speaker', sx * 9.4, 0, 15.6, { ry: Math.PI }); addProp(W, 'speaker', sx * 10.8, 0, 15.6, { ry: Math.PI }); }
  // ceiling: trusses, cans, the mirror ball
  for (let x = -16; x <= 16; x += 8) W.neon(x, 12.4, 0, 0.08, 0.08, 34, [0.25, 0.1, 0.4]);
  for (let i = 0; i < 12; i++) { const x = -7.5 + (i % 4) * 5, z = -5 + Math.floor(i / 4) * 5; W.box('wall', x, 11.6, z, 0.4, 0.6, 0.4, DARK, { solid: false }); W.neon(x, 11.26, z, 0.3, 0.06, 0.3, NEON[KEYS[i % 4]]); }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), new THREE.MeshLambertMaterial({ color: 0x8890a8, emissive: 0x302840, flatShading: true }));
  ball.position.set(0, 10.2, 0); W.group.add(ball); W.neon(0, 12, 0, 0.04, 2.2, 0.04, [0.3, 0.3, 0.4]);
  W.ball = ball; W.ticks.push((dt) => { ball.rotation.y += dt * (W.floorMode === 'dance' ? 0.7 : 0); });
  // walls: what the resort left behind
  W.sign('HONEYMOON ON PLUTO', -21.95, 8.6, -6, Math.PI / 2, 1.3, { color: CSS.am, gain: 0.6, flick: 1 });
  W.sign('WHERE THE NIGHT NEVER ENDS', -21.95, 7.4, -6, Math.PI / 2, 0.55, { color: CSS.am, gain: 0.5 });
  W.sign('COUPLES DRINK FREE', 21.95, 8.4, 6, -Math.PI / 2, 0.9, { color: CSS.cy, gain: 0.8 });
  W.sign('NO REFUNDS', 21.95, 7.4, 6, -Math.PI / 2, 0.5, { color: CSS.wh, gain: 0.6 });
  W.sign('EXIT', 0, 3.4, 16.95, Math.PI, 0.5, { color: CSS.gr });
  W.neon(0, 1.5, 16.96, 3.2, 3, 0.04, [0.12, 0.1, 0.2]);
  W.points = { door: [0, 0, 14.5], floor: [0, 0, 0] };
  W.bound = { x0: -21.6, x1: 21.6, z0: -16.6, z1: 16.6 };
  W.finish({ floorOpacity: 0.78, floorColor: 0x07040f, floorSize: 80 });
  return W;
}

// ====================================================================== V&C Implants, inside
export function buildShop() {
  const W = new World();
  W.name = 'shop';
  W.cfg = { fog: 0x0a0608, fogD: 0.004, sky: 0xa07850, ground: 0x1a1008, hemi: 1.1, keyA: 0xffb060, keyAI: 0.9, keyB: 0x4060ff, keyBI: 0.25, heartI: 0, bloom: 0.6 };
  const c = [0.06, 0.045, 0.05];
  W.box('wall', 0, 1.7, -4, 11, 3.4, 1, c); W.box('wall', 0, 1.7, 4, 11, 3.4, 1, c);
  W.box('wall', -5.5, 1.7, 0, 1, 3.4, 9, c); W.box('wall', 5.5, 1.7, 0, 1, 3.4, 9, c);
  W.box('wall', 0, 3.6, 0, 11, 0.4, 9, [0.04, 0.03, 0.035]);
  W.neon(0, 3.36, 0, 0.5, 0.05, 0.5, [2.2, 1.6, 0.9]); W.neon(-2.6, 2.2, -3.2, 0.3, 0.06, 0.3, [2.4, 1.8, 1.0]);
  addProp(W, 'bench2', -2.6, 0, -2.9);
  addProp(W, 'shelf', 0.6, 0, -3.3); addProp(W, 'bed', 3.6, 0, -2.5);
  addProp(W, 'crate', 2.4, 0, 1.8, { hp: 99 });
  W.neon(2.3, 1.02, 1.8, 0.08, 0.22, 0.08, [1.6, 0.9, 0.2]); W.neon(2.56, 0.96, 1.72, 0.07, 0.1, 0.07, [1.2, 1.2, 1.3]); W.neon(2.5, 0.96, 1.94, 0.07, 0.1, 0.07, [1.2, 1.2, 1.3]);
  W.neon(-1.9, 0.9, -2.8, 0.3, 0.02, 0.2, [1.6, 1.6, 1.7]);                       // the envelope
  // window on the street, the sign seen from behind
  W.neon(-2.2, 1.8, 3.49, 3.6, 1.8, 0.02, [0.16, 0.05, 0.12]);
  W.sign('V&C IMPLANTS', -2.2, 1.9, 3.46, 0, 0.5, { color: CSS.cy, double: true, gain: 0.9, reflect: false });
  W.neon(2.6, 1.3, 3.49, 1.2, 2.5, 0.02, [0.25, 0.18, 0.1]);                      // door
  W.news = [W.screen(4.98, 1.9, 0.6, -Math.PI / 2, 2.6, 1.5, {})];
  W.sign(['RENT', { t: 'DUE THE 1ST', s: 0.6 }], -4.98, 2.3, 1.4, Math.PI / 2, 0.5, { color: CSS.red, bg: 'rgba(20,14,12,0.95)', glow: false, gain: 0.9, reflect: false });
  // stock on the wall
  const rack = [];
  for (let i = 0; i < 7; i++) rack.push([-4.86, 2.5, -2.6 + i * 0.62, i % 3 === 2 ? 0.94 : 0.58, i % 3 === 2 ? 0.066 : 0.043]);
  W.limbs = (B) => {
    for (const [x, y, z, len, r] of rack) { B.seg(x, y, z, x, y - len * 0.5, z, r, r * 0.86); B.seg(x, y - len * 0.5, z, x + 0.03, y - len, z, r * 0.86, r * 0.66); }
    B.seg(-3.2, 0.95, -2.9, -2.7, 0.95, -2.75, 0.04, 0.034); B.seg(-2.7, 0.95, -2.75, -2.25, 0.95, -2.9, 0.034, 0.028);
  };
  W.neon(-4.9, 2.56, -0.7, 0.03, 0.03, 4.4, [0.5, 0.5, 0.56]);
  W.points = { start: [1.6, 0, 1.4], bench: [-2.6, 0, -1.9], env: [-1.7, 0, -1.9], ledger: [0.6, 0, -2.4], bed: [3.4, 0, -1.3], door: [2.6, 0, 2.8], news: [4.2, 0, 0.6] };
  W.bound = { x0: -4.6, x1: 4.6, z0: -3.1, z1: 3.1 };
  W.finish({ floorOpacity: 0.9, floorColor: 0x0b0806, floorSize: 40 });
  return W;
}

// ====================================================================== the chapel
export function buildChapel() {
  const W = new World();
  W.name = 'chapel';
  W.cfg = { fog: 0x0c0206, fogD: 0.011, sky: 0x40101c, ground: 0x0a0204, hemi: 0.9, keyA: 0xff2848, keyAI: 0.3, keyB: 0x602030, keyBI: 0.2, heartI: 1.5, heartDir: [0, 0.35, -1], bloom: 0.85, rim: 0x30060c };
  const c = [0.04, 0.02, 0.03];
  W.box('wall', -11.5, 10, 0, 1, 20, 62, c); W.box('wall', 11.5, 10, 0, 1, 20, 62, c);
  W.box('wall', 0, 10, 30.5, 24, 20, 1, c); W.box('wall', 0, 20.3, 0, 24, 0.6, 62, [0.02, 0.01, 0.015]);
  // the wall behind the altar is glass. Behind the glass, the Heart.
  W.solid(-11, 0, -31, 11, 20, -30);
  for (let x = -10; x <= 10; x += 2.5) W.neon(x, 10, -30, 0.1, 20, 0.1, [0.25, 0.03, 0.05]);
  for (let y = 2.5; y < 20; y += 2.5) W.neon(0, y, -30, 22, 0.1, 0.1, [0.25, 0.03, 0.05]);
  heartOf(W, 0, 11, -52, 15);
  W.heartVol = 0.5;
  // altar: two steps up
  W.box('wall', 0, 0.2, -19.4, 16, 0.4, 1.2, [0.05, 0.025, 0.035]); W.box('wall', 0, 0.4, -25, 16, 0.8, 10, [0.05, 0.025, 0.035]);
  W.box('wall', 0, 1.3, -26, 3.2, 1.0, 1.2, [0.07, 0.03, 0.04]); W.neon(0, 1.82, -26, 3.2, 0.04, 1.2, [1.6, 0.25, 0.3]);
  W.box('wall', -4.6, 1.4, -21.6, 0.5, 1.2, 0.5, [0.06, 0.03, 0.04]); W.neon(-4.6, 2.06, -21.5, 0.6, 0.4, 0.04, [0.5, 1.4, 1.7]);       // lectern
  // nave
  W.neon(0, 0.012, 5, 2.4, 0.01, 50, [0.32, 0.03, 0.06]);
  for (const sx of [-1, 1]) for (let z = -16; z <= 22; z += 9.5) {
    W.box('wall', sx * 8.4, 10, z, 1, 20, 1, [0.05, 0.025, 0.035]);
    W.neon(sx * 8.4 - sx * 0.52, 10, z, 0.04, 19.6, 0.04, [1.4, 0.12, 0.22]);
    for (let k = 0; k < 5; k++) W.neon(sx * (8.4 - 0.9) + rand(-0.2, 0.2), 0.12 + rand(0, 0.1), z + rand(-0.5, 0.5), 0.05, 0.22, 0.05, [2.0, 1.2, 0.4]);
  }
  W.pews = [];
  for (let z = -13; z <= 21; z += 2.6) for (const sx of [-1, 1]) { addProp(W, 'pew', sx * 4.3, 0, z, { ry: Math.PI }); W.pews.push([sx * 4.3, z]); }
  for (let k = 0; k < 26; k++) W.neon(rand(-7, 7), 0.9 + rand(0, 0.08), -20.6 + rand(0, 0.7), 0.05, 0.2, 0.05, [2.0, 1.2, 0.4]);
  // what was left up after the wedding
  for (let i = 0; i <= 20; i++) { const t = i / 20; W.neon(-8 + t * 16, 9.4 - Math.sin(Math.PI * t) * 1.5, 12, 0.14, 0.2, 0.03, i % 2 ? [1.5, 1.5, 1.6] : [1.6, 0.5, 0.8]); }
  W.sign('V  &  C', 0, 7.2, 12, 0, 0.8, { color: '#ffffff', gain: 0.8 });
  W.sign([{ t: 'TODAY', s: 0.55 }, 'V & C · 23:00', { t: 'TOMORROW', s: 0.55 }, { t: '—', s: 0.8 }], 6.2, 2.4, 29.9, Math.PI, 1.6, { color: '#ffffff', bg: 'rgba(6,4,10,0.95)', frame: '#ffffff', glow: false, gain: 1.0 });
  W.points = { start: [0, 0, 27], lectern: [-4.6, 0.8, -20.6], altar: [0, 0.8, -22.5], heart: [0, 0.8, -28.6] };
  W.bound = { x0: -10.6, x1: 10.6, z0: -29.4, z1: 29.6 };
  W.finish({ floorOpacity: 0.72, floorColor: 0x080204, floorSize: 160 });
  return W;
}

// ====================================================================== Pluto, from outside
const NOISE = `
  float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ return vn(p) * 0.6 + vn(p * 2.3) * 0.28 + vn(p * 5.1) * 0.12; }`;
export function buildSpace() {
  const W = new World();
  W.name = 'space';
  W.cfg = { fog: 0x000000, fogD: 0, hemi: 0, keyAI: 0, keyBI: 0, heartI: 0, bloom: 0.9, bloomT: 0.8 };
  const n = 3000, pos = new Float32Array(n * 3), R = rng(3);
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, r = Math.sqrt(1 - u * u); pos[i * 3] = Math.cos(a) * r * 2200; pos[i * 3 + 1] = u * 2200; pos[i * 3 + 2] = Math.sin(a) * r * 2200; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const st = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xd8e0ff, size: 1.6, sizeAttenuation: false, fog: false, toneMapped: false })); st.frustumCulled = false; W.group.add(st);
  const C = new THREE.Vector3(0, 60, 104), SUN = new THREE.Vector3(0.82, 0.38, -0.2).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uBite: { value: 0 }, uC: { value: C }, uSun: { value: SUN }, uHot: { value: 0 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uBite; uniform vec3 uC; uniform vec3 uSun; uniform float uHot; varying vec3 vP; varying vec3 vN;${NOISE}
      void main(){
        float d = distance(vP, uC), rad = 170.0 * uBite + (vn(vP * 0.07) - 0.5) * 16.0 * step(0.001, uBite);
        if (d < rad) discard;
        if (!gl_FrontFacing) discard;
        vec3 n = normalize(vN);
        float l = max(dot(n, uSun), 0.0);
        float a = fbm(vP * 0.03);
        vec3 base = mix(vec3(0.36, 0.25, 0.2), vec3(0.72, 0.66, 0.6), smoothstep(0.35, 0.7, a));
        base = mix(base, vec3(0.2, 0.14, 0.13), smoothstep(0.55, 0.3, fbm(vP * 0.012 + 7.0)));
        base *= 0.02 + pow(l, 0.8) * 1.05;
        float edge = smoothstep(rad + 30.0, rad, d) * step(0.001, uBite);
        gl_FragColor = vec4(base + vec3(3.0, 0.7, 0.25) * edge * (uHot + 0.05), 1.0);
      }`,
    side: THREE.DoubleSide,
  });
  const pl = new THREE.Mesh(new THREE.SphereGeometry(120, 128, 80), mat); W.group.add(pl);
  W.pluto = mat;
  // the cut face: the inside of the blast, molten, then embers
  const cutMat = new THREE.ShaderMaterial({
    uniforms: { uHot: { value: 0 } }, side: THREE.BackSide,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uHot; varying vec3 vW;${NOISE}
      void main(){
        float r = length(vW);
        if (r > 119.4) discard;
        float nz = fbm(vW * 0.045), crack = smoothstep(0.5, 0.56, vn(vW * 0.12)) * smoothstep(0.62, 0.56, vn(vW * 0.12));
        float core = smoothstep(120.0, 20.0, r);                         // hotter toward the middle of the world
        vec3 rock = vec3(0.045, 0.03, 0.028) * (0.4 + nz);
        vec3 glow = vec3(2.8, 0.62, 0.16) * (uHot * (0.5 + nz) + core * 0.35 * (0.4 + nz)) + vec3(2.4, 0.5, 0.12) * crack * (0.25 + uHot + core * 0.5);
        gl_FragColor = vec4(rock + glow, 1.0);
      }`,
  });
  const cut = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), cutMat); cut.position.copy(C); cut.visible = false; W.group.add(cut);
  W.setBite = (b, hot) => {
    mat.uniforms.uBite.value = b; mat.uniforms.uHot.value = hot; cutMat.uniforms.uHot.value = hot;
    cut.visible = b > 0.002; cut.scale.setScalar(Math.max(0.01, 170 * b + 3));
  };
  const town = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.6, 1.6), toneMapped: false })); town.position.copy(C); W.group.add(town); W.townDot = town;
  const ch = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.MeshLambertMaterial({ color: 0x5a6074 })); ch.position.set(-500, 260, -900); W.group.add(ch);
  const sun = new THREE.DirectionalLight(0xfff0e0, 1.4); sun.position.copy(SUN); W.group.add(sun);
  W.finish({ floor: false });
  return W;
}

// ====================================================================== somewhere very far away
export function buildAfter() {
  const W = new World();
  W.name = 'after';
  W.cfg = { fog: 0xe6e6ec, fogD: 0.02, sky: 0xffffff, ground: 0xd8d8e0, hemi: 3.2, keyAI: 0, keyBI: 0, heartI: 0, bloom: 0.12, bloomT: 1.4, exposure: 1.0, rim: 0x000000 };
  const wall = [0.82, 0.82, 0.86];
  W.box('wall', 0, 10, -14, 80, 20, 1, wall);
  // a wall of worlds
  const R = rng(5);
  W.panels = [];
  for (let i = -9; i <= 9; i++) for (let j = 0; j < 6; j++) {
    if (Math.abs(i) < 2 && j > 0 && j < 4) continue;
    const x = i * 2.1, y = 1.4 + j * 1.5;
    W.neon(x, y, -13.45, 1.8, 1.2, 0.04, [0.02, 0.02, 0.03]);
    const k = R();
    W.neon(x + R.range(-0.4, 0.4), y + R.range(-0.25, 0.25), -13.42, 0.5, 0.5, 0.02, k < 0.5 ? [0.1, 0.5, 0.9] : k < 0.8 ? [0.6, 0.5, 0.35] : [0.5, 0.12, 0.1]);
  }
  // the one that matters: Pluto, with a piece missing
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const q = c.getContext('2d');
  q.fillStyle = '#04040a'; q.fillRect(0, 0, 512, 384);
  q.fillStyle = '#8a7a6c'; q.beginPath(); q.arc(256, 200, 120, 0, 6.283); q.fill();
  q.fillStyle = '#04040a'; q.beginPath(); q.arc(330, 120, 104, 0, 6.283); q.fill();
  q.strokeStyle = '#ff5a3c'; q.lineWidth = 3; q.beginPath(); q.arc(330, 120, 104, 1.45, 3.2); q.stroke();
  q.fillStyle = '#c8c8d0'; q.font = '600 20px Consolas, monospace'; q.fillText('7755-P', 20, 34); q.fillStyle = '#ff5a3c'; q.fillText('CONFIRMED', 20, 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; W.textures.push(t);
  const big = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); big.position.set(0, 4.3, -13.4); W.group.add(big);
  W.points = { stand: [0, 0, -7.5] };
  W.bound = { x0: -20, x1: 20, z0: -12, z1: 20 };
  W.finish({ floorColor: 0xdcdce4, floorOpacity: 1, floorSize: 300 });
  return W;
}
