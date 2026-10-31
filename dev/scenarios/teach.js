// Taught by doing and the moves list (CS-202, teach.js): each prompt staged where it can be done (Vee at a ronin winding up, an opened one,
// Weight enough, hurt with Weight, Clyde empty, a run out of a fight), its chip grabbed (the world and the HUD), a use counted and the third
// one retiring it; then the list, in the story only what's given, then "More comes", left open for the page screenshot.
//   node dev/tools/run.mjs dev/scenarios/teach.js --screenshot teach_moves      → dev/shots/teach.png, dev/shots/teach_moves.png
const W = 480, H = 270, out = {}, cells = [];
const grab = (t) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(document.getElementById('gl'), 0, 0, W, H); g.drawImage(document.getElementById('hud'), 0, 0, W, H); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, W, 20); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(t, 6, 14); cells.push(c); };
const clear = () => { for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; };
const fresh = () => { Teach._n = {}; Teach._lt = {}; store.set('taught_v1', {}); store.set('taught_t1', {}); Teach.cur = null; Teach.k = 0; Teach.rest = {}; };
const stage = (hero, d = 2.4) => { clear(); place(-95, 7, Math.PI); Player.setHero(hero, true); Player.hp = Player.maxHp; Combat.debt = 0; __run(0.3); return d ? Enemies.spawn('ronin', Player.x, Player.z - d, { spawn: 'none' }) : null; };
const until = (f, s = 4) => { for (let i = 0; i < s * 60 && !f(); i++) __run(1 / 60); return f(); };
const now = () => Teach.cur && Teach.cur.id;
Game.startPlayground(9); __run(0.6); Settings.set('hints', true); fresh();

// 0. an enemy in reach, never attacked: ATTACK
{ const e = stage('vee', 3); e.cooldown = 99; __run(0.3); out.attack = now(); grab(`0 in reach: ${Teach.word}`); }
// 1. a wind-up on you: PARRY, at the enemy; parried three times, retired
{ const e = stage('vee'); e.cooldown = 0; const seen = until(() => now() === 'parry', 6); __run(9 / 60); grab(`1 wind-up: ${Teach.word}`); out.parry = { seen, word: Teach.word };
  let n = 0; for (let k = 0; k < 6 && (Teach.n.parry || 0) < 3; k++) { if (!until(() => e.state === 'attack' && e.atk && !e.atk.played, 6)) break; const h = e.atk.def.hits[0]; until(() => e.atk && e.atk.t >= h.t - 0.08, 2); Player.tryParry ? Player.tryParry() : Input.press('parry'); __run(0.6); e.hp = e.maxHp; n++; }
  out.parry.uses = Teach.n.parry || 0; e.cooldown = 0; const again = until(() => now() === 'parry', 3); out.parry.afterThree = again; }
// 2. an opened enemy in reach: FINISH
{ const e = stage('vee', 2); e.cooldown = 99; e.state = 'broken'; e.stateT = 0; __run(0.2); out.finish = now(); grab(`2 opened: ${Teach.word}`); }
// 3. Weight enough in a fight: COUNTER; 4. hurt with Weight: HEAL first
{ const e = stage('vee', 10); e.cooldown = 99; Combat.debt = 20; __run(0.3); out.counter = now(); grab(`3 weight: ${Teach.word}`);
  Player.hp = 40; Teach.cur = null; __run(0.3); out.heal = now(); grab(`4 hurt: ${Teach.word}`); }
// 5. Clyde with one round left: RELOAD; pressed, a use
{ const e = stage('clyde', 12); e.cooldown = 99; Player.gun.ammo = 1; Teach.n.string = 3; Teach.lt.string = Date.now(); Player.gun.rel = 0; Teach.cur = null; __run(0.1); out.reload = now(); grab(`5 clyde, one left: ${Teach.word}`); Input.press('reload'); __run(0.2); out.reloadUsed = Teach.n.reload || 0; }
// 6. out of a fight, running: SPRINT
{ stage('vee', 0); fresh(); Teach.n.parry = 3; const fwd = Input.binds.kb.fwd; Input.keys.add(fwd); until(() => now() === 'sprint', 4); out.sprint = now(); grab(`6 running: ${Teach.word}`);
  Input.press('dash'); Input.keys.add(Input.binds.kb.dash); __run(0.4); out.sprintUsed = Teach.n.sprint || 0; Input.keys.delete(Input.binds.kb.dash); Input.keys.delete(fwd); __run(0.2); }
// 6b. a move done three times, last used 8 days ago: shown once more, then not
{ const e = stage('vee'); e.cooldown = 0; fresh(); Teach.n.parry = 3; Teach.lt.parry = Date.now() - 8 * 864e5; out.rearm = until(() => now() === 'parry', 6); Teach.cur = null; __run(1); e.cooldown = 0; out.rearmTwice = until(() => now() === 'parry', 3); }
// 7. hints off: nothing
{ const e = stage('vee'); e.cooldown = 0; fresh(); Settings.set('hints', false); until(() => e.state === 'attack', 4); __run(0.1); out.hintsOff = now() || null; Settings.set('hints', true); }

// the list: every move; the story's not given yet "learned later" (a campaign stand-in: Unlocks.has answering as early Day 1 would)
const has0 = Unlocks.has; Unlocks.has = (id) => ['walk', 'sprint', 'dash', 'jump', 'string', 'parry', 'wall', 'charge1', 'counter1', 'heal', 'revive'].includes(id) || !Unlocks.row[id];
clear(); __run(0.2); Teach.toggle(); __run(0.1);
const body = document.querySelector('#moves .sh-man'); out.list = { open: Menu.cur, state: Game.state, rows: body ? body.querySelectorAll('.tm').length : 0, more: body ? /More comes/.test(body.textContent) : null, wheel: body ? /THE WHEEL/.test(body.textContent) : null };
Unlocks.has = has0;
const s = document.createElement('canvas'), COLS = 4; s.width = COLS * W; s.height = Math.ceil(cells.length / COLS) * H; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
cells.forEach((c, i) => g.drawImage(c, (i % COLS) * W, Math.floor(i / COLS) * H));
await fetch('/shot?name=teach.png', { method: 'POST', body: s.toDataURL('image/png') });
return out;
