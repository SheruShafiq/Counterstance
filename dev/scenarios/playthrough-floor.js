// The playthrough's seam #2 (docs/PLAYTHROUGH_2026-10-29.md): as Clyde, the club from its door to the separation, then 20 s of the
// tutorial fought by the playthrough's fair reader: what his hits break, the holes in the club's floor after, and where he falls.
//   node dev/tools/run.mjs dev/scenarios/playthrough-floor.js --size 1280x720
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('hero', 'clyde'); Player.setHero('clyde', true);
const M = await import('/dev/playthrough.js?p=' + Date.now()); const D = M.driver(async (s) => __run(s), { hero: 'clyde', shots: false });
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1);
hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); __run(0.5); hold('KeyF', false);
Club.scene.danceT = 76; until(() => Club.scene.phase === 'wrong', 5); Club.scene.cupT = 99; Club.scene.swung = true;
hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); __run(0.4); hold('KeyF', true); __run(0.5); hold('KeyF', false);
until(() => Campaign.stage === 1, 30); __run(0.8); hold('KeyF', true); hold('KeyW', true); until(() => Club.scene.sp.ph === 'torn', 6); hold('KeyW', false); hold('KeyF', false); __run(2.5);
const at = (x, z) => World.boxes.filter((b) => x >= b.x0 - 0.01 && x <= b.x1 + 0.01 && z >= b.z0 - 0.01 && z <= b.z1 + 0.01).map((b) => ({ y: [+(b.y0 ?? 0).toFixed(1), +(b.y1 ?? 0).toFixed(1)], x: [+b.x0.toFixed(1), +b.x1.toFixed(1)], z: [+b.z0.toFixed(1), +b.z1.toFixed(1)], keys: Object.keys(b).filter((k) => !['x0','x1','z0','z1','y0','y1'].includes(k)).slice(0, 12), dead: b.dead, gone: b.gone, broken: b.broken })); const before = at(23, -2);
const hits = []; { const h0 = TownStructure.hit.bind(TownStructure); TownStructure.hit = function (x, y, z, r, p, ...a) { hits.push([+x.toFixed(1), +y.toFixed(1), +z.toFixed(1), +r.toFixed(1), +p.toFixed(1)]); return h0(x, y, z, r, p, ...a); }; }
const log = [], probe = () => ({ t: +(window.__pt.t).toFixed(1), P: [Player.x, Player.y, Player.z].map((v) => +v.toFixed(2)), st: Player.state, g17: +World.groundAt(17, 0, 10).toFixed(1), gP: +World.groundAt(Player.x, Player.z, Player.y + 0.1).toFixed(1), boxes: World.boxes.length });
log.push(probe()); const f0 = Game.frame.bind(Game); let k = 0, lastY = Player.y; Game.frame = function (t) { const r = f0(t); if (++k % 6 === 0 || Player.y < lastY - 1) log.push(probe()); lastY = Player.y; return r; };
window.__pt.guard = true; await D.fight('tutorial', 20, () => Club.scene.sp && Club.scene.sp.ph === 'find');
Game.frame = f0; const drop = log.findIndex((r) => r.P[1] < -1);
const d = Campaign.def, holes = []; for (let x = -29; x <= 29; x++) for (let z = -43; z <= 43; z++) if (World.groundAt(x, z, 10) < -3) holes.push([x, z]);
return { before, after: at(23, -2), hits: hits.slice(0, 30), nHits: hits.length, holes: holes.length, holeSample: holes.slice(0, 40), landed: log[0], drop: drop >= 0 ? log.slice(Math.max(0, drop - 6), drop + 3) : null, end: log[log.length - 1], fights: window.__pt.fights };
