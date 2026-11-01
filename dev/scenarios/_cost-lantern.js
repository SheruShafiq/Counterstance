// The arena's frame under a lantern (CS-029, HQ 2026-11-01): the hero beside the nearest post, so TownShade's pass draws the world again
// from the lantern; the render's CPU (back to back, median) and its draws, with the pass on and off
//   node dev/tools/run.mjs dev/scenarios/_cost-lantern.js --size 1280x720
await import('/dev/drive.js');
const P = Player; Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true; Settings.set('perfHud', false);
const info = R.renderer.info, med = (c) => { c.sort((a, b) => a - b); return +c[c.length >> 1].toFixed(3); };
const cpu = () => { const c = []; for (let i = 0; i < 240; i++) { const t = performance.now(); R.render(); c.push(performance.now() - t); } R.renderer.getContext().finish(); return med(c); };
const calls = () => { info.autoReset = false; info.reset(); R.render(); const r = [info.render.calls, info.render.triangles]; info.autoReset = true; return r; };
Variant.v.arena = 'B'; World.layout = null; Game.start(5); __run(2); Game.banner = null;
const f = World.fades[0]; P.x = f.x + 1.2; P.z = f.z; P.yaw = 0; Cam.yaw = Math.PI; __run(0.5);
const out = {}; for (let k = 0; k < 2; k++) { Settings.set('townShade', 1); cpu(); out.shadeOn = cpu(); out.shadeOnCalls = calls(); out.idx = TownShade.u.i.value; Settings.set('townShade', 0); cpu(); out.shadeOff = cpu(); out.shadeOffCalls = calls(); }
Settings.set('townShade', 1); Variant.v.arena = undefined; return { out, errs: __errs.slice(0, 5) };
