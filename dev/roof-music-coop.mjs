// The roof's music in co-op over a real local WebRTC link (HQ, 2026-10-29, FB-1146: "one co-op run hearing each cue on both machines"): the
// host as Clyde, the guest as Vee, the roof from 00:17; the beats brought on by their own calls on the host where a script can't fight (the
// floor: Rooftop.giveWay; the haul: Rooftop.haul, sent as 'haul'; the clip: Rooftop.clip, sent as 'clip'; Noor: her hp, sent as 'done'), the
// oath's end by Rooftop.oathEnd(S, true) (sent as 'oathEnd'); the game's own beats may come first (a drone's dive clips Vee). Both machines run
// js/fightmusic.js in its test mode (the decisions alone, no sound), each on its own clock (stepped together). Checks: each cue once on
// each machine, at the same beat on both, and no chord at Noor's fall. Writes each machine's run for dev/music/cue-sheet.py: dev/shots/roof-music-coop-{host,guest}.json.
//   node dev/tools/slot.mjs -- node dev/roof-music-coop.mjs
import fs from 'node:fs';
import { open } from './headless.mjs';
// (never hangs: dev/harness.js runs the page's setTimeout on its own clock, so Net.gathered's 3.5 s fallback never fires once it is
// loaded and a stalled ICE gathering waited forever, holding the check slot eight hours, 2026-10-30: the handshake comes before the
// harness, every page call has a time limit from node, and the whole run stops at 20 minutes)
const LIMIT = setTimeout(() => { console.log(JSON.stringify({ ok: false, error: 'the run passed 20 minutes' })); process.exit(1); }, 20 * 60e3);
const H = await open(), G = await open();
const within = (p, s, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what}: no answer in ${s} s`)), s * 1e3))]);
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(() => { Net.ICE = []; });
  const offer = await within(H.page.evaluate(() => Net.host()), 60, 'the host\'s offer'); const answer = await within(G.page.evaluate((c) => Net.join(c), offer), 60, 'the guest\'s answer');
  await within(H.page.evaluate((c) => Net.accept(c), answer), 60, 'the host\'s accept');
  await Promise.all([H.page.waitForFunction(() => Net.connected, null, { timeout: 90e3 }), G.page.waitForFunction(() => Net.connected, null, { timeout: 90e3 })]);
  for (const [h, hero] of [[H, 'clyde'], [G, 'vee']]) await within(h.page.evaluate(async (hero) => { await import('/dev/drive.js'); R.render = () => {}; FightMusic.test(true); window.__mk = []; window.__smp = []; Settings.set('hero', hero); Player.setHero(hero, true); }, hero), 120, 'the harness');
  const sample = (h) => h.page.evaluate(() => { const near = Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30).length; Player.hp = Math.max(Player.hp, Player.maxHp * 0.5);
    __smp.push({ t: +FightMusic.now.toFixed(2), place: Campaign.place, stage: Campaign.stage, club: null, near, playing: FightMusic.playing, level: FightMusic.playing ? FightMusic.level : 0, phase: FightMusic.phase }); });
  const step = async (n = 3, dt = 0.25) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); await sample(H); await sample(G); } };
  const mark = (what) => Promise.all([H, G].map((h) => h.page.evaluate((w) => __mk.push({ t: +FightMusic.now.toFixed(2), what: w }), what)));
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); }); await step(6); await mark('00:17, the roof');
  const onRoof = [await H.page.evaluate(() => !!Rooftop.scene), await G.page.evaluate(() => !!Rooftop.scene)]; assert(onRoof.every(Boolean), `the roof on both (${onRoof})`);
  await step(30); await mark('(a) the floor gives way');
  await H.page.evaluate(() => { Player.x = 4; Player.z = 0.6; Player.y = 8; __run(0.05); Rooftop.giveWay(Rooftop.scene); }); await step(8);
  await mark('(b) hauled out'); await H.page.evaluate(() => { if (Rooftop.scene.f.hang) Rooftop.haul(Rooftop.scene); }); await step(20);
  await mark('(c) the clip'); await H.page.evaluate(() => Rooftop.clip(Rooftop.scene)); await step(24);
  const real = await H.page.evaluate(() => typeof Rooftop.oathEnd === 'function'); await mark(real ? "the oath's end (Rooftop.oathEnd)" : "the oath's end (stood in on each machine)");
  if (real) await H.page.evaluate(() => Rooftop.oathEnd(Rooftop.scene, true)); else for (const h of [H, G]) await h.page.evaluate(() => FightMusic.roofCue('oathEnd'));
  await step(16); await mark('(d) Noor down'); await H.page.evaluate(() => { const N = Rooftop.scene.f.noor; N.takeHit({ dmg: 1e6, dir: [0, 1], power: 1, kind: 'slash' }); }); await step(30);
  const runs = {}; for (const [k, h] of [['host', H], ['guest', G]]) runs[k] = await h.page.evaluate(() => ({ samples: __smp, marks: __mk,
    log: FightMusic.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), lv: e.level, ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}), ...(e.shot ? { shot: e.shot } : {}) })) }));
  fs.mkdirSync('dev/shots', { recursive: true }); for (const k in runs) fs.writeFileSync(`dev/shots/roof-music-coop-${k}.json`, JSON.stringify({ result: runs[k] }));
  // each cue once on each machine, and at the same beat on both (the game's own beats may come before the script's calls: a drone's dive can
  // clip Vee early; then the call is no cue, by the wraps' rule)
  for (const cue of ['roof-fall', 'roof-haul', 'roof-oath', 'roof-oath-end', 'roof-tapestop', 'roof-down']) {
    const at = (k) => runs[k].log.filter((e) => e.k === 'cue' && e.shot === cue).map((e) => e.now), h = at('host'), g = at('guest');
    assert(h.length === 1 && g.length === 1 && Math.abs(h[0] - g[0]) < 0.6, `${cue} once on each machine, at the same beat (host ${h}, guest ${g})`); }
  for (const k of ['host', 'guest']) assert(!runs[k].log.some((e) => e.k === 'shot' && e.shot === 'end'), `${k}: no chord at Noor's fall`);
  console.log(JSON.stringify({ ok: true, checks: out }, null, 1));
} catch (err) { console.log(JSON.stringify({ ok: false, checks: out, error: String(err && err.stack || err).slice(0, 900) }, null, 1)); process.exitCode = 1; }
finally { clearTimeout(LIMIT); await H.close(); await G.close(); }
