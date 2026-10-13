// The pixels of a fixed run (CS-139, 2026-10-12): the fingerprint's twin for the look. A fight with sparks and embers (Vee, then
// Clyde) and the town, each frame's pixels folded into a hash. A change that should look the same (the performance pass: a cache, a
// pool, a worker) must give the same hashes, run for run, on SwiftShader (the GPU's own rounding can differ between runs).
// CAUTION (2026-10-12): the town's frames repeat; the fights' don't always (the same build gave different fight hashes on a loaded Mac,
// the cause not found yet), so run before and after twice, and prove an exact refactor in the page as well.
//   node dev/tools/run.mjs dev/scenarios/pixels.js --swiftshader --size 640x360        → { name: hash }
if (window.__reseed) __reseed(3);
const out = {}, gl = R.renderer.getContext();
const hash = () => { const c = R.renderer.domElement, w = c.width, h = c.height, px = new Uint8Array(w * h * 4); R.render(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let x = 0x811c9dc5; for (let i = 0; i < px.length; i += 3) { x ^= px[i]; x = Math.imul(x, 16777619) >>> 0; } return x.toString(16); };
const frames = (name, n, sec, each) => { for (let k = 0; k < n; k++) { __run(sec, each); out[`${name} ${k}`] = `${hash()} (${FX.list.length} fx)`; } };
Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Player.setHero('vee', true); place(-95, 7, 0); __run(0.3); const P = Player;
for (const [type, dx, dz] of [['ronin', -2, -4], ['brute', 1, -5], ['caster', 3, -8]]) { const e = Enemies.spawn(type, P.x + dx, P.z + dz, {}); e.hp = e.maxHp = 9999; }
window.__auto = true; Cam.yaw = Math.PI;
frames('vee fight', 6, 0.5, (i) => { if (i % 13 === 0) tap('Mouse0'); });
Player.setHero('clyde', true); frames('clyde fight', 3, 0.5, (i) => { if (i % 10 === 0) tap('Mouse0'); });
window.__auto = false;
if (ARGS.town !== 0 && typeof Campaign !== 'undefined') { Campaign.start(null, 'approach'); frames('town', 2, 0.5); }
return out;
