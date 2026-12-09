// FX audit (slug 'fx'), experiment B2: what makes the "lights out" frame grey? Re-render one held parry frame with the bloom,
// the flash light and the blackout's bloom boost switched off one at a time, and measure each. Then: the colour impact frame's
// real output colour vs the authored one; then what each post pass costs on this GPU (forced sync with readPixels).
const OUT = 'fx_';
const post = (name, c) => fetch('/shot?name=' + OUT + name + '.png', { method: 'POST', body: c.toDataURL('image/png') });
const grab = () => { const gl = document.getElementById('gl'); const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return c; };
function metrics(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, N = c.width * c.height; let sumL = 0, nb = 0, lit = 0, bright = 0, clip = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], L = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b); sumL += L; if (mx <= 8) nb++; if (L >= 64) lit++; if (L >= 180) bright++; if (mx >= 250) clip++; }
  const p = (x) => +(100 * x / N).toFixed(2); return { meanL: +(sumL / N).toFixed(1), nearBlack: p(nb), litPx: p(lit), bright: p(bright), clipped: p(clip) };
}
const out = {};
const dfx = Deflect.fx.bind(Deflect); let parried = null;
Deflect.fx = function (s, cls) { parried = { cls }; return dfx(s, cls); };
// ── 1. attribution on the held contact frame ──
__cam(null); __reseed(5); __stageSingle(); __run(0.05);
for (let i = 0; i < 360 && !parried; i++) __run(1 / 60);
__run(2 / 60); // +2: still inside the freeze, the lights out at its floor
out.parried = parried; out.state = { lit: FX.lit, flashI: LightRig.flashI, bloomStrength: R.bloom.strength, bloomThreshold: R.bloom.threshold, bloomRadius: R.bloom.radius, add: FX.add_.n };
const B = R.bloom, FL = R.flashLight; const variants = {};
const pin = (o, k, v) => Object.defineProperty(o, k, { configurable: true, get: () => v, set: () => {} });
const unpin = (o, k, v) => { delete o[k]; o[k] = v; };
const shot = (name) => { R.render(); const c = grab(); variants[name] = metrics(c); return c; };
const cells = [];
cells.push(['as shipped', shot('asShipped')]);
pin(B, 'enabled', false); cells.push(['bloom off', shot('bloomOff')]); unpin(B, 'enabled', true);
pin(FL, 'intensity', 0); const fi = inkMats.map((m) => m.uniforms.uFlashI.value); cells.push(['flash light off (world)', shot('flashLightOff')]); unpin(FL, 'intensity', 0);
pin(B, 'strength', 0.7); pin(B, 'threshold', 0.86); cells.push(['bloom without the blackout boost', shot('noBloomBoost')]); unpin(B, 'strength', 0.7); unpin(B, 'threshold', 0.86);
pin(B, 'strength', 0.35); pin(B, 'threshold', 0.95); pin(B, 'radius', 0.15); cells.push(['tight bloom (0.35, thr 0.95, radius 0.15)', shot('tightBloom')]); unpin(B, 'strength', 0.7); unpin(B, 'threshold', 0.86); unpin(B, 'radius', 0.5);
pin(B, 'enabled', false); pin(FL, 'intensity', 0); cells.push(['bloom off + flash light off', shot('bothOff')]); unpin(B, 'enabled', true); unpin(FL, 'intensity', 0);
{ const s = document.createElement('canvas'); s.width = 1280; s.height = 1080; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 1080);
  cells.forEach(([label, c], i) => { const x = (i % 2) * 640, y = Math.floor(i / 2) * 360; g.drawImage(c, x, y, 640, 360); g.fillStyle = '#0f0'; g.font = '16px monospace'; g.fillText(label + ' · L' + variants[Object.keys(variants)[i]].meanL + ' · lit ' + variants[Object.keys(variants)[i]].litPx + '%', x + 6, y + 18); });
  await post('attrib_sheet', s); }
out.variants = variants;

// ── 2. the colour impact frame: authored colour vs what reaches the screen ──
{
  Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  place(0, 6, Math.PI); __run(0.3);
  const res = {};
  for (const col of ['#ff2440', '#bfe9ff', COL.gold]) {
    FX.impact = null; FX.impactQ.length = 0; FX.lastColorFrame = -9; FX.impactFrame(0, 1.3, 6, { dur: 5, mode: 'color', color: col }); __run(1 / 60);
    const c = grab(), g = c.getContext('2d'); const samples = [[60, 60], [1220, 60], [60, 660], [1220, 660], [200, 360]].map(([x, y]) => [...g.getImageData(x, y, 1, 1).data.slice(0, 3)]);
    // the most common colour on screen (the "world one flat colour" part)
    const d = g.getImageData(0, 0, c.width, c.height).data, hist = new Map(); for (let i = 0; i < d.length; i += 64) { const k = (d[i] >> 3) + ',' + (d[i + 1] >> 3) + ',' + (d[i + 2] >> 3); hist.set(k, (hist.get(k) || 0) + 1); }
    const top = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => ({ rgb: k.split(',').map((v) => +v * 8 + 4), share: +(100 * n / (d.length / 64)).toFixed(1) }));
    res[col] = { samples, top };
  }
  FX.impact = null; FX.impactQ.length = 0; out.colourFrame = res;
}

// ── 3. what the frame costs, by pass (wall time with a forced GPU sync; 1280x720, real GPU) ──
const gl = R.renderer.getContext(); const px = new Uint8Array(4);
const time = (n = 40) => { R.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) { R.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - t0) / n).toFixed(2); };
out.timerExt = !!gl.getExtension('EXT_disjoint_timer_query_webgl2');
const cost = {};
const passes = (tag) => {
  cost[tag + '_full'] = time();
  pin(B, 'enabled', false); cost[tag + '_noBloom'] = time(); unpin(B, 'enabled', true);
  const P = R.post; P.enabled = false; pin(B, 'enabled', false); cost[tag + '_sceneOnly'] = time(); unpin(B, 'enabled', true); P.enabled = true;
  FX.shaftA = 1; FX.shaft = { x: Player.x, y: Player.y + 1.3, z: Player.z - 2, color: '#fff2dc' }; pin(FX, 'shaftA', 1); cost[tag + '_shafts'] = time(); unpin(FX, 'shaftA', 0);
  pin(FX, 'blur', 1); cost[tag + '_zoomBlur'] = time(); unpin(FX, 'blur', 0);
  cost[tag + '_calls'] = Perf.calls; cost[tag + '_tris'] = Perf.tris;
};
Settings.v.perfHud = true;
__reseed(3); Game.start(1); __run(1); __cam(null); __run(0.2); passes('arcade');
__reseed(3); Campaign.start(null, 'strip'); __run(1); Game.banner = null; __run(0.1); passes('townStrip');
out.programs = R.renderer.info.programs.length;
out.cost = cost;
return out;
