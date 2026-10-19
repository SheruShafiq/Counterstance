// CS-208, 2026-10-19: sheet eyes on the face at near/far distances, then an actual AI hit with ordinary rules.
// node dev/tools/run.mjs dev/scenarios/head-expressions.js
const P = Player, out = {}; Game.startPlayground(9); __run(0.4); window.__cells = [];
Variant.set('eyes', 'B'); const T = new THREE.Vector3(), Q = new THREE.Quaternion(), D = new THREE.Vector3();
const shot = (label, dist = 0.7) => { P.fig.headM.getWorldPosition(T); P.fig.headM.getWorldQuaternion(Q); D.set(0.5, 0.07, 1).normalize().applyQuaternion(Q); R.camera.position.copy(T).addScaledVector(D, dist); R.camera.lookAt(T); R.camera.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, dist > 1 ? 650 : 330); };
for (const hero of ['vee', 'clyde']) {
  for (const e of Enemies.list) e.alive = false; Enemies.list.length = 0;
  Variant.set(hero === 'vee' ? 'veeHead' : 'clydeHead', 'S'); P.setHero(hero, true); place(-95, 7, 0); __run(0.5);
  const tris = P.fig.eyes.mm.map((m) => m.geometry.index.count / 3);
  for (const ex of ['calm', 'focus', 'rage', 'shock']) { window.__eyeForce = ex; __run(0.4); shot(hero + ': ' + ex); }
  window.__eyeForce = null; shot(hero + ': 2 m', 2);
  const e = Enemies.spawn('ronin', P.x, P.z + 1.8, { spawn: 'none' }); const hp = P.hp; let got = false;
  for (let i = 0; i < 600; i++) { __run(1 / 60); if (P.state === 'hurt') { got = true; shot(hero + ': actual hit'); break; } }
  if (!got) shot(hero + ': no hit'); out[hero] = { eyeTriangles: tris, receivedHit: got, damage: hp - P.hp };
}
window.__eyeForce = null; await __sheet('head_expressions', 6); return { ...out, errors: __errs };
