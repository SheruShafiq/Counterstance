// A fingerprint of how the heroes play (CS-179): a fixed script for Vee (the string, a launcher, the wheel, the charged draw-cut,
// level 3, parries) and for Clyde (shots, gun-fu, a breaker, a reload, a Counter), every frame's body (position, facing, state,
// a few pose channels) and every enemy's health folded into one hash per segment. A refactor that changes nothing must give the
// same hashes, run for run. (Each run opens a fresh page, so the random sequence is the same.)
// Since 2026-10-15 (CS-238 step 1) also a second hash per segment, `poses`: every pose channel and every joint the solver wrote, every
// frame, at full precision (the doubles' bytes), so a change that moves the body by a hair shows even where `segments` (7 channels to 4
// places) stays the same; and the procedural motion (the gaits, the sprint, the jump, the slide: Clyde's and Vee's locomotion), which
// the clips' golden (dev/tools/pose-golden.mjs) can't see.
//   node dev/tools/run.mjs dev/scenarios/fingerprint.js            → { segments: { name: hash }, poses: { name: hash }, ... }
const P = Player, out = {}, trace = {};
// --arg cast=1: the cast's people and their tools on the enemies (CS-191): only meshes, so every hash must match the mannequins'
if (ARGS.cast) Variant.set('cast', 'B');
// his guns made before anything's measured (making 3D objects draws random numbers for their ids)
Gun.build(P.fig);
// Breaks used to drift run to run, so this switched them off (--arg brk=0 still does). The comment above swallowed this line
// until 2026-10-05, so it never ran; the drift itself is gone since the simulation got its own random stream (CS-170).
if (ARGS.brk === 0) Settings.set('breakables', false);
let h = 0x811c9dc5, rows = 0; const mix = (v) => { const s = typeof v === 'number' ? v.toFixed(4) : String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
let ph = 0x811c9dc5; const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
const mixF = (v) => { f64[0] = v; ph ^= u32[0]; ph = Math.imul(ph, 16777619) >>> 0; ph ^= u32[1]; ph = Math.imul(ph, 16777619) >>> 0; };
const JN = Object.keys(P.J), poseFrame = () => { const p = P.anim.pose; for (const c of CHANNELS) mixF(p[c] || 0); for (const k of JN) { const j = P.J[k]; mixF(j.x); mixF(j.y); mixF(j.z); } mixF(P.x); mixF(P.y); mixF(P.z); mixF(P.yaw); };
const poses = {};
const clipName = (c) => { if (!c) return '-'; for (const k in A) if (A[k] === c) return k; return '?'; };
const hs = []; const dump = []; const frame = () => { if (ARGS.hs) hs.push(h); if (ARGS.dbg || ARGS.dumpAll) dump.push([P.x, P.y, P.z, P.yaw, P.state, P.hp, Combat.debt, clipName(P.anim.clip), P.anim.clipT || 0, clipName(P.anim.overlay), P.anim.ovW || 0, Time.hitstop, Time.real, P.time, ...['hy', 'lean', 'rR', 'aR', 'bP', 'bY', 'rL'].map((k) => P.anim.pose[k] || 0), ...Enemies.list.map((e) => [e.hp, e.x, e.z, e.state].join('/'))].map((v) => typeof v === 'number' ? +v.toFixed(4) : v).join(' ')); rows++; poseFrame(); mix(P.x); mix(P.y); mix(P.z); mix(P.yaw); mix(P.state); mix(P.hp); mix(Combat.debt); const p = P.anim.pose; for (const k of ['hy', 'lean', 'rR', 'aR', 'bP', 'bY', 'rL']) mix(p[k] || 0); for (const e of Enemies.list) { mix(e.hp); mix(e.x); mix(e.z); mix(e.state); } };
// --arg rseed=1: Math.random (the dice of what is only seen: crand) reseeded at each segment's start (reset), the simulation's own stream left alone, and
// three.js's object ids (generateUUID, which draws on it whenever a mesh is made) given a stream of their own, so a change that only makes more or
// fewer 3D objects can be compared: the cast's people and their tools against the mannequins (slow: a stack per draw; a test option only)
const mulberry = (k) => { let a = (k * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const uuidRand = mulberry(99991);
const rseed = (k) => { const r = mulberry(k); Math.random = () => (new Error().stack.includes('generateUUID') ? uuidRand() : r()); };
const seg = (name, fn) => { if (ARGS.dbg && name !== ARGS.dbg) return; h = ph = 0x811c9dc5; rows = 0; fn(); out[name] = h.toString(16) + ' (' + rows + ' frames)'; poses[name] = ph.toString(16); trace[name] = { state: P.state, hp: Math.round(P.hp), x: +P.x.toFixed(2), z: +P.z.toFixed(2), foes: Enemies.list.filter((e) => e.alive).map((e) => Math.round(e.hp)) }; };
const run = (sec, each) => __run(sec, (i) => { if (each) each(i); frame(); });
const mouse = (i, on) => { hold('Mouse' + i, on); Input.mouse.b[i] = on; };
const reset = (hero) => {
  if (window.__reseed) __reseed(3); // the playground is built from the random sequence too (props, decor): the same one every time
  Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  Player.setHero(hero, true);
  place(-95, 7, 0); P.hp = P.maxHp; Combat.debt = 0;
  // what the title screen and earlier segments leave behind (the hero's clock runs on the title, before the harness): put back,
  // like the checks' scrub(), so each segment starts the same
  Object.assign(P, { time: 0, lastParryAt: -9, prevParryAt: -9, caught: false, backstep: false, runPhase: 0, rimT: undefined, hitTick: undefined, parryVar: 0, parrySide: 0, idleT: 0, chiburiAt: 0, lastDashAt: -9, wheelUsed: false, airCuts: 0, pendingCuts: [] });
  Object.assign(Cam, { roll: 0, rollV: 0, rollBias: 0, idleT: 0 }); Time.real = 0;
  if (window.__reseed) __reseed(7); // the same random sequence from here, whatever ran before
  if (ARGS.rseed) rseed(7); // (after __reseed, which sets a Math.random of its own)
  __run(0.2);
};
const foe = (type, dx, dz, hp = 400, attack = false) => { const e = Enemies.spawn(type, P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; if (!attack) e.cooldown = 99; return e; };

// a warm-up nobody records: the first fight in a page makes things for the first time (pools, materials, the sound's caches), and
// how much of that lands inside a recorded segment varied run to run (CS-170)
{ reset('vee'); foe('ronin', 0, -2.5); run(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); run(0.22); } run(0.6); reset('clyde'); foe('ronin', 0, -8); run(0.2); for (let i = 0; i < 4; i++) { tap('Mouse0'); run(0.2); } Combat.debt = 18; hold('KeyE', true); run(0.8); hold('KeyE', false); run(1); }
// ── Vee ──
seg('vee string', () => { reset('vee'); foe('ronin', 0, -2.5); run(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); run(0.22); } run(0.6); });
seg('vee launcher+follow', () => { reset('vee'); foe('ronin', 0, -2.5); run(0.2); tap('Mouse0'); run(0.15); mouse(0, true); run(0.45); mouse(0, false); run(0.2); tap('Mouse0'); run(1.2); });
seg('vee charge', () => { reset('vee'); foe('ronin', 0, -6); foe('ronin', 1.5, -7); run(0.2); mouse(0, true); run(1.4); mouse(0, false); run(1.5); });
seg('vee level3', () => { reset('vee'); const e = foe('ronin', 0, -5, 900); foe('ronin', 2, -6, 900); run(0.2); P.hardLock = P.target = e; mouse(0, true); run(1.8); mouse(0, false); run(3); });
seg('vee wheel', () => { reset('vee'); foe('caster', 0, -6); run(0.3); tap('Mouse0'); run(1.6); });
seg('vee parry', () => { reset('vee'); const e = foe('ronin', 0, -2.2, 400, true); e.cooldown = 0; run(3, (i) => { if (i % 7 === 0) tap('Mouse2'); }); });
seg('vee counter', () => { reset('vee'); foe('ronin', 0, -5); foe('brute', 2, -7); run(0.2); Combat.debt = 10; hold('KeyE', true); run(0.8); hold('KeyE', false); run(3); });
// ── Clyde ──
seg('clyde shots', () => { reset('clyde'); foe('ronin', 0, -8); foe('ronin', 2, -10); run(0.2); for (let i = 0; i < 8; i++) { tap('Mouse0'); run(0.2); } });
seg('clyde gunfu', () => { reset('clyde'); foe('ronin', 0, -1.6); run(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); run(0.25); } });
seg('clyde breaker+reload', () => { reset('clyde'); foe('ronin', 0, -8); run(0.2); mouse(0, true); run(0.6); mouse(0, false); run(0.3); P.gun.ammo = 0; tap('Mouse0'); run(0.6); tap('KeyR'); run(1.2); });
seg('clyde form', () => { reset('clyde'); foe('ronin', 0, -8); foe('brute', 2, -9); run(0.2); Combat.debt = 18; hold('KeyE', true); run(0.8); hold('KeyE', false); run(0.3); mouse(0, true); run(1.5); mouse(0, false); run(0.3); });
seg('clyde parry', () => { reset('clyde'); const e = foe('ronin', 0, -2.2, 400, true); e.cooldown = 0; run(3, (i) => { if (i % 7 === 0) tap('Mouse2'); }); });
// ── the locomotion, both heroes (2026-10-15): the gaits and the moves between them, nothing to fight (a pose golden for the procedural motion)
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC'], let_go = () => { for (const k of KEYS) hold(k, false); P.walkToggle = false; };
const go = (hero) => { reset(hero); let_go(); Cam.yaw = Math.PI; Cam.pitch = 0.1; P.vx = P.vz = P.vy = 0; };
for (const hero of ['vee', 'clyde']) {
  seg(hero + ' idle', () => { go(hero); run(2); });
  seg(hero + ' walk', () => { go(hero); P.walkToggle = true; hold('KeyW', true); run(1.6); let_go(); run(0.6); });
  seg(hero + ' run, stop', () => { go(hero); hold('KeyW', true); run(1.6); hold('KeyW', false); run(0.8); });
  seg(hero + ' dash, sprint', () => { go(hero); hold('KeyW', true); hold('ShiftLeft', true); run(2.2); let_go(); run(0.8); });
  seg(hero + ' strafe, back', () => { go(hero); hold('KeyD', true); run(1); hold('KeyD', false); hold('KeyS', true); run(1); let_go(); run(0.5); });
  seg(hero + ' turn back', () => { go(hero); hold('KeyW', true); run(1.2); hold('KeyW', false); hold('KeyS', true); run(0.8); let_go(); run(0.5); });
  seg(hero + ' turn on the spot', () => { go(hero); run(0.6); run(1.4, () => { Cam.yaw += 1.6 / 60; }); run(0.8); });
  seg(hero + ' jump', () => { go(hero); hold('KeyW', true); run(1); hold('Space', true); run(1 / 60); hold('Space', false); run(1.8); let_go(); run(0.4); });
  seg(hero + ' slide', () => { go(hero); hold('KeyW', true); run(1.2); tap('KeyC'); run(0.9); let_go(); run(0.6); });
}
reset('vee');
return { segments: out, poses, end: trace, errs: __errs.slice(0, 3), dump: ARGS.dbg || ARGS.dumpAll ? dump : undefined, hs: ARGS.hs ? hs : undefined, enemyPos: ARGS.hs ? Enemies.list.map((e) => [e.x, e.z]) : undefined };
