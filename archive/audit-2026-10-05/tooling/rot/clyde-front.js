const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Clyde facing the camera: reload, parry on the forearm, then each Counter's charge and use (CS-005; the Counters since 2026-10-03:
// the Spree, the Dome, the Sun Gun)
const out = {}; let k = 0;
const setup = () => { Game.startPlayground(9); __run(0.5); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero('clyde', true); place(-95, 7, Math.PI); __run(0.3); };
const P = Player, cell = (l) => { if (k++ < 48) __cell(l, P.x, P.y + 1, P.z, 360); };
const front = () => { const f = [Math.sin(P.yaw), Math.cos(P.yaw)], r = [f[1], -f[0]]; __cam(new THREE.Vector3(P.x + f[0] * 3.2 + r[0] * 1.6, P.y + 1.5, P.z + f[1] * 3.2 + r[1] * 1.6), new THREE.Vector3(P.x, P.y + 1.1, P.z)); };
setup(); P.gun.ammo = 0; tap('Mouse0'); __run(1.4, (i) => { front(); if (i % 8 === 0) cell('reload ' + (i / 60).toFixed(2)); });
out.reloaded = P.gun.ammo;
setup(); const e = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 1e4; __run(0.2); P.yaw = Math.atan2(e.x - P.x, e.z - P.z); e.cooldown = 0; e.yaw = Math.atan2(P.x - e.x, P.z - e.z);
const c0 = Combat.stats.parries; let parried = 0;
__run(3, (i) => { front(); if (e.atk && e.atk.t !== undefined && P.parryWin <= 0 && i % 4 === 0) tap('Mouse2'); if (Combat.stats.parries > c0 + parried) { parried++; } if (P.time - (P.lastParryAt ?? -9) < 0.3 && i % 3 === 0) cell('parry'); });
out.parries = Combat.stats.parries - c0; out.hp = Math.round(P.hp);
for (const [debt, form] of [[9, 'spree'], [17, 'dome'], [24, 'sun']]) {
  setup(); const t = Enemies.spawn('ronin', P.x, P.z - 8, { spawn: 'none' }); t.hp = t.maxHp = 1e5; t.cooldown = 99; __run(0.1); P.hardLock = P.target = t; P.yaw = Math.atan2(t.x - P.x, t.z - P.z);
  Combat.debt = debt; hold('KeyE', true); __run(PL.GATHER_LEVELS[0] + 0.15, (i) => { front(); if (i % 30 === 0) cell(form + ' gather'); }); hold('KeyE', false);
  __run(0.4, (i) => { front(); if (i % 8 === 0) cell(form + ' unfolds'); });
  if (form !== 'spree') { mouse(0, true); __run(1.2, (i) => { front(); if (i % 12 === 0) cell(form + ' fire'); }); mouse(0, false); __run(0.3, (i) => { front(); if (i % 6 === 0) cell(form + ' after'); }); }
  else { tap('Mouse0'); __run(0.6, (i) => { front(); if (i % 6 === 0) cell(form + ' fire'); }); }
  out[form] = P.gun.form;
}
function mouse(i, on) { hold('Mouse' + i, on); Input.mouse.b[i] = on; }
__cam(null); await __sheet('clyde_front', 8); out.errs = __errs.slice(0, 3); return out;
