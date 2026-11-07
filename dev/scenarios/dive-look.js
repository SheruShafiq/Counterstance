// New Game's dive beside the opening shot (CS-030, the prologue lane, HQ's reset 2026-11-07, FB-1213: "isn't very visually nearly as cool as our
// opening shot"): frames at the seconds listed from the dive's start (--arg at=0.5,2,4 ...), the HUD cleared; ARGS.tag names them.
//   node dev/tools/run.mjs dev/scenarios/dive-look.js --size 1280x720 --arg at=0.5,1.5,3,5,8,10.5,12.5 --arg tag=head
return (async () => {
window.__descent = true; Settings.set('storyPrologue', true);
const at = String(ARGS.at || '0.5,1.5,3,5,8,10.5,12.5').split(',').map(Number), tag = ARGS.tag || 'now', out = [];
Descent.prepare(); Prologue.start(); let t = 0;
for (const a of at) {
  while (t < a - 1e-6) { __run(1 / 30); t += 1 / 30; if (Prologue.M && Prologue.M.f.dv && !Prologue.M.f.dv.ready) await new Promise((r) => __realTimeout(r, 50)); }
  { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); }
  out.push({ t: +t.toFixed(2), mem: Prologue.M && Prologue.M.def.id }); await __shot(`dive_${tag}_${String(Math.round(a * 10)).padStart(3, '0')}`);
}
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
})();
