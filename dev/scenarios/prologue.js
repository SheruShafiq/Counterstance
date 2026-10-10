// The prologue (prologue.js), start to finish: the windows, then each memory played by a simple script (or skipped), frames of each,
// and what state each ended in. Ends in the campaign at Chapel Square.
//   node dev/tools/run.mjs dev/scenarios/prologue.js [--arg hero=clyde|vee] [--arg skip=birth,steps]
const out = { mem: [] }, hero = ARGS.hero || 'clyde', skip = ARGS.skip ? String(ARGS.skip).split(',') : [];
Settings.set('storyPrologue', true);
Campaign.start(); __run(0.5);
const M = () => Prologue.M, name = () => (M() ? M().def.id : 'none'), shot = async (n) => { await __shot(`pro_${hero}_${n}`); };
const until = (fn, max) => { let t = 0; while (!fn() && t < max) { __run(0.25); t += 0.25; } return t; };
const log = (extra = {}) => out.mem.push({ id: name(), t: M() ? +M().t.toFixed(1) : null, done: M() ? M().done : null, errs: __errs.length, ...extra });
// the windows
__run(5); hold(hero === 'clyde' ? 'KeyA' : 'KeyD', true); __run(0.2); hold(hero === 'clyde' ? 'KeyA' : 'KeyD', false); __run(0.3); await shot('w'); tap('Space'); __run(3.2); log({ hero: Prologue.hero });
const play = {
  birth: async () => { __run(2); tap('Space'); __run(2); M().f.gaze = 1.3; __run(4.5); },
  steps: async () => { if (hero === 'clyde') { hold('KeyW', true); hold('KeyD', true); until(() => M().f.fallT >= 0, 20); hold('KeyW', false); hold('KeyD', false); } else { hold('KeyD', true); __run(3); hold('KeyD', false); } until(() => M().done, 25); },
  vending: async () => { const me = M().me, sp = hero === 'clyde' ? M().f.portAt : M().f.sideAt; until(() => { const d = Math.hypot(me.x - sp.x, me.z - sp.z); if (d < 0.4) return true; Input.touchStick = [0, 0]; const f = new V3().subVectors(Cam.look, Cam.pos); f.y = 0; f.normalize(); const r = new V3(-f.z, 0, f.x), dx = sp.x - me.x, dz = sp.z - me.z; Input.touchStick = [(dx * r.x + dz * r.z) / d, (dx * f.x + dz * f.z) / d]; return false; }, 15); Input.touchStick = [0, 0]; hold('KeyF', true); until(() => M().f.phase === 'run', 12); hold('KeyF', false); await shot('vend_run0'); hold('KeyW', true); until(() => M().f.slow, 25); hold('KeyW', false); await shot('vend_end'); until(() => M().done, 8); },
  robot: async () => { __run(4); await shot('robot'); until(() => M().f.end >= 0 || !Enemies.list.length, 6); const e = Enemies.list.find((q) => q.type === 'brute'); if (e) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'cut' }); until(() => M().done, 10); },
  walk: async () => { hold('KeyW', true); __run(4); await shot('walk'); until(() => M().f.phase !== 'walk', 40); hold('KeyW', false); if (hero === 'vee') tap('KeyF'); __run(2); await shot('walk_catch'); until(() => M().done, 15); await shot('walk_stars'); },
  proposal: async () => { hold('KeyW', true); until(() => Math.hypot(M().f.clyde.x - M().f.vee.x, M().f.clyde.z - M().f.vee.z) < 1.5, 20); hold('KeyW', false); __run(1); if (hero === 'vee') tap('KeyF'); __run(2); await shot('prop_kneel'); if (hero === 'clyde') tap('KeyF'); __run(2); await shot('prop_spin'); until(() => M().done, 12); },
  wedding: async () => { hold('KeyW', true); until(() => M().f.phase !== 'aisle', 30); hold('KeyW', false); await shot('wed_vows'); until(() => M().f.line === 2, 20); tap('KeyF'); until(() => M().f.phase === 'out', 15); hold('KeyW', true); until(() => !Prologue.live || M().done, 25); hold('KeyW', false); },
};
for (const id of ['birth', 'steps', 'vending', 'robot', 'walk', 'proposal', 'wedding']) {
  until(() => name() === id || !Prologue.live, 8);
  if (name() !== id) { log({ expected: id }); break; }
  if (skip.includes(id)) { Prologue.skip(); log({ skipped: true }); __run(2.6); continue; }
  __run(1.2); await play[id](); log();
  until(() => name() !== id || !Prologue.live, 6);
}
__run(2); await shot('chapel_square');
out.end = { live: Prologue.live, mode: Game.mode, state: Game.state, place: Campaign.place, clock: Campaign.clockText(), P: [+Player.x.toFixed(1), +Player.z.toFixed(1)], scale: Player.scale, hero: Player.hero };
out.errs = __errs.slice(0, 4);
return out;
