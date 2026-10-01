// The grapple: aim at a swordsman and he's yanked in; attack as he flies in for the catch cut. Then a brute pulls you in.
let fired = 0;
const fire = (e) => { Player.aim = { x: e.center[0], y: e.center[1], z: e.center[2], dist: Math.hypot(e.x - Player.x, e.z - Player.z), actor: e, ok: true }; Player.fireHook(); };
const tl = timeline([[0.15, () => fire(window.RA)], [0.62, 'tap', 'Mouse0'], [2.0, () => fire(window.RB)], [2.55, 'tap', 'Mouse0']]);
window.SHOT = {
  pre: 1.8, dur: 4.2,
  setup() { cam({ camDist: 0.62 }); arena(Math.PI, 0, 5); autoParry(true); window.RA = tough(Enemies.spawn('ronin', 1.5, -4, {}), 300); window.RB = tough(Enemies.spawn('brute', -5, -6, {}), 900); },
  each(k, t) { tl(t); Cam.pitch = 0.12; const e = t < 1.6 ? RA : RB; if (Player.state !== 'grapple') Cam.yaw += wrapAngle(Math.atan2(Player.x - e.x, Player.z - e.z) - Cam.yaw) * 0.06; },
  log(k) { return k % 10 === 0 ? `${k} ${Player.state}:${Player.attack ? Player.attack.key : ''} A:${RA.state} B:${RB.state} hook=${!!Player.hook}` : null; },
};
