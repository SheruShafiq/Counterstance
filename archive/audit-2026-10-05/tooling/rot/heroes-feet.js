const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// The heroes' feet and hands up close (CS-006): Vee's ankle boots under the wide trousers, Clyde's wrapped shins, shoes and the
// wrap's trailing ends (standing, then running), the hands on the katana and the pistol. Sheet: dev/shots/look_feet.jpg
const P = Player;
for (const hero of ['vee', 'clyde']) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  Player.setHero(hero, true); place(-95, 7, 0); __run(0.8);
  const ft = () => P.J.ftR, cam = (dx, dy, dz, ly = 0.15) => { const f = P.J.F, r = P.J.Rt; __cam([P.x + f.x * dz + r.x * dx, P.y + dy, P.z + f.z * dz + r.z * dx], [P.x, P.y + ly, P.z]); __run(0.0001); };
  cam(0.5, 0.35, 1.2); __cell(`${hero} feet front`, P.x, P.y + 0.15, P.z, 360);
  cam(1.3, 0.3, 0.1); __cell(`${hero} feet side`, P.x, P.y + 0.15, P.z, 360);
  cam(-0.6, 0.4, -1.2); __cell(`${hero} feet back`, P.x, P.y + 0.15, P.z, 360);
  cam(0.4, 1.4, 0.9, 1.05); __cell(`${hero} hands`, P.J.haR.x, P.J.haR.y, P.J.haR.z, 380);
  __cam(null); hold('KeyW', true); __run(0.5);
  for (let i = 0; i < 2; i++) { __run(0.1); const r = P.J.Rt; __cam([P.x + r.x * 2.2, P.y + 0.6, P.z + r.z * 2.2], [P.x, P.y + 0.4, P.z]); __run(0.0001); __cell(`${hero} running ${i}`, P.x, P.y + 0.35, P.z, 520); __cam(null); }
  hold('KeyW', false); __run(0.3);
}
__cam(null); await __sheet('look_feet', 5); Player.setHero('vee', true);
return { errs: __errs.slice(0, 3) };
