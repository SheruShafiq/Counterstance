// The implant's life (CS-202, 2026-10-10; js/hudlife.js): damage under 40% and its repair, a Counter clearing the HUD, the co-op link
// (a partner faked: close, apart, IN STEP, down), the flatline, the death log, the reboot. Sheets dev/shots/hud_life_<hero>_<n>.png.
//   node dev/tools/run.mjs dev/scenarios/hud-life.js [--arg hero=clyde]
const P = Player, frames = [], sheets = []; let n = 0;
Settings.v.hudStyle = 3; __reseed(3); Game.start(1); __run(0.6); P.setHero(ARGS.hero || 'vee', true);
for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0; Game.banner = null;
place(0, 5, 0); P.yaw = Math.PI; Cam.pitch = 0.16; const e = Enemies.spawn('ronin', -1.2, 1, { spawn: 'drop' }); __run(1.2); e.state = 'idle'; e.cooldown = 99; P.target = e;
const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 640, 360); g.drawImage(hud, 0, 0, 640, 360); g.fillStyle = '#ff0'; g.font = '12px monospace'; g.fillText(label, 6, 354); frames.push(c); };
const flush = async () => { const sh = document.createElement('canvas'); sh.width = 2560; sh.height = 1440; const g = sh.getContext('2d'); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 640, Math.floor(i / 4) * 360)); frames.length = 0; const name = `hud_life_${ARGS.hero || 'vee'}_${n++}.png`; await fetch('/shot?name=' + name, { method: 'POST', body: sh.toDataURL('image/png') }); sheets.push(name); };
const beat = (label, fn, steps) => { if (fn) fn(); for (const t of steps) { __run(t); grab(`${label} +${t}`); } };
// 2: damage, then the repair
Combat.debt = 9; P.hp = 60; __run(0.4);
beat('hp 30', () => { P.hp = 30; }, [0.5]); beat('hp 14', () => { P.hp = 14; }, [0.5, 0.2, 0.2]);
beat('heal', () => { P.hp = 70; }, [0.08, 0.2, 0.4]);
// 6: a Counter
beat('counter', () => { Combat.debt = 14; Game.startRelease(1); }, [0.05, 0.15, 0.3, 0.6]); __run(2.5); beat('after', null, [0.15, 0.3, 0.6]);
await flush();
// 3: the link, a partner faked beside you, then apart, IN STEP, down
const keepC = Net.connected; Net.connected = true; Partner.net = { hp: 64, mhp: 100, w: 5, gs: 'play', m: Game.mode, st: 'free', ov: 0 }; Partner.name = 'clyde'; Partner.x = P.x + 3; Partner.z = P.z; P.hp = 90;
beat('linked', null, [0.2, 1.2]); beat('apart', () => { Partner.x = P.x + 30; }, [1.5]); beat('in step', () => { Partner.x = P.x + 3; __run(1); Net.stepAt = performance.now() / 1000; }, [0.05, 0.2]);
beat('partner down', () => { Partner.net.st = 'dead'; }, [0.3, 0.8]); Partner.net = null; Net.connected = keepC;
// 7: the flatline, the log, the reboot
beat('death', () => { P.hp = 0; Game.onPlayerDeath(); }, [0.1, 0.4, 0.8, 1.2, 1.7]);
__run(0.5); grab('the log (html, not on this canvas)');
await flush();
const log = (document.querySelector('#dead') && UIShell.views.dead && UIShell.views.dead.el) ? UIShell.views.dead.el.innerText.slice(0, 400) : null;
Settings.v.hudStyle = 1; return { sheets, log, errs: __errs.slice(0, 5) };
