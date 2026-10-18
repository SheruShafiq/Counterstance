// The sheet heads in the game (2026-10-18, HQ: "both in the game from the play camera, with the eyes, with and without the hair, one sheet"):
// each hero, today's head and the sheet's, the eyes on (Try options → Eyes, the films'), the hair on and hidden, standing, from the play
// camera (close on the head) and from the play camera's own distance.
//   node dev/tools/run.mjs dev/scenarios/head-play.js   → dev/shots/headplay.png
const P = Player;
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; window.__cells = [];
const eyes0 = Variant.get('eyes'); Variant.set('eyes', 'B');
for (const hero of ['vee', 'clyde']) {
  const ROW = hero === 'clyde' ? 'clydeHead' : 'veeHead';
  for (const k of ['A', 'S']) for (const hair of [true, false]) {
    Variant.set(ROW, k); P.setHero(hero, true); place(-95, 7, 0); __run(1.2); Cam.yaw = P.yaw + 0.5; __run(0.5); // (the play camera turned round to her front three-quarter: from behind the face, and the eyes, never show)
    const f = P.fig, hide = hair ? [] : [f.hairM, f.clumpM, f.tieM, ...(f.ropes || []).filter((r) => r.hair).map((r) => r.ra.mesh)].filter(Boolean);
    const o0 = P.render; P.render = function () { o0.call(this); for (const m of hide) m.visible = false; }; __run(0.05); Game.draw(0);
    const H = P.J.head, nm = `${hero} · ${k === 'A' ? "today's" : 'the sheet'} · ${hair ? 'hair' : 'no hair'}`;
    __cell(nm, H.x, H.y - 0.05, H.z, 150); __cell(nm + ' · far', H.x, H.y - 0.4, H.z, 420); P.render = o0;
  }
  Variant.set(ROW, 'A');
}
Variant.set('eyes', eyes0);
await __sheet('headplay', 8);
return { errs: __errs.slice(0, 3) };
