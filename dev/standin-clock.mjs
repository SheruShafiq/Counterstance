// The stand-in keeps the player solo (HQ, 2026-10-29: "A solo human with a bot beside them is solo"): in a solo campaign with the stand-in
// (bot.js, a frame in this page, linked locally) Time.coop stays false, so a parry's hit-stop, a Counter's hold, slow motion and the pause
// are the player's; and the stand-in's own game runs on the player's clock (Time.host): held through the hit-stop, the Counter and the
// pause, slowed with the slow motion. In real time: the stand-in runs on its own frames, which the stepped harness can't host.
import {open} from './headless.mjs';
const H = await open({ path: '/?agent#playground/1/vee', w: 960, h: 540 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (fn, a) => H.page.evaluate(fn, a), W = (s) => ev((x) => Bot.frame.contentWindow.eval(x), s), out = [];
const ok = (c, text) => { if (!c) throw new Error(text); out.push(text); };
const waitFor = async (fn, secs = 15) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (await fn()) return true; await sleep(250); } return !!(await fn()); };
// the stand-in's game time over its own real time across ms (1 running free, 0 held): its frame rate under load doesn't enter it
const runs = async (ms) => { const a = JSON.parse(await W('JSON.stringify([Time.game, Time.real])')); await sleep(ms); const b = JSON.parse(await W('JSON.stringify([Time.game, Time.real])')); return b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : NaN; };
// the fight is stilled first where the stand-in should run free: the player's own hit-stops and slow motion in a live fight hold it too (0.39 in one run)
const calm = () => ev(() => { for (const e of Enemies.list) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; Time.reset(); Game.release = null; });
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 });
  // nothing is drawn, here or in the stand-in's frame: the clocks are read, never pixels (HQ, 2026-10-31: the parallel check)
  await ev(() => { R.render = () => {}; });
  await ev(() => { Settings.set('partner', true); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 1 }); });
  ok(await waitFor(() => ev(() => Net.connected && !!Net.local && Partner.here), 150), 'the stand-in came by its own rule and linked in the page');
  await ev(() => { try { Bot.frame.contentWindow.R.render = () => {}; } catch (e) { /* not booted yet: drawn as before */ } });
  ok(await ev(() => !Time.coop) && !(await W('Time.coop')), 'a solo player with the stand-in is solo: Time.coop false on both sides');
  await ev(() => { PG.invulnerable = true; Player.hp = Player.maxHp; });
  ok(await ev(() => Game.state === 'play'), "the stand-in's arrival doesn't pause the player (its frame never takes the focus)");
  await calm(); const free = await runs(1500); ok(free > 0.9, `the stand-in's game runs with the player's (${free.toFixed(2)} of real time)`);
  // a hit-stop held long enough to measure: both worlds hold
  await ev(() => { if (!Enemies.list.some((q) => q.alive)) Enemies.spawn('ronin', Player.x + 3, Player.z + 3, { spawn: 'none' }); Time.hitstop = 30; window.__h = { t: Time.game, e: Enemies.list.find((q) => q.alive) }; __h.ex = __h.e ? __h.e.x + __h.e.z : 0; }); await sleep(300);
  const heldBot = await runs(1500), held = await ev(() => ({ host: Time.game - __h.t, enemy: __h.e ? Math.abs(__h.e.x + __h.e.z - __h.ex) : 0 })); await ev(() => { Time.hitstop = 0; });
  ok(held.host < 1e-6 && held.enemy < 1e-6 && heldBot === 0, `a hit-stop holds the player's world and the stand-in's (host ${held.host}, stand-in ${heldBot})`);
  await sleep(500);
  // a Counter holds both (the stand-in reads the player's Game.release, as it reads Game.state)
  ok(await ev(() => { Game.release = Game.release || { probe: 1 }; const s = Bot.frame.contentWindow.eval('Time.scale'); Game.release = null; return s === 0; }), "a Counter holds the stand-in's world (its scale 0 while the player's Counter runs)");
  // slow motion: the player's, and the stand-in slowed with it
  await ev(() => Time.slowmo(0.25, 30, 0.1)); await sleep(100); const slow = await runs(1500);
  ok(await ev(() => Time.slow < 0.3) && slow > 0.15 && slow < 0.35, `slow motion is the player's and the stand-in's (${slow.toFixed(2)} of real time)`);
  await ev(() => Time.reset());
  // the pause stops both, and the campaign's clock
  await ev(() => Game.pause()); await sleep(200); const c0 = await ev(() => Campaign.clock), paused = await runs(1500), c1 = await ev(() => Campaign.clock);
  ok(paused === 0 && c1 === c0, `the pause stops the stand-in (${paused}) and the campaign's clock`);
  await ev(() => Game.resume()); await calm(); await sleep(300); const after = await runs(1500); ok(after > 0.9, `both run again after the pause (${after.toFixed(2)} of real time)`);
  const errs = await ev(() => (window.__errs || []).slice(0, 3)); ok(!errs.length, 'no frame errors');
  console.log(JSON.stringify({ ok: true, checks: out }, null, 1));
} catch (e) { console.log(JSON.stringify({ ok: false, checks: out, threw: String(e.message || e) }, null, 1)); process.exitCode = 1; }
finally { await H.close(); }
