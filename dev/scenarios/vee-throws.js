// Vee's throws b and c with the motion pass (CS-207, 2026-10-09; VEE_MOTION §8): b, locked on a ronin 11 m off; c, the string to its last cut
// and held. Filmed from her side, from behind and from above, with the hits counted. Sheet: dev/shots/vt_throws.png
const P = Player, V3 = THREE.Vector3; Variant.set('veeMotion', 'on'); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); P.setHero('vee', true);
const view = (label, a = -Math.PI / 2, D = 7, h = 2.2, T = new V3(P.x, P.y + 1, P.z)) => { const y = P.yaw + a, c = R.camera; c.position.set(T.x + Math.sin(y) * D, T.y + h, T.z + Math.cos(y) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 800); };
const out = {}; let hits = 0; const oh = P.onHitEnemy.bind(P); P.onHitEnemy = function (...a) { hits++; return oh(...a); };
const r = __stage('ronin', 0, -7); r.cooldown = 99; r.hp = r.maxHp = 9999; r.guards = () => false; P.vm = null; P.vGrip = 2; P.hardLock = r; P.target = r;
const mid = () => new V3((P.x + r.x) / 2, P.y + 1, (P.z + r.z) / 2);
tap('Mouse0'); out.b = { state: P.state }; const ph = [];
for (let i = 0; i < 14; i++) { __run(0.06); ph.push(P.vt ? P.vt.ph : P.state); if (i % 2 === 0) view(`b ${P.vt ? P.vt.ph : P.state} ${(i + 1) * 60}ms`, -Math.PI / 2, 8, 2.5, mid()); }
out.b.phases = ph; out.b.hits = hits; __run(0.6); P.hardLock = null;
// c: the string to its last cut, held
const r2 = __stage('ronin', 0, 1.8); r2.cooldown = 99; r2.hp = r2.maxHp = 9999; r2.guards = () => false; P.vm = null; P.vGrip = 2; hits = 0;
const r3 = Enemies.spawn('ronin', 0, -6, { spawn: 'none' }); __run(0.3); r3.cooldown = 99; r3.hp = r3.maxHp = 9999; r3.guards = () => false;
for (let i = 0; i < 9 && !(P.attack && P.attack.key === 's5'); i++) { tap('Mouse0'); __run(0.3); }
__run(Math.max(0, 0.3 - P.attack.t)); hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.0, () => P.state === 'vThrowC'); out.c = { state: P.state }; hold('Mouse0', false); Input.mouse.b[0] = false; // (the game reads a held mouse button from Input.mouse, not the keys hold() sets)
for (let i = 0; i < 10; i++) { __run(0.1); if (i % 2 === 0) view(`c ${P.state} ${(i + 1) * 100}ms`, -Math.PI / 2, 9, 4, new V3(P.x, P.y + 1, P.z - 4)); }
out.c.hits = hits; await __sheet('vt_throws', 6);
return { out, errs: __errs.slice(0, 5) };
