// The eyes (CS-190, 2026-10-17): Try options → Eyes, every expression close up on each hero, then the play camera from behind, the side,
// three-quarters and the front, and the partner's distance. window.__eyeForce holds an expression for a close-up (dress.js, the eyes).
//   node dev/tools/run.mjs dev/scenarios/eyes.js                    → dev/shots/eyes_close.png, eyes_play.png
//   --arg hero=vee   --arg v=eyes:C (the combat-mode row)
const P = Player, HEROES_ = ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'], EX = ['calm', 'focus', 'strain', 'hurt', 'rage'], out = { expr: {} };
Variant.set('eyes', 'B'); if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
window.__cells = [];
for (const hero of HEROES_) {
  P.setHero(hero, true); place(-95, 7, 0); __run(1.2);
  const head = () => P.fig.headM.getWorldPosition(new THREE.Vector3()), c = R.camera;
  for (const [ex, k] of [...EX.map((e) => [e, 'B']), ['focus', 'C']]) {
    Variant.set('eyes', k); window.__eyeForce = ex; P.fig.eyes && (P.fig.eyes.bl = 9); __run(0.4);
    out.expr[`${hero} ${ex}${k === 'C' ? ' red' : ''}`] = P.fig.eyes ? P.fig.eyes.cur.map((v) => +v.toFixed(2)) : null;
    for (const a of [0, 0.5]) { const h = head(), y = P.yaw + a; c.position.set(h.x + Math.sin(y) * 0.75, h.y + 0.03, h.z + Math.cos(y) * 0.75); c.lookAt(h.x, h.y, h.z); c.updateMatrixWorld(); Game.draw(0); __cell(`${hero} ${ex}${k === 'C' ? ' (combat mode)' : ''}${a ? ' 3/4' : ''}`, h.x, h.y, h.z, 300); }
  }
  // a blink, mid-way
  Variant.set('eyes', 'B'); window.__eyeForce = 'calm'; __run(0.3); P.fig.eyes.bk = 0.065; P.fig.eyes.bl = 9; __run(0.001); { const h = head(); c.position.set(h.x + Math.sin(P.yaw) * 0.75, h.y + 0.03, h.z + Math.cos(P.yaw) * 0.75); c.lookAt(h.x, h.y, h.z); c.updateMatrixWorld(); Game.draw(0); __cell(`${hero} blink (half)`, h.x, h.y, h.z, 300); }
}
await __sheet('eyes_close', 6);
// the play camera: as the game places it, the hero turned from it (0° the back to the camera, 180° the face); then from 10 m (a partner)
window.__cells = []; window.__eyeForce = 'focus';
for (const hero of HEROES_) {
  P.setHero(hero, true); place(-95, 7, 0); __run(1.5); const c = R.camera, cp = c.position.clone(), cq = c.quaternion.clone(), y0 = P.yaw;
  for (const d of [0, 90, 135, 180]) { P.yaw = y0 + d * Math.PI / 180; __run(0.05); c.position.copy(cp); c.quaternion.copy(cq); c.updateMatrixWorld(); Game.draw(0); __cell(`${hero} play camera, turned ${d}°`, P.x, P.y + 1.2, P.z, 520); }
  P.yaw = y0 + Math.PI * 0.75; __run(0.05); const f = new THREE.Vector3(Math.cos(y0), 0, -Math.sin(y0)); c.position.set(P.x + f.x * 10, P.y + 1.9, P.z + f.z * 10); P.yaw = y0 + Math.PI / 2 + 0.6; c.lookAt(P.x, P.y + 1.2, P.z); c.updateMatrixWorld(); Game.draw(0); __cell(`${hero} from 10 m (a partner)`, P.x, P.y + 1.2, P.z, 520);
  P.yaw = y0;
}
window.__eyeForce = null;
await __sheet('eyes_play', 5);
return { ...out, errs: __errs.slice(0, 3) };
