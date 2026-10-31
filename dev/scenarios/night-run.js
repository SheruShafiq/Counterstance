// From a 21:45 save to Noor down, by the player's own actions (HQ's rule, 2026-10-29: a beat passes only reached from the beat before):
// solo as Clyde, keys only: walk to the shop's door, hold BARRICADE THE DOOR, the talk by holds to 00:17, the crack, the roof; then fight:
// his gun aimed by turning the camera onto a target (free aim, the crosshair), the parry on what comes at him; the hang and the clip come on
// Noor's own phases (her pair cut down; worn to 45%). The script keeps him above a quarter health (it plays, it doesn't judge difficulty).
//   node dev/tools/run.mjs dev/scenarios/night-run.js --size 1280x720
// → dev/shots/nightrun_<n>.png
await import('/dev/drive.js');
Settings.set('hero', 'clyde'); Player.setHero('clyde', true);
const out = [], info = { log: [] }, P = Player, log = (s) => info.log.push(`${(Time.real || 0).toFixed(1)} ${Campaign.clockText()} ${s}`);
const shot = async (n) => { await __shot(`nightrun_${n}`); out.push(n); };
const camF = () => { const dx = Cam.look.x - Cam.pos.x, dz = Cam.look.z - Cam.pos.z; return Math.atan2(dx, dz); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aimYaw = (x, z) => { const want = Math.atan2(x - Cam.pos.x, z - Cam.pos.z); Cam.yaw += wrap(want - camF()) * 0.5; };
const aimPitch = (y, dist) => { const cur = Math.atan2(Cam.look.y - Cam.pos.y, Math.hypot(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z)), want = Math.atan2(y - Cam.pos.y, dist); Cam.pitch = (Cam.pitch || 0) + (want - cur) * 0.4; };
const goTo = (x, z, maxS = 25, r = 0.9) => { for (let i = 0; i < maxS * 60; i++) { if (Math.hypot(x - P.x, z - P.z) < r) { hold('KeyW', false); return true; } aimYaw(x, z); hold('KeyW', true); __run(1 / 60); } hold('KeyW', false); return false; };
const holdF = (s) => { hold('KeyF', true); __run(s); hold('KeyF', false); __run(0.1); };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
// the save: 21:45, the house free
Campaign.start({ v: 1, place: 'home', stage: 5, clock: DAY2.PLUGGED, explore: false, serial: 0 }); __run(1); log(`home, ${Day2.scene && Day2.scene.f.ph}`); await shot('house');
info.barOfferAtLoad = !!Dialogue.offers.find((o) => o.id === 'barricade');
const reached = goTo(1.5, 22.4, 30, 1.2); __run(0.3); info.door = { reached, offer: Dialogue.offerOn && Dialogue.offerOn.label }; await shot('door');
holdF(0.6); __run(0.6); log(`barricade: ${Day2.scene && Day2.scene.f.ph}`);
until(() => Dialogue.cur, 10); for (let i = 0; i < 8 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); }
until(() => Campaign.place === 'roof', 6); __run(0.6); log(`roof: ${Campaign.place}`); await shot('roof');
info.roof = { place: Campaign.place, card: Game.banner && [Game.banner.over, Game.banner.text], debt: Combat.debt };
// the fight
const S = () => Rooftop.scene, F = () => S() && S().f, enemies = () => Enemies.list.filter((e) => e.alive);
const skip = new Set(); let lastT = null, lastHp = 0, lastAt = 0; let hangSeen = false, clipSeen = false, shots = { hang: false, clip: false };
for (let i = 0; i < 60 * 320 && F() && F().ph !== 'done'; i++) {
  if (P.hp < P.maxHp * 0.6) P.hp = P.maxHp * 0.6;
  const f = F();
  if (f.hang && f.hang.who === P) { if (!hangSeen) { hangSeen = true; log('the floor gives way: hanging'); } if (!shots.hang && f.hang.T > 0.6) { shots.hang = true; await shot('hang'); } if (f.hang.T > 8.5 && i % 30 === 0) tap('Space'); else __run(1 / 60); continue; } // (no catch: the climb out, a player's press once it's offered)
  if (f.clipped && !f.clipT0) f.clipT0 = S().T;
  if (f.clipped && !clipSeen) { clipSeen = true; log('the clip: Vee out cold'); info.oath0 = Oath.count; }
  if (f.oathDone && info.oathEnd == null) { info.oathEnd = Oath.count - (info.oath0 || 0); log(`the oath ends: ${info.oathEnd} parries`); }
  if (clipSeen && !shots.clip && S().T > 0) { shots.clip = true; __run(0.8); await shot('clip'); }
  // the parry: anything winding up at him close, a drone's dive included
  const threat = enemies().find((e) => e.state === 'attack' && Math.hypot(e.x - P.x, e.z - P.z) < 3.4 && e.stateT > 0.12 && e.stateT < 0.3);
  const behind = threat && (Math.sin(P.yaw) * (threat.x - P.x) + Math.cos(P.yaw) * (threat.z - P.z)) < 0; if (f.clipped && !f.clipT0) f.clipT0 = S().T;
  if (threat && !P.parryWin && !(behind && f.clipT0 && S().T - f.clipT0 < 4)) tap('Mouse2'); // (the three at his back after the clip: a player doesn't see them; the oath's to answer)
  // the target: a downed drone or a taken on his roof, nearest; else Noor across the gap
  const H0 = Roof.home, mine = enemies().filter((e) => e !== f.noor && Math.abs((e.y || 0) - P.y) < 3 && Math.hypot(e.x - P.x, e.z - P.z) < 18 && e.x > H0.x0 - 0.5 && e.x < H0.x1 + 0.5 && e.z > H0.z0 - 0.5 && e.z < H0.z1 + 0.5).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
  const fresh = f.clipT0 && S().T - f.clipT0 < 2, ahead = (e) => Math.sin(P.yaw) * (e.x - P.x) + Math.cos(P.yaw) * (e.z - P.z) > 0; // (2 s after the clip he hasn't seen what's at his back)
  if (f.clipT0 && S().T - f.clipT0 < 4 && i % 30 === 0) { const B = Oath.body(), L = B && Oath.bodies.get(B), m = S().mate; log(`oath? P ${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} ${P.state} · mate ${m && [m.x.toFixed(1), m.y.toFixed(1), m.z.toFixed(1), m.out].join(',')} · body ${!!B} u ${L && L.u.toFixed(2)} · three ${(f.three || []).map((e) => e.state + ':' + Math.hypot(e.x - P.x, e.z - P.z).toFixed(1) + ':' + e.y.toFixed(1)).join(' ')} · count ${Oath.count}`); }
  if (fresh) { hold('KeyW', false); __run(1 / 60); continue; } // (the moment of the clip: he's caught standing over her)
  // a target that hasn't lost health in 15 s (out of his shot behind something) is left for another, as a player would
  const T = mine.find((e) => !skip.has(e)) || (f.noor && f.noor.alive ? f.noor : null); if (T && T === lastT) { if (T.hp < lastHp - 0.5) { lastHp = T.hp; lastAt = i; } else if (i - lastAt > 900 && T !== f.noor) skip.add(T); } else if (T) { lastT = T; lastHp = T.hp; lastAt = i; } if (!T) { __run(1 / 60); continue; }
  const d = Math.hypot(T.x - P.x, T.z - P.z); aimYaw(T.x, T.z); aimPitch((T.y || 0) + 1.2, d);
  const home = Roof.home, edgeZ = home.z0 + 1.2; if (T === f.noor) { const solid = (x, z) => { for (let u = 0; u <= 1; u += 0.1) if (World.groundAt(P.x + (x - P.x) * u, P.z + (z - P.z) * u, home.y + 1) < home.y - 0.5) return false; return true; }; let gx = clamp(T.x, home.x0 + 1, home.x1 - 1); if (!solid(gx, edgeZ)) gx = [gx, -3, -1, 1, 6.5, 7.5, -6].find((x) => solid(x, edgeZ)) ?? P.x; const dd = Math.hypot(gx - P.x, edgeZ - P.z); if (dd > 1.2) { aimYaw(gx, edgeZ); hold('KeyW', true); __run(1 / 60); hold('KeyW', false); aimYaw(T.x, T.z); } } else hold('KeyW', false); // (to the home roof's front edge, then shoot across the gap: never over it)
  if (i % 9 === 0) tap('Mouse0'); else __run(1 / 60);
  if (i % 600 === 0) log(`noor ${f.noor ? (f.noor.hp / f.noor.maxHp).toFixed(2) : '-'} ph ${f.noor && f.noor.boss ? f.noor.boss.ph : '-'} · taken ${enemies().filter((e) => e.type !== 'drone' && e !== f.noor).length} · drones ${enemies().filter((e) => e.type === 'drone').length} · target ${T.type} d ${d.toFixed(1)} · P ${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} · hp ${Math.round(P.hp)} · q ${f.q.length}`);
}
hold('KeyW', false); log(`end: ${F() && F().ph}`); info.fight = { hang: hangSeen, clip: clipSeen, ph: F() && F().ph, oath: typeof Oath !== 'undefined' ? Oath.count : null, gave: F() && !!F().gave };
__run(1.0); info.fallCine = !!Cam.cine; await shot('noor_down'); __run(3); info.twoCine = !!Cam.cine; info.twoAside = Dialogue.asides[0] && Dialogue.asides[0].text; await shot('after');
// on to the works (until the cycle's flight): the end talk, then TO THE WORKS
// down the stair through the torn corner into their room (FB-1170: walked into, no key): the flight on the cycle, or the works
info.obj = Campaign.objective(); __run(1.5); goTo(-7, 0.6, 20, 0.6); goTo(-7, 12, 20, 0.8); for (let i = 0; i < 60 * 4 && Campaign.place === 'roof'; i++) __run(1 / 60); info.after = { place: Campaign.place, ride: !!(typeof Cycle !== 'undefined' && Cycle.story), P: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)] }; log(`down: ${Campaign.place}`); await shot('down');
if (Campaign.place !== 'works') { info.ride = 'the flight is dev/flight-story.mjs (real time, the stand-in on the bike); the works from its save: strip-run.js'; await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) }; } until(() => Campaign.place === 'works', 6); __run(0.6); log(`works: ${Campaign.place}`); await shot('works');
info.works = { place: Campaign.place, card: Game.banner && [Game.banner.over, Game.banner.text], obj: Campaign.objective() };
// down the tunnel to her first bad cut, on the floor under the walkway; HOLD F, his hand on it; the talk; she lays hers on the seam
const W = () => Chapter4.scene && Chapter4.scene.f; goTo(-6, 20, 30, 1.2); goTo(-10.6, 13.2, 20, 0.6); __run(0.4); info.touchOffer = Dialogue.offerOn && Dialogue.offerOn.label; holdF(0.6);
until(() => Dialogue.cur, 8); __run(1.0); await shot('scorch'); for (let i = 0; i < 8 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); }
until(() => W() && W().laid, 15); until(() => Dialogue.cur, 8); __run(1.2); await shot('seam'); for (let i = 0; i < 10 && Dialogue.cur; i++) { holdF(0.5); if (!Dialogue.cur) break; __run(0.5); }
until(() => W() && W().ph === 'on', 6); log(`works: ${W() && W().ph}`); info.worksEnd = { ph: W() && W().ph, obj: Campaign.objective() }; await shot('on');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
