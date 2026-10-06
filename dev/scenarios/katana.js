// The heroes' katana up close (CS-180; the user, 2026-10-02: "why's Vee's sword a fucking stick?"; picked 2026-10-06, night): the sword in
// her hand on a plain card, aimed by the blade's own axes (its flat both sides, its edge, its back, along it), the grip and the tip, then
// in the game's look, lights out (the steel the one thing that still shines), and from the play camera at a run. dev/shots/katana[_name].png
//   node dev/tools/run.mjs dev/scenarios/katana.js [--arg name=x]
const P = Player;
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); __run(1.0); window.__cells = [];
const w = P.fig.weaponParts[0], c = R.camera, fov0 = c.fov; c.fov = 30; c.updateProjectionMatrix();
w.g.updateMatrixWorld(true); const M = w.g.matrixWorld, ax = new THREE.Vector3().setFromMatrixColumn(M, 0).normalize(), ay = new THREE.Vector3().setFromMatrixColumn(M, 1).normalize(), az = new THREE.Vector3().setFromMatrixColumn(M, 2).normalize();
const at = (y) => new THREE.Vector3().setFromMatrixPosition(M).addScaledVector(ay, y);
const sv = {}; const card = (on) => { if (on) { sv.w = R.world; sv.w.visible = false; R.world = new THREE.Object3D(); sv.bg = R.bg.clone(); R.bg.set('#3a3c42'); sv.f = World.fogDensity; World.fogDensity = 0; } else { R.world = sv.w; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.f; } };
const shot = (label, p, from, dist, sz = 420) => { c.position.copy(p).addScaledVector(from.clone().normalize(), dist); c.up.copy(ay); c.lookAt(p); c.updateMatrixWorld(); Game.draw(0); __cell(label, p.x, p.y, p.z, sz); c.up.set(0, 1, 0); };
card(true);
const mid = at(0.42);
for (const [nm, d] of [['flat', az], ['flat, other side', az.clone().negate()], ['the edge', ax.clone().negate()], ['the back', ax], ['3/4', az.clone().add(ax.clone().multiplyScalar(-0.6))]]) shot(nm, mid, d, 1.05);
shot('the grip and guard', at(-0.09), az.clone().add(ax.clone().multiplyScalar(-0.4)), 0.42); shot('the tip', at(0.9), az, 0.34); shot('down the blade', at(0.98), ay.clone().add(az.clone().multiplyScalar(0.3)), 0.9);
card(false);
shot('in the night', mid, az.clone().add(ax.clone().multiplyScalar(-0.5)), 1.3);
FX.lit = 0.05; Lit.apply(0.05); Game.draw(0); shot('lights out', mid, az.clone().add(ax.clone().multiplyScalar(-0.5)), 1.3); FX.lit = 1; Lit.apply(1);
c.fov = fov0; c.updateProjectionMatrix();
hold('KeyW', true); __run(0.6); Game.draw(0); __cell('play camera, a run', P.x, P.y + 1, P.z, 520); hold('KeyW', false); __run(0.3);
await __sheet('katana' + (ARGS.name ? '_' + ARGS.name : ''), 4);
return { errs: __errs.slice(0, 3) };
