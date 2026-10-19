// A head option close enough to judge the features (CS-208, 2026-10-19: the Rebuilt head's rounds; hq-close.js stays HQ's gate): the game's own
// camera and light, hair and eyes on, six views at 0.5 m in big cells: front, front 3/4 from a little above (the angle a face is judged
// from), profile, low front 3/4, back 3/4, and the play camera's own shot.
//   node dev/tools/run.mjs dev/scenarios/head-r.js --arg hero=clyde [--arg opt=R] [--arg dist=0.5]   → dev/shots/head_r_clyde_R.png
const P = Player, HERO = ARGS.hero || 'vee', OPT = ARGS.opt || 'R', HR = HERO === 'clyde' ? 'clydeHead' : 'veeHead', DIST = +(ARGS.dist || 0.5);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];
const eyes0 = Variant.get('eyes'); Variant.set('eyes', 'B'); Variant.set(HR, OPT); P.setHero(HERO, true); place(-95, 7, 0); __run(1.2); Cam.yaw = P.yaw + 0.5; __run(0.4);
const c = R.camera, T = new THREE.Vector3(), f = P.fig;
for (const [vn, a, up] of [['front', 0, 0.04], ['front 3/4, above', 0.65, 0.22], ['profile', Math.PI / 2, 0.02], ['low 3/4', -0.6, -0.18], ['back 3/4', 2.4, 0.1]]) {
  f.headM.getWorldPosition(T); const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * DIST, T.y + 0.03 + up, T.z + Math.cos(yaw) * DIST); c.lookAt(T.x, T.y - 0.01, T.z); c.updateMatrixWorld(); Game.draw(0);
  __cell(`${HERO} ${OPT} · ${vn} · ${DIST} m`, T.x, T.y - 0.01, T.z, 500);
}
Cam.yaw = P.yaw + 0.5; __run(0.1); Game.draw(0); { const H = P.J.head; __cell(`${HERO} ${OPT} · play camera`, H.x, H.y - 0.4, H.z, 500); }
Variant.set(HR, 'A'); Variant.set('eyes', eyes0);
await __sheet(`head_r_${HERO}_${OPT}`, 3);
return { errs: __errs.slice(0, 3) };
