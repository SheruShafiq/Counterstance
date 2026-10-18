// The heads, today's beside the matched one (Try options → Vee/Clyde → the head, B; 2026-10-17, the user: "her face shape, also clyde's
// shape still look a bit unnatural"): the head centred, from the front, 3/4 and the side at its own height, in clay (the surface, no game
// light) and as a silhouette, one row per option. The model viewer's turnaround pose, the weapon away.
//   node dev/tools/run.mjs dev/scenarios/head-lab.js --arg hero=vee   → dev/shots/headlab_vee.png   (--arg opts=A,B, --arg dist=0.62)
const P = Player, HERO = ARGS.hero || 'vee', ROW = HERO === 'clyde' ? 'clydeHead' : 'veeHead', OPTS = String(ARGS.opts || 'A,B').split(','), dist = +(ARGS.dist || 0.62);
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero(HERO); Viewer.setMotion('turn'); __run(0.6);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(1, '#3a3532'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const w0 = R.world, bg0 = R.bg.clone(), f0 = World.fogDensity, b0 = R.bloom; w0.visible = false; R.world = new THREE.Object3D(); World.fogDensity = 0; b0.enabled = false; R.bloom = { enabled: true };
const c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix(); window.__cells = []; const size = Math.round(R.h * 0.9), T = new THREE.Vector3(), out = {};
const views = [['front', 0], ['3/4', 0.78], ['side', Math.PI / 2]];
for (const k of OPTS) {
  Variant.set(ROW, k); __run(0.5); const f = P.fig; f.headM.getWorldPosition(T); T.y -= 0.035;
  const g = f.headM.geometry.attributes.position; let lo = 1e9, wl = 0; for (let i = 0; i < g.count; i++) lo = Math.min(lo, g.getY(i)); for (let i = 0; i < g.count; i++) if (g.getY(i) < lo * 0.6) wl = Math.max(wl, Math.abs(g.getX(i))); out[k] = { jawHalfWidthCm: +(wl * f.headS[0] * 100).toFixed(2), headS: f.headS };
  for (const look of ['clay', 'sil']) { R.bg.set(look === 'sil' ? '#e8e8e8' : '#3a3c42'); for (const [nm, a] of views) {
    const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * dist, T.y + 0.02, T.z + Math.cos(yaw) * dist); c.lookAt(T); c.updateMatrixWorld();
    R.scene.overrideMaterial = look === 'sil' ? BLACK : CLAY; Game.draw(0); R.scene.overrideMaterial = look === 'sil' ? BLACK : CLAY; __cell(`${k === 'A' ? "today's" : 'matched'} · ${look} ${nm}`, T.x, T.y, T.z, size);
  } }
}
R.scene.overrideMaterial = null; R.world = w0; w0.visible = true; R.bg.copy(bg0); World.fogDensity = f0; R.bloom = b0; b0.enabled = true; c.fov = fov0; c.updateProjectionMatrix(); Variant.set(ROW, 'A');
await __sheet(`headlab_${HERO}${ARGS.name ? '_' + ARGS.name : ''}`, 6); Viewer.close();
return out;
