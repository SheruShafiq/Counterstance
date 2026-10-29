// 20:40, CHAPTER 3 · THE CLOCK (CS-030, js/day2.js's 'clock'): home, the module on Clyde's bench, the talk held line by line, the clock turning
// 20:41, the plug-in held, the traffic, the cut to 21:30 and its card, what the module shows, the quarantine on the news wall, the planet's reply,
// then the house theirs. From the game's own cameras; the numbers: the clock's text, the phase at each frame, where the module ends up.
//   node dev/tools/run.mjs dev/scenarios/day2-clock.js --size 1280x720 [--arg hero=clyde] [--arg phone=1]
// → dev/shots/d2c_<hero>[_phone]_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `d2c_${hero}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true);
const f = () => Day2.scene && Day2.scene.f;
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); info[n] = { line: Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i].text : (Dialogue.act && Dialogue.act.rows.join(' / ')) || null, ph: f() && f().ph, clock: Campaign.clockText(), state: Game.state }; };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
const talkThrough = async (n, at) => { for (let i = 0; i < 40 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.7); if (i === at) await shot(n); } };
Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.CLOCK, explore: false, serial: 0 }); __run(0.6); info.beat = Day2.beat(); info.card = Game.banner && [Game.banner.over, Game.banner.text]; await shot('card');
__run(1.6); await shot('in');
until(() => Dialogue.cur, 6); __run(0.6); await shot('talk'); await talkThrough('talk_b', 2);
until(() => f().ph === 'look', 4); __run(0.3); await shot('look'); __run(1.2); await shot('look_41'); info.clk = f().clk.txt;
until(() => Dialogue.cur, 4); __run(0.6); await shot('talk1'); await talkThrough('talk1_b', 7);
until(() => f().ph === 'plug', 4); __run(0.4); await shot('plug_offer'); hold('KeyF', true); __run(1.2); await shot('plug_half'); until(() => f().plugged, 6); hold('KeyF', false); __run(0.4); await shot('plugged');
__run(1.6); await shot('traffic'); info.lines = f().tl && f().tl.length;
until(() => f().ph === 'jump', 5); __run(1.6); await shot('jump'); info.jump = { clock: Campaign.clockText(), card: Game.banner && [Game.banner.over, Game.banner.text] };
until(() => Dialogue.cur, 4); __run(0.6); await shot('talk2'); await talkThrough('talk2_b', 10);
until(() => f().ph === 'alert', 4); __run(1.6); await shot('alert'); info.emblemBefore = typeof Heart !== 'undefined' ? Heart.on : null; __run(1.0); await shot('alert_cut'); info.emblemAfter = typeof Heart !== 'undefined' ? Heart.on : null;
until(() => Dialogue.cur, 6); __run(0.4); await talkThrough('reply', 1);
until(() => f().ph === 'free', 4); __run(0.8); await shot('free'); info.end = { ph: f().ph, clock: Campaign.clockText(), objective: Campaign.objective(), state: Game.state, mate: !!Day2.scene.mate, traffic: !!document.querySelector('div[style*="ui-monospace"]') };
// 00:12: barricade the door (yours), the wait, the rotors, "Those are ours.", 00:17 and the roof comes off
Player.x = 1.5; Player.z = 22.4; Player.y = 0; __run(0.5); info.barOffer = Dialogue.offerOn && Dialogue.offerOn.label; await shot('door'); hold('KeyF', true); __run(0.6); hold('KeyF', false); __run(1.0);
info.wait = { ph: f() && f().ph, clock: Campaign.clockText(), stamp: Story.stamp && Story.stamp.text }; await shot('wait'); __run(2.0); await shot('wait_clock'); info.wait14 = Campaign.clockText();
until(() => Dialogue.cur, 8); __run(0.4); await shot('ours'); for (let i = 0; i < 6 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.6); }
__run(0.15); await shot('crack'); until(() => Campaign.place === 'roof', 4); __run(0.8); await shot('roof'); info.roof = { place: Campaign.place, clock: Campaign.clockText(), heart: typeof Heart !== 'undefined' ? Heart.on : null, scene: !!(typeof Rooftop !== 'undefined' && Rooftop.scene) };
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5), long: Dialogue.long };
// a reload after: the house as it was left (no replay)
Campaign.start({ ...Campaign.checkpoint }); __run(0.6); info.restore = { beat: Day2.beat(), ph: f() && f().ph, state: Game.state, clock: Campaign.clockText() };
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5), long: Dialogue.long };
