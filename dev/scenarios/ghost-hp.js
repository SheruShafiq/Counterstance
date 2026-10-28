// The story HUD's cracks on a hero at low health in the dark club (CS-026's diegetic.js, HQ's gate 2026-10-28: "the pale ghost"): both
// heroes at 30% and 10%, from 2, 5 and 8 m, in front, the cracks on (On the body) and off (Full) for comparison. Found: the ghost was the
// i-frames' white blink (player.js's setHit every other frame while invulnerable), which the scripts had held on; the cracks read as cracks.
//   node dev/tools/run.mjs dev/scenarios/ghost-hp.js --size 1280x720 [--arg hero=clyde] [--arg off=1] → dev/shots/ghost_<hero>[_off]_<hp>_<m>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `ghost_${hero}${ARGS.off ? '_off' : ''}`, out = [], info = {};
Settings.set('hero', hero); Player.setHero(hero, true); Settings.set('storyHud', ARGS.off ? 'full' : 'body');
Club.tutHost = () => {}; Campaign.start({ v: 1, place: 'club', stage: 1, clock: 87430, explore: false, serial: 0 }); __run(1.5); // (the dark club, no tutorial's enemies)
for (const e of Enemies.list) if (e.alive) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; Player.iframes = 0; // (no i-frames: their white blink (player.js, setHit) was the ghost, not the cracks)
for (const f of [0.3, 0.1]) {
  Player.hp = Player.maxHp * 0.9; __run(0.3); Player.hp = Player.maxHp * f; __run(3.0); Player.iframes = 0; // (the cracks born, cooled)
  const J = Player.J, c = J.hip.clone().lerp(J.neck, 0.5);
  for (const d of [2, 5, 8]) { const prev = Game.state; Game.state = 'cutscene'; const yaw = Player.yaw + 0.3; Cam.cine = { menu: true, k: 60, pos: new V3(c.x + Math.sin(yaw) * d, c.y + 0.3 + d * 0.12, c.z + Math.cos(yaw) * d), look: c.clone(), fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); const n = `${tag}_${Math.round(f * 100)}_${d}`; await __shot(n); out.push(n); Game.state = prev; Cam.cine = null; }
  info[f] = { hp: Player.hp, cracks: Diegetic.cracks.get('player') && Diegetic.cracks.get('player').n };
}
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
