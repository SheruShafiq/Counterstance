// The red line through the heroes (FB-1171, the user 2026-10-30: "a whole weird red line going through the characters Idk what its about"):
// the story HUD's health cracks (js/diegetic.js) left a dim red seam across the torso after a hit cooled, for as long as the hero was down any
// health. Vee in the story at 70%: the seam as it was, the same frame now, and a fresh hit's flare (the job the cracks keep).
//   node dev/tools/run.mjs dev/scenarios/redline.js --size 1280x720 → dev/shots/redline_<before|after|hit>.png
await import('/dev/drive.js');
const P = Player; Settings.set('hero', 'vee'); P.setHero('vee', true);
Campaign.start({ v: 1, place: 'ring', stage: 0, clock: 86400, explore: false, serial: 0 }); __run(1.5); Game.banner = null; Dialogue.asides && (Dialogue.asides.length = 0);
P.x = 0; P.z = 40; P.y = World.groundAt(0, 40, 1); P.yaw = Math.PI; Cam.yaw = 0; __run(0.3);
const back = () => __cam([P.x + 0.3, 1.6, P.z + 2.4], [P.x, 1.25, P.z]);
P.hp = 0.7 * P.maxHp; __run(3.5); const info = { on: Diegetic.on(), hp: P.hp };
const now = Diegetic.heatCol; Diegetic.heatCol = function (h, out) { now.call(this, h, out); if (h <= 1) { const k = h * h; for (let i = 0; i < 3; i++) out[i] += [0.12, 0.012, 0][i] * (1 - k); } return out; }; // (the seam as it was)
back(); __run(0.05); await __shot('redline_before'); Diegetic.heatCol = now;
back(); __run(0.05); await __shot('redline_after');
P.hp -= 0.15 * P.maxHp; __run(0.08); back(); __run(0.02); await __shot('redline_hit'); __cam(null);
await Promise.all(window.__shots || []); return { info, errs: __errs.slice(0, 3) };
