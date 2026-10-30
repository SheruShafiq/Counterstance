// Day 3 01:40, the outer works (CS-030, js/chapter4.js on the world-look lane's place): from the game's cameras, solo, as Vee or Clyde: the
// arrival (the card), the walk between the braces, the scorch mark (Clyde's hand on it), the talk, the seam (Vee's hand on it), "It used to
// be a joke.", on toward the far exit.
//   node dev/tools/run.mjs dev/scenarios/works-scene.js --size 1280x720 [--arg hero=clyde]
// → dev/shots/works_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `works_${hero}`, out = [], info = {};
Settings.set('hero', hero); Player.setHero(hero, true);
const f = () => Chapter4.scene && Chapter4.scene.f;
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); info[n] = { ph: f() && f().ph, line: Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i].text : null, offer: Dialogue.offerOn && Dialogue.offerOn.label, obj: Campaign.objective() }; };
const view = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot(n); Game.state = prev; Cam.cine = null; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: 0 }); __run(0.6); await shot('arrive');
hold('KeyW', true); __run(3); hold('KeyW', false); __run(0.3); await shot('walk');
Player.x = -9.6; Player.z = 15.5; Player.y = 0; Player.yaw = Math.PI * 0.75; __run(0.6); await shot('near');
if (hero === 'clyde') { Player.x = -10.7; Player.z = 13; Player.y = 0; __run(0.3); await shot('touch_offer'); holdF(0.5); }
until(() => Dialogue.cur, 15); __run(1.2); await view('scorch', new V3(-9.9, 1.9, 15.6), new V3(-11.6, 1.9, 12.6));
for (let i = 0; i < 8 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); } until(() => f().ph === 'seam', 4);
if (hero === 'vee') { Player.x = -10.7; Player.z = 14.6; Player.y = 0; __run(0.4); await shot('seam_offer'); holdF(0.5); }
until(() => Dialogue.cur, 8); __run(1.2); await view('seam', new V3(-9.9, 1.9, 11.6), new V3(-11.6, 1.8, 14.4));
for (let i = 0; i < 4 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); } await shot('joke');
for (let i = 0; i < 6 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); } until(() => f().ph === 'on', 4); __run(0.5); await shot('on');
info.end = { ph: f().ph, obj: Campaign.objective() };
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
