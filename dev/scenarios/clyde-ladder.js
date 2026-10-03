// Clyde's ladder and his Counters (CS-178, the user 2026-10-03: "gun's level should follow the streak, and however much weight you
// loose on hit, it drops u by that much"; the Spree from Shion's ultimate, the Dome, the Sun Gun at the top of the ladder). Climbs the
// ladder a parry's worth at a time and fires each form at standing targets, takes a hit and a broken charge, then plays each Counter
// with the real controls, measuring the damage and the states; contact sheets of each form held, the charges, the Spree's beat from
// the side and the Dome from its camera (dev/shots/clyde_ladder_*.png).
//   node dev/tools/run.mjs dev/scenarios/clyde-ladder.js [--arg sheets=0]
const P = Player, out = {}, bad = [];
const fresh = () => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero('clyde', true); place(-95, 7, 0); P.hp = P.maxHp; Combat.debt = 0; Combat.streak = 0; __run(0.3); };
const mk = (dx, dz, hp = 1e4, type = 'ronin') => { const e = Enemies.spawn(type, P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; e.cooldown = 99; e.guards = () => false; return e; };
const pinAll = (list) => { for (const e of list) { e.x0 = e.x; e.z0 = e.z; } return () => { for (const e of list) { e.x = e.x0; e.z = e.z0; e.vx = e.vz = 0; } }; };
const aimAt = (e, pin) => { const d = new THREE.Vector3(); for (let k = 0; k < 8; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z, dy = ec[1] + 0.15 - c.y, h = Math.hypot(dx, dz); Cam.yaw = Math.atan2(-dx, -dz); R.camera.getWorldDirection(d); Cam.pitch = clamp(Cam.pitch - (Math.atan2(dy, h) - Math.atan2(d.y, Math.hypot(d.x, d.z))), -0.8, 0.9); __run(1 / 60, pin); } };
const mouse = (on) => { hold('Mouse0', on); Input.mouse.b[0] = on; };
const dmg = (list, fn) => { const h0 = list.map((e) => e.hp); fn(); return list.map((e, i) => Math.round(h0[i] - e.hp)); };
const SHEETS = ARGS.sheets !== 0;
const cellSide = (label, d = 3.4) => { const r = Cam.right(new THREE.Vector3()); __cam([P.x + r.x * d, P.y + 1.3, P.z + r.z * d], [P.x, P.y + 1.0, P.z]); __run(0.0001); __cell(label, P.x, P.y + 1.0, P.z, 520); __cam(null); };

// ── the ladder: a rung a parry, each form fired ──
fresh(); let G = P.gun; out.start = `${G.ladder} at ${G.level}`;
const forms = {};
for (const [rung, form] of [[0, 'pistol'], [10, 'shotgun'], [30, 'sniper'], [50, 'cannon']]) {
  fresh(); G = P.gun; Combat.gain(rung, 0); __run(0.2);
  const a = mk(0, -6), b = mk(0.3, -9), pin = pinAll([a, b]); __run(0.2, pin); aimAt(a, pin);
  const got = G.ladder, ammo0 = G.ammo; let d;
  if (form === 'cannon') { d = dmg([a, b], () => { tap('Mouse0'); __run(0.6, pin); aimAt(a, pin); mouse(true); __run(1.3, pin); mouse(false); __run(0.5, pin); }); }
  else d = dmg([a, b], () => { for (let i = 0; i < 3; i++) { tap('Mouse0'); __run(form === 'sniper' ? 1.0 : form === 'shotgun' ? 0.7 : 0.25, pin); aimAt(a, pin); } });
  forms[form] = `${got}, mag ${ammo0}, front −${d[0]} behind −${d[1]}, ${G.ammo} left`;
  if (got !== form || !(d[0] > 0)) bad.push('form ' + form); if (form === 'sniper' && !(d[1] > 0)) bad.push('the sniper stops at the first');
  if (SHEETS) { aimAt(a, pin); tap('Mouse0'); __run(0.06, pin); cellSide(`${form} firing`); __run(0.5, pin); cellSide(`${form} held`, -3.4); }
}
out.forms = forms;
// the improvement through a band: the shotgun at its first rung against its last
fresh(); G = P.gun; Combat.gain(10, 0); __run(0.1); const r10 = { rate: +Gun.stat(G, 'rate').toFixed(3), dmg: +Gun.stat(G, 'dmg').toFixed(2) }; Combat.gain(19, 0); __run(0.1); const r29 = { rate: +Gun.stat(G, 'rate').toFixed(3), dmg: +Gun.stat(G, 'dmg').toFixed(2), form: G.ladder };
out.shotgunBand = { at10: r10, at29: r29 }; if (!(r29.rate < r10.rate && r29.dmg > r10.dmg && r29.form === 'shotgun')) bad.push('no improvement through the band');
// a hit: half the Weight goes, and that many rungs with it
fresh(); G = P.gun; Combat.gain(36, 0); Combat.debt = 10; const lv0 = G.level, f0 = G.ladder; Combat.breakStreak(); __run(0.1);
out.hit = `rung ${lv0} (${f0}), Weight 10 → a hit → rung ${G.level} (${G.ladder}), Weight ${Combat.debt}`; if (G.level !== lv0 - 5 || G.ladder !== 'sniper') bad.push('a hit');
Combat.debt = 8; Combat.breakStreak(); __run(0.1); out.hit2 = `Weight 8 → another hit → rung ${G.level} (${G.ladder})`; if (G.level !== lv0 - 9 || G.ladder !== 'shotgun') bad.push('a second hit');
// a hit that breaks a charge: all of the Weight, and that many rungs
fresh(); G = P.gun; Combat.gain(40, 0); Combat.debt = 12; hold('KeyE', true); __run(0.3); const st = P.state; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'light' }); hold('KeyE', false); __run(0.2);
out.brokenCharge = `${st}: rung 40 → ${G.level} (${G.ladder}), Weight ${Combat.debt}`; if (st !== 'gather' || G.level !== 28) bad.push('a broken charge');
// parries climb it (the real parry, a swordsman's blows read)
fresh(); G = P.gun; { const e = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e4; e.cooldown = 0; e.aggro = 1; window.__auto = true; __run(9); window.__auto = false; out.parries = `${Combat.stats.parries} parries → rung ${G.level}, streak ${Combat.streak}`; if (!(G.level > 0 && G.level === Combat.streak)) bad.push('parries and the ladder'); }

