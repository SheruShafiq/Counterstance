// Things that break (CS-121): the props around the dojo, a cut through one, a slam among others; frames, and what broke
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player, n0 = Breakables.list.length;
const near = Breakables.list.filter((b) => b.alive).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
const t = near.find((b) => b.kind === (ARGS.kind || 'crate')) || near[0]; if (!t) return { props: n0 };
const ax = t.x - Math.sin(0.3) * 1.6, az = t.z - Math.cos(0.3) * 1.6; place(ax, az, 0); P.y = World.groundAt(ax, az, t.y + 3); P.yaw = Math.atan2(t.x - P.x, t.z - P.z); Cam.yaw = P.yaw + Math.PI; __run(0.3); P.yaw = Math.atan2(t.x - P.x, t.z - P.z); Cam.yaw = P.yaw + Math.PI;
const r = Cam.right(new THREE.Vector3()); __cam(new THREE.Vector3(t.x + r.x * 4, t.y + 2.2, t.z + r.z * 4), new THREE.Vector3(t.x, t.y + 0.6, t.z));
__run(0.1); __cell('before ' + t.kind, t.x, t.y + 0.5, t.z, 700);
for (let i = 0; i < 4 && t.alive; i++) { P.yaw = Math.atan2(t.x - P.x, t.z - P.z); Cam.yaw = P.yaw + Math.PI; tap('Mouse0'); __run(0.3, (k) => { if (k % 6 === 0) __cell(`cut ${i + 1} +${(k / 60).toFixed(2)}`, t.x, t.y + 0.5, t.z, 700); }); }
__run(1, (k) => { if (k % 15 === 0) __cell(`after +${(k / 60).toFixed(2)}`, t.x, t.y + 0.5, t.z, 700); });
const broke1 = !t.alive, chunks = Breakables.chunks.length, rest = Breakables.chunks.filter((c) => c.rest).length;
// a slam among the next ones
const u = near[1]; let broke2 = 0;
if (u) { const bx = u.x + 1.2, bz = u.z + 1.2; place(bx, bz, 0); P.y = World.groundAt(bx, bz, u.y + 3); __run(0.2); const before = Breakables.list.filter((b) => b.alive).length; P.groundSlam(2, [-0.7, -0.7]); __run(1.2); broke2 = before - Breakables.list.filter((b) => b.alive).length; }
__cam(null); await __sheet('breakables', 6);
return { props: n0, kinds: [...new Set(Breakables.list.map((b) => b.kind))], cutBroke: broke1, chunks, resting: rest, slamBroke: broke2 };
