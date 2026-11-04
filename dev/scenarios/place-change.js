// What a place change costs today (docs/SEAMLESS.md, 2026-11-04: the user, "Iam not a fan of fading in and out of places, it should all be one
// connected seemless experience"): the story's route hop by hop, each Campaign.start timed on the main thread (the old place cleared, the new
// one built, the scene's entry), then the first frames after it (game tick + render, gl.finish so the GPU's share counts), and the shader
// programs it compiled. Twice: cold (no launch burn: the harness never burns) and warm (the same hop again, programs cached).
//   node dev/tools/run.mjs dev/scenarios/place-change.js --size 1280x720 [--arg frames=6]
await import('/dev/drive.js');
const P = Player; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const gl = R.renderer.getContext(), progs = () => (R.renderer.info.programs || []).length, F = +(ARGS.frames || 6);
// the story's order (campaign.js, story.js, day2.js, roof.js, cycle.js, chapter4-7.js): [place, clock]
const ROUTE = [['chapel', 86220], ['approach', 86400], ['club', 87360], ['podrow', 88000], ['home', 108120], ['yard', 110400], ['home', 120600], ['approach', 130620], ['ring', 151200], ['home', 160800], ['roof', 173820], ['approach', 175920], ['chapel', 176160], ['ring', 176280], ['works', 178800], ['strip', 183600], ['strip', 192600], ['port', 210600], ['line', 226800], ['chapel', 262680]];
let tLoad = 0, tClear = 0, tBuild = 0;
const wl = World.load; World.load = function () { const t0 = performance.now(); try { return wl.apply(this, arguments); } finally { tLoad += performance.now() - t0; } };
const tc = TownArt.clear; TownArt.clear = function () { const t0 = performance.now(); try { return tc.apply(this, arguments); } finally { tClear += performance.now() - t0; } };
const tb = TownArt.build; TownArt.build = function () { const t0 = performance.now(); try { return tb.apply(this, arguments); } finally { tBuild += performance.now() - t0; } };
const hop = (id, clock) => {
  tLoad = tClear = tBuild = 0; const p0 = progs(); gl.finish(); const t0 = performance.now();
  Campaign.start({ v: 1, place: id, stage: 5, clock, explore: false, serial: Campaign.serial, got: Campaign.got, oath: Campaign.oath });
  gl.finish(); const start = performance.now() - t0, frames = [];
  for (let i = 0; i < F; i++) { const t1 = performance.now(); __run(1 / 60); gl.finish(); frames.push(+(performance.now() - t1).toFixed(1)); }
  return { id, start: +start.toFixed(1), load: +tLoad.toFixed(1), clear: +tClear.toFixed(1), build: +tBuild.toFixed(1), frames, programs: progs() - p0, nodes: TownStructure.nodes.length, boxes: World.boxes.length, place: Campaign.place };
};
// a quiet frame for reference: the median of 60 in the last place
const steady = () => { const a = []; for (let i = 0; i < 60; i++) { const t1 = performance.now(); __run(1 / 60); gl.finish(); a.push(performance.now() - t1); } a.sort((x, y) => x - y); return +a[30].toFixed(2); };
const cold = [], warm = [];
for (const [id, c] of ROUTE) { cold.push(hop(id, c)); __run(0.5); }
const quiet = steady();
for (const [id, c] of ROUTE) { warm.push(hop(id, c)); __run(0.5); }
return { quiet, cold, warm, errs: __errs.slice(0, 5) };
