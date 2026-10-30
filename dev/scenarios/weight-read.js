// The story HUD's Weight on Vee after the scarf (CS-026, HQ 2026-10-30: FB-1162 took the scarf, the Weight's carrier): a fight in the campaign
// at the play camera, the story HUD on the body, at Weight 0, 3 and 6; does it read from the suit's lines and core alone?
//   node dev/tools/run.mjs dev/scenarios/weight-read.js --size 1280x720 → dev/shots/weight_<n>.png
await import('/dev/drive.js');
const P = Player, out = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('storyHud', 'body'); Settings.set('perfHud', false);
__cam(null); Campaign.start({ v: 1, explore: false, serial: 0, place: 'approach', stage: 0, clock: 86400 }); __run(0.5); Game.banner = null;
P.x = 0; P.z = 150; P.y = World.groundAt(0, 150); P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.12;
const e = Enemies.spawn('ronin', 0, 145.5, { spawn: 'none' }); e.cooldown = 99; e.ai = false; e.hp = e.maxHp = 1e5;
for (const w of [0, 3, 6]) { Combat.debt = w; __run(0.6); out[w] = { fighting: Diegetic.fighting(), on: Diegetic.on() }; await __shot(`weight_${w}`); }
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
