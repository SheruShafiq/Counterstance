// The club's fights and their music in co-op over a real local WebRTC link (HQ, 2026-10-29: "Make 'more is coming' reach the guest ... Prove
// it with the club played in co-op: the guest's sheet with the same two chords"). The host and the guest go through the club as
// dev/prologue-coop.mjs does (the dance, the turn, the bar, 00:17, torn apart), then each half's tutorial is fought (the host's enemies, cut
// down by the script a few seconds after they come), then the floor, then the police wave from its checkpoint to the breakout. Both
// machines run js/fightmusic.js in its test mode (the decisions alone, no sound), each on its own clock. The chain's flag reaches the
// guest through the club's own messages: Club.tutSay (each step's words, on both) sets Campaign.moreWaves, Club.find (the floor, on both)
// clears it. Checks, on each machine: two chords (the floor's last kill and the police wave's), none between the tutorial's steps, the bed
// held there. Writes each machine's run for dev/music/cue-sheet.py: dev/shots/club-music-coop-{host,guest}.json.
//   node dev/club-music-coop.mjs
import fs from 'node:fs';
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; FightMusic.test(true); window.__mk = []; window.__smp = []; });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  // each machine samples its own music every step (its own clock), and marks what the script did on its own clock
  const sample = (h) => h.page.evaluate(() => { const near = Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30).length;
    __smp.push({ t: +FightMusic.now.toFixed(2), place: Campaign.place, stage: Campaign.stage, club: Club.scene ? Club.scene.phase : null, near, playing: FightMusic.playing, level: FightMusic.playing ? FightMusic.level : 0, phase: FightMusic.phase }); });
  const step = async (n = 3, dt = 0.25) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); await sample(H); await sample(G); } };
  const mark = (what) => Promise.all([H, G].map((h) => h.page.evaluate((w) => __mk.push({ t: +FightMusic.now.toFixed(2), what: w }), what)));
  const at = (h, x, z) => h.page.evaluate(([x, z]) => { Player.x = x; Player.z = z; Player.vx = Player.vz = 0; }, [x, z]);
  const both = async (fn) => [await H.page.evaluate(fn), await G.page.evaluate(fn)];
  const alive = () => H.page.evaluate(() => Enemies.list.filter((e) => e.alive).length);
  const kill = () => H.page.evaluate(() => { for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); });
  for (const h of [H, G]) await h.page.evaluate(() => { const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; Player.iframes = 1e9; });
  // the club, as prologue-coop.mjs plays it: the dance (both motors off), the turn, the bar (both motors on), 00:17, the lights back
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); }); await step(8); await mark('the club: the dance');
  await at(H, -1, 4); await at(G, 1, 4); await step(4);
  for (const h of [H, G]) { await h.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await h.page.evaluate(() => hold('KeyF', false)); await step(2); }
  await H.page.evaluate(() => { Club.scene.danceT = 19; Club.scene.cupT = 99; }); await G.page.evaluate(() => { Club.scene.cupT = 99; }); await step(6); await mark('something is wrong');
  await step(30); await at(H, -1, -22); await at(G, 1, -22); await step(3);
  for (const h of [H, G]) { await h.page.evaluate(() => hold('KeyF', true)); await step(3, 0.2); await h.page.evaluate(() => hold('KeyF', false)); await step(2); }
  for (let g = 0; g < 60 && !(await G.page.evaluate(() => Club.scene && Club.scene.mid)); g++) await step(2); await mark('00:17');
  for (let g = 0; g < 60 && (await G.page.evaluate(() => Campaign.stage)) !== 1; g++) await step(2); await mark('the lights back');
  // torn apart: the host holds the guest's arm, the crowd wins
  await at(H, -0.6, -22); await at(G, 0.6, -22); await step(2); await H.page.evaluate(() => hold('KeyF', true)); await step(4, 0.2); await step(14); await H.page.evaluate(() => hold('KeyF', false)); await step(4);
  const torn = await both(() => Club.scene.sp && Club.scene.sp.ph); assert(torn.every((p) => p === 'torn'), `torn apart on both (${torn})`); await mark('torn apart');
  // the tutorials: each step's enemies (both halves at once) fought ~4 s, then cut down, until the floor opens (find)
  for (let g = 0, n = 0; g < 40 && (await H.page.evaluate(() => Club.scene.sp.ph)) !== 'find'; g++) {
    if ((await alive()) > 0) { n++; await mark(`tutorial step ${n}: in`); await step(16); await kill(); await mark(`tutorial step ${n}: cut down`); }
    await step(4); }
  const more0 = await both(() => [Club.scene.sp.ph, Campaign.moreWaves]); await mark('the floor opens');
  // the floor: fought ~5 s, then cut down to its last
  for (let g = 0; g < 20 && (await alive()) === 0; g++) await step(1); await step(20); await kill(); await mark('the floor: cut down'); await step(16);
  // the police wave, from its checkpoint (the host's restore reaches the guest), fought and cut down batch by batch to the breakout
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0, got: ['flameDance'] }); }); await step(8); await mark('the police wave');
  for (let g = 0; g < 14 && (await H.page.evaluate(() => Campaign.stage)) === 3; g++) { for (let k = 0; k < 20 && (await alive()) === 0; k++) await step(1); await step(16); await kill(); await step(6); }
  await mark(`the breakout (stage ${await H.page.evaluate(() => Campaign.stage)})`); await step(20);
  // each machine's run: the samples, the marks and its own music's log
  const runs = {}; for (const [k, h] of [['host', H], ['guest', G]]) runs[k] = await h.page.evaluate(() => ({ samples: __smp, marks: __mk,
    log: FightMusic.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), lv: e.level, ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}), ...(e.shot ? { shot: e.shot } : {}) })) }));
  fs.mkdirSync('dev/shots', { recursive: true }); for (const k in runs) fs.writeFileSync(`dev/shots/club-music-coop-${k}.json`, JSON.stringify({ result: runs[k] }));
  for (const k of ['host', 'guest']) { const L = runs[k].log, M = runs[k].marks, chords = L.filter((e) => e.k === 'shot' && e.shot === 'end'), floor = M.find((m) => m.what === 'the floor: cut down');
    const chains = L.filter((e) => e.k === 'level' && e.why === 'chain').length;
    assert(chords.length === 2, `${k}: two chords, the floor's and the police wave's (${chords.map((c) => c.at)})`);
    assert(floor && Math.abs(chords[0].at - floor.t) < 0.6, `${k}: the first chord on the floor's last kill (${chords[0].at} against ${floor && floor.t})`);
    assert(chains >= 1, `${k}: the bed held between the waves (${chains} times)`); }
  assert(more0.every((x) => x[0] === 'find' && x[1] === false), `the chain's flag cleared on both when the floor opens (${JSON.stringify(more0)})`);
  console.log(JSON.stringify({ ok: true, checks: out }, null, 1));
} catch (err) { console.log(JSON.stringify({ ok: false, checks: out, error: String(err && err.stack || err).slice(0, 900) }, null, 1)); process.exitCode = 1; }
finally { await H.close(); await G.close(); }
