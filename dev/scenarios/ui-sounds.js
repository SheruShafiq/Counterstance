// The implant's sounds fire once per event (CS-202, 2026-10-10; js/uisound.js): a fight's events played through, every play logged with
// its time; a Counter ready, a streak lost, a heal while broken, a death, the reboot, a partner down for 3 s, a menu move.
//   node dev/tools/run.mjs dev/scenarios/ui-sounds.js
const P = Player, log = [], keep = UISound.play.bind(UISound); let errs = 0;
UISound.play = (name, o) => { const before = UISound.last[name]; keep(name, o); if (UISound.last[name] !== before) log.push([name, +Time.real.toFixed(2)]); };
Sound.init(); Settings.v.hudStyle = 3; __reseed(3); Game.start(1); __run(0.6); P.setHero('vee', true);
for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0;
__run(0.5); Combat.debt = 0; __run(0.2); Combat.debt = Tune.get('costRelease'); __run(0.5);
Combat.streak = 6; __run(0.2); Combat.breakStreak(); __run(0.5);
P.hp = 20; __run(0.5); P.hp = 70; __run(0.8);
const keepC = Net.connected; Net.connected = true; Partner.net = { hp: 0, mhp: 100, w: 0, gs: 'play', m: Game.mode, st: 'dead' }; Partner.x = P.x + 3; Partner.z = P.z; __run(3); Partner.net = null; Net.connected = keepC; __run(0.5);
P.hp = 0; Game.onPlayerDeath(); __run(2.6); Menu.cur = 'dead'; UIShell.key('dead', 'ArrowDown'); UIShell.key('dead', 'ArrowDown');
Game.start(1); __run(1.2);
const per = {}; for (const [n] of log) per[n] = (per[n] || 0) + 1;
return { started: Sound.started, plays: log, per, takes: [...UISound.takes.keys()], errs: __errs.slice(0, 5) };
