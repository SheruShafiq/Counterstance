// FX audit (slug 'fx'): capture a real parry, a synthetic heavy parry isolated on black, and a Counter, as strips of
// frames from fixed cameras, with per-frame telemetry and image metrics computed on the WebGL canvas (lossless PNG).
// Run: node <chrome shim> dev/tools/run.mjs <this file>
const OUT = 'fx_';
const post = (name, c) => fetch('/shot?name=' + OUT + name + '.png', { method: 'POST', body: c.toDataURL('image/png') });
const grab = (w, h) => { const gl = document.getElementById('gl'); const c = document.createElement('canvas'); c.width = w || gl.width; c.height = h || gl.height; c.getContext('2d').drawImage(gl, 0, 0, c.width, c.height); return c; };
// image metrics on 8-bit sRGB output (what the OLED panel receives)
function metrics(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, N = c.width * c.height;
  let sumL = 0, black0 = 0, nb = 0, dark = 0, lit = 0, bright = 0, clip = 0, brightN = 0, white = 0, amber = 0, red = 0, teal = 0, violet = 0, other = 0, darkN = 0; const tint = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], L = 0.2126 * r + 0.7152 * g + 0.0722 * b, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    sumL += L; if (mx === 0) black0++; if (mx <= 8) nb++;
    if (L < 24) { dark++; darkN++; tint[0] += r; tint[1] += g; tint[2] += b; }
    if (L >= 64) lit++; if (L >= 180) bright++; if (mx >= 250) clip++;
    if (L >= 128) { brightN++; const s = (mx - mn) / mx; if (s < 0.2) white++; else { let h; const k = mx - mn; if (mx === r) h = 60 * (((g - b) / k) % 6); else if (mx === g) h = 60 * ((b - r) / k + 2); else h = 60 * ((r - g) / k + 4); if (h < 0) h += 360;
      if (h < 12 || h >= 330) red++; else if (h < 60) amber++; else if (h >= 150 && h < 220) teal++; else if (h >= 250 && h < 330) violet++; else other++; } }
  }
  const p = (x) => +(100 * x / N).toFixed(2), q = (x) => brightN ? +(100 * x / brightN).toFixed(0) : 0;
  return { meanL: +(sumL / N).toFixed(1), black0: p(black0), nearBlack: p(nb), dark: p(dark), litPx: p(lit), bright: p(bright), clipped: p(clip), darkTint: darkN ? tint.map((v) => +(v / darkN).toFixed(1)) : null, brightHue: { white: q(white), amber: q(amber), red: q(red), teal: q(teal), violet: q(violet), other: q(other) } };
}
const tel = () => ({ lit: +FX.lit.toFixed(2), flashI: +LightRig.flashI.toFixed(2), stop: +Time.hitstop.toFixed(3), imp: FX.impact ? FX.impact.mode : 0, flash: +FX.flash.toFixed(2), add: FX.add_.n, norm: FX.norm_.n, parts: FX.list.length, calls: Perf.calls, tris: Perf.tris });
// a contact sheet of crops; label each cell
function sheet(cells, cols, cw, ch) { const rows = Math.ceil(cells.length / cols), s = document.createElement('canvas'); s.width = cols * cw; s.height = rows * ch; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
  cells.forEach(([c, label], i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; g.drawImage(c, x, y, cw, ch); g.fillStyle = '#0f0'; g.font = '13px monospace'; g.fillText(label, x + 4, y + 14); g.strokeStyle = '#333'; g.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1); }); return s; }
const crop = (src, cx, cy, size, out = 256) => { const c = document.createElement('canvas'); c.width = c.height = out; c.getContext('2d').drawImage(src, cx - size / 2, cy - size / 2, size, size, 0, 0, out, out); return c; };
function longExposure(frames) { const s = document.createElement('canvas'); s.width = frames[0].width; s.height = frames[0].height; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); g.globalCompositeOperation = 'lighten'; for (const f of frames) g.drawImage(f, 0, 0); return s; }
const step = () => __run(1 / 60);
Settings.v.perfHud = true; // Perf.calls / tris summed over every pass
const out = {};
const dfx = Deflect.fx.bind(Deflect); let parried = null;
Deflect.fx = function (s, cls) { parried = { cls, x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2), frame: window.__fxFrame }; return dfx(s, cls); };

// ── 1. a real parry in the Arcade rooftop, fixed side camera, every frame at 60 fps ──────────────────────────────
async function realParry(tag, camFn) {
  __reseed(5); parried = null;
  const e = __stageSingle(); camFn && camFn(e); __run(0.05);
  const ring = [], frames = [], rows = []; let f = 0, after = -1;
  for (let i = 0; i < 6 * 60; i++) {
    window.__fxFrame = i; step();
    const full = grab(), m = metrics(full), t = tel();
    const row = { i, ...t, ...m };
    if (!parried) { ring.push([full, row]); if (ring.length > 4) ring.shift(); continue; }
    if (after < 0) { after = 0; for (const [c, r] of ring) { frames.push(c); rows.push(r); } }
    frames.push(full); rows.push(row); if (++after >= 44) break;
  }
  if (!parried) return { tag, error: 'no parry happened' };
  const c = R.toScreen(parried.x, parried.y, parried.z); // where the contact landed on screen (camera at capture end; fixed cams only)
  out[tag + '_contactPx'] = c.map((v) => Math.round(v));
  const p0 = rows.findIndex((r) => r.i === parried.frame);
  const cells = frames.map((fr, k) => [crop(fr, c[0], c[1], 520, 200), `${k - p0 >= 0 ? '+' : ''}${k - p0} L${rows[k].meanL} lit${rows[k].lit}`]);
  await post(tag + '_strip', sheet(cells.slice(0, 48), 8, 200, 200));
  await post(tag + '_full_contact', frames[p0]); await post(tag + '_full_plus6', frames[Math.min(frames.length - 1, p0 + 6)]); await post(tag + '_full_pre', frames[0]);
  await post(tag + '_longexp', longExposure(frames.slice(p0)));
  // a cheap numeric strip: what an LLM can read without any image
  return { tag, parried, p0, rows: rows.map((r) => ({ d: r.i - parried.frame, lit: r.lit, stop: r.stop, flashI: r.flashI, imp: r.imp, add: r.add, parts: r.parts, calls: r.calls, meanL: r.meanL, nearBlack: r.nearBlack, lit64: r.litPx, bright: r.bright, clipped: r.clipped, hue: r.brightHue })) };
}
out.side = await realParry('parry_side', () => __cam([3.4, 1.6, 2.7], [0, 1.2, 2.7]));
__cam(null);
out.play = await realParry('parry_play', null);

