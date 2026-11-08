// The club's 00:17 timed (the seamless lane, 2026-11-08; QA's two-browser first hour: 229-235 ms on both screens at 00:17's drop, one program
// compiled): the club from its floor, danced hot to the turn and through 00:17's bar of silence and the lights out, every frame timed
// (gl.finish), 00:17 called as the club check calls it (Club.midnight) once the turn has run a while; the frames that compile or build split, with the programs they compiled and whose.   node dev/tools/run.mjs dev/scenarios/club-0017.js --size 1280x720
await import('/dev/drive.js');
const burn = Game.state === 'title' && Gfx.burnOn() ? await Gfx.burn() : null;
const P = Player, gl = R.renderer.getContext(), r = R.renderer, T = {}, wrap = (o, k, tag) => { if (!o || typeof o[k] !== 'function') return; const g = o[k]; o[k] = function () { const a = performance.now(); try { return g.apply(this, arguments); } finally { T[tag] = (T[tag] || 0) + performance.now() - a; } }; };
for (const [o, ks, p] of [[Club, ['tick', 'update', 'enter', 'night', 'lightsOut', 'apartInit'], 'Club.'], [ClubLights, ['tick', 'build', 'drop'], 'ClubLights.'], [Campaign, ['tick', 'wave'], 'Campaign.'], [Game, ['tick', 'draw'], 'Game.'], [CastFigure.prototype, ['build0'], 'build0.'], [typeof ClubMusic !== 'undefined' ? ClubMusic : null, ['update', 'tick'], 'ClubMusic.']]) for (const k of ks) wrap(o, k, p + k);
wrap(r, 'render', 'draw3');
// (into the club as play enters it: from the Long Streets, the club made ahead by the Streamer, through the vestibule's landmark; --arg cold=1: the club started on its own)
if (ARGS.cold) { Campaign.start({ v: 1, place: 'club', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(0.5); }
else { Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 87000, explore: false, serial: Campaign.serial, got: [] }); __run(0.3); for (const e of Enemies.list) e.alive = false; P.x = 0; P.z = -232; __run(0.5);
  for (let i = 0; i < 1500; i++) { const J = Streamer.ready; if (J && J.def.id === 'club' && J.up && J.ui >= J.up.length) break; __run(1 / 60); }
  const [lx, lz] = TownArt.seamA.landmark; P.x = TownArt.seamA.path[2][0]; P.z = TownArt.seamA.path[2][1]; __run(0.3); P.x = lx; P.z = lz - 0.1; for (let i = 0; i < 30 && Campaign.place !== 'club'; i++) __run(1 / 60); __run(1); } P.x = 0; P.z = -2; P.y = 0; P.vx = P.vz = 0; Club.release(); Club.scene.cupT = 999; Club.motorOff = true;
const rows = []; let ph = '', f = 0;
let mid = -1; for (; f < 60 * 160; f++) { if (mid < 0 && Club.scene && Club.scene.phase === 'wrong' && (Club.scene.wrongF = Club.scene.wrongF || f) && f > Club.scene.wrongF + 240) { mid = f; Club.midnight(Club.scene); } if (mid > 0 && f > mid + 60 * 25) break; ClubDance.heat = 0.95; if (Club.scene) Club.scene.cupT = 999; for (const q in T) delete T[q]; const p0 = r.info.programs.length, g0 = r.info.memory.geometries, b0 = CAST_LOOKC.built, a = performance.now(); __run(1 / 60); gl.finish(); const ms = performance.now() - a;
  const S = Club.scene, now = S ? S.phase + (S.dark ? '/dark' : '') + (S.landed ? '/landed' : '') : '-';
  if (now !== ph || r.info.programs.length > p0 || CAST_LOOKC.built > b0 || (ms > 50 && ARGS.all)) { const w = { f, ms: +ms.toFixed(1), ph: now, stage: Campaign.stage, progs: r.info.programs.length - p0, geos: r.info.memory.geometries - g0, looks: CAST_LOOKC.built - b0 }; for (const q in T) if (T[q] > 1) w[q] = +T[q].toFixed(1);
    if (w.progs) { const ids = new Set(r.info.programs.slice(p0).map((x) => x.id)), who = []; R.scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) { const pr = r.properties.get(m).currentProgram; if (pr && ids.has(pr.id)) who.push(m.type + ' ' + o.type + ' u:' + Object.keys(m.uniforms || {}).slice(0, 5).join('/')); } }); w.who = [...new Set(who)].slice(0, 5); }
    rows.push(w); ph = now; }
  if (Campaign.stage >= 2 && f > 60 && rows.length && rows[rows.length - 1].stage >= 2 && (S && S.phase !== 'dance') && f % 600 === 0) break; }
return { burn: !!burn, frames: f, rows: rows.slice(0, 80), errs: __errs.slice(0, 4) };
