// The townsfolk (js/cast.js; CS-191, HQ 2026-10-29): fourteen of Tombaugh's people from seeds 1-14, in two loose rows, lit and in clay
// from about 10 m and closer, and the play camera among them; their vertices.
//   node dev/tools/run.mjs dev/scenarios/cast-town.js --size 1280x720 → dev/shots/cast_town_*.png
await import('/dev/drive.js');
const tag = 'cast_town', P = Player, out = [], info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3);
const x0 = P.x, z0 = P.z + 6, crowd = [];
for (let i = 0; i < 14; i++) { const row = i % 2, x = x0 + 5.6 - Math.floor(i / 2) * 1.6 - row * 0.8, z = z0 + row * 1.6; crowd.push(Cast.person('townsfolk', x, z, Math.PI + (i % 3 - 1) * 0.25, { seed: i + 1 })); }
const drawAll = () => { for (const p of crowd) p.draw(); if (P.smear) { P.smear.hist.length = 0; P.smear.mesh.visible = false; } };
P.x = x0 + 40; for (let i = 0; i < 20; i++) { __run(1 / 60); drawAll(); }
info.verts = crowd.map((p) => p.fig.verts); info.heights = crowd.map((p) => +p.fig.height.toFixed(2));
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); drawAll(); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
for (const k of ['lit', 'clay']) { look(k); await shot(`${k}_10m`, new V3(x0, 1.6, z0 - 10), new V3(x0, 1.1, z0 + 0.8)); await shot(`${k}_5m_left`, new V3(x0 + 3, 1.6, z0 - 5), new V3(x0 + 3, 1.0, z0 + 0.8)); await shot(`${k}_5m_right`, new V3(x0 - 3, 1.6, z0 - 5), new V3(x0 - 3, 1.0, z0 + 0.8)); await shot(`${k}_back`, new V3(x0, 1.6, z0 + 9), new V3(x0, 1.1, z0)); }
look('lit'); { P.x = x0; P.z = z0 - 3.5; P.yaw = 0; Cam.yaw = Math.PI; Cam.pitch = 0.18; __run(1 / 60); for (let i = 0; i < 60; i++) Cam.update(1 / 60, null); drawAll(); Game.draw(1 / 60); await __shot(`${tag}_play`); out.push('play'); }
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
