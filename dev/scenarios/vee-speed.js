// Vee's speed hits, a prototype (CS-224, 2026-10-07; the user: "the faster you come into enemies the more it delivers"): what a press
// of attack does at speed, off (as she is) and on (Try options → Vee → Speed hits). The ground: Vee rushing along +z at a set speed
// into a line of four (2 m apart, from 4 m ahead) and one off to the side; per speed, what she did, the damage each took, how far they
// flew, the speed she came out with. The air: 3 m up at a set speed over a ring of four, attack held a second. A sheet of the 30 m/s
// slash-through and of the beyblade. dev/shots/veespeed[_name].png
//   node dev/tools/run.mjs dev/scenarios/vee-speed.js [--arg name=x]
const P = Player, keep = Variant.get('veeSpeed');
Game.startPlayground(9); __run(0.4); P.setHero('vee', true); __run(0.2); window.__cells = [];
const clear = () => Enemies.reset();
const dummy = (x, z) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; return e; };
const snap = (S, x0, z0) => Object.fromEntries(Object.entries(S).map(([k, e]) => [k, { hp: e.hp, x: e.x, z: e.z }]));
const report = (S, before) => Object.fromEntries(Object.entries(S).map(([k, e]) => [k, `−${Math.round(before[k].hp - e.hp)}, moved ${Math.hypot(e.x - before[k].x, e.z - before[k].z).toFixed(1)} m`]));
const shoot = (label, T) => { const yaw = P.yaw - Math.PI / 2; R.camera.position.set(T[0] + Math.sin(yaw) * 9, T[1] + 1.6, T[2] + Math.cos(yaw) * 9); R.camera.lookAt(T[0], T[1], T[2]); R.camera.updateMatrixWorld(); Game.draw(0); __cell(label, T[0], T[1], T[2], 420); };
const ground = (mode, v, sheet) => {
  Variant.set('veeSpeed', mode); clear(); place(-95, 0, 0); P.yaw = 0; P.state = 'free'; P.vx = P.vz = 0; __run(0.1);
  const x = P.x, z = P.z, S = { E1: dummy(x, z + 4), E2: dummy(x + 0.6, z + 6), E3: dummy(x - 0.6, z + 8), E4: dummy(x, z + 10), side: dummy(x + 6, z + 4) };
  for (const e of Object.values(S)) e.yaw = Math.PI; // facing her: their guards up
  __run(0.05); const before = snap(S);
  P.sprint = true; P.rush = v > MV.SPRINT; P.rushBonus = Math.max(0, v - MV.SPRINT); P.vx = 0; P.vz = v; P.yaw = 0; P.state = 'free';
  hold('KeyW', true); __run(1 / 60); P.vz = v; tap('Mouse0'); __run(1 / 60); const did = P.state + (P.attack ? ':' + P.attack.key : '');
  let vmin = 99; for (let i = 0; i < 40; i++) { __run(1 / 60); vmin = Math.min(vmin, Math.hypot(P.vx, P.vz)); if (sheet && i % 5 === 1 && i < 36) shoot(`${v} m/s +${Math.round((i + 2) * 16.7)} ms · ${P.state}`, [x, P.y + 1, P.z + 1]); }
  hold('KeyW', false);
  const vout = +Math.hypot(P.vx, P.vz).toFixed(1); __run(0.6);
  return { did, 'speed out (m/s)': vout, 'she went (m)': +(P.z - z).toFixed(1), hits: report(S, before) };
};
const air = (mode, v, sheet) => {
  Variant.set('veeSpeed', mode); clear(); place(-95, 0, 0); P.yaw = 0; P.state = 'free'; P.vx = P.vz = 0; __run(0.1);
  const x = P.x, z = P.z, gy = P.y, S = { N: dummy(x, z + 7), E: dummy(x + 1.8, z + 9), W: dummy(x - 1.8, z + 9), far: dummy(x, z + 12) };
  __run(0.05); const before = snap(S);
  P.y = gy + 2.2; P.onGround = false; P.vx = 0; P.vz = v; P.vy = 1; P.yaw = 0; P.state = 'free'; P.airJumps = 0;
  hold('Mouse0', true); Input.mouse.b[0] = true; __run(1 / 60); const did = P.state + (P.attack ? ':' + P.attack.key : '');
  let maxT = 0; for (let i = 0; i < 70; i++) { __run(1 / 60); if (P.state === 'blade') maxT = P.stateT; if (sheet && i % 7 === 2 && i < 66) shoot(`air ${v} m/s +${Math.round((i + 2) * 16.7)} ms · ${P.state}`, [P.x, gy + 1, P.z]); }
  hold('Mouse0', false); Input.mouse.b[0] = false; __run(0.6);
  return { did, 'spun (s)': +maxT.toFixed(2), 'she went (m)': +(P.z - z).toFixed(1), hits: report(S, before) };
};
const out = { ground: {}, air: {} };
for (const v of [10.5, 20, 30]) { out.ground[`off ${v}`] = ground('off', v); out.ground[`on ${v}`] = ground('on', v, v === 30 && !ARGS.nosheet); }
for (const v of [16, 24]) { out.air[`off ${v}`] = air('off', v); out.air[`on ${v}`] = air('on', v, v === 24 && !ARGS.nosheet); }
Variant.set('veeSpeed', keep); clear();
if (window.__cells.length) await __sheet('veespeed' + (ARGS.name ? '_' + ARGS.name : ''), 4);
return { ...out, errs: __errs.slice(0, 3) };
