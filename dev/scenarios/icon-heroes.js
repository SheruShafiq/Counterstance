// The app icon, half Vee and half Clyde (CS-202, 2026-10-07: "Make the icon half Vee half Clyde"): each hero's bust rendered by the game
// itself on black from the same camera, anchored at the head, then the left half of one beside the right half of the other.
//   node dev/tools/run.mjs dev/scenarios/icon-heroes.js   → dev/shots/icon_heroes.png and iconout_*.png (the shipped one: the defaults)
const P = Player, D = +(ARGS.dist ?? 1.5), UP = +(ARGS.up ?? 0.16), SIDE = +(ARGS.side ?? 0), ZOOM = +(ARGS.zoom ?? 0.66), TOP = +(ARGS.top ?? 0.3), FACE = +(ARGS.face ?? -0.1), LOOK = +(ARGS.look ?? 0.4), VEEDY = +(ARGS.veedy ?? -0.06), N = 1024, busts = {};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
for (const hero of ['vee', 'clyde']) {
  P.setHero(hero, true); place(-95, 7, 0); __run(1.4);
  const hid = [...R.world.children, World.rain].filter(Boolean).map((o) => [o, o.visible]); for (const [o] of hid) if (o !== R.actors) o.visible = false;
  const bg = R.bg.clone(); R.bg.set('#000'); const fd = World.fogDensityTarget; World.fogDensity = World.fogDensityTarget = 0; __run(0.05);
  const h = P.J.head, a = P.yaw + SIDE * Math.PI / 180, c = R.camera; R.toScreen(0, 0, 0, [0, 0, 0]);
  c.position.set(h.x + Math.sin(a) * D, h.y + UP, h.z + Math.cos(a) * D); c.lookAt(h.x, h.y - LOOK, h.z); c.updateMatrixWorld(); Game.draw();
  const gl = document.getElementById('gl'), k = gl.width / R.w, s = Math.min(gl.width, gl.height) * ZOOM, v = new THREE.Vector3(h.x, h.y + FACE + (hero === 'vee' ? VEEDY : 0), h.z).project(c), f = [(v.x * 0.5 + 0.5) * gl.width, (0.5 - v.y * 0.5) * gl.height], cv = document.createElement('canvas'); cv.width = cv.height = N; // the crop centred on the face, the face a third down
  cv.getContext('2d').drawImage(gl, f[0] - s / 2, f[1] - s * TOP, s, s, 0, 0, N, N); busts[hero] = cv;
  await fetch('/shot?name=icon_bust_' + hero + '.png', { method: 'POST', body: cv.toDataURL('image/png') });
  for (const [o, v] of hid) o.visible = v; R.bg.copy(bg); World.fogDensityTarget = fd;
}
const out = document.createElement('canvas'); out.width = out.height = N; const g = out.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
g.drawImage(busts.vee, 0, 0, N / 2, N, 0, 0, N / 2, N); g.drawImage(busts.clyde, N / 2, 0, N / 2, N, N / 2, 0, N / 2, N);
await fetch('/shot?name=icon_heroes.png', { method: 'POST', body: out.toDataURL('image/png') });
// every size the page and the manifest name (copied into icons/ by hand after a look); the maskable one keeps the figure in the safe circle
for (const [name, n, k] of [['icon-512', 512, 1], ['icon-192', 192, 1], ['apple-touch-icon', 180, 1], ['icon-maskable-512', 512, 0.8], ['favicon-64', 64, 1]]) {
  const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, n, n); q.imageSmoothingQuality = 'high'; q.drawImage(out, (n - n * k) / 2, (n - n * k) / 2, n * k, n * k);
  await fetch('/shot?name=iconout_' + name + '.png', { method: 'POST', body: c.toDataURL('image/png') }); }
return 'ok';
