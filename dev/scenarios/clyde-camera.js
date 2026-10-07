// Clyde's facing and his parry camera (FB-418, 2026-10-07; the user: "he's always facing in the direction of the camera ... work more like
// Fortnite/PUBG"; "I like the idea of camera easing on parry ... and the accountage for the flurry"). Checks: running out of a fight he
// faces where he goes; a shot turns him to the crosshair fast; 1.5 s later he's free again; through a dancer's flurry the camera eases over
// his left shoulder once and back once (no wobble), and the view's direction (where the crosshair points) never moves. Frames of the beat.
//   node dev/tools/run.mjs dev/scenarios/clyde-camera.js
const P = Player; Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Variant.set('clydeKit', 'heavy'); P.setHero('clyde', true); place(-95, 7, 0); Cam.yaw = Math.PI; __run(0.6);
const deg = (a) => Math.round(a * 57.3), camYaw = () => Math.atan2(-Math.sin(Cam.yaw), -Math.cos(Cam.yaw)), out = {};
// 1. run to his right (D), out of a fight: he should face the way he runs, not the camera
hold('KeyD', true); __run(1.2); out.runRight = { yawOffCamera: deg(wrapAngle(P.yaw - camYaw())), fighting: !!P.fighting };
// 2. a shot while running right: he turns to the crosshair
tap('Mouse0'); let t = 0; __run(0.4, () => { if (!t && Math.abs(wrapAngle(P.yaw - camYaw())) < 0.1) t = Time.game; }); const t0 = Time.game - 0.4;
out.shot = { turnedMs: t ? Math.round((t - t0) * 1000) : null, yawOffCamera: deg(wrapAngle(P.yaw - camYaw())), fighting: !!P.fighting };
__run(2.2); out.after2s = { yawOffCamera: deg(wrapAngle(P.yaw - camYaw())), fighting: !!P.fighting }; hold('KeyD', false); __run(0.4);
// 3. the parry beat through a dancer's eight cuts
place(-95, 7, Math.PI); P.vx = P.vz = 0; __run(0.3); const e = Enemies.spawn('dancer', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; P.faceTo(e.x, e.z); Cam.yaw = P.yaw + Math.PI; __run(0.4);
window.__auto = true; const f0 = new THREE.Vector3(); R.camera.getWorldDirection(f0); const sh = []; let maxTurn = 0, ups = 0, downs = 0, last = 0, dir = 0;
e.startHundred(8); window.__cells = [];
__run(2.2, (i) => { const f = new THREE.Vector3(); R.camera.getWorldDirection(f); maxTurn = Math.max(maxTurn, Math.acos(Math.min(1, f.dot(f0))) * 57.3); const b = Cam.beat || 0; const d = Math.sign(b - last); if (Math.abs(b - last) > 0.002) { if (d > 0 && dir <= 0) ups++; if (d < 0 && dir >= 0) downs++; dir = d; } last = b; if (i % 4 === 0) sh.push(+b.toFixed(2)); if (i % 12 === 0 && window.__cells.length < 12) { Game.draw(0); __cell(`beat ${b.toFixed(2)}`, P.x, P.y + 1.2, P.z, 900); } });
window.__auto = false;
out.beat = { peak: Math.max(...sh), easedOut: ups, cameBack: downs, viewTurnedDeg: +maxTurn.toFixed(1), trace: sh.join(' ') };
await __sheet('clyde_camera', 6);
return out;
