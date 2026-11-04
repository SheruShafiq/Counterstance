// Look D with each place's own ground (HQ, 2026-11-04): every place from the play camera with Town ground off (D's slate everywhere) and
// on (the place's own: the club's dance floor, the chapel square's stone, the port's terminal, the roof's tar and gravel, the strip's
// asphalt), the same frame, and a lower look at the floor; one parry's blackout on the club's floor (rule 3); the floor band's value.
// Apply lookD.patch then lookD-own.patch, then: node dev/tools/run.mjs handoff/2026-11-04-lookD/lookD-own-sheet.js --size 1280x720
await import('/dev/drive.js');
const P = Player, out = {}; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true; Settings.set('townFloor', 1);
const camF = () => Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const look = (x, z, tx, tz, pitch = 0.06) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 3); P.vx = P.vz = 0; P.yaw = Math.atan2(tx - x, tz - z); Cam.pitch = pitch;
  for (let i = 0; i < 90; i++) { Cam.yaw += wrap(Math.atan2(tx - Cam.pos.x, tz - Cam.pos.z) - camF()) * 0.3; Cam.pitch = pitch; __run(1 / 60); } Game.banner = null; Dialogue.asides.length = 0; __run(0.1); };
const gl = document.getElementById('gl'), W = gl.width, H = gl.height;
const floorV = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(gl, 0, 0); const d = g.getImageData(0, Math.floor(H * 0.72), W, Math.floor(H * 0.25)).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return +(100 * s / (d.length / 4) / 255).toFixed(1); };
const shot = (name) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(gl, 0, 0); window.__shots.push(fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') })); };
const places = ARGS.only ? ARGS.only.split(',') : ['approach', 'club', 'chapel', 'port', 'roof', 'strip'];
for (const id of places) {
  const d = TOMBAUGH.find((t) => t.id === id); if (!d) { out[id] = 'none'; continue; }
  Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock }); __run(0.5);
  for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); __run(1);
  const [sx, sz] = d.start, [ex, ez] = d.exit, k = 7 / Math.hypot(ex - sx, ez - sz), r = out[id] = { ground: TownLook.GROUND[id] ? id : 'slate' };
  for (const g of [false, true]) { Settings.set('townGround', g); look(sx + (ex - sx) * k, sz + (ez - sz) * k, ex, ez); r[g ? 'own' : 'slate'] = floorV(); shot(`lookDown_${id}_${g ? 'own' : 'slate'}`);
    look(sx + (ex - sx) * k, sz + (ez - sz) * k, ex, ez, 0.42); shot(`lookDown_${id}_${g ? 'own' : 'slate'}_low`); }
  if (id === 'club') { Settings.set('townGround', true); look(sx + (ex - sx) * k, sz + (ez - sz) * k, ex, ez); { const x = P.x - 0.6, z = P.z - 1.6; FX.blackout(0.4); FX.shafts(x, P.y + 1.3, z, 1.2, '#fff2dc'); FX.keyLight(x, P.y + 1.3, z, 1.4, '#fff2dc'); }
    for (let i = 0; i < 4; i++) __run(1 / 60); r.parry = floorV(); r.parryLit = +FX.lit.toFixed(3); shot('lookDown_club_parry'); __run(1.2); }
}
Settings.set('townGround', true);
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
