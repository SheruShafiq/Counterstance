// The model viewer (2026-10-06, viewer.js), opened from the title as the user would: each pose, a few views, the three backdrops, both
// heroes; then closed, and the title checked to be as it was. dev/shots/viewer.png (the 3D, cell by cell); --screenshot viewer_page
// for the page with its controls as it's left (--arg leave=1 keeps it open at the end).
//   node dev/tools/run.mjs dev/scenarios/viewer.js [--arg hero=clyde] [--arg leave=1 --screenshot viewer_page]
const P = Player, out = {}, mid = () => [P.x, Viewer.y0 + Viewer.aim, P.z];
if (Game.state !== 'title') Game.toTitle();
__run(0.3);
const before = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, hero: P.hero, state: Game.state };
Viewer.open('title'); out.opened = Game.state;
if (ARGS.hero) Viewer.hero(String(ARGS.hero));
window.__cells = [];
const cell = (label, size = 520) => { Game.draw(0); const [x, y, z] = mid(); __cell(label, x, y, z, size); };
for (const m of ['turn', 'idle', 'walk', 'run', 'sprint', 'jump']) { Viewer.setMotion(m); __run(m === 'jump' ? 0.35 : 0.8); cell(m); }
Viewer.setMotion('turn'); __run(0.3);
for (const i of [0, 1, 2, 4]) { Viewer.view(i); __run(0.2); cell(Viewer.VIEWS[i][0]); }
Viewer.view(1); Viewer.setBack('sheet'); __run(0.3); cell('sheet'); out.cap = document.getElementById('vw-cap').textContent;
Viewer.setBack('sil'); __run(0.2); cell('silhouette');
Viewer.setBack('night'); Viewer.frameTo('head'); __run(1.0); cell('head', 300);
Viewer.frameTo('feet'); __run(1.0); cell('feet', 300);
Viewer.frameTo('body'); Viewer.setMotion('sprint'); Viewer.rate = 0.25; __run(0.6); cell('sprint ¼×'); Viewer.rate = 1;
await __sheet('viewer', 5);
if (ARGS.leave) { Viewer.setMotion('turn'); Viewer.view(1); Viewer.setBack('sheet'); __run(0.5); Game.draw(0); return out; }
Viewer.close(); __run(0.2);
out.after = { state: Game.state, menu: Menu.cur, moved: Math.hypot(P.x - before.x, P.z - before.z) + Math.abs(P.y - before.y), hero: P.hero === before.hero, world: R.world.visible, fov: R.camera.fov };
return out;
