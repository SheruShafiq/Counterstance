// core audit: who draws from Math.random during an ordinary fight (CS-170)? Count by the first game/three frame on the stack.
Game.startPlayground(9); __run(0.6);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, Math.PI);
const orig = Math.random, by = {}; let total = 0;
Math.random = function () {
  total++;
  const st = new Error().stack.split('\n').slice(2, 8);
  let who = 'other';
  for (const l of st) { let m = l.match(/three[^/]*\/build\/three\.module\.js|three\.core|three\.module/); if (m) { who = 'three.js'; break; } m = l.match(/\/js\/([a-z]+)\.js:(\d+)/); if (m && m[1] !== "util") { who = m[1] + ".js"; break; } }
  by[who] = (by[who] || 0) + 1;
  return orig();
};
for (const t of ['ronin', 'gunner', 'brute']) { const e = Enemies.spawn(t, -95 + Math.random() * 4, 1, {}); e.hp = e.maxHp = 3000; }
__run(6, (i) => { if (i % 20 === 0) tap('Mouse0'); if (i % 47 === 0) tap('Mouse2'); });
Math.random = orig;
return { total, perSimSecond: Math.round(total / 6), by: Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1])) };
