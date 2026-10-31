// Day 2 (day2.js) in co-op over real local WebRTC channels, the host Clyde, the guest Vee: 06:02 the morning, 06:40 the Playground, 09:30 the
// garage, 11:10 the priest, 12:17 the walk, 18:00 the Lower Ring and Hal, 20:40 the clock (Chapter 3's home). Split from prologue-coop.mjs
// (HQ, 2026-10-29: past the check's 240 s guard under load): each chapter its own script.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Settings.set('storyPrologue', true); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  // both machines step together, not one after the other: each is its own process, and in turn they doubled the wall time (HQ, 2026-10-31:
  // it timed out at 240 s under load in the parallel check)
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) await Promise.all([H.page.evaluate((d) => __run(d), dt), G.page.evaluate((d) => __run(d), dt)]); };
  // what comes over the link, waited for while both clocks step, up to 15 s of wall time (a loaded Mac: HQ 2026-10-29, partner-swap's 54c815e1)
  const until = async (read, ok, ms = 15000, dt = 0.1) => { const t0 = Date.now(); let v; do { v = await read(); if (ok(v)) return v; await step(1, dt); } while (Date.now() - t0 < ms); return v; };
  for (const [h, hero] of [[H, 'clyde'], [G, 'vee']]) await h.page.evaluate((x) => { Settings.set('hero', x); Player.setHero(x, true); }, hero); // (the host Clyde, the guest Vee: as the prologue's windows leave them)
  const at = (h, x, z) => h.page.evaluate(([x, z]) => { Player.x = x; Player.z = z; Player.vx = Player.vz = 0; }, [x, z]);
  const ln = async (h) => h.page.evaluate(() => Dialogue.cur ? Dialogue.cur.lines[Dialogue.cur.i].text : null);
  const kill = () => H.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  // Day 2, 06:02 at home (day2.js): the morning's held scene on both, its talk shared, the eyes needing both holds, both out into the morning
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.MORNING, explore: false, serial: 0 }); }); await step(8, 0.25);
  const dph = async (h) => h.page.evaluate(() => Day2.scene && Day2.scene.f.ph);
  for (let g = 0; g < 30 && (await dph(G)) !== 'talk'; g++) await step(2, 0.25);
  const mtalk = [await dph(H), await dph(G), await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text)];
  for (let g = 0; g < 40 && (await dph(H)) !== 'eyes'; g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await H.page.evaluate(() => hold('KeyF', true)); await step(8, 0.25); const alone2 = await H.page.evaluate(() => Day2.scene.f.prog);
  await G.page.evaluate(() => hold('KeyF', true)); await step(14, 0.25); for (const h of [H, G]) await h.page.evaluate(() => hold('KeyF', false));
  for (let g = 0; g < 30 && !(await G.page.evaluate(() => Day2.scene && Day2.scene.f.placed)); g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  const mout = [await H.page.evaluate(() => [Game.state, Day2.beat(), Player.visible]), await G.page.evaluate(() => [Game.state, Day2.beat(), Player.visible])];
  assert(mtalk[0] === 'talk' && mtalk[1] === 'talk' && mtalk[2] === "You didn't sleep." && alone2 < 0.2 && mout.every((x) => x[0] === 'play' && x[1] === 'morningFree' && x[2]), `Day 2's morning on both (${JSON.stringify(mtalk)}), the eyes only while both hold (one alone ${alone2}), both out into the morning (${JSON.stringify(mout)})`);
  // 06:40, the Playground: out of the house together; the guest (Vee) on the mark, the host (Clyde) throws: her watchdog parries on her
  // machine; the talk; she throws it back: his parries on his; both free in the yard
  await H.page.evaluate(() => { const e = Campaign.def.exit; Player.x = e[0]; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await G.page.evaluate(() => { const e = Campaign.def.exit; Player.x = e[0] + 1; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await step(1, 0.05); // (the playthrough's #15: the press the moment the guest arrives, the host's view of them still a step behind)
  const ysaid = await H.page.evaluate(() => { Partner.x += 6; Campaign.use(); return Campaign.dialogue || ''; }); await step(10, 0.25); // (the host's smoothed body of the guest 6 m behind, as a laggy link leaves it; the raw place the link sent is on the exit)
  const yin = [await H.page.evaluate(() => [Campaign.place, Day2.beat()]), await G.page.evaluate(() => [Campaign.place, Day2.beat()])];
  assert(!/Wait for your partner/.test(ysaid) && yin[0][0] === 'yard', `out of the house together on the first press, the guest just arrived on the exit (${yin[0][0]}${ysaid ? ', said: ' + ysaid : ''})`);
  const pv = [await H.page.evaluate(() => Combat.stats.parries), await G.page.evaluate(() => Combat.stats.parries)];
  await G.page.evaluate(() => { const f = Day2.scene.f; Player.x = f.mark.x; Player.z = f.mark.z; Player.vx = Player.vz = 0; }); await H.page.evaluate(() => { const f = Day2.scene.f; Player.x = f.post.x; Player.z = f.post.z; }); await step(4, 0.25);
  await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.25); await H.page.evaluate(() => hold('KeyF', false)); await step(8, 0.2);
  const first = [await G.page.evaluate(() => Combat.stats.parries), await G.page.evaluate(() => Day2.scene.f.ph)];
  for (let g = 0; g < 14 && (await H.page.evaluate(() => Day2.scene.f.ph)) !== 'back'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(2, 0.25); await G.page.evaluate(() => hold('KeyF', true)); await step(2, 0.25); await G.page.evaluate(() => hold('KeyF', false)); await step(10, 0.2);
  const second = [await H.page.evaluate(() => Combat.stats.parries), await H.page.evaluate(() => Day2.scene.f.ph), await G.page.evaluate(() => Day2.scene.f.ph)];
  assert(yin.every((x) => x[0] === 'yard' && x[1] === 'yard') && first[0] - pv[1] === 1 && second[0] - pv[0] === 1 && ['end', 'free'].includes(second[1]) && ['end', 'free'].includes(second[2]), `the Playground together (${JSON.stringify(yin)}): the host's throw, the guest's watchdog parries it on her machine (${first[0] - pv[1]}); her throw back, his on his (${second[0] - pv[0]}); the scene done on both (${second[1]}, ${second[2]})`);
  // 09:30, the garage: back home together; Old Tobias in; the host serves him (the talk on both), the guest's hold does the job (his log on
  // both), the talk after, and he goes
  await H.page.evaluate(() => { const f = Day2.scene.f; f.done = true; const e = Campaign.def.exit; Player.x = e[0]; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await G.page.evaluate(() => { Day2.scene.f.done = true; const e = Campaign.def.exit; Player.x = e[0] + 1; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await step(2, 0.25);
  // (the guest presses this one: the host once took the guest's press the old campaign's way, to the Lower Ring, and saved it: 2026-10-30)
  await G.page.evaluate(() => Campaign.use()); await step(10, 0.25);
  const gin = [await H.page.evaluate(() => [Campaign.place, Day2.beat()]), await G.page.evaluate(() => [Campaign.place, Day2.beat()])];
  assert(gin.every((x) => x[0] === 'home' && x[1] === 'garage'), `the guest's press at the Playground's exit takes both home to the garage (${JSON.stringify(gin)})`);
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = 5.2 + dx; Player.z = 6; Player.y = 0; }, h === H ? 0 : 1);
  for (let g = 0; g < 40 && !(await H.page.evaluate(() => Day2.scene && Day2.scene.f.cur && Day2.scene.f.cur.ph === 'wait')); g++) await step(2, 0.25);
  await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.25); await H.page.evaluate(() => hold('KeyF', false)); await step(2, 0.25);
  const gtalk = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 12 && (await H.page.evaluate(() => Day2.scene.f.cur.ph)) === 'talk'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await G.page.evaluate(() => hold('KeyF', true)); await step(14, 0.25); await G.page.evaluate(() => hold('KeyF', false));
  const gjob = [await H.page.evaluate(() => [Day2.scene.f.cur && Day2.scene.f.cur.jobDone, Day2.scene.f.cur && Day2.scene.f.cur.ph]), await G.page.evaluate(() => (Dialogue.act && Dialogue.act.rows.join(' / ')) || (Dialogue.cur && Dialogue.cur.lines[0].text))];
  for (let g = 0; g < 20 && (await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.ph)) === 'after'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  const gout = [await H.page.evaluate(() => { const f = Day2.scene.f, K = [f.cur, ...(f.leaving || [])].find((q) => q && q.id === 'tobias'); return K ? (K.gone ? 'gone' : K.ph) : 'gone'; }), await G.page.evaluate(() => { const f = Day2.scene.f, K = [f.cur, ...(f.leaving || [])].find((q) => q && q.id === 'tobias'); return K ? (K.gone ? 'gone' : K.ph) : 'gone'; })]; // (Tobias himself: since the playthrough's #9 the next one is already walking in as he leaves)
  assert(gtalk === 'Lost an hour yesterday. Just gone. Sat down at four, stood up at five.' && gjob[0][0] && ['out', 'gone'].includes(gout[0]) && ['out', 'gone'].includes(gout[1]), `the garage together: Old Tobias served by the host, the talk on the guest's screen (${gtalk}), the job done by the guest's hold (${JSON.stringify(gjob)}), out on both (${gout})`);
  // 11:10, the priest: at the door on both; the guest's holds take the talk on as well; he leaves the sheet and goes on both
  await H.page.evaluate(() => { Campaign.clock = DAY2.PRIEST; Campaign.sync(true); }); await step(6, 0.25);
  for (let g = 0; g < 60 && (await G.page.evaluate(() => Day2.scene && Day2.scene.id === 'priest' && Day2.scene.f.ph)) !== 'talk'; g++) await step(2, 0.25);
  const pfirst = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 30 && (await H.page.evaluate(() => Day2.scene.f.ph)) === 'talk'; g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(12, 0.25); const pend = [await H.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.sheet.visible]), await G.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.sheet.visible])];
  assert(pfirst === 'You were at that place last night.' && pend.every((x) => ['leave', 'gone'].includes(x[0]) && x[1]), `the priest at the door on both (${pfirst}), the talk taken on by either's hold, the sheet left and him gone on both (${JSON.stringify(pend)})`);
  // 12:17, the walk home: out for parts together; the square's fight on both; the host comes to the man (his eyes, the talk on both), the
  // guest's hold does Clyde's lead (the session log on both), "It's 12:23.", the look on both; the guest goes over the roof first: it gives
  // way under her and the slide is given (the host's grant, both machines)
  await H.page.evaluate(() => { Day2.scene.f.out = true; const e = Campaign.def.exit; Player.x = e[0]; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await G.page.evaluate(() => { Day2.scene.f.out = true; const e = Campaign.def.exit; Player.x = e[0] + 1; Player.z = e[1]; Player.y = World.groundAt(e[0], e[1]); }); await step(2, 0.25);
  // (the guest's press again: from home the old way went nowhere, the guest stuck at the priest's door)
  await G.page.evaluate(() => Campaign.use()); await step(10, 0.25);
  const win = [await H.page.evaluate(() => [Campaign.place, Day2.beat()]), await G.page.evaluate(() => [Campaign.place, Day2.beat()])];
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = 1.2 + dx; Player.z = 79; Player.y = 0; }, h === H ? 0 : 1);
  for (let g = 0; g < 60 && (await H.page.evaluate(() => Day2.scene.f.ph)) !== 'down'; g++) await step(2, 0.25);
  const gdown = await G.page.evaluate(() => Day2.scene.f.ph);
  await H.page.evaluate(() => { const A = Day2.scene.f.A; Player.x = A.x + 1.2; Player.z = A.z + 1.6; }); await G.page.evaluate(() => { const A = Day2.scene.f.A; Player.x = A.x - 1.2; Player.z = A.z + 1.6; });
  for (let g = 0; g < 20 && !(await G.page.evaluate(() => Dialogue.cur)); g++) await step(2, 0.25);
  const wtalk = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 14 && (await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.ph)) === 'talk'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await G.page.evaluate(() => hold('KeyF', true)); await step(14, 0.25); await G.page.evaluate(() => hold('KeyF', false));
  const wjob = [await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.jobDone), await G.page.evaluate(() => Dialogue.act && Dialogue.act.rows.join(' / '))];
  for (let g = 0; g < 20 && (await H.page.evaluate(() => Day2.scene.f.cur && Day2.scene.f.cur.ph)) === 'after'; g++) { await H.page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await step(4, 0.25); const wlook = [await H.page.evaluate(() => Day2.scene.f.ph), await G.page.evaluate(() => Day2.scene.f.ph)];
  for (let g = 0; g < 30 && (await G.page.evaluate(() => Day2.scene.f.ph)) !== 'roofs'; g++) await step(2, 0.25);
  await G.page.evaluate(() => { Player.x = 13.6; Player.z = 64; Player.y = 4.4; Player.vy = 0; }); await step(14, 0.25);
  const wslide = [await H.page.evaluate(() => Unlocks.has('slide')), await G.page.evaluate(() => [Unlocks.has('slide'), Day2.scene.f.fell])];
  assert(win.every((x) => x[0] === 'approach' && x[1] === 'walk') && gdown === 'down' && wtalk === "What's wrong with me? I don't know him." && wjob[0] && /SESSION/.test(wjob[1] || '') && wlook.every((x) => ['look', 'roofs'].includes(x)) && wslide[0] && wslide[1][0] && wslide[1][1], `the walk home together (${JSON.stringify(win)}): the man down on the guest's (${gdown}), his talk on hers (${wtalk}), the lead by her hold (${JSON.stringify(wjob)}), the look on both (${wlook}), the roof under her and the slide on both (${JSON.stringify(wslide)})`);
  // 18:00, the Lower Ring: the hook given on both; the guest (Vee) hooks the bridge's board (her first use, run on the host); the street
  // stops and turns on both (the shield given); Hal comes and swings; the street joins the fight on the guest's too; his fall on both, the
  // talk, the host's (Clyde's) hold takes the module; home is the way on both
  for (const h of [H, G]) await h.page.evaluate(() => { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; });
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: Campaign.serial, got: Campaign.got }); }); await step(8, 0.25);
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = dx; Player.z = 58; Player.y = 0; }, h === H ? 1.5 : 0);
  for (let g = 0; g < 80 && !(await G.page.evaluate(() => Day2.scene && Day2.scene.f.gave)); g++) await step(2, 0.25);
  const rgave = [await H.page.evaluate(() => [Campaign.place, Day2.beat(), Unlocks.has('grapple')]), await G.page.evaluate(() => [Day2.beat(), !!Day2.scene.f.gave, Unlocks.has('grapple')])];
  await G.page.evaluate(() => { Player.x = 0; Player.z = 51; Player.y = 0; Player.vx = Player.vz = 0; __run(0.2); for (let p = 0; p >= -0.9; p -= 0.03) { Cam.pitch = p; __run(1 / 60); Player.updateAim(); if (Player.aim && Player.aim.ok && Player.aim.y > 7) break; } hold('KeyX', true); __run(0.2); hold('KeyX', false); });
  await step(10, 0.1); await until(() => H.page.evaluate(() => !!Day2.scene.f.hooked), (v) => v); await until(() => G.page.evaluate(() => Player.y), (v) => v > 6);
  const rhook = [await H.page.evaluate(() => !!Day2.scene.f.hooked), await G.page.evaluate(() => +Player.y.toFixed(1))];
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = dx; Player.z = 9; Player.y = 0; Player.vy = 0; Cam.pitch = 0.05; }, h === H ? 1.5 : 0);
  await until(() => G.page.evaluate(() => Day2.scene.f.ph), (v) => v === 'turn' || v === 'fight', 30000, 0.25); await until(() => G.page.evaluate(() => Unlocks.has('shield')), (v) => v);
  const rturn = [await H.page.evaluate(() => [Day2.scene.f.ph, Campaign.clockText(), Unlocks.has('shield')]), await G.page.evaluate(() => [Day2.scene.f.ph, Unlocks.has('shield'), Day2.scene.f.crowd.filter((w) => w.eyeG).length])];
  await until(() => G.page.evaluate(() => Day2.scene.f.ph), (v) => v === 'fight', 40000, 0.25); await step(16, 0.25); await until(() => G.page.evaluate(() => [...Net.remote.values()].some((e) => (e.boss && e.boss.id === 'hal') || e.bossId === 'hal')), (v) => v); await until(() => G.page.evaluate(() => Day2.scene.f.crowd.filter((w) => w.gone).length), (v) => v > 0); const rfight = [await H.page.evaluate(() => [Day2.scene.f.ph, !!Day2.scene.f.halE]), await G.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.crowd.filter((w) => w.gone).length, [...Net.remote.values()].some((e) => (e.boss && e.boss.id === 'hal') || e.bossId === 'hal')])];
  await H.page.evaluate(() => Day2.scene.f.halE.die({ dir: [1, 0], kind: 'recoil', power: 0.8 })); await step(16, 0.25); await until(() => G.page.evaluate(() => !!Day2.scene.f.halB), (v) => v); await until(() => H.page.evaluate(() => Enemies.list.filter((e) => e.alive).length), (v) => v === 0);
  const rdown = [await H.page.evaluate(() => [Day2.scene.f.ph, Enemies.list.filter((e) => e.alive).length]), await G.page.evaluate(() => [Day2.scene.f.ph, !!Day2.scene.f.halB])];
  await H.page.evaluate(() => { const B = Day2.scene.f.halB; Player.x = B.x + 1.0; Player.z = B.z + 0.6; }); await G.page.evaluate(() => { const B = Day2.scene.f.halB; Player.x = B.x - 1.2; Player.z = B.z + 0.8; });
  for (let g = 0; g < 20 && !(await G.page.evaluate(() => Dialogue.cur)); g++) await step(2, 0.25);
  const rtalk = await G.page.evaluate(() => Dialogue.cur && Dialogue.cur.lines[0].text);
  for (let g = 0; g < 30 && (await H.page.evaluate(() => Day2.scene.f.ph)) === 'talk'; g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); }
  await H.page.evaluate(() => hold('KeyF', true)); await step(4, 0.2); await H.page.evaluate(() => hold('KeyF', false)); await step(6, 0.25); await until(() => G.page.evaluate(() => Day2.scene.f.ph), (v) => v === 'home');
  const rhome = [await H.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.took, Campaign.objective()]), await G.page.evaluate(() => [Day2.scene.f.ph, Day2.scene.f.took])];
  assert(rgave[0][0] === 'ring' && rgave[0][1] === 'street' && rgave[0][2] && rgave[1][0] === 'street' && rgave[1][1] && rgave[1][2] && rhook[0] && rhook[1] > 6 && rturn[0][0] === 'turn' && rturn[0][1] === '18:17' && rturn[0][2] && rturn[1][0] === 'turn' && rturn[1][1] && rturn[1][2] > 0 && rfight[0][0] === 'fight' && rfight[1][0] === 'fight' && rfight[1][1] > 0 && rfight[1][2] && rdown.every((x) => ['down', 'talk'].includes(x[0])) && rdown[0][1] === 0 && rdown[1][1] && rtalk === 'That was everything. Every log. Every capture.' && rhome.every((x) => x[0] === 'home' && x[1]),
    `18:00 the Lower Ring together: the hook given on both (${JSON.stringify(rgave)}), the guest up on the bridge by her hook (${JSON.stringify(rhook)}), 18:17 and the shield on both (${JSON.stringify(rturn)}), Hal and the street at you on both (${JSON.stringify(rfight)}), his fall and the taken down with him (${JSON.stringify(rdown)}), the talk on hers (${rtalk}), the module by the host's hold, home on both (${JSON.stringify(rhome)})`);
  // 20:40, CHAPTER 3 · THE CLOCK at home: the held scene on both, its talk shared; the clock turns 20:41 on both; the plug-in needs both holds
  // (the host's Clyde PLUG IN, the guest's Vee WATCH HIS EYES); 21:30 on both; the quarantine on the news wall; both free in the house
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.CLOCK, explore: false, serial: Campaign.serial, got: Campaign.got }); }); await step(8, 0.25);
  const cin = [await H.page.evaluate(() => [Day2.beat(), Game.state]), await until(() => G.page.evaluate(() => [Day2.beat(), Game.state]), (v) => v[0] === 'clock')];
  const adv = async (stop) => { for (let g = 0; g < 90 && !(await stop()); g++) { await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', true)); await step(2, 0.2); await (g % 2 ? G : H).page.evaluate(() => hold('KeyF', false)); await step(3, 0.25); } };
  await adv(async () => (await dph(H)) === 'look'); const clk = await until(() => G.page.evaluate(() => Day2.scene.f.clk.txt), (v) => v === '20:41', 15000, 0.25);
  await adv(async () => (await dph(H)) === 'plug'); await until(() => dph(G), (v) => v === 'plug', 15000, 0.25);
  await H.page.evaluate(() => hold('KeyF', true)); await step(8, 0.25); const plugAlone = await H.page.evaluate(() => Day2.scene.f.prog), labels = [await H.page.evaluate(() => Dialogue.act && Dialogue.act.label), await G.page.evaluate(() => Dialogue.act && Dialogue.act.label)];
  await G.page.evaluate(() => hold('KeyF', true)); const plugged = await until(() => G.page.evaluate(() => !!Day2.scene.f.plugged), (v) => v, 15000, 0.25); for (const h of [H, G]) await h.page.evaluate(() => hold('KeyF', false));
  const jump = await until(() => G.page.evaluate(() => Campaign.clockText()), (v) => v === '21:30', 15000, 0.25);
  await adv(async () => ['alert', 'talk3', 'out', 'free'].includes(await dph(H))); const alert = await until(() => dph(G), (v) => ['alert', 'talk3', 'out', 'free'].includes(v), 15000, 0.25);
  await adv(async () => ['out', 'free'].includes(await dph(H)));
  const cend = [await until(() => H.page.evaluate(() => [Day2.scene.f.ph, Game.state, Campaign.objective()]), (v) => v[0] === 'free' && v[1] === 'play', 15000, 0.25), await until(() => G.page.evaluate(() => [Day2.scene.f.ph, Game.state, Player.visible]), (v) => v[0] === 'free' && v[1] === 'play' && v[2], 15000, 0.25)];
  assert(cin.every((x) => x[0] === 'clock') && clk === '20:41' && plugAlone < 0.2 && labels[0] === 'BOTH OF YOU · PLUG IN' && labels[1] === 'BOTH OF YOU · WATCH HIS EYES' && plugged && jump === '21:30' && alert && /Midnight seventeen/.test(cend[0][2]) && cend[1][0] === 'free',
    `20:40 the clock together: held on both (${JSON.stringify(cin)}), 20:41 on the guest (${clk}), the plug-in only while both hold (one alone ${plugAlone}; ${JSON.stringify(labels)}), 21:30 on both (${jump}), the alert (${alert}), both free (${JSON.stringify(cend)})`);
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);

  assert(errs.every((e) => e.length === 0), 'no frame errors on either client' + (errs.flat()[0] ? ': ' + errs.flat()[0].slice(0, 300) : ''));
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, errors: [[String(e.message)]], passed: out }, null, 2)); } // (check.mjs shows errors[0][0])
finally { await H.close(); await G.close(); }
