// The cast (js/cast.js; CS-191, HQ 2026-10-28): a person of Tombaugh beside today's mannequin, from the play camera at 10 m, and at 0.7 m
// in clay and lit from four sides; its vertices, its draw calls.
//   node dev/tools/run.mjs dev/scenarios/cast-sheet.js --size 1280x720 [--arg who=hal] → dev/shots/cast_<who>_*.png
await import('/dev/drive.js');
const who = ARGS.who || 'hal', tag = `cast_${who}`, P = Player, out = [], info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3);
const spawn = (opts, dx) => { const e = Enemies.spawn('brute', P.x + dx, P.z + 6, { spawn: 'none', ...opts }); e.yaw = Math.PI; e.cooldown = 99; e.state = 'idle'; return e; };
const e = spawn({ boss: true, bossId: 'hal' }, 0.9); Variant.set('cast', 'A'); const old = spawn({ boss: true, bossId: 'hal' }, 3.1); Variant.set('cast', 'B');
for (let i = 0; i < 30; i++) { __run(1 / 60); e.cooldown = old.cooldown = 99; }
// Clyde beside them (a hero's figure on its own, as the oath's gate makes one), and Vee (the player) at the line's end
const H = HEROES.clyde, Cl = { hero: 'clyde', def: H, build: H.build, scale: 1, x: P.x - 0.9, y: e.y, z: e.z, yaw: Math.PI, state: 'free', time: 0, vx: 0, vz: 0, anim: { pose: copyPose(A.STANCE) }, J: newJoints(), fig: new HeroFigure(H.build, H.look, { rim: '#efe8d8', weapon: 'katana' }) };
const showCl = () => { solveRig(Cl, Cl.J); Cl.fig.update(Cl.J, Cl); Cl.fig.setVisible(true); };
info.cast = e.fig.constructor.name; info.old = old.fig.constructor.name; info.verts = e.fig.verts; info.draws = (() => { let n = 0; e.fig.group.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && o.visible && !o.userData.castHidden) n++; }); return n; })();
info.oldDraws = (() => { let n = 0; old.fig.group.traverse((o) => { if (o.isMesh && o.visible) n++; }); return n; })();
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
// the play camera at 10 m: the hero's back, the two ahead
{ Cam.yaw = Math.PI; Cam.pitch = 0.2; for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_play10m`); out.push('play10m'); }
// the two side by side (the mannequin on the right), and the cast's person at 0.7 m and 2.5 m from four sides, clay and lit
const mid = new V3((Cl.x + old.x) / 2, 1.6, e.z); const pv = { x: P.x, z: P.z, yaw: P.yaw };
for (const k of ['lit', 'clay']) { look(k); P.x = Cl.x - 1.7; P.z = e.z; P.yaw = Math.PI; __run(1 / 60); showCl(); { const cx = (P.x + old.x) / 2; await shot(`${k}_lineup`, new V3(cx, 1.7, e.z - 7.5), new V3(cx, 1.25, e.z)); } P.x = pv.x; P.z = pv.z; P.yaw = pv.yaw; __run(1 / 60); Cl.fig.setVisible(false);
  const C = new V3(e.x, e.J.neck.y - 0.2, e.z);
  for (const [n, ya] of [['front', 0], ['3q', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]]) { const y = e.yaw + ya; await shot(`${k}_${n}_2p5m`, new V3(C.x + Math.sin(y) * 3.2, C.y + 0.3, C.z + Math.cos(y) * 3.2), C.clone().setY(C.y - 0.5)); await shot(`${k}_${n}_0p7m`, new V3(C.x + Math.sin(y) * 0.9, C.y + 0.2, C.z + Math.cos(y) * 0.9), C); } }
look('lit');
// --arg time=1: twenty at once, the cast's against today's (the frame, in turns, gl.finish), each standing in a ring round the hero
if (ARGS.time) { const gl = R.renderer.getContext(), ms = { cast: [], old: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
  e.alive = old.alive = false; e.dispose && e.dispose(); old.dispose && old.dispose(); __run(0.1);
  const crowd = (k) => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; __run(0.05); Variant.set('cast', k); const L = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, q = Enemies.spawn('brute', P.x + Math.sin(a) * 7, P.z + Math.cos(a) * 7, { spawn: 'none', boss: true, bossId: 'hal' }); q.cooldown = 99; L.push(q); } return L; };
  for (let r = 0; r < 5; r++) for (const k of ['cast', 'old']) { const L = crowd(k === 'cast' ? 'B' : 'A'); __run(0.3, () => { for (const q of L) q.cooldown = 99; }); const t0 = performance.now(); __run(0.33, () => { for (const q of L) q.cooldown = 99; Game.draw(1 / 60); }); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
  Variant.set('cast', 'B'); info.time = { cast: med(ms.cast), old: med(ms.old), all: ms, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height }; info.calls = R.renderer.info.render.calls; }
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
