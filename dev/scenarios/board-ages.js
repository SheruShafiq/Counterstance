// One frame from each memory of the prologue (the windows skipped), for dev/tools/styles.mjs: the looks a flashback could take.
//   node dev/tools/run.mjs dev/scenarios/board-ages.js [--arg hero=clyde] [--arg at=birth:10.6,steps:3]
const hero = ARGS.hero || 'clyde', AT = { birth: 10.6, steps: 3.2, vending: 3, robot: 4.5, walk: 4, proposal: 3, wedding: 5 };
String(ARGS.at || '').split(',').filter(Boolean).forEach((p) => { const [k, v] = p.split(':'); AT[k] = +v; });
Settings.set('storyPrologue', true); Player.setHero(hero, true); Prologue.start(); Prologue.hero = hero;
const out = [];
for (const id of Object.keys(AT)) {
  Prologue.go(MEMORIES.findIndex((m) => m.id === id)); __run(AT[id]);
  const name = `ages_${hero}_${id}`; { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); } await __shot(name); // (no HUD on a board: the story's frame, not the game's readouts) out.push({ id, name, mem: Prologue.M ? Prologue.M.def.id : null });
}
await Promise.all(window.__shots);
return { out, errs: __errs.slice(0, 3) };
