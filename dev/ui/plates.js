// Background plates for the UI language board (CS-202): game frames with the HUD canvas blanked, so each mockup's HUD is drawn
// over the real game. node dev/tools/run.mjs dev/ui/plates.js --size 1280x720 (and --size 852x393 --arg tag=phone)
const tag = ARGS.tag || 'desk', draw = HUD.draw; HUD.draw = function () { hctx.setTransform(1, 0, 0, 1, 0, 0); hctx.clearRect(0, 0, hudCanvas.width, hudCanvas.height); };
Settings.set('perfHud', false); Settings.set('hero', 'vee');
Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 1 }); __run(1.2); Game.banner = null;
const e = Enemies.list.find((q) => q.alive);
if (e) { Cam.yaw = Math.atan2(Player.x - e.x, Player.z - e.z); Player.faceTo(e.x, e.z); }
__run(0.4); await __shot('ui-fight-' + tag);
Campaign.start(null, 'strip'); __cam([9, 12, 56], [0, 1, 19]); __run(0.3); Game.banner = null; __run(0.06); await __shot('ui-street-' + tag);
HUD.draw = draw; return { enemies: Enemies.list.length, errors: __errs };
