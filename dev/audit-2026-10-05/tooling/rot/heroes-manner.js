const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// How the heroes carry themselves (CS-189, manner in anims.js), measured and photographed: effort and breath (a sprint raises
// them, rest lets them fall), the head on a threat to one side, the lean into a turn (the right way), the chest past a hard stop,
// each one's run lean (Clyde about half of Vee's), then close-ups of what tells them apart (Vee's goggles, Clyde's rig) and a parry's
// flash, Clyde reading his rig at rest, and each from the play camera. Sheet: dev/shots/manner.jpg.
//   node dev/tools/run.mjs dev/scenarios/heroes-manner.js
const P = Player, out = {};
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
const fresh = (hero) => { Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0; Player.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; P.exert = 0; Cam.yaw = 0; __run(0.8); };
const photo = (label, yawOff, dist, h, lookY, size = 420) => {
  const a = P.yaw + yawOff, cam = R.camera; cam.position.set(P.x + Math.sin(a) * dist, P.y + h, P.z + Math.cos(a) * dist); cam.lookAt(P.x, P.y + lookY, P.z); cam.updateMatrixWorld();
  Game.draw(0); __cell(label, P.x, P.y + lookY, P.z, size);
};
const rate = (sec) => { const p0 = P.breathPh; let turns = 0, last = p0; __run(sec, () => { if (P.breathPh < last) turns++; last = P.breathPh; }); return +((turns + (P.breathPh - p0) / (2 * Math.PI)) / sec * 60).toFixed(1); }; // breaths a minute
for (const hero of ['vee', 'clyde']) {
  const o = out[hero] = {};
  fresh(hero);
  photo(`${hero}: from the play camera`, Math.PI + 0.3, 4.6, 2.0, 1.0, 460);
  o.restBreaths = rate(4);
  hold('KeyW', true); tap('ShiftLeft'); let lean = 0, n = 0; __run(4, () => { if (P.anim.proc === procRun || P.anim.proc === procRush) { lean += P.anim.pose.lean; n++; } });
  o.sprintLeanDeg = +(lean / Math.max(1, n) * 180 / Math.PI).toFixed(1); o.exertAfterSprint = +P.exert.toFixed(2);
  // a hard stop: the chest carries on, then rocks back
  hold('KeyW', false); let peak = 0, back = 0; __run(1.2, () => { peak = Math.max(peak, P.rock || 0); back = Math.min(back, P.rock || 0); });
  o.stopRockDeg = [+(peak * 180 / Math.PI).toFixed(1), +(back * 180 / Math.PI).toFixed(1)];
  o.spentBreaths = rate(2); __run(6); o.exertAfterRest = +P.exert.toFixed(2); o.restedBreaths = rate(3);
  // a threat off to the right: the head turns to it (positive = right)
  const ch = P.yaw, e = Enemies.spawn('ronin', P.x - Math.cos(ch) * 5 + Math.sin(ch) * 3, P.z + Math.sin(ch) * 5 + Math.cos(ch) * 3, { spawn: 'none' }); e.cooldown = 99; e.hp = e.maxHp = 1e5;
  __run(1.5); o.headOnThreatDeg = +((P.lookY || 0) * 180 / Math.PI).toFixed(1);
  photo(`${hero}: eyes on the threat`, 0.35, 3.0, 1.5, 1.1);
  e.alive = false; Enemies.list.length = 0; __run(0.5);
  // a turn: run while the camera swings left, so the run curves left; the body should lean left (bank < 0)
  hold('KeyW', true); __run(0.6); let bank = 0, turn = 0, m = 0; __run(1.4, () => { Cam.yaw += 1.6 / 60; bank += P.bankK || 0; turn += P.turn || 0; m++; });
  o.turnRate = +(turn / m).toFixed(2); o.bankDeg = +(bank / m * 180 / Math.PI).toFixed(1);
  photo(`${hero}: leaning into a turn`, Math.PI, 3.6, 1.4, 0.95);
  hold('KeyW', false); __run(1.5);
  // what tells them apart, up close
  if (hero === 'vee') { photo('vee: goggles (3/4)', 0.6, 0.85, 1.72, 1.6, 300); photo('vee: goggles (side)', Math.PI / 2, 0.85, 1.7, 1.6, 300); photo('vee: goggles (back)', Math.PI * 0.85, 0.9, 1.75, 1.6, 300); }
  else { photo('clyde: the rig (front)', -0.5, 1.1, 1.1, 1.0, 320); photo('clyde: the rig (side)', -Math.PI / 2, 1.1, 1.1, 1.0, 320); photo('clyde: the rig (play camera)', Math.PI + 0.4, 3.8, 1.9, 1.0, 420); }
  // a parry's flash: their colours on the side it lights
  { const r = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.2, P.z + Math.cos(P.yaw) * 2.2, { spawn: 'none' }); r.hp = r.maxHp = 1e5; r.cooldown = 0; window.__auto = true; let ok = false; __run(6, () => (ok = P.time - (P.lastParryAt ?? -9) < 0.03)); window.__auto = false; o.parried = ok; if (ok) { photo(`${hero}: a parry's flash`, 0.5, 3.0, 1.3, 1.0); photo(`${hero}: a parry's flash (back)`, Math.PI + 0.5, 3.0, 1.3, 1.0); } r.alive = false; Enemies.list.length = 0; __run(0.4); }
  // Clyde's own idle: at rest with the pistol and nobody near, he reads his rig
  if (hero === 'clyde') { let ok = false; __run(14, () => (ok = P.gun && P.gun.fidT > 1.1)); o.rigCheck = ok; if (ok) { photo('clyde: checks his rig', -0.7, 1.9, 1.5, 1.25, 360); photo('clyde: checks his rig (side)', -Math.PI / 2, 1.9, 1.45, 1.25, 360); } }
}
await __sheet('manner', 5);
Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]); Player.setHero('vee', true);
return { out, errs: __errs.slice(0, 5) };
