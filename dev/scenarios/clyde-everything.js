// Clyde, the shotgun build, through everything he does (2026-10-09: what the code he runs is, for the gun kit's removal measured with
// dev/tools/coverage.mjs): idle, run, shots tapped and a held loaded shot, Shift blasts moving and standing, a jump on the ground and in
// the air, a slide and its launch, the meathook, melee (the boot, a prop kicked, lifted, thrown), the drum's burn, the howitzer, the meteor,
// an empty reload and a gold one, every kind of parry, the three Counters (the Spree, the Dome, the Sun Gun), a kill, the flourishes.
//   node dev/tools/run.mjs dev/scenarios/clyde-everything.js     (or through dev/tools/coverage.mjs)
const P = Player, log = [];
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('clyde', true);
const clear = () => { for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; };
const fresh = () => { clear(); place(-95, 7, Math.PI); P.vx = P.vz = P.vy = 0; P.state = 'free'; P.hp = P.maxHp; P.gun.ammo = 8; Cam.yaw = Math.PI; Cam.pitch = 0.1; __run(0.4); };
const dummy = (dz, type = 'ronin', hp = 1e5) => { const e = Enemies.spawn(type, P.x, P.z - dz, { spawn: 'none' }); e.hp = e.maxHp = hp; e.cooldown = 99; P.faceTo(e.x, e.z); Cam.yaw = P.yaw + Math.PI; __run(0.1); return e; };
const seg = (name, fn) => { const e0 = __errs.length; try { fn(); } catch (x) { log.push(`${name}: threw ${String(x).slice(0, 120)}`); } if (__errs.length > e0) log.push(`${name}: ${__errs[e0].slice(0, 120)}`); else log.push(`${name}: ok`); };
seg('idle and run', () => { fresh(); __run(0.5); hold('KeyW', true); __run(0.8); hold('ShiftLeft', false); hold('KeyW', false); __run(0.3); });
seg('shots', () => { fresh(); dummy(7); for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.45); } });
seg('loaded shot', () => { fresh(); dummy(7); (hold('Mouse0', true), Input.mouse.b[0] = true); __run(0.9); (hold('Mouse0', false), Input.mouse.b[0] = false); __run(0.6); });
seg('blasts moving', () => { fresh(); hold('KeyW', true); __run(0.3); tap('ShiftLeft'); __run(0.5); hold('ShiftLeft', true); __run(0.5); hold('ShiftLeft', false); __run(0.4); hold('KeyW', false); __run(0.4); });
seg('blast standing', () => { fresh(); dummy(3); tap('ShiftLeft'); __run(0.6); });
seg('jumps', () => { fresh(); hold('Space', true); __run(0.5); hold('Space', false); __run(0.3); tap('Space'); __run(0.4); hold('Space', true); __run(0.4); hold('Space', false); __run(1.5); });
seg('slide and launch', () => { fresh(); hold('KeyW', true); tap('ShiftLeft'); __run(0.3); hold('KeyC', true); __run(0.4); tap('Space'); __run(0.3); hold('KeyC', false); hold('KeyW', false); __run(1.2); });
seg('meathook', () => { fresh(); const e = dummy(14); tap('KeyX'); __run(1.5); tap('Mouse0'); __run(0.6); });
seg('melee and props', () => { fresh(); const e = dummy(1.4); tap('KeyZ'); __run(0.6); clear(); const b = Breakables.list.find((q) => q.alive); if (b) { place(b.x, b.z + 1.2, Math.PI); P.faceTo(b.x, b.z); __run(0.2); tap('KeyZ'); __run(0.5); place(b.x, b.z + 1.2, Math.PI); hold('KeyZ', true); __run(0.8); hold('KeyZ', false); __run(0.3); tap('Mouse0'); __run(0.8); } });
seg('the ladder', () => { fresh(); for (let lv = 0; lv <= 60; lv += 5) { Gun.setLevel(P, lv); __run(0.2); } });
seg('drum burn', () => { fresh(); let i = 0; while (P.gun.ladder !== 'drum' && i++ < 80) Gun.setLevel(P, i, true); P.gun.ammo = 30; tap('Space'); __run(0.2); hold('Space', true); __run(0.8); hold('Space', false); __run(1.5); hold('KeyW', true); hold('ShiftLeft', true); __run(0.6); hold('ShiftLeft', false); hold('KeyW', false); __run(0.5); });
seg('howitzer', () => { fresh(); let i = 0; while (P.gun.ladder !== 'howitzer' && i++ < 120) Gun.setLevel(P, i, true); dummy(6); tap('Mouse0'); __run(0.6); tap('ShiftLeft'); __run(0.6); });
seg('meteor', () => { fresh(); P.vy = 14; P.onGround = false; __run(0.5); hold('KeyC', true); __run(1.6); hold('KeyC', false); __run(1.2); });
seg('reloads', () => { fresh(); Gun.setLevel(P, 0, true); P.gun.ammo = 0; tap('KeyR'); __run(4); P.gun.ammo = 0; tap('KeyR'); const G = P.gun; __run(0.05); for (let i = 0; i < 400 && G.rel > 0; i++) { const u = 1 - G.rel / G.relDur; if (u > GUN.SWEET[0] + 0.02 && u < GUN.SWEET[1]) { tap('KeyR'); break; } __run(1 / 60); } __run(4); });
seg('parries', () => { window.__auto = true; for (const [type, start] of [['dancer', (e) => e.startHundred(6)], ['ronin', (e) => e.startMelee(MELEE.thrust)], ['brute', (e) => e.startMelee(MELEE.slam)], ['brute', (e) => e.startMelee(MELEE.sweep)], ['duelist', (e) => e.startMelee(CROSS)]]) { fresh(); const e = dummy(2.2, type); start(e); __run(2.4); }
  for (const s of [{ kind: 'projectile', weight: 'medium', proj: { kind: 'fireball', vx: 0, vy: 0, vz: 0 } }, { kind: 'projectile', weight: 'light', proj: { kind: 'bullet', vx: 0, vy: 0, vz: 0 } }, { kind: 'beam', weight: 'light' }, { kind: 'bolt', weight: 'heavy' }, { kind: 'wave', weight: 'heavy' }]) { fresh(); Combat.answer(Object.assign({ x: P.x, y: P.y + 1.3, z: P.z - 0.5, fx: P.x, fy: P.y + 1.4, fz: P.z - 8, friendly: true }, s), false); __run(0.8); }
  window.__auto = false; });
seg('counters', () => { for (const [debt, form] of [[9, 'spree'], [17, 'dome'], [24, 'sun']]) { fresh(); const e = dummy(7); Combat.debt = debt; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15); hold('KeyE', false); __run(0.3); const got = P.gun.form;
  if (form === 'spree') { for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.6); } } else { (hold('Mouse0', true), Input.mouse.b[0] = true); __run(1.4); (hold('Mouse0', false), Input.mouse.b[0] = false); __run(0.6); } P.gun.formT = 0; __run(1.5); log.push(`counter ${form}: got ${got}`); } });
seg('a kill and flourishes', () => { fresh(); const e = dummy(5, 'ronin', 5); tap('Mouse0'); __run(2.5); P.gun.restT = 6.5; __run(3); });
seg('partner puppet', () => { if (typeof Partner !== 'undefined' && Partner.render) { try { Partner.here = true; Partner.hero = 'clyde'; __run(0.3); } catch (x) { } Partner.here = false; } });
return log;
