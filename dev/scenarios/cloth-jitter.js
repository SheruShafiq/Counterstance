// How much a hero's trousers shake (2026-10-15; the user: "They shake and wiggle too much. They look cool in ultra slow mo when the cloth sim
// isn't freaking the fuck out"). Every frame, the hem's last two rings: how jolty the cloth moves (the mean change in its acceleration
// from frame to frame, in time: m/s² a frame) against how jolty the shape it follows moves (the leg's drawn rings): cloth should be the
// smoother of the two; and the trail, its mean distance off the shape (cm: the flow to keep). Run on the harness's steady 60 Hz and on frame times that wobble as a real browser's do (±40%), where a
// Verlet step that changes length shows.
//   node dev/tools/run.mjs dev/scenarios/cloth-jitter.js [--arg hero=vee] [--arg pass=on]
const P = Player, HERO = ARGS.hero || 'vee';
if (ARGS.pass) Variant.set('veePass', ARGS.pass);
if (ARGS.cfg) window.__clothCfg = JSON.parse(ARGS.cfg); // (a calm's settings to try: { hz, iters, tether, flap, tcv, tau })
if (ARGS.cloth) { Variant.set('veePass', 'on'); for (const k of ['veeMotion', 'veeGait', 'hitFrame', 'veeCut', 'veeInk', 'veeSprint', 'veeDive']) Variant.set(k, Variant.defs[k].def || Variant.defs[k].opts[0][0]); } // (the pass's cloth alone: its other parts held at today's)
const out = {};
for (const wobble of [0, 0.4]) {
  Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
  P.setHero(HERO, true); place(-95, 7, 0); __run(1.0);
  const legs = (P.fig.parts || []).filter((p) => p.cloth && p.cx); for (const p of legs) p.keepT = true; __run(0.1);
  let s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  let lastDt = 1 / 60; const step = () => { lastDt = (1 / 60) * (1 + wobble * (rnd() * 2 - 1)); window.__t += lastDt * 1000; if (window.__camFn) Cam.cine = window.__camFn(); Game.frame(window.__t); window.__fireTimers(); };
  // the hem's points in the world, the cloth as drawn (l.pos) and the shape it follows (tg, the leg's drawn rings), then their offset (the trail)
  const hem = (src) => { const v = []; for (const p of legs) { const l = p.l, R = l.R, C = l.C, A = src === 'cloth' ? l.pos : p.tg; for (let i = R - 2; i < R; i++) for (let j = 0; j < C; j++) { const k = (i * C + j) * 3; v.push(A[k], A[k + 1], A[k + 2]); } } return v; };
  const phase = (name, sec, before) => {
    // (in time, not frames: per frame, a smooth motion seems to accelerate whenever the frames' lengths wobble. The shake: the mean change in
    // the offset's acceleration from one frame to the next (m/s², the jolts); smooth lag and swing change it slowly, a cloth fighting itself
    // flips it every frame)
    if (before) before(); const st = { cloth: {}, leg: {} }; let trail = 0, n = 0, pdt = 1 / 60;
    const jolt = (S, c, dt) => { let r = 0; if (S.prev) { const v = c.map((x, i) => (x - S.prev[i]) / dt); if (S.pv) { const acc = v.map((x, i) => (x - S.pv[i]) / ((dt + pdt) / 2)); if (S.pa) { for (let i = 0; i < c.length; i += 3) r += Math.hypot(acc[i] - S.pa[i], acc[i + 1] - S.pa[i + 1], acc[i + 2] - S.pa[i + 2]); r /= c.length / 3; S.sum = (S.sum || 0) + r; } S.pa = acc; } S.pv = v; } S.prev = c; };
    for (let f = 0; f < Math.round(sec * 60); f++) { step(); const dt = lastDt, c = hem('cloth'), t = hem('leg'); jolt(st.cloth, c, dt); jolt(st.leg, t, dt);
      let tr = 0; for (let i = 0; i < c.length; i += 3) tr += Math.hypot(c[i] - t[i], c[i + 1] - t[i + 1], c[i + 2] - t[i + 2]); trail += tr / (c.length / 3); n++; pdt = dt; }
    const N = Math.max(1, n - 3);
    out[`${name}${wobble ? ' (wobbling frames)' : ''}`] = { cloth: +((st.cloth.sum || 0) / N).toFixed(0), leg: +((st.leg.sum || 0) / N).toFixed(0), trail: +(trail / n * 100).toFixed(1) + ' cm' };
  };
  phase('standing', 1.0);
  // (the user, 2026-10-15: "It's fine to have clothes freaking the fuck out at inhuman speeds ... but the current pants freak out if am just
  // walking too fast or do a normal jump": the walk, the run and a jump from standing are where it must be calm)
  phase('walk', 1.2, () => { P.walkToggle = true; hold('KeyW', true); });
  phase('jump from standing', 1.4, () => { hold('KeyW', false); P.walkToggle = false; for (let i = 0; i < 40; i++) step(); tap('Space'); });
  phase('run', 1.2, () => hold('KeyW', true));
  phase('sprint', 1.2, () => tap('ShiftLeft'));
  phase('stop', 1.0, () => hold('KeyW', false));
  phase('jump', 1.2, () => tap('Space'));
}
return { pass: Variant.get('veePass'), hem: out, errs: __errs.slice(0, 3) };
