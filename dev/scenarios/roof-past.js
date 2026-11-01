// The roof on Continue from Noor down's save (00:18:30, the playthrough lane's seam 2026-11-01): past the fight, her body on her depot, the
// stand-in beside you, the way down open; and a retry's entry at half health. From the play camera, as Vee or Clyde.
//   node dev/tools/run.mjs dev/scenarios/roof-past.js --size 1280x720 [--arg hero=clyde] → dev/shots/roofpast_<hero>_<n>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = {};
Settings.set('hero', hero); P.setHero(hero, true);
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: ROOFT.PAST, explore: false, serial: 0 }); __run(3); Game.banner = null; __run(0.1);
info.past = { ph: Rooftop.scene.f.ph, open: Rooftop.open(), up: Enemies.list.filter((e) => e.alive).length, hp: Math.round(P.hp / P.maxHp * 100), obj: Campaign.objective() };
await __shot(`roofpast_${hero}_continue`); out.push('continue');
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: ROOFT.T, explore: false, serial: 0 }); __run(1); P.hp = 0; P.state = 'dead'; __run(0.3); Game.retry(); __run(2.5); Game.banner = null; __run(0.1);
info.retry = { hp: Math.round(P.hp / P.maxHp * 100), asides: Dialogue.asides.map((a) => a.text), retry: !!Rooftop.scene.f.retry };
await __shot(`roofpast_${hero}_retry`); out.push('retry');
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
