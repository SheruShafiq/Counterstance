// The silhouette pass measured (CS-191; the thinking room, 2026-11-05, hq-think-silhouettes: "the silhouette is the face"): from the play
// camera at 10 m and 25 m, each of Chapter 5's 41 looks (its real seeds) as a mask at the pixel size a 1080p screen gives it; each person's
// nearest neighbour (the worst pair's IoU, the share with a near twin over 0.9), not the mean. The taken's glint (5 cm, rig.js) behind every
// head outline the townsfolk wear, hood, hats, hair, at 10 and 25 m: a ray from the play camera to the eye, hit or clear. The vertex cap over
// 400 seeds and the trades. node dev/tools/run.mjs dev/scenarios/cast-silhouette.js --arg tag=after
const tag = ARGS.tag || 'now', P = Player, info = { tag };
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const x0 = P.x, z0 = P.z + 30, g0 = World.groundAt(x0, z0), C = new THREE.Vector3();
// the play camera at a distance d from the spot: the player behind it at the play camera's own offset
const camAt = (d) => { P.x = x0; P.z = z0 - d; P.yaw = 0; Cam.yaw = Math.PI; for (let i = 0; i < 4; i++) { __run(1 / 60); } for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); R.camera.updateMatrixWorld(true); C.copy(R.camera.position);
  const back = Math.hypot(C.x - x0, C.z - z0) - d; P.z = z0 - d + back; for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); R.camera.updateMatrixWorld(true); C.copy(R.camera.position); return Math.hypot(C.x - x0, C.y - (g0 + 1.5), C.z - z0); };
if (P.fig) P.fig.setVisible(false);
// the masks: the person alone, white on black, a camera at the play camera's place framing 2.5 m of them, at the pixels 1080p gives that
const MS = new THREE.Scene(), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), mc = new THREE.PerspectiveCamera();
const mask = (q, d) => { const h = Math.round(1080 * 2.5 / (2 * d * Math.tan(R.camera.fov * Math.PI / 360))), w = Math.round(h * 0.7), RT = new THREE.WebGLRenderTarget(w, h);
  mc.position.copy(C); mc.fov = 2 * Math.atan(1.25 / C.distanceTo(new THREE.Vector3(x0, g0 + 1.05, z0))) * 180 / Math.PI; mc.aspect = w / h; mc.updateProjectionMatrix(); mc.lookAt(x0, g0 + 1.05, z0); mc.updateMatrixWorld(true);
  const par = q.fig.group.parent; MS.add(q.fig.group); const ev = q.fig.eye.visible; q.fig.eye.visible = false; MS.overrideMaterial = white; MS.background = new THREE.Color(0);
  R.renderer.setRenderTarget(RT); R.renderer.render(MS, mc); const buf = new Uint8Array(w * h * 4); R.renderer.readRenderTargetPixels(RT, 0, 0, w, h, buf); R.renderer.setRenderTarget(null); RT.dispose();
  if (par) par.add(q.fig.group); q.fig.eye.visible = ev; const m = new Uint8Array(w * h); let n = 0; for (let i = 0; i < w * h; i++) if (buf[i * 4] > 127) { m[i] = 1; n++; } return { m, n, w, h }; };
const iou = (a, b) => { let I = 0, U = 0; for (let i = 0; i < a.m.length; i++) { const x = a.m[i], y = b.m[i]; I += x & y; U += x | y; } return U ? I / U : 0; };
const nn = (M) => { const best = M.map(() => 0), who = M.map(() => -1); for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const v = iou(M[i], M[j]); if (v > best[i]) { best[i] = v; who[i] = j; } if (v > best[j]) { best[j] = v; who[j] = i; } }
  let wi = 0; best.forEach((v, i) => { if (v > best[wi]) wi = i; }); return { worst: +best[wi].toFixed(3), pair: [wi + 1, who[wi] + 1], twins: best.filter((v) => v > 0.9).length, mean: +(best.reduce((a, b) => a + b, 0) / best.length).toFixed(3) }; };
// the crowd's palette (--arg pick=200): the CAST_LOOKS most distinct of a pool, greedily, each added the one farthest (its worst IoU to those
// kept, at 10 m, as Chapter 5 shows them) from the rest; the list goes into cast.js as CAST_CROWD
if (ARGS.pick) { const d = 10, n0 = +ARGS.pick; camAt(d); const M = []; for (let seed = 1; seed <= n0; seed++) { const q = Cast.person('townsfolk', x0, z0, Math.PI, { seed, eyes: '#58bfff' }); q.draw(); q.draw(); M.push(mask(q, d)); q.fig.dispose(); }
  const D = M.map(() => new Float32Array(n0)); for (let i = 0; i < n0; i++) for (let j = i + 1; j < n0; j++) D[i][j] = D[j][i] = iou(M[i], M[j]);
  const keep = [0]; { let b = 0, bm = 9; for (let i = 0; i < n0; i++) { const m = D[i].reduce((a, v) => a + v, 0); if (m < bm) { bm = m; b = i; } } keep[0] = b; }
  while (keep.length < CAST_LOOKS) { let bi = -1, bv = 9; for (let i = 0; i < n0; i++) { if (keep.includes(i)) continue; let w = 0; for (const k of keep) w = Math.max(w, D[i][k]); if (w < bv) { bv = w; bi = i; } } keep.push(bi); }
  info.pick = keep.map((i) => i + 1).sort((a, b) => a - b); }
