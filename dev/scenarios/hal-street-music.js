// Hal's fight's music, played through the story's own beat (Day 2, 18:00-18:17, js/day2.js; the steps of dev/scenarios/day2-beats.js
// --arg beat=street, its shots left out): the groceries, the hook onto the bridge, the street stopping (cue 'dread'), 18:17 (cue 'turn'),
// Hal, the fight to the console (cue 'console') and his fall, his eyes brown (cue 'letgo'). FightMusic.test: the decisions on the game's
// clock, no sound; sampled every 0.25 s with the beat's own phases as the marks, for dev/music/cue-sheet.py (HQ, 2026-10-29: "one sheet:
// the phase and cue timeline of a played fight against the fight's own events").
//   node dev/tools/run.mjs dev/scenarios/hal-street-music.js
await import('/dev/drive.js');
const FM = FightMusic, fails = [], note = (ok, what) => { if (!ok) fails.push(what); return ok; }, samples = [], marks = [];
const f = () => Day2.scene && Day2.scene.f, H = () => f().halE; let acc = 0, ph0 = null, ph1 = null;
const near = () => Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30).length;
const each = () => { const F = f(); if (F && F.ph !== ph0) { ph0 = F.ph; marks.push({ t: +FM.now.toFixed(2), what: `the beat: ${F.ph}` }); }
  const h = F && F.halE; if (h && h.boss && h.boss.ph !== ph1) { ph1 = h.boss.ph; marks.push({ t: +FM.now.toFixed(2), what: `Hal's phase ${ph1}` }); }
  acc += 1 / 60; if (acc < 0.25) return; acc = 0; samples.push({ t: +FM.now.toFixed(2), place: Campaign.place, stage: Campaign.stage, club: null, near: near(), playing: FM.playing, level: FM.playing ? FM.level : 0, phase: FM.phase }); };
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60, each); return fn(); }, run = (s) => __run(s, each), mark = (what) => marks.push({ t: +FM.now.toFixed(2), what });
{ const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; }
FM.test(true); Campaign.start({ v: 1, place: 'ring', stage: 5, clock: DAY2.WAVE, explore: false, serial: 0 }); run(1.5);
hold('KeyW', true); until(() => Player.z < 60, 8); hold('KeyW', false); until(() => f().gave, 16); run(1.2);
Player.x = 0; Player.z = 51; Player.y = 0; Player.vx = Player.vz = 0; run(0.3); for (let p = 0; p >= -0.9; p -= 0.03) { Cam.pitch = p; __run(1 / 60, each); Player.updateAim(); if (Player.aim && Player.aim.ok && Player.aim.y > 7) break; }
hold('KeyX', true); run(0.2); hold('KeyX', false); run(0.3); until(() => Player.onGround && Player.y > 6, 4); hold('KeyA', true); run(1.2); hold('KeyA', false); run(0.2);
Cam.pitch = 0.05; Player.x = 0; Player.z = 31; Player.y = 0; Player.vy = 0; run(0.3); hold('KeyW', true); until(() => f().ph === 'still', 6); hold('KeyW', false); run(3.8);
until(() => f().ph === 'turn', 9); run(0.7); note(!!f().halE, 'Hal spawned after the turn'); until(() => f().plead, 12); run(0.6); until(() => f().ph === 'fight', 6); run(6);
H().hp = H().maxHp * 0.7; mark('Hal hit to 70%'); run(6); H().hp = H().maxHp * 0.45; mark('Hal hit to 45%'); run(1.2); until(() => f().broke, 24); mark('the console broken'); run(6);
H().hp = H().maxHp * 0.2; mark('Hal hit to 20%'); run(6);
const h = H(); h.die({ dir: [1, 0], kind: 'recoil', power: 0.8 }); mark('Hal down'); run(0.8); until(() => f().ph === 'talk', 6); run(3);
const L = FM.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), lv: e.level, ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}), ...(e.shot ? { shot: e.shot } : {}), ...(e.n !== undefined ? { n: e.n } : {}) }));
const cue = (s) => L.find((e) => e.k === 'cue' && e.shot === s);
for (const s of ['hal-dread', 'hal-turn', 'hal-console', 'hal-letgo']) note(cue(s), `${s} played`);
note(cue('hal-dread') && cue('hal-turn') && cue('hal-turn').at > cue('hal-dread').at, 'the dread before the turn');
note(!L.some((e) => e.k === 'shot' && e.shot === 'end'), 'no final chord on the kill');
note(!samples.some((s) => s.playing && s.t < (cue('hal-turn') || { at: 1e9 }).at - 0.01), 'no fight score before the turn');
return { ok: !fails.length, fails, marks, samples, log: L, errs: __errs.slice(0, 5) };
