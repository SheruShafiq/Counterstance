// The Pyre, Clyde's parries by weight, and the light shafts' looks (2026-10-16, FB-887 to FB-889), seen in play.
//   node dev/tools/run.mjs dev/scenarios/pyre.js          → dev/shots/pyre_*.png and the numbers
// 1. Clyde at rung 80 fires once at three swordsmen 7-9 m off: frames at the needle, the eruption, the hold, the collapse, the smoke
//    (the play camera), and from the side; the damage, how high they went and how long they stayed up.
// 2. His parry, light, medium and heavy, one after another from the side (the weight layer: the dust, the ring, the chips).
// 3. A heavy parry's shafts in each look: Screen (old), Beams, Blades, with a body standing in front of the source.
const P = Player, out = {}, bad = [];
const fresh = () => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero('clyde', true); place(-95, 7, 0); P.hp = P.maxHp; Combat.debt = 0; Combat.streak = 0; __run(0.3); };
const mk = (dx, dz, hp = 1e4) => { const e = Enemies.spawn('ronin', P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; e.cooldown = 99; e.guards = () => false; return e; };
const aimAt = (e) => { for (let k = 0; k < 8; k++) { const c = R.camera.position, ec = e.center, dx = ec[0] - c.x, dz = ec[2] - c.z; Cam.yaw = Math.atan2(-dx, -dz); __run(1 / 60); } };

// ── 1. the Pyre ──
fresh(); Gun.setLevel(P, 80); __run(0.2); out.rung = `${P.gun.ladder} at ${P.gun.level}`; if (P.gun.ladder !== 'pyre') bad.push('rung 80 is not the Pyre');
const foes = [mk(0, -7), mk(0.8, -8), mk(-0.7, -8.5)]; __run(0.3); aimAt(foes[0]);
const hp0 = foes.map((e) => e.hp), y0 = foes.map((e) => e.y); let peak = 0, airT = 0;
tap('Mouse0');
const at = { needle: 0.07, erupt: 0.2, hold: 0.55, late: 0.95, collapse: 1.2, smoke: 1.7 }; let t = 0;
for (const [name, when] of Object.entries(at)) { __run(when - t, () => { let up = 0; for (let i = 0; i < foes.length; i++) { const h = foes[i].y - y0[i]; peak = Math.max(peak, h); if (h > 1) up = 1; } airT += up / 60; }); t = when; __shot('pyre_play_' + name); }
out.pyre = { dmg: foes.map((e, i) => Math.round(hp0[i] - e.hp)), peakHeight: +peak.toFixed(1), secondsUp: +airT.toFixed(2), live: Pyre.live.length, errs: __errs.length };
if (!(out.pyre.dmg[0] > 30)) bad.push('the Pyre hurt nobody'); if (!(peak > 2)) bad.push('nobody went up');
// from the side, a second shot: the whole pillar
fresh(); Gun.setLevel(P, 80); { const e = mk(0, -8); __run(0.3); aimAt(e); tap('Mouse0'); const r = Cam.right(new THREE.Vector3()); __cam([P.x + r.x * 16, P.y + 5, P.z + r.z * 16 - 5], [P.x, P.y + 4, P.z - 7]);
  for (let i = 1; i <= 12; i++) { __run(i <= 2 ? 0.07 : 0.15); __cell(`${(i <= 2 ? i * 0.07 : 0.14 + (i - 2) * 0.15).toFixed(2)} s`, P.x, P.y + 4, P.z - 8, 700); }
  await __sheet('pyre_side', 6); __cam(null); }

if (ARGS.only === 'side') return { out, bad };
// ── 2. his parries by weight, from the side ──
fresh(); { const r = Cam.right(new THREE.Vector3()), x = P.x, y = P.y + 1.3, z = P.z - 0.7;
  for (const w of ['light', 'medium', 'heavy']) { FX.reset(); __cam([P.x + r.x * 4, P.y + 1.2, P.z + r.z * 4], [P.x, P.y + 0.9, P.z]); __run(0.05);
    Deflect.fx({ kind: 'melee', weight: w, x, y, z, fx: x, fy: y + 0.2, fz: z - 1.2 }, w); __run(1 / 60); __cell(w + ' +0', P.x, P.y + 0.8, P.z, 520); __run(0.1); __cell(w + ' +0.1 s', P.x, P.y + 0.8, P.z, 520); __run(0.15); __cell(w + ' +0.25 s', P.x, P.y + 0.8, P.z, 520); }
  await __sheet('pyre_clyde_parries', 3); __cam(null); }

// ── 3. the shafts' looks, a body between the camera and the source ──
const style0 = Settings.v.shaftStyle, bs0 = Settings.v.beamShafts, sh0 = Settings.v.shafts;
fresh(); { const e = mk(0.4, -2.2); __run(0.3); const r = Cam.right(new THREE.Vector3());
  for (const st of [0, 1, 2]) { Settings.v.shaftStyle = st; Settings.v.beamShafts = 1; Settings.v.shafts = 1; FX.reset(); __cam([P.x + r.x * 1.5, P.y + 1.4, P.z + 3.5], [P.x, P.y + 1.4, P.z - 2]); __run(0.05);
    const x = P.x + 0.1, y = P.y + 1.4, z = P.z - 1.0; FX.blackout(0.5); FX.shafts(x, y, z, 1, '#fff2dc'); FX.keyLight(x, y, z, 2.1, '#fff2dc');
    for (const w of [0.03, 0.15, 0.4]) { __run(w - (w === 0.03 ? 0 : w === 0.15 ? 0.03 : 0.15)); __cell(`${['screen', 'beams', 'blades'][st]} ${w}s`, x, y, z, 760); } }
  await __sheet('pyre_shafts', 3); __cam(null); }
Settings.v.shaftStyle = style0; Settings.v.beamShafts = bs0; Settings.v.shafts = sh0;
await Promise.all(__shots);
out.errs = __errs.slice(0, 3); out.bad = bad;
return out;
