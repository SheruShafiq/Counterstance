// V swaps and one Weight pool (bot.js; CS-033, HQ 2026-10-27), in real time (the partner's game runs on its own frames in a hidden frame of
// the page, so the stepped harness can't host it): a solo campaign with the partner linked in the page; V puts you in the other hero where it
// stood and the partner in yours (each hero's health and streak follow it, the camera's yaw kept: rule 5), and back; the partner's Weight
// is yours (its gains at half), your spend is its; real co-op has no V (the arcade's stand-in over WebRTC is the remote's path, not tested here).
//   node dev/partner-swap.mjs
import {open} from './headless.mjs';
const H = await open({ path: '/?agent#playground/1/vee', gpu: false, w: 1280, h: 720 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// a watchdog: a run is a minute or two; one held the check slot 15 minutes with its GPU process at 774% (HQ, FB-1164, 2026-10-30): past
// six minutes it says the stage it was in and exits, the browser with it
let stage = 'boot'; setTimeout(() => { console.log(JSON.stringify({ ok: false, threw: 'watchdog: past 6 minutes in ' + stage })); try { H.browser.process && H.browser.process() && H.browser.process().kill('SIGKILL'); } catch (e) { /* gone */ } process.exit(1); }, 360000).unref();
const ev = (fn, a) => H.page.evaluate(fn, a), W = (x) => ev((s) => Bot.frame.contentWindow.eval(s), x), out = {}, near = (a, b, d = 0.6) => Math.hypot(a.x - b.x, a.z - b.z) < d;
// (waits for a value, not a fixed time: under load the link's messages arrive later than 500 ms and the step failed on main, 2026-10-29)
const until = async (read, want, ms = 15000) => { const t0 = Date.now(); let v; do { v = await read(); if (v === want) return v; await sleep(100); } while (Date.now() - t0 < ms); return v; };
// at rest is counted in frames, not seconds (HQ, FB-1164: a fixed hold at load 13.9 held 17 frames and read the host 0.46 m off, the same tree
// passing twice alone): each game counts its own frames in play with its hero and its view of the other still to the millimetre; a loaded
// machine draws fewer frames a second, so it waits longer instead of measuring sooner
const STILL = 'window.__still = 0; window.__sp = null; (function f() { const q = [Player.x, Player.z, Partner.x || 0, Partner.z || 0]; if (Game.state === "play" && __sp && q.every((v, i) => Math.abs(v - __sp[i]) < 1e-3)) __still++; else __still = 0; __sp = q; requestAnimationFrame(f); })(); 1';
const REST = 12, atRest = async (ms = 40000) => { const t0 = Date.now(); let n = [0, 0]; do { await play(); n = [await ev(() => __still), +(await W('__still'))]; if (n[0] >= REST && n[1] >= REST) return n; await sleep(150); } while (Date.now() - t0 < ms); return n; };
const play = () => ev(() => { if (Game.state === 'paused') Game.resume(); }); // (a headless page loses its focus and pauses; co-op's pause keeps the world, not the hands)
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 });
  // nothing is drawn, here or in the stand-in's frame: the script reads state, never pixels (HQ, 2026-10-31: three of a software-rendered
  // page at once in the parallel check starved each other; dev/synergy-coop.mjs draws nothing either)
  await ev(() => { R.render = () => {}; });
  await ev(() => { Settings.set('partner', true); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); });
  let t = 0; while (t < 150 && !(await ev(() => Net.connected && !!Net.local && Partner.here && !!Partner.hero))) { await sleep(1000); t++; }
  stage = 'linked'; await ev(() => { try { Bot.frame.contentWindow.R.render = () => {}; } catch (e) { /* not booted yet: drawn as before */ } }); out.linkedIn = t; if (t >= 150) throw new Error('the partner never came'); // (a loaded machine boots its game in 40 to 80 s; the check allows 240)
  await play();
  await ev(() => { Player.x += 4; }); await sleep(1500); // (apart, so a swap is a move)
  // the stand-in held from here (its brain off, its keys up): each machine is asked where each hero is at rest, so the answer is the swap's,
  // not how far the host's smoothing trails a walk under the check's load (HQ, 2026-10-29: 0.68 m at load 10 read as lag, over 1 m in checks)
  await W('BotBrain.think = () => {}; Input.keys.clear(); window.__fr = 0; (function f() { __fr++; requestAnimationFrame(f); })(); 1'); await ev((s) => eval(s), STILL); await W(STILL); stage = 'rest before'; out.restBefore = await atRest(); stage = 'swap'; const hold0 = JSON.parse(await W('JSON.stringify([__fr, Time.real, Time.game])'));
  // (them: where the stand-in itself stands, read in the same evaluate, not the host's smoothed view of it: still trailing its last steps
  // 0.8 s into the hold, it put the host's own place 0.33 m off in a check, 2026-10-29)
  const before = await ev(() => { const w = (s) => Bot.frame.contentWindow.eval(s); return { me: { h: Player.hero, x: Player.x, z: Player.z, hp: Player.hp }, them: { h: Partner.hero, x: w('Player.x'), z: w('Player.z') }, yaw: Cam.yaw }; });
  await W('Player.hp = 61; Combat.streak = 7; 1'); await ev(() => { Player.hp = 88; Combat.streak = 3; }); await sleep(400);
  await play(); out.swapped = await ev(() => { Input.press('swap'); return true; }); await sleep(300); await play(); for (let i = 0; i < 30; i++) { const gx = await W('Player.x'); if (await ev((x) => Math.abs(Partner.x - x) < 0.5, gx)) break; await sleep(200); } // (a headless page draws a frame every half second or so: the host's view of the partner catches up)
  const after = await ev(() => ({ me: { h: Player.hero, x: Player.x, z: Player.z, hp: Player.hp, sk: Combat.streak }, them: { h: Partner.hero, x: Partner.x, z: Partner.z }, yaw: Cam.yaw }));
  stage = 'rest after'; out.restAfter = await atRest(); stage = 'pool';
  const rest = await ev(() => { const w = (s) => Bot.frame.contentWindow.eval(s); return { hostIs: [Player.x, Player.z], hostSees: [Partner.x, Partner.z], theyAre: [w('Player.x'), w('Player.z')], theySee: [w('Partner.x'), w('Partner.z')], hold: JSON.parse(w('JSON.stringify([__fr, Time.real, Time.game])')) }; }); out.hold = { frames: rest.hold[0] - hold0[0], real: +(rest.hold[1] - hold0[1]).toFixed(2), game: +(rest.hold[2] - hold0[2]).toFixed(2) };
  const theirHp = await W('Player.hp'), theirSk = await W('Combat.streak'), landed = await W('JSON.stringify(Bot.landed)').then((j) => JSON.parse(j || 'null')); const theirX = await W('Player.x');
  out.before = before; out.after = { ...after, theirHp, theirSk, landed, theirX }; out.rest = rest;
  out.heroes = after.me.h === before.them.h && after.them.h === before.me.h;
  { const g = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); out.gaps = { host: +g(rest.hostIs, [before.them.x, before.them.z]).toFixed(3), hostSees: +g(rest.hostSees, rest.theyAre).toFixed(3), theySee: +g(rest.theySee, rest.hostIs).toFixed(3) };
    out.places = !!landed && near(landed, before.me, 0.01) && out.gaps.host < 0.3 && out.gaps.hostSees < 0.3 && out.gaps.theySee < 0.3; } // (the host where the partner stood, the partner where the host stood, and each machine agreeing, at rest)
  out.health = after.me.hp === 61 && theirHp === 88; out.streaks = after.me.sk === 7 && theirSk === 3; out.yawKept = Math.abs(after.yaw - before.yaw) < 1e-6;
  await play(); await ev(() => Input.press('swap')); out.back = await until(() => ev(() => Player.hero), before.me.h) === before.me.h;
  // one pool: the partner's gain lands at half; my spend is its
  await play(); await ev(() => { Combat.debt = 10; }); out.partnerSees = await until(() => W('Combat.debt'), 10);
  await W('Combat.debt += 4; 1'); out.hostAfterGain = await until(() => ev(() => Combat.debt), 12);
  await ev(() => { Combat.debt -= 5; }); out.partnerAfterSpend = await until(() => W('Combat.debt'), 7); out.hostAfterSpend = await until(() => ev(() => Combat.debt), 7);
  out.pool = out.partnerSees === 10 && out.hostAfterGain === 12 && out.partnerAfterSpend === 7 && out.hostAfterSpend === 7;
  out.errors = H.errs.filter((e) => !/favicon/.test(e)).slice(0, 5);
  out.ok = out.heroes && out.places && out.health && out.streaks && out.yawKept && out.back && out.pool && !out.errors.length;
} catch (e) { out.ok = false; out.threw = String(e && e.message || e).slice(0, 300); }
finally { await H.close(); }
console.log(JSON.stringify(out));
if (!out.ok) { console.error('Error: partner-swap failed: ' + (out.threw || Object.keys(out).filter((k) => out[k] === false).join(', ')) + (out.places === false ? ' ' + JSON.stringify({ gaps: out.gaps, hold: out.hold, landed: out.after && out.after.landed, before: out.before && [out.before.me.x, out.before.me.z, out.before.them.x, out.before.them.z] }) : '')); process.exitCode = 1; }
