// The frame's cost of the story's HUD (CS-026, js/diegetic.js) against the full implant HUD, in the same club fight, in turns, gl.finish in the
// frame, the HUD's canvas drawn too.  node dev/tools/run.mjs dev/scenarios/story-hud-cost.js --size 852x393 --arg phone=1
await import('/dev/drive.js');
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87300, explore: false, serial: 0 }); __run(0.5); Player.x = 0; Player.z = -21; __run(0.1); Campaign.use();
for (let g = 0; g < 40 && Enemies.list.filter((e) => e.alive).length < 3; g++) __run(0.25); Player.hp = Player.maxHp * 0.4; Player.iframes = 999; Combat.debt = 20;
for (const e of Enemies.list) if (e.alive) e.posture = 1.5;
const gl = R.renderer.getContext(), ms = { body: [], full: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
for (let r = 0; r < 6; r++) for (const k of ['body', 'full']) { Settings.set('storyHud', k); __run(0.1); const t0 = performance.now(); __run(0.33); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
Settings.set('storyHud', 'body');
return { body: med(ms.body), full: med(ms.full), all: ms, alive: Enemies.list.filter((e) => e.alive).length, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height };