const SEEDS = ARGS.pick ? info.pick : typeof CAST_CROWD !== 'undefined' ? CAST_CROWD.slice() : Array.from({ length: CAST_LOOKS }, (_, i) => i + 1);
// as Chapter 5 shows them (taken: blue-eyed, no umbrella, one stance) and as the living (Day 2's streets: an umbrella where it rains)
for (const [who, eyes] of [['ch5', '#58bfff'], ['living', undefined]]) for (const d of [10, 25]) { const dc = camAt(d), M = [];
  for (const seed of SEEDS) { const q = Cast.person('townsfolk', x0, z0, Math.PI, { seed, eyes }); q.draw(); q.draw(); M.push(mask(q, d)); q.fig.dispose(); }
  info[who + d] = { cam: +dc.toFixed(1), px: M[0].h, ...nn(M) };
  if (ARGS.pairs && who === 'ch5' && d === 10) { const pr = []; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const v = iou(M[i], M[j]); if (v > 0.9) { const f = (k) => { const W = castTownsfolk(k); return [W.fem ? 'F' : 'M', W.age, W.top, W.legs, W.hair, W.hat || '-', W.carry || '-', W.bag || '-', W.scale.toFixed(2), W.build].join(' '); }; pr.push([+v.toFixed(3), i + 1, f(i + 1), j + 1, f(j + 1)]); } } info.pairs = pr.sort((a, b) => b[0] - a[0]); } }
// the glint: the taken in each head outline, a ray from the play camera to the eye, hit by their own body first or clear
const want = { hood: (W) => W.hoodUp, cap: (W) => W.hat === 'cap' && !W.brim, brim: (W) => W.brim, beanie: (W) => W.hat === 'beanie' && !W.pom, pom: (W) => W.pom, hardhat: (W) => W.hat === 'hardhat', phones: (W) => W.hat === 'phones', visor: (W) => W.hat === 'visor', band: (W) => W.hat === 'band',
  afro: (W) => W.hair === 'afro', volume: (W) => W.hair === 'volume' && !W.hat, mohawk: (W) => W.hair === 'mohawk', topknot: (W) => W.topknot, long: (W) => W.hair === 'long' && !W.hat, bob: (W) => W.hair === 'bob' && !W.hat, quiff: (W) => W.hair === 'quiff' && !W.hat, bare: (W) => !W.hair && !W.hat && !W.hoodUp };
const found = {}; for (const tr of [undefined, 'dock', 'port', 'club']) for (let s = 1; s < 1500; s++) { const W = castTownsfolk(s, { trade: tr }); for (const k in want) if (!found[k] && want[k](W)) found[k] = { seed: s, trade: tr }; }
const ray = new THREE.Raycaster(), E = new THREE.Vector3(), glint = {}; let hidden = 0;
for (const d of [10, 25]) { camAt(d);
  for (const k in found) { const f = found[k], q = Cast.person('townsfolk', x0, z0, Math.PI, { seed: f.seed, trade: f.trade, eyes: '#58bfff' }); q.draw(); q.fig.eye.getWorldPosition(E);
    const b = q.fig.body; b.skeleton.update(); b.geometry.boundingSphere = null; b.geometry.boundingBox = null; b.computeBoundingSphere && b.computeBoundingSphere();
    const dir = E.clone().sub(C), L = dir.length(); ray.set(C, dir.normalize()); ray.far = L; const hit = ray.intersectObject(b, true).find((h) => h.distance < L - 0.03);
    const clear = !hit; if (!clear) hidden++; (glint[k] = glint[k] || {})[d] = clear ? 'clear' : `hidden ${(L - hit.distance).toFixed(2)} m before`; q.fig.dispose(); } }
// the kinds, the taken of the fights (Day 2's dockers in their hard hats, the club's dancers), each at 10 and 25 m
for (const d of [10, 25]) { camAt(d);
  for (const k of ['ronin', 'gunner', 'brute', 'dancer', 'caster', 'duelist']) { const e = Enemies.spawn(k, x0, z0, { spawn: 'none' }); e.cooldown = 99; e.yaw = Math.PI; for (let i = 0; i < 6; i++) { e.x = x0; e.z = z0; e.yaw = Math.PI; e.state = 'idle'; __run(1 / 60); }
    if (e.fig.eye) e.fig.eye.material.color.set('#58bfff'); e.fig.eye.getWorldPosition(E); const b = e.fig.body;
    let clear = true, by = 0; if (b) { b.skeleton.update(); b.geometry.boundingSphere = null; const dir = E.clone().sub(C), L = dir.length(); ray.set(C, dir.normalize()); ray.far = L; const hit = ray.intersectObject(b, true).find((h) => h.distance < L - 0.03); if (hit) { clear = false; by = L - hit.distance; } }
    if (!clear) hidden++; (glint['kind ' + k] = glint['kind ' + k] || {})[d] = !b ? 'no body' : clear ? 'clear' : `hidden ${by.toFixed(2)} m before`; e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; }
info.glint = glint; info.glintHidden = hidden; info.glintSeeds = found;
// the vertex cap (6,000) over 160 seeds and the trades
let vMax = 0, vAt = null; for (const tr of [undefined, 'dock', 'port', 'reactor', 'club']) for (let s = 1; s <= 80; s++) { const q = Cast.person('townsfolk', x0, z0, 0, { seed: s, trade: tr }); if (q.fig.verts > vMax) { vMax = q.fig.verts; vAt = [s, tr || '-']; } if (q.fig.verts >= 6000) (info.over = info.over || []).push([s, tr || '-', q.fig.verts]); q.fig.dispose(); }
info.vMax = vMax; info.vAt = vAt;
return { info, errs: __errs.slice(0, 5) };
