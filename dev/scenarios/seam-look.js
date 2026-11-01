// The works' seam from the play camera (the playthrough lane's sheet, 2026-11-01, shots 55-56: the camera behind Vee at the seam's prompt stood in
// the hung BRACES sign): from the 01:40 save, walked to the scorch, its talk held through, then to the seam's prompt, the play camera; the two-shot after.
//   node dev/tools/run.mjs dev/scenarios/seam-look.js --size 1280x720 [--arg hero=clyde] → dev/shots/seamlook_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = {};
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`seamlook_${hero}_${n}`); out.push(n); };
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { Cam.yaw += wrap(Math.atan2(x - Cam.pos.x, z - Cam.pos.z) - camF()) * 0.5; };
const goTo = (x, z, maxS = 25, r = 0.9) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const W = () => Chapter4.scene && Chapter4.scene.f;
Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: 0 }); __run(1);
goTo(-6, 20, 30, 1.2); goTo(-10.6, 13.2, 20, 0.6); __run(0.4); if (hero === 'clyde') holdF(0.6);
until(() => Dialogue.cur, 10); for (let i = 0; i < 8 && Dialogue.cur; i++) { holdF(0.5); __run(0.5); }
until(() => W() && W().ph === 'seam', 6); if (hero === 'vee') { goTo(-10.9, 14.4, 10, 0.5); __run(1.6); }
info.at = [+P.x.toFixed(1), +P.z.toFixed(1), +Cam.pos.x.toFixed(1), +Cam.pos.y.toFixed(1), +Cam.pos.z.toFixed(1)]; { const f = W(), q = f.camAt && f.camAt[3], m = Chapter4.scene.mate; info.spot3 = q && [q.x, q.y, q.z].map((v) => +v.toFixed(2)); info.mate = m && [+m.x.toFixed(2), +m.z.toFixed(2)]; } await shot('prompt');
if (hero === 'vee') holdF(0.6); until(() => Dialogue.cur, 12); __run(1.2); info.cine = !!Cam.cine; await shot('twoshot');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
