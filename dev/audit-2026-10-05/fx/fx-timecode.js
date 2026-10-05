// FX audit (slug 'fx'): a better capture for an LLM. One image per effect: the effect alone on black (world, bodies, rain and
// ambient embers hidden), every frame of 0.8 s max-composited, each frame tinted by WHEN it happened (white = the contact,
// then yellow, orange, red, violet = 0.8 s later), with a 1 m scale bar at the contact and a legend. Plus the plain long exposure.
const W = 960, H = 540;
const post = (name, c) => fetch('/shot?name=fx_' + name + '.png', { method: 'POST', body: c.toDataURL('image/png') });
const grab = () => { const gl = document.getElementById('gl'); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(gl, 0, 0, W, H); return c; };
const ramp = (u) => { const st = [[0, [255, 255, 255]], [0.15, [255, 230, 90]], [0.4, [255, 140, 30]], [0.7, [230, 40, 40]], [1, [150, 60, 255]]]; let i = 1; while (i < st.length - 1 && u > st[i][0]) i++; const [a, ca] = st[i - 1], [b, cb] = st[i], k = (u - a) / (b - a); return ca.map((v, j) => Math.round(v + (cb[j] - v) * k)); };
function timecoded(frames) {
  const acc = document.createElement('canvas'); acc.width = W; acc.height = H; const g = acc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const t = tmp.getContext('2d');
  // newest first under 'lighten' would let the late frames win; draw oldest last so the contact's white stays on top where they overlap
  for (let k = frames.length - 1; k >= 0; k--) { t.globalCompositeOperation = 'source-over'; t.drawImage(frames[k], 0, 0); t.globalCompositeOperation = 'saturation'; t.fillStyle = '#808080'; t.fillRect(0, 0, W, H); // greyscale
    t.globalCompositeOperation = 'multiply'; const c = ramp(k / (frames.length - 1)); t.fillStyle = `rgb(${c})`; t.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighten'; g.drawImage(tmp, 0, 0); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 200; i++) { const c = ramp(i / 199); g.fillStyle = `rgb(${c})`; g.fillRect(20 + i, H - 26, 1, 10); }
  g.fillStyle = '#ccc'; g.font = '12px monospace'; g.fillText('0 ms', 20, H - 30); g.fillText(Math.round(frames.length / 60 * 1000) + ' ms', 190, H - 30);
  return acc;
}
function scaleBar(c, x, y, z) { const a = R.toScreen(x, y, z), b = R.toScreen(x + Cam.right(new THREE.Vector3()).x, y, z + Cam.right(new THREE.Vector3()).z), k = W / R.w; const g = c.getContext('2d'); g.strokeStyle = '#4af'; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0] * k, a[1] * k + 80); g.lineTo(b[0] * k, b[1] * k + 80); g.stroke(); g.fillStyle = '#4af'; g.font = '12px monospace'; g.fillText('1 m', a[0] * k, a[1] * k + 96); }
const out = {};
async function iso(cls, tag) {
  __reseed(7); Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
  Player.x = 0; Player.z = 6; __run(0.3); __cam([0, 1.4, 10.5], [0, 1.3, 6]);
  const hid = [...R.world.children, World.rain, R.actors].filter(Boolean).map((o) => [o, o.visible]); for (const [o] of hid) o.visible = false;
  const bg = R.bg.clone(); R.bg.set('#000'); const fd = World.fogDensityTarget; World.fogDensity = World.fogDensityTarget = 0; Settings.v.grade = 0;
  __run(0.1); FX.reset();
  Deflect.fx({ kind: 'melee', weight: cls, x: 0, y: 1.3, z: 6, fx: 1.2, fy: 1.5, fz: 5.2 }, cls);
  const frames = []; let peakAdd = 0;
  for (let i = 0; i < 48; i++) { __run(1 / 60); for (let j = FX.list.length - 1; j >= 0; j--) if (FX.list[j].ember) FX.list.splice(j, 1); peakAdd = Math.max(peakAdd, FX.add_.n); frames.push(grab()); }
  const tc = timecoded(frames.slice(cls === 'heavy' ? 7 : 0)); scaleBar(tc, 0, 1.3, 6); await post('tc_' + tag, tc);
  out[tag] = { peakAdditiveQuads: peakAdd, frames: frames.length };
  for (const [o, v] of hid) o.visible = v; R.bg.copy(bg); World.fogDensityTarget = fd; Settings.v.grade = 0.5; __cam(null);
}
await iso('light', 'light');
await iso('heavy', 'heavy');
return out;
