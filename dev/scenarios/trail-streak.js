// The sword trail by the parry streak (FB-975, 2026-10-18; the user: "make the trailer cooler and cooler the more parries you got"): Vee
// cuts a ronin three times at a streak of 0, 5 and 20, a picture every film frame (1/24 s) from the play camera, then the same three cuts
// from the side on black (the world hidden: the trail alone, as the FX booth shows an effect). Per frame, the share of the screen near white.
// And the cost: Smear.update's time per call at each streak, and the draw calls it adds (the ghost's, from about 8 parries).
//   node dev/tools/run.mjs dev/scenarios/trail-streak.js     → dev/shots/trail_streak_play.png, trail_streak_side.png + numbers
const P = Player, out = { play: {}, side: {}, cost: {} };
const meas = () => { const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 320, 180); const d = g.getImageData(0, 0, 320, 180).data; let w = 0; for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 200) w++; return +(w / (d.length / 4) * 100).toFixed(2); };
const setup = (n) => {
  __reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); __run(0.6); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.18; __run(0.4);
  const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.1, P.z + Math.cos(P.yaw) * 2.1, { spawn: 'none' }); e.cooldown = 99; e.guards = () => false; e.hp = e.maxHp = 999; __run(0.3);
  Combat.streak = n; Combat.tier = tierFor(n); FX.reset(); return e;
};
for (const view of ['play', 'side']) {
  window.__cells = [];
  for (const n of [0, 5, 20]) {
    setup(n); let hid = null;
    if (view === 'side') { const s = Math.sin(P.yaw + Math.PI / 2), c = Math.cos(P.yaw + Math.PI / 2); __cam([P.x + s * 3.2, P.y + 1.3, P.z + c * 3.2], [P.x + Math.sin(P.yaw) * 0.6, P.y + 1.1, P.z + Math.cos(P.yaw) * 0.6]);
      hid = [...R.world.children, World.rain].filter(Boolean).map((o) => [o, o.visible]); for (const [o] of hid) o.visible = false; }
    const row = [];
    for (let i = 0; i < 18; i++) {
      if (i % 6 === 0) tap('Mouse0');
      __run(1 / 24); Game.draw(0); const m = meas(); row.push(m);
      if (i % 2 === 1 || view === 'side') __cell(`streak ${n} · f${i} · ${m}% white${P.smear.ghost.mesh.visible ? ' · ghost' : ''}`, P.x, P.y + 1.0, P.z, document.getElementById('gl').height * 0.9);
    }
    if (hid) { for (const [o, v] of hid) o.visible = v; __cam(null); }
    out[view][n] = `peak ${Math.max(...row)}% near white, held ${(P.smear.keep * 1000).toFixed(0)} ms`;
  }
  await __sheet('trail_streak_' + view, view === 'side' ? 9 : 9);
}
// the cost: the update alone, 2000 calls on a full history, per streak; the draw calls are the trail's mesh, and its ghost from ~8 parries
{ const S = P.smear, V = (x, y, z) => ({ x, y, z });
  for (const n of [0, 5, 20]) { S.hist.length = 0; S.keep = 1; S.holdUntil = 0; for (let i = 0; i < 24; i++) S.push(V(0, 1.2, 0), V(Math.sin(i * 0.2), 1.2 + Math.cos(i * 0.2), 0.2), V(0, 0, 0), i * 0.005);
    const t0 = performance.now(); for (let k = 0; k < 2000; k++) { S.update('#e6f6ff', n); S.keep = 1; } out.cost[n] = `${((performance.now() - t0) / 2000 * 1000).toFixed(2)} µs a frame, ${1 + (S.ghost.mesh.visible ? 1 : 0)} draw call(s), ${(S.max - 1) * 2 * (S.ghost.mesh.visible ? 2 : 1)} triangles`; } }
Combat.streak = 0; Combat.tier = 0;
return { ...out, errs: __errs.slice(0, 3) };
