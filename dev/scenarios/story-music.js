// The music through the campaign's club, played (HQ, 2026-10-29, after the playthrough: "after the montage the campaign's fights have no
// music ... Prove it with a played timeline of the music's state against the campaign's fights"). The club from its door: the dance, the
// turn, 00:17, the separation's tutorials, the floor's fights to the find; then the police wave from its checkpoint to the breakout. Each
// step's enemies are fought for a few seconds (the score's way in) and cut down by the script (its way out); the chain (FB-1110): the
// tutorial's steps and the floor one fight (the bed between), the police wave another, a chord on each one's last kill. Sampled every 0.25 s: the
// place and stage, the enemies within 30 m, the fight score (playing, level, phase) and the ambience's duck (FightMusic.log's 'amb').
// The club's own song (js/clubmusic.js) never runs in the harness (navigator.webdriver): its part is the scene's phase, and it gives way
// the moment the fight score plays after 00:17. FightMusic.test: the decisions on the game's clock, no sound.
//   node dev/tools/run.mjs dev/scenarios/story-music.js     → its result: { fails, samples, log, fights }; dev/music/story-sheet.py draws it
await import('/dev/drive.js');
const FM = FightMusic, fails = [], note = (ok, what) => { if (!ok) fails.push(what); return ok; }, samples = [], marks = [];
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60, each); return fn(); };
let acc = 0; const near = () => Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30).length;
const each = () => { acc += 1 / 60; if (acc < 0.25) return; acc = 0; Player.hp = Math.max(Player.hp, 60);
  samples.push({ t: +FM.now.toFixed(2), place: Campaign.place, stage: Campaign.stage, club: Club.scene ? Club.scene.phase : null, near: near(), playing: FM.playing, level: FM.playing ? FM.level : 0, phase: FM.phase, state: Game.state }); };
const run = (s) => __run(s, each), mark = (what) => marks.push({ t: +FM.now.toFixed(2), what });
const fightSteps = (n, label) => { for (let i = 0; i < n; i++) { if (!until(() => Enemies.list.some((e) => e.alive), 10)) break; mark(`${label} ${i + 1}: enemies in`); run(5);
  for (const e of Enemies.list) if (e.alive) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); mark(`${label} ${i + 1}: cut down`); run(4); } };
FM.test(true); Settings.set('hero', 'vee'); Player.setHero('vee', true);
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); run(1); mark('the club: the dance');
hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); run(0.5); hold('KeyF', false); run(3);
Club.scene.danceT = 19; until(() => Club.scene.phase === 'wrong', 5); mark('something is wrong'); Club.scene.cupT = 99; Club.scene.swung = true; run(3);
hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); run(0.4); hold('KeyF', true); run(0.5); hold('KeyF', false);
until(() => Club.scene.mid, 15); mark('00:17'); until(() => Campaign.stage === 1, 30); mark('the lights back: the separation'); run(0.8);
hold('KeyF', true); run(0.6); hold('KeyW', true); until(() => Club.scene.sp && Club.scene.sp.ph === 'torn', 8); hold('KeyW', false); hold('KeyF', false); mark('torn apart'); run(1);
const fm0 = FM.log.length; fightSteps(3, 'the tutorial');
note(FM.log.slice(fm0).some((e) => e.k === 'level' && e.why === 'in'), 'the score comes in for the tutorials');
const reun = FM.log.length; fightSteps(4, 'the floor');
mark('to the police wave (its checkpoint)'); Campaign.start({ v: 1, place: 'club', stage: 3, clock: 87600, explore: false, serial: 0, got: ['flameDance'] }); Player.x = 0; Player.z = 8; run(1.2);
const pol = FM.log.length; for (let g = 0; g < 12 && Campaign.stage === 3; g++) { fightSteps(1, 'the police'); }
mark(`the breakout (stage ${Campaign.stage})`); run(6);
const L = FM.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), lv: e.level, ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}), ...(e.shot ? { shot: e.shot } : {}) }));
note(L.filter((e) => e.k === 'amb' && e.to < 1).length >= 2 && L.filter((e) => e.k === 'amb' && e.to === 1).length >= 2, 'the ambience ducked and back at each fight');
note(!samples.some((s) => s.place === 'club' && s.stage === 0 && s.playing), 'no fight score before 00:17 (the club\'s own song)');
note(samples.filter((s) => s.playing).length > 20, 'the score plays in the club\'s fights');
const after = samples.filter((s) => s.near === 0 && !s.playing).length; note(after > 10, 'gone between fights (the ambience)');
// the chain (FB-1110): a chord only on a chain's last kill (the floor's, the police wave's), the bed held between the steps
const chords = L.filter((e) => e.k === 'shot' && e.shot === 'end'), floorEnd = marks.find((m) => m.what === 'the floor 1: cut down');
note(chords.length === 2, `two chords, the floor's and the police wave's (${chords.length})`);
note(floorEnd && chords[0] && Math.abs(chords[0].at - floorEnd.t) < 0.1, "the first chord on the floor's last kill");
note(L.filter((e) => e.k === 'level' && e.why === 'chain').length >= 3, 'the bed held between the waves');
const tutorialEnds = L.filter((e) => e.k === 'end' && floorEnd && e.at < floorEnd.t); note(!tutorialEnds.length, 'the music never leaves between the tutorial steps');
return { ok: !fails.length, fails, marks, samples, log: L };
