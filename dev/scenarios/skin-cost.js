// What a hero's body costs the CPU each frame (2026-10-06, the one-skin pass; rule 10: phones must perform). P.fig.update (the
// whole dressed figure: the body, the head, the hair, the hands) is timed over 300 frames of ordinary play (a run, a sprint, cuts,
// a jump), per hero and per way the suit is built (Try options → "The suits' skin": A the tubes, B one skin). performance.now() is
// coarsened to 0.1 ms here, so each frame the figure is updated `reps` more times in a row and the batch is timed (the body only
// reads the joints, so a repeat redoes the same work).
//   node dev/tools/run.mjs dev/scenarios/skin-cost.js [--arg hero=vee|clyde] [--arg skin=A|B] [--arg look=B] [--arg reps=10]
const P = Player, out = {}, REPS = ARGS.reps || 10, FR = ARGS.frames || 300;
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
const look = ARGS.look || 'B'; Variant.set('veeLook', look); Variant.set('clydeLook', look);
const skins = ARGS.skin ? [String(ARGS.skin)] : (Variant.defs.suitSkin ? ['A', 'B'] : ['A']);
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) for (const sk of skins) {
  if (Variant.defs.suitSkin) Variant.set('suitSkin', sk);
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
  const t0 = performance.now(); P.setHero(hero, true); const build = performance.now() - t0; place(-95, 7, 0); __run(0.5);
  const per = []; let n = 0;
  const tick = () => { const a = performance.now(); for (let r = 0; r < REPS; r++) P.fig.update(P.J, P); per.push((performance.now() - a) / REPS); };
  // the play: run, sprint, cut, jump, stand (the joints move every frame)
  hold('KeyW', true); for (let i = 0; i < FR * 0.35; i++) { __run(1 / 60); tick(); n++; }
  tap('ShiftLeft'); for (let i = 0; i < FR * 0.25; i++) { __run(1 / 60); tick(); n++; }
  hold('KeyW', false); tap('Mouse0'); for (let i = 0; i < FR * 0.15; i++) { __run(1 / 60); tick(); n++; }
  tap('Space'); for (let i = 0; i < FR * 0.25; i++) { __run(1 / 60); tick(); n++; }
  per.sort((a, b) => a - b); const mean = per.reduce((a, b) => a + b, 0) / per.length;
  const verts = (P.fig.dress ? (() => { let v = 0; P.fig.dress.traverse((o) => { if (o.isMesh && o.visible && o.geometry && o.geometry.attributes.position) v += o.geometry.attributes.position.count; }); return v; })() : 0);
  out[`${hero} ${look}${Variant.defs.suitSkin ? ' skin ' + sk : ''}`] = { msPerUpdate: { mean: +mean.toFixed(4), median: +per[per.length >> 1].toFixed(4), p90: +per[Math.floor(per.length * 0.9)].toFixed(4) }, frames: n, buildMs: +build.toFixed(1), dressVerts: verts };
}
out.errs = __errs.slice(0, 3);
return out;