// ── the Counters ──
const counter = (debt, key, play) => {
  fresh(); G = P.gun; const list = [mk(-1.5, -5, 3000), mk(1.5, -6, 3000), mk(0, -8, 3000)]; for (const e of list) e.guards = (q) => Enemy.prototype.guards.call(e, q);
  __run(0.2); aimAt(list[0]); Combat.debt = debt; hold('KeyE', true); __run(0.35); const pose = P.state; if (SHEETS) cellSide(`charge: ${key}`); __run(0.35); hold('KeyE', false); __run(0.15);
  const form = G.form, d = dmg(list, () => play(list));
  return { form, pose, dmg: d, after: `${P.state}, ${G.form || 'no Counter'} · ${G.ladder}`, focus: !!Cam.focus };
};
out.spree = counter(8, 'spree', (list) => {
  const states = new Set(); for (let b = 0; b < 3; b++) { aimAt(list[b % 3]); tap('Mouse0'); __run(1.3, (i) => { states.add(P.state); if (SHEETS && b === 0 && i % 7 === 0 && i < 70) cellSide(`spree ${P.state} ${(i / 60).toFixed(2)}`, 4.2); }); }
  __run(0.6); out.spreeStates = [...states].join(' ');
});
if (out.spree.form !== 'spree' || !(out.spree.dmg.filter((x) => x > 0).length >= 2) || G.form) bad.push('the Spree');
out.dome = counter(17, 'dome', (list) => {
  mouse(true); let y = 0, n = 0; __run(2.4, (i) => { if (P.state === 'dome' && G.dome) { y = Math.max(y, P.y - G.dome.cy); n++; } if (SHEETS && i % 20 === 10) { __run(0.0001); __cell(`dome ${(i / 60).toFixed(1)}s`, (G.dome || P).cx || P.x, P.y, (G.dome || P).cz || P.z, 900); } });
  hold('KeyD', true); __run(0.6); hold('KeyD', false); mouse(false); __run(3);
  out.domeRun = `in the Dome ${(n / 60).toFixed(1)} s, up to ${y.toFixed(1)} m`;
});
if (out.dome.form !== 'dome' || !(out.dome.dmg.reduce((a, b) => a + b, 0) > 0) || G.form || Cam.focus || P.state === 'dome') bad.push('the Dome');
out.sun = counter(24, 'sun', (list) => { aimAt(list[0]); mouse(true); __run(1.2); mouse(false); __run(0.8); G.formT = 0; __run(0.2); });
if (out.sun.form !== 'sun' || !(out.sun.dmg[0] > 0)) bad.push('the Sun Gun');
if (SHEETS) await __sheet('clyde_ladder', 6);
return { ok: !bad.length, bad, out, errs: __errs.slice(0, 5) };
