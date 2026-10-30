// The roof's music, played (Day 3 00:17, js/roof.js; HQ, 2026-10-29: "A played sheet first ... what plays at each beat"): the beats of
// dev/scenarios/roof-scene.js brought on by the same calls (the hang: Rooftop.giveWay; the haul: the stand-in's catch or the 8 s climb; the
// clip: Rooftop.clip; Noor: her hp), solo as Clyde (the oath's beat is his; Vee's side is heard in dev/roof-music-coop.mjs, two machines), with js/fightmusic.js in its test mode (the
// decisions on the game's clock, no sound) sampled every 0.25 s; the beats' own moments as marks, for dev/music/cue-sheet.py.
//   node dev/tools/run.mjs dev/scenarios/roof-music.js     → its result: { ok, fails, marks, samples, log }
await import('/dev/drive.js');
const hero = 'clyde', FM = FightMusic, samples = [], marks = [], f = () => Rooftop.scene && Rooftop.scene.f;
Settings.set('hero', hero); Player.setHero(hero, true); FM.test(true);
let acc = 0; const near = () => Enemies.list.filter((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 30).length;
const each = () => { Player.hp = Math.max(Player.hp, Player.maxHp * 0.5); acc += 1 / 60; if (acc < 0.25) return; acc = 0;
  samples.push({ t: +FM.now.toFixed(2), place: Campaign.place, stage: Campaign.stage, club: null, near: near(), playing: FM.playing, level: FM.playing ? FM.level : 0, phase: FM.phase }); };
const run = (s) => __run(s, each), mark = (what) => marks.push({ t: +FM.now.toFixed(2), what });
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60, each); return fn(); };
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 }); __run(0.3, each); mark('00:17, the roof: Vee thrown');
run(2.5); mark('the exchange (the fight on)'); run(8);
// (a) the floor gives way under Clyde
const C = Rooftop.clyde(); C.x = 4; C.z = 0.6; C.y = 8; run(0.1); Rooftop.giveWay(Rooftop.scene); mark('(a) the floor gives way, Clyde hangs');
// (b) the haul: as Vee, her hand; as Clyde, the stand-in's catch (or his own climb after 8 s)
if (hero === 'vee') { run(1.5); Player.x = f().hang.x + 0.4; Player.z = f().hang.z + 1.3; Player.yaw = Math.PI; Cam.yaw = 0; run(0.4); hold('KeyF', true); run(0.6); hold('KeyF', false); }
else until(() => !f().hang, 12);
mark('(b) hauled out'); run(6);
// (c) the clip: a drone's dive lands on Vee; out cold, the oath armed, three of the taken at his back
Rooftop.clip(Rooftop.scene); mark('(c) the clip: Vee out, the oath armed'); run(1.2); const o0 = typeof Oath !== 'undefined' ? Oath.count : 0; run(6);
const o1 = typeof Oath !== 'undefined' ? Oath.count : 0; if (o1 > o0) mark(`the oath parried ${o1 - o0}`);
// the oath's end (FB-1146: Clyde turns to the three, or they're down): Rooftop.oathEnd when the story lane's pass is in, else the music's own cue
if (typeof Rooftop.oathEnd === 'function') Rooftop.oathEnd(Rooftop.scene, true); else FM.roofCue('oathEnd'); mark(typeof Rooftop.oathEnd === 'function' ? "the oath's end (Rooftop.oathEnd)" : "the oath's end (stood in: FightMusic.roofCue)"); run(5);
// (d) Noor down, her drones falling
const N = f().noor; N.hp = 1; N.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'slash' }); mark('(d) Noor down, her drones fall'); run(8);
const L = FM.log.map((e) => ({ k: e.k, at: +e.at.toFixed(2), now: +e.now.toFixed(2), lv: e.level, ...(e.to !== undefined ? { to: e.to } : {}), ...(e.why ? { why: e.why } : {}), ...(e.shot ? { shot: e.shot } : {}) }));
const cue = (k) => L.find((e) => e.k === 'cue' && e.shot === k), fails = [], note = (ok, w) => { if (!ok) fails.push(w); };
for (const k of ['roof-fall', 'roof-haul', 'roof-oath', 'roof-oath-end', 'roof-tapestop', 'roof-down']) note(cue(k), `${k} played`);
note(!L.some((e) => e.k === 'shot' && e.shot === 'end'), 'no chord at Noor\'s fall');
note(!samples.some((s, i) => i > 3 && s.t > (cue('roof-down') || { at: 1e9 }).at + 1 && s.playing), 'nothing plays after the low E');
return { ok: !fails.length, fails, hero, marks, samples, log: L, errs: __errs.slice(0, 5) };
