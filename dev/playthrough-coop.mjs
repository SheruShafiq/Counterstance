// The first hour in co-op over a real local WebRTC link (dev/playthrough.js's beats and monitor on the host; HQ's first review, 2026-10-29).
// The host plays the driver; every wait the driver makes is handed here, and both machines are stepped through it 0.1 s at a time. The
// guest is a person who keeps up: it picks the other window, stays at the host's side, steps onto each exit with the host, and takes
// what is its hero's to take (the works' scorch, Clyde's) where the driver sends it.
//   node dev/playthrough-coop.mjs [--hero vee] [--shots 0] [--from day3|port] [--cards]
// → dev/shots/ptc_<hero>_*.png; the timeline (host and guest) as JSON on stdout
import { open, SHOTS } from './headless.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const hero = arg('hero', 'vee'), shots = arg('shots', '1') !== '0', partial = arg('partial', null), upto = arg('upto', null), from = arg('from', null), halLog = process.argv.includes('--hal'), cardLog = process.argv.includes('--cards'); // (--upto podrow: stop on reaching that place, no restores)
import { writeFileSync } from 'node:fs';
// --render --player (the first-hour QA lane, HQ 2026-11-08: "the co-op takes of the first hour, both screens, player view, as two real
// browsers ... Log every frame over 100 ms on both screens"): both machines draw on the real GPU at 1920x1080, as the player sees it
// (navigator.webdriver unset after boot, as PLAYER=1 in the recorder: the montage, its pencil and the music's gates as in play), every
// frame is timed on both with gl.finish, any over 100 ms is logged with where and what it built, and both screens are taken at each place
// --frames <file>: the slow frames as JSON (default dev/shots/ptc_<hero>_frames.json)
const render = process.argv.includes('--render'), player = process.argv.includes('--player'), framesOut = arg('frames', null);
const H = await open(render ? { gpu: true, w: 1920, h: 1080 } : {}), G = await open(render ? { gpu: true, w: 1920, h: 1080 } : {});
let result = null;
// the slow frames of both screens to a file, written on a crash too (where it stopped is the finding then)
const dumpFrames = async () => { const fr = async (P) => P.page.evaluate(() => (window.__fr ? { frames: window.__fr.n, meanMs: +(window.__fr.sum / Math.max(1, window.__fr.n)).toFixed(1), maxMs: +window.__fr.max.toFixed(1), over100: window.__slow.length, slow: window.__slow } : null)).catch((e) => ({ err: String(e).slice(0, 200) }));
  const F = { hero, at: new Date().toISOString(), size: '1920x1080', host: await fr(H), guest: await fr(G) }; writeFileSync(framesOut || `${SHOTS}/ptc_${hero}_frames.json`, JSON.stringify(F, null, 1)); return F; };
