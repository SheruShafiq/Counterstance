// The roof at 00:17 by keys (HQ, 2026-11-02, from the playthrough lane's probe): from the home roof across the gap to Noor's depot, as Vee and
// as Clyde: the running double jump and the sprint double jump, each from a run-up at the home roof's gap edge; how far over the depot's
// parapet each one passes, and where it lands. And Clyde's line on Noor from the home roof (his eye to her chest, through the world's boxes).
//   node dev/tools/run.mjs dev/scenarios/depot-jump.js --size 1280x720 [--arg hero=clyde] [--arg shots=1]
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', P = Player, info = { hero, jumps: [] };
Settings.set('hero', hero); P.setHero(hero, true); PG.invulnerable = true;
const D = Roof.depot, par = TownStructure.nodes.find((n) => n && n.alive && n.solid && Math.abs(n.x) < 0.2 && Math.abs(n.z + 4.65) < 0.2 && n.w > 15);
const start = () => { Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(1.5); for (const e of Enemies.list) e.alive = false; Enemies.list.length = 0; };
start(); const pr = TownStructure.nodes.find((n) => n && n.alive && n.solid && Math.abs(n.x) < 0.2 && Math.abs(n.z + 4.65) < 0.2 && n.w > 15);
info.parapet = pr ? { top: +pr.b.y1.toFixed(2), z: [+pr.b.z0.toFixed(2), +pr.b.z1.toFixed(2)], h: pr.h } : null; Campaign.start({ v: 1, place: 'roof', stage: 0, clock: 173820, explore: true, serial: 0 }); __run(0.8); info.explore = [Campaign.place, Campaign.explore, !!Rooftop.scene]; info.restored = (() => { const q = TownStructure.nodes.find((n) => n && n.solid && Math.abs(n.x) < 0.2 && Math.abs(n.z + 4.65) < 0.2 && n.w > 15); return q ? +q.b.y1.toFixed(2) : 'none'; })(); start(); info.depotY = +World.groundAt(0, -10, 14).toFixed(2); info.homeY = +World.groundAt(2, 2, 10).toFixed(2);
// a run-up south along x 1 from z 6 to the gap edge (the home parapet at z -1.85 is a metre high: the run-up starts its jump over it)
for (const kind of ['run', 'sprint']) for (const dt2 of [0.12, 0.22, 0.32, 0]) { const x = 1, at = -0.75; let airT = 0; // (at: where the jump is pressed: before the home roof's own parapet, or past it at the gap's edge after its vault)
  start(); P.x = x; P.z = 7; P.y = info.homeY; P.vx = P.vy = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(0.5);
  let j = 0, dj = 0, over = null, peak = 0, minOver = 99; hold('KeyW', true); if (kind === 'sprint') hold('ShiftLeft', true);
  for (let i = 0; i < 60 * 5; i++) { Cam.yaw = 0; P.yaw = Math.PI;
    if (!j && P.z < at) { j = 1; tap('Space'); continue; } if (j && !P.onGround) airT += 1 / 60; if (j && !dj && !P.onGround && (dt2 ? airT >= dt2 : P.vy < 1.5)) { dj = 1; tap('Space'); continue; }
    __run(1 / 60); peak = Math.max(peak, P.y); if (P.z < -4.3 && P.z > -5.1) minOver = Math.min(minOver, P.y - (info.parapet ? info.parapet.top : 0));
    if (j && P.onGround && P.z < -5) break; if (P.y < 5) break; }
  hold('KeyW', false); hold('ShiftLeft', false); __run(0.3);
  info.jumps.push({ kind, second: dt2 || 'apex', landed: P.y > info.depotY - 0.3 && P.z < -5 ? 'depot' : P.y < 6 ? 'fell' : 'home', clearance: minOver === 99 ? null : +minOver.toFixed(2), peak: +peak.toFixed(2), at: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)] });
}
// Clyde's eye to Noor's chest from the home roof's gap edge: is a world box in the way?
start(); { const N = Enemies.list.find((e) => e.alive && e.boss) || null, eye = new THREE.Vector3(1, info.homeY + 1.6, -0.8), n = new THREE.Vector3(0, info.depotY + 1.3, -12), L = eye.distanceTo(n); let hit = null;
  for (let s = 0.02; s < 0.98; s += 0.01) { const p = eye.clone().lerp(n, s); if (World.solidAt && World.solidAt(p.x, p.y, p.z)) { hit = [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]; break; } }
  info.line = { from: eye.toArray().map((v) => +v.toFixed(2)), to: n.toArray().map((v) => +v.toFixed(2)), blockedAt: hit, noor: N ? [+N.x.toFixed(1), +N.y.toFixed(1), +N.z.toFixed(1)] : null }; }
if (ARGS.shots) { start(); P.x = 1; P.z = 1.5; P.y = 8; P.vx = P.vz = 0; P.yaw = Math.PI; Cam.yaw = 0; __run(1.2); await __shot(`depot_lip_${hero}`); await Promise.all(window.__shots); }
info.dbg = { lipN: Rooftop.lipN ? [Rooftop.lipN.id, Rooftop.lipN.mat, Rooftop.lipN.h, !!Rooftop.lipN.lip0] : null, scene: !!Rooftop.scene, same: Rooftop.lipN ? TownStructure.nodes[Rooftop.lipN.id] === Rooftop.lipN : null, cands: TownStructure.nodes.filter((q) => q && Math.abs(q.z + 4.65) < 0.3 && q.w > 10).map((q) => [q.id, q.mat, q.x, q.w, q.d, q.h, q.solid]) };
return { info, errs: __errs.slice(0, 5) };
