// The kinds' variety (CS-191; the user, 2026-11-04: "The characters around also look extremely generic"): three of each enemy kind in a
// row (each its own person round the kind's read: girth, hair, a beard, an implant), lit and in clay from about 9 m; their vertices.
//   node dev/tools/run.mjs dev/scenarios/cast-kinds-vary.js --arg tag=after → dev/shots/cast_kvary_<tag>_*.png
const tag = 'cast_kvary_' + (ARGS.tag || 'now'), P = Player, info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const KINDS = ['ronin', 'gunner', 'brute', 'dancer', 'caster', 'duelist'], x0 = P.x, z0 = P.z + 7, L = [];
KINDS.forEach((k, i) => { for (let j = 0; j < 3; j++) { const x = x0 + 8 - (i * 3 + j) * 0.95; const e = Enemies.spawn(k, x, z0 + (j % 2) * 0.6, { spawn: 'none' }); e.home = [x, z0 + (j % 2) * 0.6]; L.push(e); } });
const hold = () => { for (const e of L) { e.cooldown = 99; e.state = 'idle'; e.x = e.home[0]; e.z = e.home[1]; e.yaw = Math.PI; if (e.cfg.fly) { e.hoverY = 0.6; e.y = 0.6; } } if (P.smear) { P.smear.hist.length = 0; P.smear.mesh.visible = false; } };
P.x = x0; P.z = z0 - 30; for (let i = 0; i < 40; i++) { hold(); __run(1 / 60); }
info.verts = L.map((e) => e.fig.verts);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) { Cam.update(1 / 60, null); } hold(); __run(1 / 60); Game.draw(1 / 60); await __shot(`${tag}_${n}`); Game.state = prev; Cam.cine = null; };
for (const k of ['lit', 'clay']) { look(k); await shot(`${k}_9m`, new V3(x0, 1.6, z0 - 9), new V3(x0, 1.1, z0 + 0.3)); await shot(`${k}_4m`, new V3(x0 + 4.5, 1.6, z0 - 4), new V3(x0 + 4.5, 1.2, z0 + 0.3)); }
look('lit'); await Promise.all(window.__shots); return { info, errs: __errs.slice(0, 5) };
