// The Long Streets' movement line (CS-029, FB-1172, FB-1193; HQ 2026-11-01: "the whole point of long streets is to have a good long
// exploration of movement abilities"): the street from the play camera at its stretches, and its frame (the render call's CPU back to back,
// its draws and triangles) at each; --arg tag=before|after names the shots dev/shots/streets_<tag>_<z>.png
//   node dev/tools/run.mjs dev/scenarios/streets-line.js --size 1280x720 --arg tag=before
await import('/dev/drive.js');
const P = Player, tag = ARGS.tag || 'now', info = R.renderer.info, out = {};
Settings.set('hero', ARGS.hero || 'vee'); P.setHero(ARGS.hero || 'vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const L = TOMBAUGH.find((t) => t.id === 'approach'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'approach', stage: 0, clock: L.clock || 86400 }); __run(1); Game.banner = null;
const med = (c) => { c.sort((a, b) => a - b); return +c[c.length >> 1].toFixed(3); };
const cpu = () => { const c = []; for (let i = 0; i < 120; i++) { const t = performance.now(); R.render(); c.push(performance.now() - t); } R.renderer.getContext().finish(); return med(c); };
const calls = () => { info.autoReset = false; info.reset(); R.render(); const r = [info.render.calls, info.render.triangles]; info.autoReset = true; return r; };
// --arg pieces=1: each piece of the line from play distance, 9 m short of it at street level, walking on (the line's z, town.js moveLine)
const zs = ARGS.pieces ? [239, 224, 205, 187, 159, 123, 113, -99, -108, -132, -149, -167, -185, -206, -219] : [236, 175, 120, 0, -130, -200];
for (const z of zs) {
  P.x = ARGS.pieces ? 2 : 0; P.z = z; P.y = World.groundAt(P.x, z, 1.5); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.08; __run(0.8); Game.banner = null;
  cpu(); out[z] = { cpu: cpu(), calls: calls() }; if (!ARGS.time) await __shot(`streets_${tag}_${z}`);
}
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
