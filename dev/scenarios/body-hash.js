// The heroes' bodies as numbers (2026-10-06, the one-skin pass): every dressed mesh's vertices folded into one hash per hero and
// outfit, over a fixed bit of play (a stand, a run, a sprint, a cut, a jump). A change that must leave a body as it was (the 10-04
// outfits, the suit's tubes when the one skin is added) must give the same hashes before and after. Positions are rounded to 0.01 mm,
// so a refactor that only reorders the arithmetic still matches.
//   node dev/tools/run.mjs dev/scenarios/body-hash.js [--arg hero=vee|clyde] [--arg look=A|B] [--arg skin=A|B]
const P = Player, out = {};
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) for (const look of (ARGS.look ? [String(ARGS.look)] : ['A', 'B'])) {
  Variant.set('veeLook', look); Variant.set('clydeLook', look); if (ARGS.skin && Variant.defs.suitSkin) Variant.set('suitSkin', String(ARGS.skin));
  if (window.__reseed) __reseed(3);
  Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  P.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; if (window.__reseed) __reseed(7); __run(0.4);
  let h = 0x811c9dc5, n = 0;
  const mix = (s) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  const snap = () => { P.fig.dress.traverse((o) => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return; const a = o.geometry.attributes.position.array; o.updateMatrixWorld(); const e = o.matrixWorld.elements; for (let i = 0; i < a.length; i += 3) { mix((a[i] * e[0] + a[i + 1] * e[4] + a[i + 2] * e[8] + e[12]).toFixed(5)); mix((a[i] * e[1] + a[i + 1] * e[5] + a[i + 2] * e[9] + e[13]).toFixed(5)); mix((a[i] * e[2] + a[i + 1] * e[6] + a[i + 2] * e[10] + e[14]).toFixed(5)); n++; } }); };
  snap(); hold('KeyW', true); for (let i = 0; i < 6; i++) { __run(0.1); snap(); } tap('ShiftLeft'); for (let i = 0; i < 4; i++) { __run(0.1); snap(); }
  hold('KeyW', false); tap('Mouse0'); for (let i = 0; i < 4; i++) { __run(0.08); snap(); } tap('Space'); for (let i = 0; i < 4; i++) { __run(0.1); snap(); }
  out[`${hero} ${look}`] = `${h.toString(16)} (${n} vertices)`;
}
out.errs = __errs.slice(0, 3);
return out;
