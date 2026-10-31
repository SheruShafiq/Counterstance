// CS-190, FB-1021 (2026-10-21, HQ's gate): the eyes' comic shapes over a real two-page link. The guest goes down: tears on the guest, and the
// same shape on the host's view of them (one byte, the effect replay's allow-list); the host revives them: tears again on the guest (revived),
// a heart on the host (the one who brought them back); the host heals them from afar: a heart on the guest; low on health with the partner
// near: plead. Each is the hero's own: the partner's shape never fires the other's trigger. (js/manpu.js)
import { open } from './headless.mjs';
let H, G; const checks = [];
const assert = (ok, s) => { if (!ok) throw Error(s); checks.push(s); };
try {
  H = await open({ gpu: true }); G = await open({ gpu: true });
  // nothing is drawn: the shapes are read from Manpu.log, never from pixels (HQ, 2026-10-31: the parallel check)
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate(c => Net.join(c), offer); await H.page.evaluate(c => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await H.page.evaluate(() => Game.startPlayground(9)); await G.page.waitForFunction(() => Game.mode === 'playground');
  for (const h of [H, G]) await h.page.evaluate(() => { __run(0.5); Dojo.clear(); __run(4.5); Manpu.log.length = 0; Player.manpu = null; });
  await H.page.waitForFunction(() => Partner.here); await G.page.waitForFunction(() => Partner.here);
  const log = (p) => p.page.evaluate(() => Manpu.log.map((l) => `${l.who} ${l.name} (${l.why})`));
  const step = (p, s = 0.1) => p.page.evaluate((t) => __run(t), s);
  const settle = async () => { for (let i = 0; i < 6; i++) { await step(H, 0.05); await step(G, 0.05); } };
  // down
  await G.page.evaluate(() => Player.takeHit({ dmg: 9999, weight: 'light', fx: Player.x + 1, fz: Player.z })); await settle();
  let g = await log(G), h = await log(H);
  assert(g.includes('player tears (downed)'), `the guest downed: tears (guest: ${g})`);
  assert(h.includes("partner tears (the partner's)"), `the host sees the guest's tears, sent as one byte (host: ${h})`);
  // revived by the host's ability
  await G.page.evaluate(() => { Manpu.log.length = 0; }); await H.page.evaluate(() => { Manpu.log.length = 0; Player.manpu = null; Net.send('ev', { t: 'reviveAb' }); }); await settle(); await settle(); // (the guest's log cleared first: the message lands as soon as it arrives)
  g = await log(G); h = await log(H);
  assert(g.includes('player tears (revived)'), `the guest revived: tears (guest: ${g})`);
  assert(h.includes('player heart (revived the partner)'), `the host who revived them: a heart (host: ${h})`);
  // healed from afar, after the 4 s between shapes
  for (let i = 0; i < 10; i++) { await step(H, 0.5); await step(G, 0.5); }
  await G.page.evaluate(() => { Manpu.log.length = 0; Player.hp = Player.maxHp * 0.6; }); await H.page.evaluate(() => { Manpu.log.length = 0; Net.send('ev', { t: 'heal', n: 8 }); }); await settle();
  g = await log(G); assert(g.includes('player heart (healed from afar)'), `healed from afar: a heart (guest: ${g})`);
  // low, the partner near
  for (let i = 0; i < 10; i++) { await step(H, 0.5); await step(G, 0.5); }
  await G.page.evaluate(() => { Manpu.log.length = 0; Player.x = Partner.x + 2; Player.z = Partner.z; Player.hp = Player.maxHp * 0.2; }); await settle();
  g = await log(G); assert(g.includes('player plead (low, the partner near)'), `low with the partner near: plead (guest: ${g})`);
  h = await log(H); assert(h.filter((l) => l.startsWith('player')).length === 0, `through the heal and the plead, the host's own eyes fired nothing: only the guest's, as the partner's (host: ${h})`);
  for (const p of [H, G]) assert(await p.page.evaluate(() => Time.coop && __errs.length === 0), 'co-op clock and frames healthy');
  console.log(JSON.stringify({ ok: true, checks }));
} catch (e) { console.error(JSON.stringify({ ok: false, checks, error: e.message })); process.exitCode = 1; }
finally { if (H) await H.close(); if (G) await G.close(); }
