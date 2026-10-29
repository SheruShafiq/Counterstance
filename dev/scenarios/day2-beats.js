// Day 2's beats (CS-030, js/day2.js) from the game's camera: --arg beat=morning (default): 06:02 at home, Clyde in with the cups, the talk
// held line by line, the news wall, the eyes held to the light, out into the morning.
//   node dev/tools/run.mjs dev/scenarios/day2-beats.js --size 1280x720 [--arg hero=clyde] [--arg phone=1]
// → dev/shots/d2_<hero>[_phone][_castB]_<beat>.png  ([--arg cast=B]: the cast's people, Try → The cast)
await import('/dev/drive.js');
if (ARGS.cast) Variant.v.cast = ARGS.cast; // (Try → The cast: B, the cast's people; this run only, not saved)
const hero = ARGS.hero || 'vee', tag = `d2_${hero}${ARGS.phone ? '_phone' : ''}${ARGS.cast ? '_cast' + ARGS.cast : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true);
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); info[n] = { line: Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i].text : (Dialogue.act && Dialogue.act.rows.join(' / ')) || null, ph: Day2.scene && Day2.scene.f.ph, state: Game.state }; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
const close = async (n, c, yaw, dist = 1.2, dy = 0.1) => { const prev = Game.state, cine = Cam.cine; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos: new V3(c.x + Math.sin(yaw) * dist, c.y + dy, c.z + Math.cos(yaw) * dist), look: c.clone(), fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot(n); Game.state = prev; Cam.cine = cine; };
const ph = () => Day2.scene && Day2.scene.f.ph;
if (ARGS.beat === 'street') { const f = () => Day2.scene && Day2.scene.f, H = () => f().halE; // beat 6, 18:00-18:17: the groceries, the hook onto the bridge, the stop, 18:17, Hal, the fight to his console and his fall, the module
  { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; } // (the script fights nobody: never killed)
  Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); __run(1.5); info.beat = Day2.beat(); await shot('street_in');
  hold('KeyW', true); until(() => Player.z < 60, 8); hold('KeyW', false); until(() => f().gave, 16); __run(1.2); await shot('street_hook'); info.grapple = Unlocks.has('grapple'); info.objHook = Campaign.objective();
  // the aim: a player's mouse up till the dot bites the bridge (the camera's yaw never touched); hold X, let go
  Player.x = 0; Player.z = 51; Player.y = 0; Player.vx = Player.vz = 0; __run(0.3); let aimed = null; for (let p = 0; p >= -0.9 && aimed === null; p -= 0.03) { Cam.pitch = p; __run(1 / 60); Player.updateAim(); if (Player.aim && Player.aim.ok && Player.aim.y > 7) aimed = +p.toFixed(2); } info.aimPitch = aimed;
  hold('KeyX', true); __run(0.2); await shot('street_aim'); hold('KeyX', false); __run(0.3); await shot('street_rope'); until(() => Player.onGround && Player.y > 6, 4); hold('KeyA', true); __run(1.2); hold('KeyA', false); __run(0.2); info.bridge = { y: +Player.y.toFixed(2), z: +Player.z.toFixed(1), hooked: !!f().hooked }; await shot('street_bridge');
  Cam.pitch = 0.05; Player.x = 0; Player.z = 31; Player.y = 0; Player.vy = 0; __run(0.3); hold('KeyW', true); until(() => f().ph === 'still', 6); hold('KeyW', false); __run(2.3); await shot('street_man'); __run(1.5); await shot('street_still'); info.clock16 = Campaign.clockText();
  until(() => f().ph === 'turn', 9); __run(0.15); await shot('street_flare'); __run(0.55); await shot('street_turn'); info.clock17 = Campaign.clockText(); info.shield = Unlocks.has('shield');
  until(() => f().plead, 12); __run(0.6); await shot('street_hal'); info.halCast = H() && H().fig && H().fig.constructor.name;
  until(() => f().ph === 'fight', 6); __run(1.6); await shot('street_fight'); info.fight = { alive: Enemies.list.filter((e) => e.alive).length, q: f().q.length };
  H().hp = H().maxHp * 0.45; __run(1.2); info.halPh = H().boss.ph; info.conArm = !!f().conArm; until(() => f().broke, 24); __run(0.12); await shot('street_conup'); __run(0.2); await shot('street_console'); info.punchShot = !!(Cam.cine && f().punch && !f().punch.done); __run(1.6); await shot('street_conback'); info.backInPlay = { state: Game.state, cine: !!Cam.cine }; info.broke = { at: +(f().conT || 0).toFixed(1) };
  __run(4); await shot('street_fight2'); info.fight2 = { alive: Enemies.list.filter((e) => e.alive).length, q: f().q.length, flyer: !!f().flyer };
  const h = H(); h.die({ dir: [1, 0], kind: 'recoil', power: 0.8 }); __run(0.6); await shot('street_down'); __run(1.4); await shot('street_face'); info.eyeBlue = '#' + f().halB.fig.eye.material.color.getHexString(); __run(1.6); await shot('street_brown'); info.eyeEnd = '#' + f().halB.fig.eye.material.color.getHexString(); __run(1.2); await shot('street_fall'); until(() => f().ph === 'talk', 8); __run(0.3); info.after = { alive: Enemies.list.filter((e) => e.alive).length, eye: '#' + f().halB.fig.eye.material.color.getHexString() };
  const B = f().halB; Player.x = B.x + 1.8; Player.z = B.z + 1.2; __run(0.5); { const m = Day2.scene.mate, t0 = Time.real; info.mate0 = m && +Math.hypot(m.x - B.x, m.z - B.z).toFixed(1); until(() => Dialogue.cur, 12); info.talkWait = +(Time.real - t0).toFixed(1); info.mate1 = m && [+Math.hypot(m.x - B.x, m.z - B.z).toFixed(1), !!m.act]; } await shot('street_kneel');
  for (let i = 0; i < 12 && Dialogue.cur; i++) { holdF(0.5); __run(0.9); if (i === 1) await shot('street_talk'); }
  until(() => f().ph === 'take', 3); info.take = f().ph; if (Player.hero === 'clyde') { Player.x = B.x + 1.0; Player.z = B.z + 0.6; __run(0.3); holdF(0.6); } else until(() => f().took, 8); __run(0.6); info.took = !!f().took; info.objHome = Campaign.objective();
  const ex = Campaign.def.exit; Player.x = ex[0]; Player.z = ex[1]; Player.y = World.groundAt(ex[0], ex[1]); __run(0.3); info.exit = Campaign.action(); Campaign.use(); __run(0.8); info.next = { place: Campaign.place, clock: Campaign.clockText() };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5), long: Dialogue.long };
}
if (ARGS.beat === 'walk') { const f = () => Day2.scene && Day2.scene.f; // beat 5, 12:17: the square's fight, the man down, his eyes, the talk and Clyde's lead, "It's 12:23.", the look, the roofs, the roof gives way, the slide
  Campaign.start({ v: 1, place: 'approach', stage: 1, clock: DAY2.WALK, explore: false, serial: 0 }); Player.x = 1.2; Player.z = 91; Player.y = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(2); info.waiting = Day2.scene.f.T < 5; Player.z = 79; __run(0.3);
  info.beat = Day2.beat(); __run(3); await shot('walk_square'); until(() => f().dropped, 8); __run(0.4); await shot('walk_drop'); until(() => f().ph === 'down', 10); __run(1); await shot('walk_drift');
  const A = f().A; Player.x = A.x + 1.2; Player.z = A.z + 1.6; __run(0.3); until(() => f().ph === 'stir', 4); __run(1.8); await shot('walk_eyes'); info.eye = '#' + A.fig.eye.material.color.getHexString();
  for (let i = 0; i < 14 && f().ph === 'stir'; i++) { if (Dialogue.cur) { holdF(0.5); __run(0.8); } else if (f().cur && f().cur.ph === 'job') { hold('KeyF', true); __run(1.2); if (i < 9 && !info.jobShot) { info.jobShot = true; await shot('walk_lead'); } __run(1.6); hold('KeyF', false); __run(0.6); } else __run(0.6); if (Dialogue.cur && /12:23/.test(Dialogue.cur.lines[Dialogue.cur.i].text)) await shot('walk_1223'); }
  until(() => f().ph === 'look', 12); __run(2.4); await shot('walk_look'); info.crowd = Day2.scene.f.crowd.map((w) => [+w.x.toFixed(1), +w.z.toFixed(1), !!w.turned]); until(() => f().ph === 'roofs', 6); __run(0.6); info.objective = Campaign.objective();
  Player.x = 13.6; Player.z = 70.6; Player.y = 4.3; Player.vy = 0; Player.yaw = Math.PI; Cam.yaw = 0; hold('KeyW', true); until(() => f().fell, 4); tap('KeyC'); // (the camera never touched: a player who does nothing special, HQ's bar)
  info.armed = Player.slideArmed; __run(0.12); await shot('walk_roof');
  until(() => Player.onGround || Player.state === 'slide', 2); info.onSlope = { y: +Player.y.toFixed(2), state: Player.state }; __run(0.2); await shot('slide_1'); __run(0.3); await shot('slide_2'); info.slideMid = { z: +Player.z.toFixed(1), x: +Player.x.toFixed(1), y: +Player.y.toFixed(2), state: Player.state, v: +Math.hypot(Player.vx, Player.vz).toFixed(1) }; __run(0.4); await shot('slide_3'); hold('KeyW', false); info.slide = Unlocks.has('slide'); until(() => f().landed, 4); __run(0.6); await shot('walk_landed'); info.after = { y: +Player.y.toFixed(2), ph: f().ph };
  const ex = Campaign.def.exit; Player.x = ex[0]; Player.z = ex[1]; Player.y = World.groundAt(ex[0], ex[1]); __run(0.3); info.exit = Campaign.action(); Campaign.use(); __run(0.8); info.next = { place: Campaign.place, clock: Campaign.clockText() };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5), long: Dialogue.long };
}
if (ARGS.beat === 'priest') { // beat 4, 11:10: the priest at the door, never in; the talk held line by line; the hymn sheet on the shelf; "Still your own."; out for parts
  const f = () => Day2.scene && Day2.scene.f; Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.PRIEST, explore: false, serial: 0 }); Player.x = 2.4; Player.z = 21.5; Player.y = 0; Player.yaw = 0; Cam.yaw = Math.PI; __run(1);
  info.beat = Day2.beat(); until(() => f() && f().ph === 'talk', 25); __run(0.8); await shot('priest_door');
  for (let i = 0; i < 20 && Dialogue.cur; i++) { holdF(0.5); __run(1); if (i === 3) await shot('priest_souls'); if (i === 7) await shot('priest_scripture'); if (i === 12) await shot('priest_chapel'); }
  until(() => f().sheet.visible, 4); __run(0.4); await shot('priest_sheet'); await close('hymn', Day2.scene.f.shelf.clone(), Math.PI + 0.2, 1.1, 0.6);
  until(() => f().ph === 'gone', 10); __run(2); await shot('still_your_own'); info.minZ = +f().priest.z.toFixed(2);
  until(() => f().out, 14); const ex = Campaign.def.exit; Player.x = ex[0]; Player.z = ex[1]; Player.y = World.groundAt(ex[0], ex[1]); __run(0.3); info.exit = Campaign.action(); info.objective = Campaign.objective(); Campaign.use(); __run(0.8); info.after = { place: Campaign.place, clock: Campaign.clockText() };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5), long: Dialogue.long };
}
if (ARGS.beat === 'garage') { const f = () => Day2.scene && Day2.scene.f; // beat 3, 09:30: the garage; each customer in, served (HOLD F), the talk held, the job held, out; the news wall; on to 11:10
  Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.GARAGE, explore: false, serial: 0 }); Player.x = 5.2; Player.z = 7; Player.y = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(1.5); await shot('garage_in');
  if (ARGS.time) { // the garage's cost at its busiest (a customer in, the props): against without (in turns, gl.finish)
    until(() => f() && f().cur && f().cur.ph === 'wait', 30); const gl = R.renderer.getContext(), ms = { scene: [], bare: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, S = Day2.scene;
    for (let r = 0; r < 6; r++) for (const k of ['scene', 'bare']) { const v = k === 'scene'; for (const q of S.kids) q.fig.setVisible(v); for (const m of S.mesh) m.visible = v; if (S.f.cur) S.f.cur.w.fig.setVisible(v); __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
    return { scene: med(ms.scene), bare: med(ms.bare), px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
  }
  info.served = [];
  for (const id of ['tobias', 'hal', 'noor']) {
    until(() => f().cur && f().cur.id === id && f().cur.ph === 'wait', 30); Player.x = 5.4; Player.z = 5.6; Player.yaw = Math.PI; Cam.yaw = 0.25; __run(0.6); await shot(id + '_wait');
    holdF(0.5); for (let i = 0; i < 8 && f().cur.ph === 'talk'; i++) { holdF(0.5); __run(0.9); if (i === 1) await shot(id + '_talk'); }
    until(() => f().cur.ph === 'job', 4); hold('KeyF', true); __run(1.6); await shot(id + '_job');
    { const K = f().cur, D = Day2.FOLK[id], Wk = Day2.heroB(D.hero), X = Day2.work(K), Dg = (r) => Math.round(r * 57.2958); // (the worker's hands by the numbers: on the thing, the elbows bent, inside the arm)
      if (X && Wk && Wk.J) { const J = Wk.J, arm = (sh, el, ha) => ({ elbow: Dg(sh.clone().sub(el).angleTo(ha.clone().sub(el))), reach: +sh.distanceTo(ha).toFixed(3) }); info[id + '_work'] = { worker: Wk === Player ? 'player' : 'other', hands: X.hands.map((T) => +Math.min(J.haL.distanceTo(T), J.haR.distanceTo(T)).toFixed(3)), L: arm(J.shL, J.elL, J.haL), R: arm(J.shR, J.elR, J.haR), arm: +((Wk.build.ua + Wk.build.fa) * (Wk.scale || 1)).toFixed(3), cine: !!Cam.cine };
        const c = X.at.clone().lerp(J.neck, 0.35); await close(id + '_work_front', c, Math.atan2(J.neck.x - X.at.x, J.neck.z - X.at.z) + Math.PI / 2, 0.9, 0.1); await close(id + '_work_3q', c, Math.atan2(J.neck.x - X.at.x, J.neck.z - X.at.z) + Math.PI / 4, 0.9, 0.15); }
      const w = K.w, c = new V3((w.x + Player.x) / 2, 1.4, (w.z + Player.z) / 2); await close(id + '_close', c, -1.15, 4.2, 0.35); } until(() => f().cur.jobDone, 4); hold('KeyF', false); __run(0.5); await shot(id + '_done');
    const rows = Dialogue.act ? Dialogue.act.rows.slice() : null; until(() => f().cur && f().cur.ph === 'after', 3);
    for (let i = 0; i < 14 && f().cur && f().cur.ph === 'after'; i++) { holdF(0.5); __run(0.9); if (i === 2) await shot(id + '_after'); }
    info.served.push({ id, rows, ph: f().cur && f().cur.ph }); }
  until(() => !f().cur, 10); { const c = new V3(0, 2.5, -9.78); await close('news', c, 0, 3.4, -0.5); await close('jar', new V3(8, 2.1, 0), 0.3, 1.6, 0.3); await close('print', new V3(-9, 2.6, -1.05), 0.2, 2.6, 0.2); }
  until(() => Campaign.clock >= DAY2.PRIEST || !Day2.scene, 8); info.after = { clock: Campaign.clockText(), beat: Day2.beat(), objective: Campaign.objective(), long: Dialogue.long };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
if (ARGS.beat === 'yard') { // beat 2, 06:40: out of the house to the Playground, the mark, the pipe at Vee's back and the watchdog's parry, the talk, the throw back, sparring
  Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.AFTER, explore: false, serial: 0 }); __run(0.6); const ex = Campaign.def.exit; Player.x = ex[0]; Player.z = ex[1]; Player.y = World.groundAt(ex[0], ex[1]); __run(0.3); info.homeExit = Campaign.action(); Campaign.use(); __run(1.2);
  const f = () => Day2.scene && Day2.scene.f; await close('robot', new V3(8.6, 0.3, 41.5), Math.PI * 0.75, 3.6, 1.6); await close('sign', new V3(-2.6, 3.5, 44.05), 0.15, 2.6, -0.4);
  info.yard = { place: Campaign.place, clock: Campaign.clockText(), beat: Day2.beat(), banner: Game.banner && Game.banner.text, objective: Campaign.objective() }; await shot('yard_in');
  const vee = Player.hero === 'vee', p0 = Combat.stats.parries, hp0 = Player.hp;
  if (vee) { Player.x = f().mark.x; Player.z = f().mark.z; Player.yaw = 0; Cam.yaw = Math.PI; __run(1.2); await shot('mark'); Cam.yaw = 0; __run(0.2); until(() => f().pipe, 12); __run(0.45); await shot('pipe_in'); until(() => !f().pipe || f().pipe.pressed, 3); __run(2 / 60); await shot('parried'); __run(0.25); await shot('parried_after'); until(() => !f().pipe, 3); }
  else { until(() => Day2.scene.mate && Math.hypot(Day2.scene.mate.x - f().mark.x, Day2.scene.mate.z - f().mark.z) < 0.4, 8); Player.x = f().post.x; Player.z = f().post.z; Player.yaw = 0; Cam.yaw = Math.PI; __run(1); await shot('mark'); until(() => Dialogue.offerOn, 4); hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(0.4); await shot('pipe_in'); until(() => !f().pipe, 3); await shot('parried'); }
  info.first = { parries: Combat.stats.parries - p0, hp: [hp0, Player.hp], ph: f().ph };
  for (let i = 0; i < 8 && Dialogue.cur; i++) { holdF(0.5); __run(1); if (i === 1) await shot('watchdog'); }
  until(() => f().ph === 'back', 4); const p1 = Combat.stats.parries;
  if (vee) { until(() => Dialogue.offerOn, 4); hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(0.4); await shot('back_in'); } else { until(() => f().pipe, 4); __run(0.4); await shot('back_in'); }
  until(() => !f().pipe, 3); __run(0.05); await shot('back_parried'); info.second = { parries: Combat.stats.parries - p1, ph: f().ph };
  until(() => f().done, 4); __run(5); info.free = { objective: Campaign.objective(), spar: (f().spar || []).length, box: Dialogue.asides.map((a) => a.text) }; await shot('spar');
  const ex2 = Campaign.def.exit; Player.x = ex2[0]; Player.z = ex2[1]; Player.y = World.groundAt(ex2[0], ex2[1]); __run(0.3); info.yardExit = Campaign.action(); Campaign.use(); __run(0.8); info.after = { place: Campaign.place, clock: Campaign.clockText() };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.MORNING, explore: false, serial: 0 }); __run(1.2); await shot('in');
until(() => ph() === 'talk', 10); __run(1.2); await shot('talk');
if (ARGS.time) { // the scene's cost: the frame with its bodies and props against without (in turns, gl.finish)
  const gl = R.renderer.getContext(), ms = { scene: [], bare: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, S = Day2.scene;
  for (let r = 0; r < 6; r++) for (const k of ['scene', 'bare']) { const v = k === 'scene'; for (const q of S.kids) q.fig.setVisible(v); for (const m of S.mesh) m.visible = v; __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
  return { scene: med(ms.scene), bare: med(ms.bare), px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
}
for (let i = 0; i < 8 && ph() === 'talk'; i++) { holdF(0.5); __run(0.9); if (i === 3) await shot('talk_drinks'); }
until(() => ph() === 'news', 4); __run(2); await shot('news');
until(() => ph() === 'talk2', 6); __run(1); for (let i = 0; i < 7 && ph() === 'talk2'; i++) { holdF(0.5); __run(0.9); if (i === 3) await shot('talk_split'); }
until(() => ph() === 'eyes', 4); __run(0.5); await shot('eyes_offer'); hold('KeyF', true); __run(1.4); await shot('eyes_half'); until(() => Day2.scene.f.read, 6); hold('KeyF', false); await shot('eyes_brown');
{ // the eyes by the numbers (HQ's gate: the elbows inside the arm's reach, the necks inside their limits), then clay at 0.7 m (a camera layer of the two bodies)
  const f = Day2.scene.f, C = f.C, V = f.V, D = (r) => Math.round(r * 57.2958), chin = (b) => b.J.head.clone().lerp(b.J.neck, 0.55).addScaledVector(b.J.faceF || b.J.cF, 0.06);
  const arm = (a, b) => { const T = chin(b), l = a.J.haL.distanceTo(T) < a.J.haR.distanceTo(T), ha = l ? a.J.haL : a.J.haR, el = l ? a.J.elL : a.J.elR, sh = l ? a.J.shL : a.J.shR; return { hand: l ? 'L' : 'R', toChin: +ha.distanceTo(T).toFixed(3), elbow: D(sh.clone().sub(el).angleTo(ha.clone().sub(el))), reach: [+sh.distanceTo(ha).toFixed(3), +((a.build.ua + a.build.fa) * (a.scale || 1)).toFixed(3)], neck: [D(a.anim.pose.hdP || 0), D(a.anim.pose.hdY || 0)], heads: +a.J.head.distanceTo(b.J.head).toFixed(2) }; };
  info.eyes = { clyde: arm(C, V), vee: arm(V, C) };
  const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide }); for (const k of [C, V]) k.fig.group.traverse((o) => o.layers.enable(7));
  const c = C.J.head.clone().lerp(V.J.head, 0.5).add(new V3(0, -0.18, 0)), bg0 = R.scene.background, fog0 = R.scene.fog, act0 = Dialogue.act; Dialogue.act = null; // (the box off for the clay: the bodies only)
  for (const [n, a] of [['front', 0], ['3q', Math.PI / 4], ['side', Math.PI / 2], ['her_side', -Math.PI / 3]]) { R.camera.layers.set(7); R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; await close('eyes_clay_' + n, c, a, 0.85, 0.12); R.camera.layers.set(0); R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; }
  await close('eyes_lit_3q', c, Math.PI / 4, 0.9, 0.05); Dialogue.act = act0;
}
until(() => ph() === 'talk3', 4); __run(0.8); for (let i = 0; i < 5 && ph() === 'talk3'; i++) { holdF(0.5); __run(0.9); if (i === 2) await shot('test_thing'); }
until(() => Day2.scene && Day2.scene.f.placed, 6); __run(1.5); info.after = { beat: Day2.beat(), objective: Campaign.objective(), state: Game.state, clock: Campaign.clockText(), p: [Player.x, Player.y, Player.z].map((v) => +v.toFixed(1)) }; await shot('free');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
