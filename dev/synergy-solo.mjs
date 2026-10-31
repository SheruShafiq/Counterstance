// CS-034, co-op synergy with the solo partner (CS-033: the other hero as a real second player linked inside the page), in real time (the
// partner's game runs on its own frames: the stepped harness can't host it). Step 5: an enemy handed to the partner is the one its brain
// goes for, and it catches it; V mid-handoff: you send, swap into the partner's hero, and your next hit, as that hero, is the catch.
//   node dev/synergy-solo.mjs   (one JSON line; exits 1 on a failed step)
import {open} from './headless.mjs';
const T0 = Date.now(), mark = (k) => { out.ms = out.ms || {}; out.ms[k] = Date.now() - T0; };
const H = await open({ path: '/?agent#playground/1/vee', gpu: false, w: 1280, h: 720 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (fn, a) => H.page.evaluate(fn, a), out = {};
const until = async (read, ms = 15000) => { const t0 = Date.now(); let v; do { v = await read(); if (v) return v; await sleep(100); } while (Date.now() - t0 < ms); return v; };
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 });
  // nothing is drawn: the script reads state, not pixels, and a software-rendered page (and its stand-in's frame) starved three of it at
  // once in the parallel runner (2026-10-31: about 120 s each, every step's evaluate seconds long; synergy-coop.mjs draws nothing either)
  mark('boot'); await ev(() => { R.render = () => {}; }); await ev(() => { Settings.set('partner', true); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'chapel', stage: 0, clock: 86220, explore: false, serial: 1 }); });
  // the link in real time: it comes in 11 to 13 s; polled every quarter second, 60 s at most
  const t0 = Date.now(); while (Date.now() - t0 < 60000 && !(await ev(() => Net.connected && !!Net.local && Partner.here && !!Partner.hero))) await sleep(250);
  mark('linked'); out.linkedIn = Math.round((Date.now() - t0) / 1000); if (!(await ev(() => Net.connected && !!Net.local && Partner.here))) throw new Error('the partner never came');
  await ev(() => { try { Bot.frame.contentWindow.R.render = () => {}; } catch (e) { /* its own frame: drawn as before */ } });
  const play = () => ev(() => { if (Game.state === 'paused') Game.resume(); Bot.frame.contentWindow.eval("if (Game.state === 'paused') Game.resume()"); }); await play(); // (a headless page and its hidden frame lose focus and pause: both resumed)
  // the catch window widened for this script only (2026-10-30: three of it at once in the parallel runner left the stand-in's hidden frame
  // throttled past the 1.2 s window, partnerCatches false in all three; alone it caught in time): what it checks is that the stand-in goes
  // for a handed enemy and catches it, not how fast a starved frame reacts
  await ev(() => { Synergy.HAND_T = 8; });
  await ev(() => { Synergy.force = true; window.__catch = 0; const o = Synergy.onNet.bind(Synergy); Synergy.onNet = (m) => { if (m.k === 'catch') __catch++; return o(m); }; });
  // an enemy 2.5 m from the partner, sent its way: its brain goes for it and catches it
  await ev(() => { const P = Partner, e = window.__e = Enemies.spawn('ronin', P.x + 2.5, P.z, { spawn: 'none' }); e.hp = e.maxHp = 1e4; e.cooldown = 1e9; });
  await until(() => ev(() => __e.state !== 'spawn' && Partner.here), 5000); await play(); // (the enemy settled and the partner there, not a fixed wait)
  out.handed = await ev(() => { const P = Partner, e = __e; e.state = 'idle'; e.takeHit({ dmg: 5, dir: [P.x - e.x, P.z - e.z], power: 2.4, kind: 'cut' }); return !!e.handed; });
  mark('handed'); out.partnerCatches = !!(await until(() => ev(() => __catch > 0 || !__e.handed), 30000)) && await ev(() => __catch > 0); // (the streak's 1.2 s is game time: a headless page runs it slow, so the wait is until it lapses)
  mark('caught');
  // V mid-handoff: send toward the partner, swap, hit as the hero you became
  await until(() => ev(() => !__e.handed && (__e.state === 'idle' || __e.state === 'stagger' || __e.state === 'hitstun' || __e.onGround)), 5000); await play(); // (the catch's body down or standing, not a fixed wait)
  const c0 = await ev(() => __catch);
  const v = await ev(() => { const P = Partner, e = __e; e.x = P.x + 2; e.z = P.z; e.vx = e.vz = 0; e.state = 'idle'; e.handed = null; e.takeHit({ dmg: 5, dir: [P.x - e.x, P.z - e.z], power: 2.4, kind: 'cut' }); const handed = !!e.handed; Player.state = 'free'; const swapped = Bot.swap(); return { handed, swapped, by: e.handed && e.handed.by }; });
  await ev(() => { __e.takeHit({ dmg: 5, dir: [0, 1], power: 1, kind: 'cut' }); });
  out.vCarriesTheCatch = v.handed && v.swapped && v.by === 1 && !!(await until(() => ev((c0) => __catch > c0, c0), 3000));
  mark('v'); out.v = v; out.errors = H.errs.filter((e) => !/favicon/.test(e)).slice(0, 5);
  out.ok = out.handed && out.partnerCatches && out.vCarriesTheCatch && !out.errors.length;
} catch (e) { out.error = String(e && e.message || e); out.ok = false; }
finally { console.log(JSON.stringify(out)); await H.close(); if (!out.ok) process.exitCode = 1; }
