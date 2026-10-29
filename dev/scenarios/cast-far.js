// The cast's far tier (js/cast.js CastFar; HQ 2026-10-29: "the instanced far tier for crowds past about 25 m"): a crowd of townsfolk and the
// story's people from 26 m to 70 m, some walking, the same frames with the far tier off (every one its skinned body) and on (instances);
// the draw calls, the triangles and each shape's points; and a frame time for each over the same seconds.
//   node dev/tools/run.mjs dev/scenarios/cast-far.js --size 1280x720 → dev/shots/cast_far_*.png
//   --arg offwarm=1: the bake frames timed with the far tier off (the scene's own first frames, to tell its cost apart) · --arg n=60: the crowd
await import('/dev/drive.js');
const tag = 'cast_far', P = Player, out = [], info = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = true;
const x0 = P.x, z0 = P.z, who = ['priest', 'tobias', 'noor', 'rafe'], N = ARGS.n || 60, crowd = [];
for (let i = 0; i < N; i++) { const d = 26 + (i / N) * 44, a = ((i * 0.618) % 1 - 0.5) * 1.1, w = i % 9 === 4 ? who[(i / 9 | 0) % 4] : 'townsfolk';
  const e = Cast.person(w, x0 + Math.sin(a) * d, z0 + Math.cos(a) * d, ((i * 2.3) % TAU), { seed: i + 1 }); e.walking = i % 3 !== 0; e.runPhase = i * 1.7; crowd.push(e); }
const tick = (dt) => { for (const e of crowd) { if (e.walking) { const sp = 1.3 * e.scale; e.vx = Math.sin(e.yaw) * sp; e.vz = Math.cos(e.yaw) * sp; e.runPhase += dt * 7.5; } else { e.vx = e.vz = 0; } e.time = (e.time || 0) + dt; kidPose(e, e.anim.pose); e.draw(); } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); tick(0); Game.draw(1 / 60); const r = R.renderer.info.render; const st = { calls: r.calls, tris: r.triangles, far: CastFar.count() }; await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; return st; };
const eye = new V3(x0, 1.7, z0 - 2), at = new V3(x0, 1.2, z0 + 40), eyeN = new V3(x0, 1.6, z0 + 18), atN = new V3(x0, 1.1, z0 + 30);
// the shapes bake one a frame as people first cross the line: the worst frame while they do
{ let worst = 0; CastFar.off = !!ARGS.offwarm; for (let f = 0; f < 90; f++) { const t0 = performance.now(); tick(1 / 60); __run(1 / 60); const ms = performance.now() - t0; (info.bakeFrames = info.bakeFrames || []).push(+ms.toFixed(1)); worst = Math.max(worst, ms); } info.worstBakeFrameMs = +worst.toFixed(1); info.bakeFrames = info.bakeFrames.slice(0, 12).join(' '); CastFar.off = false; }
R.renderer.info.autoReset = true;
for (const [k, off] of [['body', true], ['far', false]]) { CastFar.off = off; info[k] = await shot(k, eye, at); info[k + '_tight'] = await shot(k + '_tight', new V3(x0, 1.6, z0 + 2), new V3(x0, 1.1, z0 + 28)); }
// the edge: a camera walking in, so some cross 25 m both ways in one frame
CastFar.off = false; info.edge = await shot('edge', eyeN, atN);
// time: the same 3 s with each, at the play camera's distance
const time = async (off) => { CastFar.off = off; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos: eye, look: at, fovAdd: 0, roll: 0 }; const gl = R.renderer.getContext(); const t0 = performance.now(); for (let i = 0; i < 90; i++) { tick(1 / 60); Game.draw(1 / 60); } gl.finish(); const ms = (performance.now() - t0) / 90; Cam.cine = null; return +ms.toFixed(2); };
info.ms_body = await time(true); info.ms_far = await time(false); info.ms_body2 = await time(true); info.ms_far2 = await time(false);
info.shapes = Object.fromEntries(Object.entries(CastFar.kinds).map(([k, K]) => [k, `${K.geo.userData.verts} of ${K.geo.userData.from}, ${K.geo.index.count / 3} tris`]));
info.bodyVerts = crowd[0].fig.verts; info.bakeMs = +CastFar.bakeMs.toFixed(1); info.shapesN = Object.keys(CastFar.kinds).length;
CastFar.off = false; PG.invulnerable = false;
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
