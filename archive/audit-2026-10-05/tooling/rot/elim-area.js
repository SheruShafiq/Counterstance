const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Level 3 (CS-155, 2026-10-01): does the slam take everyone around, does a guard break, can you leave it, can the stick steer it?
// node dev/tools/run.mjs dev/scenarios/elim-area.js [--arg shots=1]
const setup = () => {
  Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  place(-95, 7, Math.PI); Player.hp = Player.maxHp; __run(0.3);
};
const spawn = (dx, dz, guard = false) => { const e = Enemies.spawn('ronin', Player.x + dx, Player.z + dz, { spawn: 'none' }); e.hp = e.maxHp = 2000; e.cooldown = 99; if (!guard) e.guards = () => false; return e; };
const charge = (e) => { Player.yaw = Math.atan2(e.x - Player.x, e.z - Player.z); Cam.yaw = Player.yaw + Math.PI; hold('Mouse0', true); Input.mouse.b[0] = true; __run(1.5); hold('Mouse0', false); Input.mouse.b[0] = false; };
const out = {};
// 1. a crowd: the target ahead, four around it; who takes what
setup(); const t = spawn(0, -4, true), others = [spawn(2.5, -4), spawn(-2.5, -4.5), spawn(0, -7), spawn(3, -1)];
const all = [t, ...others], hp0 = all.map((e) => e.hp); let states = [], sawBroken = false;
charge(t); const shots = ARGS.shots === 1;
let k = 0; __run(3, (i) => { if (!states.length || states[states.length - 1] !== Player.state) states.push(Player.state); if (t.state === 'broken') sawBroken = true; if (shots && Player.state === 'elim' && i % 6 === 0 && k++ < 30) __cell(`${(i / 60).toFixed(2)} s`, Player.x, Player.y + 1, Player.z, 700); return states.includes('elim') && Player.state === 'free'; });
if (shots) await __sheet('elim_area', 6);
out.crowd = all.map((e, i) => Math.round(hp0[i] - e.hp)); out.states = states.join('>'); out.guardBroken = sawBroken;
// 2. leave it: a dash 0.2 s in ends the combo
setup(); const d = spawn(0, -4); charge(d); __run(0.2); tap('ShiftLeft'); __run(0.05); out.dashOut = Player.state;
// 3. steer it: a second enemy off to the right; the stick toward it during the combo moves the next blink there
setup(); const a = spawn(0, -4), b = spawn(6, -4); charge(a); let hitB = false; const hb = b.hp;
hold('KeyD', true); __run(1.2, () => { if (b.hp < hb) hitB = true; }); hold('KeyD', false); __run(1.5);
out.steeredToSecond = hitB; out.errs = __errs.slice(0, 5);
return out;
