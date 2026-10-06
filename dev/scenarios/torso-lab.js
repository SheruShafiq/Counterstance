// The torso lab (2026-10-06, night; the user: "the butt and boobs on Vee are not quite right yet"): the design sheets' female figure from
// the side, behind at 3/4 and behind (the pair sheet's slender one, the female sheet's curvier one) over Vee's torso from the same sides,
// in clay (the surface itself) and as a silhouette, framed shoulders to mid-thigh. Her forms can be reshaped from here: --arg form takes
// VEE_FORM's fields as JSON (closeup.js's). dev/shots/torsolab[_name].png
//   node dev/tools/run.mjs dev/scenarios/torso-lab.js [--arg form='{"bust":{"d":0.07}}'] [--arg name=try1] [--arg refs=0]
const P = Player;
if (ARGS.form) { const o = JSON.parse(ARGS.form); for (const k in o) if (VEE_FORM[k] && !Array.isArray(o[k])) Object.assign(VEE_FORM[k], o[k]); else VEE_FORM[k] = o[k]; }
SKIN_CACHE.clear(); Variant.rebuild('vee');
Game.state !== 'title' && Game.toTitle && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero('vee'); Viewer.setMotion('turn'); __run(0.6);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2a2622'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const sv = {}; const card = (on, bg) => { if (on) { sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); sv.f = World.fogDensity; World.fogDensity = 0; sv.b = R.bloom; sv.b.enabled = false; R.bloom = { enabled: true }; R.bg.set(bg); } else { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.scene.overrideMaterial = null; R.bloom = sv.b; R.bloom.enabled = true; } };
// the references, shoulders to mid-thigh, each fitted into a cell
const REFS = [['pair sheet: side', 'ai-pair-turnaround.jpg', [585, 1240, 735, 1580]], ['pair: back 3/4', 'ai-pair-turnaround.jpg', [770, 1240, 985, 1580]], ['pair: back', 'ai-pair-turnaround.jpg', [1035, 1240, 1250, 1580]], ['female sheet: side', 'ai-female-sheet.webp', [645, 175, 795, 480]], ['female sheet: back 3/4', 'ai-female-sheet.webp', [870, 165, 1075, 480]]];
const cells = [];
if (ARGS.refs !== 0) for (const [label, file, [x0, y0, x1, y1]] of REFS) {
  const img = new Image(); img.src = '/dev/refs/alienx/' + file; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, 300, 300);
  const w = x1 - x0, h = y1 - y0, k = Math.min(300 / w, 280 / h); g.drawImage(img, x0, y0, w, h, (300 - w * k) / 2, 20 + (280 - h * k) / 2, w * k, h * k);
  g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(label, 6, 14); cells.push(c);
}
const J = P.J, T = new THREE.Vector3(P.x, (J.neck.y + J.hip.y) / 2 - 0.08, P.z), c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix();
// (the hair hidden: it falls over her back)
const f = P.fig, hid = []; const hideHair = () => { for (const m of [f.hairM, f.clumpM, f.tieM]) if (m) { m.visible = false; } for (const r of f.ropes || []) if (r.hair) r.ra.mesh.visible = false; };
for (const [look, bg] of [['clay', '#3a3c42'], ['sil', '#e8e8e8']]) {
  card(true, bg);
  for (const [nm, a] of [['side', Math.PI / 2], ['back 3/4', 2.4], ['back', Math.PI], ['3/4', 0.75], ['side L', -Math.PI / 2]]) {
    const yaw = P.yaw + a, d = 1.75; c.position.set(T.x + Math.sin(yaw) * d, T.y + 0.02, T.z + Math.cos(yaw) * d); c.lookAt(T); c.updateMatrixWorld();
    R.scene.overrideMaterial = look === 'clay' ? CLAY : BLACK; Game.draw(0); hideHair(); R.scene.overrideMaterial = look === 'clay' ? CLAY : BLACK; Game.draw(0);
    window.__cells = []; __cell(`vee ${look} ${nm}`, T.x, T.y, T.z, R.h); cells.push(window.__cells[0]);
  }
  card(false);
}
c.fov = fov0; c.updateProjectionMatrix();
window.__cells = cells; await __sheet('torsolab' + (ARGS.name ? '_' + ARGS.name : ''), 5);
Viewer.close();
return { cells: cells.length, form: VEE_FORM };
