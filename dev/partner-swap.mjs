// V swaps and one Weight pool (bot.js; CS-033, HQ 2026-10-27), in real time (the partner's game runs on its own frames in a hidden frame of
// the page, so the stepped harness can't host it): a solo campaign with the partner linked in the page; V puts you in the other hero where it
// stood and the partner in yours (each hero's health and streak follow it, the camera's yaw kept: rule 5), and back; the partner's Weight
// is yours (its gains at half), your spend is its; real co-op has no V (the arcade's stand-in over WebRTC is the remote's path, not tested here).
//   node dev/partner-swap.mjs
import {open} from './headless.mjs';
const H = await open({ path: '/?agent#playground/1/vee', gpu: false, w: 1280, h: 720 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (fn, a) => H.page.evaluate(fn, a), W = (x) => ev((s) => Bot.frame.contentWindow.eval(s), x), out = {}, near = (a, b, d = 0.6) => Math.hypot(a.x - b.x, a.z - b.z) < d;
// (waits for a value, not a fixed time: under load the link's messages arrive later than 500 ms and the step failed on main, 2026-10-29)
const until = async (read, want, ms = 15000) => { const t0 = Date.now(); let v; do { v = await read(); if (v === want) return v; await sleep(100); } while (Date.now() - t0 < ms); return v; };
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 });
  await ev(() => { Settings.set('partner', true); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); });
  let t = 0; while (t < 150 && !(await ev(() => Net.connected && !!Net.local && Partner.here && !!Partner.hero))) { await sleep(1000); t++; }
  out.linkedIn = t; if (t >= 150) throw new Error('the partner never came'); // (a loaded machine boots its game in 40 to 80 s; the check allows 240)
  const play = () => ev(() => { if (Game.state === 'paused') Game.resume(); }); await play(); // (a headless page loses its focus and pauses; co-op's pause keeps the world, not the hands)
  await ev(() => { Player.x += 4; }); await sleep(1500); // (apart, so a swap is a move)
  const before = await ev(() => ({ me: { h: Player.hero, x: Player.x, z: Player.z, hp: Player.hp }, them: { h: Partner.hero, x: Partner.x, z: Partner.z }, yaw: Cam.yaw }));
  await W('Player.hp = 61; Combat.streak = 7; 1'); await ev(() => { Player.hp = 88; Combat.streak = 3; }); await sleep(400);
  await play(); out.swapped = await ev(() => { Input.press('swap'); return true; }); await sleep(300); await play(); for (let i = 0; i < 30; i++) { const gx = await W('Player.x'); if (await ev((x) => Math.abs(Partner.x - x) < 0.5, gx)) break; await sleep(200); } // (a headless page draws a frame every half second or so: the host's view of the partner catches up)
  const after = await ev(() => ({ me: { h: Player.hero, x: Player.x, z: Player.z, hp: Player.hp, sk: Combat.streak }, them: { h: Partner.hero, x: Partner.x, z: Partner.z }, yaw: Cam.yaw }));
  const theirHp = await W('Player.hp'), theirSk = await W('Combat.streak'), landed = await W('JSON.stringify(Bot.landed)').then((j) => JSON.parse(j || 'null')); const theirX = await W('Player.x');
  out.before = before; out.after = { ...after, theirHp, theirSk, landed, theirX };
  out.heroes = after.me.h === before.them.h && after.them.h === before.me.h;
  out.places = near(after.me, before.them, 1) && !!landed && near(landed, before.me, 0.01) && Math.abs(after.them.x - theirX) < 1; // (and where the host sees it) // (the partner where it landed: its brain walks it on at once)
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
if (!out.ok) { console.error('Error: partner-swap failed: ' + (out.threw || Object.keys(out).filter((k) => out[k] === false).join(', '))); process.exitCode = 1; }
