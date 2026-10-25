// The shipped refit's mesh must be the HQ-reviewed lab's FIT, not an approximation (CS-208, 2026-10-25).
await import('/dev/hair-lab.js?h=' + Date.now());
Game.startPlayground(9); __run(0.4); const out = {};
for (const hero of ['vee', 'clyde']) {
  Player.setHero(hero, true); __run(0.2); const f = Player.fig;
  const before = [f.hairM.geometry.attributes.position.array.slice(), f.hairC.base.slice()];
  const roots = f.ropes.filter((r) => r.hair).map((r) => r.sp.at.slice());
  const scalp = f.hairM.material.uniforms.uScalp.value.clone(); HairLab.apply(f, hero, 'refit');
  const after = [f.hairM.geometry.attributes.position.array, f.hairC.base];
  let max = 0; before.forEach((a, k) => { if (a.length !== after[k].length) throw Error(hero + ' mesh count differs from FIT'); for (let i = 0; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - after[k][i])); });
  if (max > 1e-7) throw Error(hero + ' differs from the reviewed lab');
  if (JSON.stringify(roots) !== JSON.stringify(f.ropes.filter((r) => r.hair).map((r) => r.sp.at))) throw Error(hero + ' lock roots differ');
  if (!scalp.equals(f.mHead.uniforms.uAlbedo.value)) throw Error(hero + ' roots do not match the head');
  out[hero] = { maxPositionError: max, capVertices: before[0].length / 3, clumpVertices: before[1].length / 3, roots };
}
return { out, errs: __errs.slice(0, 3) };
