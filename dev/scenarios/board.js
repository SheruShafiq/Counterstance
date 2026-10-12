// The frames of one storyboard (dev/boards/<name>.js): the memory played from its start on its own clock, a capture at each
// frame's time (a frame's setup runs just before it). Called by dev/tools/board.mjs, which lays out the sheet.
//   node dev/tools/run.mjs dev/scenarios/board.js --arg board=birth
const B = (0, eval)(await (await fetch('/dev/boards/' + (ARGS.board || 'birth') + '.js')).text()), hero = ARGS.hero || B.hero || 'clyde';
Settings.set('storyPrologue', true); Player.setHero(hero, true);
Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === B.mem)); __run(0.1);
const frames = B.cuts.flatMap((c, ci) => c.frames.map((f, fi) => ({ ...f, ci, fi }))).sort((a, b) => a.at - b.at), out = [];
let t = 0;
for (const f of frames) {
  if (f.setup) (0, eval)(f.setup);
  __run(Math.max(0.02, f.at - t)); t = f.at;
  const name = `board_${ARGS.board || 'birth'}_${hero}_c${f.ci + 1}${f.tag || ''}`; { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); } await __shot(name); // (no HUD on a board: the story's frame, not the game's readouts)
  out.push({ name, at: f.at, mem: Prologue.M ? Prologue.M.def.id : null });
}
await Promise.all(window.__shots);
return { frames: out, errs: __errs.slice(0, 3) };
