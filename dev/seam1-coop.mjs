// Seam 1 in co-op (the seamless lane, 2026-11-08; QA's two-browser first hour: the arrival at Chapel Square 410-484 ms on the host, 101-114
// on the guest, nothing built): two browsers on the GPU over a real local link, the montage jumped to the wedding on both (the host's 'go'),
// both walked out by its autopilot, the host's clock handing over; every frame of both timed (gl.finish), the ones over 50 ms around the
// hand-over split by what spent them.   node dev/seam1-coop.mjs
import { open } from './headless.mjs';
const H = await open({ gpu: true, w: 1280, h: 720 }), G = await open({ gpu: true, w: 1280, h: 720 }), P = [H, G];
try {
  for (const h of P) await h.page.evaluate(async () => { await import('/dev/drive.js'); Net.ICE = []; Net.QUIET_T = 120; Settings.set('perfHud', false); Settings.set('storyPrologue', true); window.__descent = true; window.__nosong = true;
    const r = R.renderer, gl = r.getContext(), T = {}, wrap = (o, k, tag) => { if (!o || typeof o[k] !== 'function') return; const g = o[k]; o[k] = function () { const a = performance.now(); try { return g.apply(this, arguments); } finally { T[tag] = (T[tag] || 0) + performance.now() - a; } }; };
    for (const [o, ks, p] of [[Prologue, ['finish', 'leave', 'net', 'tick'], 'Prologue.'], [Campaign, ['start', 'enter', 'tick', 'use'], 'Campaign.'], [Game, ['begin', 'tick', 'draw'], 'Game.'], [World, ['load'], 'World.'], [Net, ['onData', 'tick', 'sendMode', 'send'], 'Net.'], [TownArt, ['finish'], 'TownArt.'], [typeof NightWalk !== 'undefined' ? NightWalk : null, ['tick'], 'NightWalk.'], [typeof Partner !== 'undefined' ? Partner : null, ['render', 'onState'], 'Partner.'], [TownFolk, ['tick', 'build'], 'TownFolk.'], [CastFigure.prototype, ['build0'], 'build0.'], [Player, ['setHero', 'render', 'update'], 'Player.'], [Streamer, ['frame', 'slice', 'arrive'], 'Streamer.']]) for (const k of ks) wrap(o, k, p + k);
    wrap(r, 'render', 'draw3'); for (const k of ['buildSkin', 'kidFigure']) wrap(window, k, k);
    window.__f = () => { for (const q in T) delete T[q]; const i = r.info, p0 = i.programs.length, g0 = i.memory.geometries, b0 = CAST_LOOKC.built, pl0 = Game.mode + '/' + Campaign.place, a = performance.now(); __run(1 / 60); gl.finish(); const ms = performance.now() - a;
      const w = { ms: +ms.toFixed(1), at: Game.mode + '/' + Campaign.place, from: pl0, progs: i.programs.length - p0, geos: i.memory.geometries - g0, looks: CAST_LOOKC.built - b0 }; if (ms > 50) for (const q in T) if (T[q] > 1) w[q] = +T[q].toFixed(1); return w; }; });
  const offer = await H.page.evaluate(() => Net.host()), answer = await G.page.evaluate((c) => Net.join(c), offer); await H.page.evaluate((c) => Net.accept(c), answer);
  await Promise.all(P.map((h) => h.page.waitForFunction(() => Net.connected)));
  const step = async (n = 1) => { const fr = [[], []]; for (let i = 0; i < n; i++) { fr[0].push(await H.page.evaluate(() => __f())); fr[1].push(await G.page.evaluate(() => __f())); } return fr; };
  await H.page.evaluate(() => { Campaign.start(); }); await step(5);
  for (let g = 0; g < 400 && !(await H.page.evaluate(() => Prologue.M && Prologue.M.f.dv && Prologue.M.f.dv.ready && Prologue.M.t > Descent.T + 4.8)); g++) await step(4);
  await H.page.evaluate(() => tap('Space')); await G.page.evaluate(() => tap('Space')); await step(20);
  for (let g = 0; g < 200 && (await H.page.evaluate(() => Prologue.M && Prologue.M.def.id)) !== 'birth'; g++) await step(2);
  // the host jumps both to the wedding (its next(): the 'go' the guest follows)
  await H.page.evaluate(() => { const i = MEMORIES.findIndex((m) => m.id === 'wedding'); Net.send('ev', { t: 'pro', k: 'go', i, h: Prologue.hero }); Prologue.go(i); }); await step(5);
  const ids = await Promise.all(P.map((h) => h.page.evaluate(() => [Prologue.M && Prologue.M.def.id, Prologue.hero])));
  const log = [[], []]; let n = 0, done = 0;
  while (n++ < 60 * 75) { const fr = await step(1); for (const k of [0, 1]) log[k].push(fr[k][0]); const m = await Promise.all(P.map((h) => h.page.evaluate(() => Game.mode))); if (m.every((x) => x === 'campaign')) { if (++done > 90) break; } }
  const hop = (a) => { const i = a.findIndex((w) => w.at.startsWith('campaign')); return i < 0 ? { at: -1 } : { at: i, frames: a.slice(Math.max(0, i - 2), i + 6), over50: a.slice(i - 30).filter((w) => w.ms > 50).length }; };
  const where = await Promise.all(P.map((h) => h.page.evaluate(() => ({ you: [+Player.x.toFixed(2), +Player.z.toFixed(2)], partner: Partner.here ? [+Partner.x.toFixed(2), +Partner.z.toFixed(2)] : null, clock: Campaign.clock, errs: __errs.slice(0, 3) }))));
  // (each at the doors: the host on its spot, the guest beside it where its own walk ended, never at the square's start: it was, 2026-11-08)
  const ok = where[0].you && Math.hypot(where[0].you[0] + 19.5, where[0].you[1] - 44.5) < 0.6 && where[1].you && Math.hypot(where[1].you[0] - where[0].you[0], where[1].you[1] - where[0].you[1]) < 2 && !where.some((w) => w.errs.length);
  console.log(JSON.stringify({ ok, ids, host: hop(log[0]), guest: hop(log[1]), where })); if (!ok) process.exitCode = 1;
} catch (e) { console.error(String(e && e.stack || e).split('\n').slice(0, 3).join('\n')); process.exitCode = 1; }
finally { for (const h of P) await h.close(); }
