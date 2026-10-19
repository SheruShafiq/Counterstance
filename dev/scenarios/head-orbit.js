// CS-208: the complete head in its own frame, close enough to judge the hairline, eyes and chin; fixed expression/gaze, both sides.
// node dev/tools/run.mjs dev/scenarios/head-orbit.js --arg hero=clyde [--arg bare=1] [--arg dist=0.7]
const hero = ARGS.hero || 'clyde', row = hero === 'vee' ? 'veeHead' : 'clydeHead', P = Player;
Game.startPlayground(9); __run(0.3); for (const e of Enemies.list) e.alive = false; Enemies.list.length = 0;
Variant.set(row, 'S'); Variant.set('eyes', 'B'); P.setHero(hero, true); place(-95, 7, 0); window.__eyeForce = ARGS.expr || 'calm'; __run(0.8);
const f = P.fig, E = f.eyes; E.bl = 100; E.bk = 0; E.gz.fill(0); E.gzT.fill(0); E.glance = 100; __run(0.1); window.__cells = [];
const T = new THREE.Vector3(), Q = new THREE.Quaternion(), D = new THREE.Vector3(), U = new THREE.Vector3(), c = R.camera, dist = +(ARGS.dist || 0.7), originalRender = P.render;
const hide = [f.hairM, f.clumpM, f.tieM, ...(f.ropes || []).filter((r) => r.hair).map((r) => r.ra.mesh)].filter(Boolean);
if (ARGS.bare) P.render = function () { originalRender.call(this); for (const m of hide) m.visible = false; };
const views = [['front', 0, 0], ['left 3/4', 0.65, 0], ['left side', Math.PI / 2, 0], ['left back', 2.35, 0], ['back', Math.PI, 0], ['right back', -2.35, 0], ['right side', -Math.PI / 2, 0], ['right 3/4', -0.65, 0], ['high front', 0, 0.6], ['low front', 0, -0.45], ['high 3/4', 0.65, 0.5], ['low 3/4', -0.65, -0.35]];
for (const [name, a, up] of views) {
  f.headM.getWorldPosition(T); f.headM.getWorldQuaternion(Q); D.set(Math.sin(a), up, Math.cos(a)).normalize().applyQuaternion(Q); U.set(0, 1, 0).applyQuaternion(Q); c.position.copy(T).addScaledVector(D, dist); c.up.copy(U); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`${hero}: ${name}`, T.x, T.y, T.z, 400);
}
P.render = originalRender; c.up.set(0, 1, 0); window.__eyeForce = null; await __sheet(`head_orbit_${hero}${ARGS.bare ? '_bare' : ''}`, 4); return {errors: __errs};
