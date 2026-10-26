// HQ's close-ups, the gate for every head pass since 2026-10-18 (the user: "Just take a couple closeup screenshots"): the user's distance, about 0.7 m, hair on, the head (The sheet, the one head since the user's pick of 2026-10-19; the rows of the options it was picked from went with them); front, front 3/4, profile, back 3/4.
//   node dev/tools/run.mjs dev/scenarios/hq-close.js --arg hero=vee [--arg dist=0.7]   → dev/shots/hq_close_vee.png
const P = Player, HERO = ARGS.hero || 'vee', DIST = +(ARGS.dist || 0.7);
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];

const c = R.camera, T = new THREE.Vector3();
P.setHero(HERO, true); place(-95, 7, 0); __run(1.2); Cam.yaw = P.yaw + 0.5; __run(0.4);
const f = P.fig, nm = 'sheet + hair';
for (const [vn, a, up] of [['front', 0, 0.05], ['front 3/4', 0.7, 0.1], ['profile', Math.PI / 2, 0], ['back 3/4', 2.3, 0.1]]) {
  f.headM.getWorldPosition(T); const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * DIST, T.y + 0.03 + up, T.z + Math.cos(yaw) * DIST); c.lookAt(T.x, T.y - 0.02, T.z); c.updateMatrixWorld(); Game.draw(0);
  __cell(`${nm} · ${vn} · ${DIST} m`, T.x, T.y - 0.02, T.z, 330);
}

await __sheet(`hq_close_${HERO}${ARGS.name ? '_' + ARGS.name : ''}`, 4);
return { errs: __errs.slice(0, 3) };
