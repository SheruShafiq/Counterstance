// The head and the neck as one silhouette (CS-208, FB-994: "the head doesn't quite connect to the body quite right, maybe the neck doesn't
// match"): the hero in the model viewer's turnaround pose, hair and clothes off, the suit's skin on, black on white, from the left side and
// the front in the head's own frame, so the neck's front, back and width below the chin can be measured against the face sheets' profiles
// (dev/tools/neck-compare.py). Out: the cells (dev/shots/neck_sil_<hero>.png) and the head's box in each cell's pixels.
//   node dev/tools/run.mjs dev/scenarios/neck-sil.js --arg hero=vee   → dev/shots/neck_sil_vee.png
const P = Player, HERO = ARGS.hero || 'vee', dist = +(ARGS.dist || 0.7);
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero(HERO); Viewer.setMotion('turn'); __run(0.6);
const fg = P.fig, hide = [fg.hairM, fg.clumpM, fg.tieM, fg.shadow, ...(fg.ropes || []).map((r) => r.ra.mesh)].filter(Boolean);
fg.dress.traverse((o) => { if (o.isMesh && o !== (fg.skin && fg.skin.mesh) && o !== fg.headM && o.parent !== fg.headM && o !== fg.neck.mesh) hide.push(o); });
const o0 = P.render; P.render = function () { o0.call(this); for (const m of hide) m.visible = false; };
const BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const w0 = R.world, bg0 = R.bg.clone(), f0 = World.fogDensity, b0 = R.bloom; w0.visible = false; R.world = new THREE.Object3D(); World.fogDensity = 0; b0.enabled = false; R.bloom = { enabled: true }; R.bg.set('#ffffff');
const c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix(); window.__cells = []; const size = Math.round(R.h * 0.9), T = new THREE.Vector3(), HQ = new THREE.Quaternion(), D = new THREE.Vector3(), U = new THREE.Vector3();
fg.headM.getWorldPosition(T); T.y -= 0.02; const box = [];
for (const [nm, d, u] of [['left side', [1, 0.03, 0], [0, 1, 0]], ['front', [0, 0.03, 1], [0, 1, 0]]]) {
  fg.headM.getWorldQuaternion(HQ); D.set(...d).normalize().applyQuaternion(HQ); U.set(...u).applyQuaternion(HQ); c.position.copy(T).addScaledVector(D, dist); c.up.copy(U); c.lookAt(T); c.updateMatrixWorld();
  R.scene.overrideMaterial = BLACK; Game.draw(0); R.scene.overrideMaterial = BLACK; __cell('', T.x, T.y, T.z, size);
  const ct = R.toScreen(T.x, T.y, T.z), k2 = 300 / size, sc = document.getElementById('gl').width / R.w, g = fg.headM.geometry.attributes.position, Q = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < g.count; i++) { Q.fromBufferAttribute(g, i); fg.headM.localToWorld(Q); const q = R.toScreen(Q.x, Q.y, Q.z), px = 150 + (q[0] - ct[0]) * sc * k2, py = 150 + (q[1] - ct[1]) * sc * k2; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
  box.push({ view: nm, top: y0, bottom: y1, left: x0, right: x1 });
}
P.render = o0; R.scene.overrideMaterial = null; R.world = w0; w0.visible = true; R.bg.copy(bg0); World.fogDensity = f0; R.bloom = b0; b0.enabled = true; c.up.set(0, 1, 0); c.fov = fov0; c.updateProjectionMatrix();
await __sheet(`neck_sil_${HERO}`, 2); Viewer.close();
return { views: box };
