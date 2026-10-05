// AUDIT (scratch): the existing pose-side.js approach, applied to a clip's keys instead of named poses: each key held, shot from
// the side (their right) and from behind (the play camera's side), in the game's own look. For comparing against stick.py.
//   node run2.mjs keys-beauty.js --arg clip=slash1
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); __run(0.3);
const c = A[ARGS.clip];
for (let i = 0; i < c.keys.length; i++) {
  const p = c.keys[i].p;
  for (const [lab, side] of [['side', 1], ['back', 0]]) {
    Player.anim.play(clip(5, [K(0.01, p, 'snap'), K(5, p)]), 1);
    const F = new THREE.Vector3(Math.sin(Player.yaw), 0, Math.cos(Player.yaw)), Rt = new THREE.Vector3(-Math.cos(Player.yaw), 0, Math.sin(Player.yaw));
    const off = side ? Rt.clone().multiplyScalar(3.2) : F.clone().multiplyScalar(-3.4);
    __cam(new THREE.Vector3(Player.x + off.x, Player.y + 1.2, Player.z + off.z), new THREE.Vector3(Player.x, Player.y + 0.9, Player.z));
    __run(0.3); __cell(`K${i + 1} ${c.keys[i].t}s ${lab}`, Player.x, Player.y + 0.9, Player.z, 420);
  }
}
await __sheet(ARGS.out || 'anim_keys_' + ARGS.clip, 4); __cam(null); return 'ok';
