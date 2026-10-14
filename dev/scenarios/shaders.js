// Which shaders compile in the middle of play, and what each costs (CS-139, the shader burn; was CS-148: "the first Counter of a session
// compiles 2-7 shaders mid-play"). Plays a tour of everything (both heroes' moves, every Counter form, every enemy type, the town),
// and after each frame lists the programs three.js made that frame (renderer.info.programs grows), with the frame's time.
//   node dev/tools/run.mjs dev/scenarios/shaders.js            (the real GPU: compile times are the GPU driver's)
//   --arg burned=1    after Gfx.burn(), the launch burn (what it leaves to compile mid-play)
const P = Player, R0 = R.renderer, seen = new Set(), log = [], g = R0.getContext();
const progs = () => R0.info.programs || [];
for (const p of progs()) seen.add(p);
let where = 'boot', frameN = 0;
const after = () => { frameN++; const fresh = progs().filter((p) => !seen.has(p)); if (!fresh.length) return; for (const p of fresh) seen.add(p);
  log.push({ at: where, frame: frameN, n: fresh.length, names: [...new Set(fresh.map((p) => p.name))].join(', ') }); };
const step = (sec, each) => __run(sec, (i) => { if (each) each(i); after(); });
const foe = (type, dx, dz, hp = 900) => { const e = Enemies.spawn(type, P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = hp; return e; };
const mouse = (i, on) => { hold('Mouse' + i, on); Input.mouse.b[i] = on; };
const reset = (hero) => { Game.startPlayground(9); step(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Player.setHero(hero, true); place(-95, 7, 0); P.hp = P.maxHp; Combat.debt = 0; step(0.2); };
const at = (name, fn) => { where = name; const t0 = performance.now(), n0 = log.length; fn(); g.finish(); const ms = performance.now() - t0; for (let i = n0; i < log.length; i++) log[i].sceneMs = Math.round(ms); };
if (ARGS.burned && typeof Gfx !== 'undefined' && Gfx.burn) { const t0 = performance.now(), st = window.setTimeout; window.setTimeout = __realTimeout; try { await Gfx.burn(); } finally { window.setTimeout = st; } // (compileAsync polls with setTimeout: the browser's, not the harness's game clock)
   log.push({ at: 'burn', ms: Math.round(performance.now() - t0), programs: progs().length }); for (const p of progs()) seen.add(p); }
const t0 = performance.now(), before = progs().length;
at('playground (vee)', () => reset('vee'));
at('enemies, every type', () => { let dx = -6; for (const type of Object.keys(ETYPES)) { foe(type, dx, -10); dx += 2; } step(1.5); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; });
at('vee string', () => { foe('ronin', 0, -2.5); step(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); step(0.22); } step(0.6); });
at('vee parry', () => { reset('vee'); const e = foe('ronin', 0, -2.2, 400); e.cooldown = 0; step(2.5, (i) => { if (i % 7 === 0) tap('Mouse2'); }); });
at('vee charge, level 3', () => { reset('vee'); const e = foe('ronin', 0, -5); foe('ronin', 2, -6); step(0.2); P.hardLock = P.target = e; mouse(0, true); step(1.8); mouse(0, false); step(3); P.hardLock = null; });
at('vee wheel', () => { reset('vee'); foe('caster', 0, -6); step(0.3); tap('Mouse0'); step(1.6); });
for (const form of ['release', 'kagura', 'thunder', 'star']) at(`counter: ${form} (vee)`, () => { reset('vee'); foe('ronin', 0, -5); foe('brute', 2, -7); step(0.2); Combat.debt = COUNTER_FORMS[form].debt + 1; hold('KeyE', true); step(0.8); hold('KeyE', false); step(4, (i) => { if (i % 8 === 0) tap('Mouse0'); }); });
at('clyde shots, gun-fu', () => { reset('clyde'); foe('ronin', 0, -8); step(0.2); for (let i = 0; i < 6; i++) { tap('Mouse0'); step(0.2); } foe('ronin', 0, -1.6); for (let i = 0; i < 6; i++) { tap('Mouse0'); step(0.25); } });
at('clyde breaker, reload', () => { reset('clyde'); foe('ronin', 0, -8); step(0.2); mouse(0, true); step(0.6); mouse(0, false); step(0.3); P.gun.ammo = 0; tap('Mouse0'); step(0.6); tap('KeyR'); step(1.2); });
for (const form of ['release', 'kagura', 'thunder', 'star']) at(`counter: ${form} (clyde)`, () => { reset('clyde'); foe('ronin', 0, -8); foe('brute', 2, -9); step(0.2); Combat.debt = COUNTER_FORMS[form].debt + 1; hold('KeyE', true); step(0.8); hold('KeyE', false); step(0.3); mouse(0, true); step(1.5); mouse(0, false); step(2.5); });
at('clyde parry', () => { reset('clyde'); const e = foe('ronin', 0, -2.2, 400); e.cooldown = 0; step(2.5, (i) => { if (i % 7 === 0) tap('Mouse2'); }); });
if (typeof Campaign !== 'undefined') { at('town: approach', () => { Campaign.start(null, 'approach'); step(1.5); }); at('town: club', () => { Campaign.start(null, 'club'); step(1.5); }); }
return { programsAtStart: before, programsNow: progs().length, compiledInPlay: log.reduce((s, l) => s + (l.n || 0), 0), totalMs: Math.round(performance.now() - t0), log };
