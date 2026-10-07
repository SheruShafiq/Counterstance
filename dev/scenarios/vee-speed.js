// Vee's speed hits: the Flash, a prototype (CS-224, 2026-10-07; the user: "the faster you come into enemies the more it delivers"; the
// first try "not great", rebuilt: "Okay go for it, rebuild it"). Off (as she is) against on (Try options → Vee → Speed hits).
// LINE: Vee sprinting (or rushing) along +z into four ronin with their guards up (4, 6, 8, 10 m ahead), one 6 m off to the side; per
// speed: what the press did, each one's damage, state and how far it went, her speed out. CHAIN: three ronin spread round her, attack
// pressed every 0.3 s: how many flashes chained and who they cut. Each flash costs 2 Weight; she starts with 20 (--arg weight=n). Real HP (a ronin's 60). A sheet of the rush into the line, from the
// side. dev/shots/veespeed[_name].png
//   node dev/tools/run.mjs dev/scenarios/vee-speed.js [--arg name=x] [--arg nosheet=1]
const P = Player, keep = Variant.get('veeSpeed');
Game.startPlayground(9); __run(0.4); P.setHero('vee', true); __run(0.2); window.__cells = [];
const ronin = (x, z) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'none' }); e.cooldown = 99; e.yaw = Math.PI; return e; };
const start = () => { Enemies.reset(); place(-95, 0, 0); P.yaw = 0; P.state = 'free'; P.vx = P.vz = 0; P.flashC = null; P.thru = null; Cam.yaw = Math.PI; Combat.debt = ARGS.weight !== undefined ? +ARGS.weight : 20; __run(0.1); return [P.x, P.z]; };
const snap = (S) => Object.fromEntries(Object.entries(S).map(([k, e]) => [k, { hp: e.hp, x: e.x, z: e.z }]));
const report = (S, b) => Object.fromEntries(Object.entries(S).map(([k, e]) => [k, `−${Math.round(b[k].hp - Math.max(0, e.hp))} ${e.alive ? e.state : 'DEAD'}, ${Math.hypot(e.x - b[k].x, e.z - b[k].z).toFixed(1)} m`]));
const side = (label, T) => { R.camera.position.set(T[0] + 11, T[1] + 2.2, T[2]); R.camera.lookAt(T[0], T[1], T[2]); R.camera.updateMatrixWorld(); Game.draw(0); __cell(label, T[0], T[1], T[2], 420); };
const line = (mode, v, sheet) => {
  Variant.set('veeSpeed', mode); const [x, z] = start();
  const S = { E1: ronin(x, z + 4), E2: ronin(x + 0.6, z + 6), E3: ronin(x - 0.6, z + 8), E4: ronin(x, z + 10), side: ronin(x + 6, z + 4) };
  __run(0.05); const b = snap(S);
  P.sprint = true; P.rush = v > MV.SPRINT; P.rushBonus = Math.max(0, v - MV.SPRINT); P.vz = v;
  hold('KeyW', true); __run(1 / 60); P.vz = v; tap('Mouse0'); __run(1 / 60); const did = P.state + (P.attack ? ':' + P.attack.key : '');
  for (let i = 0; i < 48; i++) { __run(1 / 60); if (sheet && i % 4 === 0) side(`${mode} ${v} m/s +${Math.round((i + 2) * 16.7)} ms · ${P.state}`, [x, P.y + 1, z + 7]); }
  hold('KeyW', false); const vout = +Math.hypot(P.vx, P.vz).toFixed(1); __run(1.2);
  return { did, 'Weight left': Combat.debt, 'speed out (m/s)': vout, 'she went (m)': +(P.z - z).toFixed(1), hits: report(S, b) };
};
const chain = () => {
  Variant.set('veeSpeed', 'on'); const [x, z] = start();
  const S = { A: ronin(x, z + 6), B: ronin(x + 7, z + 12), C: ronin(x - 5, z + 15) };
  __run(0.05); const b = snap(S);
  let flashes = 0, maxN = 0; const st = Speed.startThrough.bind(Speed); Speed.startThrough = (Q) => { flashes++; return st(Q); };
  P.sprint = true; P.vz = MV.SPRINT; hold('KeyW', true); __run(1 / 60); P.vz = MV.SPRINT; tap('Mouse0'); __run(1 / 60); hold('KeyW', false);
  for (let i = 0; i < 5; i++) { __run(0.3); maxN = Math.max(maxN, P.flashC ? P.flashC.n : 0); tap('Mouse0'); __run(1 / 60); }
  __run(1.2); Speed.startThrough = st;
  return { flashes, 'longest chain': maxN, 'Weight left': Combat.debt, hits: report(S, b) };
};
// DRAW: hold attack at a sprint toward one ronin 24 m ahead, let go at a set distance from it (or tap): the flash, JUST or not, and
// what it cost
const sheetDraw = !ARGS.nosheet;
const draw = (at) => {
  Variant.set('veeSpeed', 'on'); const [x, z] = start(); const e = ronin(x, z + 24); __run(0.05); const hp = e.hp, w0 = Combat.debt;
  P.sprint = true; P.vz = MV.SPRINT; hold('KeyW', true); __run(1 / 60); P.vz = MV.SPRINT;
  hold('Mouse0', true); Input.mouse.b[0] = true; __run(1 / 60); const drawing = !!P.flashDraw; let ring = '', reach = 0;
  const keepQ = []; const q0 = FX.quad.bind(FX); FX.quad = (...a) => { keepQ.push(a); return q0(...a); }; // (this frame's quads, put back for the snapshot: they're spent by the frame's own render)
  const shot = (lb) => { for (const a of keepQ) q0(...a); keepQ.length = 0; const T = [P.x, P.y + 1, P.z + 3]; R.camera.position.set(P.x + 2.2, P.y + 2.6, P.z - 4.2); R.camera.lookAt(e.x, e.y + 0.5, e.z); R.camera.updateMatrixWorld(); Game.draw(0); __cell(lb, T[0], T[1], T[2], 420); };
  if (at === 'tap') { __run(0.07); } else { let t = 0, f = 0; while (Math.hypot(e.x - P.x, e.z - P.z) > at && t < 4) { __run(1 / 60); t += 1 / 60; if (!(sheetDraw && at === 9.2 && f++ % 6 === 0)) keepQ.length = 0; else shot(`draw · ${Math.hypot(e.x - P.x, e.z - P.z).toFixed(1)} m · ${P.flashDraw && P.flashDraw.just ? 'GOLD' : 'ring'}`); } }
  if (P.flashDraw) { ring = P.flashDraw.just ? 'gold' : 'white'; reach = +P.flashDraw.reach.toFixed(1); }
  FX.quad = q0;
  const d = +Math.hypot(e.x - P.x, e.z - P.z).toFixed(1);
  hold('Mouse0', false); Input.mouse.b[0] = false; __run(1 / 60); const just = !!(P.thru && P.thru.just), did = P.state; hold('KeyW', false); __run(1);
  return { drawing, 'let go at (m)': d, reach, ring, did, just, 'Weight spent': w0 - Combat.debt, dmg: Math.round(hp - Math.max(0, e.hp)), them: e.alive ? e.state : 'DEAD' };
};
const out = { line: {} };
out.draw = { tap: draw('tap'), early: draw(16), just: draw(9.2), late: draw(5) };
for (const v of [10.5, 20]) { out.line[`off ${v}`] = line('off', v); out.line[`on ${v}`] = line('on', v, v === 20 && !ARGS.nosheet); }
out.chain = chain();
Variant.set('veeSpeed', keep); Enemies.reset();
if (window.__cells.length) await __sheet('veespeed' + (ARGS.name ? '_' + ARGS.name : ''), 4);
return { ...out, errs: __errs.slice(0, 3) };
