// Vee's life on the move in numbers (FB-1218, FB-1220, 2026-11-04: "a bit too stable ... the little bit of bobbing around she used to do looked
// nice"): at a walk, the run and the sprint, sheathed and drawn, the hips' and the head's bob up and down and side to side, the body's roll
// and turn, over two seconds of ordinary input; and the charged sprint's burst: her speed and the camera's kick in its first half second.
// Runs on any tree of the game (an old commit's exported, for before/after): node dev/tools/run.mjs dev/scenarios/vee-bob.js [--arg strobe=1]
//   --arg strobe=1: also a strobe sheet of each gait from the side (dev/shots/vee_bob_<gait>.png): one body every 1/15 s over a stride
await import('/dev/drive.js');
const P = Player, out = {}, keys = ['KeyW', 'ShiftLeft', 'Space', 'KeyC'];
const fresh = (grip) => { for (const k of keys) hold(k, false); P.setHero('vee', true); place(-95, 7, 0); Cam.yaw = Math.PI; P.state = 'free'; P.vx = P.vz = P.vy = 0; P.walkToggle = false; __run(0.6); P.vGrip = grip; if (P.vm) { P.vm.tr = null; P.vm.lastCut = grip === VG.SHEATH ? -99 : P.time; P.vm.calm = 0; } __run(0.1); };
Game.startPlayground(9); __run(0.4); for (const e of Enemies.list) { e.alive = false; if (e.dispose) e.dispose(); } Enemies.list.length = 0; PG.invulnerable = true;
const rng = (a) => +(Math.max(...a) - Math.min(...a)).toFixed(3), sd = (a) => { const m = a.reduce((s, x) => s + x, 0) / a.length; return +Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length).toFixed(4); };
// two seconds of a gait: the joints in the root's own frame (up, and sideways off her heading), the pose's roll and turn
function sample(T = 2) {
  const hy = [], hx = [], ny = [], nx = [], roll = [], yaw = [], v = [];
  for (let i = 0; i < Math.round(T * 120); i++) { __run(1 / 120); const J = P.J, rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw), q = P.anim.pose;
    hy.push(J.hip.y - P.y); hx.push((J.hip.x - P.x) * rx + (J.hip.z - P.z) * rz); ny.push(J.head.y - P.y); nx.push((J.head.x - P.x) * rx + (J.head.z - P.z) * rz); roll.push(q.roll); yaw.push(q.yaw); v.push(Math.hypot(P.vx, P.vz)); }
  return { v: +(v.reduce((s, x) => s + x, 0) / v.length).toFixed(2), hipUp: rng(hy), hipSide: rng(hx), headUp: rng(ny), headSide: rng(nx), roll: Math.round(rng(roll) * 57.3), turn: Math.round(rng(yaw) * 57.3), hipUpSd: sd(hy), hipH: +(hy.reduce((s, x) => s + x, 0) / hy.length).toFixed(3) };
}
async function strobe(name) { // one body a 1/15 s over a stride, from the side, the camera held
  const T0 = new V3(P.x, P.y + 0.95, P.z), r = new V3(-Math.cos(P.yaw), 0, Math.sin(P.yaw)); __cam([P.x + r.x * 5, P.y + 1, P.z + r.z * 5], [P.x, P.y + 0.9, P.z]);
  for (let i = 0; i < 8; i++) { __run(1 / 15); __cam([P.x + r.x * 5, P.y + 1, P.z + r.z * 5], [P.x, P.y + 0.9, P.z]); __run(0.001); Game.draw(0); __cell(`${name} +${(i / 15).toFixed(2)}`, P.x, P.y + 0.9, P.z, 380); }
  __cam(null); await __sheet('vee_bob_' + name, 8);
}
try {
  for (const [grip, gn] of [[VG.SHEATH, 'sheathed'], [VG.REV, 'drawn']]) {
    fresh(grip); P.walkToggle = true; hold('KeyW', true); __run(0.8); out[gn + ' walk'] = sample(); if (ARGS.strobe) await strobe(gn + '_walk'); P.walkToggle = false;
    __run(0.8); out[gn + ' run'] = sample(); if (ARGS.strobe) await strobe(gn + '_run');
    hold('ShiftLeft', true); __run(1.2); out[gn + ' sprint'] = sample(); if (ARGS.strobe) await strobe(gn + '_sprint'); hold('ShiftLeft', false); hold('KeyW', false); __run(0.6);
  }
  // the charged sprint: a back dash's load held, let go: the burst (vee-pose-pass's input)
  fresh(VG.SHEATH); hold('KeyW', true); __run(0.6); tap('ShiftLeft'); __run(0.75); hold('ShiftLeft', true); __run(1.05);
  const c0 = { kick: Cam.kick ? Cam.kick.length() : 0 }; hold('ShiftLeft', false); const vs = [], cam = [], hyb = [];
  for (let i = 0; i < 60; i++) { __run(1 / 120); vs.push(+Math.hypot(P.vx, P.vz).toFixed(1)); cam.push(+R.camera.position.distanceTo(new V3(P.x, P.y, P.z)).toFixed(2)); hyb.push(+(P.J.hip.y - P.y).toFixed(2)); }
  out.burst = { burst: !!(P.vm && (P.vm.burst || P.vm.burstSeen)), v: vs.filter((_, i) => i % 6 === 0), camDist: cam.filter((_, i) => i % 6 === 0), hip: hyb.filter((_, i) => i % 6 === 0), state: P.state, rush: !!P.rush };
  if (ARGS.strobe) { hold('KeyW', false); }
} finally { for (const k of keys) hold(k, false); PG.invulnerable = false; }
return { ...out, errs: __errs.slice(0, 3) };
