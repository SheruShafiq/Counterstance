// Co-op option A's prompts on Clyde's machine, drawn (FB-1207, HQ's gate, 2026-11-03: "a sheet of Clyde's machine's view (each prompt, in
// play)"): two machines over a real local link, the host Vee (not drawn), the guest Clyde (drawn, the real GPU). From a load at 00:17 the beg,
// his push; the last hug, his F held and her hug, the melt; then from 00:58 the chapel's oath, his pick. Each beat's phase forced on the host
// (the chapters' own checks and the co-op runs play them through); frames of the guest's screen, and Vee's at the same beats for the record
//   node dev/tools/slot.mjs -- node dev/coopa-sheet.mjs → dev/shots/coopa_{clyde,vee}_<n>.png
import { open } from './headless.mjs';
const H = await open({ gpu: true, w: 1280, h: 720 }), G = await open({ gpu: true, w: 1280, h: 720 }); let result = null;
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); Net.ICE = []; Settings.v.partner = false; window.__nosong = true; Sound.init(); Sound.setVolume(0); });
  await H.page.evaluate(() => { Settings.set('hero', 'vee'); Player.setHero('vee', true); }); await G.page.evaluate(() => { Settings.set('hero', 'clyde'); Player.setHero('clyde', true); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  const step = async (s, g) => { for (let i = 0; i < Math.round(s / 0.1); i++) { await H.page.evaluate(() => __run(0.1)); await G.page.evaluate((g) => { __run(0.1); if (g) eval(g); }, g || null); } };
  const shot = async (n) => { await G.page.evaluate((n) => { __run(1 / 60); __shot('coopa_clyde_' + n); }, n); await H.page.evaluate((n) => { __run(1 / 60); __shot('coopa_vee_' + n); }, n); }; // (drawn and captured in one go: the GL buffer is cleared between evaluates)
  const seen = () => G.page.evaluate(() => Dialogue.act && Dialogue.act.coopA ? (Dialogue.act.key ? Dialogue.act.key + ' · ' : 'HOLD F · ') + Dialogue.act.label : null);
  const her = () => H.page.evaluate(() => !!(Dialogue.act && Dialogue.act.coopA));
  const out = [];
  // the beg: the host's load at 00:17, the guest's push (a press as the keyboard does it)
  await H.page.evaluate(() => Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 })); await step(3.2);
  await step(0.4, "tap('Mouse0')"); out.push({ beat: 'beg', ph: await H.page.evaluate(() => Chapter6.scene && Chapter6.scene.f.ph), clyde: await seen(), vee: await her(), resists: await H.page.evaluate(() => Chapter6.scene.f.resists || 0) }); await shot('1_push');
  // the last hug: forced on the host; his F held, then her hug (the host's act for Vee's press)
  await H.page.evaluate(() => { const S = Chapter6.scene; S.f.ph = 'last'; Chapter6.send({ a: 'ph', ph: 'last' }); }); await step(0.3);
  out.push({ beat: 'last', clyde: await seen(), vee: await her() }); await shot('2_letgo'); await G.page.evaluate(() => hold('KeyF', true)); await step(0.8);
  await H.page.evaluate(() => { const S = Chapter6.scene, e = Chapter6.find(S); Player.x = e.x; Player.z = e.z + 1.2; Chapter6.doAct(S, 'hug'); }); await step(0.6);
  out.push({ beat: 'melt', melt: await H.page.evaluate(() => !!(Chapter6.scene.f.hug && Chapter6.scene.f.hug.melt)), clyde: await seen() }); await shot('3_melt');
  await H.page.evaluate(() => { Chapter6.attackAt = Time.real; }); await step(0.3); await G.page.evaluate(() => hold('KeyF', false)); out.push({ beat: 'cut', ph: await H.page.evaluate(() => Chapter6.scene.f.ph), clyde: await seen() });
  // the oath: the host's load at 00:58, the turn forced, then the dark; the taken come; his pick, his camera on the nearest to her
  await H.page.evaluate(() => Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 })); await step(1);
  await H.page.evaluate(() => { const C = TownArt.CHAPEL; Player.x = C.aisle; Player.z = C.altar[1] + 6; Player.y = World.groundAt(Player.x, Player.z, 1); const S = Chapter7.scene; S.f.ph = 'stance'; Chapter7.turn(S); }); await step(0.5);
  await H.page.evaluate(() => { const S = Chapter7.scene; S.f.ph = 'turn'; Chapter7.dark(S); PG.invulnerable = true; }); await step(5);
  const aim = "{ const V = Chapter7.vee() || Player, e = Enemies.list.filter((q) => q.alive).sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z))[0]; if (e) { Cam.yaw = Math.atan2(-(e.x - V.x), -(e.z - V.z)); tap('Mouse0'); } }";
  await step(1.5, aim); out.push({ beat: 'oath', ph: await H.page.evaluate(() => Chapter7.scene.f.ph), clyde: await seen(), vee: await her(), picked: await H.page.evaluate(() => !!Chapter7.scene.f.picked), alive: await H.page.evaluate(() => Enemies.list.filter((q) => q.alive).length) }); await shot('4_pick');
  await Promise.all([H.page.evaluate(() => Promise.all(window.__shots)), G.page.evaluate(() => Promise.all(window.__shots))]);
  result = { out, errs: { host: await H.page.evaluate(() => __errs.slice(0, 6)), guest: await G.page.evaluate(() => __errs.slice(0, 6)) } };
} catch (e) { result = { threw: String(e && e.stack || e).slice(0, 800) }; }
finally { await H.close(); await G.close(); }
console.log(JSON.stringify(result, null, 1));
