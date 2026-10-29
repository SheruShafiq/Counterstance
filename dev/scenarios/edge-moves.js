// The night look's edge lines (FB-1097): three movement frames at the user's Town visibility (2), from the play camera, real input.
// A wall run on the Long Streets, a jump across Pod Row, the yard's stacks. --arg night=0|1, --arg edges=0..1.5, --arg phone=1
//   node dev/tools/run.mjs dev/scenarios/edge-moves.js --size 1280x720 --arg night=1 [--arg edges=0]
// → dev/shots/edge_<night>_<edges>[_phone]_<move>.png
await import('/dev/drive.js');
const night = +(ARGS.night ?? 1), edges = +(ARGS.edges ?? 1), tag = `edge_${night}_${edges}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('townNight', night); Settings.set('townEdges', edges); Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2));
Settings.set('hero', 'vee'); Player.setHero('vee', true); Settings.set('perfHud', false);
const go = (place) => { __cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place, stage: 0, clock: 86400 }); __run(0.5); Game.banner = null; };
const solid = () => TownStructure.nodes.filter((n) => n.alive && n.solid && !n.ground);
const near = (list, x, z) => list.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
// stand on top of a block, facing along -z (Cam.yaw 0 runs to -z)
const onTop = (n, dz = 0) => { place(n.x, n.z + dz, 0); Player.y = n.b.y1; Player.onGround = true; __run(0.3); };

// 1. the wall run: a tall thin wall face across x, run along it into it, jump, catch it
go('approach'); {
  const s = Campaign.layout ? Campaign.layout.start : [0, 91], walls = near(solid().filter((n) => n.h > 4 && n.w < .7 && n.d > 2), 0, 60);
  const w = walls[0], side = Math.sign(w.x) || 1, x = w.x - side * (w.w / 2 + .9);
  place(x, w.z + 9, 0); __run(0.2); hold('KeyW', true); hold('ShiftLeft', true); __run(0.6); hold(side > 0 ? 'KeyD' : 'KeyA', true); tap('Space');
  let caught = 0; __run(1.2, () => { if (Player.state === 'wallrun' && ++caught > 12) return true; });
  info.wallrun = { state: Player.state, wall: [w.x, w.z, w.h], y: +Player.y.toFixed(2) };
  await __shot(`${tag}_wallrun`); out.push('wallrun'); for (const k of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft']) hold(k, false);
}
// 2. Pod Row: from a pod's top, a running jump toward the next, shot at the jump's height
go('podrow'); {
  const tops = near(solid().filter((n) => n.b.y1 > 1.5 && n.b.y1 < 8 && n.w > 1.5 && n.d > 1.5), 0, 50), p = tops[0];
  onTop(p, p.d / 2 - .4); hold('KeyW', true); __run(0.35); tap('Space'); __run(0.3);
  info.podrow = { state: Player.state + (Player.onGround ? '' : ':air'), from: [p.x, p.z, p.b.y1], y: +Player.y.toFixed(2) };
  await __shot(`${tag}_podrow`); out.push('podrow'); hold('KeyW', false);
}
// 3. the yard: up on the highest stack near the start, looking across the others
go('yard'); {
  const stacks = near(solid().filter((n) => n.b.y1 > 3 && n.w > 1.2 && n.d > 1.2), 0, 36).slice(0, 12).sort((a, b) => b.b.y1 - a.b.y1), st = stacks[0];
  onTop(st, st.d / 2 - .3); hold('KeyW', true); __run(0.25); tap('Space'); __run(0.25);
  info.yard = { state: Player.state + (Player.onGround ? '' : ':air'), from: [st.x, st.z, st.b.y1], y: +Player.y.toFixed(2) };
  await __shot(`${tag}_yard`); out.push('yard'); hold('KeyW', false);
}
info.townLight = Settings.get('townLight'); info.townNight = Settings.get('townNight'); info.townEdges = Settings.get('townEdges');
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
