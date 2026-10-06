// Vee's hair styles side by side (2026-10-06, Try options → Vee → Hair): each from the front, the side, behind at 3/4 and behind,
// standing, and from the side running. One row a style. dev/shots/hairstyles.png
//   node dev/tools/run.mjs dev/scenarios/hair-styles.js [--arg styles=tail,blade,bob,side]
const P = Player, STYLES = String(ARGS.styles || 'tail,blade,bob,side').split(',');
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];
const shot = (label, yaw, d = 1.6, aim = 0.12) => { const H = P.J.head, f = Math.atan2(P.J.faceF.x, P.J.faceF.z) + yaw, c = R.camera; c.position.set(H.x + Math.sin(f) * d, H.y - aim + 0.1, H.z + Math.cos(f) * d); c.lookAt(H.x, H.y - aim, H.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, H.x, H.y - aim, H.z, 300); };
for (const st of STYLES) {
  Variant.set('veeHair', st); P.setHero('vee', true); place(-95, 7, 0); __run(1.5);
  for (const [nm, a] of [['front', 0], ['side', Math.PI / 2], ['back 3/4', Math.PI * 0.75], ['back', Math.PI]]) shot(`${st} ${nm}`, a);
  hold('KeyW', true); __run(1.2); shot(`${st} running`, Math.PI / 2, 2.4, 0.4); hold('KeyW', false); __run(1.0);
}
await __sheet('hairstyles', 5);
Variant.set('veeHair', 'blade');
return { errs: __errs.slice(0, 3) };
