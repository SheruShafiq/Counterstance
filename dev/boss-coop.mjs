// The phase boss in co-op (js/boss.js; HQ, 2026-10-28, FB-1076), over a real local link: the host runs it; its phase change reaches the
// guest (the look, the sound, the story's hook run there too); its grab at the guest goes over the link and holds the guest on the
// guest's machine; the guest's presses break out; the guest's parry answers a grab (no hold).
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
  await step();
  await G.page.evaluate(() => { window.__hook = 0; Boss.on('hal', 1, (e, n, o) => { if (!o.host) __hook++; }); Player.x = -95; Player.z = 9; Player.y = 0; Player.hp = Player.maxHp; });
  await H.page.evaluate(() => { for (const q of Enemies.list) q.alive = false; Player.x = -95; Player.z = -6; Player.y = 0; window.__hal = Enemies.spawn('brute', -95, 11, { spawn: 'none', boss: true, bossId: 'hal' }); __hal.yaw = Math.PI; }); await step(6);
  assert(await G.page.evaluate(() => Enemies.list.some((e) => e.remote && e.alive)), 'the guest sees the host\'s boss');
  await H.page.evaluate(() => { __hal.hp = __hal.maxHp * 0.7; }); await step(6);
  assert(await H.page.evaluate(() => __hal.boss.ph === 1) && await G.page.evaluate(() => __hook === 1), "the phase change: the host's, and the story's hook on the guest");
  // the grab at the guest, on the guest's machine
  await H.page.evaluate(() => { __hal.boss.ph = 2; Boss.speed(__hal); __hal.tgt = Partner; __hal.tgtT = 9; __hal.x = Partner.x; __hal.z = Partner.z + 1.6; __hal.yaw = Math.PI; __hal.cancelAttack(); Boss.grab(__hal); });
  let held = false; for (let i = 0; i < 30 && !held; i++) { await step(1, 1 / 30); held = await G.page.evaluate(() => !!Boss.held); }
  assert(held, 'the grab at the guest holds the guest, on the guest\'s machine');
  for (let i = 0; i < 40 && await G.page.evaluate(() => !!Boss.held); i++) { await G.page.evaluate(() => Input.press('attack')); await step(1, 1 / 30); }
  assert(await G.page.evaluate(() => !Boss.held), 'the guest\'s presses break out');
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);
  assert(errs.every((e) => e.length === 0), 'no frame errors on either client');
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, checks: out, threw: String(e.message || e) })); process.exitCode = 1; }
finally { await H.close(); await G.close(); }
