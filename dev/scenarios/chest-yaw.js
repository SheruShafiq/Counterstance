// The chest against the facing on a straight line (FB-1046, 2026-10-25, the user: "Clyde's torso twists a little to the left despite
// facing and moving forward"): each hero walks, runs and sprints straight for 2 s through the real input; every frame the chest's forward
// (J.cF), the shoulders' line and the hips' against his facing, in degrees (+ to his left), and the pose's own body yaw and chest yaw (the
// source). The check 'chest yaw (FB-1046)' reads the mean and the worst.
//   node dev/tools/run.mjs dev/scenarios/chest-yaw.js [--arg hero=clyde] [--arg sec=2]
if (ARGS.prod) DEV_HOST = false; // (production's behaviour: what the user plays on the site)
const P = Player, SEC = ARGS.sec || 2, D = 180 / Math.PI, out = {};
const wrapD = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return (a - Math.PI) * D; };
__reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; // (the Playground: open, no hazards; held at one spot below)
for (const hero of (ARGS.hero ? [ARGS.hero] : ['clyde', 'vee'])) {
  P.setHero(hero, true); out[hero] = {};
  for (const gait of String(ARGS.gaits || 'idle,walk,run,sprint,shot,foe').split(',')) {
    for (const k of ['KeyW', 'ShiftLeft']) hold(k, false); place(-95, 7, 0); P.vx = P.vz = 0; P.state = 'free'; P.sprint = false; P.walkToggle = gait === 'walk'; Cam.yaw = Math.PI; Cam.pitch = 0.1; __run(0.8);
    let foe = null; if (gait === 'foe') { foe = Enemies.spawn('ronin', P.x, P.z + 9, { spawn: 'none' }); foe.hp = foe.maxHp = 1e5; foe.cooldown = 99; }
    if (gait !== 'idle') hold('KeyW', true); if (gait === 'sprint') { __run(0.2); tap('ShiftLeft'); } if (gait === 'shot') { __run(0.4); tap('Mouse0'); } __run(gait === 'shot' ? 0.1 : 1.2); // (into the gait; 'shot': running on after a shot, the aim held; 'foe': a ronin 9 m ahead, kept there)
    const s = { chest: [], shoulders: [], hips: [], pYaw: [], pCYaw: [] };
    const X = P.x, Z = P.z; let fr = 0; __run(SEC, () => { const J = P.J, f = P.yaw, p = P.anim.pose || {}; if (gait === 'shot' && ++fr % 30 === 0) tap('Mouse0'); // (a shot every half second, as in a fight)
      if (J.cF) s.chest.push(wrapD(Math.atan2(J.cF.x, J.cF.z) - f));
      const ang = (a, b) => { const rx = -Math.cos(f), rz = Math.sin(f), sx = b.x - a.x, sz = b.z - a.z; return Math.atan2(rx * sz - rz * sx, rx * sx + rz * sz) * D; }; // (the line across, against the facing's own across; the same sign as the chest's)
      if (J.shL && J.shR) s.shoulders.push(ang(J.shL, J.shR)); if (J.hpL && J.hpR) s.hips.push(ang(J.hpL, J.hpR));
      if (foe && foe.alive) { foe.x = P.x + Math.sin(P.yaw) * 6; foe.z = P.z + Math.cos(P.yaw) * 6; } P.x = X; P.z = Z; // (held on the spot so nothing is ever in his way: the pose doesn't know where he is)
      s.pYaw.push((p.yaw || 0) * D); s.pCYaw.push((p.cYaw || 0) * D); });
    hold('KeyW', false); hold('ShiftLeft', false); if (foe) { foe.alive = false; foe.dispose && foe.dispose(); Enemies.list.length = 0; }
    const st = (a) => a.length ? { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), min: +Math.min(...a).toFixed(1), max: +Math.max(...a).toFixed(1) } : null;
    out[hero][gait] = { speed: +Math.hypot(P.vx, P.vz).toFixed(1), state: P.state, chest: st(s.chest), shoulders: st(s.shoulders), hips: st(s.hips), poseYaw: st(s.pYaw), poseChestYaw: st(s.pCYaw) };
  }
}
return out;
