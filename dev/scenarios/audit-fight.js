// The audit (CS-179, part 2: "watch everything shipped on 10-01 and 10-02 in real play and fix what I find"): a fight as a player
// plays it, the enemies' own AI and guards on, the whole screen as you see it (HUD included) captured every few frames and tiled
// into contact sheets (dev/shots/audit_<hero>_<n>.jpg, 4 × 4 frames each).
//   node dev/tools/run.mjs dev/scenarios/audit-fight.js --arg hero=vee|clyde [--arg every=12]
const HERO = ARGS.hero || 'vee', EVERY = ARGS.every || 12, P = Player;
const frames = []; let sheetN = 0;
const grab = (label) => { // the whole screen, small
  const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 480; c.height = 270;
  const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 480, 270); g.drawImage(hud, 0, 0, 480, 270); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(label, 6, 264); frames.push(c);
  if (frames.length === 16) flush();
};
const sheets = [];
const flush = () => { if (!frames.length) return; const s = document.createElement('canvas'); s.width = 1920; s.height = 1080; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 480, Math.floor(i / 4) * 270)); frames.length = 0; sheets.push(fetch(`/shot?name=audit_${HERO}_${++sheetN}`, { method: 'POST', body: s.toDataURL('image/jpeg', 0.8) })); };
let t = 0; const log = [];
const run = (sec, name, each) => __run(sec, (i) => { t += 1 / 60; if (each) each(i); if (i % EVERY === 0) grab(`${name} ${t.toFixed(1)}s ${P.state}`); if (__errs.length && !log.includes(__errs[0])) log.push(__errs[0].slice(0, 160)); });
const mouse = (i, on) => { hold('Mouse' + i, on); Input.mouse.b[i] = on; };
// the dojo with a mixed crowd: their own AI, their guards, their attacks
Game.startPlayground(9); __run(0.5); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Player.setHero(HERO, true); place(-95, 7, 0); __run(0.3);
const crowd = [['ronin', -2, -6], ['ronin', 2, -7], ['brute', 0, -10], ['dancer', -4, -9], ['caster', 3, -8], ['gunner', 5, -14]];
for (const [type, dx, dz] of crowd) { const e = Enemies.spawn(type, P.x + dx, P.z + dz, {}); e.hp = e.maxHp = e.maxHp * 2; }
window.__auto = true; // the Wall: every blow that reaches you is answered (to watch the fight, not to test the reading)
const face = (e) => { if (!e) return; Cam.yaw = Math.atan2(P.x - e.x, P.z - e.z); };
const nearest = () => Enemies.list.filter((e) => e.alive).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
run(0.6, 'open');
if (HERO === 'vee') {
  hold('KeyW', true); run(0.8, 'run in', () => face(nearest())); hold('KeyW', false);
  run(2.4, 'string', (i) => { if (i % 13 === 0) tap('Mouse0'); face(nearest()); });
  run(0.2, 'launch'); mouse(0, true); run(0.45, 'launcher'); mouse(0, false); run(0.15, 'follow'); tap('Mouse0'); run(1.2, 'air', (i) => { if (i % 14 === 7) tap('Mouse0'); });
  run(1.0, 'land');
  const caster = Enemies.list.find((e) => e.alive && e.cfg.fly); if (caster) { face(caster); P.hardLock = P.target = caster; tap('Mouse0'); run(1.8, 'wheel'); P.hardLock = null; }
  run(1.5, 'brawl', (i) => { if (i % 15 === 0) tap('Mouse0'); face(nearest()); });
  Combat.debt = 14; hold('KeyE', true); run(1.0, 'gather'); hold('KeyE', false); run(5.5, 'counter', (i) => { if (i % 8 === 0) tap('Mouse0'); });
  run(1.0, 'after');
  const tgt = nearest(); if (tgt) { face(tgt); P.hardLock = P.target = tgt; } mouse(0, true); run(1.8, 'charge 3'); mouse(0, false); run(3.2, 'level 3'); P.hardLock = null;
  run(2.0, 'brawl 2', (i) => { if (i % 15 === 0) tap('Mouse0'); face(nearest()); });
} else {
  run(2.4, 'shoot', (i) => { if (i % 10 === 0) tap('Mouse0'); face(nearest()); });
  hold('KeyW', true); run(1.0, 'run+shoot', (i) => { if (i % 12 === 0) tap('Mouse0'); face(nearest()); }); hold('KeyW', false);
  run(1.6, 'gun-fu', (i) => { if (i % 14 === 0) tap('Mouse0'); face(nearest()); });
  mouse(0, true); run(0.6, 'breaker'); mouse(0, false); run(0.4, 'fire');
  P.gun.ammo = 1; tap('Mouse0'); run(0.3, 'empty'); tap('KeyR'); run(0.55, 'reload'); tap('KeyR'); run(0.6, 'reload gold');
  tap('Space'); run(0.9, 'jump+shoot', (i) => { if (i % 14 === 5) tap('Mouse0'); });
  for (const [debt, name, holdFire] of [[10, 'spree', false], [18, 'dome', true], [26, 'sun gun', true]]) { // his Counters since 2026-10-03
    Combat.debt = debt; hold('KeyE', true); run(0.9, 'gather ' + name); hold('KeyE', false); run(0.3, name);
    if (holdFire) { mouse(0, true); run(1.6, name, () => face(nearest())); mouse(0, false); run(0.4, name); } else run(4, name, (i) => { if (i % 75 === 0) tap('Mouse0'); face(nearest()); });
    if (P.gun.form) { P.gun.formT = 0; run(0.3, 'fold'); }
  }
  run(1.5, 'brawl', (i) => { if (i % 12 === 0) tap('Mouse0'); face(nearest()); });
}
window.__auto = false; flush(); await Promise.all(sheets);
return { sheets: sheetN, hero: HERO, hp: Math.round(P.hp), alive: Enemies.list.filter((e) => e.alive).length, errs: log };
