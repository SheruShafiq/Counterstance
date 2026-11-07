// The montage on the sheet (CS-030, the pencil look, js/pencil.js): the push into the window, then every memory at its key moment, from the
// game's own camera, with the pencil at --arg pencil=100 (default) or 0 (today's look); --arg time=1 times frames with it on and off (gl.finish).
//   node dev/tools/run.mjs dev/scenarios/pencil-ages.js --size 1280x720 [--arg hero=vee] [--arg pencil=100] [--arg at=steps:4,robot:3] [--arg time=1] [--arg phone=1]
//   [--arg only=walk] jumps straight to one memory (no dive) · [--arg debug=1] draws the edge texture itself (thin, fat, the lit detail) · [--arg stop=walk] stops there for --screenshot
// → dev/shots/pencil_<hero>_<pencil>_<id>.png (window_a, window_b, birth, steps, vending, robot, walk, proposal, wedding, wedding2, present);
// a sheet of them: docs/guide/cinematics.md §8. The song isn't played (window.__nosong): the slots run on each memory's own clock.
const hero = ARGS.hero || 'vee', str = ARGS.pencil == null ? 100 : +ARGS.pencil, AT = { birth: 3.5, steps: 4, vending: 4, robot: 3.5, walk: 4, proposal: 4, wedding: 12 };
String(ARGS.at || '').split(',').filter(Boolean).forEach((p) => { const [k, v] = p.split(':'); AT[k] = +v; });
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
if (ARGS.before) { for (const [, h] of Pencil.HAND) { h.form = 0; h.crease = 0; } Object.assign(Pencil.HAND.find(([a]) => a === 13.9)[1], { tone: 0.1, hatch: 0.4, toneCol: [90, 100, 120], pools: 0.55 }); } // (--arg before=1: the hands as they were before the form pass, 2026-11-04)
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('pencil', str); Settings.set('hero', hero); Player.setHero(hero, true);
const out = [], info = {}, shot = async (name) => { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); const n = `pencil_${hero}_${str}${ARGS.before ? '_before' : ''}_${name}`; await __shot(n); out.push(n); info[name] = { mem: Prologue.M && Prologue.M.def.id, t: Prologue.M && +Prologue.M.t.toFixed(2), age: Pencil.age == null ? null : +Pencil.age.toFixed(2), P: Pencil.P == null ? null : +Pencil.P.toFixed(2), live: Pencil.live }; };
const until = (fn, max = 120) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
Prologue.start(); Prologue.hero = hero; window.__pencilDebug = !!ARGS.debug; // (the edge texture itself; pencil.js honours it under the harness only)
if (ARGS.only) { for (const k of Object.keys(AT)) if (k !== ARGS.only) delete AT[k]; Prologue.go(MEMORIES.findIndex((m) => m.id === ARGS.only)); }
else { // the white, the dive, the windows' own fall, the pick (as the player's press makes it), the push into the chosen window: the sheet whites in
  until(() => Prologue.M && Prologue.M.f.dv && Prologue.M.f.dv.ready, 5); until(() => Prologue.M && Prologue.M.t >= Descent.T + 4.8, 40);
  { const M = Prologue.M; M.f.picked = hero; Player.setHero(hero, true); } __run(0.6); await shot('window_a'); __run(0.5); await shot('window_b'); }
for (const id of Object.keys(AT)) {
  if (!until(() => Prologue.M && Prologue.M.def.id === id, 70)) { info['missed_' + id] = Prologue.M && Prologue.M.def.id; break; }
  __run(AT[id]); await shot(id);
  if (ARGS.stop === id) { await Promise.all(window.__shots); return { out, info, stopped: id }; } // (stops mid-montage: run.mjs --screenshot then takes the page with its text on the sheet)
  if (id === 'wedding') { __run(28); await shot('wedding2'); }
  if (ARGS.time && id === (ARGS.timeAt || 'walk')) { // the frames' cost, the pencil on and off, in turns (gl.finish: the GPU's time in the frame too); the medians, so the memory's own phases don't tilt it
    const gl = R.renderer.getContext(), ms = { on: [], off: [] }; for (let r = 0; r < 6; r++) for (const k of ['on', 'off']) { Settings.set('pencil', k === 'on' ? str || 100 : 0); __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); } Settings.set('pencil', str);
    const med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, mn = (a) => +Math.min(...a).toFixed(2);
    info.cost = { on: med(ms.on), off: med(ms.off), onMin: mn(ms.on), offMin: mn(ms.off), programs: R.renderer.info.programs.length, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
  }
}
if (!ARGS.only) { until(() => !Prologue.live, 70); __run(1.2); await shot('present'); }
await Promise.all(window.__shots);
return { out, info, errs: __errs.slice(0, 5) };
