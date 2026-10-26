// The intro's end (CS-030, js/story.js) with the dialogue core (CS-031, js/dialogue.js), played from the game's camera: Pod Row from the
// club's door, Rafe and his friends at the corner, HOLD F · SAY HELLO and the talk held line by line, home at night, HOLD HER/HIM, the talk,
// the bench and the oath held to ARMED, then Day 2 at 06:02.
//   node dev/tools/run.mjs dev/scenarios/story-end.js --size 1280x720 [--arg hero=vee] [--arg phone=1] [--arg walkpast=1]
// → dev/shots/story_<hero>[_phone]_<beat>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'clyde', tag = `story_${hero}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true);
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); info[n] = { place: Campaign.place, state: Game.state, line: Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i] : Dialogue.asides[0] || (Dialogue.offerOn && Dialogue.offerOn.label) || null, z: +Player.z.toFixed(1) }; };
const until = (fn, max = 30) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
Campaign.start({ v: 1, place: 'club', stage: 4, clock: 88000, explore: false, serial: 0 }); __run(0.5);
Campaign.travel(); __run(1.2); info.place = Campaign.place;
await shot('street_start'); __run(1.0); await shot('street_aside');
hold('KeyW', true); until(() => Story.scene && Story.scene.f.phase !== 'out', 25); hold('KeyW', false); __run(0.6);
await shot('street_meet');
if (ARGS.walkpast) { hold('KeyW', true); __run(5); hold('KeyW', false); __run(0.5); await shot('street_walkpast'); }
else {
  hold('KeyW', true); until(() => Dialogue.offerOn, 8); hold('KeyW', false); __run(0.3); await shot('street_offer');
  holdF(0.5); __run(0.6); await shot('street_talk1');
  if (ARGS.orbit) { // Rafe close, 0.7 m from his chest: front and three quarters (his bag, its strap), the HUD off for the frame
    const R0 = Story.scene.f.rafe, J = R0.J, c = J.hip.clone().lerp(J.neck, 0.35); for (const [n, a] of [['rafe_front', 0], ['rafe_3q', -0.8]]) { const yaw = R0.yaw + a, F = Story.scene.f; F.held = true; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos: new V3(c.x + Math.sin(yaw) * 0.7, c.y + 0.1, c.z + Math.cos(yaw) * 0.7), look: c, fovAdd: 0, roll: 0 }; __run(0.4); await shot(n); F.held = false; Cam.cine = null; Game.state = 'play'; } // (the story's held-moment clock runs the camera for the frame)
  }
  for (let i = 0; i < 6 && Dialogue.cur; i++) { holdF(0.5); __run(1.2); if (i === 2) await shot('street_talk_rafe'); }
  info.talkDone = !Dialogue.cur; __run(2); await shot('street_on');
}
// home, at night (the street's exit)
Player.x = 0; Player.z = -66; __run(0.2); Campaign.use(); __run(1.2); info.home = [Campaign.place, Campaign.clock, Story.night()];
const o = Story.other(); if (o) { Player.x = o.x - 0.9; Player.z = o.z; } __run(0.6); until(() => Dialogue.offerOn, 4); await shot('home_offer');
holdF(0.5); __run(1.4); await shot('home_hold');
if (ARGS.orbit) { // the embrace from every side at the shot's closest, and its numbers (heads apart, every arm joint off the other's torso)
  const f = Story.scene.f, C = f.C, V = f.V, seg = (p, a, b) => { const ab = new V3().subVectors(b, a), t = clamp01(new V3().subVectors(p, a).dot(ab) / ab.lengthSq()); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
  const arms = (X, Y) => Object.fromEntries(['shR', 'elR', 'haR', 'shL', 'elL', 'haL'].map((j) => [j, +seg(X.J[j], Y.J.hip, Y.J.neck).toFixed(3)]));
  info.pose = { heads: +C.J.head.distanceTo(V.J.head).toFixed(3), headR: [C.build.headR * C.scale, V.build.headR * V.scale].map((v) => +v.toFixed(3)), torso: [C.build.r && C.build.r.torsoD, V.build.r && V.build.r.torsoD], clydeArmsToVee: arms(C, V), veeArmsToClyde: arms(V, C) };
  f.camD = 1.6; for (const [n, a] of [['side', 0], ['3q', Math.PI / 4], ['front', Math.PI / 2], ['3q_back', Math.PI * 3 / 4], ['back', Math.PI * 1.5]]) { f.camA = a; __run(2.5); await shot('hug_' + n); }
  f.camA = f.camD = undefined;
}
for (let i = 0; i < 10 && Dialogue.cur; i++) { holdF(0.5); __run(1.0); if (i === 4) await shot('home_talk'); }
__run(1.2); await shot('bench'); hold('KeyF', true); __run(2.4); await shot('bench_half'); __run(2.6); hold('KeyF', false); __run(0.8); await shot('armed');
__run(2.5); await shot('end'); until(() => Campaign.clock > 100000, 8); __run(2); info.morning = [Campaign.place, Campaign.clockText(), Game.state]; await shot('morning');
await Promise.all(window.__shots);
return { out, info, long: Dialogue.long, errs: __errs.slice(0, 5) };
