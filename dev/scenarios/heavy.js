// Clyde, the heavy: the shotgun (CS-222, GDD 3.7d, 2026-10-07): his kit in one scene, for the eye and for a trace. The blast boost into one
// (a ram), the blast in front standing (kicked back), Shift held (four shells), the blast jump, the stomp off one, the meathook from the
// barrel, the boot into a wall (a splat) and again where it lies (punted), a crate lifted and thrown, a breaker blast, the double barrel at
// point blank, the howitzer's shell; and 'arm': close frames of him on each blast, the gun pointed the way it fires (the user: "it just
// looks like he's farting"). Frames from the side (dev/shots/heavy[_name].png); --arg trace=1 returns the states frame by frame instead.
//   node dev/tools/run.mjs dev/scenarios/heavy.js [--arg only=thrust,stand,load,jump,stomp,hook,boot,punt,crate,breaker,double,howitzer,arm] [--arg trace=1] [--arg name=x]
const P = Player, keepK = Variant.get('clydeKit'), ONLY = String(ARGS.only || 'thrust,stand,load,jump,stomp,hook,boot,punt,crate,breaker,double,howitzer,arm').split(','), TRACE = String(ARGS.trace) === '1', V3 = THREE.Vector3;
Game.startPlayground(9); __run(0.4);
Variant.set('clydeKit', 'heavy'); P.setHero('clyde', true); __run(0.2); window.__cells = [];
const clear = () => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; for (const c of Enemies.corpses) c.dispose(); Enemies.corpses.length = 0; place(-95, 0, Math.PI); P.vx = P.vz = 0; P.state = 'free'; P.gun.ammo = GUN_LADDER[P.gun.ladder].mag; P.gun.rel = 0; P.gun.next = 0; P.maxHp = P.hp = 100; P.heavy.ld = null; P.heavy.hookCD = 0; __run(0.4); }; // (the camera settles behind him)
const dummy = (dx, dz, hp = 1e5) => { const e = Enemies.spawn('ronin', P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; e.cooldown = 99; e.guards = () => false; e.think = (dt) => e.brake(dt, 30); return e; }; // (stands where it's put)
const _d = new V3();
const aim = (e, frames = 6) => { for (let k = 0; k < frames; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z, dy = ec[1] + 0.15 - c.y, h = Math.hypot(dx, dz);
  Cam.yaw = Math.atan2(-dx, -dz); R.camera.getWorldDirection(_d); Cam.pitch = clamp(Cam.pitch - (Math.atan2(dy, h) - Math.atan2(_d.y, Math.hypot(_d.x, _d.z))), -0.8, 0.9); __run(1 / 60); } };
const log = [], out = {};
const snap = (label, T) => { if (TRACE) return; const yaw = P.yaw - Math.PI / 2; R.camera.position.set(T.x + Math.sin(yaw) * 7, T.y + 1, T.z + Math.cos(yaw) * 7); R.camera.lookAt(T); R.camera.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 440); };
const steps = (n, label, e, every = 3) => { for (let i = 0; i < n; i++) { __run(1 / 60); if (TRACE) log.push(`${label} ${i} P:${P.state} e:${e ? e.state : '-'} ehp:${e ? Math.round(e.hp) : '-'} e@${e ? [e.x.toFixed(1), e.y.toFixed(1), e.z.toFixed(1)].join(',') : ''}`); else if (i % every === 0 && e) snap(`${label} +${Math.round((i + 1) * 1000 / 60)} ms · ${P.state} / ${e.state}`, new V3((P.x + e.x) / 2, P.y + 1, (P.z + e.z) / 2)); } };
if (ONLY.includes('thrust')) { clear(); const e = dummy(0, 5), h0 = e.hp; aim(e); hold('KeyW', true); __run(0.1); tap('ShiftLeft'); steps(24, 'thrust', e); hold('KeyW', false); __run(0.4); out.thrust = { took: Math.round(h0 - e.hp), state: e.state, shells: P.gun.ammo }; }
if (ONLY.includes('stand')) { clear(); const e = dummy(0, 2.2), z0 = P.z; aim(e); tap('ShiftLeft'); steps(18, 'standing, Shift', e); out.stand = { back: +(z0 - P.z).toFixed(1), state: e.state, shells: P.gun.ammo }; }
if (ONLY.includes('load')) { clear(); const e = dummy(0, 9); aim(e); hold('KeyW', true); __run(0.1); hold('ShiftLeft', true); steps(30, 'Shift held', e, 6); const n = P.heavy.ld && P.heavy.ld.n; hold('ShiftLeft', false); steps(18, `let go (${n})`, e); hold('KeyW', false); __run(0.4); out.load = { n, shells: P.gun.ammo, state: e.state }; }
if (ONLY.includes('jump')) { clear(); const e = dummy(0, 1.5); tap('Space'); __run(0.25); const y0 = P.y; tap('Space'); steps(30, 'blast jump', e, 3); out.jump = { rose: +(P.y - y0).toFixed(1), shells: P.gun.ammo }; }
if (ONLY.includes('stomp')) { clear(); const e = dummy(0, 1.3); tap('Space'); __run(0.2); const a0 = P.gun.ammo; tap('Space'); steps(24, 'the stomp', e); out.stomp = { shells: `${a0}→${P.gun.ammo}`, state: e.state }; }
if (ONLY.includes('hook')) { clear(); const e = dummy(0, 11); aim(e); tap('KeyX'); steps(40, 'meathook', e, 3); out.hook = { at: +Math.hypot(e.x - P.x, e.z - P.z).toFixed(1) }; }
let wall = null;
if (ONLY.includes('boot') || ONLY.includes('punt')) {
  clear(); const x = P.x, z = P.z, gy = World.groundAt(x, z); wall = World.box({ x0: x - 3, x1: x + 3, z0: z + 4.3, z1: z + 4.9, y0: gy, y1: gy + 3 }); World.index();
  const e = dummy(0, 1.9), h0 = e.hp; aim(e); const ctx = P.heavy.ctx && P.heavy.ctx.k; tap('KeyZ'); steps(40, 'boot', e, 4); __run(0.6);
  out.boot = { ctx, took: Math.round(h0 - e.hp), state: e.state };
  if (ONLY.includes('punt') && e.alive) { place(e.x, e.z - 1.6, Math.PI); __run(0.05); aim(e, 4); const c2 = P.heavy.ctx && P.heavy.ctx.k; tap('KeyZ'); steps(36, 'punted where it lay', e, 3); out.punt = { ctx: c2, state: e.state }; }
  wall.off = true; World.boxes.splice(World.boxes.indexOf(wall), 1); World.index();
}
if (ONLY.includes('crate')) { clear(); const gy = World.groundAt(P.x, P.z + 1.2), b = Breakables.add('crate', P.x, gy, P.z + 1.2, 0), e = dummy(0, 8), h0 = e.hp; aim(e, 4); hold('KeyZ', true); __run(0.35); hold('KeyZ', false); const lifted = P.heavy.carry === b; __run(0.3); aim(e, 4); tap('Mouse0'); steps(30, 'crate', e, 3); out.crate = { lifted, took: Math.round(h0 - e.hp), broken: !b.alive }; }
if (ONLY.includes('breaker')) { clear(); const e = dummy(0, 6); aim(e); P.gun.breaker = 1; P.gun.ammo = 12; P.gun.next = 0; tap('Mouse0'); steps(30, 'breaker', e, 3); out.breaker = { state: e.state, x: +(e.z - P.z).toFixed(1) }; }
if (ONLY.includes('double')) { clear(); Gun.setLevel(P, 12, true); P.gun.ammo = 8; P.gun.next = 0; const e = dummy(0, 2.4); aim(e); tap('Mouse0'); steps(36, 'double barrel, point blank', e, 3); out.double = { state: e.state, flew: +Math.hypot(e.x - P.x, e.z - P.z).toFixed(1) }; Gun.setLevel(P, 0, true); }
if (ONLY.includes('howitzer')) { clear(); Gun.setLevel(P, 52, true); P.gun.ammo = 6; P.gun.next = 0; const e = dummy(0, 9), f = dummy(1.4, 9.3), g = dummy(-1.3, 8.8); aim(e); tap('Mouse0'); steps(36, 'howitzer', e, 3); out.howitzer = { states: [e.state, f.state, g.state] }; Gun.setLevel(P, 0, true); }
if (ONLY.includes('arm')) { // close on him, two frames into each blast: the gun out the way it fires
  const close = (label) => { if (TRACE) return; const T = new V3(P.x, P.y + 1.1, P.z), yaw = P.yaw - Math.PI / 2; R.camera.position.set(T.x + Math.sin(yaw) * 3.2, T.y + 0.3, T.z + Math.cos(yaw) * 3.2); R.camera.lookAt(T); R.camera.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 440); };
  clear(); hold('KeyW', true); __run(0.15); tap('ShiftLeft'); __run(2 / 60); close('Shift: behind him'); __run(0.3); hold('KeyW', false); __run(0.4);
  clear(); tap('Space'); __run(0.2); tap('Space'); __run(2 / 60); close('a jump in the air: under him'); __run(1.2);
  clear(); const e = dummy(0, 3); aim(e); tap('ShiftLeft'); __run(2 / 60); close('standing: in front, kicked back'); __run(0.5);
  clear(); const f = dummy(0, 12); aim(f); tap('KeyX'); __run(4 / 60); close('the meathook: from the barrel'); __run(0.6);
}
Variant.set('clydeKit', keepK); P.setHero('vee', true); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
if (!TRACE && window.__cells.length) await __sheet('heavy' + (ARGS.name ? '_' + ARGS.name : ''), 5);
return { out, log: TRACE ? log : undefined, errs: __errs.slice(0, 3) };
