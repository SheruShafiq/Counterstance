// CS-234: real two-page WebRTC link; visual pose travels in the existing pose slot, contact events never echo.
import { open } from './headless.mjs';
let H, G; const checks = [];
const assert = (ok, s) => { if (!ok) throw Error(s); checks.push(s); };
try {
  H = await open({ gpu: true }); G = await open({ gpu: true });
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Variant.set('embodiedMotion', 'B'); Variant.set('embodiedImpact', 'B'); });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate(c => Net.join(c), offer); await H.page.evaluate(c => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await H.page.evaluate(() => Game.startPlayground(9)); await G.page.waitForFunction(() => Game.mode === 'playground');
  for (const h of [H, G]) await h.page.evaluate(() => { __run(0.3); Dojo.clear(); });
  const sent = await H.page.evaluate(() => {
    Player.setHero('clyde', true); Embodied.receive(Player, 1, 0, 2, 0.8, true); Player.animate(1 / 60);
    const raw = poseArr(Player.anim.pose), visual = poseArr(Embodied.pose(Player));
    const send = Net.send; Net.send = function (channel, m) { if (m.t === 's') window.__bodyPacket = m; return send.call(this, channel, m); };
    Net.sendT = 0; Net.tick(0.1); return { raw, visual, packet: window.__bodyPacket };
  });
  assert(sent.packet && JSON.stringify(sent.packet.p) === JSON.stringify(sent.visual), 'sender uses visual pose');
  assert(JSON.stringify(sent.raw) !== JSON.stringify(sent.visual), 'gameplay pose remains separate');
  await G.page.waitForFunction(q => Partner.net && Partner.net.q >= q, sent.packet.q);
  const received = await G.page.evaluate(() => Partner.net.p);
  assert(JSON.stringify(received) === JSON.stringify(sent.visual), 'partner receives exactly one correction');
  const contact = await H.page.evaluate(() => {
    const P = Player; P.setHero('vee', true); P.yaw = 0; P.onGround = true;
    const e = Enemies.spawn('ronin', P.x, P.z + 1.8, { spawn: 'none' }); e.state = 'idle'; e.y = P.y; e.yaw = 0; e.animate(.1);
    P.state = 'attack'; P.attack = { def: ATTACKS.s3, hits: new Set(), t: 0 }; P.anim.play(A.thrust); P.embodied = null;
    for (let i = 0; i < 16; i++) { P.anim.update(1 / 120, P); solveRig(P, P.J); Embodied.step(P, 1 / 120); }
    const raw = poseArr(P.anim.pose), visual = poseArr(Embodied.pose(P)), applied = P.embodied.contact.applied;
    Net.sendT = 0; Net.tick(.1); return { raw, visual, applied, packet: window.__bodyPacket };
  });
  assert(contact.applied > .01 && JSON.stringify(contact.raw) !== JSON.stringify(contact.visual), 'target contact changes only the visual pose');
  await G.page.waitForFunction(q => Partner.net && Partner.net.q >= q, contact.packet.q);
  assert(await G.page.evaluate(p => JSON.stringify(Partner.net.p) === JSON.stringify(p), contact.visual), 'target contact reaches the partner without another solve');
  const before = await G.page.evaluate(() => ImpactScore.stats.received);
  await H.page.evaluate(() => { ImpactScore.emit('parry', Player.x, Player.y + 1, Player.z, 0, 0, 1, 2); ImpactScore.flush(1 / 60); });
  await G.page.waitForFunction(n => ImpactScore.stats.received > n, before);
  const hBefore = await H.page.evaluate(() => ImpactScore.stats.received);
  await G.page.evaluate(() => ImpactScore.flush(1 / 60));
  await H.page.evaluate(() => __run(0.05));
  assert(await H.page.evaluate(n => ImpactScore.stats.received === n, hBefore), 'remote impact does not echo');
  for (const h of [H, G]) assert(await h.page.evaluate(() => Time.coop && Time.scale === 1 && __errs.length === 0), 'co-op clock and frames healthy');
  console.log(JSON.stringify({ ok: true, checks }));
} catch (e) { console.error(JSON.stringify({ ok: false, checks, error: e.message })); process.exitCode = 1; }
finally { if (H) await H.close(); if (G) await G.close(); }
