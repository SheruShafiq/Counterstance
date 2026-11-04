// Today's blade smear against the dev-only crescent (2026-11-04, the Hornet in 3D reference; dev/refs/fx/2026-11-04-crescent/README.md).
// Vee's string (slash1-3), a Counter (Release, 6 Weight) and an air attack, at the play camera and at 3/4, a picture every 1/30 s: per sheet
// the top half is today's smear ('film'), the bottom half the crescent. And the hold: per strike, the frames (30 fps) the blade tip stays
// under 20% of its peak speed (relative to the body) after the contact, against Hornet's (hornet_holds.py).
//   node dev/tools/run.mjs dev/scenarios/crescent-sheet.js   → dev/shots/crescent_<move>_<view>.png + the holds
const P = Player, out = { holds: {} }, V3 = THREE.Vector3;
const setup = () => {
  __reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); place(-95, 7, 0); P.hp = P.maxHp; __run(0.6); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.18; __run(0.4);
  const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 2.1, P.z + Math.cos(P.yaw) * 2.1, { spawn: 'none' }); e.cooldown = 99; e.guards = () => false; e.hp = e.maxHp = 9999; __run(0.3);
  Combat.streak = 0; Combat.tier = 0; FX.reset();
};
// each move: what to press on which 1/30 s frame, and how many frames
const MOVES = {
  string: { n: 40, at: (i) => { if (i === 0 || i === 12 || i === 24) tap('Mouse0'); } },
  counter: { n: 30, pre: () => { Combat.debt = 6; hold('KeyE', true); __run(0.9); hold('KeyE', false); }, at: () => {} },
  air: { n: 24, pre: () => { tap('Space'); __run(0.28); }, at: (i) => { if (i === 0) tap('Mouse0'); } },
};
const tipRel = () => new V3(P.J.tip.x - P.x, P.J.tip.y - P.y, P.J.tip.z - P.z);
for (const [name, M] of Object.entries(MOVES)) for (const view of ['play', 'q34']) {
  window.__cells = [];
  for (const style of ['film', 'crescent']) {
    Smear.style = style; setup(); if (M.pre) M.pre();
    if (view === 'q34') { const a = P.yaw + Math.PI / 4; __cam([P.x + Math.sin(a) * 3.4, P.y + 1.6, P.z + Math.cos(a) * 3.4], [P.x + Math.sin(P.yaw) * 0.7, P.y + 1.0, P.z + Math.cos(P.yaw) * 0.7]); }
    let last = tipRel(); const sp = [];
    for (let i = 0; i < M.n; i++) {
      M.at(i); __run(1 / 30); Game.draw(0);
      const t = tipRel(); sp.push(+t.distanceTo(last).toFixed(3)); last = t;
      __cell(`${style} f${i} ${P.state}${P.smear.mesh.visible ? '' : ' ·'}`, P.x, P.y + 1.0, P.z, document.getElementById('gl').height * 0.8);
    }
    if (view === 'play' && style === 'film') out.holds[name] = sp;
    __cam(null);
  }
  await __sheet(`crescent_${name}_${view}`, 10);
}
Smear.style = 'film';
// the hold: after each speed peak (a strike's contact), the frames until the tip moves faster than 20% of that peak again
const holds = {};
for (const [name, sp] of Object.entries(out.holds)) {
  const r = []; let i = 0;
  while (i < sp.length) { if (sp[i] > 0.12 && sp[i] >= (sp[i - 1] || 0) && sp[i] >= (sp[i + 1] || 0)) { let j = i + 1; while (j < sp.length && sp[j] < 0.2 * sp[i]) j++; let h = 0, k = i + 1; while (k < sp.length && sp[k] >= 0.2 * sp[i]) k++; while (k < sp.length && sp[k] < 0.2 * sp[i]) { h++; k++; } r.push({ peakFrame: i, peak: sp[i], holdFrames: h }); i = k; } else i++; }
  holds[name] = r;
}
return { holds, speeds: out.holds, errs: __errs.slice(0, 3) };
