// Vee from the scabbard (FB-1222, 2026-11-04): HQ's two sheets before it lands. (1) a fight strobe: sheathed, the draw (s1 from the scabbard),
// the string on, then the noto; (2) the openers from the scabbard beside today's (drawn): s1, the dash's impale, the sprint's, the air cut,
// at their start, half way, the contact and after. The game's look, from her side, the camera held.
//   node dev/tools/run.mjs dev/scenarios/vee-iai.js        → dev/shots/vee_iai_fight.png, vee_iai_openers.png
await import('/dev/drive.js');
const P = Player, out = {}, keys = ['KeyW', 'ShiftLeft', 'Space', 'Mouse0', 'Mouse2'];
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; if (e.dispose) e.dispose(); } Enemies.list.length = 0;
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); PG.invulnerable = true;
const side = (lab, k = 4.6) => { const r = new V3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)), F = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), T = new V3(P.x + F.x * 0.8, P.y + 1, P.z + F.z * 0.8); __cam([T.x + r.x * k, T.y + 0.3, T.z + r.z * k], [T.x, T.y, T.z]); __run(0.001); Game.draw(0); __cell(lab, T.x, T.y, T.z, 420); };
const reset = (grip) => { for (const k of keys) hold(k, false); P.setHero('vee', true); place(-95, 7, 0); P.state = 'free'; P.vx = P.vz = P.vy = 0; __run(0.5); P.vGrip = grip; P.vm.tr = null; P.vm.lastCut = P.time; P.vm.iai = null; __run(0.05); };
let e = null; const dummy = () => { if (e) { e.alive = false; e.dispose && e.dispose(); Enemies.list.length = 0; } e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 1.7, P.z + Math.cos(P.yaw) * 1.7, { spawn: 'none' }); e.hp = e.maxHp = 1e5; e.cooldown = 99; e.ai = false; e.guards = () => false; };
try {
  // (1) the fight: the draw, the string, the noto
  reset(VG.SHEATH); dummy(); side('sheathed, at him'); tap('Mouse0');
  for (let i = 0; i < 5; i++) { __run(1 / 30); side(`the draw +${((i + 1) / 30).toFixed(2)}`); }
  for (let n = 0; n < 5; n++) { tap('Mouse0'); __run(0.02); const a = P.attack; if (!a) { __run(0.15); continue; } const ct = strikeT(A[a.def.clip]); __run(Math.max(0, ct - a.t)); side(`${a.key} contact`); __run(Math.max(0.05, a.def.cancel - P.attack.t)); }
  let notoT = null; for (let i = 0; i < 240; i++) { __run(1 / 120); if (P.vm.tr && P.vm.tr.how === 'noto') { notoT = P.time; break; } }
  out.noto = notoT !== null; for (let i = 0; i < 4; i++) { side(`noto +${(i * 0.1).toFixed(1)}`); __run(0.1); } side(`sheathed again (${P.vGrip === VG.SHEATH ? 'yes' : 'no'})`);
  await __sheet('vee_iai_fight', 6);
  // (2) the openers, from the scabbard beside today's drawn
  const openers = [
    ['s1', () => { tap('Mouse0'); }],
    ['dash impale', () => { tap('ShiftLeft'); __run(0.06); tap('Mouse0'); }],
    ['sprint impale', () => { hold('KeyW', true); hold('ShiftLeft', true); __run(1.0); tap('Mouse0'); }],
    ['air cut', () => { tap('Space'); __run(0.25); tap('Mouse0'); }],
  ];
  out.openers = {};
  for (const [name, go] of openers) for (const [grip, gn] of [[VG.SHEATH, 'scabbard'], [VG.REV, 'today']]) {
    reset(grip); go(); const rec = []; let shot = 0;
    for (let i = 0; i < 90; i++) { __run(1 / 120); const a = P.attack; if (a && shot === 0 && a.t > 0.015) { side(`${name} · ${gn} · start`); shot = 1; } if (a && shot === 1 && a.t >= ((a.def.active && a.def.active[0]) || 0.1) * 0.5) { side(`${name} · ${gn} · half`); shot = 2; } if (a && shot === 2 && a.t >= ((a.def.active && a.def.active[0]) || 0.1)) { side(`${name} · ${gn} · contact`); shot = 3; } if (a && shot === 3 && a.t >= ((a.def.active && a.def.active[0]) || 0.1) + 0.12) { side(`${name} · ${gn} · after`); shot = 4; break; } if (P.state === 'vImpaleCharge') rec.push('charge'); }
    out.openers[name + ' ' + gn] = { shots: shot, key: P.attack && P.attack.key, charged: rec.length, drew: !!P.vm.iai || grip !== VG.SHEATH };
    for (const k of keys) hold(k, false); __run(0.6);
  }
  await __sheet('vee_iai_openers', 4);
} finally { for (const k of keys) hold(k, false); __cam(null); PG.invulnerable = false; }
return { ...out, errs: __errs.slice(0, 3) };
