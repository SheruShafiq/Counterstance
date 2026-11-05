// Chapter 7's mass of the taken through the chapel's west break (CS-030, HQ 2026-11-04: "one frame from inside the chapel looking out
// through the west break with the mass pressing in, from the play camera"): a load at 00:58, the stance's turn forced, the walls broken
// on their own timers, the dark; Vee in the nave by the west wall, the play camera behind her looking west; frames along the wall
//   node dev/tools/run.mjs dev/scenarios/ch7-break.js --size 1280x720 [--arg at=26] → dev/shots/ch7break_<z>.png
await import('/dev/drive.js');
const P = Player, C = TownArt.CHAPEL, out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true;
Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); __run(0.5);
const S = Chapter7.scene; P.x = C.aisle; P.z = C.altar[1] + 8; P.y = World.groundAt(P.x, P.z, 1); __run(0.3);
S.f.ph = 'stance'; Chapter7.turn(S); __run(4); S.f.ph = 'turn'; Chapter7.dark(S); __run(2.5);
const M = S.mass; info.mass = M && { n: M.n, built: M.list.length };
const zs = ARGS.at ? [ARGS.at] : [18, 24, 30];
for (const z of zs) {
  P.x = C.aisle - 5; P.z = z; P.y = World.groundAt(P.x, P.z, 1); P.vx = P.vz = 0; P.yaw = -Math.PI / 2; Cam.yaw = Math.PI / 2; Cam.pitch = 0.05;
  __run(0.6); P.hp = P.maxHp; __shot('ch7break_' + z); out.push(z);
}
info.ph = S.f.ph; info.alive = Enemies.list.filter((e) => e.alive).length;
// --arg measure=1: the fight's frame (step, draw, gl.finish) with the mass and without, interleaved six times (40 frames each after 10 to
// settle), so the fight's own swings fall on both sides alike (two back-to-back windows read 18.9 with and 23.2 without, 2026-11-04)
if (ARGS.measure && M) {
  const gl = R.renderer.getContext(), win = () => { const t = []; for (let i = 0; i < 50; i++) { P.hp = P.maxHp; const t0 = performance.now(); __run(1 / 60); Game.draw(1 / 60); gl.finish(); if (i >= 10) t.push(performance.now() - t0); } return t; };
  const set = (on) => { M.gone = !on; M.eyes.visible = on; for (const w of M.list) { if (on) { if (!w.farPin && !CastFar.pin(w.fig, w)) w.fig.setVisible(true); } else { if (w.farPin) CastFar.unpin(w.fig, w); w.fig.setVisible(false); } } };
  const on = [], off = []; P.x = C.aisle; P.z = 24; Cam.yaw = Math.PI / 2;
  for (let k = 0; k < 6; k++) { set(true); on.push(...win()); set(false); off.push(...win()); } set(true);
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); }, mean = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  info.measure = { with: { med: med(on), mean: mean(on) }, without: { med: med(off), mean: mean(off) }, n: on.length, mass: M.list.length };
}
await Promise.all(window.__shots); PG.invulnerable = false; return { out, info, errs: __errs.slice(0, 5) };
