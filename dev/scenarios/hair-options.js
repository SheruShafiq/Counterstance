// Vee's hair options side by side with what the player sees: the play camera and the side, wider than hair-motion's close-up so the whole
// fall shows, standing, at a run and at a sprint, and from behind (2026-10-17, the user: "give me some options to choose from").
//   node dev/tools/run.mjs dev/scenarios/hair-options.js --arg v=veeHair:C --arg name=C_crop   (one sheet per option: dev/shots/hairopt_<name>.png)
//   node dev/tools/run.mjs dev/scenarios/hair-options.js --arg cmp=B,C --arg name=fuller_vs_crop   (the options in rows, the play camera; --arg side=1 adds the side beside each)
const P = Player;
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(ARGS.hero || 'vee', true); place(-95, 7, 0); __run(1.0); window.__cells = []; Cam.yaw = P.yaw + Math.PI;
const play = (label) => { Game.draw(0); const H = P.J.head; __cell(label + ' · play', H.x, H.y - 0.3, H.z, 300); };
const side = (label, a0 = -Math.PI / 2, d = 1.9) => { const H = P.J.head, a = P.yaw + a0, c = R.camera; c.position.set(H.x + Math.sin(a) * d, H.y - 0.05 + (Math.abs(a0) > 3 ? 0.45 : 0), H.z + Math.cos(a) * d); c.lookAt(H.x, H.y - 0.25, H.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, H.x, H.y - 0.25, H.z, 420); };
// (--arg cmp=B,C: the options in rows, the play camera only, at a stand, a run and a sprint: one picture to choose from, 2026-10-17)
if (ARGS.cmp) { for (const k of String(ARGS.cmp).split(',')) { Variant.set('veeHair', k); place(-95, 7, 0); __run(1.0); Cam.yaw = P.yaw + Math.PI; const nm = Variant.label('veeHair');
    const pc = (label) => { Game.draw(0); const H = P.J.head; __cell(`${nm} · ${label}`, H.x, H.y - 0.3, H.z, 240); if (ARGS.side) side(`${nm} · ${label} · side`); };
    pc('standing'); hold('KeyW', true); __run(0.9); pc('run'); tap('ShiftLeft'); __run(1.0); pc('sprint'); hold('KeyW', false); __run(1.2); }
  await __sheet(`hairopt_${ARGS.name || 'cmp'}`, ARGS.side ? 6 : 3); return { errs: __errs.slice(0, 3) }; }
play('standing'); side('standing · side'); side('standing · behind', Math.PI);
hold('KeyW', true); __run(0.9); play('run'); side('run · side'); __run(0.13); side('run · side 2');
tap('ShiftLeft'); __run(1.0); play('sprint'); side('sprint · side'); __run(0.13); side('sprint · side 2'); __run(0.1); side('sprint · behind', Math.PI);
hold('KeyW', false); __run(0.25); side('stopping · side');
await __sheet(`hairopt_${ARGS.name || 'x'}`, 6);
return { errs: __errs.slice(0, 3) };
