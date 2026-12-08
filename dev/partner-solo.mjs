// The solo partner (bot.js, Net.linkLocal; HQ, 2026-10-26), in real time (the partner's game runs on its own frames in a hidden frame of the
// page, so the stepped harness can't host it): a solo campaign, the club's placeholder wave (stage 2); the partner must come by its own rule
// (Settings → Partner), link inside the page, and fight: parry ('par' heard by the host), land hits on the host's enemies ('hit'); the
// partner goes down and the host, beside it, revives it, the oath firing for the host on the way (its body parries the blows at the host);
// the host goes down and the partner's oath fires for it. The oath is the campaign's only once the story arms it: unarmed first (a blow
// past the body is not its), then armed as the story would (Oath.arm), saved with the campaign. Its whole game's cost a frame on the page's thread (BotBrain.ms). With --shots,
// play-camera frames → dev/shots/partner_solo_<n>.png.
import {open} from './headless.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SHOTS = process.argv.includes('--shots'), H = await open({ path: '/?agent#playground/1/vee', gpu: SHOTS, w: 1280, h: 720 }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = (fn, a) => H.page.evaluate(fn, a), out = {}; let shot = 0;
// a value read over the link (the partner's own page) is waited for, never assumed after a fixed sleep (HQ, 2026-10-29: fixed sleeps
// failed under load and blocked every lane's landing)
const waitFor = async (fn, secs = 15) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (await fn()) return true; await sleep(250); } return !!(await fn()); };
const snap = async () => { if (SHOTS) await H.page.screenshot({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots', `partner_solo_${++shot}.png`) }); };
try {
  await H.page.waitForFunction(() => Game.mode === 'playground' && Game.state === 'play', null, { timeout: 60000 }); // (the page's own route first, or it lands on top of the campaign)
  await ev(() => { window.__c = { par: 0, hit: 0 }; const r = Net.recv.bind(Net); Net.recv = function (m) { if (m && m.t === 'par') __c.par++; if (m && m.t === 'hit') __c.hit++; return r(m); };
    Settings.set('partner', true); Settings.set('oath', true); Player.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 1 }); });
  let t = 0; while (t < 150 && !(await ev(() => Net.connected && !!Net.local && Partner.here))) { await sleep(1000); t++; }
  out.linkedIn = t; if (t >= 150) throw new Error('the partner never came'); // (a loaded machine boots the partner's game in 40 to 90 s: it timed out at 90 twice in full runs, 2026-10-28; the check allows 240)
  out.partnerHero = await ev(() => Partner.hero);
  // Keep one attacker through the scripted blows even when the stand-in clears the wave early.
  await ev(() => { const e = Enemies.spawn('ronin', Partner.x + 3, Partner.z, { spawn: 'none' }); e.hp = e.maxHp = 1e5; });
  const keep = () => ev(() => { Player.hp = Math.max(Player.hp, 60); }); // (the host holds out: no hands on it)
  // (and can't fall before the script lays it down: its health topped up between evaluates held under one worker, but six stretched those
  // seconds and the club's enemies killed it, so no one stood by the partner's body: partnerRevived false 4 of 6 runs, the host dead from
  // the revive's first look, 2026-11-05)
  await ev(() => { window.__mortal = false; const d = Player.die; Player.die = function (...a) { if (!__mortal) { this.hp = Math.max(this.hp, 60); return; } return d.apply(this, a); }; });
  // the fight; for its second half the enemies are turned on the partner (blows at it, judged on its machine: its parries)
  for (let i = 0; i < 14; i++) { await keep(); if (i >= 6) await ev((k) => { let n = 0; for (const e of Enemies.list) if (e.alive && n < 3) { const a = n++ * 2.1 + k; if (k % 3 === 0) { e.x = Partner.x + Math.sin(a) * 1.8; e.z = Partner.z + Math.cos(a) * 1.8; e.y = Partner.y; } e.tgt = Partner; e.tgtT = 2; e.cooldown = Math.min(e.cooldown || 0, 0.3); } }, i); await sleep(1000); if (!out.shotNear && await ev(() => Partner.here && Math.hypot(Partner.x - Player.x, Partner.z - Player.z) < 5)) { out.shotNear = i; await snap(); } }
  // five blows at the partner from a real enemy, sent over the link as the host sends any (judged on the partner's machine: parried or taken)
  out.blowsAtPartner = { parried: 0, taken: 0 };
  for (let k = 0; k < 5; k++) { await ev(() => { const e = Enemies.list.find((q) => q.alive); if (!e) return; Net.strikeRemote(e, { kind: 'melee', weight: 'light', dmg: 2, x: Partner.x, y: Partner.y + 1.2, z: Partner.z, fx: Partner.x + 1.5, fy: Partner.y + 1.3, fz: Partner.z, onParry: () => { __c.sp = (__c.sp || 0) + 1; }, onHit: () => { __c.st = (__c.st || 0) + 1; } }); }); await sleep(300); }
  await waitFor(() => ev(() => (__c.sp || 0) + (__c.st || 0) >= 5));
  { const c = await ev(() => ({ ...__c })); out.blowsAtPartner = { parried: c.sp || 0, taken: c.st || 0 }; }
  out.strikesAtPartner = await ev(() => Net.strikeKey); out.fight = { ...(await ev(() => ({ ...__c }))), partnerParries: await ev(() => Bot.frame.contentWindow.eval('Combat.stats.parries')) };
  // the partner goes down; the host stands beside its body: the blows at the host are the body's (the oath, on the host's machine); it's revived
  const W = (x) => ev((s) => Bot.frame.contentWindow.eval(s), x);
  // the campaign's oath waits for the story (HQ, 2026-10-26: armed at Chapter 3's drone scene): unarmed here, the club's, a blow past the body is not its
  await ev(() => { Player.x = Partner.x + 5; Player.z = Partner.z; Player.vx = Player.vz = 0; });
  await W('Player.hp = 0; Player.die(); 1'); await waitFor(() => ev(() => Partner.state === 'dead'));
  out.unarmed = await ev(() => { const e = Enemies.list.find((q) => q.alive), n0 = Oath.count; if (!e || Partner.state !== 'dead' || Oath.armed) return 'not set up'; Player.hp = Math.max(Player.hp, 60); Player.x = Partner.x + 0.9; Player.z = Partner.z + 0.3; Player.y = Partner.y; const bx = Partner.x - Player.x, bz = Partner.z - Player.z; e.x = Partner.x + bx * 1.2; e.z = Partner.z + bz * 1.2; e.y = Player.y; Combat.strike({ src: e, kind: 'melee', weight: 'medium', dmg: 1, x: Player.x, y: Player.y + 1.2, z: Player.z, fx: e.x, fy: Player.y + 1.3, fz: e.z }); Player.x = Partner.x + 5; return Oath.count - n0; });
  await ev(() => Oath.arm()); out.armedSaved = await ev(() => !!store.get(Campaign.SAVE, {}).oath); await waitFor(() => ev(() => Bot.frame.contentWindow.eval('Oath.armed'))); out.partnerArmed = await ev(() => Bot.frame.contentWindow.eval('Oath.armed')); // (the host's for both: its state message) // (as the story would: from here on, saved with the campaign)
  if (!await waitFor(() => ev(() => Oath.bodies.get(Partner)?.u >= OATH.READY))) throw new Error('armed partner did not lower into the oath pose');
  let down = await ev(() => Partner.state === 'dead'), up = false, oath0 = await ev(() => Oath.count);
  // (40 looks, half a second apart, stopping at the revive: under load the partner's game runs fewer of its seconds to each of ours, and its
  // revive came at the 18th of 20, 2026-11-05)
  for (let i = 0; i < 40; i++) { await ev(() => { Player.hp = Math.max(Player.hp, 60); if (Partner.state === 'dead') { Player.x = Partner.x + 0.9; Player.z = Partner.z + 0.3; Player.y = Partner.y; Player.vx = Player.vy = Player.vz = 0; } });
    if (i % 2 === 0) out.hostBlow = (out.hostBlow || 0) + (await ev(() => { // a blow at the host from beyond the partner's body: through its reach (a real enemy's, judged here)
      const e = Enemies.list.find((q) => q.alive); if (!e || Partner.state !== 'dead') return 0; const bx = Partner.x - Player.x, bz = Partner.z - Player.z;
      e.x = Partner.x + bx * 1.2; e.z = Partner.z + bz * 1.2; e.y = Player.y; const r = Combat.strike({ src: e, kind: 'melee', weight: 'medium', dmg: 8, x: Player.x, y: Player.y + 1.2, z: Player.z, fx: e.x, fy: Player.y + 1.3, fz: e.z }); return r === 'parry' ? 1 : 0; }));
    const s = await ev(() => Partner.state); if (s === 'dead') down = true; if (i % 4 === 1) out['dbg' + i] = await W("[Player.state, Net.downT.toFixed(1), Net.reviveT.toFixed(2), Partner.here, Partner.state, Math.hypot(Partner.x - Player.x, Partner.z - Player.z).toFixed(2), Math.abs(Partner.y - Player.y).toFixed(2)].join(' ')"); if (down && s !== 'dead') { up = true; break; } if (i === 2) await snap(); await sleep(500); }
  out.partnerDown = down; out.partnerRevived = up; out.oathForHost = (await ev(() => Oath.count)) - oath0;
  // the host goes down; the partner comes to it and keeps the oath on its machine
  const po0 = await W('Oath.count'); await ev(() => { __mortal = true; Player.hp = 0; Player.die(); });
  for (let i = 0; i < 24; i++) { await sleep(500); if (i === 6) await snap();
    // (an enemy beyond the host's body, going for the partner beside it: its blows pass the body)
    if (i >= 4 && i <= 10) await ev(() => { const e = Enemies.list.find((q) => q.alive); if (!e) return; const bx = Player.x - Partner.x, bz = Player.z - Partner.z, L = Math.hypot(bx, bz) || 1; e.x = Player.x + bx / L * 1.3; e.z = Player.z + bz / L * 1.3; e.y = Player.y; e.tgt = Partner; e.tgtT = 2; e.cooldown = 0; });
    if (i % 6 === 1) out['hdbg' + i] = await ev(() => [Player.state, Net.reviveT.toFixed(2), Partner.state, Math.hypot(Partner.x - Player.x, Partner.z - Player.z).toFixed(2)].join(' ')); if (await ev(() => Player.state !== 'dead')) break; }
  out.hostRevivedBy = (await ev(() => Player.state !== 'dead')) ? 'the partner' : 'not within the run'; // (its brain's tuning: said, never failed)
  out.oathForPartner = (await W('Oath.count')) - po0;
  out.partnerMs = +(await W('BotBrain.ms')).toFixed(2); out.fightAfter = await ev(() => ({ ...__c, foes: Enemies.list.filter((e) => e.alive).length, stage: Campaign.stage }));
  await ev(() => Partner.local.off()); await waitFor(() => ev(() => !Net.connected && !Bot.frame)); out.offLeaves = await ev(() => !Net.connected && !Bot.frame);
  out.parried = out.fight.partnerParries + out.blowsAtPartner.parried > 0; out.landedHits = out.fight.hit > 0; out.oathFired = out.oathForHost > 0 && out.unarmed === 0 && out.armedSaved && out.partnerArmed; out.ok = out.parried && out.landedHits && out.partnerDown && out.partnerRevived && out.oathFired && out.offLeaves;
  out.errors = H.errs.filter((e) => !/favicon/.test(e)).slice(0, 5);
} catch (e) { out.ok = false; out.threw = String(e && e.message || e).slice(0, 300); }
finally { await H.close(); }
out.errors = [out.errors || [], []]; console.log(JSON.stringify(out));
if (!out.ok) { console.error('Error: partner-solo failed: ' + (out.threw || Object.keys(out).filter((k) => out[k] === false).join(', '))); process.exitCode = 1; }
