// The first frame after a streamed hop (docs/SEAMLESS.md stage 1, 2026-11-05): where it goes. The place is built ahead (js/streamer.js),
// the hop taken, then one frame split: the render, the cast's bodies built on first sight (CastFigure#build0), the scene's tick, the rest.
//   node dev/tools/run.mjs dev/scenarios/stream-first.js --size 1280x720 [--arg places=club,port,line,approach] [--arg burn=0]
await import('/dev/drive.js');
if (ARGS.burn !== '0') { Game.state = 'title'; await Gfx.burn(); } // (players run the launch's shader burn: --arg burn=0 for a cold run)
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const gl = R.renderer.getContext(), T = {}, N = {};
const wrap = (o, k, name) => { const f = o[k]; o[k] = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { T[name] = (T[name] || 0) + performance.now() - t; N[name] = (N[name] || 0) + 1; } }; };
wrap(CastFigure.prototype, 'build0', 'build0'); wrap(R.renderer, 'render', 'render'); wrap(Campaign, 'tick', 'campaign'); wrap(TownFolk, 'tick', 'folk'); wrap(Enemies, 'update', 'enemies');
const go = (id, clock) => Campaign.start({ v: 1, place: id, stage: 5, clock, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
const want = (ARGS.places || 'club,port,line,approach').split(','), out = {};
go('chapel', 86220); __run(0.3);
for (const [id, clock] of Streamer.ROUTE) { if (!want.includes(id) || out[id]) continue;
  Streamer.want(TOMBAUGH.find((d) => d.id === id), clock); let f = 0; while (Streamer.job && f++ < 2000) __run(1 / 60);
  for (const k in T) T[k] = N[k] = 0; const p0 = (R.renderer.info.programs || []).length;
  let t = performance.now(); go(id, clock); gl.finish(); const hop = performance.now() - t; const hopT = { ...T };
  for (const k in T) T[k] = N[k] = 0; t = performance.now(); __run(1 / 60); gl.finish(); const first = performance.now() - t;
  out[id] = { took: !Streamer.ready, hop: +hop.toFixed(1), hopParts: Object.fromEntries(Object.entries(hopT).map(([k, v]) => [k, +v.toFixed(1)])), first: +first.toFixed(1), parts: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +v.toFixed(1)])), n: { ...N }, programs: (R.renderer.info.programs || []).length - p0, names: (R.renderer.info.programs || []).slice(p0).map((g) => g.name + ' ' + String(g.cacheKey)) };
  __run(0.3); }
out.depthBurnt = (R.renderer.info.programs || []).filter((g) => g.name === 'MeshDepthMaterial' || String(g.cacheKey).startsWith('depth')).map((g) => String(g.cacheKey));
return { out, errs: __errs.slice(0, 5) };
