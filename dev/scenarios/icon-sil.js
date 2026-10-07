// Icon options, half Vee and half Clyde, as flat graphic silhouettes cut from the real models (CS-202, 2026-10-07: the rendered busts
// split at the face were "god awful ... two cropped images of them as our logo??"). Each hero rendered in pure white on black from a side
// (profile) and from the front, then composed three ways into dev/shots/icon_sil.png:
//   A two faces, one head: her profile looking left, his looking right, joined at the back of the head
//   B back to back: both whole, in their stances, facing away from each other
//   C one figure: a single front silhouette, her left half and his right half, flat
//   node dev/tools/run.mjs dev/scenarios/icon-sil.js
const P = Player, N = 1024, shots = {};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), cam = new THREE.PerspectiveCamera(14, 1, 0.1, 100);
function shoot(hero, side, dist, aimY, zoom) { // the hero alone, white on black, square, the aim point in the middle
  const h = P.J.head, a = P.yaw + side * Math.PI / 180; cam.position.set(P.x + Math.sin(a) * dist, aimY, P.z + Math.cos(a) * dist); cam.lookAt(P.x, aimY, P.z); cam.fov = zoom; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const r = R.renderer, keep = [R.world.visible, R.fxGroup.visible, R.scene.background, R.scene.fog, R.scene.overrideMaterial, r.getSize(new THREE.Vector2())];
  const sh = P.fig && P.fig.shadow, shv = sh && sh.visible; if (sh) sh.visible = false; // (its ground blob drew as a white disc)
  R.world.visible = false; R.fxGroup.visible = false; R.scene.background = new THREE.Color(0); R.scene.fog = null; R.scene.overrideMaterial = white;
  r.setRenderTarget(null); r.setSize(N, N, false); r.render(R.scene, cam);
  const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(r.domElement, 0, 0, N, N);
  [R.world.visible, R.fxGroup.visible, R.scene.background, R.scene.fog, R.scene.overrideMaterial] = keep; r.setSize(keep[5].x, keep[5].y, false); if (sh) sh.visible = shv; return c;
}
for (const hero of ['vee', 'clyde']) {
  P.setHero(hero, true); place(-95, 7, 0); __run(1.4); const hy = P.J.head.y;
  shots[hero] = { left: shoot(hero, -90, 7, hy - 0.2, 12), right: shoot(hero, 90, 7, hy - 0.2, 12), front: shoot(hero, 0, 9, P.y + 0.95, 14), bodyL: shoot(hero, -90, 9, P.y + 0.95, 14), bodyR: shoot(hero, 90, 9, P.y + 0.95, 14) };
}
// white → a colour, keeping the shape (multiply over white on black)
const tint = (src, col) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(0, 0, N, N); return c; };
const VEE = '#f2f1ec', CLY = '#8fd0ff', S = 512, sheet = document.createElement('canvas'); sheet.width = S * 3; sheet.height = S + 140; const g = sheet.getContext('2d'); g.fillStyle = '#18181c'; g.fillRect(0, 0, sheet.width, sheet.height);
const opts = [];
{ // A: which profile faces left depends on the model; whichever of left/right has the face toward screen-left is used for her, mirrored if needed
  const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
  q.save(); q.beginPath(); q.rect(0, 0, N / 2, N); q.clip(); q.drawImage(tint(shots.vee.right, VEE), 0, 0); q.restore();
  q.save(); q.beginPath(); q.rect(N / 2, 0, N / 2, N); q.clip(); q.drawImage(tint(shots.clyde.left, CLY), 0, 0); q.restore(); opts.push(['A two faces, one head', c]); }
{ const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
  q.drawImage(tint(shots.vee.bodyR, VEE), -N * 0.07, 0); q.globalCompositeOperation = 'lighten'; q.drawImage(tint(shots.clyde.bodyL, CLY), N * 0.07, 0); opts.push(['B back to back', c]); }
{ const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, N, N);
  q.save(); q.beginPath(); q.rect(0, 0, N / 2, N); q.clip(); q.drawImage(tint(shots.vee.front, VEE), 0, 0); q.restore();
  q.save(); q.beginPath(); q.rect(N / 2, 0, N / 2, N); q.clip(); q.drawImage(tint(shots.clyde.front, CLY), 0, 0); q.restore(); opts.push(['C one figure', c]); }
opts.forEach(([label, c], i) => { g.save(); g.beginPath(); g.roundRect(i * S + 16, 16, S - 32, S - 32, 90); g.clip(); g.drawImage(c, i * S + 16, 16, S - 32, S - 32); g.restore(); g.drawImage(c, i * S + 16, S + 10, 64, 64); g.drawImage(c, i * S + 100, S + 26, 32, 32); g.fillStyle = '#ddd'; g.font = '20px sans-serif'; g.fillText(label, i * S + 160, S + 50); });
await fetch('/shot?name=icon_sil.png', { method: 'POST', body: sheet.toDataURL('image/png') });
const pick = opts[+(ARGS.ship ?? 1)][1]; // the one in the app (B, a stand-in until the user picks): every size, the maskable one in the safe circle
for (const [name, n, k] of [['icon-512', 512, 0.92], ['icon-192', 192, 0.92], ['apple-touch-icon', 180, 0.92], ['icon-maskable-512', 512, 0.74]]) { const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, n, n); q.imageSmoothingQuality = 'high'; q.drawImage(pick, (n - n * k) / 2, (n - n * k) / 2, n * k, n * k); await fetch('/shot?name=iconout_' + name + '.png', { method: 'POST', body: c.toDataURL('image/png') }); }
for (const h of ['vee', 'clyde']) for (const k of ['left', 'right', 'front']) await fetch(`/shot?name=icon_sil_${h}_${k}.png`, { method: 'POST', body: shots[h][k].toDataURL('image/png') });
return 'ok';
