const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// The wheel into nothing (CS-156): its ending, frame by frame. node dev/tools/run.mjs dev/scenarios/wheel-empty.js
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); __run(0.3); Player.y += 6; Player.vy = 4; Player.onGround = false; Player.jumpCut = true;
__camSide(7, 2.2);
hold('Mouse0', true); Input.mouse.b[0] = true; __run(0.35); hold('Mouse0', false); Input.mouse.b[0] = false;
let k = 0, seen = new Set(), endAt = -1;
__run(3, (i) => { seen.add(Player.state); if (Player.whl && Player.whl.hits >= Player.whl.N - 1 && endAt < 0) endAt = i; if (endAt >= 0 && (i - endAt) % 4 === 0 && k++ < 12) __cell(`+${((i - endAt) / 60).toFixed(2)} s`, Player.x, Player.y + 0.5, Player.z, 600); return k >= 12; });
await __sheet('wheel_empty', 6);
return { states: [...seen], cells: k };
