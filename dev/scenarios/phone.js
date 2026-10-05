// The phone, as the player sees it: an iPhone 15 Pro's landscape size, touch controls on, a short fight in the dojo.
//   node dev/tools/run.mjs dev/scenarios/phone.js --size 852x393 --screenshot phone     → dev/shots/phone.png (touch buttons included)
// (__shot can't show the touch buttons: they're HTML over the canvas, so use --screenshot. 2026-10-05: the HUD showed a keyboard
// hint and the Counter names ran into each other, and no capture could see the thumbs' layer.)
Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
Game.startPlayground(ARGS.station ?? 9); __run(0.6);
for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
place(-95, 0, 0); const e = Enemies.spawn('ronin', -95, -3, { spawn: 'none' }); e.hp = e.maxHp = 300; e.guards = () => false;
Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); window.__auto = true; Combat.debt = ARGS.weight ?? 7; __run(0.5);
for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.25); } __run(ARGS.wait ?? 1.5);
return { touch: Touch.on, w: R.w, h: R.h, prompt: Prompt.cur && Prompt.cur.text };
