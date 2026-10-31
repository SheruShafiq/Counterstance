// The playthrough's three looks, after (HQ 2026-10-31, the hook lane's first-hour frames dev/shots/pt_vee_*): the club's bar at 00:16 and
// 00:17 from the bar's spot (08-10: the DJ desk a pink-white slab, the way-out sign over the bar), the club after 00:17 and at the breakout
// from the floor and at the wall (11, 15, 16: black), and an exit's beacon from beside its lintel (37: a white column).
//   node dev/tools/run.mjs dev/scenarios/pt-fixes.js --size 1280x720 → dev/shots/ptfix_<frame>.png
await import('/dev/drive.js');
const P = Player, out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false); PG.invulnerable = true;
const shot = async (n) => { Game.banner = null; await __shot('ptfix_' + n); out.push(n); };
const at = (x, z, yaw, pitch = 0.05) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, 3); P.vx = P.vz = 0; P.yaw = yaw; Cam.yaw = yaw + Math.PI; Cam.pitch = pitch; };
const kill = () => { for (const e of Enemies.list) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; };
// 08-09: at the bar, the clock to 00:17
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1);
at(0, -21, Math.PI); __run(0.6); await shot('08_bar');
Club.midnight(Club.scene); for (let i = 0; i < 90; i++) { at(0, -21, Math.PI); __run(1 / 30); } await shot('09_midnight');
// 11: torn apart, stage 1 on the floor, facing the bar
Campaign.start({ v: 1, place: 'club', stage: 1, clock: 87430, explore: false, serial: 0 }); __run(1); kill(); at(0, -6, Math.PI); __run(0.8); await shot('11_torn');
// 15-16: the breakout, from the floor and at the wall
Campaign.start({ v: 1, place: 'club', stage: 4, clock: 87600, explore: false, serial: 0 }); __run(1.5); kill(); at(0, -6, Math.PI); __run(1); await shot('15_breakout');
at(-0.4, -31.6, Math.PI); __run(1.2); await shot('16_wall'); info.wallOpen = Club.wallOpen();
// 37: an exit's beacon from on its lintel (the ring's)
Campaign.start({ v: 1, place: 'ring', stage: 0, clock: 151200, explore: true, serial: 0 }); __run(1);
const [gx, gz, W] = TownArt.gateAt; P.x = gx - 1.2; P.z = gz + 0.1; P.y = 6; P.vy = 0; __run(1); P.yaw = Math.PI * 0.75; Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.2; __run(0.5); info.beacon = { gx, gz, y: +P.y.toFixed(2) }; await shot('37_beacon');
at(gx, gz + 14, Math.PI); __run(0.6); await shot('37_far');
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
