// Clyde whole, dressed (2026-10-06, night; after the user's eight references and "his straps on pants are great but maybe one too many, don't
// bother with pockets"): from the front, the 3/4, the side and behind, standing, then from the side and from behind at a run, in the
// game's look; and standing in clay (the surface alone: a crease, a dent or a box shows). The console option at --arg console.
// dev/shots/clydelook[_name].png
//   node dev/tools/run.mjs dev/scenarios/clyde-look.js [--arg console=deck] [--arg rows=game,clay] [--arg h=0.55 --arg d=2.6] [--arg name=x]
const P = Player, ROWS = String(ARGS.rows || 'game,clay').split(','), keep = Variant.get('clydeConsole');
if (ARGS.console) Variant.set('clydeConsole', String(ARGS.console));
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2a2622'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const c = R.camera, fov0 = c.fov; window.__cells = [];
const H = Math.max(0.3, +(ARGS.h || 0.92)), D = +(ARGS.d || 4.2); // (--arg h=0.55 --arg d=2.6: closer on the legs)
for (const rw of ROWS) { // (a row of looks at a time, the viewer opened afresh for each: its backdrop and light put back)
  Viewer.open('title'); Viewer.hero('clyde'); Viewer.setMotion('turn'); __run(0.8);
  const y0 = Viewer.y0, T = new THREE.Vector3(P.x, y0 + H, P.z), size = Math.round(R.h * 0.95); c.fov = 30; c.updateProjectionMatrix();
  if (rw === 'clay') { Viewer.setBack('sheet'); __run(0.05); R.scene.overrideMaterial = CLAY; }
  for (const [nm, a] of [['front', 0], ['3/4', 0.75], ['side', Math.PI / 2], ['back', Math.PI]]) { const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * D, T.y + 0.1, T.z + Math.cos(yaw) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`${rw} ${nm}`, T.x, T.y, T.z, size); }
  if (rw === 'game') { Viewer.setMotion('run'); __run(1.0); for (const [nm, a] of [['running, side', -Math.PI / 2], ['running, behind', Math.PI * 0.85]]) { const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * D, T.y + 0.1, T.z + Math.cos(yaw) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(nm, T.x, T.y, T.z, size); __run(0.13); } }
  R.scene.overrideMaterial = null; c.fov = fov0; c.updateProjectionMatrix(); Viewer.close(); __run(0.05);
}
Variant.set('clydeConsole', keep);
await __sheet('clydelook' + (ARGS.name ? '_' + ARGS.name : ''), ROWS.includes('game') ? 6 : 4);
return { errs: __errs.slice(0, 3) };
