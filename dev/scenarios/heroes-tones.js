// Skin tones side by side (CS-006): each hero in a row of tones, front three-quarters, to choose from. dev/shots/look_tones.jpg
const P = Player, TONES = ARGS.tones ? String(ARGS.tones).split(',') : ['#f1c7a8', '#e2ae8c', '#c98e66', '#b07a52', '#8a5a3a', '#5e3a26'];
for (const hero of ['vee', 'clyde']) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  Player.setHero(hero, true); place(-95, 7, 0); __run(0.6);
  for (const t of TONES) {
    P.fig.mSkin.uniforms.uAlbedo.value.set(t); __run(0.02);
    const f = P.J.faceF, r = P.J.cRt; __cam([P.x + f.x * 2.2 + r.x * 0.9, P.y + 1.45, P.z + f.z * 2.2 + r.z * 0.9], [P.x, P.y + 1.1, P.z]); __run(0.0001);
    __cell(`${hero} ${t}`, P.x, P.y + 1.05, P.z, 430); __cam(null);
  }
  P.fig.mSkin.uniforms.uAlbedo.value.set(DRESS[hero].skin);
}
await __sheet('look_tones', TONES.length); Player.setHero('vee', true);
return { errs: __errs.slice(0, 3) };
