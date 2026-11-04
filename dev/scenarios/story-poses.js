// The story's poses (js/storypose.js, HQ-2026-11-03-001/-002) as HQ gates a pose: clay and the game's look; front, 3/4 and side; Vee
// beside Clyde; a long lens (the whole body), 0.7 m (the upper body), and the play camera. Plus the numbers: each body's folds (elbows,
// knees), its neck's bend, and for the embrace where her hands and head are on him.
//   node dev/tools/run.mjs dev/scenarios/story-poses.js                  → dev/shots/story_<set>.png, one sheet per pose
//   --arg only=guard,walk,hug,melt,corpse                                    some of them
const P = Player, only = ARGS.only ? String(ARGS.only).split(',') : null, want = (k) => !only || only.includes(k), out = {};
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; if (e.dispose) e.dispose(); } Enemies.list.length = 0;
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Kid.cull = false;
P.setHero('vee', true); place(-95, 7, 0); __run(0.6);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); for (const [p, c] of [[0, '#f4ece2'], [0.45, '#b9aea4'], [0.85, '#5d5650'], [1, '#2a2622']]) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), cs = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100), size = R.renderer.getSize(new THREE.Vector2());
cs.background = new THREE.Color('#33373e'); cs.overrideMaterial = clay;
const VIEWS = [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2]];
// one pose's cells: clay in three views (long lens), the look in three views (long lens), the look at 0.7 m (front, 3/4), the play camera
function shoot(label, figs, T, yaw, near) {
  const parents = figs.map((f) => f.group.parent); for (const f of figs) cs.add(f.group); cs.updateMatrixWorld(true); R.renderer.setSize(480, 480, false);
  for (const [nm, a] of VIEWS) { const y = yaw + a; cam.position.set(T.x + Math.sin(y) * 6, T.y + 0.15, T.z + Math.cos(y) * 6); cam.lookAt(T); cam.updateMatrixWorld(); R.renderer.render(cs, cam); const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.drawImage(R.renderer.domElement, 0, 0, 300, 300); g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(`${label} clay ${nm}`, 8, 20); __cells.push(c); }
  figs.forEach((f, i) => parents[i].add(f.group)); R.renderer.setSize(size.x, size.y, false);
  const c = R.camera, cp = c.position.clone(), cq = c.quaternion.clone(), fov = c.fov;
  for (const [nm, a] of VIEWS) { const y = yaw + a; c.position.set(T.x + Math.sin(y) * 4.4, T.y + 0.12, T.z + Math.cos(y) * 4.4); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`${label} look ${nm}`, T.x, T.y, T.z, 330); }
  for (const [nm, a] of figs.length > 1 ? [['profile', 0], ['other profile', Math.PI]] : VIEWS.slice(0, 2)) { const y = yaw + a, N = near || T; // (two bodies: from their open sides, not into his back)
    c.position.set(N.x + Math.sin(y) * 0.7, N.y + 0.05, N.z + Math.cos(y) * 0.7); c.lookAt(N); c.updateMatrixWorld(); Game.draw(0); __cell(`${label} 0.7 m ${nm}`, N.x, N.y, N.z, 700); }
  c.position.copy(cp); c.quaternion.copy(cq); c.fov = fov; c.updateMatrixWorld(); Game.draw(0); __cell(`${label} play camera`, T.x, T.y, T.z, 520);
}
// a body's numbers: the inside angle at each elbow and knee (a real one stops near 25° and 30°), the neck's bend off the chest
const ang = (a, m, z) => Math.round(new V3().subVectors(a, m).angleTo(new V3().subVectors(z, m)) * 57.3);
const body = (J) => ({ elR: ang(J.shR, J.elR, J.haR), elL: ang(J.shL, J.elL, J.haL), knR: ang(J.hpR, J.knR, J.ftR), knL: ang(J.hpL, J.knL, J.ftL), neck: Math.round(new V3().subVectors(J.neck, J.hip).angleTo(new V3().subVectors(J.head, J.neck)) * 57.3) });
const kid = (hero, x, z, yaw, act) => { const k = new Kid(hero, 'adult', { x, y: World.groundAt(x, z, P.y + 1), z, yaw, world: true }); if (act) k.act = act; return k; };
const step = (ks, t) => { for (let i = 0; i < Math.round(t * 60); i++) { for (const k of ks) k.update(1 / 60); __run(1 / 60); } };
const kids = [];
try {
  if (want('guard')) { // her, the player, in Chapter 6's layer, him a few steps ahead
    P.state = 'free'; P.vx = P.vz = 0; Cam.yaw = Math.PI; __run(0.2); const C = kid('clyde', P.x + Math.sin(P.yaw) * 2.4, P.z + Math.cos(P.yaw) * 2.4, P.yaw + Math.PI); kids.push(C);
    StoryPose.force = 'guard'; StoryPose.at = C; step([C], 1.2);
    out.guard = { vee: body(P.J), w: +P.vm.spG.toFixed(2), grip: P.vGrip };
    shoot('open guard', [P.fig, C.fig], new V3(P.x + Math.sin(P.yaw) * 1.2, P.y + 0.95, P.z + Math.cos(P.yaw) * 1.2), P.yaw - Math.PI / 2 + 0.3, new V3(P.x, P.y + 1.25, P.z)); await __sheet('story_guard', 4);
    StoryPose.force = null; StoryPose.at = null; C.dispose(); kids.length = 0; __run(0.5);
  }
  if (want('walk')) { // her walk, held a walk (the walk toggle), in Chapter 7's layer
    place(-95, 7, 0); P.state = 'free'; StoryPose.force = 'walk'; P.walkToggle = true; hold('KeyW', true); __run(1.4);
    const tips = []; for (let i = 0; i < 60; i++) { __run(1 / 60); tips.push(P.J.tip.y - World.groundAt(P.J.tip.x, P.J.tip.z, P.J.tip.y)); }
    out.walk = { vee: body(P.J), w: +P.vm.spW.toFixed(2), v: +Math.hypot(P.vx, P.vz).toFixed(2), tipAboveGround: [+Math.min(...tips).toFixed(2), +Math.max(...tips).toFixed(2)], grip: P.vGrip };
    const T = new V3(P.x, P.y + 0.9, P.z); shoot('trail walk', [P.fig], T, P.yaw, new V3(P.x, P.y + 1.2, P.z)); __run(0.27); shoot('trail walk +0.27 s', [P.fig], new V3(P.x, P.y + 0.9, P.z), P.yaw, new V3(P.x, P.y + 1.2, P.z));
    hold('KeyW', false); P.walkToggle = false; StoryPose.force = null; await __sheet('story_walk', 4); __run(0.5);
  }
  if (want('hug') || want('melt')) { // the hug as Chapter 6 stands it: him at e, her 0.42 m ahead of him facing him (hugStart)
    P.fig.setVisible(false); const x = P.x + 3, z = P.z, yaw = 0.5, H = Chapter6.pose;
    const C = kid('clyde', x, z, yaw, (k, o) => H.him(k, o)), W = kid('vee', x + Math.sin(yaw) * 0.42, z + Math.cos(yaw) * 0.42, yaw + Math.PI, (k, o) => H.her(k, o)); kids.push(C, W);
    step(kids, 0.5);
    const J = W.J, Jc = C.J, back = (p) => { const ax = new V3().subVectors(Jc.neck, Jc.hip), t = clamp01(new V3().subVectors(p, Jc.hip).dot(ax) / ax.lengthSq()), d = new V3().subVectors(p, Jc.hip.clone().addScaledVector(ax, t)); return Math.round((-d.dot(Jc.cF) - C.build.r.torsoD) * 1000) / 10; };
    const meas = () => ({ vee: body(W.J), clyde: body(C.J), handsBehindHisBack_cm: [back(J.haR), back(J.haL)], headToHisShoulder_cm: Math.round(Math.min(J.head.distanceTo(Jc.shR), J.head.distanceTo(Jc.shL)) * 1000) / 10, headToHisHead_cm: Math.round(J.head.distanceTo(Jc.head) * 1000) / 10, bladeTipAboveGround: +(J.tip.y - World.groundAt(J.tip.x, J.tip.z, J.tip.y)).toFixed(2) });
    const T = new V3(x + Math.sin(yaw) * 0.21, World.groundAt(x, z, P.y + 1) + 0.95, z + Math.cos(yaw) * 0.21), N = new V3(T.x, T.y + 0.45, T.z);
    if (want('hug')) { out.hug = meas(); shoot('embrace', [C.fig, W.fig], T, yaw + Math.PI / 2, N); await __sheet('story_hug', 4); }
    if (want('melt')) { for (const u of [0.5, 1]) { C.act = (k, o) => H.melt(k, o, u); step(kids, 0.1); out['melt' + u] = meas(); shoot(`melt ${u}`, [C.fig, W.fig], T, yaw + Math.PI / 2, N); } await __sheet('story_melt', 4); }
    for (const k of kids) k.dispose(); kids.length = 0; P.fig.setVisible(true);
  }
  if (want('corpse')) { // his body kept standing by the oath (Oath.test: the gate's own body), at rest, then a blow from his right
    Settings.set('oath', true); P.fig.setVisible(false); const x = P.x + 3, z = P.z, yaw = 0.3, B = kid('clyde', x, z, yaw, (k, o) => Chapter7.pose.corpse(k, o)); B.out = true; B.oathSide = 'side'; Oath.test = B; kids.push(B);
    const tick = (t) => { for (let i = 0; i < Math.round(t * 60); i++) { B.time += 1 / 60; B.anim.update(1 / 60, B); __run(1 / 60); } };
    tick(1.4); const T = new V3(x, B.y + 0.95, z), N = new V3(x, B.y + 1.3, z), L = Oath.bodies.get(B);
    out.corpse = { clyde: body(B.J), standing: !!B.stand, u: L && +L.u.toFixed(2), hipY: +(L.W.hip.y - B.y).toFixed(2) }; shoot('corpse', [B.fig], T, yaw, N);
    const rt = new V3(-Math.cos(yaw), 0, Math.sin(yaw)); // (his right in the world)
    for (const at of [0.03, 0.12, 0.3]) { L.arm = { t: 0, at: [x + rt.x * 0.9, B.y + 1.25, z + rt.z * 0.9], dir: [-rt.x, -0.2, -rt.z] }; tick(at); out['blow' + at] = { clyde: body(B.J) }; shoot(`corpse blow +${at} s`, [B.fig], T, yaw, N); tick(0.7); }
    await __sheet('story_corpse', 4); Oath.test = null; B.out = false; for (const k of kids) k.dispose(); kids.length = 0; P.fig.setVisible(true);
  }
} finally { StoryPose.force = null; StoryPose.at = null; hold('KeyW', false); for (const k of kids) k.dispose(); R.renderer.setSize(size.x, size.y, false); clay.matcap.dispose(); clay.dispose(); }
return { ...out, errs: __errs.slice(0, 3) };
