// Vee's motion pass, round 3 (CS-207, 2026-10-09): the standing charge (backstep held into the load, released into the rush), the pressure in
// her legs on it and on the charge jump's coil, the wife's dive landing, the split (a gunner's bullet met edge-on). Sheet: dev/shots/vc_charge.png
const P = Player, V3 = THREE.Vector3; Variant.set('veeMotion', 'on'); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); P.setHero('vee', true);
const side = (label, a = -Math.PI / 2, D = 4.2, h = 0.4) => { const T = new V3(P.x, P.y + 0.8, P.z), y = P.yaw + a, c = R.camera; c.position.set(T.x + Math.sin(y) * D, T.y + h, T.z + Math.cos(y) * D); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 560); };
const out = {};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; P.setHero('vee', true);
place(-95, 7, Math.PI); P.yaw = Math.PI; __run(0.5); P.vm = null; P.vGrip = 2; Combat.debt = 6;
hold('ShiftLeft', true); const st = []; for (let i = 0; i < 8; i++) { __run(0.15); st.push(P.state + ':' + (P.vm && P.vm.loadL ? P.vm.loadL.c.toFixed(2) : '-')); if (i % 2) side(`load ${(i + 1) * 150}ms`); }
hold('ShiftLeft', false); hold('KeyW', true); __run(0.25); out.load = { states: st, after: P.state, speed: +Math.hypot(P.vx, P.vz).toFixed(1), rush: P.rush }; side('released'); hold('KeyW', false);
place(-95, 7, Math.PI); P.yaw = Math.PI; __run(0.5); hold('Space', true); for (let i = 0; i < 3; i++) { __run(0.4); side(`coil ${(i + 1) * 400}ms`, -0.6); } hold('Space', false); __run(1.2);
place(-95, 7, Math.PI); P.yaw = Math.PI; P.y += 14; P.apexY = P.y; P.onGround = false; P.vy = 0; __run(0.1); hold('KeyC', true); __run(1.4, () => P.state === 'heroLand'); hold('KeyC', false); __run(0.15); out.land = { state: P.state, phase: P.landPhase }; side('dive landing', -0.6); side('dive landing · side'); side('dive landing · behind', Math.PI, 4.2, 1.2); __run(1.5);
const g = __stage('gunner', 0, -8); __auto = true; P.vm = null; P.vGrip = 2; let n = 0; const of = VeeMove.flick.bind(VeeMove); VeeMove.flick = (...a) => { const r = of(...a); if (r) { n++; } return r; };
__run(6, () => { if (n && !out.split) { out.split = n; __run(0.02); side('split'); side('split · behind', Math.PI, 4.2, 1); } }); __auto = false; out.splits = n;
await __sheet('vc_charge', 4); return { out, errs: __errs.slice(0, 5) };
