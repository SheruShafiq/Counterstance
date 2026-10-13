// CS-234: ordinary enemy hits, then real fragments leaving props. No guard, cooldown or invulnerability overrides.
Variant.set('embodiedMotion', ARGS.mode || 'B'); Variant.set('embodiedImpact', 'B'); Variant.set('embodiedMaterials', 'B');
const result = { heroes: {}, debris: {} };
for (const hero of ['vee', 'clyde']) {
  Game.startPlayground(9); __run(0.3); Dojo.clear(); Player.setHero(hero, true); place(-95, 7, 0);
  Enemies.spawn('ronin', -95, 4.8, { spawn: 'none' });
  let waited = 0; const hp = Player.hp; while (Player.hp === hp && waited < 8) { __run(1 / 60); waited += 1 / 60; }
  if (Player.hp === hp) throw Error(hero + ': ordinary opponent never landed a hit');
  result.heroes[hero] = { waited, hp: Player.hp }; window.__cells = [];
  for (let i = 0; i < 12; i++) {
    const P = Player, a = i < 6 ? -Math.PI / 2 : 0.3; __cam([P.x + Math.sin(a) * 3.5, P.y + 1.4, P.z + Math.cos(a) * 3.5], [P.x, P.y + 0.9, P.z]);
    Game.draw(0); __cell(`${hero} hurt ${i * 40}ms`, P.x, P.y + 0.9, P.z, 380); __run(0.04);
  }
  await __sheet(`embodied_${hero}_hurt`, 6); __cam(null);
}
Game.startPlayground(9); __run(0.3); Dojo.clear(); place(-95, 7, 0); window.__cells = [];
for (const [i, kind] of ['crate', 'pot', 'vent', 'tiles', 'pillar'].entries()) {
  Breakables.chunks.length = 0;
  const b = Breakables.add(kind, -95, Player.y, 4, 0); Breakables.breakIt(b, 1, 0, true); World.index();
  __cam([-94, Player.y + 2.4, 8], [-94, Player.y + 0.4, 4]);
  for (let t = 0; t < 6; t++) { __run(t ? 0.25 : 1 / 60); Game.draw(0); __cell(`${b.K.mat} ${t * 250}ms`, -94, Player.y + 0.6, 4, 440); }
  __run(3); result.debris[b.K.mat] = { pieces: Breakables.chunks.length, resting: Breakables.chunks.filter(c => c.rest).length };
}
await __sheet('embodied_material_contacts', 6); __cam(null); result.errors = __errs; return result;
