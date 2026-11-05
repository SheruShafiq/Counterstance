// Chapter 6's opening at 00:17 (storypose.js rise, HQ 2026-11-04): from a load at 00:17, the two of them off the bench, his taken stand and
// the wheel into her. Frames at each beat in clay (three views) and the game's look (the scene's own camera, and 0.7 m on them); the numbers:
// his folds through the kick, the kicking foot's nearest pass to her body at the blow's frame, and when the hit lands (her health).
//   node dev/tools/run.mjs dev/scenarios/ch6-rise.js        → dev/shots/ch6_rise_<n>.png
await import('/dev/drive.js');
const P = Player, out = { beats: [] }; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Kid.cull = false;
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); for (const [p, c] of [[0, '#f4ece2'], [0.45, '#b9aea4'], [0.85, '#5d5650'], [1, '#2a2622']]) gr.addColorStop(p, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), cs = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100), size = R.renderer.getSize(new THREE.Vector2());
cs.background = new THREE.Color('#33373e'); cs.overrideMaterial = clay;
const ang = (a, m, z) => Math.round(new V3().subVectors(a, m).angleTo(new V3().subVectors(z, m)) * 57.3);
const S = () => Chapter6.scene;
Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 });
let hp0 = null, hitAt = null, minFoot = 9;
const step = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { __run(1 / 60); const sc = S(); if (!sc) continue; if (hp0 === null) hp0 = P.hp; if (hitAt === null && P.hp < hp0) hitAt = +sc.T.toFixed(3); const r = sc.rise; if (r && r.t > 1.35 && r.t < 1.75) { const J = r.C.J, H = r.V ? r.V.J : P.J; // (her body: the bench's, then her own on the blow's frame)
 for (const a of [H.hip, H.neck, H.neck.clone().lerp(H.hip, 0.5)]) for (let q = 0; q <= 10; q++) minFoot = Math.min(minFoot, J.knR.clone().lerp(J.ftR, q / 10).distanceTo(a)); } } };
const beat = async (label) => {
  const sc = S(), r = sc && sc.rise; if (!r) { out.beats.push({ label, gone: true }); return; }
  const figs = [r.C.fig, ...(r.V ? [r.V.fig] : [P.fig])], T = new V3((r.C.x + (r.V ? r.V.x : P.x)) / 2, r.C.y + 0.95, (r.C.z + (r.V ? r.V.z : P.z)) / 2), J = r.C.J;
  out.beats.push({ label, t: +r.t.toFixed(2), clyde: { elR: ang(J.shR, J.elR, J.haR), elL: ang(J.shL, J.elL, J.haL), knR: ang(J.hpR, J.knR, J.ftR), knL: ang(J.hpL, J.knL, J.ftL), footUp: +J.ftR.y.toFixed(2) - r.C.y } });
  const parents = figs.map((f) => f.group.parent); for (const f of figs) cs.add(f.group); cs.updateMatrixWorld(true); R.renderer.setSize(480, 480, false);
  for (const [nm, a] of [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2]]) { cam.position.set(T.x + Math.sin(a) * 6, T.y + 0.2, T.z + Math.cos(a) * 6); cam.lookAt(T); cam.updateMatrixWorld(); R.renderer.render(cs, cam); const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.drawImage(R.renderer.domElement, 0, 0, 300, 300); g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(`${label} clay ${nm}`, 8, 20); __cells.push(c); }
  figs.forEach((f, i) => parents[i] && parents[i].add(f.group)); R.renderer.setSize(size.x, size.y, false);
  Game.draw(0); { const gl = document.getElementById('gl'), c2 = document.createElement('canvas'); c2.width = 300; c2.height = 300; c2.getContext('2d').drawImage(gl, (gl.width - gl.height) / 2, 0, gl.height, gl.height, 0, 0, 300, 300); const g2 = c2.getContext('2d'); g2.fillStyle = '#fff'; g2.font = '13px monospace'; g2.fillText(`${label} scene camera`, 8, 20); __cells.push(c2); } // (the frame as played: its middle square)
  const c = R.camera, cp = c.position.clone(), cq = c.quaternion.clone(); c.position.set(T.x + 0.2, T.y + 0.35, T.z + 0.7 + 0.45); c.lookAt(T.x, T.y + 0.3, T.z); c.updateMatrixWorld(); Game.draw(0); __cell(`${label} 0.7 m`, T.x, T.y + 0.3, T.z, 760); c.position.copy(cp); c.quaternion.copy(cq); c.updateMatrixWorld();
};
try {
  step(0.1); out.rose = !!(S() && S().rise);
  for (const [t, label] of [[0.22, 'lift'], [0.75, 'the stand'], [1.12, 'risen, turned'], [1.26, 'coil'], [1.5, 'spin'], [1.69, 'contact'], [1.9, 'down']]) { step(t - (S() && S().rise ? S().rise.t : t)); await beat(label); }
  await __sheet('ch6_rise_a', 5);
  step(1.2); out.after = { hitAt, hpLost: hp0 !== null ? Math.round(hp0 - P.hp) : null, ph: S() && S().f.ph, risenGone: !(S() && S().rise), bossVisible: !!(S() && S().boss && S().boss.fig && S().boss.fig.group.visible), state: Game.state, shinToHerSpine_cm: Math.round(minFoot * 100) };
  Game.draw(0); await __shot('ch6_rise_after');
} finally { R.renderer.setSize(size.x, size.y, false); clay.matcap.dispose(); clay.dispose(); }
await Promise.all(window.__shots); return { ...out, errs: __errs.slice(0, 3) };
