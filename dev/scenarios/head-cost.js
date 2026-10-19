// What a head option costs (CS-208, 2026-10-19, HQ: "measure the phone cost of anything you add"): per hero and option, the time to build the
// hero (the head marched once, then cached), and the frame's triangles and draw calls with the hero alone in the dojo, the camera at the
// play distance; the three options side by side, so a new head is judged against the sheet's and today's.
//   node dev/tools/run.mjs dev/scenarios/head-cost.js
const P = Player, out = {};
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const eyes0 = Variant.get('eyes'); Variant.set('eyes', 'B');
for (const hero of ['vee', 'clyde']) for (const opt of ['A', 'S', 'R']) {
  const HR = hero === 'clyde' ? 'clydeHead' : 'veeHead'; P.setHero(hero, true); if (HEAD_R[hero].geoCache) HEAD_R[hero].geoCache.clear(); if (HEAD_SHEET[hero].geoCache) HEAD_SHEET[hero].geoCache.clear();
  const t0 = performance.now(); Variant.set(HR, opt); const build1 = performance.now() - t0; // (the option's switch rebuilds the hero: the first build marches the head)
  const t1 = performance.now(); P.setHero(hero, true); const build2 = performance.now() - t1; // (the second reads the cache)
  place(-95, 7, 0); __run(0.6); Game.draw(0); const I = R.renderer.info.render;
  const f = P.fig, tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  out[`${hero} ${opt}`] = { buildMs: [+build1.toFixed(0), +build2.toFixed(0)], frameTriangles: I.triangles, drawCalls: I.calls, head: tri(f.headM.geometry), hairClumps: f.clumpM ? tri(f.clumpM.geometry) : 0, hairCap: f.hairM ? tri(f.hairM.geometry) : 0, eyes: f.eyes ? f.eyes.mm.reduce((a, m) => a + tri(m.geometry), 0) : 0 };
  Variant.set(HR, 'A');
}
Variant.set('eyes', eyes0); return out;
