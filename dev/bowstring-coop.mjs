// CS-020 (2026-10-24, the bowstring, co-op): over a real two-page link, both hands drawn at once are two voices on each machine (mine, and the
// partner's a fifth up, from their state), each landing on its own hand (mine on my Counter's frame; theirs on their 'ctr' word), and a gather
// the host breaks falls on both. js/fightmusic.js in its dry mode (FightMusic.test: the decisions alone, logged), so no audio is needed.
// (Every wait polls on an interval: dev/harness.js stubs requestAnimationFrame, so Playwright's default 'raf' polling never looks twice, and a
// wait that isn't already true on its first look times out. The older co-op scripts' waits happen to be true by then.)
import { open } from './headless.mjs';
let H, G; const checks = [], W = { polling: 100, timeout: 30000 };
const assert = (ok, s) => { if (!ok) throw Error(s); checks.push(s); };
try {
  H = await open({ gpu: true }); G = await open({ gpu: true });
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected, null, W), G.page.waitForFunction(() => Net.connected, null, W)]);
  await H.page.evaluate(() => Game.startPlayground(9)); await G.page.waitForFunction(() => Game.mode === 'playground', null, W);
  for (const h of [H, G]) await h.page.evaluate(() => { __run(0.3); Dojo.clear(); Settings.get('bowstring'); Settings.v.bowstring = true; FightMusic.test(true); __run(1); Combat.debt = 30; });
  const both = (fn, ...a) => Promise.all([H.page.evaluate(fn, ...a), G.page.evaluate(fn, ...a)]);
  const bows = () => both(() => FightMusic.log.filter((e) => e.k === 'bow').map((e) => e.bow + ':' + e.who));
  const settle = () => both(() => __run(0.2)); // (the link carries the other's state in real time; a frame or two reads it)
  const partnerIs = (p, st) => p.page.waitForFunction((s) => Partner.here && Partner.state === s, st, W);
  // both hands drawn: each machine hears two voices
  await both(() => { hold('KeyE', true); __run(0.4); });
  await Promise.all([partnerIs(H, 'gather'), partnerIs(G, 'gather')]); await settle();
  let [h, g] = await both(() => FightMusic.voices.slice().sort());
  assert(h.join() === 'me,partner' && g.join() === 'me,partner', `two voices drawn on each machine (host ${h}, guest ${g})`);
  assert((await both(() => Player.state === 'gather'))[0], 'the host still gathering');
  // the host lets go: its own landing on its frame; the guest hears the partner's string land on the host's word
  await H.page.evaluate(() => { hold('KeyE', false); __run(1 / 60); });
  await G.page.waitForFunction(() => Net.theirCtrAt > 0, null, W); await settle();
  [h, g] = await bows();
  assert(h.includes('land:me') && !h.includes('land:partner'), `the host's own string landed (${h})`);
  assert(g.includes('land:partner') && !g.includes('land:me'), `the guest heard the partner's string land (${g})`);
  const hostLand = await H.page.evaluate(() => { const l = FightMusic.log.find((e) => e.k === 'bow' && e.bow === 'land'), gr = FightMusic.log.filter((e) => e.k === 'grid' && e.why === 'counter'); return { at: l && l.at, grid: gr.map((e) => e.at) }; });
  assert(hostLand.grid.length === 1 && hostLand.grid[0] === hostLand.at, "the host's grid restarted on its own hand's frame");
  const guestGrid = await G.page.evaluate(() => FightMusic.log.filter((e) => e.k === 'grid' && e.why === 'counter').length);
  assert(guestGrid === 0, `the partner's landing inside the guest's own gather left the guest's breath alone (${guestGrid} restarts)`);
  // the guest lets go: the mirror
  await G.page.evaluate(() => { hold('KeyE', false); __run(1 / 60); });
  await H.page.waitForFunction(() => Net.theirCtrAt > 0, null, W); await settle();
  [h, g] = await bows();
  assert(g.filter((x) => x === 'land:me').length === 1, `the guest's own string landed (${g})`);
  assert(h.filter((x) => x === 'land:partner').length === 1, `the host heard the partner's string land (${h})`);
  assert((await both(() => FightMusic.voices.length === 0)).every(Boolean), 'no voice left drawn on either machine');
  // a gather the host breaks (a hit out of it) falls on both
  await both(() => __run(2.5));
  const st = await H.page.evaluate(() => { Combat.debt = 30; hold('KeyE', true); __run(0.5); return { state: Player.state, voices: FightMusic.voices.slice() }; });
  assert(st.state === 'gather' && st.voices.includes('me'), `the host gathers again (${JSON.stringify(st)})`);
  await partnerIs(G, 'gather'); await settle();
  await H.page.evaluate(() => { const P = Player; P.hyperarmor = 0; P.iframes = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' }); hold('KeyE', false); __run(0.1); });
  await G.page.waitForFunction(() => Partner.state !== 'gather', null, W); await settle();
  [h, g] = await bows();
  assert(h.filter((x) => x === 'fall:me').length === 1 && h.filter((x) => x === 'land:me').length === 1, `the broken gather fell on the host (${h})`);
  assert(g.filter((x) => x === 'fall:partner').length === 1 && g.filter((x) => x === 'land:partner').length === 1, `the broken gather fell for the guest (${g})`);
  for (const p of [H, G]) assert(await p.page.evaluate(() => Time.coop && Time.scale === 1 && __errs.length === 0), 'co-op clock and frames healthy');
  await both(() => { FightMusic.test(false); hold('KeyE', false); });
  console.log(JSON.stringify({ ok: true, checks }));
} catch (e) { console.error(JSON.stringify({ ok: false, checks, error: e.message })); process.exitCode = 1; }
finally { if (H) await H.close(); if (G) await G.close(); }
