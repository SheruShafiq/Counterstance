// The crown on each head: the four combinations of Try options → the head (Today's, The sheet) and the crown (Hair, Horns), close at 3/4 and
// from the side in the game's look, and from the play camera at a sprint (2026-10-18, the user: "can we try the Alien X heads too? Like the
// little horns?"); with each combination's frame cost: the figure's own update, timed over 240 frames of a run.
//   node dev/tools/run.mjs dev/scenarios/crown-sheet.js --arg hero=vee   → dev/shots/crown_vee.png
const P = Player, HERO = ARGS.hero || 'vee', HR = HERO === 'clyde' ? 'clydeHead' : 'veeHead', CR = HERO === 'clyde' ? 'clydeCrown' : 'veeCrown', out = {};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); window.__cells = [];
const HQ = new THREE.Quaternion(), HD = new THREE.Vector3(), T = new THREE.Vector3(), c = R.camera;
const near = (label, a, d = 0.95) => { const f = P.fig; f.headM.getWorldPosition(T); f.headM.getWorldQuaternion(HQ); HD.set(Math.sin(a), 0.12, Math.cos(a)).normalize().applyQuaternion(HQ); T.y += 0.04; c.position.copy(T).addScaledVector(HD, d); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, 330); };
for (const [h, k] of [['A', 'A'], ['A', 'H'], ['S', 'A'], ['S', 'H']]) {
  Variant.set(HR, h); Variant.set(CR, k); place(-95, 7, 0); Cam.yaw = P.yaw + Math.PI; __run(1.0); const nm = `${h === 'A' ? "today's head" : 'the sheet'} · ${k === 'A' ? 'hair' : 'horns'}`;
  near(nm + ' · 3/4', 0.7); near(nm + ' · side', Math.PI / 2);
  hold('KeyW', true); __run(0.6); tap('ShiftLeft'); __run(1.0); Game.draw(0); { const H = P.J.head; __cell(nm + ' · sprint, play', H.x, H.y - 0.25, H.z, 300); }
  // (the cost: the figure's update alone, 240 frames at a sprint, the rest of the frame the same in all four)
  const f = P.fig, o = f.update.bind(f); let t = 0; f.update = function (...a) { const t0 = performance.now(); const r = o(...a); t += performance.now() - t0; return r; }; __run(4.0); f.update = o; hold('KeyW', false);
  out[`${h}${k}`] = +(t / 240).toFixed(3); __run(0.8);
}
Variant.set(HR, 'A'); Variant.set(CR, 'A');
await __sheet(`crown_${HERO}`, 3);
return { msPerFrame_figureUpdate: out };
