// One memory of the prologue, straight in: frames at given times, with a script of keys.
//   node dev/tools/run.mjs dev/scenarios/prologue-at.js --arg mem=steps --arg hero=clyde --arg at=1,4,8 --arg keys=KeyW+KeyD
const hero = ARGS.hero || 'clyde', id = ARGS.mem || 'steps', at = String(ARGS.at || '1,3').split(',').map(Number), keys = ARGS.keys ? String(ARGS.keys).split('+') : [];
Settings.set('storyPrologue', true); Player.setHero(hero, true);
Prologue.start(); Prologue.hero = hero; const i = MEMORIES.findIndex((m) => m.id === id); Prologue.go(i); __run(0.1);
for (const k of keys) hold(k, true);
let t = 0; const out = { frames: [] };
for (const a of at) { __run(Math.max(0.02, a - t)); t = a; await __shot(`proat_${id}_${hero}_${a}`); const M = Prologue.M; out.frames.push({ t: a, mem: M ? M.def.id : null, me: M && M.me ? [+M.me.x.toFixed(2), +M.me.y.toFixed(2), +M.me.z.toFixed(2)] : null, f: M ? Object.fromEntries(Object.entries(M.f).filter(([k, v]) => typeof v === 'number' || typeof v === 'string').map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])) : null }); }
for (const k of keys) hold(k, false);
out.errs = __errs.slice(0, 3); out.state = Game.state;
return out;
