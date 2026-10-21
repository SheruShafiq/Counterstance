// The hair lab's sheet (CS-208, FB-1020, 2026-10-21: "their hairstyles don't look as cool and stylish anymore with their newly imrpvoed faces"):
// a row per cut, today's first: hq-close's four views at 0.7 m (front, front 3/4, profile, back 3/4; framed 4 cm higher and a little wider, so a tall cut stays in), two in clay, then the play camera at a sprint and
// three frames of the sprint from the side, 0.1 s apart. The cuts are dev/hair-lab.js's, swapped onto the live figure; the game is untouched.
//   node dev/tools/run.mjs dev/scenarios/hair-lab.js --arg hero=vee [--arg only=whip] [--arg clay4=1: clay from five sides] [--arg still=1: no sprint]   → dev/shots/hairlab_vee.png
await import('/dev/hair-lab.js?h=' + Date.now());
const P = Player, HERO = ARGS.hero || 'vee', DIST = 0.7, c = R.camera, T = new THREE.Vector3(), out = {};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];
const eyes0 = Variant.get('eyes'); Variant.set('eyes', 'B');
P.setHero(HERO, true); __run(0.3);
const f = P.fig;
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2a2622'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), CLAYH = new THREE.MeshMatcapMaterial({ matcap: CLAY.matcap, color: 0xd07a4a, side: THREE.DoubleSide });
// (clay with the hair tinted, so where it ends on the skull shows: in one clay the cap and the skin are one surface)
const clay = (on) => { if (!on) { for (const [m, mat] of clay.kept) m.material = mat; clay.kept = []; return; } clay.kept = []; const hair = new Set([f.hairM, f.clumpM, f.tieM, ...(f._beads || []), ...f.ropes.filter((r) => r.hair).map((r) => r.ra.mesh)]); R.scene.traverse((m) => { if (m.isMesh && m.visible) { clay.kept.push([m, m.material]); m.material = hair.has(m) ? CLAYH : CLAY; } }); };
// (the hair's own share of the figure's update, timed: the whole update, the cut swapped in; compared between cuts on the same run)
const up0 = f.update.bind(f); let ut = 0, un = 0; f.update = function (...a) { const t0 = performance.now(); const r = up0(...a); ut += performance.now() - t0; un++; return r; };
for (const key of HairLab.keys(HERO).filter((k) => !ARGS.only || k === 'today' || String(ARGS.only).split(',').includes(k))) {
  hold('KeyW', false); __run(0.2); const cost = HairLab.apply(f, HERO, key);
  place(-95, 7, 0); __run(1.2); Cam.yaw = P.yaw + 0.5; __run(0.4);
  for (const [vn, a, upv] of [['front', 0, 0.05], ['3/4', 0.7, 0.1], ['profile', Math.PI / 2, 0], ['back 3/4', 2.3, 0.1]]) {
    f.headM.getWorldPosition(T); const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * DIST, T.y + 0.06 + upv, T.z + Math.cos(yaw) * DIST); c.lookAt(T.x, T.y + 0.02, T.z); c.updateMatrixWorld(); Game.draw(0);
    __cell(`${key} · ${vn}`, T.x, T.y + 0.02, T.z, 360);
  }
  // (and in clay, the surface itself, which the dark hides: HQ's gate, "clay and silhouette", 2026-10-18)
  for (const [vn, a] of ARGS.clay4 ? [['clay front', 0], ['clay 3/4', 0.7], ['clay profile', Math.PI / 2], ['clay back 3/4', 2.3], ['clay back', Math.PI]] : [['clay 3/4', 0.7], ['clay profile', Math.PI / 2]]) {
    f.headM.getWorldPosition(T); const yaw = P.yaw + a; c.position.set(T.x + Math.sin(yaw) * DIST, T.y + 0.12, T.z + Math.cos(yaw) * DIST); c.lookAt(T.x, T.y + 0.02, T.z); c.updateMatrixWorld(); Game.draw(0);
    clay(true); R.renderer.setRenderTarget(null); R.renderer.render(R.scene, c); clay(false); // (the figure's update has run in draw: the plain render only swaps what it is drawn with)
    __cell(`${key} · ${vn}`, T.x, T.y + 0.02, T.z, 360);
  }
  if (ARGS.still) { out[key] = cost; continue; }
  Cam.yaw = P.yaw + Math.PI; __run(0.2); hold('KeyW', true); __run(0.9); tap('ShiftLeft'); ut = un = 0; __run(1.0);
  Game.draw(0); { const H = P.J.head; __cell(`${key} · sprint, play cam`, H.x, H.y - 0.15, H.z, 150); }
  for (let i = 0; i < 3; i++) { __run(0.1); const H = P.J.head, a = P.yaw - Math.PI / 2; c.position.set(H.x + Math.sin(a) * 1.5, H.y + 0.02, H.z + Math.cos(a) * 1.5); c.lookAt(H.x - Math.sin(P.yaw) * 0.15, H.y - 0.02, H.z - Math.cos(P.yaw) * 0.15); c.updateMatrixWorld(); Game.draw(0); __cell(`${key} · sprint ${i + 1}`, H.x - Math.sin(P.yaw) * 0.15, H.y - 0.02, H.z - Math.cos(P.yaw) * 0.15, 330); }
  out[key] = { ...cost, updateMs: +(ut / Math.max(1, un)).toFixed(3) };
  hold('KeyW', false);
}
Variant.set('eyes', eyes0);
await __sheet(`hairlab_${HERO}${ARGS.name ? '_' + ARGS.name : ''}`, ARGS.still ? (ARGS.clay4 ? 9 : 6) : (ARGS.clay4 ? 13 : 10));
return { out, errs: __errs.slice(0, 3) };
