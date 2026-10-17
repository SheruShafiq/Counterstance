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
  // A controlled reachable pair over the real link, first owned by the host, then by the guest.
  const paired = await H.page.evaluate(() => {
    const P = Player; P.state = 'free'; P.attack = null; P.onGround = true; P.yaw = 0; P.anim.overlay = null;
    P.anim.play(A.parryHeavy); P.anim.update(.045, P); solveRig(P, P.J); P.embodied = null;
    const e = window.__pairEnemy = Enemies.spawn('ronin', P.x, P.z + 1, { spawn: 'none' }); e.onGround = true; e.state = 'idle'; e.yaw = 0; e.anim.clip = null; e.anim.proc = null;
    copyPose(P.anim.pose, e.anim.pose); solveRig(e, e.J);
    const side = new V3().crossVectors(P.J.bDir, new V3(0, 1, 0)).normalize().multiplyScalar(.12);
    e.x += P.J.haR.x + side.x - e.J.haR.x; e.y += P.J.haR.y - e.J.haR.y; e.z += P.J.haR.z + side.z - e.J.haR.z; solveRig(e, e.J);
    const raw = JSON.stringify([P.anim.pose, P.J, e.anim.pose, e.J]); const ok = ContactRig.beginPair(P, e);
    Net.enT = 0; Net.tick(.1); return { id: e.netId, ok, intact: raw === JSON.stringify([P.anim.pose, P.J, e.anim.pose, e.J]), visual: poseArr(Embodied.pose(e)) };
  });
  assert(paired.ok && paired.intact, 'host pair preserves both gameplay rigs');
  await G.page.waitForFunction(id => Net.remote.has(id), paired.id);
  assert(await G.page.evaluate(({ id, visual }) => JSON.stringify(Net.remote.get(id).net.pose) === JSON.stringify(visual) && !Net.remote.get(id).embodied, paired), 'host paired enemy travels once, without replica correction');
  await H.page.evaluate(() => { const e = window.__pairEnemy; e.embodied = null; Player.embodied = null; Net.enT = 0; Net.tick(.1); });
  await G.page.evaluate(id => {
    const e = Net.remote.get(id), P = Player; blendPose(e.anim.pose, e.net.pose, 1); solveRig(e, e.J);
    P.setHero('vee', true); P.state = 'free'; P.onGround = true; P.yaw = e.yaw; P.anim.play(A.parryHeavy); P.anim.overlay = null;
    copyPose(e.anim.pose, P.anim.pose); solveRig(P, P.J);
    const side = new V3().crossVectors(e.J.bDir, new V3(0, 1, 0)).normalize().multiplyScalar(.12);
    P.x += e.J.haR.x + side.x - P.J.haR.x; P.y += e.J.haR.y - P.J.haR.y; P.z += e.J.haR.z + side.z - P.J.haR.z; solveRig(P, P.J);
    P.embodied = null; P.parryWin = 1; P.caught = false; Net.sendT = 0; Net.tick(.1);
  }, paired.id);
  await H.page.waitForFunction(() => Partner.net?.og && Partner.net?.p);
  await H.page.evaluate(() => {
    Partner.update(1); const e = window.__pairEnemy; window.__pairAnswers = 0;
    const receive = Net.onStrikeResult; Net.onStrikeResult = function (m) { window.__pairReply = m; return receive.call(this, m); };
    Net.strikeRemote(e, { src: e, kind: 'melee', weight: 'medium', dmg: 14, x: Partner.net.x, y: Partner.net.y + 1, z: Partner.net.z, fx: e.x, fy: e.y + 1, fz: e.z,
      onParry: info => { window.__pairAnswers++; e.onParried(info, {}); } });
  });
  await H.page.waitForFunction(() => window.__pairAnswers === 1);
  const guestPair = await H.page.evaluate(() => {
    const e = window.__pairEnemy, active = !!e.embodied?.pair.active, raw = poseArr(e.anim.pose), visual = poseArr(Embodied.pose(e));
    const age = e.embodied?.pair.age; Net.onStrikeResult(window.__pairReply);
    const duplicate = window.__pairAnswers === 1 && e.embodied?.pair.age === age;
    Net.enT = 0; Net.tick(.1); return { active, raw, visual, duplicate };
  });
  assert(guestPair.active && guestPair.duplicate && JSON.stringify(guestPair.raw) !== JSON.stringify(guestPair.visual), 'guest parry gives the host one bounded enemy correction');
  await G.page.waitForFunction(({ id, pose }) => JSON.stringify(Net.remote.get(id)?.net.pose) === JSON.stringify(pose), { id: paired.id, pose: guestPair.visual });
  assert(await G.page.evaluate(id => !Net.remote.get(id).embodied && Player.embodied?.pair.active, paired.id), 'guest corrects only its hero and receives the finished enemy pose');
  assert(await H.page.evaluate(() => {
    const e = window.__pairEnemy; e.embodied.pair.active = false;
    for (const v of [[1, 0, 0], [NaN, 0, 0], [0, 0], null]) ContactRig.receivePair(e, v);
    return !e.embodied.pair.active;
  }), 'invalid or oversized peer corrections are ignored');
  for (const h of [H, G]) await h.page.evaluate(() => { __run(.2); ImpactScore.reset(); });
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
