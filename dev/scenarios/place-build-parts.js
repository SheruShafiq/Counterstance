// Where a place's build time goes (docs/SEAMLESS.md, 2026-11-04): TownArt.build split into the place's own builder, the exit, the furniture,
// the haze, the townsfolk, the collision index and the rest (tiles, foundations, instancing), each place built warm, three times, the median.
//   node dev/tools/run.mjs dev/scenarios/place-build-parts.js --size 1280x720
await import('/dev/drive.js');
const T = {}, wrap = (o, k, name) => { const f = o[k]; o[k] = function () { const t0 = performance.now(); try { return f.apply(this, arguments); } finally { T[name] = (T[name] || 0) + performance.now() - t0; } }; };
for (const d of TOMBAUGH) { for (const k of [d.id, d.id + 'Night']) if (typeof TownArt[k] === 'function') wrap(TownArt, k, 'own'); }
wrap(TownArt, 'exitGate', 'exit'); wrap(TownArt, 'furnish', 'furnish'); wrap(TownArt, 'skyline', 'skyline'); wrap(TownHaze, 'build', 'haze'); wrap(TownFolk, 'build', 'folk'); wrap(World, 'index', 'index'); wrap(TownArt, 'signAtlas', 'signs'); wrap(TownStructure, 'add', 'add'); wrap(TownArt, 'build', 'build');
const out = {};
for (const d of TOMBAUGH) { const runs = [];
  for (let k = 0; k < 3; k++) { World.load('arena'); for (const n in T) T[n] = 0; World.load(d); runs.push({ ...T }); }
  runs.sort((a, b) => a.build - b.build); const r = runs[1], o = {}; for (const n in r) o[n] = +r[n].toFixed(1); o.rest = +(r.build - (r.own || 0) - (r.exit || 0) - (r.furnish || 0) - (r.skyline || 0) - (r.haze || 0) - (r.folk || 0) - (r.signs || 0)).toFixed(1); o.nodes = TownStructure.nodes.length; out[d.id] = o; }
return out;
