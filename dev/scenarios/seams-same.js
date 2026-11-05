// TownLook.seams (one hashed pass) against hide's own neighbour walk, every node of every place: the same bits, and the time each takes
// (docs/SEAMLESS.md, stage 0, 2026-11-04)
//   node dev/tools/run.mjs dev/scenarios/seams-same.js --size 640x360
await import('/dev/drive.js');
const out = {}; let bad = 0;
for (const d of TOMBAUGH) { World.load('arena'); let t0 = performance.now(); World.load(d); const build = performance.now() - t0, N = TownStructure.nodes;
  t0 = performance.now(); const S = TownLook.seams(N); const fast = performance.now() - t0;
  t0 = performance.now(); let diff = 0; for (const n of N) if (TownLook.hide(n) !== TownLook.hide(n, S)) diff++; const walk = performance.now() - t0;
  bad += diff; out[d.id] = { nodes: N.length, build: +build.toFixed(0), seams: +fast.toFixed(1), walkAndCompare: +walk.toFixed(0), diff }; }
return { same: bad === 0, out };
