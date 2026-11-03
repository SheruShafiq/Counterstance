// Chapter 7, the oath, to the silence (CS-030), solo from a load at Day 4 00:58 in the chapel square: up the aisle (the priest's lines), the
// stance held (the release key: the gather), the lights sagging, his second line, the turn (the sleepers rise, the walls and the roof break),
// the dark and his body, the oath's parries with the snap, the push back, the silence, the card. As Vee, or as Clyde (switched to Vee).
//   node dev/tools/run.mjs dev/scenarios/ch7-run.js --size 1280x720 [--arg hero=clyde] [--arg letgo=1] → dev/shots/ch7_<hero>_<n>.png
// --arg letgo=1: the stance let go once before his second line (nothing fires; he waits), then held again
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, out = [], info = { ph: [] };
Settings.set('hero', hero); P.setHero(hero, true);
const shot = async (n) => { await __shot(`ch7_${hero}_${n}`); out.push(n); };
const F = () => Chapter7.scene && Chapter7.scene.f;
let last = '', T = 0; const step = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { __run(1 / 60); T += 1 / 60; const f = F(); if (f && f.ph !== last) { last = f.ph; info.ph.push([+T.toFixed(1), last, Math.round(P.hp), Campaign.clockText(), +FX.lit.toFixed(2)]); } } };
let pn = 11; { const st0 = Combat.strike; Combat.strike = function (q) { pn = (pn * 16807 + 7) % 2147483647; if (P.state !== 'gather' && pn % 10 < 7) { P.caught = false; P.rust = 0; P.parryWin = PARRY_WINDOW; } return st0.call(this, q); }; }
const C = TownArt.CHAPEL, walk = async (x, z, max = 15) => { for (let i = 0; i < max * 60 && Math.hypot(x - P.x, z - P.z) > 0.8; i++) { const dx = x - P.x, dz = z - P.z; Cam.yaw = Math.atan2(-dx, -dz); Input.touchStick = [0, 1]; step(1 / 60); } Input.touchStick = [0, 0]; };
Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); step(0.5); await shot('00_square'); info.card = Game.banner && [Game.banner.over, Game.banner.text]; if (ARGS.measure) { let t = 0; for (let i = 0; i < 120; i++) { const t0 = performance.now(); __run(1 / 60); Game.draw && Game.draw(0); t += performance.now() - t0; } info.msSquare = +(t / 120).toFixed(2); }
P.x = C.door[0]; P.z = C.door[1] + 2; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; step(0.3); await walk(C.aisle, C.door[1] - 3); await shot('01_door');
await walk(C.aisle, C.altar[1] + 9, 20); step(0.6); await shot('02_priest'); info.priestLine = Dialogue.asides[0] && Dialogue.asides[0].text;
for (let i = 0; i < 60 * 15 && Dialogue.asides.length; i++) step(1 / 60);
// the stance: held (and, with letgo, let go once and held again)
hold('KeyE', true); step(2); info.gather = P.state; await shot('03_stance');
if (ARGS.letgo) { hold('KeyE', false); step(1.5); info.afterLetGo = [P.state, F().ph, Enemies.list.filter((e) => e.alive).length]; hold('KeyE', true); step(0.5); }
for (let i = 0; i < 60 * 20 && F().ph !== 'turn'; i++) step(1 / 60); info.litAtTurn = +FX.lit.toFixed(2); step(0.8); await shot('04_turn');
step(1.6); await shot('05_rise');
for (let i = 0; i < 60 * 20 && F().ph === 'turn'; i++) step(1 / 60); step(0.3); await shot('06_dark'); step(1.2); await shot('07_body');
hold('KeyE', false); const oc0 = Oath.count; if (ARGS.measure) { step(4); const tick = () => { let t = 0; for (let i = 0; i < 120; i++) { const t0 = performance.now(); __run(1 / 60); Game.draw && Game.draw(0); t += performance.now() - t0; } return +(t / 120).toFixed(2); }; const S7 = Chapter7.scene; info.msWith = tick(); const M = S7.mass; const vis = M ? M.list.map((w) => w.fig.group && w.fig.group.visible) : []; if (M) { M.eyes.visible = false; for (const w of M.list) { if (w.farPin) CastFar.unpin(w.fig, w); w.fig.setVisible(false); } } info.msWithout = tick(); info.massN = M ? M.list.length : 0; }
for (let i = 0; i < 60 * 100 && F().ph === 'oath'; i += 3) { const e = Enemies.list.filter((q) => q.alive).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (e) { const dx = e.x - P.x, dz = e.z - P.z; Cam.yaw = Math.atan2(-dx, -dz); P.yaw = Math.atan2(dx, dz); if (i % 24 === 0) tap('Mouse0'); } step(3 / 60); if (!info.snapShot && Oath.count - oc0 >= 4) { info.snapShot = true; step(0.3); await shot('08_oath'); } if (P.state === 'dead') { info.died = (info.died || 0) + 1; Game.retry && Game.retry(); step(1); } }
info.oathParries = Oath.count - oc0; step(0.3); await shot('09_back'); step(2); await shot('10_silence'); step(2.5); await shot('11_her');
for (let i = 0; i < 60 * 10 && !(Game.banner && Game.banner.strip); i++) step(1 / 60); step(0.8); info.end = [F().ph, Campaign.clockText(), Game.banner && Game.banner.over]; await shot('12_card');
info.music = Music.playing; info.amb = Sound.Ambience && Sound.Ambience.cur; info.hero = P.hero;
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
