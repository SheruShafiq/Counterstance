// Levels 1 and 2 as a pair (CS-218, 2026-10-05): level 2's spray of light tags whoever it touches; level 1 then chains through them.
// A contact sheet from the play camera: node dev/tools/run.mjs dev/scenarios/light-chain.js  → dev/shots/light_chain.png
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; place(-95, 7, Math.PI); __run(0.3);
const sp = (dx, dz) => { const e = Enemies.spawn('ronin', Player.x + dx, Player.z + dz, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; return e; };
const es = [sp(-1, -6), sp(2.5, -8), sp(-3, -10), sp(1, -12)]; Player.yaw = Math.PI; Cam.yaw = 0; __run(0.1);
const mouse = (on) => { hold('Mouse0', on); Input.mouse.b[0] = on; };
let k = 0; const cell = (i) => { if (i % 3 === 0 && k++ < 36) __cell(`${Player.state} ${(i / 60).toFixed(2)}`, Player.x, Player.y + 1, Player.z - 4, 900); };
mouse(true); __run(3, () => Player.state === 'iaiCharge' && Player.iaiLevel >= 2); mouse(false); __run(0.4, cell);
const tagged = es.filter((e) => e.lightTag).length;
mouse(true); __run(3, () => Player.state === 'iaiCharge' && Player.iaiLevel >= 1); mouse(false); __run(0.8, cell);
await __sheet('light_chain', 6);
return { tagged, cut: es.map((e) => Math.round(e.maxHp - e.hp)), errs: __errs.slice(0, 3) };
