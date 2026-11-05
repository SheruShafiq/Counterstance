// The club's dance in co-op (CS-035, FB-1224 step 5): two machines over a real local link, both motors off on the floor. The host's heat
// from both; a press of each within 0.15 s is in step; the guest's heat follows the host's; the hand joining up close once the line is gone, no prompt
//   node dev/tools/slot.mjs -- node dev/coop-dance.mjs
import { open } from './headless.mjs';
const H = await open(), G = await open(); let result = null;
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Settings.v.partner = false; Sound.init(); Sound.setVolume(0); });
  await H.page.evaluate(() => { Settings.set('hero', 'vee'); Player.setHero('vee', true); }); await G.page.evaluate(() => { Settings.set('hero', 'clyde'); Player.setHero('clyde', true); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  const step = async (s) => { for (let i = 0; i < Math.round(s / 0.1); i++) { await H.page.evaluate(() => __run(0.1)); await G.page.evaluate(() => __run(0.1)); } };
  await H.page.evaluate(() => Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 })); await step(2);
  for (const [h, x] of [[H, 0], [G, 1]]) await h.page.evaluate((x) => { Player.x = x; Player.z = -2; Player.y = World.groundAt(x, -2, 1); Club.release(); }, x);
  await step(2);
  const o = { on: [await H.page.evaluate(() => ClubDance.on()), await G.page.evaluate(() => ClubDance.on())] };
  // the guest alone presses: the host's heat rises from it
  const h0 = await H.page.evaluate(() => { ClubDance.heat = 0; return ClubDance.heat; });
  for (let i = 0; i < 4; i++) { await G.page.evaluate(() => tap(Input.binds.kb.attack)); await step(0.4); }
  o.hostFromGuest = await H.page.evaluate(() => +ClubDance.heat.toFixed(3)); o.guestHeat = await G.page.evaluate(() => +ClubDance.heat.toFixed(3));
  // both together: in step
  await H.page.evaluate(() => { ClubDance.stepT = 0; }); await H.page.evaluate(() => tap(Input.binds.kb.attack)); await G.page.evaluate(() => tap(Input.binds.kb.attack)); await step(0.3);
  o.inStep = await H.page.evaluate(() => (ClubDance.stepT || 0) > 0); o.guestStep = await G.page.evaluate(() => (ClubDance.stepT || 0) > 0);
  // the hand: up close and slow, the line gone (two moves made), no prompt: it joins by itself on both
  await H.page.evaluate(() => tap(Input.binds.kb.attack)); await step(0.5); o.hand = [await H.page.evaluate(() => ClubDance.hand), await G.page.evaluate(() => ClubDance.hand)];
  o.noPrompt = [await H.page.evaluate(() => !Dialogue.offers.some((q) => /HAND/.test(q.label || ''))), await G.page.evaluate(() => !Dialogue.offers.some((q) => /HAND/.test(q.label || '')))];
  result = { ...o, errs: { host: await H.page.evaluate(() => __errs.slice(0, 4)), guest: await G.page.evaluate(() => __errs.slice(0, 4)) } };
} catch (e) { result = { threw: String(e && e.stack || e).slice(0, 600) }; }
finally { await H.close(); await G.close(); }
console.log(JSON.stringify(result, null, 1));
