// The eyes' comic shapes (CS-190, FB-1021, 2026-10-21): anime's manpu as light on the sheet heads (js/manpu.js; dress.js untouched). Each shape
// on both heroes at 0.7 m front and 3/4 and from the play camera; then strips of the ones that move (the pop in with no in-between, the hold, the snap out).
//   node dev/tools/run.mjs dev/scenarios/eye-manpu.js [--arg far=1] [--arg hero=vee] [--size 2560x1440: a Retina MacBook's pixels, the almond ~27 px at the play camera] [--arg only=heart,swirl]   → dev/shots/eye_manpu_<hero>.png, eye_manpu_strip_<hero>.png
const P = Player, M = Manpu, HEROES_ = ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'], ONLY = ARGS.only ? String(ARGS.only).split(',') : M.NAMES, out = {};
Variant.set('eyes', 'B'); Game.startPlayground(9);
// --arg cost=1 (with --size 852x393, the phone scenario's size): the frame's draw with the almonds against a shape on both eyes, the GPU waited
// for each frame, and manpu.js's own work a frame (its watch and its step)
if (ARGS.cost) {
  P.setHero(ARGS.hero || 'vee', true); place(-95, 7, 0); __run(1); const gl = R.renderer.getContext(), N = 240, time = (fn) => { const t0 = performance.now(); for (let i = 0; i < N; i++) { fn(); Game.draw(0); gl.finish(); } return (performance.now() - t0) / N; };
  const res = {}; for (let r = 0; r < 3; r++) { res['almond' + r] = +time(() => {}).toFixed(3); M.show(P, 'heart', 'cost'); P.manpu.hold = 1e9; res['heart' + r] = +time(() => {}).toFixed(3); M.show(P, 'swirl', 'cost'); P.manpu.hold = 1e9; res['swirl' + r] = +time(() => {}).toFixed(3); M.end(P); }
  const t0 = performance.now(); M.show(P, 'swirl', 'cost'); P.manpu.hold = 1e9; for (let i = 0; i < N; i++) M.after(P.fig, P); res.manpuCpuMs = +((performance.now() - t0) / N).toFixed(4); M.end(P);
  return { size: `${R.renderer.domElement.width}x${R.renderer.domElement.height}`, msPerFrame: res, errs: __errs.slice(0, 3) };
}
const on0 = M.on; M.on = () => false; // (the sheets draw each shape by hand: nothing fires on its own while they do) __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const c = R.camera, T = new THREE.Vector3();
const near = (a, lab, t, pop = 1) => { P.fig.headM.getWorldPosition(T); const y = P.yaw + a; c.position.set(T.x + Math.sin(y) * 0.7, T.y + 0.03, T.z + Math.cos(y) * 0.7); c.lookAt(T.x, T.y - 0.01, T.z); c.updateMatrixWorld(); M.step(P.fig, t, pop); Game.draw(0); __cell(lab, T.x, T.y - 0.01, T.z, 300 * R.renderer.domElement.height / 720); };
// --arg far=1: the five drawn again for distance (HQ, 2026-10-21), the old far drawing beside the new at the play camera → eye_manpu_far_<hero>.png
if (ARGS.far) {
  for (const hero of HEROES_) {
    P.setHero(hero, true); place(-95, 7, 0); window.__eyeForce = 'calm'; __run(1.2); P.fig.eyes.bl = 99;
    const cp = c.position.clone(), cq = c.quaternion.clone(), y0 = P.yaw; window.__cells = []; out[hero] = {};
    const play = (lab, far) => { P.yaw = y0 + Math.PI * 165 / 180; __run(0.02); c.position.copy(cp); c.quaternion.copy(cq); c.updateMatrixWorld(); M.step(P.fig, 0.4, 1, 0, far); Game.draw(0); P.fig.headM.getWorldPosition(T); __cell(lab, T.x, T.y, T.z, 110 * R.renderer.domElement.height / 720); P.yaw = y0; __run(0.02); };
    for (const nm of M.FAR) {
      M.set(P.fig, nm); P.fig.eyes.bl = 99;
      near(0, `${hero} · ${nm} · front`, 0.4); const pxN = M.px(P.fig); near(0.7, `${hero} · ${nm} · 3/4`, 0.4);
      play(`${hero} · ${nm} · play, old`, false); play(`${hero} · ${nm} · play, new`, null);
      out[hero][nm] = { px07: pxN, pxPlay: M.px(P.fig), farAtPlay: M.px(P.fig).map((v) => v < 44) };
    }
    M.set(P.fig, null); await __sheet(`eye_manpu_far_${hero}`, 4);
  }
  M.on = on0; window.__eyeForce = null; return { ...out, errs: __errs.slice(0, 3) };
}
for (const hero of HEROES_) {
  P.setHero(hero, true); place(-95, 7, 0); window.__eyeForce = 'calm'; __run(1.2); P.fig.eyes.bl = 99;
  // the play camera as the game places it, the hero turned 150° toward it (the face three-quarters on)
  const cp = c.position.clone(), cq = c.quaternion.clone(), y0 = P.yaw; out[hero] = { playDist: +cp.distanceTo(P.fig.headM.getWorldPosition(T)).toFixed(2) };
  window.__cells = [];
  for (const nm of ['almond (today)', ...ONLY]) {
    M.set(P.fig, nm.startsWith('almond') ? null : nm); P.fig.eyes.bl = 99;
    near(0, `${hero} · ${nm} · front`, 0.4); near(0.7, `${hero} · ${nm} · 3/4`, 0.4);
    P.yaw = y0 + Math.PI * 150 / 180; __run(0.02); c.position.copy(cp); c.quaternion.copy(cq); c.updateMatrixWorld(); M.step(P.fig, 0.4); Game.draw(0); P.fig.headM.getWorldPosition(T); __cell(`${hero} · ${nm} · play camera (crop)`, T.x, T.y, T.z, 110);
    P.yaw = y0; __run(0.02);
  }
  await __sheet(`eye_manpu_${hero}`, 6);
  // the strips: f the frame at 60 fps; the almond, the pop (one overshoot frame), the hold, one squash frame out, the almond again
  window.__cells = [];
  for (const nm of ['squeeze', 'swirl', 'heart', 'tears', 'star'].filter((n) => ONLY.includes(n))) {
    for (const [lab, f, pop] of [['before', -1, 0], ['f1 pop', 1, 1.18], ['f2', 2, 1], ['f8', 8, 1], ['f20', 20, 1], ['f36', 36, 1], ['out (1 frame)', 37, 0.8], ['after', -1, 0]]) {
      M.set(P.fig, pop ? nm : null); P.fig.eyes.bl = 99; near(0, `${hero} · ${nm} · ${lab}`, Math.max(0, f) / 60, pop || 1);
    }
  }
  M.set(P.fig, null);
  await __sheet(`eye_manpu_strip_${hero}`, 8);
}
M.on = on0; window.__eyeForce = null;
return { ...out, errs: __errs.slice(0, 3) };
