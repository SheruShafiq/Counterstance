// The first entry into a place, by part (docs/PLAYTHROUGH_2026-10-29.md, "The first-entry hitch"): the build, the programs compiled in the
// first frames, textures and geometries uploaded, the first six frames; --arg burn=1 runs the launch's shader burn (Gfx.burn) first, as players
// have it (the harness skips it: navigator.webdriver).
//   node dev/tools/run.mjs dev/scenarios/first-entry.js --size 852x393 [--arg burn=1]
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
const r = R.renderer, gl = r.getContext(), I = r.info;
const out = { state0: Game.state };
if (ARGS.burn) { Game.state = 'title'; const q = performance.now(); out.burn = await Gfx.burn(); out.burnMs = Math.round(performance.now() - q); }
const entry = (place, stage = 0) => {
  const p0 = (I.programs || []).length, tx0 = I.memory.textures, g0 = I.memory.geometries;
  const a = performance.now(); Campaign.start({ v: 1, place, stage, clock: 88200, explore: false, serial: 0 }); const build = performance.now() - a;
  const p1 = (I.programs || []).length;
  const fr = []; for (let i = 0; i < 6; i++) { const t = performance.now(); __run(1 / 60); gl.finish(); fr.push(+(performance.now() - t).toFixed(1)); }
  return { place, buildMs: +build.toFixed(1), frames: fr, programsInBuild: p1 - p0, programsInFrames: (I.programs || []).length - p1, newPrograms: (I.programs || []).slice(p0).map((p) => p.name || p.cacheKey && p.cacheKey.slice(0, 40)).slice(0, 12), textures: I.memory.textures - tx0, geometries: I.memory.geometries - g0 };
};
out.e = [entry('approach'), entry('podrow'), entry('club'), entry('approach'), entry('podrow'), entry('home', 5)];
return out;
