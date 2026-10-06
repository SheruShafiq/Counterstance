// A hero's feet close from all round, standing and mid-stride (2026-10-06, the user on Vee's: "if you look at her from any angle except
// her front it looks so wrong, it's like little paper boats for feet ... human shaped sleek feet without toes. Like how beautiful feet
// would look in perfect socks or latex"): front, 3/4, the outer side, the inner side, the back, from above; the side as a silhouette.
//   node dev/tools/run.mjs dev/scenarios/feet-close.js --arg hero=vee
const P = Player, HERO = ARGS.hero || 'vee';
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(1.0); window.__cells = [];
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 }), sv = {};
const sil = (on) => { if (on) { sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); R.bg.set('#ffffff'); sv.f = World.fogDensity; World.fogDensity = 0; R.scene.overrideMaterial = BLACK; sv.b = R.bloom; sv.b.enabled = false; R.bloom = { enabled: true }; } else { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.scene.overrideMaterial = null; R.bloom = sv.b; R.bloom.enabled = true; } };
const shot = (label, yaw, up, dist, s = false, foot = P.J.ftR) => { const a = P.yaw + yaw, c = R.camera, y = P.y + 0.07; c.position.set(foot.x + Math.sin(a) * dist, y + up, foot.z + Math.cos(a) * dist); c.lookAt(foot.x, y, foot.z); c.updateMatrixWorld(); if (s) sil(true); Game.draw(0); __cell(label, foot.x, y, foot.z, 300); if (s) { sil(false); Game.draw(0); } };
for (const [nm, yaw, up, d] of [['front', 0, 0.2, 0.95], ['3/4', 0.8, 0.22, 0.95], ['outer side', -Math.PI / 2, 0.08, 0.95], ['inner side', Math.PI / 2, 0.08, 0.95], ['back', Math.PI, 0.2, 0.95], ['above', 0.3, 0.75, 0.45]]) shot(nm, yaw, up, d);
shot('side silhouette', -Math.PI / 2, 0.03, 0.95, true);
hold('KeyW', true); __run(0.9); __run(0.1); shot('running, side', Math.PI / 2, 0.15, 1.2); hold('KeyW', false); __run(0.8);
await __sheet(`feet_${HERO}`, 4);
return { errs: __errs.slice(0, 3) };
