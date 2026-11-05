// Chapter 6's end, her lowering him (storypose.js lowerC/lowerW, HQ 2026-11-04): from a load at 00:17 to the last hug and the cut, then the
// lowering in clay (three views) and the game's look (the scene's own camera, 0.7 m), the kneel held, a push of the stick, her up into the walk
//   node dev/tools/run.mjs dev/scenarios/ch6-lower.js        → dev/shots/ch6_lower.png, ch6_lower_strobe.png
await import('/dev/drive.js');
const P = Player, out = { beats: [] }; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Kid.cull = false;
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); for (const [p, c] of [[0, '#f4ece2'], [0.45, '#b9aea4'], [0.85, '#5d5650'], [1, '#2a2622']]) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), cs = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100), size = R.renderer.getSize(new THREE.Vector2());
cs.background = new THREE.Color('#33373e'); cs.overrideMaterial = clay;
const S = () => Chapter6.scene, F = () => S() && S().f;
Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 });
for (let i = 0; i < 400 && !(F() && F().ph === 'beg'); i++) __run(0.025);
const e = S().boss; F().ph = 'last'; P.x = e.x; P.z = e.z + 1.2; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; __run(0.1);
Chapter6.doAct(S(), 'hug'); __run(0.4); Chapter6.attackAt = Time.real; __run(1 / 60);
out.cut = F().ph; out.low = !!F().low;
const L = () => F().low, C0 = () => F().low.C, ang = (a, m, z) => Math.round(new V3().subVectors(a, m).angleTo(new V3().subVectors(z, m)) * 57.3);
const strobe = [];
const beat = async (label, clayToo = true) => {
  const l = L(), C = l.C, W = l.W, figs = [C.fig, ...(W ? [W.fig] : [P.fig])], T = new V3((C.x + l.W0.x) / 2, 0.55, (C.z + l.W0.z) / 2);
  const J = C.J, H = W ? W.J : P.J; out.beats.push({ label, t: +l.t.toFixed(2), handToNeck_cm: Math.round(H.haL.distanceTo(J.neck) * 100), handToHead_cm: Math.round(H.haL.distanceTo(J.head) * 100), handToHisHand_cm: Math.round(Math.min(H.haL.distanceTo(J.haR), H.haL.distanceTo(J.haL)) * 100), hisHeadUp_cm: Math.round(J.head.y * 100), herKnee_cm: Math.round(H.knL.y * 100), tipUp_cm: Math.round(H.tip.y * 100), hisEyes: C.eyeSay || 'on', eyeA: C.dimA ?? null, eyeHex: C.fig.eye && C.fig.eye.material.color.getHexString(), blue: !!C.blueEyes, herHeadToHis_cm: Math.round(H.head.distanceTo(J.head) * 100), herHip_cm: Math.round(H.hip.y * 100), dropped: !!(l.drop && l.drop.rung), folds: { herElL: ang(H.shL, H.elL, H.haL), herKnR: ang(H.hpR, H.knR, H.ftR), hisKnR: ang(J.hpR, J.knR, J.ftR) } });
  if (clayToo) { const parents = figs.map((f) => f.group.parent); for (const f of figs) cs.add(f.group); cs.updateMatrixWorld(true); R.renderer.setSize(480, 480, false);
    for (const [nm, a] of [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2]]) { const y = l.W0.yaw + Math.PI / 2 + a; cam.position.set(T.x + Math.sin(y) * 5, T.y + 0.9, T.z + Math.cos(y) * 5); cam.lookAt(T); cam.updateMatrixWorld(); R.renderer.render(cs, cam); const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.drawImage(R.renderer.domElement, 0, 0, 300, 300); g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(`${label} clay ${nm}`, 8, 20); __cells.push(c); }
    figs.forEach((f, i) => parents[i] && parents[i].add(f.group)); R.renderer.setSize(size.x, size.y, false); }
  Game.draw(0); { const gl = document.getElementById('gl'), c2 = document.createElement('canvas'); c2.width = 300; c2.height = 300; c2.getContext('2d').drawImage(gl, (gl.width - gl.height) / 2, 0, gl.height, gl.height, 0, 0, 300, 300); const g2 = c2.getContext('2d'); g2.fillStyle = '#fff'; g2.font = '13px monospace'; g2.fillText(`${label} scene camera`, 8, 20); (clayToo ? __cells : strobe).push(c2); }
  if (clayToo) { const c = R.camera, cp = c.position.clone(), cq = c.quaternion.clone(), sx = Math.cos(l.W0.yaw), sz = -Math.sin(l.W0.yaw); c.position.set(T.x - sx * 1.1, T.y + 0.5, T.z - sz * 1.1); c.lookAt(T.x, T.y + 0.05, T.z); c.updateMatrixWorld(); Game.draw(0); __cell(`${label} close`, T.x, T.y + 0.05, T.z, 760); c.position.copy(cp); c.quaternion.copy(cq); c.updateMatrixWorld(); }
};
try {
  const to = (t) => { while (L() && L().t < t) __run(1 / 60); };
  if (ARGS.strobe) { for (let k = 1; k <= 24; k++) { to(k * 0.25); await beat(`+${(k * 0.25).toFixed(2)} s`, false); } __cells.push(...strobe); await __sheet('ch6_lower_strobe', 8); return { ...out, errs: __errs.slice(0, 3) }; }
  for (const [t, lab] of [[0.6, 'melt held'], [1.1, 'slack, head first'], [1.45, 'down with him'], [2.0, 'down with him +0.55'], [2.4, 'his glint dimming'], [2.7, 'laid, his glint out'], [3.2, 'her hand to his'], [3.9, 'her hand finds his']]) { to(t); await beat(lab); }
  await __sheet('ch6_lower', 6);
  // the strobe: the whole beat from the scene's camera, every 0.25 s
  out.kneelHeld = []; for (let i = 0; i < 6; i++) { __run(1); out.kneelHeld.push(!!(L() && !L().stood) && Game.banner === null); }
  // her player pushes the stick: up into the walk
  hold('KeyW', true); for (let i = 0; i < 90; i++) __run(1 / 60); out.stood = { stood: !!(L() && L().stood), visible: P.visible, state: P.state, v: +Math.hypot(P.vx, P.vz).toFixed(2), trail: +(P.vm && P.vm.spW || 0).toFixed(2), card: !!(Game.banner && Game.banner.strip), grip: P.vGrip };
  Game.draw(0); await __shot('ch6_lower_walk'); hold('KeyW', false);
} finally { R.renderer.setSize(size.x, size.y, false); clay.matcap.dispose(); clay.dispose(); }
await Promise.all(window.__shots); return { ...out, errs: __errs.slice(0, 3) };
