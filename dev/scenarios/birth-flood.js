// The birth's colour flood (CS-030 E): the baby's eyes, grey on the sheet, find its mother's face and the colour floods out from her face.
//   node dev/tools/run.mjs dev/scenarios/birth-flood.js --size 1280x720 [--arg hero=vee] [--arg tag=after] [--arg at=0.2,0.5,0.9,1.4,2.4]
// → dev/shots/flood_<hero>_<tag>_<pov|cal ms>.png: one frame before the gaze is held, then frames at those seconds after the calibration starts
const hero = ARGS.hero || 'vee', tag = ARGS.tag || 'now', AT = String(ARGS.at || '0.2,0.5,0.9,1.4,2.4').split(',').map(Number), out = [];
window.__descent = true; window.__nosong = true; Settings.set('storyPrologue', true); Settings.set('pencil', ARGS.pencil == null ? 100 : +ARGS.pencil); Settings.set('hero', hero); Player.setHero(hero, true);
const shot = async (name) => { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); const n = `flood_${hero}_${tag}${ARGS.pencil === '0' || ARGS.pencil === 0 ? '_3d' : ''}_${name}`; await __shot(n); out.push(n); };
const until = (fn, max = 60) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth'));
until(() => Prologue.M && Prologue.M.def.id === 'birth' && Prologue.M.f.pov, 30); __run(1.0); await shot('pov');
const f = Prologue.M.f; until(() => f.cal > 0, 3); let t = 0;
for (const a of AT) { __run(Math.max(0, a - t)); t = a; await shot('cal' + Math.round(a * 1000)); }
await Promise.all(window.__shots || []); const v = (p) => p && [p.x, p.y, p.z].map((n) => +n.toFixed(2));
return { out, cal: +f.cal.toFixed(2), momHead: v(f.mom.J.head), momFace: v(f.mom.J.faceF), momHip: v(f.mom.J.hip), dadHead: v(f.dad.J.head), dadHands: v(f.dad.J.haR), cam: v(R.camera.position), O: v(Prologue.M.O), filter: document.getElementById('gl').style.filter };
