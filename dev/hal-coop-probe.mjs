// Dev-only: Hal's fight at 18:17 in co-op, read (HQ, 2026-10-29: the third playthrough saw Hal down 3.7 s into the street's fight in co-op,
// solo 28-60 s). The host Vee, the guest Clyde (the playthrough's pair); both fight the nearest enemy; every hit on Hal on the host logged:
// who struck (the host's own or the partner's, forwarded), its kind and power, the damage, his HP before and after, and his phase.
//   node dev/hal-coop-probe.mjs [--host vee]
import { open } from './headless.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const hostHero = arg('host', 'vee'), guestHero = hostHero === 'vee' ? 'clyde' : 'vee';
const H = await open(), G = await open(); let res = null;
try {
  for (const h of [H, G]) await h.page.evaluate(async () => { await import('/dev/drive.js'); R.render = () => {}; Net.ICE = []; Settings.v.partner = false; Settings.set('storyPrologue', true); });
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  for (const [h, x] of [[H, hostHero], [G, guestHero]]) await h.page.evaluate((x) => { Settings.set('hero', x); Player.setHero(x, true); }, x);
  const step = async (n = 1, dt = 0.1) => { for (let i = 0; i < n; i++) { await H.page.evaluate((d) => { if (window.__fightStep) window.__fightStep(); __run(d); }, dt); await G.page.evaluate((d) => { if (window.__fightStep) window.__fightStep(); __run(d); }, dt); } };
  // the log on the host: every hit on Hal and every phase; on the guest, every hit it forwards on Hal
  await H.page.evaluate(() => {
    window.__hal = { hits: [], phases: [], hp: [] }; const s0 = Enemies.spawn.bind(Enemies);
    Enemies.spawn = function (type, x, z, o = {}) { const e = s0(type, x, z, o); if (o.bossId === 'hal') { __hal.spawn = { hp: e.hp, maxHp: e.maxHp, boss: !!e.boss, t: Time.real };
      const th = e.takeHit.bind(e); e.takeHit = (h) => { const a = e.hp, r = th(h); __hal.hits.push({ t: +Time.real.toFixed(2), who: h.partner ? 'guest (forwarded)' : 'host', kind: h.kind, power: h.power, dmg: h.dmg, hp: [+a.toFixed(1), +e.hp.toFixed(1)], ph: e.boss && e.boss.ph, ...((a - e.hp) > 50 ? { stack: new Error().stack.split('\n').slice(2, 7).map((s) => s.trim()) } : {}), broken: !!(e.broken || e.netBroken), state: e.state }); return r; };
      const d0 = e.die.bind(e); e.die = (h) => { __hal.died = { t: +Time.real.toFixed(2), hp: +e.hp.toFixed(1), kind: h && h.kind, partner: !!(h && h.partner), flags: { opts: !!(e.opts && e.opts.boss), cfg: !!e.cfg.boss, boss: !!e.boss, ph: e.boss && e.boss.ph }, posture: [e.posture, e.postureMax], state: e.state, stack: new Error().stack.split('\n').slice(2, 7).map((s) => s.trim()) }; return d0(h); };
      const bd = e.bodyDamage && e.bodyDamage.bind(e); if (bd) e.bodyDamage = (dmg, dir) => { const a = e.hp, r = bd(dmg, dir); __hal.hits.push({ t: +Time.real.toFixed(2), who: 'body (impact)', dmg, hp: [+a.toFixed(1), +e.hp.toFixed(1)], state: e.state, stack: new Error().stack.split('\n').slice(2, 6).map((s) => s.trim()) }); return r; };
      let hp = e.hp; Object.defineProperty(e, 'hp', { get: () => hp, set: (v) => { if (v < hp - 50) __hal.big = (__hal.big || []).concat([{ t: +Time.real.toFixed(2), from: +hp.toFixed(1), to: +v.toFixed(1), stack: new Error().stack.split('\n').slice(2, 8).map((s) => s.trim()) }]); hp = v; }, configurable: true }); } return e; };
    const sh0 = Boss.shift.bind(Boss); Boss.shift = function (e, n, host) { if (e.boss && e.boss.id === 'hal') __hal.phases.push({ t: +Time.real.toFixed(2), n, hp: +e.hp.toFixed(1) }); return sh0(e, n, host); };
  });
  await G.page.evaluate(() => { window.__fw = []; const f0 = Net.forwardHit.bind(Net); Net.forwardHit = function (e, h) { if (e.bossId === 'hal' || (e.boss && e.boss.id === 'hal')) __fw.push({ t: +Time.real.toFixed(2), kind: h.kind, power: h.power, dmg: +(h.dmg || 0).toFixed(1) }); return f0(e, h); }; });
  // both fight as the playthrough's readers do: the nearest enemy faced and cut
  for (const h of [H, G]) await h.page.evaluate(() => { let n = 0; window.__fightStep = () => { if (!window.__fighting || Game.state !== 'play') return; const L = Enemies.list.filter((q) => q.alive).concat(Net.guest_ ? [...Net.remote.values()].filter((q) => q.alive) : []); const e = L.sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z))[0]; if (!e) { Input.touchStick = [0, 0]; return; } const dx = e.x - Player.x, dz = e.z - Player.z, d = Math.hypot(dx, dz), gun = Player.hero === 'clyde'; Cam.yaw = Math.atan2(-dx, -dz); Player.yaw = Math.atan2(dx, dz); Input.touchStick = d > (gun ? 6 : 2.6) ? [0, 1] : [0, 0]; if (n++ % (gun ? 6 : 4) === 0 && d < (gun ? 18 : 4)) tap('Mouse0'); if (Player.gun && Player.gun.ammo === 0 && n % 20 === 0) tap('KeyR'); }; });
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: Campaign.serial, got: Campaign.got }); }); await step(8, 0.25);
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = dx; Player.z = 58; Player.y = 0; }, h === H ? 1.5 : 0);
  for (let g = 0; g < 80 && !(await H.page.evaluate(() => Day2.scene && Day2.scene.f.gave)); g++) await step(2, 0.25);
  await H.page.evaluate(() => { Day2.scene.f.hooked = true; }); // (the hook's use is not what's read here)
  for (const h of [H, G]) await h.page.evaluate((dx) => { Player.x = dx; Player.z = 8; Player.y = 0; Player.vy = 0; Cam.pitch = 0.05; }, h === H ? 0 : 1.5);
  for (let g = 0; g < 300 && (await H.page.evaluate(() => Day2.scene.f.ph)) !== 'fight'; g++) await step(1, 0.25);
  for (const h of [H, G]) await h.page.evaluate(() => { window.__fighting = true; });
  const t0 = await H.page.evaluate(() => Time.real);
  for (let g = 0; g < 1200; g++) { await step(1, 0.1); if (g % 5 === 0) { const s = await H.page.evaluate(() => { const e = Day2.scene && Day2.scene.f.halE; return { ph: Day2.scene && Day2.scene.f.ph, hp: e ? +e.hp.toFixed(1) : null, bph: e && e.boss ? e.boss.ph : null, pos: e ? e.posture : null, st: e ? e.state : null, par: Combat.stats.parries }; });
      // the guest's copy of Hal: its flags, posture and state beside the host's (HQ: a boss is a boss on every machine)
      s.g = await G.page.evaluate(() => { const e = [...Net.remote.values()].find((q) => q.bossId === 'hal' || (q.boss && q.boss.id === 'hal')); return e ? { hp: +e.hp.toFixed(1), pos: e.posture, st: e.state, alive: e.alive, flags: [!!(e.opts && e.opts.boss), !!e.cfg.boss, !!e.boss], par: Combat.stats.parries } : null; }); await H.page.evaluate((s) => __hal.hp.push({ t: +Time.real.toFixed(1), ...s }), s); if (s.ph !== 'fight') break; } }
  res = { t0, host: await H.page.evaluate(() => ({ ...__hal, stats: { parries: Combat.stats.parries, kills: Combat.stats.kills }, merged: Net.mergedUntil, synergy: typeof Synergy !== 'undefined' && Synergy.on, hp: __hal.hp.filter((_, i) => i % 2 === 0 || i > __hal.hp.length - 8), errs: __errs.slice(0, 3) })), guestForwarded: await G.page.evaluate(() => __fw), guestErrs: await G.page.evaluate(() => __errs.slice(0, 3)) };
} finally { await H.close(); await G.close(); }
console.log(JSON.stringify(res, null, 1));
