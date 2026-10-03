// The heroes' light, compared (CS-006): the same moment under a few settings of the night cel (SHADE, dress.js), from the gameplay
// camera and from the front, for both heroes. Sheet: dev/shots/look_light.jpg (rows: settings; columns: Vee play, Vee front,
// Clyde play, Clyde front, Vee running).
//   node dev/tools/run.mjs dev/scenarios/heroes-light.js
const P = Player, SETS = [
  ['night', 0.07, 0.34, 0.3, 0.55, 1.0], ['deeper', 0.04, 0.24, 0.24, 0.6, 1.15], ['brighter', 0.1, 0.46, 0.34, 0.5, 0.9], ['silhouette', 0.03, 0.12, 0.2, 0.65, 1.3],
];
const shots = {};
for (const hero of ['vee', 'clyde']) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  Player.setHero(hero, true); place(-95, 7, 0); __run(0.8);
  shots[hero] = SETS.map(([name, a, k, m, rm, rb]) => {
    Object.assign(SHADE.uAmb, { value: a }); SHADE.uKeyI.value = k; SHADE.uMoonI.value = m; SHADE.uRimMix.value = rm; SHADE.uRimB.value = rb;
    __cam(null); __run(0.05); __cell(`${name}: ${hero} (play)`, P.x, P.y + 1.0, P.z, 560);
    const f = P.J.faceF, r = P.J.cRt; __cam([P.x + f.x * 2.6 + r.x * 1.1, P.y + 1.35, P.z + f.z * 2.6 + r.z * 1.1], [P.x, P.y + 1.0, P.z]); __run(0.0001); __cell(`${name}: ${hero} (front)`, P.x, P.y + 1.0, P.z, 560); __cam(null);
    return name;
  });
}
// Vee running, each setting
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero('vee', true); place(-95, 7, 0); __run(0.4);
hold('KeyW', true); hold('ShiftLeft', false); __run(0.8);
for (const [name, a, k, m, rm, rb] of SETS) { SHADE.uAmb.value = a; SHADE.uKeyI.value = k; SHADE.uMoonI.value = m; SHADE.uRimMix.value = rm; SHADE.uRimB.value = rb; __run(0.12); const rt = P.J.Rt; __cam([P.x + rt.x * 3.2, P.y + 1.2, P.z + rt.z * 3.2], [P.x, P.y + 0.9, P.z]); __run(0.0001); __cell(`${name}: vee running`, P.x, P.y + 0.9, P.z, 600); __cam(null); }
hold('KeyW', false);
// reorder: a row per setting
const cells = window.__cells, n = SETS.length, rows = []; for (let i = 0; i < n; i++) rows.push(cells[i * 2], cells[i * 2 + 1], cells[n * 2 + i * 2], cells[n * 2 + i * 2 + 1], cells[n * 4 + i]); window.__cells = rows;
await __sheet('look_light', 5);
Object.assign(SHADE.uAmb, { value: 0.07 }); SHADE.uKeyI.value = 0.34; SHADE.uMoonI.value = 0.3; SHADE.uRimMix.value = 0.55; SHADE.uRimB.value = 1.0; Player.setHero('vee', true);
return { errs: __errs.slice(0, 3) };
