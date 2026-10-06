// Clyde's gear up close (2026-10-06, night; the user: "His arm console doesn't look great, neither ... his leg wraps knot shot be at the
// bottom end of his straps, like next to his ankles, and I need something similar on his arms as well ... like current lines in in neck
// going into his chest or something, and not like shaky rounded lines, like tech patterns"): his lines on the chest (front, 3/4, close on
// the neck) and the back; his console (the deck, 2026-10-07: "a little bigger and more obvious to see") from its face, the 3/4, along the
// forearm, on him, running and from the play camera; the knots at a wrist and an ankle from outside. The model viewer's turnaround pose,
// the game's look, the Weight at --arg wt (0.5). dev/shots/clydegear[_name].png
//   node dev/tools/run.mjs dev/scenarios/clyde-gear.js [--arg lines=0] [--arg console=0] [--arg knots=0] [--arg wt=0.5] [--arg name=x]
const P = Player, LIN = String(ARGS.lines) === '0' ? [] : ['circuit'], CON = String(ARGS.console) === '0' ? [] : ['deck'];
const c = R.camera, fov0 = c.fov, V3 = THREE.Vector3; window.__cells = [];
Game.toTitle && Game.state !== 'title' && Game.toTitle(); __run(0.2);
const WT = +(ARGS.wt ?? 0.5), debt0 = Combat.debt; Combat.debt = WT >= 1 ? 99 : -12 * Math.log(1 - WT); // (the Weight the screens and lines show)
const open = () => { Viewer.open('title'); Viewer.hero('clyde'); Viewer.setMotion(ARGS.pose || 'turn'); __run(0.8); c.fov = 30; c.updateProjectionMatrix(); };
const close = () => { c.fov = fov0; c.updateProjectionMatrix(); Viewer.close(); __run(0.05); };
const shoot = (label, T, from, dist, size = 380) => { c.position.copy(T).addScaledVector(from.clone().normalize(), dist); c.up.set(0, 1, 0); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y, T.z, size); };
for (const ln of LIN) {
  open(); const J = P.J, F = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), Rt = new V3(-F.z, 0, F.x);
  const chest = J.neck.clone().lerp(J.hip, 0.3), neck = J.neck.clone().lerp(J.head, 0.3), back = J.neck.clone().lerp(J.hip, 0.55);
  const up = chest.clone().lerp(neck, 0.35); shoot(`${ln} front`, up, F, 1.9); shoot(`${ln} 3/4`, up, F.clone().addScaledVector(Rt, 0.8), 1.9); shoot(`${ln} neck`, neck.clone().lerp(chest, 0.35), F.clone().add(new V3(0, 0.25, 0)), 0.75); shoot(`${ln} back`, back, F.clone().negate(), 2.1);
  close();
}
// (in one opening of the viewer: reopened after a run, the harness's frames wash out white; the game's own flows are clean, 2026-10-06)
if (CON.length) { open(); for (const cn of CON) {
  const g = P.fig.consoleM; if (!g) continue; g.updateMatrixWorld(true);
  const M = g.matrixWorld, ax = new V3().setFromMatrixColumn(M, 0).normalize(), up = new V3().setFromMatrixColumn(M, 1).normalize(), al = new V3().setFromMatrixColumn(M, 2).normalize(), T = new V3().setFromMatrixPosition(M);
  shoot(`${cn} face`, T, up, 0.32); shoot(`${cn} 3/4`, T, up.clone().addScaledVector(al, 0.7).addScaledVector(ax, 0.4), 0.36); shoot(`${cn} along`, T, al.clone().addScaledVector(up, 0.45), 0.4);
  const J = P.J, F = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), Rt = new V3(-F.z, 0, F.x); shoot(`${cn} on him`, J.elL.clone().lerp(J.hip, 0.3), F.clone().addScaledVector(Rt, -1.1), 1.5);
  if (String(ARGS.run) !== '0') { Viewer.setMotion('run'); __run(1.0); for (const k of [0, 1]) { __run(0.17); const g2 = P.fig.consoleM, T2 = new V3().setFromMatrixPosition(g2.matrixWorld), F2 = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), R2 = new V3(-F2.z, 0, F2.x); shoot(`${cn} running ${k + 1}`, T2, k ? F2.clone().addScaledVector(R2, -0.7) : R2.clone().negate().add(new V3(0, 0.3, 0)), 0.75); }
    // (and as the play camera sees him: behind and above, at a run and standing)
    const F3 = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), T3 = new V3(P.x, Viewer.y0 + 1.2, P.z); shoot(`${cn}, play camera, running`, T3, F3.clone().negate().add(new V3(0, 0.45, 0)), 4.2, 520);
    Viewer.setMotion('idle'); __run(1.0); shoot(`${cn}, play camera, idle`, T3, F3.clone().negate().add(new V3(0, 0.45, 0)), 4.2, 520); }
} close(); }
if (String(ARGS.knots) !== '0') { // (after the consoles' run the harness's frames wash out white on reopening: run it alone, --arg lines=0 --arg consoles=)
  open(); const ks = P.fig.ropes.filter((r) => r.knot), kz = new V3();
  for (const r of ks.filter((q) => q.tail === 'armL' || q.tail === 'legR')) { const o = kz.set(0, 0, 1).applyQuaternion(r.knot.quaternion).clone(); shoot(`knot ${r.tail}`, r.knot.position.clone(), o.add(new V3(0, 0.25, 0)), 0.42); }
  Viewer.setMotion('run'); __run(1.0); for (const r of ks.filter((q) => q.tail === 'armL' || q.tail === 'legR')) { __run(0.11); const F2 = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), R2 = new V3(-F2.z, 0, F2.x); shoot(`knot ${r.tail}, running`, r.knot.position.clone(), (r.tail === 'legR' ? R2 : R2.clone().negate()).add(new V3(0, 0.15, 0)), 0.6); }
  close();
}
Combat.debt = debt0;
await __sheet('clydegear' + (ARGS.name ? '_' + ARGS.name : ''), 4);
return { errs: __errs.slice(0, 3) };
