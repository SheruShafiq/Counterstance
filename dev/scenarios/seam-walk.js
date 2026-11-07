// The first hour's seam walked (docs/SEAMLESS.md; dev/refs/lanes/2026-11-06-seamless.md): the Long Streets' last stretch on Day 1, into the
// club's vestibule, its curtains, and out through the club's open doors onto the floor, held forward the way a player walks it. Every frame
// timed (gl.finish), the place, the clock, the fade's opacity, the card; a strip of frames either side of the hop.
//   node dev/tools/run.mjs dev/scenarios/seam-walk.js --size 1280x720 [--arg hero=clyde] [--arg noshots=1]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee'; Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
const gl = R.renderer.getContext(), fadeA = () => +((Campaign.fadeEl && Campaign.fadeEl.style.opacity) || 0);
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 87000, explore: false, serial: Campaign.serial, got: [] }); __run(0.3);
for (const e of Enemies.list) e.alive = false;
P.x = 0; P.z = -232; P.y = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(1);
// wait for the club to be built ahead (the Streamer, a slice a frame)
let pre = 0; while (!(Streamer.ready && Streamer.ready.def.id === 'club') && pre++ < 600) __run(1 / 60);
const A = TownArt.seamA, nd = TOMBAUGH.find((d) => d.id === 'club'), at = nd.seamAt;
const wayA = [[0, -249], ...A.path.slice(1)], frames = [], shots = [];
let hopAt = -1, place = Campaign.place, k = 0, way = wayA, worst = 0, maxFade = 0, jump = 0, lastX = P.x, lastZ = P.z;
hold('KeyW', true);
for (let f = 0; f < 900; f++) {
  if (Campaign.place !== place) { hopAt = f; place = Campaign.place; const sh = Campaign.lastSeam; const B = TownArt.seamB; way = [...B.path, [0, 36]]; lastX = P.x; lastZ = P.z; } // (the same way, B's copy: k carries on where it was)
  while (k < way.length - 1 && Math.hypot(way[k][0] - P.x, way[k][1] - P.z) < 0.35) k++;
  const [tx, tz] = way[k], camF = Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), want = Math.atan2(tx - P.x, tz - P.z); Cam.yaw += Math.atan2(Math.sin(want - camF), Math.cos(want - camF)) * 0.5;
  const t0 = performance.now(); __run(1 / 60); gl.finish(); const ms = performance.now() - t0;
  const step = Math.hypot(P.x - lastX, P.z - lastZ); if (step < 100) jump = Math.max(jump, step); lastX = P.x; lastZ = P.z;
  frames.push(+ms.toFixed(1)); worst = Math.max(worst, ms); maxFade = Math.max(maxFade, fadeA());
  if (!ARGS.noshots && hopAt >= 0 ? ((f - hopAt) <= 3 || (f - hopAt) % 8 === 0) && f - hopAt <= 32 : false) shots.push(__shot(`seamwalk_${hero}_${String(f).padStart(3, '0')}`));
  if (!ARGS.noshots && hopAt < 0 && Math.abs(P.z - A.landmark[1]) < 1.2) shots.push(__shot(`seamwalk_${hero}_${String(f).padStart(3, '0')}`));
  if (f % 25 === 0 && f > 50 && f < 400) (window.__log2 || (window.__log2 = [])).push([f, +P.x.toFixed(2), +P.z.toFixed(2), k, way[k], +Cam.yaw.toFixed(2), +P.yaw.toFixed(2), P.state]);
  if (hopAt >= 0 && (f - hopAt) % 20 === 0) (window.__log || (window.__log = [])).push([f, +P.x.toFixed(2), +P.z.toFixed(2), P.state, k, Input.keys.has('KeyW'), Game.state, !!Cam.cine]);
  if (place === 'club' && P.z < 36) break;
}
hold('KeyW', false); await Promise.all(shots);
const near = hopAt >= 0 ? frames.slice(Math.max(0, hopAt - 3), hopAt + 6) : [];
return { built: pre, hopAt, place: Campaign.place, clock: Campaign.clock, banner: Game.banner && Game.banner.text, maxFade, worst: +worst.toFixed(1), nearHop: near, stepMax: +jump.toFixed(2), at: [+P.x.toFixed(2), +P.z.toFixed(2)], frames: frames.length, p95: frames.slice().sort((a, b) => a - b)[Math.floor(frames.length * 0.95)], log: window.__log, log2: window.__log2, lm: A.landmark, errs: __errs.slice(0, 5) };
