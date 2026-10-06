// The jaw lab (2026-10-06, night; the user: "The jaw needs imrpvoement on both characters"): both heroes' heads in clay (the surface
// itself, no game light) from the front, 3/4, the side, below and behind at 3/4, and the side in the game's look, under a row of the
// references' heads. The faces can be reshaped from here without touching the game: --arg cface / --arg vface take squareJaw's rows as
// JSON ([t, side, front, back, ex, tilt]), --arg clong / --arg vlong the lower face's drop. dev/shots/jawlab[_name].png
//   node dev/tools/run.mjs dev/scenarios/jaw-lab.js [--arg vface='[[0.15,...],...]'] [--arg name=try2]
const P = Player, out = {};
if (ARGS.cface) CLYDE_BODIES.S.face = JSON.parse(ARGS.cface);
if (ARGS.clong !== undefined) CLYDE_BODIES.S.long = +ARGS.clong;
if (ARGS.vface) { const f = JSON.parse(ARGS.vface); VEE_FACE.length = 0; VEE_FACE.push(...f); }
if (ARGS.vlong !== undefined) VEE_HEAD.long = +ARGS.vlong;
if (ARGS.vseat !== undefined) VEE_HEAD.seat = +ARGS.vseat; // --arg vseat=-0.026 (her head down its point)
if (ARGS.vneck) { const [k, fl, sh, top, th] = String(ARGS.vneck).split(',').map(Number); VEE_HEAD.neck = k; VEE_HEAD.flare = [fl, sh]; VEE_HEAD.top = top || 0; if (th) VEE_HEAD.throat = th; } // --arg vneck=girth,flare,share,top,throat
applyClydeBody(clydeBodyKey()); SKIN_CACHE.clear(); Variant.rebuild('vee'); Variant.rebuild('clyde'); // (the figures made at boot keep their heads: made again)
Game.state !== 'title' && Game.toTitle && Game.toTitle(); __run(0.2);
Viewer.open('title');
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2a2622'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const sv = {}; const card = (on) => { if (on) { sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); sv.f = World.fogDensity; World.fogDensity = 0; sv.b = R.bloom; sv.b.enabled = false; R.bloom = { enabled: true }; R.bg.set('#3a3c42'); } else { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.scene.overrideMaterial = null; R.bloom = sv.b; R.bloom.enabled = true; } };
// the references' heads, each fitted into a cell
const REFS = [['male sheet: heads', 'ai-male-sheet.webp', [20, 775, 610, 1080]], ['Alien X, the show', 'show-x-head-shoulders.webp', [330, 40, 790, 820]], ['female sheet: heads', 'ai-female-sheet.webp', [20, 765, 610, 1080]], ['female, AI bust', 'ai-female-bust.png', [70, 0, 380, 470]], ['pair sheet: her side', 'ai-pair-turnaround.jpg', [560, 1020, 760, 1290]]];
const cells = [];
for (const [label, file, [x0, y0, x1, y1]] of REFS) {
  const img = new Image(); img.src = '/dev/refs/alienx/' + file; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, 300, 300);
  const w = x1 - x0, h = y1 - y0, k = Math.min(300 / w, 280 / h); g.drawImage(img, x0, y0, w, h, (300 - w * k) / 2, 20 + (280 - h * k) / 2, w * k, h * k);
  g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(label, 6, 14); cells.push(c);
}
const shoot = (hero, look) => {
  Viewer.hero(hero); Viewer.setMotion('turn'); __run(0.5);
  const J = P.J, T = new THREE.Vector3(P.x, J.head.y - 0.03, P.z), c = R.camera, fov0 = c.fov; c.fov = 26; c.updateProjectionMatrix();
  const views = look === 'clay' ? [['front', 0, 0.04], ['3/4', 0.75, 0.04], ['side', Math.PI / 2, 0.02], ['below 3/4', 0.6, -0.5], ['back 3/4', 2.3, 0.05]] : [['front', 0, 0.04], ['3/4', 0.75, 0.04], ['side', Math.PI / 2, 0.02], ['side L', -Math.PI / 2, 0.02], ['back 3/4', 2.3, 0.05]];
  if (look === 'clay') card(true);
  for (const [nm, a, p] of views) {
    const yaw = P.yaw + a, d = 0.95; c.position.set(T.x + Math.sin(yaw) * Math.cos(p) * d, T.y + Math.sin(p) * d, T.z + Math.cos(yaw) * Math.cos(p) * d); c.lookAt(T); c.updateMatrixWorld();
    if (look === 'clay') R.scene.overrideMaterial = CLAY; Game.draw(0); if (look === 'clay') R.scene.overrideMaterial = CLAY;
    window.__cells = []; __cell(`${hero} ${look} ${nm}`, T.x, T.y, T.z, R.h); cells.push(window.__cells[0]);
  }
  if (look === 'clay') card(false); c.fov = fov0; c.updateProjectionMatrix();
};
const only = ARGS.only ? String(ARGS.only) : null; // (--arg only=vee: one hero; --arg game=0: clay alone, quicker to iterate)
for (const h of ['clyde', 'vee']) if (!only || only === h) shoot(h, 'clay');
if (ARGS.game !== 0) for (const h of ['clyde', 'vee']) if (!only || only === h) shoot(h, 'game');
if (ARGS.refs === 0) cells.splice(0, REFS.length);
window.__cells = cells; await __sheet('jawlab' + (ARGS.name ? '_' + ARGS.name : ''), 5);
Viewer.close();
return { cells: cells.length };
