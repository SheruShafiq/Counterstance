// Which limb Clyde parries with in an ordinary arcade fight (CS-222, FB-1019, 2026-10-19, the user: "I really want him to have varried
// parrying, parry some hits with his legs, others with arm, some with his hand, some with his knees"). The wave's real AI; the hero plays
// like a player: closes on the nearest enemy, shoots, jumps now and then, backs off; every blow parried on contact (the harness's __auto).
// Counts each parry's limb by the blow's weight and whether he was planted, moving or in the air. --arg opt=A|B (Try options → His parries)
//   node dev/tools/run.mjs dev/scenarios/clyde-limbs.js [--arg opt=B] [--arg wave=20] [--arg sec=60]
const OPT = ARGS.opt || 'A', WAVE = ARGS.wave || 20, SEC = ARGS.sec || 60, P = Player;
Variant.set('cParry', OPT);
P.setHero('clyde', true); Game.start(WAVE); __run(0.2); P.setHero('clyde', true);
window.__auto = true; const seen = [];
const was = P.onParry.bind(P); P.onParry = function (s, heavy, cls) {
  const how = !P.onGround ? 'air' : Math.hypot(P.vx, P.vz) > 3 ? 'moving' : 'planted'; was(s, heavy, cls);
  if (cls === 'beam' && P.time - (P.__beamAt ?? -9) < 0.5) { P.__beamAt = P.time; return; } if (cls === 'beam') P.__beamAt = P.time; // (a beam parries every tick it's held: counted once)
  seen.push({ cls, how, limb: cls === 'bullet' ? 'flick' : cls === 'beam' ? 'palm' : P.limb, clip: Object.keys(A).find((k) => A[k] === P.anim.clip || A[k] === P.anim.overlay) || '?' });
};
const near = () => { let b = null, bd = 1e9; for (const e of Enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } } return [b, bd]; };
let cd = 0, jd = 2, waves = 0;
__run(SEC, (i) => {
  cd -= 1 / 60; jd -= 1 / 60; P.hp = P.maxHp;
  const [e, d] = near(); if (!e) { hold('KeyW', false); hold('KeyS', false); if (Game.queue && !Game.queue.length) { Game.start(WAVE); waves++; } return; }
  Cam.yaw = Math.atan2(e.x - P.x, e.z - P.z) + Math.PI;
  hold('KeyW', d > 3.2); hold('KeyS', d < 1.6);
  if (jd <= 0 && d < 6) { tap('Space'); jd = 1.6 + (i % 7) * 0.3; }
  if (cd <= 0 && d < 16) { Input.press('attack'); cd = 0.25; }
});
hold('KeyW', false); hold('KeyS', false); window.__auto = false;
const by = (f) => { const o = {}; for (const s of seen) { const k = f(s); o[k] = (o[k] || 0) + 1; } return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1])); };
return { opt: OPT, wave: WAVE, parries: seen.length, limb: by((s) => s.limb), byHow: by((s) => `${s.how}/${s.limb}`), byCls: by((s) => `${s.cls}/${s.limb}`), clips: by((s) => s.clip) };
