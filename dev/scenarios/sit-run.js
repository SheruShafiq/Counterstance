// Chapter 5, 00:16: "After so long, the fight finally ends, and they drop, so exhausted, so tired." From the end's save, up to the kerb
// seats: the sit, the ripple talk (by the hold), his laugh at the maths line, quiet against her, then the card (or Chapter 6's handoff).
//   node dev/tools/run.mjs dev/scenarios/sit-run.js --size 1280x720 [--arg hero=clyde] → dev/shots/sit_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = {};
Settings.set('hero', hero); P.setHero(hero, true); PG.invulnerable = true;
const shot = async (n) => { await __shot(`sit_${hero}_${n}`); out.push(n); };
Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH5.END, explore: false, serial: 0 }); __run(3); const S = Road.scene, F = S.f, q = TownArt.LINE.seats;
P.x = (q[0][0] + q[1][0]) / 2; P.z = q[0][1] + 4; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(0.5); await shot('walkup');
P.z = q[0][1] + 1.4; __run(0.3); info.ph = F.ph; __run(1.2); await shot('sat');
// the talk by the hold: a frame on her first line, on the maths line (his laugh), on her last
const lines = []; for (let i = 0; i < 60 * 40 && F.ph === 'sit'; i++) { const d = Dialogue.cur, t = d && d.lines[d.i].text; if (t && lines[lines.length - 1] !== t) { lines.push(t); if (d.i === 0 || d.i === 4 || d.i === 5) { __run(0.4); await shot('line' + d.i); } } hold('KeyF', true); __run(1 / 60); } hold('KeyF', false);
info.lines = lines; __run(1.5); await shot('quiet1'); __run(3); await shot('quiet2'); for (let i = 0; i < 600 && F.ph === 'quiet'; i++) __run(1 / 60); __run(0.6); info.end = F.ph; await shot('end');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
