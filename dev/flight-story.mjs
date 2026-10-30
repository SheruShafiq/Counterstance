// The 00:50 flight in the story (CS-030, HQ FB-1163; js/cycle.js Cycle.flight), in real time with the real keys (the stand-in Clyde runs on
// its own frames in a hidden frame of the page, so the stepped harness can't host it: dev/partner-swap.mjs's way): solo as Vee from the
// roof's end. Noor down, down the stair into their room (FB-1170: no key between places; the roof calls Rooftop.onward → Cycle.flight);
// then W held down each leg (the chapel square, the quarantine line), A/D round what's
// ahead, F to get back on after a crash, to the works' card at 01:40. Frames in dev/shots/flight_<n>.png; the asides, clock, place at each.
//   node dev/flight-story.mjs
import {open} from './headless.mjs';
const H = await open({ path: '/?agent#playground/1/vee', w: 960, h: 540 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (fn, a) => H.page.evaluate(fn, a), K = H.page.keyboard, out = { log: [] };
const play = () => ev(() => { if (Game.state === 'paused') Game.resume(); });
const until = async (fn, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await play(); if (await ev(fn)) return true; await sleep(150); } return false; };
const shot = async (n) => { await H.page.screenshot({ path: `dev/shots/flight_${n}.png` }); out.log.push({ n, ...(await ev(() => ({ place: Campaign.place, clock: Campaign.clockText(), state: Player.state, seat: Cycle.mine, partner: Partner.here ? Partner.net && Partner.net.st : null, aside: Dialogue.asides.map((a) => a.who + ': ' + a.text).slice(0, 3), banner: Game.banner && Game.banner.text, taken: (Cycle.storyKids || []).length, v: Cycle.bike ? +Math.abs(Cycle.bike.v).toFixed(1) : null }))) }); };
const tap = async (k, ms = 120) => { await K.down(k); await sleep(ms); await K.up(k); };
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 });
  await ev(() => { Settings.set('partner', true); Settings.set('hero', 'vee'); Player.setHero('vee', true); PG.invulnerable = true; Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 1 }); });
  out.linked = await until(() => Net.connected && Partner.here && Rooftop.scene && Rooftop.scene.f.noor, 45000);
  await until(() => Rooftop.scene.f.ph === 'fight', 60000); await sleep(1500); await ev(() => { const S = Rooftop.scene; if (S.f.hang) Rooftop.haul(S); Rooftop.noorDown(S); }); // (a hang still open is hauled first: the roof's own order) // (Noor down by the beat's own call: a script can't fight her; roof-scene.js's way)
  // FB-1170: no key between places: after Noor (+4 s), down the stair through the torn corner into their room; the walk by the mouse (the
  // camera's yaw, as a player looks) and W
  const walkTo = async (x, z, ms = 30000) => { const t0 = Date.now(); await K.down('KeyW'); while (Date.now() - t0 < ms) { await play(); const d = await ev(([x, z]) => { const P = Player, dx = x - P.x, dz = z - P.z; Cam.yaw = Math.atan2(dx, dz) + Math.PI; return Math.hypot(dx, dz); }, [x, z]); if (d < 0.8 || await ev(() => !!Cycle.trip)) break; await sleep(80); } await K.up('KeyW'); };
  out.ready = await until(() => { const S = Rooftop.scene; return S && S.f.ph === 'done' && S.T - S.f.endT > 4.2; }, 120000); await shot('roof_end'); // (the roof's 4 s are game time: a loaded page plays slower) out.objective = await ev(() => Campaign.objective());
  await walkTo(-7, 0.6); await walkTo(-7, 12); out.at = await ev(() => [+Player.x.toFixed(1), +Player.y.toFixed(1), +Player.z.toFixed(1), Rooftop.scene && Rooftop.inRoom(Player)]); out.held = await until(() => !!Cycle.trip, 30000);
  out.onBike = await until(() => Campaign.place === 'chapel' && Player.state === 'ride', 30000); await sleep(1200); await shot('chapel_on');
  // ride: W held; the stand-in's own look-ahead read as the thumb on A/D (keys, not a drive); F if thrown; frames into each leg
  await K.down('KeyW'); let last = 'chapel', t0 = Date.now(), at = {}, crashes = 0, steer = 0, stuck = 0, backs = 0; const T = Date.now();
  while (Date.now() - T < 480000) {
    await play(); const q = await ev(() => ({ place: Campaign.place, st: Player.state, trip: !!(Cycle.trip && !Cycle.trip.ended), s: Cycle.bike && Player.state === 'ride' && Cycle.botInput ? Cycle.botInput(1 / 60)[0] : 0 }));
    if (q.place === 'works') break;
    if (q.place !== last) { last = q.place; t0 = Date.now(); }
    if (q.st !== 'ride' && q.trip) { crashes++; await tap('KeyF', 600); }
    const v = await ev(() => Cycle.bike ? Math.abs(Cycle.bike.v) : 0); stuck = q.st === 'ride' && v < 1.5 ? stuck + 1 : 0;
    if (stuck > 25) { stuck = 0; backs++; await K.up('KeyW'); await K.down('KeyS'); await K.down('KeyD'); await sleep(1800); await K.up('KeyS'); await K.up('KeyD'); await K.down('KeyW'); } // (pinned on a wall: a player backs off and turns)
    const want = q.s < -0.3 ? -1 : q.s > 0.3 ? 1 : 0; if (want !== steer) { if (steer) await K.up(steer < 0 ? 'KeyA' : 'KeyD'); if (want) await K.down(want < 0 ? 'KeyA' : 'KeyD'); steer = want; }
    const el = (Date.now() - t0) / 1000; if (!at[q.place + '1'] && el > 3) { at[q.place + '1'] = 1; await shot(q.place + '_ride'); } if (q.place === 'chapel' && !at.pass && el > 7) { at.pass = 1; await shot('chapel_pass'); }
    await sleep(60);
  }
  for (const k of ['KeyW', 'KeyA', 'KeyD']) await K.up(k); out.crashes = crashes; out.backs = backs;
  out.works = await until(() => Campaign.place === 'works', 20000); await sleep(1500); await shot('works_card'); await sleep(4000); await shot('works');
  out.end = await ev(() => ({ place: Campaign.place, explore: Campaign.explore, clock: Campaign.clockText(), ch4: !!(typeof Chapter4 !== 'undefined' && Chapter4.scene), bike: !!Cycle.bike, trip: !!Cycle.trip, story: !!Cycle.story })); out.errs = H.errs.slice(0, 5);
} catch (e) { out.threw = String(e).slice(0, 400); }
finally { console.log(JSON.stringify(out, null, 1)); await H.close(); }
