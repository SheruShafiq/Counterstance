// The birth's beats from the game's camera (CS-030, FB-723): the ding, the hatch, the tray, the cheer, the baby's eyes; the montage's own
// clock (window.__descent, no song), Pencil at --arg pencil=100 (default) or 0.
//   node dev/tools/run.mjs dev/scenarios/birth-beats.js --size 1280x720 [--arg hero=clyde] [--arg pencil=0] [--arg at=7.4,8.6,12.8,15.5]
// → dev/shots/birth_<hero>_<pencil>_<t>.png
const hero = ARGS.hero || 'clyde', str = ARGS.pencil == null ? 100 : +ARGS.pencil, AT = String(ARGS.at || '6.2,7.6,8.7,12.9,15.6').split(',').map(Number);
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('pencil', str); Settings.set('hero', hero); Player.setHero(hero, true);
Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth'));
const out = [], info = {};
for (const t of AT) { const M = Prologue.M; if (!M || M.def.id !== 'birth') { info.missed = t; break; } __run(Math.max(0, t - M.t)); const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); const n = `birth_${hero}_${str}_${Math.round(t * 10)}`; await __shot(n); out.push(n); info[t] = { t: +M.t.toFixed(2), open: +M.f.open.toFixed(2), slide: +M.f.slide.toFixed(2), pov: M.f.pov }; }
await Promise.all(window.__shots);
return { out, info, errs: __errs.slice(0, 5) };
