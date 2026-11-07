// The prologue's grown people in a line, in clay from the front and from 3/4 (CS-030, FB-1214, 2026-11-04: "The characters around also look
// extremely generic"): both families (mother, father, grandfather, grandmother) and the priest, as prologue.js Extra makes them, each
// labelled with what the cast made them (build, height, top, hair).
//   node dev/tools/run.mjs dev/scenarios/folk-sheet.js --size 1600x600   → dev/shots/folk_sheet.png
return (async () => {
const who = String(ARGS.who || 'clyde.mom,clyde.dad,clyde.granpa,clyde.granma,vee.mom,vee.dad,vee.granpa,vee.granma,priest').split(','), out = [];
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); for (const [p, c] of [[0, '#f4ece2'], [0.45, '#b9aea4'], [0.85, '#5d5650'], [1, '#2a2622']]) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), size = R.renderer.getSize(new THREE.Vector2());
for (const [view, a] of [['front', 0], ['3/4', Math.PI / 4]]) {
  const cs = new THREE.Scene(); cs.background = new THREE.Color('#33373e'); const xs = [], cam = new THREE.PerspectiveCamera(18, 1600 / 520, 0.1, 100), D = 15; cam.position.set(Math.sin(a) * D, 1.0, Math.cos(a) * D); cam.lookAt(0, 0.9, 0); cam.updateMatrixWorld();
  R.camera.position.copy(cam.position); R.camera.quaternion.copy(cam.quaternion); R.camera.updateMatrixWorld(); // (the cast's far tier measures from the game's camera)
  who.forEach((w, i) => { const x = new Extra(w, { x: (i - (who.length - 1) / 2) * 0.9, y: 0, z: 0, yaw: 0 }); for (let k = 0; k < 20; k++) x.update(1 / 30); cs.add(x.fig.group); xs.push(x);
    x.fig.group.traverse((o) => { if (o.isMesh) { o.userData.m0 = o.material; o.material = o.isSkinnedMesh ? clay : new THREE.MeshMatcapMaterial({ matcap: clay.matcap }); } });
    if (view === 'front') out.push({ who: w, build: x.folk ? x.folk.build : w, cm: Math.round((x.fig.height || 1.75) * x.scale * 100), top: x.folk && x.folk.top, hair: x.folk && x.folk.hair, age: x.folk && x.folk.age }); });
  for (const x of xs) x.fig.group.visible = true;
  R.renderer.setSize(1600, 520, false); R.renderer.render(cs, cam); const c = document.createElement('canvas'); c.width = 1600; c.height = 520; const g = c.getContext('2d'); g.drawImage(R.renderer.domElement, 0, 0);
  g.fillStyle = '#fff'; g.font = '13px monospace'; who.forEach((w, i) => g.fillText(w, 800 + (i - (who.length - 1) / 2) * 0.9 * 1600 / (2 * D * Math.tan(9 * Math.PI / 180) * 1600 / 520) - 40, 505)); g.fillText(view, 10, 20); __cells.push(c);
  for (const x of xs) x.dispose();
}
R.renderer.setSize(size.x, size.y, false); { const S = document.createElement('canvas'); S.width = 1600; S.height = 520 * __cells.length; __cells.forEach((c, i) => S.getContext('2d').drawImage(c, 0, i * 520)); __cells.length = 0; await fetch('/shot?name=' + (ARGS.name || 'folk_sheet'), { method: 'POST', body: S.toDataURL('image/png') }); } // (wide cells: __sheet's are 300 px squares)
return out;
})();
