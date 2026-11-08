// Prologue.joinAt timed (the seamless lane, 2026-11-08): a partner joining mid-montage lands on the host's memory and clock, its memory
// fast-forwarded under the black; each memory joined at its key moment and late in it: the join's own ms, the worst frame till it shows,
// the frames it took and how far past the host's clock it shows ([id, mt, join ms, worst frame, frames, ahead s]).
//   node dev/tools/run.mjs dev/scenarios/joinat-cost.js --size 1280x720
await import('/dev/drive.js'); window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', 'vee'); Player.setHero('vee', true);
const gl = R.renderer.getContext(), out = [];
for (const id of ['birth', 'steps', 'vending', 'robot', 'walk', 'proposal', 'wedding']) { const i = MEMORIES.findIndex((m) => m.id === id), S = Descent.SLOTS[id], len = S ? S[1] - S[0] : 10;
  for (const mt of [Descent.AGES ? 2.5 : 1, len * 0.8]) { Prologue.start(); Prologue.go(i); __run(0.5); Prologue.leave(); Prologue.live = false;
    const a = performance.now(); Prologue.joinAt({ i, mt, jt: 0, song: null, h: 'clyde' }); const ms = performance.now() - a; let worst = 0, k = 0; const M = Prologue.M;
    while (k++ < 600 && M && M.f.linking) { const b = performance.now(); __run(1 / 60); gl.finish(); worst = Math.max(worst, performance.now() - b); }
    out.push([id, +mt.toFixed(1), +ms.toFixed(1), +worst.toFixed(1), k, M ? +(M.t - mt).toFixed(2) : null]); Prologue.finish(true); __run(0.2); } }
return { rows: out, errs: __errs.slice(0, 4) };
