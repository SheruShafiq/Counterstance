const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// The ink frame's styles (CS-161): burst, cut, drop, ring, frozen on screen one at a time
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI); __run(0.4);
for (const [style, ang] of [['burst', 0.3], ['cut', 0.5], ['drop', 0], ['ring', 0]]) {
  FX.impact = null; FX.impactFrame(Player.x, Player.y + 1, Player.z, { dur: 5, mode: 'parry', color: COL.gold, style, ang }); __run(0.05);
  __cell(style, Player.x, Player.y + 1, Player.z, 900);
}
FX.impact = null; await __sheet('ink_styles', 4); return 'ok';
