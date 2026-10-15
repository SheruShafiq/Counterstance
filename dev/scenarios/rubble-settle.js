// Rubble that never settles (FB-850/853, 2026-10-15; the user: "all the individual pieces start endlessly spinning on top of each other"):
// the 9 m wall's base blown out, what's above coming down, and a crater beside it; then, after 10 s, how many pieces still move and spin.
// Both rubble modes (Try options → Rubble contacts: A today's, B by material). --arg mode=A|B for one.
const out = {};
for (const mode of ARGS.mode ? [ARGS.mode] : ['A', 'B']) {
  Variant.v.embodiedMaterials = mode;
  Game.startPlayground(4); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Breakables.chunks.length = 0;
  const W = Destruct.list.find((b) => Math.abs((b.x0 + b.x1) / 2 - 10) < 0.5 && Math.abs((b.z0 + b.z1) / 2 + 40) < 0.5);
  if (!W) return { error: 'no wall' };
  const cx = (W.x0 + W.x1) / 2, cz = (W.z0 + W.z1) / 2; place(cx, cz + 8, Math.PI); __run(0.3);
  Destruct.hit(cx, 1, cz + 0.6, 1.6, 6); __run(0.4); Destruct.hit(cx + 1, 1, cz + 0.6, 1.6, 6); Destruct.crater(cx - 5, 0, cz + 5, 4);
  const spin = (c) => Math.hypot(c.w[0], c.w[1], c.w[2]), sample = () => { const m = Breakables.chunks.filter((c) => !c.rest); return { moving: m.length, spinning: m.filter((c) => spin(c) > 0.5).length, maxSpin: +Math.max(0, ...m.map(spin)).toFixed(2) }; };
  const at = {}; for (const t of [2, 5, 10]) { __run(t - (at.last || 0)); at.last = t; at['t' + t] = sample(); }
  // a resting pile gets a nudge (a body landing on it): does it settle again?
  for (const c of Breakables.chunks) if (Math.hypot(c.x - cx, c.z - cz) < 3) { c.vx += 1.5; c.vy += 1; MaterialMotion.wake?.(c); c.rest = mode === 'A' ? false : c.rest; }
  __run(6); at.nudged6 = sample(); delete at.last;
  out[mode] = { pieces: Breakables.chunks.length, ...at };
}
__cam(null); return out;
