const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Look at poses from the side (no reference tracking needed): node dev/tools/run.mjs dev/scenarios/pose-side.js --arg poses=ZEN,ZEN_DRAWN
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); __run(0.3);
for (const name of String(ARGS.poses).split(',')) {
  Player.anim.play(clip(5, [K(0.01, A[name], 'snap'), K(5, A[name])]), 1); Player.sheathed = name.startsWith('ZEN') && !name.includes('DRAWN');
  const r = Cam.right(new THREE.Vector3()), side = ARGS.flip ? -1 : 1;
  __cam(new THREE.Vector3(Player.x + r.x * 3.2 * side, Player.y + 0.7, Player.z + r.z * 3.2 * side), new THREE.Vector3(Player.x, Player.y + 0.6, Player.z));
  __run(0.3); __cell(name, Player.x, Player.y + 0.6, Player.z, 520);
}
await __sheet(ARGS.out || 'pose_side', 4); return 'ok';
