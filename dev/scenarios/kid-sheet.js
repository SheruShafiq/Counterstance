// The prologue's children in clay, three views each, with their proportions measured (CS-030, FB-1214, 2026-11-04: "Babies still look like
// sized down versions of our characters....which baby has hair this long"): each hero at each age (prologue.js Kid), standing still, and
// the numbers a sheet would give: the height, the head's share of it (crown to chin over the whole), the legs' share (hip to floor), how
// far the hands hang (fingertips against the crotch), what hair is showing.
//   node dev/tools/run.mjs dev/scenarios/kid-sheet.js --arg ages=baby,toddler,child   → dev/shots/kid_sheet.png
return (async () => {
const ages = String(ARGS.ages || 'baby,toddler,child').split(','), heroes = String(ARGS.heroes || 'vee,clyde').split(','), out = [];
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); for (const [p, c] of [[0, '#f4ece2'], [0.45, '#b9aea4'], [0.85, '#5d5650'], [1, '#2a2622']]) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), cs = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.01, 100), size = R.renderer.getSize(new THREE.Vector2());
cs.background = new THREE.Color('#33373e'); cs.overrideMaterial = clay; Kid.cull = false;
const box = new THREE.Box3(), hb = new THREE.Box3();
for (const age of ages) for (const hero of heroes) {
  const k = new Kid(hero, age, { x: 0, y: 0, z: 0 }); for (let i = 0; i < 30; i++) k.update(1 / 30);
  const g = k.fig.group; cs.add(g); g.updateMatrixWorld(true); box.makeEmpty(); hb.makeEmpty(); const hair = [];
  g.traverse((o) => { if (!o.isMesh || !o.visible) return; let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (!v) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (!b.isEmpty()) box.union(b); });
  const H = box.max.y - box.min.y, f = k.fig, hm = f.headM; if (hm) { hm.geometry.computeBoundingBox(); hb.copy(hm.geometry.boundingBox).applyMatrix4(hm.matrixWorld); }
  for (const [n, m] of [['cap', f.hairM], ['clumps', f.clumpM]]) if (m && m.visible) hair.push(n); if (f.ropes) { const s = f.ropes.filter((r) => r.hair && r.tube.mesh.visible).length; if (s) hair.push(`${s} strands`); }
  const J = k.J, crotch = (J.hpR.y + J.hpL.y) / 2, hand = Math.min(J.haR.y, J.haL.y);
  const m = { hero, age, height_cm: Math.round(H * 100), head: +((hb.max.y - hb.min.y) / H).toFixed(3), headsTall: +(H / (hb.max.y - hb.min.y)).toFixed(2), legs: +((crotch - box.min.y) / H).toFixed(2), handBelowCrotch_cm: Math.round((crotch - hand) * 100), hair: hair.join(', ') || 'none' };
  out.push(m); const T = new V3(0, box.min.y + H * 0.5, 0), D = H * 3.4;
  for (const [nm, a] of [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2]]) { cam.position.set(Math.sin(a) * D, T.y, Math.cos(a) * D); cam.lookAt(T); cam.updateMatrixWorld(); R.renderer.setSize(360, 360, false); R.renderer.render(cs, cam);
    const c = document.createElement('canvas'); c.width = c.height = 260; const gg = c.getContext('2d'); gg.drawImage(R.renderer.domElement, 0, 0, 260, 260); gg.fillStyle = '#fff'; gg.font = '12px monospace'; gg.fillText(`${hero} ${age} ${nm}`, 6, 16); if (nm === 'front') gg.fillText(`${m.height_cm} cm · ${m.headsTall} heads · legs ${m.legs}`, 6, 32); __cells.push(c); }
  cs.remove(g); k.dispose();
}
R.renderer.setSize(size.x, size.y, false); await __sheet(ARGS.name || 'kid_sheet', 6);
return out;
})();
