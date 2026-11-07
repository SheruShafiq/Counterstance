// New Game from the title's menu into the dive, stopped --arg at=<seconds after the press>, for a whole-page capture (the title's own canvas
// is over the game until its Pluto dissolves into the dive: HQ's reset 2026-11-07, FB-1213, no white cut). Returns what was on screen.
//   node dev/tools/run.mjs dev/scenarios/dive-handoff.js --size 1280x720 --arg at=2.5 --screenshot handoff_25
return (async () => {
window.__descent = true; Settings.set('storyPrologue', true); const P = window.__titleIntro;
try { localStorage.setItem('cs3_titleSeen', '1'); } catch (e) { /* blocked */ }
Game.toTitle(); __run(0.2); if (typeof WhatsNew !== 'undefined') WhatsNew.close(); Descent.prepare();
P.restart(true); Title.boot('agent'); P.draw(5); const ready = Menu.ready; Menu.ready = true; for (let i = 0; i < 20 && P.get().state !== 'menu'; i++) { Title.ui('Space'); __run(0.3); await new Promise((r) => __realTimeout(r, 100)); P.draw(2); } P.draw(30); await new Promise((r) => __realTimeout(r, 3000)); P.draw(10);
const st0 = P.get().state; Title.ui('Enter'); const at = +ARGS.at || 0; let t = 0, rel = null;
while (t < at) { P.draw(1); __run(1 / 60); t += 1 / 60; if (Prologue.M && Prologue.M.f.dv && !Prologue.M.f.dv.ready) await new Promise((r) => __realTimeout(r, 30)); if (rel == null && Prologue.M && Prologue.M.f.dv && Prologue.M.f.dv.released) rel = +t.toFixed(2); }
P.finish(); if (Prologue.M) await __shot('handoff_3d'); await Promise.all(window.__shots || []); // (the game's canvas drawn now: the page capture shows it under the HTML)
return { st0, ready, t: +t.toFixed(2), released: rel, mem: Prologue.M && Prologue.M.def.id, diveT: Prologue.M && +Prologue.M.t.toFixed(2), titleCovers: Title.covers(), errs: __errs.slice(0, 3) };
})();
