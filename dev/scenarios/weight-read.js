// The story HUD's Weight after the scarf (CS-026, HQ 2026-10-30): the rim's colour steps warmer at each Counter's cost, the core fills; a
// fight in the campaign at the play camera (a ronin ahead), behind and in front, at Weight 0, 6, 12 and 22, mid-blackout, the gather's gold
// beside the top step; Vee, then Clyde (--arg hero=clyde)
//   node dev/tools/run.mjs dev/scenarios/weight-read.js --size 1280x720 [--arg hero=clyde] → dev/shots/weight_<hero>_<view>_<n>.png
await import('/dev/drive.js');
const P = Player, out = {}, hero = ARGS.hero || 'vee';
Settings.set('hero', hero); P.setHero(hero, true); Settings.set('storyHud', 'body'); Settings.set('perfHud', false);
__cam(null); Campaign.start({ v: 1, explore: false, serial: 0, place: 'approach', stage: 0, clock: 86400 }); __run(0.5); Game.banner = null;
const e = Enemies.spawn('ronin', 0, 145.5, { spawn: 'none' }); e.cooldown = 99; e.ai = false; e.hp = e.maxHp = 1e5;
const place = (front) => { P.x = 0; P.z = 150; P.y = World.groundAt(0, 150); P.vx = P.vz = 0; P.yaw = Math.PI; P.state = 'free'; Cam.yaw = front ? Math.PI : 0; Cam.pitch = 0.12; };
const rim = () => { const m = P.fig.mats ? P.fig.mats[0] : P.fig.mat; return '#' + m.uniforms.uRim.value.getHexString(); };
for (const view of ['back', 'front']) for (const w of [0, 6, 12, 22]) {
  place(view === 'front'); Combat.debt = w; __run(0.6); Diegetic.before(); out[`${view}_${w}`] = rim(); Diegetic.after(); await __shot(`weight_${hero}_${view}_${w}`);
}
place(false); Combat.debt = 22; __run(0.3); FX.blackout(0.5); __run(0.12); out.dark = FX.lit.toFixed(2); await __shot(`weight_${hero}_dark_22`);
// the gather's gold, the rim's own signal, next to the top step
__run(0.8); P.state = 'gather'; P.stateT = 0; __run(1 / 60); Diegetic.before(); out.gather = rim(); Diegetic.after(); await __shot(`weight_${hero}_gather`);
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 5) };
