// Vee's hook, the Attack on Titan way (CS-186): the ODM gear (Try options → Vee → Her hook → B) in ordinary play, and A untouched.
//   node dev/tools/run.mjs dev/scenarios/hook-odm.js [--arg only=gas,rope,reel,pass,a] [--arg station=4 (a Playground station instead of the town)]
// Each run starts at a run down the town's street (the approach: 8 m buildings either side, the city the gear is made for), X held (both wires), then: gas held (the orbit), no gas (the
// rope), gas with the stick toward the anchor (the reel in), a wire into an enemy and attack (Levi's pass); A: the Pathfinder grapple,
// the same press. A sheet per run (dev/shots/hook_<run>.png): the path from the side and from above, sticks every 0.1 s, the wires'
// pivot, the speed by colour; then the play camera at the bite, the middle and the release. The numbers come back as JSON.
const P = Player, ONLY = String(ARGS.only || 'gas,rope,reel,orbit,pass,a').split(','), V3 = THREE.Vector3, out = {}, keep = Variant.get('veeHook');
const blur = [Settings.get('bodyBlur'), Settings.get('objectBlur')]; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
window.__cells = [];
const fresh = (variant) => {
  Variant.set('veeHook', variant); if (ARGS.station != null) Game.startPlayground(ARGS.station); else { Campaign.start(null, 'approach'); Campaign.explore = true; __run(0.3); place(ARGS.x ?? 3, ARGS.z ?? 100, 0); } __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
  P.setHero('vee', true); __run(0.1); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyX', 'Mouse0']) hold(k, false);
  P.vx = P.vy = P.vz = 0; P.state = 'free'; P.hp = P.maxHp; if (P.odm) P.odm.lines.length = 0; __run(0.3);
};
const sp = () => Math.hypot(P.vx, P.vy, P.vz);
// the path: every frame's position, the pivot, the sticks
const record = (sec, script) => { const T = []; let i = 0; __run(sec, () => { script && script(i); const g = P.grapple; T.push({ x: P.x, y: P.y, z: P.z, v: sp(), st: P.state, piv: g ? [g.x, g.y, g.z] : null, J: i % 6 === 0 ? ['hip', 'neck', 'head', 'knL', 'ftL', 'knR', 'ftR', 'haL', 'haR'].reduce((a, k) => (a[k] = P.J[k].clone(), a), {}) : null }); i++; }); return T; };
const plot = (label, T, view) => {
  const c = document.createElement('canvas'); c.width = 600; c.height = 340; const g = c.getContext('2d'); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 600, 340);
  const o = T[0], h0 = T.find((p) => Math.hypot(p.x - o.x, p.z - o.z) > 1) || T[T.length - 1], hx = (h0.x - o.x) || 0, hz = (h0.z - o.z) || 1, hl = Math.hypot(hx, hz), fx = hx / hl, fz = hz / hl;
  const pts = []; for (const p of T) { pts.push([p.x, p.y, p.z]); if (p.piv) pts.push(p.piv); }
  const ax = (q) => view === 'side' ? (q[0] - o.x) * fx + (q[2] - o.z) * fz : (q[0] - o.x) * -fz + (q[2] - o.z) * fx;
  const ay = (q) => view === 'side' ? q[1] : (q[0] - o.x) * fx + (q[2] - o.z) * fz;
  const xs = pts.map(ax), ys = pts.map(ay), x0 = Math.min(...xs) - 2, x1 = Math.max(...xs) + 2, y0 = Math.min(...ys) - 2, y1 = Math.max(...ys) + 2, S = Math.min(560 / (x1 - x0), 290 / (y1 - y0));
  const px = (q) => view === 'side' ? [20 + (ax(q) - x0) * S, 320 - (ay(q) - y0) * S] : [20 + (ax(q) - x0) * S, 320 - (ay(q) - y0) * S];
  if (view === 'side') { g.strokeStyle = '#3a3f4a'; g.beginPath(); const [, gy] = px([o.x, o.y, o.z]); g.moveTo(0, gy); g.lineTo(600, gy); g.stroke(); }
  g.strokeStyle = '#30343e'; g.lineWidth = 1; g.beginPath(); for (let m = Math.ceil(x0 / 5) * 5; m < x1; m += 5) { const X = 20 + (m - x0) * S; g.moveTo(X, 0); g.lineTo(X, 340); } g.stroke();
  for (let i = 1; i < T.length; i++) { const a = px([T[i - 1].x, T[i - 1].y + 1, T[i - 1].z]), b = px([T[i].x, T[i].y + 1, T[i].z]), k = Math.min(1, T[i].v / 36); g.strokeStyle = `rgb(${90 + 165 * k | 0},${200 - 60 * k | 0},${255 - 200 * k | 0})`; g.lineWidth = T[i].st === 'grapple' ? 3 : 1.5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  for (let i = 0; i < T.length; i += 9) if (T[i].piv) { const a = px([T[i].x, T[i].y + 1.2, T[i].z]), b = px(T[i].piv); g.strokeStyle = 'rgba(143,244,255,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.fillStyle = '#8ff4ff'; g.fillRect(b[0] - 2, b[1] - 2, 4, 4); }
  for (const p of T) if (p.J) { const L = (col, ...ks) => { g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); ks.forEach((k, j) => { const q = px([p.J[k].x, p.J[k].y, p.J[k].z]); j ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); }; L('#d8d2c4', 'hip', 'neck', 'head'); L('#5aa8ff', 'hip', 'knL', 'ftL'); L('#ff6a5a', 'hip', 'knR', 'ftR'); L('#3d6fb0', 'neck', 'haL'); L('#b04a3d', 'neck', 'haR'); }
  g.fillStyle = '#fff'; g.font = '13px monospace'; g.fillText(`${label} · ${view === 'side' ? 'from the side (ahead →, up ↑)' : 'from above (right →, ahead ↑)'} · 5 m grid`, 8, 16);
  g.fillText(`top ${Math.max(...T.map((p) => p.v)).toFixed(1)} m/s · thick = on the wires · blue slow → amber 36 m/s`, 8, 334); window.__cells.push(c);
};
const play = (label) => { Game.draw(0); __cell(label, P.x, P.y + 1.0, P.z, 640); };
// the body close, from the side of her travel and from above (HQ's gate, 2026-10-29: the flight's pose); the play camera comes back next frame
const close = (label) => { const T = new V3(P.x, P.y + 0.9, P.z), c = R.camera, y = Math.atan2(P.vx, P.vz) - Math.PI / 2;
  c.position.set(T.x + Math.sin(y) * 3.4, T.y + 0.3, T.z + Math.cos(y) * 3.4); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`${label} · from the side`, T.x, T.y, T.z, 330);
  c.position.set(T.x + 0.01, T.y + 4, T.z); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`${label} · from above`, T.x, T.y, T.z, 330); };
