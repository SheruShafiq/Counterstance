// Audit (cam): the HUD at an iPhone 15 Pro's landscape CSS size (852x393, DPR 1 here), touch controls on, mid-fight.
Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
Game.startPlayground(9); __run(0.6);
for (const e of Enemies.list.slice()) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0;
place(-95, 0, 0); const e = Enemies.spawn('ronin', -95, -3, { spawn: 'none' }); e.hp = e.maxHp = 300; e.guards = () => false;
Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); window.__auto = true; Combat.debt = 7; __run(0.5);
for (let i = 0; i < 4; i++) { tap('Mouse0'); __run(0.25); } __run(1.5);
await __shot('cam_phone_hud');
const fonts = { U, DPR, hudScale: Settings.get('hudScale'), promptPx: 22 * U, monoFloorPx: 10.5 * DPR, touchOn: Touch.on, w: R.w, h: R.h };
return fonts;
