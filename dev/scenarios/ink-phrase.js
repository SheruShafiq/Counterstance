// The ink phrase (FB-597 to 599, 2026-10-12): an extreme moment as one ordered phrase (FX.phrase). A real scene, the hero and two
// enemies, the moment fired for real (a dive that costs health, or a sprint charged past its ceiling), the screen grabbed every
// frame for 0.6 s and twelve of them laid out as one sheet, time under each. Off is the same moment without the phrase.
//   node dev/tools/run.mjs dev/scenarios/ink-phrase.js --arg opt=phrase --arg moment=dive     (opt: off crackle ring phrase; moment: dive rush jump)
const W = 480, H = 270, PICK = [0, 1, 2, 3, 5, 8, 11, 15, 20, 26, 33, 40];
const grab = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(document.getElementById('gl'), 0, 0, W, H); return c; };
__reseed(7); Game.start(1); __run(0.4); Enemies.list.slice(2).forEach((q) => { q.alive = false; q.dispose && q.dispose(); }); Enemies.list.length = Math.min(2, Enemies.list.length);
Variant.v.inkPhrase = ARGS.opt || 'phrase';
const P = Player; P.x = 0; P.z = 6; P.yaw = 0; Enemies.list.forEach((e, i) => { e.x = i ? 2.5 : -2.5; e.z = 9; e.state = 'idle'; });
__run(0.3); __cam([3.5, 3.2, 0.5], [0, 1, 7]); __run(0.05); FX.reset();
const m = ARGS.moment || 'dive';
if (m === 'dive') { P.state = 'dive'; P.diveImpact(70); }
else if (m === 'rush') { P.sprint = true; P.rushBonus = MV.RUSH_GAIN * 6; P.launchRush([0, 1], 1); }
else { FX.phrase(P.x, P.y + 0.3, P.z, 'launch', 1, COL.gold, 0, 1); }
const frames = [];
for (let i = 0; i <= 40; i++) { if (PICK.includes(i)) frames.push([i, grab()]); __run(1 / 60); }
const sheet = document.createElement('canvas'); sheet.width = W * 4; sheet.height = (H + 18) * 3; const g = sheet.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height);
frames.forEach(([i, c], k) => { const x = (k % 4) * W, y = Math.floor(k / 4) * (H + 18); g.drawImage(c, x, y); g.fillStyle = '#ddd'; g.font = '13px monospace'; g.fillText(Math.round(i / 60 * 1000) + ' ms', x + 6, y + H + 13); });
const name = `ink_phrase_${m}_${Variant.v.inkPhrase}.png`;
await fetch('/shot?name=' + name, { method: 'POST', body: sheet.toDataURL('image/png') });
return { image: 'dev/shots/' + name };
