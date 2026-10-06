// A hero's clothes in motion, the whole body from the side and from behind at three-quarters: standing, a run, a sprint, a stop, a turn
// and a jump, a frame every 70 ms (2026-10-06, night; the clothes over the suits, and FB-176: "Vee's pants ... only animate and flow when
// she comes to a still stand and are more or less static for the most part during motion"). With numbers: how far the cloth's hem
// stands off its drawn shape (it trails) and how much it moves against the body from frame to frame (it flaps), per moment.
//   node dev/tools/run.mjs dev/scenarios/cloth-motion.js --arg hero=vee [--arg side=back] [--arg name=x]
const P = Player, HERO = ARGS.hero || 'vee', BACK = ARGS.side === 'back';
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(1.0); window.__cells = []; Cam.yaw = P.yaw + Math.PI;
const f = P.fig, legs = (f.parts || []).filter((p) => p.cloth && p.cx); for (const p of legs) p.keepT = true; __run(0.1);
// the hem's last two rings: how far off their drawn shape (trail) and how far that offset changed since the last look (flap: the cloth's
// own motion, the leg's swing taken out)
let last = null; const hip0 = new THREE.Vector3();
const measure = () => {
  let off = 0, mv = 0, n = 0; const cur = [];
  for (const p of legs) { const l = p.l, R = l.R, C = l.C; for (let i = R - 2; i < R; i++) for (let j = 0; j < C; j++) { const k = (i * C + j) * 3; off += Math.hypot(p.cx[k] - p.tg[k], p.cx[k + 1] - p.tg[k + 1], p.cx[k + 2] - p.tg[k + 2]); cur.push(p.cx[k] - p.tg[k], p.cx[k + 1] - p.tg[k + 1], p.cx[k + 2] - p.tg[k + 2]); n++; } }
  if (last && last.length === cur.length) for (let i = 0; i < cur.length; i += 3) mv += Math.hypot(cur[i] - last[i], cur[i + 1] - last[i + 1], cur[i + 2] - last[i + 2]);
  last = cur; return n ? [+(off / n * 100).toFixed(1), +(mv / n * 100).toFixed(2)] : [0, 0];
};
const stats = {}; const note = (k, m) => { (stats[k] || (stats[k] = [])).push(m); };
const shot = (label) => { const a = P.yaw + (BACK ? Math.PI * 0.78 : -Math.PI / 2), c = R.camera, T = P.J.hip; c.position.set(T.x + Math.sin(a) * 3.2, T.y + 0.15, T.z + Math.cos(a) * 3.2); c.lookAt(T.x, T.y - 0.1, T.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, T.x, T.y - 0.1, T.z, 300); };
measure(); shot('standing'); note('standing', measure());
hold('KeyW', true); __run(0.8); measure(); for (let i = 0; i < 5; i++) { __run(0.07); note('run', measure()); shot(`run ${i + 1}`); }
tap('ShiftLeft'); __run(0.9); measure(); for (let i = 0; i < 5; i++) { __run(0.07); note('sprint', measure()); shot(`sprint ${i + 1}`); }
hold('KeyW', false); measure(); for (let i = 0; i < 5; i++) { __run(0.09); note('stop', measure()); shot(`stopping ${i + 1}`); }
__run(0.8); hold('KeyA', true); measure(); for (let i = 0; i < 3; i++) { __run(0.08); note('turn', measure()); shot(`turning ${i + 1}`); } hold('KeyA', false);
__run(0.6); tap('Space'); measure(); for (let i = 0; i < 5; i++) { __run(0.1); note('jump', measure()); shot(`jump ${i + 1}`); }
await __sheet(`cloth_${HERO}${BACK ? '_back' : ''}${ARGS.name ? '_' + ARGS.name : ''}`, 7);
// per moment: [the hem's trail off its drawn shape, cm (mean); how far it moved against the hips between looks, cm (mean)]
const avg = (a) => [+(a.reduce((x, m) => x + m[0], 0) / a.length).toFixed(1), +(a.reduce((x, m) => x + m[1], 0) / a.length).toFixed(2)];
return { hem: Object.fromEntries(Object.entries(stats).map(([k, a]) => [k, avg(a)])), legs: legs.length, errs: __errs.slice(0, 3) };
