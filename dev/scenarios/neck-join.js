// The head-to-neck join, close (CS-208, FB-994, the user at high zoom: "the head doesn't quite connect to the body quite right, maybe the
// neck doesn't match?? Idk."): hq-close.js's camera aimed at the chin, the neck and the trapezius instead of the face, 0.4 m, hair and
// eyes on, front, front 3/4, profile, from below, back 3/4; a second row with the head's rim and sheen off, so a material seam tells itself from a shape's step.
//   node dev/tools/run.mjs dev/scenarios/neck-join.js --arg hero=vee [--arg dist=0.4]   → dev/shots/neck_join_vee.png
const P = Player, HERO = ARGS.hero || 'vee', DIST = +(ARGS.dist || 0.4);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];
const eyes0 = Variant.get('eyes'); Variant.set('eyes', 'B');
const c = R.camera, T = new THREE.Vector3();
P.setHero(HERO, true); place(-95, 7, 0); __run(1.2); Cam.yaw = P.yaw + 0.5; __run(0.4);
const f = P.fig;
for (const sheen of [true, false]) {
  if (!sheen) { f.mSkin.uniforms.uSheen.value = 0; f.mSkin.uniforms.uRimI.value = 0; } // (the second row: the head's sheen and rim off, so a material seam tells itself from a shape's step)
  for (const [vn, a, up] of [['front', 0, -0.03], ['front 3/4', 0.7, -0.02], ['profile', Math.PI / 2, -0.03], ['from below', 0.5, -0.22], ['back 3/4', 2.3, 0]]) {
    f.headM.getWorldPosition(T); T.y -= 0.075; const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * DIST, T.y + 0.02 + up, T.z + Math.cos(yaw) * DIST); c.lookAt(T.x, T.y, T.z); c.updateMatrixWorld(); Game.draw(0);
    __cell(`${sheen ? 'as is' : 'head rim + sheen off'} · ${vn} · ${DIST} m`, T.x, T.y, T.z, 330);
  }
}
Variant.set('eyes', eyes0);
await __sheet(`neck_join_${HERO}`, 5);
return { errs: __errs.slice(0, 3) };
