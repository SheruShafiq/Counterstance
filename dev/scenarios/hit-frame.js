// Q163's A/B (2026-10-15, FB-787): the frame Vee's first slash holds when it hits, today's (the contact key) and the blade's fastest frame
// (Try options → Vee → the frame a hit holds). One cut into a ronin each way; the held frame from the play camera and from the side, and
// the numbers: where in the clip the freeze holds, the tip's speed there, how long the freeze lasts.
//   node dev/tools/run.mjs dev/scenarios/hit-frame.js        → dev/shots/hit-frame.png (today's row, then the fastest frame's)
const P = Player, out = {}; window.__cells = [];
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
const keep = Variant.get('hitFrame');
for (const mode of ['key', 'peak']) {
  Variant.set('hitFrame', mode);
  Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); P.hp = P.maxHp; __run(0.3);
  const e = Enemies.spawn('ronin', P.x, P.z - 2.2, { spawn: 'none' }); e.hp = e.maxHp = 400; e.cooldown = 99; e.guards = () => false; __run(0.3); // (a ronin guards the first cut: its freeze is the guard's, not a hit's)
  // (the harness steps at 60 Hz: a 1/120 s step never advanced it)
  const log = [], o0 = P.onHitEnemy; P.onHitEnemy = function (...a) { log.push(['pre', +this.anim.clipT.toFixed(4), this.state, Object.keys(A).find((k) => A[k] === this.anim.clip)]); const r = o0.apply(this, a); log.push(['post', +this.anim.clipT.toFixed(4)]); return r; };
  tap('Mouse0'); let held = null, last = null, sp = 0;
  for (let i = 0; i < 40 && !held; i++) { __run(1 / 60); const t = P.J.tip.clone(); if (last) sp = t.distanceTo(last) * 60; last = t; if (Time.hitstop > 0 && P.anim.clip === A.slash1) held = { clipT: +P.anim.clipT.toFixed(4), contact: strikeT(A.slash1), peak: +peakT(A.slash1, P.build).toFixed(4), freeze: +Time.hitstop.toFixed(3) }; }
  if (held) {
    // the tip's speed at the held frame: the clip solved a step either side
    const p = basePose(), J = newJoints(), ent = { x: 0, y: 0, z: 0, yaw: 0, build: P.build, anim: { pose: p } }, at = (t) => { Animator.evalClip(A.slash1, t, A.STANCE, p); solveRig(ent, J); return J.tip.clone(); };
    held.tipSpeed = +(at(held.clipT).distanceTo(at(held.clipT - 1 / 120)) * 120).toFixed(1) + ' m/s';
    held.peakSpeed = +(at(held.peak).distanceTo(at(held.peak - 1 / 120)) * 120).toFixed(1) + ' m/s';
    Game.draw(0); __cell(`${mode === 'key' ? "today's: the contact key" : 'the fastest frame'} · ${held.clipT} s · ${held.tipSpeed}`, P.x, P.y + 1.0, P.z, 420);
    const T = new THREE.Vector3(P.x, P.y + 0.95, P.z), y = P.yaw - Math.PI / 2, c = R.camera; c.position.set(T.x + Math.sin(y) * 3.6, T.y + 0.1, T.z + Math.cos(y) * 3.6); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`the side · ${mode}`, T.x, T.y, T.z, 420);
  }
  P.onHitEnemy = o0; if (held) held.log = log;
  out[mode] = held || { hit: 'none', state: P.state, clip: Object.keys(A).find((k) => A[k] === P.anim.clip) || '-', foeHp: e.hp, d: +Math.hypot(e.x - P.x, e.z - P.z).toFixed(2), yaw: +P.yaw.toFixed(2) };
  __run(1);
}
Variant.set('hitFrame', keep);
await __sheet('hit-frame', 2);
return out;
