// The wedding night's walk, solo (docs/FIRSTHOUR.md, 2026-11-04): the other one beside you on Chapel Square and the Long Streets. Walks the
// square from the doors to its exit, then the street at a run, then a sprint, and records how far the partner is from you every second,
// whether it was ever left behind in view, the movement pieces' chips, the hands while walking, the clock (moved by how far you've come), where each of the walk's lines is said, and frames from the play camera.
//   node dev/tools/run.mjs dev/scenarios/nightwalk.js --size 1280x720 [--arg hero=clyde] → dev/shots/nightwalk_*.png
await import('/dev/drive.js');
const P = Player, hero = ARGS.hero || 'vee', info = { hero, square: [], street: [], seenFar: 0, lines: {}, chips: {}, clock: {} };
Settings.set('hero', hero); P.setHero(hero, true); Settings.set('perfHud', false);
const walk = async (id, key, sprint, shots, row) => {
  const d = TOMBAUGH.find((t) => t.id === id); Campaign.start({ v: 1, place: id, stage: 0, clock: d.clock || 86400, explore: false, serial: 0 }); __run(1); Game.banner = null;
  const ex = d.exit; (info.clock[id] = info.clock[id] || []).push(Campaign.clockText()); for (let i = 0; i < 600; i++) __run(1 / 60); info.clock[id].push('still 10 s: ' + Campaign.clockText()); Input.keys.add('KeyW'); if (sprint) Input.keys.add('ShiftLeft'); let t = 0, shot = 0, said = null;
  for (let i = 0; i < 60 * 120 && Math.hypot(P.x - ex[0], P.z - ex[1]) > 4; i++) {
    const a = Math.atan2(ex[0] - P.x, ex[1] - P.z); Cam.yaw = a + Math.PI; __run(1 / 60); t += 1 / 60;
    const k = NightWalk.S && NightWalk.S.mate, dd = k ? Math.hypot(k.x - P.x, k.z - P.z) : -1;
    if (k && dd > 4 && kidSeen(k)) info.seenFar++;
    if (i % 60 === 0) row.push(+dd.toFixed(1)); if (i === 1800) info.clock[id].push('30 s: ' + Campaign.clockText());
    const a0 = Dialogue.asides[0]; if (a0 && a0 !== said) { said = a0; (info.lines[id] = info.lines[id] || []).push([+P.z.toFixed(0), +t.toFixed(1), a0.who, a0.text.slice(0, 24)]); }
    if (Teach.cur && Teach.word && Teach.word !== info.lastChip) { info.lastChip = Teach.word; (info.chips[id] = info.chips[id] || []).push([+P.z.toFixed(0), Teach.word]); }
    if (shots && i > 0 && i % shots === 0) { Game.banner = null; await __shot(`nightwalk_${id}_${shot++}`); }
  }
  info.clock[id].push('exit: ' + Campaign.clockText()); Input.keys.delete('KeyW'); Input.keys.delete('ShiftLeft'); return +t.toFixed(1);
};
info.squareSecs = await walk('chapel', 'KeyW', false, 240, info.square);
info.streetSecs = await walk('approach', 'KeyW', false, 900, info.street);
info.sprint = []; info.sprintSecs = await walk('approach', 'KeyW', true, 0, info.sprint);
// hand in hand: the walk (Alt, a toggle) beside each other, then a run lets go
Campaign.start({ v: 1, place: 'approach', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(1); Game.banner = null; P.yaw = Math.PI; Cam.yaw = 0;
Input.keys.add('KeyW'); Input.press('walk'); for (let i = 0; i < 360; i++) { Cam.yaw = 0.5; P.yaw = Math.PI; __run(1 / 60); } info.handWalk = +(NightWalk.S.handK || 0).toFixed(2); Game.banner = null; await __shot('nightwalk_hands');
Input.press('walk'); for (let i = 0; i < 90; i++) __run(1 / 60); info.handRun = +(NightWalk.S.handK || 0).toFixed(2); Input.keys.delete('KeyW');
info.mate = !!(NightWalk.S && NightWalk.S.mate);
await Promise.all(window.__shots || []); return { info, errs: __errs.slice(0, 5) };
