// The playthrough's re-run (2026-10-29, on fbc8557f): the club tutorial's parry lesson stood ~85 s with no parry, solo and in co-op.
// As Vee, the club up to the separation (as playthrough-floor.js does), then 30 s of the fair reader's fight, logging the lesson's
// enemy: where it is, its state, whether a blow of its reaches the player, and the player's parries.
//   node dev/tools/run.mjs dev/scenarios/playthrough-lesson.js --size 1280x720
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('hero', 'vee'); Player.setHero('vee', true);
const M = await import('/dev/playthrough.js?p=' + Date.now()); const D = M.driver(async (s) => __run(s), { hero: 'vee', shots: false });
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1);
hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); __run(0.5); hold('KeyF', false);
Club.scene.danceT = 76; until(() => Club.scene.phase === 'wrong', 5); Club.scene.cupT = 99; Club.scene.swung = true;
hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); __run(0.4); hold('KeyF', true); __run(0.5); hold('KeyF', false);
until(() => Campaign.stage === 1, 30); __run(0.8); hold('KeyF', true); hold('KeyW', true); until(() => Club.scene.sp.ph === 'torn', 6); hold('KeyW', false); hold('KeyF', false); __run(2.5);
const log = [], strikes = []; { const s0 = Combat.strike.bind(Combat); Combat.strike = function (...a) { strikes.push(+(window.__pt.t).toFixed(1)); return s0(...a); }; }
const probe = () => ({ t: +(window.__pt.t).toFixed(1), P: [Player.x, Player.y, Player.z].map((v) => +v.toFixed(1)), hp: Math.round(Player.hp), aside: (document.querySelector('.dl-aside') || {}).textContent || '',
  en: Enemies.list.filter((e) => e.alive).map((e) => ({ type: e.type, p: [e.x, e.y, e.z].map((v) => +v.toFixed(1)), st: e.state, ai: e.ai && e.ai.mode, hp: Math.round(e.hp), d: +Math.hypot(e.x - Player.x, e.z - Player.z).toFixed(1), lesson: e.lesson || e.tut || null })) });
const f0 = Game.frame.bind(Game); let k = 0; Game.frame = function (t) { const r = f0(t); if (++k % 30 === 0) log.push(probe()); return r; };
const out = await D.fight('tutorial', 30, () => Club.scene.sp && Club.scene.sp.ph === 'find');
Game.frame = f0;
return { fight: out, strikes: strikes.length, strikeT: strikes.slice(0, 20), log: log.filter((r, i) => i % 2 === 0).slice(0, 40), sp: Club.scene.sp && Object.fromEntries(Object.entries(Club.scene.sp).filter(([k, v]) => typeof v !== 'object')) };
