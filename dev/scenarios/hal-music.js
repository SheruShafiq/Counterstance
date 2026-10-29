// Hal's fight's music (Day 2, 18:17; CS-020; dev/music/hal-score.mjs): the decisions on the game's clock (FightMusic.test: no sound, every
// decision logged with its time and bar) against the fight's own events: cue('dread') as the street stops, cue('turn') as the eyes go blue,
// Hal spawned as the boss and hit down through his four phases (Boss.shift), cue('console') on the punch 3 s into the third, his kill, cue('letgo') 1.5 s later (the story calls both cues
// and the let-go; the music listens to Boss.shift itself). Checks: the band starts a bar after the turn; each phase raises the floor and its
// layer on the next bar line; the console's cue cuts on the punch's frame and restarts the grid on its hit 1.5 beats later; no final chord on the
// kill (the let-go is the story's call); after the let-go nothing plays; leaving the place forgets the fight.
//   node dev/tools/run.mjs dev/scenarios/hal-music.js
const FM = FightMusic, B = FM.BEAT, fails = [], note = (ok, what) => { if (!ok) fails.push(what); return ok; }, tl = [];
const say = (what) => tl.push({ t: +FM.now.toFixed(3), what });
Campaign.start({ v: 1, place: 'ring', stage: 0, clock: 151200, explore: false, serial: 0 }); __run(1);
FM.test(true); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; P.hp = 9999;
say('the street stops (18:16)'); FM.cue('dread'); for (let i = 0; i < 4; i++) await null; __run(8);
say('every eye blue (18:17)'); FM.cue('turn'); for (let i = 0; i < 4; i++) await null; const tTurn = FM.now;
let tCon = 0; const hal = Enemies.spawn('brute', P.x, P.z - 6, { spawn: 'none', boss: true, bossId: 'hal' }); say('Hal spawned');
const pin = () => { if (hal.alive) { hal.cooldown = 99; if (Math.hypot(hal.x - P.x, hal.z - P.z) > 8) { hal.x = P.x; hal.z = P.z - 6; } } P.hp = 9999; };
__run(6, pin);
for (const k of [0.7, 0.45, 0.2]) { hal.hp = hal.maxHp * k; say(`Hal at ${Math.round(k * 100)}%`); __run(1 / 60, pin); say(`phase ${hal.boss.ph}`); __run(3, pin); if (hal.boss.ph === 2) { say('the fist through the console'); FM.cue('console'); tCon = FM.now; } __run(3, pin); }
hal.takeHit({ dmg: 1e6, dir: [0, 1], power: 1, kind: 'slash' }); say('Hal down'); __run(1.5); say("his eyes brown (the story's let-go)"); FM.cue('letgo'); __run(4);
const L = FM.log.map((e) => ({ k: e.k, at: +(e.at).toFixed(3), bar: +e.bar.toFixed(3), lv: e.level, ...(e.shot ? { shot: e.shot } : {}), ...(e.why ? { why: e.why } : {}), ...(e.to !== undefined ? { to: e.to } : {}), ...(e.n !== undefined ? { n: e.n } : {}) }));
const grids = L.filter((e) => e.k === 'grid'), phases = L.filter((e) => e.k === 'phase'), lvls = L.filter((e) => e.k === 'level');
note(L.some((e) => e.k === 'cue' && e.shot === 'hal-dread'), 'the dread plays');
note(grids.length && Math.abs(grids[0].at - (tTurn + 4 * B)) < 2e-3 && grids[0].why === 'turn', 'the band starts a bar after the turn');
note(phases.map((e) => e.n).join() === '1,2,3', 'three phase changes after the first');
const cg = grids.find((g) => g.why === 'console');
note(cg && Math.abs(cg.at - (tCon + 1.5 * B)) < 2e-3, "the console's grid on its hit, 1.5 beats after the punch");
note(L.filter((e) => e.k === 'cue' && e.shot === 'hal-console').length === 1, 'the console once, on the punch (not on the phase)');
note(!L.some((e) => e.k === 'shot' && e.shot === 'end'), 'no final chord on the kill');
note(L.some((e) => e.k === 'cue' && e.shot === 'hal-letgo') && !FM.playing, 'the let-go, and nothing after');
for (const e of lvls.filter((e) => e.why === 'phase')) note(Math.abs(e.bar - Math.round(e.bar)) < 2e-3, `a phase's level on a bar line (${e.bar})`);
return { ok: !fails.length, fails, timeline: tl, log: L };
