// The prologue's extras (Extra: the birth's family, the wedding's guests and priest) at a fixed moment, for a before/after of a change to
// how an extra is made (the seamless lane, 2026-11-08).   node dev/tools/run.mjs dev/scenarios/extras-look.js --size 1280x720 --arg tag=before
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('hero', 'vee'); Player.setHero('vee', true);
const tag = ARGS.tag || 'now', out = {}; Prologue.start(); Prologue.hero = 'vee';
for (const id of ['birth', 'wedding']) { Prologue.go(MEMORIES.findIndex((m) => m.id === id)); for (let i = 0; i < 150; i++) __run(1 / 60);
  const M = Prologue.M; out[id] = { extras: M.extras.length, figs: M.extras.map((x) => x.fig ? x.fig.constructor.name + ':' + (x.fig.body ? x.fig.verts : '-') : (x.constructor.name)).join(' ') }; await __shot(`extras_${id}_${tag}`); }
Prologue.finish(); return out;
