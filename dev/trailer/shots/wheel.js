// The wheel: up at a flyer from the ground, then on to the next one.
const ev = []; for (let i = 0; i < 6; i++) ev.push([0.2 + i * 0.55, 'tap', 'Mouse0']);
const tl = timeline(ev);
window.SHOT = {
  pre: 2.2, dur: 4.8,
  setup() { cam({ camDist: 0.95 }); arena(Math.PI); window.G = [Enemies.spawn('caster', -3, -4, { spawn: 'fade' }), Enemies.spawn('caster', 4, -7, { spawn: 'fade' }), Enemies.spawn('caster', -1, -11, { spawn: 'fade' })]; for (const e of G) { e.cooldown = 99; } },
  each(k, t) { tl(t); Cam.pitch = 0.0; const e = nearest(); if (e && Player.onGround) Cam.yaw += wrapAngle(Math.atan2(Player.x - e.x, Player.z - e.z) - Cam.yaw) * 0.08; },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state} y=${Player.y.toFixed(1)} alive=${Enemies.list.filter(e => e.alive).length}` : null; },
};
