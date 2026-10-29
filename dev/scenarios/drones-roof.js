// The drones and Noor (js/drones.js, boss.js 'noor'; HQ 2026-10-29, Chapter 3's roof): Noor, her pair and a swarm (8 drones in all) round
// the hero in the Playground for 20 s, the hero parrying every other dive. Counted: the dives, the most at once at the hero (one: "dives in
// turns, never all at once"), parries and clips (the story's hook, Boss.on(id, 'clip')), Noor's phases (her pair cut down turns it; worn
// down she calls two more). Frames: the play camera mid-tell and mid-dive, a drone at 0.7 m (its rotors at rest and white-hot), Noor;
// the frame's cost with eight drones.
//   node dev/tools/run.mjs dev/scenarios/drones-roof.js --size 1280x720 [--arg n=6] [--arg hero=clyde] → dev/shots/drones_*.png
await import('/dev/drive.js');
const tag = 'drones', P = Player, out = [], info = {};
Variant.set('cast', ARGS.cast === 0 ? 'A' : 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero(ARGS.hero || 'vee', true); place(-95, 7, 0); P.yaw = 0; Cam.yaw = Math.PI; __run(0.3); PG.invulnerable = true;
const noor = Enemies.spawn('ronin', P.x, P.z + 9, { spawn: 'none', bossId: 'noor' }); noor.cooldown = 1;
const swarm = Drones.swarm(ARGS.n ?? 6, P.x, P.z + 12), all = () => Drones.list();
let clips = 0, parries = 0, dives = 0, most = 0, parryNext = true; const phases = [];
Boss.on('noor', 'clip', () => clips++); Boss.on('drone', 'clip', () => clips++);
{ const d0 = Drones.dive.bind(Drones); Drones.dive = (e, T, o) => { const r = d0(e, T, o); if (r) dives++; return r; }; const p0 = Drones.parried.bind(Drones); Drones.parried = (e, i, T) => { parries++; return p0(e, i, T); }; }
// the hero: parries every other dive as it arrives (a press 0.1 s before it reaches), stands for the rest
const watch = () => { const at = all().filter((e) => e.state === 'attack'); most = Math.max(most, at.length);
  for (const e of at) { const c = e.center, d = Math.hypot(c[0] - P.x, c[1] - P.y - 1.15, c[2] - P.z), v = Math.hypot(e.vx, e.vy, e.vz); if (v > 10 && d < v * 0.12 && !e.seenDive) { e.seenDive = true; if (parryNext) P.tryParry(); parryNext = !parryNext; } if (v < 10) e.seenDive = false; }
  const ph = noor.boss ? noor.boss.ph : -1; if (phases[phases.length - 1] !== ph) phases.push(ph); };
const seen = (e) => { const v = new THREE.Vector3(e.x, e.y + 0.3, e.z).project(R.camera); return Math.abs(v.x) < 0.75 && Math.abs(v.y) < 0.75 && v.z < 1; };
const run = async (sec) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { watch(); __run(1 / 60); } };
const shotPlay = async (n) => { Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); };
const shotAt = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
await run(1.5); await shotPlay('play');
// mid-tell and mid-dive at the play camera
{ let g = 0; while (g++ < 600 && !all().some((e) => e.state === 'attack' && e.glow > 0.7 && e.glow < 1 && Math.hypot(e.vx, e.vz) < 6 && seen(e))) { watch(); __run(1 / 60); } await shotPlay('tell'); }
{ let g = 0; while (g++ < 600 && !all().some((e) => e.state === 'attack' && Math.hypot(e.vx, e.vy, e.vz) > 12 && seen(e))) { watch(); __run(1 / 60); } await shotPlay('dive'); }
await run(8);
info.first = { dives, most, parries, clips, phases: phases.slice() };
// her pair cut down: the phase turns; worn down, she calls two more
for (const d of noor.pair || []) if (d.alive) d.takeHit({ dmg: 99, kind: 'slash', dir: [0, 1], power: 1, x: d.x, y: d.y, z: d.z }); await run(0.5);
const turned = noor.boss.ph; noor.hp = noor.maxHp * 0.4; await run(0.5); const called = noor.boss.ph, pair2 = (noor.pair || []).filter((d) => d.alive).length;
await run(8);
info.after = { dives, most, parries, clips, phases: phases.slice(), turnedTo: turned, calledAt: called, pair2, wrecks: Enemies.corpses.length, drones: all().length };
// a drone at 0.7 m: at rest, and white-hot (its tell)
{ const d = all()[0]; if (d) { d.cancelAttack(); d.cooldown = 99; const hold = () => { d.vx = d.vy = d.vz = 0; d.state = 'idle'; d.groundedT = 0; d.y = World.groundAt(d.x, d.z, d.y + 3) + 2; d.yaw = 0.6; };
  hold(); const C = new V3(d.x, d.y + 0.3, d.z), from = new V3(d.x + 0.5, d.y + 0.6, d.z + 0.5); d.glow = 0; hold(); await shotAt('close_rest', from, C); d.glow = 1; d.think = () => { d.glow = 1; }; hold(); await shotAt('close_tell', from, C); } }
await shotAt('noor', new V3(noor.x + 2.2, noor.y + 1.6, noor.z + 2.2), new V3(noor.x, noor.y + 1.1, noor.z));
// the frame's cost: eight drones and Noor, 3 s drawn
{ for (const d of all()) { d.think = (dt) => Drones.think(d, dt); } while (all().length < 8) Drones.spawn(P.x + 3, P.z + 8); const gl = R.renderer.getContext(); let t0 = performance.now(); for (let i = 0; i < 180; i++) { watch(); __run(1 / 60); Game.draw(1 / 60); } gl.finish(); info.ms8 = +((performance.now() - t0) / 180).toFixed(2); info.n = all().length;
  for (const d of all()) { d.alive = false; } Enemies.list = Enemies.list.filter((e) => e.alive); t0 = performance.now(); for (let i = 0; i < 180; i++) { __run(1 / 60); Game.draw(1 / 60); } gl.finish(); info.ms0 = +((performance.now() - t0) / 180).toFixed(2); }
info.verts = new DroneFigure(BUILD.caster, {}).verts;
PG.invulnerable = false;
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
