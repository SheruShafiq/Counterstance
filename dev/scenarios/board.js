// The frames of one storyboard (dev/boards/<name>.js): each memory played from its start on its own clock, a capture at each
// frame's time (a frame's setup runs just before it). A cut names its memory (mem), or takes the board's. Cuts of the title (title:
// true) are drawn by dev/tools/board.mjs on the real clock and skipped here. Called by dev/tools/board.mjs, which lays out the sheet.
//   node dev/tools/run.mjs dev/scenarios/board.js --arg board=birth
const name = ARGS.board || 'birth', B = (0, eval)(await (await fetch('/dev/boards/' + name + '.js')).text()), hero = ARGS.hero || B.hero || 'clyde';
Settings.set('storyPrologue', true); Player.setHero(hero, true); Prologue.start(); Prologue.hero = hero;
const out = [], byMem = new Map();
B.cuts.forEach((c, ci) => { if (c.title) return; const m = c.mem || B.mem; if (!byMem.has(m)) byMem.set(m, []); c.frames.forEach((f) => byMem.get(m).push({ ...f, ci })); });
for (const [mem, frames] of byMem) {
  Prologue.go(MEMORIES.findIndex((m) => m.id === mem)); __run(0.1); let t = 0;
  for (const f of frames.sort((a, b) => a.at - b.at)) {
    if (f.setup) (0, eval)(f.setup);
    __run(Math.max(0.02, f.at - t)); t = f.at;
    const shot = `board_${name}_${hero}_c${f.ci + 1}${f.tag || ''}`;
    { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); } await __shot(shot); // (no HUD on a board: the story's frame, not the game's readouts)
    out.push({ shot, at: f.at, mem: Prologue.M ? Prologue.M.def.id : null });
  }
}
await Promise.all(window.__shots);
return { frames: out, errs: __errs.slice(0, 3) };
