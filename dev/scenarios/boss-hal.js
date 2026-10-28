// The phase boss (js/boss.js; HQ, 2026-10-28, FB-1076), on Hal's definition (the brute's kit) in the Dojo: the phases entered by health,
// the moves each phase picks and the tell before each; the charge (at the hero, and into a wall); the grab landed (held, hurt, broken out
// of by presses) and the grab parried (no hold, the boss staggered); the arcade's brute boss on its row with its own pick. With frames:
// the play camera on each phase's tell and 0.7 m on the grab.
//   node dev/tools/run.mjs dev/scenarios/boss-hal.js → dev/shots/boss_hal.png
await import('/dev/drive.js');
const P = Player, out = { errs: [] };
const fresh = () => { __reseed(11); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Dojo.clear && Dojo.clear(); P.setHero('vee', true); place(-95, 7, 0); P.yaw = 0; __run(0.3); PG.invulnerable = false; P.hp = P.maxHp; };
const hal = (dz = 3) => { const e = Enemies.spawn('brute', P.x, P.z + dz, { spawn: 'none', boss: true, bossId: 'hal' }); e.yaw = Math.PI; return e; };
const play = (label, e) => { Game.draw(0); __cell(label, e.x, e.y + 1.4, e.z, 720); };
const close = (label, at, from) => { const c = R.camera; c.position.set(at.x + from[0], at.y + from[1], at.z + from[2]); c.lookAt(at.x, at.y, at.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, at.x, at.y, at.z, 520); };
// the phases: its moves sampled in each, the tell's sound before each
try {
  fresh(); const e = hal(); const said = []; const say = Sound.say; Sound.say = (n, o) => { if (/^boss_/.test(n)) said.push(n + (o && o.k !== undefined ? ':' + o.k : '')); return say.call(Sound, n, o); };
  out.hp = Math.round(e.maxHp); out.phases = [];
  for (const share of [1, 0.74, 0.49, 0.24]) {
    said.length = 0; e.hp = e.maxHp * share; __run(1.2); const B = e.boss, picks = {}; const phaseSound = said.includes('boss_phase'); said.length = 0;
    for (let i = 0; i < 12; i++) { e.cancelAttack(); e.state = 'idle'; e.cooldown = 0; place(-95, 7, 0); e.x = P.x; e.z = P.z + 2.4; Boss.pick(e, 2.4); const k = e.atk && e.atk.custom ? (e.atk.dir !== undefined ? 'charge' : 'grab') : (Object.keys(MELEE).find((m) => e.atk && MELEE[m] === e.atk.def) || '?'); picks[k] = (picks[k] || 0) + 1; if (i === 0) { __run(0.25); play(`phase ${B.ph + 1} · ${k} · the tell`, e); close(`phase ${B.ph + 1} · ${k} · the side`, new THREE.Vector3((e.x + P.x) / 2, 1.2, (e.z + P.z) / 2), [4.2, 0.9, 0.3]); } }
    out.phases.push({ share, phase: B.ph + 1, speed: +e.cfg.speed.toFixed(2), cool: Boss.cool(e), picks, tells: said.filter((s) => s.startsWith('boss_servo')).length, phaseSound });
    e.cancelAttack(); e.state = 'idle';
  }
  Sound.say = say;
} catch (x) { out.errs.push('phases: ' + (x.stack || x)); }
// the charge, at the hero from 9 m
try {
  fresh(); const e = hal(9); e.boss.ph = 1; Boss.speed(e); const hp0 = P.hp; Boss.charge(e); let went = false; for (let i = 0; i < 120; i++) { __run(1 / 60); if (e.atk && e.atk.dir) went = true; if (i === 50) play('the charge', e); }
  out.charge = { went, hurt: Math.round(hp0 - P.hp) };
} catch (x) { out.errs.push('charge: ' + (x.stack || x)); }
// the grab landed: held, hurt, broken out of by pressing; then one left to run its full hold
try {
  fresh(); const e = hal(1.6); e.boss.ph = 2; Boss.speed(e); const hp0 = P.hp; Boss.grab(e); let held = false, t = 0;
  for (let i = 0; i < 200; i++) { __run(1 / 60); if (Boss.held) { held = true; t += 1 / 60; if (i % 6 === 0) tap('Mouse0'); } if (held && !Boss.held) break; if (held && t > 0.25 && t < 0.27) { play('the grab · held', e); close('the grab · the side', new THREE.Vector3((e.x + P.x) / 2, P.y + 1, (e.z + P.z) / 2), [3.4, 0.4, 0.2]); close('the grab · 0.7 m', new THREE.Vector3(P.x, P.y + 1.1, P.z), [0.7, 0.1, -0.1]); } }
  out.grabBroken = { held, heldFor: +t.toFixed(2), hurt: Math.round(hp0 - P.hp), free: !Boss.held && P.state !== 'hurt' };
  fresh(); const e2 = hal(1.6); e2.boss.ph = 2; Boss.speed(e2); Boss.grab(e2); let t2 = 0; for (let i = 0; i < 200; i++) { __run(1 / 60); if (Boss.held) t2 += 1 / 60; else if (t2 > 0) break; }
  out.grabFull = { heldFor: +t2.toFixed(2) };
} catch (x) { out.errs.push('grab: ' + (x.stack || x)); }
// the grab parried: the one parry on the glint's beat
try {
  fresh(); const e = hal(1.6); e.boss.ph = 2; Boss.speed(e); Boss.grab(e); let parried = false, heldEver = false, stag = false;
  for (let i = 0; i < 120; i++) { if (e.atk && !e.atk.done && e.atk.t >= BOSS_MOVE.grab.wind - 0.05 && !parried) { P.tryParry(); parried = true; } __run(1 / 60); if (Boss.held) heldEver = true; if (e.state === 'stagger' || e.state === 'broken') stag = true; }
  out.grabParried = { held: heldEver, staggered: stag, parries: Combat.stats.parries };
} catch (x) { out.errs.push('parry: ' + (x.stack || x)); }
// the arcade's brute boss: on its row, its own pick (no tell, no phases past the first)
try { fresh(); const e = Enemies.spawn('brute', P.x, P.z + 3, { spawn: 'none', boss: true, bossId: 'arcadeBrute', elite: true }); out.arcadeBrute = { attached: !!e.boss, phases: e.boss.def.phases.length, picks: Boss.pick(e, 2) }; } catch (x) { out.errs.push('arcade: ' + (x.stack || x)); }
// the arcade's brute boss, unchanged: the same seeded fight with its row and without, every half second (its place, its health, its state, the hero's)
try {
  const run = (id) => { fresh(); P.hp = P.maxHp = 1e6; const e = Enemies.spawn('brute', P.x, P.z + 6, { spawn: 'none', boss: true, bossId: id, elite: true, hpMult: 4 }); __reseed(23); const log = [];
    for (let i = 0; i < 40; i++) { __run(0.5); log.push([e.x, e.z, e.hp, e.state, P.hp].map((v) => typeof v === 'number' ? v.toFixed(3) : v).join(',')); } e.alive = false; return log.join(';'); };
  const a = run('arcadeBrute'), b = run(undefined); out.arcadeSame = a === b; out.arcadeSteps = a.split(';').length; if (!out.arcadeSame) out.arcadeFirstDiff = a.split(';').findIndex((x, i) => x !== b.split(';')[i]);
} catch (x) { out.errs.push('same: ' + (x.stack || x)); }
// --arg time=1: the frame's cost at this size, a phase-4 Hal fighting against a plain brute (in turns, gl.finish), the hero untouchable
if (ARGS.time) { const gl = R.renderer.getContext(), ms = { hal: [], brute: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
  for (let r = 0; r < 6; r++) for (const k of ['hal', 'brute']) { fresh(); PG.invulnerable = true; const e = k === 'hal' ? hal(3) : Enemies.spawn('brute', P.x, P.z + 3, { spawn: 'none' }); if (k === 'hal') { e.hp = e.maxHp * 0.2; __run(1.2); } __run(0.5); const t0 = performance.now(); __run(0.33, () => Game.draw(1 / 60)); gl.finish(); ms[k].push((performance.now() - t0) / 20); }
  PG.invulnerable = false; out.time = { hal: med(ms.hal), brute: med(ms.brute), all: ms, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height }; }
await __sheet('boss_hal', 4);
out.harness = __errs.slice(0, 3);
return out;
