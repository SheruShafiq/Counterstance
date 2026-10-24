// The Mac's frame number (CS-139: "every build gets a phone frame number", the Mac's beside it). 30 s of a real wave-5 arcade fight with the
// bot of js/hud.js (PerfBot's rules: never dies, closes on the nearest enemy, attacks), every frame timed by hand: Game.frame on the harness's
// fixed 60 Hz clock, the GPU waited for (gl.finish), so the number is what a frame costs on this machine, not a throttled headless
// requestAnimationFrame's (profile.mjs's reason). Returns the same text as the F3 overlay's copy report (Perf.report); file it with
//   node dev/tools/run.mjs dev/scenarios/perf-wave5.js --size 1470x956 --arg device=mac-m4air | node -e "..." (or POST it to dev/serve.mjs /perf)
// Run on a quiet Mac (uptime first: memory measure-perf-on-quiet-mac); --arg hero=vee|clyde --arg wave=5 --arg sec=30
const HERO = ARGS.hero || 'vee', WAVE = ARGS.wave || 5, SEC = ARGS.sec || 30, P = Player, g = R.renderer.getContext();
Settings.set('perfHud', true); Player.setHero(HERO, true); Game.start(WAVE); __run(0.2); Player.setHero(HERO, true);
const ms = []; let cd = 0, most = 0; const N = Math.round(SEC * 60);
for (let i = 0; i < 300; i++) { P.hp = P.maxHp; __run(1 / 60); } // settle: the wave's intro, the first spawns, shaders
for (let i = 0; i < N; i++) {
  P.hp = P.maxHp; let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } }
  hold('KeyW', false); hold('KeyS', false);
  if (b) { Cam.yaw = Math.atan2(b.x - P.x, b.z - P.z) + Math.PI; const near = HERO === 'vee' ? 2.2 : 7; hold('KeyW', bd > near); hold('KeyS', HERO !== 'vee' && bd < 4); cd -= 1 / 60; if (bd < (HERO === 'vee' ? 3.5 : 16) && cd <= 0) { Input.press('attack'); cd = HERO === 'vee' ? 0.28 : 0.2; } }
  most = Math.max(most, Enemies.list.filter((e) => e.alive).length);
  const t0 = performance.now(); __run(1 / 60); g.finish(); ms.push(performance.now() - t0);
}
hold('KeyW', false); hold('KeyS', false);
ms.forEach((v, i) => { Perf.rec[i] = v; }); Perf.recN = ms.length; Perf.recI = ms.length % Perf.rec.length; // (the hand-timed frames in place of the fake clock's)
const rep = Perf.report().replace(/^(device: ).*$/m, `$1${ARGS.device || 'mac-headless'}`).replace(/ · display ~\d+ Hz/, '').replace(/\n$/, ` · bot, hand-timed CPU+GPU (gl.finish)\n`);
return { most, report: rep.split('\n') };