try {
  // (nothing is drawn on either machine: the solo runs judge the frames, this one the link)
  for (const [h, host] of [[H, true], [G, false]]) await h.page.evaluate(async (o) => { const host = o.host; await import('/dev/drive.js'); window.__realRender = R.render.bind(R); if (!o.render) { R.render = () => {}; window.__noRender = R.render; } Net.ICE = []; Settings.v.partner = false; Settings.set('storyPrologue', true); window.__descent = true; window.__nosong = true; Sound.init(); Sound.setVolume(0);
    if (o.player) { DefaultsSync.on = false; Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false }); Settings.v.newsAtLaunch = false; const nw = document.getElementById('news'); if (nw) nw.hidden = true; } // (localhost's What's new is a dev tool the public site never shows: a player's screen has none)
    // every frame timed (step and draw, gl.finish) and any over 100 ms kept: where, when, and what it built (programs, geometries, looks)
    if (o.render) { const gl = R.renderer.getContext(), r0 = window.__run, slow = window.__slow = [], n = window.__fr = { n: 0, sum: 0, max: 0 };
      window.__run = (sec, each) => { const k = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < k; i++) { const inf = R.renderer.info, p0 = inf.programs ? inf.programs.length : 0, g0 = inf.memory.geometries, l0 = typeof CAST_LOOKC !== 'undefined' ? CAST_LOOKC.built : 0, pl = Game.mode === 'campaign' ? Campaign.place : Game.mode, a = performance.now();
          let stop = false; r0(1 / 60, each ? () => (stop = !!each(i)) : undefined); gl.finish(); const ms = performance.now() - a; n.n++; n.sum += ms; if (ms > n.max) n.max = ms;
          if (ms > 100) slow.push({ ms: +ms.toFixed(1), t: +(window.__pt ? window.__pt.t : 0).toFixed(2), place: Game.mode === 'campaign' ? Campaign.place + ':' + Campaign.stage + ' ' + Campaign.clockText() : Game.mode, from: pl, progs: (inf.programs ? inf.programs.length : 0) - p0, geos: inf.memory.geometries - g0, looks: (typeof CAST_LOOKC !== 'undefined' ? CAST_LOOKC.built : 0) - l0, partner: !!(typeof Partner !== 'undefined' && Partner.here), scene: window.__pt && window.__pt.scene ? window.__pt.scene : '' });
          if (stop) break; } }; } }, { host, render, player });
  // (from a save there are no windows to pick from: the guest is given the other hero, or both played Vee and the works' scorch, Clyde's, was
  // no one's, 2026-11-02)
  // the guest takes the window the host didn't (it always leaned left, Clyde's, and beat a Clyde host to it: every co-op run so far was Vee
  // hosting, whatever --hero said, the QA lane, 2026-11-08)
  await G.page.evaluate((h) => { window.__otherSide = h === 'clyde' ? 'KeyD' : 'KeyA'; }, hero);
  if (from) await G.page.evaluate((h) => { const o = h === 'clyde' ? 'vee' : 'clyde'; Settings.set('hero', o); Player.setHero(o, true); }, hero);
  const offer = await H.page.evaluate(() => Net.host()); const answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all([H.page.waitForFunction(() => Net.connected), G.page.waitForFunction(() => Net.connected)]);
  // --hal (HQ, 2026-10-30: co-op Hal fell 3.7 s into the street's fight, and three probes of their own never saw it): every hit on Hal on the
  // host with who struck, the parries so far and a stack for any blow over 50; his death's with both machines' boss flags; the guest's forwards
  if (halLog) {
    await H.page.evaluate(() => { const st = () => new Error().stack.split('\n').slice(2, 8).map((q) => q.trim()); window.__hal = { hits: [], phases: [] }; const s0 = Enemies.spawn.bind(Enemies);
      Enemies.spawn = function (type, x, z, o = {}) { const e = s0(type, x, z, o); if (e && o.bossId === 'hal') { (__hal.spawns = __hal.spawns || []).push({ t: +Time.real.toFixed(2), hp: e.hp, boss: !!e.boss });
        const th = e.takeHit.bind(e); e.takeHit = (h) => { const a = e.hp, r = th(h); __hal.hits.push({ t: +Time.real.toFixed(2), who: h.partner ? 'guest' : 'host', kind: h.kind, power: h.power, dmg: h.dmg, hp: [Math.round(a), Math.round(e.hp)], ph: e.boss && e.boss.ph, st: e.state, par: Combat.stats.parries, syn: !!(typeof Synergy !== 'undefined' && Synergy.on), ...(a - e.hp > 50 ? { stack: st() } : {}) }); return r; };
        const d0 = e.die.bind(e); e.die = (h) => { __hal.died = { t: +Time.real.toFixed(2), hp: Math.round(e.hp), kind: h && h.kind, partner: !!(h && h.partner), flags: [!!(e.opts && e.opts.boss), !!e.cfg.boss, !!e.boss], par: Combat.stats.parries, stack: st() }; return d0(h); };
        let hp = e.hp; Object.defineProperty(e, 'hp', { get: () => hp, set: (v) => { if (v < hp - 50) (__hal.big = __hal.big || []).push({ t: +Time.real.toFixed(2), from: Math.round(hp), to: Math.round(v), stack: st() }); hp = v; }, configurable: true }); } return e; };
      const sh0 = Boss.shift.bind(Boss); Boss.shift = function (e, n, host) { if (e.boss && e.boss.id === 'hal') __hal.phases.push({ t: +Time.real.toFixed(2), n, hp: Math.round(e.hp) }); return sh0(e, n, host); }; });
    await G.page.evaluate(() => { window.__fw = []; const f0 = Net.forwardHit.bind(Net); Net.forwardHit = function (e, h) { if (e.bossId === 'hal' || (e.boss && e.boss.id === 'hal')) __fw.push({ t: +Time.real.toFixed(2), kind: h.kind, power: h.power, dmg: +(h.dmg || 0).toFixed(1), flags: [!!(e.opts && e.opts.boss), !!e.cfg.boss, !!e.boss], par: Combat.stats.parries, hero: Player.hero }); return f0(e, h); }; });
  }
  // option A's record on the host (FB-1207): his pushes, his F, each hug (the last's try and whether he melted), his picks and the snaps made
  await H.page.evaluate(() => { if (typeof Chapter6 === 'undefined') return; const L = window.__aLog = { resist: 0, melt: [], hugs: [], picks: 0, snaps: 0 };
    const n6 = Chapter6.net; Chapter6.net = function (m) { if (m && m.a === 'resist') L.resist++; if (m && m.a === 'melt') L.melt.push([+Time.real.toFixed(1), m.on]); const r = n6.call(this, m); if (Chapter6.scene) L.slowed = Chapter6.scene.f.resists || 0; return r; };
    const d6 = Chapter6.doAct; Chapter6.doAct = function (S, a) { const h0 = S.f.hug, r = d6.call(this, S, a); if (!h0 && S.f.hug) L.hugs.push({ ph: S.f.ph, last: S.f.hug.last, melt: S.f.hug.melt, tries: S.f.lastTries || 0, held: !!S.f.meltHeld }); return r; };
    const n7 = Chapter7.net; Chapter7.net = function (m) { if (m && m.a === 'pick') L.picks++; return n7.call(this, m); };
    const p7 = Chapter7.pick; Chapter7.pick = function () { const r = p7.apply(this, arguments); if (r) L.snaps++; return r; }; });
  // the guest's own monitor (what the second player sees), and its keep-up: the other window; the host's side; the exits with the host
  await G.page.evaluate(async () => { await import('/dev/playthrough.js?g=1'); window.__keep = () => {
    if (typeof Prologue !== 'undefined' && Prologue.live && !Prologue.hero && Prologue.M && Prologue.M.def.id === 'windows' && (window.__pk = (window.__pk || 0) + 1) % 10 === 0) { const k = window.__otherSide || 'KeyA'; hold(k, true); __run(0.2); hold(k, false); tap('Space'); }
    // (its steps land on the partner's level, not the top surface over the spot: groundAt(x, z, 10) put Clyde on the club's balcony over his own
    // half's enemies, the co-op tutorial's 80 s stall, 2026-10-29)
    // it holds when the screen asks both of you to (the oath's bench: a cutscene since 404b2d19, so outside the play-only half below)
    // and it takes what its own screen offers (the yard's THROW is Clyde's, on whichever machine he is): held while it shows, which a tap or a hold both take
    // option A (FB-1207: Clyde's player inside his taken body): in the last dance a push a second, F held through the last hug; in the oath an
    // attack each step, his camera on the nearest of the taken to her (his pick); his own fight's reader off there. What his screen prompted, counted
    const A = typeof Chapter6 !== 'undefined' && Net.connected && Player.hero !== 'vee', f6 = A && Chapter6.scene && Chapter6.scene.f, f7 = A && typeof Chapter7 !== 'undefined' && Chapter7.scene && Chapter7.scene.f;
    { const q = Dialogue.act; if (q && q.coopA) { const s = window.__aSeen = window.__aSeen || {}, k = (q.key ? q.key + ' · ' : 'HOLD · ') + q.label; s[k] = (s[k] || 0) + 1; } }
    window.__aStep = (window.__aStep || 0) + 1;
    if (f6 && (f6.ph === 'beg' || f6.ph === 'chorus') && !f6.hug && window.__aStep % 2 === 0) tap('Mouse0');
    if (f7 && f7.ph === 'oath') { const V = Chapter7.vee() || Player, e = Enemies.list.filter((q) => q.alive).sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z))[0]; if (e) { Cam.yaw = Math.atan2(-(e.x - V.x), -(e.z - V.z)); tap('Mouse0'); } }
    { const both = !!(Dialogue.act && /BOTH/.test(Dialogue.act.label || '')) || !!Dialogue.offerOn || !!(f6 && f6.ph === 'last'); if (both !== !!window.__holdF) { hold('KeyF', both); window.__holdF = both; } }
    if (Game.mode === 'campaign' && Game.state === 'play' && Player.state !== 'dead' && !f6 && !f7) {
      // (a spot that is its hero's to act on, sent by the driver: it stands there, and its own screen's offer is taken above)
      // (a spot is the place's it was sent in: one step after the host's change of place it still held the port's gates, and the guest stood
      // at z -53 on the line, past both its checkpoints, so 15:00 went to 18:10 at once, 2026-11-03)
      if (window.__guestAt && (!window.__guestAt[2] || window.__guestAt[2] === Campaign.place)) { Player.x = window.__guestAt[0]; Player.z = window.__guestAt[1]; Player.y = World.groundAt(Player.x, Player.z, (Partner.here ? Partner.y : Player.y) + 1.2); Player.vx = Player.vz = 0; }
      else if (window.__exitWith) { const ex = Campaign.def.exit; Player.x = ex[0] + 1; Player.z = ex[1] + 1; Player.y = World.groundAt(Player.x, Player.z, (Partner.here ? Partner.y : Player.y) + 1.2); Player.vx = Player.vz = 0; }
      // (it follows only with no fight of its own near: the club's halves keep it from you, so following through a fight pinned Clyde at the divide)
      // (and a floor apart is apart: down in the room under the roof with the guest on the roof over you, 6 m across never came, and the cycle
      // waited for you both; the co-op first hour's bike started one run in two, 2026-11-02)
      else if (Partner.here && !Enemies.list.some((q) => q.alive && Math.hypot(q.x - Player.x, q.z - Player.z) < 14)) { const d = Math.hypot(Partner.x - Player.x, Partner.z - Player.z); if (d > 6 || Math.abs(Partner.y - Player.y) > 2.5) { const a = Partner.yaw + Math.PI; Player.x = Partner.x + Math.sin(a) * 1.6 + 0.8; Player.z = Partner.z + Math.cos(a) * 1.6; Player.y = World.groundAt(Player.x, Player.z, (Partner.here ? Partner.y : Player.y) + 1.2); Player.vx = Player.vz = 0; } }
      else if (!Partner.here) window.__noPartner = (window.__noPartner || 0) + 1; // (the host's body not here on the guest: counted, reported)
      // and it fights its own half as the host's reader does: the nearest enemy within 14 m faced and cut, 70% of the blows that reach parried
      const e = Enemies.list.filter((q) => q.alive).sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z))[0];
      window.__gn = (window.__gn || 0) + 1; window.__auto = window.__gn % 10 < 7;
      if (e && !window.__exitWith && Math.hypot(e.x - Player.x, e.z - Player.z) < 14) { const dx = e.x - Player.x, dz = e.z - Player.z, d = Math.hypot(dx, dz); Cam.yaw = Math.atan2(-dx, -dz); Player.yaw = Math.atan2(dx, dz); Input.touchStick = d > 2.6 ? [0, 1] : [0, 0]; tap('Mouse0'); if (Player.gun && Player.gun.ammo === 0 && window.__gn % 20 === 0) tap('KeyR'); } else Input.touchStick = [0, 0]; // (and reloads, as the host's reader does: an empty gun stood 80 s at the co-op tutorial)
    }
  }; });
  await H.page.evaluate(async (o) => {
    Settings.set('hero', o.hero); Player.setHero(o.hero, true);
    const M = await import('/dev/playthrough.js?h=1');
    let wake = null; window.__ptWant = 0; window.__ptDone = false;
    window.__ptWait = () => new Promise((r) => { wake = r; }); // (resolved when the driver asks for its next step, or ends)
    const S = (s) => new Promise((res) => { window.__ptWant = s; window.__ptRes = res; if (wake) { const w = wake; wake = null; w(); } });
    window.__ptGo = M.play(S, { hero: o.hero, tag: 'ptc_' + o.hero, shots: o.shots, coop: true, upto: o.upto, from: o.from }).then(() => M.restores(S, { tag: 'ptc_' + o.hero, shots: o.shots })).then((r) => { window.__ptRest = r; }).catch((e) => { window.__ptErr = String(e && e.stack || e).slice(0, 600); }).finally(() => { window.__ptDone = true; if (wake) { const w = wake; wake = null; w(); } });
  }, { hero, shots, upto, from });
  let guard = 0;
  for (;;) {
    const st = await H.page.evaluate(() => (window.__ptDone ? { done: true } : window.__ptWant > 0 ? { want: window.__ptWant, exit: !!window.__pt.exitWith, at: window.__pt.guestAt || null } : null)) || await H.page.evaluate(() => window.__ptWait().then(() => (window.__ptDone ? { done: true } : { want: window.__ptWant, exit: !!window.__pt.exitWith, at: window.__pt.guestAt || null })));
    if (st.done) break;
    if (++guard > 400000) throw new Error('the run never ended');
    const n = Math.max(1, Math.round(st.want / 0.5)), dt = st.want / n; // (0.5 s a turn each: the link's own messages flow every frame inside it)
    if (guard % 200 === 0) { const p = await H.page.evaluate(() => ({ t: +window.__pt.t.toFixed(1), place: Game.mode === 'campaign' ? Campaign.place + ':' + Campaign.stage + ' ' + Campaign.clockText() : Game.mode, n: window.__pt.ev.length })); process.stderr.write(`[coop] ${new Date().toTimeString().slice(0, 8)} game ${p.t} s · ${p.place} · ${p.n} events\n`);
      // (--render: where each player stands, how far along the club's airlock, what it says, and the host's last wait; both screens taken)
      if (render) { const where = () => { const c = typeof TownArt !== 'undefined' && TownArt.seamA, P = Player, al = (x, z) => (c && Campaign.along ? +Campaign.along(c, x, z).toFixed(2) : null);
          return { me: [+P.x.toFixed(1), +P.z.toFixed(1), P.state], along: al(P.x, P.z), partner: Partner.here ? [+Partner.x.toFixed(1), +Partner.z.toFixed(1)] : null, pAlong: Partner.here ? al(Partner.x, Partner.z) : null, lm: c && c.landmark ? al(...c.landmark) : null, wait: Campaign.waitText || '', dlg: Dialogue.cur ? 'talk' : Dialogue.offerOn ? 'offer ' + Dialogue.offerOn.label : '', last: window.__pt && window.__pt.waits.length ? window.__pt.waits[window.__pt.waits.length - 1].label : '' }; };
        process.stderr.write(`[coop]   host ${JSON.stringify(await H.page.evaluate(where))}\n[coop]   guest ${JSON.stringify(await G.page.evaluate(where))}\n`);
        if (guard % 600 === 0) for (const [P, side] of [[H, 'host'], [G, 'guest']]) await P.page.screenshot({ path: `${SHOTS}/ptc_${hero}_t${String(Math.round(p.t)).padStart(4, '0')}_${side}.jpg`, type: 'jpeg', quality: 80 }).catch(() => {}); }
      if (partial) writeFileSync(partial, JSON.stringify(await H.page.evaluate(() => ({ ev: window.__pt.ev, waits: window.__pt.waits, fights: window.__pt.fights, stalls: window.__pt.stalls, places: window.__pt.places })))); }
    await G.page.evaluate(([e, at]) => { window.__exitWith = e; window.__guestAt = at; }, [st.exit, st.at]);
    for (let i = 0; i < n; i++) { await H.page.evaluate((d) => __run(d), dt); await G.page.evaluate((d) => { __run(d); window.__keep(); }, dt); }
    // (--render: both screens as the players see them, the whole page, at each new place on the host's route and each one on the guest's)
    if (render) for (const [P, side] of [[H, 'host'], [G, 'guest']]) { const pl = await P.page.evaluate(() => (Game.mode === 'campaign' ? Campaign.place + '_' + Campaign.stage : Game.mode + (typeof Prologue !== 'undefined' && Prologue.M ? '_' + Prologue.M.def.id : ''))); const seen = (globalThis.__seen = globalThis.__seen || {});
      if (seen[side] !== pl) { seen[side] = pl; const k = (globalThis.__shotN = (globalThis.__shotN || 0) + 1); await P.page.screenshot({ path: `${SHOTS}/ptc_${hero}_v_${String(k).padStart(3, '0')}_${side}_${pl.replace(/[^a-z0-9_]/gi, '')}.jpg`, type: 'jpeg', quality: 85 }).catch(() => {}); } }
    // --cards (HQ, 2026-11-03: the guest's 18:17 card missing in a run from the port): when a story's "to be continued" card shows on either
    // machine, both machines' state at that step: where each player stands against the card's spot, their state, the taken near, each card
    if (cardLog) { const look = () => { const sc = typeof Road !== 'undefined' && Road.scene, at = sc && TownArt.LINE ? (sc.f.ph === 'done' ? [TownArt.LINE.seats[0][0] + 0.6, TownArt.LINE.seats[0][1] + 1.2] : [0, TownArt.LINE.cards['18:10'][1] - 6]) : null, P = Player;
        return { card: !!(Game.banner && Game.banner.strip), cont: !!(sc && sc.f.cont), place: Game.mode === 'campaign' ? Campaign.place + ' ' + Campaign.clockText() : Game.mode, me: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1), P.state, P.hero], toCard: at ? +Math.hypot(P.x - at[0], P.z - at[1]).toFixed(2) : null,
          partner: Partner.here ? [+Partner.x.toFixed(1), +Partner.y.toFixed(1), +Partner.z.toFixed(1)] : null, near: Enemies.list.filter((e) => e.alive && !e.still && Math.hypot(e.x - P.x, e.z - P.z) < 25).map((e) => [e.type, +e.x.toFixed(1), +e.z.toFixed(1), e.state, !!e.road]) }; };
      const h = await H.page.evaluate(look), g = await G.page.evaluate(look); const key = (h.card ? 'H' : '') + (g.card ? 'G' : '');
      if (key !== (globalThis.__cardKey || '')) { (globalThis.__cards = globalThis.__cards || []).push({ t: await H.page.evaluate(() => +window.__pt.t.toFixed(1)), key, host: h, guest: g }); globalThis.__cardKey = key; }
      else if (h.card && !g.card && (globalThis.__cardN = (globalThis.__cardN || 0) + 1) % 20 === 0) globalThis.__cards.push({ t: await H.page.evaluate(() => +window.__pt.t.toFixed(1)), key: key + ' (still)', host: h, guest: g }); }
    await H.page.evaluate(() => { const r = window.__ptRes; window.__ptWant = 0; window.__ptRes = null; const w = window.__ptWait(); r(); return w; }).catch(() => {});
  }
  await H.page.evaluate(() => Promise.all(window.__shots));
  const host = await H.page.evaluate(() => { const PT = window.__pt; return { err: window.__ptErr || null, secs: +PT.t.toFixed(1), rings: PT.rings || 0, monitorErr: PT.monitorErr, places: PT.places, waits: PT.waits, fights: PT.fights, snaps: PT.snaps, at: PT.at, stalls: PT.stalls, saves: PT.saves.map((s) => s.key), restores: window.__ptRest, ev: PT.ev, errs: __errs.slice(0, 8), coopA: window.__aLog || null }; });
  const guest = await G.page.evaluate(() => { const PT = window.__pt; return { secs: +PT.t.toFixed(1), rings: PT.rings || 0, ev: PT.ev, errs: __errs.slice(0, 8), end: [Game.mode, Game.state, Campaign.place, Campaign.clockText(), Player.hero], noPartnerSteps: window.__noPartner || 0, aSeen: window.__aSeen || null }; });
  if (render) { const F = await dumpFrames();
    host.frames = { n: F.host.frames, mean: F.host.meanMs, max: F.host.maxMs, over100: F.host.over100 }; guest.frames = { n: F.guest.frames, mean: F.guest.meanMs, max: F.guest.maxMs, over100: F.guest.over100 }; }
  result = { hero, host, guest, ...(cardLog ? { cards: globalThis.__cards || [] } : {}), ...(halLog ? { hal: await H.page.evaluate(() => window.__hal), halFw: await G.page.evaluate(() => window.__fw) } : {}) };
} catch (e) { result = { threw: String(e && e.stack || e).slice(0, 800) }; if (render) await dumpFrames().catch(() => {}); }
finally { await H.close(); await G.close(); }
console.log(JSON.stringify(result, null, 1));
