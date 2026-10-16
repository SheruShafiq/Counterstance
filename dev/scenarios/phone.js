// The phone, as the player sees it: an iPhone 15 Pro's landscape size, touch controls on, a short fight in the dojo.
//   node dev/tools/run.mjs dev/scenarios/phone.js --size 852x393 --screenshot phone     → dev/shots/phone.png (touch buttons included)
// (__shot can't show the touch buttons: they're HTML over the canvas, so use --screenshot. 2026-10-05: the HUD showed a keyboard
// hint and the Counter names ran into each other, and no capture could see the thumbs' layer.)
Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
// --arg title=1: the title's opening on a first visit, tapped at 2 s: it plays on, the red hint says it skips next time (FB-745, CS-202,
// 2026-10-16); --arg title=2: a second visit, the same tap lands on the resting title
if (ARGS.title) { const P = window.__titleIntro; try { if (ARGS.title == 2) localStorage.setItem('cs3_titleSeen', '1'); else localStorage.removeItem('cs3_titleSeen'); } catch (e) { /* blocked */ } Game.toTitle(); __run(0.2);
  P.restart(true); Title.ui('pointer'); P.age(2); Title.ui('pointer'); __run(1); const st = P.get();
  if (typeof WhatsNew !== 'undefined') WhatsNew.close(); // (its panel opens over the menu; the shot is of the title)
  for (let i = 0; i < (ARGS.title == 2 ? 30 : 8); i++) { P.draw(1); await new Promise((r) => __realTimeout(r, 50)); } return { title: st, touch: Touch.on }; } // (real time for the fades: the harness's frames are fake)
Game.startPlayground(ARGS.station ?? 9); __run(0.6);
for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
place(-95, 0, 0); const e = Enemies.spawn('ronin', -95, -3, { spawn: 'none' }); e.hp = e.maxHp = 300; e.guards = () => false;
Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); window.__auto = true; Combat.debt = ARGS.weight ?? 7; __run(0.5);
for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.25); } __run(ARGS.wait ?? 1.5);
return { touch: Touch.on, w: R.w, h: R.h, prompt: Prompt.cur && Prompt.cur.text };
