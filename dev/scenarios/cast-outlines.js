// The silhouette pass's sheet (CS-191; the thinking room, 2026-11-05): one townsperson in each head outline and load (a hood, a cap, a
// brimmed hat, a beanie and its pom, a hard hat, headphones, a visor pushed up, an afro, a mohawk, a bun on the crown, long hair, a bob; a
// crate, a long case, a bag in the hand, a pack, an umbrella), from the play camera, lit and in clay; then the same row taken (their blue
// eyes at 10 m, the umbrellas dropped as they turn). node dev/tools/run.mjs dev/scenarios/cast-outlines.js --arg tag=after
const tag = 'cast_outlines_' + (ARGS.tag || 'now'), P = Player, out = [];
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const want = { hood: (W) => W.hoodUp, cap: (W) => W.hat === 'cap' && !W.brim, brim: (W) => W.brim, beanie: (W) => W.hat === 'beanie' && !W.pom, pom: (W) => W.pom, hardhat: (W) => W.hat === 'hardhat', phones: (W) => W.hat === 'phones', visor: (W) => W.hat === 'visor',
  afro: (W) => W.hair === 'afro', mohawk: (W) => W.hair === 'mohawk', topknot: (W) => W.topknot, long: (W) => W.hair === 'long' && !W.hat, bob: (W) => W.hair === 'bob' && !W.hat,
  crate: (W) => W.carry === 'crate', case: (W) => W.carry === 'case', bag: (W) => W.carry === 'bag' && !W.umbrella, pack: (W) => W.bag === 'pack', umbrella: (W) => W.umbrella && !W.carry };
const found = []; for (const k in want) { let f = null; for (const tr of [undefined, 'dock', 'port', 'club']) { for (let s = 1; s < 1500 && !f; s++) if (want[k](castTownsfolk(s, { trade: tr }))) f = { k, seed: s, trade: tr }; if (f) break; } if (f) found.push(f); }
const x0 = P.x, z0 = P.z + 8, L = found.map((f, i) => { const x = x0 + (found.length - 1) * 0.55 - i * 1.1, q = Cast.person('townsfolk', x, z0 + (i % 2) * 0.5, Math.PI, { seed: f.seed, trade: f.trade }); q.k = f.k; return q; });
const draw = () => { for (const q of L) q.draw(); };
P.x = x0; P.z = z0 - 6; P.yaw = 0; Cam.yaw = Math.PI; for (let i = 0; i < 60; i++) { __run(1 / 60); draw(); Cam.update(1 / 60, null); }
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.55, '#a8a49e'); gr.addColorStop(1, '#2e2c2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) { Cam.update(1 / 60, null); draw(); } Game.draw(1 / 60); await __shot(`${tag}_${n}`); Cam.cine = null; Game.state = prev; out.push(n); };
if (P.fig) P.fig.setVisible(false);
return (async () => {
for (const k of ['lit', 'clay']) { look(k); await shot(`${k}_6m`, new V3(x0, 2.6, z0 - 6), new V3(x0, 1.2, z0 + 0.3)); await shot(`${k}_half`, new V3(x0 + 5, 2.0, z0 - 3.2), new V3(x0 + 5, 1.3, z0 + 0.3)); await shot(`${k}_halfR`, new V3(x0 - 5, 2.0, z0 - 3.2), new V3(x0 - 5, 1.3, z0 + 0.3)); }
look('lit');
// taken: the eyes blue, the umbrellas drop, from the play camera at 10 m
for (const q of L) q.fig.eye.material.color.set('#58bfff'); for (let i = 0; i < 90; i++) { __run(1 / 60); draw(); }
await shot('taken_10m', new V3(x0, 3.0, z0 - 10), new V3(x0, 1.1, z0 + 0.3)); await shot('taken_drops', new V3(x0 + 3, 2.2, z0 - 4), new V3(x0 + 3, 0.6, z0 + 0.3));
await Promise.all(window.__shots || []); return { found: found.map((f) => `${f.k} ${f.seed}${f.trade ? ' ' + f.trade : ''}`), drops: CAST_DROPS.length, out, errs: __errs.slice(0, 5) };
})();
