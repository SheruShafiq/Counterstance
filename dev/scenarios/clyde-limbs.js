// Which limb Clyde parries with in an ordinary arcade fight (CS-222, FB-1019, 2026-10-19, the user: "I really want him to have varried
// parrying, parry some hits with his legs, others with arm, some with his hand, some with his knees"). The wave's real AI; the hero plays
// like a player: closes on the nearest enemy, shoots, jumps now and then, backs off; every blow parried on contact (the harness's __auto).
// Counts each parry's limb by the blow's weight and whether he was planted, moving or in the air. --arg opt=A|B (Try options → His parries)
//   node dev/tools/run.mjs dev/scenarios/clyde-limbs.js [--arg opt=B] [--arg wave=20] [--arg sec=60] [--arg shots=1]
// --arg shots=1 (FB-1035): the play camera at each parry's stop (3 frames after) and its after-pose (0.25 s), the first two of each clip,
// to dev/shots/clyde_limbs_<opt>_w<wave>.png; the fight's own presses pause while he holds a heavy, so the hold is seen (a press ends it)
const OPT = ARGS.opt || 'A', WAVE = ARGS.wave || 20, SEC = ARGS.sec || 60, P = Player, SHOTS = !!ARGS.shots;
Variant.set('cParry', OPT);
P.setHero('clyde', true); Game.start(WAVE); __run(0.2); P.setHero('clyde', true);
window.__auto = true; const seen = [], due = [], perClip = {}, CELL = 400; window.__cells = [];
const grab = (label) => { const gl = document.getElementById('gl'), p = R.toScreen(P.x, P.y + 0.7, P.z), k = gl.width / R.w, size = Math.round(R.h * 0.7), cv = document.createElement('canvas'); cv.width = cv.height = CELL; const g = cv.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, CELL, CELL); g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(label, 8, 20); window.__cells.push(cv); };
const was = P.onParry.bind(P); P.onParry = function (s, heavy, cls) {
  const how = !P.onGround ? 'air' : Math.hypot(P.vx, P.vz) > 3 ? 'moving' : 'planted'; was(s, heavy, cls);
  if (cls === 'beam' && P.time - (P.__beamAt ?? -9) < 0.5) { P.__beamAt = P.time; return; } if (cls === 'beam') P.__beamAt = P.time; // (a beam parries every tick it's held: counted once)
  const clip = Object.keys(A).find((k) => A[k] === P.anim.clip || A[k] === P.anim.overlay) || '?';
  seen.push({ cls, how, limb: cls === 'bullet' ? 'flick' : cls === 'beam' ? 'palm' : P.limb, clip });
  if (SHOTS && clip !== '?' && (perClip[clip] = (perClip[clip] || 0) + 1) <= 2) { const b = s.src && s.src.cfg && s.src.cfg.boss ? ' (boss)' : ''; due.push([__frame + 3, `${clip}${b} · ${how} · stop`], [__frame + 15, `${clip}${b} · after 0.25 s`]); }
};
let __frame = 0;
const near = () => { let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } } return [b, bd]; };
let cd = 0, jd = 2, waves = 0;
__run(SEC, (i) => {
  __frame = i; cd -= 1 / 60; jd -= 1 / 60; P.hp = P.maxHp;
  while (due.length && due[0][0] <= i) { const [, label] = due.shift(); grab(label); }
  const [e, d] = near(); if (!e) { hold('KeyW', false); hold('KeyS', false); if (Game.queue && !Game.queue.length) { Game.start(WAVE); waves++; } return; }
  Cam.yaw = Math.atan2(e.x - P.x, e.z - P.z) + Math.PI;
  if (SHOTS && P.state === 'strain') { hold('KeyW', false); hold('KeyS', false); return; } // (the hold is his to end: no press while the shots look at it)
  hold('KeyW', d > 3.2); hold('KeyS', d < 1.6);
  if (jd <= 0 && d < 6) { tap('Space'); jd = 1.6 + (i % 7) * 0.3; }
  if (cd <= 0 && d < 16) { Input.press('attack'); cd = 0.25; }
});
hold('KeyW', false); hold('KeyS', false); window.__auto = false;
if (SHOTS && window.__cells.length) { const n = window.__cells.length, cols = 6, sh = document.createElement('canvas'); sh.width = cols * CELL; sh.height = Math.ceil(n / cols) * CELL; const g = sh.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, sh.width, sh.height); window.__cells.forEach((cv, k) => g.drawImage(cv, (k % cols) * CELL, Math.floor(k / cols) * CELL)); await fetch('/shot?name=clyde_limbs_' + OPT + '_w' + WAVE, { method: 'POST', body: sh.toDataURL('image/png') }); }
const by = (f) => { const o = {}; for (const s of seen) { const k = f(s); o[k] = (o[k] || 0) + 1; } return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1])); };
return { opt: OPT, wave: WAVE, parries: seen.length, limb: by((s) => s.limb), byHow: by((s) => `${s.how}/${s.limb}`), byCls: by((s) => `${s.cls}/${s.limb}`), clips: by((s) => s.clip) };
