// The newborn in the birth's own light (CS-030, HQ 2026-11-04: "judge them in the birth scene's own light, not in clay"): the memory played
// as itself (no montage: the game's look, the scene's own camera), frames at the seconds listed (--arg at=9,13,14) and one close on the baby
//   node dev/tools/run.mjs dev/scenarios/birth-baby.js --size 1280x720 --arg hero=clyde   → dev/shots/birth_baby_<hero>_<t>.png
return (async () => {
const hero = ARGS.hero || 'clyde', at = String(ARGS.at || '9,13,14').split(',').map(Number); Settings.set('storyPrologue', true); Player.setHero(hero, true);
Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth')); let t = 0; const out = [];
for (const a of at) { while (t < a) { __run(1 / 30); t += 1 / 30; } const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); await __shot(`birth_baby_${hero}_${a}`); out.push(a); }
{ const b = Prologue.M.f.baby, c = R.camera, p = c.position.clone(), q = c.quaternion.clone(), h = b.J.head; c.position.set(h.x + 0.35, h.y + 0.12, h.z + 0.35); c.lookAt(h.x, h.y - 0.05, h.z); c.updateMatrixWorld(); Game.draw(0); await __shot(`birth_baby_${hero}_close`); c.position.copy(p); c.quaternion.copy(q); }
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 3) };
})();
