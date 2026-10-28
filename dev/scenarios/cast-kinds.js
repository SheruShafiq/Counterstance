// The cast's seven kinds (js/cast.js; CS-191, HQ 2026-10-29): the dock crew, the police, reactor security, a clubgoer, the crane crew, the
// duelist and the herald in a line, lit and in clay from about 10 m (named by shape alone), each from the front and its 3/4 at 3 m, and a
// fight with them mixed round the hero at the play camera; their vertices.
//   node dev/tools/run.mjs dev/scenarios/cast-kinds.js --size 1280x720 → dev/shots/cast_kinds_*.png
await import('/dev/drive.js');
const tag = 'cast_kinds', P = Player, out = [], info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const KINDS = ['ronin', 'gunner', 'brute', 'dancer', 'caster', 'duelist', 'herald'], x0 = P.x, z0 = P.z + 6, xs = (i) => x0 + 5.4 - i * 1.8;
const L = KINDS.map((k, i) => { const e = Enemies.spawn(k, xs(i), z0, { spawn: 'none' }); e.yaw = Math.PI; e.cooldown = 99; e.state = 'idle'; return e; });
let iso = null; // (a kind shot alone: the others not drawn)
const hold = () => { for (const e of L) { e.cooldown = 99; e.state = e.state === 'attack' ? e.state : 'idle'; e.x = xs(L.indexOf(e)); e.z = z0; if (!e.render0) e.render0 = e.render; e.render = iso && e !== iso ? () => e.fig.setVisible(false) : e.render0; e.yaw = Math.PI; if (e.cfg.fly) { e.hoverY = 0.6; e.y = 0.6; } } if (P.smear) { P.smear.hist.length = 0; P.smear.mesh.visible = false; } };
for (let i = 0; i < 30; i++) { __run(1 / 60); hold(); }
info.verts = Object.fromEntries(L.map((e) => [e.type, e.fig.verts || 0])); info.figs = Object.fromEntries(L.map((e) => [e.type, e.fig.kind || e.fig.constructor.name]));
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; hold(); __run(1 / 60); hold(); for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
P.x = x0 + 30; __run(1 / 60);
for (const k of ['lit', 'clay']) { look(k); await shot(`${k}_lineup`, new V3(x0, 1.7, z0 - 10.5), new V3(x0, 1.25, z0));
  for (const e of L) { iso = e; for (const [n, ya] of [['front', 0], ['3q', Math.PI / 4]]) { hold(); const y = e.yaw + ya, C = new V3(e.x, (e.y || 0) + 1.0 * e.scale, e.z); await shot(`${k}_${e.type}_${n}`, new V3(C.x + Math.sin(y) * 3.4 * e.scale, C.y + 0.3, C.z + Math.cos(y) * 3.4 * e.scale), C); } iso = null; } }
look('lit');
// the fight: them mixed round the hero, their own minds, the play camera behind her
P.x = x0; P.z = z0 - 2; P.yaw = 0; Cam.yaw = Math.PI; Cam.pitch = 0.22; L.forEach((e, i) => { const a = i / L.length * TAU; e.x = P.x + Math.sin(a) * 5; e.z = P.z + Math.cos(a) * 5; e.cooldown = 0.5 + i * 0.3; });
for (let f = 0; f < 3; f++) { __run(1.4, () => { P.hp = P.maxHp; if (P.smear) P.smear.hist.length = 0; }); Cam.yaw = Math.PI + f * 0.5; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_fight${f}`); out.push('fight' + f); }
PG.invulnerable = false;
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
