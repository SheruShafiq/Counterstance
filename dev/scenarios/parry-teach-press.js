// The parry teach's stop never eats a press (HQ, 2026-11-05, after the approved clyde-parry shot froze with no parry): every stop (0.13, 0.08,
// 0.04 s before contact), a press on its first frame, 0.5 s in and 3 s in, and one pressed 50 ms before the stop (the buffer), each must
// parry. Also the held frame, 3D only, to see what the stop draws: dev/shots/parry_teach_held.png
//   node dev/tools/run.mjs dev/scenarios/parry-teach-press.js
const P = Player, out = [];
ParryTeach.off = false; Settings.set('hints', true);
let E;
const fresh = (stops) => { ParryTeach._n = { stops, parries: 0 }; __reseed(3); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('clyde', true); place(-95, 7, 0); P.hp = P.maxHp = 999; __run(0.5); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.12; __run(0.3);
  E = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.3, P.z + Math.cos(P.yaw) * 2.3, { spawn: 'none' }); E.hp = E.maxHp = 9999; E.cooldown = 0.3; };
let shot = null;
for (const stops of [0, 1, 2]) for (const wait of ['early', 0, 0.5, 3]) {
  fresh(stops); const hp0 = P.hp, par0 = Combat.stats.parries; let stopped = false;
  if (wait === 'early') {
    // the press 50 ms (real) before the stop: run to 50 ms short of where it would stop, press, run on
    __run(10, () => E.atk && E.atk.teach && E.atk.next === 0 && E.atk.t >= E.atk.def.hits[0].t - E.atk.teach.stop - 0.05); tap('Mouse2');
    __run(0.6, () => { if (ParryTeach.held) stopped = true; return ParryTeach.held; });
    // still up at contact: no stop, it parries; up too early (the 0.13 stop: 180 ms out, the window 150): the stop forgives it and waits for the press
    if (ParryTeach.held) { tap('Mouse2'); __run(0.6); }
  } else {
    __run(10, () => ParryTeach.held || (E.atk && E.atk.next > 0)); stopped = !!ParryTeach.held;
    if (wait) __run(wait);
    if (stops === 0 && wait === 0.5 && !shot) { const gl = document.getElementById('gl'); shot = fetch('/shot?name=parry_teach_held', { method: 'POST', body: gl.toDataURL('image/png') }); }
    tap('Mouse2'); __run(0.6);
  }
  out.push({ stop: PT.STOPS[stops], press: wait === 'early' ? '50 ms before' : wait + ' s in', stopped, held: !!ParryTeach.held, parried: Combat.stats.parries > par0, hit: P.hp < hp0 });
}
ParryTeach.off = true; await shot;
return { all: out.every(r => r.parried && !r.hit && !r.held), rows: out.map(r => `${r.stop} ${r.press}: ${r.stopped ? 'stopped' : 'no stop'} ${r.parried ? 'PARRIED' : 'NOT PARRIED'}${r.hit ? ' HIT' : ''}${r.held ? ' STILL HELD' : ''}`), errs: __errs.slice(0, 3) };
