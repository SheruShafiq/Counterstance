// The heads as the game shows them at 2 m (2026-10-18, HQ: "shots at 2 m from the game's own camera, every view (front, 3/4, profile, back),
// with the eyes, hair on and hair off, horns on and off, beside the far play shot"): the game's own look and light, the eyes on (Try options →
// Eyes, the films'), one row per combination, the camera 2 m off the head at head height; the last cell the play camera's own distance.
//   node dev/tools/run.mjs dev/scenarios/head-2m.js --arg hero=vee [--arg head=S]   → dev/shots/head2m_vee_S.png
const P = Player, HERO = ARGS.hero || 'vee', HEAD = ARGS.head || 'S', HR = HERO === 'clyde' ? 'clydeHead' : 'veeHead', CR = HERO === 'clyde' ? 'clydeCrown' : 'veeCrown';
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];
const eyes0 = Variant.get('eyes'); Variant.set('eyes', 'B'); Variant.set(HR, HEAD);
const c = R.camera, T = new THREE.Vector3(), D = new THREE.Vector3();
for (const [crown, hair] of [['A', true], ['A', false], ['H', false]]) {
  Variant.set(CR, crown); P.setHero(HERO, true); place(-95, 7, 0); __run(1.2); Cam.yaw = P.yaw + 0.5; __run(0.4);
  const f = P.fig, hide = hair ? [] : [f.hairM, f.clumpM, f.tieM, ...(f.ropes || []).filter((r) => r.hair).map((r) => r.ra.mesh)].filter(Boolean);
  const o0 = P.render; P.render = function () { o0.call(this); for (const m of hide) m.visible = false; }; __run(0.05);
  const nm = crown === 'H' ? 'horns' : hair ? 'hair' : 'no hair';
  // (the front 3/4 from a little above, the face toward the camera: the angle the user judges a face from, HQ 2026-10-18)
  for (const [vn, a, up] of [['front', 0, 0], ['3/4', 0.75, 0], ['front 3/4, above', 0.6, 0.6], ['profile', Math.PI / 2, 0], ['back', Math.PI, 0]]) {
    f.headM.getWorldPosition(T); const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * 2, T.y + 0.05 + up, T.z + Math.cos(yaw) * 2); c.lookAt(T.x, T.y - 0.05, T.z); c.updateMatrixWorld(); Game.draw(0);
    __cell(`${nm} · ${vn} · 2 m`, T.x, T.y - 0.03, T.z, 150);
  }
  Cam.yaw = P.yaw + 0.5; __run(0.1); Game.draw(0); { const H = P.J.head; __cell(`${nm} · play camera`, H.x, H.y - 0.4, H.z, 420); }
  P.render = o0;
}
Variant.set(CR, 'A'); Variant.set(HR, 'A'); Variant.set('eyes', eyes0);
await __sheet(`head2m_${HERO}_${HEAD}`, 6);
return { errs: __errs.slice(0, 3) };
