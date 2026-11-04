// The style frames (HQ, 2026-11-04, the art-direction lane; the user: "confliction between our black characters and even darker
// envoirnment... and next to no lighting... it doesnt work"): one fight on the Long Streets, both heroes and three of the taken, lit four
// ways by dev/lookrig.js (now, A lit dark, B backlit, C neon colour, D the lifted floor, D+B), from the play camera, a 3/4 fight view and a wide shot, and one
// parry's blackout in each (rule 3). For each frame the separation, measured: the figures' mean luminance against the ring of background
// round them, and the contrast across their silhouettes (a mask pass: the figures white, the rest hidden).
// figL: the figures' mean (rim lines included); bodyL: without their lit pixels (display luma > 60), the body itself; bgL: the 24 px ring of
// background round them; ratio: (brighter + 0.05) / (darker + 0.05) of figL and bgL; edgeStep: the mean display-luma step across the
// silhouette (2 px in, 3 px out); edgeReadable: the share of the silhouette where that step is 12 or more (of 255).
//   node dev/tools/run.mjs dev/scenarios/style-frames.js --size 1280x720 [--arg only=A] → dev/shots/style_<mode>_<view>.png (+ _mask)
await import('/dev/drive.js');
const P = Player, out = [], info = { modes: {} };
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(1); Game.banner = null; PG.invulnerable = true;
await import('/dev/lookrig.js?h=' + Date.now());
// the fight: by the amber lamp at z 49 (the street's lamps alternate amber and teal every 23 m, x -10.3 and 11.7)
const HX = -4.2, HZ = 51, stand = () => { P.x = HX; P.z = HZ; P.y = World.groundAt(HX, HZ, 2); P.vx = P.vz = 0; P.yaw = Math.PI; };
stand(); __run(0.3);
const mate = new Kid('clyde', 'adult', { x: HX + 2.1, y: P.y, z: HZ - 0.4, yaw: Math.PI - 0.25, world: true });
const FOES = [['ronin', -5.8, 46.6], ['gunner', -2.5, 45.4], ['dancer', 0.2, 47.4]], foes = [];
for (const [t, x, z] of FOES) { const e = Enemies.spawn(t, x, z, {}); if (e) { e.cooldown = 99; foes.push([e, x, z]); } }
const hold = (n = 6) => { for (let i = 0; i < n; i++) { stand(); for (const [e, x, z] of foes) { e.x = x; e.z = z; e.vx = e.vz = 0; e.cooldown = 99; e.yaw = Math.atan2(HX - x, HZ - z); }
  mate.x = HX + 2.1; mate.z = HZ - 0.4; mate.yaw = Math.PI - 0.25; __run(1 / 60); mate.update(1 / 60); } Game.banner = null; Dialogue.asides.length = 0; };
hold(90); info.foes = foes.map(([e]) => [e.type, !!e.alive, !!(e.fig && e.fig.kind)]);
const VIEWS = {
  play: null, // the play camera: behind Vee, looking down the street at them
  fight: [[3.0, 2.6, 54.2], [-3.0, 1.15, 47.8]], // a 3/4 fight view, low, from the east
  wide: [[-9.5, 5.2, 57.5], [-2.5, 1.0, 45.5]], // wide: the street, the lamps and the fight in it
};
const roots = () => [P.fig && P.fig.group, mate.fig && mate.fig.group, ...foes.map(([e]) => e.fig && e.fig.group)].filter(Boolean);
// the pixels of what's on screen now, and the figures' mask (rendered straight, no post: the figures white, everything else hidden)
const gl = document.getElementById('gl'), W = gl.width, H = gl.height;
const grab = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); return g.getImageData(0, 0, W, H).data; };
const WHITE = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, fog: false }), rt = new THREE.WebGLRenderTarget(W, H);
const maskOf = () => { const keep = new Set(); for (const r of roots()) r.traverse((o) => keep.add(o)); const saved = [];
  R.scene.traverse((o) => { if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; saved.push([o, o.visible, o.material]); if (keep.has(o)) o.material = WHITE; else o.visible = false; });
  const bg = R.scene.background, fog = R.scene.fog; R.scene.background = new THREE.Color(0); R.scene.fog = null; const rr = R.renderer, prev = rr.getRenderTarget();
  rr.setRenderTarget(rt); rr.setClearColor(0, 1); rr.clear(); rr.render(R.scene, R.camera); const px = new Uint8Array(W * H * 4); rr.readRenderTargetPixels(rt, 0, 0, W, H, px); rr.setRenderTarget(prev);
  R.scene.background = bg; R.scene.fog = fog; for (const [o, v, m] of saved) { o.visible = v; o.material = m; }
  const m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = px[((H - 1 - y) * W + x) * 4] > 127 ? 1 : 0; return m; };
