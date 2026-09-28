// Dev-only: the defence benchmark (the outside review's, 2026-09-28). 45 s in the dojo against three swordsmen and
// a brute, never attacking back, over three seeds. It answers one question: does reading beat mashing?
//   await import('/dev/drive.js'); const B = await import('/dev/bench-defence.js'); B.run()
// Returns { strategy: { dmg, weight } } averaged over the seeds. Wants damage: perfect < any mash.
const seeded = (seed) => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mouse = (i, on) => { hold('Mouse' + i, on); Input.mouse.b[i] = on; };
const STRATS = {
  idle: () => {},
  guard: (i) => { if (i === 0) mouse(2, true); },
  mashParry: (i) => { if (i % 12 === 0) tap('Mouse2'); },
  mashSideDash: (i) => { hold('KeyA', (i / 40 | 0) % 2 === 0); hold('KeyD', (i / 40 | 0) % 2 === 1); if (i % 18 === 0) tap('ShiftLeft'); },
  mashBackstep: (i) => { if (i % 18 === 0) tap('ShiftLeft'); },
  perfect: (i) => { if (i === 0) window.__auto = true; },
};
export function run(secs = 45, seeds = [1, 2, 3], only = null) { // only: one strategy's name (a full run is slow in a browser tab)
  const out = {}, rnd = Math.random;
  for (const [name, fn] of Object.entries(STRATS)) {
    if (only && name !== only) continue;
    let dmg = 0, w = 0;
    for (const sd of seeds) {
      Math.random = seeded(sd * 7919);
      Game.startPlayground(9); __run(1);
      for (const e of Enemies.list) e.alive = false; __run(0.1);
      place(-95, 0, 0); __run(0.2);
      const P = Player; P.maxHp = P.hp = 1e6; Combat.debt = 0;
      for (const [t, dx, dz] of [['ronin', 3, 2], ['ronin', -3, 2], ['ronin', 0, 3.5], ['brute', 2.5, -2.5]]) Enemies.spawn(t, -95 + dx, dz, { spawn: 'none' });
      __run(0.5);
      const hp0 = P.hp;
      __run(secs, (i) => { if (P.hp < hp0 - 1e5) return true; fn(i); P.x = clamp(P.x, -105, -85); P.z = clamp(P.z, -10, 10); }); // (kept inside the ring)
      dmg += hp0 - P.hp; w += Combat.debt;
      window.__auto = false; mouse(2, false); for (const k of ['KeyA', 'KeyD', 'ShiftLeft']) hold(k, false);
    }
    out[name] = { dmg: Math.round(dmg / seeds.length), weight: Math.round(w / seeds.length) };
  }
  Math.random = rnd;
  return out;
}
