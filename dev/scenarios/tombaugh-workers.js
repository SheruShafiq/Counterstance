// node dev/tools/run.mjs dev/scenarios/tombaugh-workers.js --path /?tombaughWorkers=1
// The four worker attacks at the play camera. Capture at 30 fps with --arg frames=1.
// Each encounter starts at its stated range. The enemy chooses the move and runs its ordinary strike clock.
const P = Player, exchanges = [], dt = 1 / 60; let frame = 0;
Bot.declined = true;
for (const [kind, distance, side, parry] of [['ronin', 2.14, -1, false], ['ronin', 1.22, 1, true], ['brute', 1.95, 1, true], ['brute', 1.15, -1, false]]) {
  __reseed(13); Game.startPlayground(9); __run(0.4);
  for (const e of Enemies.list) { e.alive = false; e.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, Math.PI + side); P.yaw = 0; PG.invulnerable = false; __run(6.5);
  const e = Enemies.spawn(kind, P.x, P.z + distance * ETYPES[kind].scale, { spawn: 'none' });
  e.toIdle(); e.cooldown = 0; e.onGround = true; P.hardLock = P.target = e;
  for (let i = 0; i < 90; i++) Cam.update(dt, null);
  const hits = [], tells = [], resolve = e.resolveHit, glint = e.glint; let pressed = false, current = null;
  e.resolveHit = function (h, idx, at) { current = { clip: h.clip, gameTime: +at.t.toFixed(3), due: h.t, posture: e.posture }; hits.push(current); return resolve.call(this, h, idx, at); };
  e.glint = function (...a) { tells.push({ hand: this.glintHand || 'tool', t: +this.atk.t.toFixed(3) }); return glint.apply(this, a); };
  const first = frame, hpBefore = P.hp;
  for (let f = 0; f < 150; f++) {
    const a = e.atk, h = a && a.def?.hits[a.next];
    const press = !!(parry && h && h.t - a.t < 0.067 && h.t > a.t);
    if (press !== pressed) { hold('Mouse2', press); Input.mouse.b[2] = press; pressed = press; }
    __run(dt);
    if (current) {
      const J = Embodied.joints(e), h = e.glintHand, end = h === 'L' ? J.haL : h === 'R' ? J.haR : J.tip;
      const from = h ? (h === 'L' ? J.elL : J.elR) : J.haR, dx = end.x - from.x, dz = end.z - from.z;
      const u = clamp01(((P.x - from.x) * dx + (P.z - from.z) * dz) / (dx * dx + dz * dz || 1));
      current.gapToBody = +Math.max(0, Math.hypot(P.x - from.x - dx * u, P.z - from.z - dz * u) - P.r).toFixed(3);
      current.postureGained = +(e.posture - current.posture).toFixed(2); current.frame = frame;
      if (ARGS.detail) { const rel = (p) => [p.x - P.x, p.z - P.z, p.y - P.y].map((v) => +v.toFixed(2)); current.from = rel(from); current.end = rel(end); current.centre = rel(e); current.dir = [e.yaw, e.anim.pose.cYaw, e.anim.pose.bY].map((v) => +v.toFixed(2)); current.state = P.state; }
      delete current.posture; current = null;
    }
    if ((f & 1) === 0) {
      if (ARGS.frames) { Game.draw(0); await __shot('tombaugh_take_' + String(frame).padStart(4, '0')); if (frame % 20 === 0) await Promise.all(window.__shots.splice(0)); }
      frame++;
    }
  }
  hold('Mouse2', false); Input.mouse.b[2] = false; exchanges.push({ kind, distance, first, hpLost: hpBefore - P.hp, tells, hits });
}
await Promise.all(window.__shots);
const expected = [['CUT', 15, 0], ['CUT,RETURN', 0, 2], ['DRIVE', 0, 2], ['CHECK', 12, 0]];
for (let i = 0; i < exchanges.length; i++) {
  const x = exchanges[i], [clips, damage, posture] = expected[i];
  if (x.hits.map(h => h.clip).join(',') !== clips || x.hpLost !== damage || x.hits.reduce((sum, h) => sum + h.postureGained, 0) !== posture || x.hits.some(h => h.gapToBody > 0.04)) throw Error('Worker contact at the play camera: ' + JSON.stringify(x));
}
return { frames: frame, exchanges, errors: __errs };
