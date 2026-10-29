// The drones and Noor in co-op (js/drones.js, boss.js 'noor'; HQ, 2026-10-29, "co-op first"), over a real local link: the host runs them;
// the guest's puppets are drones (their body, not a person's); a dive's wind-up reaches the guest as the rotor glow (on the pose's grip
// channel, nothing new on the wire); a dive at the guest goes over the link, lands on the guest's machine and the host's clip hook names
// the partner; the guest's cut kills a drone on the host and its wreck falls on both.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer);
  await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await H.page.evaluate(() => { Game.startPlayground(9); __run(0.3); }); await G.page.waitForFunction(() => Game.mode === 'playground');
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  // a value read over the link is waited for, never assumed after fixed steps (HQ, 2026-10-29: fixed sleeps failed under load)
  const until = async (fn, secs = 15, dt = 1 / 30) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (await fn()) return true; await step(1, dt); } return !!(await fn()); };
  await step();
  await G.page.evaluate(() => { Player.x = -95; Player.z = 9; Player.y = 0; Player.hp = Player.maxHp; PG.invulnerable = false; });
  await H.page.evaluate(() => { for (const q of Enemies.list) q.alive = false; Player.x = -95; Player.z = -6; Player.y = 0; PG.invulnerable = true; window.__clip = []; Boss.on('noor', 'clip', (e, i) => __clip.push(i.hero === Partner ? 'partner' : 'host')); Boss.on('drone', 'clip', (e, i) => __clip.push(i.hero === Partner ? 'partner' : 'host'));
    window.__noor = Enemies.spawn('ronin', -95, 20, { spawn: 'none', bossId: 'noor' }); for (const d of __noor.pair) d.cooldown = 99; });
  assert(await until(() => G.page.evaluate(() => { const d = Enemies.list.filter((e) => e.remote && e.alive && e.type === 'drone'); return d.length === 2 && d.every((e) => e.fig instanceof DroneFigure); })), "the guest's puppets of Noor's pair are drones");
  // a dive at the guest: its wind-up seen there, then it lands there
  await H.page.evaluate(() => { const d = __noor.pair[0]; d.x = Partner.x + 3; d.z = Partner.z + 3; d.y = Partner.y + 2.6; d.tgt = Partner; d.tgtT = 99; Drones.next.clear(); Drones.dive(d, Partner); });
  let glow = 0; await until(async () => { glow = Math.max(glow, await G.page.evaluate(() => Math.max(0, ...Enemies.list.filter((e) => e.remote && e.type === 'drone').map((e) => e.anim.pose.grip || 0)))); return glow > 0.4; }, 15, 1 / 60);
  assert(glow > 0.4, `the wind-up reaches the guest as the rotor glow (${glow.toFixed(2)})`);
  const hp0 = 100; await until(() => H.page.evaluate(() => __clip.length > 0));
  const hp1 = await G.page.evaluate(() => Player.hp), clip = await H.page.evaluate(() => __clip.slice());
  assert(hp1 < hp0 && clip.includes('partner'), `the dive lands on the guest (${hp0} → ${hp1}) and the host's hook names the partner`);
  // the guest's cut kills a drone; its wreck on both machines
  const w0 = await G.page.evaluate(() => Enemies.corpses.length);
  await G.page.evaluate(() => { const d = Enemies.list.find((e) => e.remote && e.alive && e.type === 'drone'); d.takeHit({ dmg: 99, kind: 'slash', dir: [0, 1], power: 1, x: d.x, y: d.y, z: d.z }); });
  await until(async () => (await H.page.evaluate(() => __noor.pair.some((d) => !d.alive))) && (await G.page.evaluate((n) => Enemies.corpses.length > n, w0)));
  const hostDead = await H.page.evaluate(() => __noor.pair.filter((d) => !d.alive).length), w1 = await G.page.evaluate(() => Enemies.corpses.length), hw = await H.page.evaluate(() => Enemies.corpses.filter((c) => c.groups && c.update && c.rest !== undefined).length);
  assert(hostDead >= 1 && w1 > w0 && hw >= 1, `the guest's cut kills it on the host (${hostDead} down) and the wreck falls on both`);
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);
  assert(errs.every((e) => e.length === 0), 'no frame errors on either client');
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, checks: out, threw: String(e.message || e) })); process.exitCode = 1; }
finally { await H.close(); await G.close(); }
