// One body part, close, from every side (2026-10-06, night; the user: "keep reviewing, every angle as zoomed in as possible, be the judge,
// be critical"): eight views round it at a little above the part's height, plus from above and below, each three ways: clay (a matcap,
// no game light: the surface itself, so a crease, a dent or a box shows), the game's own look, and the silhouette. The hero stands in the
// model viewer's turnaround pose, the weapon put away.
//   node dev/tools/run.mjs dev/scenarios/closeup.js --arg hero=vee --arg part=bust      → dev/shots/close_vee_bust.png
//   part: jaw (the head and neck), neck (the neck into the shoulders), upper (the head to the waist), bust, glutes, hips (the pelvis all round), hair (the head and what hangs from it), torso, legs (the waist to the floor), arms (the forearms and hands), feet, full
//   --arg rows=clay,game,sil (which looks, in order)   --arg views=8 (or 4: front, side, back, other side)   --arg v=veeSword:voidEdge (options)
//   --arg isolate=1 excludes the viewer stand in clay (for ankle/sole inspection).
//   --arg dist=0.6 (override the framing)   --arg pose=idle|run (the viewer's motions; turnaround by default)   --arg name=suffix
const P = Player, HERO = ARGS.hero || 'vee', PART = ARGS.part || 'jaw', ROWS = String(ARGS.rows || 'clay,game,sil').split(','), NV = +(ARGS.views || 8);
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
// (--arg form='{"bust":{"d":0.08}}': Vee's VEE_FORM reshaped before she's made)
if (ARGS.form) { const o = JSON.parse(ARGS.form); for (const k in o) if (VEE_FORM[k] && !Array.isArray(o[k])) Object.assign(VEE_FORM[k], o[k]); else VEE_FORM[k] = o[k]; SKIN_CACHE.clear(); Variant.rebuild('vee'); }
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
Viewer.open('title'); Viewer.hero(HERO); Viewer.setMotion(ARGS.pose || 'turn'); __run(ARGS.pose ? 0.9 : 0.6);
const J = P.J, y0 = Viewer.y0, H = J.head.y, mid = (a, b, t) => a + (b - a) * t;
// the part: where to look (height above the feet, how far forward of the body's axis) and how far away
const AT = {
  jaw: [H - y0 - 0.05, 0.0, 0.5], neck: [J.neck.y - y0 + 0.02, 0.0, 0.62], head: [H - y0 - 0.02, 0, 0.62], bust: [mid(J.hip.y, J.neck.y, 0.66) - y0, 0.04, 0.72], glutes: [J.hip.y - y0 - 0.03, -0.05, 0.85],
  hips: [J.hip.y - y0, 0, 1.0], hair: [H - y0 - 0.12, -0.05, 1.05], torso: [mid(J.hip.y, J.neck.y, 0.5) - y0, 0, 1.35], feet: [0.06, 0.05, 0.75], legs: [(J.hip.y - y0) * 0.55, 0, 2.3], forearmL: [0, 0, 0.55], forearmR: [0, 0, 0.55], arms: [(J.elR.y + J.haR.y) / 2 - y0, 0, 1.15], full: [(H - y0 + 0.12) / 2, 0, 4.2], upper: [J.neck.y - y0 - 0.12, 0, 1.9],
}[PART] || [1, 0, 1];
// (--arg hide=clumps|cap|strands: one layer of her hair hidden, to see what the others do)
if (ARGS.hide) { const f = P.fig, h = String(ARGS.hide); const o = P.render; P.render = function () { o.call(this); if (h.includes('skin') && f.skin) f.skin.mesh.visible = false; if (h.includes('clumps') && f.clumpM) f.clumpM.visible = false; if (h.includes('cap') && f.hairM) f.hairM.visible = false; if (h.includes('strands')) for (const r of f.ropes || []) if (r.hair) r.ra.mesh.visible = false; }; }
const dist = +(ARGS.dist || AT[2]), fwd = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), T = new THREE.Vector3(P.x, y0 + AT[0], P.z).addScaledVector(fwd, AT[1]);
if (PART === 'forearmL' || PART === 'forearmR') { const e = PART.endsWith('L') ? [J.elL, J.haL] : [J.elR, J.haR]; T.copy(e[0]).lerp(e[1], 0.6); } // (on the forearm itself: its console, its wraps)
// the clay: a matcap made here (a soft key from the upper left, a darker underside), so the surface reads with no light in the scene
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2a2622'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });
const sv = {}; const look = (k) => { // 'game' as it is; 'clay' and 'sil' on a plain card, the world hidden
  if (sv.w) { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; R.scene.overrideMaterial = null; R.bloom = sv.b; R.bloom.enabled = true; sv.w = null; }
  if (k === 'game') return;
  sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); sv.f = World.fogDensity; World.fogDensity = 0; sv.b = R.bloom; sv.b.enabled = false; R.bloom = { enabled: true };
  R.bg.set(k === 'sil' ? '#e8e8e8' : '#3a3c42'); R.scene.overrideMaterial = k === 'sil' ? BLACK : CLAY;
};
const views = NV === 4 ? [['front', 0, 0.05], ['side', Math.PI / 2, 0.05], ['back', Math.PI, 0.05], ['other side', -Math.PI / 2, 0.05]]
  : [['front', 0, 0.06], ['3/4', 0.78, 0.06], ['side', Math.PI / 2, 0.04], ['back 3/4', 2.36, 0.06], ['back', Math.PI, 0.06], ['back 3/4 L', -2.36, 0.06], ['side L', -Math.PI / 2, 0.04], ['3/4 L', -0.78, 0.06], ['above', 0.6, 1.1], ['below', 0.6, -0.55]];
const c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix(); window.__cells = [];
const size = Math.round(R.h * 0.9), isolated = new THREE.Scene(); isolated.background = new THREE.Color('#3a3c42');
for (const k of ROWS) { look(k); for (const [nm, a, p] of views) {
  const yaw = P.yaw + a, cp = Math.cos(p); c.position.set(T.x + Math.sin(yaw) * cp * dist, T.y + Math.sin(p) * dist, T.z + Math.cos(yaw) * cp * dist); c.lookAt(T); c.updateMatrixWorld();
  Game.draw(0); if (k !== 'game') { R.scene.overrideMaterial = k === 'sil' ? BLACK : CLAY; } if(ARGS.isolate&&k!=='game'){const f=P.fig,parent=f.dress.parent;isolated.add(f.dress);isolated.overrideMaterial=k==='sil'?BLACK:CLAY;R.renderer.setRenderTarget(null);R.renderer.render(isolated,c);parent.add(f.dress);} __cell(`${k} ${nm}`, T.x, T.y, T.z, size);
} }
look('game'); c.fov = fov0; c.updateProjectionMatrix();
const name = `close_${HERO}_${PART}${ARGS.name ? '_' + ARGS.name : ''}`;
await __sheet(name, views.length > 5 ? 5 : views.length);
Viewer.close();
return { sheet: `dev/shots/${name}.png`, cells: ROWS.length * views.length };
