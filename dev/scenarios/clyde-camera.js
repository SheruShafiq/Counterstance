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
// 3. running right and blasting with Shift every 0.5 s (how he moves): he should keep facing his run, never flip to the camera and back
const flips = (sec, each) => { let n = 0, was = null, f = 0; __run(sec, (i) => { if (each) each(i); const off = Math.abs(wrapAngle(P.yaw - camYaw())), st = off < 0.35 ? 'cam' : off > 1.0 ? 'run' : was; if (was && st !== was) n++; if (st) was = st; f++; }); return n; };
place(-95, 7, 0); Cam.yaw = Math.PI; P.vx = P.vz = 0; P.fightAt = -9; __run(0.5); hold('KeyD', true); __run(0.6);
out.blastRun = { flips: flips(3, (i) => { if (i % 60 === 0) tap('ShiftLeft'); }), fighting: !!P.fighting };
// 4. running right and shooting every 0.4 s: he should face the crosshair the whole time (one turn in, none back)
out.shootRun = { flips: flips(3, (i) => { if (i % 48 === 0) tap('Mouse0'); }), yawOffCamera: deg(wrapAngle(P.yaw - camYaw())) };
// sprinting and shooting once a second: one turn in, none back
P.sprint = true; out.sprintShoot = { flips: flips(3, (i) => { P.sprint = true; if (i % 60 === 0) tap('Mouse0'); }) };
hold('KeyD', false);
// 5. the camera on a parry: it must not move any more (the beat is gone)
place(-95, 7, Math.PI); P.vx = P.vz = 0; __run(0.3); const e = Enemies.spawn('dancer', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; P.faceTo(e.x, e.z); Cam.yaw = P.yaw + Math.PI; __run(0.4);
window.__auto = true; let sh0 = Cam.shoulder, shMax = 0; e.startHundred(8); __run(2.2, () => { shMax = Math.max(shMax, Math.abs(Cam.shoulder - sh0)); }); window.__auto = false;
out.parryCamera = { shoulderMovedM: +shMax.toFixed(3) };
return out;