// luminance: relative (linear, Rec. 709) for the ratio, display luma (0-255) for the silhouette's step
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const LUT = Float32Array.from({ length: 256 }, (_, i) => lin(i));
const measure = (img, m) => { const Y = new Float32Array(W * H), D = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const r = img[i * 4], g = img[i * 4 + 1], b = img[i * 4 + 2]; Y[i] = 0.2126 * LUT[r] + 0.7152 * LUT[g] + 0.0722 * LUT[b]; D[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  // the ring: background pixels within 24 px of a figure (a box dilation, separable)
  const R1 = 24, tmp = new Uint8Array(W * H), ring = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { let run = -1e9; for (let x = 0; x < W; x++) { if (m[y * W + x]) run = x; if (x - run <= R1) tmp[y * W + x] = 1; } run = 1e9; for (let x = W - 1; x >= 0; x--) { if (m[y * W + x]) run = x; if (run - x <= R1) tmp[y * W + x] = 1; } }
  for (let x = 0; x < W; x++) { let run = -1e9; for (let y = 0; y < H; y++) { if (tmp[y * W + x]) run = y; if (y - run <= R1) ring[y * W + x] = 1; } run = 1e9; for (let y = H - 1; y >= 0; y--) { if (tmp[y * W + x]) run = y; if (run - y <= R1) ring[y * W + x] = 1; } }
  let nf = 0, sf = 0, nb = 0, sb = 0, sAll = 0, rimPx = 0, sBody = 0; for (let i = 0; i < W * H; i++) { sAll += Y[i]; if (m[i]) { nf++; sf += Y[i]; if (D[i] > 60) rimPx++; else sBody += Y[i]; } else if (ring[i]) { nb++; sb += Y[i]; } }
  // the silhouette: every mask pixel with a background pixel 1 px away (4-neighbours); the step from 2 px inside to 3 px outside, along the outward direction
  let ne = 0, se = 0, readable = 0;
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) { const i = y * W + x; if (!m[i]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (m[i + dy * W + dx]) continue; const a = D[i - dy * 2 * W - dx * 2], b = D[i + dy * 3 * W + dx * 3]; const d = Math.abs(a - b); ne++; se += d; if (d >= 12) readable++; break; } }
  const figL = sf / Math.max(nf, 1), bgL = sb / Math.max(nb, 1);
  // the floor band: the frame's lower quarter (y 72-97%), figures left out, as display value (0-100%): what the play camera mostly sees
  let nfl = 0, sfl = 0; for (let y = Math.floor(H * 0.72); y < Math.floor(H * 0.97); y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!m[i]) { nfl++; sfl += D[i]; } }
  const bodyL = sBody / Math.max(nf - rimPx, 1);
  return { figPx: nf, figL: +figL.toFixed(4), bodyL: +bodyL.toFixed(4), bgL: +bgL.toFixed(4), ratio: +((Math.max(figL, bgL) + 0.05) / (Math.min(figL, bgL) + 0.05)).toFixed(3), weber: +(Math.abs(figL - bgL) / Math.max(bgL, 0.002)).toFixed(2),
    floorV: +(100 * sfl / Math.max(nfl, 1) / 255).toFixed(1), edgeStep: +(se / Math.max(ne, 1)).toFixed(1), edgeReadable: +(100 * readable / Math.max(ne, 1)).toFixed(1), rimLitPct: +(100 * rimPx / Math.max(nf, 1)).toFixed(1), frameL: +(sAll / (W * H)).toFixed(4) }; };
const saveMask = (name, m) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), d = g.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = m[i] ? 255 : 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); window.__shots.push(fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') })); };
const shot = (name) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(gl, 0, 0); window.__shots.push(fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') })); };
const view = (v) => { const c = VIEWS[v]; if (c) __cam(c[0], c[1]); else { __cam(null); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.12; } };
LookRig.extra.push(mate);
for (const mode of ['now', 'A', 'B', 'C', 'D', 'DB']) {
  if (ARGS.only && ARGS.only !== mode) continue;
  LookRig.set(mode); hold(40); const res = info.modes[mode] = {};
  for (const v of Object.keys(VIEWS)) { view(v); hold(v === 'play' ? 30 : 8); const img = grab(), m = maskOf(); res[v] = measure(img, m); shot(`style_${mode}_${v}`); out.push(`${mode}_${v}`); if (mode === 'now') saveMask(`style_mask_${v}`, m); }
  // one parry's blackout (rule 3), at the fight view: the heavy parry's light between Vee and the ronin, 4 frames on (places-look's recipe)
  view('fight'); hold(4); { const x = HX - 0.6, z = HZ - 1.6; FX.blackout(0.4); FX.shafts(x, P.y + 1.3, z, 1.2, '#fff2dc'); FX.keyLight(x, P.y + 1.3, z, 1.4, '#fff2dc'); }
  for (let i = 0; i < 4; i++) { __run(1 / 60); mate.update(1 / 60); } { const img = grab(), m = maskOf(); res.parry = measure(img, m); res.parry.lit = +FX.lit.toFixed(3); } shot(`style_${mode}_parry`); out.push(`${mode}_parry`);
  __run(1.2); __cam(null);
}
info.rig = { patched: LookRig.patched, skipped: LookRig.skipped, floors: LookRig.floors }; LookRig.set('now');
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
