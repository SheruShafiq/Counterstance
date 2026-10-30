// Vee's grapple in play, as approved (FB-1161, 2026-10-29: the ODM gear went, the Pathfinder grapple stays): Day 2's Lower Ring at 18:00,
// the hook given, the aim raised till the dot bites the bridge's lit board, X held and let go; frames of the aim, the rope, the pull and
// the landing on the bridge from the play camera. Then Clyde in the same street: his meathook into a ronin 12 m ahead, reeled in.
//   node dev/tools/run.mjs dev/scenarios/grapple-bridge.js --size 1280x720   → dev/shots/grapple_<hero>_<moment>.png
await import('/dev/drive.js');
const P = Player, out = {};
const shot = async (n) => { Game.draw(1 / 60); await __shot('grapple_' + n); (out.shots ||= []).push(n); };
const ring = (hero) => { Settings.set('hero', hero); P.setHero(hero, true); Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); __run(1.5); Campaign.explore = true; Unlocks.grant && Unlocks.grant('grapple'); Dialogue.asides.length = 0; PG.invulnerable = true; };
// Vee: the bridge's board
ring('vee'); P.x = 0; P.z = 51; P.y = 0; P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(0.3);
let aimed = null; for (let p = 0; p >= -0.9 && aimed === null; p -= 0.03) { Cam.pitch = p; __run(1 / 60); P.updateAim(); if (P.aim && P.aim.ok && P.aim.y > 7) aimed = +p.toFixed(2); }
const v = out.vee = { aimPitch: aimed, top: 0, states: [] };
hold('KeyX', true); __run(0.2); await shot('vee_aim'); hold('KeyX', false); __run(1 / 60);
let rope = false, pull = false; for (let i = 0; i < 240; i++) { __run(1 / 60); const s = Math.hypot(P.vx, P.vy, P.vz); v.top = Math.max(v.top, s); if (v.states[v.states.length - 1] !== P.state) v.states.push(P.state);
  if (!rope && P.hook) { rope = true; __run(4 / 60); await shot('vee_rope'); } if (!pull && P.state === 'grapple' && P.stateT > 0.12) { pull = true; await shot('vee_pull'); } if (pull && P.onGround && i > 30) break; }
__run(0.4); await shot('vee_landed'); v.landedY = +P.y.toFixed(2); v.top = +v.top.toFixed(1); v.yaw = +Cam.yaw.toFixed(3);
// Clyde: the meathook into a man
ring('clyde'); P.x = 0; P.z = 51; P.y = 0; P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.05; __run(0.3);
const e = Enemies.spawn('ronin', 0, 39, { spawn: 'none' }); e.cooldown = 99; __run(0.4);
const c = out.clyde = { top: 0, states: [], d0: +Math.hypot(e.x - P.x, e.z - P.z).toFixed(1) };
hold('KeyX', true); __run(2 / 60); hold('KeyX', false); let bit = false;
for (let i = 0; i < 150; i++) { __run(1 / 60); c.top = Math.max(c.top, Math.hypot(P.vx, P.vz)); if (c.states[c.states.length - 1] !== P.state) c.states.push(P.state); if (!bit && P.state === 'meathook') { bit = true; __run(6 / 60); await shot('clyde_reel'); } }
c.d1 = +Math.hypot(e.x - P.x, e.z - P.z).toFixed(1); c.top = +c.top.toFixed(1); await shot('clyde_after');
out.errs = window.__errs.slice(0, 4);
return out;
