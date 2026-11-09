// The birth on the sheet, shot by shot (CS-030, HQ 2026-11-09: the shot recomposed, the dad's two gestures, the colour flood on the hold and
// its recede by the steps): the montage's birth from its join, a frame at each memory time in --arg at (M.t, default the beats), and the
// song's clock at the flood, the HELLO and the cut, so the slot's fit is read, not guessed.
//   node dev/tools/run.mjs dev/scenarios/birth-sheet.js --size 1280x720 [--arg hero=vee] [--arg at=7,9.9,11.4,13.6,15.4,16.4]
// → dev/shots/birth_<hero>_<t>.png
return (async () => {
const hero = ARGS.hero || 'vee', T = String(ARGS.at || '7,9.9,11.4,13.4,15.0,15.6,16.3,17.1').split(',').map(Number);
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('pencil', ARGS.pencil == null ? 100 : +ARGS.pencil); Settings.set('hero', hero); Player.setHero(hero, true);
Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth'));
const until = (fn, max = 60) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
until(() => Prologue.M && Prologue.M.def.id === 'birth', 30);
const M = Prologue.M, out = [], ev = {}, note = () => { const f = M.f, m = +(Descent.montageT(M) || 0).toFixed(2);
  if (f.cal > 0 && ev.found == null) ev.found = { t: +M.t.toFixed(2), song: m }; if (f.hello && ev.hello == null) ev.hello = { t: +M.t.toFixed(2), song: m };
  if (Pencil.flood && Pencil.flood.r >= 1.45 && ev.peak == null) ev.peak = { t: +M.t.toFixed(2), song: m }; };
for (const t of T) { while (Prologue.M === M && M.t < t) { __run(1 / 60); note(); } if (Prologue.M !== M) break;
  const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); const n = `birth_${hero}_${String(t).replace(".", "_")}`; await __shot(n);
  out.push({ n, t: +M.t.toFixed(2), song: +(Descent.montageT(M) || 0).toFixed(2), cal: +M.f.cal.toFixed(2), flood: Pencil.flood ? +Pencil.flood.r.toFixed(2) : 0, hello: !!M.f.hello, pov: !!M.f.pov }); }
let g = 0; while (Prologue.M === M && g++ < 600) { __run(1 / 60); note(); } ev.cut = { t: +M.t.toFixed(2), song: +(Descent.montageT(M) || 0).toFixed(2), next: Prologue.M && Prologue.M.def.id, floodAtCut: Pencil.flood ? +Pencil.flood.r.toFixed(2) : 0 };
await Promise.all(window.__shots || []);
return { out, ev, slot: Descent.SLOTS.birth, errs: __errs.slice(0, 3) };
})();
