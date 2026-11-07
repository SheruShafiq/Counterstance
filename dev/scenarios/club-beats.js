// The club's beats (CS-035, js/club.js) from the game's camera: --arg beat=dance (default): the floor's offer, HOLD F · MOTOR OFF, the dance,
// a cup and its parry; --arg time=1 the frame's cost with the crowd against the club empty (in turns, gl.finish).
//   node dev/tools/run.mjs dev/scenarios/club-beats.js --size 1280x720 [--arg hero=clyde] [--arg phone=1] [--arg time=1]
// → dev/shots/club_<hero>[_phone]_<beat>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `club_${hero}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true);
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const close = async (n, c, yaw, dist = 1.6, dy = 0.2) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos: new V3(c.x + Math.sin(yaw) * dist, c.y + dy, c.z + Math.cos(yaw) * dist), look: c.clone(), fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot(n); Game.state = prev; Cam.cine = null; };
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1.0); await shot('door');
info.crowd = { near: Club.scene.near.length, far: Club.scene.far.F };
if (ARGS.time && ARGS.beat !== 'separation') {
  const gl = R.renderer.getContext(), ms = { crowd: [], empty: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, S = Club.scene;
  Player.z = 8; __run(0.5); if (ARGS.beat === 'wrong') { Club.turn(S); S.cupT = 99; for (let i = 0; i < 14; i++) Club.taken(S); __run(0.3); } for (let r = 0; r < 6; r++) for (const k of ['crowd', 'empty']) { const vis = k === 'crowd'; for (const w of S.near) w.fig.setVisible(vis); for (const m of S.mesh) m.visible = vis; __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
  return { crowd: med(ms.crowd), empty: med(ms.empty), all: ms, info, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
}
if (ARGS.beat === 'police') { // beat 6: the police wave (from its checkpoint), their eyes turning, the Counters in the box, the Flame Dance's first use staged, the wall, Pod Row
  { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; } // (the script doesn't fight: never killed)
  const kill = () => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); };
  Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0, got: ['flameDance'] }); Player.x = 0; Player.z = 8; Player.yaw = 0; Cam.yaw = Math.PI; __run(1.2); info.arrive = { stage: Campaign.stage, alive: Enemies.list.filter((e) => e.alive).length, box: Dialogue.asides.map((a) => a.text) }; await shot('police_arrive'); // (on the floor, facing the door they come in by)
  until(() => Enemies.list.some((e) => e.alive && e.cop && e.cop.t >= 1.4), 6); __run(0.3); await shot('police_blue');
  Combat.debt = 7; __run(0.5); info.c1 = Dialogue.asides.map((a) => a.text); await shot('counter_box');
  Combat.debt = 14; __run(3.5); info.c2 = Dialogue.asides.map((a) => a.text); await shot('flame_box');
  info.unlock = typeof Unlocks !== 'undefined' ? { has: Unlocks.has('flameDance'), fresh: Unlocks.fresh && Unlocks.fresh.has('flameDance'), on: Unlocks.on } : null;
  const n0 = Enemies.list.filter((e) => e.alive).length; hold('KeyE', true); __run(0.8); await shot('gather'); hold('KeyE', false); __run(0.12); info.dance = { form: Game.release && Game.release.form, slow: (Club.scene.slow || []).length, targets: Game.release && Game.release.targets ? Game.release.targets.filter((e) => (Club.scene.slow || []).includes(e)).length + '/' + Game.release.targets.length : null, fd: !!Club.scene.fd, dark: +FX.dark.toFixed(2), banner: Game.banner && Game.banner.text }; await shot('second_blackout');
  for (let i = 0; i < 6; i++) { tap('Mouse0'); __run(0.25); } await shot('dance_cuts'); __run(2);
  for (let g = 0; g < 40 && Campaign.stage !== 4; g++) { kill(); __run(0.5); } __run(0.8); info.out = { stage: Campaign.stage, box: Dialogue.asides.map((a) => a.text), objective: Campaign.objective() }; await shot('breakout_box');
  { const S = Club.scene; if (!(S.sp && S.sp.mate)) { S.sp = S.sp || {}; S.sp.mate = new Kid(Club.otherHero(), 'adult', { x: 1.3, y: 0, z: -31.8, yaw: Math.PI, world: true }); } } // (the other at your side: the live flow's; a restore here has none)
  Player.x = -0.4; Player.z = -32.3; Player.y = 0; Player.vx = Player.vz = 0; Player.yaw = Math.PI; Cam.yaw = 0; __run(1.2); await shot('wall_pair');
  hold('Mouse0', true); Input.mouse.b[0] = true; __run(0.9); await shot('wall_gather'); { const c = new V3((Player.x + 1.3) / 2, 1.2, -32.2); await close('wall_gather_side', c, -Math.PI / 2 - 0.35, 5.2, 0.5); } Input.mouse.b[0] = false; hold('Mouse0', false); // (the harness holds a mouse button through Input.mouse)
  __run(1 / 60 * 6); await shot('wall_hit'); __run(0.15); await shot('wall_break'); await close('wall_crater', new V3(Player.x, 1.6, -33.9), Math.PI * 0.05, 3.5, 0.2); __run(0.5); info.wall = { open: Club.wallOpen(), through: !!Club.scene.po.through, gone: [-6, -3, 0, 3, 6].filter((x) => !World.solidAt(x, 1.5, -34)) }; await shot('wall_open'); await close('wall_side', new V3(0.4, 1.6, -33.4), -Math.PI / 2, 5, 0.6);
  if (!info.wall.open) { TownStructure.hit(0, 1.5, -34, 1.6, 4); __run(0.6); info.wall.forced = true; }
  hold('KeyW', true); __run(0.9); await shot('burst'); __run(0.6); hold('KeyW', false); await close("wall_after", new V3(0, 2, -34), Math.PI + 0.15, 6, 0.6);
  Player.x = 0; Player.z = -37; Player.y = 0; __run(0.3); info.action = Campaign.action(); Campaign.use(); __run(1.2); info.after = { place: Campaign.place }; await shot('pod_row');
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
if (ARGS.beat === 'reunion') { // beat 5: from the separation's checkpoint (each step's enemies cut by the script), the floor's fight, finding the other, the words, HEAL, the other down, REVIVE
  const S = Club.scene, kill = () => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); };
  Campaign.start({ v: 1, place: 'club', stage: 1, clock: 87430, explore: false, serial: 0 }); __run(0.5);
  for (let g = 0; g < 40 && !(Club.scene.sp && Club.scene.sp.ph === 'find'); g++) { kill(); __run(0.8); } const A = Club.scene.sp; { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; } __run(1.5); info.find = { ph: A.ph, alive: Enemies.list.filter((e) => e.alive).length, mate: !!A.mate, objective: Campaign.objective(), box: Dialogue.asides.map((a) => a.text) }; await shot('find');
  const m = A.mate; Player.x = m.x + 1.6 * Club.side(); Player.y = 0; Player.z = m.z + 3; Player.vx = Player.vz = 0; __run(0.2); hold('KeyW', true); until(() => A.ph === 'met', 4); hold('KeyW', false); __run(1.2); info.met = { ph: A.ph, box: Dialogue.asides.map((a) => a.text) }; await shot('met');
  { const c = new V3((m.x + Player.x) / 2, 1.3, (m.z + Player.z) / 2); await close('met_close', c, Math.atan2(Player.x - m.x, Player.z - m.z) + Math.PI / 2, 3.2, 0.3); }
  until(() => A.healSaid, 8); __run(0.8); await shot('heal_say'); Player.hp = Player.maxHp * 0.5; const hp0 = Player.hp, w0 = Combat.debt; let taps = 0; for (; taps < 8 && !A.healed; taps++) { tap('KeyQ'); __run(0.5); } __run(1); info.heal = { taps, state: Player.state, healed: A.healed, hp: [hp0, Player.hp], weight: [w0, Combat.debt] }; await shot('healed');
  until(() => A.ph === 'down', 22); Player.x = m.x + 4; Player.z = m.z + 2; __run(1.2); info.down = { ph: A.ph, objective: Campaign.objective(), box: Dialogue.asides.map((a) => a.text) }; await shot('down');
  { const c = new V3(m.x, 0.5, m.z); await close('down_close', c, 0.6, 2.4, 0.9); }
  for (let i = 0; i < 54; i++) { Player.x = m.x + 1.2; Player.z = m.z + 0.6; __run(1 / 60); } await shot('reviving'); { const P = Player, h = P.handAt, hand = (e) => { const l = e.J.haL.distanceTo(h) < e.J.haR.distanceTo(h); return { at: (l ? e.J.haL : e.J.haR), sh: l ? e.J.shL : e.J.shR, el: l ? e.J.elL : e.J.elR, arm: (e.build.ua + e.build.fa) * (e.scale || 1) }; }, ang = (a, m, z) => Math.round(new V3().subVectors(a, m).angleTo(new V3().subVectors(z, m)) * 57.3); if (h && m.handAt) { const a = hand(P), b = hand(m); info.hands = { apart: +a.at.distanceTo(b.at).toFixed(3), mineToMeet: +a.at.distanceTo(h).toFixed(3), hersToMeet: +b.at.distanceTo(m.handAt).toFixed(3), reach: [+a.sh.distanceTo(a.at).toFixed(3), +a.arm.toFixed(3), +b.sh.distanceTo(b.at).toFixed(3), +b.arm.toFixed(3)], elbows: [ang(a.sh, a.el, a.at), ang(b.sh, b.el, b.at)], k: [+P.handK.toFixed(2), +m.handK.toFixed(2)] }; } else info.hands = { none: true, h: !!h, mh: !!m.handAt }; if (h) for (const [n, a] of [['hands_front', 0], ['hands_side', Math.PI / 2], ['hands_back', Math.PI], ['hands_other', -Math.PI / 2]]) { const y0 = Math.atan2(m.x - Player.x, m.z - Player.z) + Math.PI / 2; Player.x = m.x + 1.2; Player.z = m.z + 0.6; await close(n, h.clone(), y0 + a, 0.7, 0.15); } } for (let i = 0; i < 120 && A.ph === 'down'; i++) { Player.x = m.x + 1.2; Player.z = m.z + 0.6; __run(1 / 60); } until(() => A.ph === 'up', 4); __run(1.5); info.up = { ph: A.ph, box: Dialogue.asides.map((a) => a.text) }; await shot('up'); // (standing by her, whatever shoves him)
  until(() => Campaign.stage === 3 || Game.state !== 'play', 8); info.after = { stage: Campaign.stage, wave: Game.wave, state: Game.state, hp: Player.hp }; if (ARGS.mate) { until(() => Math.hypot(m.x - 8.6, m.z + 25.6) < 0.6, 8); __run(1); info.mate = { at: [+m.x.toFixed(1), +m.z.toFixed(1)], box: Dialogue.asides.map((a) => a.text) }; await close('mate_bar', new V3(m.x, 0.8, m.z), Math.PI * 0.85, 2.2, 0.3); }
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
if (ARGS.beat === 'separation') { // beat 4: the lights back, HOLD F · HOLD HER ARM, the crowd tears you apart, your half's tutorial (each step's enemies cut down by the script)
  hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); __run(0.5); hold('KeyF', false);
  Club.scene.danceT = 76; until(() => Club.scene.phase === 'wrong', 5); Club.scene.cupT = 99; Club.scene.swung = true;
  hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); __run(0.4); hold('KeyF', true); __run(0.5); hold('KeyF', false);
  until(() => Campaign.stage === 1, 30); __run(0.8);
  if (ARGS.time) { // the river's cost: the frame with the crowd running against none (in turns, gl.finish)
    const gl = R.renderer.getContext(), ms = { river: [], none: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, S = Club.scene, r0 = Club.river;
    for (let r = 0; r < 6; r++) for (const k of ['river', 'none']) { const on = k === 'river'; Club.river = on ? r0 : () => { for (const w of S.near) w.fig.setVisible(false); S.far.inst.visible = S.far.heads.visible = false; }; __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
    Club.river = r0; return { river: med(ms.river), none: med(ms.none), all: ms, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
  }
  info.lights = { stage: Campaign.stage, mate: !!(Club.scene.sp && Club.scene.sp.mate), offer: Dialogue.offerOn && Dialogue.offerOn.label, objective: Campaign.objective() }; await shot('lights');
  { const m = Club.scene.sp.mate; if (m) { const c = new V3((m.x + Player.x) / 2, 1.2, (m.z + Player.z) / 2); await close('pair_close', c, Player.yaw + Math.PI + 0.6, 3.0, 0.4); } }
  hold('KeyF', true); __run(0.6); await shot('hold_arm'); hold('KeyW', true); __run(1.2); await shot('hold_pull'); { const J = Player.J, c = J.hip.clone().lerp(J.neck, 0.7), F = Club.scene.far; F.inst.visible = F.heads.visible = false; for (const w of Club.scene.near) w.fig.setVisible(false); await close('reach_close', c, Player.yaw + 0.5, 2.4, 0.2); }
  until(() => Club.scene.sp.ph === 'torn', 6); hold('KeyW', false); hold('KeyF', false); info.tornAt = +Club.scene.sp.t.toFixed(2); __run(0.12); await shot('torn'); __run(0.8); info.landed = { x: +Player.x.toFixed(1), y: +Player.y.toFixed(1), z: +Player.z.toFixed(1), objective: Campaign.objective() }; await shot('landed');
  { const k = Player.hero === 'clyde' ? 'KeyA' : 'KeyD', x0 = Player.x, cy = Cam.yaw, py = Player.yaw; Player.yaw = Cam.yaw = 0; hold(k, true); __run(2.2); hold(k, false); info.clamp = [+x0.toFixed(1), +Player.x.toFixed(2), +Player.y.toFixed(1)]; Player.x = x0; Player.y = World.groundAt(x0, Player.z); Cam.yaw = cy; Player.yaw = py; __run(0.3); } // (pushing for the middle of the floor: kept to your half)
  info.steps = [];
  for (let i = 0; i < 3; i++) { until(() => Enemies.list.some((e) => e.alive), 6); __run(1.2); const al = Enemies.list.filter((e) => e.alive); info.steps.push({ i, alive: al.length, types: al.map((e) => e.type), at: al.map((e) => [+e.x.toFixed(1), +e.y.toFixed(1), +e.z.toFixed(1)]), box: Dialogue.asides.map((a) => a.text) }); await shot('step' + i);
    for (const e of al) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(0.5); }
  __run(2.5); info.after = { stage: Campaign.stage, wave: Game.wave, box: Dialogue.asides.map((a) => a.text), x: +Player.x.toFixed(1) };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
if (ARGS.beat === 'midnight') { // beat 3: 00:17 (from the bar, the motor back on)
  hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); __run(0.5); hold('KeyF', false);
  Club.scene.danceT = 76; until(() => Club.scene.phase === 'wrong', 5); Club.scene.cupT = 99; Club.scene.swung = true;
  hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); __run(0.4); hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(1); info.ready = [Club.scene.ready, Campaign.clockText()]; await shot('bar_wait');
  until(() => Club.scene.mid, 14); info.midAt = Campaign.clockText(); __run(0.35); await shot('body_falls'); __run(0.5); await shot('body_landed'); __run(0.45); await shot('body_slip'); info.slip = !!Club.scene.slip; __run(0.6); await shot('dark');
  until(() => Club.scene.flickT > 0, 3); await shot('flicker'); const hp0 = Player.hp; __run(2.5); info.dark = { hits: hp0 - Player.hp }; until(() => Campaign.stage === 2, 5); __run(1.2); await shot('after');
  info.after = { stage: Campaign.stage, clock: Campaign.clockText(), enemies: Enemies.list.filter((e) => e.alive).length };
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
if (ARGS.beat === 'wrong') { // beat 2: something is wrong; --arg miss=1 lets the swing land
  hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); __run(0.5); hold('KeyF', false);
  until(() => Club.scene.phase === 'wrong', 30); Club.scene.cupT = 99; __run(3.5); await shot('wrong_eyes'); { const w = Club.scene.near.find((q) => q.blue); if (w) { const c = w.J.head.clone(); info.takenEye = { glow: !!w.glow, gv: w.glow && w.glow.visible, gp: w.glow && w.glow.position.toArray().map((v) => +v.toFixed(2)), head: c.toArray().map((v) => +v.toFixed(2)) }; await close('taken_close', c, w.yaw, 1.4, 0); } }
  until(() => Club.scene.near.filter((q) => q.blue).length >= 6 || (Club.scene.sw && Club.scene.sw.t > 0.1), 12); info.sixAt = Club.scene.near.filter((q) => q.blue).length; await shot('six_taken');
  until(() => Club.scene.sw && Club.scene.sw.t > 0.25, 12); await shot('swing_glint'); const hp0 = Player.hp, p0 = Combat.stats.parries;
  until(() => Club.scene.sw && Club.scene.sw.fired, 2); __run(1 / 60); if (!ARGS.miss) Input.press('parry'); __run(0.15); await shot(ARGS.miss ? 'swing_hit' : 'swing_parried'); __run(0.6);
  info.swing = { parried: Combat.stats.parries - p0, lost: hp0 - Player.hp };
  until(() => Club.scene.sickSaid, 8); __run(1); await shot('sick');
  hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); __run(0.5); info.barOffer = Dialogue.offerOn && Dialogue.offerOn.label; await shot('bar_offer');
  hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(1.2); info.after = { motorOff: Club.motorOff, objective: Campaign.objective(), action: Campaign.action(), eyes: Club.scene.near.filter((w) => w.blue).length + '/' + Club.scene.near.length, far: Club.scene.far.nEyes }; await shot('motor_on');
  await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
}
hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); __run(0.6); await shot('floor_offer');
info.offer = Dialogue.offerOn && Dialogue.offerOn.label;
hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(1.6); info.motorOff = Club.motorOff; await shot('dance');
{ const J = Player.J, c = J.hip.clone().lerp(J.neck, 0.6); await close('dance_close', c, Player.yaw + Math.PI + 0.5, 2.0); }
const p0 = Combat.stats.parries; Club.scene.cupT = 0.05; let seen = null;
for (let g = 0; g < 200; g++) { __run(1 / 60); const cup = Threats.projs.find((p) => p.kind === 'cup' && !p.dead && !p.reflected); if (cup && !seen) { seen = cup; } if (cup && Math.hypot(cup.x - Player.x, cup.z - Player.z) < 2.2) { await shot('cup_in'); Input.press('parry'); __run(0.12); await shot('cup_parried'); break; } }
__run(0.6); info.cup = { thrown: !!seen, parried: Combat.stats.parries > p0, parries: Combat.stats.parries - p0, hp: Player.hp };
await Promise.all(window.__shots);
return { out, info, errs: __errs.slice(0, 5) };
