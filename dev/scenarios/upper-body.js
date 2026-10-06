// A hero's head, neck and shoulders close, from the front, 3/4, side, back 3/4 and back, lit and as silhouettes (2026-10-06, Vee's
// shoulders and neck after her reference). dev/shots/upper_<hero>.png
//   node dev/tools/run.mjs dev/scenarios/upper-body.js --arg hero=vee [--arg look=B] [--arg skin=B]
const P = Player, HERO = ARGS.hero || 'vee';
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Variant.set(HERO + 'Look', ARGS.look || 'B'); if (ARGS.skin) Variant.set('suitSkin', String(ARGS.skin));
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 }), sv = {};
const silhouette = (on) => {
  if (on) { sv.world = R.world; sv.world.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); R.bg.set('#ffffff'); sv.fog = World.fogDensity; World.fogDensity = 0; R.scene.overrideMaterial = BLACK; sv.bloom = R.bloom; sv.bloom.enabled = false; R.bloom = { enabled: true }; }
  else { R.world = sv.world; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.fog; R.scene.overrideMaterial = null; R.bloom = sv.bloom; R.bloom.enabled = true; }
};
// (--arg v=veeFeet:B,veeBody:B: any Try options, set before the hero is made)
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Player.setHero(HERO, true); place(-95, 7, 0); __run(1.0); window.__cells = [];
// (--arg head=1: closer, on the head and neck)
const H = P.J.head, aimY = H.y - P.y - (ARGS.head ? 0.06 : 0.16), DIST = ARGS.head ? 0.9 : 1.5;
for (const sil of [false, true]) for (const [nm, a] of [['front', 0], ['3/4', 0.7], ['side', Math.PI / 2], ['other side', -Math.PI / 2], ['back 3/4', Math.PI * 0.8]]) {
  // (--arg head=1: round the face's own direction: her stance turns the head)
  const yaw = (ARGS.head ? Math.atan2(P.J.faceF.x, P.J.faceF.z) : P.yaw) + a, c = R.camera; c.position.set(P.x + Math.sin(yaw) * DIST, P.y + aimY + 0.03, P.z + Math.cos(yaw) * DIST); c.lookAt(P.x, P.y + aimY, P.z); c.updateMatrixWorld();
  if (sil) silhouette(true); Game.draw(0); __cell(`${nm}${sil ? ' silhouette' : ''}`, P.x, P.y + aimY, P.z, 360); if (sil) { silhouette(false); Game.draw(0); }
}
await __sheet(`upper_${HERO}`, 5);
Variant.set(HERO + 'Look', 'A');
return { errs: __errs.slice(0, 5) };
