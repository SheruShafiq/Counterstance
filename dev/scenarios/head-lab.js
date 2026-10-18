// The heads, today's beside the sheet's (Try options → Vee/Clyde → the head; 2026-10-18, the user's face sheets): the head centred, from the
// front, 3/4 and the side at its own height, in clay (the surface, no game light) and as a silhouette, one row per option; --arg sil=1 the
// silhouettes alone, big, to lay beside the sheet. The model viewer's turnaround pose, the weapon away.
//   node dev/tools/run.mjs dev/scenarios/head-lab.js --arg hero=vee   → dev/shots/headlab_vee.png   (--arg opts=A,S, --arg dist=0.62)
const P = Player, HERO = ARGS.hero || 'vee', ROW = HERO === 'clyde' ? 'clydeHead' : 'veeHead', OPTS = String(ARGS.opts || 'A,S').split(','), dist = +(ARGS.dist || 0.62);
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero(HERO); Viewer.setMotion('turn'); __run(0.6);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(1, '#3a3532'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const w0 = R.world, bg0 = R.bg.clone(), f0 = World.fogDensity, b0 = R.bloom; w0.visible = false; R.world = new THREE.Object3D(); World.fogDensity = 0; b0.enabled = false; R.bloom = { enabled: true };
const c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix(); window.__cells = []; const size = Math.round(R.h * 0.9), T = new THREE.Vector3(), out = {};
const views = [['front', 0], ['3/4', 0.78], ['side', Math.PI / 2]];
// (the cameras in the head's own frame, so 'front' is square to the face whatever the pose turns or tips the head; P.yaw alone caught some of the
// face's depth in the front view, the head being turned in the turnaround pose)
const HQ = new THREE.Quaternion(), HD = new THREE.Vector3(), HU = new THREE.Vector3(); const aim = (a) => { P.fig.headM.getWorldQuaternion(HQ); HD.set(Math.sin(a), 0.03, Math.cos(a)).applyQuaternion(HQ); HU.set(0, 1, 0).applyQuaternion(HQ); c.position.copy(T).addScaledVector(HD, dist); c.up.copy(HU); c.lookAt(T); c.updateMatrixWorld(); };
// (--arg sil=1: bald, black on white, with each view's crown, chin and the head's left and right edges in the cell's pixels, so a script can
// lay the outline over the sheet at the same height: dev/tools/head-overlay.py)
if (ARGS.sil) { const k = ARGS.opts || 'S', fg = (Variant.set(ROW, k), __run(0.5), P.fig), hide = [fg.hairM, fg.clumpM, fg.tieM, ...(fg.ropes || []).filter((r) => r.hair).map((r) => r.ra.mesh)].filter(Boolean);
  // (--arg bare=1: the suit alone, the clothes hidden too, to lay beside a bare bust: Clyde's hood rises round his jaw)
  if (ARGS.bare || ARGS.alone) fg.dress.traverse((o) => { if (o.isMesh && o !== (fg.skin && fg.skin.mesh) && o !== fg.headM && o.parent !== fg.headM && o !== fg.neck.mesh) hide.push(o); });
  // (--arg alone=1: the head by itself, the body hidden: its shape against the sheet's, wherever the shoulders sit)
  if (ARGS.alone) { if (fg.skin) hide.push(fg.skin.mesh); hide.push(fg.neck.mesh); }
  if (fg.shadow) hide.push(fg.shadow); // (the shadow blob on the ground: from above it sat black behind the head)
  const o0 = P.render; P.render = function () { o0.call(this); for (const m of hide) m.visible = false; };
  fg.headM.getWorldPosition(T); T.y -= 0.035; R.bg.set('#ffffff'); const res = [], V = new THREE.Vector3(), g = fg.headM.geometry.attributes.position;
  for (const [nm, a] of [['front', 0], ['3/4', -0.78], ['profile', -Math.PI / 2]]) {
    aim(a);
    R.scene.overrideMaterial = BLACK; Game.draw(0); R.scene.overrideMaterial = BLACK; __cell('', T.x, T.y, T.z, size);
    const ct = R.toScreen(T.x, T.y, T.z), k2 = 300 / size, gl = document.getElementById('gl'), sc = gl.width / R.w; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < g.count; i++) { V.fromBufferAttribute(g, i); fg.headM.localToWorld(V); const q = R.toScreen(V.x, V.y, V.z), px = 150 + (q[0] - ct[0]) * sc * k2, py = 150 + (q[1] - ct[1]) * sc * k2; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    res.push({ view: nm, crown: y0, chin: y1, left: x0, right: x1 });
  }
  // (from above, the face toward the bottom as the user's detail sheets draw their top views: the front of the ring, round or pointed)
  { P.fig.headM.getWorldQuaternion(HQ); HD.set(0, 1, 0).applyQuaternion(HQ); HU.set(0, 0, -1).applyQuaternion(HQ); c.position.copy(T).addScaledVector(HD, dist); c.up.copy(HU); c.lookAt(T); c.updateMatrixWorld();
    R.scene.overrideMaterial = BLACK; Game.draw(0); R.scene.overrideMaterial = BLACK; __cell('', T.x, T.y, T.z, size); res.push({ view: 'top' }); }
  P.render = o0; R.scene.overrideMaterial = null; R.world = w0; w0.visible = true; R.bg.copy(bg0); World.fogDensity = f0; R.bloom = b0; b0.enabled = true; c.up.set(0, 1, 0); c.fov = fov0; c.updateProjectionMatrix(); Variant.set(ROW, 'A');
  await __sheet(`headsil_${HERO}_${k}${ARGS.alone ? '_alone' : ARGS.bare ? '_bare' : ''}`, 4); Viewer.close(); return { views: res };
}
for (const k of OPTS) {
  Variant.set(ROW, k); __run(0.5); const f = P.fig; f.headM.getWorldPosition(T); T.y -= 0.035;
  const g = f.headM.geometry.attributes.position; let lo = 1e9, wl = 0; for (let i = 0; i < g.count; i++) lo = Math.min(lo, g.getY(i)); for (let i = 0; i < g.count; i++) if (g.getY(i) < lo * 0.6) wl = Math.max(wl, Math.abs(g.getX(i))); out[k] = { jawHalfWidthCm: +(wl * f.headS[0] * 100).toFixed(2), headS: f.headS };
  for (const look of ['clay', 'sil']) { R.bg.set(look === 'sil' ? '#e8e8e8' : '#3a3c42'); for (const [nm, a] of views) {
    aim(a);
    R.scene.overrideMaterial = look === 'sil' ? BLACK : CLAY; Game.draw(0); R.scene.overrideMaterial = look === 'sil' ? BLACK : CLAY; __cell(`${k === 'A' ? "today's" : 'the sheet'} · ${look} ${nm}`, T.x, T.y, T.z, size);
  } }
}
R.scene.overrideMaterial = null; R.world = w0; w0.visible = true; R.bg.copy(bg0); World.fogDensity = f0; R.bloom = b0; b0.enabled = true; c.up.set(0, 1, 0); c.fov = fov0; c.updateProjectionMatrix(); Variant.set(ROW, 'A');
await __sheet(`headlab_${HERO}${ARGS.name ? '_' + ARGS.name : ''}`, 6); Viewer.close();
return out;
