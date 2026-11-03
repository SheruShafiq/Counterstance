// Chapter 6, his body asleep (CS-030): the pose on Clyde's own body, from the side, from his head end (where the play camera foreshortens it)
// and from above, beside a side-lying candidate. HQ's gate 1, 2026-11-03: "his body reads as a curled ball" (it was the view, not the pose).
//   node dev/tools/run.mjs dev/scenarios/ch6-asleep.js --size 640x360 → dev/shots/asleep_<pose>_<view>.png
await import('/dev/drive.js');
Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.END, explore: false, serial: 0 }); __run(2);
Player.fig.setVisible(false); Kid.cull = false; const at = [3.9, -60]; const out = [];
const C = {
  prone: (e, o) => Port.prone(e, o),
  side: (e, o) => { const b = e.build; copyPose(A.CAST_REST, o); o.hy = -b.hipH + 0.16; o.lean = 1.45; o.roll = 1.4; o.fRz = o.fLz = -b.hipH * 0.9; o.fRy = o.fLy = 0.12; o.fRx = 0.08; o.fLx = -0.12; o.rR = 0.5; o.aR = 2.6; o.yR = -0.15; o.rL = 0.4; o.aL = 0.2; o.yL = -0.2; o.hdP = -0.1; o.hdY = 0; return o; },
};
const keys = Object.keys(basePose()); out.push('channels: ' + keys.join(' '));
for (const [n, act] of Object.entries(C)) {
  const B = new Kid('clyde', 'adult', { x: at[0], y: 0, z: at[1], yaw: 0, world: true }); B.act = act; for (let i = 0; i < 30; i++) { B.update(1 / 60); __run(1 / 60); }
  const h = B.J.head, hp = B.J.hip; out.push(`${n}: head y ${h.y.toFixed(2)} at (${(h.x - at[0]).toFixed(2)}, ${(h.z - at[1]).toFixed(2)}), hip y ${hp.y.toFixed(2)}, feet y ${B.J.ftR.y.toFixed(2)}/${B.J.ftL.y.toFixed(2)} at z ${(B.J.ftR.z - at[1]).toFixed(2)}`);
  for (const [v, pos] of [['side', [at[0] + 3.2, 0.9, at[1]]], ['head', [at[0], 0.9, at[1] + 3.2]], ['top', [at[0] + 0.01, 4.2, at[1]]]]) { Cam.cine = { menu: true, k: 99, pos: new V3(...pos), look: new V3(at[0], 0.2, at[1]), fovAdd: -20, roll: 0, cut: n + v }; for (let i = 0; i < 3; i++) { B.update(1 / 60); __run(1 / 60); } await __shot(`asleep_${n}_${v}`); }
  B.dispose();
}
await Promise.all(window.__shots); return { out };
