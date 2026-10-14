// CS-234: real prop fragments, plus a clearly labelled controlled transfer between three pieces.
Variant.set('embodiedMaterials', 'B'); Variant.set('embodiedImpact', 'B');
Game.startPlayground(9); __run(0.3); Dojo.clear(); place(-95, 7, 0);
const result = { materials: {}, chain: {}, sounds: {}, errors: [] }, collide = MaterialMotion.collide, say = Sound.say;
Sound.say = function (name, o) { if (/^(scrape|roll)_/.test(name)) result.sounds[name] = (result.sounds[name] || 0) + 1; return say.call(this, name, o); };
let contacts = 0, wakes = 0, limits = 0;
MaterialMotion.collide = function (a, b) { const sleeping = (a.rest ? 1 : 0) + (b.rest ? 1 : 0), r = collide.call(this, a, b); if (r) { contacts++; wakes += sleeping - (a.rest ? 1 : 0) - (b.rest ? 1 : 0); } return r; };
try {
  window.__cells = [];
  for (const kind of ['crate', 'pot', 'vent', 'tiles', 'pillar']) {
    Breakables.chunks.length = 0; contacts = wakes = limits = 0;
    const b = Breakables.add(kind, -95, Player.y, 4, 0); Breakables.breakIt(b, 1, 0, true); World.index();
    __cam([-94, Player.y + 2.4, 8], [-94, Player.y + 0.4, 4]);
    for (let t = 0; t < 5; t++) { __run(t ? 0.25 : 1 / 60, () => { if (MaterialMotion.stats.limited) limits++; }); Game.draw(0); __cell(`${b.K.mat} ${t * 250}ms`, -94, Player.y + 0.6, 4, 400); }
    __run(4); result.materials[b.K.mat] = { pieces: Breakables.chunks.length, resting: Breakables.chunks.filter(c => c.rest).length, contacts, wakes, budgetFrames: limits };
  }
  await __sheet('embodied_rubble_materials', 5); window.__cells = []; Breakables.chunks.length = 0; contacts = wakes = 0;
  for (const [i, x] of [-95.6, -95, -94.75].entries()) {
    Breakables.spawnChunk(x, Player.y + 0.1, 4, i ? 0 : 5, 0, 0, .2, .2, .2, '#ffb070', !!i);
    const c = Breakables.chunks.at(-1); c.q.identity(); c.w.fill(0); c.material = 'metal'; c.age = 1;
  }
  __cam([-94.8, Player.y + 1.8, 6.5], [-94.8, Player.y + .1, 4]);
  for (let t = 0; t < 8; t++) { __run(t ? .07 : 1 / 120); __cam(t < 4 ? [-94.8, Player.y + 1.8, 6.5] : [-94.8, Player.y + 3, 4.01], [-94.8, Player.y + .1, 4]); Game.draw(0); __cell(`controlled chain ${t * 70}ms ${t < 4 ? 'side' : 'above'}`, -94.8, Player.y + .2, 4, 400); }
  result.chain = { contacts, wakes, positions: Breakables.chunks.map(c => [c.x, c.y, c.z]) }; await __sheet('embodied_rubble_chain', 4);
} finally { MaterialMotion.collide = collide; Sound.say = say; __cam(null); }
result.errors = __errs; return result;
