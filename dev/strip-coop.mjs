// Chapter 4 in co-op over a real local link (HQ's gate, 2026-11-01: "a guest run of the mesh talk and the seam shot"): host Vee, guest Clyde.
// The works at 01:40: the guest's own hand on the scorch (his HOLD F on his machine), the talk the host's, held through by either; the host's
// Vee at the seam's prompt framed by the two-shot, her hand on it, the second talk framed on both machines. Then the strip at 05:30: both up on
// the north bridge, the mesh's lines on both, the clock's shot and the lens's clock on Clyde's machine (the guest's) and the host's, both let go
// with their own yaw, both 'back'; the host's save, none on the guest. Then 06:17: the host alone in the mouth waits, both in and both hidden at
// 06:17, the wave's eleven rings on each machine; then 08:00 on both, the guest's HOLD F starts the log, the lens on both, the host's save, the 10:30 card at the far exit. Prints one JSON line; exits 1 on a failed step.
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
  for (const h of P) await h.page.evaluate(() => { window.__rings = 0; const s0 = Sound.say; Sound.say = function (n, o) { if (n === 'wave_scream' && !(o && o.bed)) __rings++; return s0.apply(this, arguments); }; });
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
  await G.page.evaluate(() => { Player.x = 0; Player.z = -80; Player.y = World.groundAt(0, -80, 1); Player.vx = Player.vy = Player.vz = 0; }); await step(8); info.far = await S(G); steps.guestFarCard = info.far.card;
  info.rings = await Promise.all(P.map((h) => h.page.evaluate(() => __rings))); steps.ringsEach = info.rings.every((n) => n === 11);
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs)));
  console.log(JSON.stringify({ ...steps, info, errors }));
  if (Object.values(steps).some((x) => !x) || errors.some((e) => e && e.length)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 2).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); }
