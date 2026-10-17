// The determinism fight, run again and again after another check, with Impact composition → Directed and Rubble contacts → By material on
// (CS-234, 2026-10-17): every frame of each run traced (the simulation's dice, the bodies, the rubble, the impact pool), and the first frame
// where two runs part named with what parted first (and who drew the simulation's dice on it). It found the "embodied leak" was the game
// loop's: on frame 236 one run took one fixed step and the other two (Game.acc's float dust, game.js; the check `stepDust`).
//   node dev/tools/run.mjs dev/scenarios/embodied-leak.js [--arg pre=parry] [--arg then=abilities] [--arg runs=4] [--arg impact=B] [--arg materials=B]
await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now());
// (pre: checks run first on the defaults; then: checks run with the two options on, as the old embodiedLeak check ran the abilities check)
const list = (v) => String(v).split(',').filter(Boolean), pre = list(ARGS.pre ?? 'parry'), then = list(ARGS.then ?? 'abilities'), runs = ARGS.runs || 4;
for (const n of pre) await window.__runCheck(n, false);
Variant.set('embodiedImpact', ARGS.impact || 'B'); Variant.set('embodiedMaterials', ARGS.materials || 'B'); Settings.v.breakables = true;
for (const n of then) await window.__runCheck(n, false);
const face = (e) => { Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); Player.yaw = Cam.yaw + Math.PI; };
// (the checks' fresh() and detPlay, with a trace per frame)
const fresh = () => {
  if (Game.release) Game.endCounter();
  Game.startPlayground(9); __run(0.6);
  for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
  __run(0.1); place(-95, 0, 0); Combat.debt = 0; Player.maxHp = Player.hp = 1e6; window.__auto = false;
  for (const k in HEROES) if (HEROES[k].reset) HEROES[k].reset(Player);
  return Player;
};
const r4 = (v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v;
const play = () => {
  let s = 4242; const rnd = Math.random; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const start = { Sim: Sim.s, chunks: Breakables.chunks.length, serial: ImpactScore.serial, clock: r4(ImpactScore.clock), seed: ImpactScore.seed };
  const P = fresh(); const a = Enemies.spawn('ronin', P.x + 1, P.z + 3, { spawn: 'none' }), b = Enemies.spawn('brute', P.x - 2, P.z + 4, { spawn: 'none' });
  a.hp = a.maxHp = b.hp = b.maxHp = 1e4; face(a); window.__auto = true;
  const begun = { Sim: Sim.s, chunks: Breakables.chunks.length, serial: ImpactScore.serial, clock: r4(ImpactScore.clock), rand: s };
  const T = []; let draws = [];
  // (who drew the simulation's dice this frame: the first line of game code under Sim.next on the stack)
  const next = Sim.next; Sim.next = function () { const L = String(new Error().stack).split('\n').slice(2).filter((l) => /\/js\//.test(l)).slice(0, 3).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, '')); draws.push(L.join(' < ')); return next.call(this); };
  __run(6, (i) => {
    if (i % 20 === 0) tap('Mouse0');
    T.push({ i, Sim: Sim.s, mr: s, P: [P.x, P.z, P.vx, P.vz, P.state].map(r4).join(' '), a: [a.x, a.z, a.state, a.hp].map(r4).join(' '), b: [b.x, b.z, b.state, b.hp].map(r4).join(' '),
      chunks: Breakables.chunks.length, moving: Breakables.chunks.filter((c) => !c.rest).length, serial: ImpactScore.serial, sounds: ImpactScore.stats.sounds, stop: r4(Time.hitstop), real: r4(Time.real), game: r4(Time.game), draws: draws.join(' | '), props: Props.flying.map((f) => [f.b.id, f.b.x, f.b.y, f.b.z, f.vx, f.vy, f.vz, f.t].map(r4).join(' ')).join(' / '), steps: Perf.steps, acc: Game.acc, hs: Time.hitstop, slow: Time.slow, amb: Time.ambient, dtRaw: Game.dtRaw, boxes: World.boxes.length, alive: Breakables.list.filter((q) => q.alive).length }); draws = [];
  });
  Sim.next = next;
  window.__auto = false; Math.random = rnd;
  return { start, begun, end: [P.x, P.z, P.hp, a.hp, b.hp, a.x, b.z, Combat.debt, Combat.stats.parries].map((v) => Math.round(v * 1000) / 1000).join(' '), T };
};
const R = []; for (let k = 0; k < runs; k++) R.push(play());
const part = (x, y) => {
  for (let i = 0; i < Math.min(x.T.length, y.T.length); i++) {
    const p = x.T[i], q = y.T[i], keys = Object.keys(p).filter((k) => !['real', 'game', 'draws', 'mr', 'acc', 'hs', 'dtRaw', 'amb'].includes(k) && p[k] !== q[k]);
    if (keys.length) return { frame: i, keys, was: Object.fromEntries(keys.map((k) => [k, [p[k], q[k]]])), draws: [p.draws, q.draws], before: i ? Object.fromEntries(Object.keys(p).map((k) => [k, [x.T[i - 1][k], y.T[i - 1][k]]])) : null };
  }
  return null;
};
const out = { pre, then, ends: R.map((r) => r.end), starts: R.map((r) => r.start), begun: R.map((r) => r.begun) };
for (let k = 1; k < runs; k++) out['part' + k + (k + 1)] = part(R[k - 1], R[k]);
return out;
