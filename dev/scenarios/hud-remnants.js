// The implant's versions of what still drew in the old styles (CS-202, 2026-10-10, the user: "remnants of the previous UI in some animations
// like how the parry stacks fall off or comeback"): a streak lost, Weight spent and Weight lost, words over the fight, the caption, the target
// brackets, the off-screen arrow, the gather level. Frames every few hundredths, dev/shots/hud_rem_<hero>_<n>.png.
//   node dev/tools/run.mjs dev/scenarios/hud-remnants.js [--arg hero=clyde]
const P = Player, frames = [], sheets = []; let n = 0;
Settings.v.hudStyle = 3; __reseed(3); Game.start(1); __run(0.6); P.setHero(ARGS.hero || 'vee', true);
for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0; Game.queue.length = 0; Game.banner = null;
place(0, 5, 0); P.yaw = Math.PI; Cam.pitch = 0.16; const e = Enemies.spawn('ronin', -1.2, 1, { spawn: 'drop' }); __run(1.2); e.state = 'idle'; e.cooldown = 99; P.target = e;
const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 640, 360); g.drawImage(hud, 0, 0, 640, 360); g.fillStyle = '#ff0'; g.font = '12px monospace'; g.fillText(label, 6, 354); frames.push(c); };
const flush = async () => { const sh = document.createElement('canvas'); sh.width = 2560; sh.height = 1440; const g = sh.getContext('2d'); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 640, Math.floor(i / 4) * 360)); frames.length = 0; const name = `hud_rem_${ARGS.hero || 'vee'}_${n++}.png`; await fetch('/shot?name=' + name, { method: 'POST', body: sh.toDataURL('image/png') }); sheets.push(name); };
const beat = (label, fn, steps) => { if (fn) fn(); for (const t of steps) { __run(t); grab(`${label} +${t}`); } };
// the streak: built to 8, then lost to a hit
Combat.streak = 8; Combat.tier = 1; HUD.bumpStreak(); Combat.debt = 14; __run(0.5);
beat('streak lost', () => { Combat.breakStreak(); P.hp -= 18; }, [0.03, 0.06, 0.1, 0.15, 0.2, 0.3]);
beat('word', () => FX.text(P.x, P.y + 2.8, P.z, 'EMBER', { size: 24, color: tierColor(1, 78), life: 1.4, pop: 2 }), [0.02, 0.05, 0.1, 0.3, 0.6, 1.25]);
beat('spent 12', () => { Combat.debt -= 12; }, [0.03, 0.08, 0.15, 0.25]);
await flush();
Combat.debt = 16; __run(0.4);
beat('lost 8', () => { HUD.debtLost(8, 'broken'); Combat.debt -= 8; }, [0.03, 0.08, 0.15, 0.3]);
beat('caption', () => Prompt.show('Read the front of it.', { sub: 'the first blow tells you the rest', dur: 2.4 }), [0.05, 0.12, 0.3, 0.8]);
beat('new target', () => { P.target = null; __run(0.05); P.target = e; }, [0.02, 0.06, 0.12, 0.3]);
beat('edge + gather', () => { HUD.edgeWarnAt(P.x + 6, P.y + 1, P.z + 8); P.state = 'gather'; P.gatherLevel = 3; HUD.gatherLevel(); }, [0.03, 0.1, 0.25, 0.4]);
await flush();
Settings.v.hudStyle = 1; return { sheets, errs: __errs.slice(0, 5) };
