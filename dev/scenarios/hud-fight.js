// The implant HUD in a real fight (CS-202, 2026-10-10, the user: "I still do see remnants of the previous UI in some animations like how
// the parry stacks fall off or comeback"): parries on contact, the Wall, a hit that breaks the streak, the rebuild; whole frames every few
// hundredths tiled into sheets, dev/shots/hud_fight_<hero>_<n>.png.   node dev/tools/run.mjs dev/scenarios/hud-fight.js [--arg hero=clyde]
const P = Player, frames = [], sheets = []; let n = 0;
Settings.v.hudStyle = 3; P.setHero(ARGS.hero || 'vee', true);
const grab = (label) => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 640, 360); g.drawImage(hud, 0, 0, 640, 360); g.fillStyle = '#ff0'; g.font = '12px monospace'; g.fillText(label, 6, 354); frames.push(c); };
const flush = async () => { if (!frames.length) return; const sh = document.createElement('canvas'); sh.width = 2560; sh.height = 1440; const g = sh.getContext('2d'); frames.forEach((c, i) => g.drawImage(c, (i % 4) * 640, Math.floor(i / 4) * 360)); frames.length = 0; const name = `hud_fight_${ARGS.hero || 'vee'}_${n++}.png`; await fetch('/shot?name=' + name, { method: 'POST', body: sh.toDataURL('image/png') }); sheets.push(name); };
const film = async (sec, every, tag) => { let i = 0; __run(sec, () => { if (i++ % every === 0) { grab(`${tag} ${i} st${Combat.streak} w${Combat.debt}`); } }); };
const r = __stageSingle(); __auto = true; r.cooldown = 0;
for (let k = 0; k < 6; k++) { __run(0.9); r.cooldown = 0; }
film(1.2, 5, 'single'); await flush();
__auto = false; r.cooldown = 0; film(2.4, 10, 'unparried'); await flush();
__auto = true; film(2.4, 10, 'rebuild'); await flush();
const d = __stageWall(); film(3.2, 12, 'wall'); await flush();
__auto = false; Settings.v.hudStyle = 1;
return { sheets, errs: __errs.slice(0, 5) };
