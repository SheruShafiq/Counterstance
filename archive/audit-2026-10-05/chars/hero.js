// Full-size frames of the heroes for judging the look (CS-006): front three-quarters, the gameplay camera from behind, running from
// the side, both heroes. Files: dev/shots/hero_<hero>_<view>.png
const P = Player, big = (name) => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return fetch(`/shot?name=chars_hero_${name}`, { method: 'POST', body: c.toDataURL('image/png') }); };
const shots = []; const blur0 = Settings.get('bodyBlur'); Settings.set('bodyBlur', 0); // (a pinned camera's jump reads as motion: blur copies all over the figure)
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  Player.setHero(hero, true); place(-95, 7, 0); __run(1.2);
  const f = P.J.faceF, r = P.J.cRt;
  __cam([P.x + f.x * 2.1 + r.x * 0.9, P.y + 1.45, P.z + f.z * 2.1 + r.z * 0.9], [P.x, P.y + 1.0, P.z]); __run(0.0001); shots.push(big(hero + '_front'));
  __cam([P.x + f.x * 0.75 + r.x * 0.2, P.J.head.y + 0.05, P.z + f.z * 0.75 + r.z * 0.2], [P.J.head.x, P.J.head.y - 0.03, P.J.head.z]); __run(0.0001); shots.push(big(hero + '_face'));
  __cam(null); __run(1.0); shots.push(big(hero + '_play'));
  hold('KeyW', true); __run(1.0); const rt = P.J.Rt; __cam([P.x + rt.x * 3.0, P.y + 1.1, P.z + rt.z * 3.0], [P.x, P.y + 0.9, P.z]); __run(0.0001); shots.push(big(hero + '_run')); __cam(null); hold('KeyW', false); __run(0.3);
}
await Promise.all(shots); Settings.set('bodyBlur', blur0); Player.setHero('vee', true);
return { errs: __errs.slice(0, 3) };
