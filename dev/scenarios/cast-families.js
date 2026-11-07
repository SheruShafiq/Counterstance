// The first hour's people to the bar (CS-191, HQ's reset, 2026-11-06; dev/refs/lanes/2026-11-06-cast.md): the prologue's two families as
// the prologue dresses them (the grandparents bent and slower beside the parents), one of each body family, and the groups (a pair talking,
// a family with a child, a queue, a smoker), from the play camera, lit and in clay. --arg flat=1 puts every family at the average body (an
// approximation of before: the posture's changes stay). node dev/tools/run.mjs dev/scenarios/cast-families.js --arg tag=after
const tag = 'cast_families_' + (ARGS.tag || 'now'), P = Player, out = [];
if (ARGS.flat) for (const k in CAST_FAM) CAST_FAM[k] = { h: 1, g: 1, d: 1, limb: 1 };
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const x0 = P.x, z0 = P.z + 8, L = [], H = {};
// row 1: the prologue's families, as prologue.js dresses them
const roles = ['clyde.mom', 'clyde.dad', 'clyde.granpa', 'clyde.granma', 'vee.mom', 'vee.dad', 'vee.granpa', 'vee.granma'];
roles.forEach((k, i) => { const sd = folkSeed(k), W0 = castTownsfolk(sd), q = Cast.person('townsfolk', x0 + 4.2 - i * 1.2, z0, ARGS.profile ? -Math.PI / 2 : Math.PI, { seed: sd, district: 'home', wear: folkWear(sd, W0.fem, 'home') }); q.k = k; L.push(q); });
// row 2: one of each family, adults of the town
const fams = ['avg', 'tall', 'heavy', 'small', 'stout', 'old'];
fams.forEach((f, i) => { let sd = 1; for (; sd < 2000; sd++) { const W = castTownsfolk(sd); if (W.fam === f && (f === 'small' ? W.fem : !W.fem)) break; } const q = Cast.person('townsfolk', x0 + 3 - i * 1.2, z0 + 20, Math.PI, { seed: sd }); q.k = f + ' ' + sd; L.push(q); });
// row 3: the groups
const G = [['talk', 4.5], ['family', 1.6], ['smoker', -0.6], ['queue', -2.6]];
for (const [g, dx] of G) for (const q of Cast.group(g, x0 + dx, z0 + 40, Math.PI, { seed: 40 + dx * 10 | 0, n: 3 })) { q.k = g; L.push(q); }
const draw = () => { for (const q of L) { q.time = (q.time || 0) + 1 / 60; q.draw(); } };
P.x = x0; P.z = z0 - 6; P.yaw = 0; Cam.yaw = Math.PI; for (let i = 0; i < 60; i++) { __run(1 / 60); draw(); Cam.update(1 / 60, null); }
for (const q of L) H[q.k] = +(q.J.head.y - q.y + q.build.headR * q.scale).toFixed(2);
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.55, '#a8a49e'); gr.addColorStop(1, '#2e2c2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) { Cam.update(1 / 60, null); draw(); } Game.draw(1 / 60); await __shot(`${tag}_${n}`); Cam.cine = null; Game.state = prev; out.push(n); };
if (P.fig) P.fig.setVisible(false);
return (async () => {
for (const k of ['lit', 'clay']) { look(k); await shot(`${k}_families`, new V3(x0, 1.7, z0 - 6.5), new V3(x0, 0.9, z0)); await shot(`${k}_bodies`, new V3(x0, 1.7, z0 + 13.5), new V3(x0, 0.9, z0 + 20)); await shot(`${k}_groups`, new V3(x0 + 1, 2.4, z0 + 31), new V3(x0 + 1, 0.8, z0 + 39)); }
if (ARGS.profile) { P.x = x0 + 40; __run(0.05); look('clay'); await shot('clay_profile', new V3(x0 + 1.8, 0.95, z0 - 6), new V3(x0 + 1.8, 0.85, z0)); }
look('lit'); await shot('play_10m', new V3(x0 + 1, 3.0, z0 + 29), new V3(x0 + 1, 1.1, z0 + 40));
await Promise.all(window.__shots || []); return { heights: H, smokers: L.filter((q) => q.fig.persona && q.fig.persona.smoke).length, out, errs: __errs.slice(0, 5) };
})();
