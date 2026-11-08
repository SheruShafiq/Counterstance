// The push into the window (CS-030 D, js/pencil.js uWipe): the paper laid over the last colour frame in strokes, frames at the push's own
// clock (the windows' f.T after the pick; the paper from 0.25 s to 1.35 s).
//   node dev/tools/run.mjs dev/scenarios/paper-wipe.js --size 1280x720 [--arg hero=vee] [--arg at=0.4,0.6,0.8,1.0,1.2]
const hero = ARGS.hero || 'vee', at = String(ARGS.at || '0.4,0.6,0.8,1.0,1.2').split(',').map(Number);
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('pencil', 100); Settings.set('hero', hero); Player.setHero(hero, true);
const until = (fn, max = 60) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
Prologue.start(); Prologue.hero = hero;
until(() => Prologue.M && Prologue.M.f.dv && Prologue.M.f.dv.ready, 5); until(() => Prologue.M && Prologue.M.t >= Descent.T + 4.8, 40);
{ const M = Prologue.M; M.f.picked = hero; Player.setHero(hero, true); }
const out = [];
for (const a of at) { until(() => !Prologue.M || Prologue.M.def.id !== 'windows' || Prologue.M.f.T >= a, 5); const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height);
  const n = `wipe_${hero}_${String(a).replace('.', '')}`; await __shot(n); out.push({ n, mem: Prologue.M && Prologue.M.def.id, T: Prologue.M && Prologue.M.f.T && +Prologue.M.f.T.toFixed(2), P: +Pencil.P.toFixed(2) }); }
await Promise.all(window.__shots || []);
return { out, errs: __errs.slice(0, 5) };
