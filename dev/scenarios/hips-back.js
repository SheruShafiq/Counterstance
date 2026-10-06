// A hero's hips from behind and above, the game camera's usual view, close, lit and as a silhouette, and from below (2026-10-06: Clyde's
// hips showed a ledge with a flap hanging between his legs from the play camera).
//   node dev/tools/run.mjs dev/scenarios/hips-back.js --arg hero=clyde
const P = Player, HERO = ARGS.hero || 'clyde';
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(1.0); window.__cells = [];
const H = P.J.hip;
for (const [nm, yaw, up, dist] of [['behind, above (the play camera)', Math.PI, 0.9, 1.6], ['behind, level', Math.PI, 0.0, 1.4], ['back 3/4', Math.PI * 0.8, 0.3, 1.4], ['behind, below', Math.PI, -0.5, 1.3]]) {
  const a = P.yaw + yaw, c = R.camera; c.position.set(H.x + Math.sin(a) * dist, H.y + up, H.z + Math.cos(a) * dist); c.lookAt(H.x, H.y - 0.05, H.z); c.updateMatrixWorld();
  Game.draw(0); __cell(nm, H.x, H.y - 0.05, H.z, 360);
}
await __sheet(`hips_${HERO}`, 4);
return { errs: __errs.slice(0, 3) };
