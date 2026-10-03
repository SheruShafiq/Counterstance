// The heroes dressed (CS-006): each one turned round in the dojo (front, three-quarters, side, back, the face up close), then
// running, attacking and getting hit, with the camera pinned. Sheets: dev/shots/look_<hero>.jpg. --arg ink=1 for the old look.
//   node dev/tools/run.mjs dev/scenarios/heroes-look.js [--arg hero=vee|clyde|both] [--arg size=520]
const P = Player, SIZE = ARGS.size || 560, out = {};
Settings.set('inkLook', ARGS.ink === 1); Settings.set('faces', ARGS.faces !== 0);
const heroes = !ARGS.hero || ARGS.hero === 'both' ? ['vee', 'clyde'] : [ARGS.hero];
const faceCam = () => { const J = P.J, f = J.faceF; __cam([J.head.x + f.x * 0.75 + J.cRt.x * 0.18, J.head.y + 0.08, J.head.z + f.z * 0.75 + J.cRt.z * 0.18], [J.head.x, J.head.y, J.head.z]); __run(0.0001); }; // along where the face looks
const at = (yawOff, dist, h, look = 1.0) => { const a = P.yaw + yawOff; __cam([P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist], [P.x, P.y + look, P.z]); __run(0.0001); };
for (const hero of heroes) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  Player.setHero(hero, true); place(-95, 7, 0); P.yaw = 0; __run(0.6);
  for (const [name, off] of [['front', 0], ['3/4', 0.75], ['side', Math.PI / 2], ['back 3/4', 2.4], ['back', Math.PI], ['other side', -Math.PI / 2]]) { at(off, 3.1, 1.25); __cell(`${hero} ${name}`, P.x, P.y + 0.95, P.z, SIZE); }
  faceCam(); __cell(`${hero} face`, P.J.head.x, P.J.head.y - 0.02, P.J.head.z, SIZE * 0.5);
  // a fight's faces: fierce near an enemy, a parry's smirk, hurt
  const e = Enemies.spawn('ronin', P.x, P.z + 3, { spawn: 'none' }); e.hp = e.maxHp = 1e4; e.cooldown = 99; __run(0.3); P.yaw = 0;
  faceCam(); __cell(`${hero} fierce`, P.J.head.x, P.J.head.y - 0.02, P.J.head.z, SIZE * 0.5);
  P.lastParryAt = P.time; __run(0.05); faceCam(); __cell(`${hero} parry`, P.J.head.x, P.J.head.y - 0.02, P.J.head.z, SIZE * 0.5);
  e.alive = false; Enemies.list.length = 0;
  // running, from the side
  __cam(null); P.yaw = 0; Cam.yaw = Math.PI; hold('KeyW', true); __run(0.5);
  for (let i = 0; i < 4; i++) { __run(0.09); at(Math.PI / 2, 3.4, 1.2); __cell(`${hero} run ${i}`, P.x, P.y + 0.95, P.z, SIZE); __cam(null); }
  hold('KeyW', false); __run(0.6);
  // an attack, from the front three-quarters
  tap('Mouse0'); for (let i = 0; i < 3; i++) { __run(0.06); at(0.8, 3.1, 1.3); __cell(`${hero} attack ${i}`, P.x, P.y + 1.0, P.z, SIZE); __cam(null); }
  __run(0.5); P.takeHit({ dmg: 1, fx: P.x, fz: P.z + 2, weight: 'light' }); __run(0.1); faceCam(); __cell(`${hero} hurt`, P.J.head.x, P.J.head.y - 0.02, P.J.head.z, SIZE * 0.5);
  __cam(null); await __sheet('look_' + hero, 6);
  out[hero] = { build: P.build === BUILD[hero], dressed: !!(P.fig && P.fig.dressed), fig: P.fig && P.fig.constructor.name };
}
Settings.set('inkLook', false); Settings.set('faces', true); Player.setHero('vee', true);
return { out, errs: __errs.slice(0, 5) };
