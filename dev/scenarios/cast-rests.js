// The town-life lane's two rests on the cast (2026-11-05): CAST_KERB (sitting on a 0.2 m kerb) and CAST_TALK (a hand out at the chest), on
// three townsfolk each beside a 0.2 m box for the kerb, lit and in clay, front and side. node dev/tools/run.mjs dev/scenarios/cast-rests.js
const P = Player, out = [];
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); if (P.fig) P.fig.setVisible(false);
const x0 = P.x, z0 = P.z + 6, g0 = World.groundAt(x0, z0), L = [];
const kerb = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 0.5), new THREE.MeshBasicMaterial({ color: '#4a4844' })); kerb.position.set(x0 + 1.2, g0 + 0.1, z0 - 0.15); R.scene.add(kerb);
[[11, 'CAST_KERB'], [40, 'CAST_KERB'], [5, 'CAST_KERB'], [12, 'CAST_TALK'], [21, 'CAST_TALK'], [3, 'CAST_TALK']].forEach(([seed, pose], i) => { const q = Cast.person('townsfolk', x0 + 2.6 - i * 1.0, z0, Math.PI, { seed }); q.pz = pose; L.push(q); });
const draw = () => { for (const q of L) { copyPose(A[q.pz], q.anim.pose); if (q.fig.persona) castPersonaOn(q.anim.pose, q, q.fig.persona); solveRig(q, q.J); q.fig.update(q.J, q); } };
for (let i = 0; i < 20; i++) { __run(1 / 60); draw(); }
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.55, '#a8a49e'); gr.addColorStop(1, '#2e2c2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) { Cam.update(1 / 60, null); draw(); } Game.draw(1 / 60); await __shot(`cast_rests_${n}`); Cam.cine = null; Game.state = prev; out.push(n); };
return (async () => {
  R.bloom.enabled = false; R.scene.overrideMaterial = CLAY; await shot('clay_front', new V3(x0, 1.4, z0 - 4.5), new V3(x0, 0.7, z0)); await shot('clay_side', new V3(x0 + 6, 1.1, z0 + 0.2), new V3(x0 + 1.5, 0.6, z0));
  R.scene.overrideMaterial = null; R.bloom.enabled = true; await shot('lit_front', new V3(x0, 1.6, z0 - 5), new V3(x0, 0.7, z0));
  const hips = L.map((q) => +(q.J.hip.y - g0).toFixed(2)), feet = L.map((q) => +(Math.min(q.J.ftR.y, q.J.ftL.y) - g0).toFixed(2));
  await Promise.all(window.__shots || []); return { hips, feet, out, errs: __errs.slice(0, 5) };
})();
