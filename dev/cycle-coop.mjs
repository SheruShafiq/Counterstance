// The cycle in co-op (js/cycle.js; CS-030's 00:50 flight; HQ 2026-10-29: "co-op first ... a co-op script over a real link"), over a real
// local link: the host is Vee and drives, the guest is Clyde and rides. The route's leg starts on both, each machine mounting its own hero;
// the driver's machine owns the bike and the guest's follows it; the guest sees Vee on the bike's front seat; the bike turning never turns
// the guest's camera (rule 5); the guest shoots from the back; a crash throws both off and one press puts each back on; the leg's end
// fires on both machines.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; window.__cyc = { end: 0, crash: 0 }; Cycle.on('end', () => __cyc.end++); Cycle.on('crash', () => __cyc.crash++); });
  await H.page.evaluate(() => Player.setHero('vee', true)); await G.page.evaluate(() => Player.setHero('clyde', true));
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer);
  await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  const until = async (fn, secs = 15, dt = 1 / 30) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (await fn()) return true; await step(1, dt); } return !!(await fn()); };
  await H.page.evaluate(() => { Campaign.start(null, 'line'); __run(0.3); }); await until(() => G.page.evaluate(() => Game.mode === 'campaign' && Campaign.place === 'line'));
  await step(3);
  await H.page.evaluate(() => Cycle.route('flight', { leg: 2 }));
  assert(await until(async () => (await H.page.evaluate(() => Player.state === 'ride' && Cycle.mine === 'driver')) && (await G.page.evaluate(() => Player.state === 'ride' && Cycle.mine === 'rider'))), 'the leg starts on both: the host Vee at the bars, the guest Clyde behind');
  const yaw0 = await G.page.evaluate(() => Cam.yaw);
  await H.page.evaluate(() => hold('KeyW', true)); await step(40, 1 / 30); await H.page.evaluate(() => hold('KeyD', true)); await step(12, 1 / 30); await H.page.evaluate(() => hold('KeyD', false)); await step(10, 1 / 30);
  const hb = await H.page.evaluate(() => Cycle.at()), gb = await G.page.evaluate(() => Cycle.at());
  assert(hb.v > 10 && Math.hypot(hb.x - gb.x, hb.z - gb.z) < 2.5, `the guest's bike follows the driver's (${hb.v.toFixed(1)} m/s, ${Math.hypot(hb.x - gb.x, hb.z - gb.z).toFixed(2)} m apart)`);
  const seen = await G.page.evaluate(() => { const b = Cycle.bike; return { st: Partner.state, d: Math.hypot(Partner.x - (b.x + Math.sin(b.yaw) * 0.12), Partner.z - (b.z + Math.cos(b.yaw) * 0.12)), me: Math.hypot(Player.x - (b.x - Math.sin(b.yaw) * 0.5), Player.z - (b.z - Math.cos(b.yaw) * 0.5)) }; });
  assert(seen.st === 'ride' && seen.d < 0.3 && seen.me < 0.3, `on the guest's screen Vee sits at the bars and Clyde behind (${seen.d.toFixed(2)}, ${seen.me.toFixed(2)} m)`);
  const yaw1 = await G.page.evaluate(() => Cam.yaw);
  assert(Math.abs(yaw1 - yaw0) < 1e-6 && Math.abs(hb.yaw - Math.PI) > 0.05, `the bike turned (${(hb.yaw * 57.3).toFixed(0)}°) and the guest's camera did not (rule 5)`);
  const a0 = await G.page.evaluate(() => Player.gun ? Player.gun.ammo : -1); await G.page.evaluate(() => Input.press('attack')); await step(4, 1 / 30); const a1 = await G.page.evaluate(() => Player.gun ? Player.gun.ammo : -1);
  assert(a0 > 0 && a1 < a0, `the rider shoots from the back (ammo ${a0} → ${a1})`);
  await H.page.evaluate(() => { hold('KeyW', false); Cycle.crash(22); });
  assert(await until(async () => (await G.page.evaluate(() => !Cycle.mine && Player.state !== 'ride' && __cyc.crash > 0)) && (await H.page.evaluate(() => !Cycle.mine))), 'a crash throws both off, on both machines');
  await until(() => Promise.all([H, G].map((h) => h.page.evaluate(() => Player.onGround))).then((a) => a.every(Boolean)), 6);
  await step(12, 1 / 30); for (const h of [H, G]) await h.page.evaluate(() => Input.press('use')); await step(3, 1 / 30);
  assert(await until(async () => (await H.page.evaluate(() => Cycle.mine === 'driver')) && (await G.page.evaluate(() => Cycle.mine === 'rider'))), 'one press each and both are back on (never a game over)');
  await H.page.evaluate(() => { const b = Cycle.bike, e = Campaign.def.exit; b.x = e[0]; b.z = e[1] + 3; b.yaw = Math.PI; hold('KeyW', true); });
  assert(await until(async () => (await H.page.evaluate(() => __cyc.end === 1)) && (await G.page.evaluate(() => __cyc.end === 1))), "the route's end fires once on each machine");
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);
  assert(errs.every((e) => e.length === 0), 'no frame errors on either client' + (errs.flat().length ? ': ' + errs.flat().slice(0, 2).join(' | ') : ''));
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, checks: out, threw: String(e.message || e) })); process.exitCode = 1; }
finally { await H.close(); await G.close(); }
