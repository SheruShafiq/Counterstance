// CS-239 (2026-10-21, HQ: "A kill's beat belongs to the hero who dealt the killing blow"): over a real two-page link, a brute the guest
// kills fires the guest's serious beat and never the host's; one the host kills fires the host's and never the guest's; a ronin fires
// neither. The beat's FX and sound answer where it fires (js/beats.js, js/beatfx.js), so this is the co-op half of the check 'beats'.
import { open } from './headless.mjs';
let H, G; const checks = [];
const assert = (ok, s) => { if (!ok) throw Error(s); checks.push(s); };
try {
  H = await open({ gpu: true }); G = await open({ gpu: true });
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate(c => Net.join(c), offer); await H.page.evaluate(c => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  await H.page.evaluate(() => Game.startPlayground(9)); await G.page.waitForFunction(() => Game.mode === 'playground');
  for (const h of [H, G]) await h.page.evaluate(() => { __run(0.3); Dojo.clear(); window.__kills = []; Beat.listen((k) => { if (k === 'kill') window.__kills.push(Time.real); }); });
  const spawn = (type) => H.page.evaluate((t) => { const e = Enemies.spawn(t, Player.x + 4, Player.z, { spawn: 'none' }); e.cooldown = 99; Net.enT = 0; Net.tick(0.1); return e.netId; }, type);
  const kills = async () => [await H.page.evaluate(() => window.__kills.length), await G.page.evaluate(() => window.__kills.length)];
  const byGuest = async (type) => {
    const id = await spawn(type); await G.page.waitForFunction((i) => Net.remote.has(i), id);
    await G.page.evaluate((i) => Net.remote.get(i).takeHit({ dmg: 99999, dir: [1, 0], kind: 'slash', power: 1 }), id); // (forwarded to the host, which decides)
    await H.page.waitForFunction((i) => !Enemies.list.some((e) => e.netId === i && e.alive), id); await G.page.waitForFunction((i) => !Net.remote.has(i), id);
    await G.page.evaluate(() => __run(0.05)); return kills();
  };
  const byHost = async (type) => {
    const id = await spawn(type); await G.page.waitForFunction((i) => Net.remote.has(i), id);
    await H.page.evaluate((i) => Enemies.list.find((e) => e.netId === i).takeHit({ dmg: 99999, dir: [1, 0], kind: 'slash', power: 1 }), id);
    await G.page.waitForFunction((i) => !Net.remote.has(i), id); await G.page.evaluate(() => __run(0.05)); return kills();
  };
  let [h, g] = await byGuest('ronin'); assert(h === 0 && g === 0, `a ronin the guest kills fires nothing (host ${h}, guest ${g})`);
  [h, g] = await byGuest('brute'); assert(h === 0 && g === 1, `a brute the guest kills fires the guest's beat, not the host's (host ${h}, guest ${g})`);
  [h, g] = await byHost('brute'); assert(h === 1 && g === 1, `a brute the host kills fires the host's beat, not the guest's (host ${h}, guest ${g})`);
  for (const p of [H, G]) assert(await p.page.evaluate(() => Time.coop && Time.scale === 1 && __errs.length === 0), 'co-op clock and frames healthy');
  console.log(JSON.stringify({ ok: true, checks }));
} catch (e) { console.error(JSON.stringify({ ok: false, checks, error: e.message })); process.exitCode = 1; }
finally { if (H) await H.close(); if (G) await G.close(); }
