// (1) what keeps a quiet frame from OLED black: bloom, fog, the murk grade, the sky colour, one at a time, in the arcade and the town
// (2) what FX.sync costs per particle (CPU), with string colours vs pre-parsed arrays
const grab = () => { const gl = document.getElementById('gl'); const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return c; };
function m(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, N = c.width * c.height; let s = 0, nb = 0, b0 = 0; const t = [0, 0, 0]; let dn = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], L = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b); s += L; if (mx <= 8) nb++; if (mx === 0) b0++; if (L < 24) { dn++; t[0] += r; t[1] += g; t[2] += b; } }
  return { meanL: +(s / N).toFixed(1), nearBlack: +(100 * nb / N).toFixed(1), trueBlack: +(100 * b0 / N).toFixed(2), darkTint: t.map((v) => +(v / Math.max(1, dn)).toFixed(1)) }; }
const B = R.bloom; const pin = (o, k, v) => Object.defineProperty(o, k, { configurable: true, get: () => v, set: () => {} }); const unpin = (o, k, v) => { delete o[k]; o[k] = v; };
const out = {};
const variants = (tag) => {
  const r = {}; const sh = () => { R.render(); return m(grab()); };
  r.shipped = sh();
  pin(B, 'enabled', false); r.noBloom = sh(); unpin(B, 'enabled', true);
  const fd = World.fogDensity; pin(World, 'fogDensity', 0); r.noFog = sh(); unpin(World, 'fogDensity', fd);
  Settings.v.grade = 0; r.noMurk = sh(); Settings.v.grade = 0.5;
  const bg = R.bg.clone(); R.bg.set('#000'); r.blackSky = sh(); R.bg.copy(bg);
  pin(B, 'enabled', false); pin(World, 'fogDensity', 0); R.bg.set('#000'); Settings.v.grade = 0; r.allOff = sh(); unpin(B, 'enabled', true); unpin(World, 'fogDensity', fd); R.bg.copy(bg); Settings.v.grade = 0.5;
  out[tag] = r;
};
__reseed(3); Game.start(1); __run(1.2); __cam(null); __run(0.2); variants('arcade');
__reseed(3); Campaign.start(null, 'strip'); __run(1.2); Game.banner = null; __run(0.1); variants('townStrip');
// (2) FX.sync per particle
__reseed(3); Game.start(1); __run(0.5);
const bench = (n, stringCol) => { FX.list.length = 0; for (let i = 0; i < n; i++) FX.spark(Player.x, Player.y + 1, Player.z, Math.random() * 4 - 2, Math.random() * 4, Math.random() * 4 - 2, { color: stringCol ? '#ffd27a' : [1, 0.6, 0.2], life: 99 });
  FX.sync(); const t0 = performance.now(); for (let k = 0; k < 50; k++) FX.sync(); return +((performance.now() - t0) / 50).toFixed(3); };
out.sync = { n1000_string: bench(1000, true), n1000_array: bench(1000, false), n5000_string: bench(5000, true), n5000_array: bench(5000, false) };
FX.list.length = 0;
return out;
