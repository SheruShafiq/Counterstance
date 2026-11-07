// Cast.warm (the seamless lane, 2026-11-05): a look built ahead for the next place is a cache hit when that place's figure asks for it, and
// the same body. node dev/tools/run.mjs dev/scenarios/cast-warm.js
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.2);
const out = [], m0 = Game.mode, p0 = Campaign.place, sd = CAST_CROWD[5];
const t0 = performance.now(), w1 = Cast.warm('townsfolk', { seed: sd, trade: 'dock' }, 'port'), ms = performance.now() - t0, w2 = Cast.warm('townsfolk', { seed: sd, trade: 'dock' }, 'port');
Game.mode = 'campaign'; Campaign.place = 'port'; const h0 = CAST_LOOKC.hits, b0 = CAST_LOOKC.built, q = Cast.person('townsfolk', 0, 0, 0, { seed: sd, trade: 'dock' }), hit = CAST_LOOKC.hits - h0, built = CAST_LOOKC.built - b0;
const loc = [Cast.local(3), Cast.local(3, 'port')]; Game.mode = m0; Campaign.place = p0; q.fig.dispose();
const r = Cast.person('townsfolk', 0, 0, 0, { seed: sd, trade: 'dock', district: 'port' }); const story = Cast.warm('noor', {}, 'port');
return { built: w1, again: w2, ms: +ms.toFixed(1), hit, built2: built, verts: q.fig.verts, local: loc, story, errs: __errs.slice(0, 5) };
