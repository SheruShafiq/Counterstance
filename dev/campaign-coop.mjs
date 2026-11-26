// Campaign integration over real local WebRTC channels; no matchmaker or remote service.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H,G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host());
  const answer = await G.page.evaluate((c) => Net.join(c), offer);
  await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await H.page.evaluate(() => { Campaign.start(); __run(0.15); });
  await G.page.waitForFunction(() => Game.mode === 'campaign');
  const step = async (n = 3) => { for (let i=0;i<n;i++) { await H.page.evaluate(() => __run(0.1)); await G.page.evaluate(() => __run(0.1)); } };
  await step();
  assert(await G.page.evaluate(() => Campaign.place === 'chapel' && Partner.here), 'guest joins chapel');
  await H.page.evaluate(() => { [Player.x, Player.z] = Campaign.def.exit; Player.y = 0; Campaign.use(); });
  assert(await H.page.evaluate(() => Campaign.place === 'chapel'), 'host cannot leave partner behind');
  await G.page.evaluate(() => { [Player.x, Player.z] = Campaign.def.exit; Player.y = 0; }); await step();
  await G.page.evaluate(() => Campaign.use()); await step();
  assert(await H.page.evaluate(() => Campaign.place === 'approach') && await G.page.evaluate(() => Campaign.place === 'approach'), 'guest exit moves both players');
  await H.page.evaluate(() => Campaign.start({v:1,place:'club',stage:2,clock:87420,explore:false,serial:1})); await step(12);
  const counts = await Promise.all([H.page.evaluate(() => Enemies.list.filter(e=>e.alive).length), G.page.evaluate(() => ({ n: Enemies.list.filter(e=>e.alive).length, allRemote: Enemies.list.every(e=>e.remote), queue:Campaign.queue.length, stage:Campaign.stage, clock:Campaign.clock }))]);
  assert(counts[0]>0 && counts[1].n>0 && counts[1].allRemote && counts[1].queue===0, 'host owns outbreak; guest sees replicas');
  await G.page.evaluate(() => { const e=Enemies.list.find(e=>e.alive); e.takeHit({dmg:1000,dir:[0,1],power:1,kind:'slash'}); }); await step();
  assert(await H.page.evaluate(() => Enemies.list.some(e=>!e.alive) || Combat.stats.kills > 0), 'guest hit reaches host');
  // CS-032 (HQ, 2026-10-28): what the story gives is both machines', and its first use counts from either: the guest uses it first, the host
  // runs the story's staging once for the pair and saves it as used
  await H.page.evaluate(() => { window.__staged = 0; Unlocks.grant('flameDance', () => { __staged++; }); }); await step();
  assert(await G.page.evaluate(() => Unlocks.has('flameDance') && Campaign.fresh.includes('flameDance')), 'the guest has what the host was given');
  await G.page.evaluate(() => { Unlocks.go('flameDance'); Unlocks.go('flameDance'); }); await step(); await H.page.evaluate(() => Unlocks.go('flameDance')); await step();
  assert(await H.page.evaluate(() => __staged === 1 && !Campaign.fresh.includes('flameDance') && !(store.get(Campaign.SAVE, {}).fresh || []).includes('flameDance')) && await G.page.evaluate(() => !Campaign.fresh.includes('flameDance')), "the guest's first use staged once on the host, saved as used");
  const clock = await H.page.evaluate(() => Campaign.clock); const guestClock = await G.page.evaluate(() => Campaign.clock);
  assert(Math.abs(clock-guestClock)<1, 'clock sync within one second');
  await H.page.evaluate(() => Game.retry()); await step();
  assert(await G.page.evaluate(() => Campaign.stage===2 && Player.hp===Player.maxHp && Campaign.place==='club'), 'retry restores both at outbreak checkpoint');
  await G.page.evaluate(() => Game.retry()); await step();
  assert(await G.page.evaluate(() => Campaign.stage===2 && Campaign.place==='club') && await H.page.evaluate(() => Campaign.fightT<1), 'guest retry restarts the host encounter');
  const errs = await Promise.all([H.page.evaluate(()=>__errs), G.page.evaluate(()=>__errs)]);
  assert(errs.every(e=>e.length===0), 'no frame errors on either client');
  console.log(JSON.stringify({ok:true,checks:out,counts,clockDifference:Math.abs(clock-guestClock)},null,2));
} finally { await H.close(); await G.close(); }