// ── 2. the heavy parry's presentation alone, on black (world and bodies hidden), fixed camera ────────────────────
async function isolated(cls) {
  __reseed(7);
  Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
  Player.x = 0; Player.z = 6; __run(0.3);
  __cam([0, 1.4, 10.5], [0, 1.3, 6]);
  const hidW = R.world.children.map((o) => [o, o.visible]); for (const [o] of hidW) o.visible = false; R.actors.visible = false; const bg = R.bg.clone(); R.bg.set('#000'); const fd = World.fogDensityTarget; World.fogDensity = World.fogDensityTarget = 0;
  __run(0.1); FX.reset();
  const s = { kind: 'melee', weight: cls === 'heavy' ? 'heavy' : cls === 'medium' ? 'medium' : 'light', x: 0, y: 1.3, z: 6, fx: 1.2, fy: 1.5, fz: 5.2 };
  const frames = [], rows = [];
  Deflect.fx(s, cls);
  for (let i = 0; i < 48; i++) { const fr = grab(); frames.push(fr); rows.push({ k: i, ...tel(), ...metrics(fr) }); step(); }
  const c = R.toScreen(0, 1.3, 6);
  await post('iso_' + cls + '_strip', sheet(frames.slice(0, 32).map((fr, k) => [crop(fr, c[0], c[1], 640, 200), `+${k} L${rows[k].meanL} lit${rows[k].lit}`]), 8, 200, 200));
  await post('iso_' + cls + '_longexp', longExposure(frames));
  for (const [o, v] of hidW) o.visible = v; R.actors.visible = true; R.bg.copy(bg); World.fogDensityTarget = fd; __cam(null);
  return rows.filter((r, k) => k < 12 || k % 6 === 0).map((r) => ({ k: r.k, stop: r.stop, lit: r.lit, flash: r.flash, imp: r.imp, add: r.add, parts: r.parts, meanL: r.meanL, lit64: r.litPx, bright: r.bright, clipped: r.clipped, hue: r.brightHue }));
}
out.isoHeavy = await isolated('heavy');
out.isoLight = await isolated('light');

// ── 3. a Counter (the Release) with five swordsmen, the game's own (composed) camera, every 3rd frame ────────────
{
  __reseed(9); Game.start(1); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
  place(0, 6, Math.PI);
  for (let i = 0; i < 5; i++) { const e = Enemies.spawn('ronin', Math.cos(i * 1.26) * 5, 6 + Math.sin(i * 1.26) * 5, { spawn: 'none' }); e.cooldown = 99; }
  __run(0.5); Combat.debt = Math.ceil(COUNTER_FORMS.release.debt) + 1;
  hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false);
  const frames = [], rows = [];
  for (let i = 0; i < 4 * 60; i++) { step(); if (i % 3 === 0) { const fr = grab(); frames.push(fr); rows.push({ i, form: Game.release ? Game.release.form + ':' + Game.release.phase : '-', ...tel(), ...metrics(fr) }); } if (!Game.release && i > 30) break; }
  await post('counter_strip', sheet(frames.slice(0, 40).map((fr, k) => [fr, `${rows[k].i}f ${rows[k].form}`]), 5, 320, 180));
  await post('counter_longexp', longExposure(frames));
  out.counter = rows.map((r) => ({ i: r.i, form: r.form, lit: r.lit, imp: r.imp, add: r.add, parts: r.parts, calls: r.calls, meanL: r.meanL, nearBlack: r.nearBlack, lit64: r.litPx, bright: r.bright, clipped: r.clipped, hue: r.brightHue }));
}

// ── 4. baselines: what each place looks like with nothing happening ──────────────────────────────────────────────
out.base = {};
{ __reseed(11); Game.start(1); __run(1.5); const f = grab(); out.base.arcade = { ...metrics(f), calls: Perf.calls, tris: Perf.tris }; await post('base_arcade', f); }
{ __reseed(11); Game.startPlayground(9); __run(1.5); const f = grab(); out.base.dojo = { ...metrics(f), calls: Perf.calls, tris: Perf.tris }; await post('base_dojo', f); }
for (const id of ['strip', 'chapel']) { __reseed(11); Campaign.start(null, id); __cam(null); __run(1.5); Game.banner = null; __run(0.05); const f = grab(); out.base['town_' + id] = { ...metrics(f), calls: Perf.calls, tris: Perf.tris, programs: R.renderer.info.programs.length }; await post('base_town_' + id, f); }
{ Settings.v.grade = 0; __run(0.1); out.base.town_chapel_grade0 = metrics(grab()); Settings.v.grade = 0.5; }
await Promise.all(__shots);
return out;
