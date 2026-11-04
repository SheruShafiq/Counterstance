// The lifted night, live (FB-1216, 2026-11-04; the user: "Whilst I do want a night look, it doesn't mean at all that I want everything to be
// black ... it's terrible" for accessibility): every story place from the play camera with Night lift at 0 (the old all-black night) and
// at 1 (each place's own ground at a readable value, the walls and props a notch above black), the same frame; one heavy parry's
// blackout in each (rule 3). Per frame: the floor band's value (the lower quarter), the middle band's (walls and fronts, y 30-65%), and
// the share of the frame under 3% value (pure black).
//   node dev/tools/run.mjs dev/scenarios/night-lift.js --size 1280x720 [--arg only=club] → dev/shots/lift_<place>_<0|1|parry>.png
await import('/dev/drive.js');
const P = Player, out = {}; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 3); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = 0.06;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; __run(1 / 60); } Game.banner = null; Dialogue.asides.length = 0; __run(0.1); };
const gl = document.getElementById('gl'), W = gl.width, H = gl.height;
const measure = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); const d = g.getImageData(0, 0, W, H).data;
  let fl = 0, nf = 0, mid = 0, nm = 0, blk = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, v = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 2.55;
    if (v < 3) blk++; if (y >= H * 0.72 && y < H * 0.97) { fl += v; nf++; } else if (y >= H * 0.3 && y < H * 0.65) { mid += v; nm++; } }
  return { floor: +(fl / nf).toFixed(1), walls: +(mid / nm).toFixed(1), black: +(100 * blk / (W * H)).toFixed(1) }; };
const shot = (name) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(gl, 0, 0); window.__shots.push(fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') })); };
const places = ARGS.only ? ARGS.only.split(',') : ['approach', 'podrow', 'club', 'roof', 'strip', 'port', 'line', 'chapel'];
for (const id of places) {
  const d = TOMBAUGH.find((t) => t.id === id); if (!d) { out[id] = 'none'; continue; }
  Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock }); __run(0.5);
  for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
  const [sx, sz] = d.start, [ex, ez] = d.exit, k = 7 / Math.hypot(ex - sx, ez - sz), r = out[id] = {};
  for (const f of [0, 1]) { Settings.set('townFloor', f); look(sx + (ex - sx) * k, sz + (ez - sz) * k, ex, ez); r[f ? 'new' : 'now'] = measure(); shot(`lift_${id}_${f}`); }
  { const x = P.x + Math.sin(P.yaw) * 1.4, z = P.z + Math.cos(P.yaw) * 1.4; FX.blackout(0.4); FX.shafts(x, P.y + 1.3, z, 1.2, '#fff2dc'); FX.keyLight(x, P.y + 1.3, z, 1.4, '#fff2dc'); }
  for (let i = 0; i < 4; i++) __run(1 / 60); r.parry = { ...measure(), lit: +FX.lit.toFixed(3) }; shot(`lift_${id}_parry`); __run(1.2);
}
Settings.set('townFloor', 1);
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
