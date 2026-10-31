// The scenes' own music in co-op over a real local WebRTC link (HQ, 2026-10-30: "both handovers checked in co-op (host and guest hear the
// same cue at the same bar)"): the host as Vee at the bars, the guest as Clyde on the back; from the roof's end, the flight (the host's
// bike carried down each leg at 5 m/s, as dev/scenarios/scene-music.js does, so every section sounds), a fight on the line, the works at
// 01:40, then the strip. Both machines run js/scenemusic.js and js/fightmusic.js in their test modes (the decisions alone, no sound), each
// on its own clock (stepped together). Checks: the same sections in the same order on both, each change within half a bar across the
// machines; both yield to the fight; the works' bed begins and ends on both. Writes dev/shots/scene-music-coop-{host,guest}.json.
//   node dev/tools/slot.mjs --minutes 25 -- node dev/scene-music-coop.mjs
// (never hangs: the handshake runs before the harness, whose setTimeout never fires; every page call has a limit; the run stops at 20 min)
import fs from 'node:fs';
import { open } from './headless.mjs';
const LIMIT = setTimeout(() => { console.log(JSON.stringify({ ok: false, error: 'the run passed 20 minutes' })); process.exit(1); }, 20 * 60e3);
const H = await open(), G = await open();
const within = (p, s, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what}: no answer in ${s} s`)), s * 1e3))]);
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
const BAR = 4 * 60 / 124;
try {
  for (const h of [H, G]) await h.page.evaluate(() => { Net.ICE = []; });
  const offer = await within(H.page.evaluate(() => Net.host()), 60, "the host's offer"); const answer = await within(G.page.evaluate((c) => Net.join(c), offer), 60, "the guest's answer");
  await within(H.page.evaluate((c) => Net.accept(c), answer), 60, "the host's accept");
  await Promise.all([H.page.waitForFunction(() => Net.connected, null, { timeout: 90e3 }), G.page.waitForFunction(() => Net.connected, null, { timeout: 90e3 })]);
  for (const [h, hero] of [[H, 'vee'], [G, 'clyde']]) await within(h.page.evaluate(async (hero) => { await import('/dev/drive.js'); R.render = () => {}; SceneMusic.test(true); FightMusic.test(true); PG.invulnerable = true;
    window.__mk = []; Settings.set('hero', hero); Player.setHero(hero, true);
    // a step: frames of 1/60; on the bike's owner the bike carried down the leg's line at 5 m/s
    window.__step = (s, carry) => { for (let i = 0; i < Math.round(s * 60); i++) { const b = Cycle.bike, d = Campaign.def, T = Cycle.trip, R0 = T && Cycle.ROUTES[T.id], X = b && d && d.exit ? (Cycle.ends && R0 ? Cycle.ends(R0.place[R0.legs[T.leg]], d)[1] : d.exit) : null; if (carry && X && Cycle.ownsBike()) { const dx = X[0] - b.x, dz = X[1] - b.z, L = Math.hypot(dx, dz) || 1;
      b.x += dx / L * 5 / 60; b.z += dz / L * 5 / 60; b.yaw = Math.atan2(dx, dz); b.v = 5; } Player.hp = Math.max(Player.hp, Player.maxHp * 0.5); __run(1 / 60); } }; }, hero), 120, 'the harness');
  const step = async (n = 4, carry = false) => { for (let i = 0; i < n; i++) { await H.page.evaluate((c) => __step(0.25, c), carry); await G.page.evaluate((c) => __step(0.25, c), carry); } };
  const mark = (what) => Promise.all([H, G].map((h) => h.page.evaluate((w) => __mk.push({ t: +SceneMusic.now.toFixed(2), what: w }), what)));
  const both = async (fn) => [await H.page.evaluate(fn), await G.page.evaluate(fn)];
  // the roof's end, then the flight
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); }); await step(8);
  await H.page.evaluate(() => { const R0 = Rooftop.scene; if (R0.f.hang) Rooftop.haul(R0); Rooftop.noorDown(R0); }); await step(20);
  for (const h of [H, G]) await h.page.evaluate(() => { Dialogue.cur = null; Dialogue.asides.length = 0; }); // (the roof's closing talk, left open: its key press is skipped here)
  await H.page.evaluate(() => Cycle.flight()); for (let g = 0; g < 60 && !(await H.page.evaluate(() => Campaign.place === 'chapel' && !!Cycle.bike)); g++) await step(1); await step(2); await mark('00:50 the chapel square');
  const onBike = await both(() => [Campaign.place, Player.state, !!(Cycle.story && Cycle.story.leg)]); assert(onBike.every((x) => x[0] === 'chapel' && x[2]), `the flight on both (${JSON.stringify(onBike)})`);
  // ride to the city sounding on the host, then a fight beside the road
  const sounding = (k) => H.page.evaluate((k) => SceneMusic.log.some((e) => e.k === 'section' && e.sec === k && e.at <= SceneMusic.now), k);
  for (let g = 0; g < 200 && !(await sounding('city')) && (await H.page.evaluate(() => !!Cycle.story)); g++) await step(1, true);
  await H.page.evaluate(() => { const b = Cycle.bike; window.__foes = [Enemies.spawn('ronin', b.x + 4, b.z + 3), Enemies.spawn('ronin', b.x - 4, b.z + 5)]; }); await mark('a fight on the line'); await step(24);
  await H.page.evaluate(() => { for (const e of __foes) if (e.alive) e.takeHit({ dmg: 1e6, dir: [0, 1], power: 1, kind: 'slash' }); }); await mark('the fight cut down'); await step(40);
  for (let g = 0; g < 200 && (await H.page.evaluate(() => !!Cycle.story)); g++) await step(1, true); await mark("the flight's end");
  for (let g = 0; g < 80 && !(await G.page.evaluate(() => Campaign.place === 'works' && !!Chapter4.scene)); g++) await step(1); await step(16); await mark('01:40 the works');
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'strip', stage: 5, clock: CH4.STRIP, explore: false, serial: Campaign.serial }); }); await step(24); await mark('03:00 the strip');
  const runs = {}; for (const [k, h] of [['host', H], ['guest', G]]) runs[k] = await h.page.evaluate(() => ({ marks: __mk,
    log: SceneMusic.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), ...(e.bed ? { bed: e.bed } : {}), ...(e.sec ? { sec: e.sec } : {}), ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}) })),
    fight: FightMusic.log.filter((e) => e.k === 'begin' || e.k === 'end').map((e) => ({ k: e.k, at: +e.at.toFixed(2) })) }));
  fs.mkdirSync('dev/shots', { recursive: true }); for (const k in runs) fs.writeFileSync(`dev/shots/scene-music-coop-${k}.json`, JSON.stringify({ result: runs[k] }));
  const secs = (k) => runs[k].log.filter((e) => e.k === 'section'), h = secs('host'), g = secs('guest');
  assert(h.map((e) => e.sec).join() === g.map((e) => e.sec).join(), `the same sections in the same order (host ${h.map((e) => e.sec)}, guest ${g.map((e) => e.sec)})`);
  assert(h.slice(0, 4).map((e) => e.sec).join() === 'light,taken,ride,city', `the flight in the ride's order (${h.map((e) => e.sec)})`);
  const worst = Math.max(...h.map((e, i) => Math.abs(e.at - g[i].at))); assert(worst < BAR / 2, `each change within half a bar across the machines (worst ${worst.toFixed(2)} s, half a bar ${(BAR / 2).toFixed(2)})`);
  for (const k of ['host', 'guest']) { const L = runs[k].log;
    assert(L.some((e) => e.k === 'yield'), `${k}: the flight yields to the fight`);
    assert(L.some((e) => e.k === 'begin' && e.bed === 'works') && L.some((e) => e.k === 'end' && e.bed === 'works'), `${k}: the works' bed begins and ends at the strip`); }
  console.log(JSON.stringify({ ok: true, checks: out }, null, 1));
} catch (err) { console.log(JSON.stringify({ ok: false, checks: out, error: String(err && err.stack || err).slice(0, 900) }, null, 1)); process.exitCode = 1; }
finally { clearTimeout(LIMIT); await H.close(); await G.close(); }
