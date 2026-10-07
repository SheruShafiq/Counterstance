// Clyde's fists, a prototype (CS-222, 2026-10-07; the user: "Let's build a prototype to test aiming strategies to see how it works and
// which one actually is fun to play"): who each aiming sends the punch to, in one scene. Clyde at the middle of the dojo; E1 8 m
// ahead, E2 and E3 3 m off to his front right and front left, E4 18 m ahead a little left, E5 2.5 m behind E1 in its line. Per aiming
// (A, B, C): the crosshair on E1 pushing nothing, on E1 pushing right, on E4 pushing nothing; then a press with the crosshair on E1,
// and what it did (who it hit, how far he went, how far E1 flew, whether E5 went down with it). A sheet of the A press: the lunge,
// the contact, the throw. dev/shots/fistsaim[_name].png
//   node dev/tools/run.mjs dev/scenarios/fists-aim.js [--arg modes=A,B,C] [--arg name=x]
const P = Player, MODES = String(ARGS.modes || 'A,B,C').split(','), keepK = Variant.get('clydeKit'), keepA = Variant.get('clydeAim'), V3 = THREE.Vector3;
Game.startPlayground(9); __run(0.4);
Variant.set('clydeKit', 'fists'); P.setHero('clyde', true); __run(0.2); window.__cells = [];
const clear = () => { for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; };
const dummy = (x, z) => { const e = Enemies.spawn('ronin', x, z, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; return e; };
const _d = new V3();
const aim = (e, frames = 8) => { for (let k = 0; k < frames; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z, dy = ec[1] + 0.15 - c.y, h = Math.hypot(dx, dz);
  Cam.yaw = Math.atan2(-dx, -dz); R.camera.getWorldDirection(_d); Cam.pitch = clamp(Cam.pitch - (Math.atan2(dy, h) - Math.atan2(_d.y, Math.hypot(_d.x, _d.z))), -0.8, 0.9); __run(1 / 60); } };
// the scene, Clyde facing +z: his right is -x
const scene = () => { clear(); place(-95, 0, 0); P.yaw = 0; P.vx = P.vz = 0; P.state = 'free'; __run(0.1);
  const x = P.x, z = P.z; return { E1: dummy(x, z + 8), E2: dummy(x - 2.2, z + 2.2), E3: dummy(x + 2.2, z + 2.2), E4: dummy(x + 1.5, z + 18), E5: dummy(x, z + 10.6) }; };
const name = (S, e) => (e ? Object.keys(S).find((k) => S[k] === e) || '?' : 'nothing: a blast at the crosshair');
const out = {};
for (const m of MODES) {
  Variant.set('clydeAim', m); const r = out[m] = {};
  let S = scene(); aim(S.E1); __run(0.05); r['on E1, no keys'] = name(S, Player.fists.pick) + (Player.fists.brawl ? ' (brawl)' : '');
  hold('KeyD', true); __run(0.1); aim(S.E1, 3); r['on E1, pushing right'] = name(S, Player.fists.pick) + (Player.fists.brawl ? ' (brawl)' : ''); hold('KeyD', false); __run(0.05);
  aim(S.E4); __run(0.05); r['on E4 (18 m), no keys'] = name(S, Player.fists.pick) + (Player.fists.brawl ? ' (brawl)' : '');
  // the press, crosshair on E1
  S = scene(); const hp0 = Object.fromEntries(Object.entries(S).map(([k, e]) => [k, e.hp])), x0 = P.x, z0 = P.z, e1z = S.E1.z; aim(S.E1); const pick = name(S, Player.fists.pick);
  if (m === 'A') { __run(0.02); }
  tap('Mouse0'); const shots = m === 'A';
  for (let i = 0; i < 9; i++) { __run(0.045); if (shots && i < 8) { const T = new V3((P.x + S.E1.x) / 2, P.y + 1.1, (P.z + S.E1.z) / 2), yaw = P.yaw - Math.PI / 2; R.camera.position.set(T.x + Math.sin(yaw) * 7, T.y + 0.8, T.z + Math.cos(yaw) * 7); R.camera.lookAt(T); R.camera.updateMatrixWorld(); Game.draw(0); __cell(`A press +${((i + 1) * 45)} ms · ${P.state}`, T.x, T.y, T.z, 420); } }
  __run(0.6);
  const hit = Object.entries(S).filter(([k, e]) => e.hp < hp0[k]).map(([k, e]) => `${k} −${Math.round(hp0[k] - e.hp)}`);
  r.press = { aimed: pick, hit: hit.join(', ') || 'nobody', 'he went (m)': +Math.hypot(P.x - x0, P.z - z0).toFixed(1), 'E1 flew (m)': +(S.E1.z - e1z).toFixed(1), at: Object.fromEntries(Object.entries(S).map(([k, e]) => [k, [+(e.x - x0).toFixed(1), +(e.z - z0).toFixed(1)]])) };
}
Variant.set('clydeAim', keepA); Variant.set('clydeKit', keepK); P.setHero('vee', true); clear();
if (window.__cells.length) await __sheet('fistsaim' + (ARGS.name ? '_' + ARGS.name : ''), 4);
return { modes: out, errs: __errs.slice(0, 3) };
