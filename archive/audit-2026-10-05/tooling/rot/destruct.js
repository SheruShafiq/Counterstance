const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Walls and craters (CS-121): a blow at the base of the 9 m climbing wall, what's above coming down; then a crater
Game.startPlayground(4); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player, W = Destruct.list.find((b) => Math.abs((b.x0 + b.x1) / 2 - 10) < 0.5 && Math.abs((b.z0 + b.z1) / 2 + 40) < 0.5);
if (!W) return { error: 'no wall', n: Destruct.list.length };
const cx = (W.x0 + W.x1) / 2, cz = (W.z0 + W.z1) / 2; place(cx, cz + 6, Math.PI); __run(0.3);
__cam(new THREE.Vector3(cx + 7, 4, cz + 9), new THREE.Vector3(cx, 3.5, cz));
__run(0.05); __cell('before', cx, 3.5, cz, 1000);
Destruct.hit(cx, 1, cz + 0.6, 1.6, 6); const alive1 = W.dest.cells.filter((c) => c.alive).length;
for (let i = 0; i < 9; i++) { __run(0.12); __cell(`+${((i + 1) * 0.12).toFixed(2)}`, cx, 3.5, cz, 1000); }
__run(1); const alive = W.dest.cells.filter((c) => c.alive).length, total = W.dest.cells.length, standingTop = Math.max(0, ...W.dest.cells.filter((c) => c.alive).map((c) => c.box.y1));
// a crater beside it
Destruct.crater(cx - 6, 0, cz + 6, 4); __run(1.5); __cam(new THREE.Vector3(cx - 6 + 6, 7, cz + 6 + 8), new THREE.Vector3(cx - 6, 0, cz + 6)); __run(0.05); __cell('crater R4', cx - 6, 0, cz + 6, 1100); __run(4); __cell('crater +4 s', cx - 6, 0, cz + 6, 1100);
__cam(null); await __sheet('destruct', 6);
return { cells: total, afterBlow: alive1, afterSettle: alive, tallestLeft: +standingTop.toFixed(2), chunks: Breakables.chunks.length, craters: Destruct.craters.length, groundAtHole: World.groundAt(cx, cz, 10) };