const page = async (name) => { if (window.__cells.length) await __sheet(`hook_${name}`, +(ARGS.cols || 2)); };
// a run up, X held, then the script; the play camera at the bite, the middle and the release
const run = async (name, opts) => {
  fresh(opts.v || 'B'); if (opts.setup) opts.setup(); if (!opts.still) { hold('KeyW', true); __run(0.7); } if (!opts.run) hold('KeyW', false);
  if (opts.aim) opts.aim(); const t = opts.v === 'A' ? null : Hook.target(P), y0 = P.y, fq = Cam.forward(new V3()), fl = Math.hypot(fq.x, fq.z), fx0 = fq.x / fl, fz0 = fq.z / fl; const shots = []; let bitAt = -1, relAt = -1, top = 0;
  hold('KeyX', true); if (opts.gas) hold('Space', true);
  const pz = { n: 0, flip: 0, bank: 0 }; // the flight's pose on the wires: the mean pitch, the most bank (degrees)
  const T = record(opts.sec || 2.4, (i) => {
    if (opts.v === 'A' && i === 4) hold('KeyX', false); // A: hold to aim, let go to fire
    if (bitAt < 0 && P.state === 'grapple') { bitAt = i; shots.push(i); if (opts.v !== 'A') hold('KeyW', false); } // (on the wires the stick reels: let go of it)
    if (opts.each) opts.each(i, bitAt);
    if (opts.upRelease && relAt < 0 && bitAt >= 0 && i > bitAt + 30 && P.vy > 2 && (P.vx * fx0 + P.vz * fz0) > 4) opts.release = i; // a player's release: rising and going on (late for height)
    if (i === (opts.release || 100)) { hold('KeyX', false); hold('Space', false); hold('KeyW', false); }
    if (relAt < 0 && bitAt >= 0 && P.state !== 'grapple') relAt = i;
    top = Math.max(top, sp());
    { const q = P.anim.pose; if (P.state === 'grapple') { pz.n++; pz.flip += q.flip || 0; pz.bank = Math.max(pz.bank, Math.abs(q.bank || 0)); } }
    if (opts.v !== 'A' && bitAt >= 0 && (i === bitAt + 20 || i === bitAt + 50 || i === (opts.release || 100) + 8)) close(`${name} ${(i / 60).toFixed(2)} s · ${sp().toFixed(0)} m/s · ${P.state}`);
    if (bitAt >= 0 && (i === bitAt + 1 || i === bitAt + 16 || i === (opts.release || 100) + 1)) play(`${name}: play camera at ${(i / 60).toFixed(2)} s · ${sp().toFixed(0)} m/s · ${P.state}`);
  });
  for (const k of ['KeyW', 'Space', 'KeyX', 'Mouse0']) hold(k, false);
  const last = T[T.length - 1], rel = T[relAt] || last;
  out[name] = { target: t && [t.x, t.y, t.z].map((v) => +v.toFixed(1)), bitAt: bitAt >= 0 ? +(bitAt / 60).toFixed(2) + ' s' : 'never', onWires: relAt >= 0 && bitAt >= 0 ? +((relAt - bitAt) / 60).toFixed(2) + ' s' : '-', topSpeed: +top.toFixed(1), atRelease: +rel.v.toFixed(1), after05s: +(T[Math.min(T.length - 1, (relAt >= 0 ? relAt : T.length - 1) + 30)].v).toFixed(1), rose: +(Math.max(...T.map((p) => p.y)) - y0).toFixed(1), gasLeft: P.odm ? +P.odm.gas.toFixed(2) : null, odmTouched: !!P.odm, ...(opts.more ? opts.more() : {}) };
  out[name].pose = { pitch: +(pz.n ? pz.flip / pz.n * 57.3 : 0).toFixed(0), bankMax: +(pz.bank * 57.3).toFixed(0) };
  plot(name, T, 'side'); plot(name, T, 'top'); await page(name);
};
if (ONLY.includes('gas')) await run('gas', { gas: true, run: true, release: 140, upRelease: true, sec: 3 });
if (ONLY.includes('rope')) await run('rope', { run: true, release: 140, upRelease: true, sec: 3 });
if (ONLY.includes('orbit')) await run('orbit', { gas: true, run: true, release: 130, each: (i, b) => { if (b >= 0 && i === b + 6) hold('KeyD', true); if (i === 130) hold('KeyD', false); } }); // gas and the stick to the side: she turns round the pivot, banked into it
if (ONLY.includes('reel')) await run('reel', { gas: true, run: true, release: 110, each: (i, b) => { if (b >= 0 && i === b + 20) hold('KeyW', true); } });
if (ONLY.includes('pass')) { // a ronin 16 m down the camera's line: X, then attack once the wires are in him
  let e, hp0 = 0, ux = 0, uz = 1, min = 1e9, top = 0; const seen = new Set();
  await run('pass', { still: true, release: 200, sec: 2.2, setup: () => {
    const f = Cam.forward(new V3()); const L = Math.hypot(f.x, f.z); ux = f.x / L; uz = f.z / L;
    e = Enemies.spawn('ronin', P.x + ux * 16, P.z + uz * 16, { spawn: 'none' }); e.guards = () => false; hp0 = e.hp; __run(0.1);
  }, aim: () => { const y0 = Cam.yaw; for (const dy of [0, 0.03, -0.03, 0.06, -0.06, 0.09, -0.09]) for (let p = -0.3; p <= 0.3; p += 0.05) { Cam.yaw = y0 + dy; Cam.pitch = p; __run(1 / 60); P.updateAim(); const a = P.aim; P.aim = null; if (a && a.actor === e) return; } }, // the crosshair on him
  each: (i, b) => {
    if (b >= 0 && i === b + 4) tap('Mouse0');
    if (P.attack && P.attack.key === 'linePass') { const k = Math.round(P.attack.t * 60); if ([2, 5, 9, 14].includes(k) && !seen.has(k)) { seen.add(k); const T = new V3(P.x, P.y + 0.9, P.z), c = R.camera, y = Math.atan2(P.vx, P.vz) - Math.PI / 2; c.position.set(T.x + Math.sin(y) * 5, T.y + 0.4, T.z + Math.cos(y) * 5); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(`pass: the spin from the side, ${Math.round(P.attack.t * 1000)} ms · ${sp().toFixed(0)} m/s · him ${e.alive ? Math.round(e.hp) + ' hp' : 'dead'}`, T.x, T.y, T.z, 600); } }
    if (e && e.alive !== undefined) { min = Math.min(min, Math.hypot(P.x - e.x, P.z - e.z)); if (P.grapple && P.grapple.pass) top = Math.max(top, sp()); }
  }, more: () => ({ hookedHim: !!(e && min < 4), enemyHp: [hp0, e && Math.max(0, +e.hp.toFixed(1))], killed: !!e && !e.alive, closest: +min.toFixed(1), passSpeed: +top.toFixed(1), beyondHim: e ? +((P.x - e.x) * ux + (P.z - e.z) * uz).toFixed(1) : null }) });
}
if (ONLY.includes('a')) await run('a', { v: 'A', run: true, release: 100, sec: 1.8 });
// --arg phone=1 (with --size 852x393): touch on, the HOOK button held (the phone's path: swingStart), gas on the JUMP button; then the frame's
// cost at this size in turns (gl.finish): a run, A's grapple pulling, B on both wires with gas and its plume
if (ARGS.phone) {
  const tm = Settings.get('touchMode'); Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
  fresh('B'); hold('KeyW', true); __run(0.7); hold('KeyW', false); Player.swingStart(); Input.touchHeld.add('jump'); let bit = false, top = 0; __run(1, () => { bit = bit || (P.grapple && P.grapple.odm); top = Math.max(top, sp()); });
  play('phone: HOOK held, JUMP held (gas)'); Player.swingEnd(); Input.touchHeld.delete('jump'); __run(0.3);
  out.phone = { bit: !!bit, top: +top.toFixed(1), letGo: P.state !== 'grapple', lines: P.odm ? P.odm.lines.length : 0 };
  const gl = R.renderer.getContext(), ms = { run: [], A: [], B: [] }, med = (a) => { const b = a.slice().sort((x, y) => x - y); return +b[b.length >> 1].toFixed(2); };
  for (let r = 0; r < 6; r++) for (const k of ['run', 'A', 'B']) {
    fresh(k === 'B' ? 'B' : 'A'); hold('KeyW', true); __run(0.5);
    if (k === 'A') { hold('KeyX', true); __run(0.1); hold('KeyX', false); } if (k === 'B') { hold('KeyW', false); hold('KeyX', true); hold('Space', true); }
    __run(0.2); const t0 = performance.now(); __run(0.33, () => Game.draw(1 / 60)); gl.finish(); ms[k].push((performance.now() - t0) / 20);
    for (const q of ['KeyW', 'KeyX', 'Space']) hold(q, false);
  }
  out.frame = { run: med(ms.run), A: med(ms.A), B: med(ms.B), all: ms, px: R.renderer.domElement.width + 'x' + R.renderer.domElement.height, load: 'see uptime' };
  Settings.set('touchMode', tm); Touch.apply(); await page('phone');
}
Variant.set('veeHook', keep); Settings.set('bodyBlur', blur[0]); Settings.set('objectBlur', blur[1]);
return out;
