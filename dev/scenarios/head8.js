// A hero's head in the user's detail sheets' eight views (2026-10-18, HQ: "clay renders of the game's head in the sheets' own eight views
// ... each beside the sheet's panel at the same scale"; the sheets: dev/refs/bodies/2026-10-18_user_*_head_and_upper_body_detail.webp, the
// head turnaround): front, left side, back, right side, 3/4 front, 3/4 back, top (the face toward the bottom), bottom (the chin toward the
// top); the hair and the clothes off, the suit's neck on. A row in clay, a row as a silhouette. The cameras in the head's own frame.
//   node dev/tools/run.mjs dev/scenarios/head8.js --arg hero=vee [--arg opt=S] [--arg dist=0.7] [--arg horns=1]   → dev/shots/head8_vee_S.png
const P = Player, HERO = ARGS.hero || 'vee', ROW = HERO === 'clyde' ? 'clydeHead' : 'veeHead', OPT = ARGS.opt || 'S', dist = +(ARGS.dist || 0.7);
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
const CROWN = HERO === 'clyde' ? 'clydeCrown' : 'veeCrown'; // (--arg horns=1: the horns on, Try options → the crown → Horns)
Viewer.open('title'); Viewer.hero(HERO); Viewer.setMotion('turn'); Variant.set(ROW, OPT); if (ARGS.horns) Variant.set(CROWN, 'H'); __run(0.6);
const fg = P.fig, hide = [fg.hairM, fg.clumpM, fg.tieM, ARGS.horns ? null : fg.hornM, fg.shadow, ...(fg.ropes || []).map((r) => r.ra.mesh)].filter(Boolean);
fg.dress.traverse((o) => { if (o.isMesh && o !== (fg.skin && fg.skin.mesh) && o !== fg.headM && o.parent !== fg.headM && o !== fg.neck.mesh && !(ARGS.horns && o === fg.hornM)) hide.push(o); });
let bodyOff = false; const o0 = P.render; P.render = function () { o0.call(this); for (const m of hide) m.visible = false; if (fg.skin) fg.skin.mesh.visible = !bodyOff; }; // (the body off from above and below, and in the silhouettes: the head's own outline)
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(1, '#3a3532'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const w0 = R.world, bg0 = R.bg.clone(), f0 = World.fogDensity, b0 = R.bloom; w0.visible = false; R.world = new THREE.Object3D(); World.fogDensity = 0; b0.enabled = false; R.bloom = { enabled: true };
const c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix(); window.__cells = []; const size = Math.round(R.h * 0.9), T = new THREE.Vector3(), HQ = new THREE.Quaternion(), D = new THREE.Vector3(), U = new THREE.Vector3();
fg.headM.getWorldPosition(T); T.y -= 0.02; const box = [];
// [name, the camera's direction in the head's frame, the image's up in the head's frame]
const V = [['front', [0, 0.03, 1], [0, 1, 0]], ['left side', [1, 0.03, 0], [0, 1, 0]], ['back', [0, 0.03, -1], [0, 1, 0]], ['right side', [-1, 0.03, 0], [0, 1, 0]],
  ['3/4 front', [0.7, 0.05, 0.7], [0, 1, 0]], ['3/4 back', [0.7, 0.05, -0.7], [0, 1, 0]], ['top', [0, 1, 0.001], [0, 0, -1]], ['bottom', [0, -1, 0.001], [0, 0, 1]]];
for (const look of ['clay', 'sil']) { R.bg.set(look === 'sil' ? '#ffffff' : '#e6e6e6'); for (const [nm, d, u] of V) {
  fg.headM.getWorldQuaternion(HQ); D.set(...d).normalize().applyQuaternion(HQ); U.set(...u).applyQuaternion(HQ); c.position.copy(T).addScaledVector(D, dist); c.up.copy(U); c.lookAt(T); c.updateMatrixWorld();
  bodyOff = look === 'sil' || nm === 'top' || nm === 'bottom'; // (from above and below the body blocks the head: the head alone there, as the sheets' panels show it)
  R.scene.overrideMaterial = look === 'sil' ? BLACK : CLAY; Game.draw(0); R.scene.overrideMaterial = look === 'sil' ? BLACK : CLAY; __cell(look === 'clay' ? nm : '', T.x, T.y, T.z, size);
  // (the head's own box in the cell's pixels, for laying the outline over the sheet's panel: dev/tools/head8-compare.py)
  if (look === 'sil') { const ct = R.toScreen(T.x, T.y, T.z), k2 = 300 / size, sc = document.getElementById('gl').width / R.w, g = fg.headM.geometry.attributes.position, Q = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < g.count; i++) { Q.fromBufferAttribute(g, i); fg.headM.localToWorld(Q); const q = R.toScreen(Q.x, Q.y, Q.z), px = 150 + (q[0] - ct[0]) * sc * k2, py = 150 + (q[1] - ct[1]) * sc * k2; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    box.push({ view: nm, top: y0, bottom: y1, left: x0, right: x1 }); }
} }
P.render = o0; R.scene.overrideMaterial = null; R.world = w0; w0.visible = true; R.bg.copy(bg0); World.fogDensity = f0; R.bloom = b0; b0.enabled = true; c.up.set(0, 1, 0); c.fov = fov0; c.updateProjectionMatrix(); Variant.set(ROW, 'A'); Variant.set(CROWN, 'A');
await __sheet(`head8_${HERO}_${OPT}${ARGS.horns ? '_horns' : ''}`, 8); Viewer.close();
return { views: box };
