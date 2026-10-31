// Dev-only: scripted input for movement tests, on top of harness.js.
//   await import('/dev/drive.js')
//   place(x, z, camYaw)       put the player on the ground there
//   hold(code, on) / tap(code) press keys as the keyboard would
//   trace(sec, script)        run with script(frame) each frame; returns state changes
await import('/dev/harness.js');
// scripts start New campaign in Chapel Square unless they turn the prologue on themselves (prologue-coop, the playthroughs): the game's own default
// is on since 2026-10-31 (the story lane: the user's New "just teleported me into the chappel square")
if (Settings.get('storyPrologue') === undefined) Settings.set('storyPrologue', false);
window.hold = (code, on) => {
  if (on) { if (!Input.keys.has(code)) { Input.keys.add(code); for (const a of Input.actionsFor(code)) Input.press(a); } }
  else Input.keys.delete(code);
};
window.tap = (code) => { hold(code, true); __run(1 / 60); hold(code, false); };
window.place = (x, z, yaw = 0) => {
  Player.x = x; Player.z = z; Player.y = World.groundAt(x, z); Player.vx = Player.vy = Player.vz = 0;
  Player.state = 'free'; Player.onGround = true; Cam.yaw = yaw; Player.hp = Player.maxHp;
};
window.trace = (sec, script) => {
  const log = []; let last = '', i = 0;
  __run(sec, () => {
    if (script && script(i) === true) return true;
    i++;
    const s = Player.state + (Player.onGround ? '' : ':air');
    if (s !== last) { last = s; log.push(`${(i / 60).toFixed(2)} ${s} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(2)} z=${Player.z.toFixed(1)} v=${Math.hypot(Player.vx, Player.vz).toFixed(1)}`); }
  });
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyC']) hold(k, false);
  return log;
};
export default true;
