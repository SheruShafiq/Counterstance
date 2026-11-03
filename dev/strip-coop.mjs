// Chapter 4 in co-op over a real local link (HQ's gate, 2026-11-01: "a guest run of the mesh talk and the seam shot"): host Vee, guest Clyde.
// The works at 01:40: the guest's own hand on the scorch (his HOLD F on his machine), the talk the host's, held through by either; the host's
// Vee at the seam's prompt framed by the two-shot, her hand on it, the second talk framed on both machines. Then the strip at 05:30: both up on
// the north bridge, the mesh's lines on both, the clock's shot and the lens's clock on Clyde's machine (the guest's) and the host's, both let go
// with their own yaw, both 'back'; the host's save, none on the guest. Then 06:17: the host alone in the mouth waits, both in and both hidden at
// 06:17, the wave's eleven rings on each machine; then 08:00 on both, the guest's HOLD F starts the log, the lens on both, the host's save; on to the port: the guest finds Rafe, the talk, the clock and his eyes on both, the fight, down, the tickets, the end, 13:00 the plan (the blue at the frame's edge on Clyde's machine alone); through the gates together to the road at 15:00, the same crowd on both, one woken on both, 16:30 on both; 18:17 the turn on both, the fight, the end at 00:16 on both. Prints one JSON line; exits 1 on a failed step.
import { open } from './headless.mjs';
const H = await open(), G = await open(), P = [H, G], steps = {}, info = {};
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  await H.page.evaluate(() => { Settings.set('hero', 'vee'); Player.setHero('vee', true); }); await G.page.evaluate(() => { Settings.set('hero', 'clyde'); Player.setHero('clyde', true); });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected)));
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  const put = (h, x, y, z, yaw) => h.page.evaluate(([x, y, z, yaw]) => { Player.x = x; Player.z = z; Player.y = y; Player.vx = Player.vy = Player.vz = 0; Player.onGround = true; if (yaw != null) { Player.yaw = yaw; Cam.yaw = yaw + Math.PI; } }, [x, y, z, yaw]);
  const holdF = async (h, s = 0.5) => { await h.page.evaluate(() => hold('KeyF', true)); await step(Math.ceil(s / 0.1)); await h.page.evaluate(() => hold('KeyF', false)); await step(2); };
  // ── the works at 01:40
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'works', stage: 5, clock: 178800, explore: false, serial: 0 }); __run(0.2); }); await G.page.waitForFunction(() => Game.mode === 'campaign' && Campaign.place === 'works'); await step(10);
  const W = (h) => h.page.evaluate(() => { const f = Chapter4.scene && Chapter4.scene.f; return f && { ph: f.ph, touched: !!f.touched, laid: !!f.laid, cine: !!Cam.cine, talk: !!Dialogue.cur }; });
  await put(H, -10.2, 0, 15.5, -Math.PI / 2); await put(G, -10.9, 0, 13.0, -Math.PI / 2); await step(10);
  await holdF(G, 0.6); await step(10); info.scorch = await Promise.all(P.map(W)); steps.guestTouched = info.scorch.every((w) => w && w.touched && w.talk);
  for (let i = 0; i < 12; i++) { const w = await W(H); if (!w.talk) break; await holdF(i % 2 ? G : H, 0.5); await step(5); }
  for (let i = 0; i < 30 && (await W(H)).ph !== 'seam'; i++) await step(2); info.afterScorch = await Promise.all(P.map(W)); steps.seamOnBoth = info.afterScorch.every((w) => w && w.ph === 'seam');
  await put(H, -10.9, 0, 14.4, -Math.PI / 2); await step(8); info.prompt = await W(H); steps.hostPromptFramed = !!(info.prompt && info.prompt.cine);
  await holdF(H, 0.6); await step(12); info.seamTalk = await Promise.all(P.map(W)); steps.seamTalkFramedBoth = info.seamTalk.every((w) => w && w.laid && w.talk && w.cine);
  for (let i = 0; i < 14; i++) { const w = await W(H); if (!w.talk) break; await holdF(i % 2 ? H : G, 0.5); await step(5); }
  for (let i = 0; i < 20 && (await W(H)).ph !== 'on'; i++) await step(2); steps.worksDone = (await Promise.all(P.map(W))).every((w) => w && w.ph === 'on');
  // ── the strip at 05:30
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'strip', stage: 5, clock: 192600, explore: false, serial: Campaign.serial, got: Campaign.got }); __run(0.2); }); await G.page.waitForFunction(() => Campaign.place === 'strip' && Campaign.clock >= 192600); await step(25);
  const S = (h) => h.page.evaluate(() => { const f = OldStrip.scene && OldStrip.scene.f; return f && { ph: f.ph, clk: !!f.clk, clkDone: !!(f.clk && f.clk.done), cine: !!Cam.cine, yaw: +Cam.yaw.toFixed(4), pyaw: +Player.yaw.toFixed(4), line: Dialogue.asides[0] && Dialogue.asides[0].text, clock: Campaign.clockText(), card: !!(Game.banner && Game.banner.strip) }; });
  info.arrive = await Promise.all(P.map(S)); steps.climbBoth = info.arrive.every((s) => s && s.ph === 'climb');
  await put(H, 4, 8.4, 60, Math.PI); await put(G, 7, 8.4, 60, Math.PI); await step(6); info.mesh = await Promise.all(P.map(S)); steps.meshBoth = info.mesh.every((s) => s && s.ph === 'mesh' && s.line);
  let seen = [false, false], y0 = [null, null];
  for (let i = 0; i < 400 && !(await Promise.all(P.map(S))).every((s) => s.ph === 'back'); i++) { const ss = await Promise.all(P.map(S)); ss.forEach((s, k) => { if (s.clk && y0[k] === null) y0[k] = [s.yaw, s.pyaw]; if (s.clk && !s.clkDone && s.cine) seen[k] = true; }); await step(1); }
  await step(8); info.back = await Promise.all(P.map(S)); steps.clockShotBoth = seen.every(Boolean); steps.backBoth = info.back.every((s) => s.ph === 'back' && !s.cine);
  steps.yawKept = info.back.every((s, k) => y0[k] && Math.abs(s.yaw - y0[k][0]) < 1e-3 && Math.abs(s.pyaw - y0[k][1]) < 1e-3);
  steps.hostSaved = await H.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !!s && s.place === 'strip' && s.clock >= 192840; });
  // ── 06:17: the host alone in the mouth waits for the guest; both in, both at 06:17 hidden; the wave on each machine; the 08:00 card on each
  // the strip's rings only: the road's turn plays the wave's rings too
  for (const h of P) await h.page.evaluate(() => { window.__rings = 0; const s0 = Sound.say; Sound.say = function (n, o) { if (n === 'wave_scream' && !(o && o.bed) && Campaign.place === 'strip') __rings++; return s0.apply(this, arguments); }; });
  await put(H, 0, 0, 89); await put(G, 1, 0, 70); await step(8); steps.hostWaits = (await H.page.evaluate(() => Campaign.clockText())) !== '06:17';
  await put(G, 1, 0, 89); for (let i = 0; i < 40 && !(await Promise.all(P.map((h) => h.page.evaluate(() => Campaign.clockText())))).every((c) => c === '06:17'); i++) await step(2);
  await step(10); info.hide = await Promise.all(P.map(S)); steps.hideBoth = info.hide.every((s) => s.ph === 'hide');
  // ── 08:00: the wave past, both in the mouth: the morning on both; the guest's (Clyde's) HOLD F starts the talk; the lines and the lens's
  // shot on both machines; the host's save past 08:04, none on the guest; the far exit's 10:30 card on the guest's own machine
  for (let i = 0; i < 60 && !(await Promise.all(P.map(S))).every((s) => s.ph === 'morning' && s.clock === '08:00'); i++) await step(10); info.morning = await Promise.all(P.map(S)); steps.morningEach = info.morning.every((s) => s.ph === 'morning' && s.clock === '08:00');
  await put(G, 1, 0, 89.5); await step(3); await holdF(G, 1.0); await step(3); info.log = await Promise.all(P.map(S)); steps.guestAsked = info.log.every((s) => s.ph === 'log');
  const lensSeen = [{ lens: 0, cine: false, okafor: false }, { lens: 0, cine: false, okafor: false }];
  for (let i = 0; i < 700 && !(await Promise.all(P.map(S))).every((s) => s.ph === 'onward'); i++) { await step(1); for (const k of [0, 1]) { const o = await P[k].page.evaluate(() => { const f = OldStrip.scene.f; return { n: f.lensN || 0, cine: !!(f.lens && !f.lens.done && Cam.cine), ok: !!(Dialogue.asides[0] && /Okafor/.test(Dialogue.asides[0].text)) }; }); lensSeen[k].lens = Math.max(lensSeen[k].lens, o.n); lensSeen[k].cine ||= o.cine; lensSeen[k].okafor ||= o.ok; } }
  info.logSeen = lensSeen; info.onward = await Promise.all(P.map(S)); steps.lensEach = lensSeen.every((o) => o.lens === 4 && o.cine && o.okafor); steps.onwardEach = info.onward.every((s) => s.ph === 'onward' && !s.cine);
  steps.hostSaved8 = await H.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !!s && s.place === 'strip' && s.clock >= CH4.LOG + 240; });
  steps.guestNoSave = await G.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !s || s.clock < CH4.LOG; });
  // ── 10:30, the port: both at the strip's far exit, on to the port; the guest (Clyde) finds Rafe (12:14 on both), the talk on both, the
  // lounge's clock cut on both (12:16), his eyes on both (12:17); the fight the host's, its body on the guest's link; down on both; the host's
  // Vee picks up the tickets, the four lines on both; the host's save at the end, none on the guest; 13:00 the plan; the gates' 15:00 card on the guest's
  for (const h of P) await h.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.still = true; });
  await put(H, -1, 0, -78); await put(G, 1, 0, -78); await step(3); await H.page.evaluate(() => Campaign.use()); await step(10);
  const PS = (h) => h.page.evaluate(() => { const f = Port.scene && Port.scene.f; return { place: Campaign.place, clock: Campaign.clockText(), ph: f && f.ph, run: f && f.run, q: f && f.q && !f.q.done ? f.q.k : null, cut: !!(Cam.cine && Cam.cine.cut), line: Dialogue.asides[0] && Dialogue.asides[0].text, blue: !!(f && f.rafe && f.rafe.fig.eye.material.color.b > 1.5), body: !!(f && f.body), took: !!(f && f.took), card: !!(Game.banner && Game.banner.strip) }; });
  for (let i = 0; i < 20 && !(await Promise.all(P.map(PS))).every((s) => s.place === 'port' && s.ph === 'find'); i++) await step(5); info.port = await Promise.all(P.map(PS)); steps.portEach = info.port.every((s) => s.place === 'port' && s.clock === '10:30' && s.ph === 'find');
  await G.page.evaluate(() => { const r = Port.scene.f.rafe; Player.x = r.x + 1; Player.z = r.z + 2.6; Player.vx = Player.vz = 0; }); await step(5); info.found = await Promise.all(P.map(PS)); steps.foundEach = info.found.every((s) => s.ph === 'found' && s.clock === '12:14');
  const seenP = [{ talk: false, cut: false, blue: false }, { talk: false, cut: false, blue: false }];
  for (let i = 0; i < 900 && !(await Promise.all(P.map(PS))).every((s) => s.ph === 'fight'); i++) { await step(1); const ss = await Promise.all(P.map(PS)); ss.forEach((s, k) => { seenP[k].talk ||= s.line === 'You sold the key.'; seenP[k].cut ||= s.q === 'clock' && s.cut && s.clock === '12:16'; seenP[k].blue ||= s.blue && s.clock === '12:17'; }); }
  info.portSeen = seenP; steps.talkEach = seenP.every((o) => o.talk); steps.clockEach = seenP.every((o) => o.cut); steps.blueEach = seenP.every((o) => o.blue);
  const near = () => Promise.all(P.map((h) => h.page.evaluate(() => Enemies.list.filter((e) => e.alive && Math.hypot(e.x - PORT.SEAT[0], e.z - PORT.SEAT[2]) < 8).length))); for (let i = 0; i < 20 && !(await near()).every((n) => n === 1); i++) await step(2); info.boss = await near(); steps.fightBoth = info.boss.every((n) => n === 1); // (the boss's mind is the host's; the guest sees his body on the link)
  await H.page.evaluate(() => { const e = Port.scene.f.rafeE; for (let i = 0; i < 12 && e && e.alive; i++) e.takeHit({ dmg: e.maxHp * 0.15, dir: [0, 1], power: 1, kind: 'slash' }); });
  for (let i = 0; i < 30 && !(await Promise.all(P.map(PS))).every((s) => s.ph === 'after'); i++) await step(3); info.after = await Promise.all(P.map(PS)); steps.downEach = info.after.every((s) => s.ph === 'after' && s.body);
  await H.page.evaluate(() => { const t = Port.scene.f.tix[0].position; Player.x = t.x; Player.z = t.z + 0.9; Player.vx = Player.vz = 0; }); await step(3); await holdF(H, 1.0); await step(5);
  for (let i = 0; i < 60 && !(await Promise.all(P.map(PS))).every((s) => s.ph === 'end'); i++) await step(5); info.end = await Promise.all(P.map(PS)); steps.endEach = info.end.every((s) => s.ph === 'end' && s.took);
  steps.hostSavedEnd = await H.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !!s && s.place === 'port' && s.clock >= PORT.END; });
  steps.guestNoSavePort = await G.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !s || s.clock < CH4.LOG; });
  // ── 13:00, the plan: the host toward the gates, 13:00 on both, the five lines on both; at "I'm fine." the blue at the frame's edge on Clyde's
  // machine (the guest's) only, none on Vee's; saved on the host; then the gates' 15:00 card on the guest's
  await H.page.evaluate(() => { const g = PORT.GATES; Player.x = g[0]; Player.z = g[2] + 7; Player.y = World.groundAt(g[0], g[2] + 7, 1); Player.vx = Player.vz = 0; });
  for (let i = 0; i < 80 && !(await Promise.all(P.map(PS))).every((s) => s.ph === 'gone'); i++) await step(5); info.plan = await Promise.all(P.map(PS)); steps.planEach = info.plan.every((s) => s.ph === 'gone');
  info.flick = await Promise.all(P.map((h) => h.page.evaluate(() => ClydeTell.flickAt > 0))); steps.flickClydeOnly = !info.flick[0] && info.flick[1];
  steps.hostSavedPlan = await H.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !!s && s.place === 'port' && s.clock >= PORT.GONE; });
  // ── 15:00, the road (Chapter 5): the guest alone at the gates waits; both there, on to the line at 15:00 on both; the same crowd stood on
  // both; the guest comes up to one, it wakes on both (the host's enemy, the guest's link); the host through the first checkpoint, 16:30 on both
  for (const h of P) await h.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  await G.page.evaluate(() => { const g = PORT.GATES; Player.x = g[0]; Player.z = g[2] + 1; Player.y = World.groundAt(g[0], g[2] + 1, 1); Player.vx = Player.vy = Player.vz = 0; }); await step(8); steps.gatesWait = (await H.page.evaluate(() => Campaign.place)) === 'port';
  await H.page.evaluate(() => { const g = PORT.GATES; Player.x = g[0] + 1; Player.z = g[2] + 1; Player.y = World.groundAt(g[0] + 1, g[2] + 1, 1); Player.vx = Player.vy = Player.vz = 0; });
  const RS = (h) => h.page.evaluate(() => ({ place: Campaign.place, clock: Campaign.clockText(), n: Road.scene ? Road.scene.crowd.length : 0, gone: Road.scene ? Road.scene.crowd.filter((w) => w.gone).map((w) => w.i) : null, stamp: Campaign.stamp, theirs: Partner.net && Partner.net.pl, here: Partner.here, at: [Math.round(Partner.x), Math.round(Partner.z)] }));
  for (let i = 0; i < 30 && !(await Promise.all(P.map(RS))).every((s) => s.place === 'line' && s.n > 400); i++) await step(5); info.road = await Promise.all(P.map(RS)); steps.roadEach = info.road.every((s) => s.place === 'line' && s.clock === '15:00') && info.road[0].n === info.road[1].n && info.road[0].n > 400;
  const wi = await G.page.evaluate(() => { const w = Road.scene.crowd.filter((q) => q.ground && !q.gone && q.z < 40).sort((a, b) => b.z - a.z)[0]; Player.x = w.x; Player.z = w.z + 0.6; Player.y = w.y; Player.vx = Player.vz = 0; return w.i; }); // (0.6 m: the host sees the guest through the link's smoothing)
  for (let i = 0; i < 20; i++) { await step(2); const g = await Promise.all(P.map(RS)); if (g.every((s) => s.gone && s.gone.includes(wi))) break; } info.woke = await Promise.all(P.map(RS)); steps.wokeEach = info.woke.every((s) => s.gone.includes(wi)) && (await H.page.evaluate(() => Enemies.list.some((e) => e.alive)));
  for (const h of P) await h.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  await H.page.evaluate(() => { Player.x = 0; Player.z = TownArt.LINE.cards['16:30'][1] - 1; Player.y = World.groundAt(0, Player.z, 1); Player.vx = Player.vz = 0; }); for (let i = 0; i < 20 && !(await Promise.all(P.map(RS))).every((s) => s.clock === '16:30'); i++) await step(2); info.leg2 = await Promise.all(P.map(RS)); steps.leg2Each = info.leg2.every((s) => s.clock === '16:30');
  // ── 18:17, the turn: the host through 18:10 onto the fight floor; 18:17 and the ripple on both, all turned on both; the fight the host's,
  // its taken on the guest's link; enough down, the end at 00:16 on both; the host's save, none on the guest
  const TS = (h) => h.page.evaluate(() => { const S = Road.scene, f = S && S.f; return { ph: f && f.ph, clock: Campaign.clockText(), turned: S ? S.crowd.filter((w) => w.turned).length : 0, n: S ? S.crowd.filter((w) => !w.gone).length : 0, awake: Enemies.list.filter((e) => e.alive).length }; });
  for (const h of P) await h.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  await H.page.evaluate(() => { Player.x = 0; Player.z = TownArt.LINE.cards['18:10'][1] - 1; Player.y = World.groundAt(0, Player.z, 1); Player.vx = Player.vz = 0; }); await step(4);
  await H.page.evaluate(() => { Player.x = 0; Player.z = -20; Player.y = World.groundAt(0, -20, 1); Player.vx = Player.vz = 0; }); await G.page.evaluate(() => { Player.x = 1.5; Player.z = -20; Player.y = World.groundAt(1.5, -20, 1); Player.vx = Player.vz = 0; });
  for (let i = 0; i < 60 && !(await Promise.all(P.map(TS))).every((s) => s.ph === 'fight' && s.turned >= s.n); i++) await step(2); info.turn = await Promise.all(P.map(TS)); steps.turnEach = info.turn.every((s) => s.ph === 'fight' && s.clock === '18:17' && s.turned >= s.n);
  await step(16); info.fight = await Promise.all(P.map(TS)); steps.fightSeen = info.fight[0].awake > 0 && info.fight[1].awake > 0 && info.fight[0].awake <= 8;
  for (let i = 0; i < 400 && !(await Promise.all(P.map(TS))).every((s) => s.ph === 'done'); i++) { await H.page.evaluate(() => { for (const e of Enemies.list) if (e.alive && e.road) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); }); await step(3); }
  info.end = await Promise.all(P.map(TS)); steps.endEach = info.end.every((s) => s.ph === 'done' && s.clock === '00:16');
  steps.hostSavedEnd5 = await H.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !!s && s.place === 'line' && s.clock >= CH5.END; });
  steps.guestNoSave5 = await G.page.evaluate(() => { const s = store.get(Campaign.SAVE, null); return !s || s.clock < CH4.LOG; });
  // ── a card is both of yours (HQ, 2026-11-03): on the fight floor after the fight, the host walks up to one, the guest 6 m off sees it too; the guest lets go of it on its own
  for (const h of P) await h.page.evaluate(() => { Game.banner = null; Road.scene.f.cont = null; });
  await H.page.evaluate(() => { const q = TownArt.LINE.turn; Player.x = q[0]; Player.z = q[1]; Player.y = World.groundAt(Player.x, Player.z, 1); }); await G.page.evaluate(() => { const q = TownArt.LINE.turn; Player.x = q[0] + 6; Player.z = q[1]; Player.y = World.groundAt(Player.x, Player.z, 1); }); await step(2);
  await H.page.evaluate(() => { const q = TownArt.LINE.turn; OldStrip.card(Road.scene, 0.05, [q[0], 0, q[1]], 'DAY 4 · TEST'); }); await step(3);
  const CB = (h) => h.page.evaluate(() => ({ b: Game.banner && Game.banner.text + ' · ' + Game.banner.over, gap: +Math.hypot(Player.x - Partner.x, Player.z - Partner.z).toFixed(2) }));
  info.shared = await Promise.all(P.map(CB)); steps.cardShared = info.shared.every((c) => c.b === 'TO BE CONTINUED · DAY 4 · TEST') && info.shared[1].gap > 5.5;
  await step(8); await holdF(G, 0.3); await step(3); info.sharedGone = await Promise.all(P.map(CB)); steps.cardLetGo = !info.sharedGone[1].b;
  for (const h of P) await h.page.evaluate(() => { Game.banner = null; Road.scene.f.cont = null; });
  // mid-fight on the guest's machine (one of the taken on the guest, 40 m off), the host's card waits there till the fight's done, then shows
  await G.page.evaluate(() => { const q = TownArt.LINE.turn; Player.x = q[0] + 3; Player.z = q[1] + 40; Player.y = World.groundAt(Player.x, Player.z, 1); }); await step(2);
  await H.page.evaluate(() => { window.__fightE = Enemies.spawn('ronin', Partner.x + 3, Partner.z, { spawn: 'none' }); }); await step(3);
  await H.page.evaluate(() => { const q = TownArt.LINE.turn; Road.scene.f.cont = null; OldStrip.card(Road.scene, 0.05, [q[0], 0, q[1]], 'DAY 4 · FIGHT'); }); await step(4);
  info.midFight = await Promise.all(P.map(CB)); steps.cardWaitsInFight = /FIGHT/.test(info.midFight[0].b || '') && !info.midFight[1].b;
  await H.page.evaluate(() => { const e = window.__fightE; if (e && e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); }); await step(6);
  info.afterFight = await Promise.all(P.map(CB)); steps.cardAfterFight = /FIGHT/.test(info.afterFight[1].b || '');
  for (const h of P) await h.page.evaluate(() => { Game.banner = null; Road.scene.f.cont = null; });
  // ── 00:16, the sit: the guest walks up to the seats (either of you starts it, the host's word); the held scene on both, the talk by the
  // hold (the guest's hold too), the same six lines on both, then quiet on both and the handoff or the card
  const SS = (h) => h.page.evaluate(() => { const f = Road.scene && Road.scene.f, d = Dialogue.cur; return { ph: f && f.ph, state: Game.state, kids: !!(f && f.C && f.V), line: d && d.lines[d.i] && d.lines[d.i].text, card: !!(Game.banner && Game.banner.strip) }; });
  await G.page.evaluate(() => { const q = TownArt.LINE.seats; Player.x = (q[0][0] + q[1][0]) / 2; Player.z = q[0][1] + 1.4; Player.y = World.groundAt(Player.x, Player.z, 1); Player.vx = Player.vz = 0; }); await step(4);
  info.sit = await Promise.all(P.map(SS)); steps.sitEach = info.sit.every((s) => s.ph === 'sit' && s.state === 'cutscene' && s.kids);
  const heard = [[], []]; for (let i = 0; i < 300 && (await Promise.all(P.map(SS))).some((s) => s.ph === 'sit'); i++) { const ss = await Promise.all(P.map(SS)); ss.forEach((x, k) => { if (x.line && heard[k][heard[k].length - 1] !== x.line) heard[k].push(x.line); }); await (i % 2 ? holdF(G, 0.4) : holdF(H, 0.4)); }
  info.heard = heard.map((h) => h.length); steps.talkEach = heard.every((h) => h.length === 6 && /You taught me/.test(h[5]));
  for (let i = 0; i < 120 && (await Promise.all(P.map(SS))).some((s) => s.ph === 'quiet'); i++) await step(1); info.after = await Promise.all(P.map(SS));
  steps.quietEach = info.after.every((s) => s.ph === 'slept' || (s.ph === 'card' && s.card));
  info.rings = await Promise.all(P.map((h) => h.page.evaluate(() => __rings))); steps.ringsEach = info.rings.every((n) => n === 11);
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs)));
  console.log(JSON.stringify({ ...steps, info, errors }));
  if (Object.values(steps).some((x) => !x) || errors.some((e) => e && e.length)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 2).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); }
