// The first hour's seam in co-op (docs/SEAMLESS.md; HQ, 2026-11-07: "the airlock opens only when both players are inside. Show the
// partner's screen in every worst-frame measurement"), over a real local link: on Day 1's Long Streets the host walks into the club's
// vestibule past its landmark while the guest waits outside, and nobody goes through; the guest walks in and both arrive in the club, carried
// by the same offset, no fade on either machine, each still seeing the other. Every frame timed on both, frames from both screens.
//   node dev/seam-coop.mjs [--noshots] [--render]
import { open } from './headless.mjs';
// (--render on the real GPU: on SwiftShader, the default, a drawn frame took seconds and starved the link, 2026-11-07)
const render = process.argv.includes('--render'), H = await open({ gpu: render, w: 1280, h: 720 }), G = await open({ gpu: render, w: 1280, h: 720 }), P = [H, G], steps = {}, noshots = process.argv.includes('--noshots');
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); Net.ICE = []; Settings.set('perfHud', false); PG.invulnerable = true;
    const gl = R.renderer.getContext();
    // one frame of a walk along a way (world points), steering the camera the way a player turns it; returns the frame's ms
    window.__walk = (way) => { const P = Player; let k = window.__k || 0; while (k < way.length - 1 && Math.hypot(way[k][0] - P.x, way[k][1] - P.z) < 0.35) k++; window.__k = k;
      const [tx, tz] = way[k], camF = Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), want = Math.atan2(tx - P.x, tz - P.z); Cam.yaw += Math.atan2(Math.sin(want - camF), Math.cos(want - camF)) * 0.5;
      hold('KeyW', Math.hypot(tx - P.x, tz - P.z) > 0.3 || k < way.length - 1); const t = performance.now(); __run(1 / 60); gl.finish(); return performance.now() - t; };
    window.__idle = () => { hold('KeyW', false); const t = performance.now(); __run(1 / 60); gl.finish(); return performance.now() - t; };
    // the swap's frame and the two after it split by what spent them, on both screens (2026-11-08)
    const T = {}, wrap = (o, k, tag) => { const f = o[k]; o[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { T[tag] = (T[tag] || 0) + performance.now() - a; } }; };
    wrap(Streamer, 'arrive', 'arrive'); wrap(Club, 'enter', 'club.enter'); wrap(CastFigure.prototype, 'build0', 'build0'); wrap(R.renderer, 'render', 'draw'); wrap(Campaign, 'tick', 'tick'); wrap(Net, 'onData', 'net'); wrap(Campaign, 'start', 'campaign.start');
    const r0 = window.__run; window.__run = function (dt) { for (const q in T) delete T[q]; const i = R.renderer.info, p0 = i.programs.length, g0 = i.memory.geometries, b0 = CAST_LOOKC.built, pl0 = Campaign.place, a = performance.now(); const x = r0.apply(this, arguments); R.renderer.getContext().finish(); const ms = performance.now() - a;
      const H = window.__hop || (window.__hop = []); if (pl0 !== Campaign.place || (H.length && H.length < 3)) { const w = { ms: +ms.toFixed(1), place: Campaign.place, progs: i.programs.length - p0, geos: i.memory.geometries - g0, looks: CAST_LOOKC.built - b0 }; for (const q in T) w[q] = +T[q].toFixed(1);
        if (w.progs) { const ids = new Set(i.programs.slice(-w.progs).map((p) => p.id)), who = []; R.scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) { const pr = R.renderer.properties.get(m).currentProgram; if (pr && ids.has(pr.id)) { let n = o; while (n.parent && !n.name) n = n.parent; who.push(`${o.type} ${m.type} ${o.geometry.type} ${n.name || ''} u:${Object.keys(m.uniforms || {}).slice(0, 5).join('/')}`); } } }); w.who = [...new Set(who)].slice(0, 8); w.keys = i.programs.slice(-w.progs).map((p) => (p.name || '') + ' ' + (p.cacheKey || '').slice(0, 60)); }
        H.push(w); } return x; };
    window.__fade = () => +((Campaign.fadeEl && Campaign.fadeEl.style.opacity) || 0); });
  // (no drawing by default, as the other co-op scripts: a drawn frame in this harness can take a second, and the link's reliable channel
  // starved, the guest's campaignEnter never arriving; --render draws on both, for the frames)
  if (!process.argv.includes('--render')) for (const h of P) await h.page.evaluate(() => { R.render = () => {}; });
  // (drawn, the title's shader burn first on both, as a player's launch runs it: the harness skips it under automation, and the club's depth
  // programs, which it covers, were 35 ms of the swap's frame here, 2026-11-08)
  if (render) steps.burn = await Promise.all(P.map((h) => h.page.evaluate(async () => Game.state === 'title' && Gfx.burnOn() ? Gfx.burn() : 'skipped')));
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected)));
  await H.page.evaluate(() => { Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 87000, explore: false, serial: Campaign.serial, got: [] }); __run(0.2); });
  await G.page.waitForFunction(() => Game.mode === 'campaign' && Campaign.place === 'approach');
  const both = async (fH, fG, n = 1) => { const ms = [[], []]; for (let i = 0; i < n; i++) { ms[0].push(await H.page.evaluate(fH)); ms[1].push(await G.page.evaluate(fG)); } return ms; };
  const put = (h, x, z) => h.page.evaluate(([x, z]) => { Player.x = x; Player.z = z; Player.y = 0; Player.vx = Player.vz = 0; Player.yaw = Math.PI; Cam.yaw = 0; }, [x, z]);
  await put(H, -1, -240); await put(G, 1.5, -236); await both('__idle()', '__idle()', 30);
  // the club built ahead on both machines (each its own Streamer)
  for (let i = 0; i < 400; i++) { const r = await Promise.all(P.map((h) => h.page.evaluate(() => !!(Streamer.ready && Streamer.ready.def.id === 'club')))); if (r.every(Boolean)) { steps.builtAhead = i; break; } await both('__idle()', '__idle()'); }
  const wayH = await H.page.evaluate(() => [[TownArt.seamA.path[0][0], -248], ...TownArt.seamA.path.slice(1, 6)]);
  // the host walks past the landmark, the guest stays outside: nobody goes through
  const ms = [[], []], acc = (m) => { ms[0].push(...m[0]); ms[1].push(...m[1]); };
  // (the host's view of the guest each frame while it walks in alone: the airlock reads Partner.here, which needs the guest's state of this place)
  const seen = []; for (let i = 0; i < 240; i++) { acc(await both(`__walk(${JSON.stringify(wayH)})`, '__idle()')); seen.push(await H.page.evaluate(() => [Campaign.place, Net.connected, Partner.here, !!Partner.net, Partner.net && Partner.net.pl === Campaign.stamp])); }
  steps.hostSawGuest = seen.filter((v) => v[2]).length + ' of ' + seen.length; const flip = seen.findIndex((v) => v[0] !== 'approach'); if (flip >= 0) steps.hostWentAlone = JSON.stringify(seen.slice(Math.max(0, flip - 3), flip + 1));
  steps.hostAloneStays = (await Promise.all(P.map((h) => h.page.evaluate(() => Campaign.place)))).every((p) => p === 'approach');
  steps.hostPastLandmark = await H.page.evaluate(() => !!TownArt.seamA && Campaign.along(TownArt.seamA, Player.x, Player.z) >= Campaign.along(TownArt.seamA, ...TownArt.seamA.landmark) - 0.2);
  // the guest walks in after: both through, carried
  const wayG = await G.page.evaluate(() => [[TownArt.seamA.path[0][0], -248], ...TownArt.seamA.path.slice(1, 4)]);
  const before = await Promise.all(P.map((h) => h.page.evaluate(() => [Player.x, Player.z])));
  let hopAt = -1, fadeMax = 0;
  for (let i = 0; i < 400; i++) { acc(await both('__idle()', `__walk(${JSON.stringify(wayG)})`)); const st = await Promise.all(P.map((h) => h.page.evaluate(() => [Campaign.place, __fade()])));
    fadeMax = Math.max(fadeMax, st[0][1], st[1][1]); if (st.every((s) => s[0] === 'club')) { hopAt = ms[0].length - 1; break; } }
  steps.bothThrough = hopAt >= 0;
  const after = await Promise.all(P.map((h) => h.page.evaluate(() => ({ at: [Player.x, Player.z], sh: Campaign.lastSeam, partner: Partner.here, pAt: [Partner.x, Partner.z], clock: Campaign.clock }))));
  // (each where it stood in the street's copy, by the offset: inside the vestibule, z −264.5 to −249.5 there)
  steps.carried = after.every((a) => a.sh && a.at[1] - a.sh.dz > -264.6 && a.at[1] - a.sh.dz < -249.4);
  steps.noFade = fadeMax < 0.02;
  acc(await both('__idle()', '__idle()', 20));
  steps.seeEachOther = (await Promise.all(P.map((h) => h.page.evaluate(() => Partner.here && Math.hypot(Partner.x - Player.x, Partner.z - Player.z) < 12)))).every(Boolean);
  if (!noshots) { await H.page.screenshot({ path: 'dev/shots/seamcoop_host.png' }); await G.page.screenshot({ path: 'dev/shots/seamcoop_guest.png' }); }
  const sum = (a) => { const s = a.slice().sort((x, y) => x - y); return { worst: +s[s.length - 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), nearHop: hopAt >= 0 ? a.slice(Math.max(0, hopAt - 4), hopAt + 4).map((v) => +v.toFixed(1)) : [] }; };
  steps.hopSplit = await Promise.all(P.map((h) => h.page.evaluate(() => (window.__hop || []).filter((w) => w.place === 'club'))));
  const errors = await Promise.all(P.map((h) => h.page.evaluate(() => __errs.slice(0, 5))));
  console.log(JSON.stringify({ ...steps, host: sum(ms[0]), guest: sum(ms[1]), after, fadeMax, errors }));
  if (Object.entries(steps).some(([k, v]) => v === false) || errors.some((e) => e && e.length)) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 3).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); }
