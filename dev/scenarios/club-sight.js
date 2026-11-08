// The club's first sight timed (the seamless lane, 2026-11-08): seam 3 walked as seam-walk.js walks it (Day 1's street into the club's
// vestibule and onto the floor), every frame timed (gl.finish) and, around the hop and over 30 ms, split by what spent it: the arrival,
// the club's enter, the dancers' looks (build0), the draw, the programs it linked (and whose), the geometries and textures it sent. Before
// that, the Streamer's own frames while it makes the club ahead (its build, its dancers' looks, its programs, its buffers).
//   node dev/tools/run.mjs dev/scenarios/club-sight.js --size 1280x720 [--arg hero=clyde]
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee'; Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false); PG.invulnerable = true;
const gl = R.renderer.getContext(), T = {}, wrap = (o, k, tag) => { const f = o[k]; o[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { T[tag] = (T[tag] || 0) + performance.now() - a; } }; };
wrap(Streamer, 'arrive', 'arrive'); wrap(Club, 'enter', 'club.enter'); wrap(CastFigure.prototype, 'build0', 'build0'); wrap(R.renderer, 'render', 'render'); wrap(Streamer, 'slice', 'slice'); wrap(Campaign, 'tick', 'tick');
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 87000, explore: false, serial: Campaign.serial, got: [] }); __run(0.3);
for (const e of Enemies.list) e.alive = false;
P.x = 0; P.z = -232; P.y = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(1);
// the club made ahead: its build, then its dancers, programs and buffers (each frame timed whole)
const ahead = [], prepped = () => { const J = Streamer.ready; return J && J.def.id === 'club' && J.up && J.ui >= J.up.length; };
for (let i = 0; i < 900 && !prepped(); i++) { for (const q in T) delete T[q]; const a = performance.now(); __run(1 / 60); gl.finish(); ahead.push([+(performance.now() - a).toFixed(1), +(T.tick || 0).toFixed(1)]); }
const A = TownArt.seamA, wayA = [[0, -249], ...A.path.slice(1)], frames = [], all = [];
let hopAt = -1, place = Campaign.place, k = 0, way = wayA;
const b0 = CAST_LOOKC.built, h0 = CAST_LOOKC.hits, pr0 = R.renderer.info.programs.length;
hold('KeyW', true);
for (let f = 0; f < 700; f++) {
  if (Campaign.place !== place) { hopAt = f; place = Campaign.place; way = [...TownArt.seamB.path, [0, 36]]; }
  while (k < way.length - 1 && Math.hypot(way[k][0] - P.x, way[k][1] - P.z) < 0.35) k++;
  const [tx, tz] = way[k], camF = Math.atan2(Cam.look.x - Cam.pos.x, Cam.look.z - Cam.pos.z), want = Math.atan2(tx - P.x, tz - P.z); Cam.yaw += Math.atan2(Math.sin(want - camF), Math.cos(want - camF)) * 0.5;
  for (const q in T) delete T[q]; const m0 = { ...R.renderer.info.memory }, p0 = R.renderer.info.programs.length, c0 = CAST_LOOKC.built;
  const t0 = performance.now(); __run(1 / 60); gl.finish(); const ms = performance.now() - t0; all.push(ms);
  const row = { f, ms: +ms.toFixed(1), place: Campaign.place, progs: R.renderer.info.programs.length - p0, looks: CAST_LOOKC.built - c0, geos: R.renderer.info.memory.geometries - m0.geometries, tex: R.renderer.info.memory.textures - m0.textures };
  for (const q in T) row[q] = +T[q].toFixed(1);
  if (row.progs) { const ids = new Set(R.renderer.info.programs.slice(-row.progs).map((p) => p.id)), who = []; R.scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) { const pr = R.renderer.properties.get(m).currentProgram; if (pr && ids.has(pr.id)) who.push(`${o.type} ${m.type} ${o.geometry.type} u:${Object.keys(m.uniforms || {}).slice(0, 6).join('/')}`); } }); row.who = [...new Set(who)].slice(0, 8); }
  if (ms > 30 || (hopAt >= 0 && f - hopAt < 4)) frames.push(row);
  if (place === 'club' && P.z < 36) break;
}
hold('KeyW', false);
const srt = (a) => a.slice().sort((x, y) => y - x);
return { hero, aheadFrames: ahead.length, aheadWorst: srt(ahead.map((a) => a[0])).slice(0, 5), aheadWorstTick: srt(ahead.map((a) => a[1])).slice(0, 5), hopAt, worst: +srt(all)[0].toFixed(1), p95: +srt(all)[Math.floor(all.length * 0.05)].toFixed(1),
  looksBuilt: CAST_LOOKC.built - b0, looksMadeAhead: CAST_LOOKC.hits - h0, progs: R.renderer.info.programs.length - pr0, frames, errs: __errs.slice(0, 5) };
