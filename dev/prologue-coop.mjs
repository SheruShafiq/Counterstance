// The prologue (prologue.js) in co-op over real local WebRTC channels: the host's New Game starts both; each picks a window (the second
// can't take the first's); in first steps the guest's child moves on the host's screen; a memory waits for both; both end at Chapel Square.
import { open } from './headless.mjs';
const H = await open(), G = await open();
const out = [], assert = (ok, text) => { if (!ok) throw new Error(text); out.push(text); };
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Settings.set('storyPrologue', true); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  const step = async (n = 3, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => __run(d), dt); } };
  await H.page.evaluate(() => { Campaign.start(); __run(0.1); }); await step(3);
  assert(await G.page.evaluate(() => Prologue.live && Prologue.M && Prologue.M.def.id === 'windows'), 'the host\'s New Game opens the windows on both');
  await step(50); // the fall to the street
  await H.page.evaluate(() => { hold('KeyA', true); __run(0.2); hold('KeyA', false); tap('Space'); }); await step(4);
  await G.page.evaluate(() => { hold('KeyA', true); __run(0.2); hold('KeyA', false); tap('Space'); }); await step(4);
  const picks = [await H.page.evaluate(() => Prologue.hero), await G.page.evaluate(() => Prologue.hero)];
  assert(picks[0] === 'clyde' && picks[1] === 'vee', `two windows, two heroes (host ${picks[0]}, guest ${picks[1]}: the taken one is dimmed and skipped)`);
  await step(40);
  const ids = async () => [await H.page.evaluate(() => Prologue.M && Prologue.M.def.id), await G.page.evaluate(() => Prologue.M && Prologue.M.def.id)];
  let now = await ids(); assert(now[0] === 'birth' && now[1] === 'birth', `both in the birth (${now})`);
  // the barrier: the host skips; it waits until the guest is done too
  await H.page.evaluate(() => Prologue.skip()); await step(30);
  now = await ids(); assert(now[0] === 'birth' && now[1] === 'birth', 'the host done alone: still the birth for both');
  await G.page.evaluate(() => Prologue.skip()); await step(35);
  now = await ids(); assert(now[0] === 'steps' && now[1] === 'steps', `both done: first steps on both (${now})`);
  // the guest's child (Vee, drawing) and the host's (Clyde, walking) cross the link
  await H.page.evaluate(() => hold('KeyW', true)); await step(30); await H.page.evaluate(() => hold('KeyW', false));
  const seen = await G.page.evaluate(() => { const M = Prologue.M; return M && M.other && M.other.net ? [M.other.hero, +M.other.z.toFixed(2)] : null; });
  const hostSees = await H.page.evaluate(() => { const M = Prologue.M; return M && M.other ? M.other.hero : null; });
  assert(seen && seen[0] === 'clyde' && hostSees === 'vee', `each sees the other's child over the link (guest sees ${seen}, host sees ${hostSees})`);
  // through the rest, both skipping
  for (let g = 0; g < 12; g++) { const live = await H.page.evaluate(() => Prologue.live); if (!live) break; await H.page.evaluate(() => Prologue.skip()); await G.page.evaluate(() => Prologue.skip()); await step(35); }
  await step(10);
  const end = [await H.page.evaluate(() => [Game.mode, Campaign.place, Prologue.live, Player.hero]), await G.page.evaluate(() => [Game.mode, Campaign.place, Prologue.live, Player.hero, Partner.here])];
  assert(end[0][0] === 'campaign' && end[1][0] === 'campaign' && end[0][1] === 'chapel' && end[1][1] === 'chapel' && !end[0][2] && !end[1][2], `both end at Chapel Square (${JSON.stringify(end)})`);
  const errs = await Promise.all([H.page.evaluate(() => __errs), G.page.evaluate(() => __errs)]);
  assert(errs.every((e) => e.length === 0), 'no frame errors on either client' + (errs.flat()[0] ? ': ' + errs.flat()[0].slice(0, 300) : ''));
  console.log(JSON.stringify({ ok: true, checks: out }, null, 2));
} catch (e) { console.log(JSON.stringify({ ok: false, errors: [[String(e.message)]], passed: out }, null, 2)); } // (check.mjs shows errors[0][0])
finally { await H.close(); await G.close(); }
