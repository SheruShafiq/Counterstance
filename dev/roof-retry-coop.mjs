// The roof's retry in co-op over a real local link (HQ, 2026-11-02: "co-op should match solo ... Retry at 50% with no repeat of the exchange,
// for both machines"): host Clyde, guest Vee, the roof from 00:17. The first entry: Vee at 15%, the exchange on both. The host falls, Retry
// checkpoint: Vee back at half on her own machine (the guest's), the exchange not said again, no hang (seam 7). Prints one JSON line; exits 1 on a
// failed step.   node dev/tools/slot.mjs -- node dev/roof-retry-coop.mjs
import { open } from './headless.mjs';
const LIMIT = setTimeout(() => { console.log(JSON.stringify({ ok: false, error: 'the run passed 20 minutes' })); process.exit(1); }, 20 * 60e3);
const H = await open(), G = await open(), P = [H, G], steps = {}, info = {};
try {
  for (const h of P) await h.page.evaluate(() => { Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected, null, { timeout: 90e3 })));
  for (const [h, hero] of [[H, 'clyde'], [G, 'vee']]) await h.page.evaluate(async (hero) => { await import('/dev/drive.js'); R.render = () => {}; Settings.set('hero', hero); Player.setHero(hero, true); window.__said = 0; const a0 = Dialogue.aside; Dialogue.aside = function (L) { if ((L || []).some((l) => /energy/.test(l.text))) __said++; return a0.apply(this, arguments); }; }, hero);
  const S = (h) => h.page.evaluate(() => { const f = Rooftop.scene && Rooftop.scene.f; return { st: Game.state, T: Rooftop.scene ? +Rooftop.scene.T.toFixed(1) : null, hang: !!(f && f.hang), retry: !!(f && f.retry), hp: +(Player.hp / Player.maxHp).toFixed(2), said: __said, energy: Dialogue.asides.filter((a) => /energy/.test(a.text)).length }; });
  const step = async (n, keep = true, dt = 0.1) => { for (let i = 0; i < n; i++) for (const h of P) await h.page.evaluate(([d, k]) => { if (k && Player.state !== 'dead') Player.hp = Math.max(Player.hp, Player.maxHp * 0.5); __run(d); }, [dt, keep]); };
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.2); });
  await G.page.waitForFunction(() => Game.mode === 'campaign' && Campaign.place === 'roof', null, { timeout: 60e3 }); await step(3, false);
  info.first = await Promise.all(P.map(S)); await step(50); info.firstSaid = await Promise.all(P.map(S));
  steps.firstBleeding = info.first[1].hp < 0.2; steps.firstExchange = info.firstSaid[0].said === 1;
  await H.page.evaluate(() => { Player.hp = 0; Player.die(); });
  for (let i = 0; i < 40 && (await S(H)).st !== 'deadmenu'; i++) await step(5, false);
  for (const h of P) await h.page.evaluate(() => { __said = 0; });
  await H.page.evaluate(() => Game.retry()); await new Promise((r) => setTimeout(r, 500)); await step(3, false);
  info.retry = await Promise.all(P.map(S)); await step(100); info.after = await Promise.all(P.map(S));
  steps.retryBoth = info.retry.every((s) => s.retry && s.st === 'play'); steps.veeHalf = info.retry[1].hp >= 0.45;
  steps.noExchange = info.after.every((s) => s.said === 0 && s.energy === 0); steps.noHang = info.after.every((s) => !s.hang);
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs))); steps.noErrors = errors.every((e) => !e.length);
  console.log(JSON.stringify({ ...steps, info, errors })); if (!Object.values(steps).every(Boolean)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 3).join('\n')); process.exitCode = 1; }
clearTimeout(LIMIT); process.exit();
