// Clyde's head options side by side (2026-10-06: his hair, ears and chin as Try options): for each cut, the head from the front, 3/4,
// side and back 3/4, its silhouette from the side, and the whole figure at play distance. One row per cut; dev/shots/heads_<n>.jpg.
//   node dev/tools/run.mjs dev/scenarios/head-options.js [--arg cuts=A,B,C,D,E] [--arg ears=A|B] [--arg chin=A|B|C] [--arg look=B]
const P = Player, CUTS = String(ARGS.cuts || 'A,B,C,D,E').split(',');
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Variant.set('clydeLook', ARGS.look || 'B'); Variant.set('clydeEars', ARGS.ears || 'B'); Variant.set('clydeChin', ARGS.chin || 'A');
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 }), sv = {};
const silhouette = (on) => {
  if (on) { sv.world = R.world; sv.world.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); R.bg.set('#ffffff'); sv.fog = World.fogDensity; World.fogDensity = 0; R.scene.overrideMaterial = BLACK; sv.bloom = R.bloom; sv.bloom.enabled = false; R.bloom = { enabled: true }; }
  else { R.world = sv.world; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.fog; R.scene.overrideMaterial = null; R.bloom = sv.bloom; R.bloom.enabled = true; }
};
const shot = (label, yawOff, dist, h, lookY, size, sil) => { const a = P.yaw + yawOff, c = R.camera, H = P.J.head; if (h === null) { h = H.y - P.y + 0.04; lookY = H.y - P.y - 0.02; } c.position.set(P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist); c.lookAt(P.x, P.y + lookY, P.z); c.updateMatrixWorld(); if (sil) silhouette(true); Game.draw(0); __cell(label, P.x, P.y + lookY, P.z, size); if (sil) { silhouette(false); Game.draw(0); } };
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
window.__cells = []; let n = 0;
for (const cut of CUTS) {
  Variant.set('clydeHair', cut); Player.setHero('clyde', true); place(-95, 7, 0); __run(1.0);
  for (const [nm, a] of [['front', 0], ['3/4', 0.7], ['side', Math.PI / 2], ['back 3/4', Math.PI * 0.8]]) shot(`${cut} ${nm}`, a, 1.25, null, 0, 300);
  shot(`${cut} silhouette`, Math.PI / 2, 1.25, null, 0, 300, true);
  shot(`${cut} at play distance`, 0.5, 3.6, 1.6, 1.1, 300);
}
await __sheet(`heads_${++n}`, 6);
Variant.set('clydeHair', 'A'); Variant.set('clydeEars', 'A'); Variant.set('clydeChin', 'A'); Variant.set('clydeLook', 'A');
return { cuts: CUTS, errs: __errs.slice(0, 5) };
