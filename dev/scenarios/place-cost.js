// A place's frame at the phone's size with its scene running (CS-139's relative numbers; the playthrough's "Pod Row's frame", 2026-10-29):
// walking its first 10 s, each frame timed to the GPU's finish (a pixel read), in turns place by place.
//   node dev/tools/run.mjs dev/scenarios/place-cost.js --size 852x393 [--arg places=podrow,approach] [--arg cull=0]
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('touchMode', 1); Touch.apply(); Touch.on = true; R.resize(); HUD.resize(); Settings.set('hero', ARGS.hero || 'vee'); Player.setHero(ARGS.hero || 'vee', true);
if (String(ARGS.cull) === '0') Kid.cull = false;
const gl = R.renderer.getContext(), px = new Uint8Array(4), SAVES = { podrow: { place: 'podrow', stage: 0, clock: 88200 }, approach: { place: 'approach', stage: 0, clock: 86300 }, ring: { place: 'ring', stage: 5, clock: 151200 } };
const run = (k) => { Campaign.start({ v: 1, explore: false, serial: 0, ...SAVES[k] }); __run(1); hold('KeyW', true); const d = []; for (let i = 0; i < 540; i++) { const t0 = performance.now(); __run(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(performance.now() - t0); } hold('KeyW', false); d.sort((a, b) => a - b); return +d[d.length >> 1].toFixed(2); };
const places = (ARGS.places || 'podrow,approach').split(','), out = {}; for (const p of places) out[p] = [];
for (let r = 0; r < 3; r++) for (const p of places) out[p].push(run(p));
return { out, cull: Kid.cull, errs: __errs.slice(0, 3) };
