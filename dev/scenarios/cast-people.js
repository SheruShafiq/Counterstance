// The cast's people (js/cast.js; CS-191, HQ 2026-10-28): the priest, Old Tobias, Noor and Rafe beside Hal, Clyde and Vee, lit and in clay;
// each of the four from four sides at 2.5 m; the play camera; their vertices.
//   node dev/tools/run.mjs dev/scenarios/cast-people.js --size 1280x720 → dev/shots/cast_people_*.png
await import('/dev/drive.js');
const tag = 'cast_people', P = Player, out = [], info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3);
const x0 = P.x, z0 = P.z + 6, xs = (i) => x0 + 4.8 - i * 1.6; // (the line, left to right from the camera's side: Hal, the four, Clyde, Vee)
const hal = Enemies.spawn('brute', xs(0), z0, { spawn: 'none', boss: true, bossId: 'hal' }); hal.yaw = Math.PI; hal.cooldown = 99; hal.state = 'idle';
const people = ['priest', 'tobias', 'noor', 'rafe'].map((w, i) => Cast.person(w, xs(i + 1), z0, Math.PI));
const H = HEROES.clyde, Cl = { hero: 'clyde', def: H, build: H.build, scale: 1, x: xs(5), y: 0, z: z0, yaw: Math.PI, state: 'free', time: 0, vx: 0, vz: 0, anim: { pose: copyPose(A.STANCE) }, J: newJoints(), fig: new HeroFigure(H.build, H.look, { rim: '#efe8d8', weapon: 'katana' }) };
const drawAll = () => { hal.cooldown = 99; if (P.smear) { P.smear.hist.length = 0; P.smear.mesh.visible = false; } // (her blade's trail would join where the scenario moved her from)
  for (const p of people) p.draw(); solveRig(Cl, Cl.J); Cl.fig.update(Cl.J, Cl); Cl.fig.setVisible(true); };
for (let i = 0; i < 30; i++) { __run(1 / 60); drawAll(); }
info.verts = Object.fromEntries([['hal', hal.fig.verts], ...people.map((p) => [p.who, p.fig.verts])]);
info.heights = Object.fromEntries(people.map((p) => [p.who, +p.fig.height.toFixed(2)]));
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) { Cam.update(1 / 60, null); } drawAll(); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
// Vee at the line's end
P.x = xs(6); P.z = z0; P.yaw = Math.PI; __run(1 / 60);
for (const k of ['lit', 'clay']) { look(k); const cx = (xs(0) + xs(6)) / 2; await shot(`${k}_lineup`, new V3(cx, 1.6, z0 - 11), new V3(cx, 1.1, z0));
  // each alone: the others, Hal, Clyde and Vee out of the way for its four views
  const away = (p) => { hal.x += 200; Cl.x += 200; P.x += 200; for (const q of people) if (q !== p) q.x += 200; }, back = (p) => { hal.x -= 200; Cl.x -= 200; P.x -= 200; for (const q of people) if (q !== p) q.x -= 200; };
  for (const p of people) { away(p); __run(1 / 60); for (const [n, ya] of [['front', 0], ['3q', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]]) { const y = p.yaw + ya, C = new V3(p.x, p.fig.height * 0.52, p.z); await shot(`${k}_${p.who}_${n}`, new V3(C.x + Math.sin(y) * 2.5, C.y + 0.25, C.z + Math.cos(y) * 2.5), C); } back(p); __run(1 / 60); } }
look('lit'); { P.x = xs(3); P.z = z0 - 8; P.yaw = 0; Cam.yaw = Math.PI; Cam.pitch = 0.2; __run(1 / 60); for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); drawAll(); Game.draw(1 / 60); await __shot(`${tag}_play`); out.push('play'); }
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
