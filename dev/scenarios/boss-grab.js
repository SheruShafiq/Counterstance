// Hal's grab by the numbers, then looked at (boss.js; HQ, 2026-10-28: "Hal's hand around the hero's chest or throat, the hero lifted with
// the feet off the ground and hanging from the grip, the hero's hands on his wrist; every joint inside its limits ... Then 0.7 m from four
// sides in clay and lit, and the play camera"). And Hal beside the brute (his silhouette, no club, the jacket, the servo's light on a tell).
//   node dev/tools/run.mjs dev/scenarios/boss-grab.js --size 1280x720 [--arg hero=clyde] → dev/shots/boss_grab_<hero>_*.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `boss_grab_${hero}`, P = Player, out = [], info = {};
__reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero(hero, true); place(-95, 7, 0); P.yaw = 0; __run(0.3); P.hp = P.maxHp;
const e = Enemies.spawn('brute', P.x, P.z + 1.7, { spawn: 'none', boss: true, bossId: 'hal' }); e.yaw = Math.PI; e.boss.ph = 2; Boss.speed(e); __run(0.3);
e.cancelAttack(); e.state = 'idle'; Boss.grab(e); let t = 0; for (let i = 0; i < 160 && !(Boss.held && Boss.held.t > 0.6); i++) __run(1 / 60);
info.held = !!Boss.held; info.heldFor = Boss.held ? +Boss.held.t.toFixed(2) : 0;
// the numbers
const J = P.J, E = e.J, d = (a, b) => +a.distanceTo(b).toFixed(3), seg = (p, a, b) => { const ab = new V3().subVectors(b, a), t = clamp01(new V3().subVectors(p, a).dot(ab) / ab.lengthSq()); return +p.distanceTo(a.clone().addScaledVector(ab, t)).toFixed(3); };
const ang = (a, b) => +(Math.acos(clamp(a.clone().normalize().dot(b.clone().normalize()), -1, 1)) * 180 / Math.PI).toFixed(1);
const gy = World.groundAt(P.x, P.z, P.y), armP = (P.build.ua + P.build.fa) * (P.scale || 1), armE = (e.build.ua + e.build.fa) * e.scale;
info.numbers = {
  handToNeck: d(E.haR, J.neck), handToHead: d(E.haR, J.head),
  heroHandsOnForearm: [seg(J.haL, E.elR, E.haR), seg(J.haR, E.elR, E.haR)],
  feetOffGround: [+(J.ftL.y - gy).toFixed(2), +(J.ftR.y - gy).toFixed(2)],
  neckBack: ang(new V3().subVectors(J.head, J.neck), J.torsoUp || new V3(0, 1, 0)),
  heroArmReach: [+(d(J.shL, J.haL) / armP).toFixed(2), +(d(J.shR, J.haR) / armP).toFixed(2)],
  halArmReach: +(d(E.shR, E.haR) / armE).toFixed(2), halElbow: ang(new V3().subVectors(E.shR, E.elR), new V3().subVectors(E.haR, E.elR)),
  legUnderHip: +Math.hypot((J.ftL.x + J.ftR.x) / 2 - J.hip.x, (J.ftL.z + J.ftR.z) / 2 - J.hip.z).toFixed(2),
};
// the views
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
for (const f of [P.fig, e.fig]) f.group.traverse((o) => o.layers.enable(7));
const bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { const c = R.camera; if (k === 'clay') { c.layers.set(7); R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; }
  else { c.layers.set(0); R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
const C = E.haR.clone(), face = e.yaw, views = [['front', 0], ['3q', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]];
for (const k of ['clay', 'lit']) { look(k); for (const [n, ya] of views) { const y = face + Math.PI / 2 + ya; await shot(`${k}_${n}`, new V3(C.x + Math.sin(y) * 0.7, C.y + 0.1, C.z + Math.cos(y) * 0.7), C); }
  for (const [n, ya] of [['side', 0], ['hero3q', -Math.PI / 4], ['hero', -Math.PI / 2], ['otherside', Math.PI]]) { const y = face + Math.PI / 2 + ya, M = new V3().addVectors(C, J.hip).multiplyScalar(0.5); await shot(`${k}_${n}_1p6m`, new V3(M.x + Math.sin(y) * 1.6, M.y + 0.2, M.z + Math.cos(y) * 1.6), M); }
  const y = face + Math.PI / 2; await shot(`${k}_pair`, new V3(C.x + Math.sin(y) * 4, C.y - 0.4, C.z + Math.cos(y) * 4), new V3(C.x, C.y - 0.7, C.z)); }
// the play camera where the fight left it: behind the hero, who faced him
look('lit'); { const prev = Game.state; Cam.cine = null; Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.2; for (let i = 0; i < 90; i++) { Cam.distTarget = Game.camDist() * 1.8; Cam.update(1 / 60, null); } Game.draw(1 / 60); await __shot(`${tag}_play`); out.push('play'); Game.state = prev; }
// Hal beside the brute, on a tell
Boss.free(false); __run(0.5); e.cancelAttack(); e.state = 'idle'; e.x = P.x - 1.6; e.z = P.z + 5; e.yaw = Math.PI; const b = Enemies.spawn('brute', P.x + 1.6, P.z + 5, { spawn: 'none' }); b.yaw = Math.PI; b.cooldown = 99; e.cooldown = 99; place(-99, 7, 0); __run(0.4);
Boss.tell(e, 'grab'); __run(0.05); { const at = new V3((e.x + b.x) / 2, 1.6, e.z); await shot('beside_brute', new V3(at.x, 2.2, at.z - 7.5), at); }
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
