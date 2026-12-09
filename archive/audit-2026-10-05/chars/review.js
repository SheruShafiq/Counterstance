// The heroes from every side, in every kind of move (CS-006; the user, 2026-10-03: "review each model from every angle, and make sure
// that the model look good from all angles and their animations continue to make sense and look good ... stylish, fluid and
// animated"). Each moment is held (the game doesn't step) and photographed round the hero: standing from eight sides, then running,
// sprinting, in the air, dashing, sliding, striking, parrying, hit, charging, and each hero's own (Vee's wheel, Clyde's Spree) from
// four. Sheets: dev/shots/review_<hero>_<n>.jpg (six across: a move's four sides, then the next).
//   node dev/tools/run.mjs dev/scenarios/heroes-review.js [--arg hero=vee|clyde] [--arg ink=1]
const P = Player, SIDES = [['front', 0], ['right', -Math.PI / 2], ['back', Math.PI], ['left', Math.PI / 2]], out = {};
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', ARGS.ink === 1);
const mouse = (on) => { hold('Mouse0', on); Input.mouse.b[0] = on; };
let sheetN = 0, hero = '';
const flush = async () => { if (window.__cells.length) await __sheet(`chars_review_${hero}_${++sheetN}`, 6); };
const photo = async (label, yawOff, dist = 3.2, h = 1.25, lookY = 0.95, size = 560) => { // the held moment, from a side (the hero's facing + yawOff)
  const a = P.yaw + yawOff, cam = R.camera; cam.position.set(P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist); cam.lookAt(P.x, P.y + lookY, P.z); cam.updateMatrixWorld();
  Game.draw(0); __cell(label, P.x, P.y + lookY, P.z, size); if (window.__cells.length >= 48) await flush();
};
const round = async (name, sides = SIDES, dist, h, lookY) => { for (const [s, a] of sides) await photo(`${name} ${s}`, a, dist, h, lookY); };
const fresh = () => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0; Player.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; __run(0.6); };
const waitFor = (sec, fn) => { let ok = false; __run(sec, () => (ok = !!fn())); return ok; };
for (hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  sheetN = 0; fresh(); __run(0.8);
  // standing, from eight sides
  for (let k = 0; k < 8; k++) await photo(`idle ${k * 45}°`, k * Math.PI / 4);
  // running and sprinting (mid-stride)
  hold('KeyW', true); __run(0.7); await round('run');
  tap('ShiftLeft'); __run(0.9); await round('sprint'); hold('KeyW', false); __run(0.9);
  // in the air: the jump's peak
  tap('Space'); __run(0.3); await round('jump'); __run(1.0);
  // a dash from a run
  hold('KeyW', true); __run(0.4); tap('ShiftLeft'); __run(0.07); await round('dash'); hold('KeyW', false); __run(1.0);
  // a slide from a sprint
  hold('KeyW', true); tap('ShiftLeft'); __run(0.7); tap('KeyC'); __run(0.16); await round('slide'); hold('KeyW', false); tap('KeyC'); __run(1.2);
  // a strike, at its contact frame
  fresh(); const e = Enemies.spawn('ronin', P.x, P.z - 2.4, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; Cam.yaw = 0; __run(0.3);
  if (hero === 'vee') { tap('Mouse0'); waitFor(0.4, () => P.state === 'attack' && P.attack && P.attack.t > 0.11); await round('strike 1'); __run(0.25); tap('Mouse0'); waitFor(0.4, () => P.attack && P.attack.key === 's2' && P.attack.t > 0.1); await round('strike 2'); }
  else { e.x = P.x; e.z = P.z - 1.3; __run(0.2); tap('Mouse0'); waitFor(0.4, () => P.state === 'attack' && P.attack && P.attack.t > 0.12); await round('gun-fu'); __run(0.6); e.z = P.z - 7; __run(0.3); tap('Mouse0'); __run(0.05); await round('shot'); }
  e.alive = false; Enemies.list.length = 0; __run(0.4);
  // a parry (the Wall answers a swordsman's blow): the moment it lands
  { const r = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); r.hp = r.maxHp = 1e5; r.cooldown = 0; window.__auto = true; const ok = waitFor(6, () => P.time - (P.lastParryAt ?? -9) < 0.05); window.__auto = false; out[hero + ' parry'] = ok; if (ok) await round('parry'); r.alive = false; Enemies.list.length = 0; __run(0.5); }
  // hit
  P.takeHit({ dmg: 1, fx: P.x, fz: P.z - 2, weight: 'heavy' }); __run(0.09); await round('hit'); __run(0.8);
  // charging a Counter
  Combat.debt = 10; hold('KeyE', true); __run(0.7); await round('charge'); hold('KeyE', false); __run(0.4); if (P.gun && P.gun.form) { P.gun.formT = 0; __run(0.5); } Combat.debt = 0; __run(1.5);
  // each hero's own: Vee's wheel at a flyer; Clyde's Spree spin
  if (hero === 'vee') { fresh(); const c = Enemies.spawn('caster', P.x, P.z - 6, { spawn: 'none' }); c.hp = c.maxHp = 1e5; c.cooldown = 99; Cam.yaw = 0; __run(0.6); tap('Mouse0'); const ok = waitFor(1.2, () => P.state === 'wheel' && P.stateT > 0.15); out.wheel = ok; if (ok) await round('wheel'); __run(1.5); }
  else { fresh(); for (let i = 0; i < 3; i++) { const q = Enemies.spawn('ronin', P.x + (i - 1) * 2, P.z - 6, { spawn: 'none' }); q.hp = q.maxHp = 1e5; q.cooldown = 99; } __run(0.2); Combat.debt = 8; hold('KeyE', true); __run(0.5); hold('KeyE', false); __run(0.4); tap('Mouse0'); const ok = waitFor(1, () => P.state === 'spreeSpin' && P.stateT > 0.2); out.spree = ok; if (ok) await round('spree spin'); __run(4); }
  await flush(); out[hero] = sheetN;
}
Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]); Settings.set('inkLook', false); Player.setHero('vee', true);
return { out, errs: __errs.slice(0, 5) };
