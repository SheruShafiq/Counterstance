// The cast at a glance (CS-191's Done-when: "told apart at a glance from the play camera"; HQ 2026-10-29, the last CS-191 gate): the seven
// kinds and two townsfolk standing in a row across the camera's view 6.5 m past the hero, seen through the play camera behind the hero as in a fight, lit and in
// clay. Each is named under the sheet by its order, left to right.
//   node dev/tools/run.mjs dev/scenarios/cast-glance.js --size 1280x720 → dev/shots/cast_glance_{lit,clay}.png
await import('/dev/drive.js');
const tag = 'cast_glance', P = Player, out = [], info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const KINDS = ['ronin', 'gunner', 'brute', 'dancer', 'caster', 'duelist', 'herald'], N = KINDS.length + 2, x0 = P.x, z0 = P.z;
const at = (i) => { const a = (i / (N - 1) - 0.5) * 1.9, d = 6.5; return [x0 + Math.sin(a) * d, z0 + Math.cos(a) * d]; };
const L = KINDS.map((k, i) => { const [x, z] = at(i < 3 ? i : i + 1); const e = Enemies.spawn(k, x, z, { spawn: 'none' }); e.cooldown = 99; e.state = 'idle'; return e; });
const folk = [3, 8].map((slot, j) => { const [x, z] = at(slot); const e = Cast.person('townsfolk', x, z, Math.PI, { seed: 4 + j * 7 }); R.actors.add(e.fig.group); return e; });
const order = [L[0], L[1], L[2], folk[0], L[3], L[4], L[5], L[6], folk[1]];
const hold = () => { for (const e of L) { e.cooldown = 99; e.state = 'idle'; e.yaw = Math.atan2(P.x - e.x, P.z - e.z); if (e.cfg.fly) { e.hoverY = 0.6; e.y = 0.6; } } for (const e of folk) { e.yaw = Math.atan2(P.x - e.x, P.z - e.z); e.time += 1 / 60; kidPose(e, e.anim.pose); e.draw(); } };
for (let i = 0; i < 240; i++) { __run(1 / 60); hold(); } Game.banner = null; Prompt.cur = null; // (the station's card and banner gone first)
// then a row across the camera's own view, 6.5 m past the hero, 1.3 m apart (an arc round the hero put some outside the frame)
{ Cam.yaw = Math.PI; Cam.pitch = 0.18; for (let i = 0; i < 40; i++) Cam.update(1 / 60, null); const c = R.camera.position, fx = P.x - c.x, fz = P.z - c.z, fl = Math.hypot(fx, fz), ux = fx / fl, uz = fz / fl;
  order.forEach((e, i) => { const o = (i - (N - 1) / 2) * 1.3; e.x = P.x + ux * 6.5 - uz * o; e.z = P.z + uz * 6.5 + ux * o; if (e.fig instanceof CastFigure && !e.cfg) e.y = World.groundAt(e.x, e.z); }); for (let i = 0; i < 20; i++) { __run(1 / 60); hold(); } }
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }), bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { if (k === 'clay') { R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; } else { R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
// the play camera: behind the hero, its own follow, looking down the arc
Cam.yaw = Math.PI; Cam.pitch = 0.18;
for (const k of ['lit', 'clay']) { look(k); hold(); __run(1 / 60); hold(); for (let i = 0; i < 40; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_${k}`); out.push(k); }
look('lit');
info.order = order.map((e) => e.type || 'townsfolk'); info.dist = order.map((e) => +Math.hypot(e.x - R.camera.position.x, e.z - R.camera.position.z).toFixed(1));
PG.invulnerable = false;
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
