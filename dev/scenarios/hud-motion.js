// The HUD in motion (CS-202, 2026-10-07: "needs alot more motion, fluidity and clarity"): a short fight beat played on the HUD alone
// (parries earning Weight, the streak climbing to a tier, a hit, a heal, the Counter coming ready), whole frames every few hundredths tiled
// into one sheet, dev/shots/hud_motion_<style>.png.   node dev/tools/run.mjs dev/scenarios/hud-motion.js [--arg style=1]
const st = ARGS.style ?? 1, frames = [];
Settings.v.hudStyle = st; __reseed(3); Game.start(1); __run(0.6);
for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0; Game.banner = null;
place(0, 5, 0); Player.yaw = Math.PI; Cam.pitch = 0.16; const e = Enemies.spawn('ronin', -1.2, 1, { spawn: 'drop' }); __run(1.2); e.state = 'idle'; e.cooldown = 99; Player.target = e;
Combat.streak = 0; Combat.debt = 0; Player.hp = 80; __run(0.3);
const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 640, 360); g.drawImage(hud, 0, 0, 640, 360); g.fillStyle = '#ff0'; g.font = '12px monospace'; g.fillText(label, 6, 354); frames.push(c); };
const parry = () => { Combat.streak++; HUD.bumpStreak(); Combat.debt += 2; if (Combat.streak === 5) Combat.tier = 1; };
const beats = [[0.05, 'parry 1', parry], [0.1, '+0.10'], [0.2, '+0.30'], [0.05, 'parry 2', parry], [0.25, '+0.25'], [0.05, 'parry 3 (ready)', parry], [0.12, '+0.12'], [0.3, '+0.42'],
  [0.05, 'parries 4, 5: tier', () => { parry(); parry(); }], [0.15, '+0.15'], [0.4, '+0.55'], [0.05, 'hit', () => { Player.hp -= 22; }], [0.1, '+0.10'], [0.3, '+0.40'], [0.05, 'heal', () => { Player.hp += 15; }], [0.3, '+0.30']];
for (const [t, label, fn] of beats) { if (fn) fn(); __run(t); grab(label); }
const sh = document.createElement('canvas'); sh.width = 2560; sh.height = 1440; const g = sh.getContext('2d'); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 640, Math.floor(i / 4) * 360));
await fetch('/shot?name=hud_motion_' + st + '.png', { method: 'POST', body: sh.toDataURL('image/png') }); Settings.v.hudStyle = 1; return frames.length;
